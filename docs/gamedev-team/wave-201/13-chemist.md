# Wave 201 — Chemist Review

## Verdict

**Conditional pass.** The substance economy is the most defensively engineered system I read this
wave: three fictional compounds (Soma, Nectar, Dust) with a closed buy/sell loop, a bounded
per-cycle dose high, one shared addiction/withdrawal ledger across the sovereign, spouse, heirs
and slaves, and NaN/corrupt-save guards at every entry point. Dosing, addiction and side effects
are faithful to `doctrine/family-relationships.md`, and the Jungen dose table matches
`doctrine/atlantis-jungen.md` number-for-number. The single real break is **poison-as-a-weapon**:
the doctrine documents a Junge "deploy a vice against a target" verb (dust in a rival's drink,
nectar to a prisoner) that has no implementation anywhere in `src/game/` — the Jungen vice module
exports exactly five functions and none of them doses a target. Grade B.

Already strong: the buy→sell money-printer is provably closed by mid-slippage plus a 0.72× spread;
the Empty-Cup void after a dose (W2-CHEM-EMPTY-CUP-98) is wired and tested; and three focused
suites pass (33 + 49 + jungen-dose cases).

## Evidence inspected

**Faithfulness by pillar (read against the doctrine, not the wave-98 playbook):**

- **Substances** — faithful. Exactly three vices exist (`types.ts:3531`), priced and moralised at
  `viceEngine.ts:23–27`; `jungenOperations.ts:11` states "no fourth substance exists (morphia was
  dropped)", and morphia survives only as a legacy save tolerance (`types.ts:601`, `saveSystem.ts:1490`).
- **Dosing** — faithful. Player dose `+8` dependence / `−2` ethics / stock `−1` (`viceEngine.ts:481–505`)
  matches `family-relationships.md:193`; the Jungen table (`jungenOperations.ts:67–70`) matches
  `atlantis-jungen.md:230–238`; the race dose (`raceEngine.ts:1215–1222`) is substance-distinct.
- **Poison** — partially faithful. The evil-spouse poison is real (`spouseDynamics.ts:541–555`), but the
  Jungen "deploy a vice against a target" poison verb is documented and absent (finding C-01).
- **Addiction** — faithful. `stepAddiction` (`viceEngine.ts:218–221`) and `treatDrugAddiction` (:742–788)
  match the doctrine's `+3/−1`, `150 DA` rehab and per-target reduction amounts.
- **Side effects** — mostly faithful. The withdrawal energy drain (`:52–56`) and race overdose risk
  (`raceEngine.ts:1226–1235`) match; the lab-worker health drain is slave-only (C-04) with a one-cycle lag (C-05).

Files read in full or by line-range, with executed anchors:

- `src/game/viceEngine.ts` (805 lines, full read):
  - `SUBSTANCE_META` :23–27 — `soma {basePrice 18, morality −1}`, `nectar {35, −2}`, `dust {70, −4}`.
  - `PLAYER_DOSE_HIGH_ENERGY` :65–69 — `soma 4, nectar 8, dust 14`.
  - `playerWithdrawalEnergyCost` :52–56 — `withdrawal > 0 && habit > 0 ? max(1, round(habit/20)) : 0`.
  - `stepAddiction` :218–221 — withdrawal `+3` (addiction>0, no supply), `−1` (supplied), `−2` (clean).
  - Sovereign drift :225–236 (post-step `dealers > 0`); spouse/heir/slave drift :238–259 (pre-step `vice.dealers`).
  - Slave lab-worker health :268–272 — `−2` working, extra `−2` when `withdrawal ≥ 60`, `+3` addiction.
  - Heir/spouse lab-worker :275–281 — `+3` addiction, no health drain.
  - `consumeSubstance` :419–563 — player high :485–520; spouse `+10` :522–536; heir `+12`/+2 affinity :538–551; slave `+14`/+4 health/+3 workRate :553–562.
  - `treatDrugAddiction` :742–788 — `150 DA`; player `−35`, spouse `−30`, heir `−30`, slave `−25`.
  - `buildDrugLab` :570–618 — `600 DA`, `3 Promethium + 2 Aether Cores`, Chemist or Imperator only.
  - `buySubstance` :320–365 (mid-slippage) and `sellSubstance` :367–417 (`0.72×` spread).
- `src/game/jungenOperations.ts`:
  - `JUNGEN_DOSE_TABLE` :67–70 — `nectar {rite zersetzung, +6 darkness, −4 psyche, +12 dependence}`, `soma {interrogation, +4, −2, 0}`, `dust {torture, +8, −8, ethical −10}`.
  - `JUNGEN_DOSE_COST_DIVISOR = 20` :42–43; cost `round(price × darkness / 20)` at :180.
  - `export function` census :100 / :176 / :189 / :281 / :326 — five functions; none doses a rival or prisoner.
- `src/game/raceEngine.ts`:
  - `doseEffect` :1215–1222 — distinct per-substance speed/stamina/addiction.
  - `cursusOverdoseRisk` :1226–1235 — base `alcohol 6 / soma 18 / nectar 12 / dust 30`, `+15×(dose−1)`, `+withdrawal×0.1`.
  - Collapse gate :1258 — `doses ≥ 2 || stamina ≤ 20 || withdrawal ≥ 50`.
- `src/game/spouseDynamics.ts` :541–555 — evil-spouse poison `evil && rng() < 0.35`, outcome `poisoned`.
- `src/game/officePractices.ts`:
  - Chemist office :195–205 — `costEnergy 15`, "Compound a draught and watch the mind bend to the mirror of the arena."
  - Practices :274–300 — Fury Tincture `might +2, health −6`; Serenity Draught `resilience +2, health +8`; Clarity Tonic `intellect +2, agility +2`.
- `src/game/types.ts` :3531 — `SubstanceId = 'soma' | 'nectar' | 'dust'`; :601 — `substance: SubstanceId | 'morphia'`.
- `src/game/saveSystem.ts` :1490 — `JUNGEN_VICE_SUBSTANCES = ['soma','nectar','dust','morphia']` (legacy tolerance).
- Doctrine: `doctrine/family-relationships.md` :168–193 (vice economy) and :68 (spouse poison);
  `doctrine/atlantis-jungen.md` :230–244 (Jungen dose + deploy-vice), :313, :330; `doctrine/jungen-manual.md` :66–68.

Commands run (actual output copied from the runner):

- `git rev-parse HEAD` → `2ba39527e07f25e052c2d1b8aedccfdc5d053f32` (Wave 200 close; the brief's `c6f037b` is the prior commit).
- `./node_modules/.bin/tsx --test src/game/viceEngine.test.ts` → `33 cases`, `pass 1, fail 0`.
- `./node_modules/.bin/tsx --test src/game/jungenOperations.test.ts` → `pass 1, fail 0`.
- `./node_modules/.bin/tsx --test src/game/raceEngine.test.ts` → `49 cases`, `pass 1, fail 0`.
- `grep -rn 'deploy|slip|drink|rival|poison|resistance' src/game/jungen*.ts` → no target-dosing function; only prisoner enumeration and a `silver_tongued` trait hit.

## Findings

| ID | Sev | Evidence (`file:line` or command) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| C-01 | P1 | `doctrine/atlantis-jungen.md:241–244` documents "deploy a vice against a target" (dust in a rival's drink = psyche roll −15; nectar to a prisoner = −30% resistance; cost halved, Junge dependence rises by half). `src/game/jungenOperations.ts` exports only `doseJungeVice`, `consumeJungenViceDose`, `jungeViceStock`, `pendingJungeDose`, `jungeDoseRefusal` (:100/176/189/281/326) — none doses a rival or prisoner. | The Jungen "vice as a weapon" loop (and torture's "tongue-loosening vice", `atlantis-jungen.md:313,330`) is a documented verb with no code path. Doctrine is gameplay (served in-game via `/api/docs`), so a player following the guide hits a dead button. | Add one `deployJungeViceTarget(campaign, heirId, targetId, substanceId)` in `jungenOperations.ts` and spend it in `jungenEngine.ts` rite resolution — see W2-CHEM-201-01. |
| C-02 | P2 | `src/game/viceEngine.ts:522–562` — a spouse/heir/slave dose applies identical `+10/+12/+14` dependence and buffs regardless of compound; only the player's own high (`PLAYER_DOSE_HIGH_ENERGY` :65–69) and the Jungen/race tables differentiate. | `doctrine/jungen-manual.md:66–68` gives each compound a distinct character ("Nectar silences the nerves, Soma steadies the hand, Dust opens the mind"), but household dosing is mechanically fungible. | Give the household dose a per-substance delta (e.g. Nectar +2 affinity, Dust −2 health) or strike the distinct-character claim from the guide. |
| C-03 | P2 | `src/game/viceEngine.ts:228` computes the sovereign's drift against the post-step `dealers > 0`, while spouse/heirs/slaves use the pre-step `vice.dealers > 0` at :239, :244, :259. | One-cycle supply-detection lag: the cycle a Benevolent Imperator closes the dens (dealers 2→0), the sovereign is already spared the withdrawal energy cost but household members still drift as "supplied". | Pass the same `dealers > 0` value into all four `stepAddiction` calls. |
| C-04 | P2 | `doctrine/family-relationships.md:192` says "lab workers lose 2 health per cycle", but `src/game/viceEngine.ts:268–272` drains health only for **slave** workers; heirs and spouses assigned to a lab gain `+3` addiction with no health loss (:275–281). | A spouse or heir lab worker is cheaper than the doctrine implies — no health cost for the extra addiction. | Either drain health for all lab workers or qualify the doctrine line as "slave lab workers". |
| C-05 | P2 | `src/game/viceEngine.ts:269` reads the pre-drift `s.withdrawal` for the ≥60 health penalty, while :267 writes `drift.withdrawal`. | The −2 withdrawal health hit is delayed one cycle past the threshold crossing (a slave at 59 that drifts to 62 is not penalized this cycle). | Use `drift.withdrawal` in the health expression. |
| C-06 | P2 | `doctrine/family-relationships.md:193` documents the player's own dose as "Take Soma / Take Nectar" only, but `src/game/viceEngine.ts:419–520` accepts Dust for the player too (`PLAYER_DOSE_HIGH_ENERGY.dust = 14`). | The guide understates the player's habit options: Dust's +14 Aether high is undocumented in the player-facing habit section. | Add the Dust dose (and its +14 high) to the player's own-habit sentence in `family-relationships.md:193`. |

**Already strong (keep).** The buy→sell money-printer is closed: buys pay mid-slippage and sells take a
0.72× spread, so any round trip is a loss (`viceEngine.ts:336–388`). Corrupt-save hardening is
thorough and named — `streetPrice` clamps to the 0.6–2× band (:34–39), `streetStock` floors to 0
(:42–44), `normalizeQuantity` rejects non-finite (:316–318), and `stepVice` prunes dead/duplicate
lab workers before counting (:127–155). The Empty-Cup void after a dose (W2-CHEM-EMPTY-CUP-98) is
wired and tested. The Jungen dose table matches doctrine exactly, and the race overdose roulette is
a real hashed risk (cycle × 733, target-key × 31, dose × 17, substance × 7), not a flat chance.

## Wave-2 task

### W2-CHEM-201-01 — Implement the documented "deploy a vice against a target" verb

- **Goal:** A Junge can spend a dose of stock on a rival or prisoner before a Zersetzung / interrogation / torture rite: Dust forces a −15 psyche roll on a rival before Zersetzung, Nectar lowers a prisoner's interrogation resistance by 30%; the DA cost is halved and the Junge's dependence rises by half the ordinary dose — matching `doctrine/atlantis-jungen.md:241–244`.
- **Files:** `src/game/jungenOperations.ts` (new pure `deployJungeViceTarget` + a shared refusal helper), `src/game/jungenEngine.ts` (spend the pending deploy when the named rite resolves), a new `src/game/jungenViceDeploy201.test.ts`, and a new `tests/e2e/jungen-vice-deploy-proof.mjs`.
- **Acceptance:**
  - Unit: (1) dust deploy books `−15` to the rival's next Zersetzung psyche roll and `+6` Junge dependence (half of 12); (2) nectar deploy lowers the prisoner's interrogation resistance by 30%; (3) cost = `round(price × darkness / 20 / 2)`; (4) a refusal (no stock / already deployed / graduated / sealed rite) spends nothing.
  - `./node_modules/.bin/tsx --test src/game/jungenViceDeploy201.test.ts` passes; `npm run lint` clean.
  - One focused SwiftShader E2E clicks the deploy in the dosing tray and asserts the roll/resistance change on the next rite.
- **Out of scope:** race/arena dosing, spouse poison, the tavern, treatment, any new substance or a fourth compound, UI chrome beyond the existing dosing tray.
- **Runner-up / next:** W2-CHEM-201-02 — fold the three P2 numeric lags into one pass: use `drift.withdrawal` at `viceEngine.ts:269`, unify the dealer-supply value at :228/239/244/259, and reconcile the lab-worker health drain with `family-relationships.md:192`.

## Confidence

- **High** on C-01 (the deploy-vice gap): the absence is a code census — `grep 'export function' src/game/jungenOperations.ts` returns exactly five functions, none target-directed, and no target-dosing symbol exists elsewhere in `src/game/jungen*.ts`.
- **High** on the substance/dose/addiction/side-effect arithmetic: numbers were read line-by-line and cross-checked against doctrine, not inferred from narration.
- **Medium** on C-02/C-03/C-04/C-05/C-06 severity: these are real numeric/doc inconsistencies but none crash or break the primary loop; I did not diff them against every UI string.
- **Unverified:** I did not run `npm test` (the full 320-file fleet), `npm run lint`, `npm run build`, any browser/Chrome E2E, or the `wave:check` gate; I did not open the in-game Codex to confirm the doctrine strings render exactly as authored; I did not verify the exact UI label of the player's own Dust dose (doctrine names only Take Soma / Take Nectar).

Read-only review; no app/tests/git changes, no files changed except this report.