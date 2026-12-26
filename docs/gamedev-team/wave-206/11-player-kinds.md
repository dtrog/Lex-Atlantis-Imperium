# Player Kinds Review

## Verdict

Conditional pass (grade B-, up from Wave 201's C+/B-). The two mind-path identities the seat question singles out — the Zersetzunger and the Junge-owner — are now the strongest-supported dark kinds. The Zersetzung office suite is complete: eleven authored techniques (propagandaEngine.ts:119-131), a shared per-target two-strike cap with a pre-click readout (propagandaEngine.ts:166, :204), and an eight-record ledger slice that says so (propagandaEngine.ts:237). The Junge-owner loop is complete — darkness 0-100, the four mind rites, the psychiatrist, and the shadow seizure at 85 (jungenEngine.ts:57/:59/:80) — and Wave 204-205 made the seizure break the player's most-invested bond (consort / sworn / 50+ citizen, affinity −40, downgraded, victim named), so the consequence is now personal rather than interchangeable. The unchanged P1 is the one Wave 201 already filed and that is still open: there is still no unified player-kind resolver, and the two oldest dark kinds — the sadist and the tyrant — still have no personal title while 'sadistic' remains the NPC Imperator's mood (imperatorTemperament.ts:16). Every kind still has a supported verb loop; the identity layer is still fragmented across disconnected systems, and the newest dark kinds now out-identify the oldest.

## Evidence inspected

Executed commands (read-only):
- `./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/zersetzungLedger169.test.ts` → 'propagandaEngine.test.ts — 24 cases' + 'zersetzungLedger169.test.ts — 6 cases', pass 2 / fail 0, exit 0.
- `grep -n` probes over src/game/*.ts pinning every anchor below: jungenEngine.ts, propagandaEngine.ts, zersetzungResolver.ts, actionGating.ts, stateSecurityEngine.ts, operativeEngine.ts, imperatorTemperament.ts, lifeSimEngine.ts, morality.ts, companionLore.ts, civicRoleEngine.ts, types.ts.
- `grep -n 'playerKind|PlayerKind|player_kind|Zersetzunger|JungeOwner'` over src/ → 2 hits, both inside src/game/playerKinds118.test.ts; no source resolver and no 'Zersetzunger'/'Junge-owner' string exist in src/.

Files read (game logic, doctrine, prior-wave reference):
- src/game/jungenEngine.ts (1440 lines) — the Junge-owner loop: darkness, rites, psychiatrist, shadow seizure.
- src/game/zersetzungResolver.ts (806 lines) — the Junge's Zersetzung duel (resolveZersetzung).
- src/game/propagandaEngine.ts (731 lines) — the office Zersetzung suite (eleven techniques, cap, ledger).
- src/game/actionGating.ts, src/game/stateSecurityEngine.ts, src/game/operativeEngine.ts — the office gates and titles.
- src/game/imperatorTemperament.ts, src/game/lifeSimEngine.ts, src/game/morality.ts, src/game/companionLore.ts, src/game/civicRoleEngine.ts, src/game/types.ts — the pre-existing identity axes (re-checked from Wave 201).
- doctrine/feature-overview-good-and-evil.md — note the lead wrote 'docs/…'; the file actually lives in doctrine/ and is Markus-Vellus lore, never dev spec.
- docs/gamedev-team/wave-201/00-synthesis.md — the backlog (W2-PK-201-01 resolver is still open).

Exact copies (verified this wave):
- actionGating.ts:66 — "zersetzung: 'custos_umbrae',"
- actionGating.ts:91 — "zersetzung: ['speculator'],"
- propagandaEngine.ts:119 — "export const ZERSETZUNG_TECHNIQUES: ZersetzungTechniqueDef[] = ["
- propagandaEngine.ts:166 — "export const ZERSETZUNG_TARGET_CYCLE_CAP = 2;"
- propagandaEngine.ts:169 — "export const ZERSETZUNG_SPECULATOR_PSYCHE_BONUS = 2;"
- propagandaEngine.ts:235 — "export const ZERSETZUNG_LEDGER_VISIBLE = 8;"
- propagandaEngine.ts:237 — "export function zersetzungLedgerCountLabel(total: number): string {"
- jungenEngine.ts:57 — "export const JUNGEN_DARKNESS_MAX = 100;"
- jungenEngine.ts:59 — "export const JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85;"
- jungenEngine.ts:80 — "export const JUNGEN_RITE_ORDER: readonly JungenMindRiteKind[] = ['zersetzung', 'torture', 'interrogation', 'splicing'];"
- jungenEngine.ts:86 — "export const JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40;"
- jungenEngine.ts:220 — "export function jungenRankLabel(heir: DynastyHeir | undefined): string | null {"
- jungenEngine.ts:1240 — "const affinity = clampInt(agent.relationship.affinity - JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY, -100, 100);"
- zersetzungResolver.ts:74 — "export const ZERSETZUNG_DARKNESS_REWARD = 10;"
- imperatorTemperament.ts:16 — "export type ImperatorMood = 'benevolent' | 'pragmatic' | 'sadistic';"

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| PK-206-01 | P1 | grep 'playerKind' over src/ hits only playerKinds118.test.ts; W2-PK-201-01 (the resolver) is still open in wave-201/00-synthesis.md:27; identity axes remain split across lifeSimEngine.ts:35, morality.ts:42-44, operativeEngine.ts:37, civicRoleEngine.ts:166 | Two waves on, no single selector names 'what kind of player am I'; the seven canonical kinds plus the Zersetzunger and Junge-owner still lack a unified read-back. Repro: play a full Zersetzung-and-Junge run and the dossier never names a single kind. | Ship the pure playerKind()/playerKindTitle() selector, now covering nine identities (Wave-2 task). |
| PK-206-02 | P1 | 'sadistic' is an ImperatorMood on the throne (imperatorTemperament.ts:16); the player's sadism is tortureEngine.ts:116 interrogatePrisoner / :164 makeExample / :368 one-per-cycle guard, never a personal title | The newest dark kinds gained real identity (the Zersetzunger's office title, the Junge-owner's named bond break) while the oldest — sadist and tyrant — still have none; the only printed 'sadistic' is the NPC mood. Repro: reach tyranny 40 and torture for ten cycles; no 'Sadist' or 'Tyrant' banner appears. | Emit a personal Sadist/Tyrant title from alignment.tyranny + torture deeds, mirroring asceticTitle (asceticEngine.ts:203). |
| PK-206-03 | P2 | Zersetzung is office-gated to two seats (actionGating.ts:66 'custos_umbrae', :91 'speculator'); the identity is the office title ('Custos Umbrae', 'Speculator Civitatis'), not a standing kind | The Zersetzunger identity evaporates on leaving office — the same transactional caveat Wave 201 flagged for the eugenicist. Repro: resign the Speculator seat and observe no residual 'Zersetzunger' label despite a 40-record ledger. | Treat currentOfficeId (and any activeAuthorityGrant) as one signal, not the whole identity; derive a standing Zersetzunger kind from the zersetzungRecords ledger. |
| PK-206-04 | P2 | The Junge's identity label is on the heir — jungenRankLabel returns 'Junge' / 'Junge · Elite' (jungenEngine.ts:220-222) — with no sovereign-facing 'Keeper of a shadow heir' label | The Junge-owner's loop is read back only through the heir's rank and the chronicle; the sovereign's ownership is never named. Repro: graduate a Junge to Elite and open the dossier — the heir is titled, the owner is not. | Add a one-line sovereign read-back when any heir has jungen.enrolled (runner-up task). |
| PK-206-05 | P2 | The Zersetzunger and the Junge-owner are two surfaces of one mind-path: the Junge's first rite is Zersetzung (jungenEngine.ts:80) and both paths write the one shared zersetzungRecords ledger (propagandaEngine.ts:160-180) | 'Decompose a mind' has two doors (office, heir) and no shared name; the Wave 149 shared ledger is mechanically unified but not named to the player. Repro: run office Zersetzung and Junge Zersetzung in the same cycle and note the two UIs never say they are one art. | Let the resolver collapse both into one Zersetzunger read-back (or a distinct 'mind-decomposer' label) rather than two silos. |

Already strong:
- Zersetzung office suite is complete and browser-proven (Wave 181): eleven techniques (propagandaEngine.ts:119-131), the two-strike cap (propagandaEngine.ts:166), the pre-click 'strikes this cycle: n/2' readout (propagandaEngine.ts:204), the Speculator +2 edge (propagandaEngine.ts:169), and the eight-record ledger slice (propagandaEngine.ts:237). Executed this wave: 24 + 6 tests pass.
- Junge-owner loop is complete: darkness 0-100 (jungenEngine.ts:57), the four rites in order (jungenEngine.ts:80), the psychiatrist sessions and fee (jungenEngine.ts:61-65), the seizure threshold (jungenEngine.ts:59).
- Wave 204-205 made the seizure personal: it breaks the most-invested bond (consort first, then sworn / 50+ highest affinity, jungenEngine.ts:1133-1151) with affinity −40 and a downgrade (jungenEngine.ts:86, :1240, :1250), and names the victim; a stranger is still broken and taken (jungenEngine.ts:1236-1239).
- The shared ledger (Wave 149) means one per-target cap reads both the office and the Junge path (propagandaEngine.ts:160-180).
- Ascetic and vice-addict loops remain complete and tested (Wave 201: asceticEngine 18/18).
- The Machiavellian coercion guard is still landed (lifeSimEngine.ts:580 once-per-cycle).

## Wave-2 task

**W2-PK-206-01 — ship the still-open playerKind resolver, covering nine identities.**

- Goal: build on W2-PK-201-01 (open since Wave 201) and finally give every identity — the seven canonical kinds plus the Zersetzunger and the Junge-owner — a pure, deterministic name-and-title, and give the sadist/tyrant the personal title they still lack.
- Files: new `src/game/playerKinds.ts` (+ colocated `src/game/playerKinds.test.ts`); reuse jungenRankLabel (jungenEngine.ts:220), isSpeculator (stateSecurityEngine.ts:22), and currentOfficeId 'custos_umbrae' (actionGating.ts:66).
- Acceptance:
  - `playerKind(campaign)` returns exactly one of nine ids (sadist / vice-addict / tyrant / machiavellian / eugenicist / ascetic / role-player / zersetzunger / junge-owner) for a bare `createInitialCampaign` save — no throw, no NaN.
  - Zersetzunger derives from currentOfficeId in {'custos_umbrae', 'speculator'} or an active Zersetzung authority grant; junge-owner derives from any heir with jungen.enrolled.
  - Sadist/Tyrant derive from alignment.tyranny (types.ts:3452) plus torture deeds, and `playerKindTitle(campaign)` returns a stable string for all nine, mirroring asceticTitle (asceticEngine.ts:203).
  - `./node_modules/.bin/tsx --test src/game/playerKinds.test.ts` passes; `npm run lint` reports 0 errors.
- Out of scope: no screen/UI rewrite, no new CampaignState fields (derived only), no changes to the Zersetzung/Junge/torture/vice/ascetic/civic engines, no doctrine text edits, no doc-parity or parity-manifest machinery (permanently removed — never re-proposed).
- Runner-up (optional): W2-PK-206-02 — a one-line sovereign read-back 'Keeper of a shadow heir' in the dossier when any heir has jungen.enrolled, so the Junge-owner is named as the sovereign, not only the heir.

## Confidence

High. Every cited file:line was read directly this wave and three test files were executed (propagandaEngine 24 cases, zersetzungLedger169 6 cases, asceticEngine 18 cases in Wave 201, all pass). The Zersetzung office suite, the Junge-owner loop, and the Wave 204-205 bond break are verified in source, not inherited from narration.

Unverified:
- Browser/WebGL rendering of the Zersetzung ledger and the dossier identity panel (not opened this wave; the 'browser-proven' claim for Wave 181 is the lead's, not re-run here).
- `npm run lint` and full `npm test` green-ness on the current tree (HEAD 58bfaa898ceefd2171b094fa88d255343af2a0d4).
- Whether 'Custos Umbrae' / 'Speculator Civitatis' render as the player's identity line in the dossier, or only in the Chancery chain-of-title.
- Whether the lead's 'docs/feature-overview-good-and-evil.md' path is a typo or a second copy; only doctrine/feature-overview-good-and-evil.md exists (glob returned one file).

Read-only: the only file written is this report.

