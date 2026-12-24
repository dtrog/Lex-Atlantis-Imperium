/**
 * Wave 93 — E2E liveness watchdog self-test (no dependencies; node:test).
 *
 * Run the fast, deterministic tests (real Node child processes, fake WebSocket, fake CDP client):
 *   node --test tests/e2e/watchdog.test.mjs
 *
 * Add the real-Chrome integration test (starts the real server + headless Chrome and SIGKILLs both):
 *   E2E_CHROME_NO_SANDBOX=1 E2E_WATCHDOG_REAL_CHROME=1 node --test tests/e2e/watchdog.test.mjs
 *   (add E2E_WATCHDOG_SWIFTSHADER=1 on GPU-less hosts; run only when no other browser E2E is active)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { CdpClient, LivenessError } from './cdp-client.mjs';
import { AppDriver, sleep } from './app-driver.mjs';
import { parseArgs, pinDriverToCdp, DEFAULT_TEST_TIMEOUT_MS, LIVING_ARENA_TIMEOUT_MS } from './run-e2e.mjs';

function spawnSleeper() {
  // A real child process (not a mocked event emitter). It stays alive until killed.
  return spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function childReady(proc) {
  if (!proc.pid) await once(proc, 'spawn');
  // Give Node a beat to install the child's own handlers/pipe.
  await sleep(40);
}

function killIfAlive(proc) {
  try {
    if (proc && proc.exitCode === null && proc.signalCode === null) proc.kill('SIGKILL');
  } catch {
    // ignore
  }
}

class FakeWebSocket {
  constructor() {
    this.listeners = new Map();
    this.sent = [];
    this.closed = false;
  }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  emit(type, event) {
    for (const fn of [...(this.listeners.get(type) || [])]) fn(event);
  }
  send(data) {
    this.sent.push(data);
  }
  close() {
    this.closed = true;
    this.emit('close', { code: 1000, reason: 'client close' });
  }
}

function makeFakeCdp() {
  const listeners = new Set();
  const cdp = {
    fatalInfo: null,
    closed: false,
    async close() {
      cdp.closed = true;
    },
    async setReducedMotion(value) {
      cdp.reducedMotion = value;
    },
    onFatal(fn) {
      if (cdp.fatalInfo) {
        fn(cdp.fatalInfo);
        return () => {};
      }
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    reportFatal(info) {
      if (cdp.fatalInfo) return cdp.fatalInfo;
      cdp.fatalInfo = { at: Date.now(), source: 'chrome', ...info };
      for (const fn of [...listeners]) fn(cdp.fatalInfo);
      return cdp.fatalInfo;
    },
    // waitFor() calls this; stays pending until the test ends (like a never-resolving page wait).
    evaluate() {
      return new Promise(() => {});
    },
  };
  return cdp;
}

test('CDP: in-flight send rejects in <1s when the real Chrome child is SIGKILLed', async () => {
  const proc = spawnSleeper();
  const ws = new FakeWebSocket();
  const client = new CdpClient({ proc, userDataDir: null, ws, stderrTail: 'chrome stderr before death\n' });
  try {
    await childReady(proc);

    let err = null;
    let settledAt = 0;
    const pending = client.send('Runtime.evaluate', { expression: 'new Promise(() => {})', awaitPromise: true }, 15_000).catch((e) => {
      err = e;
      settledAt = Date.now();
    });
    await sleep(60);
    const killAt = Date.now();
    proc.kill('SIGKILL');
    await pending;
    const latency = settledAt - killAt;

    assert.ok(err instanceof LivenessError, `expected LivenessError, got ${err}`);
    assert.equal(err.liveness, true);
    assert.equal(err.fatalInfo.source, 'chrome');
    assert.match(err.message, /chrome exited \(code=null, signal=SIGKILL\)/);
    assert.match(err.message, /CDP Runtime\.evaluate \(\#1\) aborted while in flight/);
    assert.match(err.message, /stderr tail: chrome stderr before death/);
    assert.ok(latency >= 0 && latency < 1000, `in-flight rejection took ${latency}ms (want <1000ms)`);
    assert.equal(client.alive, false);
    assert.match(client.closedReason, /chrome exited/);
    assert.equal(await client.fatalPromise, client.fatalInfo);

    // Calls started after death are refused immediately (never wait for a timeout).
    const refusedAt = Date.now();
    await assert.rejects(
      () => client.send('Page.captureScreenshot', {}, 15_000),
      (e) => e instanceof LivenessError && /browser connection is dead/.test(e.message)
    );
    assert.ok(Date.now() - refusedAt < 100, 'post-death send should reject synchronously-ish');

    console.log(`[watchdog.test] real child SIGKILL → in-flight CDP send rejected in ${latency}ms`);
  } finally {
    await client.close().catch(() => {});
    killIfAlive(proc);
  }
});

test('CDP: unexpected WebSocket close rejects in-flight send in <1s and marks client fatal', async () => {
  const proc = spawnSleeper();
  const ws = new FakeWebSocket();
  const client = new CdpClient({ proc, userDataDir: null, ws });
  try {
    await childReady(proc);
    let err = null;
    let settledAt = 0;
    const pending = client.send('Runtime.evaluate', { expression: '1' }, 15_000).catch((e) => {
      err = e;
      settledAt = Date.now();
    });
    await sleep(50);
    const closeAt = Date.now();
    ws.emit('close', { code: 1006, reason: 'abnormal closure' });
    await pending;
    const latency = settledAt - closeAt;

    assert.ok(err instanceof LivenessError);
    assert.match(err.fatalInfo.message, /CDP WebSocket closed unexpectedly \(code=1006/);
    assert.ok(latency >= 0 && latency < 1000, `ws-close rejection took ${latency}ms`);
    assert.equal(client.alive, false);
    assert.equal(proc.exitCode, null, 'chrome child is still alive; the WS close itself is the signal');
    assert.equal((await client.fatalPromise).message, err.fatalInfo.message);

    // A later close() must not repaint the fatal reason as a normal shutdown.
    await client.close();
    assert.match(client.closedReason, /CDP WebSocket closed unexpectedly/);
    console.log(`[watchdog.test] unexpected WS close → in-flight CDP send rejected in ${latency}ms`);
  } finally {
    await client.close().catch(() => {});
    killIfAlive(proc);
  }
});

test('AppDriver.waitFor exits on Chrome child death immediately instead of polling to its deadline', async () => {
  const chrome = spawnSleeper();
  const server = spawnSleeper();
  const ws = new FakeWebSocket();
  const cdp = new CdpClient({ proc: chrome, userDataDir: null, ws });
  const driver = new AppDriver({ port: 1, baseUrl: 'http://127.0.0.1:1', serverProc: server, cdp });
  try {
    await childReady(chrome);
    let err = null;
    let settledAt = 0;
    // 60 s deadline / 'never appears' would previously poll for a full minute.
    const waiting = driver.waitFor(() => false, 60_000, 40, 'never appears').catch((e) => {
      err = e;
      settledAt = Date.now();
    });
    await sleep(80);
    const killAt = Date.now();
    chrome.kill('SIGKILL');
    await waiting;
    const latency = settledAt - killAt;

    assert.ok(err instanceof LivenessError, `expected LivenessError, got ${err}`);
    assert.match(err.message, /never appears|aborted/);
    assert.ok(latency >= 0 && latency < 1000, `waitFor rejection took ${latency}ms`);
    assert.equal(driver.fatalInfo.source, 'chrome');
    console.log(`[watchdog.test] waitFor(60s deadline) aborted in ${latency}ms on Chrome SIGKILL`);
  } finally {
    await driver.close().catch(() => {});
    killIfAlive(chrome);
    killIfAlive(server);
  }
});

test('AppDriver: real server child death resolves fatalPromise in <1s with exit code/signal + log tail', async () => {
  const server = spawnSleeper();
  const cdp = makeFakeCdp();
  const driver = new AppDriver({
    port: 1,
    baseUrl: 'http://127.0.0.1:1',
    serverProc: server,
    cdp,
    serverLog: { text: 'boot line\nfatal: server blew up before exit\n' },
  });
  try {
    await childReady(server);
    assert.equal(driver.fatalInfo, null);
    let info = null;
    let resolvedAt = 0;
    const fatalWait = driver.fatalPromise.then((i) => {
      info = i;
      resolvedAt = Date.now();
    });
    assert.equal(driver.fatalInfo, null, 'still healthy before the kill');
    await sleep(50);
    const killAt = Date.now();
    server.kill('SIGKILL');
    await fatalWait;
    const latency = resolvedAt - killAt;

    assert.ok(latency >= 0 && latency < 1000, `fatalPromise resolved after ${latency}ms`);
    assert.equal(info.source, 'server');
    assert.match(info.message, /server exited \(code=null, signal=SIGKILL\)/);
    assert.equal(info.code, null);
    assert.equal(info.signal, 'SIGKILL');
    assert.match(info.log, /server blew up before exit/);
    assert.equal(driver.fatalInfo, info);
    console.log(`[watchdog.test] server child SIGKILL → AppDriver fatalPromise in ${latency}ms`);
  } finally {
    await driver.close().catch(() => {});
    killIfAlive(server);
  }
});

test('AppDriver: relaunch starts a new browser epoch; late old-browser death ignored, server fatal is sticky', async () => {
  const server = spawnSleeper();
  const cdp1 = makeFakeCdp();
  const driver = new AppDriver({ port: 1, baseUrl: 'http://127.0.0.1:1', serverProc: server, cdp: cdp1 });
  const originalLaunch = CdpClient.launch;
  try {
    await childReady(server);
    cdp1.reportFatal({ message: 'old browser died' });
    assert.equal(driver.fatalInfo.source, 'chrome');
    assert.equal((await driver.fatalPromise).message, 'old browser died');

    const cdp2 = makeFakeCdp();
    CdpClient.launch = async () => cdp2;
    await driver.relaunchBrowser();
    assert.equal(driver.cdp, cdp2);
    assert.equal(driver.fatalInfo, null, 'a browser-origin fatal is cleared by relaunching');
    cdp1.reportFatal({ message: 'late duplicate from old browser' });
    assert.equal(driver.fatalInfo, null, 'stale old-browser death must not poison the new epoch');

    cdp2.reportFatal({ message: 'new browser died' });
    assert.equal(driver.fatalInfo.message, 'new browser died');
    assert.equal(driver.fatalInfo.source, 'chrome');

    // Recover the browser epoch, then the server dies while the current browser is fine:
    // a subsequent browser relaunch must NOT clear the server fatal.
    const cdp3 = makeFakeCdp();
    CdpClient.launch = async () => cdp3;
    await driver.relaunchBrowser();
    assert.equal(driver.fatalInfo, null);
    server.kill('SIGKILL');
    const info = await driver.fatalPromise;
    assert.equal(info.source, 'server');
    const cdp4 = makeFakeCdp();
    CdpClient.launch = async () => cdp4;
    await driver.relaunchBrowser();
    assert.equal(driver.cdp, cdp4);
    assert.equal(driver.fatalInfo.source, 'server', 'server fatal stays until restartServer() succeeds');
  } finally {
    CdpClient.launch = originalLaunch;
    await driver.close().catch(() => {});
    killIfAlive(server);
  }
});

test('pinDriverToCdp keeps an attempt bound to its own (dead) client after the driver relaunches', async () => {
  const oldCdp = makeFakeCdp();
  const newCdp = makeFakeCdp();
  const server = spawnSleeper();
  const driver = new AppDriver({ port: 1, baseUrl: 'http://127.0.0.1:1', serverProc: server, cdp: oldCdp });
  const originalLaunch = CdpClient.launch;
  try {
    await childReady(server);
    const pinned = pinDriverToCdp(driver, oldCdp);
    assert.equal(pinned.cdp, oldCdp);
    CdpClient.launch = async () => newCdp;
    await driver.relaunchBrowser();
    assert.equal(driver.cdp, newCdp, 'the live driver now uses the relaunched browser');
    assert.equal(pinned.cdp, oldCdp, 'the stale attempt is still pinned to the dead client');
    // `this` inside pinned methods resolves through the proxy, so `this.cdp` is still oldCdp.
    await pinned.setReducedMotion(true);
    assert.equal(oldCdp.reducedMotion, true, 'pinned method used the old (dead) client');
    assert.equal(newCdp.reducedMotion, undefined, 'pinned method never touched the new client');
    assert.equal(pinned.baseUrl, 'http://127.0.0.1:1');
  } finally {
    CdpClient.launch = originalLaunch;
    await driver.close().catch(() => {});
    killIfAlive(server);
  }
});

test('run-e2e parseArgs: deadline + bail flags/env validation', () => {
  const d = parseArgs([], {});
  assert.equal(d.testTimeoutMs, DEFAULT_TEST_TIMEOUT_MS);
  assert.equal(d.livingArenaTimeoutMs, LIVING_ARENA_TIMEOUT_MS);
  assert.equal(d.bail, 0);

  const o = parseArgs(
    ['--tier=1', '--filter=T1-F1-01', '--test-timeout=5000', '--living-arena-timeout=6000', '--bail=2'],
    {}
  );
  assert.deepEqual([...o.tiers], [1]);
  assert.equal(o.testTimeoutMs, 5000);
  assert.equal(o.livingArenaTimeoutMs, 6000);
  assert.equal(o.bail, 2);
  assert.ok(o.filter.test('t1-f1-01 renders'));

  assert.equal(parseArgs(['--fail-fast'], {}).bail, 1);
  assert.equal(parseArgs(['--bail'], {}).bail, 1);

  const fromEnv = parseArgs([], {
    E2E_TEST_TIMEOUT_MS: '1234',
    E2E_LIVING_ARENA_TIMEOUT_MS: '2345',
    E2E_BAIL: '3',
  });
  assert.deepEqual(
    [fromEnv.testTimeoutMs, fromEnv.livingArenaTimeoutMs, fromEnv.bail],
    [1234, 2345, 3]
  );
  // CLI overrides env.
  const override = parseArgs(['--test-timeout=999'], { E2E_TEST_TIMEOUT_MS: '1234' });
  assert.equal(override.testTimeoutMs, 999);

  assert.throws(() => parseArgs(['--bail=0'], {}), /Invalid --bail/);
  assert.throws(() => parseArgs(['--test-timeout=abc'], {}), /Invalid --test-timeout/);
  assert.throws(() => parseArgs([], { E2E_LIVING_ARENA_TIMEOUT_MS: '-5' }), /Invalid E2E_LIVING_ARENA_TIMEOUT_MS/);
  assert.throws(() => parseArgs(['--nope'], {}), /Unknown CLI argument/);
});

// ---------------------------------------------------------------------------
// Optional real-browser integration proof. Gated so the fast self-test never
// competes with another E2E browser on the host.
// ---------------------------------------------------------------------------
const REAL_CHROME = process.env.E2E_WATCHDOG_REAL_CHROME === '1';

test(
  'real AppDriver: SIGKILL Chrome fails in-flight waitFor <1s + relaunch recovers; SIGKILL server detected + restartServer recovers',
  { skip: REAL_CHROME ? false : 'set E2E_WATCHDOG_REAL_CHROME=1 to run (launches real server + headless Chrome)' },
  async () => {
    const driver = await AppDriver.start({
      swiftshader: process.env.E2E_WATCHDOG_SWIFTSHADER === '1',
    });
    try {
      await driver.resetAndBoot('?autostart=1');
      assert.equal(await driver.cdp.evaluate(() => 1 + 1), 2, 'baseline boot/evaluate');

      // --- 1. Chrome child dies while waitFor is polling on a 60s budget
      let waitErr = null;
      let settledAt = 0;
      const waiting = driver
        .waitFor(() => new Promise(() => {}), 60_000, 40, 'never resolves')
        .catch((e) => {
          waitErr = e;
          settledAt = Date.now();
        });
      await sleep(150);
      const chromeKillAt = Date.now();
      driver.cdp.proc.kill('SIGKILL');
      console.log('[watchdog.test][real] SIGKILLed Chrome pid', driver.cdp.proc.pid, '— awaiting waitFor rejection');
      await waiting;
      const chromeLatency = settledAt - chromeKillAt;
      assert.ok(waitErr instanceof LivenessError, `expected LivenessError, got ${waitErr}`);
      // On macOS the WebSocket usually reports 1006 (ws close) a moment before the
      // child process 'exit' event; both are the same chrome-origin fatal signal.
      assert.match(waitErr.message, /chrome exited|CDP WebSocket closed unexpectedly/);
      assert.ok(chromeLatency >= 0 && chromeLatency < 1000, `waitFor rejected after ${chromeLatency}ms`);
      assert.equal(driver.fatalInfo.source, 'chrome');
      console.log(`[watchdog.test][real] waitFor rejected in ${chromeLatency}ms (${waitErr.message.split(' |')[0]})`);

      // --- relaunch: new browser epoch, game boots again
      const recycleAt = Date.now();
      console.log('[watchdog.test][real] relaunching browser…');
      await driver.relaunchBrowser();
      console.log('[watchdog.test][real] browser relaunched; booting…');
      assert.equal(driver.fatalInfo, null);
      await driver.resetAndBoot('?autostart=1');
      assert.equal(await driver.cdp.evaluate(() => 1 + 1), 2, 'relaunch + boot recovers');
      const recycleMs = Date.now() - recycleAt;
      console.log(
        `[watchdog.test] REAL Chrome SIGKILL → waitFor aborted in ${chromeLatency}ms; relaunch+boot in ${recycleMs}ms`
      );

      // --- 2. server child dies while a CDP evaluate is in flight (the runner's fatal race)
      const cdpBeforeServerDeath = driver.cdp;
      let raceErr = null;
      let serverSettledAt = 0;
      const race = Promise.race([
        cdpBeforeServerDeath.evaluate(() => new Promise(() => {})),
        driver.fatalPromise.then((info) => {
          throw new LivenessError(info, 'during server-kill test');
        }),
      ]).catch((e) => {
        raceErr = e;
        serverSettledAt = Date.now();
      });
      await sleep(150);
      const serverKillAt = Date.now();
      console.log('[watchdog.test][real] SIGKILLed server pid', driver.serverProc.pid, '— awaiting fatal race');
      driver.serverProc.kill('SIGKILL');
      await race;
      const serverLatency = serverSettledAt - serverKillAt;
      assert.equal(raceErr?.liveness, true, `expected LivenessError, got ${raceErr}`);
      assert.match(raceErr.message, /server exited/);
      assert.ok(serverLatency >= 0 && serverLatency < 1000, `fatal race settled after ${serverLatency}ms`);
      assert.equal(driver.fatalInfo.source, 'server');
      assert.ok(driver.fatalInfo.log.length >= 0);
      console.log(`[watchdog.test][real] fatal race settled in ${serverLatency}ms (${String(raceErr.message).split(' |')[0]})`);

      // --- restart server + relaunch browser on the new port
      const recoverAt = Date.now();
      console.log('[watchdog.test][real] restarting server…');
      const { baseUrl } = await driver.restartServer();
      console.log(`[watchdog.test][real] server restarted at ${baseUrl}; relaunching browser…`);
      await driver.relaunchBrowser();
      console.log('[watchdog.test][real] browser relaunched; booting…');
      assert.equal(driver.fatalInfo, null);
      await driver.resetAndBoot('?autostart=1');
      assert.equal(await driver.cdp.evaluate(() => 1 + 1), 2, 'restartServer + relaunch + boot recovers');
      assert.equal(await driver.cdp.evaluate(() => location.origin), new URL(baseUrl).origin);
      const restartMs = Date.now() - recoverAt;
      console.log(
        `[watchdog.test] REAL server SIGKILL → fatal race aborted in ${serverLatency}ms; restartServer+relaunch+boot in ${restartMs}ms (new ${baseUrl})`
      );
    } finally {
      await driver.close().catch(() => {});
    }
  }
);
