# Handoff

**Leggi prima questo**, poi [AGENTS.md](AGENTS.md) (regole), [STRUCTURE.md](STRUCTURE.md) (mappa dei file) e
l'ultima Fase di [NOTES.md](NOTES.md). Aggiornato il 2026-12-16 (Fase 1).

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

## Punti aperti, in ordine di priorità

1. **Correzioni trovate dall'app desktop** (riscrivendo il protocollo in Rust):
   - campioni IR: le catture contengono `i32` Q23, il sito scrive `f32` **[P]**;
   - `HARDWARE_FXID_TO_INTERNAL_ID` sfasata di uno per FX1, FX2 e IR (40 effetti su 109) **[P]**;
   - voci errate nella libreria comandi: Scream (payload da 10 byte), Clone slot 1 (`0x07000000` invece di
     `0x0F000000`), RVB algId 5 = 4 **[P]**.
2. **Funzioni ispirate all'editor del firmware CherryPi** (sync dal vivo, backup Clone, comandi nativi, CC del
   looper): piano in attesa di approvazione di Andrea.
3. Ogni correzione al frontend va poi riportata nel desktop con `node tools/sync-web.mjs` (dal repo desktop).

## Prove in attesa sulla pedaliera

| Cosa | Come provarla | Stato |
|---|---|---|
| Attesa dell'ACK durante il flash (dal 2026-10-18) | Scrivere un Clone e un IR via USB e via BLE, la scrittura deve finire senza errori | [P] |
| Finestra Firmware CherryPi | Menu Altro → Firmware CherryPi, cambiare un valore per sezione e verificarlo sulla pedaliera | [P] |

## Come ripartire

```bash
npm install
npm run dev        # compiler :8080 + sito https://localhost:5173
npm test           # pedaliera virtuale, ~15 s
npm run build
```

Il test di temporizzazione "pausa minima" a volte fallisce sotto carico in container: rilancialo prima di cercare un
bug.

## Prompt di avvio

Da incollare in una sessione nuova:

> Lavori su `sonicake-preset-manager`. Leggi `HANDOFF.md`, `AGENTS.md`, `STRUCTURE.md` e l'ultima Fase di
> `NOTES.md`. Rispondi in italiano. Riprendi dal primo punto aperto di `HANDOFF.md`, salvo diversa indicazione mia.
> Commit piccoli in italiano su `master`, autore Andrea, senza attribuzione AI. Ogni push pubblica il sito: niente
> lavoro a metà su `master`. Prima di chiudere aggiungi una Fase a `NOTES.md` e aggiorna `HANDOFF.md`.
