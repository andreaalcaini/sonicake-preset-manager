/** Preset changed on the pedal over BLE-MIDI: Program Change C0 pp, alone or next to a SysEx frame. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { installBrowserStubs, loadSite } from '../support/virtual-pedal.mjs';

installBrowserStubs();
const { connection } = await loadSite();
const slots = [];
connection.programChangeHandlers.clear(); // keep the engine out of these tests
connection.onProgramChange((slot) => slots.push(slot));
const receive = (...bytes) => { slots.length = 0; connection.handleBleNotification(Uint8Array.from(bytes)); return [...slots]; };

test('Program Change via Bluetooth', () => {
  assert.deepEqual(receive(0x80, 0x80, 0xC0, 6), [7]);
  assert.deepEqual(receive(0xC0, 6), [7], 'senza header (app desktop)');
  assert.deepEqual(receive(0x80, 0xC0, 0xC0, 99), [100], 'timestamp C0');
});

test('un SysEx non viene scambiato per un Program Change', () => {
  assert.deepEqual(receive(0x80, 0xC0, 0xF0, 0, 6, 0, 1, 0xF7), []);
  assert.deepEqual(receive(0x80, 0x80, 0xF0, 0, 6), [], 'frame a metà');
  assert.deepEqual(receive(0xC0, 6, 0xF7), [], 'seguito del frame');
});
