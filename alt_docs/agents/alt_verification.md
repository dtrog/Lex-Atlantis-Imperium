# Alt Verification — Agent-Council Defect Register Audit

Read-only audit of the three claims forwarded by the agent council, plus a focused read of
`src/game/familyRelationships.ts`, `src/game/access.ts`, and the vetting-normalization block of
`src/game/saveSystem.ts`.

- Audited: 2026-12-09, working tree (uncommitted changes present; **no source file modified**).
- Targeted tests run (not the full suite, per instructions): `familyRelationship.test.ts` 10/10 pass,
  `saveSystem.test.ts` 20/20 pass, `skillTree.test.ts` 5/5 pass.
- Origin of claims: `alt_docs/agents/alt_PLAYBOOK.md` (register rows 4–6),
  `alt_docs/agents/alt_historian.md:18`, `alt_docs/agents/alt_game-tester.md`.

## Claim Verification

| Claim | Verdict | Evidence (file:line) | Recommended fix |
|---|---|---|---|
| (a) `saveSystem.ts` — `vettingAgentName` reads "the wrong field" (claim: should read `verdictNote`) | **FALSE-POSITIVE** | `src/game/saveSystem.ts:359` is `vettingAgentName: stringOr(vetting.vettingAgentName, 'Examinator-III')` — key and value both name the same field. `src/game/types.ts:1062` declares `vettingAgentName: string`. `verdictNote` is a different field and is normalized separately and correctly at `saveSystem.ts:360`. `stringOr` (`saveSystem.ts:138-140`) returns the fallback for *any* non-string, including `undefined`, so the historian's "undefined passes through" premise is also false. The claim's quoted snippet (`verdictNote: stringOr(vetting.vettingAgentName, ...)`) does not exist in the source. | none needed |
| (b) `access.ts:47` — `vettingAgentName undefined` | **FALSE-POSITIVE** | `src/game/access.ts:47` is the docstring for `skillPrereqMet` (`access.ts:47-50`); the file has no `vettingAgentName` accessor and no `auditAccess` function. `grep -rn "auditAccess" src/` returns nothing. The only vetting reference in the file is `isCitizen` at `access.ts:24-27`, which uses `campaign.vetting?.completed` and is correct. | none needed |
| (c) `familyRelationships.ts:195` — "mood silent" / mood enum gap | **FALSE-POSITIVE** | `src/game/familyRelationships.ts:195` is the closing `};` of the `AsylumInmate` literal (`familyRelationships.ts:183-195`); it contains no mood logic. The adjacent `next: SpouseState` block (`197-202`) deliberately changes only `committedToAsylum`/`abuseHousehold`/`substanceAbuse` — `grievance` and `mood` are untouched, which is consistent (grievance did not change; the spouse is hospitalized). Every place in the file that actually mutates grievance also recomputes mood: `:80`, `:123`, `:232`, `:300` (all `moodForGrievance(nextGrievance)`). Invalid-mood handling lives at `saveSystem.ts:590`, and it does **not** silently accept a bad value — it substitutes `'content'` (see minor finding #2). `VALID_SPOUSE_MOODS` is defined only at `saveSystem.ts:206`, not in `familyRelationships.ts`. The claim's quoted `if (!VALID_SPOUSE_MOODS.has(value.mood ...)) return 'content';` does not exist in this file. | none needed |

The game-tester's "Bugs Fixed" table also cites a new `access.test.ts` and a mood test added to
`familyRelationship.test.ts`; neither exists (`src/game/access.test.ts` is absent, and
`familyRelationship.test.ts` contains no mood-enum case). Those entries are unsupported by the tree.

## Additional Real Defects Found

### 1. Vetting normalizer does not sanitize `inquiries` — corrupt save crashes the polity engine

- Evidence: `src/game/saveSystem.ts:352-361`. The normalizer spreads `...vetting` and repairs
  `completed`, `passedInquiryIds`, `duelWon`, `vettingAgentName`, `verdictNote`, but never validates
  `inquiries` (`VettingState.inquiries?: VettingInquiryDef[]`, `types.ts:1064-1065`). A truthy
  non-array survives normalization.
- Consumers assume an array: `src/game/polityEngine.ts:1132-1135` (`activeInquiries.every`),
  `:1188` (`.find`), `:1251` (`.length`); `src/game/worldArchitect.ts:478-479`, `:661-662`;
  `src/components/PolityView.tsx:614`, `:1408` (`.map`). `isValidCampaignState`
  (`saveSystem.ts:758-774`) does not inspect `vetting` either.
- Reproduced without modifying source: `normalizeCampaign({profile:{name:'X'}, nations:[{id:'n'}],
  dynasty:{}, vetting:{inquiries:{bad:true}}})` keeps `{"bad":true}`; calling
  `completeVettingDuel()` on it throws `TypeError: activeInquiries.every is not a function`.
- Recommended fix: sanitize in the normalizer, e.g.
  `inquiries: Array.isArray(vetting.inquiries) && vetting.inquiries.length > 0 && vetting.inquiries.every(isRawRecord) ? vetting.inquiries : undefined`.
  Returning `undefined` lets the existing `?? VETTING_INQUIRIES` fallbacks recover; an empty array
  must *not* be accepted, because `every()` on `[]` is vacuously true and would hand out Civis
  status. Ideally also require `typeof entry.id === 'string'` and `Array.isArray(entry.options)`.
- Severity: low–medium (only corrupt/hand-edited saves, but save repair is exactly this
  normalizer's stated purpose).

### 2. `spouseState.mood` fallback ignores the normalized grievance (minor)

- Evidence: `src/game/saveSystem.ts:590` sets an invalid/missing mood to hardcoded `'content'`,
  while `grievance` is normalized independently at `:591`. A save with `mood` missing and
  `grievance: 95` loads as `content`/95. `stepSpouseDynamics` early-returns while
  `lastStepCycle >= campaign.cycle` (`src/game/spouseDynamics.ts:137`), so the contradiction can
  persist through the current cycle and across reloads.
- Recommended fix: fall back to `moodForGrievance(finiteNumber(value.grievance, 0))` (or inline
  the same thresholds) instead of `'content'`.
- Severity: low (display/consistency only; no crash).

### 3. `*UI` wrapper functions silently discard the mutated campaign state (latent)

- Evidence: `src/game/familyRelationships.ts:328-379` — all nine wrappers
  (`complimentSpouseUI`, `giveSpouseGiftUI`, `helpSpouseCareerUI`, `bribeSpouseSupervisorUI`,
  `zersetzSpouseRivalUI`, `commitSpouseToAsylumUI`, `clearSpouseStigmaUI`, `adulteryUI`,
  `bribeSpouseUI`) call the core action and then `return { ok: res.ok, message: res.message }`,
  dropping `res.state`. Any caller wiring them to `PolityView`'s callbacks (props are
  `() => { ok: boolean; message: string }`, `PolityView.tsx:87-95`) would report success without
  changing the campaign — a silent no-op.
- Current impact: none. They have no callers: `App.tsx:76-87` imports only the core functions and
  applies `res.state`; grep finds no `*UI` usage anywhere in `src/`. This is dead/latent code.
- Recommended fix: delete the wrappers, or change them to return `{ state: res.state, ok, message }`
  and make callers apply it.

## Checked and Judged NOT Defects

- `commitSpouseToAsylum` has no `runaway` guard (`familyRelationships.ts:177-181`), and
  `clearSpouseStigma` never clears `runaway` (`:228-235`). Unreachable in normal play: flight nulls
  `dynasty.spouseAgentId` (`spouseDynamics.ts:191-196`), after which `spouse()` (`:35-40`) cannot
  resolve an agent and the commit guard rejects. Defensive hardening is optional, not a live bug.
- `exilePet`/`arenaPet` change `childrenHappy` but not spouse `mood` or `grievance`
  (`familyRelationships.ts:263`, `:278`); no mood value is computed and dropped, so this is a design
  choice, not "mood silent".
- `access.ts` helpers verified correct against `skillTree.test.ts` (5/5 pass): `isCitizen`,
  `canBuySkill`, `skillPrereqMet`, `canUseOffice`, `hasTech`, `officeEligible`, `officeUnlocked`.
