// Many e2e specs and scripts/benchmark-throughput.mjs open the settings
// drawer with page.locator('.settings-toggle').click(). Playwright locators
// are strict, so a second element carrying that class (the day/night button
// once did) breaks all of them at once. Keep the class unique to the ☰ button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../../app/ui/src/App.jsx', import.meta.url), 'utf8');

test('only one element carries the settings-toggle class', () => {
  const hits = app.match(/className="[^"]*\bsettings-toggle\b[^"]*"/g) || [];
  assert.equal(hits.length, 1, `found: ${hits.join(', ')}`);
});
