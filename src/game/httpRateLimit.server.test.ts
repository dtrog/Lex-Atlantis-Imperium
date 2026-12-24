// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import http from 'node:http';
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

/**
 * Loopback-only OpenAI-compatible stub for the LLM payload-clamp case. Each
 * request pops the next canned assistant message; the real server still runs
 * its own failover, extraction, clamping and response serialization.
 */
async function startStubProvider(
  responses: Array<Record<string, unknown>>
): Promise<{ baseUrl: string; calls: () => number; close: () => Promise<void> }> {
  let calls = 0;
  const queue = [...responses];
  const stub = http.createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      calls += 1;
      const payload = queue.shift() ?? {};
      res.writeHead(200, { 'content-type': 'application/json', connection: 'close' });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
    });
  });
  await new Promise<void>((resolve) => stub.listen(0, '127.0.0.1', resolve));
  const address = stub.address();
  const port = address && typeof address === 'object' ? address.port : 0;
  assert.ok(port > 0, 'stub provider bound to an ephemeral loopback port');
  return {
    baseUrl: `http://127.0.0.1:${port}/v1`,
    calls: () => calls,
    close: () =>
      new Promise<void>((resolve, reject) => {
        stub.close((err) => (err ? reject(err) : resolve()));
        stub.closeAllConnections();
      }),
  };
}

function doctrineProbe(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    clauseCode: '§99.1 Lex Clamp',
    title: 'Probe Doctrine',
    latinPrinciple: 'Modus omnia servat.',
    description: 'Clamp probe doctrine.',
    dinariiCost: 150,
    oppositionDelta: -15,
    regulationDelta: -15,
    dominanceDelta: 9,
    ethicalDebtDelta: 1,
    ...overrides,
  };
}

function missionProbe(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    title: 'Probe Mission',
    targetNationId: 'europa',
    missionType: 'siege',
    markusBriefing: 'Strike cleanly.',
    tacticalObjective: 'Clamp probe objective.',
    bonusDinarii: 150,
    historicalPrecedent: 'Probe precedent.',
    ...overrides,
  };
}

function lawProbe(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    clauseCode: '§99.2 Lex Ligata',
    title: 'Probe Law',
    latinPrinciple: 'Lex ligat.',
    description: 'Clamp probe law.',
    dinariiCost: 120,
    dominanceDelta: 8,
    oppositionDelta: -12,
    regulationDelta: -12,
    ...overrides,
  };
}

// Both real-server cases keep their original 90s per-case watchdog; the aggregate
// registration owns the sum of both boot budgets (2 × 90s + margin).
const CASES: Array<[caseName: string, run: () => void | Promise<void>, timeoutMs?: number]> = [
  ['H12: the real server charges every alias to the LLM tier', async () => {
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
  }, 90000],
  ['H16: absolute-form request targets are charged the LLM tier and reach the chat handler', async () => {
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
  }, 90000],
  ['L1: the real server clamps LLM-authored doctrine, mission and audience numbers to schema bounds', async () => {
  const stub = await startStubProvider([
    // 0 — doctrine, upper-bound probes (100000 / 999999)
    doctrineProbe({ dinariiCost: 100000, oppositionDelta: 999999, regulationDelta: -100000, dominanceDelta: 100000, ethicalDebtDelta: 999999 }),
    // 1 — doctrine, lower-bound probes (-100000 / 100000)
    doctrineProbe({ dinariiCost: -100000, oppositionDelta: -100000, regulationDelta: 100000, dominanceDelta: -100000, ethicalDebtDelta: -100000 }),
    // 2 — doctrine, non-numeric values fall back instead of poisoning arithmetic
    doctrineProbe({ dinariiCost: 'not-a-number', oppositionDelta: null, regulationDelta: '', dominanceDelta: {}, ethicalDebtDelta: [] }),
    // 3 — mission, upper-bound probe
    missionProbe({ bonusDinarii: 999999 }),
    // 4 — mission, lower-bound probe
    missionProbe({ bonusDinarii: -100000 }),
    // 5 — mission, non-numeric fallback
    missionProbe({ bonusDinarii: 'free money' }),
    // 6 — audience, upper/lower/nested probes
    {
      verdict: 'GRANTED',
      speech: 'The Throne answers the clamp probe.',
      decreeSummary: 'Probe decree.',
      dominanceDelta: 999999,
      dinariiDelta: -100000,
      ethicalDelta: 100000,
      proposedLaw: lawProbe({ dinariiCost: 999999, dominanceDelta: -100000, oppositionDelta: -100000, regulationDelta: 100000 }),
      commissionedMission: missionProbe({ bonusDinarii: 999999 }),
    },
    // 7 — audience, opposite-side probes
    {
      verdict: 'CONDITIONAL',
      speech: 'The Throne answers again.',
      decreeSummary: 'Probe decree two.',
      dominanceDelta: -100000,
      dinariiDelta: 100000,
      ethicalDelta: -100000,
      proposedLaw: lawProbe({ dinariiCost: -100000, dominanceDelta: 100000, oppositionDelta: 999999, regulationDelta: -100000 }),
      commissionedMission: missionProbe({ bonusDinarii: -100000 }),
    },
    // 8 — audience, non-numeric fallbacks
    {
      verdict: 'DENIED',
      speech: 'The Throne denies the malformed probe.',
      decreeSummary: 'Probe decree three.',
      dominanceDelta: 'x',
      dinariiDelta: null,
      ethicalDelta: undefined,
      proposedLaw: lawProbe({ dinariiCost: 'x', dominanceDelta: 'x', oppositionDelta: 'x', regulationDelta: 'x' }),
      commissionedMission: missionProbe({ bonusDinarii: 'x' }),
    },
  ]);
  const child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      DISABLE_HMR: 'true',
      DEFAULT_LLM_PROVIDER: 'custom_openai',
      DEFAULT_LLM_MODEL: 'stub-model',
      CUSTOM_OPENAI_BASE_URL: stub.baseUrl,
      CUSTOM_OPENAI_API_KEY: 'local-stub-key',
      CUSTOM_OPENAI_MODEL: 'stub-model',
      GEMINI_API_KEY: '',
      OPENAI_API_KEY: '',
      OPENROUTER_API_KEY: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const port = await waitForPort(child);
    const base = `http://127.0.0.1:${port}`;
    const post = async (route: string, body: unknown) => {
      const res = await fetch(`${base}${route}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      return { status: res.status, json };
    };

    const dHigh = await post('/api/expand-doctrine', { kind: 'doctrine', themePrompt: 'upper probe' });
    assert.equal(dHigh.status, 200, `doctrine upper probe status: ${JSON.stringify(dHigh.json).slice(0, 200)}`);
    assert.equal(dHigh.json.kind, 'doctrine');
    assert.equal(dHigh.json.data.clauseCode, '§99.1 Lex Clamp', 'non-numeric doctrine fields pass through verbatim');
    assert.equal(dHigh.json.data.dinariiCost, 220, 'doctrine dinariiCost upper bound');
    assert.equal(dHigh.json.data.oppositionDelta, -10, 'doctrine oppositionDelta upper bound');
    assert.equal(dHigh.json.data.regulationDelta, -25, 'doctrine regulationDelta lower bound');
    assert.equal(dHigh.json.data.dominanceDelta, 14, 'doctrine dominanceDelta upper bound');
    assert.equal(dHigh.json.data.ethicalDebtDelta, 4, 'doctrine ethicalDebtDelta upper bound');

    const dLow = await post('/api/expand-doctrine', { kind: 'doctrine', themePrompt: 'lower probe' });
    assert.equal(dLow.status, 200, `doctrine lower probe status: ${JSON.stringify(dLow.json).slice(0, 200)}`);
    assert.equal(dLow.json.data.dinariiCost, 110, 'doctrine dinariiCost lower bound');
    assert.equal(dLow.json.data.oppositionDelta, -25, 'doctrine oppositionDelta lower bound');
    assert.equal(dLow.json.data.regulationDelta, -10, 'doctrine regulationDelta upper bound');
    assert.equal(dLow.json.data.dominanceDelta, 6, 'doctrine dominanceDelta lower bound');
    assert.equal(dLow.json.data.ethicalDebtDelta, -2, 'doctrine ethicalDebtDelta lower bound');

    const dInvalid = await post('/api/expand-doctrine', { kind: 'doctrine', themePrompt: 'fallback probe' });
    assert.equal(dInvalid.status, 200, `doctrine fallback probe status: ${JSON.stringify(dInvalid.json).slice(0, 200)}`);
    assert.equal(dInvalid.json.data.dinariiCost, 150, 'doctrine dinariiCost non-numeric fallback');
    assert.equal(dInvalid.json.data.oppositionDelta, -15, 'doctrine oppositionDelta non-numeric fallback');
    assert.equal(dInvalid.json.data.regulationDelta, -15, 'doctrine regulationDelta non-numeric fallback');
    assert.equal(dInvalid.json.data.dominanceDelta, 9, 'doctrine dominanceDelta non-numeric fallback');
    assert.equal(dInvalid.json.data.ethicalDebtDelta, 1, 'doctrine ethicalDebtDelta non-numeric fallback');

    const mHigh = await post('/api/expand-doctrine', { kind: 'mission', themePrompt: 'upper probe' });
    assert.equal(mHigh.status, 200, `mission upper probe status: ${JSON.stringify(mHigh.json).slice(0, 200)}`);
    assert.equal(mHigh.json.kind, 'mission');
    assert.equal(mHigh.json.data.bonusDinarii, 220, 'mission bonusDinarii upper bound');
    assert.equal(mHigh.json.data.title, 'Probe Mission', 'non-numeric mission fields pass through verbatim');

    const mLow = await post('/api/expand-doctrine', { kind: 'mission', themePrompt: 'lower probe' });
    assert.equal(mLow.status, 200, `mission lower probe status: ${JSON.stringify(mLow.json).slice(0, 200)}`);
    assert.equal(mLow.json.data.bonusDinarii, 90, 'mission bonusDinarii lower bound');

    const mInvalid = await post('/api/expand-doctrine', { kind: 'mission', themePrompt: 'fallback probe' });
    assert.equal(mInvalid.status, 200, `mission fallback probe status: ${JSON.stringify(mInvalid.json).slice(0, 200)}`);
    assert.equal(mInvalid.json.data.bonusDinarii, 150, 'mission bonusDinarii non-numeric fallback');

    const aHigh = await post('/api/audience', { authorityId: 'imperator', agenda: 'law_change', petition: 'probe' });
    assert.equal(aHigh.status, 200, `audience upper probe status: ${JSON.stringify(aHigh.json).slice(0, 200)}`);
    assert.equal(aHigh.json.dominanceDelta, 8, 'audience dominanceDelta upper bound');
    assert.equal(aHigh.json.dinariiDelta, -40, 'audience dinariiDelta lower bound');
    assert.equal(aHigh.json.ethicalDelta, 10, 'audience ethicalDelta upper bound');
    assert.equal(aHigh.json.proposedLaw.dinariiCost, 200, 'audience law dinariiCost upper bound');
    assert.equal(aHigh.json.proposedLaw.dominanceDelta, 4, 'audience law dominanceDelta lower bound');
    assert.equal(aHigh.json.proposedLaw.oppositionDelta, -18, 'audience law oppositionDelta lower bound');
    assert.equal(aHigh.json.proposedLaw.regulationDelta, -6, 'audience law regulationDelta upper bound');
    assert.equal(aHigh.json.proposedLaw.title, 'Probe Law', 'non-numeric law fields pass through verbatim');
    assert.equal(aHigh.json.commissionedMission.bonusDinarii, 220, 'audience mission bonusDinarii upper bound');
    assert.equal(aHigh.json.commissionedMission.title, 'Probe Mission', 'non-numeric mission fields pass through verbatim');

    const aLow = await post('/api/audience', { authorityId: 'imperator', agenda: 'request_mission', petition: 'probe' });
    assert.equal(aLow.status, 200, `audience lower probe status: ${JSON.stringify(aLow.json).slice(0, 200)}`);
    assert.equal(aLow.json.dominanceDelta, -5, 'audience dominanceDelta lower bound');
    assert.equal(aLow.json.dinariiDelta, 120, 'audience dinariiDelta upper bound');
    assert.equal(aLow.json.ethicalDelta, -10, 'audience ethicalDelta lower bound');
    assert.equal(aLow.json.proposedLaw.dinariiCost, 90, 'audience law dinariiCost lower bound');
    assert.equal(aLow.json.proposedLaw.dominanceDelta, 12, 'audience law dominanceDelta upper bound');
    assert.equal(aLow.json.proposedLaw.oppositionDelta, -6, 'audience law oppositionDelta upper bound');
    assert.equal(aLow.json.proposedLaw.regulationDelta, -18, 'audience law regulationDelta lower bound');
    assert.equal(aLow.json.commissionedMission.bonusDinarii, 100, 'audience mission bonusDinarii lower bound');

    const aInvalid = await post('/api/audience', { authorityId: 'imperator', agenda: 'law_change', petition: 'probe' });
    assert.equal(aInvalid.status, 200, `audience fallback probe status: ${JSON.stringify(aInvalid.json).slice(0, 200)}`);
    assert.equal(aInvalid.json.dominanceDelta, 3, 'audience dominanceDelta non-numeric fallback');
    assert.equal(aInvalid.json.dinariiDelta, 40, 'audience dinariiDelta non-numeric fallback');
    assert.equal(aInvalid.json.ethicalDelta, 0, 'audience ethicalDelta non-numeric fallback');
    assert.equal(aInvalid.json.proposedLaw.dinariiCost, 120, 'audience law dinariiCost fallback');
    assert.equal(aInvalid.json.proposedLaw.dominanceDelta, 8, 'audience law dominanceDelta fallback');
    assert.equal(aInvalid.json.proposedLaw.oppositionDelta, -12, 'audience law oppositionDelta fallback');
    assert.equal(aInvalid.json.proposedLaw.regulationDelta, -12, 'audience law regulationDelta fallback');
    assert.equal(aInvalid.json.commissionedMission.bonusDinarii, 150, 'audience mission bonusDinarii fallback');
    assert.equal(stub.calls(), 9, 'every probe was answered by the local stub provider');
  } finally {
    await stopServer(child);
    await stub.close();
  }
  }, 90000],
];

test('src/game/httpRateLimit.server.test.ts — 3 cases', { timeout: 300000 }, async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'src/game/httpRateLimit.server.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
