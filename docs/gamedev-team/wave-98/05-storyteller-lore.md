# Wave 98 — Storyteller + Lore Review

**Seat** 05 — Storyteller + Lore · **Shared task** task-57 · **Theme** "The City Hears Itself"
**Read at** 2026-12-24 05:33 UTC (06:33 Europe/Brussels) · **HEAD** `e14e93d` · tree dirty (Wave-97 repairs + concurrent audio/animation edits in unrelated files). Every `file:line` below is that snapshot. Read-only seat: no app, test, or git write.

## Verdict

**Pass with findings — the voice is now authored; the city's own bronze still cuts it off.**

Wave 96/97 did the hard narrative work: one `verdictActa()` writes the verdict into the Acta from the thumb and from settlement alike (`spectacleInterventions.ts:914–920`, `strategyEngine.ts:3827`); the receipt prints prose instead of a formula; the poster says one word, `MORS`; a verdict moves belief exactly once. The Acta is no longer a static ink box: its 56-character lines are re-etched on the live brass and it carries the same headline the dossier and the crier read (`ImperiumWorld3DView.tsx:4272–4358`, `8276–8298`).

But the newest voice is not yet told *in the city*. On the primary play surface, the Wave-96 verdict sentence is cut at the comma, so the bronze shows the victim and hides the consequence: `CYCLE 7 — “The arena claims Brutus of the Sand — the…”` (L-98-01). The city then never says in words what the thumb did to its temper — belief rises by 2 silently while the board prints numbers 41 and 43 (L-98-03). And in the arena itself the story still contradicts itself aloud: the sand announces `defeat` on the killing-stroke model, the Praeco calls `MORS! … will not rise`, and the thumb then says `Spared! The sovereign stays the blow`; in the nonlethal Trial of the Thumb the same `MORS!` line fires with no trial-aware branch in the barker, the show, or the finisher (L-98-02). **HIST-97-01** (thumb after the killing blow) and **HIST-97-02** (Latin chant; `IUGULA` / `MITTE` / `MISSIO` still 0 hits in `src`) are both still valid, and **W2-VOICE-97-02**'s fences T1/T2 (statute citation in the headline, crier reading the tally) are still red on the current tree (L-98-04).

**Grade: C+ / conditional.** Do not add another narrative surface in Wave 2. Make the three surfaces that already exist agree, fit their bronze, and say the consequence out loud.

**The brief's questions, answered.**

- *Does the city tell a story in 3D?* Yes, more than in Wave 91: the Acta face re-inks, the Veteran Citizen reads it by proximity, the Praeco calls the bouts, the receipt remembers the chant.
- *Where does immersion break?* At three seams: the verdict is clipped where it becomes interesting (L-98-01); the verdict is never given a consequence in speech (L-98-03); the arena narrates a death it then calls mercy, in a trial meant to be nonlethal (L-98-02).
- *Naming.* `MORS` / `HUMILIATION` / `MERCY` are now held to one voice on the receipt and the poster; the Acta category still says `Forum Gazette`, the wind-ups still say `Rubber Chicken`, and the blood-rite says `thumb sideways` (L-98-07, L-98-08, L-98-09).
- *Narrator voice.* Prose receipt: good. Crier: still a ledger read aloud. Chronicle bodies: still carry `(−2 attack, −1 armour)` and "Spectacle rises." (L-98-04, L-98-05).
- *Walls of text.* The Acta dossier panel (`ImperiumWorld3DView.tsx:9640–9685`) prints the whole board plus the veteran blurb; the crier's read is one long breath (mood, war, act, dispatch). One sentence about the thumb is what is missing — not more words.
- *Open Wave-97 truth questions.* HIST-97-01 (missio ante mortem) — open, still High. HIST-97-02 (Latin chant, a named editor) — open, still true (`IUGULA` / `MITTE` / `MISSIO` 0 hits). W2-VOICE-97-02 — open, fences T1/T2 still red. HIST-97-03/04 (the `§9999.9999` citation, Acta medium and category) fold into L-98-04 and L-98-09.
- *One vivid beat, no new dashboard.* See "The beat" under W2-LORE-98-01.

## Evidence inspected

**Read (read-only, snapshot `e14e93d`):**

- `src/game/actaDiurna.ts` — whole file (395 lines); load-bearing lines `:28–39`, `:158–199` (`verdictActa`), `:207–231`, `:233–268`, `:270–298` (`actaDiurnaBoard`), `:300`, `:322–344` (`actaDiurnaInscription`), `:382–395`.
- `src/game/spectacleInterventions.ts` — `:886–1045` (`withVerdictMemory`: headline, bodies, chronicle entry, deed) and `:1046–1140` (`recordArenaTrialVerdict`, outcome text, trial refusals).
- `src/game/propagandaEngine.ts` — `:30–57`; `src/game/strategyEngine.ts` — `:3794–3850` (settle), `:4824–4834` (Mädchen first-blood lines).
- `src/game/arenaBarker.ts` — `:40–90` (speakers, priorities), `:150–250` (kill / finisher / mercy pools), `:298–433` (`deriveBoutBeats`).
- `src/game/arenaShow.ts` — `:1120–1232` (`handleDeath` `:1147–1174`, `checkFinish` `:1216–1229`).
- `src/game/verdictMemory.ts` — `:30–60`; `src/game/arenaHumiliation.ts` — whole file (100 lines; `:23–39` prop table); `src/game/arenaFinisher.ts` — `STYLES` table only.
- `src/game/npcSentiment.ts` — `:1–122`; `src/game/cityChronicle.ts` — whole file (78 lines); `src/game/madchenBloodRites.ts` — `:28–40`.
- `src/components/BattleSummary.tsx` — `:94–160`; `src/components/CombatArena3D.tsx` — `:4960–5000`, `:5790–5870`, `:6005–6015`, `:7635–7735` (verdict receipt), `:8400–8420`.
- `src/components/ImperiumWorld3DView.tsx` — `:940–960` (Veteran Citizen), `:4103–4360` (Acta face + `data-acta-face-*`), `:8270–8300` (re-etch), `:9330–9410` (proximity bubbles), `:9640–9685` (Acta dossier panel).
- `docs/gamedev-team/wave-91/05-storyteller-lore.md`; `docs/gamedev-team/wave-97/01-historian.md`; `docs/gamedev-team/wave-97/05-documentary-writer.md`; `docs/gamedev-team/wave-97/08-lead-closeout.md`; `docs/gamedev-team/README.md:63`; `docs/arena-breeding-gambling.md` (verdict, poster, belief-delta sections); `src/game/actaDiurna.test.ts:1–60` (fixture only).

**Probes (scratch only, `/tmp`):**

```
./node_modules/.bin/tsx /tmp/w98-lore/probe3.ts
```

Pure builders only — `createInitialCampaign` + `verdictActa` + `actaDiurnaInscription` / `actaDiurnaBoard` / `actaDiurnaCrierLine`, cycle 7, one `arena_verdict_` act (`{ id: 'arena_verdict_7_0_<verdict>', cycle: 7, kind: 'arena', speakers: ['The Praeco','The Tiers'] }`) prepended to `polityChronicle`, a second older act behind it. No server, no browser, no repo write. Verbatim output quoted in the Findings table; summary:

Probe fixture (abridged, `/tmp/w98-lore/probe3.ts`) — this is the exact state behind every quote below:

```ts
const camp = { ...createInitialCampaign(PROFILE), cycle: 7, polityChronicle: [
  { id: `arena_verdict_7_0_${verdict}`, cycle: 7, kind: 'arena',
    speakers: ['The Praeco', 'The Tiers'], tick: 3, body: 'x',
    headline: verdictActa(verdict, { fighter: 'Cassia Vex', victim: 'Brutus of the Sand',
      propLabel: 'Rubber Chicken', others: 1 }) },
  { id: 'old', cycle: 6, kind: 'law', speakers: [], tick: 1, body: 'y',
    headline: 'An old act of the Forum' },
]};
const ins = actaDiurnaInscription(camp);          // the 3 bronze lines
const board = actaDiurnaBoard(camp).chronicleLine; // the dossier/crier sentence
```

Measured face budget: `CYCLE 7 — “…”` costs 12 of the 56 characters, leaving 44 for the act itself.

- `CATEGORY Forum Gazette FACE_MAX 56`
- default face: `["CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”","HOSTILE WAR · 3 POWERS","No dispatch waits upon the city’s answer."]`
- default crier: `I have kept this watch through worse winters than yours, citizen. Read the Acta and know your city: The city still believes in the throne — trust 41 · fear 25 · resentment 41. 3 powers stand in Hostile War: Europan Regulatory Directorate, Eurasian Iron Syndicate, Celestial Mandate Directorate. The newest act of the chronicle, cycle 1 — “Trial of Spirit Summons Issued (§9999.9999)” No dispatch waits upon the city’s answer.`
- SLAY headline 67 chars → face `CYCLE 7 — “The arena claims Brutus of the Sand — the…”`
- SPARE headline 70 chars → face `CYCLE 7 — “The sands spare Brutus of the Sand — the…”`
- HUMILIATE headline 94 chars → face `CYCLE 7 — “The sands mock Brutus of the Sand as…”`
- a 55-char victim → `The arena claims Gaius Aurelius Valerius Maximus Decimus Meridius the Unbrok… — the crowd bays for Cassia Vex` (109 chars; the victim is clipped inside the act too) → face `CYCLE 7 — “The arena claims Gaius Aurelius Valerius…”`
- no fighter → `The arena claims Brutus — the crowd bays`

**Not run:** `npm test`, `npm run lint`, `npm run --silent test:parity`, any `node tests/e2e/*`, any browser or screenshot. See Confidence.

## Findings

| ID | Sev | Evidence (snapshot `e14e93d`) | Impact / repro | Recommended fix |
|---|---|---|---|---|
| L-98-01 | P1 | `actaDiurna.ts:300` `ACTA_FACE_LINE_MAX = 56`; `:331–333` builds `CYCLE n — “` and clips the act to the remaining 43 chars with `…`; `verdictActa` (`:170–199`) returns 67 / 70 / 94 chars for the three verdicts (probe above). | The primary 3D surface — the re-inked bronze — shows `CYCLE 7 — “The arena claims Brutus of the Sand — the…”`: victim named, verdict and beneficiary cut off. Nobody reading the face learns Brutus was spared, mocked, or at whose word. The `§9999.9999` headline fits by luck; the Wave-96 verdict never does. | Add `verdictActaFace(verdict, input)` beside `verdictActa`, written for the face — e.g. `The sands spare Brutus — the thumbs turn up` (55 chars on the face), `The arena claims Brutus of the Sand` (47), `The sands mock Brutus — the crowd howls` (51) — no `(+n more)`, victim clipped to fit. `actaDiurnaInscription` uses it when the newest entry id starts `arena_verdict_`; otherwise clips as today. |
| L-98-02 | P1 | `arenaShow.ts:1147–1174` pushes `defeat` and `${name} falls on the sand.` before any thumb; `arenaBarker.ts:196` `MORS! {target} was finished — the mob will quote this for cycles.`, `:189` `… will not rise.`, then `:213` `Spared! The sovereign stays the blow, and the mob must swallow it.`; `deriveBoutBeats` (`:298–433`) has no trial branch; `grep -c trial` = 0 in `arenaBarker.ts`, `arenaShow.ts`, `arenaFinisher.ts`. `arenaBarker.ts:86` fixes `card_close` to `imperator` and `:243–247` reads `The Imperator lifts two fingers. The card is closed.` while `CombatArena3D.tsx:4976–4978` lets the Imperator be absent and `:5853` prints `IMPERATOR ABSENT`. `spectacleInterventions.ts:986` refuses slay in `arena_trial`. | In the Trial of the Thumb the Praeco still cries MORS!, the target "will not rise", and a two-fingered Imperator closes the card even when the band says absent and when only spare/humiliate are permitted. The player answers a rite that was already narrated as an execution. **HIST-97-01 is still valid and still High.** | Gate the kill/finisher beats in `deriveBoutBeats` on `arena_trial`: nonlethal yield lines (`The sand takes a knee, not a life.`), `MORS` for blood cards only; suppress the Imperator `card_close` pool when `spectacleImperatorPresent` is false. The deeper fix remains W2-HIST-97-01 (missio ante mortem). |
| L-98-03 | P2 | `propagandaEngine.ts:34–38` `VERDICT_BELIEF_DELTAS` slay `{fear:2}` spare `{trust:2}` humiliate `{resentment:2}`; applied at `strategyEngine.ts:3843`; `verdictBeliefDelta` has no other reader in `src` (grep); mood reaches words only through `publicMoodLine` (`npcSentiment.ts:97–122`), which returns `null` below intensity 60 except every 4th cycle, falling back to the tally (`cityChronicle.ts:44–54`). Probe: only the number moves, `trust 41 · fear 25 · resentment 41`. | The canonical "the city hears itself" moment is missing: after `SPARE` the player gets no line saying the city felt anything. The only trace is 41 → 43 inside a numeric tally. A belief delta stays a stat, not a story. | Add `verdictBeliefLine(verdict): string | null` next to the deltas — slay `The city holds its breath; fear rises in the Forum.`, spare `The city breathes easier; trust rises in the Forum.`, humiliate `The city laughs, and mutters behind its hand; resentment rises in the Forum.` — and have the Veteran Citizen's spoken read include it when the newest act is an `arena_verdict_` entry. No new panel. |
| L-98-04 | P2 | Probe: default face is `CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”` and the crier recites `trust 41 · fear 25 · resentment 41. 3 powers stand in Hostile War: …` plus `The newest act of the chronicle, cycle 1 — “…”`. Source: `actaDiurna.ts:279–284`, `:382–390`; `polityEngine.ts:1179` supplies the `(§9999.9999)` title. No Wave-97 copy fix landed in `actaDiurna.ts`. | The first text on the city's only civic artifact and the first thing the Veteran Citizen says are an audit log: a statute citation in a headline and a mood written as telemetry. This is the fence Wave-97 left red (T1, T2) and it is still red — **W2-VOICE-97-02 is still needed.** | Land W2-VOICE-97-02: statute citations out of cycle-1 headlines (E2E pins updated, not loosened); the crier reads sentences with the tally kept only on the face/dossier numeric line; quoted headlines get a full stop. |
| L-98-05 | P2 | `spectacleInterventions.ts:925` chronicle body `…the rivals' side enters the next card shaken (−2 attack, −1 armour).`; `:1039` outcome text `…“${crowdLine}” The rivals' side enters the next arena card shaken: −2 attack, −1 armour.`; `CombatArena3D.tsx:7722` still prints a second receipt line `The tiers roar with laughter at … No blood is spilled. Spectacle rises.` beneath the new prose receipt; `:7647` tooltip ends `Spectacle rises.` | A diegetic chronicle reads like a patch note: `(−2 attack, −1 armour)` inside the Acta body, and "Spectacle rises." — a variable name — in the same breath as the crowd. The humiliate receipt also says the jest twice (prose receipt, then the old `spectacle-humiliation-receipt` div listing `name — propLabel` joined by ` · `). | Keep stat lines in the log/tooltip; the chronicle says the rivals flinch before the next card; delete the duplicate receipt div or fold its prop list into the prose receipt; drop "Spectacle rises." from player-facing copy. |
| L-98-06 | P2 | Probe: spare `The sands spare Brutus of the Sand — the thumbs turn up for Cassia Vex`; humiliate `…as Rubber Chicken (+1 more) — the crowd howls for Cassia Vex`; no-fighter slay `The arena claims Brutus — the crowd bays`; 55-char victim clipped mid-act (`…the Unbrok… — the crowd bays for Cassia Vex`); source `actaDiurna.ts:158–199`. | The shared `for ${fighter}` tail is wrong for `spare` (the thumb is the sovereign's, not the crowd's, and "for Cassia" reads as the crowd turning for the fighter); `(+1 more)` is a tally in a gazette act and hides the second prop; without a fighter the slay headline is a dangling clause. One builder should not mean three different grammars. | Per-verdict tails: slay keeps `the crowd bays for ${fighter}`; spare ends `the crowd's thumbs turn up`; humiliate ends `the crowd howls`, body carries `(+${others} more)`; omit the tail when `fighter` is absent; long victims prefer the consequence clause over clipping the name. |
| L-98-07 | P2 | `arenaHumiliation.ts:23–39`: wind-ups 11 / 9 / 8 / 8 / 7 words vs finisher 3–5 (DW-07); props `Pacifier Sceptre`, `Rubber Chicken`, `Pram of the Fallen`, `Diaper of Shame` are passed as `propLabel` into `verdictActa` (`spectacleInterventions.ts:915–920`), so the Acta can read `The sands mock X as Diaper of Shame`. | The narration that is supposed to sound like Rome briefly sounds like a vaudeville bill, and the Wave-97 fix (rubber-chicken shout) did not touch the wind-ups. The comic crowd is in character; the narrator adopting the prop's brand name is not. | Shorten wind-ups to ≤7 words (omens, not descriptions). For the Acta, map each prop to a period-coded act label (`the motley cap`, `the nursery of champions`, `the jest of the age`) while the 3D prop stays the crowd's joke. |
| L-98-08 | P2 | `strategyEngine.ts:4829–4833`: `slay: 'The sand takes its tithe — thumb down.'`, `spare: 'The thumb turns sideways — the girl lives, yet the victory still weighs.'`, `humiliate: 'The sand takes no life — the crowd has its jest.'`; rendered at `BattleSummary.tsx:106`; `madchenBloodRites.ts:31–36` `First Blood: Defeat the arena's male Unterkind in the Ludi Unterkind bout.` | After the verdict the blood-rite summary invents a `thumb sideways` gesture that exists nowhere in the arena vocabulary (the thumb is down or up), says the victory still weighs after a mercy, and has the sand taking its tithe after the thumb — the same after-death framing as HIST-97-01. | Use the arena's own three verbs: slay `The sands take their due.`, spare `The crowd's thumbs turn up — the girl lives.`, humiliate `The crowd has its jest.` One sentence each; no gesture that is not rendered. |
| L-98-09 | P3 | `actaDiurna.ts:30` `ACTA_DIURNA_CATEGORY = 'Forum Gazette'`; `:393` blurb `A bronze notice board … re-inked each dawn by the state criers.`; probe blurb: `…“Hear it, then: I have kept this watch through worse winters than yours, citizen. Read the Acta …”` | "Gazette" is a 17th-century Venetian word in a Roman diegesis; "each dawn" promises a schedule the game does not keep (posts land on cycles); the veteran's nested quote still double-quotes the crier (DW-11). Small print, but it is the print a lore reader sees. | Rename the category to `Acta` / `Forum Acts`; say "re-inked with each posting"; let the veteran host the sentence (`“Hear it, then. I have kept this watch…”`) instead of nesting quotes. |

**Held — what now works (do not regress):**

- One verdict voice: `verdictActa` is the single author of the verdict act for both the thumb post (`spectacleInterventions.ts:914–920`) and the legacy settlement (`strategyEngine.ts:3827`); `settleVerdictPropaganda` refuses to post twice (`:3800–3820`).
- Belief moves exactly once, at settlement, clamped ±100 (`propagandaEngine.ts:34–57`, `strategyEngine.ts:3843`), tolerating legacy saves.
- The receipt is prose now (`CombatArena3D.tsx:7681–7720`): `They chanted that ${chantLine} — and the thumb obeyed.` / `… the thumb refused them.`; poster reads `MORS`, not `FATALITY`; the rubber-chicken shout is `Honk for the mighty champion!` (`arenaHumiliation.ts:29`).
- The Acta is a live 3D face with a re-ink, the same headline as the dossier (`ImperiumWorld3DView.tsx:4272–4358`, `9640–9685`), and the Veteran Citizen reads it aloud by proximity (`:940–960`).
- Wave-91 F-01 (static Acta), F-04 (hardcoded "Posted this cycle") are fixed; F-03's trial headline and CTA are fixed (`CombatArena3D.tsx:4992–4993`, `:6010`); F-02/F-05 and the barker's `card_close` remain open (L-98-02, L-98-07).

### How to see the top finding in 30 seconds

```
./node_modules/.bin/tsx /tmp/w98-lore/probe3.ts
→  SLAY ins[0]  "CYCLE 7 — “The arena claims Brutus of the Sand — the…”"
→  SPARE ins[0] "CYCLE 7 — “The sands spare Brutus of the Sand — the…”"
→  HUM   ins[0] "CYCLE 7 — “The sands mock Brutus of the Sand as…”"
```

Any seeded `arena_verdict_` entry reproduces it; no server or browser needed because `actaDiurnaInscription` is a pure builder over `CampaignState`.

## Wave-2 task

**W2-LORE-98-01 — The verdict fits the bronze and the crier says what it did.**

**Goal.** After the thumb, the city's three surfaces tell one complete story in the same voice: the Acta's 3D bronze shows a whole verdict sentence on its 56-char face (victim *and* consequence), and the Veteran Citizen standing beside it speaks the temper the thumb changed — in words, not numbers. Purely narrative; no new panel, widget, sound, or model. The full chronicle sentence (`verdictActa`) stays as it is.

**Files (write scope).** `src/game/actaDiurna.ts`, `src/game/propagandaEngine.ts`, `src/game/actaDiurna.test.ts`, `src/game/propagandaEngine.test.ts`, `src/components/ImperiumWorld3DView.tsx` (only the Veteran blurb/Acta face wiring if needed), `tests/e2e/acta-diurna.mjs`, `scripts/test-parity-manifest.json` (count extension only; never loosening).

**Change.**

1. `actaDiurna.ts`: new exported `verdictActaFace(verdict: unknown, input?: VerdictActaInput | null): string | null` — the face-sized act (no `CYCLE` lead), one short clause per verdict, e.g. slay `The arena claims ${victim}`, spare `The sands spare ${victim} — the thumbs turn up`, humiliate `The sands mock ${victim} — the crowd howls`; no `(+n more)`, no `for ${fighter}`; victim clipped so the whole face line (`CYCLE n — “…”`) is ≤ `ACTA_FACE_LINE_MAX`. `actaDiurnaInscription` uses it when the newest chronicle entry id starts `arena_verdict_` (falls back to the current clip otherwise), so the bronze keeps both verb and outcome.
2. `propagandaEngine.ts`: new exported `verdictBeliefLine(verdict: unknown): string | null` beside `VERDICT_BELIEF_DELTAS`: slay `The city holds its breath; fear rises in the Forum.`, spare `The city breathes easier; trust rises in the Forum.`, humiliate `The city laughs, and mutters behind its hand; resentment rises in the Forum.`
3. `actaDiurnaVeteranBlurb` / the Veteran's read: when the newest act is a fresh `arena_verdict_` entry, append the belief line after the verdict sentence (`… “The arena claims …” The city holds its breath; fear rises in the Forum.`); otherwise unchanged.

Sketch of the two voices after the change (all face lines measured ≤ 56 including the `CYCLE 7 — “…”` lead and closing quote):

| Verdict | `verdictActa` — chronicle, dossier, unchanged | `verdictActaFace` — the bronze | Full face line (chars) |
|---|---|---|---|
| slay | `The arena claims Brutus of the Sand — the crowd bays for Cassia Vex` (67) | `The arena claims Brutus of the Sand` | `CYCLE 7 — “The arena claims Brutus of the Sand”` (47) |
| spare | `The sands spare Brutus of the Sand — the thumbs turn up for Cassia Vex` (70) | `The sands spare Brutus — the thumbs turn up` | `CYCLE 7 — “The sands spare Brutus — the thumbs turn up”` (55) |
| humiliate | `The sands mock Brutus of the Sand as Rubber Chicken (+1 more) — the crowd howls for Cassia Vex` (94) | `The sands mock Brutus — the crowd howls` | `CYCLE 7 — “The sands mock Brutus — the crowd howls”` (51) |

Ids covered: both `arena_verdict_${cycle}_…` (`spectacleInterventions.ts:932`) and the legacy `arena_verdict_settled_${cycle}_…` (`strategyEngine.ts:3832`) start with `arena_verdict_`.

**The beat.** On settlement the veteran does not look at the board; he looks toward the sand and says one sentence in his own voice — *The city breathes easier; trust rises in the Forum.* — then returns to the Acta. The bronze above his shoulder already carries `CYCLE 7 — “The sands spare Brutus — the thumbs turn up”`. Same crier, same face, one new authored sentence the player hears on the way back from the arena: the city hears itself. Deterministic like `publicMoodLine` — no randomness, no hidden state.

**Acceptance.**

- `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts src/game/propagandaEngine.test.ts` → exit 0. New cases: for each of `slay`/`spare`/`humiliate` (two props + one `others`), the face's first line is ≤ 56 chars, ends with `”` and never `…`, contains the victim and the outcome (claims/spare/mock); `verdictActa` output is byte-identical to today (67/70/94 chars); a 60-char victim still fits; `verdictBeliefLine` returns one sentence per verdict and `null` for unknown; the veteran blurb carries the belief sentence only when the newest chronicle id starts `arena_verdict_`.
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` → exit 0 with one added assertion on the seeded verdict act: `data-acta-face-lines` first entry has no `…` and names the victim; existing pins updated, none removed.
- `npm run lint` → exit 0; `npm run --silent test:parity` → exit 0, `summary.ok === true`.

**Out of scope.** Moving the thumb before the killing stroke (W2-HIST-97-01); Latin chant / editor naming (W2-HIST-97-02); the general crier tally and statute-citation rewrite (W2-VOICE-97-02); barker trial gating (L-98-02 — see Runner-up); prop or wind-up rewrites (L-98-07); Mädchen first-blood copy (L-98-08); any new UI panel, GLB, SFX, or balance change.

**Runner-up.** **W2-LORE-98-02 — "The trial never says MORS."** Gate the kill/finisher beats of `deriveBoutBeats` (`arenaBarker.ts:298–433`) on `arena_trial`, and suppress the Imperator `card_close` pool (`:243–247`) when `spectacleImperatorPresent` is false. Acceptance: `./node_modules/.bin/tsx --test src/game/arenaBarker.test.ts` (new case: `missionType: 'arena_trial'`, a `defeat` event, terminal beat → no beat text matches `/MORS|will not rise|Imperator/`) plus one `tests/e2e/arena-barker.mjs` run. Smaller than W2-HIST-97-01 and honest to do first; it does not replace it.

## Confidence

**High** for every line cited and every string quoted: they were read at `e14e93d` and re-measured with pure-builder probes in `/tmp` (no writes in the repo except this file).
**Medium** for the player-facing severity: I judge the clipped face and the silent belief line from the strings and the 56-char invariant, not from a screen.

**Unverified.**

- No browser, screenshot, or E2E was run: I did not watch the bronze re-ink, see how a 56-char line reads at the in-world camera distance, or hear the barker in a live trial. The clipping is proven in the string builder, not photographed on the mesh.
- I did not run `npm test`, `npm run lint`, `npm run --silent test:parity`, `wave:check`, or any unit suite; no claim here rests on a suite result (the 261/261 lead figure was not re-measured by me).
- I read `arenaFinisher.ts` only for its `STYLES` table; I did not audit the finisher overlays or every state of `CombatArena3D.tsx` (only the receipt, band, CTA, and tooltip regions).
- I did not audit every Mädchen/blood-rite surface (only `FIRST_BLOOD_VERDICT_LINES`, `madchenBloodRites.ts:31–36`, and `BattleSummary.tsx:94–160`), nor season/gladiator-school verdict text paths outside the two builders above, nor old-save repair for verdict fields.
- I did not read peer seats' Wave-98 reports (none existed in `docs/gamedev-team/wave-98/` when I read it) and therefore cannot rule out overlap with another seat's finding.
- I did not verify that 56 characters fit the bronze canvas at every zoom/DPR (the length invariant is in the builder; pixel fit is in `ImperiumWorld3DView.tsx:4290–4316` and was not rendered).
- I did not verify which `polityChronicle` entry kinds existing saves and E2E seeds use besides `arena` / `law`, so the `arena_verdict_` id guard in W2-LORE-98-01 rests on the two id builders cited above, not on a save census.

Only file written is this report. No app/tests/git changes.
