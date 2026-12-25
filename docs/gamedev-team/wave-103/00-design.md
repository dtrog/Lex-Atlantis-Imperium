# Wave 103 — Mädchen: Assassin & Mercenary Legend (design spec)

**Decision:** build all six expansions, phased. Executions live in **both** the covert ladder and a public spectacle bout. Keeper failure is **tiered** (citizen → authority figure → sibling). Tone keeps the house's satirical in-world voice (no glorification; consequences visible; doctrina/Acta register).

This file is the frozen spec the implementation lanes and the verifier read. Implementation lanes write only their own report; the parity manifest is lead-only; save-compat is mandatory (new fields are optional and normalized, old saves stay valid); docs are gameplay (update the matching guides).

## Existing baseline (do not regress)

- `madchenEngine.ts` — enrolment (girls, grit ≥14), 4 flat cycles → +1 combatLevel (cap 6), graduation = 4 drills + all 4 bloods → Elite (+30 DA, +5 glory, +8 combat).
- `madchenOperations.ts` — bloodlust 0–100 (tiers cold/hungry/thirsting/ravenous/berserk), heat 0–100, 3 ops (sabotage→bombing→assassination) vs **foreign Regulators only**; heat lock 80; decay 8/cycle.
- `madchenBloodRites.ts` — 4 rites: First Blood = kill male Unterkind; then cumulative slay/humiliate/bloodlust (30/45/60).
- `warProfessionEngine.ts` — mercenary (90 DA)/gladiator (70 DA) professions; graduated Mädchen +30 DA/+5 glory; no legend ladder.
- `asylumWard.ts` — read-only ward board; `officePractices.ts` holds psyche/condition (`stateOf`, `psychStateLabel`).
- `arenaFoes.ts` — stock non-champion names: Starved Arena Wolf, Ravenous Dire Wolf, Starved Cockerel, Battle-Fed Rooster, Rival Captive, Mädchen Cadet, Chimeric Arena Horror.

## E1 — Elaborate training (Lane A)

Replace the flat 4-cycle drill with a **discipline tree**. New file `src/game/madchenTraining.ts`.

- Disciplines: `gladius` (blade), `silence` (stealth), `venom` (poison), `beastmastery` (beasts). Each has level 0–4.
- `stepMadchenTraining` now advances the **chosen** discipline (one per cycle) instead of a generic `trainingCycles` counter; keep the legacy `trainingCycles` field for save-compat but stop driving graduation from it.
- `MADCHEN_TRAINING_CYCLES` stays 4 → graduation requires **one discipline at level 4** + all 4 bloods (replaces "4 generic drills").
- Discipline boons (apply to her arena/op stats): gladius +1 combatLevel per 2 levels; silence +0.01 op chance per level; venom unlocks a poisoning op outcome (see E2); beastmastery unlocks beast-opponent request tier (see E4) and +10% beast-bout damage.
- Enrolment seed: `disciplines: { gladius: 0, silence: 0, venom: 0, beastmastery: 0 }`.

**Acceptance:** `npm run lint` 0; focused `madchenTraining.test.ts` (new, ≥8 cases) + `madchenEngine.test.ts` exit 0; a probe graduates her only when one discipline = 4 and all bloods are done, and never on the legacy counter alone.

## E2 — Extra missions + "hell" escalation (Lane B)

Extend `MADCHEN_OPERATIONS` beyond the 3-rung ladder and add an escalation/manhunt engine. New file `src/game/madchenHell.ts`.

- New op kinds (appended, all foreign-nation targets): `kidnapping` (cost 70, chance 0.58, blood 20, −8 stability, +6 infiltration), `arson` (cost 80, chance 0.55, blood 22, −12 stability, −6 garrison), `garrison_turn` (cost 120, chance 0.48, blood 30, −15 garrison, +10 infiltration), `spectacle_execution` (cost 140, chance 0.45, blood 45, −20 stability, +18 notoriety).
- **Hell/escalation:** add `madchenNotoriety` (0–100). Each successful op adds notoriety (sabotage +4, bombing +8, assassination +18, kidnapping +8, arson +10, garrison_turn +12, spectacle_execution +18). Every cycle with notoriety > 0, `stepMadchenHell` rolls a reprisal: at notoriety ≥25 a **fine** (−DA scaled), ≥50 a **raid** (−stability, +heat), ≥75 a **manhunt** (a named sibling is hunted: heat +20, dynasty fear). Notoriety decays 5/cycle. Reprisals are idempotent and never kill a sibling outright (deeds/dynasty fear only).
- Keep heat lock at 80 for the original three ops; new ops share the heat lock.

**Acceptance:** `npm run lint` 0; `madchenOperations.test.ts` extended (≥6 new cases) + new `madchenHell.test.ts` (≥6 cases) exit 0; probes show each new op's stat deltas and each reprisal tier firing exactly once per cycle.

## E3 — Execute bastard children & the spouse (Lane C, both covert + spectacle)

- **Covert:** a new domestic op kind `familicide` (cost 200, chance 0.40, blood 50) whose target is a domestic person instead of a nation. Gate: Mädchen is **Berserk** (bloodlust ≥95) AND her keeper is **failing** (see E6). Target resolution: `bastard` children (from `familyRelationships.ts` bastards) or the spouse (`dynasty.spouseAgentId`/`spouseName`). On success the target is removed/marked dead, +25 notoriety, +20 heat, −20 ethics, −10 dynasty standing; record a deed + an Acta headline. Refuses the Imperium and any non-bastard legitimate heir (only bastards + spouse are fair game).
- **Spectacle:** a `spectacleBout` variant in `spectacleInterventions.ts` where she publicly executes the chosen family target on the sand (a `createCombatEncounter` special-case like the existing Unterkind bout). Same gate; feeds a blood-rite + notoriety; produces an Acta "public execution" headline.

**Acceptance:** `npm run lint` 0; `madchenOperations.test.ts` + `familyRelationship.test.ts` + `spectacleInterventions.test.ts` extended; a probe proves (a) the gate refuses at bloodlust <95 or keeper ok, (b) a legitimate heir is refused, (c) a bastard or the spouse is removed on success, (d) the spectacle bout resolves to a public-execution outcome.

## E4 — Arena opponent-request (Lane D)

A "Demand opponent" action for an enrolled Mädchen. New file `src/game/madchenArenaRequest.ts`.

- Opponent classes (unlock tiers): **captives** (Rival Captive, Mädchen Cadet) at first blood; **beasts** (wolves, cockerels) at bloodlust ≥30 or beastmastery ≥1; **pets** (house pets/familiars) at bloodlust ≥50; **named rivals** (arenaFoes champions) at bloodlust ≥75 or legend rank ≥2 (see E5); **anything** (mixed pool incl. Chimeric Arena Horror) at legend rank ≥3.
- `requestMadchenOpponent(campaign, heirId, class)` returns a resolved opponent (reusing `madchenFirstBloodOpponent` for the Unterkind and `arenaFoes` stock/champions otherwise), spends bloodlust (scaled by class), and sets up the next spectacle bout. Each class feeds blood-rite progress: slay/humiliate count as today; beast/pet slays also add glory.

**Acceptance:** `npm run lint` 0; new `madchenArenaRequest.test.ts` (≥8 cases) + `madchenBloodRites.test.ts` extended exit 0; a probe proves each tier unlocks exactly at its threshold and the request spends the right bloodlust.

## E5 — Assassin & mercenary legend (Lane A)

A rank ladder on top of `warProfessionEngine.ts` (and reused by `fighterProgression.ts` bynames).

- Legend ranks: `knife` (0 contracts) → `silent_knife` (≥5 ops or 5 contract wins) → `night_regulator` (≥15, or ≥3 assassinations) → `legend` (≥30, or ≥8 assassinations). Each rank grants: +pay multiplier (1.0/1.1/1.25/1.5), −heat-decay resistance, and the arena "request anything" unlock at rank ≥2 (see E4).
- `MADCHEN_LEGEND_RANKS` constant; `madchenLegendRank(campaign, heirId)` derives the rank; graduation no longer the terminal state — **Elite is the gate to the ladder, Legend is the ceiling.**

**Acceptance:** `npm run lint` 0; `warProfessionEngine.test.ts` extended (≥4 cases) + `fighterProgression.test.ts` extended; a probe proves the rank thresholds and the pay multiplier apply on contract settlement.

## E6 — Full-time psychiatrist / Keeper (Lane E)

New file `src/game/madchenKeeper.ts`, wired into the cycle step and the asylum board.

- A keeper is a staffed/funded assignment on an enrolled Mädchen: `keeper: { staffed: boolean; quality: 0–5; cycles: number }`. Staffing costs DA/cycle (quality-scaled); quality ≥3 is a "full-time psychiatrist".
- **Tiered outbursts** when she is Berserk (bloodlust ≥95) or notoriety ≥75 and the keeper is failing (not staffed, or quality < her `bloodlustTier` index, or underfunded): roll per cycle — **citizen** (a random citizen attacked: +suspicion, deed), **authority figure** (a random office-holder/Regulator harassed: +heat, −stability), **sibling** (a sibling assaulted: dynasty fear, −dynasty standing, possible sibling injury). Tiers escalate with bloodlust/notoriety.
- A staffed quality≥3 keeper **drains bloodlust** (e.g. −10/cycle) and prevents the outburst roll; it also appears in `asylumWardBoard` as the Mädchen's keeper line.

**Acceptance:** `npm run lint` 0; new `madchenKeeper.test.ts` (≥8 cases) + `asylumWard.test.ts` extended exit 0; a probe proves each tier fires only when the keeper fails, and a quality≥3 keeper suppresses the roll and drains bloodlust.

## Cross-cutting rules

- `src/game/types.ts` — add disjoint, optional, normalized fields only (each lane its own key: `madchen.disciplines`, `madchen.notoriety`, `madchen.legend`, `madchen.keeper`, `madchen.arenaRequests`). Save-normalizers must tolerate old saves (defaults, no crash).
- `scripts/test-parity-manifest.json` is **lead-only**; lanes never touch it.
- Docs are gameplay: update `docs/gameplay-complete-guide.md` + any per-system guide for each expansion; keep `DOCUMENTATION.md` completeness table current.
- Do not revert peer work (immersive cast GLBs/textures, arena audio).
- Report convention: each lane writes `docs/gamedev-team/wave-103/0N-<lane>.md` with frozen headings `# Wave 103 — <lane> report` / `## Verdict` / `## Evidence inspected` / `## Findings` / `## Wave-2 task` / `## Confidence` (read-only footer, no placeholder tokens).

## Lane map & sequencing

| Lane | Expansions | Files | Order |
|---|---|---|---|
| A · progression | E1 + E5 | madchenTraining.ts (new), madchenEngine.ts, warProfessionEngine.ts, fighterProgression.ts | 1 |
| B · ops & hell | E2 | madchenOperations.ts, madchenHell.ts (new) | 1 |
| C · family executions | E3 | madchenOperations.ts (domestic target only), familyRelationships.ts, spouseDynamics.ts, spectacleInterventions.ts | 2 (waits B's `madchenOperations.ts` layout) |
| D · opponent-request | E4 | madchenArenaRequest.ts (new), arenaCallings.ts, madchenBloodRites.ts | 2 (waits A's legend ranks) |
| E · keeper | E6 | madchenKeeper.ts (new), officePractices.ts, asylumWard.ts, strategyEngine.ts | 1 |

Lanes A, B, E run first (disjoint engine files). Lanes C, D run after A/B land (they read the new op ladder and legend ranks). `types.ts` and `CombatArena3D.tsx`/spectacle UI are lead-integrated after all lanes land to avoid concurrent-editor collisions.

## Verdict

Frozen design spec — the implementation lanes and the verifier are bound to it. The spec itself performs no code change.

## Wave-2 task

`W2-MADCHEN-OPPONENT-01 — Put the requested opponent on the sand` — wire `App.launchSpectatorBout` + `combatEngine.createCombatEncounter` to build captives/beasts/pets/named-rivals/"anything" from `requestMadchenOpponent`'s resolved opponent (category + name), add a "Demand opponent" card on the Mädchen panel, and a "Family execution (public)" CTA that calls `familyExecutionTargets` → `createMadchenFamilicideCombat` → `startArenaShow` with the `familicide` card face and gate reason. Files: `src/App.tsx`, `src/components/PolityView.tsx`/`MadchenOperationsPanel.tsx`, `src/game/combatEngine.ts`; pet removal and `arenaRivals` reputation stay out of scope.

## Confidence

High on the engine contracts (each expansion is specified with numbers, files and acceptance commands); medium on the deferred launcher surfaces, which are explicitly lead-owned and sequenced after the five engine lanes land.

