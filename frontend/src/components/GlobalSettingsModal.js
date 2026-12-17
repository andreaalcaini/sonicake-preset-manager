/**
 * "Impostazioni della pedaliera": master volume and the four global levels, read from the pedal (12 10)
 * and written with the captured 11 11 commands of the command library. Global settings are saved by the
 * pedal itself: they do not belong to a preset.
 */
import { connection } from '../core/connection.js';
import { presetEngine } from '../core/preset-engine.js';
import { notify } from './ui-feedback.js';

const LEVELS = [
  ['inputLevel', 'Livello ingresso'],
  ['fxRecLevel', 'Registrazione FX (USB)'],
  ['monitorLevel', 'Monitor'],
  ['btRecLevel', 'Registrazione Bluetooth']
];

function el(tag, cls = '', content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (Array.isArray(content)) n.append(...content.filter(Boolean));
  else if (content !== undefined && content !== null) n.textContent = String(content);
  return n;
}

export class GlobalSettingsModal {
  constructor(overlay) {
    this.overlay = overlay;
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    presetEngine.onGlobalSettings(() => { if (this.overlay.classList.contains('active') && !this.dragging) this.render(); });
  }

  async open() {
    if (!connection.isConnected) { notify('Collega prima la pedaliera via USB o Bluetooth.', 'warning'); return; }
    this.render(true);
    this.overlay.classList.add('active');
    const g = await presetEngine.readGlobalSettings();
    if (!g) this.render(false, 'La pedaliera non ha risposto alla lettura: i valori mostrati sono quelli ricordati dal sito.');
  }

  close() { this.overlay.classList.remove('active'); }

  slider(label, value, min, max, unit, onChange) {
    const fmt = (v) => (unit === 'dB' && v > 0 ? `+${v}` : String(v)) + (unit ? ` ${unit}` : '');
    const known = Number.isInteger(value);
    const out = el('output', 'cp-value', known ? fmt(value) : '—');
    const input = el('input', 'cp-range');
    Object.assign(input, { type: 'range', min, max, step: 1, value: known ? value : (min + max) / 2 });
    input.setAttribute('aria-label', label);
    input.addEventListener('pointerdown', () => { this.dragging = true; });
    input.addEventListener('change', () => { this.dragging = false; });
    input.addEventListener('input', () => {
      if (presetEngine.isBusyWithPedal()) return;
      out.textContent = fmt(Number(input.value));
      onChange(Number(input.value));
    });
    return el('label', 'cp-param', [el('span', 'cp-param-name', label), input, out]);
  }

  render(loading = false, warning = '') {
    this.overlay.innerHTML = '';
    const g = presetEngine.globalSettings || {};
    const close = el('button', 'cp-close', '✕');
    close.setAttribute('aria-label', 'Chiudi');
    close.addEventListener('click', () => this.close());
    const body = el('div', 'cp-body', [
      loading ? el('p', 'cp-note small', 'Lettura dalla pedaliera…') : null,
      warning ? el('p', 'cp-note small', warning) : null,
      el('section', 'rm-section', [
        el('h4', 'rm-title', 'Volume'),
        el('div', 'rm-sliders', [
          this.slider('Volume master', presetEngine.masterVolume, 0, 100, '', (v) => presetEngine.setMasterVolume(v, true))
        ])
      ]),
      el('section', 'rm-section', [
        el('h4', 'rm-title', 'Livelli'),
        el('div', 'rm-sliders', LEVELS.map(([key, label]) => this.slider(label, g[key], -20, 20, 'dB', (v) => presetEngine.setGlobalLevel(key, v))))
      ])
    ]);
    this.overlay.append(el('div', 'cp-dialog rm-dialog', [
      el('div', 'cp-head', [
        el('div', '', [
          el('h3', 'cp-title', 'Impostazioni della pedaliera'),
          el('p', 'cp-sub', 'Valori globali, uguali per tutti i preset: la pedaliera li salva da sola.')
        ]),
        close
      ]),
      body
    ]));
  }
}
