export const MODULE_LIBRARY_DATA = {
              "effectLibrary": {
    "1": {
      "name": "Gate",
      "descriptionEn": "Noise gate: taglia il fruscio quando non suoni. THRE regola la soglia di intervento.",
      "alg": [
        { "name": "THRE", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "101": {
      "name": "COMP 1",
      "descriptionEn": "Compressore semplice, sustain lungo e dinamica uniforme (sullo stile dei compressori Ross).",
      "alg": [
        { "name": "Sustain", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "102": {
      "name": "COMP 2",
      "descriptionEn": "Compressore a quattro controlli con attacco e clipping regolabili (sullo stile del Keeley C4).",
      "alg": [
        { "name": "Sustain", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Attack", "algId": 1, "defaultValue": 60, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Clip", "algId": 3, "defaultValue": 10, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "103": {
      "name": "Touch Wah",
      "descriptionEn": "Filtro a inviluppo (touch wah): il wah segue la forza della pennata.",
      "alg": [
        { "name": "Sense", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Range", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Q", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Mix", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Mode", "algId": 4, "defaultValue": 0, "options": ["Guitar", "Bass"], "widgetType": 2 }
      ]
    },
    "104": {
      "name": "Auto Wah",
      "descriptionEn": "Auto wah con velocità e profondità regolabili, per chitarra e basso.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Low", "algId": 3, "defaultValue": 25, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Q", "algId": 4, "defaultValue": 70, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "High", "algId": 5, "defaultValue": 60, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "105": {
      "name": "Boost",
      "descriptionEn": "Booster pulito con opzione +3 dB e brillantezza (sullo stile dell'Xotic EP Booster).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "+3dB", "algId": 1, "defaultValue": 1, "widgetType": 1 },
        { "name": "Bright", "algId": 2, "defaultValue": 1, "widgetType": 1 }
      ]
    },
    "106": {
      "name": "A-Chorus",
      "descriptionEn": "Chorus stereo morbido (sullo stile dell'Arion SCH-1).",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "Tone", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "107": {
      "name": "B-Chorus",
      "descriptionEn": "Chorus d'epoca pensato per il basso.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "108": {
      "name": "Flanger",
      "descriptionEn": "Flanger classico, dal movimento leggero al jet marcato.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "P.Delay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "109": {
      "name": "Phaser",
      "descriptionEn": "Phaser a un controllo, il classico swirl anni '70 (sullo stile dell'MXR Phase 90).",
      "alg": [
        { "name": "Rate", "algId": 0, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 }
      ]
    },
    "110": {
      "name": "Vibe",
      "descriptionEn": "Uni-vibe: pulsazione tipo altoparlante rotante (sullo stile del Voodoo Lab Micro Vibe).",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 }
      ]
    },
    "111": {
      "name": "Vibrato",
      "descriptionEn": "Vibrato a BBD: modula l'intonazione, non il volume.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 }
      ]
    },
    "112": {
      "name": "Tremolo",
      "descriptionEn": "Tremolo d'epoca a modulazione di volume (sullo stile del Demeter Tremulator).",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 }
      ]
    },
    "113": {
      "name": "Sine Trem",
      "descriptionEn": "Tremolo a onda sinusoidale, morbido e regolare.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "114": {
      "name": "Bias Trem",
      "descriptionEn": "Tremolo a polarizzazione (bias): pulsazione asimmetrica come negli ampli valvolari.",
      "alg": [
        { "name": "Depth", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Rate", "algId": 1, "defaultValue": 0.5, "min": 0.1, "max": 10.0, "step": 0.1, "unit": "Hz", "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bias", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "115": {
      "name": "AC G",
      "descriptionEn": "Simulatore di chitarra acustica per chitarra elettrica.",
      "alg": [
        { "name": "Body", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Top", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Mode", "algId": 3, "defaultValue": 2, "options": ["Standard", "Jumbo", "Enhanced", "Piezo"], "widgetType": 2 }
      ]
    },
    "116": {
      "name": "Octave",
      "descriptionEn": "Octaver polifonico: aggiunge un'ottava sotto e una sopra.",
      "alg": [
        { "name": "Low", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "High", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Dry", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "117": {
      "name": "Pitch",
      "descriptionEn": "Pitch shifter / armonizzatore polifonico a due voci.",
      "alg": [
        { "name": "High", "algId": 0, "defaultValue": 12, "min": 0, "max": 24, "step": 1, "widgetType": 0 },
        { "name": "Low Pitch", "algId": 1, "defaultValue": -12, "min": -24, "max": 0, "step": 1, "widgetType": 0 },
        { "name": "Dry", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "H-Vol", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "L-Vol", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "118": {
      "name": "Detune",
      "descriptionEn": "Detune: due voci leggermente scordate per un effetto simile al chorus.",
      "alg": [
        { "name": "Detune", "algId": 0, "defaultValue": -25, "min": -50, "max": 50, "unit": "cents", "step": 1, "widgetType": 0 },
        { "name": "Wet", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Dry", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "201": {
      "name": "Scream",
      "descriptionEn": "Overdrive a medi pronunciati (sullo stile dell'Ibanez TS-808 Tube Screamer).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 40, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone", "algId": 1, "defaultValue": 70, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "202": {
      "name": "Butter OD",
      "descriptionEn": "Overdrive a due controlli, caldo e trasparente.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 40, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "203": {
      "name": "JP Dist",
      "descriptionEn": "Distorsione classica a tre controlli, dal crunch al lead.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "204": {
      "name": "Shark",
      "descriptionEn": "Distorsione ad alto guadagno e compatta (sullo stile del MI Audio Crunch Box).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "205": {
      "name": "Dark Mouse",
      "descriptionEn": "Distorsione con filtro, dal ruvido al fuzz (sullo stile del ProCo RAT).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Filter", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "206": {
      "name": "Grey Fuzz",
      "descriptionEn": "Fuzz al germanio d'epoca (sullo stile del Tone Bender Mk II).",
      "alg": [
        { "name": "Fuzz", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "207": {
      "name": "Red Fuzz",
      "descriptionEn": "Fuzz tondo e dinamico, risponde al volume della chitarra (sullo stile del Fuzz Face).",
      "alg": [
        { "name": "Fuzz", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "208": {
      "name": "Bass Drive",
      "descriptionEn": "Overdrive per basso con miscela del segnale pulito ed equalizzazione.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Blend", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "301": {
      "name": "TWD Deluxe",
      "descriptionEn": "Combo tweed anni '50 a basso wattaggio (sullo stile del Fender Tweed Deluxe).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "302": {
      "name": "B-Man N",
      "descriptionEn": "Tweed 4x10 anni '50, canale Normal (sullo stile del Fender Bassman '59).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "303": {
      "name": "Dark Twin",
      "descriptionEn": "Combo pulito americano anni '60 (sullo stile del Fender Twin Reverb '65).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 35, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 40, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 60, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bright", "algId": 5, "defaultValue": 1, "widgetType": 1 }
      ]
    },
    "304": {
      "name": "Voks 30N",
      "descriptionEn": "Combo britannico in classe A, canale Normal (sullo stile del Vox AC30).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone Cut", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bright", "algId": 3, "defaultValue": 0, "widgetType": 1 }
      ]
    },
    "305": {
      "name": "Jazz 120",
      "descriptionEn": "Combo a transistor con pulito cristallino (sullo stile del Roland Jazz Chorus).",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bright", "algId": 4, "defaultValue": 0, "widgetType": 1 }
      ]
    },
    "306": {
      "name": "Brit 45",
      "descriptionEn": "Testata britannica anni '60, canale Normal (sullo stile del Marshall JTM45).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 25, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 65, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 45, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 65, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "307": {
      "name": "Brit 50JP",
      "descriptionEn": "Testata britannica con canali collegati in parallelo (sullo stile del Marshall JTM50).",
      "alg": [
        { "name": "Gain 1", "algId": 0, "defaultValue": 40, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Gain 2", "algId": 6, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "308": {
      "name": "Brit 800",
      "descriptionEn": "Testata rock britannica anni '80 (sullo stile del Marshall JCM800).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "309": {
      "name": "B-Man B",
      "descriptionEn": "Tweed 4x10 anni '50, canale Bright (sullo stile del Fender Bassman '59).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 35, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "310": {
      "name": "Voks 30TB",
      "descriptionEn": "Combo britannico in classe A, canale Top Boost (sullo stile del Vox AC30).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Tone Cut", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Char", "algId": 5, "defaultValue": 0, "options": ["Cool", "Hot"], "widgetType": 2 }
      ]
    },
    "311": {
      "name": "Sol 100 OD",
      "descriptionEn": "Testata high gain americana, canale crunch (sullo stile del Soldano SLO100).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "312": {
      "name": "Dizzy VH",
      "descriptionEn": "Testata tedesca high gain, terzo canale (sullo stile del Diezel VH4).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "313": {
      "name": "Eng 120",
      "descriptionEn": "Testata tedesca moderna ad alto guadagno (sullo stile dell'ENGL Savage 120).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "314": {
      "name": "Halen 51",
      "descriptionEn": "Testata metal americana, canale lead (sullo stile del Peavey 5150).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 6, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "315": {
      "name": "Sol 100 LD",
      "descriptionEn": "Testata high gain americana, canale overdrive (sullo stile del Soldano SLO100).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "316": {
      "name": "Calif DualV",
      "descriptionEn": "Testata a raddrizzatore, modalità Vintage (sullo stile del Mesa/Boogie Dual Rectifier).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "317": {
      "name": "Calif DualM",
      "descriptionEn": "Testata a raddrizzatore, modalità Modern (sullo stile del Mesa/Boogie Dual Rectifier).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "318": {
      "name": "Eng Power",
      "descriptionEn": "Testata tedesca molto aggressiva, canale lead (sullo stile dell'ENGL Powerball II).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "319": {
      "name": "Flyman B1+",
      "descriptionEn": "Testata boutique di gusto britannico, canale HBE (sullo stile del Friedman BE-100).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "320": {
      "name": "Bog XT",
      "descriptionEn": "Testata high gain dal suono infuocato, canale rosso (sullo stile del Bogner Ecstasy).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Pres", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "321": {
      "name": "A BassVT",
      "descriptionEn": "Testata per basso valvolare classica (sullo stile dell'Ampeg SVT).",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "MidFreq", "algId": 3, "defaultValue": 1, "options": ["220Hz", "450Hz", "800Hz", "1.6kHz", "3kHz"], "widgetType": 2 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "322": {
      "name": "Voks Bass",
      "descriptionEn": "Ampli per basso britannico d'epoca (sullo stile del Vox AC-100).",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "401": {
      "name": "TWD 1x8",
      "descriptionEn": "Cassa 1x8 d'epoca, piccola e mediosa.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "402": {
      "name": "TWD-P 1x10",
      "descriptionEn": "Cassa 1x10 d'epoca, compatta e brillante.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "403": {
      "name": "Viblux 1x12",
      "descriptionEn": "Cassa 1x12 americana d'epoca.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "404": {
      "name": "Voks 1x12",
      "descriptionEn": "Cassa 1x12 britannica d'epoca.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "405": {
      "name": "TWD 2x12",
      "descriptionEn": "Cassa tweed 2x10.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "406": {
      "name": "Double 2x12",
      "descriptionEn": "Cassa 2x12 americana d'epoca, aperta e brillante.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "407": {
      "name": "Star 2x12",
      "descriptionEn": "Cassa 2x12 boutique americana.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "408": {
      "name": "Jazz 2x12",
      "descriptionEn": "Cassa 2x12 del classico combo a transistor stereo.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "409": {
      "name": "BritGN 2x12",
      "descriptionEn": "Cassa britannica 2x12.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "410": {
      "name": "BritGN 4x12",
      "descriptionEn": "Cassa britannica 4x12 d'epoca con coni di tipo Greenback.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "411": {
      "name": "Bog 4x12",
      "descriptionEn": "Cassa 4x12 per high gain, compatta e piena.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "412": {
      "name": "Dizzy 4x12",
      "descriptionEn": "Cassa 4x12 tedesca, bassi profondi.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "413": {
      "name": "Halen 4x12",
      "descriptionEn": "Cassa 4x12 da metal americano.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "414": {
      "name": "Sol 4x12",
      "descriptionEn": "Cassa 4x12 americana high gain.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "415": {
      "name": "Dual 4x12",
      "descriptionEn": "Cassa 4x12 a raddrizzatore, bassi stretti e potenti.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "416": {
      "name": "User IR 1",
      "descriptionEn": "Risposta all'impulso (IR) caricata dall'utente.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "417": {
      "name": "User IR 2",
      "descriptionEn": "Risposta all'impulso (IR) caricata dall'utente.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "418": {
      "name": "User IR 3",
      "descriptionEn": "Risposta all'impulso (IR) caricata dall'utente.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "419": {
      "name": "User IR 4",
      "descriptionEn": "Risposta all'impulso (IR) caricata dall'utente.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "420": {
      "name": "User IR 5",
      "descriptionEn": "Risposta all'impulso (IR) caricata dall'utente.",
      "alg": [
        { "name": "Vol", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "501": {
      "name": "GT EQ 1",
      "descriptionEn": "Equalizzatore a 5 bande per chitarra.",
      "alg": [
        { "name": "125Hz", "algId": 0, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "400Hz", "algId": 1, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "800Hz", "algId": 2, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "1.6kHz", "algId": 3, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "4kHz", "algId": 4, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "Vol", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "502": {
      "name": "GT EQ 2",
      "descriptionEn": "Equalizzatore a 5 bande per chitarra, frequenze alternative.",
      "alg": [
        { "name": "100Hz", "algId": 0, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "500Hz", "algId": 1, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "1kHz", "algId": 2, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "3kHz", "algId": 3, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "6kHz", "algId": 4, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "Vol", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "503": {
      "name": "Bass EQ",
      "descriptionEn": "Equalizzatore a 5 bande per basso.",
      "alg": [
        { "name": "50Hz", "algId": 0, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "120Hz", "algId": 1, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "400Hz", "algId": 2, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "800Hz", "algId": 3, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "4.5kHz", "algId": 4, "defaultValue": 0, "min": -50, "max": 50, "step": 1, "widgetType": 3 },
        { "name": "Vol", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "701": {
      "name": "Pure",
      "descriptionEn": "Delay digitale pulito e preciso.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "702": {
      "name": "Slap",
      "descriptionEn": "Slapback: una ripetizione corta in stile rockabilly.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 150, "min": 20, "max": 300, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "703": {
      "name": "Warm",
      "descriptionEn": "Delay caldo con ripetizioni morbide.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "704": {
      "name": "Mag",
      "descriptionEn": "Eco a nastro a stato solido.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "705": {
      "name": "Tube",
      "descriptionEn": "Eco a nastro valvolare, ripetizioni sature.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "706": {
      "name": "Reverse",
      "descriptionEn": "Delay al contrario: le ripetizioni suonano rovesciate.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 500, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "707": {
      "name": "Analog",
      "descriptionEn": "Delay da rack digitale anni '80.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "708": {
      "name": "Sweep",
      "descriptionEn": "Delay con filtro che si muove sulle ripetizioni.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 1000, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "S-Depth", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "S-Rate", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "709": {
      "name": "Ping Pong",
      "descriptionEn": "Delay stereo che rimbalza tra sinistra e destra.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 20, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Time", "algId": 1, "defaultValue": 500, "min": 20, "max": 500, "unit": "ms", "step": 1, "widgetType": 0 },
        { "name": "F.Back", "algId": 2, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "801": {
      "name": "Air",
      "descriptionEn": "Riverbero arioso con code naturali.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Damp", "algId": 4, "defaultValue": 0, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "802": {
      "name": "Room",
      "descriptionEn": "Riverbero di una stanza.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "803": {
      "name": "Hall",
      "descriptionEn": "Riverbero di una sala da concerto.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "804": {
      "name": "Church",
      "descriptionEn": "Riverbero di una chiesa, code lunghe.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "805": {
      "name": "Plate 1",
      "descriptionEn": "Riverbero a piastra grande.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "806": {
      "name": "Plate 2",
      "descriptionEn": "Riverbero a piastra d'epoca.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Damp", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "807": {
      "name": "Spring",
      "descriptionEn": "Riverbero a molla d'epoca.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "808": {
      "name": "Light",
      "descriptionEn": "Riverbero brillante e rigoglioso.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "809": {
      "name": "Ocean",
      "descriptionEn": "Riverbero enorme e profondo.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "810": {
      "name": "Dream",
      "descriptionEn": "Riverbero modulato, dolce e ampio.",
      "alg": [
        { "name": "Mix", "algId": 0, "defaultValue": 30, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Decay", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Damp", "algId": 4, "defaultValue": 0, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Mod", "algId": 5, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "901": {
      "name": "User Profile 1",
      "descriptionEn": "Profilo ampli Clone caricato dall'utente, con EQ a 3 bande.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "902": {
      "name": "User Profile 2",
      "descriptionEn": "Profilo ampli Clone caricato dall'utente, con EQ a 3 bande.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "903": {
      "name": "User Profile 3",
      "descriptionEn": "Profilo ampli Clone caricato dall'utente, con EQ a 3 bande.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "904": {
      "name": "User Profile 4",
      "descriptionEn": "Profilo ampli Clone caricato dall'utente, con EQ a 3 bande.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    },
    "905": {
      "name": "User Profile 5",
      "descriptionEn": "Profilo ampli Clone caricato dall'utente, con EQ a 3 bande.",
      "alg": [
        { "name": "Gain", "algId": 0, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Vol", "algId": 1, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Bass", "algId": 2, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Middle", "algId": 3, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 },
        { "name": "Treble", "algId": 4, "defaultValue": 50, "min": 0, "max": 100, "step": 1, "widgetType": 0 }
      ]
    }
  },
  "modules": [
    { "name": "NR", "moduleId": 0, "effects": [1] },
    { "name": "FX1", "moduleId": 1, "effects": [101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115] },
    { "name": "DRV", "moduleId": 2, "effects": [201, 202, 203, 204, 205, 206, 207, 208] },
    { "name": "AMP", "moduleId": 3, "effects": [301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322] },
    { "name": "IR", "moduleId": 4, "effects": [401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420] },
    { "name": "EQ", "moduleId": 5, "effects": [501, 502, 503] },
    { "name": "FX2", "moduleId": 6, "effects": [101, 102, 103, 104, 116, 117, 118, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114] },
    { "name": "DLY", "moduleId": 7, "effects": [701, 702, 703, 704, 705, 706, 707, 708, 709] },
    { "name": "RVB", "moduleId": 8, "effects": [801, 802, 803, 804, 805, 806, 807, 808, 809, 810] },
    { "name": "Clone", "moduleId": 9, "effects": [901, 902, 903, 904, 905] }
  ]
        };