// Tier-3 E2E: the French medical dictation preset, reachable two ways that must
// configure the same station: a `?mode=<alias>` link and the sidebar's
// "Mode Dictée Médical" button (app/ui/src/lib/medMode.js).
//
// Model-free on purpose: the preset is settled entirely before a byte of weights
// is fetched, so the spec needs no ONNX files and runs in seconds. Loading a
// model here would only re-test hub.js.
//
// The failure this guards against is silent. A preset that applies six of its
// seven settings still transcribes perfectly: the visitor just gets the generic
// model, or the 60 s window, or no lexicon, and neither the UI, the console nor
// the transcript ever says which. So each value is asserted individually, both
// in the UI and (for the ones with no visible control in a headless build) in
// the settings DB the preset is supposed to have written.
//
// Built with Claude Code.

import { test, expect } from '@playwright/test';
import { routeSyntheticLocalMirror } from './routes.mjs';
import { readSetting, seedSettings } from './seed.mjs';

const BASE = 'Olicorne/parakeet-tdt-0.6b-v3-optimized-onnx';
const ULTIMED = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v2.1-onnx';
// Offered too, as on an instance keeping v1 as an alternative: the preset's
// query must still pick v2.1 rather than going ambiguous.
const ULTIMED_V1 = 'Olicorne/parakeet-tdt-0.6b-v3-ultra-UltiMed-v1-onnx';

// The list the preset selects, served from test/e2e/fixtures/boost-phrases/.
const MED_LIST = 'french_medical.txt';

/**
 * Boot the app as an instance offering the base model and both UltiMed
 * versions, which is what makes the preset's "ultra-ultimed-v2.1" model query
 * resolvable (and checks it stays unambiguous next to v1). VITE_MODEL_SOURCE=local keeps the spec off
 * HuggingFace entirely, so an accidental network probe cannot add flake.
 */
async function configureRepos(page) {
  await page.addInitScript(([base, ultimed, v1]) => {
    window.__CONFIG__ = { VITE_MODEL_SOURCE: 'local', VITE_MODEL_REPO: `${base},${ultimed},${v1}` };
  }, [BASE, ULTIMED, ULTIMED_V1]);
}

const openSidebar = async (page) => {
  await page.locator('.settings-toggle').click();
  await expect(page.locator('.settings-sidebar')).toBeVisible();
};

/**
 * Expand a collapsible settings group whose title matches `titleRe`. A regex
 * rather than seed.mjs's substring helper because the preset switches the UI to
 * French halfway through this spec, so the very same section is reached under an
 * English title before it and a French one after.
 */
async function expandSection(page, titleRe) {
  const toggle = page.locator('.settings-group-toggle', { hasText: titleRe });
  await toggle.waitFor({ state: 'visible', timeout: 30 * 1000 });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
}

const ENGINE_SECTION = /Model and performance|Mod\u00e8le et performance/;
const BOOSTING_SECTION = /Phrase boosting|Renforcement de phrases/;

const modelPicker = (page) => page.locator('select[data-umami-event="model_repo_select"]');
const medModeButton = (page) => page.locator('button[data-umami-event="med_mode_button"]');
// The boost source <select> is the one carrying the Custom sentinel option.
const boostSelect = (page) =>
  page.locator('select', { has: page.locator('option[value="__custom__"]') });

/**
 * Assert the full preset landed, both on screen and on disk.
 *
 * The display mode is checked in the settings DB rather than in its <select>:
 * the "dictation" option only renders when the operator serves dictation regex
 * rules, and serve.mjs (like a bare deployment) serves none. The setting is
 * still what drives the view once rules exist, so that is the thing to pin.
 */
async function expectMedModeApplied(page) {
  // The UI is French. Asserted through the section headers, which are the
  // preset's most visible consequence and are translated.
  await expect(page.locator('.settings-group-toggle', { hasText: 'Général' }))
    .toBeVisible({ timeout: 15 * 1000 });

  // The medical model, resolved from the "ultra-ultimed-v2.1" query against the offered
  // repos. The picker lives in the (default-collapsed) engine group.
  await expandSection(page, ENGINE_SECTION);
  await expect(modelPicker(page)).toHaveValue(ULTIMED, { timeout: 15 * 1000 });

  // 30 s chunks, and chunking itself on.
  await expect.poll(() => readSetting(page, 'chunkDuration'), { timeout: 15 * 1000 }).toBe(30);
  await expect.poll(() => readSetting(page, 'enableChunking'), { timeout: 15 * 1000 }).toBe(true);

  // Dictation view by default, and auto-copy on: the preset's only value that
  // flips a default rather than restoring it, so it is worth its own assertion.
  await expect.poll(() => readSetting(page, 'transcriptDisplayMode'), { timeout: 15 * 1000 })
    .toBe('dictation');
  await expect.poll(() => readSetting(page, 'autoCopyToClipboard'), { timeout: 15 * 1000 })
    .toBe(true);

  // One precision per backend. Headless Chromium has no adapter, so the visible
  // radio is the WASM one (int8); the WebGPU choice is only checkable on disk,
  // and it matters just as much because the preset has to survive a later move
  // to the GPU backend. fp16 there since 2026-09-11: the station reloads all
  // day on a locked-down network, and it is half of fp32's bytes at the same
  // accuracy. Writing BOTH is the point, since a `?mode=med` link is a setup
  // instruction for the whole station and must reset an earlier hand-picked
  // fp32, not inherit it.
  await expect(page.locator('input[name="encoderQuant"][value="int8"]')).toBeChecked();
  await expect.poll(() => readSetting(page, 'webgpuEncoderQuant'), { timeout: 15 * 1000 })
    .toBe('fp16');

  // The French medical lexicon, with its text actually loaded (not merely selected).
  await expandSection(page, BOOSTING_SECTION);
  await expect(boostSelect(page)).toHaveValue(MED_LIST, { timeout: 15 * 1000 });
  await expect(page.locator('textarea[placeholder^="Une phrase par ligne"]'))
    .toHaveValue(/cholécystectomie/, { timeout: 15 * 1000 });

  // Boost tuning re-asserted (strength from the preset, min-p at the app
  // default), so the preset lands on the same station regardless of what the
  // visitor had been fiddling with.
  await expect.poll(() => readSetting(page, 'boostStrength'), { timeout: 15 * 1000 }).toBe(1);
  await expect.poll(() => readSetting(page, 'audioSpeedPercent'), { timeout: 15 * 1000 }).toBe(80);
  await expect.poll(() => readSetting(page, 'boostMinp'), { timeout: 15 * 1000 }).toBe(0.1);
}

test('?mode=med configures the whole medical dictation station', async ({ page }) => {
  await configureRepos(page);
  await page.goto('/?mode=med');
  await openSidebar(page);
  await expectMedModeApplied(page);
});

test('the doctor-facing aliases all reach the same preset', async ({ page }) => {
  // The param exists for links people type from memory, so an accented,
  // capitalised spelling has to work as well as the canonical one.
  await configureRepos(page);
  await page.goto('/?mode=M%C3%A9decin');
  await openSidebar(page);
  await expandSection(page, ENGINE_SECTION);
  await expect(modelPicker(page)).toHaveValue(ULTIMED, { timeout: 15 * 1000 });
  await expect.poll(() => readSetting(page, 'chunkDuration'), { timeout: 15 * 1000 }).toBe(30);
});

test('an unknown ?mode= leaves the visitor\'s settings alone', async ({ page }) => {
  // "No opinion" must mean no opinion: an unrelated mode param arriving on a
  // shared link must not silently reconfigure the machine.
  await configureRepos(page);
  await page.goto('/?mode=kiosk');
  await openSidebar(page);
  await expect(page.locator('.settings-group-toggle', { hasText: 'General' }))
    .toBeVisible({ timeout: 15 * 1000 });
  await expandSection(page, ENGINE_SECTION);
  await expect(modelPicker(page)).toHaveValue(BASE);
  await expect.poll(() => readSetting(page, 'chunkDuration'), { timeout: 15 * 1000 }).toBe(60);
  // Including the privacy-relevant one: an unknown mode must not switch the
  // clipboard on behind the visitor's back.
  await expect.poll(() => readSetting(page, 'autoCopyToClipboard'), { timeout: 15 * 1000 })
    .toBe(false);
});

test('the preset is sticky: it survives a reload without the param', async ({ page }) => {
  // Unlike ?model=, this one persists on purpose (a "medical mode" link is a
  // setup instruction, not a one-visit override). Reload on a bare URL and the
  // station must still be configured.
  await configureRepos(page);
  await page.goto('/?mode=med');
  await openSidebar(page);
  await expectMedModeApplied(page);

  await page.goto('/');
  await openSidebar(page);
  await expectMedModeApplied(page);
});

test('a hand-picked fp32 does not survive a ?mode=med link', async ({ page }) => {
  // The rule the owner stated on 2026-09-11: the heavy precisions are used only
  // when somebody asked for them, now or in the past, with no ?mode=med in
  // between. The link is the reset, and this is the half of it that is easy to
  // get wrong, because it is invisible: a station whose radios were fiddled with
  // months ago keeps downloading 2.35 GB per visit while every OTHER preset
  // value looks correctly applied, and neither the UI nor the transcript says
  // so. Both backends are seeded, since the preset writes the pair and the probe
  // may move the station between them afterwards.
  await configureRepos(page);
  await page.goto('/');
  await seedSettings(page, { webgpuEncoderQuant: 'fp32', wasmEncoderQuant: 'fp32' });
  await page.reload();
  await expect.poll(() => readSetting(page, 'webgpuEncoderQuant'), { timeout: 15 * 1000 })
    .toBe('fp32');

  await page.goto('/?mode=med');
  await openSidebar(page);
  await expect.poll(() => readSetting(page, 'webgpuEncoderQuant'), { timeout: 15 * 1000 })
    .toBe('fp16');
  await expect.poll(() => readSetting(page, 'wasmEncoderQuant'), { timeout: 15 * 1000 })
    .toBe('int8');
});

test('the sidebar button applies the same preset with no link involved', async ({ page }) => {
  await configureRepos(page);
  await page.goto('/');
  await openSidebar(page);
  // It sits above the collapsible groups, so it is reachable without expanding
  // anything: that placement is part of the contract (the preset spans four
  // different groups, so it belongs in none of them).
  await expect(medModeButton(page)).toBeVisible();
  await expect(medModeButton(page)).toHaveText('Mode Dictée Médical');
  await medModeButton(page).click();
  await expectMedModeApplied(page);
});

test('?mode=med measures the machine even when a backend was once picked by hand', async ({ page }) => {
  // The regression this pins, reported from a deployed station: the link
  // applied every OTHER preset value (the 30 s window was visibly there) while
  // the backend stayed on WASM and no measurement ran, yet the sidebar button
  // measured every time. The cause was the med-mode path reusing
  // shouldAutoProbe's `userPickedBackend` refusal, which is right for an
  // ordinary page load (an unrequested measurement must not overrule a
  // deliberate choice) and wrong here: `?mode=med` IS the request, and it
  // already overwrites the model, the window, the display, the language and
  // both precisions, every one of which the visitor may equally have set by
  // hand. Since backendUserPicked persists, it was sticky forever after: any
  // machine anyone had ever touched the radios on silently lost the mode's
  // headline promise.
  await configureRepos(page);
  // A machine that HAS a GPU the app would actually use, so the probe is a
  // decision worth making. With shader-f16 the GPU default is fp16 (without it,
  // int8 on the GPU, see gpuDefaultEncoderQuant); either way the real repos
  // host it, so the measurement is worth running.
  // The adapter enumerates but cannot build a device, which is fine: this test
  // is about the measurement RUNNING, not about which backend wins (headless
  // Chromium has no GPU, so the honest verdict is always WASM).
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: {
        requestAdapter: async () => ({
          features: new Set(['shader-f16']), limits: {},
          info: { vendor: 'test', architecture: 'stub', device: '' },
        }),
        getPreferredCanvasFormat: () => 'bgra8unorm',
      },
    });
  });
  const probeLogs = [];
  page.on('console', (m) => { const t = m.text(); if (t.includes('[Probe]')) probeLogs.push(t); });

  // Boot once to create the settings DB, then record a hand-picked backend
  // exactly as the radios would.
  await page.goto('/');
  await seedSettings(page, { backend: 'wasm', backendUserPicked: true });

  await page.goto('/?mode=med');
  await expect.poll(() => probeLogs.length, {
    timeout: 60 * 1000,
    message: 'the medical-mode link never measured this machine',
  }).toBeGreaterThan(0);
});

test('a GPU the app would never use unasked is not measured at all', async ({ page }) => {
  // The other side of the gate, and the reason it exists. The app puts a
  // visitor on a graphics card unasked only at its GPU default: fp16 with
  // shader-f16, int8 without it (owner rule 2026-10-22). fp32 nearly triples
  // the download and w4a8 is the weakest encoder on long audio, so both are
  // hand picks. An adapter with no `shader-f16`, on a deployment that mirrored
  // no int8 encoder, therefore has nothing the app may run on it, and whatever
  // the measurement said the load would end up on the processor. Measuring it
  // would spend two timed runs to prove a card is faster and then not use it,
  // which is worse than not measuring: it is the kind of result that later
  // reads as a bug ("it said my GPU won").
  await configureRepos(page);
  // Both repos answer with the same listing: fp32 shards and w4a8, no int8
  // encoder. The preset only touches settings, so no weights are needed.
  await routeSyntheticLocalMirror(page, [
    'vocab.txt',
    'int8/decoder_joint-model.int8.onnx',
    'w4a8/encoder-model.w4a8.onnx',
    'fp32/encoder-model.onnx',
    'fp32/encoder-model.onnx.data.000',
    'fp32/encoder-model.onnx.data.001',
  ]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', {
      configurable: true,
      value: {
        requestAdapter: async () => ({
          features: new Set(), limits: {},
          info: { vendor: 'test', architecture: 'stub', device: '' },
        }),
        getPreferredCanvasFormat: () => 'bgra8unorm',
      },
    });
  });
  const probeLogs = [];
  page.on('console', (m) => { const t = m.text(); if (t.includes('[Probe]')) probeLogs.push(t); });

  await page.goto('/?mode=med');
  // The preset still lands in full: not measuring is not a failure mode, it is
  // the answer. Asserting the preset applied is what keeps this from passing
  // because med mode broke outright.
  await openSidebar(page);
  await expectMedModeApplied(page);
  expect(probeLogs, 'a GPU with no usable precision must not be measured').toEqual([]);
});
