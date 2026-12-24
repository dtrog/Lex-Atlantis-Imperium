# Wave 97 — 05 documentary-writer: the voice of the verdict, the Acta Diurna and the chronicle

**Seat:** documentary-writer · **Task:** t5 (rv-documentary) · **Tree:** HEAD `a53b784` + uncommitted Waves 94–96, read-only · **Attempt:** `3b04cd7a-afab-4006-8e1b-8f2fdc100220` · **No commit.**

## Verdict

**NEEDS REVISION — the city speaks, at its two loudest moments, like an audit log in a toga.**

Hold the build to one law of voice: *the street narrates; the ledger counts.* A line a citizen could shout in the Forum may not contain a field name, a numeric tally, a range note or a rules citation. Those belong to the printed readout or a `data-*` attribute. Judged by that law, the strings a player actually meets at the two highest-emotion instants fail: the first bronze they read at cycle 1, and the second after the thumb comes down.

Four specific failures:

- the cycle-1 bronze prints a statute citation that cannot exist in the fiction (`§9999.9999`);
- the Veteran Citizen reads the mood tally "trust 41 · fear 25 · resentment 41" aloud as speech;
- the verdict the crowd just howled has four names in four seconds (`FATALITY`, `MORS`, `slay`, `Thumb down`);
- the "verdict receipt" prints reward arithmetic (`favour +4 = satiety +2 (streak 3) … the meter holds 0–100`) where the mob's memory should be. That block is a dashboard written into prose — the one thing this wave must not add.

Eleven findings: **High** DW-01…DW-04, **Medium** DW-05…DW-08, **Low** DW-09…DW-11. None repeats an accepted-and-open item: W2-PARITY-96-01 (gate unit tests, parity seat) and W2-TEST-95-01 (landed) are untouched, and no earlier seat owned these strings (wave-92's Acta ownership ended at the bronze face and its three lines of state).

The single thing to build is **W2-VOICE-97-01**: the death word on the verdict poster becomes `MORS` (the banner and the praeco already say it), the receipt narrates what the mob felt with the numbers left in the `data-*` attributes that already carry them, the one narrator-voiced crowd line becomes a shout, and a new copy-contract test holds the line. The prose test is not a new dashboard: it is a regex fence around copy that already exists.

### What is already the city's voice — keep these, do not rewrite them in the fix

- the barker's box: `src/game/arenaBarker.ts:196` — "MORS! {target} was finished — the mob will quote this for cycles.";
- the six finisher wind-ups: `src/game/arenaFinisher.ts:209–238` — "The axe remembers its office", "The crowd has seen enough";
- four of the five humiliation prop shouts: "Suck on that, champion!", "Jingle, jingle, mighty champion!", "Back to the nursery, little lion!", "The end of an age — and the beginning of a diaper!";
- the Acta's quiet line: `src/game/actaDiurna.ts:35` — "No dispatch waits upon the city’s answer.";
- the whole idea of the forged bronze face: three lines chosen by state (wave-92), re-etched when the key changes — the right surface, wrong copy on line 1.

These are terse, in-world, speakable. They are the register the rest should be re-cut to.

## Evidence inspected

- **Probes (scratch scripts under `/tmp/wave97-doc/`, not committed; run with `./node_modules/.bin/tsx`):** `createInitialCampaign` with `{ name: 'Aurelia Vex', gender: 'female', roleId: 'arbitrator', companionId: 'sentinel', sigilId: 'aquila', traitIds: ['silver_tongued', 'ascetic_jurist'] }`, then the pure builders read-only. Three states: **fresh** (cycle 1), **seeded** (cycle 37, 60-word headline `act00 … act59`, one pending dispatch `'The harbour tithe'` by `'Nyx of the Harbour'`), **silent** (`polityChronicle: []`, no dispatches).

```text
// /tmp/wave97-doc/probe1.ts — the shape every quote below comes from
const fresh = createInitialCampaign(PROFILE);
actaDiurnaBoard(fresh).lines;        // 4 board lines
actaDiurnaInscription(fresh).lines;  // 3 bronze lines
actaDiurnaCrierLine(fresh);          // the Veteran Citizen's speech
```

- **Fresh output, verbatim** — `actaDiurnaBoard(fresh).lines`:

```text
[75] The city still believes in the throne — trust 41 · fear 25 · resentment 41.
[118] 3 powers stand in Hostile War: Europan Regulatory Directorate, Eurasian Iron Syndicate, Celestial Mandate Directorate.
[88] The newest act of the chronicle, cycle 1 — “Trial of Spirit Summons Issued (§9999.9999)”
[41] No dispatch waits upon the city’s answer.
```

- **Fresh bronze, verbatim** — `actaDiurnaInscription(fresh).lines`:

```text
[55] CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”
[22] HOSTILE WAR · 3 POWERS
[41] No dispatch waits upon the city’s answer.
```

- **Fresh crier, verbatim (abridged only at the three-directorate list):** `I have kept this watch through worse winters than yours, citizen. Read the Acta and know your city: The city still believes in the throne — trust 41 · fear 25 · resentment 41. 3 powers stand in Hostile War: … The newest act of the chronicle, cycle 1 — “Trial of Spirit Summons Issued (§9999.9999)” No dispatch waits upon the city’s answer.`
- **Seeded output.** Inscription line 1 `CYCLE 37 — “act00 act01 act02 act03 act04 act05 act06…”`; line 3 `UNANSWERED — “The harbour tithe” — Nyx of the Harbour`. The crier repeats all four board lines verbatim and reads `Unanswered dispatch: “The harbour tithe” — set by Nyx of the Harbour.` aloud.
- **Silent output.** Inscription `CYCLE 1 — NO ACT IS POSTED` / `HOSTILE WAR · 3 POWERS` / `No dispatch waits upon the city’s answer.`; crier: `No act is posted to the Acta this cycle; the chronicle is silent. …`
- **Source read — Acta and chronicle.** `src/game/actaDiurna.ts` (whole: board `:150–225`, chronicle line `:220–221`, inscription `:263–300`, crier `:325`, veteran blurb `:330`, quiet line `:35`); `src/game/cityChronicle.ts:41–55` (mood line + `tally`); `src/game/polityEngine.ts:1171–1204` (`createInitialPolityChronicle`), plus `:1225`, `:1294`, `:1880`, `:1939`, `:2034`, `:2167`, `:2262`.
- **Source read — verdict and poster.** `src/game/arenaFinisher.ts:189–262` (`STYLES`); `src/game/arenaHumiliation.ts:10–38` (`HUMILIATION_PROP_DEFS`); `src/game/arenaBarker.ts:196` and the humiliation crowd lines; `src/game/strategyEngine.ts:4759–4763` (`FIRST_BLOOD_VERDICT_LINES`); `src/components/BattleSummary.tsx:42–47, 86–130, 213`; `src/components/CombatArena3D.tsx:5730–5795` (wind-up → poster), `:7140–7146` (`finisher-banner` MORS), `:7624–7658` (verdict receipt).
- **The bronze painter.** `src/components/ImperiumWorld3DView.tsx:4219–4318` (`paintActaFace`), in particular `:4290–4296` (`fillText(line1…)` at 34px shrinking to 17), `:4305–4308` (line 2, tracked), `:4311–4316` (`fillText(line3…)` at 24→13): raw text, no case transform, no upper-casing.
- **Measured word counts (probe3, importing the real tables).** `HUMILIATION_PROP_DEFS[].windup` words: 11, 9, 8, 8, 7 — e.g. `A golden babe’s sceptre for the fiercest hand on the sand.` The `STYLES[].windup` words (`arenaFinisher.ts:209–238`): 3, 5, 3, 5, 5, 5. The poster draws the wind-up at `clamp(20px,3vw,42px)` (`CombatArena3D.tsx:5740`).
- **Contract regexes run against fresh state (probe4/probe5).** T1 citation on a visible line → **true**; initial headlines → `["Trial of Spirit Summons Issued (§9999.9999)","Legal Council & Legifer Joint Brief (§4.4)","Forum Civic Tithe & AMS Audit (§A.7)"]`. T2 tally in the crier → **true** (and the board keeps `trust 41`). T3 quoted headline runs on → **true**. T4 narrator crowd line → `rubber_chicken: The tiers honk back in one glorious chorus!` (exactly one hit). T5 wind-up over seven words → **4 of 5**. T6 and T7 read from the source lines cited beside them.
- **Test pins found by grep (not by running).** `src/game/actaDiurna.test.ts:397–400` asserts `crier.includes(board.moodLine)` and `includes(board.chronicleLine)` — the echo is enshrined in a test; `:422` asserts the exact inscription line `CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”`. `tests/e2e/acta-diurna.mjs:196, 210, 416` pin the same line and the `The newest act of the chronicle, cycle N — “` wrapper. `tests/e2e/arena-fatality.mjs:227` asserts `strike.wordText === 'FATALITY'` and `:235` moveText `'Imperial Judgment'`; `tests/e2e/arena-humiliation.mjs:297` asserts `'HUMILIATION'`; `src/game/arenaVerdictCamera.test.ts:349` pins the FATALITY font size. Docs naming FATALITY: `docs/arena-realtime-theatre-and-fatality.md:50`, `docs/arena-breeding-gambling.md:76`.
- **Headline census.** `grep -rn "headline:" src/game/*.ts` → 72 hits; the chronicle writers with rules-register strings are named in the runner-up and left out of the W2 scope on purpose.
- **Prior reports read.** `docs/gamedev-team/wave-95/00-synthesis.md` (all five wave-95 tasks passed; test consolidation to 258 cases), `docs/gamedev-team/wave-96/02-test-parity-gate.md` (parity is a frozen census `files=258 raw=24750`; PG-06: a legitimately new `src/game/*.test.ts` shows as `extraFiles` until a lead-approved manifest entry), `docs/gamedev-team/wave-94/08-field-notes.md`, `docs/gamedev-team/wave-92/08-acta-board.md` (W2-LORE-91-01 delivered the forged face).

## Findings

| ID | Sev | Evidence file:line/command | Impact | Recommended fix |
| --- | --- | --- | --- | --- |
| DW-01 | **High** | Probe4 T1 true; `src/game/polityEngine.ts:1179,1189,1199` (three seeded headlines), `:1225`; pins `src/game/actaDiurna.test.ts:422`, `tests/e2e/acta-diurna.mjs:196,210`. | The first sentence the world says is a statute citation — and `§9999.9999` is a placeholder number, so it reads as debug output before the city has said anything else. A gazette headline never cites its own clause. | Headline is a gazette sentence only (e.g. `Trial of Spirit: the summons is issued`); the citation stays in the data field `clauseRef`. Same for the other two cycle-1 headlines and `Sealed as Civis Atlantis (§0.7)`. Re-point the three pins. |
| DW-02 | **High** | `src/game/actaDiurna.ts:325` (`board.lines.join(' ')`); `src/game/cityChronicle.ts:44–54` (`tally = trust N · fear N · resentment N`); probe2/probe4 T2 true; pin `src/game/actaDiurna.test.ts:397–400`. | The only human voice in the square reads table columns aloud: numbers, `·`, ratios. Narration and mechanic echo are the same string here; a citizen who speaks in dot-separated counters is a tooltip with a face. | Give the crier its own spoken sentence per line (no digits, no `·`): `The city still believes in the throne.` / `Three powers stand in Hostile War.` / the headline as a sentence. The board keeps the tally. Test: the crier does not match the tally, the board still does. |
| DW-03 | **High** | `src/components/CombatArena3D.tsx:5774` (`'HUMILIATION' : 'FATALITY'`), `:7144` (`MORS` banner), `src/game/arenaBarker.ts:196` (`MORS! {target} was finished…`), `src/components/BattleSummary.tsx:42–47` (`'Thumb down'`), receipt `:7628` (`slay`). | One act, four names in four seconds: the wall says the English arcade import FATALITY, the banner and the herald say MORS, the receipt says the raw enum `slay`, the summary says Thumb down. An audience reads that as the world forgetting its own word. | The death word on the poster becomes `MORS` (match the banner and praeco); keep `data-testid="arena-fatality-word"`. Never print the enum `slay`/`humiliate`/`spare`; the summary uses the in-world label or none. Re-point `arena-fatality.mjs:227,235`, `arena-humiliation.mjs:297`, `arenaVerdictCamera.test.ts:349`, the two docs. |
| DW-04 | **High** | `src/components/CombatArena3D.tsx:7626–7656`: `:7628` header `The verdict receipt · slay · the mob remembers`; `:7631` `favour +4 = satiety +2 (streak 3) + 2 chant obeyed (“…”)`; `:7639` `· applied +4 — the meter holds 0–100`; `:7643–7648` `Crowd favour a → b · boredom a → b · bloodlust a → b · repeat slay sates from here.` | Directly under the most theatrical beat the player reads a formula sheet: nine field-names, arithmetic signs, a range note and the raw enum. It is a dashboard written in prose — exactly what this wave is told not to add. | Two narrated lines (what the mob felt; what it did with the chant it heard), numbers left in the existing `data-*` attributes and testids (`data-favour-after`, `spectacle-verdict-receipt-favour/-crowd`). Forbid `satiety`, `streak`, `meter holds`, `→` in the visible copy; a `title=` tooltip may carry the ledger. |
| DW-05 | **Med** | `src/components/CombatArena3D.tsx:5783` wraps the line: `The crowd roars with laughter — “{crowdLine}”`; `src/game/arenaHumiliation.ts:30` `crowdLine: 'The tiers honk back in one glorious chorus!'`; probe5 T4 hit (exactly one). | Subject collision: the sentence's subject is the crowd, then the quotation's subject is the tiers again — the crowd roaring and the tiers honking are the same people. Every other crowd line is a shout; this one is a narrator. | Replace with a shout in the same voice as its four siblings (`Suck on that, champion!`, `Jingle, jingle, mighty champion!`), e.g. `Honk for the mighty champion!`. Test: no crowd line begins `The/A/An tiers, crowd, mob, sand`. |
| DW-06 | **Med** | `src/components/BattleSummary.tsx:100` renders `Victory · Thumb down`, `:106` renders `verdictLine` = `src/game/strategyEngine.ts:4759` `Thumb down — the sand takes its tithe.` | The label is said, then immediately said again in full: verbatim repetition on adjacent lines; the second line carries no new information. | `verdictLine` stops repeating the label: `The sand takes its tithe.` Test: `!verdictLine.startsWith(verdictLabel)`. |
| DW-07 | **Med** | Probe3: prop wind-ups 11/9/8/8/7 words (`src/game/arenaHumiliation.ts:25–37`) vs finisher wind-ups 3/5/3/5/5/5 (`src/game/arenaFinisher.ts:209–238`); drawn `clamp(20px,3vw,42px)` at `CombatArena3D.tsx:5740`; sample `A golden babe’s sceptre for the fiercest hand on the sand.` | The two halves of one poster use two registers: the finisher's wind-up is a herald's omen, the humiliation's is a jacket blurb — a whole sentence with a full stop where the other is a title card. Four of five run longer than the longest finisher line and will wrap at 42px. | Rewrite each prop wind-up as seven words or fewer in the omen voice, same grammar as the finishers: e.g. `The sand keeps its jest`, `No cradle for the conqueror`, `The helm bows to motley`, `Infancy, by the thumbs`, `The sceptre weeps gold`. Test: word count ≤ 7. |
| DW-08 | **Med** | `src/components/ImperiumWorld3DView.tsx:4290–4316` paints the three inscription lines raw (no case transform); fresh probe lines are Title Case (`CYCLE 1 — “Trial of Spirit Summons Issued…”`), ALL CAPS (`HOSTILE WAR · 3 POWERS`), sentence case (`No dispatch waits upon the city’s answer.`). | Three capitalisation rules on one 640×360 lapidary face; the bronze looks typeset by three hands and breaks the carved-inscription illusion at the exact object the player is asked to read. | One case for the face: upper-case all three lines at the builder (the war line already is) — or set a deliberate per-line role in one place. Test: every inscription line equals its own upper-case form. |
| DW-09 | **Low** | Probe4 T3 true on fresh crier (`… (§9999.9999)” No dispatch waits upon…`) and on seeded (`… act22…” Unanswered dispatch: …`); `src/game/actaDiurna.ts:325`. | A quotation closes without a stop and the next sentence starts with a capital; where `aria-live` reads it aloud there is no sentence boundary, and on the page it reads as a run-on. | Every spoken sentence gets terminal punctuation: if a line ends in `”`, append `.` after the quote (or make the crier compose whole sentences, DW-02). Test `/”[ \t]+[A-Z“]/` must miss. |
| DW-10 | **Low** | `src/game/actaDiurna.ts:220–221` `The newest act of the chronicle, cycle ${cycle} — “${headline}”` (fresh board line 3). | The printed headline is prefixed by a phrase that names the machinery ("the chronicle") and tells the reader it is the newest; a gazette prints a dateline, not a meta-description, and in the crier's mouth it is a third voice. | Print the headline as a headline with a dateline: `Cycle 1 · Trial of Spirit: the summons is issued` (or the bare headline); keep the word "chronicle" out of the spoken line. |
| DW-11 | **Low** | `src/game/actaDiurna.ts:330` veteran blurb wraps the crier line — which already contains a “…” quotation — inside `“Hear it, then: …”`; fresh probe. | Second-level quotation uses the same double-quote glyph; the reader cannot see where the veteran stops and the headline starts. | When the crier line contains a quote, demote the inner level to single quotes, or build the blurb without nesting the quotation. |

### What the copy could say instead (suggestions — the engineer may vary the words, not the register)

| Where | Today | Suggested |
| --- | --- | --- |
| `CombatArena3D.tsx:5774` death word | `FATALITY` | `MORS` |
| `arenaHumiliation.ts:30` rubber-chicken shout | `The tiers honk back in one glorious chorus!` | `Honk for the mighty champion!` |
| `strategyEngine.ts:4759` slay line | `Thumb down — the sand takes its tithe.` | `The sand takes its tithe.` |
| `CombatArena3D.tsx:7628` receipt header | `The verdict receipt · slay · the mob remembers` | `The mob remembers: MORS` |
| `CombatArena3D.tsx:7631` favour line | `favour +4 = satiety +2 (streak 3) + 2 chant obeyed (“…”)` | `The mob is pleased — and they chanted their will; the cry was obeyed.` (numbers stay in `data-*`) |
| `CombatArena3D.tsx:7643–7648` crowd line | `Crowd favour a → b · boredom a → b · …` | `They came bored and left hungry for the next thumb.` |
| `polityEngine.ts:1179` cycle-1 headline | `Trial of Spirit Summons Issued (§9999.9999)` | `Trial of Spirit: the summons is issued` |
| `cityChronicle.ts:52` mood line (crier only) | `The city still believes in the throne — trust 41 · fear 25 · resentment 41.` | `The city still believes in the throne.` (board keeps the tally) |

### The copy/prose test I am proposing (no dashboard added)

Seven regex/word fences around strings that already exist; every one is **red on today's tree** (probe4/probe5) and goes green only when the copy above is re-cut. Suggested home: `src/game/voiceProse.test.ts` — or `scripts/voice-prose-check.mjs` if the parity census must stay frozen (see the parity note in the Wave-2 task).

```text
T1 no-rulebook-on-the-wall  visible(fresh) = board.lines + inscription.lines + crier + blurb   must NOT match /§\s?[0-9A-Z]/                      red (DW-01)
T2 crier-is-not-a-table     actaDiurnaCrierLine(fresh)                                         must NOT match /\b(trust|fear|resentment)\s+\d/     red (DW-02)
T3 quotes-end-a-sentence    actaDiurnaCrierLine(fresh)                                         must NOT match /”[ \t]+[A-Z“]/                      red (DW-09)
T4 crowd-line-is-a-shout    HUMILIATION_PROP_DEFS[].crowdLine                                  must NOT match /^(The|A|An)\s+(tiers|crowd|mob|sand)\b/i   red (DW-05, 1 hit)
T5 wind-up-is-an-omen       HUMILIATION_PROP_DEFS[].windup                                     wordCount <= 7                                      red (4 of 5)
T6 one-word-per-verdict     slay surfaces: poster word, banner word, verdict label             poster word === banner word ('MORS'); verdictLine does NOT start with label   red (DW-03, DW-06)
T7 receipt-is-not-a-formula visible receipt text (JSX block :7626–7656, tags stripped)        must NOT match /satiety|streak|meter holds|→|applied [+−-]?\d/   red (DW-04)
```

T1–T3 and T5–T6 call only pure exports (`actaDiurna*`, `cityMoodLine`, `HUMILIATION_PROP_DEFS`, `FIRST_BLOOD_VERDICT_LINES`, `resolveFinisherStyle`); T4 and T7 are the same assertions applied to the JSX source text, read with `readFileSync` as `arenaVerdictCamera.test.ts` already does. They add zero UI: the player-facing surface stays the single verdict poster and the existing receipt block.

## Wave-2 task

### W2-VOICE-97-01 — One verdict, one voice: MORS on the wall, no ledger in the mouth

- **Goal.** At the instant the thumb decides, the player hears one name for the verdict and one register — the city's. The death word on the verdict poster becomes `MORS` (the banner `:7144` and the praeco `arenaBarker.ts:196` already say it); the verdict receipt stops reciting reward arithmetic and narrates what the mob felt, with every number left in the `data-*` attributes that already carry it; the one narrator-voiced crowd line becomes a shout; the summary's verdict line stops repeating its own label. Lock it with the copy-contract test T1–T7 above.
- **Files.**
  - `src/components/CombatArena3D.tsx` — `:5774` word; receipt JSX `:7624–7658`, visible copy only; every `data-testid` and `data-*` stays.
  - `src/game/arenaHumiliation.ts` — `:30` rubber-chicken `crowdLine`; wind-ups `:25–37` only if the same pass takes DW-07.
  - `src/game/strategyEngine.ts:4759` (`FIRST_BLOOD_VERDICT_LINES.slay`) and `src/components/BattleSummary.tsx:100–106` for DW-06.
  - new `src/game/voiceProse.test.ts` — or `scripts/voice-prose-check.mjs` + a `package.json` script under the parity note.
  - pins to re-point: `tests/e2e/arena-fatality.mjs:227,235`, `tests/e2e/arena-humiliation.mjs:297`, `src/game/arenaVerdictCamera.test.ts:349`, `docs/arena-realtime-theatre-and-fatality.md:50`, `docs/arena-breeding-gambling.md:76`.
- **Acceptance.**
  1. `./node_modules/.bin/tsx --test src/game/voiceProse.test.ts` exits 0, and the seven fences were measured red before the change (probe4/probe5 output above) and are green after.
  2. `grep -n "'FATALITY'" src/components/CombatArena3D.tsx` prints nothing; the poster renders `MORS`, identical to the `finisher-banner` text; `data-testid="arena-fatality-word"` and `-duel` are unchanged.
  3. The visible receipt text holds no `satiety`, `streak`, `meter holds`, `→` and no raw enum in the header; `data-favour-after`, `spectacle-verdict-receipt-favour` and `-crowd` still carry the same numbers in the DOM.
  4. `npm run lint` exit 0; `npm test` 0 fail; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-fatality.mjs` exit 0 with the updated word assertion; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/arena-humiliation.mjs` exit 0.
  5. The two arena docs (lines above) say `MORS` in the same change (CLAUDE.md: "Docs are gameplay").
  6. Parity note (wave-96/02, PG-06): the census is frozen (`files=258 raw=24750`); a new `src/game/voiceProse.test.ts` shows up as `extraFiles` until the lead approves a manifest entry in the same wave. If the lead will not bump it, ship the same assertions as `scripts/voice-prose-check.mjs` (outside `src/game/*.test.ts`, census untouched) and cite `node scripts/voice-prose-check.mjs` in its place.
- **Out of scope.** No change to reward math, verdict balance, court favour, `spectacleVerdictPayout`, camera, timings or sound; no new overlay, panel, tooltip-as-dashboard or other UI; no `data-testid` rename; no rewrite of the barker's box, the six finisher styles or the four other prop shouts; DW-01, DW-02, DW-08, DW-10 and DW-11 (the Acta/crier half) are the runner-up and must not ride along in this task.
- **Runner-up.** **W2-VOICE-97-02 — The crier speaks in sentences**: give `actaDiurnaCrierLine` its own spoken register without the `trust 41 · fear 25 · resentment 41` tally (the board keeps it), close quoted headlines with a stop, drop the `(§…)` citations from `createInitialPolityChronicle`'s three headlines (`polityEngine.ts:1179,1189,1199`), upper-case the bronze's three lines in the builder, and re-pin `actaDiurna.test.ts:397–400,422` and `tests/e2e/acta-diurna.mjs:196,210,416` (plus the mirror headlines at `chanceryVeil.ts:309`, `damnatioEngine.ts:262`, `lifeSimEngine.ts:1426,1930,2088,2168`, `civicRoleEngine.ts:1369`, `worldArchitect.ts:294` if the lead wants the whole ledge). Why runner-up: it is the first thing a new player reads, but it touches the wave-92 bronze contract and three pinned files, whereas W2-VOICE-97-01 is louder at the emotional peak and touches fewer pins.

## Confidence

**High** that every quoted string is what the working tree actually produces: fresh, seeded and silent Acta states, the three initial chronicle headlines, the wind-up word counts and the regex results were produced by running the pure builders from `src/game/` with `tsx` at 04:47–04:52 on this tree, not recalled. **High** that the pins cited exist — they are grep hits with line numbers (`actaDiurna.test.ts:397–400,422`; `arena-fatality.mjs:227,235`; `arena-humiliation.mjs:297`; `arenaVerdictCamera.test.ts:349`).

**Medium** on the visual consequence of DW-07 (wrapping at `clamp(20px,3vw,42px)`): inferred from the clamp and the poster geometry, not measured. **Medium** on the parity note: read from `wave-96/02-test-parity-gate.md` (PG-06) and the header of `scripts/test-parity.mjs`, not re-run.

**Unverified — do not quote as measured:**

- No `npm test`, `npm run lint`, `npm run build`, `test:parity` or E2E was run this pass (read-only seat): the pins are grep hits, not executed failures. If any pin moved after 04:52 it was not re-checked.
- I did not read every chronicle writer: headline strings were inventoried by `grep -rn "headline:" src/game/*.ts` (72 hits); only those around the verdict, the Acta and the seeded chronicle were read closely. The mirror registers listed in the runner-up are flagged by that grep, not judged.
- I did not read the whole `arenaBarker.ts` line pools for repetition across a long show — only the finisher/humiliation lines cited.
- Screen-reader behaviour and i18n were not tested; the DW-09 accessibility remark is inferred from the `aria-live` attribute, not observed.
- I did not inspect rendered pixels of the bronze face or the poster this pass; the casing claim (DW-08) is from `paintActaFace` and the probe strings, the wrap claim from the clamp.
- I cannot confirm that no other Wave-97 seat has proposed overlapping copy; only `docs/gamedev-team/wave-97/01-historian.md` (title `W2-HIST-97-01`, a different subject) was present when this report was written.

_Only this report was written: `docs/gamedev-team/wave-97/05-documentary-writer.md`. No source, test, git or team-state file was modified._
