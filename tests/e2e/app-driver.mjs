/**
 * Opaque-box application driver for Lex-Atlantis: Imperium.
 * Manages server lifecycle (ephemeral port + tsx server.ts), headless Chrome CDP,
 * DOM/animation sampling, and compositor WebGL canvas screenshot capture.
 */

import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CdpClient, LivenessError } from './cdp-client.mjs';
import { analyzePng, compareFrameSequence, diffPng } from './png-diff.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const WORLD_CANVAS_SELECTOR = 'main canvas';
export const CITADEL_CANVAS_SELECTOR =
  '[aria-label="Interactive 3D Atlantis Imperium Citadel Diorama"] canvas';
export const COMBAT_ARENA_SELECTOR = '[data-testid="combat-arena-3d"]';
export const COMBAT_CANVAS_SELECTOR = '[data-testid="combat-arena-3d"] canvas';

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toRegexSpec(pattern) {
  if (pattern instanceof RegExp) {
    return { source: pattern.source, flags: pattern.flags };
  }
  const escaped = String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return { source: escaped, flags: 'i' };
}

async function allocateFreePort() {
  return await new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => {
        if (err) reject(err);
        else resolve(port);
      });
    });
  });
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function signalServerTree(proc, signal) {
  if (!proc?.pid) return;
  // The server is spawned detached in its own process group (POSIX), so
  // signalling -pid reaches both the tsx wrapper and the real node server it
  // spawned. Killing only the wrapper used to orphan the grandchild, which kept
  // the stdout/stderr pipes open and could hang the runner after its summary.
  if (proc.__ownProcessGroup) {
    try {
      process.kill(-proc.pid, signal);
      return;
    } catch (err) {
      if (err?.code !== 'ESRCH') {
        // fall through to the direct kill below
      }
    }
  }
  try {
    proc.kill(signal);
  } catch {
    // ignore
  }
}

function serverTreeAlive(proc) {
  if (!proc?.pid) return false;
  if (proc.__ownProcessGroup) {
    try {
      process.kill(-proc.pid, 0);
      return true;
    } catch (err) {
      return err?.code === 'EPERM';
    }
  }
  return proc.exitCode === null && proc.signalCode === null;
}

async function stopChildProcess(proc, graceMs = 2000) {
  if (!proc) return;
  // IMPORTANT for a detached server group: the tsx wrapper may already be dead
  // while its grandchild (the real HTTP server) is still alive in the group.
  if (!serverTreeAlive(proc)) return;
  signalServerTree(proc, 'SIGTERM');
  const graceDeadline = Date.now() + graceMs;
  while (Date.now() < graceDeadline) {
    await sleep(25);
    if (!serverTreeAlive(proc)) return;
  }
  signalServerTree(proc, 'SIGKILL');
  // Give the OS a moment to tear the group down so its pipe handles release.
  const killDeadline = Date.now() + 500;
  while (Date.now() < killDeadline) {
    await sleep(25);
    if (!serverTreeAlive(proc)) return;
  }
}

/**
 * Spawn the real app server on an ephemeral port and wait until GET / answers.
 * Returns the log sink alongside the process so the liveness watchdog can put
 * the last server output into a fatal error.
 */
async function startServerProcess() {
  const port = await allocateFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const tsxBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'tsx');

  const logRef = { text: '' };
  const serverProc = spawn(tsxBin, ['server.ts'], {
    cwd: REPO_ROOT,
    // Own process group on POSIX so stopChildProcess can kill the tsx wrapper
    // AND the node server grandchild it spawns (no orphans, no hanging pipes).
    detached: process.platform !== 'win32',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  serverProc.__ownProcessGroup = process.platform !== 'win32';
  const appendLog = (d) => {
    logRef.text = (logRef.text + d.toString('utf8')).slice(-4000);
  };
  serverProc.stdout.on('data', appendLog);
  serverProc.stderr.on('data', appendLog);

  const readyDeadline = Date.now() + 15_000;
  let serverReady = false;
  while (Date.now() < readyDeadline) {
    if (serverProc.exitCode !== null || serverProc.signalCode !== null) {
      throw new Error(
        `server.ts exited early (code=${serverProc.exitCode}, signal=${serverProc.signalCode}). Logs:\n${logRef.text}`
      );
    }
    try {
      const resp = await fetch(`${baseUrl}/`, {
        headers: { Connection: 'close' },
        signal: AbortSignal.timeout(1000),
      });
      if (resp.ok) {
        await resp.text();
        serverReady = true;
        break;
      }
    } catch {
      // retry
    }
    await sleep(80);
  }

  if (!serverReady) {
    signalServerTree(serverProc, 'SIGKILL');
    throw new Error(`Timed out waiting for server at ${baseUrl}. Logs:\n${logRef.text}`);
  }

  return { port, baseUrl, serverProc, logRef };
}

export class AppDriver {
  constructor({ port, baseUrl, serverProc, cdp, swiftshader = false, serverLog = null }) {
    this.port = port;
    this.baseUrl = baseUrl;
    this.serverProc = serverProc;
    this.cdp = cdp;
    this.swiftshader = swiftshader;
    this.serverLog = serverLog || { text: '' };
    this.closed = false;
    // Wave 93: latest liveness failure (Chrome or server death) for the
    // current browser/server epoch, plus waiters + listeners.
    this._fatalInfo = null;
    this._fatalWaiters = new Set();
    this._fatalListeners = new Set();
    this._offCdpFatal = null;
    this._serverWatch = null;
    this._attachServerWatch(serverProc);
    this._attachCdpWatch(cdp);
  }

  get fatalInfo() {
    return this._fatalInfo;
  }

  /** Resolves with the fatal info for the next (or already-happened) death. */
  get fatalPromise() {
    return this.nextFatal();
  }

  onFatal(fn) {
    if (this._fatalInfo) {
      try {
        fn(this._fatalInfo);
      } catch {
        // ignore listener error
      }
      return () => {};
    }
    this._fatalListeners.add(fn);
    return () => this._fatalListeners.delete(fn);
  }

  nextFatal() {
    if (this._fatalInfo) return Promise.resolve(this._fatalInfo);
    return new Promise((resolve) => this._fatalWaiters.add(resolve));
  }

  _reportFatal(info) {
    if (this.closed) return null;
    if (this._fatalInfo) return this._fatalInfo;
    const full = { at: Date.now(), ...info };
    this._fatalInfo = full;
    for (const resolve of [...this._fatalWaiters]) {
      try {
        resolve(full);
      } catch {
        // ignore
      }
    }
    this._fatalWaiters.clear();
    for (const fn of [...this._fatalListeners]) {
      try {
        fn(full);
      } catch {
        // ignore listener error
      }
    }
    return full;
  }

  _clearBrowserFatal() {
    // Only a browser-origin fatal is cleared by relaunching; a dead server
    // stays fatal until restartServer() succeeds.
    if (this._fatalInfo && String(this._fatalInfo.source || '').startsWith('chrome')) {
      this._fatalInfo = null;
    }
  }

  _attachCdpWatch(cdp) {
    if (this._offCdpFatal) {
      try {
        this._offCdpFatal();
      } catch {
        // ignore
      }
      this._offCdpFatal = null;
    }
    if (typeof cdp?.onFatal !== 'function') return;
    this._offCdpFatal = cdp.onFatal((info) => {
      // A late exit from an old browser after relaunchBrowser() must not
      // affect the current attempt: only the live client can report.
      if (this.closed || this.cdp !== cdp) return;
      this._reportFatal({ source: 'chrome', ...info });
    });
  }

  _detachServerWatch() {
    if (this._serverWatch) {
      this._serverWatch.proc.removeListener('exit', this._serverWatch.onExit);
      this._serverWatch.proc.removeListener('error', this._serverWatch.onError);
      this._serverWatch = null;
    }
  }

  _attachServerWatch(proc) {
    this._detachServerWatch();
    if (!proc) return;
    const onExit = (code, signal) => {
      if (this.closed || this.serverProc !== proc) return;
      this._reportFatal({
        source: 'server',
        message: `server exited (code=${code}, signal=${signal})`,
        code,
        signal,
        log: this.serverLog.text.slice(-2000),
      });
    };
    const onError = (err) => {
      if (this.closed || this.serverProc !== proc) return;
      this._reportFatal({
        source: 'server',
        message: `server process error: ${err?.message || String(err)}`,
        error: String(err?.stack || err),
        log: this.serverLog.text.slice(-2000),
      });
    };
    proc.on('exit', onExit);
    proc.on('error', onError);
    this._serverWatch = { proc, onExit, onError };
  }

  static async start({ build = false, swiftshader = false } = {}) {
    const distIndex = path.join(REPO_ROOT, 'dist', 'index.html');
    const needsBuild = build || !(await fileExists(distIndex));
    if (needsBuild) {
      const res = spawnSync('npm', ['run', 'build'], {
        cwd: REPO_ROOT,
        stdio: 'pipe',
        encoding: 'utf8',
      });
      if (res.status !== 0) {
        throw new Error(`npm run build failed (exit ${res.status}):\n${res.stderr || res.stdout}`);
      }
    }

    const { port, baseUrl, serverProc, logRef } = await startServerProcess();
    let cdp;
    try {
      cdp = await CdpClient.launch({ swiftshader });
    } catch (err) {
      try {
        signalServerTree(serverProc, 'SIGTERM');
      } catch {
        // ignore
      }
      throw err;
    }

    return new AppDriver({ port, baseUrl, serverProc, cdp, swiftshader, serverLog: logRef });
  }

  async relaunchBrowser() {
    if (this.closed) throw new Error('AppDriver is closed');
    this._offCdpFatal?.();
    this._offCdpFatal = null;
    const old = this.cdp;
    this.cdp = null;
    await old?.close().catch(() => {});
    // A new browser epoch: an old-browser fatal no longer applies.
    this._clearBrowserFatal();
    const cdp = await CdpClient.launch({ swiftshader: this.swiftshader });
    this.cdp = cdp;
    this._attachCdpWatch(cdp);
    return cdp;
  }

  async restartServer() {
    if (this.closed) throw new Error('AppDriver is closed');
    this._detachServerWatch();
    const old = this.serverProc;
    this.serverProc = null;
    await stopChildProcess(old, 2000);
    if (this._fatalInfo && this._fatalInfo.source === 'server') this._fatalInfo = null;
    const server = await startServerProcess();
    this.port = server.port;
    this.baseUrl = server.baseUrl;
    this.serverProc = server.serverProc;
    this.serverLog = server.logRef;
    this._attachServerWatch(server.serverProc);
    return { port: this.port, baseUrl: this.baseUrl };
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    this._offCdpFatal?.();
    this._offCdpFatal = null;
    this._detachServerWatch();

    await this.cdp?.close().catch(() => {});
    await stopChildProcess(this.serverProc, 2000);
  }

  async resetAndBoot(
    urlQuery = '?autostart=1',
    { clearStorage = true, reducedMotion = false, unlockStage = null } = {}
  ) {
    await this.cdp.setReducedMotion(reducedMotion);
    const normalizedQuery =
      urlQuery && !urlQuery.startsWith('?') && !urlQuery.startsWith('/')
        ? `?${urlQuery}`
        : urlQuery || '';
    const targetUrl = `${this.baseUrl}/${normalizedQuery}`;

    const loc = await this.cdp
      .evaluate(() => ({
        origin: window.location.origin,
        href: window.location.href,
        hasStorage: localStorage.length > 0 || sessionStorage.length > 0,
      }))
      .catch(() => ({ origin: '', href: '', hasStorage: false }));

    if (loc.origin !== this.baseUrl) {
      this.cdp.clearErrors();
      await this.cdp.navigate(targetUrl);
      if (clearStorage) {
        const had = await this.cdp
          .evaluate(() => {
            const any = localStorage.length > 0 || sessionStorage.length > 0;
            if (any) {
              localStorage.clear();
              sessionStorage.clear();
            }
            return any;
          })
          .catch(() => false);
        if (had) {
          await this.reload();
        }
      }
    } else {
      if (clearStorage) {
        await this.cdp.evaluate(() => {
          try {
            localStorage.clear();
            sessionStorage.clear();
          } catch {
            // ignore
          }
        });
      }
      this.cdp.clearErrors();
      if (loc.href === targetUrl) {
        await this.reload();
      } else {
        await this.cdp.navigate(targetUrl);
      }
      if (clearStorage) {
        // App.tsx flushes autosave on pagehide when navigating away from 'playing';
        // clear again once on the fresh page so TitleScreen sees clean storage.
        const flushedOnUnload = await this.cdp
          .evaluate(() => {
            const any = localStorage.length > 0 || sessionStorage.length > 0;
            if (any) {
              localStorage.clear();
              sessionStorage.clear();
            }
            return any;
          })
          .catch(() => false);
        if (flushedOnUnload) {
          await this.reload();
        }
      }
    }

    const expectedState = normalizedQuery.includes('autostart=1') ? 'playing' : 'title';
    await this.waitFor(
      (exp) => document.body?.dataset?.state === exp,
      8000,
      30,
      `Expected document.body.dataset.state === "${expectedState}"`,
      [expectedState]
    );
    await this.waitFor(
      () => document.querySelectorAll('button').length >= 1,
      5000,
      30,
      'Expected UI buttons mounted'
    );

    const targetStage =
      unlockStage ?? (normalizedQuery.includes('keepVetting=1') ? 'vetting' : 'hegemon');

    if (
      expectedState === 'playing' &&
      normalizedQuery.includes('autostart=1')
    ) {
      await this.dismissStartupModalsAndUnlockTheaters(targetStage);
    }

    // The unlock flow deletes the temporary archive (including its autosave)
    // after loading it. Whether the debounced autosave has re-finished writing
    // by then is a race, so flush it through the app's own pagehide handler:
    // tests that seed the saved campaign right after boot need it to exist.
    const hasSavedCampaign = await this.cdp
      .evaluate(() => {
        try {
          const raw = localStorage.getItem('lex_atlantis_imperium_slots_v2');
          return Boolean(raw && JSON.parse(raw)?.autosave?.payload?.campaign);
        } catch {
          return false;
        }
      })
      .catch(() => false);
    // Only a playing/autostart boot has a campaign to autosave; on the title
    // screen no autosave exists by design, so do not wait for one there.
    if (expectedState === 'playing' && !hasSavedCampaign) {
      await this.cdp.evaluate(() => window.dispatchEvent(new Event('pagehide'))).catch(() => {});
      await this.waitFor(
        () => Boolean(localStorage.getItem('lex_atlantis_imperium_slots_v2')),
        3000,
        30,
        'autosave did not flush after boot'
      );
    }
  }

  async dismissStartupModalsAndUnlockTheaters(targetStage = 'hegemon') {
    // 1. Dismiss ImperialBriefingModal / BattleSummary / CompanionChatDrawer if auto-opened on mount
    if (await this.hasButton(/^Accept the Assignment$/i)) {
      await this.clickButton(/^Accept the Assignment$/i);
      await this.waitFor(
        () =>
          Array.from(document.querySelectorAll('button')).some((b) =>
            /Return to the Imperium/i.test((b.textContent || '').trim())
          ),
        3000,
        25,
        'Expected Return to the Imperium button after accepting briefing'
      ).catch(() => {});
    }
    if (await this.hasButton(/^Return to the Imperium$/i)) {
      await this.clickButton(/^Return to the Imperium$/i);
    }
    if (await this.hasButton(/^Acknowledge & Close$/i)) {
      await this.clickButton(/^Acknowledge & Close$/i);
    }

    if (targetStage === 'vetting') {
      if (await this.hasButton(/^Close companion$/i)) {
        await this.clickButton(/^Close companion$/i);
      }
      return;
    }

    // 2. Advance campaign cleanly to targetStage via Save/Load Archive (honoring saveSystem.ts deriveProgressionStage)
    const desiredNavRegex =
      targetStage === 'citizen' ? /^Skills/i : /^War Table$/i;
    const stageOrder = ['vetting', 'citizen', 'magistrate', 'domus', 'hegemon'];
    const currentStage = await this.cdp.evaluate(
      () => document.querySelector('[data-testid="progression-stage-badge"]')?.getAttribute('data-stage') || 'vetting'
    );
    const alreadyUnlocked =
      stageOrder.indexOf(currentStage) >= stageOrder.indexOf(targetStage) &&
      (await this.hasButton(desiredNavRegex, 'nav[aria-label="Campaign Theaters"]'));
    if (!alreadyUnlocked) {
      // The world-first trial bubble is also role="dialog"; target the ledger
      // modal by its own label so the stage-unlock Save/Load flow is unambiguous.
      const ledgerDialog = '[aria-labelledby="save-load-modal-title"]';
      await this.clickButton(/^Save$/i);
      await this.waitFor(
        (selector) => Boolean(document.querySelector(selector)),
        4000,
        25,
        'Expected SaveLoadModal dialog to open',
        [ledgerDialog]
      );
      if (await this.hasButton(/^Save Here$/i, ledgerDialog)) {
        await this.clickButton(/^Save Here$/i, ledgerDialog);
      } else if (await this.hasButton(/^Overwrite$/i, ledgerDialog)) {
        await this.clickButton(/^Overwrite$/i, ledgerDialog);
      }
      await this.cdp.evaluate((stage) => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const archive = JSON.parse(raw);
        const rec = archive.slot_1;
        if (!rec || !rec.payload || !rec.payload.campaign) return;
        const camp = rec.payload.campaign;
        if (camp.vetting) {
          camp.vetting.duelWon = true;
          camp.vetting.completed = true;
          const inq = Array.isArray(camp.vetting.inquiries) ? camp.vetting.inquiries : [];
          camp.vetting.passedInquiryIds = inq.map((q) => q.id);
        }
        if (stage === 'citizen') {
          camp.unlockedOfficeIds = ['aspirans', 'civis'];
          camp.currentOfficeId = 'civis';
          camp.dominance = Math.max(20, Math.min(25, camp.dominance || 20));
        } else if (stage === 'magistrate') {
          camp.unlockedOfficeIds = ['aspirans', 'civis', 'vetting_agent'];
          camp.currentOfficeId = 'vetting_agent';
          camp.dominance = Math.max(26, camp.dominance || 26);
        } else if (stage === 'domus') {
          camp.unlockedOfficeIds = ['aspirans', 'civis', 'vetting_agent', 'legifer'];
          camp.currentOfficeId = 'legifer';
          camp.dominance = Math.max(32, camp.dominance || 32);
        } else {
          // 'hegemon' unlocks all theaters, Polity sub-tabs, and Swarms without replacing companion with Imperator rules
          camp.unlockedOfficeIds = [
            'aspirans',
            'civis',
            'vetting_agent',
            'legifer',
            'consiliarius_ethicorum',
          ];
          camp.currentOfficeId = 'consiliarius_ethicorum';
          camp.dominance = Math.max(52, camp.dominance || 52);
          camp.dinarii = Math.max(600, camp.dinarii || 600);
        }
        if (camp.assignedMission && camp.assignedMission.status === 'offered') {
          camp.assignedMission.status = 'accepted';
        }
        localStorage.setItem(key, JSON.stringify(archive));
      }, targetStage);
      await this.clickButton(/^Load$/i, ledgerDialog);
      await this.waitFor(
        (selector) => !document.querySelector(selector),
        4000,
        25,
        'Expected SaveLoadModal dialog to close after Load',
        [ledgerDialog]
      );
      await this.waitFor(
        (src, flags) => {
          const re = new RegExp(src, flags);
          const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
          return (
            Boolean(nav) &&
            Array.from(nav.querySelectorAll('button')).some((b) =>
              re.test((b.textContent || '').trim())
            )
          );
        },
        4000,
        25,
        `Expected Campaign Theaters nav to unlock ${targetStage} tabs`,
        [desiredNavRegex.source, desiredNavRegex.flags]
      );
      // Clear temporary slot_1 seeded solely for unlocking theaters so save/load E2E tests see clean storage
      await this.cdp.evaluate(() => {
        localStorage.removeItem('lex_atlantis_imperium_slots_v2');
      });
    }

    // 3. Dismiss auto-opened CompanionChatDrawer or ImperialBriefingModal if triggered upon promotion
    if (await this.hasButton(/^Return to the Imperium$/i)) {
      await this.clickButton(/^Return to the Imperium$/i);
    }
    if (await this.hasButton(/^Accept the Assignment$/i)) {
      await this.clickButton(/^Accept the Assignment$/i);
      if (await this.hasButton(/^Return to the Imperium$/i)) {
        await this.clickButton(/^Return to the Imperium$/i);
      }
    }
    if (await this.hasButton(/^Close companion$/i)) {
      await this.clickButton(/^Close companion$/i);
    }
  }

  async setReducedMotion(enabled) {
    await this.cdp.setReducedMotion(enabled);
  }

  async reload() {
    let resolveLoad;
    const loadPromise = new Promise((resolve) => {
      resolveLoad = resolve;
    });
    const off = this.cdp.on('Page.loadEventFired', () => resolveLoad());
    try {
      await this.cdp.send('Page.reload', { ignoreCache: false }, 15_000);
      await Promise.race([
        loadPromise,
        sleep(15_000),
        this.cdp.fatalPromise.then((info) => {
          throw new LivenessError(info, 'Page.reload aborted');
        }),
      ]);
    } finally {
      off();
    }
    await this.waitFor(
      () => document.readyState === 'complete' && Boolean(document.body?.dataset?.state),
      8000,
      30,
      'Page did not finish reloading'
    );
  }

  async checkWebGlErrors() {
    return await this.cdp.evaluate(() => {
      const canvases = Array.from(document.querySelectorAll('canvas'));
      const errors = [];
      for (let i = 0; i < canvases.length; i++) {
        const c = canvases[i];
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) continue;
        if (typeof gl.isContextLost === 'function' && gl.isContextLost()) {
          errors.push(`canvas[${i}]: WebGL context lost`);
          continue;
        }
        const err = gl.getError();
        if (err !== 0) {
          errors.push(`canvas[${i}]: gl.getError() === ${err}`);
        }
      }
      return errors;
    });
  }

  async clearErrorsAndAssertClean(contextLabel = 'assertClean') {
    await this.assertNoBrowserErrors(contextLabel);
    this.cdp.clearErrors();
  }

  async assertNoBrowserErrors(contextLabel = 'runtime') {
    const { consoleErrors, exceptions } = this.cdp.getErrors();
    const glErrors = await this.checkWebGlErrors().catch(() => []);
    if (consoleErrors.length > 0 || exceptions.length > 0 || glErrors.length > 0) {
      throw new Error(
        `[${contextLabel}] Browser/WebGL errors detected:\n` +
          `console.error: ${JSON.stringify(consoleErrors)}\n` +
          `exceptions: ${JSON.stringify(exceptions)}\n` +
          `webgl: ${JSON.stringify(glErrors)}`
      );
    }
  }

  async waitFor(fnOrExpr, timeoutMs = 6000, pollMs = 40, message = 'waitFor timed out', args = []) {
    const deadline = Date.now() + timeoutMs;
    let lastErr = null;
    while (Date.now() < deadline) {
      const fatalBeforePoll = this.cdp?.fatalInfo || this.fatalInfo;
      if (fatalBeforePoll) throw new LivenessError(fatalBeforePoll, `waitFor "${message}" aborted`);
      try {
        const val = await this.cdp.evaluate(fnOrExpr, ...args);
        if (val) return val;
      } catch (err) {
        // Wave 93: a dead browser/server is terminal. Never keep polling until
        // the (much larger) "nothing appeared" deadline.
        if (err?.liveness === true) throw err;
        const fatal = this.cdp?.fatalInfo || this.fatalInfo;
        if (fatal) throw new LivenessError(fatal, `waitFor "${message}" aborted`);
        lastErr = err;
      }
      await sleep(pollMs);
    }
    throw new Error(
      `${message} (after ${timeoutMs}ms)${lastErr ? ` [lastErr: ${lastErr.message}]` : ''}`
    );
  }

  async getElementRect(selector) {
    return await this.cdp.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, cx: r.x + r.width / 2, cy: r.y + r.height / 2 };
    }, selector);
  }

  async clickElementFromEval(finderFn, args = [], errorLabel = 'Element not found') {
    const pos = await this.cdp.evaluate(
      (fnStr, fnArgs) => {
        const finder = eval(`(${fnStr})`);
        const el = finder(...fnArgs);
        if (!el) return { found: false };
        if (el.disabled) return { found: true, disabled: true, text: el.textContent?.trim() };
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        return {
          found: true,
          disabled: false,
          x: r.x + r.width / 2,
          y: r.y + r.height / 2,
          text: el.textContent?.trim() || el.getAttribute('aria-label') || '',
        };
      },
      finderFn.toString(),
      args
    );

    if (!pos?.found) {
      throw new Error(`${errorLabel}: target not found`);
    }
    if (pos.disabled) {
      throw new Error(`${errorLabel}: target "${pos.text}" is disabled`);
    }
    await this.cdp.mouseClick(pos.x, pos.y);
    return pos;
  }

  async clickNavTab(labelRegex) {
    const spec = toRegexSpec(labelRegex);
    const effectiveSource =
      spec.source === '^Vetting$' ? '^(Vetting.*|Polity)$' : spec.source;
    await this.clickElementFromEval(
      (src, flags) => {
        const re = new RegExp(src, flags);
        const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
        if (!nav) return null;
        const btns = Array.from(nav.querySelectorAll('button'));
        return btns.find((b) => re.test((b.textContent || '').trim())) || null;
      },
      [effectiveSource, spec.flags],
      `clickNavTab(${effectiveSource})`
    );
  }

  async clickButton(textRegex, rootSelector = 'body') {
    const spec = toRegexSpec(textRegex);
    return await this.clickElementFromEval(
      (src, flags, rootSel) => {
        const re = new RegExp(src, flags);
        const root = document.querySelector(rootSel) || document.body;
        const btns = Array.from(root.querySelectorAll('button'));
        return (
          btns.find((b) => {
            const rect = b.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return false;
            const txt = (b.textContent || '').trim();
            const aria = (b.getAttribute('aria-label') || '').trim();
            return re.test(txt) || (aria && re.test(aria));
          }) || null
        );
      },
      [spec.source, spec.flags, rootSelector],
      `clickButton(${spec.source})`
    );
  }

  /**
   * Wave 7: a running arena show is a full-screen fixed overlay (z-70) that
   * covers the HUD Save button and the Save & Load modal (z-50). Tests that
   * must load a rewritten autosave while the show is mounted cannot pointer-hit
   * those controls, so activate the real buttons through their own click
   * handlers. This is still the app's real UI path (no engine shortcut); it
   * only skips the pointer hit-test that the arena overlay intercepts.
   */
  async activateButtonByText(textRegex, rootSelector = 'body') {
    const spec = toRegexSpec(textRegex);
    const result = await this.cdp.evaluate(
      (src, flags, rootSel) => {
        const re = new RegExp(src, flags);
        const root = document.querySelector(rootSel) || document.body;
        const btn = Array.from(root.querySelectorAll('button')).find(
          (b) => re.test((b.textContent || '').trim()) || re.test((b.getAttribute('aria-label') || '').trim())
        );
        if (!btn) return { found: false };
        if (btn.disabled) return { found: true, disabled: true, text: (btn.textContent || '').trim().slice(0, 60) };
        btn.click();
        return { found: true, disabled: false, text: (btn.textContent || '').trim().slice(0, 60) };
      },
      spec.source,
      spec.flags,
      rootSelector
    );
    if (!result?.found) {
      throw new Error(`activateButtonByText(${spec.source}): button not found in ${rootSelector}`);
    }
    if (result.disabled) {
      throw new Error(`activateButtonByText(${spec.source}): button "${result.text}" is disabled`);
    }
    return result;
  }

  async hasButton(textRegex, rootSelector = 'body') {
    const spec = toRegexSpec(textRegex);
    return await this.cdp.evaluate(
      (src, flags, rootSel) => {
        const re = new RegExp(src, flags);
        const root = document.querySelector(rootSel) || document.body;
        return Array.from(root.querySelectorAll('button')).some((b) => {
          const rect = b.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return false;
          const txt = (b.textContent || '').trim();
          const aria = (b.getAttribute('aria-label') || '').trim();
          return re.test(txt) || (aria && re.test(aria));
        });
      },
      spec.source,
      spec.flags,
      rootSelector
    );
  }

  async clickSelector(selector) {
    return await this.clickElementFromEval(
      (sel) => document.querySelector(sel),
      [selector],
      `clickSelector(${selector})`
    );
  }

  async hoverSelector(selector) {
    const pos = await this.getElementRect(selector);
    if (!pos) throw new Error(`hoverSelector(${selector}): not found`);
    await this.cdp.mouseMove(pos.cx, pos.cy);
    return pos;
  }

  // ---- 3D AP Tactical Combat Helpers (CombatArena3D) ----

  async waitForCombatArenaReady() {
    await this.waitFor(
      () => Boolean(document.querySelector('[data-testid="combat-arena-3d"]')),
      8000,
      30,
      'CombatArena3D did not mount'
    );
    await this.waitForCanvasReady(COMBAT_CANVAS_SELECTOR, 240, 200);
  }

  async launchSkirmish() {
    await this.clickNavTab(/^War Table$/i);
    await this.clickButton(/Assassinate Chief Regulator/i);
    await this.waitForCombatArenaReady();
  }

  async launchGladiatorGames() {
    await this.clickNavTab(/^(Polity|Vetting.*)$/i);
    await this.clickSelector('[data-testid="polity-subtab-arena"]');
    await this.clickSelector('[data-testid="arena-gladiator-games-btn"]');
    await this.waitForCombatArenaReady();
  }

  /**
   * Wave 7: open the gladiator show without blocking on the WebGL canvas.
   * The real-time show starts after its intro card and the pre-fight wager dock
   * only stays open until the first fall, so tests that stake before that fall
   * must act on the DOM immediately instead of waiting for a software-GL canvas
   * to finish its first paint. Callers wait for their own arena surfaces.
   */
  async launchGladiatorGamesWatch() {
    await this.clickNavTab(/^(Polity|Vetting.*)$/i);
    await this.clickSelector('[data-testid="polity-subtab-arena"]');
    await this.clickSelector('[data-testid="arena-gladiator-games-btn"]');
  }

  /**
   * Pause a live arena show from its show-bill header (a real control, not a
   * test hook) so the real-time clock stops while a test inspects or rewrites
   * the bout. Waits until the button reports data-paused="true".
   */
  async pauseArenaShow() {
    await this.waitFor(
      () => Boolean(document.querySelector('[data-testid="combat-arena-3d"] [data-testid="spectacle-pause"]')),
      4000,
      20,
      'arena show did not render its spectacle-pause control'
    );
    const paused = await this.cdp.evaluate(
      () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true'
    );
    if (!paused) {
      await this.clickSelector('[data-testid="spectacle-pause"]');
    }
    await this.waitFor(
      () => document.querySelector('[data-testid="spectacle-pause"]')?.getAttribute('data-paused') === 'true',
      3000,
      20,
      'Pause did not hold the arena show'
    );
  }

  async launchSiege() {
    await this.clickNavTab(/^War Table$/i);
    await this.clickButton(/Launch 3D AP Tactical Siege/i);
    await this.waitForCombatArenaReady();
  }

  async launchAlleyBrawl() {
    await this.clickNavTab(/^(Polity|Vetting.*)$/i);
    await this.clickSelector('[data-testid="polity-alley-brawl-btn"]');
    await this.waitForCombatArenaReady();
  }

  async launchVettingDuel() {
    // World-first Trial: prefer the in-world Regula Octava CTA. Legacy tests
    // may boot with 0/4 inquiries; complete them in the speech bubble first.
    let cta = await this.cdp.evaluate(() => ({
      legacy: Boolean(document.querySelector('[data-testid="vetting-duel-cta"]')),
      world: Boolean(document.querySelector('[data-testid="vetting-duel-cta-world"]')),
    }));
    if (!cta.legacy && !cta.world) {
      await this.completeVettingInquiries();
      cta = await this.cdp.evaluate(() => ({
        legacy: Boolean(document.querySelector('[data-testid="vetting-duel-cta"]')),
        world: Boolean(document.querySelector('[data-testid="vetting-duel-cta-world"]')),
      }));
    }
    if (cta.world) {
      await this.clickSelector('[data-testid="vetting-duel-cta-world"]');
    } else {
      await this.clickSelector('[data-testid="vetting-duel-cta"]');
    }
    await this.waitForCombatArenaReady();
  }

  async getGridTiles() {
    return await this.cdp.evaluate(() => {
      const arena = document.querySelector('[data-testid="combat-arena-3d"]');
      if (!arena) return [];

      // Collect unit card summaries from Allied Squad and Hostile Intent Telegraphs
      const unitInfoByName = new Map();
      const cards = Array.from(arena.querySelectorAll('button')).filter((b) => {
        const tid = b.getAttribute('data-testid') || '';
        return !tid.startsWith('combat-tile-') && !tid.startsWith('combat-ability-');
      });
      for (const card of cards) {
        const txt = (card.textContent || '').trim();
        const img = card.querySelector('img');
        const altName = img?.getAttribute('alt')?.trim() || '';
        if (!altName) continue;
        const hpMatch = txt.match(/(?:HP\s+)?(\d+)\s*\/\s*(\d+)/i);
        const shdMatch = txt.match(/\+(\d+)\s*(?:SHD)?/i);
        const primes = ['OILED', 'FROSTED', 'CHARGED', 'CORRUPTED'].filter((p) =>
          new RegExp(`\\b${p}\\b`, 'i').test(txt)
        );
        const stunned = /STUNNED\b/i.test(txt);
        unitInfoByName.set(altName, {
          hp: hpMatch ? Number(hpMatch[1]) : null,
          maxHp: hpMatch ? Number(hpMatch[2]) : null,
          shield: shdMatch ? Number(shdMatch[1]) : 0,
          prime: primes[0] || null,
          stunned,
          cardText: txt,
        });
      }

      const tiles = Array.from(arena.querySelectorAll('button[data-testid^="combat-tile-"]'));
      return tiles.map((btn) => {
        const x = Number(btn.getAttribute('data-tile-x') ?? -1);
        const y = Number(btn.getAttribute('data-tile-y') ?? -1);
        const title = btn.getAttribute('title') || '';
        // Format: "(x,y) Terrain — UnitName" or "(x,y) Terrain"
        const m = title.match(/^\(\d+,\d+\)\s+([^—]+?)(?:\s+—\s+(.+))?$/);
        const terrain = m ? m[1].trim() : '';
        const unitName = m?.[2] ? m[2].trim() : null;
        const uInfo = unitName ? unitInfoByName.get(unitName) : null;
        return {
          x,
          y,
          terrain,
          unitName,
          hp: uInfo?.hp ?? null,
          maxHp: uInfo?.maxHp ?? null,
          shield: uInfo?.shield ?? 0,
          prime: uInfo?.prime ?? null,
          stunned: uInfo?.stunned ?? false,
          ariaLabel: title,
          text: uInfo ? `${unitName} ${uInfo.cardText}` : (btn.textContent || '').trim(),
          floatingTexts: [],
          className: btn.className,
        };
      });
    });
  }

  async getTileInfo(x, y) {
    const tiles = await this.getGridTiles();
    return tiles.find((t) => t.x === x && t.y === y) || null;
  }

  async clickTile(x, y) {
    const info = await this.getTileInfo(x, y);
    if (!info?.unitName) {
      // Empty destination tile: activate Move Mode in CombatArena3D if enabled and not already active
      const moveState = await this.cdp.evaluate(() => {
        const btn = document.querySelector('[data-testid="combat-move-btn"]');
        if (!btn) return { exists: false };
        return {
          exists: true,
          disabled: Boolean(btn.disabled),
          active: /Cancel Move/i.test(btn.textContent || ''),
        };
      });
      if (moveState.exists && !moveState.disabled && !moveState.active) {
        await this.clickSelector('[data-testid="combat-move-btn"]');
      }
    }
    return await this.clickSelector(`[data-testid="combat-tile-${x}-${y}"]`);
  }

  async hoverTile(x, y) {
    return await this.hoverSelector(`[data-testid="combat-tile-${x}-${y}"]`);
  }

  async clickAbility(index1BasedOrRegex) {
    if (typeof index1BasedOrRegex === 'number') {
      return await this.clickButton(new RegExp(`^\\[${index1BasedOrRegex}\\]`), '[data-testid="combat-arena-3d"]');
    }
    return await this.clickButton(index1BasedOrRegex, '[data-testid="combat-arena-3d"]');
  }

  async clickCombatUnit(nameRegex) {
    const spec = nameRegex instanceof RegExp
      ? { source: nameRegex.source, flags: nameRegex.flags }
      : { source: String(nameRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags: 'i' };
    return await this.clickElementFromEval(
      (src, flags) => {
        const re = new RegExp(src, flags);
        const arena = document.querySelector('[data-testid="combat-arena-3d"]') || document.querySelector('main');
        if (!arena) return null;
        const btns = Array.from(arena.querySelectorAll('button'));
        return (
          btns.find((b) => {
            const tid = b.getAttribute('data-testid') || '';
            if (tid.startsWith('combat-tile-') || tid.startsWith('combat-ability-')) return false;
            const r = b.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) return false;
            const txt = (b.textContent || '').trim();
            return re.test(txt) && /\d+\/\d+\s*AP/i.test(txt);
          }) || null
        );
      },
      [spec.source, spec.flags],
      `clickCombatUnit(${spec.source})`
    );
  }

  async getCombatTurn() {
    return await this.cdp.evaluate(() => {
      const text = document.body.innerText || '';
      const m = text.match(/Turn\s+(\d+)/i);
      return m ? Number(m[1]) : 0;
    });
  }

  async getEnemyTelegraphsCount() {
    return await this.cdp.evaluate(() => {
      const m = (document.body.innerText || '').match(/Hostile Intent Telegraphs\s*\((\d+)\)/i);
      return m ? Number(m[1]) : -1;
    });
  }

  async getComboBanner() {
    return await this.cdp.evaluate(() => {
      const explicit = document.querySelector('[data-testid="combat-combo-banner"]');
      if (explicit) return (explicit.textContent || '').trim();
      const banners = Array.from(document.querySelectorAll('[role="status"]'));
      const hit = banners.find((b) => /Elemental Combo Detonated/i.test(b.textContent || ''));
      return hit ? (hit.textContent || '').trim() : null;
    });
  }

  async getCombatLogs() {
    const needsExpand = await this.cdp.evaluate(() => {
      const arena = document.querySelector('[data-testid="combat-arena-3d"]');
      if (!arena) return false;
      return !arena.querySelector('[role="log"]');
    });
    if (needsExpand) {
      await this.clickButton(/Battlefield Chronicle \(/i, '[data-testid="combat-arena-3d"]').catch(() => {});
    }
    return await this.cdp.evaluate(() => {
      const log = document.querySelector('[data-testid="combat-arena-3d"] [role="log"]');
      if (log) {
        return Array.from(log.children)
          .map((d) => (d.textContent || '').trim())
          .filter(Boolean);
      }
      const headings = Array.from(document.querySelectorAll('h3'));
      const h = headings.find((el) => /Battlefield Chronicle/i.test(el.textContent || ''));
      if (!h || !h.parentElement) return [];
      return Array.from(h.parentElement.querySelectorAll('div > div'))
        .map((d) => (d.textContent || '').trim())
        .filter(Boolean);
    });
  }

  // ---- DOM / CSS / WAAPI Animation Sampling ----

  async sampleDomAnimations(selector, durationMs = 340) {
    return await this.cdp.evaluate(
      (sel, durMs) => {
        return new Promise((resolve) => {
          const root = document.querySelector(sel);
          if (!root) {
            resolve({ found: false });
            return;
          }

          const start = performance.now();
          const initialNodes = new Set(Array.from(root.querySelectorAll('*')));
          const seenTransient = new Set();
          const seenAnimations = new Map();
          const floatTexts = new Set();
          const elementBaseline = new Map();

          let sampleCount = 0;
          let maxRectDelta = 0;
          let maxOpacityDelta = 0;
          let transformChanges = 0;
          let filterChanges = 0;
          let nonIdleCssAnimCount = 0;
          let statusBannerSeen = false;

          const inspect = () => {
            sampleCount++;
            const curNodes = Array.from(root.querySelectorAll('*'));
            for (const el of curNodes) {
              if (!initialNodes.has(el)) {
                const tag = el.tagName.toLowerCase();
                const cls = typeof el.className === 'string' ? el.className : '';
                seenTransient.add(`${tag}.${cls.slice(0, 80)}`);
              }
              if (el.classList?.contains('animate-float-damage')) {
                const t = (el.textContent || '').trim();
                if (t) floatTexts.add(t);
              }

              const cs = getComputedStyle(el);
              const animName = cs.animationName;
              if (animName && animName !== 'none') {
                nonIdleCssAnimCount++;
              }

              const r = el.getBoundingClientRect();
              const snap = {
                x: r.x,
                y: r.y,
                w: r.width,
                h: r.height,
                transform: cs.transform,
                opacity: parseFloat(cs.opacity || '1'),
                filter: cs.filter,
              };

              if (!elementBaseline.has(el)) {
                elementBaseline.set(el, snap);
              } else {
                const b = elementBaseline.get(el);
                const dx = Math.abs(snap.x - b.x);
                const dy = Math.abs(snap.y - b.y);
                const d = Math.max(dx, dy);
                if (d > maxRectDelta) maxRectDelta = d;
                const opD = Math.abs(snap.opacity - b.opacity);
                if (opD > maxOpacityDelta) maxOpacityDelta = opD;
                if (snap.transform !== b.transform) transformChanges++;
                if (snap.filter !== b.filter) filterChanges++;
              }
            }

            if (typeof document.getAnimations === 'function') {
              for (const anim of document.getAnimations({ subtree: true })) {
                const tgt = anim.effect && 'target' in anim.effect ? anim.effect.target : null;
                if (tgt && (root === tgt || root.contains(tgt))) {
                  const name = anim.animationName || anim.id || 'waapi';
                  if (anim.playState === 'running' || anim.playState === 'finished') {
                    seenAnimations.set(name, {
                      name,
                      playState: anim.playState,
                      currentTime: Math.round(Number(anim.currentTime || 0)),
                    });
                  }
                }
              }
            }

            if (document.querySelector('[role="status"]')) {
              statusBannerSeen = true;
            }

            if (performance.now() - start < durMs) {
              requestAnimationFrame(inspect);
            } else {
              resolve({
                found: true,
                sampleCount,
                elapsedMs: Math.round(performance.now() - start),
                activeAnimations: Array.from(seenAnimations.values()),
                animCount: seenAnimations.size,
                nonIdleCssAnimCount,
                maxRectDelta,
                maxOpacityDelta,
                transformChanges,
                filterChanges,
                transientNodes: Array.from(seenTransient),
                transientNodeCount: seenTransient.size,
                floatingDamageTexts: Array.from(floatTexts),
                statusBannerSeen,
              });
            }
          };

          requestAnimationFrame(inspect);
        });
      },
      selector,
      durationMs
    );
  }

  /**
   * Starts an in-page rAF animation observer BEFORE executing actionAsyncFn(),
   * so transient frame-0 animations (220ms hitFlash, 260ms boardShake, 300ms move, 500ms defeat)
   * are captured reliably without race conditions.
   */
  async triggerAndSampleDom(actionAsyncFn, selector, durationMs = 450) {
    await this.cdp.evaluate(
      (sel, durMs) => {
        const root = document.querySelector(sel);
        const start = performance.now();
        const initialNodes = root ? new Set(Array.from(root.querySelectorAll('*'))) : new Set();
        const seenTransient = new Set();
        const seenAnimations = new Map();
        const floatTexts = new Set();
        const elementBaseline = new Map();
        const timelineChanges = [];
        let lastLogCount = 0;

        let sampleCount = 0;
        let maxRectDelta = 0;
        let maxOpacityDelta = 0;
        let transformChanges = 0;
        let filterChanges = 0;
        let rootTransformChanges = 0;
        let nonIdleCssAnimCount = 0;

        if (root) {
          for (const el of Array.from(root.querySelectorAll('*'))) {
            const cs = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            elementBaseline.set(el, {
              x: r.x,
              y: r.y,
              transform: cs.transform,
              opacity: parseFloat(cs.opacity || '1'),
              filter: cs.filter,
            });
          }
          const rcs = getComputedStyle(root);
          elementBaseline.set(root, {
            x: root.getBoundingClientRect().x,
            y: root.getBoundingClientRect().y,
            transform: rcs.transform,
            opacity: parseFloat(rcs.opacity || '1'),
            filter: rcs.filter,
          });
        }

        window.__e2eDomSampleDone = false;
        window.__e2eDomSampleResult = null;

        const step = () => {
          sampleCount++;
          const curRoot = document.querySelector(sel);
          if (curRoot) {
            const rcs = getComputedStyle(curRoot);
            const rb = elementBaseline.get(curRoot);
            if (rb && rcs.transform !== rb.transform) rootTransformChanges++;
            if (rcs.animationName && rcs.animationName !== 'none') nonIdleCssAnimCount++;

            const nodes = Array.from(curRoot.querySelectorAll('*'));
            for (const el of nodes) {
              if (!initialNodes.has(el)) {
                const tag = el.tagName.toLowerCase();
                const cls = typeof el.className === 'string' ? el.className : '';
                seenTransient.add(`${tag}.${cls.slice(0, 80)}`);
              }
              if (el.classList?.contains('animate-float-damage')) {
                const t = (el.textContent || '').trim();
                if (t) floatTexts.add(t);
              }
              const cs = getComputedStyle(el);
              if (cs.animationName && cs.animationName !== 'none') nonIdleCssAnimCount++;
              const r = el.getBoundingClientRect();
              const snap = {
                x: r.x,
                y: r.y,
                transform: cs.transform,
                opacity: parseFloat(cs.opacity || '1'),
                filter: cs.filter,
              };
              const b = elementBaseline.get(el);
              if (!b) {
                elementBaseline.set(el, snap);
              } else {
                const d = Math.max(Math.abs(snap.x - b.x), Math.abs(snap.y - b.y));
                if (d > maxRectDelta) maxRectDelta = d;
                const opD = Math.abs(snap.opacity - b.opacity);
                if (opD > maxOpacityDelta) maxOpacityDelta = opD;
                if (snap.transform !== b.transform) transformChanges++;
                if (snap.filter !== b.filter) filterChanges++;
              }
            }
          }

          if (typeof document.getAnimations === 'function') {
            for (const anim of document.getAnimations({ subtree: true })) {
              const tgt = anim.effect && 'target' in anim.effect ? anim.effect.target : null;
              if (curRoot && tgt && (curRoot === tgt || curRoot.contains(tgt))) {
                const name = anim.animationName || anim.id || 'waapi';
                seenAnimations.set(name, {
                  name,
                  playState: anim.playState,
                  currentTime: Math.round(Number(anim.currentTime || 0)),
                });
              }
            }
          }

          // Track enemy HP/log updates over time for sequential enemy playback verification
          const occupiedLabels = curRoot
            ? Array.from(curRoot.querySelectorAll('button'))
                .map((b) => b.getAttribute('aria-label') || '')
                .filter((a) => a.includes('occupied by'))
                .join('|')
            : '';
          if (timelineChanges.length === 0 || timelineChanges[timelineChanges.length - 1].state !== occupiedLabels) {
            timelineChanges.push({
              t: Math.round(performance.now() - start),
              state: occupiedLabels,
            });
          }
          lastLogCount = occupiedLabels.length;

          if (performance.now() - start < durMs) {
            requestAnimationFrame(step);
          } else {
            window.__e2eDomSampleResult = {
              found: Boolean(curRoot),
              sampleCount,
              elapsedMs: Math.round(performance.now() - start),
              activeAnimations: Array.from(seenAnimations.values()),
              animCount: seenAnimations.size,
              nonIdleCssAnimCount,
              maxRectDelta,
              maxOpacityDelta,
              transformChanges,
              filterChanges,
              rootTransformChanges,
              transientNodes: Array.from(seenTransient),
              transientNodeCount: seenTransient.size,
              floatingDamageTexts: Array.from(floatTexts),
              timelineChangesCount: timelineChanges.length,
              timelineTimestamps: timelineChanges.map((c) => c.t),
              _unused: lastLogCount,
            };
            window.__e2eDomSampleDone = true;
          }
        };

        requestAnimationFrame(step);
      },
      selector,
      durationMs
    );

    await actionAsyncFn();

    return await this.waitFor(
      () => (window.__e2eDomSampleDone ? window.__e2eDomSampleResult : null),
      durationMs + 4000,
      30,
      'triggerAndSampleDom timed out waiting for sampler'
    );
  }

  // ---- 3D Canvas & WebGL Helpers ----

  async getCanvasInfo(canvasSelector) {
    return await this.cdp.evaluate((sel) => {
      const canvas = document.querySelector(sel);
      if (!canvas) return { found: false };
      canvas.scrollIntoView({ block: 'center', inline: 'center' });
      const rect = canvas.getBoundingClientRect();
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      let glError = -1;
      let renderer = '';
      if (gl) {
        glError = gl.getError();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        }
      }
      const parentText = canvas.parentElement?.parentElement?.innerText || '';
      const hasFallbackText = /WebGL (?:rendering )?is unavailable/i.test(parentText);
      return {
        found: true,
        width: rect.width,
        height: rect.height,
        x: rect.x,
        y: rect.y,
        pageX: rect.x + window.scrollX,
        pageY: rect.y + window.scrollY,
        cx: rect.x + rect.width / 2,
        cy: rect.y + rect.height / 2,
        hasContext: Boolean(gl),
        contextLost: Boolean(gl && typeof gl.isContextLost === 'function' && gl.isContextLost()),
        glError,
        renderer,
        hasFallbackText,
      };
    }, canvasSelector);
  }

  async waitForCanvasReady(canvasSelector, minW = 240, minH = 200) {
    const info = await this.waitFor(
      async (sel, mw, mh) => {
        const c = document.querySelector(sel);
        if (!c) return null;
        const r = c.getBoundingClientRect();
        if (r.width < mw || r.height < mh) return null;
        return { width: r.width, height: r.height };
      },
      6000,
      40,
      `Canvas ${canvasSelector} did not reach ${minW}x${minH}`,
      [canvasSelector, minW, minH]
    );
    await sleep(60);
    return await this.getCanvasInfo(canvasSelector);
  }

  async captureCanvasPng(canvasSelector) {
    const info = await this.getCanvasInfo(canvasSelector);
    assert.ok(info.found, `Canvas not found: ${canvasSelector}`);
    assert.ok(info.width >= 100 && info.height >= 100, `Canvas too small: ${info.width}x${info.height}`);
    assert.ok(info.hasContext, `Canvas has no WebGL context: ${canvasSelector}`);
    assert.equal(info.contextLost, false, `WebGL context lost: ${canvasSelector}`);
    assert.equal(info.glError, 0, `WebGL error ${info.glError} on ${canvasSelector}`);
    assert.equal(info.hasFallbackText, false, `WebGL fallback error text shown`);
    return await this.cdp.captureScreenshot({
      x: info.pageX ?? info.x,
      y: info.pageY ?? info.y,
      width: info.width,
      height: info.height,
    });
  }

  async captureCanvasFrames(canvasSelector, count = 4, intervalMs = 260) {
    const frames = [];
    for (let i = 0; i < count; i++) {
      frames.push(await this.captureCanvasPng(canvasSelector));
      if (i + 1 < count) await sleep(intervalMs);
    }
    const summary = compareFrameSequence(frames, 8);
    return { frames, ...summary };
  }

  async dragCanvas(canvasSelector, dx = 120, dy = -40, steps = 10) {
    const info = await this.getCanvasInfo(canvasSelector);
    assert.ok(info.found, `dragCanvas: not found ${canvasSelector}`);
    await this.cdp.mouseDrag(info.cx, info.cy, info.cx + dx, info.cy + dy, steps, 12);
  }

  async wheelCanvas(canvasSelector, deltaY = 180) {
    const info = await this.getCanvasInfo(canvasSelector);
    assert.ok(info.found, `wheelCanvas: not found ${canvasSelector}`);
    await this.cdp.mouseMove(info.cx, info.cy);
    await this.cdp.mouseWheel(info.cx, info.cy, 0, deltaY);
  }

  async clickCanvas(canvasSelector, xRatio = 0.5, yRatio = 0.5) {
    const info = await this.getCanvasInfo(canvasSelector);
    assert.ok(info.found, `clickCanvas: not found ${canvasSelector}`);
    await this.cdp.mouseClick(info.x + info.width * xRatio, info.y + info.height * yRatio);
  }

  async doubleClickCanvas(canvasSelector, xRatio = 0.5, yRatio = 0.5) {
    const info = await this.getCanvasInfo(canvasSelector);
    assert.ok(info.found, `doubleClickCanvas: not found ${canvasSelector}`);
    await this.cdp.mouseDoubleClick(info.x + info.width * xRatio, info.y + info.height * yRatio);
  }

  async findAndClickSceneCombatControl(rootSelector = 'main') {
    const clicked = await this.cdp.evaluate((rootSel) => {
      const root = document.querySelector(rootSel) || document.body;
      const buttons = Array.from(root.querySelectorAll('button'));
      const includeRe = /\b(attack|strike|slash|cast\s+ability|skirmish|spar|volley|demonstrate\s+combat|combat\s+action|trigger\s+attack|sovereign\s+ability)\b/i;
      const excludeRe = /enter gladiator|crush frontier|gladiator arena fight|enter roman gladiator|alley brawl|launch tactical|amphitheatrum clash/i;
      const match = buttons.find((b) => {
        if (b.querySelector('img')) return false;
        const r = b.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0 || b.disabled) return false;
        const rawText = (b.textContent || '').trim();
        if (rawText.length > 64) return false;
        const text = `${rawText} ${b.getAttribute('aria-label') || ''} ${b.getAttribute('data-testid') || ''}`.trim();
        return includeRe.test(text) && !excludeRe.test(text);
      });
      if (!match) return null;
      match.scrollIntoView({ block: 'center', inline: 'center' });
      const r = match.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, text: (match.textContent || '').trim() };
    }, rootSelector);

    if (!clicked) return null;
    await this.cdp.mouseClick(clicked.x, clicked.y);
    return clicked;
  }

  async navigateToWorld3D() {
    await this.clickNavTab(/^3D Imperium$/i);
    return await this.waitForCanvasReady(WORLD_CANVAS_SELECTOR, 320, 320);
  }

  async navigateToCitadel(subTabRegex = /^History Analysis$/i) {
    await this.clickNavTab(/^Codex$/i);
    await this.clickButton(subTabRegex);
    return await this.waitForCanvasReady(CITADEL_CANVAS_SELECTOR, 300, 240);
  }

  async completeVettingInquiries() {
    // World-first Trial: answer Examinator-III in the 3D city's speech bubble.
    // The old Polity docket is read-only now and has no reply buttons.
    const hasLegacyButtons = await this.cdp.evaluate(() => {
      const sec = document.querySelector('[data-testid="vetting-trial-panel"]');
      if (!sec) return false;
      return Array.from(sec.querySelectorAll('[data-testid^="vetting-inquiry-"]')).some(
        (card) => card.querySelectorAll('button').length > 0,
      );
    });
    if (hasLegacyButtons) {
      for (let round = 0; round < 6; round++) {
        const clicked = await this.cdp.evaluate(() => {
          const sec =
            document.querySelector('[data-testid="vetting-trial-panel"]') ||
            document.querySelector('section[aria-label="Mission 1 Trial of Spirit Vetting"]');
          if (!sec) return false;
          const cards = Array.from(sec.querySelectorAll('[data-testid^="vetting-inquiry-"]'));
          for (const card of cards) {
            const btns = Array.from(card.querySelectorAll('button'));
            if (btns.length > 0) {
              btns[0].click();
              return true;
            }
          }
          return false;
        });
        if (!clicked) break;
        await sleep(40);
      }
      return;
    }

    const onWorld = await this.cdp.evaluate(() =>
      Boolean(document.querySelector('[data-testid="world3d-view"]')),
    );
    if (!onWorld) {
      await this.clickNavTab(/^3D Imperium$/i);
    }
    // "Face Examinator-III" is the approach hint when the hero is not in range.
    await this.cdp.evaluate(() => {
      const face = Array.from(
        document.querySelectorAll('[data-testid="vetting-approach-hint"] button'),
      ).find((button) => /Face Examinator/i.test(button.textContent || ''));
      face?.click();
    });
    await sleep(500);
    for (let step = 0; step < 14; step++) {
      const phase = await this.cdp.evaluate(() => ({
        duel: Boolean(document.querySelector('[data-testid="vetting-duel-bubble"]')),
        verdict: Boolean(document.querySelector('[data-testid="vetting-verdict-bubble"]')),
        choice: Boolean(document.querySelector('[data-testid="vetting-choice-0"]')),
      }));
      if (phase.duel) break;
      if (phase.verdict) {
        await this.cdp.evaluate(() =>
          document.querySelector('[data-testid="vetting-verdict-continue"]')?.click(),
        );
        await sleep(180);
        continue;
      }
      if (phase.choice) {
        await this.cdp.evaluate(() =>
          document.querySelector('[data-testid="vetting-choice-0"]')?.click(),
        );
        await sleep(180);
        continue;
      }
      await sleep(180);
    }
  }
}

export { analyzePng, compareFrameSequence, diffPng };
