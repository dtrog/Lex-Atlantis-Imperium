/**
 * Minimal zero-dependency Chrome DevTools Protocol (CDP) client & headless Chrome launcher.
 * Uses Node v26+ native fetch and global WebSocket.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export const DEFAULT_CHROME_BIN =
  process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const activeCleanups = new Set();
let hooksInstalled = false;

function installProcessHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;
  const cleanupAll = () => {
    for (const fn of activeCleanups) {
      try {
        fn();
      } catch {
        // best effort
      }
    }
  };
  process.once('SIGINT', () => {
    cleanupAll();
    process.exit(130);
  });
  process.once('SIGTERM', () => {
    cleanupAll();
    process.exit(143);
  });
  process.once('exit', cleanupAll);
}

const KEY_DEFS = {
  Enter: { key: 'Enter', code: 'Enter', keyCode: 13, text: '\r' },
  Space: { key: ' ', code: 'Space', keyCode: 32, text: ' ' },
  ' ': { key: ' ', code: 'Space', keyCode: 32, text: ' ' },
  Escape: { key: 'Escape', code: 'Escape', keyCode: 27 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  F5: { key: 'F5', code: 'F5', keyCode: 116 },
  F9: { key: 'F9', code: 'F9', keyCode: 120 },
  Tab: { key: 'Tab', code: 'Tab', keyCode: 9 },
  Backspace: { key: 'Backspace', code: 'Backspace', keyCode: 8 },
};

function resolveKeyDef(keyInput) {
  if (KEY_DEFS[keyInput]) return KEY_DEFS[keyInput];
  if (/^Key([A-Za-z])$/.test(keyInput)) {
    const ch = keyInput.slice(3).toLowerCase();
    return {
      key: ch,
      code: `Key${ch.toUpperCase()}`,
      keyCode: ch.toUpperCase().charCodeAt(0),
      text: ch,
    };
  }
  if (/^Digit([0-9])$/.test(keyInput)) {
    const d = keyInput.slice(5);
    return {
      key: d,
      code: `Digit${d}`,
      keyCode: d.charCodeAt(0),
      text: d,
    };
  }
  if (keyInput.length === 1) {
    const ch = keyInput;
    const upper = ch.toUpperCase();
    const code =
      ch >= '0' && ch <= '9'
        ? `Digit${ch}`
        : upper >= 'A' && upper <= 'Z'
          ? `Key${upper}`
          : '';
    return {
      key: ch,
      code,
      keyCode: upper.charCodeAt(0),
      text: ch,
    };
  }
  return { key: keyInput, code: keyInput, keyCode: 0 };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const STDERR_TAIL_LIMIT = 4000;

function compactTail(text, limit = 600) {
  const oneLine = String(text || '').replace(/\s+/g, ' ').trim();
  if (oneLine.length <= limit) return oneLine;
  return `…${oneLine.slice(-limit)}`;
}

/**
 * Wave 93 liveness watchdog: a fatal (= process / CDP connection death) error.
 * `liveness === true` lets run-e2e tell a dead-process failure apart from an
 * ordinary assertion or deadline failure without matching message text.
 */
export class LivenessError extends Error {
  constructor(info, detail = '') {
    const tail = info?.stderrTail ? ` | stderr tail: ${compactTail(info.stderrTail)}` : '';
    super(`liveness: ${info.message}${detail ? ` — ${detail}` : ''}${tail}`);
    this.name = 'LivenessError';
    this.liveness = true;
    this.fatalInfo = info;
  }
}

export function isLivenessError(err) {
  return Boolean(err && err.liveness === true);
}

export class CdpClient {
  constructor({ proc, userDataDir, ws, stderrTail = '' }) {
    this.proc = proc;
    this.userDataDir = userDataDir;
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.closed = false;
    // Non-null once the client has shut down for any reason; a fatal reason
    // (e.g. "chrome exited (code=137, signal=null)") is what run-e2e reports.
    this.closedReason = null;
    // Set only on unexpected death (process exit/error or WebSocket close).
    this.fatalInfo = null;
    this._stderrTail = String(stderrTail || '').slice(-STDERR_TAIL_LIMIT);
    this._fatalListeners = new Set();
    this._fatalWaiters = new Set();
    this._fatalPromise = new Promise((resolve) => this._fatalWaiters.add(resolve));
    this._reducedMotion = null;
    this.eventListeners = new Map();

    this.ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
      } catch {
        return;
      }

      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method} failed: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result ?? {});
          }
        }
        return;
      }

      if (msg.method === 'Runtime.consoleAPICalled') {
        const p = msg.params || {};
        if (p.type === 'error') {
          const text = (p.args || [])
            .map((a) => a.value ?? a.description ?? a.type ?? '')
            .join(' ')
            .trim();
          this.consoleErrors.push({
            timestamp: Date.now(),
            text: text || 'console.error',
          });
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const details = msg.params?.exceptionDetails;
        const text =
          details?.exception?.description ||
          details?.text ||
          'Uncaught runtime exception';
        this.exceptions.push({
          timestamp: Date.now(),
          text,
          url: details?.url ?? '',
          lineNumber: details?.lineNumber ?? 0,
        });
      } else if (msg.method === 'Page.javascriptDialogOpening') {
        this.send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
      }

      const listeners = this.eventListeners.get(msg.method);
      if (listeners) {
        for (const fn of listeners) {
          try {
            fn(msg.params || {});
          } catch {
            // ignore listener error
          }
        }
      }
    });

    this.ws.addEventListener('close', (event) => {
      if (this.closed) {
        this._rejectPending(new Error('CDP WebSocket closed while client was closing'));
        return;
      }
      const code = event?.code ?? '?';
      const reason = event?.reason ? `, reason=${event.reason}` : '';
      this._markFatal({
        source: 'chrome',
        message: `CDP WebSocket closed unexpectedly (code=${code}${reason})`,
      });
    });

    // 'error' on a WebSocket is always followed by 'close'; the close event
    // carries the code, so it owns the fatality transition.
    this.ws.addEventListener('error', () => {});

    if (proc) {
      this._onProcExit = (code, signal) => {
        if (this.closed) return;
        this._markFatal({
          source: 'chrome',
          message: `chrome exited (code=${code}, signal=${signal})`,
          code,
          signal,
        });
      };
      this._onProcError = (err) => {
        if (this.closed) return;
        this._markFatal({
          source: 'chrome',
          message: `chrome process error: ${err?.message || String(err)}`,
          error: String(err?.stack || err),
        });
      };
      proc.on('exit', this._onProcExit);
      proc.on('error', this._onProcError);
      proc.stderr?.on('data', (chunk) => {
        this._stderrTail = (this._stderrTail + chunk.toString('utf8')).slice(-STDERR_TAIL_LIMIT);
      });
    }
  }

  get alive() {
    return (
      !this.closed &&
      !this.fatalInfo &&
      (this.proc == null || (this.proc.exitCode === null && this.proc.signalCode === null))
    );
  }

  /** Resolves with the fatal info once this browser dies; never rejects. */
  get fatalPromise() {
    return this._fatalPromise;
  }

  onFatal(fn) {
    if (this.fatalInfo) {
      try {
        fn(this.fatalInfo);
      } catch {
        // ignore listener error
      }
      return () => {};
    }
    this._fatalListeners.add(fn);
    return () => this._fatalListeners.delete(fn);
  }

  _rejectPending(error) {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this.pending.clear();
  }

  _markFatal(info) {
    if (this.fatalInfo) return this.fatalInfo;
    if (this.closed) return null;
    const full = { at: Date.now(), stderrTail: this._stderrTail, ...info };
    this.fatalInfo = full;
    this.closedReason = full.message;
    // Wake liveness waiters BEFORE rejecting pending CDP calls so run-e2e's
    // fatal race wins over any catch-and-retry loop inside the test body.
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
    this._fatalListeners.clear();
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new LivenessError(full, `CDP ${entry.method} (#${id}) aborted while in flight`));
    }
    this.pending.clear();
    return full;
  }

  static async launch({ chromeBin = DEFAULT_CHROME_BIN, swiftshader = false, windowSize = '1440,900' } = {}) {
    installProcessHooks();
    const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'lex-atlantis-e2e-chrome-'));
    // Some sandboxed CI/dev containers cannot create Chrome's own sandbox.
    // Opt in explicitly with E2E_CHROME_NO_SANDBOX=1; default runs keep the sandbox.
    const noSandbox =
      process.env.E2E_CHROME_NO_SANDBOX === '1'
        ? ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu-sandbox', '--disable-dev-shm-usage']
        : [];
    const args = [
      ...noSandbox,
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-ipc-flooding-protection',
      `--window-size=${windowSize}`,
      ...(swiftshader
        ? [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-webgl',
            '--ignore-gpu-blocklist',
            // Chrome 137+ refuses an automatic software WebGL fallback unless
            // explicitly opted in. SwiftShader E2E runs need this flag.
            '--enable-unsafe-swiftshader',
          ]
        : []),
      'about:blank',
    ];

    const proc = spawn(chromeBin, args, {
      stdio: ['ignore', 'ignore', 'pipe'],
    });

    const syncKill = () => {
      try {
        proc.kill('SIGKILL');
      } catch {
        // ignore
      }
    };
    activeCleanups.add(syncKill);

    let stderrBuf = '';
    try {
      const wsUrl = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Timed out waiting for Chrome DevTools endpoint. stderr=${stderrBuf}`));
        }, 15_000);

        proc.once('exit', (code, sig) => {
          clearTimeout(timer);
          reject(new Error(`Chrome exited prematurely (code=${code}, sig=${sig}). stderr=${stderrBuf}`));
        });

        proc.stderr.on('data', (chunk) => {
          stderrBuf = (stderrBuf + chunk.toString('utf8')).slice(-STDERR_TAIL_LIMIT);
          const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
          if (m) {
            clearTimeout(timer);
            resolve(m[1]);
          }
        });
      });

      const parsed = new URL(wsUrl);
      const listResp = await fetch(`http://${parsed.host}/json/list`, {
        headers: { Connection: 'close' },
      });
      const targets = await listResp.json();
      const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
      if (!pageTarget?.webSocketDebuggerUrl) {
        throw new Error(`No inspectable page target found at http://${parsed.host}/json/list`);
      }

      const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Timed out connecting CDP WebSocket')), 10_000);
        ws.addEventListener('open', () => {
          clearTimeout(timer);
          resolve();
        });
        ws.addEventListener('error', (err) => {
          clearTimeout(timer);
          reject(new Error(`CDP WebSocket error: ${err?.message || 'unknown'}`));
        });
      });

      const client = new CdpClient({ proc, userDataDir, ws, stderrTail: stderrBuf });
      client._syncKill = syncKill;

      await client.send('Runtime.enable');
      await client.send('Page.enable');
      await client.send('Emulation.setDeviceMetricsOverride', {
        width: 1440,
        height: 900,
        deviceScaleFactor: 1,
        mobile: false,
      });

      return client;
    } catch (err) {
      // Do not leak a half-launched Chrome / temp profile when startup fails.
      syncKill();
      activeCleanups.delete(syncKill);
      await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
      throw err;
    }
  }

  on(method, fn) {
    if (!this.eventListeners.has(method)) {
      this.eventListeners.set(method, new Set());
    }
    this.eventListeners.get(method).add(fn);
    return () => this.eventListeners.get(method)?.delete(fn);
  }

  send(method, params = {}, timeoutMs = 15_000) {
    if (this.fatalInfo) {
      return Promise.reject(
        new LivenessError(this.fatalInfo, `CDP ${method} refused: browser connection is dead`)
      );
    }
    if (this.closed) {
      return Promise.reject(new Error(`Cannot send ${method}: CDP client closed`));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP call timed out after ${timeoutMs}ms: ${method}`));
      }, timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, params }));
      } catch (err) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(
          new Error(
            `CDP WebSocket send failed for ${method}: ${err?.message || String(err)}` +
              ` (closedReason=${this.closedReason ?? 'unknown'})`
          )
        );
      }
    });
  }

  async evaluate(fnOrExpr, ...args) {
    const expression =
      typeof fnOrExpr === 'function'
        ? `(${fnOrExpr.toString()})(...${JSON.stringify(args)})`
        : String(fnOrExpr);

    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });

    if (res.exceptionDetails) {
      const desc =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'Evaluation threw exception';
      throw new Error(`Runtime.evaluate exception: ${desc}`);
    }

    return res.result?.value;
  }

  async navigate(url, timeoutMs = 15_000) {
    let resolveLoad;
    const loadPromise = new Promise((resolve) => {
      resolveLoad = resolve;
    });
    const off = this.on('Page.loadEventFired', () => resolveLoad());
    try {
      await this.send('Page.navigate', { url }, timeoutMs);
      await Promise.race([
        loadPromise,
        sleep(timeoutMs),
        this.fatalPromise.then((info) => {
          throw new LivenessError(info, `Page.navigate(${url}) aborted`);
        }),
      ]);
      // Verify location updated (guards against stale loadEventFired from prior document)
      const deadline = Date.now() + 4000;
      while (Date.now() < deadline) {
        if (this.fatalInfo) throw new LivenessError(this.fatalInfo, 'Page.navigate location check');
        const cur = await this.evaluate(() => ({
          href: window.location.href,
          ready: document.readyState,
        })).catch(() => null);
        if (cur && cur.href === url && cur.ready === 'complete') break;
        await sleep(25);
      }
    } finally {
      off();
    }
  }

  async captureScreenshot(clip = null) {
    const params = { format: 'png' };
    if (clip) {
      params.clip = {
        x: Math.max(0, Math.round(clip.x)),
        y: Math.max(0, Math.round(clip.y)),
        width: Math.max(1, Math.round(clip.width)),
        height: Math.max(1, Math.round(clip.height)),
        scale: 1,
      };
    }
    const res = await this.send('Page.captureScreenshot', params, 15_000);
    return Buffer.from(res.data, 'base64');
  }

  async setReducedMotion(enabled) {
    const next = Boolean(enabled);
    if (this._reducedMotion === next) return;
    await this.send('Emulation.setEmulatedMedia', {
      media: 'screen',
      features: [
        {
          name: 'prefers-reduced-motion',
          value: next ? 'reduce' : 'no-preference',
        },
      ],
    });
    this._reducedMotion = next;
  }

  async mouseMove(x, y) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x,
      y,
      button: 'none',
    });
  }

  async mouseClick(x, y, { button = 'left', clickCount = 1 } = {}) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x,
      y,
      button: 'none',
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x,
      y,
      button,
      clickCount,
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x,
      y,
      button,
      clickCount,
    });
  }

  async mouseDoubleClick(x, y) {
    await this.mouseClick(x, y, { clickCount: 1 });
    await sleep(25);
    await this.mouseClick(x, y, { clickCount: 2 });
  }

  async mouseDrag(x1, y1, x2, y2, steps = 10, stepDelayMs = 14) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: x1,
      y: y1,
      button: 'none',
    });
    await this.send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: x1,
      y: y1,
      button: 'left',
      clickCount: 1,
    });
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const cx = x1 + (x2 - x1) * t;
      const cy = y1 + (y2 - y1) * t;
      await this.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: cx,
        y: cy,
        button: 'left',
        buttons: 1,
      });
      if (stepDelayMs > 0) await sleep(stepDelayMs);
    }
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: x2,
      y: y2,
      button: 'left',
      clickCount: 1,
    });
  }

  async mouseWheel(x, y, deltaX = 0, deltaY = 120) {
    await this.send('Input.dispatchMouseEvent', {
      type: 'mouseWheel',
      x,
      y,
      deltaX,
      deltaY,
    });
  }

  async keyDown(keyInput) {
    const def = resolveKeyDef(keyInput);
    await this.send('Input.dispatchKeyEvent', {
      type: def.text ? 'keyDown' : 'rawKeyDown',
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      nativeVirtualKeyCode: def.keyCode,
      ...(def.text ? { text: def.text, unmodifiedText: def.text } : {}),
    });
  }

  async keyUp(keyInput) {
    const def = resolveKeyDef(keyInput);
    await this.send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.keyCode,
      nativeVirtualKeyCode: def.keyCode,
    });
  }

  async keyTap(keyInput, holdMs = 30) {
    await this.keyDown(keyInput);
    if (holdMs > 0) await sleep(holdMs);
    await this.keyUp(keyInput);
  }

  clearErrors() {
    this.consoleErrors.length = 0;
    this.exceptions.length = 0;
  }

  getErrors() {
    return {
      consoleErrors: [...this.consoleErrors],
      exceptions: [...this.exceptions],
    };
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    if (!this.closedReason) this.closedReason = 'closed by client';
    this._rejectPending(new Error('CDP client closed'));
    if (this.proc) {
      if (this._onProcExit) this.proc.removeListener('exit', this._onProcExit);
      if (this._onProcError) this.proc.removeListener('error', this._onProcError);
    }

    try {
      this.ws.close();
    } catch {
      // ignore
    }

    if (this._syncKill) {
      activeCleanups.delete(this._syncKill);
    }

    if (this.proc.exitCode === null && this.proc.signalCode === null) {
      try {
        this.proc.kill('SIGTERM');
      } catch {
        // ignore
      }
      const exited = await Promise.race([
        new Promise((resolve) => this.proc.once('exit', () => resolve(true))),
        sleep(1500).then(() => false),
      ]);
      if (!exited && this.proc.exitCode === null) {
        try {
          this.proc.kill('SIGKILL');
        } catch {
          // ignore
        }
      }
    }

    if (this.userDataDir) {
      await rm(this.userDataDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}
