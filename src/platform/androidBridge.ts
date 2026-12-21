/**
 * Android shell bridge (Capacitor).
 *
 * Inside the packaged app the UI is served from the WebView origin
 * (`https://localhost` on Android), so the client's relative `/api/*` calls
 * would hit the WebView instead of a Lex Atlantis server. When the player
 * points the app at a server, fetches under `/api/` are rewritten to that
 * origin; everything else (rules, saves, renders) stays local and offline.
 *
 * Resolution order for the API base:
 *  1. `window.__LEX_API_BASE__` (tests / native shell injection)
 *  2. `localStorage.lex_atlantis_api_base`
 *  3. the build-time `VITE_API_BASE_URL`
 * A base must be an absolute `http(s)://` origin; anything else is ignored.
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

export const API_BASE_STORAGE_KEY = 'lex_atlantis_api_base';

export function normalizeApiBase(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  return /^https?:\/\/[^/]+/i.test(trimmed) ? trimmed : '';
}

export function resolveApiBase(): string {
  if (typeof window === 'undefined') return '';
  const injected = (window as unknown as { __LEX_API_BASE__?: unknown }).__LEX_API_BASE__;
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(API_BASE_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const buildTime =
    typeof import.meta.env.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL
      : '';
  return (
    normalizeApiBase(typeof injected === 'string' ? injected : '') ||
    normalizeApiBase(stored) ||
    normalizeApiBase(buildTime)
  );
}

let apiRewriteInstalled = false;

/**
 * Rewrite the client's string `/api/*` fetches to the configured server origin
 * (no-op on the web build and when no base is configured). Never throws: a
 * failed rewrite falls through to the native `fetch`.
 */
export function installApiBaseRewrite(): void {
  if (apiRewriteInstalled || typeof window === 'undefined' || typeof window.fetch !== 'function') {
    return;
  }
  const base = resolveApiBase();
  if (!base) return;
  apiRewriteInstalled = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    try {
      if (typeof input === 'string' && input.startsWith('/api/')) {
        return nativeFetch(base + input, init);
      }
    } catch {
      // fall through to the native fetch
    }
    return nativeFetch(input, init);
  }) as typeof window.fetch;
}

/**
 * Android hardware back button: step back in the shell's history when there is
 * somewhere to go; otherwise minimise instead of killing the run silently.
 */
export function installAndroidBackButton(): void {
  if (!Capacitor.isNativePlatform()) return;
  void App.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      void App.minimizeApp();
    }
  });
}

/** Called once from the client entrypoint before React renders. */
export function installAndroidBridge(): void {
  installApiBaseRewrite();
  installAndroidBackButton();
}
