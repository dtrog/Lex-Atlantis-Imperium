# Wave 87 — Storyteller + Lore Review

Seat 05 · Storyteller + Lore · read-only review of the shared dirty tree (HEAD `ba28d8e`, 74 changed paths at read time). Scope: narrative, lore, environmental storytelling only. Composition (06), audio (09) and onboarding (02) are out of scope. No test, build, lint or E2E command was run by this seat.

## Verdict

**PASS WITH CONDITIONS — the story is coherent; the city rarely tells it.**

Yes, the city tells a coherent neo-Roman cyberpunk story. Its constitutional fiction is unusually disciplined: one legislating Curia, a Trial of Spirit that is an actual in-world ritual, a census and a *damnatio memoriae* whose Witness Chain is real state, voiced district keepers, and an eclipse that already hangs in the 3D sky. The worldview is specific and consistent; the only canon contradiction found is one landmark menu label (F-03).

The gap is delivery, not doctrine. The live city story — temper, war footing, chronicle, dispatches — is computed (`src/game/cityChronicle.ts:21,41`), but the walkable world never changes with it: mood is a single HUD span (`src/components/ImperiumWorld3DView.tsx:8769`), war footing lives inside a palace holo description the player must select first (`:1157,1159`), and no dispatch text reaches the view at all. The player can be told "The city mutters against the throne" while looking at exactly the same street as in peacetime (F-01, F-05). The most distinctive lore object, the Lacuna wall, likewise shows only how many plaques were chiselled, never a name (F-02).

**The beat.** Make the Forum publish an *Acta Diurna* — a walkable bronze notice board whose crier reads the city's live mood, war footing, newest chronicle headline and newest pending dispatch. It is small and bounded, uses state the game already has, and turns a line of HTML into a place that changes with the player's city. That is W2-LORE-01 below.

### Story coherence at a glance

| Story layer | In-world carrier today | Reading |
| --- | --- | --- |
| Cosmos — the Aether Eclipse | eclipse scene group `ImperiumWorld3DView.tsx:2254–2287`; five-beat cold open (`aetherOverture.ts`) | strong image, no in-world voice |
| Constitution — Curia, 22 offices, 7 roles | office GLBs, civic posts, Codex (`docs/civic-life-and-quarter.md:35`) | strong; F-03 menu label is the one flaw |
| Rite — Trial of Spirit | Gate, Examinator entity `:901–912`, speech bubble, Regula Octava duel | the best beat in the game |
| Archive — census and Witness Chain | Chancery, 12 plaques, material swap `:4928–4932` | incomplete — no name on the wall (F-02) |
| Faith — Aetherium | Aetherium and Flamen, five-row board | strong |
| Militia — Mädchen yard | yard, Vanguard, Drillmaster Vibia Ferox | strong |
| Death — the Marble | Libitinarius board, shrouded biers | partial — names in dossier only |
| Spectacle — arena | CombatArena3D show and Ludus; Roll of Honour / Wall of Names are 2D (`PolityView.tsx:6832,6981`) | strong in arena, ledger is 2D |
| Politics — living-world dispatches | none in 3D; 2D `WorldDispatchInbox` only | missing (F-05) |
| City temper — mood / war footing | HUD span `:8769`; palace holo text | missing as a place (F-01) |

**Coherence ruling:** the layers agree on one thesis — the Imperium rules by archive and spectacle, and each district is a different office of that rule. No fact contradicts another across the Codex; the one contradiction is the "AI Senate" menu label.

Severity legend used in the Findings table: P0 = the story contradicts itself (none found); P1 = the 3D surface fails the game's story promise; P2 = canon or immersion polish.

## Evidence inspected

Docs (read-only):

- [CLAUDE.md](../../../CLAUDE.md) — civic design frame, commands, architecture.
- [README.md](../README.md), [LEARNINGS.md](../LEARNINGS.md) (last ~80 lines), [REPORT_TEMPLATE.md](../REPORT_TEMPLATE.md).
- [civic-life-and-quarter.md](../../civic-life-and-quarter.md) — screen flow, chronicle cap, district codex entries, Chancery/Aetherium/Mädchen provenance.
- [civic-art-direction.md](../../civic-art-direction.md), [lore-doctrine-and-culture.md](../../lore-doctrine-and-culture.md) (:57–80, :183), [aether-eclipse-overture.md](../../aether-eclipse-overture.md), [atlantis-aether-eclipse.md](../../atlantis-aether-eclipse.md), [living-atmosphere.md](../../living-atmosphere.md), [living-world-dispatches.md](../../living-world-dispatches.md), [madchen-first-blood-to-knife.md](../../madchen-first-blood-to-knife.md).

Source (targeted reads, not whole-file claims unless line-free):

- `src/game/cityChronicle.ts:1–78` (full); `cityChronicle.test.ts` (7 tests, incl. PK-07).
- `src/game/chanceryStory.ts`, `chanceryStory.test.ts:89–113`; `aetherSanctuaryStory.ts` + test; `marbleStory.ts`; `damnatioEngine.ts:140–330`; `aetherOverture.ts`.
- `src/game/types.ts`: `WorldDispatchBase` 1675–1790, `PolityChronicleEntry` 2327–2340, `DamnatioRecord` 3201–3230.
- `src/components/ImperiumWorld3DView.tsx` (9669 lines): cameras 435–478; entities 873–1410; eclipse 2254–2287; chancery 4659–4928, 7806–7817, 9129–9154; HUD 8769–8834.
- `src/components/PolityView.tsx:1301,7335–7440,6981,6832`; `src/components/CodexView.tsx:10,1087`; `src/App.tsx:2485,4913`.
- `tests/e2e/city-story-truth.mjs:28,42,179,199`; `tests/e2e/run-e2e.mjs:46–83`.

- `tests/e2e/city-story-truth.mjs` — seeds 3 hostile powers; asserts the palace dossier `Hostile War: 3` and the names, rival legation copy, the 44-pickable regex `(\d+) Interactive 3D Characters & Landmarks Active` (`:42`) plus `pickableCount` (`:179,199`), and a clean console (`:201`).
- `chanceryStory.ts` constants — 12 Lacuna plaques, 22 seats, line cap 6, `CHANCERY_QUOTES`; `cityChronicle.ts` — 7-case test file incl. PK-07.
- `ImperiumWorld3DView.tsx` constants — the 44 pickables asserted by the E2E are its live entity count; `Math.random` count 0 (the world is deterministic apart from animation).

Read-only checks I actually ran (greps/git only — no test command):

- `grep -n -i dispatch src/components/ImperiumWorld3DView.tsx` → 0 matches; `grep -n -i chronicle` there → only the import at `:97`.
- `grep -rn 'AI Senate' src` → 1 match (`ImperiumWorld3DView.tsx:441`).
- `grep -rn 'targetName' src` → the only in-world-visible name is `PolityView.tsx:7419` in the Witness Chain list.
- `grep -n 'cityMoodLine\|cityWarFooting\|rivalLegationLine' src/components/ImperiumWorld3DView.tsx` → `:97,881,1157,1159,1365,8769`.
- `grep -n "3D figure\|3D portrait\|2D plate" src/components/ImperiumWorld3DView.tsx` → `:922,924` (only occurrence group in the view).
- `git log --oneline -12` → HEAD `ba28d8e`; `git status --porcelain | wc -l` → 74 changed paths.
- `grep -rn 'civic assembl' src --include=*.tsx` → 0 matches, so the lore's allowed "civic assemblies" relic wording never reaches the UI.

Coverage limit: the 9669-line world view was read by targeted ranges, not line-by-line; the cited ranges plus greps are the basis for every claim. Codex, Polity and App screens were read only where they carry the city's narrative copy.

## Findings

| ID | Sev | Evidence (file:line or exact copy) | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| F-01 | P1 | `cityChronicle.ts:21,41` is imported at `ImperiumWorld3DView.tsx:97` (and once more by `CodexView.tsx:10`) and rendered only as text: the mood span at `:8769` (`world3d-city-mood`) and the palace holo `description`/`statsLine` at `:1157,1159`. No 3D object reads `cityWarFooting` or `cityMoodLine`; `grep -i dispatch` in the view has 0 matches. | Seed 3 hostile powers (as `tests/e2e/city-story-truth.mjs` does) and stand outside the palace: sky, crowd, gates and façades are identical to peace. The city's temper and war are one line of HTML; the only 3D consequence needs selecting the palace holo. The "city chronicle" never becomes a place. | W2-LORE-01: a Forum *Acta Diurna* reading the same pure functions, plus a crier line; keep the HUD. |
| F-02 | P2 | `types.ts:3201–3230` keeps `targetName`/`targetTitle`; `chanceryStory.ts:141–201` (`ChanceryLacunaView`) exposes counts, `witnessHash` and statuses only; `ImperiumWorld3DView.tsx:4928–4932,7806–7817` only swaps plaque materials; a struck name is readable only at `PolityView.tsx:7419`; in-world line is `Lacuna wall — … chiselled, … blank` (`chanceryStory.ts:312–318`). | After a Damnatio an exposed record turns 1 of 12 plaques cyan; the wall shows no name, title or seal. `docs/lore-doctrine-and-culture.md:74` says "the Witness Chain keeps what the archive erases — the name, the erased entry ids and a deterministic seal", but the street shows only arithmetic. | Runner-up task below: expose `exposed` record names in `chanceryLacuna`; print the newest name + seal on the witness strip and in the dossier. Never show `exposed:false` (sealed/shielded) names. |
| F-03 | P2 | `ImperiumWorld3DView.tsx:441` — landmark label `'Councils & AI Senate'`. Canon at `docs/lore-doctrine-and-culture.md:60`: "One body legislates: the **Curia** … not a second chamber." This is the only "AI Senate" string in `src`. | One click from the fast-travel menu contradicts a rule the rest of the lore keeps. A player who reads the Codex is told a body exists that the constitution says was abolished. | Rename to `'Curia & Councils'`; grep gate: no `AI Senate` in `src`. |
| F-04 | P2 | `ImperiumWorld3DView.tsx:922` — `"The 3D figure is modelled from the citizen-hero plate; his coat has seen more winters than most offices."`; `:924` — `'Civic Quarter neighbour · 3D portrait from the 2D plate'`; the entity at `:918–927` has no `actionLabel`/`actionTarget`. | The one fixed neighbour of the Forum opens a dossier that talks about asset production ("3D figure", "2D plate") and cannot be spoken to. Small, but it is the first thing read in the "Houses & Citizens" category. | Rewrite in-world; give him one spoken action sourced from `cityMoodLine(campaign)` — he can be the Acta's reader (W2-LORE-01). |
| F-05 | P2 | `types.ts:1675–1790` — `WorldDispatchBase` / `LivingWorldState` (10 kinds: `tribute_demand`, `arena_challenge`, `npc_petition`, …); only reached through the 2D `WorldDispatchInbox` (`src/App.tsx:4913`, nav `:2485`); `grep -i dispatch` in `ImperiumWorld3DView.tsx` → 0 matches. | The world "initiates" dispatches every cycle, yet nobody in the walkable city mentions one. The primary surface is blind to the system whose premise is that the world speaks first; the inbox is a drawer, not a place. | Include the newest pending dispatch `title` / `actorName` as the Acta's third line (no new engine, no link needed). Shared with W2-LORE-01. |

### What is already strong (keep; do not regress)

- **A constitution the game actually runs on.** 22 doctrinal offices fold into 7 civic roles, 3 authored duties each, 42 choices (`docs/civic-life-and-quarter.md:35`; `docs/lore-doctrine-and-culture.md:60`). The lore's claim that the Republic's Senate/magistracies were abolished is reflected in the code; the label in F-03 is the exception.
- **The Trial of Spirit is a ritual, not a menu.** Four authored inquiries are answered in the Gate of Initiation's in-world speech bubble, followed by the Regula Octava duel; the role and its duties follow. The civic-age contract describes this end to end (`docs/civic-life-and-quarter.md:35`).
- **The Witness Chain is state, not set-dressing.** `applyDamnatio` erases real chronicle entries and records the name, erased ids, deterministic `witnessHash`, a four-cycle delay and a State-Control shield (`damnatioEngine.ts:140–330`). It is one of the most Roman, most playable pieces of lore in the game.
- **District voices exist and are specific.** `CHANCERY_QUOTES` ("The dead may advise the living. They may never rule them." / "The Imperium does not forget — it refiles."), the Libitinarius, the Flamen Aetheris and Markus all have authored lines; the Chancery, Aetherium and Mädchen yard codex entries were built from Storyteller briefs.
- **The world does write first.** Ten dispatch kinds with responses, consequences and chains (`types.ts:1675–1790`; `docs/living-world-dispatches.md`) — the stories exist, they just don't reach the street.
- **The myth is in the sky.** The blood-red annular eclipse is a real scene group at `ImperiumWorld3DView.tsx:2254–2287`, and the Aether Eclipse cold open carries "Night falls a second time." into the world.

### Canon checks that passed (not findings)

- "Senate docket" is expressly kept as the name of the Curia's agenda — not a second chamber (`docs/lore-doctrine-and-culture.md:60`). Only the "Councils & AI Senate" label misstates it.
- "Civic assemblies" is likewise a permitted relic term for the ceremonial recitation (`:60`); no UI string uses it, so it confuses no one.
- The post-classical inheritances (*Ultima ratio regum*, *Chirotheca Rubra*, *Ars Spirituum Discernendi*) are dated honestly in the doctrine (`:64`); the setting does not pretend they are classical.
- The Aetherium's "the coil answers no prayer it cannot power" line and its faith/dominance board sit consistently inside the cyberpunk–Roman fusion rather than beside it.
- The one production-language copy leak is the Veteran Citizen pair (`:922,924`); the grep for "3D figure / 3D portrait / 2D plate" in the view returns only those two lines.
- The Trial's four inquiries, the seven roles and the 22 offices do not contradict the lore's "abolished Republic" constitution; the game consistently treats the old offices as doctrine, not restoration.

## Wave-2 task

### W2-LORE-01 — The Acta Diurna: the Forum publishes the living city

**Goal.** Make the Forum *say the city it is in*. Add a walkable bronze *Acta Diurna* notice board in the Forum, and let the Veteran Citizen (`entity_veteran_citizen`, currently no spoken action) act as its reader. A pure `src/game/actaDiurna.ts` view model derives, from existing state only: (a) `cityMoodLine(campaign)`, (b) `cityWarFooting(campaign).line`, (c) the newest usable `polityChronicle` headline plus its cycle, and (d) the newest pending `livingWorld.dispatches` title and `actorName`; with authored fallback copy when any source is empty. No new state, no LLM, no new 2D panel or HUD chrome.

**Design guardrails.**

- The board speaks in the world's voice — a state-printed notice that reports official truth; it may omit, it may not contradict the Codex.
- Show only what state causes. If there is no chronicle, print the full `NO_HOSTILE_WAR_LINE` and a "no act is posted" line; never invent a war or an event.
- Dispatch line shows `title` + `actorName` only; never the `body`, a response or a hidden outcome.
- Derived, deterministic: no `Math.random`, no `Date.now`, no LLM; same campaign in → same copy out.
- One extra pickable only. Grep for the pickable count and update every assertion; the count constant is at `tests/e2e/city-story-truth.mjs:28`.
- Do not disturb the HUD or the existing `world3d-city-mood` span; the board is a place, not a dashboard.

**Why this beat leads.** It answers the seat question on the primary surface, it is ambient (repeats every cycle rather than fires once), it needs no new engine or state, it closes F-01 and F-05 at the same time, and it pairs with the crier so the city has a human voice that reacts to the player's reign.

**Files.**

- new `src/game/actaDiurna.ts` and `src/game/actaDiurna.test.ts`
- new `tests/e2e/acta-diurna.mjs`
- edit `src/components/ImperiumWorld3DView.tsx` — one new `WorldEntity` (label at the Forum, dossier with one `data-testid`, a category literal), the crier line on `entity_veteran_citizen`
- edit `tests/e2e/city-story-truth.mjs:28` — `EXPECTED_PICKABLES` 44 → 45
- edit `docs/civic-life-and-quarter.md` chronicle section (around `:314`) and the matching completeness row in `DOCUMENTATION.md` if it indexes world pickables

**Acceptance** (testable; do not tick without running):

1. `./node_modules/.bin/tsx --test src/game/actaDiurna.test.ts` passes, covering: war line equals `cityWarFooting(campaign).line`; mood equals `cityMoodLine(campaign)`; the newest (`polityChronicle[0]`) non-empty headline is used; a no-chronicle save returns fallback copy without `undefined`/`null`; a 300-char headline is clipped at a word boundary to ≤140 chars ending `…`; corrupt entries (`headline: null`) are skipped; newest pending dispatch title is used when present; identical campaigns give identical output.
2. `npm run lint` passes.
3. `npm test` passes, including the untouched `src/game/cityChronicle.test.ts` and `src/game/chanceryStory.test.ts`.
4. `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` (modelled on `tests/e2e/city-story-truth.mjs`) loads the 3-hostile-power seeded save and finds in the new dossier `Hostile War: 3`, the exact `cityMoodLine` text and a seeded chronicle headline; it also re-asserts 45 pickables and a clean console.
5. Geometry is proved, not eyeballed: a test mirrors `src/game/chanceryStory.test.ts:89–113` — sample the board slab against the walk mask (min margin ≥ 0.6 m) and assert clearance from the three civic posts, the Chancery and the Aetherium.
6. Manual repro for the lead: walk to the Forum after an arena result or a `tribute_demand`; the board text and the Veteran's line change without reload, while the HUD `world3d-city-mood` still shows the same words.

**Out of scope.**

- Any change to `cityChronicle.ts` semantics, `polityChronicle`, `livingWorld` or the save shape; no new campaign fields.
- A new 2D sidebar/tab/HUD tooltip, or AI-authored text (all copy authored).
- New art, GLB or audio (reuse the existing label/sprite path); onboarding (02) or composition (06) notes; War Table or arena changes; rewriting other districts' copy.
- Showing pending or shielded Damnatio names (the Acta never prints a shielded name).

**Runner-up — the Lacuna witness names (F-02).** Also excellent: add `exposed` DamnatioRecord names to `chanceryLacuna` and render the newest struck name, title and seal on the 3D witness strip (`ImperiumWorld3DView.tsx:4928–4932`) plus the dossier line; files `chanceryStory.ts` + test and the view. Chosen second because it fires only after one costly, rare sanction, whereas the Acta is a daily ambient beat and also closes F-01 and F-05. If the lead wants a single *image*, take this; if a repeated *place*, take the Acta.

## Confidence

**Confidence: medium.**

- High confidence in the code-reading claims: every `file:line` above was read by this seat or returned by a grep I ran.
- Medium because the brief forbade running tests/build/E2E: the 44-pickable constant, the lack of in-world dispatch text and the visual absence of the Lacuna names are read from source and test assertions, not a live screenshot or a passing run.
- `Unverified:` the actual on-screen readability/site of an Acta board in the Forum camera; W2 must prove placement with the walk-mask test in acceptance 5.
- `Unverified:` whether `EXPECTED_PICKABLES` 44 is asserted anywhere beyond `tests/e2e/city-story-truth.mjs` (grep says it is the only occurrence; not re-run).
- `Unverified:` current `npm test` / `npm run lint` status at HEAD; no such command was run for this report.
- `Unverified:` whether another Wave-87 report proposes an overlapping herald/Acta beat; the report directory was still being written during this read.

**What would change this verdict.** If an in-world reader for mood, war footing and dispatches lands elsewhere in Wave 87, F-01 and F-05 drop to notes. If another wave exposes Lacuna names (none seen at read), F-02 closes. New canon slips are most likely to enter through copy edits; re-run the `AI Senate` and production-language greps before shipping.

Only file written is this report. No app/tests/git changes.
