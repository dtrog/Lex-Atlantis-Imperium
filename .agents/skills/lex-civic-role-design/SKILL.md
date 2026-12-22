---
name: lex-civic-role-design
description: 'Role-based civic gameplay design for Lex Atlantis: Imperium — the walkable 3D city experience, seven civic roles with distinct verb sets, duty decisions that move local trust/XP and light campaign effects, office-based progression; civic duties never add world maps, conquest or attacks — foreign campaigns belong to the stage-gated War Table at Magistrate+.'
whenToUse: 'Use when adding or revising civic roles, duty definitions, civic-quarter interactions, role progression, or the duty UI, save normalizer and tests in Lex Atlantis: Imperium.'
---

# Lex Civic Role Design

Read [CLAUDE.md](../../../CLAUDE.md) first for project commands, architecture and
save conventions; this skill only adds the civic-gameplay design rules and does
not repeat them.

## Hard design frame

- **The main experience is the walkable 3D city**, especially the civic quarter:
  plazas, neighbors, counters, doorways and the people met there. Civic gameplay
  happens by walking up to a place or person and choosing a civic act. It is not a
  world map, globe, province picker or strategic territory screen.
- **Civic duties stay local and non-conquest.** Never add conquest, invasion,
  world-map territory, foreign attack, siege or raid content **as a role verb,
  duty, card, dialogue option, event or renamed reskin**. The separate **War
  Table** — hidden below Magistrate and live again at **Magistrate+** — owns
  foreign `siege`/`assassination` campaigns; do not pull those into a civic duty
  or into the 3D quarter.
- **Foreign places in civic duties appear only as abstract culture, trade or
  lore** (letters, goods, stories, envoy correspondence, festival customs) —
  never as places a duty attacks, annexes or occupies. The envoy role is
  talk/trade/etiquette, not a military campaign. Campaign warfare is launched
  from the War Table by the sovereign, not granted by a role's duty choice.
- Local stakes come first: the neighborhood's trust, the role's standing/XP and
  small, bounded campaign effects. No new mandatory subsystem and no global
  "bigger war" escalation.

## Roles: seven voices, seven verb sets

Each role must have a **distinct verb set** and its own duty cards. Do not clone
another role's duty and rename the labels. Suggested vocabulary (pick from it,
keep each role recognisable):

| Role | Frame | Example distinct verbs |
| --- | --- | --- |
| Citizen | the everyday civic round | greet, attend, testify, petition, help |
| Vetting Agent | weighing claims and standing | inspect, question, corroborate, clear or hold |
| Legifer | drafting and proclaiming local law | draft, amend, cite, proclaim |
| Archivist | keeping the record straight | file, cross-check, certify, restore |
| Envoy | envoys, trade and etiquette | greet, negotiate, exchange, correspond |
| Warden | keeping the quarter's peace | inspect, mediate, escort, de-escalate |
| Steward | provisions, schedules and upkeep | apportion, schedule, repair, account |

- A duty belongs to exactly one role; its `verb` must come from that role's set
  and not be reused as another role's primary verb.
- Role determines which duty cards are shown and which choices are legal.
- Every duty offers 2–3 clearly worded choices. Each choice changes **local
  trust** and **role XP** (clamped), plus at most a **light campaign effect**
  (e.g. a small dinarii/ethical-score nudge or a flag). Show the consequence in
  the label/detail; no hidden gotchas.
- Success/failure should be deterministic from the chosen option (or, if a roll
  is unavoidable, seeded from role + duty id + cycle — never `Math.random()`).

## Progression

- **Progression by office maps to role.** Keep one engine-owned lookup (e.g.
  `civicRoleForOffice(officeId): CivicRoleId`) and use it everywhere; do not
  scatter `currentOfficeId === '...'` checks through components.
- The lookup should be exhaustive/total for the offices on the civic ladder, so
  adding an office without mapping it fails a test. Only map offices that
  genuinely fit (document the mapping table); unmapped/unknown offices must not
  crash and should yield no civic duties.
- Office rank/tenure unlocks duties; XP is the role-facing progression currency
  and should feed office advancement rather than become a second parallel ladder.
- Keep shipped role ids and labels stable unless the task explicitly renames them.

## Engine rules (`src/game/`)

- Pure, deterministic TypeScript in `src/game/` (e.g. `civicDutyEngine.ts`). **No
  React, JSX or DOM imports in engines.** Accept state and return a new state plus
  a result (`{ state, ok, message }` or similar); never mutate the input.
- Unit tests live beside it as `src/game/*.test.ts` with `node:test` (only that
  glob runs under `npm test`).
- **Once-per-cycle duty locks.** Record completion per duty, e.g.
  `lastDoneCycle` on each duty record or `campaign.civicDuties.done[dutyId] = cycle`.
  A repeat in the same cycle returns `ok: false`, the same state object and a
  message such as "Already performed this duty this cycle." Next cycle reopens
  it. One duty's lock must not lock another duty or another role.
- **Fail-safe choice validation.** Unknown duty, unknown choice, wrong role,
  missing prerequisite, non-finite/invalid numbers, cycle mismatch, corrupt record
  — return the state unchanged with a clear message. Never throw from a player
  action, never half-apply effects, clamp trust/XP changes. Validate array
  indices and prototype-ish keys.
- **Save compatibility.** Add only optional fields on `CampaignState` and default
  them in a normalizer used by the save loader (pattern:
  `normalizeXxx(value: unknown): Xxx | undefined` in `src/game/`). Legacy saves
  missing the field must be eligible for the first duty; malformed data must
  normalize to safe defaults without discarding any existing state. JSON
  export/import must round-trip. Never make the new field required.

## UI and accessibility

- Real `<button type="button">` controls, keyboard focusable, visible focus ring;
  no clickable `<div>`s.
- Accessible names via visible text or `aria-label`; toggles use `aria-pressed`,
  accordions `aria-expanded` + `aria-controls`. Disabled controls keep an
  accessible reason (visible hint and/or `title`), and the reason matches the
  engine's refusal message.
- Stable hooks: container `data-testid="civic-duties-<role>"`, duty card
  `civic-duty-<dutyId>`, choice button
  `civic-duty-choice-<dutyId>-<choiceId>`, status `civic-duty-lock-<dutyId>`.
  Prefer readable player-facing `aria-label`s. Do not rename existing testids.
- Show trust/XP movement and the once-per-cycle lock state; explain why a duty is
  unavailable instead of hiding the state silently.

## Authoring template (illustrative shape — adapt to live types)

```ts
// src/game/civicDutyEngine.ts
export type CivicRoleId =
  | 'citizen' | 'vetting_agent' | 'legifer' | 'archivist'
  | 'envoy' | 'warden' | 'steward';

export interface CivicDutyChoice {
  id: string;
  label: string;
  detail: string;              // say what the choice changes
  trust: number;               // local civic-quarter trust delta (clamped)
  xp: number;                  // role XP delta
  campaignEffect?: {           // optional, light, bounded
    dinarii?: number;
    ethicalScore?: number;
    flag?: string;
  };
}

export interface CivicDutyDefinition {
  id: string;                  // stable kebab-case
  role: CivicRoleId;
  verb: string;                // from that role's distinct verb set
  title: string;
  summary: string;
  requiresOffice?: DoctrinalOfficeId;   // optional gate; role is still derived
  choices: readonly CivicDutyChoice[]; // 2–3 choices
}

export function performCivicDuty(
  campaign: CampaignState,
  dutyId: string,
  choiceId: string,
): { state: CampaignState; ok: boolean; message: string } {
  // 1. resolve duty + choice (unknown → unchanged, ok: false)
  // 2. check role/office prereq and the once-per-cycle lock
  // 3. apply clamped trust/XP + any light campaign effect on a copy
  // 4. stamp this duty's lastDoneCycle = campaign.cycle, return ok: true
}
```

## Test checklist

- [ ] At least one duty per role; every role's verbs are distinct (no duplicates
      across roles); every choice has label + detail.
- [ ] Office→role lookup is total for the civic ladder; unknown office is safe.
- [ ] Each choice applies the documented trust/XP/campaign deltas, clamped.
- [ ] Same duty twice in one cycle: refusal, state unchanged, lock message.
      Another duty / next cycle still works.
- [ ] Invalid duty id, choice id, role, primitive/null record, NaN/Infinity,
      negative or missing cycle → no throw, state unchanged, message returned.
- [ ] Input state is not mutated; JSON round-trip preserves state.
- [ ] Normalizer: legacy save (field missing) eligible and unchanged elsewhere;
      garbage field values become safe defaults.
- [ ] Forbidden-content check: no duty text/verb/id implies conquest, invasion,
      world map, foreign attack, siege or raid; foreign mentions are lore only.
- [ ] UI test: accessible name, disabled reason, `aria-pressed`/expanded where
      relevant, `data-testid` hooks, keyboard operation.
- [ ] No React/JSX/DOM import in the engine.
- [ ] `npm run lint`, the targeted `*.test.ts`, and `npm test` pass.
- [ ] Owning guide updated; any new `docs/*.md` is listed in `DOCUMENTATION.md`;
      docs H1/link tests pass.

## Avoid

- World map, province, foreign campaign or "send the legions abroad" screens.
- Copy-pasting one duty card across roles with renamed verbs.
- A separate XP/progression tree that competes with the office ladder.
- `Math.random()` outcomes, mutating engine input, or partial effects on a failed
  validation.
- New required save fields; unnormalized legacy data; throwing player actions.
