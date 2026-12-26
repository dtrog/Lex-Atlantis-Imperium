# Storyteller + Lore Review

**Seat** 05 — Storyteller + Lore · Wave 216 elicitation review · read-only at HEAD `5c90f73` (2026-12-26).
**Question:** *Does the city tell the story?*  
**Adopted and re-verified** (seat 05, `storyteller-lore`): every cited anchor, grep and both engine repro scripts were re-run against this working tree at the same HEAD.

## Verdict

**Conditional pass (C): the city tells its stories by name, not yet in the stone.**

Waves 207–215 did land one true story beat. A shadow seizure now ends in the Insane Asylum: the consort is consumed, the marriage severed, the husk committed under `Shadow-broken` with psyche 0 (`src/game/jungenEngine.ts:1237-1241`; asylum record `src/game/jungenEngine.ts:1193-1206`), and the after-cycle digest adds `— the Mirror has archived the bond.` (`src/game/jungenEngine.ts:1387`). For the first time §16.1 Speculum Mentis has a sentence in a player-facing ledger. The `Shadow-broken` flag itself is rendered on the Asylum card (`src/components/PolityView.tsx:3062`), closing Wave 206's S-04.

Two things undo the telling. The archive is not an archive: the same card offers Rehabilitate (once per cycle) and, at psyche 100 and steady, Discharge (`src/components/PolityView.tsx:3071-3096`); after four cares a seized consort is re-created as `Civis Atlantis (Discharged)`, affinity 20, `Acquaintance` (`src/game/benevolenceEngine.ts:317-351`). And the digest note is unconditional: a stranger seizure with affinity 10 gets the same 'archived the bond' line although no bond was severed (repro below).

Carried, not closed: Wave 206's W2-LORE-206-01 (Elara Vance portrait + voice + audience seat + Commissio plate) was never actioned — waves 207–215 were all shadow-custody and Zersetzung-cap work — and `src/components/ImperiumWorld3DView.tsx:6833` still reads 'The Concilium Umbrae keeps no hall in the city yet.' The Vol. 16–18 canon that task leans on is still unreadable in-game: `server.ts:980-990` serves only the 16 flattened `doctrine/*.md`, and `src/game/optimizedCodex.ts:212-315` holds 8 volume entries with no Vol. 16–18.

**Grade: C / conditional pass.** The story is written in the ledger, not yet in the city's people, rooms and surfaces.

**One-line answer.** Since 207 the seizure has a sentence (`… the Mirror has archived the bond.`), but the ward lets the archived walk back out, the sentence names a bond a stranger never had, and the office the doctrine calls the eye of the Imperium is still only a name (`src/game/departments.ts:43-44`). What would lift this from C to B: W2-LORE-216-01 plus the still-open W2-LORE-206-01.

## Evidence inspected

- Wave docs read: `docs/gamedev-team/wave-206/05-storyteller-lore.md` (144 lines), `wave-206/00-synthesis.md` (67), `wave-215/00-synthesis.md` (33), `docs/gamedev-team/REPORT_TEMPLATE.md`, README rows 206–215, LEARNINGS tail 1250–1373, and the `lex-gamedev-team` skill.
- `git rev-parse HEAD` → `5c90f730aeb5cfaa68e80d2c32d59b7930fe696b`; `docs/gamedev-team/wave-216/` was absent before this report.
- `grep -rnE 'Elara|Vance|Speculatrix' src/game src/components` → matches only `src/game/departments.ts:43-44`, `src/game/expandedDoctrineLore.ts:132`, `src/game/strategyEngine.ts:1380`, `src/game/artworkCatalog.ts:936`, `src/game/suspicionEscalation.test.ts:198`. No mention in `voiceEngine.ts`, `characterPortraits.ts`, `audienceEngine.ts` or `ImperiumWorld3DView.tsx`.
- `grep -nE 'commissio' src/components/ImperiumWorld3DView.tsx` → 0 lines; the same for `speculator` and `state security`. `src/components/ImperiumWorld3DView.tsx:6833` → 'The Concilium Umbrae keeps no hall in the city yet'.
- `grep -n 'doctrine-prompt' server.ts src` → only `src/components/CouncilView.tsx:1528,1532` (labels). `ls doctrine/*.md | wc -l` → 16; `ls doctrine/theory-codex/` → `doctrine-prompt.json`, `doctrine-prompt.md`, `Atlantis_AI_Governance_Framework.txt`.
- `grep -rn 'OPTIMIZED_CODEX_VOLUMES' src` → `src/game/optimizedCodex.ts:212` plus two tests (`overhaulAcceptance.test.ts:50`, `doctrineFidelity.test.ts:21`); no component imports it. `grep -rn 'De Speculo Aeterno' src` → `expandedDoctrineLore.ts:110` (object), `:412`, `culturaeEngine.ts:144`, `imperialDictates.ts:235` — none in a codex volume list. `grep -rn 'EXPANDED_VOLUMEN_LORE' src` → `expandedDoctrineLore.ts:89` plus `doctrineFidelity.test.ts:12` only.
- `grep -rn 'Shadow-broken' src` → only the four asylumRecord calls in `src/game/jungenEngine.ts:1240,1245,1252,1261`. No gate reads it: `grep -n 'disorder' src/game/benevolenceEngine.ts` shows it is only ever overwritten to null.
- `grep -rnE 'Resonance' src` → only doctrine prose (`src/game/expandedDoctrineLore.ts:114,414`), no engine wiring for the Trial of Resonance.
- Read at the cited lines: `src/game/jungenEngine.ts:1175-1390`, `src/game/benevolenceEngine.ts:135-371`, `src/components/PolityView.tsx:3058-3106`, `src/components/ImperiumWorld3DView.tsx:1060-1075` and `:6833`, `src/game/optimizedCodex.ts:212-316`, `server.ts:962-1002`, `src/components/DocsBrowserView.tsx:27-88`, `src/game/expandedDoctrineLore.ts:89-135`, `src/game/departments.ts:38-45`.
- Not run by this seat: `npm test`, `npm run lint`, any browser/E2E. Wave gate for this file only: `node scripts/gamedev-wave.mjs --wave 216 --no-unit --json` → 0 issues and 0 warnings for `05-storyteller-lore.md`. Re-run at adoption: both `/tmp/wave216_*_repro.ts` scripts exit 0 with the output quoted below. Wave 215 synthesis reports 318/318 tests, tsc 0, fleet 118/102 — quoted, not re-executed.

### Quoted lines (exact)

```text
src/game/departments.ts:43-44
  headCharacter: 'Magistra Elara Vance',
  headTitle: 'Prima Speculatrix (First Watcher)',
src/components/ImperiumWorld3DView.tsx:6833-6834
  // The Concilium Umbrae keeps no hall in the city yet; its first visible
  // agent holds a shadow post on the shore lane at the east flank of the
src/game/jungenEngine.ts:1387
  notes.push(`${entry.headline} — the Mirror has archived the bond.`);
src/game/benevolenceEngine.ts:322,342-344
  officeTitle: 'Civis Atlantis (Discharged)',
  affinity: 20,
  bondStatus: 'Acquaintance',
src/components/PolityView.tsx:3091
  title="Steady and whole: discharge this patient back to their household."
src/components/ImperiumWorld3DView.tsx:1065
  name: 'Insane Asylum · Speculum Mentis',
```

### Waves 207–215 — what actually closed

- **207 — Mirror archive.** `commitSeizureVictim` (`src/game/jungenEngine.ts:1222-1262`): consort path calls `consumeSentient` and commits an asylum record (`:1237-1241`); other citizens are removed with remains (`:1243-1245`); heir (`:1247-1253`) and guard (`:1259-1261`) paths get the same `Shadow-broken` record.
- **208 — digest note.** `jungenSeizureDigestNotes` (`src/game/jungenEngine.ts:1380-1390`) is consumed by `buildCycleDigest` (`src/components/CycleLedgerDigest.tsx:135`).
- **209–210 — browser proofs.** `tests/e2e/jungen-seizure-bond-break-proof.mjs` (consort) and `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs` (affinity 10, 'no marriage severed').
- **211–215 — Zersetzung cap only.** `zersetzungAttemptsThisCycle` reads the shared `zersetzungRecords` (symmetric cap), then symmetric-cap, reopen, reclose and office-closed-by-junge proofs. None is a lore deliverable.
- No wave in 207–215 touched Elara, the Commissio, the Sanctum Umbrale, the codex or the docs browser: the `Elara` grep reproduces the Wave 206 result exactly.

### Wave 206 carry check (current tree)

| 206 item | Wave-216 state | Evidence |
| :--- | :--- | :--- |
| S-01 — Elara only a name | still only a name | `src/game/departments.ts:43-44`; zero hits in the 3D view |
| S-02 — no Commissio plate | still none | `grep -nE 'commissio' src/components/ImperiumWorld3DView.tsx` → 0 lines |
| S-03 — `speculatrix_shade` GLB is an arena cast | unchanged | `src/components/world3d/livingCast.ts:77` |
| S-04 — `Shadow-broken` not surfaced | **fixed** | `src/components/PolityView.tsx:3062` renders `inmate.disorder` |
| W2-LORE-206-01 — face and chamber | **not landed** | `src/components/ImperiumWorld3DView.tsx:6833`; no portrait, voice or seat |
| W2-LORE-206-03 — Trial of Resonance | **not landed** | only the doctrine prose `src/game/expandedDoctrineLore.ts:114,414` |
| W2-HARNESS-206-03 — serve canon JSON | **not landed** | `server.ts:980-990` serves 16 `doctrine/*.md` only |

### Repro transcripts (executed, exit 0)

Both scripts were written to `/tmp` and import the live engines; no repository file was touched. Run: `./node_modules/.bin/tsx /tmp/wave216_seizure_repro.ts` (seed: consort Aurelia-VII, affinity 90, `Sworn Partner`; one heir Octavius Vex at darkness 85; then `advanceGlobalCycle`).

```text
post-seizure: cycle 2 spouseAgentId null agents 0 asylum 1
inmate [{"id":"inmate_2_agent_aurelia","name":"Aurelia-VII","disorder":"Shadow-broken","psyche":0,"originKind":"citizen","originId":"agent_aurelia"}]
digest notes ["The shadow took him: Octavius Vex breaks Aurelia-VII — the Mirror has archived the bond."]
rehab 1 true … -> psyche 30 disorder Shadow-broken state steady
rehab 2 true … -> psyche 60 disorder Shadow-broken state steady
rehab 3 true … -> psyche 90 disorder Shadow-broken state steady
rehab 4 true … -> psyche 100 disorder Shadow-broken state steady
discharge ok true Aurelia-VII was discharged from the Insane Asylum — steady and whole, returned to civic life.
post-discharge agents [ { id: 'agent_aurelia', name: 'Aurelia-VII', affinity: 20, bond: 'Acquaintance',
  title: 'Civis Atlantis (Discharged)', activity: 'Returned from the Insane Asylum, restored to civic life.' } ]
post-discharge spouseAgentId null asylum 0
```

`/tmp/wave216_stranger_repro.ts` is the same seed with affinity 10 `Acquaintance` and no spouse; its digest `notes` line is identical (same `— the Mirror has archived the bond.`), with `spouseAgentId null` and `asylum 1`. The four rehabs were run on successive cycles by bumping `state.cycle` (the `lastCareCycle` gate blocks a second care in one cycle); the care path itself is engine code.

## What is strong (keep)

- The seizure now has a body: `commitSeizureVictim` routes a consort through `consumeSentient` and every citizen through an Asylum record with `disorder: 'Shadow-broken'`, psyche 0 (`src/game/jungenEngine.ts:1222-1262`). The violence is no longer a dimensionless affinity drop.
- The after-cycle digest names the victim (Wave 208) and the Asylum card displays the disorder (`src/components/PolityView.tsx:3062`) — Wave 206 S-04 is closed.
- The care loop itself (rehabilitate, discharge, torture, experiment) is complete and readable; what is missing here is one guard, not a redesign.
- The raw material for the next lore beat exists: `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 88,692 bytes) and the §16–18 summaries at `src/game/expandedDoctrineLore.ts:108-133`.

## Findings

| ID | Severity | Evidence (file:line or command output) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| S-01 | P1 | `src/game/departments.ts:43-44` is still Elara Vance's only definition; `grep -nE 'commissio' src/components/ImperiumWorld3DView.tsx` → 0; `src/components/ImperiumWorld3DView.tsx:6833` still says the Concilium Umbrae keeps no hall; no hit in `voiceEngine.ts`, `characterPortraits.ts`, `audienceEngine.ts`. | The Vol. 18 office that claims 'a monopoly on Imperial truth' is a Council Directory line (`src/components/CouncilView.tsx:1795`) — no face, voice, audience seat or district plate. Wave 206 W2-LORE-206-01 is untouched by 207–215. | Do W2-LORE-206-01 as scoped (portrait, voice speaker, audience authority, Commissio plate and Sanctum Umbrale) or record an accepted deferral in the synthesis. |
| S-02 | P1 | `src/game/benevolenceEngine.ts:317-351` rebuilds a discharged seizure victim (`officeTitle 'Civis Atlantis (Discharged)'`, affinity 20, `Acquaintance`); `src/components/PolityView.tsx:3071-3096` offers Rehabilitate and Discharge; no `Shadow-broken` check exists anywhere outside `src/game/jungenEngine.ts:1240,1245,1252,1261`. | Repro (executed, exit 0): after a consort seizure (spouse null, agents 0, asylum 1) four `rehabilitateInmate` calls reach psyche 100 at steady, then `dischargeInmate` returns `ok true` and `autonomousAgents` regains `agent_aurelia` at affinity 20. The 'Mirror archive' is reversible by the ordinary care ladder; `Shadow-broken` is a label, not a gate. | Add a seizure-archive marker and exclude those inmates from Rehabilitate, Discharge, Enslave, Torture and Experiment; render them in a read-only 'Mirror Archived' ward; add a test that no asylum action returns a seizure victim to the roll. |
| S-03 | P2 | `src/game/jungenEngine.ts:1387` appends ` — the Mirror has archived the bond.` to any headline starting `The shadow took him:`; the affinity-10 stranger repro yields the same note with `spouseAgentId null`. | A stranger with no bond is told a bond was archived; this contradicts the Wave 210 Livia Silva proof's own 'no marriage severed'. The chronicle body (`src/game/jungenEngine.ts:1352-1356`) never names the Mirror or the Asylum, so the digest is the only tell — and it is false. | Gate the note on an actual severed bond (spouse or dynasty link), use neutral wording otherwise; add a stranger-case assertion to `src/game/jungenDigest208.test.ts`. |
| S-04 | P2 | `server.ts:976-990` serves DOCUMENTATION.md, README.md and 16 `doctrine/*.md` via `/api/docs`; the 19-volumen `doctrine/theory-codex/doctrine-prompt.json` is never included. `src/game/optimizedCodex.ts:212-315` has 8 entries and no Vol. 16–18, and `OPTIMIZED_CODEX_VOLUMES` has no component consumer. | A player cannot read §16 Speculum Mentis, §17 or §18 (the Commissio and Elara) in-game: the docs browser shows the flattened `doctrine/*.md`, not the canon. Wave 206's canon-serving item is still not landed. | Add Vol. 16–18 to the in-game codex list (the summaries at `src/game/expandedDoctrineLore.ts:108-133` already exist) and serve the canon JSON from `/api/docs` under its own id. |
| S-05 | P2 | `src/components/ImperiumWorld3DView.tsx:1065` names the landmark 'Insane Asylum · Speculum Mentis'; `:1069-1070` describes 'the brass Speculum Mentis'; `:3977` reads 'Speculum Mentis · Panopticon Ward'. Doctrine: `src/game/expandedDoctrineLore.ts:114` and `src/game/culturaeEngine.ts:146-152` place the Speculum Mentis in the Sanctum Umbrale as the Imperator's living archive. | The one §16.1 object the 3D city displays is the psychiatric hospital's ward mirror, inverting the doctrine's read-only archive into a ward ornament. | Rename the ward prop (e.g. 'Speculum Medici') or add text distinguishing the medicus' mirror from the archived Imperator mind; reserve 'Speculum Mentis' for the Sanctum Umbrale. |
| S-06 | P2 | `src/game/jungenEngine.ts:1352-1356` (headline, body) and `:1359-1360` (notice) end at 'broke the mind of … without your leave … Anyone is fair game.' and never say Asylum or Mirror. | After a seizure the chronicle the player reads says only that the victim was broken; the sole mention of the Mirror for a consort is the one-line digest note, and for a stranger it is wrong (S-03). | Add one sentence to the chronicle body and notice: the Mirror has archived the bond (consort) or the remains lie in the Asylum under Shadow-broken. |

Reading the severities: S-01 is P1 because the story's most senior human authority has no face, voice, seat or place after a dedicated Wave 206 task; S-02 is P1 because an ordinary action destroys the one new story beat of 207–215. S-03 to S-06 are P2 — real but recoverable wording/coverage defects.

## Wave-2 task

### W2-LORE-216-01 — Seal the Mirror: the archived stay archived, and only a bond is called a bond

- **Goal:** make the Wave 207/208 Mirror story true at the table: a citizen broken by a shadow seizure and committed under `Shadow-broken` can never be rehabilitated, discharged, enslaved, tortured or experimented back into civic life; and the cycle digest says 'the Mirror has archived the bond' only when a bond actually existed.
- **Files:** `src/game/benevolenceEngine.ts` (`rehabilitateInmate` 135-181, `dischargeInmate` 197-371); `src/components/PolityView.tsx` (asylum card 3058-3106); `src/game/jungenEngine.ts` (`jungenSeizureDigestNotes` 1380-1390; seizure chronicle 1352-1356); new `src/game/jungenMirror216.test.ts` (plus the assertion in `src/game/jungenDigest208.test.ts`); `src/game/types.ts` only if a field is needed.
- **Acceptance:**
  1. A `Shadow-broken` inmate renders no Rehabilitate, Discharge, Enslave, Torture or Experiment control on the Asylum card; calling the engine functions directly is a refusal or a no-op.
  2. A consort seizure still produces the note ending `— the Mirror has archived the bond.`; the affinity-10 stranger seizure does not contain the word 'bond'.
  3. `./node_modules/.bin/tsx --test src/game/jungenMirror216.test.ts` passes; `npm test` (318+ cases) fails 0; `npm run lint` exits 0.
- **Out of scope:** no new portrait, voice, audience seat or 3D district (still W2-LORE-206-01); no change to seizure probability, darkness thresholds, the Zersetzung cap or the 207–215 archive tests beyond the wording assertion; no doctrine or canon edits.
- **Runner-up:** W2-LORE-206-01 (still open) — give Elara Vance a portrait, a voice seat, an audience authority and a Commissio plate in `src/components/ImperiumWorld3DView.tsx`; ten waves of shadow work have not delivered it.

### The question, answered in three beats

- **What the city now says:** a consort broken by a shadow is 'archived', and the digest line names the Mirror (`src/game/jungenEngine.ts:1387`).
- **What the city still cannot say:** what Elara looks like or sounds like, where the Commissio meets, where the Sanctum Umbrale stands.
- **What the city now says wrongly:** that a stranger had a bond; and that the archived can be 'discharged — steady and whole' after four Rehabilitate clicks.
- **So:** the answer is 'partly — one sentence deep'. The next storytelling investment is a gate on the sentence the shadow already writes, not a new system.

### Open questions (not findings)

- Is `Shadow-broken` meant to be curable at all? The doctrine calls the Mirror's archive eternal (`src/game/expandedDoctrineLore.ts:114`); if care is meant to work, the digest must stop saying 'archived'.
- Is the ward's `Speculum Mentis` prop an intentional 'medicus' mirror' or a copy accident? No comment settles it (`src/components/ImperiumWorld3DView.tsx:1065-1070`).
- Is the codex's omission of Vol. 16–18 deliberate scope discipline or drift? Nothing in `src/game/optimizedCodex.ts:212-315` says.

### Notes for the synthesis

- W2-LORE-216-01 touches `benevolenceEngine.ts`, `PolityView.tsx` and `jungenEngine.ts` — check write-scope overlap with the seat that owns the Asylum care loop before accepting it.
- W2-LORE-206-01 is still proposed, unaccepted and unbuilt after two waves; carry it or record a deferral, do not drop it silently.
- S-04 and S-05 can fold into whichever seat owns codex reachability and district text.
- If Wave 217 takes W2-LORE-216-01, the executed repro above is the acceptance harness; the engine half needs no browser.

## Confidence

- **High** for S-01, S-04, S-05, S-06: direct greps and line reads at HEAD `5c90f73`.
- **High** for S-02 and S-03: both reproduced by executed scripts reading the live engines (exit 0), outputs quoted above.
- **Medium** for S-04's coverage claim: it rests on the reachable lists I found (`OPTIMIZED_CODEX_VOLUMES`, `/api/docs`); I did not exhaustively enumerate every string rendered by the client.
- **Unverified:** I did not run `npm test`, `npm run lint` or any browser/E2E; the wave gate was run for this file only, with `--no-unit` (0 issues, 0 warnings). Wave 215's synthesis claims 318/318 pass, tsc 0, fleet 118/102, taken as reported. I did not inspect the Asylum card in a browser; the gates at `src/components/PolityView.tsx:3083-3096` are read, not clicked. The four-care repro bumps `state.cycle` between cares (the `lastCareCycle` gate blocks a second care in one cycle) rather than advancing four real cycles; the care path itself is engine code.

Only file written is this report; no app/tests/git changes.
