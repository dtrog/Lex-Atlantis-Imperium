# 41 · Next Iteration Brief — Wave 39, from the shipped Wave 38 state

Recommendation only: this brief changes no source. Baseline read from the working tree on the evening of 2026-12-15: `npm test` **1765 / 1765 pass**; `tests/e2e/wave38-la-final-gpu.log` **LA-01…LA-41, 41 / 41 pass** on the GPU host (`swiftshader=false`, 172.8 s). Line numbers are from that snapshot; re-read files before editing (racing/office agents are live in the tree).

## a) Already shipped (Waves 1–38) — do not re-propose

1. **The show** — real-time auto-fought `gladiator_games` (`src/game/arenaShow.ts`); live crowd meter in `crowdMoodEngine.ts` (fervor / boredom / bloodlust → verdict band), one crowd demand per bout (`crowdDemand.ts`), graded verdicts in `spectacleGrade.ts` (purse ×1.00–×1.35), Imperator demands + circuit ranks, arena diplomacy, Champion's Court, Ludus Magni patron season.
2. **Gear** — `arenaGear.ts`: 14 arms / humiliation rigs (comical + humiliation tags, infamy), bought into `arenaArmory`, fitted per loadout key in `arenaWeaponLoadouts`; attack folded into units, spectacle / fervor / bloodlust seeds, 3D props `arena_gear_<id>`.
3. **Wounds & the Medicus** — `arenaWounds.ts`: `arenaWounds`, deterministic survivor rolls (`planArenaWounds`, 35 % victory / 55 % defeat, a victory always leaves ≥ 1 mark), 8 wounds with attack / max-HP penalties, auto-heal on `tickArenaWounds`, `treatArenaWounds` at 30 DA per wound; rail `data-wound`, worn props `arena_wound_<id>`.
4. **Careers & bynames** — `arenaHonour.ts`: `arenaCareers` (bouts / wins / best streak), 7 derived epithets `crowd_own · unbroken · veteran · shamed · jester · scarred · blooded`; rail `data-epithet` + `arena-fighter-epithet`; Armory Roll of Honour (top 5).
5. **Bynames with teeth (W35)** — `ARENA_EPITHET_BOONS`: only the current byname pays; folded into `getFighterCombatStats`, `gradeBout` and `createCrowd`; Armory prints `arena-boon-<fighterKey>`.
6. **Rivals' Dossier (W36)** — `arenaFoes.ts`: `arenaRivals` per `foe:<slug>` (win / loss / no-decision, streaks), 5 rival bynames + boons applied in `createCombatEncounter` on arena cards only; rail `arena-rival-epithet`.
7. **Training Yard (W37)** — `arenaTraining.ts`: active beast, existing consort, heirs, living slaves; `30 + 10 × (level − 1)` DA for `+40 XP` through `grantFighterXp`; one paid session per fighter per cycle in `arenaTraining`; `getFighterXpProgress` in `fighterProgression.ts`.
8. **Wall of Names (W38)** — `arenaFallen.ts`: `arenaFallen` newest-first, ≤ 24, snapshot at death (byname at death, W/B/streak, cycle); the wall lends `+1` opening fervor per name, capped `+5`, in `createCrowd`.
9. **Armory UI today** — `PolityView.tsx` 5260–5608: one column holding gear buttons + equip selects, *Currently fitted*, *Wounds & the Medicus*, *Roll of Honour*, *Rivals' Dossier*, *Training Yard*, *The Wall of Names*.
10. **Verified state + neighbours** — LA-01…LA-41 pass on the GPU host (LA-37 log line 38, LA-40 line 41; the “unverified” residuals in plans 38 §4 / 40 §4 are stale). Concurrent **racing-careers** (`raceEngine.ts`, parity row `arena-race-careers`, `RaceTrack3D.tsx`) and **office** waves (dockets, Chemist/Eugenicist outcome previews, `LA-41`) edit the same `PolityView.tsx`, `docParityRegistry.ts` and docs — do not touch them.

## b) Top 5 remaining gaps (ranked by impact × effort × risk)

**1. Fallen fighters still haunt the living ledgers (HIGH · LOW · LOW–MED).** A fall removes the fighter from the roster (`strategyEngine.ts:3357` for beasts; `consumeSentient`, `beastLabEngine.ts:151–157`, for slaves and the spouse/heir branches after), but nothing releases their arena state:
- `arenaWeaponLoadouts` is only read (`arenaGear.ts:184–190`, `saveSystem.ts:1027`), never pruned — *Currently fitted* (`PolityView.tsx:5348–5371`) keeps a chip for the dead fighter and falls back to the raw id as its “owner”.
- `activeArenaWounds` filters by cycle only (`arenaWounds.ts:152–158`); the wounds panel (`PolityView.tsx:5381–5429`) lists a dead fighter's wounds with a live `Medicus · N DA` button, and `treatArenaWounds` (`arenaWounds.ts:318–344`) will charge for them.
- Roll of Honour (`arenaHonour.ts:245–264` → `PolityView.tsx:5442–5463`) lists the dead beside the living with a recomputed byname and boon — a fallen champion still advertises “+3 spectacle, +6 fervor” as if it could enter the sand. `arenaTraining[deadKey]` also lingers in a slot of the 64-entry cap.

**2. No per-fighter view, and “the roster” is defined three times (HIGH · LOW–MED · LOW).** The Armory answers “how is Brutus doing?” across five widgets. Gear `equipOptions` (`PolityView.tsx:5266–5281`) offers the active beast, consort, heirs and **every** slave (no `health > 0` filter); `trainingCandidates` (`arenaTraining.ts:75–99`) offers the active beast, existing consort, heirs and **living** slaves only; the Roll of Honour shows only the top 5 careers (`arenaHonour.ts:29,245–264`). A fighter with a wound or a fitted rig but no bouts appears only in the wound / fitted panels; a trained fighter without a career never sits beside their level. No chip reads career + byname + gear + wound + level together.

**3. Gear has no way off a fighter, and a corrupt fitting can crash the Armory (MED–HIGH · LOW · LOW).** `arenaGear.ts:407–427` only fits: no strip/unequip, so a fighter stuck in a humiliating rig (and therefore in *the Shamed*) can only be freed by overwriting it with another owned weapon. `equipArenaWeapon` never checks the loadout key resolves to a living fighter. `arenaWeaponLoadouts` persists raw (`saveSystem.ts:1027`, `isRawRecord` only), while the chip renders `{gear?.name ?? weaponId}` (`PolityView.tsx:5369`): a corrupt non-string value (e.g. an object) reaches React as a child and throws.

**4. Save-compat: valid entries can be evicted and a paid session can repeat (MED · LOW · LOW).** Normalizers slice *before* validating, so corrupt leading entries push valid ones out: `arenaTraining.ts:59`, `arenaHonour.ts:109`, `arenaFoes.ts:121` (`arenaWounds.ts:124`, `arenaFallen.ts:30` slice raw rows at 64 / 48 too). `trainArenaFighter` writes the marker unbounded (`arenaTraining.ts:193`): past 64 keys the normalizer drops the fresh marker on reload, so the fighter can be trained twice in one cycle.

**5. Verification: Armory actions are rendered-and-read, rarely clicked (MED · MED · LOW).** LA-39 is the only test that clicks a paid arena action; LA-33 only asserts the Medicus button *renders* (`living-arena.e2e.mjs:11302–11310`) before launching the 3D show; no E2E clicks equip or treat. Tests needing `CombatArena3D` (LA-31, 33, 34, 35, 37, 38) are the SwiftShader-sensitive ones; the armory-only pattern of LA-39/LA-40 (seed autosave → load → Polity → Arena → click) passes in ~1.5–2.2 s and is the shape to copy.

*Considered, not ranked:* crowd readability (opening fervor is a silent sum of record + wall + gear + boons, `crowdMoodEngine.ts:115–150`) and the grade/boredom mismatch (`gradeBout`'s weighted score never reads boredom, `spectacleGrade.ts:171–189`, so “Bored” and “Good” can coexist). Real questions, but they move settled grade math and twenty-odd tests — not this wave.

*World-side candidates (captain's relay of `41-world-refresh.md`) — weighed, deferred:* **Court Ledger on the War Table** (selector over `ensureLivingWorld` / `nationRelationValue`, parity `war-table-pair-standing`) is the strongest non-arena candidate and closes a real doc drift (“visible at the War Table”, `docs/arena-breeding-gambling.md:523`, `docs/gameplay-complete-guide.md:422`), but it is a living-world / `WarTableView` change with its own E2E and does not touch the arena loop; it should follow as its own wave. `favor_called` dispatch kind and rival-faction leaders in the planners are larger (new dispatch kind / planner changes) and likewise out of this arena-scoped iteration. The refresh's two notes — the “graded only” diplomacy gate is vacuous because `App.tsx:605–616` grades every `gladiator_games` card, and `ENVOY_LETTER_TTL_CYCLES` / `ENVOY_LETTER_LAPSE_STANDING` (`arenaDiplomacy.ts:207–209`) are unused — are recorded as follow-ups, not fixed here.

## c) Recommended Wave 39 — **The Ludus Roll-Call** (one living roster, one line per fighter)

**Payoff.** (1) One roll-call panel at the top of the Arena Armory: a chip per living roster fighter with name, byname + boon (or “no byname yet”), fitted gear (or “bare”), active wounds with cycles left, `Lv N · XP/next XP`, `W/B`, and a “trained this cycle” marker — no more cross-referencing five panels. (2) The dead stop haunting the ledgers: a fresh fall releases the fighter's gear, wounds and training marker *after* the Wall snapshot; the Armory lists only living fighters in *Currently fitted* and *Wounds & the Medicus* (the Medicus can never charge for a corpse); the Roll of Honour marks fallen names `fallen`, prints the wall's snapshot byname and no live boon. Old saves with orphaned keys read clean with no migration. (3) **Strip a rig**: each living *Currently fitted* chip gains a `Strip` button (`arena-unequip-<fighterKey>`), and the equip dropdown lists only the living roster.

### Files and ownership
- **New:** `src/game/arenaLedger.ts`, `src/game/arenaLedger.test.ts`, `docs/plans/living-arena/42-wave39-ludus-roll-call.md`.
- **Changed (arena only):** `arenaGear.ts`, `arenaFallen.ts`, `arenaTraining.ts`, `arenaHonour.ts`, `arenaFoes.ts`, `arenaWounds.ts` (all under `src/game/`), `saveSystem.ts` (one line, 1027), `src/components/PolityView.tsx` (imports ~96–97, props ~282–285 / 457–460, Armory 5260–5608), `src/App.tsx` (handler beside `onEquipArenaWeapon`, ~3006–3013), `docParityRegistry.ts` (row after `arena-fallen-wall`, ~2489–2520), `docParityRegistry.test.ts` / `arenaDocParity.test.ts` if counts are asserted, `tests/e2e/living-arena.e2e.mjs` (append **LA-42** after LA-41), docs below.
- **Do not touch:** `CombatArena3D.tsx`, `arenaShow.ts`, `crowdMoodEngine.ts`, `spectacleGrade.ts`, `arenaDiplomacy.ts`, `arenaSeason.ts`, `raceEngine.ts`, `RaceTrack3D.tsx`, office panels/engines, `strategyEngine.ts`, `combatEngine.ts`, `types.ts`.

### Save fields + normalizers
- **No new save field.** The roll-call is derived from existing optional fields; no `CampaignState` shape change, no load-time migration.
- `arenaGear.ts` — new `normalizeArenaWeaponLoadouts(value: unknown): Record<string, ArenaWeaponId>`: plain object only; keep `<kind>:<id>` keys with `kind ∈ {beast, hybrid, spouse, child, slave, ally}` and non-empty `id`, whose value is a known `ArenaWeaponId` string; cap at **64 valid** entries; drop everything else. Wire at `saveSystem.ts:1027` in place of `isRawRecord(value) ? value : {}`.
- `normalizeArenaTraining` / `normalizeArenaCareers` / `normalizeArenaRivals` / `normalizeArenaWounds` / `normalizeArenaFallen`: validate first, then cap at the existing limits (`64 / 64 / 64 / 64 / 24`).
- `trainArenaFighter`: at 64 keys with a new key, evict the entry with the oldest cycle (tie: key order) before inserting, so the fresh marker always survives its own normalizer.

### Pure API (exact)
```ts
// src/game/arenaLedger.ts  (uses arenaTrainingOptions, arenaHonour, arenaWounds, arenaGear; no import cycles)
export interface ArenaLedgerEntry {
  fighterKey: string; kind: 'beast' | 'spouse' | 'child' | 'slave'; id: string; name: string;
  level: number; xp: number; nextLevelXp: number; trainedThisCycle: boolean;
  title: ArenaEpithetDef | null; boon: ArenaEpithetBoon;   // boon = zero when title is null
  weapon: ArenaWeaponDef | null; wounds: ArenaWound[];     // wounds: active only, save order
  career: ArenaCareer | null;                              // null when never fought
}
export function arenaLedger(campaign: CampaignState): ArenaLedgerEntry[];     // one per arenaTrainingOptions() fighter, that order
export function arenaLedgerEntry(campaign: CampaignState, fighterKey: string): ArenaLedgerEntry | null;
// src/game/arenaFallen.ts
export function arenaFallenKeySet(campaign: CampaignState): Set<string>;
export function pruneFallenFighterState(campaign: CampaignState, fighterKeys: Iterable<string>): CampaignState;
// src/game/arenaGear.ts
export function unequipArenaWeapon(campaign: CampaignState, loadoutKey: string): ArenaArmoryResult; // export ArenaArmoryResult (it is module-private today)
```
- `recordArenaFallen`: build `arenaFallen` as today (byname snapshot read **before** pruning), then prune the fresh keys. No-op paths (no `arenaFighters` report, no fresh fall) keep returning the same reference. Pruning removes `arenaWeaponLoadouts[key]` (plus the `hybrid:` twin for `beast:<id>`), `arenaTraining[key]`, and every `arenaWounds` row with that `fighterKey`; the career entry and the wall are kept.
- `unequipArenaWeapon`: `{state: campaign, ok: false, message}` when nothing is fitted to that key; otherwise a copy without the key. `equipArenaWeapon` / `buyArenaWeapon` unchanged.
- **Rules to lock:** the living roster is `arenaTrainingOptions(campaign)` (active beast, existing consort, heirs, living slaves) — the set the Training Yard already uses; a wall key is never in the ledger; a fallen Roll of Honour chip shows the wall's snapshot `byname` (not a recomputed title) and no `arena-boon-<key>` span.

### UI wiring and testids (`PolityView.tsx`, `App.tsx`)
- **New panel** `arena-roll-call` above the gear buttons, heading *The Ludus Roll-Call — every fighter, one line*; chips `arena-rollcall-<fighterKey>`: name, `· <byname>` italic if any, `· <boon label>` (`arenaEpithetBoonLabel`), `· <weapon name>` or `bare`, each active wound name, `· Lv N · XP/next XP`, `· W/B`, `· trained this cycle` when `trainedThisCycle`. Empty state: *The Ludus stands empty. Take a beast, a consort, an heir or a slave to the sand.*
- **Equip dropdown** (`5266–5291`): options from `arenaLedger(campaign)` (labels as today, `Beast: <name> — <weapon>`); no dead or non-roster fighter offered.
- ***Currently fitted*** (`5340–5379`): iterate living ledger entries with `weapon`; keep `arena-armory-fitted`, chip `arena-fitted-<fighterKey>` and the empty line; add `<button data-testid="arena-unequip-<fighterKey>">Strip</button>`; new prop `onUnequipArenaWeapon(loadoutKey)` → `App.tsx` handler calls `unequipArenaWeapon`, toasts, stores `res.state` (autosaved).
- ***Wounds & the Medicus*** (`5381–5429`): only living roster keys' wounds; testids unchanged (`arena-wound-…`, `arena-treat-…`).
- ***Roll of Honour*** (`5435–5470`): for a board career whose key is in `arenaFallenKeySet`, add `<span data-testid="arena-career-fallen-<fighterKey>">fallen</span>` (chip also reads `†`), render the wall snapshot byname if any, skip `arena-boon-<fighterKey>`; living chips unchanged (LA-35 still finds its boon span).
- Rivals' Dossier, Training Yard, Wall of Names panels unchanged.

### Tests
- **New `arenaLedger.test.ts`:** roster order = `arenaTrainingOptions` order; full entry (5W/6B career → `crowd_own` boon, `rubber_chicken`, `rib_wrap`, Lv 2 / 130 XP); no career → `career: null`, no byname, zero boon, `0W/0B`; dead slave / missing consort / fallen key absent; `arenaLedgerEntry` hit and null; pure (input campaign not mutated, two calls deep-equal).
- **`arenaFallen.test.ts` additions:** a fresh fall of a geared, wounded, trained fighter removes loadout (+ hybrid twin), training marker and wounds, while the wall snapshot keeps the pre-prune byname and W/B and the career stays; repeat settlement is a no-op; another fighter's gear/wound/marker survives; legacy returns the same reference.
- **Gear tests:** `normalizeArenaWeaponLoadouts` drops unknown ids, bad keys and non-string values, caps at 64 valid entries, corrupt leading entries never evict valid later ones; `unequipArenaWeapon` removes only that key and refuses an unfitted/unknown key with the same reference.
- **Normalizer round-trips:** training / careers / rivals / wounds / fallen keep 64 (24) valid entries past corrupt leading rows; `trainArenaFighter` at the 64-key cap keeps the new marker after `normalizeArenaTraining` (no second session that cycle).
- `npm run lint`; `npm test`; `npm run build`; registry tests.

### Docs and doc-parity rows
- New row `arena-ludus-roll-call` in `docParityRegistry.ts` directly after `arena-fallen-wall`: `doc: 'docs/arena-breeding-gambling.md'`, `owner: 'src/game/arenaLedger.ts'`; `includes`: `### The Ludus Roll-Call — one roster, one story (Wave 39)`, `` `arenaLedger(campaign)` ``, `` `arena-roll-call` ``, `` `arena-rollcall-<fighterKey>` ``, `` `arena-unequip-<fighterKey>` ``, `` `normalizeArenaWeaponLoadouts` ``, and the sentence that a fall releases the fighter's gear, wounds and training marker.
- Update `includes` only where the sentence changes: `arena-fallen-wall` (release rule), `arena-gear-worn-seen` (living-only *Currently fitted* + Strip), `arena-wounds-sand-remembers` (living only), `arena-roll-of-honour` (fallen marker, snapshot byname, no boon). Keep every existing included string still in the doc.
- `docs/arena-breeding-gambling.md` §III: new subsection after the Wall of Names (before the menagerie image) with the roll-call rules, release-on-fall, Strip and testids. `docs/gameplay-complete-guide.md` Wave 39 bullet; `docs/feature-overview-good-and-evil.md` row (*The Ludus Roll-Call — One Roster, One Line*); `DOCUMENTATION.md` Wave 39 entry + parity sentence; plan record 42.

### E2E plan (armory-only, no show launch, no SwiftShader)
- **New LA-42** (tier 1, `LA`, track `living_arena`, appended after LA-41) copies the LA-39/LA-40 shape: `resetAndBoot('?autostart=1')` → seed autosave → `loadAutosaveThroughSaveDialog` → Polity → `polity-subtab-arena` → assertions. No `arena-gladiator-games-btn` click, so no WebGL show mounts.
- **Fixture:** living active beast (Brutus) with `arenaCareers['beast:<id>']` = 2 W / 4 B / best streak 2, `arenaWeaponLoadouts['beast:<id>'] = 'gladius'`, one active `rib_wrap` wound, `combatXp 90`, `dinarii 500` — byname resolves to *the Scarred* (+1 attack, +2 spectacle, +2 fervor; wound outranks Blooded, no gear byname); plus a ghost fixture — key `slave:gone_daga` in `arenaWeaponLoadouts`, a `rib_wrap` wound, an `arenaTraining` marker and an `arenaCareers['slave:gone_daga']` entry (1 W / 3 B) for it, no such slave in the roster, and a matching `arenaFallen` entry (Daga, byname `the Shamed`).
- **Asserts:** `arena-roll-call` renders `arena-rollcall-beast:<id>` containing the byname *the Scarred*, its boon text (`+1 attack, +2 spectacle, +2 fervor`), *Arena Gladius*, *Cracked Ribs*, `Lv 1`, `90/100 XP`, `2W/4B`; no `arena-rollcall-slave:gone_daga`; the ghost is absent from `arena-armory-fitted` and `arena-wound-list` (no `arena-treat-slave:gone_daga-rib_wrap` button); Daga's Roll of Honour chip shows `fallen` and has no `arena-boon-slave:gone_daga`; the beast's `arena-boon-beast:<id>` remains. Then click `[data-testid="arena-unequip-beast:<id>"]`, wait for the autosave (`lex_atlantis_imperium_slots_v2` → `autosave.payload.campaign`) to drop `arenaWeaponLoadouts['beast:<id>']`, assert `arena-fitted-beast:<id>` is gone and the beast's Roll-Call gear reads `bare`; finish with `clearErrorsAndAssertClean('LA-42')`.
- **Commands:** `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-42"` (no `--swiftshader` on the Mac GPU host), then a quiet-host `--filter="LA-"` regression expecting **42 / 42**; save the JSON/log as `tests/e2e/wave39-*.json|log` and record it in plan 42.

### Non-goals
- No 3D, rail, show, camera or prop work; no change to `createCrowd`, `gradeBout`, purse / circuit / demand / season / diplomacy numbers, byname thresholds or boons, rival rules, training cost or XP, wound odds or healing, or the `applyArenaOutcomePost` order (wounds → careers → rivals → fallen → diplomacy → season).
- No new save field, no destructive load-time migration; existing LA tests stay green unmodified (their fixtures are living fighters).
- No widening of the roster to non-active pets, contracted professionals, the sovereign or the companion; no stat change for `ally:` keys.
- No tab/accordion reorganisation of the whole Armory or a new screen (a later pure-UI candidate).

### Overlap and unresolved risk
- **Concurrent racing / office waves** share `PolityView.tsx`, `docParityRegistry.ts`, the docs and `living-arena.e2e.mjs` (LA-41 is an office test in the LA file). Re-read each shared file right before editing; keep the new panel wholly inside the Arena Armory block; insert the parity row directly after `arena-fallen-wall`; append LA-42 at the end of the registration function; do not touch office/racing imports; check `git diff --stat` lists arena files only.
- **Risk 1 — normalizer tests that count output:** validate-then-cap changes only maps with corrupt leading entries; update normalizer tests deliberately, never the limits.
- **Risk 2 — key overlap:** a key is fallen when in `arenaFallenKeySet`; the ledger never lists a wall key. If an id is ever reused the wall wins on the board only — covered by a unit test.
- **Risk 3 — host load:** the full LA suite flakes under concurrent SwiftShader runs; run LA-42 armory-only without `--swiftshader` first, full `LA-` regression on a quiet host.

### Acceptance checklist
- [ ] `arenaLedger` / `arenaLedgerEntry` exist and match the API and rules above.
- [ ] A fresh fall releases gear (incl. hybrid twin), wounds and training marker after the wall snapshot; no-op paths return the same reference; other fighters untouched.
- [ ] Armory shows the Roll-Call panel with the specified chips and empty state; equip dropdown, *Currently fitted* and *Wounds & the Medicus* list living fighters only; `Strip` works and persists; Roll of Honour marks fallen names with the snapshot byname and no boon.
- [ ] `unequipArenaWeapon` and `normalizeArenaWeaponLoadouts` exist and are wired at `saveSystem.ts:1027`.
- [ ] Validate-then-cap normalizers and the capped training write hold; round-trip tests pass.
- [ ] `npm run lint` clean; `npm test` green with the new suites; `npm run build` green.
- [ ] New parity row + updated `includes`; docs (arena guide §III, gameplay guide, feature overview, `DOCUMENTATION.md`, plan 42) landed; registry tests green.
- [ ] LA-42 passes on the GPU host without `--swiftshader`; quiet-host `LA-` regression 42 / 42.
