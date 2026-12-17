/**
 * Safe randomizer: reproducible, within the caps, only commands of the library, never a save,
 * never the master volume, the chain or the Clone slots.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';

let site, E, C, R, M;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  ({ engine: E, C } = site);
  site.connection.log = () => {};
  R = await import(pathToFileURL(path.join(ROOT, 'src/core/randomizer.js')).href);
  M = (await import(pathToFileURL(path.join(ROOT, 'src/data/module-library.js')).href)).MODULE_LIBRARY_DATA;
});

const lib = () => ({ modules: M.modules, effectLibrary: M.effectLibrary, parameterCommands: C.parameters });
const base = () => ({
  name: 'Test', volume: 90, ampMode: 'factory', order: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  states: { 0: true, 1: false, 2: true, 3: true, 4: true, 5: true, 6: false, 7: true, 8: true },
  selectedEffects: { 0: 1, 1: 101, 2: 201, 3: 301, 4: 401, 5: 501, 6: 601, 7: 701, 8: 801, 9: 902 },
  parameters: {}
});

describe('preset casuale: regole', () => {
  it('stesso seme, stesso risultato; semi diversi, risultati diversi', () => {
    assert.deepEqual(R.buildRandomPreset(base(), lib(), 42), R.buildRandomPreset(base(), lib(), 42));
    assert.notDeepEqual(R.buildRandomPreset(base(), lib(), 42), R.buildRandomPreset(base(), lib(), 43));
  });

  it('500 semi: limiti rispettati, ogni valore ha il suo comando', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const p = R.buildRandomPreset(base(), lib(), seed);
      assert.deepEqual(p.order, base().order, 'catena invariata');
      assert.equal(p.selectedEffects[9], 902, 'slot Clone invariato');
      assert.equal(p.ampMode, 'factory');
      assert.ok(p.volume <= 70, 'volume del preset al massimo 70');
      assert.equal(p.states[3], true);
      assert.equal(p.states[4], true);
      for (const [mod, params] of Object.entries(p.parameters)) {
        const fx = p.selectedEffects[mod];
        assert.ok(C.effectTypes[mod]?.[fx], `effetto ${fx} senza comando`);
        for (const [alg, val] of Object.entries(params)) {
          const def = M.effectLibrary[fx].alg.find(a => String(a.algId) === alg);
          const range = R.allowedRange(def);
          if (range) {
            assert.ok(val >= range[0] && val <= range[1], `${def.name}=${val} fuori da ${range}`);
            assert.ok(C.parameters[mod][alg][val], `${def.name}=${val} senza comando`);
          }
          if (/^(vol|wet)$/i.test(def.name)) assert.ok(val <= def.min + (def.max - def.min) * 0.65);
          if (/^(gain|fuzz|f\.back)$/i.test(def.name)) assert.ok(val <= def.min + (def.max - def.min) * 0.7);
        }
      }
    }
  });

  it('non alza mai il volume del preset', () => {
    const p = R.buildRandomPreset({ ...base(), volume: 35 }, lib(), 7);
    assert.equal(p.volume, 35);
  });

  it('con un Clone attivo il blocco AMP resta com\'è', () => {
    const clone = { ...base(), ampMode: 'clone', selectedEffects: { ...base().selectedEffects, 3: 902 } };
    const p = R.buildRandomPreset(clone, lib(), 9);
    assert.equal(p.selectedEffects[3], 902);
    assert.equal(p.ampMode, 'clone');
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`preset casuale sulla pedaliera (${transport})`, () => {
    it('solo comandi dal vivo, a un frame per volta, volume prima abbassato poi ripristinato', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      E.activePreset = base();
      const before = JSON.parse(JSON.stringify(E.activePreset));
      const t0 = pedal.commands.length;
      const seed = await E.randomizePreset({ seed: 1234 });
      assert.equal(seed, 1234);
      const sent = pedal.commands.slice(t0).map(c => Array.from(c.p));
      assert.ok(sent.length > 20);
      const ops = new Set(sent.map(p => `${p[0].toString(16)} ${p[1].toString(16)}`));
      for (const op of ops) assert.ok(['11 47', '11 48', '11 49', '11 42'].includes(op), `comando inatteso ${op}`);
      assert.equal(sent.filter(p => p[1] === 0x11).length, 0, 'mai il volume master');
      assert.equal(sent[0][1], 0x42, 'prima il volume abbassato');
      assert.equal(sent.at(-1)[1], 0x42, 'per ultimo il volume');
      assert.ok(pedal.minGap >= 8 || pedal.minGap === Infinity);
      assert.deepEqual(pedal.errors, []);
      E.undo();
      assert.deepEqual(E.activePreset.selectedEffects, before.selectedEffects, 'Annulla torna al preset di prima');
    });
  });
}
