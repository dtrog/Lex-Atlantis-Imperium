// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import test from 'node:test';
import { DEFAULT_LISTEN_HOST, resolveListenHost } from './serverHost';

/**
 * W2-AI-LOOPBACK-01 — the server must bind loopback by default and only expose
 * itself when HOST is set explicitly.
 */

const BOOT_DEADLINE_MS = 45_000;
const EXIT_WAIT_MS = 5_000;

type ServerChild = ChildProcessByStdio<null, Readable, Readable>;

function waitForListen(child: ServerChild): Promise<{ host: string; port: number }> {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.stdout.off('data', onStdout);
      child.stderr.off('data', onStderr);
      child.off('exit', onExit);
      fn();
    };
    const tail = () => `${stdout}\n${stderr}`.trim().split('\n').slice(-20).join('\n');
    const onStdout = (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      const match = stdout.match(/server running on http:\/\/([^\s:/]+):(\d+)/);
      if (match) finish(() => resolve({ host: match[1], port: Number(match[2]) }));
    };
    const onStderr = (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    };
    const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
      finish(() => reject(new Error(`server exited before listening (code=${code}, signal=${signal})\n${tail()}`)));
    };
    const timer = setTimeout(() => {
      finish(() => reject(new Error(`server did not print its listen line within ${BOOT_DEADLINE_MS}ms\n${tail()}`)));
    }, BOOT_DEADLINE_MS);
    child.stdout.on('data', onStdout);
    child.stderr.on('data', onStderr);
    child.on('exit', onExit);
  });
}

async function stopServer(child: ServerChild): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise<void>((resolve) => child.once('exit', () => resolve()));
  child.kill('SIGTERM');
  let killTimer: ReturnType<typeof setTimeout> | undefined;
  const graceful = await Promise.race([
    exited.then(() => true),
    new Promise<boolean>((resolve) => {
      killTimer = setTimeout(() => resolve(false), EXIT_WAIT_MS);
    }),
  ]);
  // Clear the escalation timer when the child exits gracefully; otherwise it
  // keeps this test process alive for EXIT_WAIT_MS after the last assertion.
  if (killTimer) clearTimeout(killTimer);
  if (!graceful) {
    child.kill('SIGKILL');
    await exited;
  }
}

// The two resolveListenHost cases are synchronous; the real-server case keeps its
// original 90s watchdog. The aggregate budget covers the 45s boot plus that guard.
const CASES: Array<[caseName: string, run: () => void | Promise<void>, timeoutMs?: number]> = [
  ['resolveListenHost defaults to loopback when HOST is unset or blank', () => {
  assert.equal(DEFAULT_LISTEN_HOST, '127.0.0.1');
  assert.equal(resolveListenHost({}), '127.0.0.1');
  assert.equal(resolveListenHost({ HOST: '' }), '127.0.0.1');
  assert.equal(resolveListenHost({ HOST: '   ' }), '127.0.0.1');
}],
  ['resolveListenHost honors an explicit HOST override (the LAN opt-in)', () => {
  assert.equal(resolveListenHost({ HOST: '0.0.0.0' }), '0.0.0.0');
  assert.equal(resolveListenHost({ HOST: ' 192.168.1.20 ' }), '192.168.1.20');
  assert.equal(resolveListenHost({ HOST: '::1' }), '::1');
}],
  ['the real server binds 127.0.0.1 with no HOST in its environment', async () => {
  const env: NodeJS.ProcessEnv = { ...process.env, PORT: '0', DISABLE_HMR: 'true' };
  delete env.HOST;
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: process.cwd(),
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const { host, port } = await waitForListen(child);
    assert.equal(host, '127.0.0.1', 'unset HOST must bind loopback, not all interfaces');
    assert.ok(port > 0);
  } finally {
    await stopServer(child);
  }
  }, 90000],
];

test('src/game/serverHost.test.ts — 3 cases', { timeout: 120000 }, async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run, timeoutMs] of CASES) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (timeoutMs === undefined) {
        await run();
      } else {
        // The per-case watchdog mirrors the original test(name, { timeout }, fn) guard:
        // the aggregate registration has one outer budget so both server boots are covered.
        await Promise.race([
          run(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error(`case timed out after ${timeoutMs}ms`)), timeoutMs);
          }),
        ]);
      }
    } catch (error) {
      failures.push({ caseName, error });
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'src/game/serverHost.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
