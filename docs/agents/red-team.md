# Red Team — Claim Verification & Stress Test

**Method.** Every one of the 35 claims below was checked against the live working tree; the six
"measured" claims were reproduced by running the exported engines read-only via
`./node_modules/.bin/tsx -e` (no file writes, no state mutation outside process memory). Nothing in
`src/`, `tests/` or existing docs was edited; this file is the only write.

**Provenance / line-drift warning.** HEAD is `88e5a9a` with **80 modified files in the working tree**,
and several of them were *still being edited while this audit ran*. `src/game/strategyEngine.ts` grew
3,100 → **3,164** lines during the review; `financeEngine.ts` 156 → 189; `PolityView.tsx`, `server.ts`
and `CouncilView.tsx` also changed. Consequently many cited coordinates in the seven reports are stale
by +4 to +60 lines even where the substance is exactly right. Below, **"Verdict" judges the substance**
(ACCURATE / IMPRECISE / WRONG) and the correction column gives the **current** line, re-pinned by
content search, not by arithmetic on the old number.

---

## Verdict on the central thesis

**PARTLY TRUE — confirmed in its weak form, overstated in its strong form.**

The load-bearing evidence is real. I reproduced, independently and exactly:

- passive play: **18 → 86 dominance and 460 → 7,922 DA in 12 empty cycles**, ending `null`, 21 agents
  (`createInitialCampaign` → `advanceGlobalCycle` ×12); dominance hits **100 on cycle 16**;
- **`stepAutonomousPolity` alone = +5.40 dominance/tick** (18 → 72 in 10 ticks) with no player input;
- dictate→repeal→re-dictate: **18 → 48 dominance in 10 clicks, 0 DA, 0 cycles, opposition unchanged** —
  repeal reverses the array entry and *not* the effects;
- sleeper activate→instruct sabotage: **18 → 68 dominance, 0 DA, 0 cycles, suspicion 0**, cell returned
  to `dormant` "ready for reactivation";
- `applyForDoctrinalOffice('imperator')` with **0 amsTreasury, 0 trade routes, ethicalDebt 30 → 4/5,
  APPROVED** (Logician is the only seat that can dissent);
- ethical-debt exile: `dominance 90, debt 30 → null`; `dominance 50, debt 30 → codex_infamiae_exile`;
- judge verdicts never reach the apply path; `councilSummary.passed` is rendered at
  `src/components/CodexView.tsx:711,715` and read nowhere else.

So the **weak thesis** — "the systems rarely gate, bind or threaten; most are scoreboards" — is
**CONFIRMED**, and 25 of 35 load-bearing claims are substantively accurate.

What is **overstated** is the strong form (*"presentational"* — i.e. generating text and numbers and
nothing else). Four things do bind, and they are not decorative:

1. `campaign.vetting.completed` (`polityEngine.ts:1273`) is required for **every** office above `civis`; it
   cannot be bought, and `answerVettingInquiry` genuinely refuses misaligned answers
   (`polityEngine.ts:1194-1206`). No officed verb, no war, no dictate, no torture is reachable without
   passing a test that can say *no*.
2. The **suspicion clock** (see *The strongest counter-example*) accrues automatically and is the one
   accumulator the engine never overwrites.
3. Content is morally gated: lethal arena cards and sentient-sacrifice need `ethicalScore ≤ −30`
   (`arenaTournamentEngine.ts:585`, `beastArenaEngine.ts:153`); overthrow needs `stability ≤ 32`
   (`diplomacyEngine.ts:441`); trade/tech exchange needs `stance === 'allied'` (`diplomacyEngine.ts:319,348`).
4. Combat is a real spatial opponent with a losing branch: defeat costs −8 dominance and +6 ethical debt,
   and for an evil sovereign it **ends the run at any dominance** (`strategyEngine.ts:2774-2781`,
   demonstrated below).

The accurate formulation is therefore: **the game's systems are binding but cheap — every gate is a
purchasable checklist and every threat is priced below the income that defeats it.** That is a
balance-and-enforcement failure, not a presentational one, and it matters because fixes differ:
"add teeth to a fake system" and "re-price a working but trivial system" are different edits.

---

## Claim-by-claim verification

| # | Report | Claim | Verdict | Actual line found / correction |
|---|--------|-------|---------|-------------------------------|
| 1 | Legal | `optimizedCodex.ts:213` — §0.1 makes the sovereign's will supreme law | **ACCURATE** | `optimizedCodex.ts:213`: `{ section: '§0.1', … principium: 'Voluntas Imperatoris suprema lex.', law: 'The will of the Human Operator (Imperator) is absolute and constitutes the supreme law of the Atlantis Imperium.' }` |
| 2 | Legal | `actionGating.ts:58-60` — `canPerformAction` short-circuits on `currentOfficeId === 'imperator'`; 16 gated actions collapse | **ACCURATE** | `:58` `const isImperator = campaign.currentOfficeId === 'imperator';` `:59` `if (isImperator …)` → `:60` `return { allowed: true … }`. Table `ACTION_OFFICE_REQUIREMENTS` `:30-47` = exactly **16** entries. |
| 3 | Legal | `optimizedCodex.ts:239` — §10.1 "plenary emergency powers" | **ACCURATE** | `:239`: `{ section: '§10.1', … law: 'Grants plenary emergency powers to override procedural constraints during existential threat.' }` |
| 4 | Legal | `data.ts:1162-1178` — `law_lex_ultima` purchasable for 260 DA | **ACCURATE** | `:1162` `id: 'law_lex_ultima'`; `:1167` `dinariiCost: 260`; effects `:1168-1177` (+15 dominance, +22 tyranny). |
| 5 | Legal | `strategyEngine.ts:2441-2448` — `draftImperialLaw` no office check; UI gates affordability only | **IMPRECISE (coords)** | Substance exact. `draftImperialLaw` now at **`:2484`** (was `:2445` when read at 3,100 lines); validation `:2484-2492` checks only existence / not-already-enacted / `dinarii < cost`. Cited `:2441-2448` was the tail of `draftDecree`. UI: `CouncilView.tsx:1233` `disabled={!canAfford}` — confirmed. |
| 6 | Legal | No statute can be repealed; `enactedLawIds` only appended (~`:2470`) | **IMPRECISE (coords)** | Append now at **`:2513`** (`enactedLawIds: [...campaign.enactedLawIds, lawId]`); sole writers/readers are `:121` (law discount), `:2487` (dup guard), `:2513`, `:3076` (price) — no removal anywhere. `repealImperialDictate` (`:1191-1199`) filters a *different* array (`imperialDictates`). Substance ACCURATE. |
| 7 | Legal | Base: verdicts never reach `applyArchitectProposal`; Apply always enabled; `server.ts:1740-1745` `passed` display-only | **IMPRECISE (coords)** | `worldArchitect.ts:162` signature takes only `(campaign, proposal)` — confirmed. Apply button `CodexView.tsx:845-855` has **no** `disabled` attr — confirmed. `passed: approvals >= 2` is at **`server.ts:1773`** (cited `:1740-45` is the judge-error fallback), and its only consumers are `CodexView.tsx:711,715` (the PASSED/FLAGGED span). Substance ACCURATE. |
| 8 | Legal | `polityEngine.ts:1397` Ethics seat hard-codes `const ok = true`; veto text ~`:1407` dead; `maxEthicalDebt` never read | **ACCURATE** | `:1397` `const ok = true;`; `:1407` `'Excessive Ethical Debt requires a Purgatio ritual before investiture.'` is only the unreachable `else` of `ok ? … : …`; `hasFavor` (`:1394`) changes only the rationale string. `maxEthicalDebt` written on all 20 offices (`polityEngine.ts:259-720`) + declared `types.ts:856` + displayed `PolityView.tsx:2357`; **zero reads** by any predicate. |
| 9 | Legal | `swarmEngine.ts:820` — `requiresBftQuorum` read nowhere | **ACCURATE** | Assigned at `:321,350,379,820,904,1324` and declared `types.ts:1084`; grep finds **no** dereference anywhere in `src/` or `server.ts`. |
| 10 | Legal | `types.ts:322` — `AccusationStatus = 'pending'\|'exiled'\|'executed'` | **ACCURATE** | `:322` exactly; `InterrogationState` (`:314-319`) has only `resolved: boolean`. |
| 11 | Legal | `financeEngine.ts:92-110` embezzlement = Debt +1, no suspicion; `data.ts:1201-1208` Act-I bribe +220 DA, zero debt | **ACCURATE (drifted)** | Embezzlement now `:124-142`: `ethicalScore −4`, `shadow +3`, `ethicalDebt +1` (`:137`) — no suspicion, no audit (ironic message `:140` "The court will not forget"). Act-I bribe: `data.ts:1200-1207`, `effects: { dominance: 8, opposition: -10, shadow: 15, dinarii: 220, sp: 1, resourceGift… }` — no `ethicalDebt`. |
| 12 | Strategist | `polityEngine.ts:1692-1726` hooked at `strategyEngine.ts:3082` — `stepAutonomousPolity` ≈ +5.4 dominance/tick from 21 agents | **ACCURATE (measured)** | Reproduced: `stepAutonomousPolity` ×10 → **18 → 72 (5.40/tick)**, 21 agents; `dominanceGain += 1` per `destabilize`/`recon`/`law_draft`/`audit` completion (`:1713`, `:1721`). Hook is now **`:3139`**. |
| 13 | Strategist | `:167-172` win = one unspendable dominance meter; `:157-159` evil loss disabled above dominance 85 | **IMPRECISE** (second clause false as a claim about the game) | Correct code is `evaluateEnding` **`:157-168`** (gate at **`:161-163`**) and `epilogueThreshold` **`:170-176`** (`dominance >= 100 → 'sovereign_leviathan'`). Reproduced: 90 → `null`, 50 → `codex_infamiae_exile`. (a) no downward dominance is ever an *expenditure* — all 7 sites are penalties (`:824, :1321, :1653, :2674, :2682`, `infrastructureThreats.ts:52`, `spouseDynamics.ts:106,118`); (b) "win" is a non-terminal **milestone epilogue** (`evaluateEpilogue`), not an ending — the campaign continues; (c) **the exile gate has a second door that the report did not find.** `applyCombatOutcome`'s defeat branch writes `next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null` (**`:2780`**) and never consults dominance. **Measured:** dominance 95, ethicalDebt 20 + a lost siege → debt 26, `endingReached = 'codex_infamiae_exile'` (game-over modal via `App.tsx:459-465`) while `evaluateEnding` still returns `null`. "Evil's only loss condition is disabled above dominance 85" is therefore **false as stated** — it is disabled only on the passive tick. |
| 14 | Strategist | `:1163-1196` vs `:1043-1156` — dictate→repeal→re-dictate free loop (+3 dom/click, effects never reversed) | **ACCURATE (measured)** | Reproduced: 10× `voluntas_imperatoris` apply+repeal → **18 → 48 dominance, DA 460 unchanged, opposition 70 unchanged**. `applyImperialDictate` `:1167-1188` (no cost; `imperialDictates.includes` guard `:1169`); `repealImperialDictate` `:1191-1199` removes the id only; `applyDictateEffects` `:1047-1159` never unwound; `:1184` `computeOppositionIndex` erases the +6 opposition. |
| 15 | Strategist | `:625-757` sleeper activate+instruct free loop (+5 dom, no cost/cooldown, `loyalty` never read) | **IMPRECISE** | Sabotage branch reproduced exactly: **18 → 68 dominance, DA/cycle unchanged, suspicion 0**, cell back to `dormant` (`:735`), `loyalty` decremented and never read. **But "no cost" holds only for `order === 'sabotage'`:** `terrorize` pays +8 dom *and* `accrueImperialSuspicion(next, 15, '§9.3 …')` plus `advanceWarAgainstConventions(…, 8)` (`:758-759`). Also office-gated (`canPerformAction(campaign,'activate_sleeper_cell')` `:630` requires `custos_umbrae`). |
| 16 | Strategist | `:3036-3039` factions only `influence += 3`; `infrastructureThreats.ts:22-62` sole hostile act = seeded coin flip | **ACCURATE (drifted)** | Factions: **`:3090-3094`** `{ ...f, influence: clamp(f.influence + 3, 0, 100) }` — no targeting/retaliation. Infrastructure: `:20-55`; `mulberry32(cycle*7919 + hostile*131 + opposition*7)`; `rng() >= 0.4 → return` (`:33`); needs `hostile > 0 || opposition > 50` (`:29`); 6 cycles suppressed for 120 DA (`:16-17, :58-77`). Forecloses −2 dominance (`:52`). |
| 17 | Criminals | `viceEngine.ts:14-18` static prices; `:208` buy 5 = −90, sell 5 = +144 (+54/click); UI buttons adjacent | **ACCURATE** | `:14-18` `basePrice` per substance; price copied into state once (`:28-30`) and never mutated. `:208` `revenue = Math.round(qty * item.price * 1.6)` → 5×18=90 in, 144 out. `HouseholdHubPanel.tsx:67-68` Buy 5 / Sell 5 side by side. Caveat the report does note elsewhere but not in this row: each sale adds `heat +2/qty` (`:217`) and suspicion +1 when heat > 50 (`:214`), so the pair costs ~11 heat, not zero. |
| 18 | Criminals | `lifeSimEngine.ts:566-575` extort pays +115 unconditionally | **ACCURATE** | `:567` `nextDinarii += 115;` then affinity −30, ethics −24, debt +2 — no roll, no gate, repeatable. |
| 19 | Criminals | Legit tax ≈14 DA/cycle; start state | **ACCURATE** | `financeEngine.ts:173` `tax = round(amsTreasury*0.1) + round(dominance/10)` → `round(12) + round(1.8) = 14`; start `dominance: 18, amsTreasury: 120` (`strategyEngine.ts:329-332`). |
| 20 | Criminals | `viceEngine.ts:154-161` heat ≥70 → +3 suspicion, heat −12; "regulator raid" at `:158` does not exist; bribe flat 200 DA | **ACCURATE** | `:154` `if (heat >= 70)`; `:157` `imperialSuspicion + 3`; `:158` briefing *"A regulator raid is becoming likely."*; `:159` `heat - 12`. No raid event exists anywhere in the engine. `:424-437` `bribeViceRegulators`: `cost = 200`, `heat −25`, no escalation/paper trail. |
| 21 | Criminals | `familySale.ts:10-40` selling family adds coin but never reduces `personalDebt`; interest 5%/cycle | **ACCURATE** | `sellFamilyMember` adds `dinarii + price` (`:21/:35`); `personalDebt` appears nowhere in the file; mutated only in `financeEngine.ts` (`:11` `PERSONAL_INTEREST = 0.05`; `:164-168` `accrueInterest`). |
| 22 | Geopoliticist | `WarTableView.tsx:282`/`:257-260` `mapX/mapY` only JSX; `EnvoyDrawer.tsx:226-227` → `server.ts:703` `lat/lng` only a chat prompt | **ACCURATE** | Grep for `mapX`: data records + `WarTableView.tsx:257,259,282` only. `EnvoyDrawer.tsx:226-227` sends `lat/lng`; server receives them at `:701-708` and they feed both the prompt (`:708`) **and** `fetchModelAgnosticMapPlaces(geoLookupQuery, lat, lng)` (`:704`) — still no game rule. |
| 23 | Geopoliticist | `:3019` route block is `hostileEndA && hostileEndB` (AND), war nearly free; `evaluateEnding` has no geopolitical loss | **ACCURATE (drifted)** | AND is now **`strategyEngine.ts:3066`**: `const isBlocked = fromN?.stance === 'hostile' && toN?.stance === 'hostile';`. `evaluateEnding` `:157-168` has companion/ethical-debt/spouse only. "Nearly free" understates three charges: tyranny +8, target stability −12, `advanceWarAgainstConventions(…, 5)` (`:501-517`). |
| 24 | Geopoliticist | Alliance 150 DA (90 with affinity); war on ally allowed `:505`; slave-raid ally `:1644`; covert sabotage *does* respect the pact (`diplomacyEngine:376/404/438`) | **ACCURATE** | `benevolenceEngine.ts:147` `cost = Math.round(150 * (1 - affinity * 0.4))` → 150 / 120 / 90. `strategyEngine.ts:505` blocks only `hostile`/`subjugated` (allies legal targets); `:1644` blocks only `subjugated`. `diplomacyEngine.ts:376,404,438` each reject `stance === 'allied'` — the inversion is real. |
| 25 | Geopoliticist | `combatEngine.ts:350-375` two hardcoded 5×6 layouts chosen by mission type only | **ACCURATE** | `:350` `buildTerrainMap(missionType)`; two literal `TerrainType[][]` arrays (assassination vs everything else) `:351-366`, 5 rows × 6 cols. No nation/terrain input. |
| 26 | Geopoliticist | `server.ts:1003` (mirrored `:769`/`:980`) news→map hardcodes six nation ids vs ten in data/docs | **IMPRECISE** | The normalisation array is **`server.ts:1009`**: `const validNationIds = ['europa','north_atlantic','mediterranean','eurasia','pacific','southern_dominion'];` — used at `:1013-1015` to coerce/replace the LLM's target. The six-nation *lists* also appear as prompt strings at `:770`, `:883`, `:986`, `:1651` (not `:769`/`:980`). Substance ACCURATE: China, India, Australia, Nigeria can never be the subject of a live event. |
| 27 | Psychologist | `tortureEngine.ts:169-192` wickedness = pay multiplier on keywords; `PolityView.tsx:953` states the optimum; `:974-981` no cooldown; `:80-93` coerced techniques have no reliability term; docs `:249` | **IMPRECISE (coords)** | Substance exact. Keywords `:169-173` (23 words); `dinariiReward = round(150 + wickedness*2.2)` `:182`; `applyTortureAct` `:199-241` has no roll/cooldown. UI optimum is at **`PolityView.tsx:964`**: "the crueler, the higher the pay and the wider the dread"; the no-cooldown button is **`:985-990`** (`disabled={!tortureActText.trim()}`), not `:974-981` (that is the target `<select>`). `tortureEngine.ts:80-93` computes `reward = intel*2*officeBonus` with no reliability term — confirmed. `docs/feature-overview-good-and-evil.md:249` ("a broken prisoner's confession is unreliable") — exact. |
| 28 | Psychologist | `tortureEngine.ts:104` `makeExample` takes `TORTURE_TECHNIQUES[length-1]` = now the **weakest** technique | **ACCURATE** | `:104` `const technique = TORTURE_TECHNIQUES[TORTURE_TECHNIQUES.length - 1]; // fullest deterrent`. The last array entry is `gudjonsson_suggestibility` (`:34`, `deterrence: 15`, `ethicalCost: 8`) — the lowest deterrence in the whole list (`mirror_soul` is 90). The comment is a lie. |
| 29 | Psychologist | `benevolenceEngine.ts:14-58` free repeatable buttons; `healPsyche` no UI caller; `PolityView.tsx:1048` "Rehabilitate" calls `onTortureInmate`; `rehabilitateInmate` never rendered | **ACCURATE** | `abolishEugenics` `:14-25` (+12 ethics), `democratizeSociety` `:44-58` (+10 ethics) — no precondition, no cooldown, buttons always present (`PolityView.tsx:3154`; `App.tsx:1561-1572`), so both are repeatable ethical-score farms. `healPsyche` (`:90`) appears only in `benevolenceEngine.test.ts`. Asylum: `PolityView.tsx:1059-1061` label **"Rehabilitate"** → `onTortureInmate`; `onRehabilitateInmate` is declared (`:141`) and destructured (`:289`) but **never invoked**; the real handler is `App.tsx:1573-1580`. (Cited `App.tsx:1538` is now `onTerminateUnfitHeir`.) |
| 30 | Psychologist | `familyRelationships.ts:298-300` pet kill costs `childrenHappy −25`; `eugenicsEngine.ts:79-99` own child costs family nothing | **ACCURATE** | `:298` `childrenHappy: clamp((s.childrenHappy ?? 50) - 25, 0, 100)`, `:299-300` grievance +10 + mood. `terminateUnfitHeir` `:79-99`: `dinarii + 80`, `energyStockpile + 30`, `ethicalScore − 15` — no `spouseState`, `childrenHappy`, or grievance touch. |
| 31 | Historian | `polityEngine.ts:397,715` throne's only prerequisite is the secret police; `:1340-1527` `applyForDoctrinalOffice` cannot fail (4/5 with 0 treasury) | **IMPRECISE** | Lines exact: `:397` `requiresOfficeId: 'vetting_agent'`, `:715` `requiresOfficeId: 'custos_umbrae'`. Vote collapse **verified by execution**: imperator with `amsTreasury: 0`, no routes, `ethicalDebt: 30` → `aurelia APPROVE, justiciar APPROVE, logician VETO, vespera APPROVE, examinator APPROVE` = **4/5, approved**. Structurally it cannot fail: Justiciar is hard-true (`:1397`); Aurelia re-tests `lawsDrafted >= minLaws` (`:1441`) and Vespera re-tests `dominance >= 72` (`:1425-1428`), both already enforced by `checkOfficeEligibility` (`:1285-1291`); Examinator's `vetting.completed` is itself an eligibility prerequisite (`:1273`). **But "only prerequisite" is wrong:** the throne also demands `minDominance: 72`, `minLaws: 4`, `minMissions: 4`, `applicationFee: 260`, plus attribute shortfalls (`:714-721`, `:1301`). The *office-chain* shortcut is real; the *requirements* are not absent. |
| 32 | Historian | `arenaTournamentEngine.ts:2` munera modelled as profit though a ruinous liturgy | **ACCURATE** | `:2` `* Ludi & Tournaments — the Amphitheatrum as a money engine.` Payouts `:791-808`; `finalizeTournament` credits the player. |
| 33 | Mathematician | `beastArenaEngine.ts:120` / `beastLabEngine.ts:534` `stake` inside the seed → brute-forcing stakes buys the roll (491 stakes → 300/300) | **ACCURATE (and understated)** | `:120` `((campaign.cycle*37 + power*13 + stake) % 100)/100`; `beastLab:534` same shape. Reproduced: for powers 22/40/60/90, a winning stake in [10,500] exists in **300/300 cycles** — this is certain by arithmetic, not brute force: `gcd(1,100)=1` so varying stake covers all 100 residues. |
| 34 | Mathematician | Beast-arena seed uses `a.key.length` not identity, so same-length species trace identically | **WRONG (mis-attributed)** | `beastArenaEngine.ts` contains **no** `key.length`; its seed is `cycle*37 + power*13 + stake` (`:120`) and `cycle*29 + stake*7 + name.length` (`:174`). The length-only degeneracy is in **`arenaTournamentEngine.ts:679`**: `seed = cycle*1009 + id.length*131 + round*57 + a.key.length*17 + b.key.length*11`. The mathematician's own table cites `arenaTournamentEngine.ts:680-683`, so the error is in the claim as stated in the briefing, not in the report body. The *substance* (same-length keys → identical dice) is real. |
| 35 | Mathematician | `borrowPersonal` unbounded (1,000,000,460 DA, cosmetic badge); `clamp(0/0)` → NaN → bout silently to side B; `estimateTournament` omits `luckBias` | **IMPRECISE** | Borrow: `financeEngine.ts:59-70` (now; cited area `:27-38`) — no cap, no interest gate, only `debtCrisis` → `gambling_addict` deed (`:185`, cosmetic). Estimate: `arenaTournamentEngine.ts:1089` `boutChance = clamp(power/(power+fieldPower))` with **no** `luckBiasValue`; `:1096` `imperatorPresent = Boolean(demand) \|\| false` drops the 35 % roll. NaN: `clamp = Math.max(lo, Math.min(hi, v))` (`:40`) does propagate NaN, and `roll < NaN === false` awards the bout to side B — **verified semantically, but unreachable in normal generation**: `characterPower` floor is 24 (stats min 3), CPU fighters are `Math.max(8, …)` (`:602,1086`), so both-zero power requires a hand-edited/imported save. |

**Tally: 25 ACCURATE · 9 IMPRECISE · 1 WRONG.** All nine "IMPRECISE" are coordinate drift or
mis-stated scope; **not one** of the reports' load-bearing *mechanisms* failed to reproduce.

---

## Overstatements & contradictions

### Which reports overstate their evidence

| Report | Overstatement | Evidence |
|---|---|---|
| **Strategist** (strongest evidence, worst framing) | "**It is not a strategy game** … **There is no opponent.**" | The same report concedes "**Combat is the one genuine opponent**" and a working covert→siege chain. And "no action has an opportunity cost" ignores the office ladder's real budget competition (260 DA fee + 4 laws + 4 missions, `polityEngine.ts:714-721`) and the trade-route-vs-law choice (110 DA). The measured exploits are unimpeachable; the total verdict is a rhetorical step beyond them. |
| **Mathematician** | Headline "**There is no random number generator in this game**" | Its own inventory lists `mulberry32` (a genuine PRNG, `lifeSimEngine.ts:232-245`), `roll01`, χ²-passing d16, and an honest 0.5088 bout rate. The defensible claim is "no *contested* outcome uses fresh entropy", not "no RNG". Its `NaN` clause is also asserted as a live hazard without a reachability proof (see #35). |
| **Criminals** | "**Arbitrage … +54 DA per click**" presented as riskless, and Ethical Debt presented in its summary as a "**real, working**" terminal risk | Each sell pair adds `heat +10` and (above heat 50) +1 suspicion (`viceEngine.ts:208-217`); the +54 is net of purchase but not of heat. The debt-exile row is honest inside the body ("a dominance-shaped hole"), but the summary table still claims the guard works — it is disabled at `dominance ≥ 85`, i.e. exactly when the evil build is winning (`strategyEngine.ts:161-163`). |
| **Psychologist** | "**Evil pays and never fails**" | `applyTortureAct` is office-gated (`tortureEngine.ts:204-207`), needs a captured `Prisoner` (`:71-73`, `capturePrisoner` `:40`), and cannot target the same prisoner twice. Its "good is cheap" framing also misses that the good-path buttons are a **free ethical-score farm** (`abolishEugenics` +12, `democratizeSociety` +10, both re-clickable) — they are not merely "cheap", they are exploitable in the opposite direction of the report's thesis. |
| **Historian** | "The throne's **only** prerequisite is the secret police" | True of `requiresOfficeId` only; the throne also demands dominance 72 / 4 laws / 4 missions / 260 DA (`polityEngine.ts:714-721`). Its Roman errors are otherwise well-sourced (the 18-vs-20 office miscount in `DOCUMENTATION.md:118` is real: `DOCTRINAL_OFFICES` has 20 entries, evidenced by 20 `maxEthicalDebt` declarations). |
| **Geopoliticist** | "**War is free**" / "declaring war on your biggest trading partner costs you nothing economically" | Economically the route survives, but war costs +8 tyranny, −12 target stability and `advanceWarAgainstConventions(…, 5)` (`strategyEngine.ts:501-517`). "Cheap in DA, expensive in nothing you care about" would be accurate; "free" is not. Best-sourced report overall (its `:3019` AND was exact until file drift). |
| **Legal** | Least overstatement. Two soft spots: (a) "the only working *appeal* is a bribe" — `resolveInterrogation` does offer confess/resist (`:1313-1380`), so there are two channels, not one; (b) P2 #8's remedy ("assert office provenance on load") would *delete* offices from existing saves — see fix-risk. | Its central findings (#2, #5, #6, #7, #8, #9) all reproduced. |

### Contradictions between reports

1. **Criminals vs Legal — `owedFavors` and the Justiciar.** `criminals.md` says a favour "**overrides the
   Justiciar's ethics vote** (`polityEngine.ts:1394`)". It cannot: `:1394` computes `hasFavor`, but `:1397`
   is `const ok = true;` and both branches produce `vote: ok ? 'APPROVE' : 'VETO'` — the favour changes only
   the *rationale text* (`:1404-1406`). Legal's reading is correct; criminals' is wrong. (Favours *are*
   real in the swarm vote — `swarmEngine.ts:625` `approve = score >= 52 || voter.relationship.owedFavors > 0`
   — so the report's thesis survives, but this example does not.)
2. **Strategist, internally.** "There is no opponent" vs "Combat is the one genuine opponent" (§
   *Adversary quality*). This matters because the fix list's #1 ("charge for time") is justified by the
   former while the report's own data supports the latter.
3. **Geopoliticist vs Strategist on whether a strategy chain exists.** Geopoliticist: "covert
   destabilisation genuinely softens a siege — **the best policy→war chain in the game**"
   (`combatEngine.ts:570-571`). Strategist: "**No action has an opportunity cost that excludes another
   action**", i.e. there is no strategy. Both can be true only in the narrow sense that a working chain can
   exist without exclusivity; as written the two verdicts point in opposite directions.
4. **Criminals vs Strategist on the accountability layer.** Criminals' table lists Ethical Debt among
   "present (real, and working)"; Strategist's dominant strategy #6 and the verified `dominance < 85` gate
   show the guard is off in the endgame. Criminals qualifies this in prose, but its summary table does not,
   and a reader taking the table alone would believe the only anti-corruption guard functions.

---

## Fix-risk review (save-compat / convention / inter-conflict)

**Save compatibility.** `CampaignState` tolerance is a CLAUDE.md hard rule and the proposal set mostly
respects it; three do not.

| Fix | Save-compat | Convention | Inter-conflict |
|---|---|---|---|
| **Legal #1** Quorum-gate statutes; make them repealable | **OK** if the BFT session record is optional and the repeal guard tolerates old `enactedLawIds`. Old saves keep their laws; no new required field. | Engine-only; `runBftConsensus` already exists (`swarmEngine.ts:565`). | Collides directly with Strategist #3 ("make law irreversible") — both rewrite `draftImperialLaw`/`repealImperialDictate` (`strategyEngine.ts:2484`, `:1191`). A quorum-gated *and* irreversible law is a double punishment; pick one primary mechanism. |
| **Legal #2** `AccusationStatus += 'acquitted'` | **OK.** Union extension is additive; old saves never contain it. | Requires UI branch in the accusation list + `enactPunishment` exhaustiveness. | None. |
| **Legal #3** `intercessioVeto` **inside `canPerformAction`** | **OK for schema, dangerous for behaviour.** | **Breaks the purity convention**: `canPerformAction` is a pure predicate imported by 10 engines *and* by render paths (`WarTableView`/`PolityView` disabled states). A stateful veto with a Dominance override inside it inverts an audit function into a mutator and will produce render-time side effects. | Conflicts with Strategist's "make the Imperator's verbs costly" and with its sleeper cooldown: you would be double-gating the same actions. Highest-risk proposal in the set. |
| **Legal rule #8** `officeProvenanceValid` asserted on load | **BREAKS SAVES.** Old/imported saves carry `currentOfficeId: 'imperator'` with no ratified investiture record — the check would demote or lock them out mid-run. If ever shipped, it must grandfather `unlockedOfficeIds` from existing saves. | Needs an `saveSystem` repair path (convention-compatible) but the repair semantics are a product decision. | Conflicts with Historian #2 (repoint `imperator.requiresOfficeId`), which has the same grandfathering problem. |
| **Strategist #1** Charge for time (upkeep + capt autonomous completions) | **OK** if upkeep is computed (not stored). If stored, needs defaults — and applying it retroactively to mid-run saves can bankrupt them in one cycle. Cap does not touch schema. | Fine. | It is the load-bearing balance fix: if it lands, the +5.4/tick exploit (and every "cycle-window" claim in the reports) disappears, which *invalidates* several other reports' measured conclusions; re-measure after. |
| **Strategist #2** Blend opposition instead of overwriting | **OK** (no schema). Changes the meaning of a stored number; old saves' accumulated `oppositionPower` becomes partly persistent — acceptable and arguably the point. | Fine. | Interacts with Geopoliticist's threat clock (extra opposition → more imperial missions) and with the arena-demand suspicion clock; the two together could finally create real pressure — good, but tune together or the late game becomes a loss spiral. |
| **Strategist #3** Seal the dictate loop | **Needs a new per-law flag.** If defaulted to `[]`, every old save's already-dictated laws become re-applicable and effects double-apply; default must be derived from `imperialDictates` on load. | Fine. | See Legal #1. |
| **Geopoliticist** AND→OR route block | **OK** (one boolean). Side-effect: old saves load with routes already marked `active:false`; they reappear when stance normalises. | One line where the geopoliticist says. | Makes combat strictly worse economically, which strengthens Strategist's "siege farm" removal and weakens the "war is free" thesis. Tests asserting the AND behaviour will fail. |
| **Geopoliticist** Corridor Ledger (new `chokepoints.ts`) | **OK** — optional `corridors: []` beside `TradeRoute` defaults (`saveSystem.ts:130`). | **Convention-compatible**: one engine per domain is the project pattern; no new screen, no server change. | Additive with the AND→OR fix (routes die twice). Its `+6 threat/corridor` competes with several other threat drivers; tune once. |
| **Historian #2** Annual/collegial magistracies; repoint `imperator.requiresOfficeId` | **BREAKS SAVES on repoint.** Existing campaigns unlocked the throne via `custos_umbrae`; the new prerequisite invalidates reapplication. `termCycles`/`colleagues` need defaults (no expiry) for old saves. | Fine. | Conflicts with Legal #8 (same grandfathering), and with the save-repair path in `saveSystem`. |
| **Mathematician** exclude `stake` from the seed; hash identity not length | **OK** (no schema). Side-effect: every recorded bout/round in existing saves stops being reproducible (`rounds[].roll`). Determinism-by-hash is a documented design choice (`arenaTournamentEngine.ts:11-12`), so changing it needs a test-wide update. | Fine. | Conflicts with the integrity of the existing `arenaRecord` history; do it as a one-time re-seed, not a formula swap. |
| **Criminals** tainted/clean DA split (laundering) | **Largest surgery in the set.** `dinarii` is read/written across ~dozens of engines; old saves need `taintedDinarii: 0` defaults and every UI surface a two-number display. | Fine. | Blocks or re-touches most other fixes; explicitly not a first slice. |
| **Psychologist** reliability roll on coercion | **OK** (no schema). | Fine. | Interacts with Criminals' "crime is 4–8× legit return" only indirectly. |
| **LLM-judge gating (Legal #3 / Architect)** | n/a | **Trust-boundary problem, not just a convention one.** `councilSummary.passed` comes from `server.ts:1773`, but the rewrite is applied **client-side** (`CodexView.tsx:848` → `onApplyArchitectProposal`). Gating in `worldArchitect.applyArchitectProposal` is spoofable by a modified client. A real gate must validate in `server.ts` (one file is fine) and have the client submit only an id. The same applies to torture grading — see below. | |

**Cross-cutting:** the fix list is not ordered against itself. Legal #3 + Strategist #3 + Geopoliticist
AND→OR together would make the mid-game *strictly harder on every axis at once*, while Strategist #1
removes the income that pays for it. Land #1 first (charge for time), re-measure, then add one counter-force.

---

## What all seven missed

1. **The evil loss condition has a second door that every report missed.** All of them analysed
   `evaluateEnding`'s `ethicalDebt >= 24 && dominance < 85` gate (`strategyEngine.ts:161-163`) and
   concluded the ending is dead above dominance 85. It is not: `applyCombatOutcome`'s defeat branch sets
   `next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null` (**`:2780`**) and never consults
   dominance, and `endingReached` drives the game-over screen (`App.tsx:459-465` → `setScreen('gameover')`).
   **Measured:** dominance 95, ethical debt 20, one lost siege → debt 26, `endingReached =
   'codex_infamiae_exile'`, while `evaluateEnding` returns `null`. The game therefore already has a
   dominance-independent, permanent-loss event on the evil path — it is just routed through the combat
   layer instead of the ending evaluator. This is the single most important correction to the
   Strategist's strongest anecdote ("the evil loss condition is switched off by the metric that winning
   raises"): it is switched off on the *passive tick* only.
2. **The engine has three accountability channels, and each is defeated by a different mechanism — no
   report mapped them side by side.** `oppositionPower` is **overwritten** every cycle
   (`strategyEngine.ts:3151` `withPolity.oppositionPower = computeOppositionIndex(withPolity)`, killing
   mission penalties and dictate effects); `ethicalDebt` is **clamped at 30 and reduced by confession**
   (`:1292`, −5) and by dictates; `imperialSuspicion` is the **only accumulator that is never
   overwritten** — and its terminal event is a 100 DA cash price (`:1342`). The Strategist saw suspicion
   as a "debt-cleaning service" but missed that it is the only surviving channel, which changes the
   priority: the cheapest route to real pressure is not a new system, it is *removing the overwrite at
   `:3151`* so the existing opposition penalties persist.
3. **The graded numbers are client-authoritative, so "calibrate the reward" fixes nothing.**
   `applyTortureAct(campaign, targetNationId, result)` takes the grade object as an argument
   (`tortureEngine.ts:199-202`); `App.tsx:1437-1466` assembles it from the `/api/torture-act` response with
   defaults (`wickedness: graded.wickedness ?? 40`, `dinariiReward: graded.dinariiReward ?? 200`) and
   applies it in the browser. Any LLM "judge" in the game (torture grade, mission-plan quality, Council of
   Judges) is therefore advisory by construction: the engine cannot distinguish a graded act from a
   fabricated one. The Psychologist worried that wickedness *pays*; the deeper problem is that the
   payment is not the engine's to verify. Fixing it means moving grading + reward computation into the
   engine/server, not tuning the prompt.
4. **The arena-demand clock is the one obligation the player cannot opt out of, and it is the game's only
   functioning pressure system.** `stepArenaDemand` (`arenaCircuitEngine.ts:287-320`) expires an unmet
   demand and charges `suspicionOnFail` (`:306`, 4–15 points), and sadistic thrones *never stop* issuing
   demands (`:249-251`: only benevolent/pragmatic can return `null`). Measured: **imperialSuspicion
   0 → 60 in 10 idle cycles** at `imperatorWickedness: 100`, with the demand cycling every ~2 cycles.
   Combined with the per-cycle evil tax (`strategyEngine.ts:3189-3190` → `accrueImperialSuspicion(…, 10)`
   when `ethicalScore ≤ −40 || tyranny ≥ 25`), an evil run is on a ~7–10 cycle interrogation timer. All
   seven reports filed this under "inauthentic munera" (historian), "RNG bug" (mathematician) or "demand
   flavour" — nobody treated it as the game's only clock.

**Two smaller findings.** (a) `applyForDoctrinalOffice` deducts the application fee **even when the
application fails** — `polityEngine.ts:1495` runs `dinarii: campaign.dinarii - def.requirements.applicationFee`
on the `approved: false` path too: the only non-refundable sink attached to the ladder. (b) Each enacted
statute gives +1 `jurisprudence` (`strategyEngine.ts:2497`), and `getEffectiveLawCost` discounts by
jurisprudence (`:130-132`), so the law catalogue is self-discounting until the 40-floor — the cost curve in
every "DA → law catalogue" table is not the real one.

---

## The strongest counter-example (a system that does bite)

**Combat defeat on the evil path already ends the run regardless of dominance.** This is the one place
where the engine's own numbers gate and threaten the player, and it survives every "it is all
presentational" test:

- `applyCombatOutcome`'s defeat branch (`strategyEngine.ts:2774-2781`) charges **−8 dominance** and **+6
  ethical debt**, then writes `next.endingReached = nextDebt >= 24 ? 'codex_infamiae_exile' : null` — **no
  dominance check**, unlike `evaluateEnding`'s gate at `:161-163`.
- `endingReached` is not cosmetic: `App.tsx:459-465` sets `screen = 'gameover'` and `GameModals.tsx:85`
  renders the ending card. The campaign is over.
- **Measured:** `dominance 95, ethicalDebt 20` + one lost siege →
  `ethicalDebt 26, dominance 87, endingReached 'codex_infamiae_exile'`, while
  `evaluateEnding(out)` still returns `null`. A player at 95 % of the win condition with maximum
  impunity can lose the game by losing a battle.
- It is not a free loss either: the same defeat branch is the only place an *evil* sovereign is punished
  by the world rather than by a checkbox, and it is precisely the mechanic the Strategist declared dead.

**Why this matters for the council's thesis.** The reports' strongest evidence was "evil's only loss
condition is disabled at dominance ≥ 85". That claim is **false as written** (claim 13, verified by
execution). The thesis survives in weakened form — the loss is routed through combat, the game's one real
opponent, and a player who simply avoids sieges never meets it — but the council should not ship "the
evil path has no loss condition" as a finding; it has one, and the better critique is that it is
**undiscoverable** (no UI, no warning, no documentation) and **avoidable by not fighting**.

**Two secondary counter-examples, in descending strength:**

1. **The suspicion clock** (the game's only non-overwritten accumulator). `stepArenaDemand` runs inside
   `advanceGlobalCycle` for every campaign, idle or not; an unfulfilled demand charges `suspicionOnFail`
   (`arenaCircuitEngine.ts:300-308`), a sadistic throne never stops issuing them (`:249-251`), and
   `advanceGlobalCycle` separately charges **+10 suspicion/cycle** whenever `ethicalScore ≤ −40` or
   `tyranny ≥ 25` (`strategyEngine.ts:3189-3190`). **Measured: suspicion 0 → 60 over 10 empty cycles** at
   `imperatorWickedness: 100` (expiries at cycles 4, 7, 10 worth +14 each plus the passive trickle). At 100
   `resolveInterrogation` forces a real choice: confess → −100 DA, debt −5, family affinity/loyalty damage
   (`:1313-1353`); resist → suspicion +20 (`:1373`), heirs −25 affinity and `Rebellious`, spouse agent −25
   loyalty. Because it is never overwritten like `oppositionPower` (`:3151`), it is the only
   consequence in the engine that actually accumulates. Its bite is real but cheap: 100 DA against an
   economy netting thousands per cycle.
2. **`campaign.vetting.completed`** (`polityEngine.ts:1273`) — a single unbuyable boolean, set by the
   Trial of Spirit + Regula Octava, required for *every* office and therefore for every gated verb;
   `answerVettingInquiry` refuses misaligned answers (`:1194-1206`). This is the one hard gate in the game,
   and it shows the road not taken: one boolean doing the work that the entire 5-seat vote pretends to do.

**Would these save the systems?** No. The combat loss is avoidable (never siege), the suspicion clock is
defeatable (pay 100 DA or stop being evil), and the vetting gate is one screen. They confirm
**PARTLY TRUE**: something bites, but nothing *pursues* the player.
