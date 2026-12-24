# Wave 92 — 02 madchen-ops: W2-MADCHEN-FIRSTBLOOD-01 + W2-ONBOARD-01

**Implementer:** `madchen-ops` (`task-21`) · Wave 92 · HEAD `3817920` + uncommitted working-tree changes · no commit made.
**Scope touched (write scope only — `strategyEngine.ts` not edited):**
`src/game/madchenBloodRites.ts`, `src/game/madchenBloodRites.test.ts`, `src/game/progressionGuide.ts`,
`src/game/progressionGuide.test.ts`, `src/game/progressionGuideLayers.test.ts`,
`src/components/MadchenOperationsPanel.tsx`, `src/components/PolityView.tsx`, `src/App.tsx`,
`tests/e2e/madchen-arena-gameplay.mjs`, `docs/madchen-blood-rites.md`, this report.

## Verdict

**IMPLEMENTED — unit-verified by focused tests, `npm run lint`, `npm run build` and the full `npm test` (2,574 pass); the rewritten
natural-path E2E is in the tree but was NOT observed passing end-to-end in this session** (renderer/CDP stalls under machine
load; the best run reached the `BEFORE BOMBING` board after first blood, sabotage and 3 real feed wins, and failed there only
on an over-strict dinarii expectation that has since been made data-driven — see the E2E honesty note).
`W2-MADCHEN-FIRSTBLOOD-01`: the Ludi Unterkind card now shares ONE resolver with the launcher, is disabled with the required
footer copy when no Mädchen is enrolled, names the daughter it will field, and the launcher refuses with a toast before any
fighter or victim is constructed.
`W2-ONBOARD-01`: a fresh Elite's guide now points at the Mädchen Dossier and the next covert rung (with the slay/humiliation
requirement in the title, so it survives < 1024 px), every blocked operation button prints its engine reason inline and links
it with `aria-describedby`, a sealed rung says "sealed", and a one-click `Feed the ledger — N wins to go` bout sits in the
same panel. The E2E now walks the whole ladder with **no seeded bloodlust**: first blood → sabotage → 3 real Ludi Unterkind
wins → bombing → 5 more real wins → assassination → refarm line.

## Evidence inspected

- `docs/gamedev-team/wave-91/04-eugenicist-doctrine.md:126-148` — W2-MADCHEN-FIRSTBLOOD-01 goal/acceptance (resolver,
  card, launcher, source assertions, docs line).
- `docs/gamedev-team/wave-91/02-gameplay-and-onboarding.md:145-156` — W2-ONBOARD-01 acceptance 1–4, including
  "remove the seeded `h.madchen.bloodlust=80` reload at `madchen-arena-gameplay.mjs:76`".
- `src/components/PolityView.tsx:6201-6335` (pre-edit card), `src/App.tsx:1283-1360` (`launchSpectatorBout`),
  `src/game/madchenBloodRites.ts`, `src/game/madchenOperations.ts` (readiness order / costs / `MADCHEN_VICTORY_GAIN = 8`),
  `src/game/progressionGuide.ts:531-653` (Domus branch), `src/components/MadchenOperationsPanel.tsx`,
  `src/components/MadchenOperationsPanel` usage in `PolityView.tsx:4783-4787`, `src/components/CampaignObjectivesPanel.tsx:55-86`
  (title always visible, detail hidden below `lg`), `tests/e2e/madchen-arena-gameplay.mjs`.
- `src/game/strategyEngine.ts:3828-3915` — read only: `fighter.kind === 'madchen'` spectator settlement records first blood,
  `recordMadchenBloodRiteBout`, `graduateMadchenIfReady`; graduates keep winning bouts for +8 bloodlust.
- `src/game/arenaSeason.ts`, `src/game/crowdDemand.ts:278-292`, `src/game/strategyEngine.ts:3652-3720` — a met crowd demand
  pays an extra `dinarii` reward on top of the 60 DA Ludi Unterkind purse (observed once: +55).
- A scratch probe (`/tmp`-only, deleted) exercised `resolveFirstBloodLaunch`, the guide, the static panel markup and the
  operation chain on synthetic campaigns (BL 22 → 46, refarm at 6, target switches to `north_atlantic`).

## Findings

### W2-MADCHEN-FIRSTBLOOD-01 — one resolver feeds the card, the name and the launcher

- `src/game/madchenBloodRites.ts:49` — `MADCHEN_FIRST_BLOOD_NO_CANDIDATE = 'Enrol a daughter in the Atlantis Mädchen first.'`;
  `:51-56` `MadchenFirstBloodLaunchResolution { ok; heirId?; reason? }`;
  `:70-90` `resolveFirstBloodLaunch(campaign, requestedHeirId?)`:
  a requested **enrolled** heir is honoured; otherwise rank = `(graduated ? 1000 : 0) + completed bloods`, first minimum by
  heir array order (so unfinished girls go before Elites, fewest bloods first, array order breaks ties); no enrolled heir →
  `{ ok: false, reason: MADCHEN_FIRST_BLOOD_NO_CANDIDATE }`. It never looks at `campaign.unterkind`; an Elite-only roster
  still fields the first Elite so the refarm bout never dead-ends.
- `src/components/PolityView.tsx:6238-6243` — `const madchenLaunch = resolveFirstBloodLaunch(campaign);` then
  `const madchen = madchenLaunch.ok ? campaign.dynasty.heirs.find((h) => h.id === madchenLaunch.heirId) : undefined;`;
  `firstBloodOpponent = madchenFirstBloodOpponent(campaign)` (line 6244) is unchanged.
  The card (`data-testid="arena-bout-unterkind"`, ~6304-6331) is `disabled={!madchen}`, passes `madchen?.id` as the 4th
  `onLaunchSpectatorBout('unterkind_practice', undefined, undefined, madchen?.id)` argument, prints
  ``Your Mädchen ${madchen.name} vs ${firstBloodOpponent.name} · male Unterkind…`` and otherwise the footer
  `Fighter: none — enrol a daughter in the Atlantis Mädchen`; the no-Mädchen title is
  `Enrol a daughter in the Atlantis Mädchen to open a First Blood card.`
- `src/App.tsx:1312-1326` — `const madchenLaunch = category === 'unterkind_practice' ? resolveFirstBloodLaunch(campaign, requestedMadchenId) : undefined;`
  then `if (category === 'unterkind_practice' && !madchen) { showToast(madchenLaunch?.reason ?? …); return false; }`
  BEFORE `const fighter = …` and before the victim; `const unterkind = category === 'unterkind_practice' ? undefined :
  (campaign.unterkind ?? [])[0];` (line 1326) means the only fighter built for that category is `kind: 'madchen'`, and the
  victim is `madchenFirstBloodOpponent(campaign)` (male Unterkind from roster, else "Unterkind Orphan"). `onEnterMadchenBloodRite`
  now forwards the heir id (`launchSpectatorBout('unterkind_practice', undefined, undefined, heirId)`).
- Tests: `src/game/madchenBloodRites.test.ts:202-326` — 3 new tests: refusal with boys only / empty / non-enrolled request,
  success with an enrolled girl and no Unterkind; ranking (Elite vs two bloods vs fresh twin, requested-id honoured, unknown /
  non-enrolled fall back, Elite-only roster fields first Elite); source assertions on PolityView + App (disabled card,
  onClick payload, footer copy, guard order before `const fighter =` and victim, `kind: 'madchen'` fighter branch reachable
  only for Mädchen).

### W2-ONBOARD-01 — the Elite's next click is visible, explained and one click away

- `src/components/MadchenOperationsPanel.tsx:137-239` (panel keeps `data-testid="madchen-operations-panel"`):
  - per heir, `nextRung` = first of `MADCHEN_OPERATIONS` not yet succeeded on the chosen target (142);
    `nextRungReady = madchenOperationReadiness(campaign, heir.id, nextRung.kind, chosenTarget)` (143-145);
    `feedShortfall` = graduated && firstBlood !== null && `value < nextRung.bloodCost` (146-150);
    `winsToGo = Math.max(1, Math.ceil((feedShortfall.bloodCost - value) / MADCHEN_VICTORY_GAIN))` (151-153) — 8 per win.
  - each button: `data-testid="madchen-op-${kind}-${heir.id}"`, `disabled={done || !ready.ok}`, `title` = readiness reason
    (or "already sealed"), `aria-describedby={blocked ? reasonId : undefined}`; when blocked, a visible
    `<p id="madchen-op-reason-${kind}-${heir.id}" data-testid="madchen-op-reason-…">` prints the engine's `ready.reason`
    (e.g. `Assassination needs 40 bloodlust (has 22). Win more arena bouts to feed the ledger.`); a sealed rung shows
    `✓ Sabotage · sealed`, stays disabled, says `Sealed on this target — no second strike needed.`
    (`data-testid="madchen-op-sealed-…"`) and carries **no** stale bloodlust refusal / `aria-describedby`.
  - feed block `data-testid="madchen-op-feed-${heir.id}"` with button `data-testid="madchen-op-feed-ledger-${heir.id}"`
    reading `Feed the ledger — ${winsToGo} win(s) to go`, `onClick={() => onEnterBloodRite?.(heir.id)}` (the existing
    PolityView wiring at `PolityView.tsx:4783-4787` already launches `unterkind_practice` with the heir id and no
    `madchenId`, so Arena uses its own disabled card); sub-copy `Ludi Unterkind bout · each win adds 8 bloodlust. {label}
    opens at {bloodCost}.` The offer is shown only while the next unsealed rung is bloodlust-short; once affordable it is gone.
- `src/game/progressionGuide.ts:351-405` — `interface EliteMadchenGuide` + `nextEliteMadchenGuide(campaign)`:
  the graduated heir whose next unsealed rung is short on bloodlust or ready; returns `{ heirName, label, targetName,
  bloodCost, bloodlust, winsToGo, reason }`. `:672-694` (after the drilling branch) — title
  `${heirName}: feed the ledger — ${winsToGo} wins to go for ${label} ${targetName}` when short, else
  `${heirName} · Elite — ${label} ${targetName}`; detail adds "Each Ludi Unterkind win feeds 8 bloodlust — the Dossier has
  the one-click Feed the ledger bout." (short) and always `Open the Mädchen Dossier under Polity → House & Lineage for
  sabotage, bombing and assassination.`; `cta: 'Open the Mädchen Dossier'`, `theater: 'polity'`, `politySubTab: 'lineage'`,
  `anchor: 'madchen-operations-panel'`. Because the requirement sits in `title` (always rendered, `CampaignObjectivesPanel`
  hides only `detail` below `lg`), the slay/humiliation requirement stays visible on < 1024 px. The drilling title also now
  spells the requirement ("… seal the Second Blood — needs 1 slay + 1 humiliation at 30 bloodlust").
- Anchor plumbing: `GuidanceAnchor` union in `progressionGuide.ts` and `GUIDE_ANCHORS` in `src/App.tsx:473` include
  `'madchen-operations-panel'`; `tryScroll` (`App.tsx:489`) only scrolls when `target.offsetParent !== null` (skips a
  `display:none` Domus tab); `PolityView.tsx:633` `if (externalSubTab === 'lineage') setDomusTab('family')` makes repeated
  guide intents land on the right tab.
- `docs/madchen-blood-rites.md` — two added lines: the resolver rule and the `Elite → Dossier → Feed the ledger` path.
- Tests: `src/game/progressionGuide.test.ts:331-420` — 3 new W2-ONBOARD-01 tests: (a) fresh Elite guide CTA is
  `Open the Mädchen Dossier`, anchor `madchen-operations-panel`, `politySubTab: 'lineage'`, not `Open the Domus Hub` and not
  `household-hub-panel`; (b) the requirement words (`slay`, `humiliation`) live in the always-visible title;
  (c) static render at BL 22 — assassination disabled with inline reason exactly
  `Assassination needs 40 bloodlust (has 22). Win more arena bouts to feed the ledger.`, `aria-describedby` points at that
  id, `title` alone is not the carrier, `Feed the ledger — 3 wins to go` offered; after 3 wins (BL 46) the offer is gone and
  assassination ready. `src/game/progressionGuideLayers.test.ts:136-157` updated: a graduate without first blood now gets the
  Elite/Dossier guide instead of the old `Hold a rite in the Domus Hub` / `household-hub-panel`.
- `tests/e2e/madchen-arena-gameplay.mjs` — rewritten natural path (no `bloodlust=80` seed): 1 real Ludi Unterkind first
  blood (BL 22, firstBloodCycle 1) → sabotage (7, sealed) → 3 real `Feed the ledger` wins (15 → 23 → 31) → bombing (6) →
  5 more real wins (14 → 22 → 30 → 38 → 46) → assassination (6, High Commissioner dead, target moves to North Atlantic) →
  refarm line `Feed the ledger — 2 wins to go` with inline `Sabotage needs 15 bloodlust (has 6)…`. Each feed bout runs in a
  fresh Chrome (`driver.relaunchBrowser()`, same server) that receives the real autosave through the Save → Load Autosave
  dialog (a second WebGL show in one headless Chrome loses the GPU channel on this Mac). Covert rolls are forced by
  `Math.random = 0.01` only (restored after each op). Dinarii assertions are data-driven: each win pays at least the 60 DA
  purse and the measured delta above 60 is the met crowd-demand reward (a real win met one: +55); the 45 + 90 + 150 DA costs
  stay exact.

### Checks (actual)

| Check | Result |
| :--- | :--- |
| focused `tsx --test src/game/madchenBloodRites.test.ts src/game/progressionGuide.test.ts src/game/progressionGuideLayers.test.ts src/game/madchenOperations.test.ts` | **41 pass / 0 fail** (~1.7 s) |
| `npm run lint` (`tsc --noEmit`) | **exit 0** |
| `npm run build` | **exit 0**, built in ~2 s (only the pre-existing chunk-size warning) |
| `npm test` (full suite) | **2,574 pass / 0 fail** (~26.6 s, exit 0; includes peer work present in the tree) |
| E2E `E2E_CHROME_NO_SANDBOX=1 MADCHEN_E2E_SKIP_SHOTS=1 node tests/e2e/madchen-arena-gameplay.mjs` | **NOT GREEN in this session** (13 attempts) — script runs; best verification = first blood → `FIRST BLOOD STATE` (BL 22, `firstBloodCycle 1`), one run through sabotage + 3 real feed wins → `BEFORE BOMBING` board; every attempt ended in a renderer/CDP stall, see note |

E2E honesty note: the natural path is implemented in `tests/e2e/madchen-arena-gameplay.mjs` (no `bloodlust=80` seed; a fresh
browser per feed bout via `driver.relaunchBrowser()`; data-driven 60 DA purse + met crowd-demand bonus). In 13 attempts under
a machine load of 8–35 (concurrent peer E2E runs, a peer `grep -rl … /tmp /var/folders`) it did not reach the final assertion:

- runs 1–2: Chrome's DevTools WebSocket closed after the first `combat-conclude` mouse click (in-page click + evaluate retry
  added);
- run 3: a second WebGL show in the same headless Chrome never reached a verdict within 90 s (fresh browser per feed bout
  added);
- run 4: `AppDriver.start` hit its 15 s timeout while the machine was loaded (one retry added);
- run 5: `Runtime.evaluate` hung right after `FIRST BLOOD STATE` (evaluate retry with 30 s timeout added);
- run 6: passed first blood → sabotage → three real feed wins (BL 15 → 23 → 31) → the `BEFORE BOMBING` board (sabotage sealed,
  bombing enabled at 31/100, assassination disabled with its inline reason, no feed offer); failed only the over-strict dinarii
  expectation 1518 vs 1508 (+55 met crowd-demand reward), which the data-driven purse assertion now accounts for;
- runs 7–13: each died on a renderer stall (`Runtime.evaluate` timeout or `CDP WebSocket closed`; the Chrome process was gone,
  no Chrome crash report) at a varying point — after `combat-conclude` (first blood or a feed bout), at handoff, or on the
  `preEuropa` read. Run 9 got through first blood + sabotage and printed `FEED THUMB spare · +4 ethics`; run 13 got through
  first blood and `FIRST BLOOD STATE`.

The stalls look environmental (the same step passes in other runs; the game logic is covered by the unit tests), but **the
end-to-end green run is NOT verified** — re-run the command above on a quiet machine.

## Wave-2 task

No blocking follow-up was found. Suggestions for the next wave:

- **W2-FEED-E2E-STAB**: renderer stalls after arena conclusion / state-changing clicks on a loaded machine (observed on
  runs 1–5, 7–13) make the long natural-path E2E flaky; give the E2E a per-step recovery (e.g. checkpointing after each
  settled bout so a run can resume) or run it on a quiet machine. The game logic itself was not shown to be at fault (the
  same steps pass in other runs).
- Keep the guide requirement text in `title` whenever a new Elite-facing requirement is added, because `detail` is
  `hidden lg:inline`.

## Confidence

- **High** for `W2-MADCHEN-FIRSTBLOOD-01`: pure resolver covered by unit tests (refusal, ranking, request, Elite-only), and
  the card/launcher source assertions match the real JSX (`disabled={!madchen}`, onClick payload, guard before any fighter).
- **High** for the panel/guide half of `W2-ONBOARD-01`: focused tests exercise the real `getGuidedNextStep` and
  `renderToStaticMarkup` of the panel at BL 22/46; a scratch probe showed the guide and the operation chain switching target
  and bloodlust to the refarm state.
- **Medium** for the E2E: the script is syntax-checked and its assertions are read from the real autosave and DOM; it reached
  the `BEFORE BOMBING` board with real feed wins, but **no full-green natural-path run was observed** here.
