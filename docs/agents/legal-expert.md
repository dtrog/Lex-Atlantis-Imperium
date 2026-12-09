# Legal Expert — Constitutional & Legal Layer Audit

Scope: role/action gating, office & election law, emergency powers, adjudication, corruption, and the
BFT "Collegium" — read as a rule-system. All refs are `file:line` from files read in this session.

## Verdict

The game has a **beautifully legible constitution that binds no one**. §0.1 declares the sovereign's will
"absolute and the supreme law" (`src/game/optimizedCodex.ts:213`), and `canPerformAction` short-circuits on
`currentOfficeId === 'imperator'` (`src/game/actionGating.ts:58-60`), so all 16 "gated" actions collapse
into one office. Emergency power is a permanent, ungated, unrepealable statute, judicial review is never
consulted by the code that applies a verdict, and the only working "appeal" in the game is a 30 DA bribe.
Corruption is a scalar (Ethical Debt), not an offence with elements, evidence, or a court — and the state
model cannot even represent a verdict of *innocent* (`src/game/types.ts:322`).

## Is there a legible constitution?

**Partly — legible as text, inert as constraint.** More precisely: a very legible *grant* of power with a
rulebook, and almost no *limitation* on power.

Evidence for legibility (genuinely good):

- 8 codified volumes with section numbers, Latin *principia* and one-line rules — §0.0–§0.12, §4.1–§4.7,
  §9.4–§9.10, §10.1–§10.8, §12–§15, Codex Morum, Codex Occultus (`src/game/optimizedCodex.ts:204-308`).
- Every office carries a `clauseRef`, a council body, privileges and numeric requirements
  (`src/game/polityEngine.ts:243-724`).
- The Trial of Spirit cites clauses per question (`src/game/polityEngine.ts:24-124`) and can actually
  **refuse** an answer (`isAligned: false` → not accepted, `src/game/polityEngine.ts:1194-1206`). This is the
  one place in the game where a legal authority says "no" and the player cannot override it — because the
  player *wants* admission. It is the working model to generalise.
- Imperial Dictates map doctrine to effects, clause by clause (`src/game/imperialDictates.ts:1-46`).

Evidence that it does not constrain:

- Supremacy clause is autocratic: *Voluntas Imperatoris suprema lex* (§0.1, `src/game/optimizedCodex.ts:213`).
  A constitution whose first article is "the ruler's will is the law" is a **rule by law**, not **rule of law**.
- The "separation of powers" is a **career ladder**: ranks 0→7 (`aspirans`→`imperator`), one active seat
  (`currentOfficeId`), climbed by the same player (`src/game/polityEngine.ts:243-724`,
  `src/game/actionGating.ts:30-47`).
- The docs claim the opposite of what the engine does: "Even the Imperator rules within a constitutional
  compact backed by the 5-seat Collegium" (`docs/lore-doctrine-and-culture.md:20`) — refuted by
  `src/game/actionGating.ts:58-60` and `src/game/access.ts:15-17`.
- Zero occurrences of `intercessio`, `provocatio`, `senatus`, `tribune`, `amnesty` anywhere in `src/` or
  `docs/`. The Roman constitutional vocabulary is decorative; `potestas` appears only as a motto and as
  *patria potestas* family lore (`docs/family-relationships.md:13`).

## Power separation & emergency powers

### 1. One office = all offices
`canPerformAction` returns `allowed` whenever the player is Imperator, *before* checking the requested
office (`src/game/actionGating.ts:56-60`); `canUseOffice` does the same (`src/game/access.ts:15-17`). The
16-entry office table (`src/game/actionGating.ts:30-47`) therefore only gates ranks 0–6. The Imperator is a
superuser, not a branch of government. Mandates are the only delegation mechanism: a temporary
`activeAuthorityGrant` grants one office until a deadline (`src/game/actionGating.ts:62-65`, `74-86`),
revoked on expiry/completion (`89-98`, wired at `src/game/imperialMissionEngine.ts:397`). Sound design, but
it makes the *absence* of intercessio sharper: power is delegated downward, never checked sideways.

### 2. The election is a rubber stamp (with one forced vote)
`applyForDoctrinalOffice` gathers 5 voter seals and requires 3/5 (4/5 for Imperator)
(`src/game/polityEngine.ts:1379-1386`, `1464-1466`). But eligibility is already fully pre-checked
(`1259-1308`, `1369-1377`), and the individual votes mostly re-test the same thresholds. Worse, the Ethics
seat is hard-coded to approve: `const ok = true;` (`src/game/polityEngine.ts:1397`) — so the one magistrate
who should be able to block a monster cannot. The remaining swing votes are thin: Logician approves if
`amsTreasury >= 100 || tradeRoutes >= 1` (`1411-1421`). A rich candidate is effectively unopposable. This is
a **collegial college that has never once dissented**.

### 3. The Council of Judges is advisory, not judicial
The 3-seat LLM bench (Iudex Machinae / Probationis / Imperii) is defined server-side
(`server.ts:1651-1661`) and summarised as `passed: approvals >= 2` (`server.ts:1740-1745`). Nothing consumes
that flag: `applyArchitectProposal` takes only `(campaign, proposal)` — no verdicts, no quorum
(`src/game/worldArchitect.ts:162`), and the "Grant Permission & Apply Rewrite" button is always enabled
(`src/components/CodexView.tsx:846-858`); the PASSED/FLAGGED text is display only (`711-715`). All three
judges can VETO and the rewrite still lands. So the bench is a **QA scorecard with judicial cosplay**, and
the only real gate is the sovereign's own click — which is consistent with §0.1, and fatal to the fiction.

### 4. The BFT Collegium never blocks anything
`runBftConsensus` computes real BFT parameters (`n = 3f+1`, `requiredQuorum`, equivocation isolation:
`src/game/swarmEngine.ts:565-585`, `594-649`) and writes a proper session record
(`src/game/types.ts:1040-1052`). But it is invoked only from the UI panel (`src/App.tsx:1827`) and tests —
never from an engine action. `requiresBftQuorum` is written at `src/game/swarmEngine.ts:820` (and `350`) and
**read nowhere**. The topic kinds that would make it constitutional — `office_investiture` and
`emergency_law_ratify` (`src/game/types.ts:1016-1021`) — have **zero callers**. The quorum is a scoreboard.

### 5. Emergency power is a do-anything button — and it is permanent
§10.1 grants "plenary emergency powers to override procedural constraints during existential threat"
(`src/game/optimizedCodex.ts:239`) with no definition of "existential threat". Its mechanical form is
`law_lex_ultima`, a purchasable statute for 260 DA (`src/game/data.ts:1162-1178`). Enactment has **no office
check at all**: `draftImperialLaw` verifies only that the law exists and the player can afford it
(`src/game/strategyEngine.ts:2441-2448`), and the UI button is disabled only on affordability
(`src/components/CouncilView.tsx:1233-1237`). An `aspirans` with 260 DA can ratify the emergency decree.
*(UI reachability of Council→Laws for rank 0 is UNVERIFIED; the engine hole is verified.)*
There is **no repeal path for statutes** — `enactedLawIds` is only ever appended
(`src/game/strategyEngine.ts:2470`); the `repealImperialDictate` function covers a different array
(`1187-1196`). Emergency powers are therefore one-way, open to non-citizens, and have no sunset.

### 6. Accountability is asymmetric: crime is punished, constitutional capture is not
Terror raises suspicion (`src/game/strategyEngine.ts:755`), blackmailing officials raises suspicion
(`890`), and tyranny/debt can end the run (`153-164`). But `applyImperialDictate` accrues **no** suspicion
(`1163-1184`), and repealing a dictate requires only the sovereign themselves (`1187-1196`). The player is
fined for *how* they raid (`imperatorRaidReaction`, `src/game/strategyEngine.ts:1571-1603`, applied at
`1624-1631`) but not for abolishing the constitution.

### 7. Legality is a function of rank — and the sovereign judges himself
`imperatorDictatesPunishment` returns early with the comment "no higher authority to dictate" when the
player holds the throne (`src/game/strategyEngine.ts:2026`). And `imperatorRaidReaction` derives its verdict
from `campaign.imperatorWickedness` with no office check (`1571-1572`) — so once the player is Imperator,
the throne that judges their slave raid is **their own temperament stat**. Self-judging is not a bug here;
it is the constitution. The disposition panel makes this explicit: the "court" the player answers to is the
throne's mood (`src/components/ImperatorDispositionPanel.tsx:16-18`, `37`, `84`), i.e. arbitrary discretion
rather than law.

### 8. The only appeal is a bribe
`bargainWithImperator` offers `'reason' | 'plead' | 'bribe'`; bribery adds +8 to persuasion and costs 30 DA
(`src/game/strategyEngine.ts:2045-2055`), with no legal consequence on success. In a game about Roman law,
the *provocatio* has been implemented as a bribe — which is a satirically excellent idea that is never
framed as one, and is never charged as *ambitus*.

### 9. Corruption is defined in prose and priced as a number
- Embezzlement: `transferToPersonal` is documented as "an unethical deed" (`src/game/financeEngine.ts:92`)
  and costs ethical score −4, shadow +3, Ethical Debt +1 (`93-110`). No detection, no suspicion, no charge.
  The doc claims it "raises suspicion" (`docs/finance-engine.md:15`) — it does not.
- Bribery: the Act-I option to bribe the trade sub-committee yields +220 DA and **zero** Ethical Debt
  (`src/game/data.ts:1201-1208`).
- NPC corruption *is* detectable — loyalty < 52 produces `EQUIVOCATE` and a §5.3 Witness Chain alert
  (`src/game/swarmEngine.ts:596-616`, `681-700`), and `docs/swarms-and-agents.md:74` calls this "the
  corruption check". But detection produces only a log line: no trial, no removal, no sanction.

### 10. No due process, and no vocabulary for innocence
`resolveInterrogation` presents charges and an interrogator (`buildInterrogationCharges`,
`src/game/strategyEngine.ts:1205-1217`) but resolves to **confess → absolution** or **resist → full
punishment** (`1255-1330`). The "resist" path is not a defence; it is a second sentence. There is no
evidence stage, no appeal, no pardon by a third party. Structurally, `InterrogationState` has only
`resolved: boolean` (`src/game/types.ts:314-319`) and `AccusationStatus` is
`'pending' | 'exiled' | 'executed'` (`322`) — **acquittal is unrepresentable**. The docs claim "Each
accusation is adjudicated" (`docs/latest-mechanics-guide.md:97`), but `enactPunishment` executes straight
from a `'pending'` record (`src/game/strategyEngine.ts:1418-1424`); the only "adjudication" is the player
choosing exile or beasts. A player can therefore commit a wrong, but the world cannot *find* them wrong —
it can only charge them at a suspicion threshold.

## Accountability gaps

1. **P0 — The Imperator bypass voids the entire gating layer.** One office holds all powers by
   construction (`src/game/actionGating.ts:58-60`, `src/game/access.ts:16`) while the docs promise
   constitutional monarchy (`docs/lore-doctrine-and-culture.md:20`).
2. **P0 — Emergency power is ungated, permanent and non-justiciable.** `law_lex_ultima` can be ratified by
   anyone who can pay (`src/game/strategyEngine.ts:2441-2448`, `src/components/CouncilView.tsx:1233-1237`)
   and no statute can be repealed (`src/game/strategyEngine.ts:2470`). No sunset, no review, no definition
   of the emergency that justifies it (`src/game/optimizedCodex.ts:239`).
3. **P0 — Judicial review is decorative.** Judge verdicts never reach the apply path
   (`src/game/worldArchitect.ts:162`, `src/components/CodexView.tsx:846-858`); `councilSummary.passed` is
   rendered only (`server.ts:1740-1745`, `CodexView.tsx:711-715`).
4. **P1 — The BFT quorum gates nothing.** Only caller is a UI panel (`src/App.tsx:1827`);
   `requiresBftQuorum` is dead (`src/game/swarmEngine.ts:820`); `office_investiture` /
   `emergency_law_ratify` are unwired (`src/game/types.ts:1016-1021`).
5. **P1 — The Ethics seat cannot dissent.** `const ok = true;` (`src/game/polityEngine.ts:1397`); election
   thresholds duplicate eligibility (`1259-1308` vs `1464-1466`), so the college is structurally unanimous.
6. **P1 — No due process, no acquittal state.** `src/game/types.ts:322`, `src/game/strategyEngine.ts:1255-1330`,
   `1418-1424`; docs overclaim (`docs/latest-mechanics-guide.md:97`).
7. **P2 — Corruption has no elements or enforcement.** Embezzlement is a stat tick
   (`src/game/financeEngine.ts:92-110`), bribery is a free reward (`src/game/data.ts:1201-1208`), and the
   only detection system (BFT equivocation) has no consequence beyond chat (`src/game/swarmEngine.ts:681-700`).
   The doc's suspicion claim is false (`docs/finance-engine.md:15`).
8. **P2 — No office provenance.** `currentOfficeId` is trusted as ground truth; `officeUnlocked`
   (`src/game/access.ts:36-38`) is called nowhere outside that file, and nothing asserts an office was won
   by a ratified investiture (`src/game/polityEngine.ts:1340-1367` restores a seat on `unlockedOfficeIds`
   alone). A hand-edited or imported save can simply claim the throne.
9. **P3 — Dead predicates and a vacuous test.** `isCitizen` (`src/game/access.ts:25-27`) is unused, so
   citizenship gates nothing at the engine layer. `roleGating.test.ts:40-41` asserts
   `canPerformAction(base, 'declare_war')` twice under a comment about slave raids — the one test that
   documents delegation tests nothing. `canPerformAction(campaign, 'imperial_dictate')` is never called
   (dictates are gated by a direct `currentOfficeId` check, `src/game/strategyEngine.ts:1164`), so the gating
   table is descriptive, not authoritative.
10. **P3 — No *ius gentium*.** Foreign law is only a nullity doctrine (§0.6,
    `src/game/optimizedCodex.ts:214`); the dual *Corpus Internum/Externum* (§13.1, `262`) is lore, with no
    engine distinction between domestic and foreign legality. There is no corpus of binding external law to
    break.

## Proposed constitutional core

Minimal, shippable, engine-only — no new screens. Each rule is a predicate in an existing file, called at a
named gate. Existing (currently unused) hooks are reused where possible.

| # | Rule | Real-world / digital analogue | Where it lives (file) | Player-facing consequence |
|---|---|---|---|---|
| 1 | **Lex Intercessionis** — once per cycle, the Tribune seat may veto exactly one gated action; the Imperator may override only by paying Dominance and logging an override that raises Tyranny | *intercessio* of the tribunes; collegiality; veto within a college | `src/game/actionGating.ts` — `intercessioVeto(campaign, action)`, called inside `canPerformAction` **before** the Imperator short-circuit; state `intercessioUsedCycle` in `types.ts` | The biggest button is not always available. You must court, buy or remove the Tribune — and overriding the veto creates a paper trail the Council reads |
| 2 | **Provocatio ad populum** — a condemned NPC, and the player under interrogation, may appeal once; outcome is a real verdict (`acquitted` / `exiled`), not a choice of sentences | *provocatio ad populum* against a magistrate's *coercitio*; modern appeal | `src/game/strategyEngine.ts` — `provocatio(campaign, accusationId)` before `enactPunishment` commits (`:1418`); third path in `resolveInterrogation` (`:1255`); extend `AccusationStatus` (`src/game/types.ts:322`) | A wrong can now be **found** as a wrong. An NPC you condemned can live, and your own crimes can end in acquittal or sentence instead of a fine |
| 3 | **Senatus consultum** — statutes flagged `constitutional` require a ratified BFT quorum before enactment | *senatus consultum*; supermajority amendment; the BFT the code already implements | `src/game/strategyEngine.ts:2441` (`draftImperialLaw`) calls `runBftConsensus(..., { topicKind: 'emergency_law_ratify' })` (`src/game/swarmEngine.ts:565`) and requires `status === 'ratified'` | Amending the constitution becomes a lobbying contest. Fail the quorum and you keep the DA but lose the law |
| 4 | **Tempus dictaturae** — emergency powers carry `expiresCycle` (e.g. 6 cycles); the Tyranny and Ethical Debt they caused persist after they lapse | the Roman dictatorship's six-month term; sunset clauses | `src/game/imperialDictates.ts` (effect schema) + `src/game/strategyEngine.ts:1163`; new `stepEmergencyPowers` in the cycle advance | Dictatorship is a loan, not a purchase. The stain stays; the powers do not |
| 5 | **Lex Peculatus** — embezzlement and electoral bribery are chargeable offences with an audit predicate | *peculatus* (embezzlement of state funds), *ambitus* (electoral bribery), *crimen repetundarum* | `src/game/financeEngine.ts:93` — `auditPeculatus(campaign, amount)` (jurisprudence + Integritatis loyalty vs. amount) → on detection `accrueImperialSuspicion` with charge `§8.6 Peculatus` (`src/game/strategyEngine.ts:1220`) | Stealing becomes a risk decision, and the existing interrogation finally has a crime worth trying |
| 6 | **Non iudex in causa sua** — no one judges their own case; the Imperator's own conduct is heard by an independent Justiciar | *nemo iudex in causa sua*; natural justice / recusal; separation of powers | `src/game/strategyEngine.ts` — `resolveInterrogation` (`:1255`) gains an Imperator branch that uses the Justiciar instead of self-temperament (`imperatorRaidReaction`, `:1571`); seat made fallible at `src/game/polityEngine.ts:1397` | The sovereign can be found at fault, and the one council seat that currently cannot say no becomes the one that can |
| 7 | **Iudicium Imperii** — judicial review of imperial dictates: the Justiciar may rule a dictate *ultra vires*; the throne may override, but every override is recorded and costs legitimacy | judicial review / *ultra vires*; constitutional court | `src/game/polityEngine.ts` — `judicialReview(campaign, dictateId)` called from `applyImperialDictate` (`src/game/strategyEngine.ts:1163`), logged to `bftConsensusLog` | The emergency button gets a judge attached. You can still do it — but it is now an act, not a reflex |
| 8 | **Probatio muneris** — no office without a ratified investiture; the throne cannot simply be asserted | *auspicium* / *inauguratio* — power begins only with a valid taking of office; "no authority without valid appointment" | `src/game/access.ts` — `officeProvenanceValid(campaign)`, asserted on load in `src/game/saveSystem.ts` and at the top of `applyForDoctrinalOffice` (`src/game/polityEngine.ts:1340`) | Imported saves and executor builds can't skip the Senate; the election you win is the election that counts |

Design note: rules 1, 6 and 7 all create the same tension from different angles — the player's power is real
but *auditable*. Rule 3 is the cheapest, because the BFT machinery, the session schema and the two missing
topic kinds already exist (`src/game/types.ts:1016-1021`); the constitution is designed but unwired.

## Top 3 changes

1. **Quorum-gate the constitution (and make it repealable).**
   *Mechanic:* `draftImperialLaw` must obtain a ratified `emergency_law_ratify` BFT session for any statute
   flagged `constitutional` (start with `law_lex_ultima`), and add `repealImperialLaw(lawId)` behind the same
   quorum. *Why:* closes the worst P0 — an ungated, permanent, purchasable emergency power — and gives the
   already-written BFT code its first real job. *File:* `src/game/strategyEngine.ts:2441`
   (+ `src/game/swarmEngine.ts:565`, `src/game/imperialDictates.ts`).

2. **Add provocatio: a third plea and an appeal stage.**
   *Mechanic:* `resolveInterrogation` gains `'appeal'`; `enactPunishment` can be suspended into a hearing
   with an `'acquitted'` outcome; `AccusationStatus` gains `acquitted`/`appealed`. *Why:* this is the
   difference between *punishing* the player and *recognising* a wrong — the core of the brief, and the
   missing half of the interrogation system the game already has. *File:* `src/game/strategyEngine.ts:1255`,
   `1418`; `src/game/types.ts:322`.

3. **Intercessio: one veto per cycle, with a costly override.**
   *Mechanic:* `intercessioVeto` in the gating layer blocks one gated action per cycle; overriding costs
   Dominance and logs Tyranny. *Why:* it is the only rule that makes the law **present in every turn**
   instead of in a punishment screen, and it produces the central tension the design claims (§0.1) but never
   dramatises: the sovereign versus the magistrate who can say no. *File:* `src/game/actionGating.ts:56`.
