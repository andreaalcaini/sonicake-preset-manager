/**
 * Firmware detection on connection: stock, CherryPi, CFW 0.5 and a pedal that answers nothing,
 * over USB and BLE, against the virtual pedal.
 */
import { describe, it, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';

let site, F, cp;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  site.connection.log = () => {};
  F = await import(pathToFileURL(path.join(ROOT, 'src/core/firmware.js')).href);
  cp = (await import(pathToFileURL(path.join(ROOT, 'src/core/cherrypi.js')).href)).cherryPi;
});

describe('messaggi di riconoscimento', () => {
  it('12 1A: versione u32 little endian', () => {
    assert.equal(F.decodeFirmwareVersion([0x12, 0x1A, 0x06, 0x00, 0x01, 0x01]), 'V1.0.6');
    assert.equal(F.decodeFirmwareVersion([0x12, 0x1A, 0x06]), null);
    assert.equal(F.decodeFirmwareVersion(null), null);
  });

  it('12 2A: nome del CFW dentro la risposta', () => {
    const p = [0x12, 0x2A, ...'SB-CFW0.5'.split('').map(c => c.charCodeAt(0)), 0, 7, 1];
    assert.equal(F.decodeCfwInfo(p), 'SB-CFW0.5');
    assert.equal(F.decodeCfwInfo([0x12, 0x2A, 1, 2, 3]), null);
  });

  it('etichette', () => {
    assert.equal(F.firmwareLabel({ kind: 'stock', version: 'V1.0.6' }), 'Firmware originale V1.0.6');
    assert.equal(F.firmwareLabel({ kind: 'cherrypi', version: 'V1.0.6' }), 'CherryPi (base V1.0.6)');
    assert.equal(F.firmwareLabel({ kind: 'cfw05', version: 'V1.0.6', cfwName: 'SB-CFW0.5' }), 'SB-CFW0.5 (base V1.0.6)');
    assert.equal(F.firmwareLabel({ kind: 'unknown', version: null }), 'Firmware sconosciuto');
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`riconoscimento alla connessione (${transport})`, () => {
    let det;
    beforeEach(() => {
      cp.reset();
      det = new F.FirmwareDetector(site.connection, cp);
    });

    it('firmware originale', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      const info = await det.detect();
      assert.deepEqual(info, { kind: 'stock', version: 'V1.0.6', cfwName: null, slots: { Clone: 5, IR: 5 } });
      assert.equal(cp.supported, false);
      assert.deepEqual(pedal.errors, []);
    });

    it('CherryPi', async () => {
      const pedal = new VirtualPedal(site, transport, { cfw: true });
      pedal.attach();
      const info = await det.detect();
      assert.equal(info.kind, 'cherrypi');
      assert.equal(info.version, 'V1.0.6');
      assert.equal(cp.supported, true);
      assert.deepEqual(pedal.errors, []);
    });

    it('CFW 0.5: nessun messaggio CherryPi, nemmeno su richiesta', async () => {
      const pedal = new VirtualPedal(site, transport, { cfw05: true });
      pedal.attach();
      const info = await det.detect();
      assert.equal(info.kind, 'cfw05');
      assert.equal(info.cfwName, 'SB-CFW0.5');
      assert.equal(cp.supported, false);
      assert.equal(await cp.detect(), false);
      assert.equal(await cp.write([0x11, 0x3C, 1, 0, 2, 0]), null);
      const sent = pedal.commands.map(c => c.p[1]);
      assert.ok(!sent.some(b => b >= 0x3B && b <= 0x3F), `comandi inviati: ${sent.map(b => b.toString(16))}`);
      assert.deepEqual(pedal.errors, []);
    });

    it('pedaliera che non risponde a 12 1A: sconosciuto', async () => {
      const pedal = new VirtualPedal(site, transport, { version: null });
      pedal.attach();
      const info = await det.detect();
      assert.equal(info.kind, 'unknown');
      assert.deepEqual(pedal.errors, []);
    });

    it('chiamate contemporanee condividono la stessa verifica', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      const [a, b] = await Promise.all([det.detect(), det.detect()]);
      assert.equal(a, b);
      assert.equal(pedal.commands.filter(c => c.p[1] === 0x1A).length, 1);
    });
  });
}
