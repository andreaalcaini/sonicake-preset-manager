/**
 * User capture slots: Clone AMP (NAM) and User IR.
 *
 * Every firmware has 5 + 5 [C]. A 10 + 10 build is recognised in two ways, whichever comes first:
 *   - the name lists (12 24 Clone, 12 20 User IR) come back with 10 slots: 2 + 10 x 17 = 172 bytes instead of
 *     87 [C for 87 on CherryPi 0.37 5 + 5, Andrea's pedal 2026-12-18; P for 172];
 *   - the CherryPi catalog (12 3F 00) lists 10 Clone models [P]. The real 5 + 5 catalog lists the Clone and IR
 *     blocks as one model each (counts ... IR 1 ... Clone 1) [C], so a cabinet count is no evidence.
 * Stock, CFW 0.5, CherryPi 5 + 5 and a pedal that does not answer stay at 5 + 5.
 *
 * 10 + 10 layout, from the SmartBox research (SLOTS10.md steps S2-S5, cfw/slots10.json) [P]:
 *   User IR n (0-9)  model id 0x0A100000 + n, IR block model 15 + n   -> fxId 416 + n
 *   Clone n (0-9)    model id 0x0F000000 + n, block 9 model n          -> fxId 901 + n
 *   uploads 11 21 / 11 25, renames 11 22 / 11 26 and the read-back 12 25 take slots 0-9;
 *   the name lists 12 20 / 12 24 = one occupancy byte + one 16-byte name per slot [?].
 * Slots 6-10 exist in the library only while the pedal has them, so nothing changes on a 5 + 5 pedal.
 */
import { MODULE_LIBRARY_DATA } from '../data/module-library.js';
import { COMMAND_LIBRARY_DATA } from '../data/command-library.js';
import { HARDWARE_FXID_TO_INTERNAL_ID, EFFECT_SIGNATURE_TO_NAME_MAP, buildStreamingFlashPackets } from './protocol.js';

export const STOCK_SLOTS = 5;
export const MAX_SLOTS = 10;
export const FACTORY_CABS = 15;
export const CLONE_BASE = 901;
export const IR_BASE = 416;
const CLONE_HW = 0x0F000000;
const IR_HW = 0x0A100000;

const counts = { Clone: STOCK_SLOTS, IR: STOCK_SLOTS };
// Slots seen in the name lists of this connection: the catalog check never takes them away
const fromNames = { Clone: STOCK_SLOTS, IR: STOCK_SLOTS };
const listeners = new Set();

const kind = (type) => (type === 'Clone' || type === 'clone' || type === 'amp' ? 'Clone' : 'IR');

/** Slots of a type on the connected pedal (5 until a 10 + 10 firmware is recognised) */
export const slotCount = (type) => counts[kind(type)];
export const slotCounts = () => ({ ...counts });
export const isCloneFxId = (id) => id >= CLONE_BASE && id < CLONE_BASE + counts.Clone;
export const isUserIrFxId = (id) => id >= IR_BASE && id < IR_BASE + counts.IR;
/** Slot index (0-based) kept inside the pedal's slots */
export const clampSlot = (type, i) => Math.max(0, Math.min(slotCount(type) - 1, parseInt(i, 10) || 0));
/** True if the 0-based index is a slot of the pedal */
export const isValidSlot = (type, i) => Number.isInteger(i) && i >= 0 && i < slotCount(type);

export function onSlotCountChange(cb) { listeners.add(cb); return () => listeners.delete(cb); }

/**
 * Slot counts from the CherryPi catalog header (decodeCatalogInfo().counts, blocks NR FX1 DRV AMP IR EQ FX2 DLY
 * RVB Clone): exactly 10 Clone models = a 10 + 10 build; 15 + 10 cabinets also count as 10 User IR. Anything
 * else stays at 5: the app only knows these two layouts.
 */
export function slotCountsFromCatalog(blockCounts) {
  if (blockCounts?.[9] === MAX_SLOTS) return { Clone: MAX_SLOTS, IR: MAX_SLOTS };
  const ir = Number.isFinite(blockCounts?.[4]) ? blockCounts[4] - FACTORY_CABS : null;
  return { Clone: STOCK_SLOTS, IR: ir === MAX_SLOTS ? MAX_SLOTS : STOCK_SLOTS };
}

/** Slots that fit in a name list answer of `bytes` bytes (12 24 / 12 20 + one occupancy byte and 16 per slot) */
export const slotsInNamesAnswer = (bytes) => (bytes >= 2 + MAX_SLOTS * 17 ? MAX_SLOTS : STOCK_SLOTS);

/** A name list came back with 10 slots: that type has 10 on this pedal (kept until disconnect) */
export function noteSlotsFromNames(type, n) {
  if (n !== MAX_SLOTS) return false;
  fromNames[kind(type)] = MAX_SLOTS;
  return setSlotCounts({ ...counts, [kind(type)]: MAX_SLOTS });
}

/** Counts of a check (catalog) together with what the name lists already showed */
export const withNamesEvidence = (next) => ({
  Clone: Math.max(next?.Clone ?? STOCK_SLOTS, fromNames.Clone),
  IR: Math.max(next?.IR ?? STOCK_SLOTS, fromNames.IR)
});

/** Back to 5 + 5, forgetting what this connection showed (disconnect) */
export function resetSlotCounts() {
  fromNames.Clone = STOCK_SLOTS;
  fromNames.IR = STOCK_SLOTS;
  return setSlotCounts({ Clone: STOCK_SLOTS, IR: STOCK_SLOTS });
}

/** Model select command (11 47), same form as the library's: block, block again, model id u32 LE */
export function modelSelectHex(block, modelId) {
  const p = [0x11, 0x47, block, 0, 0, 0, block, 0, 0, 0, modelId & 0xFF, (modelId >>> 8) & 0xFF, (modelId >>> 16) & 0xFF, (modelId >>> 24) & 0xFF];
  const frame = buildStreamingFlashPackets(Uint8Array.from(p))[0];
  return '8080' + Array.from(frame, (b) => b.toString(16).padStart(2, '0')).join('');
}

function addSlot(type, i) {
  const isClone = type === 'Clone';
  const lib = MODULE_LIBRARY_DATA.effectLibrary;
  const fxId = (isClone ? CLONE_BASE : IR_BASE) + i;
  const template = lib[isClone ? CLONE_BASE : IR_BASE];
  if (!lib[fxId] && template) {
    lib[fxId] = { ...JSON.parse(JSON.stringify(template)), name: isClone ? `User Profile ${i + 1}` : `User IR ${i + 1}` };
  }
  const mod = MODULE_LIBRARY_DATA.modules?.find((m) => m.moduleId === (isClone ? 9 : 4));
  if (mod && !mod.effects.includes(fxId)) mod.effects.push(fxId);
  const cmds = COMMAND_LIBRARY_DATA.effectTypes[isClone ? 3 : 4];
  if (cmds && !cmds[fxId]) cmds[fxId] = modelSelectHex(isClone ? 9 : 4, (isClone ? CLONE_HW : IR_HW) + i);
  HARDWARE_FXID_TO_INTERNAL_ID[(isClone ? CLONE_HW : IR_HW) + i] = fxId;
  const sigs = EFFECT_SIGNATURE_TO_NAME_MAP[isClone ? 9 : 4]?.signatures;
  if (sigs) sigs[isClone ? i.toString(16).padStart(2, '0') : `0700${i.toString(16).padStart(2, '0')}000001`] = lib[fxId]?.name;
}

function removeSlot(type, i) {
  const isClone = type === 'Clone';
  const fxId = (isClone ? CLONE_BASE : IR_BASE) + i;
  delete MODULE_LIBRARY_DATA.effectLibrary[fxId];
  const mod = MODULE_LIBRARY_DATA.modules?.find((m) => m.moduleId === (isClone ? 9 : 4));
  if (mod) mod.effects = mod.effects.filter((f) => f !== fxId);
  delete COMMAND_LIBRARY_DATA.effectTypes[isClone ? 3 : 4]?.[fxId];
  delete HARDWARE_FXID_TO_INTERNAL_ID[(isClone ? CLONE_HW : IR_HW) + i];
  const sigs = EFFECT_SIGNATURE_TO_NAME_MAP[isClone ? 9 : 4]?.signatures;
  if (sigs) delete sigs[isClone ? i.toString(16).padStart(2, '0') : `0700${i.toString(16).padStart(2, '0')}000001`];
}

/**
 * Set the slot counts of the connected pedal (5 or 10 each). Slots past 5 are added to the model library,
 * the model select commands and the hardware id map, or removed again.
 * @returns {boolean} true if something changed
 */
export function setSlotCounts(next) {
  let changed = false;
  for (const type of ['Clone', 'IR']) {
    const n = next?.[type] === MAX_SLOTS ? MAX_SLOTS : STOCK_SLOTS;
    if (n === counts[type]) continue;
    for (let i = STOCK_SLOTS; i < MAX_SLOTS; i++) (n === MAX_SLOTS ? addSlot : removeSlot)(type, i);
    counts[type] = n;
    changed = true;
  }
  if (changed) listeners.forEach((cb) => { try { cb(slotCounts()); } catch (_) {} });
  return changed;
}
