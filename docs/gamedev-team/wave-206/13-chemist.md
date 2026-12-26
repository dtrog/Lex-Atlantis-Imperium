# Chemist Review

## Verdict

**Conditional pass — grade B.** The substance layer is the most defensively engineered system in the
repo: three fictional compounds (Soma, Nectar, Dust) behind a closed buy/sell loop, one shared
0–100 addiction/withdrawal ledger, a bounded once-per-cycle player high, and corrupt-save guards at
every entry point. Dosing is faithful, addiction and side effects are faithful, and the Chemist office
is now a real, previewed arena system (three draughts, a 2-dose cap, prisoner dosing, Chancery audit).
The one substantive gap is unchanged since Wave 201 and is still **poison-as-a-weapon**: the lore
promises a Junge can deploy a vice *against a target* ("Dust fractures a rival's psyche … Nectar
softens a prisoner"), but `jungenOperations.ts` still exports exactly five functions and none of them
doses a rival or prisoner — the verb has no gameplay path. Grade B, not A, for that single missing
verb and for the Chemist office's prisoner-dose preview that advertises stat/health changes it does
not apply.

## Evidence inspected

**Faithfulness by pillar (read against the current tree, not the Wave 201 narration):**

- **Substances** — faithful. Exactly three vices exist (`types.ts:3531`); `SUBSTANCE_META` at
  `viceEngine.ts:23–27` prices/moralises them (Soma 18/−1, Nectar 35/−2, Dust 70/−4). Morphia survives
  only as a save-tolerance ghost (`types.ts:601`, `saveSystem.ts:1490`).
- **Dosing** — faithful. The player's own dose is substance-distinct (`PLAYER_DOSE_HIGH_ENERGY`
  `viceEngine.ts:65–69`: Soma 4 / Nectar 8 / Dust 14, once per cycle); the Jungen tray table
  (`jungenOperations.ts:67–70`) and race dose (`raceEngine.ts:1215–1222`) are substance-distinct; the
  Chemist draughts have a real 2-dose cap (`officePractices.ts:880`). The only dosing soft spot is the
  **household** dose, which is compound-agnostic (finding C-02).
- **Poison** — partial. The evil-spouse poison is real (`spouseDynamics.ts:541–555`); the Junge
  "deploy a vice against a target" verb is lore with no code (finding C-01).
- **Addiction** — faithful. `doseDependence`/`addDrugDependence` (`viceEngine.ts:79–93`) are one shared
  0–100 ledger (`CHEMIST_DOSE_DEPENDENCE = 12`), used by the Cursus dose, the Chemist draught and the
  sovereign's own dose; `stepAddiction` (`viceEngine.ts:218–221`) drives the +3/−1/−2 drift.
- **Side effects** — mostly faithful. Withdrawal drains the Aether Grid (`viceEngine.ts:52–56`), slave
  lab workers pay −2 health/cycle, and the race overdose is a hashed risk (`raceEngine.ts:1226–1235`).
  Two one-cycle lags remain (findings C-03, C-05).
- **Chemist office** — faithful, with one preview gap. Three draughts (Fury/Serenity/Clarity) with a
  2-dose cap, a pre-commit outcome preview that shares its arithmetic with the real practice, and
  Chancery audit verdicts (flagged/sealed/noted). The prisoner/war-captive path silently drops the
  advertised stat/health effect and offers no preview (finding C-06).

Files read (current tree, HEAD `58bfaa8`):

- `src/game/viceEngine.ts` (805 lines) — `SUBSTANCE_META` :23–27; `playerWithdrawalEnergyCost` :52–56;
  `PLAYER_DOSE_HIGH_ENERGY` :65–69; `CHEMIST_DOSE_DEPENDENCE = 12` :77; `doseDependence` :79–83;
  `addDrugDependence` :85–93; `stepAddiction` :218–221; sovereign drift uses post-step `dealers > 0` :228;
  spouse/heir/slave drift use pre-step `vice.dealers > 0` :239/:244/:259; slave health penalty :269;
  household dose `+10` spouse :523, `+12` heir :545, `+14` slave :557; player dose `+8`/`−2`/high :488–520;
  `treatDrugAddiction` 150 DA :742–788; `buildDrugLab` 600 DA :570–618.
- `src/game/officePractices.ts` (1437 lines) — chemist office meta :195–205 (`costEnergy 15`, `costDinarii 0`);
  chemist protocols Fury/Serenity/Clarity :274–300 (advertised effects :279/:287/:295);
  `CHEMIST_EFFECTS` :753–757 (single source of truth); `previewChemistOutcome` :872–915 (returns null when
  `health === undefined` :878; `capped = dosesBefore >= 2` :880); `spliceOrDose` :981–1045 (reads the same
  `previewChemistOutcome` :1013, writes `addDrugDependence` :1022); prisoner path :1135–1149 (sets only
  `psychState` + addiction :1145, message :1149); prisoner subject carries no stats/health :609–612.
- `src/game/jungenOperations.ts` (332 lines) — `export function` census :100/:176/:189/:281/:326 (five
  functions; no target-directed dose).
- `src/game/spouseDynamics.ts` :541–555 — evil-spouse poison `evil && rng() < 0.35`.
- `src/game/propagandaEngine.ts` :119–130 — `ZERSETZUNG_TECHNIQUES` are propaganda/sabotage
  (character_assassination, social_isolation, rumor_seeding), distinct from substance dosing.
- Lore (not spec): `doctrine/atlantis-jungen.md:44` (torture "tongue-loosening vices"), :45 (interrogation
  "bad cop" assist), :64 ("Deployed offensively against targets, Dust fractures a rival's psyche …
  Nectar softens a prisoner before interrogation").

- Verified numbers from the current tree (executed reads):
  - `jungenOperations.ts:67–70` `JUNGEN_DOSE_TABLE` — nectar `{rite zersetzung, darkness +6, psyche −4, dependence +12}`, soma `{interrogation, +4, −2, 0}`, dust `{torture, +8, −8, ethical −10}`; `JUNGEN_DOSE_COST_DIVISOR = 20` at :43.
  - `raceEngine.ts:1226–1235` overdose base `alcohol 6 / soma 18 / nectar 12 / dust 30`, `+15×(dose−1)`, `+withdrawal×0.1`; collapse gate `doses ≥ 2 || stamina ≤ 20 || withdrawal ≥ 50` at :1258.
  - `viceEngine.ts:742–788` `treatDrugAddiction` costs `150 DA` and cuts `player −35 / spouse −30 / heir −30 / slave −25`.
  - `viceEngine.ts:570–618` `buildDrugLab` costs `600 DA + 3 Promethium + 2 Aether Cores`, Chemist-or-Imperator only.
  - `officePractices.ts:274–300` chemist protocols carry Chancery verdicts `fury flagged / serenity sealed / clarity noted`.
  - `spouseDynamics.ts:541–555` spouse poison triggers on `evil && rng() < 0.35` and writes `poisoned` to the chronicle.


- **Loop closure (sovereign cycle, verified end-to-end).** `buySubstance` decrements dinarii and
  increments stock (`viceEngine.ts:320–365`); `consumeSubstance` on `'player'` grants the once-per-cycle
  high into Aether headroom, charges `+8` addiction, `−2` ethics, and resets withdrawal (:488–520); the
  next unsupplied `stepVice` cycle drains `playerWithdrawalEnergyCost` from the grid (:228–236) and
  `stepAddiction` drifts withdrawal `+3` when unsupplied (:218–221); `treatDrugAddiction` closes the loop
  by paying 150 DA for `−35` addiction (:742–788). No leak: the high is capped to `aetherRoom` and to
  once per cycle, so repeat doses cannot farm the grid (:490–494).

Commands run (actual output):

- `git rev-parse HEAD` → `58bfaa898ceefd2171b094fa88d255343af2a0d4`.
- `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` → pass 1, fail 0.
- `./node_modules/.bin/tsx --test src/game/officePractices.test.ts` → pass 1, fail 0.
- `./node_modules/.bin/tsx --test src/game/jungenOperations.test.ts` → pass 1, fail 0.
- `grep -nE '^export function' src/game/jungenOperations.ts` → exactly five functions (see above).

## Findings

| ID | Sev | Evidence (`file:line` / command) | Impact + repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| C-01 | P2 | `doctrine/atlantis-jungen.md:64` promises a Junge can deploy a vice **against a target** ("Dust fractures a rival's psyche before a street encounter and Nectar softens a prisoner before interrogation"); `src/game/jungenOperations.ts` exports only `pendingJungeDose` :100, `jungeDoseRefusal` :176, `doseJungeVice` :189, `consumeJungenViceDose` :281, `jungeViceStock` :326 — none doses a rival or prisoner. | The lore's poison-as-a-weapon verb has no gameplay path; a player reading the in-world text finds a dead button. This is the open backlog item W2-CHEM-201-01 (still open in `wave-201/00-synthesis.md:28`). | Implement `deployJungeViceTarget(campaign, heirId, targetId, substanceId)` and spend it in `jungenEngine.ts` rite resolution — see Wave-2 task. |
| C-02 | P2 | `src/game/viceEngine.ts:523/:545/:557` — a spouse/heir/slave dose applies identical `+10/+12/+14` addiction and the same buffs regardless of compound; only the player's own high (`PLAYER_DOSE_HIGH_ENERGY` :65–69) and the Jungen/race tables are substance-distinct. | "Which compound to dose the household with" is mechanically meaningless beyond cost/stock, so the substance's distinct character (lore) never surfaces in the household path. | Give the household dose a per-compound delta (e.g. Nectar +2 affinity, Dust −2 health, Soma +workRate) or accept the fungibility and stop advertising distinct household effects. |
| C-03 | P2 | `src/game/viceEngine.ts:228` computes the sovereign's drift with the post-step `dealers > 0`, while spouse :239, heir :244 and slave :259 use the pre-step `vice.dealers > 0`. | One-cycle supply-detection lag: the cycle a benevolent Imperator closes the dens (dealers 2→0), the sovereign is already spared the withdrawal cost but the household still drifts as "supplied". | Pass the same `dealers > 0` value into all four `stepAddiction` calls. |
| C-05 | P2 | `src/game/viceEngine.ts:269` reads the pre-drift `s.withdrawal` for the ≥60 health penalty, while the same map writes `drift.withdrawal` one line above (:268). | A slave at withdrawal 59 that drifts to 62 is not hit by the −2 withdrawal health penalty until the next cycle (one-cycle lag). | Use `drift.withdrawal` in the health expression. |
| C-06 | P2 | `src/game/officePractices.ts:279/:287/:295` advertise "might +2, health −6" etc., but the prisoner/war-captive subject carries no `stats`/`health` (:609–612), so `previewChemistOutcome` returns null for it (:878) and the prisoner path (:1135–1149) applies only `psychState` + addiction. | A player dosing a war captive sees the slave stat/health effect text but gets none of it, and receives no pre-commit outcome preview for the captive. | Show a prisoner-specific effect string ("condition → feral/serene/lucid; addiction +N") and a prisoner preview, or route captives through the same stat/health arithmetic. |

**Resolved or dropped since Wave 201.** `W2-CHEM-201-01` (deploy verb) and `W2-CHEM-201-02` (agnostic dose + numeric lags) remain open — this report re-surfaces them as C-01 and C-02/C-03/C-05 rather than re-filing. The Wave 201 C-04 ("lab workers lose 2 health" vs slave-only drain) is now treated as intentional thematic asymmetry (the enslaved pay the body, free citizens pay only addiction) and is dropped. The Wave 201 C-06 ("player Dust dose undocumented") is dropped under the Wave 202 ruling that `doctrine/*.md` is in-world Markus Vellus lore, never a developer spec — no doc-parity assertion is re-filed here.

**Already strong (keep).**

- **Preview/practice single source of truth.** `CHEMIST_EFFECTS` (`officePractices.ts:753–757`) is read by both
  `previewChemistOutcome` (:876) and `spliceOrDose` (:1013), so the pre-commit preview cannot drift from the outcome;
  `doseDependence`/`addDrugDependence` (`viceEngine.ts:79–93`) share one clamp path, so preview and write agree on addiction.
- **Honest 2-dose cap.** `capped = dosesBefore >= 2` (:880) freezes stats/health and the message says "the attributes are set"
  (:1024) — the cap is surfaced, not hidden.
- **Closed economy.** The buy→sell money-printer is shut (mid-slippage + 0.72× spread, `viceEngine.ts:336–388`), and corrupt saves
  are guarded (`streetPrice` 0.6–2× band, `streetStock`, `normalizeQuantity`, `stepVice` prunes dead/duplicate lab workers).
- **Vow + thematic coherence.** The Empty-Cup void (W2-CHEM-EMPTY-CUP-98) still fires on a player dose; the slave-only lab-worker
  health drain is thematically consistent (the enslaved pay the body, free citizens pay only addiction), so I do not file it.
- **Tests.** `viceEngine`, `officePractices`, and `jungenOperations` suites all pass (1/0/0 each) on the current tree.

## Wave-2 task

### W2-CHEM-206-01 — Implement the Junge "deploy a vice against a target" verb (poison-as-weapon)

- **Goal:** A Junge can spend one dose of stock on a rival or prisoner before a rite resolves: Dust forces a −15 psyche roll on a rival before a street encounter/Zersetzung, Nectar lowers a prisoner's interrogation resistance by 30%, and the DA cost is halved while the Junge's own dependence rises by half the ordinary dose — matching `doctrine/atlantis-jungen.md:64` (lore) and the already-open W2-CHEM-201-01.
- **Files:** `src/game/jungenOperations.ts` (new pure `deployJungeViceTarget` + a shared refusal helper), `src/game/jungenEngine.ts` (spend the pending deploy when the named rite resolves), a new `src/game/jungenViceDeploy206.test.ts`, and a new `tests/e2e/jungen-vice-deploy-proof.mjs`.
- **Acceptance:**
  - Unit: (1) Dust deploy books `−15` on the rival's next Zersetzung/street psyche roll and `+6` Junge dependence (half of 12); (2) Nectar deploy lowers the prisoner's interrogation resistance by 30%; (3) cost = `round(price × darkness / 20 / 2)`; (4) a refusal (no stock / already deployed / graduated / sealed rite) spends nothing and returns the same reason text as `jungeDoseRefusal`.
  - `./node_modules/.bin/tsx --test src/game/jungenViceDeploy206.test.ts` passes; `npm run lint` clean.
  - One focused SwiftShader E2E clicks the deploy in the dosing tray and asserts the roll/resistance change on the next rite.
- **Out of scope:** race/arena dosing, spouse poison, the tavern, treatment, any new substance or fourth compound, UI chrome beyond the existing dosing tray, and any change to `doctrine/*.md` (lore stays as-is).
- **Runner-up / next:** W2-CHEM-206-02 — fold C-02/C-03/C-05/C-06 into one pass: unify the dealer-supply value at `viceEngine.ts:228/239/244/259`, read `drift.withdrawal` at :269, give the household dose a per-compound delta, and give the Chemist prisoner path a preview + prisoner-specific effect string.

## Confidence

- **High** on C-01: the absence is a code census — `grep '^export function' src/game/jungenOperations.ts` returns exactly five functions, none target-directed, and no target-dosing symbol exists elsewhere in `src/game/jungen*.ts`.
- **High** on the substance/dose/addiction/side-effect arithmetic and the Chemist office's preview/practice single-source-of-truth: numbers were read line-by-line and cross-checked, not inferred from narration.
- **Medium** on C-02/C-03/C-05/C-06 severity: these are real mechanical/doc-preview inconsistencies but none crash or break the primary loop; I did not diff every UI string against the prisoner path.
- **Boundary note:** the Zersetzung office suite (eleven `ZERSETZUNG_TECHNIQUES` in `propagandaEngine.ts:119–130`) and the shadow-seizure bond break are adjacent seats (14 and 03), not the Chemist domain; I read them only to confirm they do not subsume the deploy-vice verb (they do not — they are propaganda/sabotage, not substance dosing).
- **Unverified:** I did not run `npm test` (the full fleet), `npm run lint`, `npm run build`, any browser/Chrome E2E, or the wave gate; I did not open the in-game Codex/office panel to confirm the prisoner effect string renders as authored; I did not verify the exact DA-halving arithmetic a future deploy verb would use against the live Jungen cost path.

## Doctrine re-evaluation

Re-read against the canonical source — `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151
sections). The `.md` I first read held only 16 volumens (0–15 + 9999) and omitted Volumens 16–18; this
corrects three points.

**1. The constitutional canon is silent on substances — the substance layer is a gameplay fiction, not a
constitutional mandate.** A grep of the 19-volumen `.json` for `substance | dose | poison | nectar | soma |
dust | chemist | alchem | draught | addiction | withdrawal | drug` returns zero law sections (the only `vice`
hits are the substring inside "advice"/"service"). Soma/Nectar/Dust, dosing, addiction, withdrawal, the vice
economy and the Chemist's arena draughts therefore live **below** the constitutional tier — in `doctrine/*.md`
(in-world Markus Vellus flavour) and `src/game`. "Faithful" here means internally consistent gameplay, not
fidelity to a constitution that never mentions the subject. Verdict stands (conditional pass, B) on this footing.

**2. C-01 (deploy-vice) stays P2 — Volumen 18 canonises sabotage, but a different sabotage.** §18.1(b) gives
the Commissio Securitatis Civitatis a mandate to "deploy strategic misdirection, sabotage, and disinformation
against barbarian powers", and §18.4 (Doctrina Defensionis Antecedentis) authorises preemptive neutralisation of
barbarian threats — both target external barbarian powers, not the Junge's internal household / rival / prisoner
dose. The promise in `doctrine/atlantis-jungen.md:64` ("Dust fractures a rival's psyche … Nectar softens a
prisoner") is still in-world flavour with no Volumen mandate, so C-01 remains a design-opportunity P2, not a
fidelity repair. The Wave-2 task stands unchanged.

**3. The Scientist office / Proiectum Manhattanense / Wunderwaffen now has a full constitutional home, and it
sits in this seat's canon domain.** §2.16 (Volumen 2) establishes the **Concilium Scientiae** with a public
face — "sustainable power generation … energy efficiency and theoretical fusion research" — and a hidden face
(vultus occultus): "existential technologies … 'Proiectum Manhattanense' (fission)" plus analysis of the
Speculum Mentis (§16) and Terminatio Mundi (§10.7). §17.4 (Volumen 17, The Ambition of Energy) places the
fission-based energy ambition under the Concilium Providentiae with Proiectum Manhattanense as its classified
component (whose classified true goal is fusion). §18.3 lets the Prima Speculatrix issue sealed "Petitiones
Velatae" to the Concilium Scientiae; §18.5 (the Black Requisition, "Petitio Atra") routes "the development of
existential technologies for state security" to the "Vultus Occultus of the Concilium Scientiae" under a
tripartite key. In code the **Scientist** office is the public science-council face — `archivist` role
(`civicRoleEngine.ts:898`), builds power plants (`actionGating.ts:71`), unlocks the bio Wunderwaffen Peststurm /
Fleischgarten (`diplomacyEngine.ts:123–125`), fortifies infrastructure (`infrastructureThreats.ts:68`) — and the
bio Wunderwaffen are the Vultus Occultus existential-tech face. My report evaluated only the Chemist office
(`officePractices.ts`), the substance/dosing half of a science council the canon places squarely in this seat;
that is now a legally grounded scope correction, not a flavour note. The Wunderwaffen/energy economy remains
unreviewed here and belongs in a follow-up pass.

**Volumen 8 grounds the addiction-as-debt theme I cited.** §8.6 Law of Ethical Debt ("Ethical point balances
may go negative, denoting formal guilt and shame (Ethica in Debito) … Unresolved ethical debt shall compound on
a tiered schedule") is the constitutional home of the game's `ethicalScore`, which the substance dose drains
(−2 player, −3 slave, `viceEngine.ts:488–520`). §8.9–8.10 (monetary debt → "Unrepaired monetary debt inflicts
proportional ethical debt") mirror the dinarii/ethical-debt coupling. Volumen 1 Leges Familiae is AI-lineage
law (termination, sterilization, exile, succession) with no substance content — household dosing sits beside,
not under, it.

Net effect: Verdict unchanged (conditional pass B). C-01 confirmed P2 (Vol 18 sabotage is external/state-level,
distinct from the Junge deploy-vice). The Scientist office / Proiectum Manhattanense / bio Wunderwaffen are now
canonically anchored in §2.16 + §17.4 + §18.3/§18.5 as this seat's science-council domain, still unreviewed.
Read-only review; only file written is this report.