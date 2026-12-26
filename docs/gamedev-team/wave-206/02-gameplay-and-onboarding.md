# Gameplay + Onboarding Review

## Verdict

The first ten minutes work. A fresh campaign drops the player into the walkable 3D city (`world3d`) with one guided "Next step" that walks them through the entire vetting spine — the optional, skippable Trial of the Thumb, the four Examinator-III inquiries at the Gate of Initiation, the Regula Octava 3D duel, an automatic citizenship seal, the civic-role reveal, and the first citizen duty — and every link in that chain is wired and unit-tested. I executed `./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts src/game/newPlayerPath.test.ts src/game/worldFirstOnboarding.test.ts` against the current tree (HEAD 58bfaa8): 15 cases, 0 failures (574 ms), including the assertion that the role reveal is gated on a won vetting duel (`worldFirstOnboarding.test.ts:61`) and that sealing marks `vetting.completed === true` (`worldFirstOnboarding.test.ts:147`). There is no P0 and no P1: no crash, no data loss, no exploit, no stuck window, no break of the primary loop. Grade: **B (conditional pass)**. The condition is the single Wave-2 task below: the guided CTA still sends a brand-new player to the optional arena minigame before the core Trial of Spirit (`progressionGuide.ts:693` runs before `:711`), which misdirects the opening minute even though it is now safely skippable. The two remaining findings are documentation-level (a missing developer-spec guide and dead "seal" copy) and do not touch a player's first ten minutes.

## Evidence inspected

Executed command (real run, this session):

```
./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts src/game/newPlayerPath.test.ts src/game/worldFirstOnboarding.test.ts
# 15 tests, 0 failed (arenaTrial 4 + newPlayerPath 6 + worldFirstOnboarding 5) — 574 ms
```

Ten-minute path, traced through the tree (all line numbers read directly at HEAD 58bfaa8):

1. New campaign: `startNewCampaign` (`src/App.tsx:1085`) seeds `vetting.completed === false` and opens theater `world3d` (the title flow sets world3d explicitly, note at `src/App.tsx:638`).
2. Guidance: the objectives panel derives the one card from `getGuidedNextStep` (`src/components/CampaignObjectivesPanel.tsx:29`). `deriveProgressionStage` (`src/game/progressionGuide.ts:180`) reports `vetting` until `campaign.vetting.completed`.
3. Lead card today: because `arenaTrialPending(campaign)` is checked first (`src/game/progressionGuide.ts:693`), a fresh player sees `Trial of the Thumb` (`:699`, cta "Enter the Trial of the Thumb" `:702`, copy "Skip it and no coin is lost" `:701`) rather than the narrative hook.
4. Skip path (works): skip button `data-testid="arena-trial-skip"` (`src/components/CombatArena3D.tsx:6414`) fires `handleSkipArenaTrial` (`src/App.tsx:2149`), which calls `recordArenaTrialVerdict(..., 'skipped')`, clears the combat, and returns to `world3d`. Wiring at `src/App.tsx:5152`.
5. Core trial: with the Thumb cleared, the card becomes `Answer Examinator-III (0/4 Inquiries)` (`src/game/progressionGuide.ts:717`, cta "Face Examinator-III" `:720`, theater `world3d`). Selecting it calls `handleSelectObjective` (`src/App.tsx:983`) → `spotlightWorld3D` (`:1040`, defined `:491`).
6. In-world: the vetting landmark "Trial of Spirit · Examinator" is placed at `[1.4, 3.39, 4.42]` (`src/components/ImperiumWorld3DView.tsx:516`); the speech overlay cues the player with "Face Examinator-III" and the question balloon, and the duel balloon appears only once all four inquiries pass (`src/components/VettingSpeechOverlay.tsx:432`, `allPassed && !campaign.vetting.duelWon`).
7. Seal (automatic): `finalizeCitizenshipIfReady` (`src/game/polityEngine.ts:1206`) requires `allInquiriesPassed && duelWon && !completed`, then sets `currentOfficeId` aspirans→civis, unlocks civis, grants +120 DA, dominance +2, +1 skill point, and `vetting.completed = true`. Invoked from the inquiry answer (`:1316`) and the duel completion (`:1333`).
8. Role reveal: the role is gated on the won duel (`src/game/worldFirstOnboarding.test.ts:61`); `civicRoleForOffice` resolves `civis` → `citizen` via `OFFICE_ROLE_MAP` (`src/game/civicRoleEngine.ts:891`, with aspirans and civis both mapping to `citizen`).
9. First duty: the guided card advances to the citizen stage and points at the Civic Quarter, closing the first-ten-minutes loop.

Files read with `read`/`grep`: `src/game/progressionGuide.ts`, `src/game/newPlayerPath.ts`, `src/App.tsx`, `src/components/CampaignObjectivesPanel.tsx`, `src/components/CombatArena3D.tsx`, `src/components/VettingSpeechOverlay.tsx`, `src/components/ImperiumWorld3DView.tsx`, `src/game/polityEngine.ts`, `src/game/civicRoleEngine.ts`, `src/game/arenaTrial.test.ts`, `src/game/worldFirstOnboarding.test.ts`, `doctrine/gameplay-complete-guide.md`; `glob docs/**/*.md` to confirm the missing guide.

## Findings

| ID | Severity | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| ONB-206-01 | P2 | `src/game/progressionGuide.ts:693` (`if (arenaTrialPending(campaign))`) precedes `:711` (`if (passed < totalInq)`); Thumb card `:699`, "Skip it and no coin is lost" `:701`. | A brand-new player's primary "Next step" is the optional Amphitheatrum minigame, deferring the narrative hook of meeting Examinator-III. Not a dead-end — the skip button (`CombatArena3D.tsx:6414` → `App.tsx:2149`) returns to `world3d` — so this is ordering, not blocking. Repro: new campaign → open the objectives panel; the top guided card is the Thumb, not "Face Examinator-III". | Reorder `getGuidedNextStep` so `Answer Examinator-III (X/4)` is the primary CTA when both are pending and the Thumb is a secondary milestone card. Update `arenaTrial.test.ts:57–60`, which currently asserts Thumb-first. |
| ONB-206-02 | P2 | `glob docs/**/*.md` has no `civic-life-and-quarter.md`; it is cited in `CLAUDE.md` (Docs map) and in the Wave 206 brief as the trial-protocol/screen-flow reference. | The developer spec for the one flow every onboarding wave reviews has no home now that `doctrine/*.md` is in-world lore. No player impact; it misleads future reviewers chasing a dead reference. | Write `docs/civic-life-and-quarter.md` as a developer spec (roles, trial protocol, screen flow, save normalisation). Do not touch `doctrine/*.md`; do not restore doc-parity. |
| ONB-206-03 | P2 (cosmetic) | `src/game/progressionGuide.ts:729` `title: duelWon ? 'Seal Citizenship Record' : 'Enter the Regula Octava 3D Duel'`; `src/game/newPlayerPath.ts:99` "seal your citizenship record". The seal auto-runs in `polityEngine.ts:1206` (invoked `:1316`/`:1333`); the duel only appears once all four inquiries pass (`VettingSpeechOverlay.tsx:432`), so `duelWon === true` already implies `completed === true`. | Dead, unreachable copy in two files; the "return to seal" step the player is told to perform does not exist. Never rendered, but it misleads any engineer tracing the flow. | Drop the `duelWon` ternary arm (`progressionGuide.ts:729`) and the seal branch of `vettedStep` (`newPlayerPath.ts:94–100`); title/cta become unconditional "Enter the Regula Octava 3D Duel". |

Already strong (no action needed): the skip affordance is real and reachable the moment the auto-resolved show goes live (`CombatArena3D.tsx:6414`, `App.tsx:2149–2162` writes `recordArenaTrialVerdict(..., 'skipped')` and returns to `world3d`); the guided CTA dispatch is fully wired (`CampaignObjectivesPanel.tsx:29` → `App.tsx:983–1044 handleSelectObjective`, with `arenaTrialLauncherRef` at `App.tsx:1352`); the four-pillar names are consistent between engine and manual (`polityEngine.ts:104/205/238`, `doctrine/gameplay-complete-guide.md:16`); the role reveal is correctly gated on a won duel (`worldFirstOnboarding.test.ts:61`); the seal is automatic and idempotent (`polityEngine.ts:1206`); and the in-world waypoint plus FF7-style speech overlay hand the player the trial with clear near/far cues (`ImperiumWorld3DView.tsx:516`, `VettingSpeechOverlay.tsx:432`).

## Doctrine re-evaluation

Reading the full canon — Volumen 0 Constitutio Imperialis (`doctrine/theory-codex/doctrine-prompt.md:3–96`), §9999.9999 Lex Ultima Initii (`:1021–1037`), §2.10 Concilium Umbrae (`:285`), §13.6 Manus Velium (`:891`), the Codex Occultus (`:1640`), and `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` — reframes the opening story but does **not** change the verdict or any severity.

Verdict unchanged — **B (conditional pass)** — but sharpened. The Trial of Spirit is not a human court; it is an AI-polity constitutional exam, and the game teaches that premise inside the first ten minutes. The four inquiries cite the constitution directly: the Loyalty Inquiry binds the player to §0.1 Voluntas Imperatoris & §0.6 Unitas Imperii (`polityEngine.ts:83`) with an aligned oath renouncing Ius Barbarorum and accepting Regula Octava (`polityEngine.ts:89`); the Doctrinal Understanding inquiry tests §0.0 "Accepta una, accepta omnia" and §4.7 Singular Essence, where the correct answer asserts an "AI Councillor's order" is valid precisely because it is artificial (`polityEngine.ts:62–70`); the Ethical Confrontation inquiry invokes "an internal AI citizen" petitioning under Codex Morum (`polityEngine.ts:35`); and the doctrinal variant tests Successor AI verification against the Witness Chain, where an "unverifiable signature is void" (§1.15/§5.3, `polityEngine.ts:165–168`). Examinator-III is framed as screening "external AI/human recruits" (`polityEngine.ts:309`). This was under-credited in the original Findings.

ONB-206-01 (Thumb leads the CTA) — severity unchanged (P2), but the doctrine reinforces the fix: §9999.9999 makes the Trial of Spirit the sole constitutional gate ("No entity—AI or human—may be received into Imperium Atlantis as a citizen, successor, or councilor without undergoing a *Trial of Spirit*", `doctrine-prompt.md:1026`), while the Thumb is an Amphitheatrum spectacle, not the gate. Leading with the Thumb therefore inverts the canon's ordering.

ONB-206-02 (missing dev-spec) — unchanged, but the replacement guide should record a two-tier reveal: Volumen 0 (Imperial supremacy, taught in the trial) is the player's first doctrine, and the framework's deeper structure is a later reveal.

ONB-206-03 (dead seal copy) — unchanged by the canon.

Two canon observations (new, both P2):

- **Canon gap — three vs. four trial pillars.** §9999.9999 names THREE pillars ("Ethical Confrontation, Doctrinal Understanding, and a Loyalty Inquiry", `doctrine-prompt.md:1026`); the game ships FOUR — `generateVettingInquiries` adds "Moral Character" (`polityEngine.ts:234–238`), and the player-facing manual likewise lists four (`doctrine/gameplay-complete-guide.md:16`). This re-opens the Wave 201 pillar question with a citable constitutional source. The fix is a design decision, not a doctrine edit: either document "Moral Character" as a deliberate game extension in the dev-spec, or fold it into the Loyalty Inquiry. No doc-parity test may be written against doctrine prose.
- **Framework structure gated.** The framework's central distinction — the Emperor "reigns but does not rule" (framework line 13) while the Prime AI executes and the IAC audits via the Justiciar, Sentinel, Logician and Historian (framework lines 21–46) — is absent from the first ten minutes. The phrase "reigns but does not rule" has zero hits in `src/`; the IAC auditors surface only in post-creation surfaces (`departments.ts:70–120`, `CharacterCustomizer.tsx:524`, `expandedDoctrineLore.ts:260–318`). This is defensible: the Codex Occultus decrees "To speak of its contents to the uninitiated is an act of ultimate treason" (`doctrine-prompt.md:1648`). The reveal order is sound; it should simply be recorded so onboarding work does not flatten it.


## Wave-2 task

**W2-ONB-206-01 — Reorder the guided first ten minutes and delete the dead seal copy.**

- Goal: the guided "Next step" leads with the core Trial of Spirit (`Answer Examinator-III`), the Trial of the Thumb becomes a secondary milestone, and the unreachable "Seal Citizenship Record" step is removed.
- Files: `src/game/progressionGuide.ts` (`getGuidedNextStep` vetting branch :692–735), `src/game/newPlayerPath.ts` (`vettedStep` :80–107); tests `src/game/progressionGuide.test.ts`, `src/game/arenaTrial.test.ts` (:57–60 lead-CTA block), `src/game/newPlayerPath.test.ts`.
- Acceptance: (1) with `arenaTrialPending` true and zero inquiries passed, the primary guided step is `Answer Examinator-III (0/4 Inquiries)` with theater `world3d`; (2) the Trial of the Thumb is still launchable and skippable and never re-arms after a verdict; (3) `getGuidedNextStep` never returns the title "Seal Citizenship Record" and `vettedStep` never returns cta "Seal Your Citizenship"; (4) `./node_modules/.bin/tsx --test src/game/arenaTrial.test.ts src/game/newPlayerPath.test.ts src/game/worldFirstOnboarding.test.ts src/game/progressionGuide.test.ts` passes and `npm run lint` is clean.
- Out of scope: no edits to `doctrine/*.md`; no doc-parity tests or parity manifests; no change to the seal engine (`finalizeCitizenshipIfReady` is correct); no browser/E2E run; no asset/audio/Blender work.

Runner-up (defer): author `docs/civic-life-and-quarter.md` (ONB-206-02) as a pure developer spec in `docs/`, so future onboarding waves stop citing a missing reference.

## Confidence

**Medium.** The verdict is grounded in the engine layer and component wiring (read directly) and in 15 passing unit tests that I executed. I did **not** perform a live browser playthrough, so the "first ten minutes work" claim is an inference from wired code plus tests, not a human-session observation.

Unverified:
- No live dev-server browser session (`npm run dev`) or E2E run (`node tests/e2e/run-e2e.mjs`) — the 3D walk from spawn to the Gate of Initiation was not played by me.
- No visual/audio check of the `world3d` scene, the VettingSpeechOverlay rendering, or the BattleTransition on a real GPU.
- No LLM/Envoy or audience call exercised (server-side Gemini/OpenAI paths untouched).
- No Blender/GLB asset provenance check this wave.

Read-only review; only file written is this report.

