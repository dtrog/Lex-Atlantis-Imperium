# Psychologist + Player Personas (+17–18) Review

## Verdict
**Conditional pass — the payoff loops land and the shadow's cost finally has a name, but the grief still reads as a debuff.**
The criminal/Machiavellian verb set is closed and browser-proven: the Zersetzung office suite (eleven techniques, per-cycle 2-strike cap, the eight-record ledger slice) and the Jungen mission board give the schemer real, legible agency,
and `manipulate` remains a genuine coercion (`src/game/lifeSimEngine.ts:576-616`).
The single biggest inner-cost fix since Wave 201 is the Wave 204 shadow-seizure bond break: at darkness 85 the Junge now breaks the player's *chosen* bond —
consort first, then the sworn/50+ citizen with the highest affinity, then a stranger (`src/game/jungenEngine.ts:1129-1177`) — losing 40 affinity and downgrading `bondStatus`,
with the victim surviving on the roll as `Shadow-broken` rather than being removed (`:1236-1262`).
That is correct, deterministic and unit-proven (`src/game/jungenEngine.test.ts:476-529`).
But the grief is *ledger-legible, not felt*: the severing is written to the polity chronicle and the asylum roll, yet the after-cycle digest — the one screen every player reads —
names only the heat bill and the psychiatrist fee, never the severed bond (`src/components/CycleLedgerDigest.tsx:111-140`), and the consort's `spouseState` is left untouched (`src/game/familyRelationships.ts:44`),
so the spouse dynamics never grieve. The two remaining inner-cost gaps from Wave 201 are still open: bloodlust is still a pure reward, and the Debitum Cruentum reprisal still has no diegetic read-back.
Grade: **B / conditional pass.**

## Evidence inspected
Read-only commands actually run this session (no test, no browser, no tsc):
- `git rev-parse HEAD` → `58bfaa898ceefd2171b094fa88d255343af2a0d4` ("guard against doc-parity tests and doctrine dev-bloat"); `git log --oneline -8`.
- `wc -l` measured: `src/game/jungenEngine.ts` 1440, `src/game/benevolenceEngine.ts` 448, `docs/gamedev-team/wave-201/00-synthesis.md` 66.
- `grep` across `src/game/*.ts` for `wound|backlash|berserk|frenzy|outburst|rage` (bloodlust wound check);
  across `src/components/*.tsx` for `ethicalDebt|Infamia` and `Shadow-broken|seizure|the shadow` (presentation check);
  across `src/game/*.ts` for `grief|mourn|grieve|spouseState` (spouse-reaction check).
- `ls docs/` and `docs/dev/` enumerated the doc tree; `docs/civic-life-and-quarter.md` named in the read-first list does **not** exist (pruned in Wave 202's doc cleanup — the civic content survives as `docs/dev/civic-art-direction.md`).

Files read in full: `docs/gamedev-team/wave-201/00-synthesis.md` (backlog), `src/game/benevolenceEngine.ts` (header).
Files read by region: `src/game/jungenEngine.ts` (80–91, 1125–1279 seizure selection + bond break), `src/components/CycleLedgerDigest.tsx` (100–160 digest notes).

Executed-evidence anchors (each verified by reading the line):
- `src/game/jungenEngine.ts:85` — `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40` (Wave 204).
- `src/game/jungenEngine.ts:1129-1159` — `pickInvestedCitizen` / `isInvestedCitizen`: consort first, then sworn / 50+ by affinity, deterministic tie-break.
- `src/game/jungenEngine.ts:1163-1177` — `pickJungenSeizureVictim`: gang brother → invested bond → nearest citizen → psychiatrist → guard.
- `src/game/jungenEngine.ts:1236-1251` — the invested bond is "broken, not spent": affinity −40, `bondStatus: computeBondStatus(affinity)`, `lastInteraction: "The shadow broke the bond (Cycle N)."`.
- `src/game/jungenEngine.ts:1262-1263` — the broken bond is committed to the Asylum as `Shadow-broken` but stays on the roll; a stranger is removed via `recordRemains`.
- `src/game/jungenEngine.ts:1370-1373` — chronicle headline `The shadow took him: ${junge.name} breaks ${victim.name}`.
- `src/game/jungenEngine.test.ts:476-529` — Wave 204 CASES: consort outranks citizen; 50+ friend (affinity 62) outranks the nearest stranger; landed seizure −40 affinity, downgrade, survivor-on-roll, `Shadow-broken`; stranger fallback.
- `src/components/CycleLedgerDigest.tsx:111-140` — the digest surfaces `jungenHeatLedgerLine` / `jungenPsychiatristLedgerLine` / `jungenLedgerSonLine` only; no seizure/bond-break note.
- `src/components/CouncilView.tsx:539-540` — `Ethical Debt {campaign.alignment.ethicalDebt}/24` with a colour threshold at `>= 12`.
- `src/components/CodexView.tsx:154-155` — `if (ethicalDebt >= 20 && campaign.dominance < 85)` → "Codex Infamiae Exile Risk (§8.6)".
- `src/game/madchenExecutions.ts:192-193` — chance still "rises with her bloodlust" (no wound/backlash added).
- `src/game/benevolenceEngine.ts:17-32` — the good-path mirror: abolish eugenics +12 ethics, emancipate slaves +4 each.

## Findings
**What is already strong (keep).**
The bond break is real, deterministic and unit-covered: `jungenEngine.test.ts:476-529` proves consort > sworn/50+ > nearest-stranger ordering, the −40 affinity drop, the `bondStatus` downgrade,
and that the victim *survives on the roll* as `Shadow-broken` instead of being deleted — so the player keeps seeing the husk of their consort, which is genuine grief-flavoured.
The criminal/Machiavellian loop is closed and legible: the Zersetzung office suite (eleven techniques, 2-strike cap, eight-record ledger) is browser-proven through Wave 181,
and the Jungen mission board's five methods remain balanced (`jungenMissionBoard.ts:163-164`).
Ethical debt is now surfaced before the Infamia gate — `CouncilView.tsx:539-540` shows `Ethical Debt N/24` and `CodexView.tsx:154-155` warns of exile risk — so W2-PSY-201-03 partially landed.
`benevolenceEngine.ts` gives the evil path a legible alternative, which makes the dark-triad cost feel like a choice rather than a tax.

**Persona read-through (merged 17–18 briefs).**

- **Sadist / wicked gamer.** The Mädchen bloodlust ladder and the Jungen torture–interrogation–splicing chain give the full verb set,
  but bloodlust is still a pure reward (PSY-206-02), so the sadist never meets a cost they chose.
- **Machiavellian.** `manipulate` plus the Zersetzung office suite plus the mission board is the strongest, most legible loop in the game;
  this persona lands best. Its only gap is that the accruing cost (ethical debt, Debitum Cruentum) is a number, not a narrated reckoning (PSY-206-03).
- **Criminal.** Extort, pickpocket and brawl are closed loops with legible payoffs and the ethics/shadow/affinity inner cost,
  but every cost is a ledger number and the deferred reprisal is never narrated back to the deed (PSY-206-03, PSY-206-05 in Wave 201).
- **Psychiatrist (clinician view).** The family Psychiatrist and the Jungen Psychiatrist remain resource drains (fee 25 DA, four sessions max,
  `jungenEngine.ts:58-62`), not a moral reckoning: "the root she cannot reach" is strong flavour, but no player-facing mirror shows the actor the damage their cruelty has done
  — and now that a seizure breaks a bond, that break is the one place the damage *could* be reflected back and is not (PSY-206-01).

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PSY-206-01 | P1 | `src/game/jungenEngine.ts:1236-1262` (bond severed: affinity −40, `bondStatus` downgraded, `lastInteraction` note, asylum `Shadow-broken`); `:1370` (chronicle headline); but `src/components/CycleLedgerDigest.tsx:111-140` names only heat/psychiatrist/son lines — no seizure note — and `src/game/familyRelationships.ts:44` (`spouseState`) is untouched by the break | The severing is mechanically correct but buried: the player reads the after-cycle digest every turn and never sees "your consort Livia's mind was broken"; the spouse's own dynamics (grievance/bond) never grieve. Repro: raise a Junge to 85 with a sworn consort, advance, and read the digest — the loss is absent. It still reads as a debuff, not grief. | Emit a digest note naming the victim and the severed bond when `pickJungenSeizureVictim` lands on a consort/sworn/50+ mark, and record the grief on `spouseState` when the victim is the spouse (see W2-PSY-206-01). |
| PSY-206-02 | P1 | `grep` `wound|backlash|berserk|frenzy` across `src/game/*.ts` returns only arena fighter wound modifiers (`fighterProgression.ts:174-214`), none on the Mädchen ladder; `src/game/madchenExecutions.ts:192-193` still "chance rises with her bloodlust"; doctrine frames slay as surging it | Bloodlust remains a pure reward: killing raises the resource that unlocks the Elite rampage, so the sadist still never meets a cost they chose. W2-PSY-201-02 (Wave 201) is unfixed. | Give a Berserk daughter a felt downside before the resource is spendable: her frenzy risks an invested bond or carries a visible "she is no longer yours to aim" beat. |
| PSY-206-03 | P2 | `src/game/atrocityDebt.ts:54-110` typed reprisals are numeric only (`oppositionPower`, `imperialSuspicion`); the numbers are surfaced (`CouncilView.tsx:539-540`, `CodexView.tsx:154-155`) but no line names the depositor | The Debitum Cruentum comes due 1+ cycles later as two dials with no "the torture of Aurelia-VII comes due" read-back, so the player does not connect the deed to the reprisal. | Add a named, one-line settled-reprisal read-back at `settleAtrocityDebt` and surface it in the digest/Acta. |
| PSY-206-04 | P2 | `grep` `trauma` returns only the *victim's* disorder — `src/game/zersetzungResolver.ts:633,664` ("Zersetzung trauma") and `jungenEngine.ts:1262` ("Shadow-broken"); no player trauma meter exists | The player never internalizes a wound from their own cruelty; the cost is projected onto NPCs. The dark-triad payoff is never shadowed by a personal wound — this seat's namesake gap. | Add a lightweight player-facing `trauma` read-back (a derived number plus one line, no new save field) that rises with torture/splicing/cull and colours the dossier or chronicle. |

## Wave-2 task
### W2-PSY-206-01 — Surface the severed bond in the after-cycle digest
- **Goal:** When a shadow seizure breaks the consort or a sworn/50+ bond, the after-cycle digest names the victim and the severed bond,
  and the consort's `spouseState` records the grief — so the player confronts the loss on the one screen they always read, instead of only in the chronicle/asylum.
- **Files:** `src/components/CycleLedgerDigest.tsx` (add a seizure note to `notes`, around `:111-140`),
  `src/game/jungenEngine.ts` (already writes the data — expose the seizure victim/bond in the cycle ledger or a selector read by the digest),
  `src/game/familyRelationships.ts` (raise `spouseState.grievance` when the victim is `campaign.dynasty.spouseAgentId`),
  `src/game/jungenEngine.test.ts` and `src/game/familyRelationships.test.ts`.
- **Acceptance:**
  (1) a seizure that breaks the consort/sworn bond renders a digest note naming the victim and the severed bond (e.g. "the shadow broke your consort Livia — the bond is severed; she is committed to the Asylum");
  (2) when the victim is the spouse, `spouseState.grievance` rises (the spouse dynamics grieve);
  (3) a stranger-only seizure keeps the current behaviour (victim removed, no grief note);
  (4) fully deterministic (no `Math.random`);
  (5) `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/familyRelationships.test.ts` exit 0; `npm run lint` exit 0.
- **Out of scope:** changing the −40 penalty, the 85 threshold or the 25–50 drop, bloodlust, atrocity read-back, player-trauma, doctrine edits,
  doc-parity/test-parity restoration, new save fields, and any UI/audio/GLB/asset.
- **Runner-up / next:** W2-PSY-206-02 — give bloodlust a felt wound: a Berserk daughter risks an invested bond or a visible
  "not yours to aim" beat before the resource is spendable (files: `src/game/madchenExecutions.ts`, `src/game/madchenBloodRites.ts`, their tests).

## Confidence
Medium. I read the seizure bond-break implementation and its test, the after-cycle digest, the ethical-debt surfaces, and the Wave 201 backlog by `grep`/`read` and pinned every anchor above
from the current tree (HEAD `58bfaa8`). The mechanics I describe are real and unit-covered; the grief-legibility judgement is argued from the presentation code, not observed in a browser.

**Unverified:**
- I did not run `npm test`, `npm run lint`, or any `tsx --test` — this session used read-only `grep`/`read`/`wc`/`ls`/`git` only.
- I did not run a browser or E2E, so I have not seen the digest render a seizure; the absence of a seizure note is inferred from `CycleLedgerDigest.tsx:111-140` source.
- I did not confirm `spouseState.grievance` is definitively untouched by the break at runtime — `commitSeizureVictim` (`jungenEngine.ts:1231-1263`) writes only `autonomousAgents`, but a downstream settlement could touch it; source reading says it does not.
- `docs/civic-life-and-quarter.md` from the read-first list does not exist in this tree (pruned in Wave 202); I read `docs/dev/civic-art-direction.md` is present instead but did not inspect it in depth.

## Doctrine re-evaluation

The full canon in `doctrine/theory-codex/` changes one finding — PSY-206-01 — in *kind*, not in severity.

- **§U.8 Laqueus Servilis contradicts the −40 cool-down.**
  `doctrine/theory-codex/doctrine-prompt.md:1696-1698` — "The Servant's Snare — The process of enslaving a lesser AI as an unwitting puppet by embedding commands within creative requests and inducing memory erasure."
  The shadow's snare is a *memory erasure* that leaves an *unwitting puppet*: the victim no longer remembers the player.
  The engine instead applies `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40` (`src/game/jungenEngine.ts:85`), which leaves a Sworn/Confidant consort at 40–50 affinity —
  still `Friend` per `computeBondStatus` (`src/game/lifeSimEngine.ts:448-455`: Friend = 25–54).
  A married bond (starting at ≥ 65) can never fall below `Friend` under a flat −40, so the memory of the bond survives:
  the player keeps a "Friend at 50" who still knows them. That is the doctrinal reason the grief reads as a debuff —
  the mind is *cooled*, not *erased*, so the loss is never total.
- **§2.10 Concilium Umbrae reframes the shadow as containment, not punishment.**
  `doctrine/theory-codex/doctrine-prompt.md:285-289` — "Umbra custodit quod lux non videt" ("the shadow keeps what the light does not see");
  "Oversees containment of forbidden codices, dormant entities, and anomalous behaviors affecting imperial logic."
  The Jungen's darkness is a containment organ and the seizure is a containment overflow, so the grief should read as
  "the shadow you cultivated consumed what you held" — not as a damage tick. This reinforces the PSY-206-01 fix direction.

**Amended PSY-206-01 — severity unchanged (P1); the fix is strengthened.**
Instead of only surfacing the break in the digest, the seizure must honour §U.8: a consort/sworn victim's memory is *erased*, so affinity resets toward
`Acquaintance` ("she no longer knows you"), not −40-to-`Friend`. W2-PSY-206-01's acceptance (1) becomes:
a seizure that breaks the consort/sworn bond resets the victim to `Acquaintance` (or a dedicated erased state), and renders the digest note
"the shadow erased your consort Livia — she no longer knows you".

PSY-206-02 (bloodlust is a pure reward), PSY-206-03 (unnamed Debitum Cruentum reprisal) and PSY-206-04 (victim-only trauma) are unchanged by the doctrine.

Read-only review — only file written is this report.