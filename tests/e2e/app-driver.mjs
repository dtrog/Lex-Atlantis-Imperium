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
import { CdpClient } from './cdp-client.mjs';
import { analyzePng, compareFrameSequence, diffPng } from './png-diff.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..', '..');

export const WORLD_CANVAS_SELECTOR = 'main canvas';
export const CITADEL_CANVAS_SELECTOR =
  '[aria-label="Interactive 3D Atlantis Imperium Citadel Diorama"] canvas';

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

export class AppDriver {
  constructor({ port, baseUrl, serverProc, cdp, swiftshader = false }) {
    this.port = port;
    this.baseUrl = baseUrl;
    this.serverProc = serverProc;
    this.cdp = cdp;
    this.swiftshader = swiftshader;
    this.closed = false;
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

    const port = await allocateFreePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const tsxBin = path.join(REPO_ROOT, 'node_modules', '.bin', 'tsx');

    let serverLog = '';
    const serverProc = spawn(tsxBin, ['server.ts'], {
      cwd: REPO_ROOT,
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PORT: String(port),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    serverProc.stdout.on('data', (d) => {
      serverLog = (serverLog + d.toString('utf8')).slice(-4000);
    });
    serverProc.stderr.on('data', (d) => {
      serverLog = (serverLog + d.toString('utf8')).slice(-4000);
    });

    const readyDeadline = Date.now() + 15_000;
    let serverReady = false;
    while (Date.now() < readyDeadline) {
      if (serverProc.exitCode !== null) {
        throw new Error(
          `server.ts exited early (code=${serverProc.exitCode}). Logs:\n${serverLog}`
        );
      }
      try {
        const resp = await fetch(`${baseUrl}/`, { headers: { Connection: 'close' } });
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
      try {
        serverProc.kill('SIGKILL');
      } catch {
        // ignore
      }
      throw new Error(`Timed out waiting for server at ${baseUrl}. Logs:\n${serverLog}`);
    }

    let cdp;
    try {
      cdp = await CdpClient.launch({ swiftshader });
    } catch (err) {
      try {
        serverProc.kill('SIGTERM');
      } catch {
        // ignore
      }
      throw err;
    }

    return new AppDriver({ port, baseUrl, serverProc, cdp, swiftshader });
  }

  async relaunchBrowser() {
    await this.cdp.close().catch(() => {});
    this.cdp = await CdpClient.launch({ swiftshader: this.swiftshader });
  }

  async close() {
    if (this.closed) return;
    this.closed = true;

    await this.cdp.close().catch(() => {});

    if (this.serverProc.exitCode === null && this.serverProc.signalCode === null) {
      try {
        this.serverProc.kill('SIGTERM');
      } catch {
        // ignore
      }
      const exited = await Promise.race([
        new Promise((resolve) => this.serverProc.once('exit', () => resolve(true))),
        sleep(2000).then(() => false),
      ]);
      if (!exited && this.serverProc.exitCode === null) {
        try {
          this.serverProc.kill('SIGKILL');
        } catch {
          // ignore
        }
      }
    }
  }

  async resetAndBoot(
    urlQuery = '?autostart=1',
    { clearStorage = true, reducedMotion = false } = {}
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

    if (
      expectedState === 'playing' &&
      normalizedQuery.includes('autostart=1')
    ) {
      await this.dismissStartupModalsAndUnlockTheaters();
    }
  }

  async dismissStartupModalsAndUnlockTheaters() {
    // 1. Dismiss ImperialBriefingModal if auto-opened on mount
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

    // 2. If Campaign Theaters is still gated on Vetting — Trial of Spirit, unlock Civis theaters via Save/Load Archive
    const hasSkirmish = await this.hasButton(
      /^(Skirmish|Battle)$/i,
      'nav[aria-label="Campaign Theaters"]'
    );
    if (!hasSkirmish) {
      await this.clickButton(/^Save$/i);
      await this.waitFor(
        () => Boolean(document.querySelector('[role="dialog"]')),
        4000,
        25,
        'Expected SaveLoadModal dialog to open'
      );
      if (await this.hasButton(/^Save Here$/i, '[role="dialog"]')) {
        await this.clickButton(/^Save Here$/i, '[role="dialog"]');
      } else if (await this.hasButton(/^Overwrite$/i, '[role="dialog"]')) {
        await this.clickButton(/^Overwrite$/i, '[role="dialog"]');
      }
      await this.cdp.evaluate(() => {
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
        if (!Array.isArray(camp.unlockedOfficeIds)) {
          camp.unlockedOfficeIds = ['aspirans', 'civis'];
        } else if (!camp.unlockedOfficeIds.includes('civis')) {
          camp.unlockedOfficeIds.push('civis');
        }
        if (camp.currentOfficeId === 'aspirans') {
          camp.currentOfficeId = 'civis';
        }
        if (camp.assignedMission && camp.assignedMission.status === 'offered') {
          camp.assignedMission.status = 'accepted';
        }
        localStorage.setItem(key, JSON.stringify(archive));
      });
      await this.clickButton(/^Load$/i, '[role="dialog"]');
      await this.waitFor(
        () => !document.querySelector('[role="dialog"]'),
        4000,
        25,
        'Expected SaveLoadModal dialog to close after Load'
      );
      await this.waitFor(
        () => {
          const nav = document.querySelector('nav[aria-label="Campaign Theaters"]');
          return (
            Boolean(nav) &&
            Array.from(nav.querySelectorAll('button')).some((b) =>
              /^(Skirmish|Battle)$/i.test((b.textContent || '').trim())
            )
          );
        },
        4000,
        25,
        'Expected Campaign Theaters nav to unlock Skirmish tab'
      );
      // Clear temporary slot_1 seeded solely for unlocking theaters so save/load E2E tests see clean storage
      await this.cdp.evaluate(() => {
        localStorage.removeItem('lex_atlantis_imperium_slots_v2');
      });
    }

    // 3. Dismiss auto-opened CompanionChatDrawer or ImperialBriefingModal if triggered upon Civis promotion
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
      await Promise.race([loadPromise, sleep(15_000)]);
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
      try {
        const val = await this.cdp.evaluate(fnOrExpr, ...args);
        if (val) return val;
      } catch (err) {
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
      spec.source === '^Vetting$' ? '^(Vetting|Polity)$' : spec.source;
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

  // ---- Tactical Combat Helpers ----

  async launchSkirmish() {
    await this.clickNavTab(/^Skirmish$/i);
    await this.waitFor(
      () => Boolean(document.querySelector('[data-testid="tactical-grid"]')),
      5000,
      30,
      'Tactical grid did not mount after clicking Skirmish'
    );
  }

  async getGridTiles() {
    return await this.cdp.evaluate(() => {
      const grid = document.querySelector('[data-testid="tactical-grid"]');
      if (!grid) return [];
      return Array.from(grid.querySelectorAll('button')).map((btn) => {
        const aria = btn.getAttribute('aria-label') || '';
        const m = aria.match(/^Tile\s+(\d+),(\d+)\s+(\S+)(?:\s+occupied by\s+(.+?)\s+HP\s+(\d+)\s+of\s+(\d+))?/i);
        const floatSpans = Array.from(btn.querySelectorAll('.animate-float-damage')).map((s) =>
          (s.textContent || '').trim()
        );
        return {
          x: m ? Number(m[1]) : -1,
          y: m ? Number(m[2]) : -1,
          terrain: m ? m[3] : '',
          unitName: m?.[4] || null,
          hp: m?.[5] ? Number(m[5]) : null,
          maxHp: m?.[6] ? Number(m[6]) : null,
          ariaLabel: aria,
          text: (btn.textContent || '').trim(),
          floatingTexts: floatSpans,
          className: btn.className,
        };
      });
    });
  }

  async getTileInfo(x, y) {
    return await this.cdp.evaluate((tx, ty) => {
      const btn = document.querySelector(
        `[data-testid="tactical-grid"] button[aria-label^="Tile ${tx},${ty} "]`
      );
      if (!btn) return null;
      const aria = btn.getAttribute('aria-label') || '';
      const m = aria.match(/^Tile\s+(\d+),(\d+)\s+(\S+)(?:\s+occupied by\s+(.+?)\s+HP\s+(\d+)\s+of\s+(\d+))?/i);
      const floatSpans = Array.from(btn.querySelectorAll('.animate-float-damage')).map((s) =>
        (s.textContent || '').trim()
      );
      return {
        x: tx,
        y: ty,
        terrain: m ? m[3] : '',
        unitName: m?.[4] || null,
        hp: m?.[5] ? Number(m[5]) : null,
        maxHp: m?.[6] ? Number(m[6]) : null,
        ariaLabel: aria,
        text: (btn.textContent || '').trim(),
        floatingTexts: floatSpans,
      };
    }, x, y);
  }

  async clickTile(x, y) {
    return await this.clickSelector(
      `[data-testid="tactical-grid"] button[aria-label^="Tile ${x},${y} "]`
    );
  }

  async hoverTile(x, y) {
    return await this.hoverSelector(
      `[data-testid="tactical-grid"] button[aria-label^="Tile ${x},${y} "]`
    );
  }

  async clickAbility(index1BasedOrRegex) {
    if (typeof index1BasedOrRegex === 'number') {
      const prefix = `[${index1BasedOrRegex}]`;
      return await this.clickButton(new RegExp(`^\\[${index1BasedOrRegex}\\]`));
    }
    return await this.clickButton(index1BasedOrRegex);
  }

  async clickCombatUnit(nameRegex) {
    const spec = nameRegex instanceof RegExp
      ? { source: nameRegex.source, flags: nameRegex.flags }
      : { source: String(nameRegex).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags: 'i' };
    return await this.clickElementFromEval(
      (src, flags) => {
        const re = new RegExp(src, flags);
        const grid = document.querySelector('[data-testid="tactical-grid"]');
        const btns = Array.from(document.querySelectorAll('main button'));
        return (
          btns.find((b) => {
            if (grid && grid.contains(b)) return false;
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
      const banners = Array.from(document.querySelectorAll('[role="status"]'));
      const hit = banners.find((b) => /Elemental Combo Detonated/i.test(b.textContent || ''));
      return hit ? (hit.textContent || '').trim() : null;
    });
  }

  async getCombatLogs() {
    return await this.cdp.evaluate(() => {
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
      x: info.x,
      y: info.y,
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
    for (let i = 0; i < 3; i++) {
      const answered = await this.cdp.evaluate(() => {
        const sec = document.querySelector('section[aria-label="Mission 1 Trial of Spirit Vetting"]');
        if (!sec) return false;
        const cards = Array.from(sec.querySelectorAll('div.rounded.border'));
        for (const card of cards) {
          const btns = Array.from(card.querySelectorAll('button'));
          if (btns.length > 0 && !/Enter Gladiatorum Duel/i.test(btns[0].textContent || '')) {
            // Try options until accepted (or click option 0/1)
            btns[0].click();
            return true;
          }
        }
        return false;
      });
      if (!answered) break;
      await sleep(30);
    }
  }
}

export { analyzePng, compareFrameSequence, diffPng };
