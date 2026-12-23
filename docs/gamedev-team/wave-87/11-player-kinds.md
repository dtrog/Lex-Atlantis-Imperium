# Wave 87 — Player Kinds Review

## Verdict

**Conditional pass — grade B− (breadth strong; one kind has no loop at all).** Five of the seven kinds have a repeatable verb, a cost, and a name the world uses: the sadist (10 graded torture techniques, a once-per-cycle atrocity, arena humiliation), the Machiavellian (8 propaganda + 11 Zersetzung techniques, standing operative orders), the eugenicist (trait standard, terminate/enslave, genetic experiment), the tyrant (imperial dictates, terror doctrine at tyranny 25, fear read at 0.25 weight) and the role-player (authored civic duties and five authority audiences). Two kinds do not survive contact with the code: the **vice/crime addict's** own verb costs −2 ethics and +8 habit and returns nothing but a sentence, and the **ascetic** has a creation-screen card (+18 ethics) with no further verb, state, reward or title. The fix that most widens who the game is for is giving the ascetic a costly, voluntary, repeatable observance loop that pays back a distinct identity and a civic reward (W2-PK-01); runner-up is giving the vice dose a real high.

- Strongest: the sadist loop — breadth, honest cost, and the brand is read back by two crowd systems.
- Weakest: the ascetic (no verb at all), then the vice habit (all cost, no high).
- Pass condition: PK-01 and PK-02 fixed; PK-03 is the identity-honesty debt.

### Coverage at a glance

| Kind | Repeatable verbs | Honest trade-off | Identity | Call |
| :--- | :--- | :--- | :--- | :---: |
| Sadist | 10 torture techniques; example-making; once-per-cycle graded act; arena humiliation | ethics, tyranny, shadow, atrocity debt, halved coercion yield | "Torturer" / "Showman of Shame", crowd chant | Support |
| Vice / crime addict | take a dose; treat addiction (150 DA) | −2 ethics, +8 habit, withdrawal reset — **no benefit** | none | Broken: no high |
| Tyrant | imperial dictates; terror doctrine; fear state | fear, treason charge, heir misrule | Iron Tyranny tile; title from ethics only | Support, misnamed |
| Machiavellian | 8 propaganda + 11 Zersetzung techniques; standing operative orders | DA, shadow, deeds, target backlash | "Zersetzer" / "Propagandist" | Support |
| Eugenicist | trait standard; terminate; enslave; genetic experiment | ethics −15 and worse, atrocity debt, remains records | "Eugenicist" / "Familicide" | Support |
| Ascetic | **none after creation** | +18 ethics, stats, jurisprudence once | trait text in the Codex only | Missing |
| Role-player | civic duty choices; five audiences; dynasty | XP / trust / ethics per choice | house name; deeds ledger | Good content, no claimed identity |

### Ranked widening fixes

| Rank | Fix | Kind it adds | Size | Why this rank |
| :---: | :--- | :--- | :--- | :--- |
| 1 | W2-PK-01 Ascetic Observances | ascetic — the missing kind | new engine + one UI block + save normaliser | Only kind with zero verbs; turns a creation card into a loop |
| 2 | PK-02 "the high" | vice / crime addict | one function branch + one test | Cheapest way to make an existing verb an honest choice |
| 3 | PK-03 reign-style label | tyrant (and every other kind) | one pure helper + one Codex line | Gives the tyrant's conduct a name not borrowed from ethics |
| 4 | PK-04 Hegemon dark-arts objective | Machiavellian, sadist, eugenicist | one objective in progressionGuide | Removes the stage-5 discovery cliff |
| 5 | PK-05 brand echo | sadist, Machiavellian, eugenicist | aiContext + audience prompt + mood line | Makes the name the world gives you answer back in speech |
| 6 | PK-06 declared ambition | role-player | types + creation or first audience + Codex | Adds the self-authored identity the world can quote |

## Evidence inspected

- **Docs (working tree, dirty, read in place):** `CLAUDE.md`; [README.md](../README.md); [LEARNINGS.md](../LEARNINGS.md) lines 150–243 (Wave 74 queue and follow-up waves); [feature-overview-good-and-evil.md](../../feature-overview-good-and-evil.md); [gameplay-complete-guide.md](../../gameplay-complete-guide.md); [family-relationships.md](../../family-relationships.md); [eugenics-doctrine.md](../../eugenics-doctrine.md); [zersetzung-and-propaganda.md](../../zersetzung-and-propaganda.md); [servitude-and-the-slaver.md](../../servitude-and-the-slaver.md); [arena-breeding-gambling.md](../../arena-breeding-gambling.md) (intervention and humiliation sections); baseline [wave-74/11-player-kinds.md](../wave-74/11-player-kinds.md).
- **Vice / crime:** `src/game/viceEngine.ts` 1–215, 380–480, 640–660; `src/game/saveSystem.ts` 820–880; `src/game/types.ts` 270–280, 1831, 3010–3012; `src/components/HouseholdHubPanel.tsx` 90–110, 280–310, 615–660; `src/components/RiteOfConsequence.tsx` 90–120.
- **Sadist:** `src/game/tortureEngine.ts` 1–400; `src/game/deedsEngine.ts` 1–95; `src/game/worldRites.ts` 130–140, 200–215, 625–640; `src/components/CombatArena3D.tsx` 1465–1475; `src/game/raceEngine.ts` 925–935.
- **Machiavellian:** `src/game/propagandaEngine.ts` 30–120, 180–370; `src/game/operativeEngine.ts` 1–310; `src/game/actionGating.ts` full.
- **Tyrant:** `src/game/doctrineStance.ts` full; `src/game/npcSentiment.ts` 25–70; `src/game/imperatorTemperament.ts` full; `src/game/imperialDictates.ts`; `src/game/strategyEngine.ts` 195–210, 1350–1370, 2430–2450; `src/game/stateSecurityEngine.ts` 70–80.
- **Eugenicist:** `src/game/eugenicsEngine.ts` 1–210; `src/game/eugenicsGeneticsEngine.ts` 1–60; `src/game/benevolenceEngine.ts` (export list); `src/components/PolityView.tsx` 5125–5230.
- **Identity / guidance:** `src/game/lifeSimEngine.ts` 40–110, 395–445, 490–570; `src/game/progressionGuide.ts` 118–140, 278–310, 599–760; `src/game/aiContext.ts` 85–100; `src/game/audienceEngine.ts` 1–170, 320–420; `src/game/civicRoleEngine.ts` 160–175, 885, 1130–1145; `src/components/CodexView.tsx` 160–175, 1060–1100; `src/components/PolityView.tsx` 2040–2060.
- **Commands actually run:** `git log --oneline -20` (newest `ba28d8e`, "feat: add asylum systems, madchen operations, and expand combat arena features"); `git status --short`; `git diff --stat` (54 files dirty from other agents — untouched); `grep -rn "ascetic" docs --include='*.md' | grep -v gamedev-team` → only gameplay guide `:22`, `:30`, `:470`; `grep -rn "playerAddiction" src` → consumers in PK-02; `grep -rn "computeBrands" src` → three consumers in PK-05; `grep -rn "playerKind\|playstyle" src` → 0 hits; `grep -rln "tyranny" src/game` → includes doctrineStance, strategyEngine, npcSentiment, stateSecurityEngine, worldRites; `wc -l` on this report.
- **Not run:** no `npm test`, `npm run build`, E2E, Chrome, Blender or live LLM audience (the seat brief allows source + docs reading only); no runtime state diff.

### Overlap guard

- Dark-triad psychology and "does villainy feel good" belong to seat 17; this report only asks which kind has which verb loop.
- Crime's sources, sinks and prices belong to seats 12/16; here vice is judged only on whether its own verb has a payoff.
- Intermittent reinforcement and feedback psychology belong to seat 03; no schedule is proposed here.
- Propaganda / Zersetzung fidelity belongs to seats 14/15; their menus are cited only as the Machiavellian verb.
- Asylum and psyche fidelity belong to seat 18; only its eugenics and Zersetzung hooks are referenced.

## Findings

Sev: P0 crash/data-loss/exploit · P1 breaks the primary loop · P2 real but recoverable or identity/test-truth. `KEEP` rows are strengths, not gaps.

| ID | Sev | Evidence `file:line` or copy | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| KEEP-01 | — | `src/game/tortureEngine.ts:35–48`, `:77–123`, `:311–363` (one per cycle at `:329`) | **Already strong — the sadist is the best-served kind.** Ten graded techniques; a free-text graded act once per cycle; coercive interrogation halves the intelligence yield but pays; every path charges ethics, tyranny, shadow or atrocity debt, and brands the deed. | Protect; no change this wave. |
| KEEP-02 | — | `src/game/propagandaEngine.ts:37–45` (8 techs), `:57–84` (11 Zersetzung), `:116`; `src/game/operativeEngine.ts:161` | **Already strong — Machiavellian.** Public and covert technique menus plus Wave 80 domestic tiering and Wave 81 standing operative orders that act autonomously. | Protect. |
| KEEP-03 | — | `src/game/eugenicsEngine.ts:41–55`, `:81–110`; `src/game/eugenicsGeneticsEngine.ts:16`, `:46` | **Already strong — eugenicist.** Set the trait standard, design offspring, grade skulls, terminate or enslave, experiment; each writes deeds and atrocity debt. | Protect. |
| KEEP-04 | — | `src/game/doctrineStance.ts:18–20`; `src/game/strategyEngine.ts:1361`; `src/game/npcSentiment.ts:48`; `src/game/imperialDictates.ts:47` | **Tyrant has teeth.** tyranny ≥ 25 switches doctrine to terror and adds a treason charge; fear reads tyranny at 0.25 weight; dozens of imperial dictates are the decree verb. | Protect; PK-03 is naming, not mechanics. |
| KEEP-05 | — | `src/game/lifeSimEngine.ts:401–445`; `src/game/deedsEngine.ts:11–33`; `src/components/CodexView.tsx:1068`, `:1086`, `:1093`; `src/components/CombatArena3D.tsx:1472` | **Identity surfaces exist.** Five moral titles, 20+ deed epithets, a Codex trait block (Waves 51/85), live city mood (Wave 83) and crowd chant from your brand. | Extend, don't rebuild. |
| KEEP-06 | — | `src/game/civicRoleEngine.ts:885` (CIVIC_DUTIES); `src/game/audienceEngine.ts:65–113`, `:321` | **Role-player has authored material.** Civic duty choices for the seven roles, five authorities with quick prompts and outcomes, dynastic house name. | Protect. |
| PK-01 | P1 | `src/game/lifeSimEngine.ts:63–70` (`ethicalShift: 18` at `:67`), `:97–106`; ascetic grep only `docs/gameplay-complete-guide.md:22`, `:30`, `:470` | **Ascetic = creation card, no loop.** One-time +18 ethics, +4 intellect, +1 resilience, +4 jurisprudence; afterwards `ascetic_jurist` is read only by display helpers (`characterTraitsFor`). `grep -rn "ascetic" src` finds no vow/fast/abstain/penance/poverty engine. Repro: pick Ascetic Jurist, then no action, meter, title or event ever changes because you deny yourself; the nearest repeatable good verb (donate 35 DA, `lifeSimEngine.ts:506–520`) is money-gated, so a poor ascetic cannot even act it out. | Add the W2-PK-01 observance loop (cost → Auctoritas → Codex title + civic reward). |
| PK-02 | P1 | `src/game/viceEngine.ts:430`, `:424–434`, `:50–54`; `grep -rn playerAddiction src` → viceEngine, `saveSystem.ts:827–828`, `types.ts:3010–3012`, `HouseholdHubPanel.tsx:98–105`, `RiteOfConsequence.tsx:103–107` | **The vice dose has no high.** The player branch of `consumeSubstance` changes only ethicalScore −2, playerAddiction +8 and playerWithdrawal 0, then says the edges of the world soften. No energy, mood, court, combat or income effect exists — playerAddiction is read back only as withdrawal energy. With no benefit to trade against the cost, "vice/crime addict" is a punishment meter, not a playstyle. | Give the dose one bounded real payoff (one-cycle energy or audience edge) with the existing crash; the vice you buy becomes a choice. |
| PK-03 | P1 | `src/game/lifeSimEngine.ts:401–419`; `src/components/CodexView.tsx:1068`; `src/game/npcSentiment.ts:44–52` | **The "Tyrant" name is rented from the ethics meter.** Titles are a single axis of `ethicalScore` (`getMoralAlignmentInfo`): a law-driven high-tyranny ruler with clean hands stays "Pragmatic Citizen", while a thief who never raised tyranny is called "Pure Evil Tyrant" at ≤ −65. The city reads `alignment.tyranny` for fear and the Codex draws the Iron Tyranny tile, but no label combines the axes. | Add a small ethics × tyranny/shadow reign-style label (or matrix) beside the existing title; keep the old title strings. |
| PK-04 | P2 | `src/game/progressionGuide.ts:610–742` (12 objectives, none dark), `:280–304`, `:118–137`; `src/game/actionGating.ts:52–74` | **Dark verbs are stage-5 and never prompted.** torture, eugenics, zersetzung and vice_economy require Hegemon, and each needs a rank-5/6 office (torturer 6, custos umbrae 6, eugenicist 5). The 12 guided objectives contain no such step (vice only in narrative detail at `:542`, `:574–575`); a player who chose "Ruthless Machiavellian" gets no dark verb for the first four stages and no pointer after. Residual of Wave 74's PK-02. | Add one optional Hegemon+ objective ("Prove the dark arts") linking the Vice & Labs tab and the interrogation/operative theatre. |
| PK-05 | P2 | `src/game/deedsEngine.ts:84`; `grep -rn computeBrands src` → only `PolityView.tsx:2049`, `raceEngine.ts:931`, `CombatArena3D.tsx:1472`; `src/game/aiContext.ts:94` | **Brands are ledger decor.** Epithets ("Torturer", "Showman of Shame") appear in the Deeds Ledger and as crowd chants, but the AI context carries only notoriety/mood and never the brands; no NPC text, audience or gate reads them. The name the world gives you never colours how it speaks. | Feed the top three brands into the AI context and the audience speaker prompt; add the top brand to the Codex mood line. |
| PK-06 | P2 | `src/game/types.ts:1831`; `src/components/CodexView.tsx:275`; `src/game/civicRoleEngine.ts:885`; `src/game/audienceEngine.ts:169` | **No declared identity for a role-player.** Beyond name/sigil/house name, the player never announces who they mean to be — no oath, motto, ambition or chosen title; the world only narrates deeds after they happen. Authored duty choices and audiences are good content, but nothing binds them to an identity the player claims. | Offer a one-line ambition/oath at creation or first audience, store it, show it on the Codex sheet and quote it in audience prompts; mechanics optional. |

### Kind-by-kind read (the breadth question, one paragraph each)

**Sadist — supported (KEEP-01).**
- Loop: choose one of 10 techniques → `interrogatePrisoner` (`tortureEngine.ts:77`), `makeExample` (`:125`), `beastInterrogation` (`:202`) or the once-per-cycle graded act (`:311`), then read the yield: intelligence, dinarii, deterrence, doctrine spread.
- Cost: ethicalScore, tyranny +2, shadow +3, atrocity debt, an origin stability tick; a coercive interrogation halves the yield.
- Identity: deed brands "Torturer", "Executioner", "Showman of Shame" (`deedsEngine.ts:11–33`); the crowd chants the top brand.
- Call: the richest dark loop. Only PK-05 limits how often that brand comes back to you.

**Vice / crime addict — a loop with a hole in it (PK-02).**
- Loop today: Vice & Labs → press "Take dose" → ethicalScore −2, playerAddiction +8, playerWithdrawal 0 (`viceEngine.ts:430`).
- The cost is real: withdrawal energy cost `max(1, round(habit/20))` when the habit is set (`viceEngine.ts:50–54`), and a 150 DA treatment at `:641` to climb down.
- The benefit is not: `playerAddiction` is read only for withdrawal and display. "the edges of the world soften" is the whole payoff.
- Call: a vice-addict has to imagine the high. Not an honest trade-off.

**Tyrant — supported in mechanics, misnamed (KEEP-04, PK-03).**
- Loop: an Imperator holds the dictate desk (`imperialDictates.ts:47`); tyranny also comes from state-security offices and public examples (`stateSecurityEngine.ts:70–80`).
- Consequence: at 25, doctrine flips to terror (`doctrineStance.ts:18–20`), a treason charge is added (`strategyEngine.ts:1361`), the public's fear climbs (`npcSentiment.ts:48`), heirs begin to misbehave (`strategyEngine.ts:2439–2444`).
- Identity: the Codex draws "Iron Tyranny", but the displayed title is still the ethics-only `getMoralAlignmentInfo` value.
- Call: the verbs are there; the name is not honest to them.

**Machiavellian — supported (KEEP-02).**
- Loop: 8 propaganda techniques and 11 Zersetzung techniques, domestic tiering by technique (`propagandaEngine.ts:116`), and standing/autonomous operative orders (`operativeEngine.ts:161`).
- Cost: dinarii per technique, shadow alignment, deeds and notoriety; a hit heir's psyche can break into the asylum.
- Identity: deeds carry "Zersetzer" and "Propagandist"; the AI context sees notoriety (`aiContext.ts:94`) but not the brands (PK-05).
- Call: broad and distinct; no gap that blocks play.

**Eugenicist — supported (KEEP-03).**
- Loop: set the trait standard (`eugenicsEngine.ts:41–55`), grade skulls and purity (`eugenicsGeneticsEngine.ts:16`, `:46`), then terminate, enslave, purge a lineage or send the orphan (`eugenicsEngine.ts:81–110`).
- Cost: ethicalScore, atrocity debt, remains records, deeds; the Benevolence menu offers the counter-lane (abolish eugenics, emancipate slaves, democratise).
- Identity: "Eugenicist" and "Familicide" brands; the trait standard is itself a policy decision the player made.
- Call: a full, distinct loop with a real cost.

**Ascetic — no loop (PK-01).**
- Creation: `ascetic_jurist` gives +18 ethics, intellect 4, resilience 1, jurisprudence 4 (`lifeSimEngine.ts:63–70`).
- After creation: the game shows the trait (`CodexView.tsx:1093`) and nothing else ever reads it. No vow, fast, penance, poverty or temperance state exists; the only Good repeatables are policy-scale (benevolence engine) or money-gated (donate 35 DA).
- Cost without a verb: the trait only charges you points in character creation.
- Call: the one kind a player cannot actually play.

**Role-player — content without a claim (KEEP-06, PK-06).**
- Loop: civic duty choices (`civicRoleEngine.ts:885`), five audience authorities with quick prompts and outcomes (`audienceEngine.ts:65–113`, `:321`), and the dynasty's house name.
- Trade-off: each civic choice moves XP, trust and usually ethicalScore; audience outcomes move dominance, dinarii and ethics.
- Identity: retrospective — a deeds ledger and a Codex legacy line. Nothing the player declares about who they intend to be.
- Call: good authored content; missing the declaration that would bind it to an identity.

### Negative evidence (what would have changed the verdict)

- `grep -rn "playerKind\|playstyle" src` → 0 hits: no first-class player-kind or playstyle system exists.
- `grep -rn "ascetic" src` → no engine past the trait tables and display helpers; the docs mention it only at the three gameplay-guide lines.
- `grep -rn "playerAddiction" src` → no benefit read-back outside the five consumers listed in PK-02.
- `grep -rn "computeBrands" src` → no audience, AI-context or NPC consumer.
- `progressionGuide.ts` 610–742 → 12 objective ids, no dark-verb step.
- `getMoralAlignmentInfo(ethicalScore)` takes one number; `alignment.tyranny` has no label consumer.
- `actionGating.ts` has no ascetic, abstinence or observance action.
- The word "vow" in `src/game` belongs to arena stipulations (`arenaStipulations.ts:2`) and domus ceremony copy (`domusCeremony.ts:9`), not to an ascetic mechanic.

## Wave-2 task

### W2-PK-01 — Ascetic Observances: turn the seventh kind's card into a loop

- **Goal:** a player can keep one ascetic observance per cycle at a real, visible cost, accrue an `Auctoritas` score, earn the Codex label **Ascetic** on a 3-cycle streak and be paid a small civic reward — so self-denial becomes a repeatable identity with a trade-off, not a creation-screen modifier.
- **Files:** `src/game/asceticEngine.ts` (new); `src/game/asceticEngine.test.ts` (new); `src/game/types.ts` (`asceticVow` field + `Auctoritas`); `src/game/saveSystem.ts` (default + normaliser); `src/game/saveSystem.test.ts` (round-trip case); `src/components/HouseholdHubPanel.tsx` (one "Ascetic Observances" block in the existing Vice & Labs tab, stable `data-testid`s); `docs/gameplay-complete-guide.md` (one paragraph).
- **Design envelope (no new screen):** `OBSERVANCES` exports `{id, label, dinariiCost, auctoritas, summary}` for three vows — e.g. Vow of Alms (30 DA → 8 Auctoritas), Vow of the Empty Cup (forgo a dose this cycle → 5), Vigil of the Cold Lamp (10 DA → 3). One observance per cycle; the streak only grows on consecutive cycles; Auctoritas is 0–100 and read by the Codex label and the one-time reward only in this task.
- **Acceptance:**
  - `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts` passes and asserts: (1) a second observance in the same cycle returns `{ok:false,...}` and leaves the campaign deep-equal; (2) an unaffordable observance is refused with state unchanged; (3) three consecutive cycles set streak 3, add the Codex label Ascetic and pay the reward exactly once (not again at 4); (4) a skipped cycle resets streak to 0 but keeps the lifetime count; (5) `normalizeCampaign` on an old save without `asceticVow` yields `{ streak: 0, total: 0, lastCycle: -1 }` without throwing.
  - `./node_modules/.bin/tsx --test src/game/saveSystem.test.ts` passes (existing tests + the new round-trip).
  - `npm run lint` passes.
  - `grep -n "asceticVow" src/game/types.ts src/game/saveSystem.ts` shows the field and the normaliser; the block renders inside the existing HouseholdHubPanel tab (no new route or dashboard).
- **Out of scope:** no new screen/dashboard; no LLM; no change to vice, torture, eugenics or propaganda numbers; no trait rebalance; not trait-locked (any player may keep an observance — Ascetic Jurist is not required).
- **Runner-up:** give the player's dose a real high (PK-02): a bounded one-cycle payoff in `consumeSubstance`'s player branch (`src/game/viceEngine.ts:424–434`) plus a "crash" assertion in `src/game/viceEngine.test.ts`.

### Implementation sequence

1. `types.ts`: add `asceticVow?: { streak: number; total: number; lastCycle: number }` and `auctoritas?: number`; `saveSystem.ts` defaults them to `{ streak: 0, total: 0, lastCycle: -1 }` and `0`.
2. `asceticEngine.ts`: `OBSERVANCES`, `canKeepObservance(campaign, id)`, `keepObservance(campaign, id)`, `asceticTitle(campaign)` — pure, deterministic, no React.
3. `HouseholdHubPanel.tsx`: one block in the existing Vice & Labs tab with `data-testid` `ascetic-observance-<id>`, `ascetic-auctoritas`, `ascetic-streak`.
4. Tests as listed; then `npm run lint`; then the focused test files only — the seat does not add a new screen or route to test.
5. `docs/gameplay-complete-guide.md`: one paragraph naming the verb, the cost, the 3-cycle title and the reward.

## Confidence

- **High:** the static evidence for missing ascetic state, the vice branch's exact effect set (read line by line), the single-axis title function, the stage/office gates and the brand-consumer grep.
- **Medium:** the judgement that five kinds count as "supported" loops — read from engines, not played; the "42 choices" civic-duty figure is from the docs and was not counted.
- **Low:** whether an LLM audience actually reflects brand and persona in practice (not exercised).
- **Unverified:**
  - no `npm test`, `npm run build`, E2E, Chrome, Blender or LLM call was run;
  - no save/load run, so the normaliser claim for old saves is a proposal, not a measurement;
  - no runtime repro of any repro line (all claims are static reads);
  - no per-line audit of every `tyranny` consumer;
  - no full read of every long doc (`arena-breeding-gambling.md` was read in sections, not all 887 lines);
  - the "42 choices" civic-duty figure was not counted from code.
- Only file written is this report. No app/tests/git changes.
