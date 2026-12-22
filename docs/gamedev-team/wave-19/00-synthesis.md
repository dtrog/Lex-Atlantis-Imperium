# Wave 19 synthesis — sixteen-seat review of the post-Wave-18 build

**Review-only wave · 2026-12-22 · status: 16/16 reports gated PASS; the accepted queue below is NOT yet implemented.**

Wave 19 is the first **sixteen-seat** review of the city. At the user's direction the panel grew from ten to sixteen seats so it also hears **player kinds, crime economics, the chemist, the Zersetzunger, the propagandist and the economist** — six distinct perspectives, not aliases. The wave looks at the post-Wave-18 build: the four new texture surfaces, the W17 onboarding anchors, W16 story truth, the W15 Deed Cinema, the W14 Ink Stage Kit / cast / audio spine / Domus outcome truth, the Mädchen Vanguard yard, and the still-open W2-DOMUS-GPU-01 flake. No seat edited app code or ran Chrome. The lead's only code edits during the wave were the gate/roster hardening (W2-GATE-01) and the user's title tagline.

## Seats at a glance

| Seat | Verdict | Strongest signal |
| :--- | :--- | :--- |
| Redteam + Testing (01) | **Do not call this build green** | RT-01 P1: Household Hub `Strike Spouse/Heir` says HELD while `familyLifeEngine` records `spouse_beater` +14 grievance; the HTTP-success is not the truth. W2-DOMUS-GPU-01 still worked around. |
| Gameplay + Onboarding (02) | conditional pass | GP-01 P1: fresh Citizen's CTA scrolls/flashes the top of the 3D page; the performable `Take Post` lives in `CivicRolePanel` far below the canvas. Research/power-plant milestones are dead ends for other roles. |
| Psychologist + Personas (03) | pass on theatre and text-truth; **fail on agency** | Outcome copy is now true, but no Domus act asks the player to accept stakes before a coin-flip decision (W2-DOMUS-03). |
| Eugenicist (04) | pass with minor conditions (B) | The earlier age/safety alarm is **withdrawn** as a mis-framing of fictional brutality; real defect is audit truth: ledger literals vs clamped save, no Libitinarius remains cause, "Fallen" present tense at birth (W2-EUGENICS-TRUTH-01). |
| Storyteller + Lore (05) | conditional pass | Street-level war/house story holds; the enrolled Mädchen heir is still drawn and dossiated in the villa while the Yard counts her (W2-STORY-01). Domus rites also still hard-code "Domus Corvus"; stale "No foreign war" survives in War Table ledger (ST-03/ST-07). |
| Art Director (06) | conditional pass (B−) | The Palatium is now the weakest visual link: camera shows neither throne nor Imperator, and porphyry reads as an all-over carpet under a white-hot dome (W2-PALACE-01). Asylum is the W18 win. |
| Art Refiner (07) | conditional pass (B) | Fit, not more sheets: mosaic wraps the asylum cylinder side at 111:1; plinth inherits steps' `[2,1]`; Chancery velvet is darker than the flat wall it replaced; Mädchen repeat 1.3; manifest says wall 5.0 m but it is 3.4 m (W2-TEXFIT-01). |
| Programmer (08) | **red on the GPU claim** | W2-DOMUS-GPU-01 is not proven: E2E still relaunches Chrome after the third chamber, and the one fresh failure is a 15 s CDP `Runtime.evaluate` timeout at adultery under load — not a missed beat. Shadow-target disposal is genuinely fixed. |
| Audio Engineer (09) | conditional pass | Deed Cinema (W15) is silent for 6.6 s over an unducked bed; Mädchen Yard has no identity cue; eugenics dead-duck tail; W2-AUDIO-12. |
| DeepSeek Harness + AI (10) | conditional pass (C) | Gate **failed open** before this wave; accepted `W2-TRUTH-01` docs fixes never landed; AI card still receives raw `wartable`/`polity` ids as "Current view". Gate is now fixed; docs truth remains (W2-TRUTH-02). |
| Player Kinds (11) | conditional pass; **fail on the player-addict and identity** | PK-01: player can be dosed by no UI and `playerAddiction` is write-only; PK-02: every dark verb gates at Stage 5 and the guide never names one. W2-KINDS-01. |
| Crime Economics (12) | conditional pass on machinery; **fail on the economy** | Five P1 payout holes: bribery is an ethics *inversion* (+64.6 ethics & −25 heat per 200 DA), flat 4-ethics embezzlement, Spy Handler pays 34–76 DA forever, race tote 96.5% favourite at 1.89×, reduced-ration slave → +4 DA/cycle forever. W2-CRIME-ECON-01 needs a doctrine decision. |
| Chemist (13) | conditional pass (C+) | The Chemist's draughts bypass `drugAddiction`/`withdrawal`; a Cursus collapse is track-dead only; Hub doses are substance/quality-blind; `playerAddiction` write-only. W2-CHEM-LEDGER-01. |
| Zersetzunger (14) | conditional pass (C+) | Zersetzer still strikes `rivalFactions[0]` when all rivals are disenfranchised (burns 65 DA for nothing) while the badge says "All disenfranchised"; readiness omits cost/target/funding; the 40-row ledger is never shown. W2-ZERSETZUNG-01. |
| Propagandist (15) | **fail as a playstyle**, conditional pass on engine | Eight techniques collapse to four effect vectors (White 60 DA dominates Memetic 170 DA); 28 domestic clicks flip Dominance/State Control to 100 with no Tyranny/Opposition cost; buttons show no price/success; city HUD and AI card never hear it. W2-PROP-01. |
| Economist (16) | conditional pass (C+) | Envoy licence lane bypasses the whole research ladder — 11 techs for 3,122 DA / 0 energy vs 4,460 DA + 1,440 energy to research; the three tier-1 techs are licensable at vetting. W2-ECON-01. |

## What the expanded six seats changed

- **Crime no longer reads as a closed economy with a price** — the new seats found profit printers that the core panel never measured (`titheEngine` bribery ethics, `financeEngine` flat embezzlement cost, `operativeEngine` Spy Handler annuity, `raceEngine` tote, `slaveEconomyEngine` ration floor).
- **The "addict" player kind does not exist in the UI**: `playerAddiction` is written but never read; only spouse/heir/slave can be dosed.
- **The dark-path ladder is hidden until Stage 5** — vice, torture, Zersetzung, eugenics and the Cadre all open at Hegemon; the guide never names one.
- **The Chemist's central verb, dependence, does not connect to the dependence engines**; a track collapse does not touch the household roster.
- **The Zersetzunger's autonomous branch can spend money against a faction that no longer exists**, and the missing receipts are a pattern across both covert instruments.
- **The legitimate economy is not peer-balanced**: the Envoy's licence lane undercuts and bypasses the Archivist's research lane, and the slave-ration cut is an uncapped +4 DA/cycle faucet.

## Accepted queue (priority order)

### Wave 20 — truth, fit and small disjoint repairs (start here)

1. **W2-DOMUS-STRIKE-TRUTH-01 — Household Hub strikes must narrate what the engine did** (Redteam, **P1**, deterministic, small).
   Goal: `Strike Spouse` / `Strike Heir` / `Beat Slave` never report "the lesson held" when `brawlHouseholdMember`/`disciplineSpouse` recorded a backfire, a brand or grievance; the Hub reads the same outcome fields the engine returns, or treats an unclassified brawl as a strike with its own truth copy. Files: `src/game/domusCeremony.ts`, `src/game/domusCeremony.test.ts`, `src/game/domusCeremonyWiring.test.ts`, `src/components/HouseholdHubPanel.tsx` (thin), maybe `src/App.tsx` handlers. Acceptance: focused `tsx --test src/game/domusCeremony.test.ts src/game/domusCeremonyWiring.test.ts` plus wiring of strike buttons; a backfired strike copy never says HELD. Rollback: pure copy/branch patch; no balance changes.
2. **W2-EUGENICS-TRUTH-01 — the theatre reads what the engine applied** (Eugenicist, P1/P2 audit truth).
   Goal: ledger uses clamped before/after deltas, not literals in `App.tsx:3702-3704`; `consumeSentient` passes a remains `cause` so the Libitinarius receives the body; the birth frame no longer calls the victim "Fallen" in present tense once the progeny lives; the static Vanguard GLB / yard read the live `madchenYardBoard` roll (runner-up). Files: `beastLabEngine.ts`, `App.tsx`, `EugenicsExperiment3D.tsx`, tests, `eugenics-cinematic.mjs`, `docs/pets-and-beasts.md`. Acceptance: three old literal assertions updated together; focused `beastLabEngine` + eugenics tests. Rollback: additive result fields/copy. No age gates, no new beats.
3. **W2-ECON-01 — close the research bypass** (Economist, P1, small).
   Goal: tier-1 no-prereq techs are research-only; `exchangeTech` passes the same `canUseStageGatedFeature` gate as research; `techLicenseOptions` and `WarTableView` mirror the owned/available filter; docs corrected. Files: `diplomacyEngine.ts`, `civicInstruments.ts`, `WarTableView.tsx`, tests, `docs/finance-engine.md`, `docs/gameplay-complete-guide.md`. Acceptance: fresh Envoy sees no licence option for tier-1; licensed tech count needs at least one researched prereq; `civicInstruments.test.ts` and `diplomacyEngine.test.ts`. Rollback: one predicate + mirrored filter; no save schema.
4. **W2-TEXFIT-01 — one sheet, one face** (Art Refiner, small, high visual value).
   Goal: asylum cylinder gets side/top/bottom material array so mosaic only on cap; Palatium plinth gets square-texel clone and marble sides while steps keep porphyry; Chancery velvet real self-light (`emissive 0xd8ccff`, `emissiveIntensity 2.0`); Mädchen repeat `[1,1]`; manifest 3.4×2.5 correction. Files: `ImperiumWorld3DView.tsx` (:6753-6808), `worldTexturesWave18.ts`, run `texture-pass.mjs`; no new sheets. Acceptance: 5 checks from 07-art-refiner.md; four screenshots re-captured.
5. **W2-GP-01 — the Citizen's Next Step must land on a performable duty** (Gameplay, P1, small/medium).
   Goal: after W17, extend `GuideAnchor` and the guided/objective records so the Citizen CTA lands on `CivicRolePanel` (post buttons), Domus/Mädchen steps land on their existing anchors, and `first_research`/power-plant objectives only appear to roles that can perform them. Files: `progressionGuide.ts`, `App.tsx`, `progressionGuide.test.ts`, `onboarding-codex-handoff.mjs`; acceptance: fresh citizen CTA leaves `civic-role-panel` in viewport and a post `Start Duty` button visible; no 2D dashboard.
6. **W2-AUDIO-12 — Deed Cinema sound spine + release the duck** (Audio, P1 loud gap).
   Goal: `playDeedCue(virtue, beat)` for one/two/three/done; per-beat duck under 6.6 s; `musicEngine.releaseDuck()` called only from Close/Escape, not effect cleanup; Mädchen Yard identity cue as runner-up. Files: `audio.ts`, `musicEngine.ts`, `DeedCinematic3D.tsx` (and yard cue), audio tests + source pins. Acceptance: fake-WebAudio tests and wiring pins; no audio import cycle.
7. **W2-PALACE-01 — the sovereign back in the Palatium** (Art Director, visual P1).
   Goal: landmark camera frames Aurelian on a real throne seat, move the occluding hall lip/columns, restrain porphyry to bordered inlay, control dome emissive; files `ImperiumWorld3DView.tsx`, `worldTexturesWave18.ts`; acceptance: palace capture + world-click-pick E2E after the entity pickable moves. Adds only geometry, no GLB, no overlay.
8. **W2-DOMUS-GPU-02 — bound the Domus flake honestly and capture the wedge** (Programmer, test truth P1).
   Goal: at most three real browser sessions with engine readback, precise failure copy (CDP timeout vs missed beat), and one Chrome trace of the wedge; delete the "5 rites in 1 session proven" claim. Files: `domus-ceremonies.mjs`, new harness lib/test. Rollback: test-only. Root-cause W2-DOMUS-GPU-01 stays open until the trace says otherwise.

### Next in queue (Wave 21, after Wave 20 truth fixes)

9. **W2-STORY-01 — the heir goes to the Yard** (Storyteller): one child, one address; reroute enrolled Mädchen pose/copy from villa to Yard; runner-up Basilica clerk.
10. **W2-PROP-01 — Vox Atlantis answers** (Propagandist): priced buttons, success toast, visible campaign log, `cityMoodLine()` in 3D HUD/dossier, public mood in AI card. W2-PROP-02 (real per-technique effect matrix, one campaign/cycle) follows.
11. **W2-ZERSETZUNG-01 — safe, funded, legible Zersetzer** (Zersetzunger): guard disenfranchised/empty targets, align `describeOperativeReadiness` with cost/target/funded and show it on the Cadre card; manual ledger legibility runner-up.
12. **W2-KINDS-01 — the player's own habit** (Player Kinds): Take X + Treat controls in the Vice tab, `stepVice` reads `playerAddiction` with one clamped cost, habit readout; unit + one focused E2E. Runner-up: signpost the dark path.
13. **W2-CHEM-LEDGER-01 — one dependence ledger for every dose** (Chemist): Chemist draughts, Hub doses, Cursus doses and pets share `drugAddiction`/`withdrawal`; Cursus collapse real household outcome; Hub target picker and substance/quality table; ship in two commits (a: ledger/roster/supply guards; b: picker/table). Drop item 2 if the lead does not want to settle "is a Cursus collapse lethal" this wave.
14. **W2-DOMUS-03 — stakes-first Domus** (Psychologist): show exact odds/applied consequence before the roll; larger UX.
15. **W2-CRIME-ECON-01 — close the vice cover, embezzlement and Spy Handler printers** (Crime Economics): bribe gives no ethics; scaled embezzlement cost (+1 Dominance per 200 DA); Spy Handler ≤15 DA/cycle or non-cash. **Lead decision required on CE-01**: bribery-is-virtue is documented doctrine (`lore-doctrine-and-culture.md:52`); if doctrine stands, keep the heat sink but fix the other printers and log CE-01 accepted. Runner-up: race tote fair pricing + slave upkeep floor.
16. **W2-TRUTH-02 — docs truth**: `CLAUDE.md:9` and civic role skill still say War Table is gone; README/art-guide E2E list lag; W2-TRUTH-01 never fully landed.

## Needs a lead decision

- **CE-01 (crime)** — the ethics inversion on bribery is implemented doctrine, not just a bug. Accept the doctrine and tune the economics, or change the doctrine in guides + engine. Do not silently change both.
- **Cursus collapse lethality** in W2-CHEM-LEDGER-01 item 2: settle whether a track collapse kills/removes the household member, or ship the rest of the ledger without it.
- **"Sentient Hybrid" product name / Ludi Unterkind tone**: authorial calls, not safety flags. No age gate is proposed; the adult-elite Mädchen canon stands.

## Rejected / deferred

- **Another texture batch before fit** — rejected for this wave: Art Refiner's measured fit pass is the high-value work, not more sheets. W18 sheets are strong enough; fix the 5 seams first.
- **New 2D dashboards or new screens** — rejected by the mission; every accepted task above edits existing panels, world/copy, audio or tests.
- **Age/safety gates for Mädchen or Ludi Unterkind** — **withdrawn**; the revised Eugenicist report records this as a mis-framing of in-world fiction. Do not re-add.
- **Broad economy rebalance in one wave** — race tote, slave annuity, comfort-district heat ladder and smuggling/laundering are deferred (runner-ups) behind the five P1 printers and the doctrine decision.
- **New beats, GLBs or cameras for the eugenics theatre** — deferred; truth first (W2-EUGENICS-TRUTH-01).
- **W2-DOMUS-GPU-01 fix** — not accepted as a blind renderer change; W2-DOMUS-GPU-02 (bounded, honest, trace) comes first.

## What the wave agrees on

- **The city is in its best shape yet** — Asylum mosaic, ink-woodcut skyline, Mädchen Vanguard GLB, Domus theatre lighting, outcome-true copy and the War Table return all held up under the first sixteen-seat review.
- **The next wave is about truth, not new content**: the same three patterns recur across seats — the UI narrates something the engine did not apply (strikes, eugenics ledger, propaganda receipts, zersetzung readiness, trade corridor), a role's defining verb is disconnected from the simulation (Chemist dependence, player addiction, research bypass), and a gate/claim proves less than it says (Domus GPU, gate previously).
- **The expanded panel found P1s the ten core seats could not have**: crime-economics printers, the research bypass, player-kinds absence, Zersetzung dead-target waste, propaganda's mirage menu, and the Chemist's missing dependence link.

## Verification of this wave

- `npm run wave:check -- --wave 19 --require-synthesis` → 16/16 reports, 0 missing, 0 issues, synthesis present (after this file).
- Gate hardening landed during the wave: `scripts/gamedev-wave.mjs` expects **16 seats** and the five headings for review waves from 19; Wave 1 and 13 keep their ten-seat rosters; legacy implementation waves keep present-file validation. `src/game/gamedevWaveGate.test.ts` → **7 pass** (incomplete wave fails closed, complete 16 passes, missing Findings fails, synthesis alone fails, historical 13 ten-seat, legacy wave 2, duplicate titles).
- Full suite after gate/tagline bookkeeping: **2,222 tests pass, 0 fail** (`npm test`); `npm run lint` clean; docs + parity **184 pass**; last measured E2E set **23 focused E2Es** (W2-DOMUS-GPU-01 still has the relaunch workaround).
- No seat edited app code, tests or git; the only lead app edit during Wave 19 was the user-requested title tagline (`Imperium Atlantis: Beware of the Daughters` in `TitleScreen.tsx`, `index.html`, `README.md`, `DOCUMENTATION.md`).
- Reports: `01-redteam-and-testing.md` … `16-economist.md`.

## Next action

Wave 20 starts at **W2-DOMUS-STRIKE-TRUTH-01** (small deterministic P1), alongside **W2-EUGENICS-TRUTH-01**, **W2-ECON-01** and **W2-TEXFIT-01** in parallel — these four have disjoint files. **W2-GP-01**, **W2-AUDIO-12**, **W2-PALACE-01** and **W2-DOMUS-GPU-02** follow. Do not start with new art or broad rebalance.
