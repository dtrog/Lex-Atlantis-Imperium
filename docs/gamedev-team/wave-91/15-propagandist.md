# Wave 91 — Propagandist Review

**Seat 15 of 16 · Wave 91 · review only.** One question: *Does information warfare change what the city believes — and can the player see it?* Scope: propaganda, the belief vector, the Acta Diurna board, the arena crowd narrative, and the denarius/favor engines. Not covert Zersetzung (seat 14), not general lore (05), not the vice economy (12).

**Baseline read:** HEAD `3817920`; bytes read 2026-12-24 00:57–01:53 CET (23:57–00:53 UTC), HEAD unchanged on re-check at 00:50 UTC. The tree was not clean at read (pre-existing wave edits): `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/civic-life-and-quarter.md`, `docs/finance-engine.md`, `docs/gamedev-team/LEARNINGS.md`, `docs/gamedev-team/README.md` modified; `docs/gamedev-team/wave-91/` untracked.

## Verdict

**PARTIAL — the belief vector is real and visible; the arena's verdict is still not a message.**

Wave 89 (W2-PROP-02, the task this seat filed in Wave 87) landed, and it fixed the two worst Wave 87 defects. `CampaignState.propagandaBelief` (`src/game/types.ts:133-137`) exists; the domestic branch of `spreadPropaganda` writes signed trust/fear/resentment deltas tiered by technique kind (`src/game/propagandaEngine.ts:131-143`, applied at `:291-301`); `computePublicMood` reads those three registers into the public mood (`src/game/npcSentiment.ts:43-46`, folded at `:56/:64/:76`); and the eight domestic crafts are exposed as eight buttons in the War Table (`propagandaFeedback.test.ts:12-22` pins the `propaganda-domestic-${tech.id}` template). A domestic broadcast now visibly moves a belief number the player can read, and the mood line is consumed by the 3D HUD (`world3d-city-mood`) and the Acta Diurna board. The core question is answered in the affirmative *for the broadcast lever only*.

The gap this wave's brief points at is real and unaddressed: **the arena spectacle verdict is a cosmetic lever.** `spectacleVerdict` (`slay` / `humiliate` / `spare`) moves the bout-local crowd meter (`src/game/crowdMoodEngine.ts:286-289`), the live barker feed (`src/game/arenaBarker.ts:424-426`), and the spectacle grade (`src/game/spectacleGrade.ts:187`) — and then evaporates. The single arena settlement point, `applyArenaOutcomePost` (`src/game/strategyEngine.ts:3577`, private, invoked from `applyCombatOutcome` at `:3498`), credits `arenaRecord` (crowd fervor/fame/boredom), dinarii, the ledger, the Wall of Names and roster removal, but writes **nothing** to `polityChronicle`, `livingWorld.dispatches`, or `propagandaBelief` — a grep for both field names in `strategyEngine.ts` returns only the seed at `:501`. So the most public, crowd-witnessed act in the game never becomes a city-wide message: the Acta Diurna does not post it, no dispatch waits on it, and the belief vector does not move. "A fatality should be a message" is false today.

One nuance the probe added: a verdict does move the computed mood a little through *other* registers. `spectacleVerdict` changes `ethicalScore` / `alignment.tyranny` (and for `spare`, `imperialSuspicion`), which `computePublicMood` reads — so a probed `spare` moved trust 35→36 and `slay` moved trust 35→33 / fear 28→29, while `humiliate` moved nothing at all and `propagandaBelief` stayed undefined in all three. That is a one-point drift through ethics, not a narrated act: no headline, no dispatch, no belief delta.

**The answer in four beats.**

- **Belief: yes, but it has exactly one writer and no decay.** `propagandaBelief` is written only by the domestic broadcast (`propagandaEngine.ts:291-301`) and read by `computePublicMood` → `cityMoodLine` → Acta Diurna + HUD. No world event — arena, war, execution, famine — writes it, and nothing lowers it except another broadcast. It is a propaganda-only register, not yet a model of public belief.
- **Acta Diurna: real, but arena-blind.** The board reads four pure sources (`src/game/actaDiurna.ts:209-235`): city mood, war footing, the newest `polityChronicle` act, and the newest pending `livingWorld` dispatch. None of the four is fed by the arena.
- **Arena crowd narrative: cosmetic.** `BoutCrowd` is "derived, never-persisted" (`crowdMoodEngine.ts:6-9`); the praeco/crowd/imperator lines and the verdict band are bout-local and write nothing durable except the next bout's fervor seed.
- **Credibility / counter-propaganda: absent.** No technique backfires, no claim is disbelieved, no rival message pushes an opposing delta. A rival or foreign broadcast takes the non-domestic branch and never touches `propagandaBelief`; there is no inverse lever and no per-cycle credibility term. Probed: repeated White took mood trust from 35 to 100 by the 23rd cast and never fell; belief `{trust, fear, resentment}` has no negative counterpart from outside.

## Evidence inspected

- Read in full earlier this wave: `src/game/propagandaEngine.ts` (533), `src/game/npcSentiment.ts` (113), `src/game/cityChronicle.ts` (78), `src/game/actaDiurna.ts` (256); `src/game/arenaCrowdReaction.ts` does **not** exist (crowd narrative lives in `crowdMoodEngine.ts` + `arenaBarker.ts`); `src/game/arenaBarker.ts` (475), `src/game/crowdMoodEngine.ts` (322), `src/game/spectacleGrade.ts` (256), `src/game/arenaTrial.ts`, `src/game/spectacleInterventions.ts:792-910`, and the Wave 87 seat-15 report.
- Targeted reads this pass: `src/game/propagandaEngine.ts:25,286-332` (log limit, belief write, record id, log cap); `src/game/strategyEngine.ts:3497-3500,3568-3600,3874-3896`; `src/game/spectacleInterventions.ts:792-910`; `src/game/propagandaFeedback.test.ts` (39 lines); `docs/zersetzung-and-propaganda.md:103,136`.
- Greps (verified, not assumed): every `propagandaBelief` writer in `src/game/*.ts` is `propagandaEngine.ts:295-300` (single); `polityChronicle` and `propagandaBelief` in `strategyEngine.ts` only at `:501`; `applyArenaOutcomePost` declared `strategyEngine.ts:3577` and called at `:3498`; `spectacleVerdict` consumers `crowdMoodEngine.ts:286`, `arenaBarker.ts:424-426`, `spectacleGrade.ts:187`, `spectacleInterventions.ts:792-895`.
- Read-only tsx probes run this session (scripts under `/tmp`, not in the repo): `/tmp/w91_prop15_probe.ts`, `/tmp/w91_prop15_verdict.ts`, `/tmp/w91_prop15_sat.ts`.
- Gate read: `npm run wave:check -- --wave 91 --json` → `ok:true`, `reports:16`, `missing:[]`, `issues:[]`, `warnings:[]`; `15-propagandist.md` `lines:80` before this expansion, all five headings `true`.
- Deliberately **not** run: `npm test`, `npm run build`, `npm run lint`, any E2E, any browser. No app/tests/git writes.

### Probe results (read-only tsx, starter campaign, profile `{name:'Valerius Corvus', roleId:'arbitrator', companionId:'sentinel', sigilId:'aquila'}`)

| Probe | Setup | Result |
|---|---|---|
| Starter baseline | `createInitialCampaign(profile)`, `dinarii: 50000` | mood `{trust:35, fear:28, resentment:42, dominant:'resentment'}`; `propagandaBelief === undefined` |
| One domestic White | `spreadPropaganda(c,'atlantis','atlantis','white_propaganda')` | belief `{trust:3, fear:0, resentment:-1}`; mood `{trust:38, fear:29, resentment:41}`; message includes `belief: trust +3, resentment -1` |
| One domestic Black / Memetic | same | Black belief `{-1,5,0}`, mood `{33,36,43}`; Memetic belief `{-5,11,2}`, mood `{29,44,47}` |
| Saturation | 40 consecutive Whites | belief `{trust:100, fear:0, resentment:-40}`; first mood trust `100` at cast **23**; mood at 40 `{trust:100, fear:56, resentment:0}` |
| 45 consecutive Whites | tests the log cap | 40 records kept, **36 distinct ids**, newest three all `prop_1_40` — id collision once the log is full |
| Verdict `spare` | `spectacleVerdict(base, fakeVictoryCombat, 'spare')` | ethical 17→21, dominance 18→16, suspicion −4; mood trust 35→36; `propagandaBelief` undefined before and after; chronicle count 3→3 |
| Verdict `humiliate` | same | ethical 17→15, dominance 18→20, tyranny 10→11, `arenaDestabilisation` set; mood unchanged 35/28/42; belief untouched; chronicle 3→3 |
| Verdict `slay` | same | ethical 17→11, tyranny 10→13, remains 0→1; mood trust 33 / fear 29; belief untouched; chronicle 3→3 |

### Signal routing — who writes what (grep-verified)

| Signal | Written by | Consumed by |
|---|---|---|
| `propagandaBelief` | `spreadPropaganda` domestic only (`propagandaEngine.ts:291-301`) | `computePublicMood` (`npcSentiment.ts:43-76`) → `cityMoodLine` → HUD + Acta |
| `polityChronicle` | civic/polity/life/census/damnatio/chancery engines | `actaDiurnaBoard` newest act (`actaDiurna.ts:213`) |
| `livingWorld.dispatches` | `arenaDiplomacy.ts` (envoy), `strategyEngine` step | `actaDiurnaBoard` pending dispatch (`actaDiurna.ts:214`) |
| `spectacleVerdict` | `spectacleInterventions.ts:842-895` | crowd meter, barker feed, spectacle grade — **bout-local only** |
| `arenaRecord.crowdFervor` | `applyArenaOutcomePost` (`strategyEngine.ts:3599`) | next bout seed (`crowdMoodEngine.ts:120-124`), grade |
| `arenaFallen` (Wall) | `recordArenaFallen` (via `applyArenaOutcomePost`) | `createCrowd` opening fervor (`crowdMoodEngine.ts:123`), armory panel |

## Findings

| ID | Sev | Evidence (`file:line` / probe) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| P-01 | P1 | `applyArenaOutcomePost` (`strategyEngine.ts:3577-3696`) settles every arena outcome and writes `arenaRecord`, dinarii, ledger, fallen and roster — but no `polityChronicle`, `livingWorld.dispatches` or `propagandaBelief`. Grep for either field in `strategyEngine.ts` returns only the seed `:501`. Probe: all three verdicts leave chronicle count 3→3 and belief untouched. | The single most public event in the game (a `slay`/`humiliate` verdict before a full crowd) is never propagandised. The Acta Diurna's "newest act of the chronicle" line (`actaDiurna.ts:213-220`) and the belief vector both stay silent after the bout. A fatal arena outcome is not a message. | In `applyArenaOutcomePost`, when `outcome.spectacleVerdict` is set, prepend a `PolityChronicleEntry` whose headline is built from the verdict + fighter/victim names, and apply a small belief delta (slay → fear, spare → trust, humiliate → resentment). |
| P-02 | P1 | `propagandaBelief` is written in exactly one place (`propagandaEngine.ts:291-301`); the grep shows no arena, crime, war or civic engine writes it, and no decay term exists. | "What the city believes" is a single-input meter: only an explicit broadcast moves it. Arena outcomes, executions, famines and wars change `computePublicMood` only through their incidental `stateControl`/`opposition`/`hunger`/ethics terms, never through belief. The model cannot express "the city heard about the arena." | Route one arena verdict into belief (P-01's delta) so a second, world-driven input exists; keep the delta small and clamped `-100..100`. |
| P-03 | P2 | `crowdMoodEngine.ts:6-9` documents `BoutCrowd` as "derived, never-persisted"; only `arenaRecord.crowdFervor`/`crowdBoredom` persist (`strategyEngine.ts:3599-3602`), consumed solely as the next bout's seed (`crowdMoodEngine.ts:120-124`) and the grade. | The barker's verdict lines and the crowd band (Baying/Roaring/Watchful/Restless/Bored) are the richest narrative text in the game and vanish at bout end. No board, NPC, or belief register re-tells them. This is the clearest cosmetic lever. | Same as P-01: promote the crowd verdict band (or the spectacle verdict) into a durable `polityChronicle` headline. |
| P-04 | P2 | Favor is parallel to belief: `arenaPatronage.ts:307-346` routes favor to agent loyalty / throne relation; `raceEngine.ts:87,1667` scales only the Ludi Cursus purse via `arenaFavorPrizeMultiplier`; the `favor_called` dispatch is a relation event. None feed `propagandaBelief` or `computePublicMood`. | The denarius/favor economy and the belief economy are disconnected universes: a patron favor or a favor-call never shifts what the city believes, so favor is currency with no public-opinion consequence. | (Runner-up) Have a settled patron favor or `favor_called` dispatch apply a ±1..2 trust delta, reusing the belief clamp. |
| P-05 | P2 | `actaDiurna.ts:209-235` reads mood/war/chronicle/dispatch correctly and never invents; `acta-diurna.mjs` pins the board. | The board is honest and deterministic — it "may omit, it may not invent" (`actaDiurna.ts:19`) — but its arena-blindness (P-01) means it omits the one event a Roman gazette would always post. | Extend `acta-diurna.mjs` to assert a seeded arena-verdict chronicle headline prints on the board. |
| P-06 | P2 | `propagandaEngine.ts:314` builds the record id as `prop_${cycle}_${(propagandaCampaigns?.length ?? 0)}` and `:325` keeps `.slice(0, PROPAGANDA_LOG_LIMIT)` with `PROPAGANDA_LOG_LIMIT = 40` (`:25`). Probe: 45 casts → 40 records, 36 distinct ids, newest three all `prop_1_40`. | Once the log reaches its cap every new broadcast reuses the same id; anything keyed by record id (receipts, dedupe, future per-record lookups, tests that find a campaign by id) collides. The player-facing "newest three" list still renders. | Derive the id from a monotonic per-cycle counter or the newest record's suffix + 1 (or a timestamp/random suffix); add a unit test that 45 casts yield 40 distinct ids. Not a save migration: ids are display/log data. |
| P-07 | P2 | `docs/zersetzung-and-propaganda.md:103,136` state the starter campaign's White moves trust `41→44` / "leaves trust 44 · fear 29 · resentment 39". Probe baseline on the same starter profile is `{trust:35, fear:28, resentment:42}`; after White `{38,29,41}`. No test in `src/game/*.test.ts` or `tests/e2e/*.mjs` pins the 41/44 numbers (`propaganda-mood.mjs` reads its totals from `DOMESTIC_PROPAGANDA_EFFECTS`). | Docs are rendered in-game (Codex → Documentation): a player who checks the mood line sees 38, not 44. The delta (+3 trust, −1 resentment) is correct; the baseline is stale. | Quote deltas only ("White adds trust +3, resentment −1") or re-derive the absolute numbers from a pinned `computePublicMood(createInitialCampaign(...))` test; do not hand-edit numbers again. |
| P-08 | P2 | No credibility, counter-propaganda, or backfire term exists: the only writer of `propagandaBelief` is the domestic branch; foreign/rival broadcasts take the other branch; no decay. Probe: trust reaches `100` at the 23rd White and stays there (40 casts → mood trust 100); nothing an opponent does moves it down. | Information warfare is one-directional and monotonic: there is no counter-message, no disbelief, no credibility cost for a lie, so "information warfare" can only ratchet public trust upward for the player. This is a design gap, not a bug in the landed vector. | Out of scope for the single Wave-2 task; record as the next propaganda design item (rival broadcast applies an inverse small delta; a credibility/reputation term scales belief deltas). |
| P-09 | P2 | Probe: `humiliate` changes ethical/dominance/tyranny and sets `arenaDestabilisation` only; unlike `slay` (remains +1) it records no remains and no `arena_humiliation` deed (deed count 0→0), and mood/belief/chronicle are untouched. `slay` and `spare` move mood only ±1 through ethics/suspicion. | The cheapest and most Roman verdict ("the thumbs turn to mockery") leaves the least durable trace of the three; a player who builds an identity around humiliation gets no public memory of it. | Include `humiliate` in the P-01 verdict headline/delta; the always-firing `arena_humiliation` deed at `strategyEngine.ts:3744` covers only armed humiliation weapons, not the thumbs verdict. |

### Finding detail and repro (read-only)

- **P-01 — arena verdict writes nothing durable.** Repro: `spectacleVerdict(base, fakeVictoryCombat, choice)` for `spare` / `humiliate` / `slay`; compare `polityChronicle.length` (3 before, 3 after in all three). The settlement step ends `return recordArenaSeasonBout(withHumiliationDeed, outcome)` (`strategyEngine.ts:3747`); nothing above that line touches `polityChronicle`, `dispatches` or `propagandaBelief`. The only deed written is the armed-humiliation one — `outcome.gear?.humiliation === true` (`:3743-3746`) — which the thumbs verdict does not set (probed deed count 0→0 for `humiliate`).
- **P-02 — single writer, no decay.** `grep -n "propagandaBelief" src/game/*.ts` lists the type, the normaliser, the readers, and `propagandaEngine.ts:295-300` only. Consequence: no world simulation can raise or lower belief; only the player's broadcast button can, and only upward in trust (White) or fear (dark crafts).
- **P-03 — crowd narrative is derived.** `crowdMoodEngine.ts:6-9` states `BoutCrowd` is derived and never persisted; the only survivors after a bout are `arenaRecord.crowdFervor` / `crowdBoredom` (`strategyEngine.ts:3599-3602`), which seed the next `createCrowd` (`crowdMoodEngine.ts:120-124`). Nothing re-tells a barker line.
- **P-04 — favor bypasses belief.** `arenaPatronage.ts:344-346` writes favor into an agent or relation effect; `raceEngine.ts:1667` multiplies a purse. No line feeds `propagandaBelief` or `computePublicMood`.
- **P-05 — the board is honest and blind.** `actaDiurnaBoard` (`actaDiurna.ts:209-235`) builds at most four lines: mood, war footing, newest chronicle act, newest pending dispatch. `tests/e2e/acta-diurna.mjs` asserts the chronicle line from the seeded trial act but has no arena case.
- **P-06 — log-cap id collision.** Repro: 45 × `spreadPropaganda(..., 'white_propaganda')` → `propagandaCampaigns.length === 40`, `new Set(ids).size === 36`, `propagandaCampaigns.slice(0, 3).map(p => p.id)` → `prop_1_40, prop_1_40, prop_1_40`. Cause: `:314` uses `propagandaCampaigns?.length` as the suffix and `:325` caps the list at 40.
- **P-07 — doc numbers drift.** `docs/zersetzung-and-propaganda.md:103` ("starter campaign one domestic White leaves trust 44 · fear 29 · resentment 39") and `:136` ("trust 41→44") versus probe `35 → 38`, `28 → 29`, `42 → 41`. The authored effect (`DOMESTIC_PROPAGANDA_EFFECTS` white: trust +3, resentment −1) matches; only the absolute baseline is stale. The E2E reads totals from the effect table, so it cannot catch the drift.
- **P-08 — no counter-lever.** Probed: 23 Whites → mood trust 100; 40 Whites → mood `{trust:100, fear:56, resentment:0}`, belief `{trust:100, fear:0, resentment:-40}`. Nothing lowers trust; foreign/rival branches never touch `propagandaBelief`. Note mood fear 56 while belief fear 0 — `computePublicMood`'s fear also reads other state, so the mood is not a pure readout of belief either.
- **P-09 — `humiliate` leaves the least trace.** Probe: `humiliate` → ethical 17→15, dominance 18→20, tyranny 10→11, `arenaDestabilisation` set; remains 0, deeds 0→0, mood 35/28/42 unchanged, chronicle 3→3.

### Doctrine scorecard

| Question the brief asks | Answer today | Evidence |
|---|---|---|
| Does a broadcast change what the city believes? | Yes | probe: White belief `{+3, 0, −1}`, mood trust 35→38 |
| Can the player see the change? | Yes — HUD mood line, Acta mood line, receipt | `cityChronicle.ts:41-56`; `actaDiurna.ts:209-235`; `propagandaFeedback.test.ts:23-27` |
| Is there a credibility / backfire model? | No | only writer is the domestic branch, no decay, no failure state |
| Is there counter-propaganda? | No | the foreign/rival branch never writes belief |
| Does an arena verdict become a message? | No | P-01; probe chronicle 3→3 for all three verdicts |
| Does favor or the denarius economy move belief? | No | P-04 |
| Is belief legacy-safe and bounded? | Yes | `saveSystem.ts:913-921` clamps to −100..100, missing → zeros |
| Does the propaganda log survive heavy use? | Mostly — ids collide after 40 records | P-06 probe |

### Reproduction (read-only; scripts written under `/tmp`, not in the repo)

```sh
./node_modules/.bin/tsx /tmp/w91_prop15_probe.ts    # starter mood, one White, 45-cast log, ids
./node_modules/.bin/tsx /tmp/w91_prop15_verdict.ts  # spare | humiliate | slay verdict deltas
./node_modules/.bin/tsx /tmp/w91_prop15_sat.ts      # 40 Whites, first trust 100
```

The probe scripts import from the absolute workspace path because they live outside the project; no application, test, or git state was modified.

**What is already strong — keep this.**

- The belief vector is real, tiered by craft, and visible end-to-end (`propagandaEngine.ts:131-143` → `npcSentiment.ts:43-76` → `cityMoodLine` → HUD + Acta). White truth raises trust; the dark crafts buy fear at a trust cost — the Wave 87 P-02 "White loses trust" bug is closed.
- All eight domestic buttons are exposed with per-craft price/disable/receipt (`propagandaFeedback.test.ts:11-27`).
- `computePublicMood` is pure and legacy-safe (`npcSentiment.ts:39-46` documents the byte-identical legacy path); `saveSystem.ts:914-921` normalises a missing/partial `propagandaBelief` to zeros clamped −100..100.
- The Acta Diurna is a clean, pure read-only view model with a word-boundary clip (`actaDiurna.ts:120-137`, 140-char headline cap) and a pinned walk-mask position.
- The barker feed is deterministic (FNV-1a, no RNG) and the crowd fold is a strict single fold (`crowdMoodEngine.ts:7`).

### Player-facing visibility walk (today)

1. **War Table → covert page → domestic craft button.** `onSpreadPropaganda('atlantis','atlantis',tech.id)` → toast with the engine message (includes `belief: trust +3, resentment -1`) and a new row in `propaganda-receipts` (`WarTableView.tsx:1303-1324` buttons; `propagandaFeedback.test.ts:22-27`).
2. **HUD mood line.** `world3d-city-mood` renders `cityMoodLine(campaign)` (`cityChronicle.ts:41-56`), which prints the live tally `trust … · fear … · resentment …` whenever the authored line is silent — so the +3 trust from White is readable.
3. **Acta Diurna board in the 3D city.** Shows mood, war footing, the newest `polityChronicle` act, and the newest pending dispatch (`actaDiurna.ts:209-235`; `world3d-acta-diurna` entity). A domestic broadcast does not post an act; only the mood line changes.
4. **After an arena verdict.** No board line changes, no receipt appears, no dispatch exists; the only later-visible effect is the ±1 mood drift that comes through ethics/suspicion, not through belief.

### What a PASS would require (not this task)

- One world event — ideally the arena verdict — writes both a durable chronicle act and a belief delta, so "what the city believes" has at least two inputs (`P-01`, `P-02`).
- A credibility / counter-propaganda term exists, even a small one (a rival message with an inverse delta or a per-cycle decay), so information warfare is two-sided (`P-08`).
- The docs' absolute mood numbers are pinned by a test or replaced with deltas (`P-07`), and the log cap cannot produce duplicate record ids (`P-06`).

## Wave-2 task

**W2-PROP-04 — An Acta Diurna act from every arena spectacle verdict.**

- **Goal:** When a spectator/gladiator bout settles with a `spectacleVerdict`, make the city hear it: prepend a `PolityChronicleEntry` (headline built from the verdict and the fighter/victim names, e.g. "The sands spare <victim> — the thumbs turn up" / "The arena claims <victim> — the crowd bays") so the Acta Diurna board's "newest act" line re-tells the outcome in the walkable city, and apply a small belief delta (slay → fear +2, spare → trust +2, humiliate → resentment +2) so the same verdict also moves `computePublicMood` through the belief register. This closes P-01/P-02/P-03/P-09.
- **Files:** `src/game/strategyEngine.ts` (`applyArenaOutcomePost`, `:3577` — the single settle point; add the chronicle + belief write guarded by `outcome.spectacleVerdict`); a new pure helper in `src/game/actaDiurna.ts` (or `propagandaEngine.ts`) to build the verdict headline and belief delta; `src/game/propagandaEngine.ts` if a shared belief-clamp helper is exposed. Tests: new `src/game/arenaPropaganda.test.ts` (+ `src/game/actaDiurna.test.ts` if the helper lives there); E2E `tests/e2e/acta-diurna.mjs`. No new save fields — reuse `polityChronicle` and `propagandaBelief` (both already normalised).
- **Acceptance:**
  1. `./node_modules/.bin/tsx --test src/game/arenaPropaganda.test.ts src/game/actaDiurna.test.ts` passes, and `npm test` stays green.
  2. Pure helper test: `verdictActa('slay', {fighter, victim})` returns a non-empty headline ≤140 chars naming the victim; `'spare'` and `'humiliate'` each return distinct wording; an unknown/absent verdict returns `null`.
  3. Settlement test through the real public entry (`applyCombatOutcome` / `applyArenaOutcomePost`, no mocks of the belief clamp): an arena outcome with `spectacleVerdict:'slay'` → `newestActaChronicle(next)` names the victim and `computePublicMood(next).fear` is strictly greater than before; `'spare'` → trust strictly greater; `'humiliate'` → resentment strictly greater; an outcome with no verdict leaves `polityChronicle` and `propagandaBelief` byte-identical; a legacy state with `propagandaBelief === undefined` does not throw and ends clamped within −100..100.
  4. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` still passes, extended with one assertion that a seeded arena-verdict chronicle entry prints on the board's "newest act" line (no new `data-testid`).
  5. No new save field; `saveSystem` normalisation untouched.
- **Out of scope:** counter-propaganda / credibility / decay (P-08); foreign or rival belief deltas; routing favor/denarius into belief (P-04); the 40-cap id collision (P-06); the doc-number drift (P-07); any new technique, price, or Zersetzung change.
- **Runner-up:** **W2-PROP-05 — a favor-call or patron favor moves belief.** In `arenaPatronage.ts` / `livingWorld/characterAgency.ts`, apply a ±1..2 trust delta when a patron favor settles or a `favor_called` dispatch resolves, reusing the belief clamp; acceptance: a pure test that a settled favor raises `computePublicMood(state).trust` by the documented delta and a legacy save is unchanged.

## Confidence

- **High** — the belief-vector routing and the arena-blindness claim. Every writer/consumer list above is a grep result run this session over `src/game/*.ts`, and the state transitions in the probe table are measured output from read-only scripts, not a memory of the source.
- **High** — the log-cap id collision and the saturation figures: read directly from `propagandaEngine.ts:25,314,325` and measured by `/tmp/w91_prop15_probe.ts` / `/tmp/w91_prop15_sat.ts`.
- **Medium** — P-04 and P-08 (absence claims: the greps prove no other engine writes the three fields in `src/game`, but a narrative effect could live in an LLM prompt I did not sample, or in `.tsx`/server code outside the grep scope).
- **Medium** — P-07: the probe uses one starter profile (`Valerius Corvus`, `arbitrator`); if the doc's 41 baseline was produced by another profile the number is still unpinned and the doc still cannot be reproduced from the code I read.
- **Unverified — no commands run:** whether `npm test`, `npm run build`, `npm run lint` pass today (not run; forbidden by this seat).
- **Unverified — E2E outcome:** whether `acta-diurna.mjs` and `arena-fatality.mjs` actually pass end-to-end; inferred from their source, no browser run.
- **Unverified — settle-path completeness:** that `applyArenaOutcomePost` (`strategyEngine.ts:3577`) is the *only* arena settle. I traced `applyCombatOutcome:3497` → `applyArenaOutcomePost:3498` and the grade path; an arena outcome settled elsewhere (e.g. a season-only path in `arenaSeason*`) could exist outside what I grepped.
- **Unverified — Mädchen blood-rite path:** `recordMadchenBloodRiteBout` (`strategyEngine.ts:3892`) is a separate domestic ritual that reuses arena combat; whether it should also post an act was not followed to its end.
- **Unverified — probe combat fixture:** the verdict probe used a minimal fake victory `CombatState` (`spectatorBout:true, phase:'victory', missionType:'gladiator_games', logs:[], turn:1`), not a real finished bout; it exercised `spectacleVerdict` exactly but not the full 3D/auto-resolve chain.
- **Not edited / out of scope:** `docs/zersetzung-and-propaganda.md` numbers (P-07) are reported, not fixed; the report file itself is the only workspace file written.

---

Only file written is this report. No app/tests/git changes.
