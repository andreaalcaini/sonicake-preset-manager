/**
 * Changes made on the pedal itself reach the site (12 48 / 49 / 47 / 44 / 42 / 45 / 4A / 1B)
 * without anything being sent back, over USB and BLE.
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

describe('decodifica dei messaggi spontanei', () => {
  it('parametro, on/off, volume, BPM, flag, salvataggio, commit', () => {
    assert.deepEqual(P.decodePedalPush([0x12, 0x48, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x48, 0x42]), { type: 'param', block: 6, param: 0, value: 50 });
    assert.deepEqual(P.decodePedalPush([0x12, 0x49, 7, 0, 0, 0, 0, 0, 0, 0]), { type: 'blockOn', block: 7, on: false });
    assert.deepEqual(P.decodePedalPush([0x12, 0x42, 0x01, 0x20, 1, 0, 64]), { type: 'presetVolume', value: 64 });
    assert.deepEqual(P.decodePedalPush([0x12, 0x42, 0x02, 0x20, 1, 0, 120, 0]), { type: 'bpm', value: 120 });
    assert.deepEqual(P.decodePedalPush([0x12, 0x45, 1]), { type: 'dirty', dirty: true });
    assert.deepEqual(P.decodePedalPush([0x12, 0x4A, 4, 0, 0, 0, 0x4C, 0x65, 0x61, 0x64, 0, 0]), { type: 'saved', slot: 5, name: 'Lead' });
    assert.deepEqual(P.decodePedalPush([0x12, 0x1B, 3]), { type: 'commit', kind: 3 });
    assert.equal(P.decodePedalPush([0x12, 0x41, 1, 2]), null);
    assert.equal(P.decodePedalPush([0x12, 0x48, 1]), null);
    assert.equal(P.decodePedalPush([0x11, 0x48, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x48, 0x42]), null);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`modifiche fatte sulla pedaliera (${transport})`, () => {
    let pedal;
    before(async () => {
      pedal = new VirtualPedal(site, transport);
      pedal.attach();
      E.currentSlot = 1;
    });

    it('manopola: il parametro si aggiorna e il sito non invia nulla', async () => {
      const before = pedal.commands.length;
      let redraws = 0;
      const off = E.onStateChange(() => redraws++);
      pedal.turnKnob(6, 0, 50);
      await sleep(80);
      off();
      assert.equal(E.activePreset.parameters[6][0], 50);
      assert.equal(redraws, 1);
      assert.equal(pedal.commands.length, before);
    });

    it('raffica di 50 valori: vince l’ultimo, pochi ridisegni, nessun invio', async () => {
      const before = pedal.commands.length;
      let redraws = 0;
      const off = E.onStateChange(() => redraws++);
      for (let v = 0; v < 50; v++) pedal.turnKnob(2, 1, v);
      await sleep(150);
      off();
      assert.equal(E.activePreset.parameters[2][1], 49);
      assert.ok(redraws <= 5, `ridisegni: ${redraws}`);
      assert.equal(pedal.commands.length, before);
      assert.deepEqual(pedal.errors, []);
    });

    it('pulsante FX: blocco spento; blocco 9 = Clone', async () => {
      pedal.toggleBlock(7, false);
      pedal.toggleBlock(9, true);
      await sleep(80);
      assert.equal(E.activePreset.states[7], false);
      assert.equal(E.activePreset.ampMode, 'clone');
      pedal.toggleBlock(9, false);
      await sleep(80);
      assert.equal(E.activePreset.ampMode, 'factory');
    });

    it('modello cambiato: una sola rilettura dello stato dopo 150 ms', async () => {
      const before = pedal.commands.filter(c => c.p[1] === 0x41).length;
      pedal.pushFromPedal([0x12, 0x47, 2, 0, 0, 0, 5, 0, 0, 0]);
      pedal.pushFromPedal([0x12, 0x44, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      await sleep(400);
      assert.equal(pedal.commands.filter(c => c.p[1] === 0x41).length, before + 1);
    });

    it('tap tempo e volume del preset', async () => {
      let bpm = null;
      const off = E.onTempoChange(v => { bpm = v; });
      pedal.pushFromPedal([0x12, 0x42, 0x02, 0x20, 1, 0, 132, 0]);
      pedal.pushFromPedal([0x12, 0x42, 0x01, 0x20, 1, 0, 64]);
      await sleep(80);
      off();
      assert.equal(bpm, 132);
      assert.equal(E.activePreset.volume, 64);
    });

    it('modificato e poi salvato con SAVE sulla pedaliera', async () => {
      pedal.pushFromPedal([0x12, 0x45, 1]);
      await sleep(40);
      assert.equal(E.isDirty, true);
      pedal.pushFromPedal([0x12, 0x4A, 0, 0, 0, 0, ...'Lead Tone'.split('').map(c => c.charCodeAt(0)), 0]);
      await sleep(40);
      assert.equal(E.isDirty, false);
      assert.equal(E.presetList[0].name, 'Lead Tone');
    });

    it('dopo la lettura dello stato chiede il flag "non salvato"', async () => {
      pedal.liveModified = true;
      await E.syncCurrentPresetState();
      await sleep(300);
      assert.equal(E.isDirty, true);
      pedal.liveModified = false;
    });
  });
}
