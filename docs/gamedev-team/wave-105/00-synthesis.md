# Wave 105 — Synthesis

Owner-driven bug-fix wave. Three owner reports and three follow-on requests, all
delivered in the same session.

## What the owner asked for

1. **Second Blood does not work** and goes to First Blood with only one Unterkind —
   progress blocked. *"It needs to be 2 vs 1 fight."*
2. **Adultery always produced male children** — it should produce both sexes.
3. **Expand the Mädchen's missions** to executions of family, pets and other
   citizens — anyone is fair game as long as the bloodlust is high enough.
4. Bloodlust roll: a dice button adding the same 6–12 as a cycle roll, without
   advancing training (no Elite shortcut).
5. A **new-player path** — vetting → Vetting Agent → spouse → heirs → Mädchen.
6. **Bribe / compliment / gift to heirs**; LLM family talk should move the child's
   **affection and mood** as well.

## What landed

- **Second Blood** — `madchenRiteBoutSetup()` (madchenBloodRites.ts) builds the
  rite's victims: Rite 2 = 2 Unterkind, Rite 3 = 3 Unterkind + 1 beast (house pet
  if present). `combatEngine.ts` spawns one enemy per victim with scaled HP;
  `strategyEngine.ts` settlement clears every fallen victim and passes the
  `bloodRite` marker; `App.tsx` launches the rite bout; `CombatArena3D.tsx`
  shows the rite heading and victims. Rite 2 = 2 × 30 HP at attack 20; Rite 3 =
  3 × 15 HP + a 29 HP beast (Third Blood pool max(live.maxHp, 140)).
- **Adultery** — `spouseDynamics.ts` hidden bastard now `rng() < 0.5 ? 'female' : 'male'`,
  with a `bastardSexes` test (both sexes) in `spouseDynamics.test.ts`.
- **Mädchen executions** — new `src/game/madchenExecutions.ts`: classes
  `citizens` (bloodlust 30, 25 DA, 0.65), `pets` (45, 35 DA, 0.55), `family`
  (60, 80 DA, 0.45) — family = a sibling heir or the consort; pets = household
  pets; 4 rotating named citizens per cycle. Panel section
  `madchen-executions-<heirId>` with `madchen-exec-<targetId>-<heirId>` buttons
  and a refusal line (`madchen-exec-refusal-<heirId>`). `performMadchenExecution`
  removes the victim, writes a deed, moves heat/notoriety/ethics/fear.
- **Bloodlust roll** — `rollMadchenBloodlust` (madchenOperations.ts) adds
  `6 + floor(roll*7)` (6–12) and leaves training cycles untouched; button
  `madchen-bloodlust-roll-<heirId>` in the Mädchen panel.
- **New Player Path** — `src/game/newPlayerPath.ts` + `NewPlayerPathPanel.tsx`:
  five steps read from real state (vetting.completed, vetting_agent office,
  spouseName/spouseAgentId, dynasty.heirs, heir.madchen.enrolled), one current
  CTA per step through the existing router, panel at the top of the campaign
  screen.
- **Heir interactions** — new `src/game/heirInteractions.ts`: praise (free,
  +4 affinity), bribe (60 DA, +15), gift (150 DA, +30); every lift re-reads
  `autonomyMood` from the affinity bands (75/45/20) and
  `willingToJoinMission` at affinity ≥ 35. `applyFamilyChatOutcome` now routes
  the child's delta through `applyHeirChatOutcome`, so the LLM family
  conversation moves the child's mood too. Heir card buttons
  `heir-compliment-<id>` / `heir-bribe-<id>` / `heir-gift-<id>`.
- **Subagents** — `w105-rites`, `w105-missions` and `w105-newplayer` completed
  their lanes; several other subagent launches failed instantly with
  `ACCOUNT_QUOTA` (HTTP 402) — the lead implemented the blocked lanes directly.

## Verification

- `npm run lint` — clean.
- `npm test` — 270 / 270 pass, 0 fail (14.6 s).
- `node scripts/test-parity.mjs` — `PARITY OK`: 270 files, 27,351 raw / 27,351
  lexical assertions, 2,817 cases, 0 missing, 0 extra, 0 problems.
  Manifest refreshed this wave (270 files / 2,817 cases).
- New test files: `madchenExecutions.test.ts` (11), `newPlayerPath.test.ts` (6),
  `heirInteractions.test.ts` (8); `madchenBloodRites.test.ts` grew to 18 cases.
- **Not run:** `npm run build` and browser E2Es.

## Residuals

- No E2E for the new buttons / Second Blood / new-player panel / heir buttons.
- `w105-heir-talk` subagent launch failed (ACCOUNT_QUOTA); the work was done by
  the lead. The subagent was not re-run.
- `docs/gamedev-team/wave-105/rites-notes.md` and `newplayer-notes.md` carry the
  detailed seat notes.
