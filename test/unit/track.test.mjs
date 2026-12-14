// Tier-1 tests for app/ui/src/lib/track.js: analytics must be a no-op
// without umami and must never throw into the app.
//
// Written with the help of Claude Code.

import { test } from 'node:test';
import assert from 'node:assert/strict';

test('trackEvent is a no-op without umami, forwards with it, swallows errors', async () => {
  globalThis.window = {};
  const { trackEvent, durationBucket } = await import('../../app/ui/src/lib/track.js');
  assert.equal(globalThis.window.trackEvent, trackEvent, 'exposed as window.trackEvent');

  trackEvent('x', { a: 1 }); // no umami: nothing happens, no throw

  const calls = [];
  globalThis.window.umami = { track: (n, d) => calls.push([n, d]) };
  trackEvent('model_loaded', { backend: 'wasm' });
  assert.deepEqual(calls, [['model_loaded', { backend: 'wasm' }]]);

  globalThis.window.umami = { track: () => { throw new Error('blocked'); } };
  assert.doesNotThrow(() => trackEvent('x'));
  globalThis.window.umami = { track: 'not a function' };
  assert.doesNotThrow(() => trackEvent('x'));

  assert.equal(durationBucket(5), '<1min');
  assert.equal(durationBucket(60), '1-10min');
  assert.equal(durationBucket(1200), '10-60min');
  assert.equal(durationBucket(7200), '>1h');
  assert.equal(durationBucket(0), 'unknown');
  assert.equal(durationBucket(NaN), 'unknown');
  delete globalThis.window;
});
