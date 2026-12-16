# Reverse engineering tools

One-off Python scripts used while reverse engineering the Sonicake protocol, Sonicake Manager
(`5868USB.dll`, `app.so`) and the pedal answers. They are kept as a record of how the formats in
[docs/PROTOCOL.md](../docs/PROTOCOL.md) were found; none of them is used by the site or by the
compiler server.

- Run them from the repository root (paths such as `tools/captures/names_dump.bin` are relative to it).
- The captures they read and write (`*.bin`, `*.nam`, `*.clo`, `capture_*.json`) live in
  `tools/captures/`, which is never committed: captures can contain preset names. The small ones the
  automated tests need are in [`frontend/test/fixtures/`](../frontend/test/fixtures/).
- The vendor files they read are never committed: `5868USB.dll` goes in `data/vendor/`, the other paths
  point to a local Sonicake Manager installation (`C:\Program Files\Sonicake\...`, `%APPDATA%\Sonicake\...`).
  Their outputs (for example `dump_qme20_items.py` > `tools/qme20_items.txt`, a dump of the vendor module
  data) stay local and are ignored by git.
- `sniff_import.bat` / `sniff_import.py` record the SysEx traffic of Sonicake Manager (Windows) into
  a new `tools/captures/capture_<date>.json`.

| Prefix | Purpose |
|---|---|
| `analyze_*`, `compare_*`, `verify_*` | Compare captured transfers with what the site builds |
| `disasm_*`, `find_*`, `search_*`, `inspect_*` | Look for functions and data in the vendor binaries |
| `dump_*`, `parse_*`, `print_*`, `list_*`, `query_*`, `read_*` | Decode names, presets and module tables |
| `decode_*`, `test_*` | Experiments on single formats (CRC, Low Model, reassembly) |

`make_ui_assets.py` is the exception: it generates the site's original artwork in
`frontend/public/assets/ui/` (`python tools/make_ui_assets.py frontend/public/assets/ui`).

`make_synthetic_low_model.mjs` writes `frontend/test/fixtures/test_low.clo`: a synthetic Low Model in the
real format (VTSI, sizes, CRC16) with pseudo-random weights, so the tests carry no creator's capture.

`make_synthetic_payloads.mjs` writes `frontend/test/fixtures/transfer2_clone.bin` and `reconstructed_upload.bin`: the
headers captured from Sonicake Manager uploads with a synthetic Low Model and a synthetic IR, so the tests carry
no third-party capture or IR.
