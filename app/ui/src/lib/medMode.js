// Pure policy for "Mode Dictée Médical": the one-shot preset that turns the
// generic transcriber into a French medical dictation station.
//
// It exists in two places that MUST agree, which is the whole reason the values
// live here rather than inline in App.jsx: a `?mode=<alias>` link (applied on
// page load) and a sidebar button (applied on click). Both call the same
// applier over this one table, so a link and a click can never configure two
// slightly different stations.
//
// Kept free of any DOM/CONFIG/React access so every rule below is unit-testable.
// That matters because the failure mode is silent: a preset that applies six of
// its seven settings still transcribes happily, just not the way the clinician
// was promised (wrong lexicon, wrong chunk window, wrong precision), and nothing
// in the UI says so.
//
// Built with Claude Code.

/**
 * Query-param values that request medical dictation mode.
 *
 * Deliberately a generous list rather than one canonical spelling: the param
 * exists for links people type from memory or read out to each other, so the
 * doctor-facing words are all accepted. Matching is case- AND accent-insensitive
 * (see foldModeValue), so `?mode=Médecin`, `?mode=medecin` and `?mode=MEDECIN`
 * are the same request and no separate accented entry is needed here.
 */
export const MED_MODE_ALIASES = Object.freeze([
  'med',
  'medecin',
  'medical',
  'doc',
  'doctor',
  'ultimed',
]);

/**
 * The preset itself. Only the MEDICAL-SPECIFIC choices live here; the phrase
 * boosting tuning knobs (min-p gate / depth scaling) deliberately do
 * NOT, because the requirement for those is "the app's own defaults" and
 * duplicating those numbers here is exactly how the two copies drift apart. The
 * applier in App.jsx resets them from the constants that own them.
 *
 * Field notes:
 *  - modelQuery is fed to matchModelRepo() rather than being a hardcoded repo
 *    id, so the preset resolves against whatever the operator actually put in
 *    VITE_MODEL_REPO ("ultra-ultimed-v2.1" -> Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx).
 *    An operator who offers no UltiMed repo gets a warning and keeps their
 *    model, rather than a 404 at download time. The query is the full short
 *    label, not "ultimed": that is only a substring of it, and a substring
 *    also matches the redux-UltiMed-experimental repo, so offering both made
 *    the match ambiguous (null) and the preset silently kept the current model.
 *    The "-v2.1" suffix is there for the same reason: an operator offering
 *    both UltiMed v1 and v2.1 would otherwise make "ultra-ultimed" ambiguous.
 *    "ultra-ultimed-v2.1" is the exact short label of the v2.1 repo, so it
 *    wins at the exact-label tier, and no other label starts with it. It is
 *    v2.1 since 2026-12-07: the retrain of v2 with v1's recipe beats v1 on
 *    real dictation (real-voice WER 9.5 vs 11.3, English 5.7 vs 7.4, drug
 *    names tied); v1 stays offered as an alternative. An instance still
 *    listing a pre-v2 or the v2 id gets v2.1 (parseModelRepos migrates it).
 *  - audioSpeedPercent 80 slows the audio the model hears to 80% (pitch kept,
 *    lib/timeStretch.js, a port of Plumed's time_stretch.rs; the app default
 *    is 100, off). Plumed's benchmark on 205 synthetic French dictations:
 *    neutral at a normal pace (4.01% vs 3.96% WER), better for fast speakers
 *    (1.3x: 4.81% to 4.38%, 1.5x: 5.23% to 4.69%). The current split boost
 *    list was not benchmarked at 0.8 (added 2026-12-01, owner request).
 *  - chunkDurationSec 30 is half the app-wide 60 s default: dictation is short
 *    bursts, and a shorter window returns the first text sooner.
 *  - wasmEncoderQuant / webgpuEncoderQuant are set as a PAIR, not as one value
 *    for the current backend, because the on-load autoconfigure probe may still
 *    move the visitor between the two after this preset has been applied.
 *  - webgpuEncoderQuant is fp16 (changed 2026-09-11, owner instruction), the
 *    same default the app now uses everywhere else. It was fp32 because fp16
 *    needs two things at once that a medical deployment cannot always promise,
 *    an adapter exposing `shader-f16` and a model source hosting
 *    `encoder-model.fp16.onnx`, and missing either one used to fail the load
 *    over to WASM and PERSIST that flip, so the station quietly stopped using
 *    its GPU. Neither half of that survives: a missing adapter feature now
 *    selects the GPU's int8 in effectiveEncoderQuant before hub.js is ever
 *    asked (2026-10-22; it degraded to fp32 before), and
 *    a source that does not host the file clears its own
 *    `gpuWeightsUnservableSig` as soon as it starts serving it. What is left is
 *    a reason to prefer fp16 here more than anywhere else, not less: the
 *    station reloads all day on a network chosen for being locked down, and
 *    fp16 is half of fp32's bytes at the same accuracy. fp32 stays reachable by
 *    hand, and a later `?mode=med` deliberately resets such a pick, because the
 *    link is a setup instruction for the whole station. int8 is not the pick
 *    here, but it IS what an adapter without shader-f16 gets for it: the
 *    shipped int8 is MatMulNBits, which has a WebGPU kernel (see
 *    WEBGPU_ENCODER_QUANTS in lib/encoderQuants.js).
 *  - boostStrength 1 is the one boosting knob the preset owns. It was 2
 *    (owner instruction 2026-11-23, the UltiMed model seemed to need a firmer
 *    push), but grid_search_benchmark.mjs on the 400 french_medical clips
 *    (UltiMed v1 int8, beam 5, 2026-11-30) gave overall WER 4.23% unboosted,
 *    4.05% at 0.5 (flat from 1/3 to 2/3), 4.26% at 1 and 4.60% at 2: a strong
 *    boost does worse than none. Min-p 0.01 vs 0.1 and commitment 0.5 did not
 *    help, so the app defaults stay. Since 2026-12-01 the strength is back to
 *    1 because french_medical.txt carries the split itself: non-drug lines
 *    under `*:0.5::fhpn` (strength 0.33), drug lines under `*:1.5::`
 *    (strength 1). Same benchmark: overall WER 4.19% vs 4.20% for a uniform
 *    0.5, drugs set 5.12% to 4.89%; drugs at 2 or 3 were worse (4.28% to
 *    4.41%), bending rare words toward drug names. Rechecked 2026-12-05 for
 *    UltiMed v2.1 (same grid, int8, beam 5, list split as now): overall WER
 *    3.38% unboosted, 3.07% at 0.33, 3.03% at 0.67, 3.04% at 1, 3.05% at
 *    1.5, 3.15% at 2; drugs set 3.86% unboosted, best at 1 (2.59%). v1 in
 *    the same run: 4.29%, 4.04%, 3.99%, 4.03%, 4.08%, 4.14%. Both models
 *    peak at 0.67 to 1, so strength 1 stays for both.
 *  - lang is forced to French: the lexicon, the dictation regexes and the model
 *    are all French, so an English UI would misdescribe the station.
 *  - drugFix switches on the drug-name fix layer (lib/drugRules.js), which
 *    also defaults OFF: its rules are French drug names, useless outside
 *    medical dictation, where they are the most common thing the model gets
 *    wrong.
 *  - autoCopyToClipboard is the only other preset value that turns a default
 *    OFF into an ON, and it is a deliberate trade rather than an oversight. It is off by
 *    default because the system clipboard is readable by other apps and
 *    extensions; on a dictation station the whole workflow is dictate-then-paste
 *    into a record, so paying that cost once buys back a click per utterance.
 *    Note it copies the DICTATED text (drug fixes and regexes applied) when
 *    those views are on, which this preset also switches on.
 */
export const MED_MODE_PRESET = Object.freeze({
  modelQuery: 'ultra-ultimed-v2.1',
  boostSource: 'french_medical.txt',
  boostStrength: 1,
  enableChunking: true,
  chunkDurationSec: 30,
  audioSpeedPercent: 80,
  transcriptDisplayMode: 'dictation',
  drugFix: true,
  autoCopyToClipboard: true,
  wasmEncoderQuant: 'int8',
  webgpuEncoderQuant: 'fp16',
  lang: 'fr',
});

/**
 * Normalise a `?mode=` value for comparison: trimmed, lowercased and stripped of
 * combining accents (NFD splits "é" into "e" + U+0301, which the range below
 * then drops).
 *
 * @param {unknown} raw The raw param value.
 * @returns {string} The folded value, or '' when there was nothing usable.
 */
export function foldModeValue(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Whether a single `?mode=` value names medical dictation mode.
 *
 * @param {unknown} raw The raw param value.
 * @returns {boolean}
 */
export function isMedModeValue(raw) {
  const folded = foldModeValue(raw);
  return folded !== '' && MED_MODE_ALIASES.includes(folded);
}

/**
 * Whether a query string requests medical dictation mode.
 *
 * An unknown `?mode=` value is NOT an error: it means "no opinion", so the
 * visitor keeps their saved settings instead of being handed a preset they did
 * not ask for. Same reasoning as matchModelRepo() returning null.
 *
 * @param {string|undefined|null} search A `location.search` string (leading `?`
 *   optional), as URLSearchParams accepts it.
 * @returns {boolean}
 */
export function medModeRequested(search) {
  try {
    return isMedModeValue(new URLSearchParams(search || '').get('mode'));
  } catch {
    // URLSearchParams can throw on exotic input; a malformed query string must
    // never be able to stop the app from booting.
    return false;
  }
}
