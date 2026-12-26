# Wave 201 — Psychologist + Player Personas (+17–18) Review

## Verdict
**Conditional pass — the dark-triad *payoff* lands; the *inner-cost* half does not yet.**
A criminal or Machiavellian player gets real, legible agency:
`manipulate` is a genuine coercion (paid from the victim's own purse, once per citizen per cycle, `src/game/lifeSimEngine.ts:576-616`),
and the Jungen mission board offers five covert methods whose expected net stays within 10% of the mean
— talk 9.43, extort 9.13, intimidate 8.48, hire actors 8.91, destroy character 9.00 DA — so no method dominates (`src/game/jungenMissionBoard.ts:163-164`).
The costs are all present in code — ethics −11, ethical debt +1, affinity −6, shadow +6, a deferred Debitum Cruentum queue,
and a darkness meter that seizes control at 85 — but they are numeric dials the player does not *feel*.
Three things keep the dark-triad fantasy one-directional:
- **Bloodlust is a reward, not a wound.**
  Doctrine frames it as a treasure that "sharpens a daughter rather than sickening her", and slay *surges* it (`doctrine/atlantis-maedchen.md`);
  the chance to land a kill actually *rises* with bloodlust (`src/game/madchenExecutions.ts:192-193`).
- **The one "lose control" beat self-resolves.**
  A shadow seizure strikes an interchangeable "nearest" target and refunds 25–50 darkness (`src/game/jungenEngine.ts:56,81-82`),
  so the player loses nothing they chose.
- **"Trauma" is booked only on NPCs.**
  The engine's only `trauma` tokens are the victim's asylum disorder "Zersetzung trauma" (`src/game/zersetzungResolver.ts:633,664`);
  the player carries no personal wound.

Grade: **B / conditional pass.** The payoff is genuinely satisfying;
the seat's one demand is to make the cost a wound with a name rather than a debuff with a number.

## Evidence inspected
Read-only commands actually run this session (no test, no browser, no tsc):
- `git rev-parse HEAD` → `2ba39527e07f25e052c2d1b8aedccfdc5d053f32` — the Wave 200 close commit, one on top of the stated c6f037b;
  `git log --oneline -5` shows `2ba3952 docs: close Wave 200`, `c6f037b feat: integrate civic 3D Imperium staging (Wave 200)`.
- `wc -l` measured: `doctrine/atlantis-jungen.md` 77 lines, `doctrine/atlantis-maedchen.md` 38,
  `src/game/jungenMissionBoard.ts` 1336, `src/game/lifeSimEngine.ts` 2381.
- `grep` across `src/game/*.ts` for `bloodlust|darkness|trauma|ascetic|sadism|atrocity|ethics|bond`;
  and across `src/game/lifeSimEngine.ts` for `manipulate|Ethical Debt|Infamia|shadow`.
- `ls src/game/*.ts` enumerated the engine fleet; the inner-cost systems live in
  `morality.ts`, `moralCompass.ts`, `atrocityDebt.ts`, `asceticEngine.ts`, `jungenEngine.ts`, `madchenExecutions.ts`, `familyPsychiatrist.ts`, `lifeSimEngine.ts`.

Files read in full: `doctrine/atlantis-jungen.md`, `doctrine/atlantis-maedchen.md`,
`src/game/morality.ts` (46 lines), `src/game/moralCompass.ts` (86), `src/game/atrocityDebt.ts` (111).
Files read by region: `src/game/asceticEngine.ts` (header), `src/game/jungenEngine.ts` (1–90, seizure region),
`src/game/jungenMissionBoard.ts` (1–120, method table, settlement), `src/game/lifeSimEngine.ts` (520–640).

Executed-evidence anchors (each verified by reading the line):
- `src/game/lifeSimEngine.ts:576-616` — `manipulate`: once-per-citizen-per-cycle guard at `:580`,
  dry-purse refusal before any write at `:592`; success books the victim's own `min(55, dinarii)`.
- `src/game/lifeSimEngine.ts:611` — exact copy: `You subtly manipulated ${agent.name} into granting an Owed Favor and ${purse} DA (-11 Ethical Score, -6 Affinity, +1 Ethical Debt, +1 Persuasion).`
- `src/game/lifeSimEngine.ts:608` — exact copy: `24 unpaid manipulations reach Infamia.`
- `src/game/lifeSimEngine.ts:748-750` — `manipulate | pickpocket | extort` add `campaign.alignment.shadow + 6`.
- `src/game/lifeSimEngine.ts:782-788` — extort writes an `Exemplum Infamiae` chronicle entry ("Fear now precedes their footsteps").
- `src/game/morality.ts:23-27` — `moralAlignment`: evil at `ethicalScore <= -30`, good at `>= 30`, else neutral.
- `src/game/moralCompass.ts:17-24` — sigil `eclipse` "Umbra Shadow" (−12) and `trident` "Naval Ruthlessness" (−6) let a dark-triad player *start* evil-leaning.
- `src/game/atrocityDebt.ts:54-110` — `settleAtrocityDebt` applies typed reprisals for all six families → `oppositionPower` and `imperialSuspicion`.
- `src/game/jungenEngine.ts:56` — `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85`; `:81-82` — drop 25–50; `:1231` — `checkJungenShadowSeizure`.
- `src/game/jungenEngine.ts:58-62` — `JUNGEN_PSYCHIATRIST_MAX_SESSIONS = 4`, fee 25 DA (`:66-68`).
- `src/game/jungenMissionBoard.ts:124-231` — method table: costs 0/0/0/25/24 DA, darkness 5/4/6/8/12, heat 2/5/8/6/12.
- `src/game/jungenMissionBoard.ts:163-164` — expected-net balance (9.43/9.13/8.48/8.91/9.00 DA), "no method dominates".
- `src/game/jungenMissionBoard.ts:100-104` — heat lock 80, penalty 0.002/pt, chance floor 0.05.
- `src/game/asceticEngine.ts:24-58` — Vow of Alms 30 DA/8 Auctoritas, Empty Cup 0/5, Cold Lamp 10/3; 3-cycle streak → "Ascetic" + stipend.
- `src/game/zersetzungResolver.ts:633,664` — the only `trauma` tokens in the engine are the *victim's* asylum disorder.

## Findings
**What is already strong (keep).**
The coercion loop is real and closed: `manipulate` debits the victim's own purse and refuses on a dry purse *before* ethics, favour or persuasion move
(`src/game/lifeSimEngine.ts:580,592,611`).
The mission board's five methods are tuned so none dominates (`jungenMissionBoard.ts:163-164`);
heat is a live constraint (locks the board at 80 and shaves every method's chance by 0.002 per point, `:100-104`);
and patronage pays in favour/silence/perks, each with a reader.
The darkness scale sharpens Zersetzung erosion (`1 + max(0, darkness−10)×0.003`, `zersetzungResolver.ts:186-189`) and interrogation yield,
both unit-tested (`jungenBelief128.test.ts`, `jungenInterrogation131.test.ts`).
The Debitum Cruentum is a genuine deferred-consequence queue covering all six reprisal families (`atrocityDebt.ts:54-110`),
and the moral compass lets an evil player start evil (`moralCompass.ts:17-24`).

**Persona read-through (merged 17–18 briefs).**

- **Sadist / wicked gamer.** The Mädchen bloodlust ladder plus the arena verdicts (slay / spare / humiliate) give the sadist the full verb set,
  and the Jungen torture–interrogation–splicing chain plus the Torture Dungeon give the covert sadism.
  But bloodlust is a pure reward (PSY-201-01) and the one brake — the shadow seizure — self-resolves on an interchangeable victim (PSY-201-02),
  so the sadist never meets a cost they chose.
- **Machiavellian.** `manipulate` plus the mission board plus Zersetzung is the game's strongest, most legible verb loop:
  a full covert toolkit with patronage (favour/silence/perks), belief erosion, and council-rival influence.
  This persona lands best; its only gap is that the accruing cost (ethical debt, Debitum Cruentum) is invisible until a hard gate (PSY-201-03).
- **Criminal.** Extort, pickpocket and brawl are closed loops with legible payoffs and the ethics / shadow / affinity inner cost,
  but every cost is a number on a ledger (PSY-201-05) and the deferred reprisal is never narrated back to the deed (PSY-201-03).
- **Psychiatrist (clinician view).** The family Psychiatrist (`src/game/familyPsychiatrist.ts`) and the Jungen Psychiatrist
  (`jungenEngine.ts:58-62`, fee 25 DA, four sessions max) are resource drains, not a moral reckoning:
  "the root she cannot reach" is strong flavour, but no player-facing mirror shows the actor the damage their cruelty has done to themselves.

| ID | Sev | Evidence (`file:line` or measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| PSY-201-01 | P1 | `doctrine/atlantis-maedchen.md` ("sharpens a daughter rather than sickening her"; "**slay** surges it, **spare** settles it"); `src/game/madchenExecutions.ts:192-193` (chance rises with bloodlust); `src/game/madchenBloodRites.ts` (Fourth Blood needs ≥ 90) | Bloodlust is a reward, not a cost: killing raises the very resource that unlocks higher rungs and the Elite rampage. Repro: slay every arena verdict and watch bloodlust climb toward Berserk — the only brakes are the keeper fee and the heat lock, neither a *felt* consequence. The sadist's "inner cost" half never lands. | Give a Berserk daughter a felt downside before the resource is spendable: her frenzy must risk something the player invested in (a family member, a sworn bond, a patron's favour) or a visible "she is no longer yours to aim" beat. |
| PSY-201-02 | P1 | `src/game/jungenEngine.ts:56` (threshold 85), `:81-82` (drop 25–50), `:1231` (`checkJungenShadowSeizure`); victim "nearest" selection `:1125-1160` | The one implemented "lose control" beat lands on an interchangeable target — a brother, a guard, a random citizen — and self-resolves via the darkness refund. Repro: raise darkness to 85 and advance a cycle; the player loses nothing they chose, so the doctrine's "the shadow took him" is felt as a debuff, not a grief. | When a sworn/50+ bond or a gang brother is in reach, make the seizure break *that* relationship (affinity −40, `bondStatus` downgraded, victim named in the chronicle); fall back to nearest-citizen only when none is in reach. |
| PSY-201-03 | P1 | `src/game/atrocityDebt.ts:30-52` (deferred, due 1+ cycles later); `src/game/lifeSimEngine.ts:608` (+1 debt per manipulate, Infamia at 24); `src/game/strategyEngine.ts:236` (`ethicalDebt >= 24 && dominance < 85` → Infamia exile) | The atrocity payoff is immediate (+DA/+favour/+shadow) but the reprisal arrives later as two numeric dials (`oppositionPower`, `imperialSuspicion`) with no diegetic read-back naming the deed. The player does not connect cause to cost. | Add a one-line settled-reprisal read-back at `settleAtrocityDebt` that names the depositor ("the torture of Aurelia-VII comes due: her house petitions the Concilium") and surface it in the cycle report/Acta. |
| PSY-201-04 | P2 | `grep` for `trauma` across `src/game/*.ts` returns only `src/game/zersetzungResolver.ts:633,664` (victim's asylum disorder); no player trauma meter exists | The player never internalizes a wound from their own cruelty; "trauma" is projected onto NPCs. The dark-triad payoff is never shadowed by a personal cost — this seat's namesake gap. | Add a lightweight player-facing `trauma`/`atrocity` read-back (a derived number plus one line, no new save field) that rises with torture/splicing/cull and colours the dossier or chronicle. |
| PSY-201-05 | P2 | `src/game/lifeSimEngine.ts:611` (manipulate −6 affinity), `:616` (detection −16), brawl win −18 (`:640` region); `swear_bond` grants +20 affinity/+8 ethics/+1 favour at ≥ 50 affinity (`:563-575`) | Breaking a sworn bond through cruelty is a flat number; there is no bond-break event, no grief beat, no Forum/family consequence. Bonds are cheap to betray and cheap to re-earn. | Emit a `bond_break` chronicle entry when a 50+ affinity relationship falls below the sworn threshold through a cruelty verb, and downgrade `bondStatus` with one line of visible consequence. |

## Wave-2 task
### W2-PSY-201-01 — Make the shadow's cost a wound, not a debuff
- **Goal:** When a Junge shadow-seizes, the victim is the player's most-invested proximate bond
  (a sworn/50+ affinity citizen, a gang brother, a spouse, or a family member when in reach),
  and the seizure writes a named chronicle and a bond/grief cost the player feels —
  instead of an interchangeable "nearest" target and a bare 25–50 darkness refund.
- **Files:** `src/game/jungenEngine.ts` (`checkJungenShadowSeizure` at `:1231`, victim selection `:1125-1160`),
  `src/game/familyRelationships.ts` and `src/game/lifeSimEngine.ts` (bond affinity / `bondStatus` write-back),
  `src/game/jungenEngine.test.ts` and `src/game/jungenProof118.test.ts`, `doctrine/atlantis-jungen.md` (one sentence),
  `docs/gameplay-complete-guide.md` (one paragraph).
- **Acceptance:**
  (1) a seizure whose reach includes a sworn/50+ bond or a gang brother breaks that relationship — affinity −40, `bondStatus` downgraded, the victim named in the chronicle;
  (2) with no invested target in reach it falls back to the current nearest-citizen behaviour;
  (3) fully deterministic (seeded hash, no `Math.random`);
  (4) `./node_modules/.bin/tsx --test src/game/jungenEngine.test.ts src/game/jungenProof118.test.ts` exit 0; `npm run lint` exit 0;
  `npm run --silent test:parity` green after the lead's manifest refresh.
- **Out of scope:** changing the 85 threshold or the 25–50 drop range, the Psychiatrist session loop, Mädchen bloodlust,
  any UI/audio/GLB/asset, new save fields, and the mission-board method table.
- **Runner-up / next:** W2-PSY-201-02 — surface `settleAtrocityDebt` reprisals as a named diegetic line
  ("the torture of X comes due") in the cycle report so the deferred cost is legible
  (files: `src/game/atrocityDebt.ts`, the cycle-report component, `atrocityDebt.test.ts`).

## Confidence
Medium. I read the doctrine, the engines and their tests by `grep`/`read` and pinned every anchor above from the current tree (HEAD `2ba3952`);
the mechanics I describe are real and unit-covered.
The grade is conditional because the inner-cost *wiring* is provably present while the *felt* consequence is a judgement
I can only argue from source and doctrine, not observe in play.

**Unverified:**
- I did not run `npm test`, `npm run lint`, `npm run test:parity`, or any `tsx --test` — this session used read-only `grep`/`read`/`wc`/`ls`/`git` only.
- I did not run a browser or E2E; the Wave 200 synthesis (`docs/gamedev-team/wave-200/00-synthesis.md`) reports 320/320 unit,
  parity OK, lint 0 and five proofs green, but I did not re-execute them.
- I did not observe the shadow-seizure victim selection in a live save; the "nearest" behaviour is inferred from
  `src/game/jungenEngine.ts:1125-1160` source, not a trace.
- I did not verify an exact `bondStatus` downgrade threshold, because no bond-break path exists today (PSY-201-05);
  the −40 affinity figure in the task is a proposal, not a measured baseline.

Read-only review; no app/tests/git changes; only file written is this report.