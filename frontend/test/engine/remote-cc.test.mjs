/**
 * Standard MIDI Control Change towards the pedal (looper, tap, CTRL, EXP, tuner): USB [B0 cc vv],
 * BLE [80 80 B0 cc vv], never a SysEx frame.
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

let site, TapTempo, REMOTE_CC;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  site.connection.log = () => {};
  // RemoteModal.js only needs the DOM when a window is opened
  ({ TapTempo, REMOTE_CC } = await import(pathToFileURL(path.join(ROOT, 'src/components/RemoteModal.js')).href));
});

describe('mappa CC del firmware originale', () => {
  it('numeri dei comandi', () => {
    assert.deepEqual(REMOTE_CC, {
      tuner: 58, looperPage: 59, looperRec: 60, looperPlay: 62, looperDelete: 64,
      looperRecVol: 65, looperPlayVol: 66, tap: 70, ctrl1: 71, ctrl2: 72, exp: 11
    });
  });

  it('tap tempo: 60000 / intervallo medio, si azzera dopo 2 s', () => {
    const t = new TapTempo();
    assert.equal(t.tap(0), null);
    assert.equal(t.tap(500), 120);
    assert.equal(t.tap(1000), 120);
    assert.equal(t.tap(1650), 109);
    assert.equal(t.tap(5000), null, 'pausa lunga: si riparte');
    assert.equal(t.tap(5600), 100);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`invio dei CC (${transport})`, () => {
    it('arrivano come Control Change, valori limitati a 0-127', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      const sent = [];
      if (transport === 'ble') {
        const orig = site.connection.bleCharacteristic.writeValueWithoutResponse;
        site.connection.bleCharacteristic.writeValueWithoutResponse = async (b) => { sent.push(Array.from(b)); return orig(b); };
      }
      assert.equal(await site.connection.sendControlChange(70, 127), true);
      await site.connection.sendControlChange(11, 300);
      await site.connection.sendControlChange(65, -5);
      assert.deepEqual(pedal.controlChanges, [[70, 127], [11, 127], [65, 0]]);
      assert.equal(pedal.rawFrames.length, 0, 'nessun frame SysEx');
      if (transport === 'ble') assert.deepEqual(sent[0], [0x80, 0x80, 0xB0, 70, 127]);
      assert.deepEqual(pedal.errors, []);
    });
  });
}
