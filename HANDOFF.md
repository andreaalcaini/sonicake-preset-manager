# Handoff

**Leggi prima questo**, poi [AGENTS.md](AGENTS.md) (regole), [STRUCTURE.md](STRUCTURE.md) (mappa dei file) e
l'ultima Fase di [NOTES.md](NOTES.md). Aggiornato il 2026-12-28 (Fase 11).

## Obiettivo

SonicStudio, web app per le pedaliere multi-effetto Sonicake (riferimento QME-20), pubblicata su
https://sonicstudio.alcaini.it. Lo stesso frontend è l'interfaccia dell'app desktop
([`sonicstudio-desktop`](https://github.com/andreaalcaini/sonicstudio-desktop), cartella `web/`).

## Dove siamo

- Sito in produzione, stabile: ogni push su `master` passa i test e pubblica l'immagine Docker.
- Protocollo: preset, catena, flash Clone/IR, export/import, swap e rinomina verificati su catture **[C]**
  (dettagli ed etichette in [docs/PROTOCOL.md](docs/PROTOCOL.md)).
- Firmware custom CherryPi: finestra nel menu Altro, verificata solo sulla pedaliera virtuale **[P]**.
- Repository ripulito per la distribuzione open source (MIT), cronologia riscritta il 2026-12-16.
- Piano funzioni da SmartBox (https://claude.ai/artifact/TmDnyVHQ5ZDVyVxkaNLo8q) approvato e fatto per intero
  (NOTES Fasi 2-8): riconoscimento del firmware, sincronizzazione dal vivo, copia dei Clone (`12 25`), copia dei
  preset e ripristino dalla fabbrica, Looper e comandi (CC), impostazioni della pedaliera (`12 10`), preset casuale.
  `11 6F`, `11 1F`, `11 46` bloccati in `connection.js`. Tutto **[P]** finché Andrea non lo prova.
- Contributo alla documentazione di SmartBox: PR https://github.com/stanleygurvich/SmartBox/pull/1 (EDITOR.md §2.9).

## Punti aperti, in ordine di priorità

0. **Pedaliera interattiva** (Fase 11) pronta sul ramo `claude/project-thread-p91m0j`: da unire a `master` (pubblica il
   sito) quando Andrea approva l'aspetto, poi `node tools/sync-web.mjs` nel desktop con una prova in `tools/autotest`.
1. **Correzioni trovate dall'app desktop** (riscrivendo il protocollo in Rust):
   - campioni IR: le catture contengono `i32` Q23, il sito scrive `f32` **[P]**;
   - `HARDWARE_FXID_TO_INTERNAL_ID` e le 3 voci errate della libreria comandi sono corrette (Fase 10).
2. **Prova sulla pedaliera delle funzioni da SmartBox** (tabella sotto), poi correggere ciò che non risponde
   (`12 25` e `12 10` hanno il formato della risposta non catturato).
3. Ogni correzione al frontend va poi riportata nel desktop con `node tools/sync-web.mjs` (dal repo desktop).

## Prove in attesa sulla pedaliera

| Cosa | Come provarla | Stato |
|---|---|---|
| Pedaliera interattiva | Le 6 prove della Fase 11, a volume basso | [P] |
| Attesa dell'ACK durante il flash (dal 2026-10-18) | Scrivere un Clone e un IR via USB e via BLE, la scrittura deve finire senza errori | [P] |
| NAM 1, Scream, Rate a decimi, cambio preset via Bluetooth | Le 4 prove della Fase 10 | [P] |
| Riconoscimento del firmware | Alla connessione, accanto al nome: "CherryPi" o la versione (Fase 2) | [P] |
| Sincronizzazione dal vivo | Manopole, blocchi, modello, SAVE sulla pedaliera: il sito segue (Fase 3) | [P] |
| Copia dei Clone (`12 25`) | Catture e memoria → freccia in giù: `.clo` da 2.696 byte, ricaricato suona uguale (Fase 4) | [?] |
| Copia preset / ripristino fabbrica | Copiare U03 su U50; da F05 ripristinare U05 (Fase 5) | [P] |
| Looper e comandi (CC) | Ogni pulsante della finestra, USB e BLE (Fase 6) | [P] |
| Impostazioni della pedaliera (`12 10`) | Valori uguali ai menu; cambio dal menu → la finestra si aggiorna (Fase 7) | [P] |
| Preset casuale | A volume basso, più volte, poi Annulla (Fase 8) | [P] |
| Finestra Firmware CherryPi | Menu Altro → Firmware CherryPi, cambiare un valore per sezione e verificarlo sulla pedaliera | [P] |

## Come ripartire

```bash
npm install
npm run dev        # compiler :8080 + sito https://localhost:5173
npm test           # pedaliera virtuale, ~15 s
npm run build
```

L'app desktop prova lo stesso frontend con `node tools/autotest/run.mjs` (repository `sonicstudio-desktop`), che lancia
anche i test di questo repository.

Il test di temporizzazione "pausa minima" a volte fallisce sotto carico in container: rilancialo prima di cercare un
bug.

## Prompt di avvio

Da incollare in una sessione nuova:

> Lavori su `sonicake-preset-manager`. Leggi `HANDOFF.md`, `AGENTS.md`, `STRUCTURE.md` e l'ultima Fase di
> `NOTES.md`. Rispondi in italiano. Riprendi dal primo punto aperto di `HANDOFF.md`, salvo diversa indicazione mia.
> Commit piccoli in italiano su `master`, autore Andrea, senza attribuzione AI. Ogni push pubblica il sito: niente
> lavoro a metà su `master`. Prima di chiudere aggiungi una Fase a `NOTES.md` e aggiorna `HANDOFF.md`.
