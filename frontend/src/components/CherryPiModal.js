/**
 * Settings of the CherryPi custom firmware (EML CFW) on the pedal: Macro, Stomps, ACID,
 * Display and the effect models listed by the firmware itself.
 * Every change is live: the pedal keeps it when SAVE is pressed on it.
 */
import { connection } from '../core/connection.js';
import { presetEngine } from '../core/preset-engine.js';
import {
  cherryPi, CFW_BLOCKS, MACRO_MODES, MACRO_SETTINGS, MACRO_DEFAULTS, LFO_SHAPES, FS_COLORS, FOCUS_COLORS,
  GRADIENTS, NOTE_REST, STEP_ACCENT, STEP_SLIDE, noteName
} from '../core/cherrypi.js';
import { notify } from './ui-feedback.js';

const TABS = [
  ['macro', 'Macro'],
  ['stomps', 'Stomps'],
  ['acid', 'ACID'],
  ['display', 'Display'],
  ['models', 'Modelli']
];

/** Small DOM helper: el('div', 'classes', 'text' | [children]) */
function el(tag, cls = '', content) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (Array.isArray(content)) n.append(...content.filter(Boolean));
  else if (content !== undefined && content !== null) n.textContent = String(content);
  return n;
}

function select(options, value, onChange, cls = '') {
  const s = el('select', `cp-select ${cls}`);
  for (const [label, v] of options) {
    const o = el('option', '', label);
    o.value = String(v);
    if (v === value) o.selected = true;
    s.append(o);
  }
  s.addEventListener('change', () => onChange(Number(s.value)));
  return s;
}

function slider(label, value, min, max, step, onInput, fmt = (v) => v) {
  const out = el('output', 'cp-value', fmt(value));
  const input = el('input', 'cp-range');
  Object.assign(input, { type: 'range', min, max, step, value });
  input.setAttribute('aria-label', label);
  input.addEventListener('input', () => { out.textContent = fmt(Number(input.value)); onInput(Number(input.value)); });
  return el('label', 'cp-param', [el('span', 'cp-param-name', label), input, out]);
}

const fmtNum = (step) => (v) => (step >= 1 ? String(Math.round(v)) : v.toFixed(step >= 0.1 ? 1 : 2));

export class CherryPiModal {
  constructor(overlay) {
    this.overlay = overlay;
    this.tab = 'macro';
    this.quiet = false;
    this.modelsChanged = false;
    cherryPi.onChange((what) => {
      this.updateMenuButton();
      if (!this.quiet && this.overlay.classList.contains('active')) this.renderTab(what);
    });
    this.overlay.addEventListener('click', (e) => { if (e.target === this.overlay) this.close(); });
  }

  /** Run an edit without re-rendering the panel (keeps focus on the slider being dragged) */
  edit(fn) { this.quiet = true; try { fn(); } finally { this.quiet = false; } }

  updateMenuButton() {
    document.getElementById('btnOpenCherryPi')?.classList.toggle('hidden', !cherryPi.supported);
  }

  async open() {
    if (!connection.isConnected) { notify('Collega prima la pedaliera via USB o Bluetooth.', 'warning'); return; }
    this.renderShell();
    this.overlay.classList.add('active');
    if (cherryPi.supported === null) await cherryPi.detect();
    else await cherryPi.readAll();
    this.renderTab();
    // Parameter names for the macros come from the firmware catalog (CFW 0.37)
    if (!cherryPi.catalog) {
      cherryPi.readCatalog().then(() => cherryPi.readLive()).then(() => this.renderTab()).catch(() => {});
    } else {
      cherryPi.readLive().then(() => this.renderTab()).catch(() => {});
    }
  }

  close() {
    this.overlay.classList.remove('active');
    // The main editor shows the preset as the site knows it: re-read it after model changes here
    if (this.modelsChanged && connection.isConnected) {
      this.modelsChanged = false;
      presetEngine.syncCurrentPresetState?.();
    }
  }

  renderShell() {
    this.overlay.innerHTML = '';
    const close = el('button', 'cp-close', '✕');
    close.setAttribute('aria-label', 'Chiudi');
    close.addEventListener('click', () => this.close());
    const tabs = el('div', 'cp-tabs', TABS.map(([id, label]) => {
      const b = el('button', `cp-tab${id === this.tab ? ' active' : ''}`, label);
      b.dataset.tab = id;
      b.addEventListener('click', () => {
        this.tab = id;
        tabs.querySelectorAll('.cp-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === id));
        this.renderTab();
      });
      return b;
    }));
    this.body = el('div', 'cp-body');
    const dialog = el('div', 'cp-dialog', [
      el('div', 'cp-head', [
        el('div', '', [
          el('h3', 'cp-title', 'Firmware CherryPi'),
          el('p', 'cp-sub', 'Modifiche dal vivo: per tenerle premi SAVE sulla pedaliera.')
        ]),
        close
      ]),
      tabs,
      this.body
    ]);
    this.overlay.append(dialog);
  }

  renderTab(what = 'all') {
    if (!this.body) return;
    const relevant = { macro: ['macros', 'catalog', 'live'], stomps: ['stomps'], acid: ['acid'], display: ['display'], models: ['catalog', 'live'] };
    if (what !== 'all' && typeof what === 'string' && !relevant[this.tab].includes(what)) return;
    this.body.innerHTML = '';
    if (cherryPi.supported === false) {
      this.body.append(el('p', 'cp-note', 'La pedaliera non risponde ai comandi CherryPi: serve il firmware EML CFW 0.36 o successivo.'));
      return;
    }
    if (cherryPi.supported === null) { this.body.append(el('p', 'cp-note', 'Lettura dalla pedaliera…')); return; }
    ({ macro: () => this.renderMacros(), stomps: () => this.renderStomps(), acid: () => this.renderAcid(),
      display: () => this.renderDisplay(), models: () => this.renderModels() })[this.tab]();
  }

  paramNames(block) {
    const id = cherryPi.live?.ids?.[block];
    const model = id !== undefined ? cherryPi.findModel(block, id) : null;
    return model?.params.length ? model.params.map(p => p.name) : Array.from({ length: 8 }, (_, i) => `Parametro ${i + 1}`);
  }

  // --- Macro ---
  renderMacros() {
    const macros = cherryPi.macros;
    if (!macros) { this.body.append(el('p', 'cp-note', 'Macro non disponibili.')); return; }
    this.body.append(el('p', 'cp-lead', 'Quattro parametri sulla schermata principale della pedaliera: girati a mano (Knob), seguono il plettro (Env) o si muovono con un LFO.'));
    const copy = () => macros.map(m => ({ ...m, s: m.s.slice() }));
    const save = (next, rerender = true) => {
      if (rerender) cherryPi.setMacros(next);
      else this.edit(() => cherryPi.setMacros(next));
    };
    const grid = el('div', 'cp-grid2');
    macros.forEach((m, i) => {
      const used = m.block < 10;
      const card = el('div', `cp-card${used ? '' : ' empty'}`);
      const head = el('div', 'cp-row', [el('span', 'cp-badge', `M${i + 1}`)]);
      head.append(select([[used ? 'Nessuno' : '+ Assegna un parametro…', 255], ...CFW_BLOCKS.map((b, k) => [b, k])], m.block, (b) => {
        const next = copy();
        if (b === 255) next[i] = { block: 255, param: 255, mode: 0, s: next[i].s };
        else {
          next[i].block = b;
          next[i].param = 0;
          // A parameter sits on one macro only
          next.forEach((o, k) => { if (k !== i && o.block === b && o.param === 0) next[k] = { block: 255, param: 255, mode: 0, s: o.s }; });
        }
        save(next);
      }));
      if (used) {
        head.append(select(this.paramNames(m.block).map((n, k) => [n, k]), m.param, (q) => {
          const next = copy();
          next[i].param = q;
          next.forEach((o, k) => { if (k !== i && o.block === m.block && o.param === q) next[k] = { block: 255, param: 255, mode: 0, s: o.s }; });
          save(next);
        }));
      }
      card.append(head);
      if (used) {
        const seg = el('div', 'cp-seg', MACRO_MODES.map((label, mode) => {
          const b = el('button', m.mode === mode ? 'on' : '', label);
          b.addEventListener('click', () => {
            if (m.mode === mode) return;
            const next = copy();
            next[i].mode = mode;
            MACRO_DEFAULTS[mode].forEach((v, k) => { next[i].s[k] = v; });
            save(next);
          });
          return b;
        }));
        card.append(el('div', 'cp-param', [el('span', 'cp-param-name', 'Modo'), seg]));
        MACRO_SETTINGS[m.mode].forEach((label, k) => {
          if (m.mode === 2 && (k === 1 || k === 2)) {
            const opts = k === 1 ? LFO_SHAPES.map((s, v) => [s, v]) : [['Off', 0], ['On', 1]];
            card.append(el('label', 'cp-param', [el('span', 'cp-param-name', label), select(opts, m.s[k], (v) => {
              const next = copy(); next[i].s[k] = v; save(next, false);
            })]));
          } else {
            card.append(slider(label, m.s[k], 0, 100, 1, (v) => { const next = copy(); next[i].s[k] = v; save(next, false); }));
          }
        });
      }
      grid.append(card);
    });
    this.body.append(grid);
  }

  // --- Stomps ---
  renderStomps() {
    const st = cherryPi.stomps;
    if (!st) { this.body.append(el('p', 'cp-note', 'Assegnazioni non disponibili.')); return; }
    this.body.append(el('p', 'cp-lead', 'I blocchi che ogni footswitch accende e spegne in modalità STOMP. Massimo 3 per switch, ogni blocco su uno solo.'));
    for (const [key, label] of [['left', 'Switch sinistro'], ['right', 'Switch destro']]) {
      const other = key === 'left' ? 'right' : 'left';
      const count = CFW_BLOCKS.filter((_, b) => st[key] & (1 << b)).length;
      const grid = el('div', 'cp-chips');
      CFW_BLOCKS.forEach((name, b) => {
        const on = !!(st[key] & (1 << b));
        const elsewhere = !!(st[other] & (1 << b));
        const chip = el('button', `cp-chip${on ? ' on' : ''}${elsewhere ? ' other' : ''}`, name);
        chip.title = elsewhere ? `Ora sullo ${other === 'left' ? 'switch sinistro' : 'switch destro'}: toccalo per spostarlo qui` : '';
        chip.addEventListener('click', () => {
          const next = { ...st };
          if (on) next[key] &= ~(1 << b);
          else {
            if (count >= 3) { notify('Massimo 3 blocchi per footswitch.', 'warning'); return; }
            next[key] |= 1 << b;
            next[other] &= ~(1 << b);
          }
          cherryPi.setStomps(next);
        });
        grid.append(chip);
      });
      this.body.append(el('div', 'cp-block', [el('div', 'cp-row', [el('h4', 'cp-h4', label), el('span', `cp-count${count >= 3 ? ' full' : ''}`, `${count}/3`)]), grid]));
    }
  }

  // --- ACID ---
  renderAcid() {
    const a = cherryPi.acid;
    if (!a) { this.body.append(el('p', 'cp-note', 'ACID non disponibile.')); return; }
    const steps = cherryPi.acidSteps() ?? Array(16).fill(NOTE_REST);
    const sel = select([['Utente', 0], ...Array.from({ length: 8 }, (_, i) => [`P${i + 1}`, i + 1])], a.block ? a.sel : 0, async (v) => {
      await cherryPi.selectPattern(v);
      this.renderTab();
    });
    sel.disabled = !a.block;
    this.body.append(el('p', 'cp-lead', a.block
      ? `Acid in ${CFW_BLOCKS[a.block]}: sequencer a 16 step. Scegli la nota di ogni step, ACC = accento, SLD = slide. Modificare un pattern integrato lo copia nel pattern utente del preset.`
      : 'Nessun Acid in FX1 / FX2: puoi scrivere il pattern utente, la scelta del pattern si attiva mettendo Acid in FX1 o FX2 (tab Modelli).'));
    this.body.append(el('div', 'cp-row', [el('span', 'cp-param-name', 'Pattern'), sel]));
    if (!a.valid && a.sel === 0) this.body.append(el('p', 'cp-note small', 'Questo preset non ha ancora un pattern utente: la pedaliera suona il pattern integrato 1.'));

    const noteOptions = [['–', NOTE_REST], ...Array.from({ length: 48 }, (_, n) => [noteName(n), n])];
    const grid = el('div', 'cp-steps');
    steps.forEach((s, i) => {
      const rest = (s & 0x3F) === NOTE_REST;
      const setStep = (value) => { const next = steps.slice(); next[i] = value; cherryPi.setAcidSteps(next); };
      const flag = (bit, label) => {
        const b = el('button', `cp-flag${s & bit ? ' on' : ''}`, label);
        b.disabled = rest;
        b.addEventListener('click', () => setStep(s ^ bit));
        return b;
      };
      grid.append(el('div', `cp-step${i % 4 === 0 ? ' beat' : ''}`, [
        el('span', 'cp-step-num', i + 1),
        select(noteOptions, s & 0x3F, (n) => setStep(n === NOTE_REST ? NOTE_REST : (n | (s & (STEP_ACCENT | STEP_SLIDE))))),
        flag(STEP_ACCENT, 'ACC'),
        flag(STEP_SLIDE, 'SLD')
      ]));
    });
    this.body.append(grid);
  }

  // --- Display ---
  renderDisplay() {
    const d = cherryPi.display;
    if (!d) { this.body.append(el('p', 'cp-note', 'Impostazioni display non disponibili.')); return; }
    this.body.append(el('p', 'cp-lead', 'Colori dello schermo e dei LED dei footswitch. Sono impostazioni della pedaliera: le conserva da sola.'));
    const set = (k) => (v) => cherryPi.setDisplay({ ...cherryPi.display, [k]: v });
    const rows = [
      ['LED switch preset', FS_COLORS.map(([n], i) => [n, i + 1]), 'preset'],
      ['LED switch stomp', FS_COLORS.map(([n], i) => [n, i + 1]), 'stomp'],
      ['Colore numero', FOCUS_COLORS.map(([n], i) => [n, i]), 'focus'],
      ['Luminosità LED', [['100%', 0], ['50%', 1]], 'led'],
      ['Sfondo', GRADIENTS.map(([n], i) => [n, i]), 'gradient'],
      ['Intensità sfondo', Array.from({ length: 8 }, (_, i) => [String(i + 1), i]), 'shade'],
      ['Frecce', [['On', 1], ['Off', 0]], 'arrows'],
      ['Solo batteria', [['Off', 0], ['On', 1]], 'battOnly']
    ];
    const grid = el('div', 'cp-disp-grid', rows.map(([label, opts, k]) => el('label', 'cp-disp-row', [el('span', '', label), select(opts, d[k], set(k))])));

    // Preview (approximate): gradient colour scaled by the shade
    const [, base] = GRADIENTS[d.gradient];
    const scale = (hex, f) => '#' + [1, 3, 5].map(o => Math.round(parseInt(hex.slice(o, o + 2), 16) * f).toString(16).padStart(2, '0')).join('');
    const top = scale(base, (d.shade + 1) / 8);
    const screen = el('div', 'cp-screen', [
      el('span', 'cp-arrow', d.arrows ? '◀' : ''),
      el('span', 'cp-num', 'P01'),
      el('span', 'cp-arrow', d.arrows ? '▶' : '')
    ]);
    screen.style.background = d.gradient === 12 ? '#000' : `linear-gradient(#000 0%, ${scale(top, 0.35)} 64%, ${top} 100%)`;
    screen.querySelector('.cp-num').style.color = FOCUS_COLORS[d.focus][1];
    const leds = el('div', 'cp-leds', [FS_COLORS[d.preset - 1][1], FS_COLORS[d.stomp - 1][1]].map(c => {
      const led = el('span', 'cp-led');
      led.style.background = c;
      led.style.opacity = d.led ? '0.55' : '1';
      return led;
    }));
    this.body.append(el('div', 'cp-disp', [grid, el('figure', 'cp-preview', [el('figcaption', '', 'Anteprima'), screen, leds])]));
  }

  // --- Models from the firmware catalog ---
  renderModels() {
    if (!cherryPi.catalog) {
      const status = el('p', 'cp-note', 'Lettura del catalogo dei modelli dalla pedaliera…');
      this.body.append(status);
      cherryPi.readCatalog((done, total) => { status.textContent = `Lettura del catalogo dei modelli… ${done}/${total}`; })
        .then((cat) => {
          if (!cat) { status.textContent = 'Il catalogo dei modelli richiede EML CFW 0.37 o successivo.'; return; }
          return cherryPi.readLive().then(() => this.renderTab());
        })
        .catch(() => { status.textContent = 'Lettura del catalogo non riuscita.'; });
      return;
    }
    const live = cherryPi.live;
    if (!live?.ids) {
      this.body.append(el('p', 'cp-note', 'Lettura del preset attivo…'));
      cherryPi.readLive().then(() => this.renderTab());
      return;
    }
    this.body.append(el('p', 'cp-lead', `Modelli e parametri come li elenca il firmware (catalogo ${cherryPi.catalog.version}), anche quelli che l'editor principale non conosce.`));
    const pick = select(CFW_BLOCKS.map((b, i) => [b, i]), this.modelBlock ?? 1, (b) => { this.modelBlock = b; this.renderTab(); });
    const block = this.modelBlock ?? 1;
    const models = cherryPi.catalog.blocks[block] ?? [];
    const id = live.ids[block];
    const on = !!(live.mask & (1 << block));
    const toggle = el('button', `cp-chip${on ? ' on' : ''}`, on ? 'Acceso' : 'Spento');
    toggle.addEventListener('click', async () => {
      const r = await cherryPi.setBlockOn(block, !on);
      if (r !== 0) notify('La pedaliera non ha confermato.', 'warning');
      this.modelsChanged = true;
      this.renderTab();
    });
    const modelSel = select(models.map(m => [m.name, m.id]), id, async (newId) => {
      const r = await cherryPi.setModel(block, newId);
      if (r !== 0) notify('La pedaliera non ha accettato il modello.', 'warning');
      this.modelsChanged = true;
      this.renderTab();
    }, 'grow');
    this.body.append(el('div', 'cp-row', [pick, modelSel, toggle]));
    const model = cherryPi.findModel(block, id);
    if (!model) { this.body.append(el('p', 'cp-note small', 'Modello attuale non presente nel catalogo.')); return; }
    if (!model.params.length) this.body.append(el('p', 'cp-note small', 'Questo modello non ha parametri.'));
    model.params.forEach((p, i) => {
      const raw = live.params?.[8 * block + i];
      const value = Number.isFinite(raw) ? raw : p.def;
      this.body.append(slider(p.name, value, p.min, p.max, p.step || 1, (v) => {
        this.modelsChanged = true;
        this.edit(() => cherryPi.setParam(block, p.dsp, v, i));
      }, fmtNum(p.step || 1)));
    });
  }
}
