// One Playwright run per checkout at a time.
//
// Every `playwright test` starts by deleting the output dir (`test-results/`)
// and then writes its traces and artifacts into per-worker dirs
// (`.playwright-artifacts-<workerIndex>`) whose names collide between runs.
// So a second run started in the same checkout (another terminal, an agent,
// the pre-push hook) wipes the first run's files mid-test, and the first run
// then fails on `ENOENT ... .trace` / `.playwright-artifacts-N/<hash>.zip`
// for tests that themselves passed.
//
// The lock has to be taken when the CONFIG is loaded: Playwright removes the
// output dir before it runs globalSetup or boots the webServer, so a lock
// taken there would come after the damage. The config is also loaded by the
// worker (and loader) processes the runner forks; they inherit HELD_ENV from
// the runner, which is how they know the lock is already theirs.
//
// Built with Claude Code.

import fs from 'node:fs';
import path from 'node:path';

export const HELD_ENV = 'PARAKEET_E2E_RUN_LOCK_PID';

// Whether `pid` is a live process that can be holding the lock. A pid the OS
// recycled for some unrelated program after a crash (SIGKILL leaves the file
// behind) does not count: on Linux its command line is checked too.
export function isLockHolderAlive(pid) {
  try {
    process.kill(pid, 0);
  } catch (e) {
    if (e.code !== 'EPERM') return false;
  }
  try {
    return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes('playwright');
  } catch {
    return true; // no /proc (macOS): trust the liveness check alone
  }
}

// Take the lock at `lockPath` for `pid`, or throw if a live run holds it.
// A stale lock (dead holder) is taken over. Returns a release function that
// removes the file only if it is still ours.
export function acquireRunLock(lockPath, { pid = process.pid, isAlive = isLockHolderAlive } = {}) {
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  const release = () => {
    try {
      if (fs.readFileSync(lockPath, 'utf8').trim() === String(pid)) fs.unlinkSync(lockPath);
    } catch { /* already gone */ }
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      fs.writeFileSync(lockPath, String(pid), { flag: 'wx' });
      return release;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
    let holder;
    try {
      holder = Number.parseInt(fs.readFileSync(lockPath, 'utf8').trim(), 10);
    } catch (e) {
      if (e.code === 'ENOENT') continue; // released between our write and read
      throw e;
    }
    if (holder === pid) return release;
    if (Number.isInteger(holder) && holder > 0 && isAlive(holder)) {
      throw new Error(
        `Another Playwright run (pid ${holder}) is already using this checkout. `
        + 'Running a second one would delete its test-results/ mid-run (ENOENT on '
        + `traces and artifacts). Wait for it to finish, or stop it. Lock: ${lockPath}`,
      );
    }
    fs.rmSync(lockPath, { force: true }); // stale: its holder is gone
  }
  throw new Error(`Could not take the e2e run lock at ${lockPath}`);
}

// The config's entry point: take the lock once, in the runner process, and
// mark the environment so every process it forks skips this.
export function holdRunLockForThisRun(lockPath, env = process.env) {
  if (env[HELD_ENV]) return;
  const release = acquireRunLock(lockPath);
  env[HELD_ENV] = String(process.pid);
  process.on('exit', release);
}
