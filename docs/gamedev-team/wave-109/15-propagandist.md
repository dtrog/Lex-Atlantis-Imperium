# Wave 109 — Propagandist Review

## Verdict

**CONDITIONAL PASS — the propaganda machine is deaf to the Jungen.** The existing
propaganda engine (`spreadPropaganda`, 8 broadcasts, belief vector, domestic tier
effects, the Acta Diurna board) is a well-built sovereign-level instrument. But the
Jungen design (`docs/atlantis-jungen.md`) describes four mind rites — Zersetzung
demolition, torture, interrogation, genetic splicing — whose information-warfare
payoffs are entirely absent from the propaganda layer. A broken Zersetzung target
does **not** appear on the Acta. A public torture act does **not** raise district
fear. Interrogation intel does **not** feed a "rival threat" line. Splicing does
**not** write a propaganda event. The `propagandaBelief` vector (`trust` / `fear` /
`resentment`, `propagandaEngine.ts:72–87`) is fed only by sovereign broadcasts
(`spreadPropaganda`, domestic path, `propagandaEngine.ts:348–363`) and arena
verdicts (`VERDICT_BELIEF_DELTAS`, `propagandaEngine.ts:34–38`). The Acta board
(`actaDiurna.ts:450–477`) reads `polityChronicle` and `livingWorld.dispatches` —
neither is written by any Junge rite. The gap is not in the engine's capability but
in the **hooks**: the propaganda machine works, but the Jungen do not plug into it.
One Wave-2 task closes the loop.

## Evidence inspected

- **`docs/atlantis-jungen.md`** (418 lines, revision 2) — the design doc under
  review: four mind rites (lines 124–134), darkness meter with auto-satiate ceiling
  (lines 20–27, 83–122), humiliation gauge and walking ghost (lines 213–220),
  Zersetzung dialogue engine and belief erosion (lines 179–206), torture act with
  audience selectors (lines 240–252), interrogation feeding strategic intel
  (lines 254–272), genetic splicing producing named hybrids (lines 276–294),
  propaganda-relevant verbs (line 291–294: hybrid → arena +15 fervor, Zersetzung
  −30 target confidence), implementation plan (lines 377–385), and limits section
  (lines 396–413: "humiliation gauge … seeded as a flag; full citizen-pacification
  pipeline is a follow-up wave").

- **`docs/zersetzung-and-propaganda.md`** (316 lines) — primary doctrinal manual:
  eleven techniques with PSYCHE_HIT (lines 28–42), target effects including
  disenfranchisement at influence ≤ 20 (lines 45–53), `Exemplum sine cruore`
  doctrine (line 5, line 25: "ridicule and ruin leave no martyr to avenge"), *Vox
  Atlantis* eight broadcasts with domestic belief tiers (lines 88–103), domestic
  belief vector introduced in Wave 89 (lines 102–103, "trust +3, resentment −1"
  etc.), Acta Diurna cross-reference absent — the manual covers sovereign
  propaganda but never mentions the Acta board.

- **`src/game/propagandaEngine.ts`** (612 lines, gate anchor `file:line`) — `PROPAGANDA_TECHNIQUES` 8
  techniques (lines 99–108), `DOMESTIC_PROPAGANDA_EFFECTS` with per-kind belief
  deltas (lines 192–204), `addPropagandaBelief()` (lines 72–87): clamps
  trust/fear/resentment −100..100, tolerates missing field. `VERDICT_BELIEF_DELTAS`
  for arena outcomes (lines 34–38). `spreadPropaganda()` domestic branch
  (lines 347–363) applies dominance, stateControl and belief. `applyZersetzung()`
  (lines 396–577) targets individuals (rival/heir/citizen/slave) with psyche hits
  and influence drops — no belief or Acta integration. `domesticPropagandaSummary()`
  (lines 213–229) builds the receipt sentence.

- **`src/game/psychwarEngine.ts`** (464 lines) — `WUNDERWAFFEN_CATALOG` (lines
  57–260): ten wonder weapons with deployment effects, none connected to Junge
  operations. `deployWonderWeapon()` (lines 304–359), `enslaveInmate()` (lines
  362–399), `tortureInmate()` (lines 402–434), `experimentOnInmate()` (lines
  437–464) — the Asylum pipeline converts broken minds into resources (DA, energy,
  research) but writes no propaganda belief or Acta entry.

- **`src/game/actaDiurna.ts`** (581 lines) — `actaDiurnaBoard()` (lines 450–477):
  four posted lines (mood, war, chronicle, dispatch) read from
  `cityMoodLine(campaign)`, `cityWarFooting(campaign)`, `newestActaChronicle()` and
  `newestPendingActaDispatch()`. `newestActaChronicle()` (lines 370–374) scans
  `polityChronicle` for newest non-blank headline. `verdictActa()` (lines 171–199)
  authors one headline per verdict. `actaDiurnaInscription()` (lines 502–557) cuts
  three lines onto the bronze face. No Jungen-specific act or chronicle entry is
  written — the board will display whatever `polityChronicle` entry a Junge rite
  writes, but the design never writes one.

- **`src/game/chanceryVeil.ts`** (391 lines) — veil mechanics for Mädchen first
  blood. `sealChanceryVeil()` (lines 169–219), `stepChanceryVeils()` (lines
  340–365), `exposeVeil()` writes a `polityChronicle` entry (lines 303–314) when a
  veil surfaces. No Junge veil equivalent — the design doesn't allow a Junge's
  shadow seizure to be veiled.

- **`src/game/tortureEngine.ts`** — `applyTortureAct()` (lines 311–363):
  `deterrence` broadcast to a foreign nation, `makeExample()` deterrent to
  opposition. No domestic district fear, no Acta chronicle entry, no belief vector
  feed. A Junge torture act with a public audience (theatre bonus +15 deterrence,
  `atlantis-jungen.md:246`) would write the same foreign-only deterrence with no
  domestic propaganda impact.

- **`docs/gamedev-team/wave-109/14-zersetzung-officer.md`** (257 lines) — the
  Zersetzunger review: F3 (rival counter-engine missing), F7 (walking ghost
  reconciled with Asylum), F9 (shadow seizure victim selection underspecified). The
  Zersetzung officer's report confirms the propaganda gap from the covert-ops side:
  counter-Zersetzung and walking ghosts are mechanics without an information-warfare
  dimension.

## Findings

### F1 · No Acta Diurna entry for a broken Zersetzung target (high)

**File:** `docs/atlantis-jungen.md:213–220` vs `src/game/actaDiurna.ts:370–374`

A target reduced to psyche 0 and humiliation 100 — the walking ghost — should write
a `polityChronicle` entry that the Acta board then reads. The design's narrative
cue "Citizen X, once of the Senate, now walks the Forum in silence"
(`atlantis-jungen.md` goal line, task description) has no code path. The Acta board
already reads `polityChronicle` entries (`newestActaChronicle`, `actaDiurna.ts:
370–374`), so the mechanism exists — but no Junge resolution path calls
`addPropagandaBelief()` or writes a chronicle entry. The board would remain silent
about the city's most visible propaganda victory.

**Fix:** In `resolveJungenZersetzung()` (`docs/atlantis-jungen.md:198–201`), when
the target's confidence reaches 0 and humiliation ≥ 80, write a `polityChronicle`
entry: headline `Citizen <name>, once of the <faction>, now walks the Forum in
silence.` with kind `civic_life` and cycle stamp. Call `addPropagandaBelief()` with
`{ fear: 3, resentment: 1 }` — the walking ghost is a public warning.

### F2 · Public torture act has no domestic belief impact (high)

**File:** `docs/atlantis-jungen.md:240–252` vs `src/game/propagandaEngine.ts:34–38`

The Junge torture act's "public audience" option (theatre bonus +15 deterrence,
`atlantis-jungen.md:246–247`) applies the existing `applyTortureAct()` deterrence
to a foreign nation (`tortureEngine.ts:311–363`). But a public act in Atlantis
itself — a graded torment with citizens watching — should raise fear in the
target's district and feed the belief vector. The `propagandaBelief` is only fed by
sovereign broadcasts and arena verdicts; torture never touches it. A player running
a Junge torture campaign in the Forum should see `fear` climb, but it stays flat.

**Fix:** When `applyTortureAct` is issued with a Junge and a `public` audience
selector, call `addPropagandaBelief()` with `{ fear: 4, trust: -1, resentment: 2 }`
per act. Rate-limit to one belief delta per Junge per cycle to match the existing
`one graded act per cycle` guard (`tortureEngine.ts`). Write a `polityChronicle`
entry: headline `The Junge <name> made a public example of <victim> in the
<district> — the crowd watched and learned fear.`

### F3 · Interrogation intel does not write a "rival threat" Acta line (medium)

**File:** `docs/atlantis-jungen.md:254–272` vs `src/game/actaDiurna.ts:413–445`

A successful interrogation that uncovers a rival scheme — foreign infiltration,
rival agent network, military intelligence (`atlantis-jungen.md:268–271`) — should
inject a dispatch into `livingWorld.dispatches` that the Acta's "unanswered
dispatch" line picks up. The Acta's `newestPendingActaDispatch()` already scans
`livingWorld.dispatches` for `status === 'pending'` entries with non-empty `title`
and `actorName` (lines 413–445, `actaDiurna.ts`). The mechanism is ready; the
Jungen design never writes to it.

**Fix:** On a successful coercive Junge interrogation (`interrogatePrisoner` with
the Junge's office-gated path), push a dispatch: `{ status: 'pending', title:
'Rival scheme uncovered — <nation> agents identified in the <district>.', actorName:
'Junge <name>', cycle: campaign.cycle, seq: nextSeq }`. The Acta board prints
`UNANSWERED — "Rival scheme uncovered …" — Junge <name>`. The dispatch remains
pending until the player addresses it through an office action.

### F4 · Genetic splicing has no propaganda event (medium)

**File:** `docs/atlantis-jungen.md:276–294` vs `src/game/actaDiurna.ts:171–199`

Creating a hybrid beast with a citizen's name — "a wolf with the name of Senator
Vorenus" — is a propaganda event that should appear on the Acta and move the belief
register. The design mentions arena deployment (+15 fervor, line 291) and
Zersetzung terror weapon (−30 target confidence, line 292–293) but no Acta act or
belief delta. The `verdictActa()` function (`actaDiurna.ts:171–199`) already
authors one-line Acta acts per verdict outcome — a splicing could follow the same
pattern: a chronicle entry with a causal headline.

**Fix:** On splicing completion, write a `polityChronicle` entry: headline `The
Officina Generis spliced <beast> into <subject> — a hybrid walks among us.` Call
`addPropagandaBelief()` with `{ fear: 5, trust: -2, resentment: 3 }` — the hybrid
is a terror weapon and the city knows it. If deployed in the arena, the existing
arena fervor bonus (+15) still applies; this adds the propaganda layer on top.

### F5 · Humiliation gauge pays no propaganda dividend (medium)

**File:** `docs/atlantis-jungen.md:213–220` vs `src/game/propagandaEngine.ts:72–87`

The humiliation gauge (0–100) is defined as lowering the target's psyche and
influence, with a walking ghost at 100/0 (`atlantis-jungen.md:218–220`). But the
gauge has no propaganda expression: a rival faction figure at humiliation 80 who is
still walking the Forum should lower that faction's standing not just through
influence but through a visible belief shift — the city sees them mocked and fears
the hand that did it. The `propagandaBelief` has no hook for humiliation thresholds.

**Fix:** At humiliation thresholds 40, 70, and 100, call `addPropagandaBelief()`
with escalating deltas: hum 40 → `{ resentment: 2 }` (the target is laughed at);
hum 70 → `{ fear: 2, resentment: 2 }` (the target is visibly broken); hum 100 →
`{ fear: 4, resentment: 1 }` (the walking ghost is a living warning). Write a
`polityChronicle` entry at each threshold with an authored headline naming the
target and the Junge.

### F6 · Shadow seizure chronicle entry is spec-only, not Acta-worthy (low)

**File:** `docs/atlantis-jungen.md:92–103` vs `src/game/actaDiurna.ts:370–374`

The shadow seizure at darkness ≥ 85 writes a chronicle entry "The shadow took him"
(`atlantis-jungen.md:102`). This is narrative chrome, not a propaganda instrument.
A Junge who seizes a fellow Junge, a citizen, or — worst — the Psychiatrist should
write a `polityChronicle` entry visible on the Acta. The board would carry "The
shadow took him — Junge <name> broke the mind of <victim> in the <district>." Call
`addPropagandaBelief()` with `{ fear: 6, trust: -3 }` — an uncontrolled seizure is
the propaganda machine's nightmare scenario (the instrument turned on itself), and
the city should feel it.

**Fix:** In the shadow seizure resolution path, write one `polityChronicle` entry
per seizure, authorship varying by victim kind (gang brother: "The shadow took
Junge <name> — brother against brother."; citizen: "The shadow took Citizen <name>
— the Junge's darkness consumed an innocent."; Psychiatrist: "The shadow took the
Psychiatrist — Junge <name> broke the mind that was treating his."). Feed belief per
victim kind: citizen → fear +6/trust −3/resentment +2; Psychiatrist → fear
+8/trust −5/resentment +1.

### What is strong (keep)

- **The eight-broadcast system** (`propagandaEngine.ts:99–108`) with per-kind
  domestic effects (`DOMESTIC_PROPAGANDA_EFFECTS`, lines 192–204) is well-built,
  tiered, and test-covered (`propagandaEngine.test.ts`). The belief vector
  (`addPropagandaBelief`, lines 72–87) feeds `computePublicMood` and the world HUD
  accurately. Do not change the broadcast system.
- **The Acta Diurna board** (`actaDiurna.ts:450–557`) is pure, deterministic, and
  correctly wired to `polityChronicle` and `livingWorld.dispatches`. The
  `verdictActa()` authoring pattern (lines 171–199) is the right template for
  Junge-authored acts: one headline per outcome, ≤140 characters, fallback on
  missing names.
- **The city mood line** (`cityMoodLine`, `cityChronicle.ts`) reads `propagandaBelief`
  correctly and is visible in the 3D world HUD and Codex (`zertsetzung-and-
  propaganda.md:114–115`). Any Junge belief delta will immediately surface in the
  city's mood, so the propaganda feedback loop closes with no new UI.
- **The existing Zersetzung→Asylum pipeline** (`applyZersetzung` → psyche ≤ 0 →
  Asylum inmate, `propagandaEngine.ts:500–523`) is correct for individual
  decomposition. The Junge adds nuance (walking ghost as alternative endpoint) but
  does not break the existing path.

## Wave-2 task

### W2-PROPAGANDA-109-01 — Jungen→propaganda hooks: four rites feed the belief vector and Acta board

- **Goal:** Every Junge rite that produces a public-facing outcome writes a
  `polityChronicle` entry (readable on the Acta Diurna board) and calls
  `addPropagandaBelief()` so the city's trust/fear/resentment registers reflect the
  Junge's work. The four rites (Zersetzung demolition, torture, interrogation,
  splicing) each get one hook path, and the shadow seizure at darkness ≥ 85 writes
  its own act.

- **Files:** `src/game/propagandaEngine.ts` (add `jungenBeliefDelta()` and
  `jungenChronicleEntry()` helpers; reuse `addPropagandaBelief`),
  `src/game/actaDiurna.ts` (add `VERDICT_BELIEF_DELTAS`-style table for Junge
  outcomes), `src/game/types.ts` (`JungenChronicleEntry` type, `JungenBeliefDelta`
  type), `src/game/jungenZersetzung.ts` (call hooks on resolve), future
  `src/game/jungenOperations.ts` (call hooks from torture/interrogation/splicing
  paths), `src/game/propagandaEngine.test.ts` (new: Junge delta + chronicle
  entry correctness), `src/game/actaDiurna.test.ts` (new: Junge-authored acts
  appear on the board).

- **Acceptance criteria:**
  1. `addJungenBelief(campaign, delta)` calls `addPropagandaBelief()` with a
     Junge-authored delta and returns the updated campaign — zero code duplication
     with `spreadPropaganda`'s domestic branch.
  2. `writeJungenActa(campaign, outcome)` writes one `polityChronicle` entry per
     outcome kind: `broken_target`, `public_torture`, `rival_scheme_uncovered`,
     `splicing`, `shadow_seizure`. Each outcome carries an authored headline
     ≤140 characters naming the Junge, the victim, and the district when known.
  3. Belief deltas per outcome are fixed and deterministic: broken target
     `{fear:3, resentment:1}`, public torture `{fear:4, trust:-1, resentment:2}`,
     rival scheme uncovered `{fear:2, trust:1}` (the city is warned, not
     terrified), splicing `{fear:5, trust:-2, resentment:3}`, shadow seizure
     citizen `{fear:6, trust:-3, resentment:2}`, shadow seizure Psychiatrist
     `{fear:8, trust:-5, resentment:1}`.
  4. Humiliation thresholds (40, 70, 100) each fire one belief delta and one
     chronicle entry per target per threshold — idempotent (once per threshold,
     never repeated).
  5. Interrogation rival-scheme discovery writes a `livingWorld.dispatch` with
     `status: 'pending'`, non-empty `title` and `actorName`, cycle-stamped —
     appears as the Acta's `UNANSWERED` line immediately.
  6. `npm run lint` and `npm test` must pass. `propagandaEngine.test.ts` covers:
     all five belief deltas produce correct clamp-safe vectors; Junge chronicle
     entries appear in `polityChronicle` and are read by `actaDiurnaBoard`; shadow
     seizure entries vary by victim kind; humiliation thresholds are idempotent;
     interrogation dispatch appears in `newestPendingActaDispatch`.
  7. Smoke: `npm run smoke:verbs -- --only civic-quarter` must still pass (the
     Acta board still renders, the mood line still reads, no regression).

- **Out of scope:** Modifying the 3D Acta bronze-face geometry or its texture
  canvas. Adding Junge-authored Acta entries to the Codex panel (they appear
  through the existing `polityChronicle` path; no new Codex UI). District-level
  fear maps (the belief vector is city-wide — district granularity is a follow-up).
  Rival counter-Zersetzung (F3 from seat 14 — belongs to the Zersetzunger task).
  Sound or VFX for Acta postings. Veil mechanics for Junge acts (the Chancery veils
  Mädchen names only; extending it to Junge acts is a follow-up).

- **Runner-up / next:** `W2-PROPAGANDA-109-02` — District-level belief granularity:
  split `propagandaBelief` from a single city vector into per-district vectors
  (Forum, Nocturne, Palatium, Aetherium, Chancery, Marble Court) so a Junge
  torture in the Nocturne raises fear there, not uniformly. This is the natural
  follow-up when the Jungen are deployed in a district context (Wave 112).

## Confidence

**High** on the propaganda engine's readiness: `spreadPropaganda()`,
`DOMESTIC_PROPAGANDA_EFFECTS`, `addPropagandaBelief()`, the Acta board, and the
city mood line are all working, tested, and deterministic. The hooks exist — they
just need Junge-authored callers.

**High** on the gap: every Junge rite in `atlantis-jungen.md` lists gameplay verbs
and mechanical outcomes but none list an Acta entry or belief delta. The doc's
"Limits and unverified edges" section (lines 396–413) acknowledges the humiliation
gauge as "seeded as a flag" with the "full citizen-pacification pipeline" deferred
— but nowhere does it acknowledge that the propaganda machine itself needs
Jungen-specific hooks. This is a design-gap, not a code-gap, and it is fixable in
one task.

**Medium** on the torture-hook path: `applyTortureAct()` writes deterrence to a
foreign nation (`tortureEngine.ts:311–363`). Adding a domestic belief delta when a
Junge selects the `public` audience requires a conditional path inside or beside
the existing function — likely a wrapper `applyJungenTortureAct()` that calls
`applyTortureAct()` then `addPropagandaBelief()` when the Junge audience is
`public`. This is straightforward but needs care not to break the Torturer office's
own path (the Torturer is not a Junge and should not trigger Junge-specific belief
feeds).

**Unverified:** The `jungenZersetzung.ts`, `jungenEngine.ts`, and
`jungenOperations.ts` modules — they are design intent, not extant code. The
specific function signatures (`resolveJungenZersetzung(campaign, session)`) are
from `atlantis-jungen.md:198–201` and may shift during Wave 110 implementation. The
belief deltas proposed here are authored estimates — they should be playtested for
feel once the Junge is in the game. The 3D Acta bronze face is not re-etched in
this task (out of scope), so new chronicle entries appear on the dossier text board
but not on the 3D prop until the texture canvas is re-rendered. The
`livingWorld.dispatch` path for interrogation intel assumes the `dispatch` shape
from `actaDiurna.ts:413–445` — that path is tested and stable, but the Junge
interrogation code path that calls it does not yet exist.

---

Only file written is this report. No app/tests/git changes.
