/**
 * Model ids in the preset dump (12 41, 10 x u32 at offset 100) -> library effects. FX1, FX2, IR and DLY follow the
 * model select commands of the library; U02 of Andrea's pedal (2026-12-22): IR 0x0A00001B = TWD 2x12 on the display.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HARDWARE_FXID_TO_INTERNAL_ID as H } from '../../src/core/protocol.js';
import { COMMAND_LIBRARY_DATA as C } from '../../src/data/command-library.js';
import { MODULE_LIBRARY_DATA as M } from '../../src/data/module-library.js';

const name = (id) => M.effectLibrary[H[id]]?.name;

describe('id dei modelli nel dump del preset', () => {
  it('U02 della pedaliera di Andrea: IR TWD 2x12, DLY Analog', () => {
    assert.equal(name(0x0A00001B), 'TWD 2x12');
    assert.equal(name(0x0B000014), 'Analog');
  });

  it('le 15 casse di fabbrica, ognuna con il suo id', () => {
    const cabs = Object.entries(H).filter(([, fx]) => fx >= 401 && fx <= 415).map(([, fx]) => fx).sort((a, b) => a - b);
    assert.deepEqual(cabs, Array.from({ length: 15 }, (_, i) => 401 + i));
    assert.equal(name(0x0A000002), 'TWD-P 1x10');
    assert.equal(name(0x0A000024), 'Dual 4x12');
  });

  it('FX1, FX2, IR e DLY: lo stesso id che l’app invia per scegliere il modello', () => {
    for (const cmds of Object.values(C.effectTypes)) {
      for (const [fx, hex] of Object.entries(cmds)) {
        const n = Number(fx);
        if (!((n >= 101 && n <= 199) || (n >= 401 && n <= 415) || (n >= 701 && n <= 799))) continue;
        const h = hex.replace(/^8080/i, '');
        const tail = h.slice(-18, -2); // model id u32 LE, nibble-encoded
        const b = [0, 1, 2, 3].map((i) => (parseInt(tail[i * 4] + tail[i * 4 + 1], 16) << 4) | parseInt(tail[i * 4 + 2] + tail[i * 4 + 3], 16));
        const id = (b[0] | (b[1] << 8) | (b[2] << 16) | (b[3] << 24)) >>> 0;
        assert.equal(H[id], n, `${M.effectLibrary[n]?.name} (${id.toString(16)})`);
      }
    }
  });
});
