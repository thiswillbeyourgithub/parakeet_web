// Tier-1 tests for app/ui/src/lib/updateCheck.js: the stale-tab notice.
//
// A tab running an older build than the server's must be told once (so the
// Reload banner appears), never while the guided tour runs, and never when
// the server cannot be asked (offline, 404, garbage), since a wrong "new
// version" banner would push someone to reload in the middle of a recording.
//
// Written with the help of Claude Code.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseServedVersion, isStale, startUpdateCheck, VERSION_URL, MIN_INTERVAL_MS,
} from '../../app/ui/src/lib/updateCheck.js';

test('parseServedVersion reads {version} and refuses anything else', () => {
  assert.equal(parseServedVersion('{"version":"13.4.0"}\n'), '13.4.0');
  assert.equal(parseServedVersion('<!doctype html>'), null); // SPA fallback page
  assert.equal(parseServedVersion('{"version":""}'), null);
  assert.equal(parseServedVersion('{"version":13}'), null);
  assert.equal(parseServedVersion('null'), null);
});

test('isStale needs both versions and a difference', () => {
  assert.equal(isStale('13.3.0', '13.4.0'), true);
  assert.equal(isStale('13.3.0', '13.3.0'), false);
  assert.equal(isStale('13.3.0', null), false);
  assert.equal(isStale(undefined, '13.4.0'), false);
});

// Minimal window: records listeners so tests can fire them.
function fakeWindow() {
  const listeners = {};
  const target = (k) => ({
    addEventListener: (ev, fn) => { (listeners[k + ev] ||= []).push(fn); },
    removeEventListener: (ev, fn) => { listeners[k + ev] = (listeners[k + ev] || []).filter((f) => f !== fn); },
  });
  const win = { ...target('w:'), document: { ...target('d:'), visibilityState: 'visible' } };
  const fire = (k, ev, arg) => Promise.all((listeners[k + ev] || []).map((fn) => fn(arg)));
  return { win, fire, listeners };
}

const answer = (body, ok = true) => async (url, opts) => {
  assert.equal(url, VERSION_URL);
  assert.equal(opts.cache, 'no-store');
  return { ok, text: async () => body };
};
const tick = () => new Promise((r) => setImmediate(r));

test('reports the server version once, on the first check', async () => {
  const { win, fire } = fakeWindow();
  const seen = [];
  startUpdateCheck({ local: '13.3.0', onStale: (v) => seen.push(v), win, fetchImpl: answer('{"version":"13.4.0"}') });
  await tick();
  await fire('w:', 'online');
  await tick();
  assert.deepEqual(seen, ['13.4.0']);
});

test('says nothing when up to date, offline, 404 or during the tour', async () => {
  const cases = [
    answer('{"version":"13.3.0"}'),
    async () => { throw new TypeError('Failed to fetch'); },
    answer('not found', false),
  ];
  for (const fetchImpl of cases) {
    const { win } = fakeWindow();
    const seen = [];
    startUpdateCheck({ local: '13.3.0', onStale: (v) => seen.push(v), win, fetchImpl });
    await tick();
    assert.deepEqual(seen, []);
  }
  const { win } = fakeWindow();
  win.__TOUR_ACTIVE__ = true;
  const seen = [];
  startUpdateCheck({ local: '13.3.0', onStale: (v) => seen.push(v), win, fetchImpl: answer('{"version":"13.4.0"}') });
  await tick();
  assert.deepEqual(seen, []);
});

test('tab coming back checks again, throttled, and stop() unhooks', async () => {
  const { win, fire, listeners } = fakeWindow();
  let calls = 0;
  let clock = 1000;
  const fetchImpl = async () => { calls++; return { ok: true, text: async () => '{"version":"13.3.0"}' }; };
  const stop = startUpdateCheck({ local: '13.3.0', onStale: () => {}, win, fetchImpl, now: () => clock });
  await tick();
  assert.equal(calls, 1);
  await fire('d:', 'visibilitychange');
  assert.equal(calls, 1, 'within MIN_INTERVAL_MS of the last check');
  clock += MIN_INTERVAL_MS;
  await fire('d:', 'visibilitychange');
  assert.equal(calls, 2);
  await fire('w:', 'pageshow', { persisted: true });
  assert.equal(calls, 3, 'bfcache restore is forced past the throttle');
  stop();
  assert.equal(Object.values(listeners).flat().length, 0);
});
