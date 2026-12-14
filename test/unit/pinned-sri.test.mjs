// Tier-1 gate on the integrity= hashes written by hand in the source HTML.
//
// postbuild.mjs only adds SRI to Vite's /assets/ files. The small classic
// scripts served from app/ui/public/js/ (eruda-loader.js, theme.js) are
// pinned by hand in index.html / remote-mic.html, so editing one of them
// without updating its hash makes the browser refuse it in production
// (theme.js would then silently stop applying the visitor's choice).
//
// Written with the help of Claude Code.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const UI = resolve(dirname(fileURLToPath(import.meta.url)), '../../app/ui');
const TAG_RE = /<script\b[^>]*\bsrc="(\/js\/[^"]+)"[^>]*\bintegrity="([^"]+)"/g;

for (const page of ['index.html', 'remote-mic.html']) {
  test(`${page}: hand-pinned SRI matches public/js`, () => {
    const html = readFileSync(resolve(UI, page), 'utf-8');
    const tags = [...html.matchAll(TAG_RE)];
    assert.ok(tags.length > 0, `no pinned /js/ script found in ${page}`);
    for (const [, src, integrity] of tags) {
      const bytes = readFileSync(resolve(UI, 'public' + src));
      const actual = 'sha384-' + createHash('sha384').update(bytes).digest('base64');
      assert.equal(integrity, actual, `${page}: ${src} changed, update its integrity= to ${actual}`);
    }
  });
}

test('index.html loads theme.js before any module script', () => {
  const html = readFileSync(resolve(UI, 'index.html'), 'utf-8');
  const head = html.slice(0, html.indexOf('</head>'));
  assert.match(head, /<script src="\/js\/theme\.js"/, 'theme.js must be a classic script in <head>');
});
