/**
 * Drawn pedal (core/pedal-panel.js) against the virtual pedal: each key, knob and footswitch sends the
 * command the site already uses, nothing leaves during a flash, changes made on the pedal reach the display.
 */
import { describe, it, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
let site, E, PedalPanel, firmware, cherryPi, slots;

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  E = site.engine;
  site.connection.log = () => {};
  ({ PedalPanel } = await import(pathToFileURL(path.join(ROOT, 'src/core/pedal-panel.js')).href));
  ({ firmware } = await import(pathToFileURL(path.join(ROOT, 'src/core/firmware.js')).href));
  ({ cherryPi } = await import(pathToFileURL(path.join(ROOT, 'src/core/cherrypi.js')).href));
  slots = await import(pathToFileURL(path.join(ROOT, 'src/core/user-slots.js')).href);
});

for (const transport of ['usb', 'ble']) {
  describe(`pedaliera interattiva (${transport})`, () => {
    let pedal, panel, sent, notes;
    beforeEach(async () => {
      pedal = new VirtualPedal(site, transport);
      pedal.attach();
      await E.selectPreset(1, false);
      E.setMasterVolume(50, false);
      notes = [];
      panel = new PedalPanel({ notify: (t) => notes.push(t) });
      // Commands of the library as they leave the engine
      sent = [];
      const { connection } = site;
      delete connection.writeCommand;
      const write = connection.writeCommand.bind(connection);
      connection.writeCommand = (cmd) => { sent.push(cmd); return write(cmd); };
    });

    it('un tasto blocco accende e spegne il blocco', () => {
      const on = !!E.activePreset.states[2];
      panel.toggleBlock(2);
      panel.toggleBlock(2);
      assert.deepEqual(sent, [site.C.moduleStates[2][on ? 'off' : 'on'], site.C.moduleStates[2][on ? 'on' : 'off']]);
    });

    it('la manopola nella schermata principale è il volume master, tra 0 e 100', async () => {
      panel.turn(3);
      assert.equal(E.masterVolume, 53);
      await sleep(60);
      panel.turn(500);
      await sleep(60);
      assert.equal(E.masterVolume, 100);
      assert.deepEqual(sent, [site.C.globalCommands.globalVolume[53], site.C.globalCommands.globalVolume[100]]);
    });

    it('volume master sconosciuto: non parte da un valore inventato', () => {
      E.masterVolume = null;
      panel.turn(1);
      assert.equal(sent.length, 0);
      assert.equal(notes.length, 1);
    });

    it('giri veloci: pochi comandi, l’ultimo è il valore mostrato', async () => {
      await E.setEffectType(1, 101, false);
      panel.editBlock(1);
      panel.stepRow(1);
      const start = panel.shownRows()[1].value;
      for (let i = 0; i < 30; i++) { panel.turn(1); await sleep(2); }
      assert.equal(panel.shownRows()[1].value, start + 30);
      await sleep(100);
      assert.ok(sent.length < 15, `${sent.length} comandi`);
      assert.equal(sent.at(-1), site.C.parameters[1][0][start + 30]);
      E.undo();
      assert.equal(E.activePreset.parameters[1][0], start, 'un giro = un solo Annulla');
    });

    it('ogni valore raggiungibile con la manopola ha il suo comando', async () => {
      for (const [block, fx] of [[0, 1], [1, 105], [2, 201], [3, 301], [3, 901], [4, 401], [5, 501], [6, 116], [7, 701], [8, 801]]) {
        await E.setEffectType(block, fx, false);
        panel.editBlock(block);
        for (const row of panel.rows().filter(r => r.isParam)) {
          for (let v = row.min; v <= row.max + 1e-9; v += row.step) {
            const value = Math.round(v * 10) / 10;
            const [module, , alg] = row.key.split('-');
            assert.ok(site.C.parameters[module][alg][value], `${row.key} = ${value}`);
          }
        }
      }
    });

    it('modelli: gli slot NAM e IR vuoti non si scelgono', async () => {
      E.cloneSlotNames = ['Marshall', 'Empty', 'Brit', '', 'Slot 5 (Libero)'];
      const models = panel.modelsOf(3, 301);
      assert.deepEqual(models.filter(id => id > 900), [901, 903]);
      await E.setEffectType(3, 901, false);
      panel.editBlock(3);
      panel.turn(1);
      assert.equal(E.activePreset.selectedEffects[9], 903);
      await sleep(20); // mode first, then the model
      assert.equal(sent.at(-1), site.C.effectTypes[3][903]);
    });

    it('footswitch: preset prima e dopo, con giro da F50 a U01', async () => {
      panel.footswitch(1);
      assert.equal(E.currentSlot, 2);
      panel.footswitch(-1);
      panel.footswitch(-1);
      assert.equal(E.currentSlot, 100);
      await sleep(10);
      assert.equal(sent.filter(c => c === site.C.presetCommands.factory.F50).length, 1);
    });

    it('accordatore e looper si aprono e si chiudono anche sulla pedaliera', async () => {
      panel.openPedalPage('tuner');
      panel.footswitch(1);
      panel.openPedalPage('looper');
      panel.footswitch(-1);
      panel.footswitch(1);
      panel.exit();
      await sleep(20);
      assert.deepEqual(pedal.controlChanges, [[58, 127], [58, 0], [59, 127], [60, 127], [62, 127], [59, 0]]);
      assert.equal(E.currentSlot, 1, 'nel looper i footswitch non cambiano preset');
    });

    it('GLOBAL: valori letti dalla pedaliera e scritti dalla manopola', async () => {
      E.globalSettings = null;
      panel.openGlobal();
      assert.equal(panel.shownRows()[1].text, '--');
      await sleep(200);
      assert.deepEqual(panel.shownRows().map(r => r.value), [72, -3, 0, 5, -20]);
      panel.selectRow(3);
      panel.turn(2);
      await sleep(20);
      assert.equal(pedal.globals[0x402], 7);
    });

    it('durante una scrittura non parte nulla', () => {
      E.pedalWrites = 1;
      try {
        panel.toggleBlock(1); panel.turn(5); panel.footswitch(1); panel.openPedalPage('tuner');
        assert.equal(sent.length, 0);
        assert.equal(pedal.controlChanges.length, 0);
        assert.equal(panel.page, 'home');
        assert.ok(notes.length >= 4);
      } finally { E.pedalWrites = 0; }
    });

    it('ciò che cambia sulla pedaliera arriva al display', async () => {
      await E.setEffectType(1, 101, false);
      panel.editBlock(1);
      pedal.turnKnob(1, 0, 64);
      pedal.toggleBlock(1, true);
      await sleep(80);
      assert.equal(panel.shownRows()[1].value, 64);
      assert.equal(panel.screen().blockOn, true);
    });
  });
}

describe('aspetto e funzioni secondo il firmware', () => {
  const plug = async (options) => {
    slots.resetSlotCounts();
    cherryPi.reset();
    firmware.info = null;
    const pedal = new VirtualPedal(site, 'usb', options);
    pedal.attach();
    delete site.connection.writeCommand;
    await E.selectPreset(1, false);
    await firmware.detect();
    return { pedal, notes: [], panel: new PedalPanel() };
  };

  it('originale e CFW 0.5: aspetto originale, niente STOMP né macro', async () => {
    for (const [options, name] of [[{}, 'PEDALIERA'], [{ cfw05: true }, 'CFW 0.5']]) {
      const { panel } = await plug(options);
      panel.toggleStomp();
      const s = panel.screen();
      assert.deepEqual([s.skin, s.stomp, s.macros.length, panel.firmwareName()], ['stock', false, 0, name]);
    }
  });

  it('CherryPi: colori letti dalla pedaliera e footswitch STOMP sui blocchi assegnati', async () => {
    const { pedal, panel } = await plug({ cfw: true });
    assert.equal(panel.firmwareName(), 'CHERRYPI');
    assert.deepEqual(Object.values(panel.screen().display), pedal.display);
    panel.toggleStomp();
    assert.deepEqual(panel.screen().stomps, ['DRV', 'DLY']);
    const before = [...Array(9).keys()].map(i => !!E.activePreset.states[i]);
    panel.footswitch(-1);
    assert.deepEqual([...Array(9).keys()].map(i => !!E.activePreset.states[i]), before.map((v, i) => (i === 2 ? !v : v)));
    assert.equal(E.currentSlot, 1);
    panel.toggleStomp();
    panel.footswitch(1);
    assert.equal(E.currentSlot, 2);
  });

  it('CherryPi: una macro della schermata principale si gira con la manopola', async () => {
    const { panel } = await plug({ cfw: true });
    await E.setEffectType(1, 101, false);
    await E.setEffectType(3, 301, false);
    const free = { block: 255, param: 255, mode: 0, s: [0, 0, 0, 0, 0] };
    cherryPi.macros = [{ ...free, block: 1, param: 1 }, { ...free, block: 9, param: 0 }, free, free];
    assert.deepEqual(panel.screen().macros.map(m => m.label), ['Vol'], 'la macro del NAM non vale con un ampli di fabbrica');
    const master = E.masterVolume;
    const start = E.activePreset.parameters[1][1];
    panel.selectMacro(0);
    panel.turn(4);
    assert.equal(E.activePreset.parameters[1][1], start + 4);
    assert.equal(E.masterVolume, master);
  });

  it('CherryPi 10 + 10: nome e slot NAM 6-10 nella lista dei modelli', async () => {
    const { panel } = await plug({ cfw: true, slots10: true });
    assert.equal(panel.firmwareName(), 'CHERRYPI 10+10');
    E.cloneSlotNames = Array.from({ length: 10 }, (_, i) => `Amp ${i + 1}`);
    assert.equal(panel.modelsOf(3, 901).at(-1), 910);
    slots.resetSlotCounts();
  });
});
