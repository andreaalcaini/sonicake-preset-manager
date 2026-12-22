/**
 * Virtual Sonicake pedal for the automated tests.
 *
 * It answers like the real hardware (formats taken from captured USB traffic and pedal logs):
 * answers split in 19-byte transport frames, ACK [14 08 00] for every frame of a stream and
 * every [11 ..] command, slot names that only change ~2.5 s after a flash (the pedal is still
 * committing, and ignores commands meanwhile). It checks what the site sends: SysEx framing,
 * nibble bytes, CRC8 PEC and the >= 8 ms pause between flash packets.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const fixture = (name) => new Uint8Array(readFileSync(path.join(ROOT, 'test', 'fixtures', name)));

/** Minimal browser globals the engine modules expect */
export function installBrowserStubs() {
  const store = {};
  globalThis.localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  };
  globalThis.window = globalThis.window || { isSecureContext: true, location: { hostname: 'localhost' }, addEventListener() {} };
}

/** Import the site modules (after installBrowserStubs) */
export async function loadSite() {
  const imp = (p) => import(pathToFileURL(path.join(ROOT, p)).href);
  return {
    P: await imp('src/core/protocol.js'),
    connection: (await imp('src/core/connection.js')).connection,
    engine: (await imp('src/core/preset-engine.js')).presetEngine,
    PrstParser: (await imp('src/core/prst-parser.js')).PrstParser,
    C: (await imp('src/data/command-library.js')).COMMAND_LIBRARY_DATA,
    bundle: await imp('src/utils/bundle-encoder.js')
  };
}

const enc = (s, n) => { const b = new Uint8Array(n); for (let i = 0; i < Math.min(n, s.length); i++) b[i] = s.charCodeAt(i); return b; };
export const ascii = (b) => { let s = ''; for (const x of b) { if (x === 0) break; s += String.fromCharCode(x); } return s; };

export class VirtualPedal {
  /**
   * @param {object} site       modules returned by loadSite()
   * @param {'usb'|'ble'|'ble5'} transport  usb = Web MIDI messages; ble = frames split in 20-byte
   *        notifications; ble5 = up to 5 frames per notification (large MTU)
   * @param {object} [options]
   * @param {number} [options.commitMs]  time the pedal needs to commit a flashed slot
   * @param {'all'|'none'|number} [options.flashAck]  ACK every flash packet, none, or only the first N
   * @param {boolean} [options.slots10]  CherryPi 10 + 10 build: 10 Clone and 10 User IR slots in the name lists
   * @param {boolean} [options.catalog10]  the catalog says 10 + 10 too (default: same as slots10)
   */
  constructor(site, transport = 'usb', { commitMs = 2500, flashAck = 'all', cfw = false, cfw05 = false, version = [0x06, 0x00, 0x01, 0x01], cloneReadback = true, slots10 = false, catalog10 = slots10 } = {}) {
    this.site = site;
    this.cloneReadback = cloneReadback; // answers 12 25 (Clone slot read-back, stock firmware)
    this.slots = slots10 ? 10 : 5; // Clone and User IR slots
    this.cloneData = Array(this.slots).fill(null); // Low Model stored in each Clone slot
    this.controlChanges = []; // [cc, value] received as standard MIDI Control Change
    this.globals = { 0x202: 72, 0x301: -3, 0x401: 0, 0x402: 5, 0x405: -20 }; // 12 10 / 11 11 (tag -> i32)
    this.globalsReply = true;
    this.transport = transport;
    this.commitMs = commitMs;
    this.flashAck = flashAck;
    this.flashPacketsReceived = 0;
    this.rawFrames = []; // every frame received, as uppercase hex (to compare with captures)
    this.renames = [];
    this.deletes = [];
    const userNames = ['APP TEST', 'Creamy OD', 'Pure Clean', 'Creamy OD', 'Dark Wave', 'Pure Clean', 'Metal Riff'];
    this.presets = Array.from({ length: 100 }, (_, i) => {
      const name = i < 50 ? (userNames[i] || `User${i + 1}`) : `Fact${i - 49}`;
      const raw = new Uint8Array(502);
      raw.set(enc(name, 16), 0);
      for (let k = 16; k < 502; k++) raw[k] = (i * 7 + k) & 0xFF;
      return { name, raw };
    });
    this.clone = [{ name: 'Marshall 1959BJA', used: 1 }, { name: 'Brit Crunch', used: 1 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: '', used: 0 }];
    this.ir = [{ name: 'Marshall V30 4x12', used: 1 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: '', used: 0 }];
    if (slots10) {
      // Slots 6-10 of the 10 + 10 build: two of them already filled
      this.clone.push({ name: 'Plexi Six', used: 1 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: 'Tenth Amp', used: 1 });
      this.ir.push({ name: '', used: 0 }, { name: 'Greenback 7', used: 1 }, { name: '', used: 0 }, { name: '', used: 0 }, { name: 'Last Cab', used: 1 });
    }
    this.current = 0;
    this.activeClone = 0;
    this.ampMode = 0;
    this.committingUntil = 0;
    this.pendingCommit = null;
    this.stream = null;
    this.errors = [];
    this.commands = [];
    this.ignoredWhileBusy = [];
    this.flashes = [];
    this.imports = [];
    this.lastFrameAt = 0;
    this.minGap = Infinity;
    // CherryPi custom firmware (EML CFW 0.37): answers 12 3B-3F and checks 11 3B-3E like the pedal
    this.cfw = cfw;
    // Other custom firmware (CFW 0.5): answers 12 2A, uses 3B/3C with another meaning
    this.cfw05 = cfw05;
    // Base firmware version answered to 12 1A (u32 LE, V1.0.6); null = no answer
    this.version = version;
    this.liveModified = false; // dirty flag answered to 12 45
    this.cfwWrites = [];
    this.macros = [255, 255, 255, 255, 255, 255, 255, 255, ...Array(4).fill([0, 60, 10, 40, 0, 100]).flat()];
    this.stomps = [0b100, 0b10000000]; // DRV on the left switch, DLY on the right one
    this.acid = { block: 1, sel: 0, valid: false, steps: Array(16).fill(63) };
    this.display = [5, 6, 2, 0, 10, 0, 1, 0];
    this.catalog = catalog10 ? CFW_CATALOG_10 : CFW_CATALOG; // catalog10 false + slots10: names only
  }

  /**
   * Something changed on the pedal itself (knob, FX button, footswitch, SAVE): it sends the
   * message unasked, in 19-byte frames like every answer (EDITOR.md 2.5 of the SmartBox notes).
   */
  pushFromPedal(payload) { this.respond(Uint8Array.from(payload)); }
  turnKnob(block, param, value) {
    const f = new DataView(new ArrayBuffer(4)); f.setFloat32(0, value, true);
    this.pushFromPedal([0x12, 0x48, block, 0, 0, 0, param, 0, 0, 0, ...new Uint8Array(f.buffer)]);
  }
  toggleBlock(block, on) { this.pushFromPedal([0x12, 0x49, block, 0, 0, 0, on ? 1 : 0, 0, 0, 0]); }

  /** Plug the pedal into the site's connection object */
  attach() {
    const { connection } = this.site;
    connection.isConnected = true;
    connection.connectionType = this.transport === 'usb' ? 'usb' : 'ble';
    if (this.transport === 'usb') {
      connection.midiOutput = { send: (b) => this.receive(Uint8Array.from(b)) };
    } else {
      connection.bleCharacteristic = {
        writeValueWithoutResponse: async (b) => this.receive(b[0] === 0x80 && b[1] === 0x80 ? b.slice(2) : b)
      };
    }
  }

  respond(payload, delay = 1) {
    if (this.deaf) return; // USB link stalled: the pedal plays on but sends nothing back
    const { P, connection } = this.site;
    const frames = P.buildStreamingFlashPackets(payload);
    setTimeout(() => {
      if (this.transport === 'usb') {
        for (const f of frames) connection.handleUsbMidiMessage({ data: f });
      } else if (this.transport === 'ble5') {
        for (let i = 0; i < frames.length; i += 5) {
          const bytes = [0x80];
          for (const f of frames.slice(i, i + 5)) bytes.push(0x80, ...f);
          connection.handleBleNotification(Uint8Array.from(bytes));
        }
      } else {
        for (const f of frames) {
          for (let o = 0; o < f.length; o += 18) {
            const head = o === 0 ? [0x80, 0x80] : [0x80];
            connection.handleBleNotification(Uint8Array.from([...head, ...f.slice(o, o + 18)]));
          }
        }
      }
    }, delay);
  }

  ack(code = 0) { this.respond(Uint8Array.from([0x14, 0x08, code])); }

  commitIfDue() {
    if (this.pendingCommit && Date.now() >= this.committingUntil) {
      const { kind, slot, name } = this.pendingCommit;
      (kind === 'clone' ? this.clone : this.ir)[slot] = { name, used: 1 };
      this.pendingCommit = null;
    }
  }

  /** 12 25 reply [P]: same layout as the 11 25 write payload (2,770 bytes), zeros when the slot is empty */
  cloneReadbackPayload(slot) {
    this.commitIfDue();
    const out = new Uint8Array(2770);
    out.set([0x12, 0x25, 0, 0, 0, 0, slot]);
    const entry = this.clone[slot];
    if (!entry || !entry.used) return out;
    if (!this.cloneData[slot]) {
      // Slots filled before the test: a synthetic model with a valid header
      const clo = new Uint8Array(8840);
      clo.set([0x56, 0x54, 0x53, 0x49]);
      for (let k = 12; k < clo.length; k++) clo[k] = (slot * 31 + k * 7) & 0xFF;
      this.cloneData[slot] = this.site.P.convertCLOToLowModel(clo);
    }
    out.set(enc(entry.name, 16), 10);
    out.set(this.cloneData[slot], 74);
    return out;
  }

  /** 12 10 reply [P]: one container record (tag 1) with the global settings, plus a version record */
  globalsPayload() {
    const rec = (tag, v) => [tag & 0xFF, tag >> 8, v.length & 0xFF, v.length >> 8, ...v];
    const i32 = (v) => Array.from(new Uint8Array(Int32Array.of(v).buffer));
    const inner = Object.entries(this.globals).flatMap(([t, v]) => rec(Number(t), i32(v)));
    return Uint8Array.from([0x12, 0x10, ...rec(0x101, i32(0x01010006)), ...rec(1, inner)]);
  }

  slotNamesPayload(kind) {
    this.commitIfDue();
    const list = kind === 'clone' ? this.clone : this.ir;
    // 2 + one occupancy byte per slot + 16 bytes per name (10 + 10: same layout with 10 slots [?])
    const n = list.length;
    const out = new Uint8Array(2 + n * 17);
    out.set([0x12, kind === 'clone' ? 0x24 : 0x20], 0);
    list.forEach((s, i) => { out[2 + i] = s.used ? 0 : 1; out.set(enc(s.name || 'Empty', 16), 2 + n + i * 16); });
    return out;
  }

  receive(bytes) {
    // Arrival time first: decoding and CRC below can stall (GC on a busy CI runner) and would
    // shorten the measured gap to the next frame
    const arrivedAt = performance.now();
    const { P } = this.site;
    if (bytes[0] === 0xC0) return; // optional MIDI Program Change
    if ((bytes[0] & 0xF0) === 0xB0) { this.controlChanges.push([bytes[1], bytes[2]]); return; } // standard MIDI CC
    this.rawFrames.push(Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('').toUpperCase());
    if (bytes[0] !== 0xF0 || bytes[bytes.length - 1] !== 0xF7) { this.errors.push('frame senza F0/F7'); return; }
    const n = bytes.slice(1, -1);
    if (n.some(x => x > 0x0F)) { this.errors.push('byte non-nibble nel frame'); return; }
    const by = k => (n[k] << 4) | n[k + 1];
    const total = by(2), idx = by(4), len = by(6);
    const payload = [];
    for (let k = 8; k + 1 < n.length; k += 2) payload.push(by(k));
    if (payload.length !== len) this.errors.push(`lunghezza ${payload.length} != ${len}`);
    if (P.calculateCRC8(Uint8Array.from([total, idx, len, ...payload.slice(0, len)])) !== by(0)) {
      this.errors.push(`CRC errato (frame ${idx}/${total})`);
    }

    if (total > 1) {
      if (idx > 0) this.minGap = Math.min(this.minGap, arrivedAt - this.lastFrameAt);
      this.lastFrameAt = arrivedAt;
      if (idx === 0) this.stream = { total, chunks: [], flash: payload[0] === 0x11 && (payload[1] === 0x25 || payload[1] === 0x21) };
      if (!this.stream) { this.errors.push('frame di stream senza intestazione'); return; }
      this.stream.chunks[idx] = payload.slice(0, len);
      if (this.stream.flash) this.flashPacketsReceived++;
      const complete = this.stream.chunks.filter(Boolean).length === total;
      const ackThis = !this.stream.flash || this.flashAck === 'all' || (typeof this.flashAck === 'number' && idx < this.flashAck);
      if (ackThis && !(complete && !this.stream.flash)) this.ack();
      if (complete) {
        const data = Uint8Array.from(this.stream.chunks.flat());
        const flash = this.stream.flash;
        this.stream = null;
        const code = this.onStream(data, total);
        if (!flash) this.ack(code ?? 0);
      }
      return;
    }

    const p = payload.slice(0, len);
    this.commitIfDue();
    const busy = Date.now() < this.committingUntil;
    this.commands.push({ p, busy });
    if (p[0] === 0x12) {
      if (p[1] === 0x1A) return this.version ? this.respond(Uint8Array.from([0x12, 0x1A, ...this.version])) : undefined;
      if (p[1] === 0x2A) {
        if (!this.cfw05) return;
        const out = [0x12, 0x2A, ...'SB-CFW0.5'.split('').map(c => c.charCodeAt(0)), 0, 0x07, 0, 0, 0, 0x01, 0x00, 0x10, 0x00];
        return this.respond(Uint8Array.from(out));
      }
      if (this.cfw05 && p[1] >= 0x3B && p[1] <= 0x3E) { this.errors.push(`lettura CherryPi 12 ${p[1].toString(16)} inviata al CFW 0.5`); return; }
      if (this.cfw && p[1] >= 0x3B && p[1] <= 0x3F) return this.cfwRead(p);
      if (p[1] === 0x24) return this.respond(this.slotNamesPayload('clone'));
      if (p[1] === 0x10) return this.globalsReply ? this.respond(this.globalsPayload()) : undefined;
      if (p[1] === 0x25) {
        if (p[2] >= this.slots) { this.errors.push(`lettura Clone ${p[2] + 1} su una pedaliera con ${this.slots} slot`); return; }
        return this.cloneReadback ? this.respond(this.cloneReadbackPayload(p[2])) : undefined;
      }
      if (p[1] === 0x20) return this.respond(this.slotNamesPayload('ir'));
      if (p[1] === 0x40) {
        const out = new Uint8Array(2002);
        out.set([0x12, 0x40]);
        this.presets.forEach((pr, i) => { out[2 + i * 20] = i; out.set(enc(pr.name, 16), 2 + i * 20 + 4); });
        return this.respond(out);
      }
      if (p[1] === 0x43) return this.respond(Uint8Array.from([0x12, 0x43, this.current, 0]));
      if (p[1] === 0x45) return this.respond(Uint8Array.from([0x12, 0x45, this.liveModified ? 1 : 0]));
      if (p[1] === 0x41) return this.respond(fixture('preset4_dump.bin'));
      if (p[1] === 0x4F) {
        const out = new Uint8Array(508);
        out.set([0x12, 0x4F, 0xFF, 0xFF, 0xFF, 0xFF]);
        out.set(this.presets[p[2]].raw, 6);
        return this.respond(out);
      }
      return;
    }
    if (p[0] === 0x11) {
      if (busy) this.ignoredWhileBusy.push(p);
      if (p[1] === 0x43 && !busy) { this.current = p[2]; this.respond(Uint8Array.from([0x12, 0x1B, 0x01, 0, 0, 0])); }
      if (p[1] === 0x49 && p[2] === 0x09 && !busy) this.ampMode = p[6];
      if (p[1] === 0x47 && p[2] === 0x09 && !busy) { this.activeClone = p[10]; this.respond(Uint8Array.from([0x12, 0x45, 0x01])); }
      if (p[1] === 0x11 && p.length >= 10) {
        const tag = p[2] | (p[3] << 8) | (p[4] << 16) | (p[5] << 24);
        this.globals[tag] = new DataView(Uint8Array.from(p.slice(6, 10)).buffer).getInt32(0, true);
      }
      if ((p[1] === 0x27 || p[1] === 0x23) && !busy) {
        // Slot delete (11 27 Clone / 11 23 IR + model id u32 LE, from the MCU code)
        const kind = p[1] === 0x27 ? 'clone' : 'ir';
        const tail = kind === 'clone' ? [0x00, 0x00, 0x0F] : [0x00, 0x10, 0x0A];
        if (p.length !== 6 || p[3] !== tail[0] || p[4] !== tail[1] || p[5] !== tail[2]) { this.errors.push(`eliminazione ${kind} con id sbagliato`); return this.ack(1); }
        if (p[2] >= this.slots) { this.errors.push(`eliminazione ${kind} ${p[2] + 1} su una pedaliera con ${this.slots} slot`); return this.ack(1); }
        this.deletes.push({ kind, slot: p[2] });
        (kind === 'clone' ? this.clone : this.ir)[p[2]] = { name: kind === 'clone' ? '' : `User IR ${p[2] + 1}`, used: 0 };
        if (kind === 'clone') this.cloneData[p[2]] = null;
      }
      if (p[1] === 0x4A) this.presets[p[2]].name = ascii(Uint8Array.from(p.slice(6, 16)));
      if (this.cfw05 && p[1] >= 0x3B && p[1] <= 0x3E) this.errors.push(`scrittura CherryPi 11 ${p[1].toString(16)} inviata al CFW 0.5`);
      if (this.cfw && p[1] >= 0x3B && p[1] <= 0x3E) return this.ack(this.cfwWrite(p) ? 0 : 1);
      this.ack();
    }
  }

  onStream(data, total) {
    if (data[0] === 0x11 && (data[1] === 0x25 || data[1] === 0x21)) {
      const kind = data[1] === 0x25 ? 'clone' : 'ir';
      if (data[6] >= this.slots) { this.errors.push(`scrittura ${kind} ${data[6] + 1} su una pedaliera con ${this.slots} slot`); return; }
      this.flashes.push({ kind, slot: data[6], len: data.length, total, data });
      this.pendingCommit = { kind, slot: data[6], name: ascii(data.subarray(10, 26)) };
      if (kind === 'clone') this.cloneData[data[6]] = data.slice(74, 74 + 2696);
      this.committingUntil = Date.now() + this.commitMs;
    } else if (data[0] === 0x11 && (data[1] === 0x26 || data[1] === 0x22) && data.length === 22) {
      // Native slot rename (captured from Sonicake Manager): only the name changes, immediately
      const kind = data[1] === 0x26 ? 'clone' : 'ir';
      const name = ascii(data.subarray(6, 22));
      if (data[2] >= this.slots) { this.errors.push(`rinomina ${kind} ${data[2] + 1} su una pedaliera con ${this.slots} slot`); return; }
      this.renames.push({ kind, slot: data[2], name });
      (kind === 'clone' ? this.clone : this.ir)[data[2]] = { name, used: 1 };
    } else if (data[0] === 0x11 && data[1] === 0x4F) {
      this.imports.push({ slot: data[2], len: data.length });
      this.presets[data[2]] = { name: ascii(data.subarray(6, 22)), raw: data.slice(6) };
    } else if (this.cfw && data[0] === 0x11 && data[1] >= 0x3B && data[1] <= 0x3E) {
      return this.cfwWrite(Array.from(data)) ? 0 : 1;
    } else {
      this.errors.push(`stream sconosciuto ${data[0].toString(16)} ${data[1].toString(16)}`);
    }
  }

  cfwRead(p) {
    const u16 = (v) => [v & 0xFF, v >> 8];
    if (p[1] === 0x3B) return this.respond(Uint8Array.from([0x12, 0x3B, ...this.macros]));
    if (p[1] === 0x3C) return this.respond(Uint8Array.from([0x12, 0x3C, ...u16(this.stomps[0]), ...u16(this.stomps[1])]));
    if (p[1] === 0x3E) return this.respond(Uint8Array.from([0x12, 0x3E, ...this.display]));
    if (p[1] === 0x3D) {
      const n = p[2] ?? 0;
      if (n >= 1 && n <= 8) return this.respond(Uint8Array.from([0x12, 0x3D, n, ...Array.from({ length: 16 }, (_, i) => (i % 4 === 0 ? n + i : 63))]));
      const a = this.acid;
      return this.respond(Uint8Array.from([0x12, 0x3D, 0, a.block, a.block ? a.sel : 255, a.valid ? 1 : 0, ...a.steps]));
    }
    if (p[1] === 0x3F) {
      const counts = this.catalog.map(b => b.length);
      if (p[2] === 0) return this.respond(Uint8Array.from([0x12, 0x3F, 0, ...'0.37'.split('').map(c => c.charCodeAt(0)), 1, 2, 3, 4, 10, ...counts]));
      const [blk, first, n] = [p[3], p[4], p[5]];
      const out = [0x12, 0x3F, 1, blk, first, 0];
      const str = (s) => [s.length, ...s.split('').map(c => c.charCodeAt(0))];
      const f = (v) => { const d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, true); return [0, 1, 2, 3].map(i => d.getUint8(i)); };
      for (const m of this.catalog[blk].slice(first, first + n)) {
        out.push(m.id & 0xFF, (m.id >> 8) & 0xFF, (m.id >> 16) & 0xFF, (m.id >>> 24) & 0xFF, m.params.length, ...str(m.name));
        for (const q of m.params) out.push(...str(q.name), ...f(q.min), ...f(q.max), ...f(q.step), ...f(q.def), q.dsp);
        out[5]++;
      }
      return this.respond(Uint8Array.from(out));
    }
  }

  /** Same checks as the CFW; returns false (ACK 01) for a write the pedal would reject */
  cfwWrite(p) {
    const r = p.slice(2);
    this.cfwWrites.push(p.slice());
    const bits = (v) => v.toString(2).replace(/0/g, '').length;
    if (p[1] === 0x3B) {
      if (r.length !== 32) return false;
      for (let s = 0; s < 4; s++) {
        const [b, q] = [r[2 * s], r[2 * s + 1]];
        if (b === 255 ? q !== 255 : b >= 10 || q >= 8) return false;
        for (let l = 0; l < s; l++) if (b !== 255 && r[2 * l] === b && r[2 * l + 1] === q) return false;
        const a = r.slice(8 + 6 * s, 14 + 6 * s);
        if (a[0] > 2 || a.slice(1).some(v => v > 100) || (a[0] === 2 && (a[2] > 3 || a[3] > 1))) return false;
      }
      this.macros = r;
    } else if (p[1] === 0x3C) {
      if (r.length !== 4) return false;
      const [l, rr] = [r[0] | (r[1] << 8), r[2] | (r[3] << 8)];
      if (l >= 1024 || rr >= 1024 || (l & rr) || bits(l) > 3 || bits(rr) > 3) return false;
      this.stomps = [l, rr];
    } else if (p[1] === 0x3D) {
      if (r.length !== 18 || !r[0] || r[0] > 3 || ((r[0] & 2) && (r[1] > 8 || !this.acid.block))
        || ((r[0] & 1) && r.slice(2).some(s => (s & 63) !== 63 && (s & 63) > 47))) return false;
      if (r[0] & 1) { this.acid.steps = r.slice(2); this.acid.valid = true; }
      if (r[0] & 2) this.acid.sel = r[1];
    } else {
      const range = [[1, 7], [1, 7], [0, 6], [0, 1], [0, 12], [0, 7], [0, 1], [0, 1]];
      if (r.length !== 8 || r.some((v, i) => v < range[i][0] || v > range[i][1])) return false;
      this.display = r;
    }
    return true;
  }
}

const prm = (name, dsp, max = 100, def = 50) => ({ name, min: 0, max, step: 1, def, dsp });
/** Small CFW effect catalog: 10 blocks, Acid in FX1 */
export const CFW_CATALOG = [
  [{ id: 0x1b000001, name: 'Gate', params: [prm('Thresh', 0)] }],
  [{ id: 0x02000001, name: 'Chorus', params: [prm('Depth', 0), prm('Rate', 1)] }, { id: 0x020000a0, name: 'Acid', params: [prm('Cutoff', 0), prm('Reso', 1), prm('Decay', 2), prm('Accent', 3)] }],
  [{ id: 0x03000001, name: 'Tube OD', params: [prm('Gain', 0), prm('Tone', 1), prm('Level', 2)] }],
  [{ id: 0x07000001, name: 'Brit 800', params: [prm('Gain', 0), prm('Bass', 1), prm('Mid', 2), prm('Treble', 3), prm('Vol', 4)] }],
  [{ id: 0x08000001, name: 'V30 4x12', params: [] }],
  [{ id: 0x09000001, name: 'EQ 5', params: [prm('Low', 1, 12, 0), prm('High', 0, 12, 0)] }],
  [{ id: 0x0a000001, name: 'Phaser', params: [prm('Rate', 0)] }],
  [{ id: 0x0b000001, name: 'Analog', params: [prm('Time', 0, 2000, 400), prm('Fdbk', 1), prm('Mix', 2)] }],
  [{ id: 0x0c000001, name: 'Hall', params: [prm('Decay', 0), prm('Mix', 1)] }],
  [{ id: 0x0f000000, name: 'Clone 1', params: [] }]
];

/** The same catalog on a CherryPi 10 + 10 build: 15 factory cabinets + 10 User IR, 10 Clone slots */
export const CFW_CATALOG_10 = CFW_CATALOG.map((block, b) => {
  if (b === 4) {
    return [
      ...Array.from({ length: 15 }, (_, i) => ({ id: 0x0A000000 + i, name: `Cab ${i + 1}`, params: [] })),
      ...Array.from({ length: 10 }, (_, i) => ({ id: 0x0A100000 + i, name: `User IR ${i + 1}`, params: [] }))
    ];
  }
  if (b === 9) return Array.from({ length: 10 }, (_, i) => ({ id: 0x0F000000 + i, name: `Clone ${i + 1}`, params: [] }));
  return block;
});
