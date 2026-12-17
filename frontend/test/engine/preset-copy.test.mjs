/**
 * Copy a preset on the pedal (also "restore from factory") with the captured export / import,
 * and the commands the site must never send (11 6F, 11 1F, 11 46).
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite, VirtualPedal } from '../support/virtual-pedal.mjs';

let site, E, P, C;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  ({ engine: E, P, C } = site);
  site.connection.log = () => {};
  E.presetList = Array.from({ length: 100 }, (_, i) => ({ slot: i + 1, code: E.getSlotCode(i + 1), name: `P${i + 1}` }));
});

const frameFor = (payload) => P.buildStreamingFlashPackets(Uint8Array.from(payload))[0];

describe('comandi vietati', () => {
  for (const transport of ['usb', 'ble']) {
    it(`11 6F, 11 1F e 11 46 non partono mai (${transport})`, async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      for (const op of [0x6F, 0x1F, 0x46]) {
        const f = frameFor([0x11, op, 4, 0, 0, 0]);
        assert.equal(await site.connection.writeRawBytes(f), false);
        const hex = '8080' + Array.from(f, b => b.toString(16).padStart(2, '0')).join('');
        assert.equal(await site.connection.writeCommand(hex), false);
      }
      assert.equal(pedal.rawFrames.length, 0);
      assert.equal(await site.connection.writeRawBytes(frameFor([0x12, 0x1A])), true, 'le altre richieste passano');
    });
  }

  it('nessuna voce della libreria comandi viene bloccata', () => {
    const hexes = [];
    const walk = (v) => { if (typeof v === 'string') { if (/^(8080)?f0/i.test(v)) hexes.push(v); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(C);
    assert.ok(hexes.length > 1000);
    const toBytes = (h) => Uint8Array.from(h.match(/.{2}/g).map(x => parseInt(x, 16)));
    const refused = hexes.filter(h => site.connection.refuseForbidden(toBytes(h)));
    assert.deepEqual(refused, []);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`copia di un preset sulla pedaliera (${transport})`, () => {
    it('U03 -> U07: byte per byte, solo export e import', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      E.currentSlot = 1;
      const src = pedal.presets[2].raw.slice();
      await E.duplicatePresetOnPedal(3, 7);
      assert.deepEqual(pedal.presets[6].raw, src);
      assert.deepEqual(pedal.imports, [{ slot: 6, len: 508 }]);
      const writes = pedal.commands.filter(c => c.p[0] === 0x11).map(c => c.p[1]);
      assert.ok(writes.every(op => op === 0x4F || op === 0x43), `scritture inattese: ${writes}`);
      assert.equal(E.isBusyWithPedal(), false);
      const backup = JSON.parse(localStorage.getItem('sonicake_last_copy_backup'));
      assert.equal(backup.dst, 7);
      assert.equal(backup.data.length, 508);
      assert.deepEqual(pedal.errors, []);
    });

    it('ripristino dalla fabbrica: F05 -> U05', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      const factory = pedal.presets[54].raw.slice();
      await E.duplicatePresetOnPedal(55, 5);
      assert.deepEqual(pedal.presets[4].raw, factory);
      assert.equal(pedal.presets[54].raw.length, 502, 'il preset di fabbrica resta com\'era');
    });

    it('destinazione non utente o uguale: niente da scrivere', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      await assert.rejects(E.duplicatePresetOnPedal(3, 51), /preset utente/);
      await E.duplicatePresetOnPedal(4, 4);
      assert.equal(pedal.imports.length, 0);
    });
  });
}
