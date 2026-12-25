# Wave 115 — Synthesis: The Shadow Blueprint

## Verdict

**CONDITIONAL FAIL — the blueprint is sound, the engine primitives are strong, and the player loop it promises is not yet reachable, gated, saved or consequential.** All sixteen seats reviewed `doctrine/atlantis-jungen.md` against the shipped code and returned in `wave-115/01–16`. No seat reported a P0 crash; the weight is P1: the Wave-113 mission board has zero callers and is dropped by `normalizeJungenRecord`, graduation pays after four drills with no sealed mind rite, the Psychiatrist can be drained four times in one cycle and needs no hired medic, the gang of four has no writer, the seizure names a victim and changes nothing, and a landed strike lowers affinity only while the consort's response is inverted (grief `20 → 5`, mood `restless → content`). The city hears the Jungen only when the boy is out of control. Nobody should add new content before these gates are true.

### What holds (do not regress)
- **Engine primitives.** Darkness 0–100 with the 85 seizure threshold, the 16-mark intellect+cunning gate, d6+3 psychiatrist roll, 30 DA + 5 glory graduation purse, seed-deterministic rolls (`hashUnit`), immutable reducers, ledger-bound writes. Five Jungen suites green, `tsc --noEmit` clean (`01`, `08`, `11`).
- **The mission board engine.** `src/game/jungenMissionBoard.ts` (1,092 lines): five methods, four patron classes, twelve authored petitions, queue/outbid/resolve — a real contract, just unreachable (`12`).
- **The Wave-115 capability split.** Mädchen = assassinate + humiliate; Jungen = torture + Zersetzung (`SchoolStrikePanel.tsx` SCHOOL_METHODS). `11` confirms this is legitimate, not a regression.
- **The doctrine, the plates, the figure.** `doctrine/atlantis-jungen.md` needs no edit; the eleven Wave-111 plates are the house style at its best; the GLB and its dais are honest, tested stagecraft (`05`, `06`, `07`).
- **The in-game documentation** already serves the whole doctrine (`02`).

### What fails (Block A, in priority order)
1. **Save safety — `normalizeJungenRecord` drops `missionBoard`** (`src/game/saveSystem.ts:1466`, `:1557–1571`), so an answered petition re-arms on every reload for another full payout (`01` RT-01, `10` H-02, `11` F5, `12`).
2. **Mission board unreachable.** No component/App handler imports it; zero callers in `src/` (`02` F-01, `10` H-02, `11` F5, `12`, `16`).
3. **Graduation is a four-cycle timer, not four rites.** `jungenGraduationReady` reads only `trainingCycles >= 4` (`jungenEngine.ts:123–128`); `mindRites` is initialised `{}` and never written by any engine (`01` RT-03, `02` F-02, `04` F4, `08` F2, `11` F1–F2, `12`).
4. **The blade does not bite.** A landed `jungeStrike` changes the boy's darkness and the target's affinity; the target is never removed, broken, committed or killed (`jungeTargetOps.ts:331` always `removed:false`); the consort's grievance falls instead of rising; the seizure names a victim and leaves him untouched (`01` RT-05/06, `02` F-06, `03`, `05` ST-04, `08` F4, `11` F6/F9).
5. **Psychiatrist is free and uncapped per cycle.** `treatJungeDarkness` costs nothing, works with `familyPsychiatrist: null`, and lets all four sessions be spent in one cycle; the hired family psychiatrist cannot treat a Junge at all (`03`, `08` F1, `11` F8, `16`).
6. **Gang of four is an empty array with no writer and no UI** (`02` F-03, `05` ST-03, `08` F3, `11`).
7. **Onboarding/guide never says "Jungen"** (`02` F-04/F-05): `progressionGuide.ts` has zero hits, the lineage subtab exists only from stage `domus`, and the first son is always the second child.
8. **Belief lane is a rumour the city never hears** (`15`): belief vector is identical at darkness 0 and 80, a pet/beast strike moves city belief, no receipt names the belief delta, and `actaDiurna.ts` cannot carry a Jungen line; the target of a board `talk` is a generated name, not a real citizen.
9. **Two disconnected Zersetzung pipelines** (`14`): the office-gated `applyZersetzung` (11 techniques, psyche, Asylum) and `jungeStrike('zersetzung')` (flat 60 DA/55%, affinity −6) share no state; `applyZersetzung` has no per-target cycle cap (four clicks in one cycle take a citizen 100→0); `zersetzungRecords` is never rendered; the Speculator edge is copy only.
10. **Vice dosing tray has no component caller** (`13`): `doseJungeVice` books darkness immediately instead of "for the next rite" and nothing reads the dose ledger; the substance market is a one-way ratchet (Dust lab dominates Soma 3.9× at the floor; household dosing is a net buff).
11. **Economy is three ledgers that never meet** (`16`): graduate returns 7.5 DA/cycle vs 300 DA/cycle household upkeep; the paying engine (board) is unreachable; treatment and the die are free; heat is write-only; optimal play never doses and never talks.
12. **Eugenics half is not wired** (`04`): the Trait Standard never reaches the Concilium gate; an enrolled Junge can still be executed/enslaved by the Trait Standard panel; the Fourth Rite (`splicing`) has no writer; `hybridBreedSentient` is not office-gated while `experimentGenetics` is.
13. **Art direction not delivered on the live surfaces** (`06`, `07`): darkness meter is amber/coral instead of `#4a2c5e → #10121d`; the Shadow Palette is the Mädchen's lilac; the Zersetzung 3D overlay is holo-violet with no Junge; the thread glyph exists nowhere in `src/`; the GLB carries gold on 61 of 196 meshes and glowing thread/holo.
14. **No browser proof** (`10`): zero Jungen matches across `tests/e2e/`; the fleet manifest lists 71 while disk has 75; `wave:check` cannot see a browser gap.
15. **No sound** (`09`): the Jungen are silent — the seizure is deferred to the cycle advance and nothing marks it.

### Block B (P2, take only after Block A)
- Copy truthfulness: "four methods" Jungen summary, psychiatrist pronoun `he`, empty `detail` on Junge targets, die gate UI (Elite) vs engine (enrolment) (`01` RT-07/08/10, `02` F-07/08–11, `08` F9/F10).
- `firstDemolitionCycle` declared and never written (`11` F4).
- Psychiatrist has no once-per-cycle gate (`01` RT-04).
- A resolved leader keeps blocking the board queue (`01` RT-09).
- Forged save: `graduated:true, trainingCycles:0` normalises to graduated (`08` F8).
- `05` ST-02/06/07/08/09/10: static post text, no Acta wall entry, Zersetzung scene lives only in the doctrine, two Concilium Umbrae, archive-only iconography.
- `07` ART-115-01..07: re-material (gold→ink/violet), label colour `#B58AD9` is 24.8 RGB from banned holo violet, glyph on chest/dais, bevel/inlay, draw-call merge, shadow ledger prop, asylum march.
- `16`/`13`: heat settle, die latch, treatment fee, demand depth, price recovery, quality pricing, household dose cap.
- `09` W2-JUNGEN-AUDIO-115-01: 10 procedural recipes (`jungenAudio.ts`), 7 wired — supersedes the stale Wave-109 plan.

### Wave 116 — the implementation wave this synthesis authorises
Lead's ruling: **only Block A items 1–8, 9–13 (the parts that need no new content), and the harness proof form Wave 116**; the rest goes to the Wave-2 backlog in `docs/gamedev-team/wave-115/17-wave-2-backlog.md`. Lanes are disjoint by file:
- **Lane A — engine gates and consequence** (`jungenEngine.ts`, `jungeTargetOps.ts`, `jungenOperations.ts`, `saveSystem.ts`, `types.ts`, their unit tests, new `jungenCareer.test.ts`): missionBoard save round-trip; four sealed rites with writers (Zersetzung, interrogation, torture, splicing-gated-or-documented); graduation requires 4 drills + 4 rites; seizure victim committed to Asylum (husk); torture kills through existing `consumeSentient`/`recordRemains` ledgers, Zersetzung breaks to Asylum; consort grief rises; per-cycle gates (one treat, one roll, one strike per target per cycle); gang of four helpers; `firstDemolitionCycle` writer; forged-save repair; legacy `graduated:true` with no rites loads as legacy.
- **Lane B — reach the player** (`JungenOperationsPanel.tsx`, `SchoolStrikePanel.tsx`, `PolityView.tsx`, `App.tsx`, `progressionGuide.ts`, new `JungenMissionBoardPanel.tsx`): mission-board Panel (four petitions queue-ordered, method selects, outbid, reward line, lock reasons), App handlers, guide steps, copy corrections, palette copy.
- **Lane C — the shadow in the city** (new `src/game/jungenStory.ts` + test; `actaDiurna.ts` whisper line; `ImperiumWorld3DView.tsx` post blurb calls story module): darkness tier labels, dynamic Umbra dossier, Acta Diurna whisper naming the target, deterministic fallback.
- **Lane D — the thread** (new `src/game/jungenPalette.ts`, `src/components/ThreadGlyph.tsx`; palette-only edits in `JungenOperationsPanel.tsx`/`SchoolStrikePanel.tsx`/`Zersetzung3D.tsx`) — sequenced after Lane B for the shared component files, or restricted to tokens the Lead merges.
- **Lane E — harness proof** (new `tests/e2e/jungen-shadow-proof.mjs`; `tests/e2e/fleet-manifest.json`; `tests/e2e/README.md`) after A/B land.
- **Lead**: parity manifest refresh, lint, full `npm test`, build, `wave:check --wave 115` and `--wave 116 --implementation`, doc-pin drift repair left by the doctrine restoration, `docs/gamedev-team/README.md` + `LEARNINGS.md`.

## Wave-2 task

### W2-JUNGEN-REACH-116-01 — "The shadow reaches the player" (Lane A + Lane B above)
- **Goal:** the Jungen path is playable end to end on the shipped engine: eligible son told by the guide → enrol → drills → four sealed rites → Elite → open the mission board → resolve a petition with real cost and a real consequence → reload and the same board state and the same victim remain.
- **Files:** `src/game/jungenEngine.ts`, `src/game/jungeTargetOps.ts`, `src/game/jungenOperations.ts`, `src/game/saveSystem.ts`, `src/game/types.ts`, `src/components/JungenOperationsPanel.tsx`, `src/components/SchoolStrikePanel.tsx`, `src/components/PolityView.tsx`, `src/App.tsx`, `src/game/progressionGuide.ts`, new `src/components/JungenMissionBoardPanel.tsx`, and their unit tests.
- **Acceptance:** (1) `normalizeJungenRecord` round-trips a valid `missionBoard` and drops a malformed one; resolving the leader then normalising then `jungenMissionCanServe` returns `ok:false`; (2) graduation is false with 4 cycles and any rite unsealed, true with all four sealed, purse paid once; (3) second psychiatrist session in the same cycle refused; with `familyPsychiatrist: null` refused; a session in the next cycle succeeds; (4) a landed torture changes the victim through `consumeSentient`/`recordRemains`; a landed Zersetzung writes a trauma/asylum outcome; the 85 seizure appends to `asylumInmates` and the victim is marked; a hired psychiatrist victim is no longer `hired`; (5) the consort's grief rises on a landed torture (+15) and Zersetzung (+6); (6) second roll and second strike on the same target in the same cycle refused; (7) gang of four: recruitment helper writes ≤ 4 brothers, 5th refused; (8) guide shows the three Jungen steps for an eligible boy; (9) the Jungen panel renders four petitions for an Elite and only the queue leader enabled, one resolution succeeds and deducts the method cost; (10) the Jungen palette renders only Zersetzung and Torture; no "assassinate"/"humiliate" in its summary; (11) every target option shows a non-empty kind label; (12) `npm run lint` 0, focused suites green, full `npm test` 278/278.
- **Out of scope:** audio, GLB rebuild, new Zersetzung dialogue scene, vice market rebalancing, new doctrine text, Mädchen engines.

### W2-STORY-115-01 — "The Umbra's wake" (Lane C)
- **Goal:** the city tells the Jungen's story: live tier labels and post dossier reacting to the campaign; seizure leaves a husk in the Asylum ward; a landed strike reaches the Acta Diurna wall; fallback to today's four lines when no Jungen act exists.
- **Files:** new `src/game/jungenStory.ts` + `src/game/jungenStory.test.ts`; `src/game/actaDiurna.ts` + `actaDiurna.test.ts`; `src/components/ImperiumWorld3DView.tsx` (the `entity_jungen_umbra` dossier only); `src/game/jungenEngine.ts`/`jungeTargetOps.ts` only if Lane A leaves a seam.
- **Acceptance:** `jungenShadowTier` returns Shadowless 0 / Cunning 25 / Dark 50 / Umbrae 75 / Seized 85 verbatim; post blurb contains `Seized` and the broken mind's name after a seizure; `asylumWardBoard` count +1 after seizure; newest chronicle/Acta line names the target after a landed strike; failed roll adds no line; no literal description string left in the view; tests green.

### W2-UMBRA-THREAD-115-06 — "one shadow-violet thread" (Lane D)
- **Goal:** the three Junge surfaces and the world dais read in the doctrine palette and the thread glyph exists as one shared component.
- **Files:** new `src/game/jungenPalette.ts` + test, new `src/components/ThreadGlyph.tsx`, `JungenOperationsPanel.tsx`, `SchoolStrikePanel.tsx` (Jungen branch only), `Zersetzung3D.tsx`, `ImperiumWorld3DView.tsx` (label colour, glyph inlay — no geometry rewrite).
- **Acceptance:** forbidden palette list absent from Jungen branches (Mädchen strings byte-identical); tokens `#4a2c5e`, `#5c3a72`, `#22ccb8`, `#10121d`, `#1e1d26` present; meter gradient + 85% glyph marker + tier label; ThreadGlyph in 3 places; Zersetzung burst `0xb778d6` → `0x5c3a72`.

### W2-HARNESS-115-01 — Jungen shadow proof in E2E + fleet honesty
- **Goal:** one focused browser E2E proves the Junge path (roll → 85 → Advance Cycle seizure → strike → Save/Load) and the fleet manifest matches disk.
- **Files:** new `tests/e2e/jungen-shadow-proof.mjs`, `tests/e2e/fleet-manifest.json`, `tests/e2e/README.md`.
- **Acceptance:** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter="jungen-shadow-proof"` exit 0, no CDP errors, ≥10 state assertions, one screenshot; manifest disk count equals `counts.total`.

### Deferred (recorded, not in Wave 116)
- W2-EUG-115-01/02 splicing rite + Trait Standard Junge guard; W2-ZERSETZUNG-115-01 shared technique pipeline; W2-PROPAGANDIST-115-01 belief scaling + whisper; W2-CHEM-115-01/02 market depth + dosing trade; W2-ECON-115-01 fees/heat settle/die latch; W2-JUNGEN-AUDIO-115-01; W2-ART-01 GLB re-material; `07` runner-up shadow ledger prop / asylum march; `10` runner-up board E2E + `jungen-shadow-seizure` verb.

## Confidence
High for the diagnosis: every finding carries a `file:line` anchor and was re-measured by at least two seats. Medium for Wave 116 scope: the engine seams are clear and tested but the UI surface is large and has no browser proof until Lane E lands.
