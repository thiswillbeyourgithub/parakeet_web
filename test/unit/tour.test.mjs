// Unit tests for the guided tour's ParakeetWeb side (app/ui/src/lib/tourSteps.js).
//
// The anchor test is the fast guard against a renamed attribute or class
// silently dropping a step (the engine skips steps whose target is missing,
// so nothing would fail at runtime): every selector a step targets must be
// present in the JSX that renders it. The full walk with real clicks is
// test/e2e/guided-tour.spec.js. The engine itself (lib/tour.js) is a verbatim
// copy of WebSend's, whose unit tests cover it.
//
// Written with Claude Code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STEPS, LABEL_KEYS, tourRequest } from '../../app/ui/src/lib/tourSteps.js';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../../app/ui/src');
const read = (f) => readFileSync(resolve(SRC, f), 'utf8');
const JSX = read('App.jsx') + read('components/settings/SettingsSidebar.jsx');

/** The JSX snippet a selector needs: [data-x="y"] -> data-x="y", [data-x] -> data-x, .cls -> className="...cls". */
function anchorPattern(sel) {
  let m = sel.match(/^\[([\w-]+)="([\w-]+)"\]$/);
  if (m) return new RegExp(`${m[1]}="${m[2]}"`);
  m = sel.match(/^\[([\w-]+)\]$/);
  if (m) return new RegExp(`\\s${m[1]}[\\s>]`);
  m = sel.match(/^\.([\w-]+)$/);
  if (m) return new RegExp(`className="(?:[^"]* )?${m[1]}(?: [^"]*)?"`);
  throw new Error(`unsupported selector in a tour step: ${sel}`);
}

test('every tour step targets an element App.jsx (or the settings drawer) renders', () => {
  assert.ok(STEPS.length > 0);
  for (const step of STEPS) {
    assert.ok(step.id && step.key, `step without id or key: ${JSON.stringify(step)}`);
    if (step.target) assert.match(JSX, anchorPattern(step.target), `${step.id}: "${step.target}" is rendered nowhere`);
  }
  // Used by the steps' before/after to drive the drawer.
  assert.match(JSX, anchorPattern('.settings-sidebar-close'));
});

test('every tour string has an English and a French translation', () => {
  const i18n = read('i18n.jsx');
  const keys = [...STEPS.map((s) => s.key), ...Object.values(LABEL_KEYS), 'tourTitle', 'tourReplay'];
  for (const k of keys) {
    const n = i18n.split(`\n    ${k}: `).length - 1;
    assert.equal(n, 2, `${k}: expected 2 translations (en, fr), found ${n}`);
  }
});

test('auto-start: once on a first visit, never under automation, always with ?tour=1', () => {
  assert.equal(tourRequest({ search: '', seen: null, webdriver: false }), 'first-visit');
  assert.equal(tourRequest({ search: '', seen: '1', webdriver: false }), null, 'seen: not again');
  assert.equal(tourRequest({ search: '', seen: null, webdriver: true }), null, 'headless scripts and e2e specs');
  assert.equal(tourRequest({ search: '?model=x&tour=1', seen: '1', webdriver: true }), 'replay');
  assert.equal(tourRequest({ search: '?tour=0', seen: null, webdriver: false }), 'first-visit');
});
