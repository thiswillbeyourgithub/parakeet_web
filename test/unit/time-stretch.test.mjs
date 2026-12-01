// Tier-1 unit test for app/ui/src/lib/timeStretch.js, the WSOLA slow-down
// applied before the final transcription (port of Plumed's time_stretch.rs,
// same cases). Built with Claude Code.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { speedFromPercent, timeStretch, rescaleWordTimes } from '../../app/ui/src/lib/timeStretch.js';

const SR = 16000;
const sine = (freq, secs) => Float32Array.from({ length: Math.floor(secs * SR) }, (_, i) => Math.sin(2 * Math.PI * freq * i / SR) * 0.5);

// Frequency estimated from the zero crossings, away from the edges.
function frequency(samples) {
  const middle = samples.subarray(Math.floor(samples.length / 4), Math.floor(samples.length * 3 / 4));
  let crossings = 0;
  for (let i = 1; i < middle.length; i++) if (middle[i - 1] < 0 && middle[i] >= 0) crossings++;
  return crossings / (middle.length / SR);
}

describe('timeStretch', () => {
  test('the speed setting stays between a quarter and normal speed', () => {
    assert.equal(speedFromPercent(80), 0.8);
    assert.equal(speedFromPercent(10), 0.25);
    assert.equal(speedFromPercent(120), 1);
    assert.equal(speedFromPercent(undefined), 1);
  });

  test('slowing down lengthens and keeps the pitch and amplitude', () => {
    const out = timeStretch(sine(220, 2), 0.8);
    assert.equal(out.length, 40000); // 2 s * 1.25
    assert.ok(Math.abs(frequency(out) - 220) < 5, `pitch moved to ${frequency(out)} Hz`);
    let peak = 0;
    for (let i = 4000; i < 36000; i++) peak = Math.max(peak, Math.abs(out[i]));
    assert.ok(Math.abs(peak - 0.5) < 0.08, `amplitude changed to ${peak}`);
  });

  test('the slowest speed quadruples the length and keeps the pitch', () => {
    const out = timeStretch(sine(220, 1), 0.25);
    assert.equal(out.length, 64000);
    assert.ok(Math.abs(frequency(out) - 220) < 5, `pitch moved to ${frequency(out)} Hz`);
  });

  test('normal speed and short audio are untouched', () => {
    const input = sine(220, 1);
    assert.equal(timeStretch(input, 1), input);
    const short = sine(220, 0.02);
    assert.equal(timeStretch(short, 0.8), short);
  });

  test('word timestamps are mapped back to the original audio', () => {
    const words = [{ text: 'a', start_time: 1, end_time: 2.5 }];
    assert.deepEqual(rescaleWordTimes(words, 0.8), [{ text: 'a', start_time: 0.8, end_time: 2 }]);
    assert.equal(rescaleWordTimes(words, 1), words);
  });
});
