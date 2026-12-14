// Tier-3 E2E: the guided tour (lib/tour.js engine, lib/tourSteps.js steps).
//
// Plays the tour with real mouse clicks in both languages, in a fresh profile:
//   1. it starts by itself on a first visit (navigator.webdriver is faked to
//      false: the app never auto-starts it under automation, which is what
//      keeps it out of every other spec);
//   2. every step with a visible target is reached, in order (Next, or the
//      highlighted button itself for the hands-on settings step); before a
//      model is loaded the record and upload buttons do not exist yet, so
//      those two steps are skipped;
//   3. the end state is clean (no tour node, __TOUR_ACTIVE__ false, no
//      body.touring, settings drawer closed) and a reload does not restart it;
//   4. ?tour=1 replays it (and leaves the URL), Esc ends it cleanly, the About
//      dialog's "Replay" starts it and Skip ends it cleanly;
//   5. no uncaught page error.
// Run after any UI change (see CLAUDE.md). TOUR_SHOTS=<dir> saves one
// screenshot per step. No model weights needed.
//
// Written with Claude Code.

import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { STEPS } from '../../app/ui/src/lib/tourSteps.js';

const SHOTS = process.env.TOUR_SHOTS;
const NEEDS_MODEL = new Set(['record', 'upload']);
const FIRST_VISIT = STEPS.filter((s) => !NEEDS_MODEL.has(s.id)).map((s) => s.id);
const TARGET = Object.fromEntries(STEPS.map((s) => [s.id, s.target]));

const state = (page) => page.evaluate(() => (window.Tour ? window.Tour.state() : null));
const clean = (page) => page.evaluate(() => ({
  nodes: document.querySelectorAll('.tour-ring, .tour-shield, .tour-bubble').length,
  active: !!window.__TOUR_ACTIVE__,
  touring: document.body.classList.contains('touring'),
  drawer: !!document.querySelector('.settings-sidebar'),
}));
const CLEAN = { nodes: 0, active: false, touring: false, drawer: false };

/** Wait for a settled step (not inside before()); return its state. */
async function settled(page) {
  await expect.poll(async () => { const s = await state(page); return !!s && !s.waiting; }, { timeout: 15_000 }).toBe(true);
  return state(page);
}

/** Play the running tour to its end with real clicks; return the step ids reached. */
async function walk(page, tag) {
  const reached = [];
  let st = await settled(page);
  while (st) {
    reached.push(st.id);
    if (SHOTS) {
      await page.waitForTimeout(900); // let the ring follow a scroll or the drawer
      await page.screenshot({ path: join(SHOTS, `${tag}_${String(st.index + 1).padStart(2, '0')}_${st.id}.png`) });
    }
    const prev = st.index;
    if (st.interactive) {
      await expect(page.locator('.tour-next')).toBeDisabled();
      await page.click(TARGET[st.id]); // real mouse, through the shield's hole
    } else {
      await page.click('.tour-next');
    }
    await expect.poll(async () => { const s = await state(page); return !s || (s.index !== prev && !s.waiting); }).toBe(true);
    st = await state(page);
  }
  return reached;
}

for (const [locale, next] of [['en-US', 'Next'], ['fr-FR', 'Suivant']]) {
  test(`guided tour (${locale}): first visit, replays, clean exits`, async ({ browser }) => {
    if (SHOTS) mkdirSync(SHOTS, { recursive: true });
    const ctx = await browser.newContext({ locale, viewport: { width: 420, height: 860 } });
    // /config.js is written at deploy time; the e2e server answers it with
    // index.html, a SyntaxError that would drown the error check below.
    await ctx.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    // Automation: no auto-start, so the other specs never meet the tour.
    await page.goto('/');
    await page.locator('[data-tour="load-model"]').waitFor();
    await page.waitForTimeout(1000);
    expect(await state(page)).toBeNull();

    // A real first visit.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await settled(page);
    await expect(page.locator('.tour-next')).toHaveText(next);
    expect(await walk(page, locale)).toEqual(FIRST_VISIT);
    expect(await clean(page)).toEqual(CLEAN);

    await page.reload();
    await page.locator('[data-tour="load-model"]').waitFor();
    await page.waitForTimeout(1000);
    expect(await state(page), 'seen: no second auto-start').toBeNull();

    await page.goto('/?tour=1');
    await settled(page);
    expect(page.url()).not.toContain('tour=');
    await page.keyboard.press('Escape');
    expect(await clean(page)).toEqual(CLEAN);

    await page.locator('[data-tour="about"]').click();
    await page.getByTestId('about-tour').click();
    await settled(page);
    await page.click('.tour-skip');
    expect(await clean(page)).toEqual(CLEAN);

    expect(errors).toEqual([]);
    await ctx.close();
  });
}
