// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  canonicalRoutePath,
  clientAddress,
  createTokenBucket,
  GENERAL_LIMIT,
  isLlmRoute,
  isLoopbackAddress,
  LLM_LIMIT,
  LLM_ROUTES,
  MAX_TRACKED_KEYS,
  RATE_LIMIT_IDLE_MS,
  type RateLimitDecision,
} from './httpRateLimit';

/** A manually advanced clock: every decision below is deterministic. */
function fakeClock(startMs = 0) {
  let current = startMs;
  return {
    now: () => current,
    advance: (ms: number) => {
      current += ms;
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['H1: GENERAL_LIMIT admits a full burst of 60 and denies the 61st with Retry-After 1', () => {
  const bucket = createTokenBucket(GENERAL_LIMIT, () => 0);
  const decisions: RateLimitDecision[] = [];
  for (let i = 0; i < 60; i += 1) decisions.push(bucket.take('10.0.0.7'));
  assert.ok(
    decisions.every((d) => d.allowed),
    'the whole burst is admitted',
  );
  assert.deepEqual(
    decisions.map((d) => d.remaining),
    Array.from({ length: 60 }, (_, i) => 59 - i),
    'remaining counts down to 0',
  );
  assert.equal(decisions[59].resetSeconds, 1, 'one second to the next token at 1/s');

  const denied = bucket.take('10.0.0.7');
  assert.equal(denied.allowed, false);
  assert.equal(denied.limit, 60);
  assert.equal(denied.remaining, 0);
  assert.equal(denied.retryAfterSeconds, 1);
  assert.equal(denied.resetSeconds, 1);
}],
  ['H2: exactly 1,000 ms at 1/s admits exactly one more request', () => {
  // 999 ms in a single step: not a full token at 1/s.
  const early = fakeClock();
  const earlyBucket = createTokenBucket(GENERAL_LIMIT, early.now);
  for (let i = 0; i < 60; i += 1) earlyBucket.take('peer');
  early.advance(999);
  assert.equal(earlyBucket.take('peer').allowed, false, '999 ms is not a full token');

  // 1,000 ms arrived at in one step: exactly one token, never two.
  const clock = fakeClock();
  const bucket = createTokenBucket(GENERAL_LIMIT, clock.now);
  for (let i = 0; i < 60; i += 1) assert.equal(bucket.take('peer').allowed, true);
  assert.equal(bucket.take('peer').allowed, false);
  clock.advance(1000);
  assert.equal(bucket.take('peer').allowed, true, '1,000 ms refills exactly one token');
  assert.equal(bucket.take('peer').allowed, false, 'and only one');
}],
  ['H3: an hour of idleness never refills past the capacity ceiling', () => {
  const clock = fakeClock();
  const bucket = createTokenBucket(GENERAL_LIMIT, clock.now);
  for (let i = 0; i < 60; i += 1) bucket.take('peer');
  clock.advance(60 * 60 * 1000);

  let allowed = 0;
  for (let i = 0; i < 61; i += 1) {
    if (bucket.take('peer').allowed) allowed += 1;
  }
  assert.equal(allowed, 60, 'still capped at capacity, not 3,600');
}],
  ['H4: an exhausted key does not throttle a different key', () => {
  const bucket = createTokenBucket(LLM_LIMIT, () => 0);
  for (let i = 0; i < 12; i += 1) assert.equal(bucket.take('10.0.0.9').allowed, true);
  assert.equal(bucket.take('10.0.0.9').allowed, false);
  assert.equal(bucket.take('10.0.0.10').allowed, true, 'a fresh IP keeps its own full bucket');
}],
  ['H5: the housekeeping sweep evicts keys idle longer than RATE_LIMIT_IDLE_MS', () => {
  const clock = fakeClock();
  const bucket = createTokenBucket(GENERAL_LIMIT, clock.now);
  bucket.take('idle-peer');
  bucket.take('active-peer');
  assert.equal(bucket.size(), 2);

  clock.advance(RATE_LIMIT_IDLE_MS + 1);
  bucket.take('active-peer');
  assert.equal(bucket.size(), 1, 'the idle key is gone, the active one survives');
}],
  ['H6: route tiers match exact, query-stripped paths', () => {
  assert.equal(isLlmRoute('/api/swarm-deliberate'), true);
  assert.equal(isLlmRoute('/api/architect-propose'), true);
  assert.equal(isLlmRoute('/api/geopolitics-news/auto'), true);
  assert.equal(isLlmRoute('/api/torture-act?force=1'), true, 'query strings are stripped');
  assert.equal(isLlmRoute('/api/docs'), false);
  assert.equal(isLlmRoute('/api/llm-config'), false);
  assert.equal(isLlmRoute('/api/chat/extra'), false, 'prefix does not match');
  assert.equal(isLlmRoute('/api/chat'), true);
  assert.equal(isLlmRoute(''), false);
  assert.equal(LLM_ROUTES.size, 18);
}],
  ['H7: loopback detection accepts every loopback spelling and rejects LAN addresses', () => {
  const accepted = [
    '127.0.0.1',
    '127.0.0.2',
    '127.255.255.254',
    '::1',
    '[::1]',
    '::ffff:127.0.0.1',
    '[::ffff:127.0.0.1]',
    '::1%lo0',
    '127.0.0.1%lo0',
    'localhost',
    'LOCALHOST',
    ' 127.0.0.1 ',
  ];
  for (const value of accepted) {
    assert.equal(isLoopbackAddress(value), true, `${value} should be loopback`);
  }

  const rejected = [
    '',
    '   ',
    '0.0.0.0',
    '10.0.0.5',
    '192.168.178.40',
    '172.16.0.1',
    '::ffff:10.0.0.5',
    '2001:db8::1',
    '127.0.0.1.evil.example',
    '127.0.0.256',
    'not-an-address',
  ];
  for (const value of rejected) {
    assert.equal(isLoopbackAddress(value), false, `${value} should not be loopback`);
  }
  assert.equal(isLoopbackAddress(null), false);
  assert.equal(isLoopbackAddress(undefined), false);
}],
  ['H8: decision math floors remaining, zeroes reset when a token is available', () => {
  const clock = fakeClock();
  const bucket = createTokenBucket({ capacity: 2, refillPerSecond: 0.5 }, clock.now);

  const first = bucket.take('peer');
  assert.deepEqual(
    { allowed: first.allowed, remaining: first.remaining, reset: first.resetSeconds },
    { allowed: true, remaining: 1, reset: 0 },
  );
  const second = bucket.take('peer');
  assert.equal(second.allowed, true);
  assert.equal(second.remaining, 0);
  assert.equal(second.resetSeconds, 2, 'half a token per second => 2 s until one');

  const denied = bucket.take('peer');
  assert.equal(denied.allowed, false);
  assert.equal(denied.remaining, 0);
  assert.equal(denied.retryAfterSeconds, 2);
  assert.ok(denied.retryAfterSeconds >= 1);

  clock.advance(1000); // exactly 0.5 tokens: below a whole request
  const partial = bucket.take('peer');
  assert.equal(partial.allowed, false);
  assert.equal(partial.remaining, 0, 'floor(0.5) is reported as 0');
  assert.equal(partial.resetSeconds, 1);
  assert.equal(partial.retryAfterSeconds, 1);
}],
  ['H9: the limiter module is timer-free, RNG-free and express-free', () => {
  const source = readFileSync(join(process.cwd(), 'src/game/httpRateLimit.ts'), 'utf8');
  assert.doesNotMatch(source, /setTimeout/);
  assert.doesNotMatch(source, /setInterval/);
  assert.doesNotMatch(source, /Math\.random/);
  assert.doesNotMatch(source, /from\s+['"]express['"]/);
  assert.doesNotMatch(source, /from\s+['"]node:http['"]/);
}],
  ['H10: canonicalRoutePath folds case, trailing slashes, duplicate slashes, query and fragment', () => {
  assert.equal(canonicalRoutePath('/API/CHAT'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat/'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat?x=1'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat/?x=1'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat#frag'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat?x=1#frag'), '/api/chat');
  assert.equal(canonicalRoutePath('/api//chat'), '/api/chat');
  assert.equal(canonicalRoutePath('/api/chat//'), '/api/chat');
  assert.equal(canonicalRoutePath('/Api/Geopolitics-News/AUTO/'), '/api/geopolitics-news/auto');
  assert.equal(canonicalRoutePath('/api/chat/extra'), '/api/chat/extra');
  assert.equal(canonicalRoutePath('/'), '/');
  assert.equal(canonicalRoutePath(''), '');
  // Absolute-form request targets (RFC 9112 §3.2.2): Express routes on the
  // pathname while `req.originalUrl` keeps the whole URI, so the classifier
  // must drop the optional scheme+authority before the query/fragment cut.
  assert.equal(canonicalRoutePath('http://host/api/chat'), '/api/chat');
  assert.equal(canonicalRoutePath('HTTP://host/API/CHAT/?x=1'), '/api/chat');
  assert.equal(canonicalRoutePath('http://host/api/docs'), '/api/docs');
  assert.equal(canonicalRoutePath('https://user:pass@host:8443/api/chat?x=1#frag'), '/api/chat');
  assert.equal(canonicalRoutePath('http://host/api//chat'), '/api/chat');
  assert.equal(canonicalRoutePath('http://host'), '');
  assert.equal(canonicalRoutePath('http://host?x=1'), '');
}],
  ['H11: isLlmRoute matches every alias of the 18 paid routes and keeps general routes general', () => {
  for (const route of LLM_ROUTES) {
    assert.equal(isLlmRoute(route), true, route);
    assert.equal(isLlmRoute(route.toUpperCase()), true, `${route.toUpperCase()}`);
    assert.equal(isLlmRoute(`${route}/`), true, `${route}/`);
    assert.equal(isLlmRoute(`${route.toUpperCase()}/?x=1`), true, `${route.toUpperCase()}/?x=1`);
    assert.equal(isLlmRoute(`${route}//`), true, `${route}//`);
  }
  assert.equal(isLlmRoute('/API/CHAT'), true);
  assert.equal(isLlmRoute('/api/chat/'), true);
  assert.equal(isLlmRoute('/api/chat?x=1'), true); // already true today — regression guard
  assert.equal(isLlmRoute('/API/CHAT?x=1'), true);
  assert.equal(isLlmRoute('/api/chat/?x=1'), true);
  assert.equal(isLlmRoute('/api//chat'), true);
  assert.equal(isLlmRoute('/Api/Audience/'), true);
  assert.equal(isLlmRoute('/api/geopolitics-news/AUTO/'), true);
  assert.equal(isLlmRoute('/api/geopolitics-news//auto'), true);
  assert.equal(isLlmRoute('/api/chat/extra'), false);
  assert.equal(isLlmRoute('/api/chat/extra/'), false);
  assert.equal(isLlmRoute('/API/DOCS'), false);
  assert.equal(isLlmRoute('/api/docs/'), false);
  assert.equal(isLlmRoute('/API/LLM-CONFIG'), false);
  assert.equal(isLlmRoute('/api/llm-config/'), false);
  assert.equal(isLlmRoute('/api/chat%2F'), false);
  assert.equal(isLlmRoute('/api/%63hat'), false);
  assert.equal(isLlmRoute(''), false);
  assert.equal(isLlmRoute('/api'), false);
  assert.equal(isLlmRoute('/api/'), false);
  assert.equal(isLlmRoute('/apichat'), false);
  // Absolute-form request targets: the same routes, never the general bucket
  // for a paid handler; absolute-form general routes stay general.
  assert.equal(isLlmRoute('http://host/api/chat'), true);
  assert.equal(isLlmRoute('HTTP://host/API/CHAT/?x=1'), true);
  assert.equal(isLlmRoute('http://host/api/audience/'), true);
  assert.equal(isLlmRoute('http://host/api/docs'), false);
  assert.equal(isLlmRoute('https://host/api/llm-config'), false);
  assert.equal(isLlmRoute('http://host/api/chat/extra'), false);
  assert.equal(isLlmRoute('http://host'), false);
  assert.equal(LLM_ROUTES.size, 18);
}],
  ['H13: the tracked-key map is hard-capped at MAX_TRACKED_KEYS under a flood of distinct active keys', () => {
  assert.equal(MAX_TRACKED_KEYS, 512);
  const clock = fakeClock(1_000_000);
  const bucket = createTokenBucket({ capacity: 2, refillPerSecond: 0 }, clock.now);
  for (let i = 0; i < 600; i += 1) {
    bucket.take('10.1.' + Math.floor(i / 250) + '.' + (i % 250));
    assert.ok(bucket.size() <= MAX_TRACKED_KEYS, `size after ${i + 1} distinct keys`);
  }
  assert.equal(bucket.size(), MAX_TRACKED_KEYS);
  // Frozen clock => all lastRefillMs tie => the lexicographically smallest keys were evicted.
  // '10.1.0.0' (the smallest key, taken once, never refreshed) is gone: taking it now returns a
  // FRESH bucket (capacity 2 -> remaining 1) instead of the survivor's remaining 0.
  assert.equal(bucket.take('10.1.0.0').remaining, 1);
  assert.equal(bucket.size(), MAX_TRACKED_KEYS);
}],
  ['H14: at the cap the idle sweep runs first, then the least-recently-seen key is evicted', () => {
  // (a) least-recently-SEEN, not oldest-inserted:
  const clock = fakeClock(0);
  const bucket = createTokenBucket({ capacity: 3, refillPerSecond: 0 }, clock.now);
  for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
    bucket.take(`peer-${String(i).padStart(3, '0')}`);
    clock.advance(1);
  }
  // peer-000 (lastRefill 0) is refreshed at t=513; peer-001 (lastRefill 1) becomes the LRU.
  bucket.take('peer-000');
  clock.advance(1);
  bucket.take('peer-512'); // new key at the cap -> evicts peer-001
  assert.equal(bucket.size(), MAX_TRACKED_KEYS);
  assert.equal(bucket.take('peer-000').remaining, 0, 'the refreshed key survived with 1 token left');
  assert.equal(bucket.take('peer-001').remaining, 2, 'peer-001 was evicted and restarts fresh (capacity 3)');

  // (b) idle sweep before any eviction:
  const clock2 = fakeClock(0);
  const bucket2 = createTokenBucket({ capacity: 2, refillPerSecond: 0 }, clock2.now);
  for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) bucket2.take(`old-${i}`);
  clock2.advance(RATE_LIMIT_IDLE_MS + 1);
  assert.equal(bucket2.take('new-peer').allowed, true);
  assert.equal(bucket2.size(), 1, 'all 512 idle keys were swept, none needed active eviction');
}],
  ['H15: LLM_ROUTES is exactly the POST /api route table minus /api/llm-config', () => {
  const serverSource = readFileSync(join(process.cwd(), 'server.ts'), 'utf8');
  const postRoutes = [...serverSource.matchAll(/app\.post\('(\/api\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(postRoutes.length, 19);
  assert.deepEqual(
    [...new Set(postRoutes)].sort(),
    [...LLM_ROUTES, '/api/llm-config'].sort(),
  );
  assert.equal(LLM_ROUTES.has('/api/llm-config'), false);
  assert.equal(isLlmRoute('/api/docs'), false); // the only other /api GET
}],
  ['the bucket key is the peer socket address and never a forwarding header', () => {
  // A request object carrying a spoofed forwarding hint: the helper ignores it.
  const spoofed = {
    ip: '203.0.113.9',
    socket: { remoteAddress: '192.168.178.40', remotePort: 51234 },
    headers: { 'x-forwarded-for': '127.0.0.1' },
  };
  assert.equal(clientAddress(spoofed), '192.168.178.40');
  assert.equal(clientAddress({ socket: { remoteAddress: '::ffff:127.0.0.1' } }), '::ffff:127.0.0.1');
  assert.equal(clientAddress({ ip: '127.0.0.1' }), '127.0.0.1', 'req.ip is only a fallback');
  assert.equal(clientAddress({ socket: {} }), 'unknown');

  // And a spoofed loopback header cannot make a LAN peer look local.
  assert.equal(isLoopbackAddress(clientAddress(spoofed)), false);
}],
];















test('httpRateLimit.test.ts — 15 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'httpRateLimit.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
