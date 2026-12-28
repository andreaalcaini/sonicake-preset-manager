/**
 * "Pedaliera interattiva": what the keys, knob and footswitches of the drawn pedal do, and what its display
 * shows. No DOM here (PedalView.js draws it), so the tests run it against the virtual pedal.
 *
 * Same gestures as the pedal: a block key switches the block on/off, held it opens its parameters; the knob
 * is the master volume, or the selected value inside a page. Only commands the site already uses are sent.
 */
import { connection } from './connection.js';
import { presetEngine } from './preset-engine.js';
import { MODULE_NAMES } from './protocol.js';
import { CLONE_BASE, IR_BASE, isCloneFxId, isUserIrFxId } from './user-slots.js';
import { MODULE_LIBRARY_DATA } from '../data/module-library.js';
import { REMOTE_CC } from '../components/RemoteModal.js';

const SEND_EVERY = 40;    // at most one value every 40 ms while the knob turns
const MODEL_EVERY = 150;  // models are heavier for the pedal than values
const GESTURE_GAP = 800;  // a pause this long starts a new undo step

const GLOBAL_ROWS = [
  ['inputLevel', 'Ingresso'],
  ['fxRecLevel', 'Rec FX (USB)'],
  ['monitorLevel', 'Monitor'],
  ['btRecLevel', 'Rec Bluetooth']
];

const isFree = (name) => !name || name === 'Empty' || /\(Libero\)$/.test(name);
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

export class PedalPanel {
  /** @param {{ notify?: (text: string, type: string) => void }} [options] */
  constructor({ notify = () => {} } = {}) {
    this.notify = notify;
    this.page = 'home'; // home | edit | global | tuner | looper
    this.block = 3;
    this.row = 0;
    this.pending = null; // value turned on the knob and not sent yet
    this.sendTimer = null;
    this.lastTurn = { key: null, at: 0 };
    this.listeners = new Set();
  }

  onChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  changed() { this.listeners.forEach(cb => cb()); }

  /** False (with a message) while a NAM, an IR or a preset is being written: nothing else may be sent */
  ready() {
    if (!presetEngine.isBusyWithPedal()) return true;
    this.notify('La pedaliera sta scrivendo: riprova tra poco.', 'warning');
    return false;
  }

  // --- Keys ---

  toggleBlock(id) {
    if (!this.ready()) return;
    this.flush();
    presetEngine.setModuleBypass(id, !presetEngine.activePreset.states[id]);
  }

  editBlock(id) {
    this.goTo('edit', () => { this.block = id; this.row = 0; });
  }

  openGlobal() {
    if (this.page === 'global') { this.exit(); return; }
    this.goTo('global', () => { this.row = 0; });
    if (this.page === 'global' && connection.isConnected) presetEngine.readGlobalSettings().then(() => this.changed()).catch(() => {});
  }

  exit() { this.goTo('home'); }

  /** Change page; the tuner and looper pages are open on the pedal too, so leaving closes them there */
  goTo(page, setup = () => {}) {
    this.flush();
    if (this.page === 'tuner' || this.page === 'looper') {
      if (!this.ready()) return;
      connection.sendControlChange(this.page === 'tuner' ? REMOTE_CC.tuner : REMOTE_CC.looperPage, 0);
    }
    this.page = page;
    setup();
    this.changed();
  }

  openPedalPage(page) {
    if (this.page === page) { this.exit(); return; }
    if (!connection.isConnected) { this.notify('Collega prima la pedaliera via USB o Bluetooth.', 'warning'); return; }
    if (!this.ready()) return;
    this.goTo(page);
    connection.sendControlChange(page === 'tuner' ? REMOTE_CC.tuner : REMOTE_CC.looperPage, 127);
  }

  looper(action) {
    if (!connection.isConnected || !this.ready()) return;
    connection.sendControlChange({ rec: REMOTE_CC.looperRec, play: REMOTE_CC.looperPlay, clear: REMOTE_CC.looperDelete }[action], 127);
  }

  /** Footswitches: previous / next preset; record and play in the looper; either one closes the tuner */
  footswitch(dir) {
    if (this.page === 'tuner') { this.exit(); return; }
    if (this.page === 'looper') { this.looper(dir < 0 ? 'rec' : 'play'); return; }
    this.stepPreset(dir);
  }

  stepPreset(dir) {
    if (!this.ready()) return;
    this.flush();
    presetEngine.selectPreset((presetEngine.currentSlot - 1 + dir + 100) % 100 + 1);
  }

  // --- Rows of the open page ---

  effectOf(block) {
    const preset = presetEngine.activePreset;
    const module = block === 3 && preset.ampMode === 'clone' ? 9 : block;
    const fallback = { 0: 1, 3: 301, 9: CLONE_BASE }[module] ?? MODULE_LIBRARY_DATA.modules[module].effects[0];
    return { module, fxId: preset.selectedEffects[module] || fallback };
  }

  effectName(fxId) {
    if (isCloneFxId(fxId)) {
      const name = presetEngine.cloneSlotNames[fxId - CLONE_BASE];
      return isFree(name) ? `NAM ${fxId - CLONE_BASE + 1}` : name;
    }
    if (isUserIrFxId(fxId)) {
      const name = presetEngine.irSlotNames[fxId - IR_BASE];
      return isFree(name) ? `IR ${fxId - IR_BASE + 1}` : name;
    }
    return MODULE_LIBRARY_DATA.effectLibrary[fxId]?.name || '-';
  }

  /** Models of a block, without the empty NAM / IR slots (they would be silent) */
  modelsOf(block, current) {
    const { modules } = MODULE_LIBRARY_DATA;
    const list = block === 3 ? [...modules[3].effects, ...modules[9].effects] : modules[block].effects;
    return list.filter(id => id === current
      || !((isCloneFxId(id) && isFree(presetEngine.cloneSlotNames[id - CLONE_BASE]))
        || (isUserIrFxId(id) && isFree(presetEngine.irSlotNames[id - IR_BASE]))));
  }

  masterRow() {
    const known = presetEngine.masterVolume;
    return {
      key: 'master', label: 'Volume master', min: 0, max: 100, step: 1, every: SEND_EVERY,
      // Unknown on a connected pedal: starting from a guess could make the volume jump
      value: known ?? (connection.isConnected ? null : 50),
      apply: (v) => presetEngine.setMasterVolume(v)
    };
  }

  rows() {
    if (this.page === 'global') {
      const g = presetEngine.globalSettings || {};
      return [this.masterRow(), ...GLOBAL_ROWS.map(([key, label]) => ({
        key, label, min: -20, max: 20, step: 1, unit: 'dB', every: SEND_EVERY,
        value: Number.isInteger(g[key]) ? g[key] : null,
        apply: (v) => presetEngine.setGlobalLevel(key, v)
      }))];
    }
    if (this.page !== 'edit') return [];
    const { block } = this;
    const { module, fxId } = this.effectOf(block);
    const models = this.modelsOf(block, fxId);
    const params = presetEngine.activePreset.parameters[module] || {};
    return [
      {
        key: `model-${block}`, label: 'Modello', min: 0, max: models.length - 1, step: 1, every: MODEL_EVERY,
        value: models.indexOf(fxId), isModel: true, ownUndo: true,
        text: (i) => this.effectName(models[i]),
        apply: (i) => presetEngine.setEffectType(block, models[i])
      },
      ...(MODULE_LIBRARY_DATA.effectLibrary[fxId]?.alg || []).map((p) => {
        const options = p.widgetType === 1 ? ['Off', 'On'] : p.widgetType === 2 ? p.options : null;
        const min = options ? 0 : p.min;
        const max = options ? options.length - 1 : p.max;
        return {
          key: `${module}-${fxId}-${p.algId}`, label: p.name, min, max, step: options ? 1 : (p.step || 1), every: SEND_EVERY,
          value: params[p.algId] ?? p.defaultValue ?? min, isParam: true,
          text: options ? (i) => options[i] : null,
          apply: (v) => presetEngine.setParameter(module, p.algId, v)
        };
      })
    ].map(r => ({ ...r, preset: true }));
  }

  /** Rows with the value being turned, ready to be shown */
  shownRows() {
    return this.rows().map((r, i) => {
      const value = this.shownValue(r);
      const text = value === null ? '--' : r.text ? r.text(value) : r.unit && value > 0 ? `+${value}` : String(value);
      return { ...r, value, text, selected: i === this.currentRow() };
    });
  }

  shownValue(row) { return this.pending?.row.key === row.key ? this.pending.value : row.value; }

  currentRow() { return clamp(this.row, 0, Math.max(0, this.rows().length - 1)); }

  selectRow(i) {
    this.flush();
    const n = this.rows().length;
    if (!n) return;
    this.row = (i + n) % n;
    this.changed();
  }

  stepRow(dir) { this.selectRow(this.currentRow() + dir); }

  // --- Knob ---

  /** What the knob changes now: the selected row of a page, the master volume everywhere else */
  knobTarget() { return this.rows()[this.currentRow()] || this.masterRow(); }

  turn(steps) {
    if (!steps || !this.ready()) return;
    const row = this.knobTarget();
    const from = this.shownValue(row);
    if (from === null) {
      this.notify('La pedaliera non ha ancora comunicato questo valore: apri GLOBAL per rileggerlo.', 'warning');
      return;
    }
    const value = clamp(Math.round((from + steps * row.step) / row.step) * row.step, row.min, row.max);
    const next = Math.round(value * 10) / 10;
    if (next === from) return;
    if (this.pending && this.pending.row.key !== row.key) this.flush();
    const now = Date.now();
    if (row.preset && !row.ownUndo && (this.lastTurn.key !== row.key || now - this.lastTurn.at > GESTURE_GAP)) presetEngine.pushUndoSnapshot();
    this.lastTurn = { key: row.key, at: now };
    this.pending = { row, value: next };
    if (!this.sendTimer) this.send();
    this.changed();
  }

  /** Send the value now, then at most one every `row.every` ms, always the latest */
  send() {
    const { row, value } = this.pending;
    this.pending = null;
    if (presetEngine.isBusyWithPedal()) return;
    row.apply(value);
    this.sendTimer = setTimeout(() => {
      this.sendTimer = null;
      if (this.pending) this.send();
    }, row.every);
  }

  flush() {
    clearTimeout(this.sendTimer);
    this.sendTimer = null;
    if (this.pending) this.send();
    clearTimeout(this.sendTimer);
    this.sendTimer = null;
  }

  // --- Display ---

  /** Everything the display shows, as plain data */
  screen() {
    const preset = presetEngine.activePreset;
    const amp = this.effectOf(3);
    const ir = this.effectOf(4);
    const master = this.masterRow();
    return {
      page: this.page,
      link: connection.isConnected ? connection.connectionType : null,
      volume: this.shownValue(master),
      code: presetEngine.getSlotCode(presetEngine.currentSlot),
      name: String(preset.name || '').replace(/^[UF]\d\d: /, ''),
      dirty: presetEngine.isDirty,
      amp: { label: isCloneFxId(amp.fxId) ? 'NAM' : 'AMP', name: this.effectName(amp.fxId), on: !!preset.states[3] },
      ir: { label: 'IR', name: this.effectName(ir.fxId), on: !!preset.states[4] },
      block: MODULE_NAMES[this.block],
      blockOn: !!preset.states[this.block],
      rows: this.shownRows()
    };
  }

  /** The display in words (screen readers, tests) */
  describe() {
    const s = this.screen();
    if (s.page === 'tuner') return 'Accordatore aperto sulla pedaliera';
    if (s.page === 'looper') return 'Looper aperto sulla pedaliera';
    if (s.page === 'home') return `${s.code} ${s.name}, ${s.amp.label} ${s.amp.name}, IR ${s.ir.name}, volume ${s.volume ?? 'sconosciuto'}`;
    const row = s.rows.find(r => r.selected);
    return `${s.page === 'global' ? 'Impostazioni globali' : s.block}: ${row.label} ${row.text}`;
  }
}
