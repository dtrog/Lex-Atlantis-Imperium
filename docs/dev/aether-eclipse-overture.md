# Aether Eclipse Overture

The title screen now opens on a deliberate five-beat, 26-second cold open. **AETHER ECLIPSE** moves from the black sun to the tidal ledger, the Aquila watcher, the mortal city, and finally the open ledger invitation. It is explicitly launched from **◈ Aether Eclipse Overture**; nothing plays on page load and finishing never starts a campaign by itself.

![Aether Eclipse Overture, beat I — the black sun](../docs/screenshots/aether-overture-black-sun.png)

## What the visitor gets

- Five full-viewport chapters with original copy: `signal` (4.5 s), `ledger` (5 s), `watcher` (5 s), `city` (5.5 s) and `invitation` (6 s). The copy, durations and alt text come from `src/game/aetherOverture.ts`, locked to `docs/art/aether-eclipse-overture-brief.json` by unit tests.
- Slow, restrained art direction: one camera-like plate push per beat, a dim floating Aquila for The Watcher, one horizontal glint for the ledger. No flash faster than 1 Hz. The plate is the Blender ATLANTIS · Aether Eclipse establishing render and the three GIMP-polished Living Atmosphere plates.
- Play/Pause, Previous, Next, numbered chapter markers and Close. ArrowLeft/ArrowRight change beats; Space pauses/resumes when the heading (not a button) has focus; Enter advances; F asks for browser full screen; Escape closes at any time. All controls are real buttons with accessible labels.
- A finished state that holds: **Enter Imperium** calls `onStartCampaign`, **Replay overture** restarts from beat I, **Return to title** closes, Escape closes unchanged. It never auto-enters, auto-closes, or changes saves.
- Reduced motion: with `prefers-reduced-motion: reduce` at open, the sequence starts paused, plate animation becomes `none`, transitions are disabled, and manual arrows/Next still work. Changing the media query while open pauses the timer.
- Modal accessibility: `role=dialog`, `aria-modal=true`, `aria-labelledby` the beat `h2`, `aria-describedby`, a single polite live region, a `role=progressbar` (1–5), descriptive image alt text. Focus lands on the heading; Tab/Shift+Tab stay inside; focus returns to the title button on close; page scroll is locked and restored.
- Layout: the overlay uses a portal with `position: fixed; inset: 0; width: 100vw; height: 100dvh` and `z-index: 240`; it is verified at 1440×900 and 390×844. At mobile width every visible control stays inside the viewport, the page has no horizontal overflow, and compact utility labels collapse without hiding the controls.

## Verification

| Gate | Result |
| :--- | :--- |
| `npm run lint` | pass (tsc --noEmit) |
| `npm test` | 2272 / 2272 pass |
| New storyboard contract tests | 3 / 3 pass in `src/game/aetherOverture.test.ts` |
| `CIVIC_E2E_BUILD=1 node tests/e2e/aether-overture.mjs` | pass in real headless Chrome against the production build |
| Desktop screenshots | 1440×900 PNG, non-blank, unique-color analyzed |
| Mobile screenshot | 390×844 PNG, no clipped visible control, scroll width ≤ viewport |
| Clean console/WebGL | `clearErrorsAndAssertClean` passed |

The Chrome proof asserts: no overlay before click; beat 0 and focus there after click; full-viewport fixed geometry; progressbar 1/5; chapter dots update; Pause holds the beat for 420 ms then Space toggles resume/pause from the heading; ArrowRight/ArrowLeft change chapters; pressing Enter on the heading at beat V shows the finale without starting a campaign; it holds after 420 ms; Escape closes it, restores body overflow and returns focus to `title-aether-overture-btn`; under emulated reduced motion the overlay starts paused with `animationName === 'none'`, does not auto-advance in 520 ms, and manual Next still works; a mobile emulation has no clipped button or horizontal scroll.

Proof screenshots: [black sun](aether-overture-black-sun.png), [tidal ledger](aether-overture-tidal-ledger.png), [finale](aether-overture-finale.png), [mobile](aether-overture-mobile.png). Machine-readable evidence and hashes are in `docs/art/aether-eclipse-overture-proof.json`. The path above works from the repository docs; artifact links in the JSON are repository-relative.

## Source map

- `src/components/AetherEclipseOverture.tsx` — portal, timer, focus trap, keyboard capture, modes, controls and semantic status.
- `src/game/aetherOverture.ts` — beat definitions, exact copy, URLs, clamp/step helpers.
- `src/components/TitleScreen.tsx` — title button `title-aether-overture-btn`; explicit open state; Enter Imperium callback.
- `src/index.css` — `.aether-overture` art direction, scrims, per-beat motion, dock, responsive rules and reduced-motion overrides.
- `tests/e2e/aether-overture.mjs` — production-build Chrome proof and screenshots; `src/game/aetherOverture.test.ts` — contract assets/timing/CSS pins.
- `docs/art/aether-eclipse-overture-brief.json` — locked storyboard and accessibility plan.

## Limits and follow-ups

The automated Chrome run is headless: the CSS full-viewport portal is proven, but native top-layer `document.fullscreenElement` is not (headless Chrome returned null in the earlier Living Atmosphere proof). The overture's F button and F shortcut only call the spec Fullscreen API where supported; the full-bleed fixed overlay works regardless. No new audio was added — the title's existing sound cues remain. There is no automatically timed path beyond beat V and no save mutation.

The four screenshots were captured in a 1440×900 viewport, except `aether-overture-mobile.png` at 390×844. They are deliverables, not asserted hashes inside the app tests; hash pins are recorded in the proof JSON at this revision.