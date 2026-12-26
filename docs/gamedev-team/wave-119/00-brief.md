# Wave 119 — Brief: the eleven voices of Zersetzung, wired

**A three-seat implementation wave after Wave 118 — seat-14 (engine), seat-08 (UI/App), seat-01 (independent verification). Reports in `docs/gamedev-team/wave-119/`. The lead owns integration, the parity manifest, README/LEARNINGS and synthesis.**

## Where this comes from

`docs/gamedev-team/wave-118/00-synthesis.md` closed **CONDITIONAL PASS** and made **W2-ZERSETZUNG-118-01** the shortest next step. At Wave 118 close:

- `src/game/zersetzungResolver.ts` (706 lines, 17 cases in `src/game/zersetzungResolver.test.ts`) is a pure, tested resolver with eleven technique rows (`ZERSETZUNG_ROUND_TECHNIQUES`), a school-wide per-target cycle cap of 2, a humiliation ledger, the walking ghost, the gang multiplier and belief movement. **It has no production caller.**
- `jungeStrike(campaign, heirId, targetId, 'zersetzung')` in `src/game/jungeTargetOps.ts` still charges the old 60 DA flat Zersetzung and the old flat −40 `ZERSETZUNG_TRAUMA`; its old chance/darkness/heat come from `JUNGE_STRIKE_METHOD_TABLE.zersetzung`. No technique is chosen.
- `src/components/SchoolStrikePanel.tsx` has one Zersetzung button per heir and a target select. Its `onStrike` takes four arguments; the handler in `src/App.tsx` calls `jungeStrike(campaign, heirId, targetId, method)`.

This wave makes the resolver the live Junge Zersetzung path and lets a player pick one of the eleven techniques, call a gang brother to stand with him, and read the outcome. **Out of scope:** the 20–40 line street duel dialogue and the citadel-camera stage (stay in the Wave 2 backlog); the office `applyZersetzung` in `propagandaEngine.ts`; balance tuning; doctrine edits; new art.

## Binding API contract — engine (seat-14, `src/game/jungeTargetOps.ts`)

1. Widen the signature:
   ```ts
   export function jungeStrike(
     campaign: CampaignState, heirId: string, targetId: string, method: string,
     techniqueId: string = 'simple_sabotage', gangBrotherId: string | null = null,
   ): JungeStrikeResult
   ```
2. Immediately after the existing heir / enrolled / `isGraduatedJunge` guards and **before** the method-table lookup, branch `if (method === 'zersetzung')` to `resolveZersetzung(campaign, heirId, targetId, techniqueId, { gangBrotherId })`. On `!r.ok || !r.outcome` return `{ state: r.state, ok: false, message: r.message }` (state untouched). On a resolver outcome (landed or slipped) return `ok: true`, the resolver's `message`, and an outcome with `targetId`, `targetName`, `targetKind` (`o.targetKind`), `method: 'zersetzung'`, `roll: o.roll`, `chance: o.chance`, `success: o.success`, `darknessDelta: o.darknessDelta`, `heatDelta: o.heatDelta`, `removed: o.removed`.
3. Add `zersetzung?: ZersetzungRoundOutcome` to `JungeStrikeOutcome` and set it to the full resolver outcome (so tests and UI can read `humiliationBefore/After`, `ghost`, `beliefErosion`, `gangTurns`, `riteSealed`, `attemptsBefore`). Import type and value from `./zersetzungResolver`; there is no runtime cycle (the resolver does not import `jungeTargetOps`).
4. Consequences, deliberately taken: Zersetzung no longer charges the old 60 DA or uses the old chance/darkness/heat — the resolver's technique cost and table rule. The resolver's cap of 2 attempts per target per cycle (school-wide) replaces the old one-strike `lastStrikeCycle` gate for Zersetzung; torture keeps its one-strike gate unchanged. Zersetzung targets are mind-only: citizen or other heir; a pet / beast / spouse / psychiatrist is refused by the resolver. Do not double-charge: do not run the old cost, heat, darkness, deed, auto-rite or `applyStrikeSuccess` after the resolver returns.
5. `ZERSETZUNG_TRAUMA` must not be reachable for Zersetzung. Remove it if unused (the torture branch has its own death path) and do not leave a stray exported constant with a false claim. Torture code path is otherwise untouched.
6. Tests you own: every existing test that pinned the flat-40 behaviour or the old `junge_strike` seed — `src/game/jungeFairGame.test.ts`, `src/game/jungenCareer.test.ts`, `src/game/jungenProof118.test.ts`, `src/game/jungenBoardUi.test.ts`, and any other `src/game/jungen*.test.ts` that fails — must be re-derived from the new contract (use `ZERSETZUNG_ROUND_TABLE` / the resolver's seeded roll). Do not simply weaken assertions. Leave `src/game/jungenUi.test.ts` to seat-08. Add a new consolidated `src/game/jungenZersetzung119.test.ts` (CASES table + one runner) proving at least: the 4-argument default is `simple_sabotage`; a named technique uses its own cost/chance/psyche/humiliation and not 40; a slip spends the technique cost and books fail heat with no psyche move; the second attempt in a cycle is allowed and the third refused (also next-cycle resets); a gang brother adds +25% erosion, +2 turns and takes the darkness share, while a non-gang brother is refused; humiliation 100 + psyche 0 is the walking ghost who stays on the roster, and psyche 0 below humiliation 100 is committed to the Asylum and removed; the graduation guard still refuses a non-graduate; a mind-less target (e.g. pet) is refused; refusals do not mutate state. The lead refreshes the parity manifest after you land.

## Binding API contract — UI and App (seat-08)

1. `src/components/SchoolStrikePanel.tsx`: add and export `SchoolStrikeOptions = { techniqueId?: string; gangBrotherId?: string | null }`; widen the `onStrike` handler type to `(heirId, targetId, method, options?: SchoolStrikeOptions) => SchoolStrikeResult`; keep `SchoolStrikeFn`/`SchoolStrikeMethod`/`SchoolStrikeResult` compiling. Update the same prop type in `src/components/JungenOperationsPanel.tsx`, `src/components/PolityView.tsx` and the handler in `src/App.tsx` (import the new type).
2. For the Jungen school only, add a technique select in `StrikeRow`/case of `SchoolStrikePanel` with `data-testid="jungen-zersetzung-technique-<heirId>"` populated from `ZERSETZUNG_ROUND_TECHNIQUES` (import from `../game/zersetzungResolver`). Each option names the technique, its cost, chance, psyche hit and humiliation. Default `simple_sabotage`. Show a small line for the chosen technique (e.g. `45 DA · 74% · psyche −8 · humiliation +6 · erosion 8`). Add a gang-call select `data-testid="jungen-gang-call-<heirId>"` (first option alone, then the names of `heir.jungen.gang` brothers resolved in `campaign.dynasty.heirs`); show it only when the heir has a gang. Clicking the Zersetzung button passes `{ techniqueId, gangBrotherId: gang || null }`; other methods call `onStrike(heirId, targetId, method)` as before. A non-Elite row keeps its buttons disabled.
3. `src/App.tsx`: the `onJungeStrike` handler takes the optional `options` argument. For `'zersetzung'` call `jungeStrike(campaign, heirId, targetId, method, options?.techniqueId ?? 'simple_sabotage', options?.gangBrotherId ?? null)`; for `'torture'` call the same four-argument call as today. The existing `res.message` toast and `res.outcome` stage open stay; `outcome.method` stays `'zersetzung'`.
4. Update the `SchoolStrikePanel` intro copy lightly: Zersetzung is an eleven-technique duel on a citizen or another heir (not every fair-game target), torture remains the blunt blade on anyone. Do not reopen the palette split. Do not touch the palette tokens unless a one-line label needs it.
5. `src/game/jungenUi.test.ts` is yours: update/add assertions for the technique select (11 options + `simple_sabotage` default), the gang select, and that Zersetzung sends the chosen `techniqueId`/`gangBrotherId`. Existing UI tests must stay green. Also `npx tsc --noEmit` must be 0 after both seats land.

## Independent verification (seat-01, read-only)

Wait for the lead's go (both seats have reported). Then read the diff, run `npx tsc --noEmit`, the focused Zersetzung/Jungen test files and the whole `npm test`. Adversarial checks: exactly one debit at the technique's cost (no old 60 DA on top); a refused non-graduate or unknown technique cannot reach the resolver and costs nothing; the default technique is honest; the outcome roll equals the resolver seed for `${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}`; the 2-per-target cycle cap is school-wide and resets next cycle; pet/beast/spouse/psychiatrist refusal; ghost vs Asylum branch; the UI has 11 real technique options, sends the chosen technique and gang brother, and App passes them into `jungeStrike`; no `jungeStrike(...'zersetzung')` call without a technique in production. Write `docs/gamedev-team/wave-119/01-redteam-and-testing.md` with the frozen headings. Do not edit app or test files.

## Ownership — one owner per file

| Seat | Owns | Report |
| :--- | :--- | :--- |
| seat-14 Zersetzunger | `src/game/jungeTargetOps.ts`, `src/game/zersetzungResolver.ts` only if a real type check requires it, the Jungen engine tests (not `jungenUi.test.ts`), new `src/game/jungenZersetzung119.test.ts` | `docs/gamedev-team/wave-119/14-zersetzung-officer.md` |
| seat-08 Programmer | `src/components/SchoolStrikePanel.tsx`, `src/components/JungenOperationsPanel.tsx`, `src/components/PolityView.tsx`, `src/App.tsx`, `src/game/jungenUi.test.ts` | `docs/gamedev-team/wave-119/08-programmer.md` |
| seat-01 Redteam | read-only; `docs/gamedev-team/wave-119/01-redteam-and-testing.md` only | `01-redteam-and-testing.md` |
| lead | brief, README, LEARNINGS, synthesis, `scripts/test-parity-manifest.json`, gate | `00-brief.md`, `00-synthesis.md` |

Each report: H1 `# Wave 119 — <seat title>`; frozen headings `## Verdict`, `## Evidence inspected`, `## Findings`, `## Wave-2 task`, `## Confidence`; at least one `file:line` anchor; the word `Unverified`; a read-only footer naming the files you changed; no uppercase TODO/TBD/FIXME; one concrete Wave-2 task with a unique title (≥80 chars). Aim for 80–150 lines.

## Checks before you reply

- seat-14: focused tests listed above; `npx tsc --noEmit` (if another seat is mid-edit, say which error and whose file).
- seat-08: `jungenUi.test.ts`; `npx tsc --noEmit` after seat-14's edit is in; no engine edits.
- Do not run git commit, do not edit README/LEARNINGS/synthesis/manifest.
- Reply with: verdict, files, test command results, blockers, and any wiring note for the lead.