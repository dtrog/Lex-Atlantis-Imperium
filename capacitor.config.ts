import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Lex Atlantis: Imperium — native shell (Capacitor, Android).
 *
 * `npm run android:sync` builds the Vite client into `dist/` and copies it
 * into `android/app/src/main/assets/public`. The game then runs fully offline
 * from the bundled assets: every rule is client-side and saves live in the
 * WebView's localStorage.
 *
 * Server-only features (LLM councils / chat, `/api/docs`, the demo walkthrough)
 * need a reachable Lex Atlantis server. Build with `VITE_API_BASE_URL`, or set
 * `localStorage.setItem('lex_atlantis_api_base', 'https://your-server')`, and
 * the app rewrites `/api/*` fetches to that origin (see
 * `src/platform/androidBridge.ts`). No server is required to play the game.
 */
const config: CapacitorConfig = {
  appId: 'com.lexatlantis.imperium',
  appName: 'Lex Atlantis: Imperium',
  webDir: 'dist',
};

export default config;
