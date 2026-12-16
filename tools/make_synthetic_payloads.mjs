/**
 * Write the Clone AMP and User IR upload fixtures used by the automated tests
 * (frontend/test/fixtures/transfer2_clone.bin and reconstructed_upload.bin).
 *
 * The 74-byte headers are the ones captured from Sonicake Manager uploads (QME-20, USB): only the
 * name (bytes 10-41) is changed. The payloads are synthetic, so the tests carry no creator's capture
 * or IR: the Clone body is test_low.clo (see make_synthetic_low_model.mjs), the IR is a decaying
 * deterministic noise burst: 512 samples as 32-bit integers in Q23 fixed point (1.0 = 2^23), the
 * format found in the captured Sonicake Manager IR upload.
 *
 * Usage: node tools/make_synthetic_payloads.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixtures = path.join(root, 'frontend/test/fixtures');

function header(hex, name) {
  const h = Uint8Array.from(Buffer.from(hex.padEnd(148, '0'), 'hex'));
  h.fill(0, 10, 42);
  h.set(new TextEncoder().encode(name).subarray(0, 32), 10);
  return h;
}

// Clone AMP: 11 25, slot 1, 0x0F flag; body = 2,696-byte Low Model
const clone = new Uint8Array(2770);
clone.set(header('1125000000000100000f', 'Synthetic Amp'));
clone.set(readFileSync(path.join(fixtures, 'test_low.clo')), 74);
writeFileSync(path.join(fixtures, 'transfer2_clone.bin'), clone);

// User IR: 11 21, slot 0, 0x10 0x0A; body = 512 int32 LE, Q23
const ir = new Uint8Array(2122);
ir.set(header('1121000000000000100a', 'Synthetic IR'));
const view = new DataView(ir.buffer, 74);
let seed = 0x2545f491;
for (let i = 0; i < 512; i++) {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  const noise = seed / 0x80000000 - 1;
  const v = i === 0 ? 0.95 : noise * Math.exp(-i / 48) * 0.8;
  view.setInt32(i * 4, Math.round(v * 8388608), true);
}
writeFileSync(path.join(fixtures, 'reconstructed_upload.bin'), ir);
console.log('written transfer2_clone.bin, reconstructed_upload.bin');
