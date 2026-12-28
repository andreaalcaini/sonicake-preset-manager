# Note sulle licenze di terze parti

SonicStudio (sito e compiler) è distribuito con licenza MIT (vedi [LICENSE](LICENSE)). Questo file elenca i
componenti di terze parti inclusi nel sito compilato e nell'immagine Docker, con la loro licenza. I testi completi
sono nei pacchetti indicati (e su https://spdx.org/licenses/).

## Sito (frontend/dist)

Il sito non ha dipendenze npm a runtime: il bundle contiene solo codice del repository e il CSS generato da
strumenti di build.

| Componente | Licenza | Note |
|---|---|---|
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) 3.x | MIT, © Tailwind Labs, Inc. | stili di base (preflight) nel CSS compilato |
| [modern-normalize](https://github.com/sindresorhus/modern-normalize) | MIT, © Sindre Sorhus | incluso nel preflight di Tailwind |
| [Vite](https://github.com/vitejs/vite) 6.x | MIT, © VoidZero Inc. e contributori | piccoli helper di runtime (modulepreload) nel bundle |
| Font 5x7 di [Adafruit GFX](https://github.com/adafruit/Adafruit-GFX-Library) (`glcdfont.c`) | BSD-2-Clause, © 2012 Adafruit Industries | caratteri del display in `pedal-screen.js` |

Strumenti usati solo in sviluppo e test (non distribuiti): Vite, @vitejs/plugin-basic-ssl, PostCSS, Autoprefixer,
puppeteer-core, concurrently, tutti MIT (puppeteer-core Apache-2.0).

## Logo e marchio TONE3000

`frontend/public/assets/tone3000/` contiene il logo e il marchio T3K ufficiali di TONE3000, usati come richiesto dai
[termini dell'API](https://www.tone3000.com/api/terms) per l'attribuzione "Powered by TONE3000". Sono marchi di
TONE3000 e non sono coperti dalla licenza MIT di questo repository.

## Immagine Docker (compiler)

| Componente | Licenza |
|---|---|
| Python 3.12 (immagine ufficiale `python:3.12-slim-bookworm`, Debian) | PSF-2.0; pacchetti Debian con le rispettive licenze |
| [Flask](https://github.com/pallets/flask) 3.1 | BSD-3-Clause |
| [Werkzeug](https://github.com/pallets/werkzeug) 3.1 | BSD-3-Clause |
| [Jinja2](https://github.com/pallets/jinja) 3.1 | BSD-3-Clause |
| [MarkupSafe](https://github.com/pallets/markupsafe) 3.0 | BSD-3-Clause |
| [itsdangerous](https://github.com/pallets/itsdangerous) 2.2 | BSD-3-Clause |
| [click](https://github.com/pallets/click) 8.x | BSD-3-Clause |
| [blinker](https://github.com/pallets-eco/blinker) 1.9 | MIT |
| [waitress](https://github.com/Pylons/waitress) 3.0 | ZPL-2.1 |
| Runtime bionic di Android (linker64, libc, libm, libdl) da AOSP ([redroid](https://github.com/remote-android/redroid-doc)) | Apache-2.0 (AOSP), BSD per parti di bionic |
| Android NDK (solo per compilare `nam2clo`, non incluso) | Apache-2.0 |

## File non inclusi

I file di Sonicake (`5868USB.dll`, `lib5868USB.so`, `libc++_shared.so`, `nam_input_wav.wav`) sono proprietari:
non sono nel repository né nell'immagine. Chi li usa li estrae dalla propria copia del software Sonicake
(`backend/nam2clo/extract-vendor.ps1`) e li monta in `data/vendor/`.

Sonicake, SonicLink e i nomi degli ampli e degli effetti citati nelle descrizioni sono marchi dei rispettivi
proprietari. SonicStudio è un progetto indipendente, non affiliato a Sonicake né a TONE3000.
