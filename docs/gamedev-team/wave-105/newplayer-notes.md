# Wave 105 — New Player Path lane notes (w105-newplayer)

Lane: `w105-newplayer` · 2026-12-25 · working tree on top of HEAD `577e6c5`
Owner request: *"guide a new player through the game by first being vetted, then becoming a vetting agent, then finding a spouse, having heirs and an Atlantis Maedchen (a bit like the onboarding already), this is separate gaming logic and should be launched in a separate agent."*

## Verdict

**PASS.** A separate new-player path now walks the opening arc in the owner's order and is
driven only by the campaign's own state — no counters, no marks, no new `CampaignState` field.
`npm run lint` exit 0; focused runner **1 test / 6 cases, all pass**; full `npm test` **269
runners, 269 pass, 0 fail** (13.7 s).

## What shipped

| Step id | Done when (real signal) | CTA → destination | Progress copy |
| --- | --- | --- | --- |
| `vetted` | `campaign.vetting.completed` | `Face Examinator-III` / `Enter Regula Octava Duel` → `world3d` | `n/4 inquiries answered`; switch to the duel CTA once all inquiries are answered |
| `vetting_agent` | `currentOfficeId === 'vetting_agent'` **or** `unlockedOfficeIds.includes('vetting_agent')` | `Open Offices` → `polity` / `offices` | `checkOfficeEligibility(campaign, 'vetting_agent')` first unmet reason, or the eligible apply copy with the office's own `applicationFee` (80 DA) |
| `spouse` | `dynasty.spouseAgentId` or `dynasty.spouseName` | `Open Citizens` → `polity` / `citizens` | courtship readout: bond `n/100`, affinity `n/45`; "is ready" at bond ≥ 60, affinity ≥ 45, ethical gap ≤ 50; calls out a gap > 50 as unwinnable instead of sending the player to grind gifts |
| `heirs` | `dynasty.heirs.length > 0` | `Open Domus & Lineage` → `polity` / `lineage` | married → `Welcome Heir Into <house>` (50 DA, firstborn is a daughter); not married → point back to courtship |
| `madchen` | `heirs.some(h => h.madchen?.enrolled)` | `Open the Heir Card` → `polity` / `lineage` / anchor `domus-heir-card` | names the eligible daughter + `hasMadchenPotential` reason (`Grit 25 — send her to the training camps at once.`); when nobody qualifies, names the grit floor (14) and the 75 DA tutoring route |

Pure API (`src/game/newPlayerPath.ts`):
`newPlayerPath(campaign)` → `{steps, done, total, complete, current}`;
`newPlayerPathSteps(campaign)` → ordered steps (adds `index`, `active` on the first unfinished
step, `locked` after it, `reward`, `cta`, `theater`, `politySubTab?`, `anchor?`, `progressLabel?`);
`currentNewPlayerStep(campaign)`; `newPlayerPathProgress(campaign)`;
`newPlayerPathObjective(step)` → the existing `CampaignObjective` shape.
`NEW_PLAYER_PATH_STEP_IDS` = `['vetted','vetting_agent','spouse','heirs','madchen']`.

UI (`src/components/NewPlayerPathPanel.tsx`): `<section data-testid="new-player-path-panel">`
with `data-current`, `data-done`, `data-total`; CTA `data-testid="new-player-path-cta-<current id>"`;
each row `data-testid="new-player-path-step-<id>"`, `data-status="done|current|locked"`,
`data-active="true|false"`; `new-player-path-toggle` (aria-expanded) and `new-player-path-dismiss`.
Starts unfolded only while nothing is done (`defaultOpen` prop overrides), folds to one row after
the first step; dormant `opacity-70` on later steps; ✓ / ◆ / ○ glyphs. All clicks go through the
existing `handleSelectObjective` router the guided banner uses.

Wiring: `src/App.tsx:299` (import) and `src/App.tsx:2931` (`<NewPlayerPathPanel campaign onGo=…/>`
beside `<CampaignObjectivesPanel>` inside `{!demoActive}`) — **the lead added this mount**; this lane
shaped the component to its `onGo(step)` contract and did not edit `App.tsx`. `onGo` rebuilds the
`CampaignObjective` from the step's `theater` / `politySubTab` / `anchor`, so it lands on the
world3d trial, Offices, Citizens or Domus & Lineage. No other screen was touched; no new route.

Docs: `docs/gameplay-complete-guide.md:73` — "New Player Path (Wave 105)" paragraph under §II.
`DOCUMENTATION.md` was left to the lead (it was already modified in the tree).

## Files

| File | State |
| --- | --- |
| `src/game/newPlayerPath.ts` | new, 381 lines — pure engine, no React |
| `src/components/NewPlayerPathPanel.tsx` | new, 173 lines — component |
| `src/game/newPlayerPath.test.ts` | lead seeded 4 cases (converted to one CASES runner by the consolidator); this lane added 2 cases into that table → **6 cases, 70 assertions, 1 top-level runner** |
| `docs/gameplay-complete-guide.md` | +1 paragraph at line 73 |
| `docs/gamedev-team/wave-105/newplayer-notes.md` | this file |
| `src/App.tsx` | lead's mount only (lines 299, 2931-2947); not edited by this lane |

## Evidence inspected / checks

| Check | Result |
| --- | --- |
| `npm run lint` | exit 0 (`tsc --noEmit`, clean) |
| `./node_modules/.bin/tsx --test src/game/newPlayerPath.test.ts` | `newPlayerPath.test.ts — 6 cases`, pass, 0 fail |
| `npm test` | **269 runners, 269 pass, 0 fail**, 13.7 s, exit 0 |
| Organic probe (real engines) | fresh → inquiries (`4/4`, CTA becomes `Enter Regula Octava Duel`) → `completeVettingDuel` → apply `vetting_agent` approved (5/5 BFT) → 6 × `courtAgent('gift')` → `proposeMarriage` → `welcomeHeir('Tiberia','Jurisprudence')` → grit 25, potential true → `enrollInMadchen` → `complete: true` |
| `npm run --silent test:parity` | **1 problem, expected — manifest stale**: `src/game/newPlayerPath.test.ts: raw assertions 70 != baseline 27; CASES entries 6 != baseline 4; row 4 name … not bound`. The lead owns `scripts/test-parity-manifest.json`; this lane did not edit it. Needs a manifest refresh for the 2 added cases (43 assertions) and the 2 new case names. |

Tests added beyond the lead's 4:
(a) the organic real-engine walk above (inquiries → duel → office → courtship → marriage → heir →
Mädchen), checking instruction/CTA/anchor/sub-tab and the `newPlayerPathObjective` adapter;
(b) the panel folds for a mid-path save, still exposes the `new-player-path-cta-vetting_agent`
CTA in the folded row, and with `defaultOpen` shows `data-status` done/current/locked with exactly
one `data-active="true"`.

## Risks / unverified

- **Parity manifest** not refreshed by this lane (by instruction) — `test:parity` exits 1 until the
  lead refreshes the `newPlayerPath.test.ts` entry (70 assertions, 6 cases). No other parity problem
  was reported.
- **Dismissal is per mount** (local `useState`), not saved: a reload brings the bar back. Accepted —
  no new save field was wanted; a cleared path still ends in a compact "Path complete" row until ×.
- **No E2E and no browser click-through** was run; the panel was rendered via `renderToStaticMarkup`,
  the CTA target router was verified by reading `handleSelectObjective` (it accepts these
  `CampaignObjective` fields) but not clicked in a live page.
- `vetting_agent` done also accepts `unlockedOfficeIds.includes('vetting_agent')` (offices held
  persist there after later appointments — "became a vetting agent" stays true); a synthetic save
  with only `currentOfficeId: 'legifer'` after a fresh vetting is correctly false.
- Locked-step instruction strings are pre-computed (e.g. the fresh save shows the unmet reason
  "Must first earn Civis Atlantis citizenship via Mission 1 Vetting." under locked step 2). They are
  not rendered until the row is open, and are accurate for the state.
- A later-milestone-already-true odd save keeps the **first** unfinished step as the sole pointer
  (pinned by the lead's test); done ticks are independent per step.
- `House & Lineage` is the docs' older name for the sub-tab; the live label is **Domus & Lineage**
  (`PolityView.tsx:1321`) and the new copy uses that.

## Wave-2 task (optional)

Add a focused E2E that loads a fresh save, asserts `new-player-path-panel` shows exactly one
`data-active="true"` row, clicks `new-player-path-cta-vetted` and lands in world3d; then a seeded
mid-path save asserts the folded row's CTA opens `offices`. Refresh the parity manifest first.
Out of scope: persisting dismissal, changing the existing guided banner.
