# Gameplay + Onboarding Review

## Verdict

The first ten minutes still work end to end, but minute zero now speaks with two voices.
The whole spine is wired: a fresh campaign lands in the walkable 3D city, Examinator-III's four inquiries unlock the Regula Octava duel,
a win auto-seals Civis Atlantis, reveals the civic role, and the guided card advances to the first civic duty.
I executed the four focused suites at HEAD 5c90f73: 4 files pass, 0 fail, 25 cases. There is no P0 and no P1.

The condition is the opening click. On one fresh-campaign object, `getGuidedNextStep` returns `Trial of the Thumb`
(cta `Enter the Trial of the Thumb`, theater `combat`, `arenaTrial: true`) while `newPlayerPath(c).current` returns
`Be vetted: pass the Trial of Spirit` (cta `Face Examinator-III`, theater `world3d`, `0/4 inquiries answered`).
Both cards render above the same 3D city (`src/App.tsx:3010-3033`): `CampaignObjectivesPanel` is governed by Wave 206's
unfixed ordering, and `NewPlayerPathPanel` opens by default when `path.done === 0` (`src/components/NewPlayerPathPanel.tsx:41-43`).
A brand-new player is told, in the same viewport, to enter an optional arena show and to face Examinator-III.
Neither route crashes and the arena skip is free, so this stays a recoverable onboarding defect.

**Grade: B (conditional pass).** Wave 207–215 closed none of the Wave 206 onboarding findings, and the onboarding
resources are unchanged since 58bfaa8. New this wave: the duplicate first-step surfaces (ONB-216-02) and a
spawn-versus-directions mismatch in the new-player copy (ONB-216-03).

## Evidence inspected

### Commands run (read-only)

- `git rev-parse --short HEAD` → `5c90f73`. `git diff --stat 58bfaa8..HEAD` on the eight onboarding resources
  (`src/App.tsx`, `src/game/progressionGuide.ts`, `src/game/newPlayerPath.ts`, `src/components/CampaignObjectivesPanel.tsx`,
  `src/components/NewPlayerPathPanel.tsx`, `src/components/CombatArena3D.tsx`, `src/components/VettingSpeechOverlay.tsx`,
  `src/components/ImperiumWorld3DView.tsx`) → 0 lines; the same set vs HEAD → 0 lines. The onboarding sources have not
  changed since the Wave 206 review.
- Focused suites, executed this session:

```text
./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts src/game/newPlayerPath.test.ts src/game/worldFirstOnboarding.test.ts src/game/progressionGuide.test.ts
→ exit 0: 4 files pass, 0 fail, 25 cases (arenaTrial 4 · newPlayerPath 6 · progressionGuide 10 · worldFirstOnboarding 5), 481.9 ms
```

- Fresh-campaign probe (`./node_modules/.bin/tsx -e`, one `createInitialCampaign` object → `getGuidedNextStep` + `newPlayerPath`):

```text
guided:     title "Trial of the Thumb" · cta "Enter the Trial of the Thumb" · theater "combat" · arenaTrial true
new player: id "vetted" · cta "Face Examinator-III" · theater "world3d" · progress "0/4 inquiries answered"
```

- `ls docs/civic-life-and-quarter.md` → No such file or directory (exit 2).
- The working tree also shows two uncommitted docs/skill edits unrelated to onboarding
  (`.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/ELICITATION-CADENCE.md`); I neither made nor touched them.
- Adopted and re-verified by `gameplay-onboarding` at HEAD `5c90f73`: the four suites again pass 25/25 cases, the
  fresh-campaign probe reprints the same two card answers, the eight-file diff stays empty, and every cited line
  anchor was re-read against the working tree.

### Documents and code read

- Gov docs: `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`,
  `docs/gamedev-team/wave-206/02-gameplay-and-onboarding.md`, `docs/gamedev-team/wave-206/00-synthesis.md`,
  `docs/gamedev-team/wave-215/00-synthesis.md`, `docs/gamedev-team/README.md:189-197` (Wave 206–215 ledger rows),
  the tail of `docs/gamedev-team/LEARNINGS.md`, `doctrine/theory-codex/doctrine-prompt.json` (19 volumens), `CLAUDE.md`.
- Code: `src/App.tsx`, `src/game/progressionGuide.ts`, `src/game/newPlayerPath.ts`, `src/game/arenaTrial.ts`,
  `src/game/polityEngine.ts`, `src/game/strategyEngine.ts`, `src/game/worldAudio.ts`,
  `src/components/CampaignObjectivesPanel.tsx`, `src/components/NewPlayerPathPanel.tsx`,
  `src/components/CombatArena3D.tsx`, `src/components/VettingSpeechOverlay.tsx`, `src/components/ImperiumWorld3DView.tsx`,
  and the four test files named above.

### First-ten-minutes path, read at 5c90f73

1. Start: `startNewCampaign` opens `world3d` at `src/App.tsx:1104-1106`; the title screen calls it with
   `DEFAULT_PROFILE` at `src/App.tsx:2485-2487`.
2. Two cards render together: `CampaignObjectivesPanel` then `NewPlayerPathPanel` at `src/App.tsx:3010-3033`,
   neither stage-gated. `NewPlayerPathPanel` initialises `open` from `path.done === 0`
   (`src/components/NewPlayerPathPanel.tsx:41-43`) and App passes no `defaultOpen`.
3. Top card: `arenaTrialPending(campaign)` at `src/game/progressionGuide.ts:693` (definition `src/game/arenaTrial.ts:17-18`)
   is tested before the inquiry count at `:711`, producing `Trial of the Thumb` (`:699`), its cta (`:702`) and
   `arenaTrial: true` (`:704`).
4. Lower card: `vettedStep` gives the instruction at `src/game/newPlayerPath.ts:92` and cta `Face Examinator-III`
   at `:93`; the `vetted` step is the active one on a fresh campaign (`src/game/newPlayerPath.test.ts:57-59`).
5. Thumb launch: `handleSelectObjective` routes `arenaTrial` to `arenaTrialLauncherRef` (`src/App.tsx:987-989`),
   which launches `arena_trial` (`src/App.tsx:1352-1354`); the skip button is `data-testid="arena-trial-skip"`
   (`src/components/CombatArena3D.tsx:6411-6420`) and `handleSkipArenaTrial` records `skipped`, clears combat and
   returns to `world3d` (`src/App.tsx:2149-2161`).
6. After the skip, `arenaTrialPending` is false and the next step is `Answer Examinator-III (0/4 Inquiries)` with
   cta `Face Examinator-III` and theater `world3d` (`src/game/progressionGuide.ts:717-721`). The in-world bubble
   shows the duel CTA only when `allPassed && !campaign.vetting.duelWon` (`src/components/VettingSpeechOverlay.tsx:432`,
   button `:475-480`); the overlay renders only while `!completed` (`src/components/ImperiumWorld3DView.tsx:10277-10286`).
7. Seal: `finalizeCitizenshipIfReady` (`src/game/polityEngine.ts:1206`) requires `allInquiriesPassed && duelWon && !completed`
   (`:1211`), sets the office to `civis` (`:1232`), pays +120 DA (`:1234`), sets a 20 dominance floor (`:1237`),
   adds +1 skill point (`:1238`) and sets `completed` (`:1241`). It is called from the fourth inquiry (`:1316`) and
   from `completeVettingDuel` (`:1333`).
8. Duel outcome: a win calls `completeVettingDuel` (`src/game/strategyEngine.ts:4312-4327`); a loss leaves the
   campaign unchanged (`:4231-4236`), so retry is possible. The role reveal is gated on
   `outcome.victory && missionType === 'vetting_duel' && next.vetting.completed` (`src/App.tsx:2093-2106`).
9. Next: after the seal the card becomes `Walk the Civic Quarter as <role>` (`src/game/progressionGuide.ts:745-751`),
   closing the opening loop.

### What is strong (keep)

- The arena skip is reachable and penalty-free: `src/components/CombatArena3D.tsx:6411-6420` and
  `src/App.tsx:2149-2161` write `recordArenaTrialVerdict(..., 'skipped')` and return to `world3d`.
- A duel loss is non-punitive and retryable: `src/game/strategyEngine.ts:4231-4236` returns the campaign unchanged.
- The seal is automatic and idempotent: `src/game/polityEngine.ts:1206-1241`, asserted at
  `src/game/worldFirstOnboarding.test.ts:146-152`.
- The role reveal is gated on the won duel (`src/game/worldFirstOnboarding.test.ts:55-63`).
- A clean campaign opens in `world3d` (`src/game/worldFirstOnboarding.test.ts:39-43`).
- Wave 206's canon observations (three named pillars versus four shipped inquiries; framework structure gated)
  are unchanged and not re-scored here.

## Findings

| ID | Severity | Evidence (file:line or command output) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| ONB-216-01 | P2 | `src/game/progressionGuide.ts:693` tests `arenaTrialPending` before the inquiry check at `:711`; title `:699`, cta `:702`; `src/game/arenaTrial.test.ts:58-59` pins it. Fresh-campaign probe: title `Trial of the Thumb`, cta `Enter the Trial of the Thumb`, theater `combat`, `arenaTrial: true`. | Wave 206 carry, unchanged. The top `Next step` sends a brand-new player to the optional Amphitheatrum show instead of Examinator-III's Trial of Spirit, inverting the canon order. Not blocking: the skip at `src/components/CombatArena3D.tsx:6411-6420` returns free (`src/App.tsx:2149-2161`). Repro: new campaign → objectives panel. | Reorder `getGuidedNextStep` so `Answer Examinator-III (0/4 Inquiries)` leads (theater `world3d`) and the Thumb is a secondary milestone; update `arenaTrial.test.ts:57-60`. |
| ONB-216-02 | P2 | `src/App.tsx:3010-3033` renders both `CampaignObjectivesPanel` and `NewPlayerPathPanel`; `CampaignObjectivesPanel.tsx:29,81-90` shows the Thumb title and cta; `NewPlayerPathPanel.tsx:41-43` opens when `path.done === 0`, `:77-83` renders `new-player-path-cta-vetted` (`Face Examinator-III`); `newPlayerPath.ts:92-93` carries the instruction. Probe printed both cards' different answers for one campaign object. | New this wave. Two competing primary first-step CTAs are visible at minute zero: `Enter the Trial of the Thumb` (launches combat via `src/App.tsx:987-989`) and `Face Examinator-III` (only switches theater and scrolls: `src/App.tsx:1040` → `:491-505`). A new player cannot tell which is the intended opening. Repro: start a new campaign, look at the top of the screen. | Give the opening one authority. While `vetting`, either suppress the `CampaignObjectivesPanel` `Next step` block or hide the `vetted` primary CTA in `NewPlayerPathPanel` so only a milestone list remains; both surfaces must read one helper. Make the surviving `Face Examinator-III` CTA land focus on the Examinator. |
| ONB-216-03 | P2 | `src/game/newPlayerPath.ts:92` says `Cross the north bridge to the Gate of Initiation`. Hero spawn is `(0, 1.8)` (`src/components/ImperiumWorld3DView.tsx:1658-1661`); `VETTING_AGENT_POS = [-2.75, 0.95]` (`:543`) and `VETTING_AGENT_INTERACT_RADIUS = 4.4` (`:544`), so the spawn is 2.88 units away. `worldAudio.ts:30` classifies `(0, 1.8)` in the `gate` zone. | New this wave. The new player already stands at the Gate, inside Examinator-III's interaction radius, so the instruction describes a bridge crossing that does not exist and could send a player walking north. Repro: fresh campaign → read step 1 of the new player path. | Reword to the real location (Examinator-III awaits at the Gate of Initiation, in the plaza beside the player) or move the spawn if the bridge walk is intended. |
| ONB-216-04 | P2 | `src/game/progressionGuide.ts:729` `title: duelWon ? 'Seal Citizenship Record' : ...`; `src/game/newPlayerPath.ts:99-100` `The duel is won...` / `Seal Your Citizenship`. Seal auto-runs in `src/game/polityEngine.ts:1206-1241`, called at `:1316`/`:1333`; the duel bubble requires `allPassed` (`src/components/VettingSpeechOverlay.tsx:432`). | Wave 206 carry. Dead, unreachable copy: a won duel already implies `completed === true`, so `Seal Citizenship Record` and `Seal Your Citizenship` never render, and they tell an engineer that a manual seal step exists. | Delete the `duelWon` branches in both files so the remaining step is unconditionally `Enter the Regula Octava 3D Duel`. |
| ONB-216-05 | P2 | `ls docs/civic-life-and-quarter.md` → No such file or directory (exit 2); `CLAUDE.md` cites the guide in its Docs map. | Wave 206 carry. Developer-facing only: the spec for the one flow every onboarding review touches has no home; future reviewers chase a dead reference. No player impact. | Author `docs/civic-life-and-quarter.md` as a developer spec (trial protocol, screen flow, save normalisation); do not touch `doctrine/*.md`. |

## Wave-2 task

### W2-ONB-216-01 — One first step: make the Trial of Spirit lead and delete the rival CTA

- **Goal:** On a fresh campaign the screen has exactly one primary first-step CTA and it opens Examinator-III's
  Trial of Spirit (`Answer Examinator-III (0/4 Inquiries)`, theater `world3d`); the optional Trial of the Thumb
  becomes a secondary milestone; the dead seal wording is removed; the step-1 directions match the gate-zone spawn.
- **Files:** `src/game/progressionGuide.ts` (`getGuidedNextStep` vetting branch `:692-735`), `src/game/newPlayerPath.ts`
  (`vettedStep` `:78-108`), `src/components/CampaignObjectivesPanel.tsx` (`:29-101`),
  `src/components/NewPlayerPathPanel.tsx` (`:41-83`); tests `src/game/arenaTrial.test.ts` (`:52-68`, `:105`),
  `src/game/newPlayerPath.test.ts`, `src/game/progressionGuide.test.ts`, `src/game/worldFirstOnboarding.test.ts`.
- **Acceptance:**
  1. A fresh campaign's `getGuidedNextStep` returns title `Answer Examinator-III (0/4 Inquiries)`, cta
     `Face Examinator-III`, theater `world3d`, and no `arenaTrial` flag.
  2. The two panels no longer present two primary first-step CTAs during `vetting`: either the objectives
     `Next step` block is suppressed while the new-player path is active, or the `vetted` row loses its own CTA.
     The test states that exactly one primary first-step CTA is rendered on a fresh campaign.
  3. The Trial of the Thumb stays launchable from one secondary entry, once per campaign, and its skip still
     returns to `world3d` with no penalty (`src/game/arenaTrial.test.ts` keeps proving the skip path).
  4. `getGuidedNextStep` never returns `Seal Citizenship Record` and `vettedStep` never returns
     `Seal Your Citizenship`.
  5. The fresh-campaign instruction no longer says `Cross the north bridge` and matches the `gate`-zone spawn.
  6. `./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts src/game/newPlayerPath.test.ts src/game/worldFirstOnboarding.test.ts src/game/progressionGuide.test.ts`
     is green and `npm run lint` is clean.
- **Out of scope:** the seal engine (`finalizeCitizenshipIfReady` is correct), `doctrine/*.md` and any canon edit,
  doc-parity tests, 3D art / BattleTransition / audio, the `docs/civic-life-and-quarter.md` spec, no browser E2E
  run, and no edits to other seats' files.
- **Runner-up / next:** author `docs/civic-life-and-quarter.md` (ONB-216-05) as a pure developer spec in `docs/`
  so future onboarding reviews stop citing a missing reference.

## Confidence

**Medium.** The verdict rests on source read directly at 5c90f73, one fresh-campaign probe and 25 passing unit
cases. I did not play the opening in a browser, so the claim that the first ten minutes work remains an inference
from wired code and tests, not an observed human session.

**Unverified:**

- No `npm run dev` browser session or `node tests/e2e/run-e2e.mjs` run; the walk from spawn to Examinator and
  the visual stacking of the two panels are unobserved (the overlap is read from JSX and the probe, not a screenshot).
- No visual or audio check of the `world3d` scene, `VettingSpeechOverlay` or `BattleTransition` on a real GPU.
- No LLM/Envoy or audience call exercised (server paths untouched this wave).
- No Blender/GLB provenance check this wave.

Only file written is this report; no app/tests/git changes.
