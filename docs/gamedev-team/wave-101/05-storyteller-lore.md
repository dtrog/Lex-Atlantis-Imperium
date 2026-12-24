# Wave 101 — Storyteller + Lore Review

Seat 05 · Storyteller + Lore · shared task task-85 · read-only · snapshot 2026-12-24 16:44–16:58 +01:00 (15:44–15:58 UTC) · HEAD `67a6d28cddd40d360c726e5f4d0a8b1340ef41fc` (`67a6d28`) · worktree dirty (100 entries; peer reports were still landing) · the only file I wrote is this report.

## Verdict

**Fail on the brief's question, in a narrower place than Wave 98 — the Acta has found its voice; the sheet that ends every arena show, and the dossiers that explain the city, still speak to the player instead of the citizen.**

The city now hears itself in the Acta Diurna: the verdict act is a 47–55-character line whose belief sentence (`The city holds its breath; fear rises in the Forum.`) reads like a witness, not a patch note. But the W2-ONB-99-01 verdict sheet auto-opens at the terminal beat of every arena show, and from its heading to its buttons it is a scoring panel — `BASE 200 DA ×1.25 = +50 DA`, `Fervor … · Fame …`, `Spectacle 85/100`, `Throne favour +4`, then `spare · +4 ethics · −2 dominance · −4 suspicion`, `slay · −6 ethics · +3 tyranny`, `humiliate · rivals −2 atk / −1 arm`, `patron −4 if refused`, a chant price list and the satiety ladder. The player has just been made to care who Cassia Vex is; the next screen offers her as three purchase options. That is the story beat the whole arena exists for, and it is the one place the game stops narrating and starts pricing.

- **Held** (probe): the three verdict acts measure 47 / 55 / 51 chars including the `CYCLE 7 — “…”` lead, no ellipsis; the belief lines come from `propagandaEngine.ts`; the receipt prose after the Thumbs (chant obeyed or refused, boredom, bloodlust) carries no numerals; the barker's MORS line does not appear in the Trial of the Thumb — the barker block sits under `isArenaCard` (`CombatArena3D.tsx:1843`), i.e. `gladiator_games` only.
- **Broken**: the exact thing the brief asked about — developer-note arithmetic — is present at the loudest beat, on default view (`CombatArena3D.tsx:7888`, `:7894`, `:7932`, `:7966`). The dossiers are a manual: `WASD / Arrow Keys`, `auto-resolved in real time`, `Build 45+ Affinity`, `+230+ DA & +5% Dom` (`ImperiumWorld3DView.tsx:901`, `:1242`, `:1299`, `:1301`).
- **Carried from Wave 98**: L-98-04 (crier tally `trust 41 · fear 25 · resentment 41`; the seed chronicle headline still ends `(§9999.9999)`) and half of L-98-05 (the humiliation Acta body still ends `(−2 attack, −1 armour)` at `spectacleInterventions.ts:939`). L-98-02 does not reproduce in this build.
- **Grade: C / conditional.** The Acta's voice is worth protecting; the verdict sheet should not ship one more wave in its price-list register.

## The brief's questions, answered

- **Does the copy cohere as neo-Roman cyberpunk with no developer-note slips?** In the Acta, yes. In the dossiers, no: they address an operator, not a citizen — `Walk the city freely with WASD / Arrow Keys or click the ground.` and `auto-resolved in real time!` and `Build 45+ Affinity with any citizen in the Polity to celebrate a Roman-Cyberpunk marriage`.
- **Where does the Acta still slip?** The crier reads a UI stat line aloud: `The city still believes in the throne — trust 41 · fear 25 · resentment 41.` (`cityChronicle.ts:41-56`). The seed chronicle quotes `§9999.9999` and says `your Vetting Docket`. The verdict act itself is clean.
- **Naming and speakers?** `Examinator-III`, the Praeco, the Tiers, `MORS`, `Acta Diurna` and `Polity Chronicle` agree across chronicle, crier, overlay and summary. The one naming slip left is `thumb sideways` (`strategyEngine.ts:4835`) against the sheet's `humiliate`.
- **One vivid beat?** Yes — `The sand takes its tithe — thumb down.` and the trial's `Your grasp of Vol. 0 and Vol. 4 is mathematically sound.` still land. This is not a request to rewrite the prose.
- **Is the scoreboard honest?** Yes: `spare · +4 ethics · −2 dominance · −4 suspicion` matches `ethicalScore +4`, `dominance −2`, `suspicion −4` unless the Imperator is sadistic; `humiliate · rivals −2 atk / −1 arm` matches `arenaDestabilisation`. The complaint is register, not truthfulness.

## Surface-by-surface voice ledger

| Surface | Anchor | Verdict |
|---|---|---|
| Acta board — mood line | `cityChronicle.ts:41-56` | **Slip** — `trust 41 · fear 25 · resentment 41` read aloud (L-101-03) |
| Acta board — war line | `cityChronicle.ts:21-38` | Pass — `3 powers stand in Hostile War: …` reads as a bulletin |
| Acta board — newest act | `actaDiurna.ts:413-438` | Pass for the verdict act; the seed headline carries `(§9999.9999)` (L-101-03) |
| Crier sentence | `actaDiurna.ts:527-531` | Mixed — the mood tally is the only slip; three of its four lines are in voice |
| Veteran blurb | `actaDiurna.ts:533-539` | Pass — the belief sentence sits inside the quote |
| Verdict act and face | `actaDiurna.ts:262-281` | Pass — 47/55/51 chars, no ellipsis, one vivid beat |
| Verdict sheet — heading | `CombatArena3D.tsx:7718-7727` | Pass — `The Verdict` |
| Verdict sheet — grade panel | `CombatArena3D.tsx:7777-7793` | **Slip** — `BASE … ×… = +… DA`, `Fervor · Fame`, `Spectacle …/100`, `Throne favour +…` (L-101-01) |
| Verdict sheet — Thumbs | `CombatArena3D.tsx:7894-7966` | **Slip** — three price lists, a chant price and the satiety ladder, on default view (L-101-01) |
| Verdict sheet — patron ask | `CombatArena3D.tsx:7854` | **Slip** — `…or the patron takes −4 favour.` |
| Verdict sheet — chant tell | `CombatArena3D.tsx:7869` | **Slip** — `…for +6 favour; ignore it and pay −4.` |
| Verdict sheet — tooltips | `CombatArena3D.tsx:7888`, `:7927`, `:7961` | **Slip** — the full mechanics essay; moves into the reckoning |
| Stage bill — patron | `CombatArena3D.tsx:7331-7334` | **Slip** — `— defy the named thumb −4 favour` |
| Trial card | `CombatArena3D.tsx:7749` | Mixed — the prose body passes; `no purse · no XP · no career marked` is ledger |
| Receipt after the Thumbs | `CombatArena3D.tsx:8000-8046` | Pass — no numerals; `Spectacle rises.` is a lone meter aside (L-101-04) |
| Humiliation chronicle body | `spectacleInterventions.ts:939` | **Slip** — `(−2 attack, −1 armour)` in the Past Acts (L-101-04) |
| Battle summary — verdict | `BattleSummary.tsx:42-47`, `:100-120` | Pass, save `thumb sideways` (L-101-05) |
| Dossiers — sovereign, agents, arena, office | `ImperiumWorld3DView.tsx:901`, `:1204`, `:1299-1301`, `:1338` | **Slip** — manual register (L-101-02) |
| Vetting speech overlay | `VettingSpeechOverlay.tsx:58` | Pass — the ribbon says `EXAMINATOR-III · Vetting Agent`; a machine examiner's formula is its character |
| Crowd meter bars | `CombatArena3D.tsx:7344-7365` | Pass as instrument — labelled counters, not prose |

**What gives me pause.** Some players genuinely want the exact payout at the end of a show, and the `BASE … DA ×… = +… DA` line is a real pleasure when you are farming a purse. That is why the recommendation is not to delete or hide the reckoning — it is to make it a door the player opens rather than the first thing the verdict says. The numbers, the ladder and the price of defying a patron stay one click away and word for word. The story beat is the only thing that becomes default.

## Evidence inspected

Read-only. All line anchors are at HEAD `67a6d28` in the dirty worktree. No app, test or git state changed.

- `src/game/actaDiurna.ts` (`:262-281`, `:317-331`, `:413-438`, `:465-531`, `:533-544`), `src/game/propagandaEngine.ts` (`:34-65`), `src/game/cityChronicle.ts` (`:21-56`).
- `src/components/CombatArena3D.tsx`: sheet root `:7703-7727`, trial meta `:7749`, trial body `:7760-7761`, grade panel `:7777-7793`, Thumbs `:7854-7969`, tooltips `:7888`, `:7927`, `:7961`, receipt `:8000-8046`, auto-open `:5673-5686`, arena gate `:1843`, barker `:7303`, stage bill `:7331-7334`.
- `src/components/ImperiumWorld3DView.tsx`: `entity_sovereign` `:901-910`, agent row `:1204`, marriage `:1242`, arena `:1299-1301`, office `:1338-1345`, bronze `:9645`; dossier render `:9515-9700`.
- `src/game/spectacleInterventions.ts` (`:922-952`, slay `:1086`, spare `:1119-1131`, humiliate `:1032-1060`, trial refusal `:1000-1007`), `src/game/strategyEngine.ts` (`:4832-4837`, `:4867-4870`), `src/game/arenaBarker.ts` (`:129-165`, `:300-431`), `src/components/BattleSummary.tsx` (`:42-47`, `:100-120`), `src/components/PolityView.tsx` (`:7502-7512`), `src/components/CodexView.tsx` (`:242-252`), `src/game/polityEngine.ts` (`:1171-1181`).
- **Ran** `./node_modules/.bin/tsx /tmp/w101-lore-probe.ts` (exit 0): built the base Acta bulletin, crier and veteran blurbs, the three verdict acts and faces, the `verdictFromActId` round trip, and the seed chronicle entry. Every quoted output here comes from that run, not from an old report. A read-only python scan listed the 9 arithmetic-bearing JSX lines at `CombatArena3D.tsx:7838-7995` (skipping class/data/aria attributes).
- Test pins read: `src/game/voiceProse.test.ts` (T4/T6/T7 + patron spans at `:163`), `src/game/arenaFinisher.test.ts:106-108`, `tests/e2e/arena-verdict-auto.mjs:414` and `:455`, `tests/e2e/arena-trial.mjs:112`, `tests/e2e/arena-humiliation.mjs:151`.
- **Not re-run**: the unit and E2E suites; no browser render of the sheet. Severity is read from the JSX: the sheet opens itself at terminal phase (`:5673-5686`), and the Thumbs are rendered whenever `combat.spectacle` exists.
- **Prior report check**: `docs/gamedev-team/wave-98/05-storyteller-lore.md` read in full; its L-98-01 and L-98-03 claims re-measured from source and probe, L-98-02 checked against the gate. Peer Wave-101 reports already on disk were grepped for overlap: none names the Thumbs price list, the dossier manual register or the crier tally.

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
|---|---|---|---|---|
| L-101-01 | P1 | `CombatArena3D.tsx:7888`, `:7894`, `:7932`, `:7966`, `:7854`, `:7869`, `:7777-7793`; auto-open `:5673-5686`; trial meta `:7749` | Default-visible verdict sheet carries 9 arithmetic/stat lines plus the grade math. After the show ends, the first thing the player reads is a price list for the fallen. | Wave-2 task below |
| L-101-02 | P2 | `ImperiumWorld3DView.tsx:901`, `:1204`, `:1242`, `:1299`, `:1301`, `:1338`, `:9645` | The map entities that explain the city address the player as an operator: `WASD / Arrow Keys`, `auto-resolved in real time!`, `Build 45+ Affinity`, `+230+ DA & +5% Dom`, `Your Arena Wins: … Purse: +230+ DA & +5% Dom`. | Runner-up; rewrite in a citizen's register |
| L-101-03 | P2 | `cityChronicle.ts:41-56`; `polityEngine.ts:1179`; probe board line `trust 41 · fear 25 · resentment 41.` | The crier's first sentence of the day is a stat read-out; the seed chronicle shows `(§9999.9999)` and speaks of `your Vetting Docket`. Carries L-98-04. | Runner-up; see below |
| L-101-04 | P2 | `spectacleInterventions.ts:939`; printed at `PolityView.tsx:7502-7512`; receipt `CombatArena3D.tsx:8044` | Humiliation Acta body still reads `the rivals' side enters the next card shaken (−2 attack, −1 armour)`; the receipt ends `Spectacle rises.` Old L-98-05, half fixed. | Add to same disclosure / prose pass |
| L-101-05 | P3 | `strategyEngine.ts:4835`; `BattleSummary.tsx:42-47` | `The crowd gets its mockery — thumb sideways.` is the only place the third gesture is named sideways; the sheet calls the choice `humiliate` and the summary resolves the act to `Thumb sideways`. A reader cannot tell whether "sideways" is allowed or what it did. | Rename the gesture in one place: the buttons say `Humiliate the fallen — thumb sideways` and the line reads `The crowd gets its mockery — it turns its thumb aside.` (or unify on `thumb aside` everywhere). Same copy pass as the task. |

Detail:

- **L-101-01 is not just the button labels.** The `The Verdict` dialog's top half prints `BASE {purseBase} DA ×{multiplier} = +{bonus} DA`, `Fervor ±N · Fame ±N (N)`, `Spectacle N/100` and `Throne favour +N`; the trial card opens with `A nonlethal vetting rite · no purse · no XP · no career marked`. The sheet is two boxes at once: a verdict and a receipt of accounts. The recommendation keeps the verdict and moves the accounts one click away.
- **The trial branch is the strongest evidence for the fix**: `slay · forbidden in trial` turns a rite's law into a validation message, while the surrounding prose (`The slay thumb is refused here. Choose spare or humiliate to finish the rite.`) is already in voice.
- **The auto-open makes this the default read.** Wave 100's keyboard dialog inherits the same text; the fix must keep the dialog role, the heading focus, the Tab trap and the Escape path while changing only what is written inside.
- **L-101-02 the dossier voice is not one line.** `entity_sovereign` is the first neighbour a new player clicks: `Walk the city freely with WASD / Arrow Keys or click the ground… your office decides your civic role…`. The agent row's `Active Mission (35%)`, the marriage hint's `Build 45+ Affinity` and the arena blurb's `auto-resolved in real time!` all read as tooltips for a game, not notes from the city. The fix is a register pass: keep the facts, hand the voice to a herald, a clerk, an usher.
- **L-101-03**: the crier line is built by `cityChronicle.ts` mood line + war line + newest-act line + dispatch line (`actaDiurna.ts:413-438`, joined `:527-531`). Only the mood line is the slip; the other three are in voice. The seed chronicle `Trial of Spirit Summons Issued (§9999.9999)` is displayed both in the first-run `Chronicle` panel and, in full, in the crier's newest-act sentence. A plausible in-world alternative: quote the statute as the Examinator's Writ (`By the Writ of Examinator-III`), not a section number.
- **What held**: the `verdictActaFace` cap (`ACTA_FACE_LINE_MAX = 56`) is respected by the three verdict acts; no `…`; the crier keeps the belief sentence in the veteran blurb inside the quote; the receipt after the Thumbs contains no `satiety`, `streak`, `→` or `applied +N` (T7's fence holds); the barker MORS beat is absent from the trial (`isArenaCard` gate, `CombatArena3D.tsx:1843`; `arenaBarker.ts` unchanged since the Wave-98 snapshot). `deriveBoutBeats` still has no trial branch, so if the barker is ever shown for a trial the old mismatch would return — latent only.

## Reproduction

Form of the default-visible verdict-sheet text at HEAD, taken from the JSX literals at `CombatArena3D.tsx:7777-7966` (angle brackets are runtime values):

```
The Verdict
BASE <purseBase> DA ×<multiplier> = +<bonus> DA
Fervor <sign><n> · Fame <sign><n> (<total>)
Spectacle <n>/100
Throne favour <sign><n>
A nonlethal vetting rite · no purse · no XP · no career marked
Give the thumb they named, or the patron takes −4 favour.
— obey the pre-thumb chant for +6 favour; ignore it and pay −4.
spare · +4 ethics · −2 dominance · −4 suspicion
favour <sign><n> · satiety <sign><n> · chant <sign><n>
slay · −6 ethics · +3 tyranny
humiliate · rivals −2 atk / −1 arm
patron −4 if refused
```

The probe that measured the Acta lives at `/tmp/w101-lore-probe.ts` (a throwaway, not committed) and printed: `slay` act 67 / face 35, `spare` act 70 / face 43, `humiliate` act 94 / face 39, with the three belief lines; the default bulletin printed the `trust 41 · fear 25 · resentment 41` line and the `Trial of Spirit Summons Issued (§9999.9999)` act.

## Wave-2 task

### W2-LORE-101-01 — Let the Thumbs speak prose; keep the reckoning one closed disclosure away

**Goal.** At an arena show's terminal beat the card the player first sees is the city's verdict, not an invoice. The numbers stay one deliberate click away (`Read the reckoning`), complete and accurate. No game state, effect, payout or test id changes.

**Files.** `src/components/CombatArena3D.tsx` (trial meta `:7749`, grade panel `:7777-7793`, Thumbs `:7848-7990`, tooltips, patron ask `:7854`, chant tell `:7869`, stage bill `:7331-7334`); tests that pin the old strings (below).

**Change.** The default face of each available thumb is a spoken instruction, not a price list:

| Control | Default-visible copy (suggestion; writer may vary) |
|---|---|
| Spare / slay / humiliate (show) | `Spare the fallen — thumb up` · `Slay the fallen — thumb down` · `Humiliate the fallen — thumb sideways` |
| Trial slay | `The rite forbids the downward thumb` |
| Chant tell | `— give the thumb they call for, and the tiers will remember it; deny them and they will not forget.` |
| Patron ask | `Give the thumb they named, or the patron will not forget.` |
| Trial meta `:7749` | move `A nonlethal vetting rite · no purse · no XP · no career marked` into the reckoning |

Everything numeric moves — verbatim — into one closed `<details data-testid="spectacle-verdict-reckoning">` with summary `Read the reckoning`, placed inside the sheet above the Conclude control: the three original tooltip sentences, each `verdictFavourLine(...)` span, both `patron −4 if refused` spans, the stage bill's `-4`, the grade arithmetic (`BASE … DA ×… = +… DA`, `Fervor … · Fame …`, `Spectacle …/100`, `Throne favour …`), and the trial meta strip. Nothing is deleted; `verdictFavourLine` and the tooltip strings are untouched.

**Acceptance.**

1. With the dialog open and the disclosure closed, the sheet's visible text contains no `+4 ethics`, `−6 ethics`, `+3 tyranny`, `rivals −2 atk`, `−4 suspicion`, `patron −`, `favour +`, `satiety`, `chant +`, `BASE `, `×`, `/100`, `no XP` and no `forbidden in trial`. A new case in `src/game/voiceProse.test.ts` builds the default-visible sheet copy the same way the receipt fence does and fails on those tokens.
2. Opening the disclosure shows, word for word, the present tooltip sentence for each available thumb, the visible `verdictFavourLine` values, `Give the thumb they named, or the patron takes −4 favour.`, `patron −4 if refused`, and the grade math lines; the trial shows the meta strip there.
3. The four pins move with the copy (same assertions, new location): `src/game/voiceProse.test.ts:163`, `src/game/arenaFinisher.test.ts:106-108`, `tests/e2e/arena-verdict-auto.mjs:414`/`:455`, `tests/e2e/arena-trial.mjs:112`.
4. All existing test ids (`spectacle-verdict`, `arena-overlay-close`, the three thumb buttons), `data-verdict-sheet`, the dialog role and `aria-labelledby`, heading focus, Tab trap and Escape-close behave as before; the 10 E2E files that query the verdict buttons still find them. The auto-open `:5673-5686` is unchanged.
5. The receipt prose (`:8000-8046`) is not touched: it already passes T7. `npm test` and the arena E2E files named above are green.

**Out of scope.** The crowd meter's numeric bars (`:7344-7365`; an instrument, not prose), the receipt, `grade.imperatorLine` and other verdict sentences, the dossiers (L-101-02), the crier/seed chronicle (L-101-03).

**Runner-up.** W2-LORE-101-02 — Dossiers stop reading like the manual: rewrite `entity_sovereign` (`ImperiumWorld3DView.tsx:901`), the agent `Active Mission` row (`:1204`), the marriage hint (`:1242`) and arena blurb (`:1299-1301`) in a citizen's voice, keeping the same facts. Then W2-LORE-101-03 — the crier stops reading the dashboard (`cityChronicle.ts:41-56`) and `§9999.9999` leaves the headline (`polityEngine.ts:1179`).

## Confidence

**High** for the quoted copy, line anchors and probe outputs: they were read at HEAD `67a6d28` and regenerated in this session; the arithmetic lines are literal JSX text that no condition hides on the default path. **Medium** for player-facing severity: the sheet was read from source, not screenshotted in a browser; `arenaTheatre` gates whether the sheet is a dialog (`CombatArena3D.tsx:1722-1725`), and my claim that a normal arena show reaches it rests on that gate plus the auto-open effect.

### Unverified

- No browser render, no screenshot, no click-through: I did not watch the sheet auto-open, count what is legible in the viewport, or test keyboard focus inside the `<details>` I recommend.
- No test suite was executed (unit or E2E); the green claims about T7 and the pin files are source reading, and the "10 E2E files" count comes from grep, not from a run.
- The crier's full veteran paragraph with a humiliate act was rendered only through the probe helper, not through the arena UI; the React rendering of the same strings was not observed.
- I did not verify the Wave-98 claim that the barker once showed a trial — only that the current gate excludes it and that the gate is the only one in git history (`git log -S`).
- I did not audit every text surface in the game; other probe strings in `read` output and files outside the brief (events, decrees, tooltips elsewhere) were not surveyed.

Only file written is this report. No app/tests/git changes.
