import assert from 'node:assert/strict';
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import net from 'node:net';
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

interface RawResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

/**
 * Send a raw HTTP/1.1 request over a TCP socket so the request line can carry an
 * absolute-form request target (`POST http://host/api/chat HTTP/1.1`), which
 * `fetch` cannot produce for an origin server. Connection: close lets the body
 * be read to EOF without chunked decoding.
 */
function rawHttpRequest(port: number, requestLine: string, body = ''): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host: '127.0.0.1', port }, () => {
      socket.write(
        [
          requestLine,
          `Host: 127.0.0.1:${port}`,
          'Content-Type: application/json',
          `Content-Length: ${Buffer.byteLength(body)}`,
          'Connection: close',
          '',
          body,
        ].join('\r\n'),
      );
    });
    let raw = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      raw += chunk;
    });
    socket.on('error', reject);
    socket.on('end', () => {
      const headerEnd = raw.indexOf('\r\n\r\n');
      if (headerEnd < 0) {
        reject(new Error(`malformed HTTP response: ${raw.slice(0, 200)}`));
        return;
      }
      const lines = raw.slice(0, headerEnd).split('\r\n');
      const status = Number(lines[0].split(' ')[1] ?? '0');
      const headers: Record<string, string> = {};
      for (const line of lines.slice(1)) {
        const colon = line.indexOf(':');
        if (colon > 0) headers[line.slice(0, colon).trim().toLowerCase()] = line.slice(colon + 1).trim();
      }
      resolve({ status, headers, body: raw.slice(headerEnd + 4) });
    });
  });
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

test(
  'H16: absolute-form request targets are charged the LLM tier and reach the chat handler',
  { timeout: 90_000 },
  async () => {
    const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: '0', HOST: '127.0.0.1', DISABLE_HMR: 'true' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    try {
      const port = await waitForPort(child);
      // Spend-free: `{}` is rejected by the `/api/chat` handler with 400 before any
      // provider-config check or provider call; never send a non-empty `message`.
      for (const target of [
        `http://127.0.0.1:${port}/api/chat`,
        `HTTP://127.0.0.1:${port}/API/CHAT/?x=1`,
      ]) {
        const res = await rawHttpRequest(port, `POST ${target} HTTP/1.1`, '{}');
        assert.equal(res.headers['ratelimit-limit'], '12', `RateLimit-Limit for POST ${target}`);
        assert.equal(res.status, 400, `status for POST ${target}: ${res.body.slice(0, 200)}`);
        assert.deepEqual(JSON.parse(res.body), { error: 'Message text is required.' });
      }
      // Absolute-form general routes stay on the general bucket.
      for (const target of [
        `http://127.0.0.1:${port}/api/docs`,
        `http://127.0.0.1:${port}/api/llm-config`,
      ]) {
        const res = await rawHttpRequest(port, `GET ${target} HTTP/1.1`);
        assert.equal(res.headers['ratelimit-limit'], '60', `RateLimit-Limit for GET ${target}`);
        assert.equal(res.status, 200, `status for GET ${target}`);
      }
    } finally {
      await stopServer(child);
    }
  },
);

test(
  'Android shell CORS: Capacitor WebView origins get a preflight and ACAO, other origins do not',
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

      // Preflight from the packaged WebView origin (https://localhost).
      const preflight = await fetch(`${base}/api/docs`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://localhost', 'Access-Control-Request-Method': 'GET' },
      });
      assert.equal(preflight.status, 204, 'the shell preflight is answered with 204');
      assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://localhost');
      assert.equal(preflight.headers.get('access-control-allow-methods'), 'GET,POST,OPTIONS');
      assert.equal(preflight.headers.get('access-control-allow-headers'), 'Content-Type');
      assert.equal(preflight.headers.get('vary'), 'Origin');

      const shellGet = await fetch(`${base}/api/docs`, {
        headers: { Origin: 'capacitor://localhost' },
      });
      assert.equal(shellGet.status, 200);
      assert.equal(shellGet.headers.get('access-control-allow-origin'), 'capacitor://localhost');

      // Any other origin gets no CORS grant and no preflight approval.
      const stranger = await fetch(`${base}/api/docs`, {
        headers: { Origin: 'https://evil.example' },
      });
      assert.equal(stranger.headers.get('access-control-allow-origin'), null);
      const strangerPreflight = await fetch(`${base}/api/docs`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'GET' },
      });
      assert.equal(strangerPreflight.headers.get('access-control-allow-origin'), null);

      // Same-origin browser callers are unchanged (they send no Origin here).
      const plain = await fetch(`${base}/api/docs`);
      assert.equal(plain.status, 200);
      assert.equal(plain.headers.get('access-control-allow-origin'), null);
    } finally {
      await stopServer(child);
    }
  },
);
