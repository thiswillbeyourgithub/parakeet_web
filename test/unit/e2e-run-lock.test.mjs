// Tier-1 unit test for test/e2e/run-lock.mjs, the lock that keeps a second
// Playwright run in the same checkout from wiping the first run's
// test-results/ mid-run (which failed passing tests on `ENOENT ... .trace`).
// What it pins: a live holder refuses the second run with a message naming
// it, a dead holder's lock is taken over, a release never removes somebody
// else's lock, and the processes a run forks (marked through the env) never
// try to take the lock again.
// Built with Claude Code.

import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { acquireRunLock, holdRunLockForThisRun, isLockHolderAlive, HELD_ENV } from '../../test/e2e/run-lock.mjs';

let dir;
let lockPath;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'e2e-run-lock-'));
  lockPath = join(dir, 'nested', 'e2e-run.lock');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const alive = () => true;
const dead = () => false;

describe('acquireRunLock', () => {
  test('takes a free lock (creating its dir) and releases it', () => {
    const release = acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    assert.equal(readFileSync(lockPath, 'utf8'), '111');
    release();
    assert.equal(existsSync(lockPath), false);
  });

  test('refuses a second run while the holder is alive, naming it', () => {
    acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    assert.throws(
      () => acquireRunLock(lockPath, { pid: 222, isAlive: alive }),
      (e) => /pid 111/.test(e.message) && /test-results/.test(e.message),
    );
    assert.equal(readFileSync(lockPath, 'utf8'), '111', 'the holder keeps its lock');
  });

  test('takes over the lock of a dead holder (a killed run leaves the file)', () => {
    acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    acquireRunLock(lockPath, { pid: 222, isAlive: (pid) => pid !== 111 });
    assert.equal(readFileSync(lockPath, 'utf8'), '222');
  });

  test('treats an unreadable pid as stale', () => {
    acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    writeFileSync(lockPath, 'garbage');
    acquireRunLock(lockPath, { pid: 222, isAlive: alive });
    assert.equal(readFileSync(lockPath, 'utf8'), '222');
  });

  test('a release never removes a lock that is no longer ours', () => {
    const releaseOld = acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    acquireRunLock(lockPath, { pid: 222, isAlive: dead });
    releaseOld();
    assert.equal(readFileSync(lockPath, 'utf8'), '222');
  });

  test('the same process taking it again is not a conflict', () => {
    acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    const release = acquireRunLock(lockPath, { pid: 111, isAlive: alive });
    release();
    assert.equal(existsSync(lockPath), false);
  });
});

describe('holdRunLockForThisRun', () => {
  test('a forked worker/loader (env already marked) leaves the lock alone', () => {
    const env = { [HELD_ENV]: '111' };
    holdRunLockForThisRun(lockPath, env);
    assert.equal(existsSync(lockPath), false);
  });

  test('the runner takes the lock and marks the env its forks inherit', () => {
    const env = {};
    holdRunLockForThisRun(lockPath, env);
    assert.equal(env[HELD_ENV], String(process.pid));
    assert.equal(readFileSync(lockPath, 'utf8'), String(process.pid));
  });
});

describe('isLockHolderAlive', () => {
  const runChild = (args) => spawn(process.execPath, ['-e', 'setTimeout(() => {}, 30000)', ...args], { stdio: 'ignore' });

  test('a pid that has exited is not alive', async () => {
    const child = runChild([]);
    const pid = child.pid;
    await new Promise((resolve) => { child.on('exit', resolve); child.kill(); });
    assert.equal(isLockHolderAlive(pid), false);
  });

  test('a live Playwright process is alive', async (t) => {
    const child = runChild(['playwright', 'test']);
    t.after(() => child.kill());
    await new Promise((resolve) => child.on('spawn', resolve));
    assert.equal(isLockHolderAlive(child.pid), true);
  });

  test('on Linux, a recycled pid running something else is not a holder', { skip: !existsSync('/proc/self/cmdline') }, async (t) => {
    const child = runChild(['unrelated']);
    t.after(() => child.kill());
    await new Promise((resolve) => child.on('spawn', resolve));
    assert.equal(isLockHolderAlive(child.pid), false);
  });
});
