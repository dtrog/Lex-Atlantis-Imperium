import assert from 'node:assert/strict';
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import test from 'node:test';

/**
 * H12 (SV-F1): boot the real server on an ephemeral loopback port and assert the
 * live `RateLimit-Limit` header per alias. Spend-free by construction: the GET
 * matrix never enters a POST handler, and the two POST proofs send an empty
 * object body that the `/api/chat` handler rejects with 400 before any
 * provider-config check or provider call. No non-empty `message` is ever sent.
 */

const BOOT_DEADLINE_MS = 45_000;
const EXIT_WAIT_MS = 5_000;

type ServerChild = ChildProcessByStdio<null, Readable, Readable>;

function waitForPort(child: ServerChild): Promise<number> {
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
    const tail = () => {
      const lines = `${stdout}\n${stderr}`.trim().split('\n');
      return lines.slice(-20).join('\n');
    };
    const onStdout = (chunk: Buffer) => {
      stdout += chunk.toString('utf8');
      const match = stdout.match(/server running on http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) finish(() => resolve(Number(match[1])));
    };
    const onStderr = (chunk: Buffer) => {
      stderr += chunk.toString('utf8');
    };
    const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
      finish(() =>
        reject(new Error(`server exited before listening (code=${code}, signal=${signal})\n${tail()}`)),
      );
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
  const graceful = await Promise.race([
    exited.then(() => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), EXIT_WAIT_MS)),
  ]);
  if (!graceful) {
    child.kill('SIGKILL');
    await exited;
  }
}

test(
  'H12: the real server charges every alias to the LLM tier',
  { timeout: 90_000 },
  async () => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DISABLE_HMR: 'true' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    try {
      const port = await waitForPort(child);
      const base = `http://127.0.0.1:${port}`;

      // Tier-header matrix: GET only, so no POST handler (and no provider) is reached.
      // 8 LLM-bucket takes, 4 general-bucket takes — both far below their limits.
      const matrix: Array<{ path: string; limit: string; status: number }> = [
        { path: '/api/chat', limit: '12', status: 404 },
        { path: '/API/CHAT', limit: '12', status: 404 },
        { path: '/api/chat/', limit: '12', status: 404 },
        { path: '/api/chat?x=1', limit: '12', status: 404 },
        { path: '/API/CHAT/?x=1', limit: '12', status: 404 },
        { path: '/api//chat', limit: '12', status: 404 },
        { path: '/Api/Audience/', limit: '12', status: 404 },
        { path: '/api/geopolitics-news/AUTO/', limit: '12', status: 404 },
        { path: '/api/docs', limit: '60', status: 200 },
        { path: '/API/DOCS', limit: '60', status: 200 },
        { path: '/api/llm-config', limit: '60', status: 200 },
        { path: '/API/LLM-CONFIG/', limit: '60', status: 200 },
      ];
      for (const row of matrix) {
        const res = await fetch(`${base}${row.path}`);
        const body = await res.text();
        assert.equal(res.headers.get('ratelimit-limit'), row.limit, `RateLimit-Limit for ${row.path}`);
        assert.equal(res.status, row.status, `status for ${row.path}: ${body.slice(0, 200)}`);
      }

      // Spend-free handler-reach proof: `{}` has no `message`, so the chat handler
      // returns 400 before the provider-config check and before any provider call.
      for (const path of ['/API/CHAT', '/api/chat/']) {
        const res = await fetch(`${base}${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        });
        const body = await res.json();
        assert.equal(res.headers.get('ratelimit-limit'), '12', `RateLimit-Limit for POST ${path}`);
        assert.equal(res.status, 400, `status for POST ${path}`);
        assert.deepEqual(body, { error: 'Message text is required.' });
      }
    } finally {
      await stopServer(child);
    }
  },
);
