// Slows speech down without changing its pitch (WSOLA), for the "slow down
// the audio" setting: a fast speaker is then heard at a pace closer to the
// model's training data. Port of Plumed's src-tauri/src/audio/time_stretch.rs
// (same frame, hop and tolerance), so both engines stretch the same way.
//
// Only the final transcription is stretched: the live preview and the audio
// kept with a transcript stay the original, and word timestamps are mapped
// back to the original audio with rescaleWordTimes.
//
// Built with Claude Code.

export const DEFAULT_AUDIO_SPEED_PERCENT = 100;
export const MIN_AUDIO_SPEED_PERCENT = 25;
export const MAX_AUDIO_SPEED_PERCENT = 100;

const FRAME = 400; // 25 ms at 16 kHz
const HOP_OUT = FRAME / 2;
const TOLERANCE = 80; // 5 ms at 16 kHz: how far a frame may move to stay in phase

/**
 * Playback speed for a speed percent setting, clamped to the accepted range:
 * 80 gives 0.8, 10 gives 0.25, 120 or garbage gives 1.
 * @param {number} percent
 * @returns {number}
 */
export function speedFromPercent(percent) {
  if (typeof percent !== 'number' || !Number.isFinite(percent)) return 1;
  return Math.max(MIN_AUDIO_SPEED_PERCENT, Math.min(MAX_AUDIO_SPEED_PERCENT, Math.round(percent))) / 100;
}

/**
 * Returns 16 kHz `samples` played at `speed` (0.8 = slower, the output is
 * 1.25x longer) with the same pitch. Each output frame is taken near its
 * nominal input position, shifted by up to TOLERANCE samples to best continue
 * the previous frame, then overlap-added with a Hann window. Speed 1 and audio
 * shorter than one frame plus the search margin come back unchanged (same array).
 * @param {Float32Array} samples
 * @param {number} speed
 * @returns {Float32Array}
 */
export function timeStretch(samples, speed) {
  if (samples.length < FRAME + 2 * TOLERANCE || Math.abs(speed - 1) < 1e-6) return samples;
  const hopIn = HOP_OUT * speed;
  const outLen = Math.floor(samples.length / speed);
  const window = new Float32Array(FRAME);
  for (let i = 0; i < FRAME; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FRAME);
  const out = new Float32Array(outLen + FRAME);
  const weight = new Float32Array(outLen + FRAME);
  const lastStart = samples.length - FRAME;
  let previous = -1;
  for (let k = 0; k * HOP_OUT < outLen; k++) {
    const nominal = Math.min(Math.floor(k * hopIn), lastStart);
    const start = previous >= 0 && previous + HOP_OUT <= lastStart
      ? bestOffset(samples, previous + HOP_OUT, nominal, lastStart)
      : nominal;
    const at = k * HOP_OUT;
    for (let i = 0; i < FRAME; i++) {
      out[at + i] += samples[start + i] * window[i];
      weight[at + i] += window[i];
    }
    previous = start;
  }
  const result = out.subarray(0, outLen);
  for (let i = 0; i < outLen; i++) {
    if (weight[i] > 1e-3) result[i] /= weight[i];
  }
  return result;
}

// Start, within TOLERANCE of `nominal`, of the input frame most correlated
// with the natural continuation of the previous frame (starting at `target`).
function bestOffset(samples, target, nominal, lastStart) {
  const lo = Math.max(0, nominal - TOLERANCE);
  const hi = Math.min(nominal + TOLERANCE, lastStart);
  let best = nominal;
  let bestScore = -Infinity;
  for (let s = lo; s <= hi; s++) {
    let score = 0;
    for (let i = 0; i < FRAME; i++) score += samples[target + i] * samples[s + i];
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}

/**
 * Maps word timestamps of a transcription of stretched audio back to the
 * original audio (a word at 10 s in audio slowed to 0.8 was at 8 s).
 * @param {Array<{start_time: number, end_time: number}>} words
 * @param {number} speed
 * @returns {Array} new word objects, or `words` itself at speed 1
 */
export function rescaleWordTimes(words, speed) {
  if (!Array.isArray(words) || speed === 1) return words;
  return words.map(w => ({ ...w, start_time: w.start_time * speed, end_time: w.end_time * speed }));
}
