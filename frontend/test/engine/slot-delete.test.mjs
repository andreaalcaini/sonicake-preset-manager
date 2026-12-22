/**
 * Clearing Clone AMP / User IR slots (11 27 / 11 23 + model id u32 LE, from the stock MCU code, not captured).
 * Against the virtual pedal, USB and BLE: one 6-byte frame, ACK paced, only the chosen slot changes.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite, VirtualPedal } from '../support/virtual-pedal.mjs';

let site, E, P;
before(async () => {
  installBrowserStubs();
  site = await loadSite();
  ({ engine: E, P } = site);
  site.connection.log = () => {};
});

describe('messaggio di eliminazione (protocollo)', () => {
  it('NAM 3 = 11 27 02 00 00 0F, IR 3 = 11 23 02 00 10 0A, stesso id della rinomina', () => {
    assert.deepEqual(Array.from(P.buildSlotDeletePayload('Clone', 2)), [0x11, 0x27, 0x02, 0x00, 0x00, 0x0F]);
    assert.deepEqual(Array.from(P.buildSlotDeletePayload('IR', 2)), [0x11, 0x23, 0x02, 0x00, 0x10, 0x0A]);
    assert.deepEqual(Array.from(P.buildSlotRenamePayload('IR', 2, 'x').slice(2, 6)), [0x02, 0x00, 0x10, 0x0A]);
    assert.equal(P.buildStreamingFlashPackets(P.buildSlotDeletePayload('Clone', 2)).length, 1);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`eliminazione sulla pedaliera (${transport})`, () => {
    let pedal;
    before(async () => {
      pedal = new VirtualPedal(site, transport, { commitMs: 200 });
      pedal.attach();
      await E.syncCloneAmpNames();
      await E.syncUserIRNames();
    });

    it('NAM: solo lo slot scelto diventa vuoto, gli altri e i preset restano', async () => {
      const presetsBefore = JSON.stringify(pedal.presets.map(p => p.name));
      assert.equal(E.cloneSlotNames[1], 'Brit Crunch');
      assert.equal(await E.deleteSlotOnPedal('Clone', 1), true);
      assert.deepEqual(pedal.deletes.at(-1), { kind: 'clone', slot: 1 });
      assert.equal(E.cloneSlotNames[1], 'Slot 2 (Libero)');
      assert.equal(E.cloneSlotNames[0], 'Marshall 1959BJA');
      assert.equal(JSON.stringify(pedal.presets.map(p => p.name)), presetsBefore);
      assert.equal(pedal.flashes.length, 0);
      assert.deepEqual(pedal.errors, []);
    });

    it('IR: lo slot torna "User IR n"', async () => {
      assert.equal(await E.deleteSlotOnPedal('IR', 0), true);
      assert.deepEqual(pedal.deletes.at(-1), { kind: 'ir', slot: 0 });
      assert.equal(E.irSlotNames[0], 'User IR 1');
      assert.deepEqual(pedal.errors, []);
    });

    it('slot 6 su una pedaliera 5 + 5: rifiutato prima di inviare', async () => {
      const sent = pedal.rawFrames.length;
      await assert.rejects(E.deleteSlotOnPedal('Clone', 5), /5 slot/);
      assert.equal(pedal.rawFrames.length, sent);
    });
  });
}

describe('eliminazione su una pedaliera 10 + 10', () => {
  it('slot 10: id 09 00 00 0F (NAM) e 09 00 10 0A (IR), come nella build 10 + 10', async () => {
    const { resetSlotCounts } = await import('../../src/core/user-slots.js');
    resetSlotCounts();
    const pedal = new VirtualPedal(site, 'usb', { commitMs: 200, slots10: true });
    pedal.attach();
    await E.syncCloneAmpNames();
    await E.syncUserIRNames();
    assert.equal(E.cloneSlotNames.length, 10);
    assert.equal(E.cloneSlotNames[9], 'Tenth Amp');
    assert.deepEqual(Array.from(P.buildSlotDeletePayload('Clone', 9)), [0x11, 0x27, 0x09, 0x00, 0x00, 0x0F]);
    assert.deepEqual(Array.from(P.buildSlotDeletePayload('IR', 9)), [0x11, 0x23, 0x09, 0x00, 0x10, 0x0A]);
    assert.equal(await E.deleteSlotOnPedal('Clone', 9), true);
    assert.deepEqual(pedal.deletes.at(-1), { kind: 'clone', slot: 9 });
    assert.equal(E.cloneSlotNames[9], 'Slot 10 (Libero)');
    assert.deepEqual(pedal.errors, []);
    resetSlotCounts();
  });
});

describe('controlli prima di eliminare', () => {
  let pedal;
  before(async () => {
    const { resetSlotCounts } = await import('../../src/core/user-slots.js');
    resetSlotCounts();
    pedal = new VirtualPedal(site, 'usb', { commitMs: 200 });
    pedal.attach();
    await E.syncCloneAmpNames();
    await E.syncUserIRNames();
  });

  it('pedaliera che non risponde via USB: nessun comando di eliminazione inviato', async () => {
    pedal.deaf = true;
    const deletes = pedal.deletes.length;
    await assert.rejects(E.deleteSlotOnPedal('Clone', 0), /non risponde/);
    pedal.deaf = false;
    await new Promise(r => setTimeout(r, 50));
    assert.equal(pedal.deletes.length, deletes);
    assert.ok(!pedal.rawFrames.some(f => f.includes('01010207')), 'nessun 11 27 partito');
  });

  it('slot usato dal preset attivo: rifiutato prima di inviare', async () => {
    const saved = { ampMode: E.activePreset.ampMode, fx9: E.activePreset.selectedEffects[9], fx4: E.activePreset.selectedEffects[4] };
    E.activePreset.ampMode = 'clone';
    E.activePreset.selectedEffects[9] = 901;
    E.activePreset.selectedEffects[4] = 416 + 3;
    const sent = pedal.rawFrames.length;
    await assert.rejects(E.deleteSlotOnPedal('Clone', 0), /preset attivo/);
    await assert.rejects(E.deleteSlotOnPedal('IR', 3), /preset attivo/);
    assert.equal(pedal.rawFrames.length, sent);
    Object.assign(E.activePreset, { ampMode: saved.ampMode });
    E.activePreset.selectedEffects[9] = saved.fx9;
    E.activePreset.selectedEffects[4] = saved.fx4;
  });
});
