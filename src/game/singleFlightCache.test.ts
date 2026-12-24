// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSingleFlightCache } from './singleFlightCache';

const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['concurrent callers share one in-flight load and later reads hit the cache', async () => {
  const cache = createSingleFlightCache<string, string>(8);
  let loads = 0;
  const load = async () => {
    loads += 1;
    await tick();
    return 'news-payload';
  };

  const [a, b] = await Promise.all([cache.run('auto_2', load), cache.run('auto_2', load)]);
  assert.equal(loads, 1, 'only one upstream call for two concurrent requests');
  assert.equal(a, 'news-payload');
  assert.equal(b, 'news-payload');

  assert.equal(await cache.run('auto_2', load), 'news-payload');
  assert.equal(loads, 1, 'a resolved value is served from the cache');
  assert.equal(cache.size, 1);
}],
  ['failed loads are not cached, and the next caller can retry', async () => {
  const cache = createSingleFlightCache<string, string>(8);
  let loads = 0;
  const failing = async () => {
    loads += 1;
    throw new Error('upstream down');
  };
  await assert.rejects(cache.run('auto_5', failing), /upstream down/);
  assert.equal(cache.size, 0);

  const succeeding = async () => {
    loads += 1;
    return 'recovered';
  };
  assert.equal(await cache.run('auto_5', succeeding), 'recovered');
  assert.equal(loads, 2, 'the rejected in-flight entry was cleared');
}],
  ['the cache is bounded and evicts the oldest successful entry first', async () => {
  const cache = createSingleFlightCache<string, number>(3);
  for (let i = 0; i < 5; i += 1) {
    await cache.run(`key_${i}`, async () => i);
  }
  assert.equal(cache.size, 3);
  assert.equal(cache.get('key_0'), undefined);
  assert.equal(cache.get('key_1'), undefined);
  assert.equal(cache.get('key_2'), 2);
  assert.equal(cache.get('key_4'), 4);
}],
  ['a cached undefined value is still a cache hit', async () => {
  const cache = createSingleFlightCache<string, string | undefined>(8);
  let loads = 0;
  const load = async () => {
    loads += 1;
    return undefined;
  };
  assert.equal(await cache.run('auto_9', load), undefined);
  assert.equal(await cache.run('auto_9', load), undefined);
  assert.equal(loads, 1, 'the cached undefined was served without a second load');
  assert.equal(cache.size, 1);
}],
  ['a shouldCache veto leaves the value uncached and retryable', async () => {
  const cache = createSingleFlightCache<string, { error?: string }>(8);
  let loads = 0;
  const notConfigured = async () => {
    loads += 1;
    return { error: 'no provider configured' };
  };

  const first = await cache.run('auto_8', notConfigured, (v) => !v.error);
  assert.deepEqual(first, { error: 'no provider configured' });
  assert.equal(cache.size, 0, 'the 503-style payload is not cached');

  await cache.run('auto_8', notConfigured, (v) => !v.error);
  assert.equal(loads, 2, 'the endpoint is retried on the next request');
}],
];





test('singleFlightCache.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'singleFlightCache.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
