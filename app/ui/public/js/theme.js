/*
 * Day / night theme for the main page (index.html).
 *
 * App.css holds the day tokens in `:root` and the night ones as `--d-*`,
 * remapped under `:root[data-theme="dark"]` (and under the OS dark preference
 * when no explicit choice was made). This script only decides which theme
 * applies and wires the sun / moon button that App.jsx puts next to the
 * settings button.
 *
 * Decision: the visitor's last click (stored in localStorage) wins; with no
 * stored choice the system preference (prefers-color-scheme) is followed.
 * Same behaviour as psymap and WebSend (this file is a copy of psymap's
 * web/theme.js with a different storage key and token name, plus a second
 * theme-color sync once the stylesheet is in, see below).
 *
 * It is a classic (non-module) script loaded synchronously in <head>, so the
 * attribute is set before the first paint: a module would run after it and
 * the page would flash in the wrong theme.
 */
(function () {
  var KEY = "parakeet.theme";
  var root = document.documentElement;

  function stored() {
    // Storage can be disabled (private mode, strict settings): no choice.
    try {
      var v = localStorage.getItem(KEY);
      return v === "dark" || v === "light" ? v : null;
    } catch (e) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  // <meta name="theme-color"> colors the browser bar, and the status bar of
  // the installed app. It follows the page background (--bg-page in App.css)
  // rather than a second copy of the colour written here. Vite inserts the
  // stylesheet after this script, so on the very first run the token may not
  // be computed yet: syncMeta() runs again on DOMContentLoaded, when it is.
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function syncMeta() {
    var bg = getComputedStyle(root).getPropertyValue("--bg-page").trim();
    if (themeMeta && bg) themeMeta.setAttribute("content", bg);
  }

  function apply(theme) {
    root.setAttribute("data-theme", theme);
    syncMeta();
  }

  apply(stored() || systemTheme());
  document.addEventListener("DOMContentLoaded", syncMeta);

  // Follow live system changes (automatic night mode) until the visitor
  // makes an explicit choice.
  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (!stored()) apply(systemTheme());
    });
  }

  // Any element with data-theme-toggle flips the theme (the button is
  // rendered by Preact, which does not exist yet when this script runs).
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("[data-theme-toggle]")) return;
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(KEY, next);
    } catch (err) {
      // Best effort: the choice still holds until the page is reloaded.
    }
    apply(next);
  });
})();
