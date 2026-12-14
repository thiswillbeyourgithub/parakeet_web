// Guarded umami event tracking.
//
// trackEvent(name, data) forwards to umami only when main.jsx injected the
// tracker (VITE_ANALYTICS_URL + VITE_ANALYTICS_WEBSITE_ID set), so a
// self-hosted instance without analytics sends nothing. Errors are
// swallowed: metrics never break the app. Clicks are already tracked by
// umami itself through data-umami-event attributes on the buttons; this is
// for outcomes no click describes (a model finished loading, a transcription
// finished).
//
// Payloads stay coarse on purpose: backend, precision, a duration bucket.
// Never file names, transcript text or exact timings.
//
// Same contract as window.trackEvent in WebSend / neurarium (also exposed on
// window here, for the guided tour and the console). Written with the help
// of Claude Code.

export function trackEvent(name, data) {
  try {
    const umami = globalThis.window?.umami;
    if (umami && typeof umami.track === 'function') umami.track(name, data);
  } catch {
    // best effort
  }
}

/** Coarse audio-length label for analytics: never the exact duration. */
export function durationBucket(seconds) {
  if (!(seconds > 0)) return 'unknown';
  if (seconds < 60) return '<1min';
  if (seconds < 600) return '1-10min';
  if (seconds < 3600) return '10-60min';
  return '>1h';
}

if (globalThis.window) globalThis.window.trackEvent = trackEvent;
