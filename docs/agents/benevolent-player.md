# Benevolent Player — Good Path Maximisation

> Prepared by the **Benevolent Player** council seat. Remit: make the good path a *strategy with a price*, not a costume. Every citation is a real `file:line` read during this audit; anything I could not verify from source is labelled `UNVERIFIED`.

---

## Verdict

The good path is a **stat toggle dressed as virtue**: five of its seven actions are free, three are infinitely repeatable, and two are unwired dead code. `democratizeSociety` and `abolishEugenics` can be clicked on loop to farm `ethicalScore` to `+100` at zero cost, which makes "good" strictly easier and strictly better than evil — there is no *choice*. The one action that actually pays (`humanitarianAid`, 100 DA) spends only money, and the one truly dangerous good act (sparing a rival, rehabilitating an inmate) never returns to bite you, so mercy has no *risk*.

---

## Current good-path inventory

All seven benevolent actions live in `src/game/benevolenceEngine.ts`; the religion path (`src/game/religionEngine.ts`) is included because the feature overview lists it as good-flavoured. "Bites" = the cost meaningfully trades something away or carries a risk.

| Action | file:line | ethicalScore Δ | cost | does it bite? |
| :--- | :--- | :--- | :--- | :--- |
| `abolishEugenics` | `benevolenceEngine.ts:14-25` | **+12** | none — no treasury / dominance / opposition / alignment cost | **No.** Free, repeatable, idempotent. |
| `emancipateSlaves` | `benevolenceEngine.ts:28-41` | **+4 × slave count** | loses slave labour (untracked); grants **+2 dominance**, **+2 symbiosis × count** | **No.** Net *positive* — freeing slaves is rewarded, not paid for. |
| `democratizeSociety` | `benevolenceEngine.ts:44-58` | **+10** | −25 `stateControl` (a *benefit* on the good path), +8 symbiosis, −8 tyranny | **No.** Free and **infinitely repeatable** — farms `ethicalScore` to +100. |
| `humanitarianAid` | `benevolenceEngine.ts:61-87` | **+8** | −100 DA | **Partly.** Money only; strengthens a potential rival for free; no domestic tradeoff. |
| `healPsyche` | `benevolenceEngine.ts:90-114` | **0 (none)** | none | **No.** Also **no UI caller** — declared but never rendered (dead code). |
| `rehabilitateInmate` | `benevolenceEngine.ts:117-133` | **+6** | none | **No.** And the asylum button labelled "Rehabilitate" actually calls `onTortureInmate` (`PolityView.tsx:1059-1060`). |
| `proposeAlliance` | `benevolenceEngine.ts:136-167` | **0 (none)** | 90–150 DA (`150 × (1 − affinity×0.4)`, line 147) | **Partly.** Money only; allies never betray; no defensive obligation. |
| `declareAtlantisReligion` / `spreadFaith` | `religionEngine.ts:21-48, 82-118` | **0 (none)** | 90 DA (spread) / 85 dominance gate (declare); both also raise **tyranny** | **No.** Neutral/flavour; no good-specific sacrifice. |

Wiring evidence: the three free buttons are wired straight through `App.tsx` with no guard or charge — `onAbolishEugenics` `App.tsx:1523-1526`, `onEmancipateSlaves` `App.tsx:1527-1530`, `onDemocratizeSociety` `App.tsx:1531-1534`. `healPsyche` has **no caller anywhere** (`grep` of `*.tsx`/`*.ts` finds only the definition and its unit test). The only good act with a genuine gate is `rehabilitateInmate`, which is invoked *only* by the Psychiatrist operative when the player is non-evil (`operativeEngine.ts:176-182`).

---

## Toothless good

1. **`abolishEugenics`** — free, repeatable, +12 each. *Fix:* make it one-time and gated to `imperator`, cost **−8 dominance +10 oppositionPower** (the eugenicist elite and its patrons revolt) — see the fix in §5.
2. **`democratizeSociety`** — free, repeatable, farms +10 to +100. *Fix:* require a standing **civil-guard / council budget** (recurring `imperialTreasury` cost each cycle) and make the −25 `stateControl` a *vulnerability*, not a freebie — a one-time reform that can trigger a **reactionary coup attempt** (`oppositionPower` spike) next cycle.
3. **`emancipateSlaves`** — free, net positive. *Fix:* charge **resettlement + education** per slave (DA), and spawn a **disgruntled former-master rival faction** (`+oppositionPower`).
4. **`healPsyche`** — free, no ethical Δ, **no UI caller**. *Fix:* wire a caller (Psychiatrist panel in `PolityView.tsx`), give it **+8 ethicalScore**, a **DA cost**, and a **relapse risk** (the healed mind can still carry `disorder` back if re-traumatised).
5. **`rehabilitateInmate`** — free, and the "Rehabilitate" button tortures. *Fix:* rewire `PolityView.tsx:1059-1060` to call `onRehabilitateInmate` (already wired in `App.tsx:1535-1542`), add a **DA + guard-time cost**, and a **re-offence risk** (rehabilitated inmate can return to the asylum or commit a new crime).
6. **`humanitarianAid`** — money only. *Fix:* draw from real scarcity (`foodStockpile` / `energyStockpile`) in addition to DA, and let the aided nation **re-arm against you later** (a chance its `stance` drifts hostile if its `moralStance` is evil).
7. **`proposeAlliance`** — money only, no risk. *Fix:* alliances impose a **mutual-defence obligation** (a war on your ally pulls you in) and low-affinity allies carry a **betrayal chance**.

---

## New benevolent action catalogue

Costs use only fields that exist on `CampaignState` (`types.ts:1685-1820`): `dinarii`, `imperialTreasury`, `amsTreasury`, `dominance`, `oppositionPower`, `stateControl`, `alignment.{tyranny,shadow,symbiosis,ethicalDebt}`, `notoriety`, `rivalFactions`, `nations[].{stability,stance,moralStance,doctrineSpread}`, `prisoners`, `slaves`, `foodStockpile`, `energyStockpile`, `faithLevel`, `imperatorWickedness`. There is **no dedicated "elite support / authority / security" stat** — elite backlash is expressed through `dominance` loss, `oppositionPower` gain, or a new `rivalFactions` entry. Gates use real offices from `DoctrinalOfficeId` (`types.ts:773-793`).

Default wiring target for every entry: new exported function in **`src/game/benevolenceEngine.ts`**, a new gated-action ID in **`src/game/actionGating.ts:12-47`** (currently holds *zero* benevolent IDs), a handler in **`src/App.tsx`**, and a panel in **`src/components/PolityView.tsx`**.

---

### 1. **Aqua Vitae** — the public aqueducts
- **Fiction:** *"Clean water for the plebs, and the sewer of the Aventine drained at last."* A civic-engineering project that ends the waterborne plagues of the slums.
- **Gate:** `scientist` or `imperator`.
- **Cost:** −400 DA, −40 `energyStockpile`; **ethicalScore +6**.
- **Immediate:** +6 `dominance`, −4 `oppositionPower` (the plebs' gratitude).
- **Delayed (bite):** recurring **−30 `imperialTreasury`/cycle maintenance** (`financeEngine.ts` style recurring cost — UNVERIFIED, needs a maintenance hook); if the treasury runs dry the aqueduct fails and `oppositionPower` jumps +8. *The good act becomes an ongoing obligation.*
- **Where:** `benevolenceEngine.ts` (new fn) + `actionGating.ts` + `PolityView.tsx`.
- **Effort:** M.

### 2. **Schola Alumnorum** — orphanages & public schooling
- **Fiction:** *"Every war orphan of the Imperium shall read the Lex before they can raise a blade."*
- **Gate:** `legifer` or `imperator`.
- **Cost:** −250 DA, −15 `amsTreasury`; **ethicalScore +8**.
- **Immediate:** +4 `dominance`, `recordDeed(state,'education',…)` (epithet "Pedagogue", already defined `deedsEngine.ts:27`).
- **Delayed (bite):** −20 `imperialTreasury`/cycle for a cohort; **the educated cohort later becomes a new `rivalFactions` entry** (a literate plebeian guild) that can oppose you — education is the *seed of your own opposition*.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts` + `PolityView.tsx`.
- **Effort:** M.

### 3. **Valetudinarium Publicum** — the public hospital
- **Fiction:** *"No citizen is turned from the physician's door for want of coin."*
- **Gate:** `scientist`.
- **Cost:** −300 DA, −20 `resources` (medicinal stock); **ethicalScore +7**.
- **Immediate:** +5 `dominance`, −3 `oppositionPower`; cures `asylumInmates` mild disorders on a timer.
- **Delayed (bite):** the hospital **attracts a plague event** the game otherwise ignores — if you built it and skip funding a cycle, a contagion event fires and `dominance` −6 (`UNVERIFIED` — no plague system exists; would need one). The mercy *creates a dependency* the wicked path never faces.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** L (requires a minimal epidemic hook).

### 4. **Iudicium Aequum** — the independent courts
- **Fiction:** *"Even the Imperator stands answerable to the bench she herself erected."*
- **Gate:** `legifer`.
- **Cost:** **−8 `dominance`** (you surrender arbitrary power), **+6 `oppositionPower`**; **ethicalScore +10**.
- **Immediate:** −10 `alignment.tyranny`, +6 `symbiosis`.
- **Delayed (bite):** **your own officers become indictable** — next cycle, a random high-`influence` `rivalFactions` member files a suit against one of your elites, costing −5 `dominance` unless you pay a DA bribe (a temptation to abandon virtue). Justice you build can be turned on you.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** M.

### 5. **Tabulae Novae** — debtor relief
- **Fiction:** *"The ledgers of the usurers are burned on the steps of the Senate."*
- **Gate:** `imperator` or `legifer`.
- **Cost:** **−200 `imperialTreasury`** (you cancel the debts the state is owed); **ethicalScore +12**.
- **Immediate:** +8 `dominance`, −8 `oppositionPower` (the indebted plebs rally to you), +6 `symbiosis`.
- **Delayed (bite):** **the creditor elite desert you** — spawn a reactionary `rivalFactions` entry with `influence` ~40 (`+oppositionPower` next cycle), and next cycle's tax take drops (`imperialTreasury` −15%) for 2 cycles. Mercy to the poor is a loan against your own elites.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** S.

### 6. **Edictum Tolerantiae** — religious tolerance
- **Fiction:** *"Let a thousand temples burn incense to a thousand gods; the Lex bows to none and forbids none."*
- **Gate:** `imperator`.
- **Cost:** **−8 `faithLevel`** (the orthodoxy is diluted); **ethicalScore +9**.
- **Immediate:** +4 `symbiosis`, +6 `doctrineSpread` toward *Reform* in one target nation; −4 `alignment.tyranny`.
- **Delayed (bite):** a tolerated foreign cult **out-converts your own faith** (`faithLevel` −2/cycle while the edict stands), and the priests of the old creed petition for repeal (`oppositionPower` +4). Tolerance costs you the monopoly on souls.
- **Where:** `benevolenceEngine.ts` + `religionEngine.ts` (share `faithLevel`) + `actionGating.ts`.
- **Effort:** S.

### 7. **Repatriatio Captivorum** — repatriation of prisoners of war
- **Fiction:** *"The captives of the last siege are fed, healed, and marched home under a flag of truce."*
- **Gate:** `imperator` or `diplomat`.
- **Cost:** **loses N `prisoners`** (their `infoValue`/leverage is forfeit), −100 DA escort; **ethicalScore +9**.
- **Immediate:** +6 `stability` to the origin nation, its `moralStance` drifts one step toward `good`, +5 `symbiosis`.
- **Delayed (bite):** **a repatriated officer may return as a rival general** (the origin nation's `garrisonPower` +1 next cycle — `UNVERIFIED` chance roll), or the nation's stability gain lets it resist you later. Mercy arms the hand that may strike you.
- **Where:** `benevolenceEngine.ts` + `diplomacyEngine.ts` (nation fields) + `actionGating.ts`.
- **Effort:** M.

### 8. **Iudicium Militum** — war-crimes tribunal for your own officers
- **Fiction:** *"The officers who burned the last village stand before the Lex they were sworn to serve — and it does not flinch."*
- **Gate:** `imperator`.
- **Cost:** **−12 `dominance`**, **+14 `oppositionPower`**, spawn a **Praetorian backlash** `rivalFactions` entry; **ethicalScore +14**.
- **Immediate:** −12 `alignment.tyranny`, −10 `imperatorWickedness`, +8 `symbiosis`; `recordDeed(state,'reform',…)`.
- **Delayed (bite):** **army morale dips** (next siege/battle suffers a penalty — `UNVERIFIED`, needs a combat hook), and the convicted officers' patrons desert to the Opposition. *This is the most expensive good act in the game — justice against your own side.*
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`; combat penalty hook in `combatEngine.ts` (`UNVERIFIED`).
- **Effort:** L.

### 9. **Cura Mentis** — therapy over torture (asylum reform)
- **Fiction:** *"The asylum's iron chair is melted down and reforged as a doctor's lamp."*
- **Gate:** `psychiatrist`.
- **Cost:** **−80 DA per inmate**, and the treatment occupies the psychiatrist for a cycle; **ethicalScore +6**.
- **Immediate:** `rehabilitateInmate` on the selected inmate (already `benevolenceEngine.ts:117-133`), +2 `symbiosis`.
- **Delayed (bite):** **a healed patient can relapse** (chance to re-enter `asylumInmates` with worse `criminalRecord` and commit a new crime → `notoriety` +4). The mercy is a bet on a person, not a cure-all.
- **Where:** rewire `PolityView.tsx:1059-1060` + wrap `rehabilitateInmate` with cost/risk.
- **Effort:** S.

### 10. **Annona Plebis** — the grain dole
- **Fiction:** *"Bread is a right, not a mercy; the granaries of Atlantis open to every citizen."*
- **Gate:** `imperator` or `legifer`.
- **Cost:** **−60 `foodStockpile`**; **ethicalScore +5**.
- **Immediate:** +5 `dominance`, −6 `oppositionPower`.
- **Delayed (bite):** the plebs **depend on the dole** — if `foodStockpile` falls below the dole threshold next cycle, `oppositionPower` +10 (a dependency you created becomes a hostage against you). Cheap now, expensive to stop.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** S.

### 11. **Amnestia** — pardon the political prisoners
- **Fiction:** *"The cells of the Oppositi are emptied; the traitor of yesterday walks free, and the Imperium dares to be unafraid of him."*
- **Gate:** `imperator`.
- **Cost:** **−6 `dominance`**, **+8 `oppositionPower`** (the security elite seethe); **ethicalScore +8**.
- **Immediate:** −8 `stateControl`, −6 `alignment.tyranny`, +5 `symbiosis`.
- **Delayed (bite):** **one pardoned rival returns to `rivalFactions`** with restored `influence` and a fresh grudge — a spared enemy is the only enemy you chose to keep. This is the purest "mercy is a gamble" beat.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** S.

### 12. **Collegia Artificum** — the freedmen's guilds
- **Fiction:** *"The emancipated are apprenticed into guilds, so that freedom is a trade and not a void."*
- **Gate:** `legifer`.
- **Cost:** **−200 DA**, −20 `amsTreasury`; **ethicalScore +7**.
- **Immediate:** +6 `dominance`, +6 `symbiosis`; absorbs emancipated slaves into a productive economy.
- **Delayed (bite):** the guilds **become a power in their own right** — a new `rivalFactions` entry (the *Collegia*) that will bargain against you and may strike. You built your own counterweight.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** M.

### 13. **Lux Civitatis** — decommission the organic power plants
- **Fiction:** *"The furnaces that burned the 'unfit' are extinguished; in their place, clean light, even if it flickers."*
- **Gate:** `scientist` or `imperator`.
- **Cost:** **−50 `energyStockpile`**, −300 DA (conversion); **ethicalScore +10**.
- **Immediate:** removes the evil organic-plant output, +6 `symbiosis`, −8 `alignment.ethicalDebt`.
- **Delayed (bite):** **an energy deficit for one cycle** (`energyStockpile` shortage → −4 `dominance`, a tactical opening an enemy can exploit). Doing the right thing makes you *temporarily weaker* — the enemy knows it.
- **Where:** `benevolenceEngine.ts` + `powerPlant` logic (`types.ts:167-175`).
- **Effort:** M.

### 14. **Tabularium Veritatis** — open the archives (truth & reconciliation)
- **Fiction:** *"The sealed records of the previous reign are unsealed; the Imperium reads its own crimes aloud."*
- **Gate:** `archivist` or `imperator`.
- **Cost:** **+10 `oppositionPower`** (every implicated elite fears exposure), **−4 `dominance`**; **ethicalScore +12**.
- **Immediate:** −10 `notoriety` (truth clears the ledger), +6 `symbiosis`.
- **Delayed (bite):** **your own past evil deeds are also unsealed** — if the player has committed `deeds` with negative `ethical`, they are exposed and `notoriety` rebounds +8 (the archive is a mirror, not a shield). Honesty is only cheap for the already-clean.
- **Where:** `benevolenceEngine.ts` + `deedsEngine.ts` (read `computeNotorietyFromDeeds`, `deedsEngine.ts:62-65`).
- **Effort:** M.

### 15. **Leges Bestiarum** — humane treatment & abolition of the venatio
- **Fiction:** *"The beasts of the arena are freed from the lash; the crowd's thirst is left unsated."*
- **Gate:** `imperator`.
- **Cost:** **−8 `crowdFervor`** (arena popularity, `types.ts:658`), **−200 DA** (lost gate revenue); **ethicalScore +6**.
- **Immediate:** +5 `symbiosis`, +4 foreign goodwill (target nations' `stability` +2), −4 `alignment.shadow`.
- **Delayed (bite):** **arena income is permanently reduced** each cycle (the venatio was a revenue stream), and the blood-crowd drifts toward the Opposition (`oppositionPower` +4). Virtue costs you the mob's favour.
- **Where:** `benevolenceEngine.ts` + `beastArenaEngine.ts` (`crowdFervor`).
- **Effort:** S.

### 16. **Lex Paedagogica** — end child exploitation, compulsory schooling
- **Fiction:** *"No child of Atlantis works the docks or the loom; every child sits at a desk."*
- **Gate:** `legifer` or `imperator`.
- **Cost:** **−150 DA**, and **−20 `imperialTreasury`/cycle** while the law stands; **ethicalScore +9**.
- **Immediate:** +6 `dominance`, +5 `symbiosis`, −6 `oppositionPower`; removes child-labour yields.
- **Delayed (bite):** **short-term productivity falls** (−3 `dominance` for 2 cycles as children leave the workforce), then a long-run +8 `dominance` as the educated cohort matures. The good path is a *deferred* reward.
- **Where:** `benevolenceEngine.ts` + `actionGating.ts`.
- **Effort:** S.

---

## How mercy becomes strategy

The wicked path in this game converts atrocity into **immediate, front-loaded power** (`dominance` + deterrence, `oppositionPower` −, resources seized). The good path can never match that front-loaded tempo — and shouldn't. The design rule that makes good a *strategy* instead of a toggle:

1. **Sacrifice from a scarce, competing resource.** Every good act must spend the same currency the evil act would *gain*: treasury, `dominance`, `stateControl` you might want, `energyStockpile`, or `foodStockpile`. `+ethicalScore` alone is worthless; the price is what makes it a *choice*.
2. **The delayed bite.** Good's payoff is *deferred and conditional* — a recurring maintenance cost (aqueduct, school, dole), a dependency you created (Annona Plebis), or a counterweight you built (Collegia). You are buying a *future*, and the game must make you keep paying for it.
3. **Mercy is an information-asymmetric gamble.** Sparing a rival (`Amnestia`), repatriating a prisoner (`Repatriatio`), rehabilitating an inmate (`Cura Mentis`) must carry a *probability* the spared one returns to harm you — the player cannot know which mercy will be repaid with loyalty and which with a knife. That uncertainty is the whole moral weight.
4. **Symmetry on one compass.** Every entry carries an explicit `ethicalScore` delta so the two catalogues reconcile on the single `−100..+100` axis (`types.ts:1737`). Good's deltas are *smaller* than evil's immediate gains (+5…+14 vs the −15…−40 of evil deeds in `deedsEngine.ts:12-34`) because good's reward is *compound trust*, not immediate loot.
5. **The reactionary backlash is the good path's own risk mechanic.** Where evil accrues `notoriety` (factions unite against a monster), good accrues **elite desertion** — reforms that cost `dominance` and spawn reactionary `rivalFactions` entries. The good player is always fighting the very class whose power they are dismantling.

---

## Top 3 actions to ship first

1. **`Iudicium Militum` — the war-crimes tribunal for your own officers.** *The single most "good" act in the game, and the most expensive.* New function `tryOwnOfficers()` in **`src/game/benevolenceEngine.ts`**, gated to `imperator` via a new `war_crimes_tribunal` ID in **`src/game/actionGating.ts:12-47`**. Cost: −12 `dominance`, +14 `oppositionPower`, a Praetorian-backlash `rivalFactions` entry; Δ ethicalScore **+14**.
2. **`Amnestia` — pardon the political prisoners.** The purest "mercy is a gamble" beat, and the cheapest to implement (it only mutates `stateControl`, `oppositionPower`, `rivalFactions`, `ethicalScore`). New function `pardonPrisoners()` in **`src/game/benevolenceEngine.ts`**, gated to `imperator`. Cost: −6 `dominance`, +8 `oppositionPower`, one pardoned rival returns to `rivalFactions`; Δ ethicalScore **+8**.
3. **Rewire the asylum: `Cura Mentis` over torture.** The highest-leverage fix because it *repairs a bug* (the "Rehabilitate" button tortures, `PolityView.tsx:1059-1060`) and unlocks the already-written `rehabilitateInmate` (`benevolenceEngine.ts:117-133`). Point the button at the existing `onRehabilitateInmate` handler (`App.tsx:1535-1542`), wrap `rehabilitateInmate` with an 80 DA cost and a relapse chance, and give it a **+6 `ethicalScore`** it already has — plus the risk that makes it real.

**The single best "make virtue cost something" mechanic I invented:** the **recurring-maintenance obligation** — good acts like the aqueduct, school, and dole don't just cost once, they become a **standing charge on `imperialTreasury` every cycle** that, if unpaid, flips into an `oppositionPower` spike. It converts "be good once" into "stay good, and keep paying for it," which is exactly the asymmetry the wicked path exploits (front-loaded power vs. deferred obligation).
