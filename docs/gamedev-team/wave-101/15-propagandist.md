# Wave 101 — Propagandist Review

Seat 15 (Propagandist), task-95, delegated by lead. Snapshot HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (2026-12-24 16:45–17:25 +0100), one commit above Wave 98's `e14e93d`. The shared tree was already dirty with peer lanes; nothing but this report was written.

Question: does information warfare change what the city believes, and can the player see it — after the verdict Acta + belief line work (W2-LORE-98-01, W2-PROP-04)?

## Verdict

**PARTIAL — a sanctioned thumb still pays its +2 into `propagandaBelief` and W2-LORE-98-01 has given that belief one readable sentence (the Veteran's crier blurb), but the first verdict every campaign gives (the Trial of the Thumb) is still belief-inert, the new bronze-face sentence turns the victim into a first name on every spare and almost every humiliate, and the belief sentence is absent at the thumb/receipt, absent from the board, and gone after the next chronicle act.**

- **What holds — the sanctioned card pays, once, on the mapped axis.** Probe B (`gladiator_games`, `spectator: true`, `spectatorBout.category='child_ludus'`, real public entry chain `spectacleVerdict → buildCombatOutcome → applyCombatOutcome`): `propagandaBelief` after settlement is `{trust:0,fear:2,resentment:0}` (slay), `{trust:2,fear:0,resentment:0}` (spare), `{trust:0,fear:0,resentment:2}` (humiliate); the zero-belief counterfactual differs by exactly that axis. Chronicle stays 4 → 4 (one act). Quiet `cityMoodLine` moves: 35/24/42 → 32/27/43 · 37/24/42 · 33/25/44.
- **The Trial of the Thumb still never moves belief (P-101-02, unchanged P-98-01).** Probe A: `arena_trial` spare and humiliate end with `propagandaBelief === undefined`, chronicle 4 → 4, ledger `{completed:true,verdict:'spared'|'humiliated',cycle:1}`. `strategyEngine.ts:3608–3609` still excludes the trial from `applyArenaOutcomePost` and `:3899–3903` still early-returns before any `settleVerdictPropaganda` call (`:3843` is the only belief write). The docs state the verdict rule without a trial exception (`docs/arena-breeding-gambling.md:274`, `docs/zersetzung-and-propaganda.md:103`).
- **The new face sentence loses the victim (P-101-01).** Same settled state as probe B: `actaDiurnaInscription(next).lines[0]` for spare is `CYCLE 1 — “The sands spare Wild — the thumbs turn up”` while the board's act line one row above carries the full `The sands spare Wild Caspian Lion — the thumbs turn up for Aurelia Vex`. A matrix of 3 verdicts × 6 realistic victims clipped 11/18: every spare was clipped, including `The sands spare Decimus — the thumbs turn up`; 5/6 humiliates were clipped (`The sands mock Murmillo — the crowd howls`). Cause: `ACTA_VERDICT_ACT_MAX=44` (`actaDiurna.ts:216`) minus prefix and a 21-char spare tail leaves 6 characters for the name (`actaDiurna.ts:220–232`, `:262–280`). The wave-99 claim "names the victim once" is false on the rendered face.
- **The belief sentence is real but transient and off the card (P-101-03).** `actaDiurnaVeteranBlurb` (`actaDiurna.ts:533–539`) adds `The city holds its breath; fear rises in the Forum.` immediately after a slay settlement — probe D. But probing E: prepend one unrelated chronicle act (`arena_crowd_1_9`) or run `advanceGlobalCycle` and the sentence is gone (belief unchanged). It is not on the victory receipt (`CombatArena3D.tsx:7989–8035`, no `belief` token in the file), not among the board's four lines (`actaDiurnaBoard` line array `actaDiurna.ts:413–432`; dossier renders only those at `ImperiumWorld3DView.tsx:9603–9632`), and `grep "verdictBeliefLine" src --include=*.tsx` → 0 lines; `grep -rl "propagandaBelief" src --include=*.tsx` → 0 files. In the loud state the 34-White probe makes all three verdicts leave `cityMoodLine` byte-identical (`The markets are loud with affection for the throne — a rare, fragile loyalty.`), and at cycle 4 the quiet line is prose with no digits.
- **Domestic craft is unchanged (P-101-04).** Probe H: 34 White casts at `atlantis` in one cycle take belief trust 0 → 100 for 2,040 DA, with dominance 100 and stateControl 78 at cast 34. Cast 35 is accepted, charged 60 DA, and still reports `belief: trust +3, resentment -1` while trust is pinned at 100 and only resentment moves (−34 → −35).
- **Wave-98 debt still open beside these:** P-98-04 positional dedupe, P-98-05 trial pre-spends satiety, P-98-06 fixture-shaped coupling assertion — re-measured below at this HEAD.

**Direct answer to the brief.** Information warfare does move what the city believes: a sanctioned `gladiator_games` verdict pays one `+2` delta on the mapped axis into `propagandaBelief` at settlement, and a domestic White broadcast nominally pays `trust +3, resentment −1` per cast (clamped). It does not move belief for the one verdict every campaign begins with (`arena_trial` spare/humiliate), and the player can only read the verdict's belief sentence in the Veteran's crier blurb while that verdict is the newest chronicle act — not on the settlement receipt, the bronze face or the board's four lines, and not with numbers in the mood line when the city is loud or the cycle is a multiple of four.

## Evidence inspected

Snapshot facts: `git rev-parse HEAD` → `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc`; `git log --oneline -3` → `67a6d28`, `e14e93d`, `501e822`; peer files already modified in the working tree (untouched).

| Command | Result |
| :-- | :-- |
| `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts src/game/arenaPropaganda.test.ts src/game/propagandaEngine.test.ts` | exit 0 · 3 files · 49 cases (19 + 6 + 24) · pass 3 · fail 0 |
| `grep "verdictBeliefLine" src --include=*.tsx` | 0 matches (the line reaches UI only via `actaDiurnaVeteranBlurb`) |
| `grep -rl "propagandaBelief" src --include=*.tsx` | 0 files |
| `./node_modules/.bin/tsx /tmp/w101prop/probe1.ts` | A · `arena_trial` spare and humiliate end-to-end |
| `./node_modules/.bin/tsx /tmp/w101prop/probe2.ts` | B · sanctioned child_ludus card, three verdicts, mood counterfactual |
| `./node_modules/.bin/tsx /tmp/w101prop/probe3.ts` | D/E · Veteran blurb, board lines, face line, newer act, `advanceGlobalCycle` |
| `./node_modules/.bin/tsx /tmp/w101prop/probe4.ts` | G · `verdictActaFace` 18-cell matrix; H · 34 White casts at `atlantis` |
| `./node_modules/.bin/tsx /tmp/w101prop/probe5.ts` | cast 33/34/35 states — clamp honesty |
| `./node_modules/.bin/tsx /tmp/w101prop/probe6.ts` | loud state + cycle 4 — mood line and Veteran line |
| `./node_modules/.bin/tsx /tmp/w101prop/probe7.ts` | P-98-04 interleave, P-98-05 history, P-98-06 101-state scan |
| `./node_modules/.bin/tsx /tmp/w101prop/probe8.ts` | P-98-05 satiety after a trial humiliate (via `verdictPayout`) |

**Source anchors (current bytes).**

- `src/game/strategyEngine.ts:3607–3609` — `applyArenaOutcomePost`; `const isArena = outcome.missionType === 'gladiator_games' || outcome.spectator === true; if (!isArena) return campaign;`
- `src/game/strategyEngine.ts:3794–3844` — `settleVerdictPropaganda`; `postedByThumb` at `:3805`; belief write at `:3843`; `:3899–3903` — `arena_trial` early return in `applyCombatOutcomeBase`.
- `src/game/propagandaEngine.ts:34–63` — `VERDICT_BELIEF_DELTAS` (`slay {0,2,0}`, `spare {2,0,0}`, `humiliate {0,0,2}`), `verdictBeliefDelta`, `VERDICT_BELIEF_LINES`, `verdictBeliefLine`; `:192–229` — `DOMESTIC_PROPAGANDA_EFFECTS` (white `{dominance:5,stateControl:2,belief:{trust:3,fear:0,resentment:-1}}`) and `domesticPropagandaSummary` printing the nominal vector; `:292–393` — `spreadPropaganda` (`atlantis` branch; only the `dinarii` gate).
- `src/game/actaDiurna.ts:216` — `ACTA_VERDICT_ACT_MAX = 44`; `:220–232` — `VERDICT_FACE_PREFIX` / `VERDICT_FACE_TAIL` (spare tail `' — the thumbs turn up'`, humiliate tail `' — the crowd howls'`); `:262–280` — `verdictActaFace`; `:413–432` — `actaDiurnaBoard` `lines: [moodLine, warLine, chronicleLine, dispatchLine]`; `:443` — `ACTA_FACE_LINE_MAX = 56`; `:465–520` — `actaDiurnaInscription`; `:533–539` — `actaDiurnaVeteranBlurb` (`const belief = verdict ? verdictBeliefLine(verdict) : null` at `:537`).
- `src/components/ImperiumWorld3DView.tsx:938` — Veteran `description: actaDiurnaVeteranBlurb(campaign)` (only consumer); `:9603–9632` — `world3d-acta-diurna` dossier renders `acta.lines.map` only (no belief line).
- `src/components/CombatArena3D.tsx:7989–8035` — `spectacle-verdict-receipt` block: crowd register, favour, chant; no belief node, no `data-testid="spectacle-verdict-belief"`; `grep belief` in the file → 0 matches.
- `src/game/actaDiurna.test.ts:785–821` — the Wave-99 face test whose `expected` map is `spare: 'The sands spare Brutus — the thumbs turn up'` / `humiliate: 'The sands mock Brutus — the crowd howls'` (the clipped form is asserted, labelled "names the victim once"); `:826–880` — 60-character victim test asserts only `line.includes('Quintus')`.
- `tests/e2e/acta-diurna.mjs:556` — `VERDICT_HEADLINE = 'The arena claims Decimus Varro — the crowd bays for Aurelia Vex'`; `:610–627` — the only face assertion uses the seeded cycle-38 **slay** of a two-word name that fits.
- `docs/arena-breeding-gambling.md:274` — "naming the victim once and clipping long names by word"; the same paragraph states the verdict belief rule without a trial exception; `docs/zersetzung-and-propaganda.md:103` — "an arena verdict moves the same register once, at settlement — slay fear +2, spare trust +2, humiliate resentment +2".

**Probe results the findings rest on.**

| Probe | What it ran | Result |
| :-- | :-- | :-- |
| A1 trial spare | `createInitialCampaign` → `createCombatEncounter(nation,'arena_trial',c)` → `startArenaShow` → `phase:'victory'` → `spectacleVerdict(...,'spare')` → `buildCombatOutcome` → `applyCombatOutcome` | thumb ok, `outcome.spectacleVerdict='spare'`, `missionType='arena_trial'`, `spectator=false`; belief `undefined` after thumb and after settle; chronicle 4 → 4; ledger `{completed:true,verdict:'spared',cycle:1}`; mood 35/24/42 → 36/24/42; top headline `The sands spare Murmillo Arena Champion — the thumbs turn up` |
| A2 trial humiliate | same, `'humiliate'` | belief still `undefined`; ledger `humiliated`; chronicle 4 → 4; mood 35/24/42 → 35/25/42 |
| B1–B3 sanctioned | `gladiator_games` + `{spectator:true, spectatorBout:{category:'child_ludus', fighter:heir}}`, same entry chain | belief `{0,2,0}` / `{2,0,0}` / `{0,0,2}`; counterfactual delta `{0,2,0}` / `{2,0,0}` / `{0,0,2}`; chronicle 4 → 4; board line prints the full `verdictActa` headline; mood after 32/27/43, 37/24/42, 33/25/44 |
| D blurb and face | settled sanctioned state, three verdicts | Veteran adds the matching belief sentence only after settlement (`true`, before `false`); inscription line 0 = `CYCLE 1 — “The arena claims Wild Caspian Lion”` (slay), `CYCLE 1 — “The sands spare Wild — the thumbs turn up”` (spare), `CYCLE 1 — “The sands mock Wild — the crowd howls”` (humiliate); board has 4 lines, none with a belief sentence |
| E lifetime | settled slay (`arena_verdict_1_3_slay` at head); then prepend `arena_crowd_1_9`; then `advanceGlobalCycle` | belief sentence present → absent after the newer act (`belief` still `{0,2,0}`) → absent after the cycle (`top chron_done_agent_logician_2`, belief still `{0,2,0}`) |
| F loud and cycle 4 | 34 White casts, then sanctioned verdicts; fresh state with `cycle:4` | loud `cityMoodLine` byte-identical before/after all three verdicts (mood 100/48/2, dominant trust); Veteran line still present; cycle 4 slay mood 35/24/42 → 32/27/43 yet line has no digits |
| G face matrix | `verdictActaFace(v,{victim})` for slay/spare/humiliate × `Murmillo Arena Champion`, `Wild Caspian Lion`, `Decimus Varro`, `Brutus of the Sand`, `Quintus Fabius Maximus Verrucosus Cunctator`, `Aurelia Vex` | slay 5/6 full (only the 50-char name clipped at a word); spare 0/6 full (all first-name clipped, 41–44 chars); humiliate 1/6 full (only `Aurelia Vex` fits) — 11/18 clipped |
| H White ratchet | `spreadPropaganda(c,'atlantis','atlantis','white_propaganda')` ×35 in one cycle | cast 1 → belief `{3,0,-1}`; cast 22 → mood trust 97; cast 23 → mood 100; cast 34 → belief trust 100 for 2,040 DA, dom 100 ctrl 78; cast 35 → ok, −60 DA (dinarii 97900), message `belief: trust +3, resentment -1`, after `{trust:100,fear:0,resentment:-35}` |
| I interleave (P-98-04) | thumb act at head, insert unrelated chronicle row, settle | two acts `arena_verdict_settled_1_5_slay` + `arena_verdict_1_3_slay`; belief `{0,2,0}` once |
| J trial history (P-98-05) | trial humiliate, then `verdictPayout('humiliate',{recentChoices})` | history `[{cycle:1,choice:'humiliate',victimName:'Murmillo Arena Champion'}]`; next-bout humiliate satiety 16 without history vs **10** with trial history |
| K spare coupling (P-98-06) | sanctioned spare over `stateControl` 0..100; compare resentment to the zero-belief counterfactual | differs in **41 / 101** values |

**Signal routing after Wave 99 (source reads + probes D/E/F/H).**

| Signal | Written by | At the thumb | At settlement | Player-visible surface |
| :-- | :-- | :-- | :-- | :-- |
| `propagandaBelief.{trust,fear,resentment}` | `settleVerdictPropaganda` (`strategyEngine.ts:3794–3844`) for `gladiator_games`/spectator only; `spreadPropaganda` domestic branch (`propagandaEngine.ts:292–393`) | never | +2 on the mapped axis, clamped −100..100 | **no** — 0 `.tsx` reads |
| `cityMoodLine(campaign)` via `computePublicMood` | `npcSentiment.ts` | can move (spare trust 35→36) | follows the new trust | yes — `ImperiumWorld3DView.tsx:9445`; numeric only when intensity < 60 and cycle % 4 ≠ 0 |
| Acta act (`polityChronicle[0]`) | `verdictActa` → `withVerdictMemory` (`spectacleInterventions.ts:914–918`) | posted | not re-posted while adjacent | yes — `actaDiurnaBoard(...).lines[2]` |
| Bronze face lines | `actaDiurnaInscription` (`actaDiurna.ts:465–520`) → `verdictActaFace` (`:262–280`) | reflects the newest act | reflects the settled act | yes — `lines[0]`, lossy for spare/humiliate |
| Veteran blurb | `actaDiurnaVeteranBlurb` (`actaDiurna.ts:533–539`) | no belief sentence | belief sentence only while the verdict is newest | yes — Veteran `description` (`ImperiumWorld3DView.tsx:938`) |
| victory receipt | `CombatArena3D.tsx:7989–8035` | — | crowd register, favour, chant | yes — **contains no belief line or field** |
| `arenaVerdictHistory` | `withVerdictMemory` always appends | appended | unchanged | indirect — feeds satiety |
| `arenaTrial` ledger `{completed,verdict,cycle}` | trial branch | — | written | yes — trial panel |
| `stateControl` / `dominance` | `spreadPropaganda` domestic only | — | — | tech panel; verdicts never touch them |

**Call chain the probes drove (public entry, synthetic heir only for the sanctioned `child_ludus` card).**

```ts
c0   = createInitialCampaign(PROFILE)
enc  = createCombatEncounter(c0.nations[0], 'gladiator_games', c0,
         { spectator: true, spectatorBout: { category: 'child_ludus', fighter: heir } })
show = startArenaShow(enc, c0); show = { ...show, phase: 'victory' }   // the phase the show's own end sets
t    = spectacleVerdict(c0, show, 'slay' | 'spare' | 'humiliate')       // thumb: posts the Acta act
next = applyCombatOutcome(t.campaign, buildCombatOutcome(t.combat, t.campaign)) // settles belief + ledger
// trial: the same chain with missionType 'arena_trial' and no spectatorBout → next.propagandaBelief === undefined
```

**Wave-98 ledger at 67a6d28.**

| Wave-98 finding | Status | This-seating evidence |
| :-- | :-- | :-- |
| P-98-01 trial belief-inert (High) | **Open** | A1/A2 — belief `undefined`; `strategyEngine.ts:3608–3609`, `:3899–3903` |
| P-98-02 belief move invisible (High) | **Partly closed** | Veteran line added (D); receipt and board still silent; loud and cycle-4 mood lines unchanged (F) |
| P-98-03 uncapped White, clamped receipt (Medium) | **Open** | H — cast 35 charged 60 DA, claims trust +3 at trust 100 |
| P-98-04 positional dedupe (Medium) | **Open** | I — two verdict acts after one interleaved entry |
| P-98-05 trial pre-spends satiety (Low) | **Open** | J — satiety 16 → 10 after a trial humiliate |
| P-98-06 fixture-shaped coupling test (Low) | **Open** | K — 41/101 states |

**Checked, holds, not a finding.** A sanctioned thumb with an adjacent act settles one act (`chronicle 4 → 4`) and pays belief exactly once (B1–B3); `verdictActa` headline (≤140) keeps the full victim and `actaDiurnaBoard(...).lines[2]` prints it (D/E); the belief sentence matches the settlement axis for all three verdicts (D); the settlement-only and legacy/no-verdict cases still pass (focused suites, 49 cases); the Veteran line does not leak the other two belief sentences (Wave-99 tests, re-run green). `arena_trial` slay refusal, reload between thumb and conclude, and the `arena_trial` skip path were **not** re-measured this seating.

## Findings

New findings this seating, highest first.

| ID | Sev | Evidence | Impact / reproduction | Recommended fix |
| :-- | :-- | :-- | :-- | :-- |
| P-101-01 | **High** | `src/game/actaDiurna.ts:216` (44-char act budget), `:220–232` (spare/humiliate tails), `:262–280` (`verdictActaFace`); the doc claims "naming the victim once" (`docs/arena-breeding-gambling.md:274`); test `src/game/actaDiurna.test.ts:785–797`; probes D/G | **The bronze verdict face reads `The sands spare Wild — the thumbs turn up` for victim `Wild Caspian Lion` (probe D, real opponent name from `createCombatEncounter`), `The sands spare Decimus — …`, `The sands mock Murmillo — …`.** 11/18 verdict×victim cells clip the name to its first word; all spare cells clip because prefix 16 + tail 21 leaves 6 characters of the 44. Full name survives only in the 140-char headline/board line. The sentence is broken English and no longer names the victim the verdict is about. | When the full victim name does not fit, drop the tail first (a shorter construction such as `The sands spare the fallen — the thumbs turn up` or `The sands spare ${victim}`), and budget so a name is never split: either it appears whole once or not at all. Rewrite the `expected` map in `actaDiurna.test.ts` and add spare/humiliate cases with two-word victims. |
| P-101-02 | **High** | `src/game/strategyEngine.ts:3608–3609` (`isArena` excludes `arena_trial`), `:3899–3903` (trial early return), `:3843` (only belief write); probes A1/A2; docs `docs/arena-breeding-gambling.md:274`, `docs/zersetzung-and-propaganda.md:103` | **The first verdict every campaign gives is belief-inert.** `arena_trial` spare and humiliate end with `propagandaBelief === undefined` while the Acta act, the face line and the ledger post; `arenaPropaganda.test.ts` (6 cases) has no trial case. This is P-98-01, third seating, unchanged. | Before the `isArena` return: `if (outcome.missionType === 'arena_trial') return settleVerdictPropaganda(campaign, outcome);` (base branch already wrote the ledger; `postedByThumb` keeps one act). Add trial spare + humiliate cases to `arenaPropaganda.test.ts`. |
| P-101-03 | **Medium** | `src/game/actaDiurna.ts:533–539` (`actaDiurnaVeteranBlurb`), `:413–432` (board lines), `src/components/ImperiumWorld3DView.tsx:938`, `:9603–9632`, `src/components/CombatArena3D.tsx:7989–8035`; probes D/E/F; greps: 0 `.tsx` reads of `verdictBeliefLine` or `propagandaBelief` | **The belief sentence is only in a Veteran aside that exists while the verdict is the newest chronicle act.** After any newer act or `advanceGlobalCycle` the sentence is gone; the victory receipt (where the player is when the thumb settles), the board's four lines and the face never carry it. In the loud state the numeric mood line is unchanged by all three verdicts; at cycle 4 it has no digits. | Put `verdictBeliefLine(verdict)` on the settlement card: a line in the `spectacle-verdict-receipt` block with `data-testid="spectacle-verdict-belief"` / `data-verdict-belief` (settled state, all three verdicts). Keep the Veteran sentence. Optionally add the belief sentence to the board's verdict line as a fifth line. |
| P-101-04 | **Medium** | `src/game/propagandaEngine.ts:292–393` (only the `dinarii` gate; no per-cycle cap), `:213–229` (`domesticPropagandaSummary` prints the nominal vector); probe H | **Domestic White is an uncapped ratchet with a receipt that overstates a clamped gain.** 34 casts at `atlantis` in one cycle take trust 0 → 100 for 2,040 DA and mood trust to 100; cast 35 is accepted, charges 60 DA, and reports `belief: trust +3, resentment -1` while trust is pinned at 100 and only resentment moves. P-98-03 unchanged. | One domestic broadcast per cycle (or a rising price for the second+ cast) inside `spreadPropaganda`; build the receipt from before/after belief so a clamped axis is never printed as a gain. |
| P-101-05 | **Low** | `src/game/actaDiurna.test.ts:785–797` (clipped strings are the expected values); `:826–880` asserts only `includes('Quintus')`; `tests/e2e/acta-diurna.mjs:556`, `:610–627` (only slay, `Decimus Varro`, which fits) | **The green Wave-99 tests encode the first-name clipping as the contract**, so neither the unit test nor the E2E can detect P-101-01; the wave-99 report's "victim named once" was read off `includes('Brutus')`. | After the face repair, assert the full victim name or no name, and drive all three verdicts with a two-word victim and a 60-char victim. Do not key on a single slay fixture. |

**Adjacent observations (not scored separately).**

- In the quiet state `cityMoodLine` moves for all three verdicts, but it is not a clean attribution to belief: the thumb itself already shifts mood before settlement (probe B: slay 35/24/42 → 33/25/42 at the thumb; settlement → 32/27/43; spare 35 → 36 at the thumb).
- The Veteran line is the only `.tsx`-reachable belief sentence and requires selecting the Veteran entity (`ImperiumWorld3DView.tsx:938`); nothing in the verdict flow draws the player there.
- `verdictActa`'s headline for the probe's generated opponent is `The sands spare Wild Caspian Lion — the thumbs turn up for Aurelia Vex`; the same full line reaches the board's newest-act row, so the full text exists — only the face is lossy.

## Wave-2 task

**W2-PROP-101A — The verdict's sentence: trial pays, face names the victim, belief is on the card.**

- **Goal.** Close the three measured breaks in the verdict → belief → legibility chain at HEAD `67a6d28`: (a) `arena_trial` spare/humiliate settle one belief delta exactly like a sanctioned bout; (b) the bronze face never prints a fragment of a victim name — it prints the whole name once or none; (c) the verdict's own belief sentence is shown at the moment of settlement (receipt), not only in the Veteran aside; keep the Veteran sentence.
- **Files.** `src/game/strategyEngine.ts` (`applyArenaOutcomePost` before the `isArena` return; `settleVerdictPropaganda` dedupe untouched); `src/game/actaDiurna.ts:216–280` (`verdictActaFace` / budget); `src/components/CombatArena3D.tsx:7989–8035` (receipt line, `data-testid="spectacle-verdict-belief"`, `data-verdict-belief`); tests `src/game/actaDiurna.test.ts`, `src/game/arenaPropaganda.test.ts`, `src/game/propagandaEngine.test.ts`; `scripts/test-parity-manifest.json` (changed test rows + baseline only); docs `docs/arena-breeding-gambling.md:274`, `docs/zersetzung-and-propaganda.md:103`. No other production file.
- **Acceptance.**
  1. Trial path: `createCombatEncounter(nation,'arena_trial',c)` → `startArenaShow` → `phase:'victory'` → `spectacleVerdict('spare'|'humiliate')` → `buildCombatOutcome` → `applyCombatOutcome` ends with `propagandaBelief` `{trust:2,fear:0,resentment:0}` / `{trust:0,fear:0,resentment:2}`, ledger intact, exactly one `arena_verdict_` chronicle entry, slay still refused; the thumb still leaves belief byte-identical.
  2. Face: for both spare and humiliate and for each victim in `['Decimus Varro','Wild Caspian Lion','Murmillo Arena Champion','Brutus of the Sand', 60-char 'Quintus Fabius …']` the face line is ≤56 chars and either contains the full victim name exactly once or contains no part of it; never a lone first name. `verdictActa` keeps the whole-name headline.
  3. Belief on the card: the victory receipt renders the `verdictBeliefLine(verdict)` sentence for all three settled verdicts (`data-testid="spectacle-verdict-belief"`); the Veteran blurb keeps its sentence.
  4. `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts src/game/arenaPropaganda.test.ts src/game/propagandaEngine.test.ts src/game/voiceProse.test.ts` exits 0 with the rewritten face expectations; `npm run lint` exits 0; `npm run --silent test:parity` prints `PARITY OK` after refreshing only the changed test rows; the two doc lines state the trial inclusion and the no-partial-name rule.
- **Out of scope.** The White broadcast cap and clamp-aware broadcast receipt (P-101-04); mood-line visibility at loud/cycle-4; interleave dedupe (P-98-04); excluding the trial from `arenaVerdictHistory` / satiety (P-98-05); the fixture-shaped coupling test (P-98-06); any new save field.
- **Runner-up.** **W2-PROP-101B — an honest, capped domestic broadcast.** One White-class broadcast per cycle (or a rising price for the second+ cast) enforced in `spreadPropaganda`; `domesticPropagandaSummary` computed from before/after belief so a clamped axis is never advertised as a gain; 35th cast refused with no charge; `propagandaEngine.test.ts` cases for both.

## Confidence

**High** on P-101-01 (deterministic pure-function matrix of 18 cells plus the end-to-end `actaDiurnaInscription` line from a settled campaign, both agreeing). **High** on P-101-02 (both trial choices from the public entry chain). **High** on P-101-04. **Medium-high** on P-101-03: the Veteran sentence does appear immediately after settlement (probe D); the claim is about where it is absent (source greps plus board/inscription probe) and how long it lives (probe E). **High** on the re-measured P-98-04/05/06 (probes I/J/K).

**Unverified**

- No browser, DOM or E2E this seating: I did not observe the Veteran blurb or the bronze face rendered, and did not run `node tests/e2e/acta-diurna.mjs` or any other browser test; every UI claim is pure-function output plus source reads (`ImperiumWorld3DView.tsx:938`, `:9603–9632`; `CombatArena3D.tsx:7989–8035`).
- Did not run `npm run lint`, `npm run build`, full `npm test`, `npm run test:parity` or `wave:check`; only the three focused suites (49 cases) were run.
- Did not re-measure `arena_trial` slay refusal, the trial skip path, save round-trip / reload between thumb and settle, or the show-clock timing of the thumb.
- Did not scan the entire arena opponent pool for victim names; `Wild Caspian Lion` is the opponent generated for the probe's `gladiator_games` child_ludus card, and the six-name matrix is a constructed set.
- Other seats' Wave-101 reports were still landing; the moving state of the shared tree is not re-measured at write time.

**Where each verdict's evidence lives in this file.** P-101-01 → probes D/G + `actaDiurna.test.ts:785–797`; P-101-02 → probes A1/A2 + `strategyEngine.ts:3608–3609`, `:3899–3903`; P-101-03 → probes D/E/F + the `.tsx` greps; P-101-04 → probe H; P-101-05 → `tests/e2e/acta-diurna.mjs:610–627`.

Only file written is this report. No app/tests/git changes.
