/**
 * Which firmware the pedal runs, checked once per connection before any firmware-specific feature.
 *
 * Three reads, one at a time (a firmware that does not know a read simply does not answer):
 *   12 1A  base firmware version, u32 LE (V1.0.6 = 06 00 01 01)      every Smart Box firmware [P]
 *   12 2A  "SB-CFW0.5" info                                          only the CFW 0.5 (Guitar Training Generator) [P]
 *   12 3E  display settings                                          only CherryPi (EML CFW) 0.36+ [C]
 * CFW 0.5 uses 12/11 3B-3C too, with another meaning: CherryPi writes must never reach it, so
 * 12 3E is asked only when 12 2A got no answer.
 * Message formats from the SmartBox research notes (EDITOR.md 2.3, CFW05_HOOKS.md), re-implemented.
 *
 * On CherryPi a fourth read, 12 3F 00 (catalog header, EML CFW 0.37+), can tell a 10 + 10 build; the name lists
 * (12 24 / 12 20) tell it too, on any firmware (see user-slots.js). Everything else stays at 5 + 5.
 */
import { connection } from './connection.js';
import { cherryPi, cfwRead, decodeCatalogInfo } from './cherrypi.js';
import { setSlotCounts, slotCountsFromCatalog, withNamesEvidence, resetSlotCounts, STOCK_SLOTS } from './user-slots.js';

export const FIRMWARE_LABELS = {
  stock: 'Firmware originale',
  cherrypi: 'CherryPi',
  cfw05: 'CFW 0.5',
  unknown: 'Firmware sconosciuto'
};

export const firmwareRead = {
  version: () => [0x12, 0x1A],
  cfwInfo: () => [0x12, 0x2A]
};

/** 12 1A answer -> "V1.0.6" (u32 LE: patch, minor, major, family), null if malformed */
export function decodeFirmwareVersion(p) {
  if (!p || p.length < 6 || p[0] !== 0x12 || p[1] !== 0x1A) return null;
  return `V${p[4]}.${p[3]}.${p[2]}`;
}

/** 12 2A answer -> the CFW name it carries ("SB-CFW0.5"), null if none */
export function decodeCfwInfo(p) {
  if (!p || p.length < 3 || p[0] !== 0x12 || p[1] !== 0x2A) return null;
  let s = '';
  for (const b of p.slice(2)) s += b >= 0x20 && b < 0x7F ? String.fromCharCode(b) : '\n';
  const m = s.match(/[A-Za-z0-9-]*CFW[0-9.]*/);
  return m ? m[0] : null;
}

/** Combine the three answers into one result */
export function classifyFirmware({ version, cfwInfo, cherryPi: cp }) {
  if (cfwInfo) return { kind: 'cfw05', version, cfwName: cfwInfo };
  if (cp) return { kind: 'cherrypi', version, cfwName: 'CherryPi' };
  if (version) return { kind: 'stock', version, cfwName: null };
  return { kind: 'unknown', version: null, cfwName: null };
}

export function firmwareLabel(fw) {
  if (!fw) return '';
  const base = fw.version ? ` ${fw.version}` : '';
  if (fw.kind === 'stock') return `${FIRMWARE_LABELS.stock}${base}`;
  if (fw.kind === 'unknown') return FIRMWARE_LABELS.unknown;
  const slots = fw.slots && (fw.slots.Clone > 5 || fw.slots.IR > 5) ? `, ${fw.slots.Clone} + ${fw.slots.IR} slot` : '';
  return `${fw.kind === 'cfw05' ? fw.cfwName : FIRMWARE_LABELS.cherrypi}${fw.version ? ` (base ${fw.version})` : ''}${slots}`;
}

export class FirmwareDetector {
  constructor(conn = connection, cp = cherryPi) {
    this.conn = conn;
    this.cp = cp;
    this.info = null; // null = not checked yet
    this.running = null;
    this.listeners = new Set();
    conn.onStatusChange?.((s) => {
      if (s.isConnected) return;
      this.info = null;
      this.running = null;
      resetSlotCounts();
      this.emit();
    });
  }

  onChange(cb) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  emit() { this.listeners.forEach(cb => { try { cb(this.info); } catch (_) {} }); }

  /** Run the checks (once per connection; concurrent callers share the same run) */
  detect() {
    if (!this.running) this.running = this.run().finally(() => { this.running = null; });
    return this.running;
  }

  async run() {
    const ask = (bytes, ms) => this.cp.request(bytes, ms);
    const version = decodeFirmwareVersion(await ask(firmwareRead.version(), 600));
    const cfwInfo = decodeCfwInfo(await ask(firmwareRead.cfwInfo(), 600));
    let cp = false;
    if (cfwInfo) {
      this.cp.block(`${cfwInfo}: le funzioni CherryPi restano disattivate (usa gli stessi comandi con un altro significato).`);
    } else {
      cp = await this.cp.detect();
    }
    // Clone / User IR slots: from the CherryPi catalog header or the name lists (user-slots.js), else 5 + 5
    let slots = { Clone: STOCK_SLOTS, IR: STOCK_SLOTS };
    if (cp) {
      const header = decodeCatalogInfo(await ask(cfwRead.catalogInfo(), 1500) || []);
      if (header) slots = slotCountsFromCatalog(header.counts);
    }
    if (!this.conn.isConnected) return null;
    slots = withNamesEvidence(slots);
    this.info = { ...classifyFirmware({ version, cfwInfo, cherryPi: cp }), slots };
    this.conn.log(`Firmware della pedaliera: ${firmwareLabel(this.info)}.`, this.info.kind === 'unknown' ? 'warning' : 'info');
    if (setSlotCounts(slots) || slots.Clone > STOCK_SLOTS || slots.IR > STOCK_SLOTS) {
      this.conn.log(`Slot utente: ${slots.Clone} Clone AMP e ${slots.IR} User IR.`, 'info');
    }
    this.emit();
    return this.info;
  }
}

export const firmware = new FirmwareDetector();
