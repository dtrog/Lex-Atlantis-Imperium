# 27 · Wave 16 — Office Practica: Playable Doctrinal Offices

> Make the five arena-relevant Doctrinal Offices **playable** as real practices:
> the player must hold the office (or the Imperium) to act, chooses a subject and
> a protocol, and produces lasting, thematic outcomes: experimental creatures
> ready for tournaments, psychological states that change arena performance, and
> judicial/funerary consequences. One practice per office per cycle.

## Types / state

- `PsychState = 'steady' | 'feral' | 'serene' | 'devout' | 'lucid'`.
- `Slave` gains optional `psychState?: PsychState`, `experimentalStrain?: string`;
  `AsylumInmate` gains optional `psychState?: PsychState`.
- `OfficePracticeId = 'eugenicist' | 'chemist' | 'psychiatrist' | 'executioner' | 'libitinarius'`.
- `OfficePracticesState { lastCycle?: Partial<Record<OfficePracticeId, number>> }`;
  `CampaignState.officePractices?: OfficePracticesState`. Add a save normalizer
  (unknown ids dropped, cycles finite non-negative ints) in `saveSystem.ts`.

## New engine — `src/game/officePractices.ts`

Exports:
```ts
OFFICE_PRACTICE_IDS
officePracticeView(campaign, officeId): OfficePracticeView
performOfficePractice(campaign, officeId, protocolId, subjectId): { state, ok, message }
normalizeOfficePractices(value): OfficePracticesState
applySubjectPsychologyToEncounter(combat, campaign, subjectId?): CombatState
PSYCH_STATE_LABELS / psychState effects
```

`OfficePracticeView`: `{ id, name, latin, blurb, targetLabel, usedThisCycle, subjects: {id,name,detail}[], protocols: {id,name,description,effect,costDinarii,costEnergy,available,reason}[] }`.
`available` is false with a reason when the office is not held (see gate), already
practised this cycle, or the cost is not met; UI also disables when no subject.
**Office gate:** `campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'`.
(Callings remain available without holding the office; practica are the office's
own powers.) Once per office per cycle via `lastCycle[officeId] === cycle`.

### Practices / protocols

All numeric edits clamp to sane ranges and ignore non-finite inputs.

1. **Eugenicist** (*Magister Generis*) — target living slaves with `geneticTier < 3`.
   Cost 40 DA + 10 energy. Outcome sets `geneticTier += 1` (cap 3), sets
   `experimentalStrain` to the strain name, health min 1:
   - `legion` — **Legion Strain**: `might +3`, `resilience +3`, `health −10`.
   - `venator` — **Venator Strain**: `agility +4`, `cunning +2`, `health −8`.
   - `oracle` — **Oracle Strain**: `intellect +4`, `charisma +2`, `health −6`.
   Stats cap 12. The subject becomes an experimental creature; tier 2+ is
   tournament-ready for Ludi Monstrorum and any living slave can fight Slave Games.
2. **Chemist** (*Magister Chemiae*) — target living slaves. Cost 20 energy.
   Sets `experimentalStrain` and `psychState`:
   - `fury` — **Fury Tincture**: `feral`, `might +2`, `health −6` (min 1).
   - `serenity` — **Serenity Draught**: `serene`, `resilience +2`, `health +8` (cap 100).
   - `clarity` — **Clarity Tonic**: `lucid`, `intellect +2`.
3. **Psychiatrist** (*Medicus Mentis*) — target non-enslaved asylum inmates.
   Cost 10 DA.
   - `catharsis` — **Catharsis**: `psyche +20` (cap 100), `criminalRecord −10` (min 0), state `serene`.
   - `aversion` — **Aversion Therapy**: `psyche −15` (min 0), state `feral`.
   - `conditioning` — **Conditioning**: `psyche −5` (min 0), state `devout`.
4. **Executioner** (*Carnifex Imperii*) — target any prisoner; the chosen prisoner is
   **executed and removed** from the roster. Cost 0.
   - `public_example` — **Public Example**: `dominance +4` (cap 100), `imperialSuspicion −3` (min 0), `alignment.tyranny +1`.
   - `rooster_farce` — **Rooster Farce**: `dinarii +25`, `dominance +1`, `ethicalScore −2`, `alignment.tyranny +1`.
   - `quiet_mercy` — **Quiet Mercy**: `ethicalScore +4`, `imperialSuspicion +1`.
5. **Libitinarius** (*Undertaker of the Marble*) — target any remains; **consumed** (removed). Cost 0.
   - `pyre` — **Pyre**: `ethicalScore +3`, `dominance +1`.
   - `grave` — **Grave**: `ethicalScore +2`, `imperatorArenaFavor +2` (clamp −100..200).
   - `study` — **Anatomical Study**: `energyStockpile +20` (no upper clamp — never destroys existing stock), `ethicalScore −2`, `alignment.shadow +1`.

### Psychology in the arena

`applySubjectPsychologyToEncounter(combat, campaign, subjectId?)`:
- subject id = explicit arg or `combat.spectatorBout?.fighter.id`; find state on a
  slave or asylum inmate (invalid/steady → unchanged).
- Modify only the matching player unit(s), identified by ids
  `ally_bout_<id>`, `slave_<id>`, `ally_<id>`, `pet_<id>`; living units only.
- Effects (finite/sanitised): `feral` → attack + round(attack × 0.15);
  `serene` → shield +8; `devout` → maxHp + round(maxHp × 0.10) and hp rises by
  the same; `lucid` → attack + round(attack × 0.05), shield +3.
- Returns a new combat/units array only if changed; never mutates input.
- App calls it on the encounter after `createCombatEncounter` and before
  `applyArenaCallingBoon` in both `launchSpectatorBout` and
  `launchOwnFighterBout` (so psych states apply to normal arena cards and calling
  spectacles, and stack with rank boons).

## UI — `OfficePracticesPanel.tsx`

- New panel mounted full-width in Polity Arena after `ArenaCallingsPanel`:
  `data-testid="office-practices"`, title **Doctrinal Office Practica**, subtitle
  about holding the office and one practice per cycle. Five cards
  (`data-office-practice="<id>"`): name, latin, blurb, target selector
  (`data-testid="office-practice-subject-<id>"`, aria-label
  `<Name> practice subject`, when >1 subject; detail option labels), and three
  protocol buttons (`data-testid="office-practice-<office>-<protocol>"`) with
  name, cost, effect text; disabled when `!available` or no subject; an office
  not held shows the gate reason; cycle lock reason; no subject hint.
- Local selected-subject state per office with valid-or-first fallback.
  `onPerformOfficePractice(officeId, protocolId, subjectId)` calls App, which
  runs `performOfficePractice`, sets campaign and shows the message as toast.
- `PolityView` props `onPerformOfficePractice`; App handler.
- Source tests + engine tests; docs/parity; browser proof (E2E) for at least one
  Eugenicist practice producing a tier-2+ experimental slave with boosted stats
  and strain, and one Psychiatrist practice changing psyche + psychState with
  the arena effect verified in an actual show/autosave. Use `currentOfficeId`
  seeded appropriately (or 'imperator' where valid) to prove the gate.

## Docs / verification

Owner doc `docs/office-practica.md`; cross-link arena/gameplay guides/DOCUMENTATION;
parity rows/checks for costs, protocol outcomes, gate/cycle lock, subject lists,
psych states and arena helper, UI testids, App wiring. `npm run lint`, full
`npm test`, `npm run build`; final LA-* regression; independent review.
