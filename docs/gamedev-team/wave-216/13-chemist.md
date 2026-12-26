# Chemist Review

Wave 216 re-elicitation of the Chemist seat at HEAD 5c90f73. This report re-reads the current source rather than trusting the Wave
206 narration, and checks whether waves 207–215 closed anything for this seat before re-reporting it.

## Verdict

**Conditional pass — grade B, unchanged from Wave 206.** Substances, dosing, addiction, side effects and the Chemist office are
faithful as gameplay; the one lore-promised verb (a Junge dosing a target) still has no code, and four smaller arithmetic/preview
asymmetries remain.

- **Faithful:** three compounds (`viceEngine.ts:23–27`), substance-distinct player/Jungen/race dosing, one shared 0–100 addiction
  ledger (`viceEngine.ts:79–93`), a capped once-per-cycle sovereign high (:490–494), and a real Chemist office in both the polity
  (`polityEngine.ts:667–690`) and the Chancery arena practice (`officePractices.ts:274–300`).
- **Unchanged from Wave 206:** five P2 findings below remain open. Waves 207–215 were entirely shadow-seizure / Zersetzung work;
  no file in the chemist surface changed since the Wave 206 report point (58bfaa8).
- **No P0/P1 found:** nothing here breaks the primary loop, loses data or opens an exploit. Grade stays B for the missing deploy
  verb and the C-06 preview gap.

## Evidence inspected

### Closure ledger — what waves 207–215 actually changed

- 207 — W2-RT-206-01: `commitSeizureVictim` (`src/game/jungenEngine.ts:1222–1262`) archives the seized citizen to the Mirror. Not
  this seat.
- 208 — W2-PSY-206-01: `jungenSeizureDigestNotes` (`src/game/jungenEngine.ts:1380`) digest notes. Not this seat.
- 209–210 — browser proof of the stranger-only victim fallback. Not this seat.
- 211 — W2-ZER-206-01: shared twice-a-cycle cap in `src/game/zersetzungResolver.ts`. Not this seat.
- 212–215 — browser proofs of the shared cap. Not this seat.
- `git diff --stat 58bfaa8..HEAD -- src/game/viceEngine.ts src/game/officePractices.ts src/game/jungenOperations.ts
  src/components/OfficePracticesPanel.tsx src/game/spouseDynamics.ts` → empty (no chemist-surface change since the Wave 206
  report).
- `git diff --stat 49499a9..HEAD -- src/game/viceEngine.ts src/game/officePractices.ts src/game/jungenOperations.ts` → empty.
- `grep -rn 'deployJungeViceTarget' src tests` → no matches.

### Source read (working tree 5c90f73)

- `src/game/viceEngine.ts` (805 lines) — `SUBSTANCE_META` :23–27; `playerWithdrawalEnergyCost` :52–56; `PLAYER_DOSE_HIGH_ENERGY`
  :65–69; `CHEMIST_DOSE_DEPENDENCE = 12` :77; `doseDependence` :79–83; `addDrugDependence` :85–93; `stepVice` :117;
  `stepAddiction` :218–221; post-step `dealers` :168 passed to player drift :228 while spouse :239 / heir :244 / slave :259 pass
  the pre-step `vice.dealers`; slave health :268–272 reads the pre-drift `s.withdrawal`; household dose :523 (spouse +10) / :545
  (heir +12) / :557 (slave +14, health +4, workRate +3); `consumeSubstance` :419; `buildDrugLab` :570–618; `treatDrugAddiction`
  :742–788; `bribeViceRegulators` :790.
- `src/game/officePractices.ts` (1437 lines) — chemist meta :195–205; Fury/Serenity/Clarity :274–300 (effect strings
  :279/:287/:295); `CHEMIST_EFFECTS` :753–757; `previewChemistOutcome` :872–905 (health check :878; 2-dose cap :880);
  `spliceOrDose` :981–1045; prisoner option :608–613 (no stats/health/chemistDoses); prisoner path :1135–1149.
- `src/components/OfficePracticesPanel.tsx` — protocol effect text rendered unconditionally :604; `chemistOutcomes` only when
  `showLedger` :329–334; `hasSubjectLedger` :72–80 is false for the prisoner option; `chemistOutcomes` empty ⇒ preview block :490
  not reached.
- `src/game/jungenOperations.ts` (332 lines) — `export function` census :100/:176/:189/:281/:326 (five; none target-directed);
  `JUNGEN_DOSE_TABLE` :67–70 (nectar dependence 12; soma/dust 0).
- `src/game/spouseDynamics.ts` :477 / :542–555 — evil-spouse poison risk 0.35, murder flag and chronicle outcome.
- Lore (not spec): `doctrine/atlantis-jungen.md:64` (deploy-vice promise), :55 ("laced cups"), `doctrine/office-practica.md:17`
  (war captives take the condition alone), `doctrine/theory-codex/doctrine-prompt.json` (19 volumens) grep for
  substance/dose/poison terms → zero law sections.

### Commands run (read-only)

- `git rev-parse HEAD` → `5c90f730aeb5cfaa68e80d2c32d59b7930fe696b`.
- `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` → 33 cases pass, 0 fail.
- `./node_modules/.bin/tsx --test src/game/officePractices.test.ts` → 13 cases pass, 0 fail.
- `./node_modules/.bin/tsx --test src/game/jungenOperations.test.ts` → 16 cases pass, 0 fail.
- `grep -nE '^export function' src/game/jungenOperations.ts` → five functions, lines 100/176/189/281/326.
- `wc -l` → viceEngine 805, officePractices 1437, jungenOperations 332.

### Executed probe (scratch /tmp/chemist-216-probe.ts, not a workspace write)

A tsx script built a campaign with `imperatorWickedness = -80`, `dealers = 2`, `spouseState.drugAddiction = 10`,
`viceState.playerAddiction = 10`, `playerWithdrawal = 0`, then called `stepVice`. Output:

```
C-03 dealersAfter=0 playerWithdrawal=3 spouseWithdrawal=0
C-05 withdrawalBefore=59 withdrawalAfter=62 health=90 (health penalty threshold checks pre-drift 59)
C-05 nextCycle withdrawal=65 health=88 (now health penalty applied)
```

Read: after the dens close 2→0 the sovereign is treated as unsupplied (+3 withdrawal) while the spouse is still treated as
supplied (0). A slave at withdrawal 59 drifts to 62 but health stays 90 until the next cycle, when it falls to 88.

### What holds (keep)

- **One addiction ledger.** `doseDependence` / `addDrugDependence` (`viceEngine.ts:79–93`) share one clamp path;
  `CHEMIST_DOSE_DEPENDENCE = 12` (:77) is used by the Chemist draught and the prisoner path.
- **Sovereign high is bounded.** `PLAYER_DOSE_HIGH_ENERGY` (:65–69) gives substance-distinct Aether; `doseHigh` is capped to
  `aetherRoom` and once per cycle (:490–494).
- **Withdrawal is a real cost.** `playerWithdrawalEnergyCost` (:52–56) drains the grid; `stepAddiction` (:218–221) drives the +3 /
  −1 / −2 drift.
- **Closed Chemist economy.** `buildDrugLab` :570–618 (chemist-or-imperator :583), `assignLabWorker` :620, `treatDrugAddiction`
  150 DA :742–788, `bribeViceRegulators` :790.
- **Chemist is a full office.** Polity entry `polityEngine.ts:667–690` (Magister Chemiae, requires scientist), civic role Nocturne
  Distiller `civicRolesEngine.ts:62` with its service, arena calling `arenaCallings.ts:215–223`.
- **Preview shares its arithmetic with the practice.** `CHEMIST_EFFECTS` (:753–757) is read by `previewChemistOutcome` and
  `spliceOrDose` (:1013); `capped = dosesBefore >= 2` (:880) is surfaced.
- **Spouse poison is real.** `spouseDynamics.ts:477` (poisonRisk = evil ? 0.35 : 0) and :542–555 (murder flag + chronicle
  outcome).
- **Tests pin the layer.** 33 + 13 + 16 cases pass on the current tree (commands above).

### Faithfulness by pillar (the seat question)

- **Substances — faithful.** Exactly three vices (`types.ts:3531`); `SUBSTANCE_META` (`viceEngine.ts:23–27`) prices and moralises
  them (Soma 18/−1, Nectar 35/−2, Dust 70/−4).
- **Dosing — faithful.** Player high is substance-distinct (:65–69), the Jungen tray table is compound-specific
  (`jungenOperations.ts:67–70`), the race dose is compound-specific (`raceEngine.ts:1215–1222`), and the Chemist cap is real
  (:880). The household path is the exception (C-02).
- **Poison — partial.** Evil-spouse poison exists (`spouseDynamics.ts:477`, :542–555); the Junge deploy verb does not (C-01).
- **Addiction — faithful.** One shared ladder (`doseDependence` / `addDrugDependence` :79–93), 0–100 clamp,
  `CHEMIST_DOSE_DEPENDENCE = 12` :77.
- **Side effects — mostly faithful.** Withdrawal drains the grid (:52–56), lab workers lose health and gain addiction (:266),
  overdose risk is real (`raceEngine.ts:1226–1235`); two one-cycle lags remain (C-03, C-05).
- **Chemist office — faithful, one preview gap.** Three draughts, 2-dose cap, shared `CHEMIST_EFFECTS`, Chancery audit verdicts;
  the war-captive path drops the advertised stat/health effect (C-06).

### Checked and cleared (not filed)

- `blockedViceAction` now guards only the sovereign's own dose (`viceEngine.ts:429–432`) — household dosing is supply-gated by
  design (Wave 127 comment :425–428), not a finding.
- The player high is once-per-cycle and capped to `aetherRoom` (:490–494) — no repeat-dose farm.
- Lab-worker health drain is slave-only — left as the intentional asymmetry (Wave 201 C-04 dropped).
- Data guards: bad `playerAddiction` / `playerWithdrawal` are clamped (:174–175); a non-finite slave health is treated as 0
  (:263).

## Findings

| ID | Severity | Evidence (file:line or command output) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| C-01 | P2 | `doctrine/atlantis-jungen.md:64` promises a Junge can deploy a vice **against a target**; `jungenOperations.ts` exports only pendingJungeDose :100, jungeDoseRefusal :176, doseJungeVice :189, consumeJungenViceDose :281, jungeViceStock :326; `grep -rn 'deployJungeViceTarget' src tests` → no matches. The "laced cups" line at :55 also has no match in `jungen*.ts`. | The lore's poison-as-a-weapon verb has no gameplay path; a player reading the in-world text finds a dead concept. Still the open backlog item W2-CHEM-201-01 / W2-CHEM-206-01. | Implement `deployJungeViceTarget(campaign, heirId, targetId, substanceId)` and spend it in `jungenEngine.ts` rite resolution — see Wave-2 task. |
| C-02 | P2 | `viceEngine.ts:523` (spouse +10), :545 (heir +12), :557 (slave +14, health +4, workRate +3) apply the same numbers for every compound; only the message label differs. The player dose (:493/:501, `PLAYER_DOSE_HIGH_ENERGY` :65–69) is substance-distinct. | "Which compound to dose the household with" is mechanically meaningless beyond cost/stock; the substances' distinct character never surfaces here. Repro: `consumeSubstance(c, 'soma', 'spouse')` and `consumeSubstance(c, 'dust', 'spouse')` yield the same +10. | Give the household dose a per-compound delta (e.g. Nectar +2 affinity, Dust −2 health, Soma +workRate) or accept fungibility and stop advertising distinct effects. |
| C-03 | P2 | `viceEngine.ts:228` passes post-step `dealers > 0` (computed :168) to the sovereign's drift; :239 / :244 / :259 pass pre-step `vice.dealers > 0`. Probe: `dealersAfter=0 playerWithdrawal=3 spouseWithdrawal=0`. | One-cycle supply-detection lag: the cycle a benevolent Imperator closes the dens (2→0) the sovereign is already treated as unsupplied while the household is still "supplied" (and a wicked opening 0→1 does the reverse). Fix: pass the same `dealers > 0` to all four `stepAddiction` calls. | Use the post-step `dealers > 0` at :239, :244, :259 (same predicate as :228). |
| C-05 | P2 | `viceEngine.ts:269` reads pre-drift `(s.withdrawal ?? 0) >= 60` while :267 writes `drift.withdrawal`. Probe: 59→62 keeps `health=90`; next cycle 65 → `health=88`. | A slave at withdrawal 59 that drifts to 62 escapes the −2 withdrawal health penalty for one cycle. | Use `drift.withdrawal` in the health expression at :269. |
| C-06 | P2 | `officePractices.ts:279/:287/:295` advertise "might +2, health −6" etc.; the prisoner option (:608–613) has no stats/health/chemistDoses, so `previewChemistOutcome` returns null (:878) and the prisoner path (:1135–1149) applies only `psychState` + addiction. `OfficePracticesPanel.tsx:604` still renders `protocol.effect` for every subject. | A player dosing a war captive sees the slave stat/health effect text but gets none of it, and gets no pre-commit preview for the captive. | Show a prisoner-specific effect string ("condition → feral/serene/lucid; addiction +N") and a prisoner preview, or route captives through the same stat/health arithmetic. |

**Status.** These are the same five rows as Wave 206 (IDs kept); none is new, none is closed. Wave 201's C-04 (lab-worker health
drain asymmetry) stays dropped as intentional; the old doc-parity complaint (Wave 201 C-06) stays dropped because `doctrine/*.md`
is in-world lore, not a developer spec.

## Wave-2 task

### W2-CHEM-216-01 — Make the Junge's dose a weapon: implement deployJungeViceTarget for rival or prisoner

- **Goal:** Give `doctrine/atlantis-jungen.md:64` its missing verb: a Junge spends one stock dose on a named rival or prisoner
  before the named rite resolves — Dust subtracts 15 from the rival's next Zersetzung / street psyche roll, Nectar lowers a
  prisoner's interrogation resistance 30%, the Junge's own dependence rises by half the ordinary dose, and the DA cost is halved.
- **Files:** `src/game/jungenOperations.ts` (new pure `deployJungeViceTarget` + refusal helper), `src/game/jungenEngine.ts` (spend
  the deploy when the named rite resolves), new `src/game/jungenViceDeploy216.test.ts`, new
  `tests/e2e/jungen-vice-deploy-proof.mjs`.
- **Acceptance:**
  - Unit: Dust deploy books −15 on the rival's next Zersetzung/street psyche roll; Nectar deploy cuts the prisoner's interrogation
    resistance 30%; cost = round(price × darkness / 20 / 2); Junge dependence +6; refusals (no stock, already deployed, graduated,
    sealed rite) spend nothing and reuse `jungeDoseRefusal` text.
  - `./node_modules/.bin/tsx --test src/game/jungenViceDeploy216.test.ts` passes; `npm run lint` clean.
  - One focused SwiftShader E2E clicks the deploy in the dosing tray and asserts the roll/resistance change on the next rite.
- **Out of scope:** race/arena dosing, spouse poison, the tavern, treatment, a new substance, UI chrome beyond the dosing tray,
  any edit to `doctrine/*.md`.
- **Runner-up / next:** W2-CHEM-216-02 — ledger coherence pass: unify the dealer-supply predicate at
  `viceEngine.ts:228/239/244/259`, read `drift.withdrawal` at :269, give the household dose a per-compound delta (:523/:545/:557),
  and add a prisoner-specific effect string + preview (`officePractices.ts:878`, `OfficePracticesPanel.tsx:604`).

## Confidence

- **High on C-01:** code census — `grep -nE '^export function' src/game/jungenOperations.ts` returns exactly five functions, none
  target-directed; no `deployJungeViceTarget` symbol exists.
- **High on C-02/C-03/C-05:** numbers read line-by-line and reproduced by the /tmp probe above.
- **High on C-06's code path** (`health === undefined` → null preview; prisoner option has no stats/health), **medium on its
  player impact** — no browser check.
- **Medium on severity:** all five are P2 — real but recoverable; none crashes, loses data, or breaks the primary loop.
- **Unverified:** no `npm test` full fleet, no `npm run lint`, no build, no browser E2E, no wave gate; I did not open the Chemist
  panel or Codex to see the effect strings rendered; I did not test the proposed deploy-verb numbers against a live Junge cost
  path.
- **Boundary:** the Zersetzung office suite and shadow seizure belong to seats 14 / 03; read only to confirm they do not subsume
  the dosing verb.
- Only file written is this report; no app/tests/git changes.
