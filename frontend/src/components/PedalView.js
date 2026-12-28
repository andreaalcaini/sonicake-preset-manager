/**
 * "Pedaliera interattiva": the pedal drawn from above, to be used like the real one. Original artwork (SVG
 * plus a canvas for the display), no manufacturer logo. The behaviour is in core/pedal-panel.js.
 */
import { connection } from '../core/connection.js';
import { presetEngine } from '../core/preset-engine.js';
import { PedalPanel } from '../core/pedal-panel.js';
import { firmware, firmwareLabel } from '../core/firmware.js';
import { cherryPi, FS_COLORS } from '../core/cherrypi.js';
import { onSlotCountChange, setSlotCounts } from '../core/user-slots.js';
import { notify } from './ui-feedback.js';
import { drawScreen, SCREEN_W, SCREEN_H } from './pedal-screen.js';

// Looks that can be tried without a pedal (development page and preview)
const SKINS = [['stock', 'Originale', 5], ['cherrypi', 'CherryPi', 5], ['cherrypi', 'CherryPi 10+10', 10]];
const HOLD_MS = 450;
const BLOCKS = ['NR', 'FX1', 'DRV', 'AMP', 'IR', 'EQ', 'FX2', 'DLY', 'RVB'];
const DEFAULT_HINT = 'Tocca un blocco per accenderlo o spegnerlo, tienilo premuto per aprirne i parametri. Gira la manopola trascinandola o con la rotella del mouse.';

/** Knurled cap: a circle with twelve finger notches */
function knobPath(r, notches = 12, depth = 7) {
  const pts = [];
  for (let i = 0; i < 180; i++) {
    const a = i / 180 * Math.PI * 2;
    const rr = r - depth * Math.max(0, Math.cos(a * notches)) ** 5;
    pts.push(`${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

const blockShape = (i) => {
  const x = 111 + i * 124.7; const y = 579; const w = 107; const h = 42; const r = 20; const s = 3;
  const l = i === 0 ? r : s; const q = i === 8 ? r : s;
  return `M${x + l} ${y}H${x + w - q}a${q} ${q} 0 0 1 ${q} ${q}V${y + h - q}a${q} ${q} 0 0 1 ${-q} ${q}H${x + l}a${l} ${l} 0 0 1 ${-l} ${-l}V${y + l}a${l} ${l} 0 0 1 ${l} ${-l}Z`;
};

const smallKey = (id, label, cx, cy, title) => `
  <g class="pv-ctl pv-key" data-ctl="${id}" role="button" tabindex="0" aria-label="${label}"><title>${title}</title>
    <rect class="pv-hit" x="${cx - 74}" y="${cy - 34}" width="148" height="98"/>
    <rect x="${cx - 56}" y="${cy - 24}" width="112" height="48" rx="21" fill="#000"/>
    <g class="pv-cap">
      <rect x="${cx - 53}" y="${cy - 21}" width="106" height="42" rx="18" fill="url(#pvKey)"/>
      <rect class="pv-lit" x="${cx - 53}" y="${cy - 21}" width="106" height="42" rx="18" fill="url(#pvLed)"/>
      <ellipse cx="${cx - 38}" cy="${cy - 2}" rx="7" ry="13" fill="#fff" opacity=".22"/><ellipse cx="${cx + 40}" cy="${cy - 2}" rx="5" ry="12" fill="#fff" opacity=".14"/>
      <rect x="${cx - 40}" y="${cy - 19}" width="80" height="5" rx="2.5" fill="#fff" opacity=".13"/>
    </g>
    <text x="${cx}" y="${cy + 58}" class="pv-label">${label}</text>
  </g>`;

const footswitch = (id, cx, label, title) => `
  <g class="pv-ctl pv-foot" data-ctl="${id}" role="button" tabindex="0" aria-label="${label}"><title>${title}</title>
    <circle class="pv-hit" cx="${cx}" cy="915" r="118"/>
    <circle cx="${cx}" cy="915" r="150" fill="url(#pvHalo)" class="pv-halo"/>
    <circle cx="${cx}" cy="919" r="93" fill="#0b0b0c"/>
    <circle cx="${cx}" cy="915" r="90" fill="#6d6f78"/>
    <circle class="pv-ring" cx="${cx}" cy="915" r="90" fill="url(#pvRing)"/>
    <circle cx="${cx}" cy="915" r="89" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
    <circle cx="${cx}" cy="917" r="69" fill="#15161a"/>
    <g class="pv-cap" style="transform-origin:${cx}px 915px">
      <circle cx="${cx}" cy="915" r="65" fill="url(#pvMetal)"/>
      <circle cx="${cx}" cy="915" r="65" fill="url(#pvMetalEdge)"/>
      <ellipse cx="${cx}" cy="880" rx="41" ry="20" fill="url(#pvShine)"/>
      <ellipse cx="${cx}" cy="962" rx="34" ry="9" fill="#fff" opacity=".16"/>
    </g>
  </g>`;

const ARTWORK = `
<svg class="pv-art" viewBox="0 0 1328 1084" role="group" aria-label="Pedaliera">
  <defs>
    <linearGradient id="pvEdge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a7c80"/><stop offset=".12" stop-color="#4b4c50"/><stop offset=".5" stop-color="#2b2c2f"/><stop offset="1" stop-color="#131416"/></linearGradient>
    <linearGradient id="pvTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c4d51"/><stop offset=".1" stop-color="#434448"/><stop offset=".6" stop-color="#3c3d41"/><stop offset="1" stop-color="#36373a"/></linearGradient>
    <linearGradient id="pvSlope" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".12" stop-color="#000" stop-opacity=".28"/><stop offset=".6" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient>
    <radialGradient id="pvLight" cx=".3" cy="0" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".17"/><stop offset=".6" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <linearGradient id="pvGlass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17181a"/><stop offset=".25" stop-color="#0f1011"/><stop offset="1" stop-color="#0b0c0d"/></linearGradient>
    <linearGradient id="pvGlare" x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".42" stop-color="#fff" stop-opacity=".018"/><stop offset=".425" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="pvKey" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b5d61"/><stop offset=".45" stop-color="#37383b"/><stop offset="1" stop-color="#1f2022"/></linearGradient>
    <radialGradient id="pvLed" cx=".5" cy=".5" r=".62" gradientTransform="translate(0 .12) scale(1 .76)"><stop offset="0" stop-color="#ffe0a0"/><stop offset=".45" stop-color="#ffb43f"/><stop offset=".85" stop-color="#fb8a0c"/><stop offset="1" stop-color="#d96a00"/></radialGradient>
    <linearGradient id="pvBlockOff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4a2b"/><stop offset=".5" stop-color="#4f361f"/><stop offset="1" stop-color="#382515"/></linearGradient>
    <radialGradient id="pvGlow"><stop offset="0" stop-color="#ff8c14" stop-opacity=".5"/><stop offset=".55" stop-color="#ff7a00" stop-opacity=".16"/><stop offset="1" stop-color="#ff7a00" stop-opacity="0"/></radialGradient>
    <radialGradient id="pvKnobSide"><stop offset=".72" stop-color="#1d1e20"/><stop offset=".9" stop-color="#303134"/><stop offset="1" stop-color="#121314"/></radialGradient>
    <linearGradient id="pvKnobTop" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#5a5b5f"/><stop offset=".45" stop-color="#3a3b3e"/><stop offset="1" stop-color="#252628"/></linearGradient>
    <radialGradient id="pvShadow"><stop offset=".55" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="pvRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9e2fb"/><stop offset=".3" stop-color="#d9d0f4"/><stop offset=".55" stop-color="#c3ddf3"/><stop offset=".78" stop-color="#d6f2f4"/><stop offset="1" stop-color="#cfc5ee"/></linearGradient>
    <radialGradient id="pvHalo"><stop class="pv-hs" offset=".55" stop-opacity=".42"/><stop class="pv-hs" offset="1" stop-opacity="0"/></radialGradient>
    <linearGradient id="pvMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dadc"/><stop offset=".22" stop-color="#a5a6a9"/><stop offset=".46" stop-color="#58595c"/><stop offset=".58" stop-color="#47484a"/><stop offset=".8" stop-color="#85868a"/><stop offset="1" stop-color="#b4b5b8"/></linearGradient>
    <radialGradient id="pvMetalEdge"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
    <radialGradient id="pvShine"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <pattern id="pvGrain" width="160" height="160" patternUnits="userSpaceOnUse"><image class="pv-grain" width="160" height="160"/></pattern>
  </defs>

  <!-- Case -->
  <rect x="16" y="9" width="1296" height="1066" rx="98" fill="#08090a"/>
  <rect x="16" y="6" width="1296" height="1064" rx="96" fill="url(#pvEdge)"/>
  <rect x="29" y="18" width="1270" height="1040" rx="84" fill="url(#pvTop)"/>
  <path d="M29 676H1299V974a84 84 0 0 1-84 84H113a84 84 0 0 1-84-84Z" fill="url(#pvSlope)"/>
  <rect x="29" y="18" width="1270" height="1040" rx="84" fill="url(#pvLight)"/>
  <rect x="29" y="18" width="1270" height="1040" rx="84" fill="url(#pvGrain)" opacity=".5"/>
  <rect x="30" y="19" width="1268" height="1038" rx="83" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="2"/>

  <!-- Silk screen -->
  <text x="122" y="90" class="pv-brand">SONIC<tspan class="pv-brand2">STUDIO</tspan></text>
  <text x="1206" y="89" class="pv-model">PEDALIERA</text>

  <!-- Glass -->
  <rect x="101" y="111" width="1126" height="408" rx="21" fill="#000" opacity=".55"/>
  <rect x="103" y="113" width="1122" height="404" rx="19" fill="url(#pvGlass)"/>
  <rect x="103" y="113" width="1122" height="404" rx="19" fill="url(#pvGlare)"/>
  <path d="M112 513a19 19 0 0 0 10 4H1206a19 19 0 0 0 14-7" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>
  <rect x="487" y="173" width="354" height="292" rx="15" fill="#000" stroke="#1d1f21" stroke-width="2"/>

  <!-- VOL/VALUE -->
  <g class="pv-ctl pv-knob" data-ctl="knob" role="slider" tabindex="0" aria-label="VOL/VALUE" aria-valuemin="0" aria-valuemax="100"><title>Trascina in su o in giù, o usa la rotella. Clic: valore successivo</title>
    <circle class="pv-hit" cx="252" cy="228" r="102"/>
    <circle cx="256" cy="242" r="106" fill="url(#pvShadow)"/>
    <g transform="translate(252 226)">
      <g class="pv-turn"><path d="${knobPath(92)}" fill="url(#pvKnobSide)"/></g>
      <circle r="73" fill="#17181a"/>
      <circle r="71" fill="url(#pvKnobTop)"/>
      <circle r="71" fill="url(#pvGrain)" opacity=".6"/>
      <circle r="70" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
      <path d="M-62-62A88 88 0 0 1 30-83" fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="7" stroke-linecap="round"/>
    </g>
    <text x="252" y="354" class="pv-label">VOL/VALUE</text>
  </g>
  ${smallKey('exit', 'EXIT', 250, 420, 'Torna alla schermata principale')}
  ${smallKey('save', 'SAVE', 1033, 188, 'Salva il preset sulla pedaliera')}
  ${smallKey('global', 'GLOBAL', 1033, 295, 'Volume master e livelli')}
  ${smallKey('drum', 'DRUM', 1033, 402, 'Batteria dell’app')}

  <!-- Blocks -->
  ${BLOCKS.map((name, i) => {
    const cx = 164.5 + i * 124.7;
    return `
  <g class="pv-ctl pv-block" data-ctl="block" data-block="${i}" role="switch" tabindex="0" aria-label="${name}"><title>${name}: tocca per accendere o spegnere, tieni premuto per i parametri</title>
    <ellipse class="pv-lit" cx="${cx}" cy="602" rx="92" ry="52" fill="url(#pvGlow)"/>
    <rect class="pv-hit" x="${cx - 62}" y="546" width="124" height="130"/>
    <path d="${blockShape(i)}" fill="#0a0806" stroke="#0a0806" stroke-width="7"/>
    <g class="pv-cap">
      <path d="${blockShape(i)}" fill="url(#pvBlockOff)"/>
      <path class="pv-lit" d="${blockShape(i)}" fill="url(#pvLed)"/>
      <rect x="${cx - 40}" y="582" width="80" height="5" rx="2.5" fill="#fff" opacity=".28"/>
    </g>
    <rect class="pv-edit" x="${cx - 24}" y="668" width="48" height="5" rx="2.5"/>
    <text x="${cx}" y="658" class="pv-label pv-small">${name}</text>
  </g>`;
  }).join('')}

  <!-- Footswitches -->
  <g stroke="#e9eaec" stroke-width="2.5" fill="none"><path d="M302 780v32M302 1012v32M1026 780v32M1026 1012v32M410 911H918"/></g>
  <path d="M156 911l33-20v40ZM1172 911l-33-20v40Z" fill="#f2f3f4"/>
  ${footswitch('prev', 302, 'Preset precedente', 'Preset precedente (nel looper: registra)')}
  ${footswitch('next', 1026, 'Preset successivo', 'Preset successivo (nel looper: play / stop)')}
  <g class="pv-ctl pv-center" data-ctl="tuner" role="button" tabindex="0" aria-label="Accordatore; tieni premuto per il looper"><title>Tocca: accordatore. Tieni premuto: looper</title>
    <rect class="pv-hit" x="440" y="790" width="448" height="180" rx="16"/>
    <path d="M653 812v15a11 11 0 0 0 22 0v-15M664 838v20" fill="none" stroke="#f2f3f4" stroke-width="5"/>
    <text x="664" y="896" class="pv-label pv-small">TUNER</text>
    <text x="664" y="949" class="pv-label">HOLD FOR LOOPER</text>
  </g>
</svg>`;

/** Fine grain of the painted metal, made once */
function grain() {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  const d = g.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) {
    const light = Math.random() > 0.5;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = light ? 255 : 0;
    d.data[i + 3] = Math.random() * (light ? 34 : 70);
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL();
}

export class PedalView {
  /**
   * @param {HTMLElement} overlay
   * @param {{ onSave: () => void, onDrum: () => void, onCherryPi?: () => void, skins?: boolean }} actions  windows of the app opened by SAVE and DRUM,
   *   and by GLOBAL held on a CherryPi pedal; `skins` adds the choice of the look while no pedal is connected
   */
  constructor(overlay, { onSave, onDrum, onCherryPi = () => {}, skins = false }) {
    this.overlay = overlay;
    this.onSave = onSave;
    this.onDrum = onDrum;
    this.onCherryPi = onCherryPi;
    this.skins = skins;
    this.panel = new PedalPanel({ notify });
    this.angle = 0;
    this.build();
    const refresh = () => this.refresh();
    this.panel.onChange(refresh);
    presetEngine.onStateChange(refresh);
    presetEngine.onDirtyChange(refresh);
    presetEngine.onUserSlotsChange(refresh);
    presetEngine.onGlobalSettings(refresh);
    presetEngine.onPresetListChange(refresh);
    firmware.onChange(refresh);
    cherryPi.onChange(refresh);
    onSlotCountChange(refresh);
    connection.onStatusChange((status) => {
      // The pages of a pedal that is gone cannot be closed on it
      if (!status.isConnected && ['tuner', 'looper'].includes(this.panel.page)) this.panel.page = 'home';
      if (!status.isConnected) { this.panel.stomp = false; this.panel.macro = -1; }
      refresh();
    });
  }

  get isOpen() { return this.overlay.classList.contains('active'); }

  open() {
    this.overlay.classList.add('active');
    this.refresh();
    this.overlay.querySelector('[data-ctl="knob"]').focus({ preventScroll: true });
  }

  close() {
    this.panel.exit();
    this.overlay.classList.remove('active');
  }

  build() {
    this.overlay.innerHTML = `
      <div class="pv" role="dialog" aria-label="Pedaliera interattiva">
        <button class="cp-close pv-close" aria-label="Chiudi">✕</button>
        <canvas class="pv-lens" width="${SCREEN_W * 4}" height="${SCREEN_H * 4}" aria-hidden="true"></canvas>
        <div class="pv-pedal">${ARTWORK}<canvas class="pv-screen" width="${SCREEN_W * 4}" height="${SCREEN_H * 4}" role="img"></canvas></div>
        <p class="pv-hint">${DEFAULT_HINT}</p>
        ${this.skins ? `<div class="pv-skins" role="group" aria-label="Prova l’aspetto di un firmware"><span>Prova firmware:</span>${SKINS.map(([, label], i) => `<button data-skin="${i}">${label}</button>`).join('')}</div>` : ''}
      </div>`;
    this.overlay.querySelector('.pv-grain').setAttribute('href', grain());
    this.canvases = [...this.overlay.querySelectorAll('canvas')];
    this.turnEl = this.overlay.querySelector('.pv-turn');
    this.hintEl = this.overlay.querySelector('.pv-hint');
    this.overlay.querySelector('.pv-close').addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
    this.overlay.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (this.panel.page === 'home') this.close(); else this.panel.exit();
    });

    this.overlay.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => {
      const [skin, , slots] = SKINS[b.dataset.skin];
      this.panel.exit();
      this.panel.skinPreview = skin;
      this.panel.stomp = false;
      setSlotCounts({ Clone: slots, IR: slots });
      this.refresh();
    }));

    for (const canvas of this.canvases) canvas.addEventListener('click', (e) => this.tapScreen(canvas, e));

    const { panel } = this;
    const press = {
      exit: () => panel.exit(),
      save: () => { panel.flush(); this.onSave(); },
      global: () => panel.openGlobal(),
      drum: () => this.onDrum(),
      prev: () => panel.footswitch(-1),
      next: () => panel.footswitch(1),
      tuner: () => panel.openPedalPage('tuner'),
      block: (el) => panel.toggleBlock(Number(el.dataset.block))
    };
    const hold = {
      global: () => {
        if (connection.isConnected && panel.isCherryPi()) { panel.flush(); this.onCherryPi(); } else panel.openGlobal();
      },
      tuner: () => panel.openPedalPage('looper'),
      block: (el) => panel.editBlock(Number(el.dataset.block))
    };
    this.overlay.querySelectorAll('.pv-ctl:not(.pv-knob)').forEach(el => this.bindKey(el, () => press[el.dataset.ctl](el), hold[el.dataset.ctl] && (() => hold[el.dataset.ctl](el))));
    this.bindKnob(this.overlay.querySelector('.pv-knob'));
  }

  /** Press on release, hold after HOLD_MS; right click and Shift+Enter also hold */
  bindKey(el, onPress, onHold) {
    let timer = null;
    let armed = false;
    const release = () => { clearTimeout(timer); el.classList.remove('down'); };
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      armed = true;
      el.classList.add('down');
      if (onHold) timer = setTimeout(() => { armed = false; onHold(); }, HOLD_MS);
    });
    el.addEventListener('pointerup', () => { release(); if (armed) { armed = false; onPress(); } });
    for (const type of ['pointerleave', 'pointercancel']) el.addEventListener(type, () => { release(); armed = false; });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      // A long touch also raises contextmenu: there the timer decides
      if (onHold && e.pointerType !== 'touch') onHold();
    });
    el.addEventListener('keydown', (e) => {
      if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      if (e.shiftKey && onHold) onHold(); else onPress();
    });
  }

  bindKnob(el) {
    let drag = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, rest: 0, moved: false };
      el.classList.add('down');
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const d = (drag.y - e.clientY) + (e.clientX - drag.x);
      if (!drag.moved && Math.abs(d) < 4) return;
      drag.moved = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      const row = this.panel.knobTarget();
      // The whole range in about 220 px, a list of models or options one step every 16 px at least
      const perStep = row.text ? 16 : Math.min(16, 220 * row.step / (row.max - row.min));
      drag.rest += d / perStep;
      const steps = Math.trunc(drag.rest);
      drag.rest -= steps;
      this.turn(steps);
    });
    const end = (e) => {
      if (!drag) return;
      const click = !drag.moved && e.type === 'pointerup';
      drag = null;
      el.classList.remove('down');
      if (click && this.panel.rows().length) this.panel.stepRow(1);
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    let wheelRest = 0;
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      // One step per notch; a trackpad sends many small deltas
      wheelRest -= e.deltaMode ? Math.sign(e.deltaY) : e.deltaY / 100;
      const steps = Math.trunc(wheelRest * 1.001);
      wheelRest -= steps;
      this.turn(steps);
    }, { passive: false });
    el.addEventListener('keydown', (e) => {
      const steps = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (steps) { e.preventDefault(); this.turn(steps); }
      if ((e.key === 'Enter' || e.key === ' ') && this.panel.rows().length) { e.preventDefault(); this.panel.stepRow(1); }
    });
  }

  turn(steps) {
    if (!steps) return;
    this.angle += Math.max(-30, Math.min(30, steps * 4));
    this.turnEl.setAttribute('transform', `rotate(${this.angle})`);
    this.panel.turn(steps);
  }

  tapScreen(canvas, e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * SCREEN_W;
    const y = (e.clientY - r.top) / r.height * SCREEN_H;
    const area = this.areas.find(a => x >= a.x && x < a.x + a.w && y >= a.y && y < a.y + a.h);
    if (!area) return;
    if (area.action === 'row') this.panel.selectRow(area.arg);
    else this.panel[area.action](area.arg);
  }

  refresh() {
    if (!this.isOpen || this.frame) return;
    this.frame = requestAnimationFrame(() => { this.frame = null; this.paint(); });
  }

  paint() {
    const { panel } = this;
    const screen = panel.screen();
    for (const canvas of this.canvases) {
      const ctx = canvas.getContext('2d');
      ctx.setTransform(4, 0, 0, 4, 0, 0);
      this.areas = drawScreen(ctx, screen);
    }
    const said = panel.describe();
    this.overlay.querySelector('.pv-screen').setAttribute('aria-label', said);
    const { states } = presetEngine.activePreset;
    this.overlay.querySelectorAll('.pv-block').forEach((el, i) => {
      el.classList.toggle('lit', !!states[i]);
      el.classList.toggle('editing', screen.page === 'edit' && panel.block === i);
      el.setAttribute('aria-checked', String(!!states[i]));
    });
    this.overlay.querySelector('[data-ctl="global"]').classList.toggle('lit', screen.page === 'global');
    this.overlay.querySelector('.pv').classList.toggle('linked', !!screen.link);
    this.overlay.querySelector('.pv').classList.toggle('looping', screen.page === 'looper');
    // Look of the firmware: name, ring colours and brightness chosen on a CherryPi pedal
    const root = this.overlay.querySelector('.pv');
    const cp = screen.skin === 'cherrypi';
    root.classList.toggle('cherry', cp);
    this.overlay.querySelector('.pv-model').textContent = panel.firmwareName();
    if (cp) {
      root.style.setProperty('--fs', FS_COLORS[screen.display[screen.stomp ? 'stomp' : 'preset'] - 1][1]);
      root.style.setProperty('--fs-level', screen.display.led ? 0.55 : 1);
    }
    const skins = this.overlay.querySelector('.pv-skins');
    if (skins) {
      skins.hidden = connection.isConnected;
      const active = SKINS.findIndex(([skin, label]) => skin === screen.skin && label.includes('10') === panel.firmwareName().includes('10+10'));
      skins.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === active));
    }
    const target = panel.knobTarget();
    const knob = this.overlay.querySelector('.pv-knob');
    knob.setAttribute('aria-valuemin', target.min);
    knob.setAttribute('aria-valuemax', target.max);
    knob.setAttribute('aria-valuenow', panel.shownValue(target) ?? target.min);
    knob.setAttribute('aria-valuetext', said);
    this.hintEl.textContent = {
      edit: 'La manopola cambia la riga evidenziata: scegline un’altra sul display. EXIT per tornare indietro.',
      global: 'Valori uguali per tutti i preset: la pedaliera li salva da sola. EXIT per tornare indietro.',
      tuner: 'L’accordatore è aperto sulla pedaliera: tocca un footswitch o EXIT per chiuderlo.',
      looper: 'Il looper è aperto sulla pedaliera: footswitch sinistro registra, destro play / stop.'
    }[screen.page] || (!cp ? DEFAULT_HINT : screen.stomp
      ? 'Modalità STOMP: i footswitch accendono e spengono i blocchi assegnati. Tocca STOMP sul display per tornare ai preset.'
      : 'Tocca PRESET sul display per usare i footswitch sui blocchi (STOMP). Tieni premuto GLOBAL per macro, ACID e colori.');
    const info = connection.isConnected && firmware.info;
    this.hintEl.title = info ? firmwareLabel(info) : '';
  }
}
