/**
 * Clone AMP and User IR slots: 5 + 5 on every firmware, 10 + 10 on a CherryPi build whose catalog (12 3F 00)
 * says so. Over USB and BLE, against the virtual pedal (5 + 5 and 10 + 10 variants). Nothing reaches a real pedal.
 */
import { describe, it, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';

let site, E, P, F, U, cp, M;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  ({ engine: E, P } = site);
  site.connection.log = () => {};
  F = await import(pathToFileURL(path.join(ROOT, 'src/core/firmware.js')).href);
  U = await import(pathToFileURL(path.join(ROOT, 'src/core/user-slots.js')).href);
  cp = (await import(pathToFileURL(path.join(ROOT, 'src/core/cherrypi.js')).href)).cherryPi;
  M = (await import(pathToFileURL(path.join(ROOT, 'src/data/module-library.js')).href)).MODULE_LIBRARY_DATA;
});

describe('slot utente: tabelle', () => {
  afterEach(() => U.resetSlotCounts());

  it('il comando di scelta del modello generato è identico a quello della libreria (Clone 2-5, User IR 1-5)', () => {
    for (let i = 0; i < 5; i++) {
      assert.equal(U.modelSelectHex(4, 0x0A100000 + i), site.C.effectTypes[4][416 + i], `User IR ${i + 1}`);
      // Clone 1 nella libreria ha l'ultimo nibble sbagliato (FIXME del sito): si confrontano 2-5
      if (i > 0) assert.equal(U.modelSelectHex(9, 0x0F000000 + i), site.C.effectTypes[3][901 + i], `Clone ${i + 1}`);
    }
  });

  it('conteggi dal catalogo: solo 10 esatti valgono 10, tutto il resto resta 5', () => {
    const counts = (ir, clone) => [1, 15, 8, 22, ir, 3, 17, 9, 10, clone];
    assert.deepEqual(U.slotCountsFromCatalog(counts(20, 5)), { Clone: 5, IR: 5 });
    assert.deepEqual(U.slotCountsFromCatalog(counts(25, 10)), { Clone: 10, IR: 10 });
    assert.deepEqual(U.slotCountsFromCatalog(counts(1, 1)), { Clone: 5, IR: 5 });
    assert.deepEqual(U.slotCountsFromCatalog(counts(30, 12)), { Clone: 5, IR: 5 });
    assert.deepEqual(U.slotCountsFromCatalog(null), { Clone: 5, IR: 5 });
    // catalogo vero del CherryPi 0.37 5 + 5 (pedaliera di Andrea, 2026-12-18): IR e Clone come 1 modello
    assert.deepEqual(U.slotCountsFromCatalog([1, 31, 8, 38, 1, 3, 33, 18, 10, 1]), { Clone: 5, IR: 5 });
    assert.deepEqual(U.slotCountsFromCatalog([1, 31, 8, 38, 1, 3, 33, 18, 10, 10]), { Clone: 10, IR: 10 });
  });

  it('lista nomi: 87 byte = 5 slot (risposta vera), 172 byte = 10', () => {
    assert.equal(U.slotsInNamesAnswer(87), 5);
    assert.equal(U.slotsInNamesAnswer(171), 5);
    assert.equal(U.slotsInNamesAnswer(172), 10);
  });

  it('gli slot 6-10 esistono nella libreria solo con 10 + 10', () => {
    assert.equal(M.effectLibrary[906], undefined);
    assert.equal(M.effectLibrary[421], undefined);
    assert.equal(P.HARDWARE_FXID_TO_INTERNAL_ID[0x0F000009], undefined);
    U.setSlotCounts({ Clone: 10, IR: 10 });
    assert.equal(M.effectLibrary[910].alg.length, 5);
    assert.equal(M.effectLibrary[425].alg.length, M.effectLibrary[416].alg.length);
    assert.equal(P.HARDWARE_FXID_TO_INTERNAL_ID[0x0F000009], 910);
    assert.equal(P.HARDWARE_FXID_TO_INTERNAL_ID[0x0A100009], 425);
    assert.ok(M.modules.find(m => m.moduleId === 9).effects.includes(910));
    assert.ok(site.C.effectTypes[3][910] && site.C.effectTypes[4][425]);
    U.setSlotCounts({ Clone: 5, IR: 5 });
    assert.equal(M.effectLibrary[906], undefined);
    assert.equal(site.C.effectTypes[4][421], undefined);
    assert.deepEqual(M.modules.find(m => m.moduleId === 4).effects.slice(-1), [420]);
  });

  it('messaggi con lo slot 10: scrittura, rinomina e lettura del Clone', () => {
    U.setSlotCounts({ Clone: 10, IR: 10 });
    const low = new Uint8Array(2696);
    assert.equal(P.buildClonePayload(9, 'Ten', low)[6], 9);
    assert.equal(P.buildIRPayload(9, 'Ten', new Uint8Array(2048))[6], 9);
    assert.deepEqual(Array.from(P.buildSlotRenamePayload('IR', 9, 'X').slice(0, 6)), [0x11, 0x22, 9, 0, 0x10, 0x0A]);
    assert.deepEqual(Array.from(P.buildCloneReadRequest(9)), [0x12, 0x25, 9, 0, 0, 0]);
    U.setSlotCounts({ Clone: 5, IR: 5 });
    assert.equal(P.buildClonePayload(9, 'Ten', low)[6], 4, 'con 5 slot resta nei 5');
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`riconoscimento degli slot alla connessione (${transport})`, () => {
    let det, pedal;
    beforeEach(() => {
      cp.reset();
      U.resetSlotCounts();
      det = new F.FirmwareDetector(site.connection, cp);
    });
    afterEach(() => U.resetSlotCounts());

    const connect = async (options) => {
      pedal = new VirtualPedal(site, transport, { commitMs: 200, ...options });
      pedal.attach();
      // a late name list of the previous test's pedal must not count for this one
      await new Promise(r => setTimeout(r, 300));
      U.resetSlotCounts();
      await E.syncCloneAmpNames();
      await E.syncUserIRNames();
      return det.detect();
    };
    const namesSettled = async () => {
      // the engine reads the names again when the count changes
      for (let i = 0; i < 60 && E.cloneSlotNames[9] !== 'Tenth Amp'; i++) await new Promise(r => setTimeout(r, 50));
      for (let i = 0; i < 60 && E.irSlotNames[9] !== 'Last Cab'; i++) await new Promise(r => setTimeout(r, 50));
    };

    it('firmware originale: 5 + 5, nessuna lettura del catalogo', async () => {
      const info = await connect({});
      assert.deepEqual(info.slots, { Clone: 5, IR: 5 });
      assert.equal(U.slotCount('Clone'), 5);
      assert.equal(E.cloneSlotNames.length, 5);
      assert.ok(!pedal.commands.some(c => c.p[1] === 0x3F), 'catalogo chiesto a una pedaliera originale');
      assert.deepEqual(pedal.errors, []);
    });

    it('CherryPi 5 + 5 (0.49): resta a 5 + 5', async () => {
      const info = await connect({ cfw: true });
      assert.equal(info.kind, 'cherrypi');
      assert.deepEqual(info.slots, { Clone: 5, IR: 5 });
      assert.equal(E.irSlotNames.length, 5);
      assert.equal(F.firmwareLabel(info), 'CherryPi (base V1.0.6)');
      assert.deepEqual(pedal.errors, []);
    });

    it('CFW 0.5: 5 + 5, nessun messaggio CherryPi', async () => {
      const info = await connect({ cfw05: true });
      assert.deepEqual(info.slots, { Clone: 5, IR: 5 });
      assert.ok(!pedal.commands.some(c => c.p[1] >= 0x3B && c.p[1] <= 0x3F));
      assert.deepEqual(pedal.errors, []);
    });

    it('CherryPi 10 + 10: 10 slot letti con i loro nomi, nell’editor e nel catalogo dei modelli', async () => {
      const info = await connect({ cfw: true, slots10: true });
      assert.deepEqual(info.slots, { Clone: 10, IR: 10 });
      assert.equal(F.firmwareLabel(info), 'CherryPi (base V1.0.6), 10 + 10 slot');
      await namesSettled();
      assert.equal(E.cloneSlotNames.length, 10);
      assert.equal(E.irSlotNames.length, 10);
      assert.equal(E.cloneSlotNames[0], 'Marshall 1959BJA');
      assert.equal(E.cloneSlotNames[5], 'Plexi Six');
      assert.equal(E.cloneSlotNames[9], 'Tenth Amp');
      assert.equal(E.cloneSlotNames[6], 'Slot 7 (Libero)');
      assert.equal(E.irSlotNames[6], 'Greenback 7');
      assert.equal(E.irSlotNames[9], 'Last Cab');
      assert.equal(M.effectLibrary[910].name, 'Tenth Amp');
      assert.deepEqual(pedal.errors, []);
    });

    it('10 + 10 con il catalogo a 5 + 5: riconosciuto dalla lista nomi, e il catalogo non lo toglie', async () => {
      const info = await connect({ cfw: true, slots10: true, catalog10: false });
      assert.deepEqual(info.slots, { Clone: 10, IR: 10 });
      await namesSettled();
      assert.equal(E.cloneSlotNames.length, 10);
      assert.equal(E.cloneSlotNames[9], 'Tenth Amp');
      assert.equal(E.irSlotNames[9], 'Last Cab');
      assert.deepEqual(pedal.errors, []);
    });

    it('10 + 10: scelta, rinomina e lettura dello slot 10; la scrittura arriva nello slot giusto', async () => {
      await connect({ cfw: true, slots10: true });
      await namesSettled();
      const sent = pedal.rawFrames.length;
      await E.activateCloneSlot(9, true);
      assert.equal(E.activePreset.selectedEffects[9], 910);
      assert.ok(pedal.rawFrames.slice(sent).includes(site.C.effectTypes[3][910].slice(4).toUpperCase()), 'comando del Clone 10 non inviato');
      assert.equal(pedal.activeClone, 9);
      await E.activateIRSlot(8, true);
      assert.equal(E.activePreset.selectedEffects[4], 424);
      assert.equal(await E.renameSlotOnPedal('IR', 8, 'Nine Cab'), true);
      assert.equal(pedal.ir[8].name, 'Nine Cab');
      const back = await E.readCloneSlot(9);
      assert.equal(back.name, 'Tenth Amp');
      assert.equal(back.lowModel.length, 2696);
      const low = P.convertCLOToLowModel(Uint8Array.from({ length: 8840 }, (_, k) => (k < 4 ? [0x56, 0x54, 0x53, 0x49][k] : k & 0xFF)));
      await E.flashCloneToPedal(7, low, 'Eighth');
      assert.equal(pedal.flashes.at(-1).slot, 7);
      assert.equal(pedal.flashes.at(-1).kind, 'clone');
      assert.deepEqual(pedal.errors, []);
    });

    it('5 + 5: lo slot 6 viene rifiutato prima di inviare qualsiasi cosa', async () => {
      await connect({ cfw: true });
      const sent = pedal.rawFrames.length;
      await assert.rejects(E.flashCloneToPedal(5, new Uint8Array(2696), 'Six'), /tra 1 e 5/);
      await assert.rejects(E.flashIRToPedal(5, new Uint8Array(2122), 'Six'), /tra 1 e 5/);
      await assert.rejects(E.readCloneSlot(5), /tra 1 e 5/);
      await assert.rejects(E.renameSlotOnPedal('Clone', 5, 'Six'), /5 slot/);
      assert.equal(pedal.rawFrames.length, sent);
      assert.deepEqual(pedal.errors, []);
    });

    it('alla disconnessione si torna a 5 + 5', async () => {
      await connect({ cfw: true, slots10: true });
      await namesSettled();
      assert.equal(U.slotCount('IR'), 10);
      site.connection.isConnected = false;
      site.connection.notifyStatus();
      assert.equal(U.slotCount('IR'), 5);
      assert.equal(E.cloneSlotNames.length, 5);
      assert.equal(M.effectLibrary[910], undefined);
      site.connection.isConnected = true;
    });
  });
}
