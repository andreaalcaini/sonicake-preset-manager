# Notes

Diario del progetto a Fasi numerate. Ogni Fase: data, cosa è cambiato, come è stato verificato, cosa resta da
provare sulla pedaliera. Etichette: **[C]** confermato (cattura, test byte per byte, prova sulla pedaliera),
**[P]** probabile (codice o una sola cattura, non provato sull'hardware), **[?]** ipotesi.

Le Fasi nuove vanno in fondo. Una Fase non si riscrive: se un fatto cambia, una Fase nuova lo corregge e cita
quella vecchia.

Modello:

```markdown
## Fase N: titolo (AAAA-MM-GG)

- **Fatto:** cosa è cambiato, con i commit.
- **Verificato:** test, catture, confronti byte per byte.
- **Da provare sulla pedaliera:** cosa, come, cosa ci si aspetta. "Niente" se non serve.
- **Esito:** riempito quando Andrea prova (USB/BLE, telefono/PC), con la data.
```

---

## Fase 1: la storia fino al riordino (2026-10-17 → 2026-12-16)

Riassunto di tutto il lavoro precedente a questo diario.

- **Fatto:**
  - Ottobre 2026: protocollo della pedaliera ricavato dal traffico USB di Sonicake Manager e SonicLink: frame
    SysEx da 19 byte con CRC8 `0x07`, richieste `12 xx`, comandi `11 xx`, libreria dei comandi, routing a 720
    combinazioni. Web app con Web MIDI e Web Bluetooth, 50 preset utente, editor dei moduli.
  - Flash dei Clone AMP (Low Model da 2.696 byte) e degli User IR, compiler `.nam` → Clone AMP (`backend/`,
    ARM64 in produzione), libreria TONE3000 con l'API del piano gratuito.
  - 2026-10-18: attesa dell'ACK `14 08 00` per ogni frame del flash.
  - 2026-10-19: rinomina degli slot Clone/IR dalla cattura di "Rename Clone" / "Rename IR".
  - Export/import nativo dei preset e swap, riprodotti 27/27 frame dalla cattura.
  - Dicembre 2026: firmware custom CherryPi (macro, stomp, ACID, display, catalogo modelli) nel menu Altro.
  - 2026-12-16: pulizia per la distribuzione open source (MIT): via dati personali, file e testi di Sonicake,
    catture di terzi sostituite da fixture sintetici; cronologia git riscritta.
- **Verificato:** `npm run test:all` (motore, protocollo, compiler, interfaccia) contro la pedaliera virtuale
  e le catture in `frontend/test/fixtures/` **[C]**. Funzioni di base (preset, catena, parametri) usate da Andrea sulla pedaliera via USB e BLE **[C]**.
- **Da provare sulla pedaliera:**
  - attesa dell'ACK durante il flash, via USB e via BLE **[P]**;
  - finestra Firmware CherryPi, una modifica per sezione **[P]**.
- **Esito:** —

## Fase 2: riconoscimento del firmware (2026-12-17)

Fase 0 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** `frontend/src/core/firmware.js`: alla connessione `12 1A` (versione base), `12 2A` (solo CFW 0.5),
  `12 3E` (solo CherryPi, chiesto solo se `12 2A` tace). Risultato accanto al nome della connessione (tooltip con
  l'etichetta completa) e nel log. Con il CFW 0.5 `cherryPi.block()` impedisce ogni lettura e scrittura `3B`-`3E`.
  Formati dalle note SmartBox (`EDITOR.md` §2.3, `CFW05_HOOKS.md`), riscritti da zero. `docs/PROTOCOL.md` §8.
- **Verificato:** `frontend/test/engine/firmware.test.mjs`, 13 test: decoder, etichette; pedaliera virtuale con
  profili originale / CherryPi / CFW 0.5 / muta, su USB e BLE; con il CFW 0.5 nessun comando `3B`-`3F` arriva alla
  pedaliera. Formato di `12 1A` e `12 2A` **[P]** (nessuna cattura).
- **Da provare sulla pedaliera:** collegare via USB e poi via BLE. Accanto al nome deve comparire "CherryPi" e il
  tooltip "CherryPi (base V1.0.6)"; nel log "Firmware della pedaliera: …". Se compare "Firmware sconosciuto" o
  una versione strana, copiare dal log la risposta `12 1A`.
- **Esito:** —

## Fase 3: sincronizzazione dal vivo dalla pedaliera (2026-12-17)

Fase 1 del piano funzioni da SmartBox.

- **Fatto:** `decodePedalPush()` (`protocol.js`) e `presetEngine.applyPedalPush()`: `12 48` parametro, `12 49`
  on/off (blocco 9 = Clone), `12 47`/`12 44` → rilettura di `12 41` dopo 150 ms, `12 42` volume e BPM (evento
  `tempoChange`), `12 45` flag "non salvato" (chiesto anche dopo ogni lettura dello stato), `12 4A` SAVE con nome,
  `12 1B 03/04` → rilettura dei nomi degli slot. Nessun invio in risposta; ridisegno al massimo ogni 30 ms.
  `docs/PROTOCOL.md` §8b.
- **Verificato:** `frontend/test/engine/pedal-push.test.mjs` (15 test, USB e BLE): manopola, raffica di 50 valori
  (vince l'ultimo, ≤ 5 ridisegni, zero comandi inviati), blocchi, Clone, una sola rilettura per modello + catena, BPM,
  volume, dirty/SAVE. Formati **[P]** (note SmartBox, nessuna cattura nostra).
- **Da provare sulla pedaliera:** con il sito aperto, via USB e poi BLE: girare una manopola (la manopola nel sito si
  muove), premere un pulsante FX (l'interruttore segue), cambiare modello con l'encoder (il sito rilegge e mostra il
  modello), tap tempo (log "BPM …"), modificare e poi SAVE (asterisco che compare e sparisce, nome giusto). Se un
  messaggio non viene capito, il log "Ricevuto: 12 xx …" mostra i byte da mandarmi.
- **Esito:** —

## Fase 4: copia dei Clone dalla pedaliera (2026-12-17)

Fase 2 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** pulsante "Salva una copia" (freccia in giù) accanto a ogni slot Clone nel Memory Manager, visibile con la
  pedaliera connessa. Chiede `12 25 <slot>`, controlla il Low Model (firma, dimensione, CRC16) e scarica
  `CloneN-nome.clo` (2.696 byte); per ripristinarlo si carica il file con ".nam / .clo". Solo lettura. Formato in
  `docs/PROTOCOL.md` §8c, **[P]** per la risposta e **[?]** per l'argomento della richiesta.
- **Verificato:** `test/engine/clone-backup.test.mjs` 12/12 (USB e BLE): una cattura scritta si rilegge identica
  byte per byte, alla pedaliera arriva solo la richiesta, slot vuoto e firmware muto danno un errore chiaro. `npm
  test` 123/123, build OK, `test:ui` 42/42.
- **Da provare sulla pedaliera:** Catture e memoria → slot Clone pieno → freccia in giù, via USB e via BLE. Deve
  scaricare un `.clo` da 2.696 byte; ricaricandolo in uno slot libero il suono deve essere identico all'originale. Se
  compare "Nessuna risposta" o "Cattura non trovata", annotare l'errore: vuol dire che l'argomento o lo schema della
  risposta sono diversi.
- **Esito:** —

## Fase 5: copia dei preset e comandi vietati (2026-12-17)

Fase 3 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** pulsante "Copia nella pedaliera" (freccia verso la barra) su ogni preset: sceglie un preset utente da
  sostituire e lo sovrascrive byte per byte con export / import (`12 4F` / `11 4F`, già **[C]**). Da un preset di
  fabbrica propone lo stesso numero utente (F05 → U05) = ripristino dalla fabbrica. Prima di scrivere legge il preset
  che verrà sostituito, lo salva nel browser (`sonicake_last_copy_backup`) e lo rimette se la scrittura fallisce.
  Scelta: niente `11 4B` (copia) e `11 1F` (reset) nativi, mai catturati; `11 6F`, `11 1F`, `11 46` ora sono
  bloccati in `connection.js`. Il nome Bluetooth (`11 31`) resta fuori: tocca il database Bluetooth e serve prima
  una cattura.
- **Verificato:** `test/engine/preset-copy.test.mjs` 9/9 (USB e BLE): copia identica, solo scritture `11 4F`,
  comandi vietati mai trasmessi, nessuna voce della libreria comandi bloccata. `npm test` 132/132, build OK,
  `test:ui` 42/42.
- **Da provare sulla pedaliera:** copiare U03 su un preset di prova (es. U50) e confrontarli; poi da F05 ripristinare
  U05 dopo averlo modificato: deve tornare uguale al preset di fabbrica, via USB e BLE.
- **Esito:** —

## Fase 6: Looper e comandi via Control Change (2026-12-17)

Fase 4 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** menu Altro → "Looper e comandi": apri/chiudi looper, registra, play/stop, cancella, volumi del looper,
  tap tempo con i BPM calcolati, CTRL1/CTRL2, accordatore della pedaliera, pedale d'espressione. Sono CC MIDI standard
  (`connection.sendControlChange()`), niente SysEx e niente scritture in memoria. Mappa in `docs/PROTOCOL.md` §8e
  **[P]**; valori di apertura/chiusura e volumi **[?]**. Lasciati fuori: BPM via CC 68/69 (pagine non chiare) e
  invio del BPM dalla scaletta (`11 42`, non catturato).
- **Verificato:** `test/engine/remote-cc.test.mjs` 4/4 (USB `B0 cc vv`, BLE `80 80 B0 cc vv`, valori limitati,
  nessun frame SysEx, tap tempo); `test:ui` 44/44 con la nuova prova desktop e smartphone (CC inviati, pulsanti
  da 44 px, nessuno scroll orizzontale). `npm test` 136/136, build OK.
- **Da provare sulla pedaliera:** aprire "Looper e comandi" via USB e via BLE e provare ogni pulsante: il looper deve
  aprirsi, registrare, fermarsi e cancellare; TAP deve cambiare il tempo del delay; CTRL1/CTRL2 come i footswitch;
  "Accordatore" deve aprire e chiudere la pagina; i cursori volume e espressione devono avere effetto. Annotare quali
  non rispondono.
- **Esito:** —

## Fase 7: impostazioni della pedaliera (2026-12-17)

Fase 5 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** alla connessione il sito legge le impostazioni globali (`12 10`): il volume master ora viene dalla
  pedaliera invece che dal valore ricordato dal browser. Menu Altro → "Impostazioni della pedaliera": volume master
  e i quattro livelli (ingresso, registrazione FX, monitor, registrazione BT) con le scritture `11 11` della libreria
  comandi, già catturate e finora non usate dall'interfaccia. Un cambio fatto dai menu della pedaliera (`12 11`) fa
  rileggere i valori. Formato della risposta **[P]** (`docs/PROTOCOL.md` §8f).
- **Verificato:** `test/engine/global-settings.test.mjs` 10/10 (USB e BLE): decodifica piatta, con contenitore e con
  byte di riempimento, stessi tag dei comandi della libreria, scrittura limitata a -20..20, rilettura dopo `12 11`,
  firmware muto. `npm test` 146/146, build OK, `test:ui` 44/44 (finestra su desktop e smartphone).
- **Da provare sulla pedaliera:** dopo la connessione il volume master nella barra della catena deve essere quello
  della pedaliera. In "Impostazioni della pedaliera" i valori devono coincidere con i menu della pedaliera; spostare
  Monitor e controllare sul menu; cambiare un livello dal menu della pedaliera con la finestra aperta: deve
  aggiornarsi. Se compare "non ha risposto", annotarlo.
- **Esito:** —

## Fase 8: preset casuale sicuro (2026-12-17)

Fase 6 del [piano funzioni da SmartBox](https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q).

- **Fatto:** menu Altro → "Preset casuale" (`core/randomizer.js`, `presetEngine.randomizePreset()`). Sceglie a caso
  effetti e parametri tra i valori della libreria comandi, con limiti contro i salti di volume (volumi e wet ≤ 65 %,
  gain/fuzz/sustain e feedback ≤ 70 %, bande EQ ±25, interruttori e menu al valore di base). Non tocca catena,
  modalità AMP, slot Clone, gate NR e volume master; il volume del preset non sale mai (al massimo 70). Invio: prima il
  volume abbassato, poi un comando ogni 10 ms, per ultimo il volume. Solo dal vivo: niente salvataggio, Annulla torna al
  preset di prima. Il seme compare nell'avviso e nel log (stesso seme = stesso risultato).
- **Verificato:** `test/engine/randomizer.test.mjs` 6/6 (500 semi entro i limiti, ogni valore con il suo comando,
  sulla pedaliera solo `11 42/47/48/49`, mai il volume master, Annulla). `npm test` 152/152, build OK, `test:ui`
  44/44 (pulsante e Annulla nell'interfaccia).
- **Da provare sulla pedaliera:** a volume basso, "Preset casuale" più volte via USB e BLE: nessun salto di volume
  forte, nessun fischio di feedback, la pedaliera resta reattiva; Annulla deve riportare il suono di prima.
- **Esito:** —


## Fase 9: eliminare uno slot NAM/IR e prova del 10 + 10 test2 (2026-12-22, ramo feat/slot-10)

- **Eliminazione:** `buildSlotDeletePayload` = `11 27` (Clone) / `11 23` (IR) + id u32 LE dello slot, come la
  rinomina, 6 byte, dal codice MCU V1.0.6. `deleteSlotOnPedal` con pulsante Elimina nella Memoria e conferma; prima
  rilegge i nomi (pedaliera muta → niente invio) e rifiuta lo slot usato dal preset attivo. Anche la rinomina fa la
  lettura di prova.
- **Prova sulla pedaliera di Andrea** (app desktop, stesso codice): NAM 3 e IR 3 eliminati, ACK `14 08 00` e
  notifica `12 1B 04`, slot letti vuoti anche dopo flash e riavvio **[C]**.
- **Build CherryPi 10 + 10 test2:** liste dei nomi da 172 byte, catalogo ancora 0.37: riconosciuta come 10 + 10
  dalla lista dei nomi **[C]**. NAM nello slot 8 (146 pacchetti) e IR nello slot 9 (112) scritti con tutti gli ACK,
  riletti negli slot giusti, suonano dopo il riavvio **[C]**.
- **Verificato:** 186/186 test (`slot-delete`: USB, BLE, 10 + 10, pedaliera senza risposte, slot in uso).
- **Da provare:** eliminazione e rinomina negli slot 6-10.

## Fase 10: errori trovati dalle prove automatiche dell'app desktop (2026-12-22)

- **Fatto:**
  - Libreria comandi, 3 voci su 6.170: NAM 1 (901) aveva id `0x07000000` invece di `0x0F000000`; Scream (201) un payload
    di 10 byte invece di 14; RVB algId 5 = 4 inviava 2,0.
  - Rate (passo 0,1 Hz): il valore era arrotondato al numero intero in `setParameter`, nella lettura dalla pedaliera e
    nell'editor. Ora si tengono i decimi (`roundToParamStep`).
  - BLE: il Program Change `C0 pp` veniva scartato, quindi via Bluetooth il sito non seguiva il cambio di preset.
  - Batteria: l'elenco filtrava per un campo inesistente ed era sempre vuoto.
- **Verificato:** `test/protocol/command-values.test.mjs` controlla ogni voce della libreria (lunghezza, blocco, id e
  valore), `test/protocol/ble-program-change.test.mjs`, prova dei 100 ritmi in `test:ui`; app desktop con 5 pedaliere
  virtuali. Il generatore Rust, scritto a parte, produce gli stessi byte per tutta la libreria.
- **Da provare sulla pedaliera:**
  1. scegliere NAM 1 dal menu dell'ampli: deve suonare NAM 1 **[P]**;
  2. DRV → Scream: la pedaliera deve passare a Scream **[P]**;
  3. un chorus con Rate a 1,5 e poi 1,0: la velocità deve cambiare **[P]**;
  4. via Bluetooth, cambiare preset con i footswitch: il sito deve seguire **[P]**.
- **Esito:** —

## Fase 11: pedaliera interattiva (2026-12-28, ramo claude/project-thread-p91m0j)

- **Fatto:** pulsante "Pedaliera" (su smartphone: menu Altro → "Pedaliera interattiva"). La pedaliera è disegnata
  dall'alto e si usa come quella vera; disegno originale, senza marchi Sonicake. Comportamento in
  `core/pedal-panel.js`, disegno in `components/PedalView.js`, display in `components/pedal-screen.js`.
  - Tasti dei blocchi: tocco = acceso / spento, tenuto premuto = parametri (come dal manuale online **[P]**).
  - Manopola VOL/VALUE: volume master, oppure il valore evidenziato sul display. Al massimo un valore ogni 40 ms
    (un modello ogni 150 ms). Se il volume master non è noto non parte nessun comando.
  - Footswitch: preset precedente / successivo; nel looper registra e play/stop. TUNER: accordatore, tenuto premuto
    looper (CC 58-64, §8e di `docs/PROTOCOL.md` **[P]**).
  - GLOBAL: volume master e quattro livelli. SAVE e DRUM aprono le finestre dell'app.
  - Il display è ricostruito dall'app: non è una copia dello schermo e non mostra i menu interni.
- **Si adatta al firmware** riconosciuto alla connessione (`core/firmware.js`):
  - originale e CFW 0.5: display in stile originale;
  - CherryPi: display a punti con un colore per blocco, sfondo e colore del numero letti dalla pedaliera (`12 3E`),
    anelli dei footswitch nel colore scelto, macro sulla schermata principale (toccarne una la dà alla manopola),
    footswitch in modalità STOMP con i blocchi assegnati (`12 3C`). GLOBAL tenuto premuto apre "Firmware CherryPi".
    PRESET / STOMP si sceglie sul display del disegno e non cambia la modalità della pedaliera vera;
  - 10 + 10: gli slot NAM e IR 6-10 compaiono tra i modelli.
  - Limite: i modelli presenti solo nel CherryPi (es. Acid) si scelgono dalla finestra "Firmware CherryPi".
  - Con `npm run dev`, a pedaliera scollegata, sotto il disegno si può provare l'aspetto di ogni firmware.
- Nessun comando nuovo: solo quelli già usati dal sito. Durante una scrittura non parte nulla.
- **Verificato:** `test/engine/pedal-panel.test.mjs` 11 prove via USB e 11 via BLE (comando esatto di ogni valore
  raggiungibile, frequenza di invio, slot vuoti esclusi, modifiche fatte sulla pedaliera), 4 prove sui firmware
  (originale, CFW 0.5, CherryPi, CherryPi 10 + 10), `npm test` 218/218,
  prova in `test:ui` su desktop e smartphone.
- **Da provare sulla pedaliera**, a volume basso:
  1. accendere e spegnere due blocchi dal disegno, poi dalla pedaliera: i due devono restare uguali;
  2. girare la manopola: il volume master deve seguire senza salti;
  3. tenere premuto AMP, scegliere Gain e girare la manopola: il suono deve cambiare;
  4. toccare TUNER e poi un footswitch: l'accordatore deve aprirsi e chiudersi;
  5. tenere premuto TUNER: deve aprirsi il looper; registrare, riprodurre, EXIT;
  6. con il CherryPi: colori uguali a quelli della pedaliera, STOMP che accende i blocchi assegnati.
- **Esito:** —
