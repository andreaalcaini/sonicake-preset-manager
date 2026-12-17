/**
 * Global settings: 12 10 read (master volume and levels), 11 11 writes from the captured command
 * library, refresh when the pedal reports a change (12 11).
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite, VirtualPedal } from '../support/virtual-pedal.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let site, E, P;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  ({ engine: E, P } = site);
  site.connection.log = () => {};
});

describe('decodifica di 12 10', () => {
  const rec = (tag, v) => [tag & 0xFF, tag >> 8, v.length & 0xFF, v.length >> 8, ...v];
  const i32 = (v) => Array.from(new Uint8Array(Int32Array.of(v).buffer));

  it('record piatti, contenitore e byte di riempimento', () => {
    const flat = P.decodeGlobalSettings([0x12, 0x10, ...rec(0x202, i32(64)), ...rec(0x301, i32(-7))]);
    assert.equal(flat.masterVolume, 64);
    assert.equal(flat.inputLevel, -7);
    assert.equal(flat.monitorLevel, null);
    const nested = P.decodeGlobalSettings([0x12, 0x10, ...rec(2, [...rec(0x402, i32(3)), ...rec(0x405, i32(-20))]), 0]);
    assert.equal(nested.monitorLevel, 3);
    assert.equal(nested.btRecLevel, -20);
    assert.equal(P.decodeGlobalSettings([0x12, 0x41, 0]), null);
  });

  it('i comandi di scrittura della libreria hanno lo stesso tag', () => {
    const lib = site.C.globalCommands;
    const payloadOf = (hex) => {
      const b = hex.slice(4).match(/.{2}/g).map(x => parseInt(x, 16));
      const n = b.slice(9, -1); const out = [];
      for (let k = 0; k + 1 < n.length; k += 2) out.push((n[k] << 4) | n[k + 1]);
      return out;
    };
    for (const [key, tag] of Object.entries(P.GLOBAL_TAGS)) {
      const name = key === 'masterVolume' ? 'globalVolume' : key;
      const p = payloadOf(lib[name][key === 'masterVolume' ? 50 : -5]);
      assert.deepEqual(p.slice(0, 6), [0x11, 0x11, tag & 0xFF, tag >> 8, 0, 0], key);
    }
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`impostazioni globali (${transport})`, () => {
    it('lettura: volume master e livelli, il volume sostituisce quello ricordato', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      E.setMasterVolume(30, false);
      const g = await E.readGlobalSettings();
      assert.deepEqual(
        [g.masterVolume, g.inputLevel, g.fxRecLevel, g.monitorLevel, g.btRecLevel],
        [72, -3, 0, 5, -20]
      );
      assert.equal(E.masterVolume, 72);
      assert.equal(pedal.commands.filter(c => c.p[0] === 0x11).length, 0, 'nessuna scrittura');
      assert.deepEqual(pedal.errors, []);
    });

    it('scrittura di un livello con il comando catturato', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      E.setGlobalLevel('monitorLevel', -8);
      await sleep(120);
      assert.equal(pedal.globals[0x402], -8);
      E.setGlobalLevel('inputLevel', 99);
      await sleep(120);
      assert.equal(pedal.globals[0x301], 20, 'limitato a +20');
      assert.throws(() => E.setGlobalLevel('masterVolumeX', 1));
    });

    it('la pedaliera segnala un cambio (12 11): si rilegge', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      let seen = null;
      const off = E.onGlobalSettings((g) => { seen = g; });
      pedal.globals[0x301] = 9;
      pedal.pushFromPedal([0x12, 0x11, 0x01, 0x03, 4, 0, 9, 0, 0, 0]);
      await sleep(600);
      off();
      assert.equal(seen?.inputLevel, 9);
    });

    it('firmware che non risponde: null, nessun errore', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.globalsReply = false;
      pedal.attach();
      assert.equal(await E.readGlobalSettings(200), null);
    });
  });
}
