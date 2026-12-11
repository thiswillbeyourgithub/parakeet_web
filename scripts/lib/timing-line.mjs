// App.jsx's two end-of-run timing lines, so every harness reports the app's
// OWN measurement instead of timing the page from outside. Returns
// { totalTime } or { stageSplit } for a matching console line, else null.
//
// Kept in its own dependency-free module (re-exported by browser-app.mjs) so the
// tier-1 unit test can import it without @playwright/test, which CI's unit job
// does not install.
//
// Built with Claude Code.
export function parseTimingLine(txt) {
  const tt = /\[Transcribe\] Total time for entire audio: ([^(]+\(proc_t\/dur_t [\d.]+\))/.exec(txt);
  if (tt) return { totalTime: tt[1].trim() };
  const st = /\[Transcribe\] Stage split: (encode [\d.]+s, decode [\d.]+s \| pipeline overlap ceiling ~[\d.]+s.*)/.exec(txt);
  if (st) return { stageSplit: st[1] };
  return null;
}
