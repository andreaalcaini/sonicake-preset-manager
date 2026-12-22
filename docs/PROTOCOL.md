# Protocollo della pedaliera

Come il sito parla con le pedaliere Sonicake (riferimento: QME-20) via **Web MIDI** (USB) e **Web Bluetooth** (BLE-MIDI).
Tutto quello che segue è stato ricavato dal traffico di Sonicake Manager / SonicLink e viene verificato dai test sulla pedaliera virtuale ([`frontend/test/`](../frontend/test/)) contro le catture reali in [`frontend/test/fixtures/`](../frontend/test/fixtures/).

**Etichette di certezza** (come in `NOTES.md`): **[C]** confermato da una cattura reale, da un test byte per byte o da una prova sulla pedaliera; **[P]** probabile, dedotto dal codice o da una sola cattura e non ancora provato sull'hardware; **[?]** ipotesi o dato in conflitto. Un fatto passa a [C] solo con la prova, citata in una Fase di [NOTES.md](../NOTES.md).

I vincoli da non violare mai (timing, dimensioni, protezione dei preset) sono riassunti in [AGENTS.md](../AGENTS.md#-progetto-regole-hardware-inderogabili).

| Codice | File |
|---|---|
| Framing, CRC, payload, Low Model | [`frontend/src/core/protocol.js`](../frontend/src/core/protocol.js) |
| Trasporto USB/BLE, riassemblaggio | [`frontend/src/core/connection.js`](../frontend/src/core/connection.js) |
| Flash, export/import, swap, rinomina | [`frontend/src/core/preset-engine.js`](../frontend/src/core/preset-engine.js) |
| File `.prst` | [`frontend/src/core/prst-parser.js`](../frontend/src/core/prst-parser.js) |
| Pedaliera virtuale (risponde come quella vera) | [`frontend/test/support/virtual-pedal.mjs`](../frontend/test/support/virtual-pedal.mjs) |

---

## 1. Frame SysEx [C]

Ogni messaggio (payload) viene spezzato in pezzi da **19 byte** e ogni pezzo viaggia in un frame SysEx in cui ogni byte è diviso in due nibble (`0x4F` → `04 0F`):

```text
F0  crc  total  idx  len  payload…  F7        (ogni campo dopo F0 in nibble)
```

| Campo | Significato |
|---|---|
| `crc` | CRC8 SMBus PEC (polinomio `0x07`) su `[total, idx, len, payload…]` |
| `total` | numero di frame del messaggio |
| `idx` | indice del frame, da 0 |
| `len` | byte di payload in questo frame (≤ 19; l'ultimo può essere più corto) |

- **USB**: il frame va così com'è a `MIDIOutput.send()`.
- **BLE**: davanti al frame ci sono header e timestamp BLE-MIDI (`80 80`). Una notifica può contenere più frame, oppure un frame spezzato su più notifiche. `connection.js` scarta i byte ≥ `0x80` interni e riassembla.
- **Cambio di preset sulla pedaliera**: Program Change MIDI `C0 pp` (`pp` = slot da 0). Via BLE arriva come `80 80 C0 pp` [P: forma BLE dedotta dallo standard BLE-MIDI, da provare].
- **Risposte multi-frame**: vengono riassemblate per `total`/`idx`; una risposta incompleta viene scartata dopo 2,5 s di silenzio.

## 2. Richieste e risposte

Payload in esadecimale; le richieste sono un solo frame. Richieste, risposte e comandi di questa sezione: [C] dalle catture, salvo dove indicato.

| Richiesta | Risposta |
|---|---|
| `12 40` nomi dei preset | 2.002 byte: `12 40` + 100 record da 20 byte (indice a +0, nome 16 caratteri a +4): 50 utente + 50 fabbrica |
| `12 43` preset attivo | `12 43 <slot0> 00` |
| `12 41` stato del preset attivo | parametri di tutti i moduli (decodifica in `protocol.js`). Struttura TLV (`tag u16, len u16`) dedotta da una sola cattura [P] |
| `12 24` nomi Clone AMP | 87 byte: `12 24`, byte 2-6 = slot vuoto (1) / usato (0), nomi da 16 byte da offset 7 |
| `12 20` nomi User IR | stesso formato, `12 20` |
| `12 4F <slot0> 00 00 00` export di un preset | vedi §5 |

I comandi `11 …` (scrittura) ricevono come conferma `14 08 00`.

| Comando | Effetto |
|---|---|
| `11 43 <slot0> …` | seleziona un preset (risposta `12 1B 01`) |
| `11 4A <slot0> …` + nome | rinomina un preset utente (nome da offset 6) |
| `11 47 09 …` slot a offset 10 | attiva uno slot Clone AMP (risposta `12 45 01`) |
| `11 49 09 …` modo a offset 6 | AMP di fabbrica / Clone |
| parametri, on/off, routing | libreria comandi in [`frontend/src/data/`](../frontend/src/data/) |

## 3. Scrittura di una cattura (flash)

Formato del payload, 8 ms tra i frame e 1,2 s finali: [C] dalle catture. Attesa dell'ACK per frame: [P].

| | Clone AMP | User IR |
|---|---|---|
| Payload | **2.770 byte** | **2.122 byte** |
| Byte 0-1 | `11 25` | `11 21` |
| Byte 6 | slot 0-4 (banchi 901-905) | slot 0-4 (banchi 416-420) |
| Byte 10-41 | nome ASCII, padding a zero | nome ASCII, padding a zero |
| Byte 74… | **Low Model da 2.696 byte** (§4) | 512 campioni, 48 kHz, normalizzati. Il sito scrive float32; l'upload catturato contiene `i32` Q23 [?] (vedi `HANDOFF.md`) |
| Frame | 146 | 112 |

Invio (`streamFlashPackets()`):

1. solo Clone AMP: richiesta dei nomi Clone (`12 24`) come Sonicake Manager, poi 60 ms;
2. un frame alla volta, almeno **8 ms** tra due frame (il codice ne usa 9: margine per il jitter di timer e USB/BLE), aspettando l'ACK `14 08 00` di ogni frame (massimo 1 s) [P: introdotto il 2026-10-18, da provare via USB e BLE];
   - nessun ACK già al primo frame: ritmo fisso di 9 ms;
   - ACK mancante a metà: scrittura interrotta con errore;
3. dopo l'ultimo frame **1,2 s** di attesa (scrittura del settore flash), poi rilettura dei nomi finché la pedaliera riporta il nuovo nome.

Gli slot Clone/IR stanno in banchi separati: scriverli non tocca mai i preset U01-U50.

## 4. Low Model Clone AMP (2.696 byte) [C]

La flash accetta **solo** questo formato: un `.namb` grezzo (7.980 o 55.636 byte) blocca la pedaliera.

| Offset | Contenuto |
|---|---|
| `0x00` | magic `VTSI` |
| `0x04` | dimensione `2696` |
| `0x08` | CRC16 calcolato dall'offset 12 |
| `0x14` | `extendSize = 2560` |
| `0x84` | `layerSize = 512` |

- **Pipeline `.nam` → Low Model**: `backend/server.py` fa girare il modello NAM sul WAV di eccitazione e ottiene un CLO da 8.840 byte; `convert_clo_to_low()` lo riduce a 2.696 byte. Il risultato è identico all'upload catturato di Sonicake Manager.
- **Nel browser**: `convertCLOToLowModel()` in `protocol.js`.

## 5. Export / import dei preset (swap) [C]

Riprodotto byte per byte dal traffico USB di Sonicake Manager (27 frame su 27).

- **Export**: la richiesta `12 4F <slot0> 00 00 00` riceve 27 frame = 508 byte, cioè `12 4F FF FF FF FF` + 502 byte di preset (nome a offset 6).
- **Import**: gli stessi 508 byte con header `11 4F <slot0> 00 00 00`, in frame da 19 byte. Ogni frame aspetta l'ACK `14 08 00` e viene ritrasmesso dopo ~1 s, al massimo 3 tentativi.
- **Swap**: export A + export B, import B→A, import A→B. I byte si copiano intatti, mai ricostruiti dai parametri.
- **File `.prst`**: header da 25 byte + gli stessi 502 byte di preset.

## 6. Rinomina degli slot Clone AMP / IR [C]

Catturata da Sonicake Manager "Rename Clone" / "Rename IR" il 2026-10-19 ([`slot_rename_capture.json`](../frontend/test/fixtures/slot_rename_capture.json)).

```text
Clone:  11 26 <slot> 00 00 0F  + nome (16 byte, padding a zero)    = 22 byte
IR:     11 22 <slot> 00 10 0A  + nome (16 byte, padding a zero)    = 22 byte
```

- Il messaggio viaggia in 2 frame, con ACK `14 08 00` per ogni frame.
- Cambia solo il nome: la cattura non viene riscritta.
- Il nome ha al massimo **10 caratteri**, come nelle app ufficiali.
- Funzione: `buildSlotRenamePayload()`.

## 7. Routing della catena [C]

`DRV-AMP-IR-EQ` è un blocco fisso. Si muovono solo NR, FX1, FX2, DLY e RVB, che scavalcano il blocco come unità: 6 unità danno le 720 combinazioni di `chainOrderCommands`.
`moveChainModule()` calcola il nuovo ordine; `setChainOrder()` rifiuta qualsiasi routing che non sia nella libreria.

## 8. Riconoscimento del firmware [P]

Alla connessione, dopo nomi e stato, `frontend/src/core/firmware.js` fa tre letture, una alla volta (attesa 600 ms ciascuna): un firmware che non conosce una lettura non risponde. Formati dalle note di ricerca del repo SmartBox (Emerald Moon Labs, `EDITOR.md` §2.3 e `CFW05_HOOKS.md`), reimplementati; test `frontend/test/engine/firmware.test.mjs`.

| Lettura | Risposta | Chi risponde |
|---|---|---|
| `12 1A` | `12 1A` + u32 LE: patch, minor, major, famiglia (`06 00 01 01` = V1.0.6) [P] | ogni firmware Smart Box [P] |
| `12 2A` | `12 2A` + informazioni, tra cui la stringa `SB-CFW0.5` [P] | solo il CFW 0.5 (Guitar Training Generator) [P] |
| `12 3E` | impostazioni Display (§9) [C] | solo CherryPi 0.36+ |

- Il CFW 0.5 usa anch'esso `12/11 3B`-`3C` con un altro significato: se risponde a `12 2A`, `12 3E` non viene chiesto e nessun comando CherryPi parte, nemmeno aprendo la finestra.
- Risultato: originale (con versione), CherryPi, CFW 0.5, sconosciuto (nessuna risposta a `12 1A`). Si vede accanto al nome della connessione e nel log.
- La versione esatta di CherryPi non è leggibile: `12 3F 00` riporta il formato del catalogo ("0.37"), non la versione del firmware.

## 8b. Messaggi spontanei della pedaliera [P]

Quando qualcosa cambia sulla pedaliera stessa, lei invia un messaggio senza che il sito lo chieda. Non rimanda mai le modifiche fatte da un editor, quindi applicarli non crea rimbalzi. Formati dalle note SmartBox (`EDITOR.md` §2.5) [P]; decodifica `decodePedalPush()` in `protocol.js`, applicazione `presetEngine.applyPedalPush()`, test `frontend/test/engine/pedal-push.test.mjs`.

| Messaggio | Contenuto | Cosa fa il sito |
|---|---|---|
| `12 48 <blk u32> <param u32> <f32>` | parametro (param = algId, come `11 48`) | aggiorna la manopola |
| `12 49 <blk u32> <on u32>` | blocco acceso/spento; blocco 9 = Clone al posto dell'AMP di fabbrica | aggiorna interruttore / modo AMP |
| `12 47 …` / `12 44 …` | modello / catena cambiati (formato non catturato) | rilegge `12 41` dopo 150 ms |
| `12 42 <tag u16> <len u16> <valore>` | `0x2001` volume del preset, `0x2002` BPM (anche tap tempo) | aggiorna volume / BPM |
| `12 45 <00/01>` | buffer modificato e non salvato | asterisco "non salvato"; il sito lo chiede anche con `12 45` dopo ogni lettura dello stato |
| `12 4A <slot0> 00 00 00 <nome>` | preset salvato con SAVE | nome aggiornato, asterisco tolto |
| `12 1B <02/03/04>` | salvataggio preset / Clone / IR completato | rilegge i nomi degli slot (non durante le scritture del sito) |
| `12 11`, `12 16`, `12 17` | impostazione globale, assegnazioni EXP/FS | solo log |

Il sito ridisegna al massimo ogni 30 ms e non invia nulla in risposta.

## 8c. Rilettura di uno slot Clone [P]

Firmware originale (EDITOR.md di SmartBox, §2.3: gestore `0x62f4c`, lettura a blocchi dal DSP `0x7004`). Solo
lettura: non scrive nulla sulla pedaliera.

- Richiesta: `12 25 <slot u32 LE>`, slot 0-4 **[?]** (la disposizione dell'argomento non è catturata: si usa la
  stessa di `12 4F`).
- Risposta: `12 25` + 2.768 byte (0xAD2 in totale, la stessa misura del payload di scrittura `11 25`), circa 146
  frame. Si legge con lo schema della scrittura **[P]**: slot a 6, nome a 10, Low Model a 74. Il Low Model si cerca
  con la firma `VTSI` e si controlla (dimensione 2.696, CRC16): se non torna, la copia viene rifiutata.
- Funzioni: `buildCloneReadRequest()`, `parseCloneReadback()`, `checkLowModel()` (`protocol.js`),
  `presetEngine.readCloneSlot()`. La copia si salva come `.clo` da 2.696 byte e si riscrive con il normale
  caricamento `.nam / .clo`.

## 8d. Comandi che il sito non invia mai [C nel codice]

`connection.js` rifiuta il primo frame di qualsiasi messaggio `11 6F`, `11 1F` o `11 46` (`FORBIDDEN_WRITES`,
`refuseForbidden()`), sia via USB sia via BLE:

- `11 6F`: porta la pedaliera in modalità aggiornamento (EDITOR.md di SmartBox §2.4);
- `11 1F` / `11 46`: riportano un preset utente a quello di fabbrica **[P]**, mai catturati. Per lo stesso risultato
  il sito copia il preset di fabbrica con l'export / import catturato (§5): `presetEngine.duplicatePresetOnPedal()`
  (anche la copia tra preset usa questa strada invece di `11 4B`).

## 8e. Control Change standard [P]

Mappa CC del firmware originale V1.0.6 (EDITOR.md di SmartBox §3.1, tabella dei tasti del firmware). Messaggi MIDI
normali, non SysEx: USB `B0 cc vv`, BLE `80 80 B0 cc vv` (`connection.sendControlChange()`). Usati dalla finestra
"Looper e comandi" (`RemoteModal.js`):

| CC | Azione | Valore inviato |
|---|---|---|
| 58 / 59 | Pagina accordatore / looper on-off | 127 apre, 0 chiude **[?]** |
| 60 / 62 / 64 | Looper: registra / play-stop / cancella | 127 |
| 65 / 66 | Looper: volume registrazione / riproduzione | 0-100 **[?]** |
| 70 | Tap tempo (la pedaliera calcola 60000 / intervallo) | 127 |
| 71 / 72 | CTRL1 / CTRL2 | 127 |
| 11 | Pedale d'espressione | 0-100 |

Non usati: 1 (preset), 6 (volume master: mai toccato), 7, 22-25, 29, 43-51, 67-69, 92-95.

## 8f. Impostazioni globali [P]

- Lettura: `12 10` → `12 10` + record TLV `u16 tag, u16 len, valore` (107 byte in tutto secondo EDITOR.md di
  SmartBox). `decodeGlobalSettings()` apre anche un record contenitore (come il tag 2 del dump `12 41`) e legge i
  valori da 4 byte come `i32`. Tag usati: `0x202` volume master (0-100), `0x301` ingresso, `0x401` registrazione FX,
  `0x402` monitor, `0x405` registrazione BT (-20..20). Struttura della risposta **[P]**, mai catturata da noi.
- Scrittura: `11 11 <u32 tag> <i32 valore>`, le voci `globalCommands` della libreria comandi (catturate) **[C]**.
- La pedaliera segnala un cambio fatto sui suoi menu con `12 11 tag …` (§8b): il sito rilegge `12 10`.
- Funzioni: `presetEngine.readGlobalSettings()` (alla connessione, dopo il riconoscimento del firmware),
  `setGlobalLevel()`, finestra "Impostazioni della pedaliera" (`GlobalSettingsModal.js`). Le assegnazioni EXP/FS
  (`11 16`) restano fuori: serve prima una cattura.

## 9. Firmware custom CherryPi (EML CFW) [P]

Comandi ricavati dall'editor web ufficiale del firmware e provati solo sulla pedaliera virtuale: [P] finché Andrea non li prova sull'hardware.

Firmware della comunità (Emerald Moon Labs) per la famiglia Smart Box, si installa con Sonicake Manager. Stesso trasporto (frame da 19 byte, CRC8 `0x07`); comandi in più, ricavati dall'editor web ufficiale del firmware. Implementazione: `frontend/src/core/cherrypi.js`, test `frontend/test/engine/cherrypi.test.mjs` (pedaliera virtuale con `cfw: true`).

| Lettura | Scrittura | Contenuto |
|---|---|---|
| `12 3E` | `11 3E` + 8 B | Display: LED switch preset (1-7), LED switch stomp (1-7), colore numero (0-6), LED 100/50% (0-1), sfondo (0-12), intensità (0-7), frecce, solo batteria. **Un firmware originale non risponde: così si rileva il CFW (0.36+).** |
| `12 3B` | `11 3B` + 32 B | 4 macro: 4 × (blocco, parametro) [`FF FF` = libera], poi 4 × (modo 0 Knob / 1 Env / 2 LFO + 5 valori 0-100). Env: Sens, Attack, Release, Min, Max. LFO: Rate, Forma (0-3), Sync (0-1), Min, Max. Un parametro su una sola macro. |
| `12 3C` | `11 3C` + 4 B | Footswitch STOMP: sinistro, destro = u16 LE, bitmask dei blocchi 0-9 (NR, FX1, DRV, AMP, IR, EQ, FX2, DLY, RVB, Clone), max 3 bit, disgiunti. `12 4D` spontaneo = assegnazione cambiata sulla pedaliera. |
| `12 3D 00` / `12 3D n` | `11 3D` flag sel + 16 step | ACID (modello Acid in FX1/FX2): stato (blocco, pattern scelto 0 = utente / 1-8 integrati, valido, 16 step) o pattern integrato `n`. Step = nota 0-47 (E1-D#5) o `3F` pausa, `0x40` accento, `0x80` slide. Flag 1 = scrive gli step, 2 = sceglie il pattern. |
| `12 3F 00` | — | Catalogo (CFW 0.37): versione ASCII, hash u32, numero di modelli per ciascuno dei 10 blocchi. |
| `12 3F 01 blk first n` | — | Modelli del blocco: id u32, nome, parametri (nome, min, max, step, default f32, indice DSP). |

- Risposta a ogni scrittura: `14 08 00` accettata, `14 08 01` rifiutata (valori fuori dai limiti). Il sito valida prima di inviare, attende l'ACK di ogni frame (max 1 s, ≥ 9 ms tra i frame) e, se manca o è `01`, rilegge lo stato dalla pedaliera. Nessuna ritrasmissione. ACK per frame [P]: l'editor ufficiale invia tutti i frame e attende un solo ACK finale, quindi se sull'hardware il secondo frame non viene confermato il punto da guardare è questo.
- Modello e parametri usano i comandi originali `11 47 blk blk id` e `11 48 blk dsp f32` con gli id del catalogo; lo stato dal vivo è il dump TLV `12 41`.
- Le modifiche valgono dal vivo: la pedaliera le conserva con SAVE (il display lo tiene da sola). Nessuna scrittura tocca gli slot U01-U50 né la flash dei Clone/IR.
