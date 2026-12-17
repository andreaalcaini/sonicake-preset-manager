/**
 * CherryPi custom firmware (Emerald Moon Labs "EML CFW") for the Smart Box pedal family.
 *
 * Same transport as the stock firmware (19-byte frames, CRC8 0x07, nibbles); the CFW adds
 * these messages (read = 12 xx, write = 11 xx, write answer = 14 08 <00 ok | 01 rejected>):
 *   3B macros   : 4 x (block, param) [FF FF = free] + 4 x (mode, 5 settings 0-100)     CFW 0.36
 *   3C stomps   : ctrl1 (left), ctrl2 (right) u16 LE = bitmask of blocks, max 3, disjoint
 *   3D <n> ACID : n = 0 state (block, selected pattern, valid, 16 steps), n = 1-8 built-in
 *   3E display  : footswitch colours, focus colour, LED level, gradient, shade, arrows, batt
 *   3F catalog  : 0 = info (version, hash, models per block), 1 blk first n = model list  0.37
 * A stock firmware does not answer 12 3E: that is how the CFW is detected.
 * Every change is live only: the pedal keeps it when the user presses SAVE on it
 * (the display settings are kept by the pedal itself).
 */
import { connection } from './connection.js';
import { buildStreamingFlashPackets } from './protocol.js';

/** Hardware block indexes used by the CFW messages */
export const CFW_BLOCKS = ['NR', 'FX1', 'DRV', 'AMP', 'IR', 'EQ', 'FX2', 'DLY', 'RVB', 'Clone'];
export const NOTE_REST = 63;
export const STEP_ACCENT = 0x40;
export const STEP_SLIDE = 0x80;
export const MACRO_MODES = ['Knob', 'Env', 'LFO'];
export const MACRO_SETTINGS = [[], ['Sens', 'Attack', 'Release', 'Min', 'Max'], ['Rate', 'Forma', 'Sync', 'Min', 'Max']];
export const MACRO_DEFAULTS = [[], [60, 10, 40], [35, 0, 0]];
export const LFO_SHAPES = ['Sin', 'Tri', 'Sqr', 'S&H'];
export const FS_COLORS = [['Rosso', '#ff3030'], ['Verde', '#30ff30'], ['Giallo', '#ffff30'], ['Blu', '#3060ff'], ['Viola', '#ff30ff'], ['Ciano', '#30ffff'], ['Bianco', '#ffffff']];
export const FOCUS_COLORS = [['Ciano', '#31d6e6'], ['Viola', '#b47dff'], ['Lavanda', '#c5b2f6'], ['Verde acqua', '#83dacd'], ['Rosa tenue', '#f6aecd'], ['Senape', '#de9529'], ['Arancio', '#ff9100']];
export const GRADIENTS = [['Porpora', '#9434f6'], ['Viola', '#6a40f6'], ['Blu', '#3161f6'], ['Verde acqua', '#20b2b4'], ['Verde', '#41b241'], ['Oliva', '#949931'], ['Senape', '#cda131'], ['Arancio', '#f68120'], ['Rosso', '#ee3031'], ['Rosa antico', '#ee406a'], ['Rosa', '#ee61c5'], ['Grigio', '#a4a1a4'], ['Spento', '#000000']];

const NOTE_NAMES = ['E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C', 'C#', 'D', 'D#'];
/** ACID note number (0 = E1 … 47 = D#5, 63 = rest) to its name */
export const noteName = (n) => ((n & 0x3F) === NOTE_REST ? '–' : `${NOTE_NAMES[(n & 0x3F) % 12]}${Math.floor(((n & 0x3F) + 4) / 12) + 1}`);

const u16 = (v) => [v & 0xFF, (v >>> 8) & 0xFF];
const u32 = (v) => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];
const f32 = (v) => { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, true); return [0, 1, 2, 3].map(i => d.getUint8(i)); };
const rd16 = (b, o) => b[o] | (b[o + 1] << 8);
const rd32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const rdf = (b, o) => new DataView(Uint8Array.from(b.slice(o, o + 4)).buffer).getFloat32(0, true);
const bits = (v) => { let n = 0; for (; v; v >>= 1) n += v & 1; return n; };

// --- Messages (pure functions, covered by test/protocol/cherrypi.test.mjs) ---

export const cfwRead = {
  macros: () => [0x12, 0x3B],
  stomps: () => [0x12, 0x3C],
  acid: (n = 0) => [0x12, 0x3D, n],
  display: () => [0x12, 0x3E],
  catalogInfo: () => [0x12, 0x3F, 0],
  catalogModels: (block, first, count = 8) => [0x12, 0x3F, 1, block, first, count],
  live: () => [0x12, 0x41]
};

export function decodeMacros(p) {
  return [0, 1, 2, 3].map(i => {
    const used = p[2 + 2 * i] < 10;
    return {
      block: used ? p[2 + 2 * i] : 255,
      param: used ? p[3 + 2 * i] : 255,
      mode: p[10 + 6 * i] ?? 0,
      s: Array.from(p.slice(11 + 6 * i, 16 + 6 * i))
    };
  });
}

/** Same checks as the CFW: a rejected write never leaves the site */
export function validateMacros(macros) {
  if (!Array.isArray(macros) || macros.length !== 4) return false;
  return macros.every((m, i) => {
    if (m.block === 255 ? m.param !== 255 : (m.block >= 10 || m.param >= 8)) return false;
    if (m.block !== 255 && macros.slice(0, i).some(o => o.block === m.block && o.param === m.param)) return false;
    if (m.mode > 2 || m.s.length !== 5 || m.s.some(v => v > 100 || v < 0)) return false;
    return !(m.mode === 2 && (m.s[1] > 3 || m.s[2] > 1));
  });
}

export function encodeMacros(macros) {
  if (!validateMacros(macros)) throw new Error('Macro non valide.');
  return [0x11, 0x3B,
    ...macros.flatMap(m => (m.block < 10 ? [m.block, m.param] : [255, 255])),
    ...macros.flatMap(m => [m.mode, ...m.s])];
}

export const decodeStomps = (p) => ({ left: rd16(p, 2), right: rd16(p, 4) });
export const validateStomps = (s) => s.left < 1024 && s.right < 1024 && !(s.left & s.right) && bits(s.left) <= 3 && bits(s.right) <= 3;
export function encodeStomps(s) {
  if (!validateStomps(s)) throw new Error('Assegnazione footswitch non valida (max 3 blocchi per switch, ognuno su uno solo).');
  return [0x11, 0x3C, ...u16(s.left), ...u16(s.right)];
}

export const decodeAcidState = (p) => ({ block: p[3], sel: p[4], valid: p[5] === 1, steps: Array.from(p.slice(6, 22)) });
export const decodeAcidPattern = (p) => Array.from(p.slice(3, 19));
export const validSteps = (steps) => steps.length === 16 && steps.every(s => (s & 0x3F) === NOTE_REST || (s & 0x3F) <= 47);
/** flags: 1 = write the user pattern (steps), 2 = select pattern `sel` (0 = user, 1-8 built-in) */
export function encodeAcid(flags, sel, steps) {
  if (!flags || flags > 3 || sel > 8 || ((flags & 1) && !validSteps(steps))) throw new Error('Pattern ACID non valido.');
  return [0x11, 0x3D, flags, sel, ...steps.slice(0, 16), ...Array(Math.max(0, 16 - steps.length)).fill(0)];
}

const DISPLAY_KEYS = ['preset', 'stomp', 'focus', 'led', 'gradient', 'shade', 'arrows', 'battOnly'];
const DISPLAY_RANGE = [[1, 7], [1, 7], [0, 6], [0, 1], [0, 12], [0, 7], [0, 1], [0, 1]];
export const decodeDisplay = (p) => Object.fromEntries(DISPLAY_KEYS.map((k, i) => [k, p[2 + i]]));
export const validateDisplay = (d) => DISPLAY_KEYS.every((k, i) => Number.isInteger(d[k]) && d[k] >= DISPLAY_RANGE[i][0] && d[k] <= DISPLAY_RANGE[i][1]);
export function encodeDisplay(d) {
  if (!validateDisplay(d)) throw new Error('Impostazioni display non valide.');
  return [0x11, 0x3E, ...DISPLAY_KEYS.map(k => d[k])];
}

export function decodeCatalogInfo(p) {
  if (p.length < 12 || p[2] !== 0 || p.length < 12 + p[11]) return null;
  const counts = Array.from(p.slice(12, 12 + p[11]));
  return { version: String.fromCharCode(...p.slice(3, 7)), hash: rd32(p, 7), counts };
}

export function decodeCatalogModels(p) {
  if (p.length < 6 || p[2] !== 1) return null;
  const block = p[3];
  const models = [];
  let o = 6;
  const str = () => { const n = p[o]; const s = String.fromCharCode(...p.slice(o + 1, o + 1 + n)); o += 1 + n; return s; };
  for (let i = 0; i < p[5]; i++) {
    if (o + 6 > p.length) return null;
    const id = rd32(p, o);
    const nParams = p[o + 4];
    o += 5;
    const name = str();
    const params = [];
    for (let k = 0; k < nParams; k++) {
      const pname = str();
      if (o + 17 > p.length) return null;
      params.push({ name: pname, min: rdf(p, o), max: rdf(p, o + 4), step: rdf(p, o + 8), def: rdf(p, o + 12), dsp: p[o + 16] });
      o += 17;
    }
    models.push({ id, name, params });
  }
  return o === p.length ? { block, first: p[4], models } : null;
}

/** Live preset state [12 41]: TLV groups (tag u16, len u16) */
export function decodeLive(p) {
  const out = {};
  let o = 2;
  while (o + 4 <= p.length) {
    const len = rd16(p, o + 2);
    const end = Math.min(p.length, o + 4 + len);
    let c = o + 4;
    while (c + 4 <= end) {
      const tag = rd16(p, c);
      const v = p.slice(c + 4, c + 4 + rd16(p, c + 2));
      if (tag === 0x2001) out.level = rd32(v, 0);
      if (tag === 0x2002) out.bpm = rd32(v, 0);
      if (tag === 0x3001) out.mask = rd32(v, 0);
      if (tag === 0x3002) out.chain = Array.from(v.slice(0, 10));
      if (tag === 0x3003) out.ids = Array.from({ length: v.length >> 2 }, (_, i) => rd32(v, 4 * i));
      if (tag === 0x3004) out.params = Array.from({ length: v.length >> 2 }, (_, i) => rdf(v, 4 * i));
      c += 4 + rd16(p, c + 2);
    }
    o = end;
  }
  return out;
}

export const cfwModelCommand = (block, id) => [0x11, 0x47, ...u32(block), ...u32(block), ...u32(id)];
export const cfwParamCommand = (block, dsp, value) => [0x11, 0x48, ...u32(block), ...u32(dsp), ...f32(value)];
export const cfwBlockOnCommand = (block, on) => [0x11, 0x49, ...u32(block), ...u32(on ? 1 : 0)];

// --- Pedal session ---

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/** Decode a dispatched message (8080 F0 crc total idx len nibbles F7) to its payload */
function payloadOf(hex) {
  let h = hex.replace(/\s+/g, '').toUpperCase();
  if (h.startsWith('8080')) h = h.slice(4);
  if (!h.startsWith('F0') || !h.endsWith('F7') || h.length < 20) return null;
  const nib = h.slice(2, -2).match(/../g).map(x => parseInt(x, 16) & 0x0F).slice(8);
  const out = new Uint8Array(nib.length >> 1);
  for (let k = 0; k < out.length; k++) out[k] = (nib[2 * k] << 4) | nib[2 * k + 1];
  return out;
}

export class CherryPi {
  constructor(conn = connection) {
    this.conn = conn;
    this.listeners = new Set();
    this.queue = Promise.resolve();
    this.writes = new Map();
    this.reset();
    conn.onMessage((hex) => this.onMessage(hex));
    conn.onStatusChange?.((s) => { if (!s.isConnected) this.reset(); });
  }

  reset() {
    this.supported = null; // null = not checked, true / false after detect()
    this.blocked = null; // reason why CherryPi messages must not be sent (another CFW), null = allowed
    this.macros = null;
    this.stomps = null;
    this.acid = null;
    this.patterns = {};
    this.display = null;
    this.catalog = null;
    this.live = null;
    this.waiters = new Set();
    this.emit();
  }

  onChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  emit(what = 'all') { this.listeners.forEach(cb => { try { cb(what); } catch (_) {} }); }

  onMessage(hex) {
    const p = payloadOf(hex);
    if (!p || p.length < 2) return;
    for (const w of this.waiters) {
      if (w.accept(p)) { this.waiters.delete(w); w.resolve(p); return; }
    }
    // Stomp assignment changed on the pedal itself
    if (p[0] === 0x12 && p[1] === 0x4D && this.supported) this.readStomps();
  }

  wait(accept, timeoutMs) {
    return new Promise((resolve) => {
      const w = { accept, resolve };
      this.waiters.add(w);
      setTimeout(() => { if (this.waiters.delete(w)) resolve(null); }, timeoutMs);
    });
  }

  /** Serialise every exchange: one request (or write) on the wire at a time */
  run(task) {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => {});
    return next;
  }

  /** Read request: one frame, answer = message with the same command byte (and sub-command) */
  request(bytes, timeoutMs = 1500) {
    return this.run(async () => {
      if (!this.conn.isConnected) return null;
      const sub = bytes[1] === 0x3F ? bytes.slice(2, 5) : bytes[1] === 0x3D ? bytes.slice(2, 3) : [];
      const answer = this.wait((p) => p[0] === 0x12 && p[1] === bytes[1] && sub.every((b, i) => p[2 + i] === b), timeoutMs);
      await this.conn.writeRawBytes(buildStreamingFlashPackets(Uint8Array.from(bytes))[0]);
      const p = await answer;
      await sleep(15);
      return p;
    });
  }

  /**
   * Write: frames paced by the pedal's ACK [14 08 xx] (max 1 s each, >= 9 ms apart).
   * Resolves 0 = accepted, 1 = rejected by the pedal, null = no answer.
   */
  write(bytes) {
    return this.run(async () => {
      if (!this.conn.isConnected || this.blocked) return null;
      const frames = buildStreamingFlashPackets(Uint8Array.from(bytes));
      let result = null;
      for (let i = 0; i < frames.length; i++) {
        const ack = this.wait((p) => p[0] === 0x14 && p[1] === 0x08, 1000);
        const sentAt = performance.now();
        await this.conn.writeRawBytes(frames[i]);
        const p = await ack;
        result = p ? (p[2] ?? 0) : null;
        if (result !== 0) break;
        const gap = 9 - (performance.now() - sentAt);
        if (gap > 0) await sleep(gap);
      }
      return result;
    });
  }

  /** Coalesce fast edits (sliders): only the latest value of `key` is written */
  schedule(key, build, delay = 40) {
    const slot = this.writes.get(key) ?? { dirty: false, busy: false };
    this.writes.set(key, slot);
    slot.dirty = true;
    if (slot.busy) return;
    slot.busy = true;
    (async () => {
      while (slot.dirty && this.conn.isConnected) {
        await sleep(delay);
        slot.dirty = false;
        let bytes;
        try { bytes = build(); } catch (err) { this.conn.log(`CherryPi: ${err.message}`, 'warning'); continue; }
        const r = await this.write(bytes);
        if (r !== 0) {
          this.conn.log(`CherryPi ${key}: ${r === 1 ? 'modifica rifiutata dalla pedaliera' : 'nessuna conferma'}, rileggo lo stato.`, 'warning');
          this.emit({ error: key, rejected: r === 1 });
          await this.refresh(key);
        }
      }
      slot.busy = false;
    })();
  }

  /** Another custom firmware gives 12/11 3B-3E another meaning: never send CherryPi messages to it */
  block(reason) {
    this.blocked = reason;
    this.supported = false;
    this.conn.log(reason, 'warning');
    this.emit();
  }

  /** Check for the CFW (12 3E is answered only by EML CFW 0.36+) and read its settings */
  async detect() {
    if (this.blocked) return false;
    const p = await this.request(cfwRead.display(), 800);
    this.supported = !!p;
    if (p) {
      this.display = decodeDisplay(p);
      this.conn.log('Firmware CherryPi rilevato: Macro, Stomps, ACID e Display disponibili.', 'success');
      await this.readAll();
    }
    this.emit();
    return this.supported;
  }

  async readAll() {
    await this.readMacros();
    await this.readStomps();
    await this.readAcid();
  }

  async refresh(key) {
    if (key === 'display') { const p = await this.request(cfwRead.display()); if (p) this.display = decodeDisplay(p); this.emit('display'); }
    else if (key === 'macros') await this.readMacros();
    else if (key === 'stomps') await this.readStomps();
    else if (key === 'acid') await this.readAcid();
  }

  async readMacros() { const p = await this.request(cfwRead.macros()); if (p) this.macros = decodeMacros(p); this.emit('macros'); }
  async readStomps() { const p = await this.request(cfwRead.stomps()); if (p) this.stomps = decodeStomps(p); this.emit('stomps'); }
  async readAcid() {
    const p = await this.request(cfwRead.acid(0));
    if (p) {
      this.acid = decodeAcidState(p);
      if (this.acid.sel >= 1 && this.acid.sel <= 8) await this.readPattern(this.acid.sel);
    }
    this.emit('acid');
  }
  async readPattern(n) {
    if (!this.patterns[n]) {
      const p = await this.request(cfwRead.acid(n));
      if (p) this.patterns[n] = decodeAcidPattern(p);
    }
    return this.patterns[n];
  }

  async readLive() {
    this.liveReadPending = true;
    const p = await this.request(cfwRead.live(), 3000);
    this.liveReadPending = false;
    if (p) this.live = decodeLive(p);
    this.emit('live');
    return this.live;
  }

  /** Model names and parameters straight from the firmware (CFW 0.37), read once per firmware */
  async readCatalog(onProgress = () => {}) {
    if (this.catalog) return this.catalog;
    const ip = await this.request(cfwRead.catalogInfo());
    const info = ip && decodeCatalogInfo(ip);
    if (!info) return null;
    const cacheKey = `sonicstudio_cfw_catalog_${info.version}_${info.hash}`;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached?.blocks?.length === info.counts.length) { this.catalog = { ...info, blocks: cached.blocks }; this.emit('catalog'); return this.catalog; }
    } catch (_) {}
    const total = info.counts.reduce((a, b) => a + b, 0);
    const blocks = info.counts.map(() => []);
    let done = 0;
    for (let b = 0; b < info.counts.length; b++) {
      while (blocks[b].length < info.counts[b]) {
        const p = await this.request(cfwRead.catalogModels(b, blocks[b].length, 8), 2000);
        const page = p && decodeCatalogModels(p);
        if (!page || !page.models.length) return null;
        blocks[b].push(...page.models);
        done += page.models.length;
        onProgress(done, total);
      }
    }
    this.catalog = { ...info, blocks };
    try { localStorage.setItem(cacheKey, JSON.stringify({ blocks })); } catch (_) {}
    this.emit('catalog');
    return this.catalog;
  }

  findModel(block, id) { return this.catalog?.blocks[block]?.find(m => m.id === id) ?? null; }

  // --- Edits (live on the pedal) ---

  setMacros(macros) { this.macros = macros; this.schedule('macros', () => encodeMacros(this.macros)); this.emit('macros'); }
  setStomps(stomps) { this.stomps = stomps; this.schedule('stomps', () => encodeStomps(this.stomps)); this.emit('stomps'); }
  setDisplay(display) { this.display = display; this.schedule('display', () => encodeDisplay(this.display)); this.emit('display'); }

  /** Select pattern `sel` (0 = user pattern of the preset, 1-8 built-in) */
  async selectPattern(sel) {
    if (!this.acid?.block) return;
    if (sel) await this.readPattern(sel);
    this.acid.sel = sel;
    this.acidFlags = (this.acidFlags ?? 0) | 2;
    this.scheduleAcid();
  }

  /** Edit the steps: editing a built-in pattern turns it into the preset's user pattern */
  setAcidSteps(steps) {
    if (!this.acid) return;
    const fromBuiltIn = this.acid.sel >= 1;
    this.acid.steps = steps.slice(0, 16);
    this.acid.valid = true;
    if (fromBuiltIn) this.acid.sel = 0;
    this.acidFlags = (this.acidFlags ?? 0) | (fromBuiltIn && this.acid.block ? 3 : 1);
    this.scheduleAcid();
  }

  scheduleAcid() {
    this.schedule('acid', () => { const f = this.acidFlags; this.acidFlags = 0; return encodeAcid(f, this.acid.sel, this.acid.steps); }, 60);
    this.emit('acid');
  }

  /** Steps shown for the current selection */
  acidSteps() {
    if (!this.acid) return null;
    return this.acid.sel >= 1 ? (this.patterns[this.acid.sel] ?? this.acid.steps) : this.acid.steps;
  }

  async setModel(block, id) {
    const r = await this.write(cfwModelCommand(block, id));
    await sleep(150);
    await this.readLive();
    return r;
  }

  setParam(block, dsp, value, index) {
    if (this.live?.params && index >= 0) this.live.params[8 * block + index] = value;
    this.schedule(`param ${block}:${dsp}`, () => cfwParamCommand(block, dsp, value), 30);
  }

  async setBlockOn(block, on) {
    const r = await this.write(cfwBlockOnCommand(block, on));
    if (r === 0 && this.live) this.live.mask = on ? (this.live.mask | (1 << block)) : (this.live.mask & ~(1 << block));
    this.emit('live');
    return r;
  }
}

export const cherryPi = new CherryPi();
