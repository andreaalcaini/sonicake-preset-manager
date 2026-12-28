# Changelog

Novità di SonicStudio (sito), la versione più recente in alto. Il sito si aggiorna a ogni push su `master`: una
versione è un tag `vX.Y.Z` che segna un gruppo di funzioni concluso. Formato ispirato a
[Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/), versioni [SemVer](https://semver.org/lang/it/).

Per un rilascio: alza `version` in `package.json` e `frontend/package.json`, sposta le voci di "Non ancora
rilasciato" in una sezione nuova, crea il tag `vX.Y.Z` e fai push del tag.

## Non ancora rilasciato

- Pedaliera interattiva: la pedaliera disegnata dall'alto, da usare come quella vera. Tasti dei blocchi, manopola VOL/VALUE, footswitch, accordatore, looper e un display con preset, NAM e IR attivi, sincronizzati nei due sensi. Display, colori e funzioni seguono il firmware collegato (originale, CherryPi, 10 + 10).
- Rate di chorus, flanger, phaser, tremolo e simili si regola a decimi di Hz, senza più arrotondare al numero intero.
- NAM 1, Scream e una voce del riverbero inviano alla pedaliera il comando giusto.
- Via Bluetooth il sito segue il cambio di preset fatto sulla pedaliera.
- Batteria: l'elenco dei 100 ritmi, che era sempre vuoto, compare di nuovo.
- Preset casuale (menu Altro): effetti e parametri a caso con volumi limitati, solo dal vivo, Annulla per tornare indietro.
- Impostazioni della pedaliera (menu Altro): volume master e livelli di ingresso, registrazione e monitor letti dalla pedaliera e modificabili.
- Looper e comandi (menu Altro): looper, tap tempo, CTRL1/CTRL2, accordatore e pedale d'espressione della pedaliera comandati dal sito.
- Copia di un preset su un altro direttamente nella pedaliera, e ripristino dalla fabbrica (da F05 a U05), con copia di sicurezza del preset sostituito.
- Protezione: i comandi di aggiornamento firmware e di reset nativo non vengono mai inviati alla pedaliera.
- Copia dei Clone: il Memory Manager legge la cattura di uno slot Clone dalla pedaliera e la salva come file `.clo`, da ricaricare quando serve.
- Sincronizzazione dal vivo: manopole, accensione dei blocchi, cambio di modello o catena, volume, tap tempo e SAVE fatti sulla pedaliera compaiono subito nel sito; l'asterisco "non salvato" segue lo stato vero della pedaliera.
- Riconoscimento del firmware alla connessione: originale con la versione, CherryPi o CFW 0.5, mostrato accanto al nome della pedaliera. Con il CFW 0.5 le funzioni CherryPi restano spente.
- Documenti di lavoro: `HANDOFF.md`, `NOTES.md`, `CHANGELOG.md`, etichette di certezza in `docs/PROTOCOL.md`.

## 1.0.0 - 2026-12-16

Prima versione numerata: tutto ciò che il sito fa oggi.

- Collegamento alla pedaliera via USB (Web MIDI) e Bluetooth (Web Bluetooth), da PC e telefono.
- 50 preset utente: selezione, rinomina, swap, export/import `.prst`, condivisione con link.
- Editor dei moduli e catena con le 720 combinazioni della pedaliera.
- Scrittura dei 5 slot Clone AMP (da `.nam` con il compiler) e dei 5 slot User IR, rinomina degli slot.
- Libreria TONE3000 con l'API del piano gratuito.
- Finestra Firmware CherryPi (macro, stomp, ACID, display, catalogo) per le pedaliere con il firmware custom.
- Accordatore, batteria, scaletta, Stage Mode, guida.
- Distribuzione open source con licenza MIT.
