# Team Wave 95 — The Frame Tells the Truth (lead close-out)

**Verdict: complete — the four accepted animation/aftermath tasks landed and the whole unit fleet is consolidated to 258 registered cases. One contact key now drives live arena hits, skeleton and FX at 1× and 2×; the verdict poster keeps type off the arm and the condemned whole in frame; the First Blood result card tells the player what was sealed and returns to the Mädchen ladder; the default E2E fleet samples the live mixer through the verdict beat; and the 2,601 unit cases are folded into 258 table runners with exact assertion parity (2,620 original case names, 24,750 assertion call sites). Nothing is committed; base is `a53b784`.**

## Delivered — implementation (tasks 44–48)

| Report | Owner | Task | Result |
| :--- | :--- | :--- | :--- |
| `01-arena-contact.md` | arena-contact | task-44 / W2-ARENA-CONTACT-01 | **PASS.** One contact table in `src/game/arenaFinisher.ts` (slash 260, thrust 249.6, cleave 286, slam/cast 322.4, beast claw 270.4, bite 260 ms) drives live `dueAtMs`, the skinned clip lead, hit bursts/arcs/rings/projectiles and the verdict lead. Skinned clock scales with show speed and FX delay divides by the same speed; `resolveAttackVariant` reads `attackStyle` first (caster special → `cast`); the verdict VFX anchor samples the posed chest/spine/neck/head and exposes `data-arena-verdict-contact-*` until the beat clears. 2v2 sim: every slash gap 260 ms, cast 330 ms, none early. Focused 184/184; lint 0; full 2,591/2,591. No browser by this seat. |
| `02-firstblood-aftermath.md` | firstblood-aftermath | task-45 / W2-FIRSTBLOOD-AFTERMATH-01 | **PASS.** Read-only `firstBloodAftermath(before, after, outcome)` (strategyEngine.ts:4708–4825) feeds a BattleSummary hero block: verdict, "First Blood sealed · cycle 1", heir XP +40, bloodlust 0→22, n/4 ladder + next-rite requirements, and a Continue that lands on Polity → lineage (Mädchen panel open). Legacy `XP Gained +0` tile is gone on this path; the HUD caption flips to "First blood sealed" on the terminal MORS frame. Focused 11/11; full 2,591/2,591; build 0. Live E2E run 3 exit 0 (`MADCHEN_ARENA_GAMEPLAY_OK`), new screenshot `docs/screenshots/madchen-firstblood-aftermath-live.png`. Two earlier runs failed on the seat's own newly-added regexes (documented), not app code. |
| `03-verdict-safe-frame.md` | verdict-frame | task-46 / W2-VERDICT-SAFE-FRAME-01 | **PASS.** Shared `VERDICT_POSTER` band contract + `projectVerdictPoint` / `verdictPosterExtent` / `layoutVerdictDuel` in `arenaVerdictCamera.ts`; `planVerdictCamera({poster})` lifts the lens/target over the band and backs off ≤8.6 m within the wind-up FOV. `CombatArena3D` samples padded world silhouettes, sets `data-arena-verdict-poster-fit`, renders the strike poster in a measured band in `vh`; long names wrap/shrink without truncation; legacy no-poster output unchanged. Focused 16/16; 100-plan sweep + 9,072 legacy plans; lint 0; full 2,598/2,598; build 0. |
| `04-animation-truth.md` | motion-proof | task-47 / W2-ANIM-MOTION-PROOF-01 | **PASS.** Read-only runtime hooks: `data-animation-phase`, getter-driven `data-arena-verdict-clip-time`, `window.__arenaAnimProbe()` (CombatArena3D.tsx:2497–2543, 2740–2749, 2777–2814); getters/describe in `skinnedCastAnimation.ts` + `livingCast.ts`. New `tests/e2e/arena-animation-truth.mjs` (`ANIM-01` fatality, `ANIM-02` humiliation) registered in the default fleet (180 s timeout, fresh browser epoch). Registered run 2/2 in 46.7 s; each kind also passes standalone. Mutation check (held branch forced false) → exit 1 with the missing phase subsequence; source restored sha-identical, rebuild + E2E exit 0. Focused animation 77/77; full 2,601/2,601; lint/build 0. `tests/e2e/README.md` + fleet manifest now 70 .mjs / 7 suites / 248 tests. |
| `05-test-consolidation.md` | test-consolidator | task-48 / W2-TEST-94-01 | **PASS.** 258 files register exactly **258 `npm test` cases** (≤400; was 2,601): 248 static files mechanically converted (`scripts/consolidate-tests.mjs --write --all`), six dynamic tables hand-built, two timeout files wrapped, two pilots kept. **2,620/2,620** original case names and **24,750 = 24,750** raw = lexical assertion call sites preserved; `node scripts/test-parity.mjs` → `PARITY OK` (manifest `scripts/test-parity-manifest.json`); converter fixed to copy callbacks byte-for-byte after a template-literal reindent regression in `officePracticesUi`; failure still names its case. `npm test` 258/258 pass (TAP 13,378.9 ms), lint 0, build 0. No pruning done; E2E fleet not rerun by this seat. |

## Lead integration verification (fresh, after all five reports)

- `npm run lint` — exit 0.
- `npm test` — **258 tests / 258 pass / 0 fail / 0 cancelled / 0 skipped / 0 todo**, TAP `duration_ms` 12,012.76 (the count drop is the consolidation, not removed coverage; 24,750 assertions remain).
- `npm run build` — exit 0 (1.49 s; pre-existing >500 kB chunk-size warning only).
- `node scripts/test-parity.mjs --json` — exit 0, `ok: true`, files 258, raw 24,750/24,750, lexical 24,750/24,750, nameChecks 2,620, missingFiles [], extraFiles [], problems [].
- `git diff --check` — exit 0. Worktree: 301 status entries, 22 untracked; no commit.
- `wave:check --wave 95 --implementation --require-synthesis` — PASS after this file: 5 reports, 0 issues, synthesis present. (`--implementation` is required: without it the gate expects the 16-seat review roster, not a focused implementation wave.)
- Lead edits: this synthesis, the Wave-95 lead close-out section in `docs/gamedev-team/LEARNINGS.md`. Seat reports and their measured numbers were left as written.
- E2E — lead re-run: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="ANIM-"` → **2/2 passed, 0 failed (46.5 s)**, ANIM-01 22,825 ms, ANIM-02 21,572 ms, 1 browser recovery for the second test. Owner-run: same pair 2/2 (46.7 s), and `madchen-arena-gameplay.mjs` exit 0 (`MADCHEN_ARENA_GAMEPLAY_OK`) after the aftermath card landed. The full 70-script fleet was not re-run. The animation pair runs at 2× show speed with a fresh browser epoch after headless Chrome CDP 1006 flakiness; one fatal 1006 should be treated as environment evidence and re-run once.

## What the wave closes

- The Wave-94 animation panel's P0s are addressed in bytes: one contact clock (06 → 44), safe poster/camera fit (05 → 46), live motion proof in the default E2E gate (07 → 47), and the First Blood aftermath card (08 → 45).
- The user's test-fleet mandate is met on the deterministic measure: **258 registered unit cases ≤ 400**, 2,620 original case names, 24,750 assertion sites exact both ways. Added browser proof: 2 new registered E2E tests (`ANIM-01/02`).
- Wave-94 core fixes from tasks 35–38 remain in the same uncommitted tree (see `wave-94/00-synthesis.md`).

## Accepted / remaining queue (next wave)

1. **W2-ANIM-MOTION-PROOF-02** (04) — reduced-motion browser run, a 1× show sample, restore `move` to the required state union via a longer pre-melee window, optional 1006 crash-tail logging/retry only on liveness failures.
2. **W2-VERDICT-POSTER-LIVE-01** (03 follow-up) — read `data-arena-verdict-poster-fit` in a live settled strike and assert `gapPx/leftPx/rightPx/bottomPx ≥ 16` + `band ≤ 0.34`; optional bottom-share enforcement and 3-victim prop-label cap. (May fold into 04's harness.)
3. **W2-ARENA-CONTACT-PROBE-01** (01) — the browser half of the contact proof (1×/2× wall-gap, contact attributes on MORS frame, inside-rect, cleared afterwards); partly covered by ANIM-01/02 — read before duplicating.
4. **W2-TEST-95-01** (05) — wire `node scripts/test-parity.mjs --json` into a `test:parity` npm script / standing verification gate (package.json was outside task-48's edit set).
5. Live Thumb diversity on the First Blood card (slay/spare/humiliate labels), legacy-Elite `4/4` coherence decision, and FC-02/FC-03/FC-05–FC-08 from `wave-94/08-field-notes.md`.
6. Still deferred from earlier: W2-CIVIC-POST-IN-WORLD-01 (lead design decision; conflicts with an E2E-enforced scroll), W2-ARENA-VARIETY-01, W2-VERDICT-INK-TYPE-01, W93-E2E-WATCHDOG-02, W93-E2E-02, W2-PRUNE-93-02, W2-PSY-91A / W2-TYPE-PLAQUE-01 / W2-AUDIO-16 / W2-PROP-04, W2-TEST-94 runner-up items.

## Open / caveats

- **No commit.** Base `a53b784`; the working tree holds Wave-94 + Wave-95 plus whatever else peer sessions left dirty (301 entries). Do not reset it.
- **Unverified by the lead:** Mädchen/aftermath E2E not re-run by the lead (owner pass run 3); reduced-motion live path; a 1× show sample in the browser; live poster-fit/pixel read (poster band measured analytically + static Chrome replica only); GPU hardware / Safari / Firefox / mobile; other 68 E2E scripts.
- **Legacy-Elite nuance:** the Mädchen E2E seed is `graduated: true`, so the card truthfully shows `First Blood sealed` beside `4/4 · Ladder complete` (pre-existing record + briefing agree). Fresh-graduate paths (`1/4 → Second Blood`) are unit/markup-verified only.
- **Test parity limit:** pre-conversion byte snapshot of the 248 converted files was not kept; restoration is guaranteed by the exact inverse transform + token parity + green suite. No pruning was done; wall time did not improve (13.38 s vs 12.35 s baseline TAP) — the win is registered-case count and preserved coverage.
- **Headless GPU flake:** `ANIM-` runs at 2× show speed with fresh browser per test after a CDP 1006 death when two real-time shows shared a browser; root cause not isolated.

## Confidence

**High** on the wave's determinism (258/258 unit cases, 24,750 raw = lexical assertion parity, lint/build zero, gate PASS) and on the landed contact/safe-frame/aftermath code as covered by the unit suites. **High** on the animation E2E and Mädchen E2E as owner-run evidence (2/2 and one successful run). **Medium** on live pixel/visual sync and on long-run stability of the 2×-speed headless Chrome runs; **Unverified** items are named above rather than claimed.
