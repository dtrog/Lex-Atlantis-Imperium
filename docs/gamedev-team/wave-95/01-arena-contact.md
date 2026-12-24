# Wave 95 — 01 arena contact: one contact clock for the live bout, the verdict and 2×

**Seat:** arena-contact · **Task:** task-44 (`W2-ARENA-CONTACT-01`) · **Tree:** HEAD `a53b784` + dirty Wave-94 / Wave-95 work, edited 03:19–03:37 · **No commit.**

## Verdict

**PASS — W2-ARENA-CONTACT-01 is implemented in the working tree.** Every live arena attack now takes its hit time from the authored contact key of the attack clip it plays instead of the old `220` / `360` ms guesses; the skinned attack clip, the live `hit`, the slash arc, projectile launch and impact ring all resolve on that one key. The 3D animation clock scales with show speed and the FX delay divides by the same speed, so 1× and 2× stay aligned. `resolveAttackVariant` reads the event's `attackStyle` first, so a caster power strike is a cast, not a slam. The verdict contact anchor is sampled from the fallen victim's posed chest/spine/neck/head and exposed through `data-arena-verdict-contact-*` until the beat clears.

Acceptance status: (1) pass — 2v2 simulation, every hit lands on its contact key, none early; (2) pass by source contract + frame arithmetic (no browser probe); (3) pass; (4) pass by source contract (anchor attributes wired, re-sampled each frame and cleared; no WebGL photograph taken); (5) pass — no gating, award, phase or save logic touched.

Measured: focused **184/184** across 6 suites; `npm run lint` exit 0; full `npm test` **2,591 tests, 2,591 pass, 0 fail** (25.3 s); `npm run build` exit 0 (`✓ built in 2.08s`, `dist/assets/index-DBtYTF1Z.js` 3,822.10 kB / gzip 1,087.35 kB).

## Evidence inspected

- `docs/gamedev-team/wave-94/06-arena-animation.md` — Verdict, P0-1 (two clocks), P0-2 (2× desync), P0-3 (verdict anchor above the body), P1-1 (`isAoE → slam`), the Wave-2 task and acceptance; `docs/gamedev-team/wave-94/05-animation-arts.md`, `07-animation-qa.md` skimmed.
- `src/components/scene3d/actorAnimator.ts:368` (`HUMANOID_ATTACK_CLIPS`), `:857` (`BEAST_ATTACK_CLIPS`) — the second key `t` of each attack clip is the contact key; both tables and the `AttackVariant` union were read and now exported.
- `src/game/arenaShow.ts:1530–1605` — per-strike `dueAtMs`, `attackStyle`, pending strike; `src/game/arenaShow.ts:1561` now calls `contactMsForShowStyle(style, isBeastUnit(unit) ? 'quadruped' : 'humanoid')`.
- `src/components/CombatArena3D.tsx` — render clock `:2436–2443`, attack playback `:3295–3420`, resolver wrapper `:807–825`, verdict strike beat `:4209–4238`, per-frame anchor report `:2612–2622`, teardown `:4378–4391`, caption `:4703–4708` / `:5517–5520`.
- `src/components/world3d/skinnedCastAnimation.ts:50–75` — `SKELETAL_ATTACK_PEAK_FRACTION` and `skeletalAttackLeadSeconds` now read the shared helper.
- `docs/arena-breeding-gambling.md:53,61`; parity pins `src/game/arenaDocParity.test.ts:582`, `src/game/docParityRegistry.ts:435`, `src/game/docParityWorld.test.ts:1321`.
- Baseline before this seat: 2,574 tests (task brief); `firstblood-aftermath`'s earlier full run: 2,585 tests / 14 fail, all in arena timing expectations that are now updated.

### Unverified

- No browser / WebGL run was made by this seat and no E2E was added: the verdict-anchor attributes and 2× visual sync are proven by source-contract tests and frame arithmetic, not by a frame-by-frame capture. `firstblood-aftermath` owns the Mädchen E2E, which covers the caption change.
- The exact 3D screen point produced by `sampleVerdictContactPoint` cannot be known outside a live scene; only the wiring is asserted.
- Cost of per-frame `reportVerdictContact` (bone lookups + a `getBoundingClientRect` per update) was not measured in a browser.

## Findings

### One contact key table (`src/game/arenaFinisher.ts:29–170`)

`ATTACK_CLIP_DURATION_SECONDS = 0.52`; fraction = second key `t` of the authored clip (`contactKeyFraction` falls back to the first valid key, else 0.50, for malformed tables):

| variant | slash | overhead | cleave | thrust | slam | cast | salute | combo | claw | bite |
|---|---|---|---|---|---|---|---|---|---|---|
| humanoid fraction | 0.50 | 0.56 | 0.55 | 0.48 | 0.62 | 0.62 | 0.42 | 0.34 | 0.50 | 0.50 |
| humanoid ms | 260 | 291.2 | 286 | 249.6 | 322.4 | 322.4 | 218.4 | 176.8 | 260 | 260 |
| quadruped fraction | — | — | — | — | — | — | — | — | 0.52 | 0.50 |
| quadruped ms | — | — | — | — | — | — | — | — | 270.4 | 260 |

- Exports: `attackContactFraction(variant, kind)`, `contactSeconds(variant, duration, kind)`, `contactMs(variant, kind, durationMs)`, `contactVariantForStyle(style)` (`bolt → cast`), `contactMsForShowStyle(style, kind)` (unknown style → slash), `resolveArenaAttackVariant(input)`.
- Live show styles map as: slash 260, thrust 249.6, cleave 286, slam 322.4, cast/bolt 322.4, beast claw 270.4, beast bite 260. A power strike uses the same contact key — the old `+70 ms` surcharge is gone.
- Old engine: `(isRanged ? 360 : 220) + (special ? 70 : 0)` → melee 220, melee special 290, ranged 360, ranged special 430. New: 249.6–322.4 humanoid, 260–270.4 beast.

### Live 2v2 simulation (`src/game/arenaShow.test.ts:3634`)

Deterministic 2v2 (murmillo hero + logician ally vs frozen murmillo + logician, 10 ms `advanceArenaShow` steps, 400-step cap):

- every `hit` is asserted `elapsed >= dueAtMs` (never earlier than the contact key) and `< dueAtMs + 10 ms`;
- measured attack→hit gaps: **slash = 260 ms on every swing; cast = 330 ms on every swing** (contact key 322.4 ms rounds up to the next 10 ms tick);
- `dueAtMs` equals swing-start elapsed + `contactMsForShowStyle(style)` to 1e-6; no shared flash.
- The engine's production 50 ms substep can only add up to one tick: hit lands in `[contactMs, contactMs + 50 ms]`.

### One clock for FX, skeleton and speed

- `CombatArena3D.tsx:2436–2443`: `const showSpeed = arenaShowLiveRef.current ? speedRef.current : 1; const animDt = scaledAnimDt * showSpeed;` — the rig clip now advances 2× faster at 2× instead of staying at 1× while the simulation doubles.
- `CombatArena3D.tsx:3302–3312`: `contactDelay = Math.max(0.03, contactSeconds(variant, actor ? actor.ctrl.getSnapshot().stateDuration : ATTACK_CLIP_DURATION_SECONDS, unit && isBeastCombatUnit(unit) ? 'quadruped' : 'humanoid') / showSpeedNow)`. Slash arc, hit burst, impact ring are queued in `ctx.pendingFx` at `ctx.elapsed + contactDelay` (was `attackDuration * 0.4`); projectiles launch at `contactDelay - flight` with `flight = min(0.18, max(0.06, contactDelay * 0.5))` so they land at the key; the trail-off still sheathes after the swing.
- `skinnedCastAnimation.ts:50–75`: skeletal peak fractions are built from `attackContactFraction`; `skeletalAttackLeadSeconds` returns `contactSeconds(variant, duration, kind)` — same numbers as before for the finisher clips (0.32 / 0.3328 / 0.672 / 0.576 / 0.6 s, pinned by `arenaSkeletalAction.test.ts`), one source.
- 2× assertion (`arenaFinisher.test.ts:281`): for all 8 show styles at speed 1 and 2, a 1/60 s rig clock advanced by `dt × speed` reaches the contact key within one frame of the FX wall delay `contactSeconds / speed`; at 2× the wall time is half the 1× value. Source-contract anchors pin both lines and `/ showSpeedNow`.
- Tested FX/skeleton/clock behaviour is arithmetic and source-contract; the browser frame was not captured.

### `attackStyle` first (`arenaFinisher.ts:148`, `CombatArena3D.tsx:807`)

- `resolveAttackVariant` now delegates to the pure `resolveArenaAttackVariant` and passes the event's `attackStyle`.
- Measured: caster special (`attackStyle: 'cast'`, `isAoE: true`, `promethium_igniter`, staff) → **`cast`** (was `slam`); `'bolt'` → `cast`; authored `'slash'`/`'overhead'`/`'cleave'`/`'thrust'`/`'slam'` respected; beast clips `claw`/`bite` respected.
- Turn-based events without a style keep the old heuristics: `hasCombo → combo`, support → `cast`, `isAoE → slam`, `beast_charge` / `slam` labels → `slam`. Only those genuine labels produce slam.

### Verdict contact anchor (`CombatArena3D.tsx:178–254`, `:4213–4238`)

- Old: `hitPoint = victimSpot.clone(); hitPoint.y = isBeast ? 1.05 : 1.25` — fixed height above the root, in front of a body pitched to the sand.
- New: anchor starts at `victimSpot (x, y + 0.55 beast / 0.60 humanoid, z)` with bone `fallback`, then `reportVerdictContact` re-samples `sampleVerdictContactPoint(root, scratch)` from the posed `hires_cast_override` rig bones `['chest', 'spine', 'neck', 'head']` at the strike beat and every skeletal update; the anchor is re-reported each render frame while the verdict holds (`:2612–2622`). Slash, burst, sparks, blood mist and later fatality VFX use the sampled point (`contactPoint` / `verdictContactRef.current.point`).
- DOM exposure on the host: `data-arena-verdict-contact-bone` (`chest|spine|neck|head|fallback`), `-contact-point` (`x,y,z` 3 dp world), `-contact-screen` (`x,y` in viewport px), `-contact-rect` (the victim's current screen rect), `-contact-inside-rect` (`true`/`false`), plus `data-arena-verdict-victim-rect` under its established name. The screen rect comes from `verdictFigureScreenRect(camera, root, view)` on the same anchored root. All five attributes are removed at the final beat (`:4387–4391`) and `verdictContactRef` is nulled. Humiliation path untouched (still its own branch).

### Adjacent change requested by `firstblood-aftermath` (task-45)

- `CombatArena3D.tsx:4703` `madchenFirstBloodSealed` = `combat.phase === 'victory' && combat.spectatorBout?.category === 'unterkind_practice' && combat.spectatorBout?.victim?.gender === 'male' && madchenBoutFighter !== undefined` (no verdict gate, so it is true on the MORS frame); caption `:5517–5520`: cycle defined → `First blood · cycle N`, sealed → `'First blood sealed'`, else `'First blood awaits'`. Live bouts stay on "awaits". Their E2E asserts this; notified them ("arena tests green", 03:30).

### Mechanical updates outside the declared write scope

- `src/game/arenaShow.test.ts`: old-timing expectations moved to the contact keys (dueAt 270→310, 340→310, 410→372.4; 11 `advanceArenaShow(..., 220)` calls → `260`; elapsed/surge 270→310; Wave-8 first-fall 300→350; titles updated).
- `src/game/arenaTrial.test.ts:39`: the helper's `elapsedMs` equality became "engine clock stops within the caller's last 100 ms tick" (engine ends at 15,650 ms vs caller 15,700 ms).
- `src/game/docParityWorld.test.ts:1321`: the arena strike-timing parity regex now matches `contactMsForShowStyle(...)` (label `contact-key wind-ups`).
- `docs/arena-breeding-gambling.md:53,61`: "Attack wind-up 220/360/+70" row and prose replaced with the contact-key table and the speed/FX alignment sentence; `src/game/arenaDocParity.test.ts:582` and `src/game/docParityRegistry.ts:435` updated to the new row text (these two were failing as soon as the guide changed).
- These files are not in the declared write scope; every change is a direct consequence of the contact-key change (tests and doc-contract pins), no unrelated behaviour.

### Files changed by this seat

`src/components/scene3d/actorAnimator.ts` (exports only), `src/components/world3d/skinnedCastAnimation.ts`, `src/game/arenaFinisher.ts`, `src/game/arenaShow.ts`, `src/components/CombatArena3D.tsx`, `src/game/arenaFinisher.test.ts` (+5 tests), `src/game/arenaShow.test.ts` (+1 test and timing updates), `src/game/arenaTrial.test.ts`, `src/game/arenaDocParity.test.ts`, `src/game/docParityRegistry.ts`, `src/game/docParityWorld.test.ts`, `docs/arena-breeding-gambling.md`, this report. No commits, no peer files reverted.

## Wave-2 task

**Title: `W2-ARENA-CONTACT-PROBE-01` — put the contact clock on a default gate, then `W2-ARENA-VARIETY-01`.**

1. Add one focused browser E2E (registered in the default E2E gate, not standalone) that measures in a real arena show: the attack→hit wall gap at 1× and 2× for one melee and one caster swing, that the host carries a numeric `data-arena-verdict-contact-point` on the MORS frame and `data-arena-verdict-contact-inside-rect === 'true'` through the strike beat, and that it is cleared afterwards. This is the half of acceptance (1), (2) and (4) that no unit test can see. Keep the throwaway `/tmp` source scripts out of the suite.
2. Then take the runner-up from `06-arena-animation.md`: alternate attack clips per weapon, a per-hit crowd lean, and a `taunt_crowd` beat inside cooldown gaps (P1-1, P1-3, P2-1). Still not in scope: new GLB verdict clips for the four fallback families (P1-5 asset work), Mädchen Blood Rites arena beat (P1-6), verdict camera geometry, thumbs UI.

## Confidence

- **High** that the contact keys equal the authored clip keys: `ATTACK_CONTACT_FRACTION` is computed from the shipped tables, and the exact fractions (0.50/0.56/0.55/0.48/0.62/0.62/0.42/0.34, beast 0.52/0.50) are pinned by test.
- **High** that live humanoid hits are no earlier than the attacker's contact key: deterministic 2v2 simulation measured slash 260 ms and cast 330 ms on every swing in 10 ms ticks; the inline `assert.ok(elapsed >= dueAtMs)` would fail on any early hit.
- **High** that the resolver prefers `attackStyle` and that no gating/award/save code was touched (diff is limited to the listed files; full suite green).
- **Medium-high** for 2×: the two clock lines and the division are pinned by source contract and the frame arithmetic closes within one frame for every style, but no browser capture was made and reduced-motion / slow-motion (`finisherSlow`) interactions were not instrumented.
- **Medium** for the verdict anchor's visual result: the fallback height, bones and attribute wiring are pinned, but the actual projected point inside the victim rect and the on-screen look were not photographed here.
- **No E2E was added or run by this seat**; the GPU/browser gate was left to `firstblood-aftermath` and the QA seat.
