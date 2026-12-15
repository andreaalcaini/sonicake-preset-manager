/**
 * CherryPi custom firmware (EML CFW): messages and the pedal session, against the virtual pedal
 * with the CFW turned on (and off, as a stock firmware).
 */
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { installBrowserStubs, loadSite, VirtualPedal, ROOT } from '../support/virtual-pedal.mjs';

let site, C, cfw, pedal;
const free = { block: 255, param: 255, mode: 0, s: [60, 10, 40, 0, 100] };

before(async () => {
  installBrowserStubs();
  site = await loadSite();
  site.connection.log = () => {};
  C = await import(pathToFileURL(path.join(ROOT, 'src/core/cherrypi.js')).href);
  cfw = C.cherryPi;
});

describe('messaggi CherryPi', () => {
  it('macro: codifica e decodifica simmetriche, 32 byte come il firmware', () => {
    const m = [{ block: 3, param: 0, mode: 2, s: [35, 1, 0, 0, 100] }, free, free, free].map(x => ({ ...x, s: x.s.slice() }));
    const bytes = C.encodeMacros(m);
    assert.equal(bytes.length, 34);
    assert.deepEqual(bytes.slice(0, 4), [0x11, 0x3B, 3, 0]);
    assert.deepEqual(C.decodeMacros([0x12, 0x3B, ...bytes.slice(2)]), m);
  });

  it('macro: rifiuta parametri doppi, forma LFO fuori scala, blocco inesistente', () => {
    const a = { block: 3, param: 0, mode: 0, s: [0, 0, 0, 0, 100] };
    assert.equal(C.validateMacros([a, a, free, free]), false);
    assert.equal(C.validateMacros([{ ...a, mode: 2, s: [1, 4, 0, 0, 100] }, free, free, free]), false);
    assert.equal(C.validateMacros([{ ...a, block: 10 }, free, free, free]), false);
    assert.throws(() => C.encodeMacros([a, a, free, free]));
  });

  it('stomps: massimo 3 blocchi per switch, ognuno su un solo switch', () => {
    assert.deepEqual(C.encodeStomps({ left: 0b111, right: 0b1000 }), [0x11, 0x3C, 7, 0, 8, 0]);
    assert.equal(C.validateStomps({ left: 0b1111, right: 0 }), false);
    assert.equal(C.validateStomps({ left: 0b11, right: 0b10 }), false);
  });

  it('ACID: note 0-47 o pausa, accent e slide nei bit alti', () => {
    const steps = [0, 47 | C.STEP_ACCENT, 63, 12 | C.STEP_SLIDE, ...Array(12).fill(63)];
    assert.deepEqual(C.encodeAcid(1, 0, steps), [0x11, 0x3D, 1, 0, ...steps]);
    assert.throws(() => C.encodeAcid(1, 0, [48, ...Array(15).fill(63)]));
    assert.equal(C.noteName(0), 'E1');
    assert.equal(C.noteName(8), 'C2');
    assert.equal(C.noteName(47 | C.STEP_ACCENT), 'D#5');
  });

  it('display: valori nei limiti del firmware', () => {
    const d = { preset: 5, stomp: 6, focus: 2, led: 0, gradient: 10, shade: 0, arrows: 1, battOnly: 0 };
    assert.deepEqual(C.encodeDisplay(d), [0x11, 0x3E, 5, 6, 2, 0, 10, 0, 1, 0]);
    assert.throws(() => C.encodeDisplay({ ...d, preset: 0 }));
    assert.throws(() => C.encodeDisplay({ ...d, gradient: 13 }));
  });

  it('comandi modello e parametro nel formato della pedaliera', () => {
    assert.deepEqual(C.cfwModelCommand(1, 0x020000a0), [0x11, 0x47, 1, 0, 0, 0, 1, 0, 0, 0, 0xa0, 0, 0, 2]);
    assert.deepEqual(C.cfwParamCommand(7, 1, 1), [0x11, 0x48, 7, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0x80, 0x3f]);
  });
});

describe('pedaliera con firmware originale', () => {
  it('non risponde a 12 3E: le funzioni CherryPi restano nascoste', async () => {
    const stock = new VirtualPedal(site, 'usb');
    stock.attach();
    assert.equal(await cfw.detect(), false);
    assert.equal(cfw.supported, false);
    assert.deepEqual(stock.errors, []);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`pedaliera CherryPi (${transport})`, () => {
    before(() => {
      cfw.reset();
      pedal = new VirtualPedal(site, transport, { cfw: true });
      pedal.attach();
    });

    it('rileva il firmware e legge macro, stomps, ACID e display', async () => {
      assert.equal(await cfw.detect(), true);
      assert.equal(cfw.display.gradient, 10);
      assert.equal(cfw.macros.every(m => m.block === 255), true);
      assert.deepEqual(cfw.stomps, { left: 0b100, right: 0b10000000 });
      assert.equal(cfw.acid.block, 1);
    });

    it('scrive le macro (2 frame, ognuno confermato, almeno 8 ms tra i frame)', async () => {
      const m = cfw.macros.map(x => ({ ...x, s: x.s.slice() }));
      m[0] = { block: 3, param: 0, mode: 1, s: [60, 10, 40, 0, 100] };
      cfw.setMacros(m);
      await new Promise(r => setTimeout(r, 300));
      assert.equal(pedal.macros[0], 3);
      assert.equal(pedal.macros[8], 1);
      assert.ok(pedal.minGap >= 8, `pausa minima ${pedal.minGap} ms`);
      assert.deepEqual(pedal.errors, []);
    });

    it('scrive display e stomps; la pedaliera rifiuta un’assegnazione non valida (ACK 01)', async () => {
      cfw.setDisplay({ ...cfw.display, gradient: 3, arrows: 0 });
      cfw.setStomps({ left: 0b110, right: 0b10000000 });
      await new Promise(r => setTimeout(r, 300));
      assert.equal(pedal.display[4], 3);
      assert.deepEqual(pedal.stomps, [0b110, 0b10000000]);
      const r = await cfw.write([0x11, 0x3C, 0x0F, 0, 0, 0]); // 4 blocks on one switch
      assert.equal(r, 1);
      assert.deepEqual(pedal.stomps, [0b110, 0b10000000]);
    });

    it('ACID: modificare un pattern integrato lo copia nel pattern utente', async () => {
      await cfw.selectPattern(3);
      await new Promise(r => setTimeout(r, 300));
      assert.equal(pedal.acid.sel, 3);
      const steps = cfw.acidSteps().slice();
      steps[1] = 20 | C.STEP_ACCENT;
      cfw.setAcidSteps(steps);
      await new Promise(r => setTimeout(r, 300));
      assert.equal(pedal.acid.sel, 0);
      assert.equal(pedal.acid.steps[1], 20 | C.STEP_ACCENT);
      assert.equal(pedal.acid.steps[0], 3);
    });

    it('legge il catalogo dei modelli e lo stato dal vivo', async () => {
      cfw.catalog = null;
      localStorage.removeItem('sonicstudio_cfw_catalog_0.37_67305985');
      const cat = await cfw.readCatalog();
      assert.equal(cat.version, '0.37');
      assert.equal(cat.blocks[1][1].name, 'Acid');
      assert.equal(cat.blocks[7][0].params[0].max, 2000);
      const live = await cfw.readLive();
      assert.equal(live.ids.length, 10);
      assert.equal(live.params.length, 80);
      assert.deepEqual(pedal.errors, []);
    });
  });
}
