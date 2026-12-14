// Playwright config for the tier-3 full-transcription E2E.
//
// Boots the local static server (serve.mjs) which serves the built UI plus the
// model weights at /models with the cross-origin-isolation headers ORT needs.
// The single happy-path spec loads the WASM int8 model in a real headless
// Chromium and transcribes a short fixture clip end to end, so the timeouts are
// generous (model load + decode is the slow part). This tier does not run in
// CI's fast job; the pre-push hook offers it as an up-front opt-in.
//
// Built with Claude Code.

import { defineConfig, devices } from '@playwright/test';
import { holdRunLockForThisRun } from './run-lock.mjs';

const PORT = 4178;

// Refuse a second concurrent run in this checkout: it would wipe this run's
// test-results/ (see run-lock.mjs). Must happen here, at config load, because
// Playwright deletes the output dir before globalSetup or the webServer start.
holdRunLockForThisRun(new URL('./.cache/e2e-run.lock', import.meta.url).pathname);

export default defineConfig({
  testDir: '.',
  // Whole-test budget: model download/init + inference on CPU WASM is slow.
  timeout: 8 * 60 * 1000,
  expect: { timeout: 6 * 60 * 1000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? 'list' : 'line',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    headless: true,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'node test/e2e/serve.mjs',
    cwd: new URL('../..', import.meta.url).pathname,
    env: { PORT: String(PORT) },
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 60 * 1000,
  },
});
