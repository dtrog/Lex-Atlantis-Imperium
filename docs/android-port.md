# Android Port — Lex Atlantis: Imperium (Capacitor shell)

The game now ships as an **Android app** wrapping the same Vite client. The wrapper is
[Capacitor 9](https://capacitorjs.com) — a native Gradle project in [`android/`](../android)
that loads the production bundle from `dist/` inside the system WebView. No game rule changed:
the whole engine, the save system and the UI are the web build.

| | |
| :--- | :--- |
| Application id | `com.lexatlantis.imperium` |
| App name | `Lex Atlantis: Imperium` |
| Web dir | `dist/` (copied to `android/app/src/main/assets/public`, git-ignored) |
| Capacitor packages | `@capacitor/core`, `@capacitor/android`, `@capacitor/app` (runtime) · `@capacitor/cli` (dev) |
| Config | [`capacitor.config.ts`](../capacitor.config.ts) |
| Native project | [`android/`](../android) — minSdk **26**, compileSdk/targetSdk **37** (`android/variables.gradle`), Gradle wrapper committed |
| Client bridge | [`src/platform/androidBridge.ts`](../src/platform/androidBridge.ts) |

## 1. Build and run

Prerequisites on the build machine: **Node 20+**, **JDK 21**, and the **Android SDK** (Android
Studio, or the command-line tools with `ANDROID_HOME` set). Gradle itself is not needed — the
wrapper (`android/gradlew`) is committed.

| Command | What it does |
| :--- | :--- |
| `npm run android:sync` | `vite build` then `cap sync android` — refreshes `android/app/src/main/assets/public` and capacitor plugins |
| `npm run android:open` | Opens `android/` in Android Studio (Run ▶ on an emulator or device) |
| `npm run android:build` | `vite build` + `cap sync android` + `./gradlew assembleDebug` → `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npx cap run android` | Builds and installs on a connected device/emulator |

The native project is committed; `npx cap add android` is only for recreating `android/` from
scratch (it would reset hand-edited native files such as the manifest below).

**This repository snapshot could not run the Gradle/APK step** (the environment has no JDK or
Android SDK). Verified here: `npm run lint`, `npm test`, `npm run build`, `npx cap add android`,
`npx cap sync android`, and the server CORS test. Run `npm run android:build` on a machine with
the toolchain to produce the installable APK.

## 2. What runs offline

The packaged app is **offline-first**: every game rule is client-side, and saves live in the
WebView's `localStorage` (same keys and slots as the web app — existing saves are not shared
between browsers and the app, use the JSON export/import to move one across). The bundle, art and
the 3D scenes are all in `android/app/src/main/assets/public`. No server is required to play.

Only the **server-backed extras** need the Lex Atlantis server: LLM councils / chat, `/api/docs`,
the demo walkthrough's live checks and other `/api/*` routes. Their existing error handling shows
the failure; the game stays playable.

## 3. Pointing the app at a server (optional)

The app serves its UI from the Capacitor WebView origin (`https://localhost` on Android), so the
client's relative `/api/*` fetches would otherwise hit the WebView. `src/platform/androidBridge.ts`
rewrites string fetches whose path starts with `/api/` to a configured origin:

1. `window.__LEX_API_BASE__` if injected;
2. `localStorage.lex_atlantis_api_base` (set it at runtime, e.g. via Chrome `chrome://inspect` on
   the WebView), or
3. the build-time `VITE_API_BASE_URL`:

```bash
VITE_API_BASE_URL=https://lex-atlantis.example npm run android:sync
```

A base must be an absolute `http(s)://` origin (trailing slashes are trimmed); anything else is
ignored. Only `/api/*` is rewritten — assets stay bundled.

The server accepts those calls: [`server.ts`](../server.ts) grants CORS to the three Capacitor
shell origins **`https://localhost`**, **`http://localhost`** and **`capacitor://localhost`** on
`/api/*` (`Access-Control-Allow-Origin`, `Vary: Origin`, `Access-Control-Allow-Methods:
GET,POST,OPTIONS`, `Access-Control-Allow-Headers: Content-Type`) and answers `OPTIONS` preflights
with `204` before the rate limiter. Any other `Origin` gets no CORS grant and the browser's
same-origin callers are unchanged. The rate limiter and every route's own auth stays as it was
(e.g. `POST /api/llm-config` remains loopback-only).

`android:usesCleartextTraffic="true"` in `android/app/src/main/AndroidManifest.xml` allows plain
`http://` bases on a LAN (e.g. `http://192.168.1.20:3000`); prefer `https://` for anything
routed over the internet.

## 4. Native behaviour

- **Hardware back** — `@capacitor/app`'s `backButton` listener steps back in the SPA history when
  there is somewhere to go, otherwise calls `App.minimizeApp()` instead of killing the run.
  Handled once in `installAndroidBridge()` (called from `src/main.tsx`).
- **Safe areas** — `index.html` now sets `viewport-fit=cover` on its viewport meta so the
  `env(safe-area-inset-*)` padding the arena show already uses resolves under a notch.
- **Cleartext** — see §3.
- **Icons / splash** — the stock Capacitor launcher icon and splash remain; replace the mipmaps
  under `android/app/src/main/res/` (or run `@capacitor/assets`) when real artwork is ready.
- **Fonts** — the web build loads Cinzel / JetBrains Mono / Lora from Google Fonts; offline the
  system fallbacks apply.

## 5. Regenerating and upgrading

- After any web change: `npm run android:sync`.
- After adding a Capacitor plugin: install it, then `npm run android:sync`.
- After changing `capacitor.config.ts` (`appId`, `appName`): `npm run android:sync`.
- The copied `android/app/src/main/assets/public` and `capacitor.config.json` are git-ignored
  (see `android/.gitignore`); they are regenerated by sync.

## 6. Verification

- `npm run lint` — clean
- `npm test` — full unit suite (includes the new `Android shell CORS` server test in
  `src/game/httpRateLimit.server.test.ts`)
- `npm run build` — production client build
- `npm run android:sync` — assets copied, plugin list shows `@capacitor/app`
