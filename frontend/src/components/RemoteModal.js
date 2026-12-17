/**
 * "Looper e comandi": the pedal's standard MIDI Control Change map (stock firmware V1.0.6, EDITOR.md of
 * SmartBox §3.1) as buttons: looper, tap tempo, CTRL1/CTRL2, expression, tuner page. Nothing is saved:
 * every button acts live, like the footswitches.
 */
import { connection } from '../core/connection.js';
import { presetEngine } from '../core/preset-engine.js';
import { notify } from './ui-feedback.js';

export const REMOTE_CC = {
  tuner: 58, looperPage: 59, looperRec: 60, looperPlay: 62, looperDelete: 64,
  looperRecVol: 65, looperPlayVol: 66, tap: 70, ctrl1: 71, ctrl2: 72, exp: 11
};

function el(tag, cls = '', content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (Array.isArray(content)) n.append(...content.filter(Boolean));
  else if (content !== undefined && content !== null) n.textContent = String(content);
  return n;
}

/** Tap tempo as the pedal computes it (60000 / interval), averaged over the last taps; null until 2 taps */
export class TapTempo {
  constructor() { this.taps = []; }
  tap(now = performance.now()) {
    if (this.taps.length && now - this.taps[this.taps.length - 1] > 2000) this.taps = [];
    this.taps.push(now);
    if (this.taps.length > 5) this.taps.shift();
    if (this.taps.length < 2) return null;
    const span = (this.taps[this.taps.length - 1] - this.taps[0]) / (this.taps.length - 1);
    return Math.round(60000 / span);
  }
}

export class RemoteModal {
  constructor(overlay) {
    this.overlay = overlay;
    this.tapTempo = new TapTempo();
    this.toggles = { tuner: false, looperPage: false };
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
  }

  open() {
    if (!connection.isConnected) { notify('Collega prima la pedaliera via USB o Bluetooth.', 'warning'); return; }
    this.render();
    this.overlay.classList.add('active');
  }

  close() { this.overlay.classList.remove('active'); }

  async send(cc, value) {
    if (!connection.isConnected) { notify('Pedaliera non connessa.', 'warning'); return false; }
    if (presetEngine.isBusyWithPedal()) { notify('La pedaliera sta scrivendo: riprova tra poco.', 'warning'); return false; }
    return connection.sendControlChange(cc, value);
  }

  button(label, title, onClick, cls = '') {
    const b = el('button', `cp-btn rm-btn ${cls}`, label);
    b.title = title;
    b.addEventListener('click', onClick);
    return b;
  }

  slider(label, cc, initial = 50) {
    const out = el('output', 'cp-value', initial);
    const input = el('input', 'cp-range');
    Object.assign(input, { type: 'range', min: 0, max: 100, step: 1, value: initial });
    input.setAttribute('aria-label', label);
    let timer = null;
    input.addEventListener('input', () => {
      out.textContent = input.value;
      clearTimeout(timer);
      timer = setTimeout(() => this.send(cc, Number(input.value)), 40); // at most one CC every 40 ms while dragging
    });
    return el('label', 'cp-param', [el('span', 'cp-param-name', label), input, out]);
  }

  toggle(key, cc, labelOn, labelOff, title) {
    const b = this.button(this.toggles[key] ? labelOn : labelOff, title, async () => {
      const next = !this.toggles[key];
      if (await this.send(cc, next ? 127 : 0)) {
        this.toggles[key] = next;
        b.textContent = next ? labelOn : labelOff;
        b.classList.toggle('active', next);
      }
    }, this.toggles[key] ? 'active' : '');
    return b;
  }

  render() {
    this.overlay.innerHTML = '';
    const close = el('button', 'cp-close', '✕');
    close.setAttribute('aria-label', 'Chiudi');
    close.addEventListener('click', () => this.close());

    const bpm = el('output', 'rm-bpm', '— BPM');
    const tap = this.button('TAP', 'Tap tempo (CC 70): tocca a tempo', async () => {
      const value = this.tapTempo.tap();
      if (await this.send(REMOTE_CC.tap, 127) && value) bpm.textContent = `${value} BPM`;
    }, 'rm-tap');

    const section = (title, children) => el('section', 'rm-section', [el('h4', 'rm-title', title), el('div', 'rm-row', children)]);
    const body = el('div', 'cp-body', [
      section('Looper', [
        this.toggle('looperPage', REMOTE_CC.looperPage, 'Chiudi looper', 'Apri looper', 'Pagina del looper sulla pedaliera (CC 59)'),
        this.button('● Registra', 'Registra / sovraincidi (CC 60)', () => this.send(REMOTE_CC.looperRec, 127), 'rm-rec'),
        this.button('▶︎ / ■', 'Play / stop (CC 62)', () => this.send(REMOTE_CC.looperPlay, 127)),
        this.button('Cancella', 'Cancella il loop (CC 64)', () => this.send(REMOTE_CC.looperDelete, 127))
      ]),
      el('div', 'rm-sliders', [
        this.slider('Volume registrazione', REMOTE_CC.looperRecVol),
        this.slider('Volume riproduzione', REMOTE_CC.looperPlayVol)
      ]),
      section('Tempo', [tap, bpm]),
      section('Footswitch e pedale', [
        this.button('CTRL 1', 'Footswitch CTRL 1 (CC 71)', () => this.send(REMOTE_CC.ctrl1, 127)),
        this.button('CTRL 2', 'Footswitch CTRL 2 (CC 72)', () => this.send(REMOTE_CC.ctrl2, 127)),
        this.toggle('tuner', REMOTE_CC.tuner, 'Chiudi accordatore', 'Accordatore', 'Accordatore della pedaliera (CC 58)')
      ]),
      el('div', 'rm-sliders', [this.slider('Pedale d\'espressione', REMOTE_CC.exp)])
    ]);

    const dialog = el('div', 'cp-dialog rm-dialog', [
      el('div', 'cp-head', [
        el('div', '', [
          el('h3', 'cp-title', 'Looper e comandi'),
          el('p', 'cp-sub', 'Comandi MIDI standard, come i footswitch: agiscono subito e non si salvano nel preset.')
        ]),
        close
      ]),
      body
    ]);
    this.overlay.append(dialog);
  }
}
