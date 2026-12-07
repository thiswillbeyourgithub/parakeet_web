// Tier-3 E2E for the autoconfigure performance probe (App.jsx +
// app/ui/src/lib/perfProbe.js): the measurement that picks WASM or WebGPU for
// this machine instead of guessing for it.
//
// What this tier CAN prove, and why it is the half worth pinning: the probe sits
// in FRONT of the Load model button on every visit (WebGPU is on app-wide, so
// this is now the path real visitors take), so a regression that makes
// it fetch, run, or stall where it should not would cost every visitor time and
// bandwidth before their download even starts. All three tests below are about
// the probe staying out of the way, or failing towards WASM when it cannot
// decide honestly.
//
// What this tier CANNOT prove: a real GPU verdict. Headless Chromium has no GPU
// (the same limit that keeps WebGPU generally out of the e2e tier), so
// the GPU arm can never win here. The decision rule itself is unit-tested in
// test/unit/perf-probe.test.mjs, and the full in-browser flow (prefetch, run on
// click, backend switched and persisted) is validated on a real GPU by
// scripts/probe-check.mjs (`npm run probe:check`).
//
// navigator.gpu is stubbed rather than trusted, so each test pins one specific
// machine shape regardless of what the CI box happens to have. Model-weight
// fetches are stalled, so no test needs weights and none can skip.
//
// Built with Claude Code.

import { test, expect } from '@playwright/test';
import { expandSettingsSection } from './seed.mjs';
import { routeSyntheticLocalMirror } from './routes.mjs';

// A machine whose browser exposes WebGPU. requestDevice is absent on purpose:
// this adapter can be enumerated but cannot actually run a graph, which is the
// realistic shape of a broken/blocklisted GPU and the case the probe must fail
// safely on. Test 1 only ever uses it to prove the app-wide kill switch wins
// even when a GPU is present.
// It reports shader-f16 so the app's unasked GPU precision is fp16, the common
// case; NO_F16_ADAPTER below covers the int8 one (2026-10-22).
const FAKE_ADAPTER = () => {
  Object.defineProperty(navigator, 'gpu', {
    configurable: true,
    value: {
      requestAdapter: async () => ({
        features: new Set(['shader-f16']),
        limits: {},
        info: { vendor: 'test', architecture: 'stub', device: '' },
      }),
      getPreferredCanvasFormat: () => 'bgra8unorm',
    },
  });
};

// A machine with a working-looking adapter that cannot do fp16. Since
// 2026-10-22 the app puts such a visitor on the GPU's int8 unasked, so it is
// measured exactly like any other adapter, as long as the source serves int8.
const NO_F16_ADAPTER = () => {
  Object.defineProperty(navigator, 'gpu', {
    configurable: true,
    value: {
      requestAdapter: async () => ({
        features: new Set(),
        limits: {},
        info: { vendor: 'test', architecture: 'stub', device: '' },
        requestDevice: async () => { throw new Error('stub'); },
      }),
      getPreferredCanvasFormat: () => 'bgra8unorm',
    },
  });
};

// A machine with no GPU at all: WebGPU is exposed but enumerates no adapter.
const NO_ADAPTER = () => {
  Object.defineProperty(navigator, 'gpu', {
    configurable: true,
    value: { requestAdapter: async () => null, getPreferredCanvasFormat: () => 'bgra8unorm' },
  });
};

// Watch what the probe touches: its two artifacts under /probe/ and its logs.
function watchProbe(page) {
  const assets = [];
  const logs = [];
  page.on('request', (r) => { if (r.url().includes('/probe/')) assets.push(r.url()); });
  page.on('console', (m) => { const t = m.text(); if (t.includes('[Probe]')) logs.push(t); });
  return { assets, logs };
}

// Park every model-weight fetch so loadModel() enters its loading state and
// never reaches modelReady: these tests care about what happens BEFORE the
// download, and this keeps them weight-free and fast. The hub's listing API is
// FAILED instead of parked: the probe gates wait for the source listing to
// answer (a pending one is not "no opinion" yet), so a listing parked forever
// would hold the prefetch back for the whole test. Failing it is what a
// network that blocks HuggingFace does, and the app then lists the mirror.
async function stallWeights(page) {
  await page.route(/huggingface\.co/, (route) => {
    if (new URL(route.request().url()).pathname.startsWith('/api/')) return route.abort();
    /* keep weight fetches pending forever */
  });
}

test('the probe never fetches or runs when the ?webgpu=0 kill switch is used', async ({ page }) => {
  // The strong version of this check: the machine DOES have a GPU. Nothing may
  // happen anyway, because the kill switch means no verdict could be acted on.
  await page.addInitScript(FAKE_ADAPTER);
  await stallWeights(page);
  const seen = watchProbe(page);

  await page.goto('/?webgpu=0');
  const loadBtn = page.locator('[data-umami-event="load_model_button"]');
  await expect(loadBtn).toBeVisible({ timeout: 15000 });
  // Outlast the idle-prefetch deadline (requestIdleCallback timeout 5000).
  await page.waitForTimeout(6500);
  expect(seen.assets, 'probe artifacts prefetched under the kill switch').toEqual([]);

  await loadBtn.click();
  // The load must start immediately: no probe in front of it.
  await expect(page.locator('.controls')).toHaveCount(1, { timeout: 15000 });
  expect(seen.logs, 'probe ran under the kill switch').toEqual([]);
  expect(seen.assets, 'probe artifacts fetched on the load click').toEqual([]);

  // The sidebar button is hidden too: there is nothing for it to configure.
  // The section must be EXPANDED first, or its absence would prove nothing.
  await page.locator('.settings-toggle').click();
  await expandSettingsSection(page, 'Model and performance');
  await expect(page.locator('input[name="backend"][value="wasm"]')).toBeVisible();
  await expect(page.locator('[data-umami-event="autoconfigure_button"]')).toHaveCount(0);
});

test('with no adapter, the probe stays silent on a normal load', async ({ page }) => {
  // Nothing to measure on a machine that cannot select WebGPU either way, so
  // the ~5 MB of artifacts must not be spent.
  await page.addInitScript(NO_ADAPTER);
  await stallWeights(page);
  const seen = watchProbe(page);

  await page.goto('/');
  const loadBtn = page.locator('[data-umami-event="load_model_button"]');
  await expect(loadBtn).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(6500);
  expect(seen.assets, 'probe artifacts prefetched with no adapter present').toEqual([]);

  await loadBtn.click();
  await expect(page.locator('.controls')).toHaveCount(1, { timeout: 15000 });
  expect(seen.logs, 'probe ran with no adapter present').toEqual([]);
});

test('an adapter without shader-f16 is measured, since GPU int8 can be acted on', async ({ page }) => {
  // It used to be skipped outright (fp16 was the only precision the app would
  // pick on a GPU, so a win could not be acted on). It now loads the GPU int8,
  // so the probe must run: skipping it would keep a GPU that is an order of
  // magnitude faster than the CPU (the RTX 3090 Ti this repo is tested on has
  // no shader-f16) on WASM forever. The stub cannot create a device, so the
  // verdict is the safe one.
  await page.addInitScript(NO_F16_ADAPTER);
  await stallWeights(page);
  const seen = watchProbe(page);

  await page.goto('/');
  const loadBtn = page.locator('[data-umami-event="load_model_button"]');
  await expect(loadBtn).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(6500);
  expect(seen.assets.length, 'both probe artifacts should be prefetched').toBe(2);

  await loadBtn.click();
  await expect
    .poll(() => seen.logs.find((l) => l.includes('wins')), { timeout: 90000 })
    .toContain('wasm wins');
  await expect(page.locator('.controls')).toHaveCount(1, { timeout: 30000 });
});

test('an adapter without shader-f16 on a source with no int8 is neither prefetched for nor measured', async ({ page }) => {
  // The gate still exists, it just moved: with no fp16 kernel and no int8 file
  // the app has no precision it may put this visitor on unasked (fp32 and w4a8
  // are hand picks only), so a probe win could not be acted on and the ~5 MB of
  // artifacts must not be spent. A broken gate leaks silently here: the visitor
  // still ends up on WASM, just poorer.
  const NO_INT8_SOURCE = [
    'config.json',
    'fp32/decoder_joint-model.onnx',
    'fp32/decoder_joint-model.onnx.data',
    'fp32/encoder-model.onnx',
    'fp32/encoder-model.onnx.data.000',
    'fp32/encoder-model.onnx.data.001',
    'int8/decoder_joint-model.int8.onnx',
    'nemo128.onnx',
    'vocab.txt',
    'w4a8/encoder-model.w4a8.onnx',
  ];
  await page.addInitScript(NO_F16_ADAPTER);
  await stallWeights(page);
  // The listing is the premise, so pin the source it comes from (the same
  // pattern as precision-radio-source-gate.spec.js).
  await page.addInitScript(() => { window.__CONFIG__ = { VITE_MODEL_SOURCE: 'local' }; });
  await routeSyntheticLocalMirror(page, NO_INT8_SOURCE);
  const seen = watchProbe(page);

  await page.goto('/');
  const loadBtn = page.locator('[data-umami-event="load_model_button"]');
  await expect(loadBtn).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(6500);
  expect(seen.assets, 'probe artifacts prefetched for a GPU the app would never pick').toEqual([]);

  await loadBtn.click();
  // The load must run with no measurement in front of it. It cannot succeed:
  // this source has no int8 encoder, and the local source is not parked by
  // stallWeights, so the load reaches its WASM int8 fallback, finds nothing to
  // fetch and fails within milliseconds. `.controls` only exists during that
  // blink, so waiting on it raced (missed under full-suite load, 2026-12-07).
  // The unservable popup is the load's deterministic END, which also makes the
  // no-probe assertion below cover the whole load rather than its first instant.
  await expect(page.locator('[data-testid="model-unservable-modal"]')).toBeVisible({ timeout: 15000 });
  expect(seen.logs, 'probe ran for a GPU the app would never pick').toEqual([]);
  expect(seen.assets, 'probe artifacts fetched on the load click').toEqual([]);
});

test('an adapter that cannot run the graph keeps the visitor on WASM', async ({ page }) => {
  // The safety direction of the whole feature, and the one real verdict this
  // tier can reach: the adapter enumerates (so the probe does run) but no
  // device can be created from it, so the GPU arm fails. A wrong answer here
  // would send a visitor after 1.2-2.4 GB of weights their machine cannot use.
  await page.addInitScript(FAKE_ADAPTER);
  await stallWeights(page);
  const seen = watchProbe(page);

  await page.goto('/');
  const loadBtn = page.locator('[data-umami-event="load_model_button"]');
  await expect(loadBtn).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(6500);
  // Here the artifacts SHOULD be prefetched: this machine has something to decide.
  expect(seen.assets.length, 'both probe artifacts should be prefetched').toBe(2);

  await loadBtn.click();
  // The verdict must arrive and name wasm. The GPU arm is expected to fail at
  // session creation; if it instead hangs, perfProbe's watchdogs bound it, and
  // this assertion is what would catch that bound being lost.
  await expect
    .poll(() => seen.logs.find((l) => l.includes('wins')), { timeout: 90000 })
    .toContain('wasm wins');

  // Having failed, the probe must leave the backend alone and let the load run.
  await expect(page.locator('.controls')).toHaveCount(1, { timeout: 30000 });
  await page.locator('.settings-toggle').click();
  await expandSettingsSection(page, 'Model and performance');
  await expect(page.locator('[data-umami-event="autoconfigure_button"]')).toHaveCount(1);
});
