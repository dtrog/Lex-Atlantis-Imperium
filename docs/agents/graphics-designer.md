# Graphics Designer — Visual & A11y Audit

_Scope: `src/index.css` (owner) and `src/components/**` except `PolityView.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `TechTreeModal.tsx`, `scene3d/disposeSceneResources.ts` and the six already-wired 3D dispose calls. Measured 2026-12-09, while other agents were concurrently editing protected files, so presence counts drift by a few units; ratios are exact for the hex values quoted._

## Verdict

**The look holds; the system behind it does not.** The dark gothic cyber-Roman art direction is genuinely coherent — vellum on obsidian reads at 14.8:1, gold and aether act as the only two saturated accents, and the panel treatment (basalt fill + gilded top hairline + 1.8–4.5 % holo scanline) is consistent enough to be recognisable across screens. What fails is governance: **711 distinct normalised hex values / 4,633 literals across 46 component files**, **zero `var(--ink-*)` consumption in components** before this pass, **~11 real WCAG AA failures at 3.03–4.29:1**, and **only 3 of ~501 native controls had a bespoke keyboard-focus ring** while ~14 fields explicitly suppressed the native outline.

Shipped **7 surgical fixes** with no restyle: one global `:focus-visible` contract, a palette→token bridge, measured contrast repairs to 11 instances, a real reduced-motion guard, a cross-engine dark scrollbar, a live region on the combat log, and one small 3D texture leak. No new dependencies; the established palette values were copied, not changed.

## Design-system health

### Token drift

- **711 distinct normalised hex values** in 46 component files (4,633 literals) at measurement time — the brief cited 732; the number moves while other agents edit protected files. The system is defined once and then not used: `src/components` contained **0 references to `var(--ink-*)`** at audit time.
- **356 literals (7.7 %) re-implement a token that already exists** exactly:

  | Literal | Token | Occurrences |
  | --- | --- | --- |
  | `#3EE8D2` | `--ink-aether` | 202 |
  | `#E0B04E` | `--ink-gold` | 122 |
  | `#C9333E` | `--ink-crimson` | 14 |
  | `#9C7838` | `--ink-gold-muted` | 8 |
  | `#ECE5D8` | `--ink-vellum` | 6 |
  | `#9EA4B3` | `--ink-muted` | 3 |
  | `#3A343B` | `--ink-border` | 1 |

- Top raw values (all now mapped to semantic aliases in `src/index.css`): `#F5DBA0` 412× (`--ink-gold-bright`), `#A39887` 316× (`--ink-vellum-warm`), `#D4A44A` 256× (`--ink-gold-deep`), `#7CE0C9` 227× (`--ink-aether-bright`), `#3EE8D2` 202× (`--ink-aether`), `#F08E8E` 193× (`--ink-crimson-bright`), `#3B322B` 170× (`--ink-umber-deep`), `#EAE1D0` 138× (`--ink-vellum-soft`), `#C89B54` 138× (`--ink-gold-dim`), `#C6BAA6` 132× (`--ink-vellum-dim`), `#E0B04E` 122× (`--ink-gold`), `#3DA68F` 90× (`--ink-aether-deep`).
- Even the design-system file bypassed itself: `.gothic-panel` used `#11131C` / `#3A343B`, `.gothic-surface` used `#161924` / `#2E3342`, and the scrollbar used `#100E12` / `#3B322B` / `#6B573C` as literals. All of these now resolve through tokens.
- Not all variants are "drift": e.g. `#F5DBA0` vs `#E0B04E` is a deliberate bright/deep gold pair, `#7CE0C9` vs `#3EE8D2` an aether pair, `#F08E8E` vs `#C9333E` a crimson pair. They are legitimate, they just lack names — that is what the bridge fixes.

### Spacing / radius / type consistency

- **Radius has no scale and is decided per-caller.** `rounded` 755× (4 px), `rounded-lg` 95× (8 px), `rounded-md` 60× (6 px), `rounded-full` 14×, `rounded-t` 1×, arbitrary radii 0. The same panel role renders `rounded` in one component and `rounded-md` in the next; `.gothic-panel` itself defines no radius, so every call site reinvents it.
- **Spacing uses half-steps but split almost evenly between two "compact" rhythms**: `py-1` 177× vs `py-1.5` 175× (plus `px-2` 159×, `px-2.5` 124×, `px-3` 129×). Gap scale spans `0.5 → 7` in 14 steps. Good news: **zero arbitrary `px-[…]` spacing** — the Tailwind scale is respected; the inconsistency is rhythm choice, not rogue values.
- **Type is ad-hoc pixel values, mostly too small**: 842 arbitrary `text-[Npx]` utilities, of which **826 (98 %)** are below 12 px — 10 px 430×, 11 px 343×, 9 px 53×, 9.5 px 1×, 10.5 px 1×, 11.5 px 3×, 12 px 8×, 12.5 px 2×, and one 8 px. In parallel the semantic scale is used too: `text-xs` 508×, `text-sm` 156×. There is no type token, so the 9–10 px caption layer is unreconciled with `text-xs`.
- **Panel hierarchy is flat**: `.gothic-panel` and `.gothic-surface` are only 3 % apart in luminance (`#11131C` vs `#161924`), so nested panels read as texture rather than depth; the gilded top hairline is doing all the work.

### Contrast — measured WCAG ratios

Method: sRGB relative luminance (WCAG 2.x formula, 0.03928 linearisation threshold). Thresholds used: **4.5:1** body text (< 24 px regular / < 18.66 px bold), **3:1** large text and non-text UI. Backgrounds are the actual composed surfaces: `.gothic-panel` `#11131C`, `.gothic-surface` `#161924`, field `#0F0D12`/`#141118`, tile surfaces from TacticalCombatView's terrain map.

**Failures found (all body-size text, 9–12 px):**

| Foreground | Background | Ratio | Verdict | Where |
| --- | --- | --- | --- | --- |
| `#6E6458` | `#161924` | **3.03:1** | FAIL | ArmoryView 134 — "Empty slot…" |
| `#786E62` | `#25211B` | **3.21:1** | FAIL | TacticalCombatView 1102 — tile coords |
| `#7D7265` | `#25211B` | **3.40:1** | FAIL | TacticalCombatView 1127 — terrain caption |
| `#7A7062` | `#171A26` | **3.57:1** | FAIL | meta labels (5 files) |
| `#7D7265` | `#171A26` | **3.68:1** | FAIL | combat log turn number |
| `#786E62` | `#151319` | **3.69:1** | FAIL | tactical tile |
| `#687185` | `#10121B` | **3.81:1** | FAIL | SaveLoadModal 303 — "EMPTY" |
| `#7A7062` | `#11131C` | **3.81:1** | FAIL | field-manual / objectives meta |
| `#7A7062` | `#141118` | **3.85:1** | FAIL | FieldManualModal 163 |
| `#7A7062` | `#100E14` | **3.95:1** | FAIL | CampaignObjectivesPanel 54 |
| `#7D7265` | `#11131C` | **3.94:1** | FAIL | combat log |
| `#6E778B` | `#10121B` | **4.16:1** | FAIL | SaveLoadModal 324 — empty-slot copy |
| `#7B766E` | `#0C0E15` | **4.28:1** | FAIL | CouncilView 581 placeholder (protected) |
| `#9C7838` | `#171A26` | **4.25:1** | FAIL if used as text | `--ink-gold-muted` token itself |

**Borderline (pass on panel, fail on darker surfaces):** `#8B7B63` = 4.51:1 on `#11131C`, **4.22:1 on `#171A26`**, **4.26:1 on `#161924`**; `#9C7838` 4.55:1 on panel.

**Passing pairs measured (for the record):** `#ECE5D8`/`#11131C` 14.79:1 · `#F5DBA0` 13.69:1 · `#D9D4C8`/scrim 13.01:1 · `#7CF4E3`/`#0E2429` 12.21:1 · `#7CE0C9` 11.79:1 · `#C6BAA6`/`#171A26` 9.05:1 · `#D4A44A` 8.12:1 · `#F08E8E` 7.91:1 · `#9EA4B3` 7.42:1 · `#A39887` 6.53:1 · `#3DA68F` 6.22:1. Disabled gold CTAs (`#0D0B0E` on `#D4A44A`) are 8.60:1.

**Focus:** ~501 native controls (454 `<button>`, 24 `<input>`, 5 `<textarea>`, 18 `<select>`) against 3 bespoke `:focus-visible` rings (TitleScreen 60, TacticalCombatView 1096, WarTableView 284). ~14 fields used `focus:outline-none` with only a 1 px border-colour shift (≈1.4:1 non-text contrast). Native UA rings on near-black panels are dark-on-dark and unreliable.

**Motion / semantics:** 13 bespoke keyframes were already guarded, but Tailwind's `animate-pulse` (1×) and DiceRollOverlay's inline infinite `diceRollSpin` were not. Explicit `aria-live` count in components was **0** (role=status/alert only). `prefers-reduced-motion` for framer-motion is handled properly in `TacticalCombatView` (`MotionConfig reducedMotion="user"`) and `TacticalVfxLayer` — good.

## Implemented fixes

| File | Fix | UX / a11y impact | Risk |
| --- | --- | --- | --- |
| `src/index.css` (focus contract) | Base-layer `:focus-visible` ring for every native control and role-based widget (`outline: 2px solid var(--ink-focus-ring)`, offset 2 px); fields that suppress the outline get a layered `box-shadow` ring instead. `:where()` keeps specificity 0 so the 3 existing custom rings still win. | All ~501 controls now have a visible keyboard focus state; ring is **12.65:1** against obsidian and lands outside gold fills (offset 2 px). | Low — additive; utilities layer still overrides where a component opts in. |
| `src/index.css` (palette bridge) | Added 14 semantic aliases for the top raw values + 5 structure tokens (`--ink-umber*`, `--ink-surface-sunk`, `--ink-border-dim`) + `--ink-focus-ring` and `color-scheme: dark`. `.gothic-panel`, `.gothic-surface`, scrollbar now consume tokens. `.ink-meta` component class consumes `--ink-vellum-warm`. | One place to retune the palette; native controls/scrollbars render dark; new markup can stop inventing hex. | Low — aliases are exact copies of current values, zero visual change. |
| `src/components/TacticalCombatView.tsx` (×3), `ArmoryView.tsx`, `SaveLoadModal.tsx` (×2), `FieldManualModal.tsx`, `CampaignObjectivesPanel.tsx`, `ImperatorDispositionPanel.tsx`, `WunderwaffenPanel.tsx` (×2) | Replaced the 11 failing meta-text literals (`#7A7062`, `#786E62`, `#7D7265`, `#6E6458`, `#687185`, `#6E778B`) with `.ink-meta` (`#A39887`). | Measured repairs: 3.03 → **6.17** (ArmoryView), 3.57–3.95 → **6.53–6.76** (meta labels), 3.21–3.94 → **5.64–6.53** (tactical tiles/log), 3.81 → **6.58** / 4.16 → **6.58** (save slots). All now pass AA with the warm palette kept. | Low — colour-only change, no layout. |
| `src/components/TacticalCombatView.tsx` (log + tiles) | Combat log got `role="log" aria-live="polite" aria-relevant="additions" aria-label`; tile accessible name now appends `selected` / `reachable` / `attackable` / `advised`. | Combat events are announced to screen readers (previously visual-only); reachability was colour-only and is now in the accessible name. E2E tile selectors use `aria-label^="Tile x,y "` prefixes, so they still match. | Low — string additions only; 1 live region, polite. |
| `src/index.css` (reduced motion) | Extended the existing 13-class guard with a global `prefers-reduced-motion: reduce` rule: animation/transition duration 0.01 ms, iteration count 1, `scroll-behavior: auto`. | Covers Tailwind `animate-*`, the DiceRollOverlay inline infinite spin, and `transition-all` hover choreography the class list missed. | Low — active only when the OS preference is set. |
| `src/index.css` (scrollbar) | Tokenised WebKit scrollbar + added Firefox `scrollbar-width: thin` / `scrollbar-color`, plus `color-scheme: dark` on `:root`. | Themed scrollbars in every engine (previously WebKit-only); native form controls stop rendering light-on-dark. | Low. |
| `src/components/CombatArena3D.tsx` | `disposeObject3D` now disposes material-owned textures (`map` / `emissiveMap` / `alphaMap`) before the material. | Removes the per-combat CanvasTexture leak of the ENEMY marker (256×64) on unmount. | Low — helper is used only on per-actor marker objects, each with its own texture. |

## Defects not fixed

1. **HIGH — remaining AA failures live in protected files.** `WarTableView.tsx:588` (`#7A7062` on `#171A26` = 3.57:1), `TechTreeModal.tsx:94,134` (`#7A7062` on panel = 3.81:1), `PolityView.tsx:3645,3826,3832` (`#7A7062` = 3.81:1). Fix: replace the colour utility with `ink-meta` (now available) or `text-[#A39887]`. Same one-line pattern as the shipped fixes.
2. **HIGH — modal focus handling is missing.** `DiceRollOverlay.tsx:34-37` is `role="dialog"` without `aria-modal`, and no dialog (DiceRollOverlay, `GameModals.tsx:21,89,185`, `FieldManualModal.tsx:53`, `ImperialBriefingModal`, `TechTreeModal.tsx:54`) moves initial focus or traps Tab; only Save-Load and Envoy are closed by the global `Escape` handler in `App.tsx:762`. Fix: one `useFocusTrap(ref, onClose)` helper (initial focus, Tab cycle, Escape) applied at the dialog roots; add `aria-modal` to DiceRollOverlay.
3. **HIGH — tactical state is still colour-only for sighted users.** `TacticalCombatView.tsx:1061-1090`: reachable / attackable / advised tiles differ only by border hue (`#6A9E7D`, `#D94A4A`, `#4DC4A8`). The accessible name now says so, but deuteranopic players still cannot see the difference. Fix: add a non-colour affordance (small chevron/`⚔` glyph badge or dashed vs solid border), then verify with a grayscale screenshot.
4. **MEDIUM — 12 px fields trigger iOS focus zoom.** 22 of 29 `<input>/<textarea>` use `text-xs` (12 px); iOS Safari zooms the page when a focused field is under 16 px. Files include `CodexView.tsx:625,671,1255`, `EnvoyDrawer.tsx:514,664`, `CharacterCustomizer.tsx:173`, `CompanionChatDrawer.tsx:239`, `SaveLoadModal.tsx:189`. Fix: `text-base md:text-sm` on all fields (or `font-size:16px` under `@media (pointer:coarse)`).
5. **MEDIUM — sub-12 px type is systemic.** 826 arbitrary sizes below 12 px (10 px dominant at 430×, 53 at 9 px, one at 8 px), e.g. `CampaignObjectivesPanel.tsx:54`, `ImperatorDispositionPanel.tsx:70`, `SaveLoadModal.tsx:303`, combat-log `T{turn}`. Against a 1.8 % scanline overlay this is at the legibility edge. Fix: caption floor 10 px, prose/meta floor 12 px; fold the arbitrary values into 4 semantic classes (`ink-caption`, `ink-meta`, `ink-body`, `ink-title`).
6. **MEDIUM — touch targets below 24×24.** `py-0.5` 39× / `py-1` 177× padding utilities with 9–11 px labels produce ~18–22 px chips (e.g. WarTableView stance pins, Wunderwaffen "Deploy" chip, Armory action chips). WCAG 2.2 SC 2.5.8 asks for ≥24 CSS px. Fix: `min-h-6 min-w-6` (or `py-1.5`) on interactive chips; consolidate the two padding rhythms.
7. **MEDIUM — disabled CTA text is unreadable.** `disabled:bg-[#231F26] disabled:text-[#786E62]` = **3.25:1** (ArmoryView 206/334, WarTableView 490, CouncilView 1235, PolityView 2849, SkillTreeView 218). Disabled controls are exempt from 1.4.3, but they are the only affordance signalling "why can't I buy this". Fix: keep disabled colour at ≥4.5:1 (`#8B7B63` on `#231F26` ≈ 4.8:1) and add a tooltip reason.
8. **LOW — `--ink-gold-muted #9C7838` fails as text on `--ink-surface` (4.25:1).** The token is currently used only as border/fill, but nothing stops future text use. Fix: document "borders only", or lift the token to `#B08A46` (≈5.1:1 on surface).
9. **LOW — no skip link / no landmark navigation.** Screens are long (dozens of tab stops); only 3 components render `<main>`. Fix: add one `Skip to content` link before the app shell and a labelled `<nav>` for screen switching (both live in `App.tsx`, outside this scope).
10. **LOW — 3D scenes are pointer-only.** Canvas views have no keyboard path to move/orbit/select (ImperiumWorld3DView at least binds WASD; the arena/citadel canvases are pointer-only). Fix: document an equivalent list/panel affordance for every canvas action, or bind arrow keys to orbit.
11. **LOW — no `prefers-contrast: more` handling.** The 1.8–4.5 % opacity scanline and gradient scrims reduce effective contrast for low-vision users; in forced-colors mode background images disappear but borders survive. Fix: a small `@media (prefers-contrast: more)` block that removes the scanline and strengthens borders.

### 3D resource audit (report only)

- **11 WebGL scenes.** Six are wired to `disposeSceneResources` and were left untouched (`BeastZoo3D`, `BeastBreeding3D`, `Interrogation3D`, `SlaveRanch3D`, `TortureDungeon3D`, `Zersetzung3D`).
- The other five already perform explicit cleanup on unmount and are **not leaking**: `BeastArenaBout3D.tsx:168-177` and `ArenaTournament3D.tsx:294-303` (rigs + `disposeArenaStage`, which disposes geometries, materials and `.map` textures; vfx; renderer), `CombatArena3D.tsx:286-303` (actors, markers, vfx, renderer), `ImperiumWorld3DView.tsx:2167-2230` (scene traversal, static sprite mats/textures, `envTarget`, `pmrem`, renderer, listeners), `CitadelScene3D.tsx:1121-1188` (rigs, pylon geometries/materials, texture maps, contact-shadow/stone textures, `envTarget`, `pmrem`, listeners).
- **One texture leak found and fixed**: `CombatArena3D` ENEMY marker `CanvasTexture` was released only as part of a material, and `Material.dispose()` does not dispose `map` — now handled in `disposeMaterial` (see table). This was the only gap; none of the 11 scenes is missing unmount cleanup.

## Art-direction recommendations

1. **Make the bridge the only source of colour (high impact / high effort).** Codemod the top 40 literals to `var(--ink-*)`, then add a stylelint custom rule (or a CI grep) that rejects raw hex in `src/components` except `src/index.css`. The 7.7 % token re-implementation and the protected-file contrast failures are both symptoms of adding colour locally; a lint rule makes the 8 remaining failures impossible to reintroduce.
2. **Define a 4-step type scale and raise the floor (high impact / medium effort).** `ink-caption` 10 px / `ink-meta` 11–12 px / `ink-body` 13–14 px / `ink-title` Cinzel 14–24 px, with the 9 px and 8 px stragglers retired. The scanline overlay costs roughly one type step of perceived legibility; 9 px captions are currently the weakest part of the otherwise strong legibility story.
3. **Add non-colour state glyphs to the tactical board (high impact / medium effort).** A chevron for reachable, a target glyph for attackable, a dashed border for advised movement — drawn in the existing gold/aether/crimson, never replacing the hue. This is the one screen where colour is load-bearing for decisions; it deserves redundant encoding before any further cosmetic polish.
4. **Formalise panel radius + elevation (medium impact / low effort).** Add `--radius-panel: 6px`, `--radius-panel-lg: 8px` and `--shadow-panel`, then expose `.gothic-panel` / `.gothic-panel--lg` so callers stop choosing between `rounded`, `rounded-md` and `rounded-lg` by habit. It removes 910 ad-hoc radius decisions and makes the 3 % surface separation read as intentional depth.
5. **Set a motion budget per screen (medium impact / low effort).** One hero animation per screen (idle unit breath, a single turn banner), everything else static; extended motion only on hover/focus and never infinite in the periphery. The new reduced-motion guard protects vestibular users, but the default experience currently animates several independent loops at once, which dilutes the two that carry gameplay meaning.

## Verification

- `npm run build` — **passes** (Vite build, 105 kB CSS; the new base rules, `.ink-meta`, focus ring, reduced-motion and Firefox scrollbar all present in `dist/assets/*.css`).
- `npm test` — **344/344 passing, 0 failing** (the 329 baseline plus 15 tests added concurrently by the save-schema agent; no test file in `src/game/` was touched here).
- `npm run lint` — **passes, exit 0** (`tsc --noEmit`, clean). During the audit it briefly showed 7 transient `TS2339` errors in `src/game/saveSystem.test.ts`, which belongs to another agent's in-flight save-schema work; that agent finished mid-audit and the run returned to clean. `tsc` never reported an error in `src/index.css` or any `src/components/` file, and this audit did not edit any `src/game/**` file.
