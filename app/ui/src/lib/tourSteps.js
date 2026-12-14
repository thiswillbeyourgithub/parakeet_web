/**
 * tourSteps.js: ParakeetWeb's guided tour, played by the generic engine in
 * tour.js (window.Tour, loaded by main.jsx).
 *
 *   - runs once on the first visit (localStorage parakeet.tourSeen), marked
 *     seen when it starts so a reload mid-tour does not loop. App.jsx only
 *     calls maybeAutoStartTour() once settings are loaded and no dialog is
 *     open (e.g. the "what's new" popup), so the two never stack;
 *   - never auto-runs under automation (navigator.webdriver): the e2e specs and
 *     the dev scripts that drive the page headlessly would find its shields
 *     over every button. ?tour=1 still starts it there;
 *   - replayable from the About dialog ("Guided tour") and with ?tour=1.
 *
 * The record and upload buttons only exist once a model load has started, so
 * on a first visit those steps are left out (startTour drops steps whose
 * target is not on the page) and shown on a replay with a model loaded.
 *
 * Every target is checked against App.jsx by test/unit/tour.test.mjs and every
 * step is played with real clicks by test/e2e/guided-tour.spec.js.
 * Written with Claude Code.
 */
import { trackEvent } from './track.js';

export const SEEN_KEY = 'parakeet.tourSeen';

const SETTINGS_BTN = '[data-tour="settings"]';
const SIDEBAR = '.settings-sidebar';

/** Resolve once `sel` is in the DOM (Preact renders after the click handler), or after `ms`. */
function waitFor(sel, ms = 1500) {
  const until = Date.now() + ms;
  return new Promise((resolve) => {
    (function poll() {
      if (document.querySelector(sel) || Date.now() > until) return resolve();
      setTimeout(poll, 30);
    })();
  });
}

const closeSidebar = () => document.querySelector('.settings-sidebar-close')?.click();

/** `key` is the i18n key of the step's text. */
export const STEPS = [
  { id: 'welcome', key: 'tourWelcome' },
  { id: 'load', target: '[data-tour="load-model"]', key: 'tourLoad' },
  { id: 'record', target: '[data-tour="record"]', key: 'tourRecord' },
  { id: 'upload', target: '[data-tour="upload"]', key: 'tourUpload' },
  { id: 'theme', target: '[data-theme-toggle]', key: 'tourTheme' },
  // Hands-on: the reader opens the settings themselves.
  { id: 'settings', target: SETTINGS_BTN, interactive: true, before: closeSidebar, key: 'tourSettings' },
  {
    id: 'sidebar', target: SIDEBAR, key: 'tourSidebar',
    // Reached with Back from the next step, or if the click did not open it.
    before: () => {
      if (!document.querySelector(SIDEBAR)) document.querySelector(SETTINGS_BTN)?.click();
      return waitFor(SIDEBAR);
    },
    after: closeSidebar,
  },
  { id: 'about', target: '[data-tour="about"]', key: 'tourAbout' },
];

export const LABEL_KEYS = { back: 'tourBack', skip: 'tourSkip', next: 'tourNext', done: 'tourDone' };

/** Start the tour now, texts resolved with `t` (the i18n lookup). */
export function startTour(t) {
  if (!globalThis.window?.Tour) return;
  try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
  trackEvent('tour_start');
  const labels = Object.fromEntries(Object.entries(LABEL_KEYS).map(([k, key]) => [k, t(key)]));
  // Drop the steps whose button is not on the page now (record and upload
  // before a model load), so the counter reads 1/6..6/6 instead of jumping.
  // Steps with before() bring their target up themselves (the drawer).
  const steps = STEPS.filter((s) => !s.target || s.before || document.querySelector(s.target));
  window.Tour.start(steps.map((s) => ({ ...s, text: () => t(s.key) })), {
    labels,
    onEnd: (reason, step) => trackEvent('tour_end', { reason, step }),
  });
}

/**
 * Why the tour should start on this page load: 'replay' (?tour=1, always),
 * 'first-visit', or null.
 */
export function tourRequest({ search, seen, webdriver }) {
  if (new URLSearchParams(search).get('tour') === '1') return 'replay';
  if (seen || webdriver) return null;
  return 'first-visit';
}

/** Start the tour if this load asks for it; ?tour=1 is dropped from the URL. */
export function maybeAutoStartTour(t) {
  let seen = '1';
  try { seen = localStorage.getItem(SEEN_KEY); } catch { /* private mode: never auto-run */ }
  const why = tourRequest({ search: location.search, seen, webdriver: !!navigator.webdriver });
  if (!why) return;
  if (why === 'replay') {
    const url = new URL(location.href);
    url.searchParams.delete('tour');
    try { history.replaceState(null, '', url.toString()); } catch { /* exotic sandboxes */ }
  }
  startTour(t);
}
