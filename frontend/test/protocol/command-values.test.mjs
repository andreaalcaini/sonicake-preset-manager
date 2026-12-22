/** Every model and parameter command of the library, decoded: right block, parameter and value. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite } from '../support/virtual-pedal.mjs';

installBrowserStubs();
const { C, engine } = await loadSite();
const { MODULE_LIBRARY_DATA } = await import('../../src/data/module-library.js');

/** Payload of a single-frame command written as hex, BLE prefix 80 80 included */
function payload(hex) {
  const n = hex.slice(4).match(/../g).slice(1, -1).map((x) => parseInt(x, 16));
  const bytes = [];
  for (let i = 0; i < n.length; i += 2) bytes.push((n[i] << 4) | n[i + 1]);
  return bytes.slice(4);
}
const view = (p) => new DataView(Uint8Array.from(p).buffer);

test('comandi dei parametri: blocco, parametro e valore giusti', () => {
  const wrong = [];
  for (const [block, params] of Object.entries(C.parameters)) {
    for (const [alg, values] of Object.entries(params)) {
      for (const [value, hex] of Object.entries(values)) {
        const p = payload(hex);
        const ok = p.length === 14 && p[0] === 0x11 && p[1] === 0x48 && view(p).getUint32(2, true) === Number(block)
          && view(p).getUint32(6, true) === Number(alg) && Math.abs(view(p).getFloat32(10, true) - Number(value)) < 1e-3;
        if (!ok) wrong.push(`${block}/${alg}=${value}`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});

test('comandi di scelta del modello: 14 byte, blocco giusto, id mai ripetuto', () => {
  const wrong = [];
  for (const [mod, effects] of Object.entries(C.effectTypes)) {
    const seen = new Map();
    for (const [fx, hex] of Object.entries(effects)) {
      const p = payload(hex);
      const block = Number(fx) >= 901 ? 9 : Number(mod);
      const ok = p.length === 14 && p[1] === 0x47 && view(p).getUint32(2, true) === block && view(p).getUint32(6, true) === block;
      if (!ok) { wrong.push(`${mod}/${fx}`); continue; }
      const id = view(p).getUint32(10, true);
      if (seen.has(id)) wrong.push(`${fx} ha lo stesso id di ${seen.get(id)}`);
      seen.set(id, fx);
    }
  }
  assert.deepEqual(wrong, []);
});

test('ogni valore raggiungibile di ogni parametro ha il suo comando', () => {
  const missing = [];
  for (const [fx, def] of Object.entries(MODULE_LIBRARY_DATA.effectLibrary)) {
    const mods = fx === '1' ? ['0'] : Object.keys(C.effectTypes).filter((m) => C.effectTypes[m][fx] && Number(fx) < 901);
    for (const p of def.alg || []) {
      const step = p.step || 1;
      const count = Math.round((p.max - p.min) / step);
      for (const m of mods) {
        for (let i = 0; i <= count; i++) {
          const v = Math.round((p.min + i * step) * 10) / 10;
          if (!C.parameters[m]?.[p.algId]?.[v]) missing.push(`${def.name} ${p.name}=${v}`);
        }
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('Rate in decimi di Hz: il valore non viene arrotondato all\'intero', async () => {
  const fx = Object.entries(MODULE_LIBRARY_DATA.effectLibrary).find(([id, e]) => Number(id) < 200 && e.alg?.some((p) => p.step === 0.1));
  const rate = fx[1].alg.find((p) => p.step === 0.1);
  await engine.setEffectType(1, Number(fx[0]), false);
  await engine.setParameter(1, rate.algId, 0.54, false);
  assert.equal(engine.activePreset.parameters[1][rate.algId], 0.5);
  const other = fx[1].alg.find((p) => p.step !== 0.1);
  await engine.setParameter(1, other.algId, 12.4, false);
  assert.equal(engine.activePreset.parameters[1][other.algId], 12);
});
