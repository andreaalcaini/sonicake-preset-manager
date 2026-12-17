/**
 * Safe preset randomizer (plan Fase 6, ideas from the "loudness jumps" notes in SmartBox EDITOR.md):
 * - only the live preset: nothing is saved, the chain order and the AMP mode (factory / Clone) stay as they are;
 * - every value comes from the captured command library, so each one has a command the pedal knows;
 * - caps against loud or runaway sounds: volumes and wet levels at most 65 %, gain / fuzz / sustain and
 *   feedback at most 70 %, EQ bands within ±25, switches and menus left at their default;
 * - the master volume is never touched, the preset volume is never raised (and at most 70);
 * - reproducible: the same seed on the same preset gives the same result.
 */

/** Small deterministic PRNG (mulberry32) */
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RANDOM_LIMITS = { level: 0.65, gain: 0.7, feedback: 0.7, eqBand: 25, presetVolume: 70 };

const LEVEL = /^(vol|volume|level|h-vol|l-vol|wet|out|output)$/i;
const GAIN = /^(gain|gain 1|gain 2|fuzz|sustain|drive|dist)$/i;
const FEEDBACK = /^(f\.back|feedback|regen)$/i;

/** Range a parameter may take, or null to leave it at its default */
export function allowedRange(param) {
  const { name, min, max, widgetType } = param;
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null;
  if (widgetType === 3) return [Math.max(min, -RANDOM_LIMITS.eqBand), Math.min(max, RANDOM_LIMITS.eqBand)];
  if (widgetType !== 0) return null;
  const span = max - min;
  if (LEVEL.test(name)) return [min, min + span * RANDOM_LIMITS.level];
  if (GAIN.test(name) || FEEDBACK.test(name)) return [min, min + span * RANDOM_LIMITS.gain];
  return [min, max];
}

// Blocks that may be switched on or off at random (NR, AMP, IR and EQ keep their state)
const TOGGLE_BLOCKS = [1, 2, 6, 7, 8];

/**
 * Build a random version of `preset`.
 * @param {object} preset activePreset ({ states, selectedEffects, parameters, ampMode, volume, order })
 * @param {object} lib { modules, effectLibrary, parameterCommands } (MODULE_LIBRARY_DATA + COMMAND_LIBRARY_DATA.parameters)
 * @param {number} seed
 */
export function buildRandomPreset(preset, lib, seed) {
  const rng = makeRng(seed);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const out = JSON.parse(JSON.stringify(preset));
  out.states = out.states || {};
  out.selectedEffects = out.selectedEffects || {};
  out.parameters = out.parameters || {};

  for (const mod of lib.modules) {
    const id = mod.moduleId;
    if (id === 0 || id > 8) continue; // NR keeps its gate, Clone slots are never touched
    if (id === 3 && out.ampMode === 'clone') continue;
    const fx = pick(mod.effects.filter((f) => !(f >= 901)));
    if (fx === undefined) continue;
    out.selectedEffects[id] = fx;
    const params = {};
    for (const p of lib.effectLibrary[fx]?.alg || []) {
      const keys = Object.keys(lib.parameterCommands?.[id]?.[p.algId] || {}).map(Number).filter(Number.isFinite);
      const range = allowedRange(p);
      const def = Number.isFinite(p.defaultValue) ? Math.round(p.defaultValue) : null;
      if (!range || !keys.length) { if (def !== null) params[p.algId] = def; continue; }
      const choices = keys.filter((k) => k >= range[0] && k <= range[1]);
      if (!choices.length) { if (def !== null) params[p.algId] = def; continue; }
      params[p.algId] = pick(choices);
    }
    out.parameters[id] = params;
    if (TOGGLE_BLOCKS.includes(id)) out.states[id] = rng() < 0.6;
    else if (id === 3 || id === 4) out.states[id] = true;
  }
  const vol = Number.isFinite(preset.volume) ? preset.volume : 50;
  out.volume = Math.min(vol, RANDOM_LIMITS.presetVolume);
  return out;
}
