// openIdb must open a DB whose version is ABOVE the one it asks for.
//
// openIdb's own self-heal (a DB that exists without its store) reopens at
// version + 1, so a settings DB can sit at version 2 while App.jsx keeps asking
// for the default 1. IndexedDB rejects a lower requested version with a
// VersionError, and the next boot then read every setting as missing, saw
// `version: null`, and PURGED them all. Caught by the tier-3
// long-audio-chunking spec (2026-12-11): its seeded 20 s chunk window was wiped
// on reload, so the 3 min clip ran at the 60 s default (4 chunks, not ~9).
//
// Built with Claude Code.

import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { fakeIdb, fakeIndexedDB, fakeIdbCreateDb } from '../support/fake-indexeddb.mjs';

globalThis.indexedDB = fakeIndexedDB;
const { openIdb, idbGet, idbPut } = await import('../../app/src/idb.js');

beforeEach(() => fakeIdb.reset());

test('a DB already bumped to version 2 still opens when version 1 is asked for', async () => {
  fakeIdbCreateDb('bumped-db', 2, ['store']);
  const db = await openIdb('bumped-db', 'store');
  assert.equal(db.version, 2);
  await idbPut(db, 'store', 'k', 'v');
  assert.equal(await idbGet(db, 'store', 'k'), 'v');
});

test('a bumped DB that also lost its store is healed, not rejected', async () => {
  fakeIdbCreateDb('bumped-shell', 2, []);
  const db = await openIdb('bumped-shell', 'store');
  assert.equal(db.version, 3);
  assert.ok(db.objectStoreNames.contains('store'));
});

test('a new DB is still created at the requested version', async () => {
  const db = await openIdb('fresh-db', 'store');
  assert.equal(db.version, 1);
  assert.ok(db.objectStoreNames.contains('store'));
});
