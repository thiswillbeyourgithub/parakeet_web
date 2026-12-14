// Notice when the page on screen is an older build than the server's.
//
// A tab left open for days (or restored by the browser from memory) keeps
// running the build it was loaded with, while the server has moved on. This
// module asks the server which version it serves (/version.json, emitted by
// vite.config.js from app/package.json, fetched past every cache) on load,
// when the tab becomes visible again, when the page is restored from the
// back/forward cache and when the connection comes back, and calls onStale
// with the server's version when it differs from the one this page runs.
//
// It never reloads by itself: a recording or a transcription may be running,
// and a reload would lose it. App.jsx shows a banner with a Reload button.
// Nothing is reported while the guided tour runs (window.__TOUR_ACTIVE__).
//
// Same idea as WebSend's js/update-check.js and neurarium's (this is the
// ES-module form for the Preact app). Written with the help of Claude Code.

export const VERSION_URL = '/version.json';
export const MIN_INTERVAL_MS = 30000;

/** The version a /version.json body declares, or null. */
export function parseServedVersion(text) {
  try {
    const v = JSON.parse(text);
    return v && typeof v.version === 'string' && v.version ? v.version : null;
  } catch {
    return null;
  }
}

/** Whether a page running `local` is stale against the server's `remote`. */
export function isStale(local, remote) {
  return Boolean(local && remote && local !== remote);
}

/**
 * Start watching. Returns a stop() function (for effects / tests).
 * `win` and `fetchImpl` are injectable so the logic runs under node --test.
 */
export function startUpdateCheck({ local, onStale, win = globalThis.window, fetchImpl = globalThis.fetch, now = Date.now }) {
  let last = -Infinity;
  let reported = false;

  async function check(force) {
    const t = now();
    if (reported || !local || (!force && t - last < MIN_INTERVAL_MS)) return;
    last = t;
    let remote;
    try {
      const res = await fetchImpl(VERSION_URL, { cache: 'no-store' });
      if (!res.ok) return;
      remote = parseServedVersion(await res.text());
    } catch {
      return; // offline or blocked: nothing to say
    }
    if (!isStale(local, remote) || win.__TOUR_ACTIVE__) return;
    reported = true;
    onStale(remote);
  }

  const doc = win.document;
  const onVisible = () => { if (doc.visibilityState === 'visible') check(false); };
  const onPageShow = (e) => { if (e.persisted) check(true); };
  const onOnline = () => check(true);
  doc.addEventListener('visibilitychange', onVisible);
  win.addEventListener('pageshow', onPageShow);
  win.addEventListener('online', onOnline);
  check(true);

  return () => {
    doc.removeEventListener('visibilitychange', onVisible);
    win.removeEventListener('pageshow', onPageShow);
    win.removeEventListener('online', onOnline);
  };
}
