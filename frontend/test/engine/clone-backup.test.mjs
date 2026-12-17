/**
 * Clone slot backup: 12 25 read-back of the Low Model (stock firmware), over USB and BLE.
 * Read only: the pedal must receive nothing but the request.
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

function syntheticLow(seed) {
  const clo = new Uint8Array(8840);
  clo.set([0x56, 0x54, 0x53, 0x49]);
  for (let k = 12; k < clo.length; k++) clo[k] = (seed + k * 13) & 0xFF;
  return P.convertCLOToLowModel(clo);
}

describe('formato della rilettura', () => {
  it('richiesta 12 25 <slot u32>', () => {
    assert.deepEqual(Array.from(P.buildCloneReadRequest(3)), [0x12, 0x25, 3, 0, 0, 0]);
    assert.deepEqual(Array.from(P.buildCloneReadRequest(9)), [0x12, 0x25, 4, 0, 0, 0]);
  });

  it('Low Model valido: magic, dimensione, CRC16', () => {
    const low = syntheticLow(1);
    assert.equal(P.checkLowModel(low), null);
    const bad = low.slice(); bad[100] ^= 1;
    assert.equal(P.checkLowModel(bad), 'CRC16 errato');
    assert.match(P.checkLowModel(low.slice(0, 2000)), /dimensione/);
  });

  it('risposta con lo stesso schema della scrittura', () => {
    const low = syntheticLow(2);
    const reply = P.buildClonePayload(1, 'Plexi', low);
    reply[0] = 0x12;
    const r = P.parseCloneReadback(reply);
    assert.equal(r.name, 'Plexi');
    assert.deepEqual(r.lowModel, low);
  });

  it('slot vuoto e risposta corrotta danno un errore chiaro', () => {
    const empty = new Uint8Array(2770); empty.set([0x12, 0x25]);
    assert.throws(() => P.parseCloneReadback(empty), /slot vuoto/);
    const reply = P.buildClonePayload(0, 'X', syntheticLow(3)); reply[0] = 0x12; reply[2000] ^= 0xFF;
    assert.throws(() => P.parseCloneReadback(reply), /CRC16/);
  });
});

for (const transport of ['usb', 'ble']) {
  describe(`copia dei Clone dalla pedaliera (${transport})`, () => {
    it('una cattura scritta si rilegge identica', async () => {
      const pedal = new VirtualPedal(site, transport, { commitMs: 50 });
      pedal.attach();
      const low = syntheticLow(7);
      E.cloneSlotNames = ['Marshall 1959BJA', 'Brit Crunch', 'Empty', 'Empty', 'Empty'];
      await E.flashCloneToPedal(2, low, 'Copia', () => {});
      const before = pedal.commands.length;
      const r = await E.readCloneSlot(2);
      assert.deepEqual(r.lowModel, low);
      assert.equal(r.name, 'Copia');
      const sent = pedal.commands.slice(before).map(c => Array.from(c.p));
      assert.deepEqual(sent, [[0x12, 0x25, 2, 0, 0, 0]], 'solo la richiesta di lettura');
      assert.equal(E.isBusyWithPedal(), false);
      assert.deepEqual(pedal.errors, []);
    });

    it('slot pieno da prima: cattura valida', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      const r = await E.readCloneSlot(0);
      assert.equal(r.name, 'Marshall 1959BJA');
      assert.equal(P.checkLowModel(r.lowModel), null);
    });

    it('slot vuoto: errore, nessuna scrittura', async () => {
      const pedal = new VirtualPedal(site, transport);
      pedal.attach();
      await assert.rejects(E.readCloneSlot(4), /slot vuoto/);
      assert.equal(pedal.commands.filter(c => c.p[0] === 0x11).length, 0);
      assert.equal(E.isBusyWithPedal(), false);
    });

    it('firmware che non risponde: errore dopo il tempo massimo', async () => {
      const pedal = new VirtualPedal(site, transport, { cloneReadback: false });
      pedal.attach();
      await assert.rejects(E.readCloneSlot(1, 300), /Nessuna risposta/);
      assert.equal(E.isBusyWithPedal(), false);
    });
  });
}
