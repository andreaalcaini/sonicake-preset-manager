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
