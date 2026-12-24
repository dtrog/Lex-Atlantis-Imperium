# Wave 96 — 04 verdict-propaganda: the verdict becomes an act and a belief (W2-PROP-04)

Seat: verdict-propaganda · task-52 · W2-PROP-04 · 2026-12-24 · no commit.

## Verdict

**PASS — W2-PROP-04 delivered.**

- New pure helper `verdictActa(verdict, { fighter, victim, propLabel?, others? })` in `src/game/actaDiurna.ts:170`. Unknown/absent verdict → `null`; `slay` / `spare` / `humiliate` → one headline each, distinct wording, always naming the victim, never longer than 140 chars (`ACTA_DIURNA_HEADLINE_MAX`, trailing ellipsis included). Missing/corrupt names fall back to authored copy (`the fallen opponent`), never `undefined`/`null`/`NaN`; a pathologically long victim is tail-cut, not cut at its first space, so it stays named. Input type `VerdictActaInput` at `:146`.
- Belief mapping in `src/game/propagandaEngine.ts:34` — `VERDICT_BELIEF_DELTAS` = `slay: { fear: +2 }`, `spare: { trust: +2 }`, `humiliate: { resentment: +2 }`, read through `verdictBeliefDelta(verdict)` (`:41`, returns a fresh copy or `null`). `addPropagandaBelief(current, delta)` (`:53`) clamps −100..100, treats a legacy `undefined` register as zero and non-finite stored values as zero, never throws.
- Wired at settlement: `settleVerdictPropaganda` (`src/game/strategyEngine.ts:3794`) is the new tail of `applyArenaOutcomePost` (`:3776`), guarded by `outcome.spectacleVerdict` via `verdictBeliefDelta` (no verdict / unknown verdict returns the campaign unchanged, so `polityChronicle` and `propagandaBelief` stay byte-identical).
- **One chronicle entry per verdict (structure (a) + idempotent settle):** the verdict action (`withVerdictMemory` in `src/game/spectacleInterventions.ts:917`) now authors its `kind: 'arena'` headline through `verdictActa(choice, { fighter, victim, propLabel, others })`, so the Acta Diurna board's newest act reads the verdictActa wording at the moment of the thumb. At settlement the act is posted only if the verdict action did not already post it (a newest `arenaVerdictHistory` row with the same choice plus an `arena_verdict_` act on top of the chronicle counts as already posted); a legacy in-flight outcome that carries `spectacleVerdict` without the thumb gets its one act (`arena_verdict_settled_…`). The belief delta applies **only** at settlement, once — never at the thumb.
- No new save field; `scripts/test-parity-manifest.json` untouched; `CombatArena3D.tsx`, `arena-humiliation.mjs`, `arena-fatality.mjs`, `01-verdict-memory.md` untouched.
- New `src/game/arenaPropaganda.test.ts` — 6 CASES rows in the consolidated runner style, all through the real public entries (`spectacleVerdict` → `buildCombatOutcome` → `applyCombatOutcome`), no mocking of the belief clamp or mood.

**Checks on the final tree (2026-12-24 05:16–05:18):**
- `npm run lint` → exit 0.
- Focused `./node_modules/.bin/tsx --test src/game/arenaPropaganda.test.ts src/game/verdictMemory.test.ts src/game/actaDiurna.test.ts` → 3/3 files pass, 0 fail: `arenaPropaganda.test.ts` 6 cases, `verdictMemory.test.ts` 11 cases, `actaDiurna.test.ts` 17 cases.
- Full `npm test` → **260 pass, 0 fail of 260** (exit 0). The two known failures from task-51's in-flight W2-AUDIO-16 work did not reproduce in this run: `arenaAudio.test.ts` 28 cases pass and `arenaFinisher.test.ts` 17 cases pass (the peer's fixes were in the tree by 05:16; `arenaPropaganda.test.ts` is in the run at line 38 of the log).
- `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs` → **exit 0, `ok: true`**, pickables 45, fresh/seeded/QA probes unchanged, `venueOverlaps: 0`. New seeded verdict assertion passed: `seeded.verdictLine = "The newest act of the chronicle, cycle 38 — “The arena claims Decimus Varro — the crowd bays for Aurelia Vex”"` (the board prints the verdictActa headline verbatim, cycle 38 newest, body not leaked). The passing run regenerated `docs/screenshots/acta-diurna-live.png` and `docs/screenshots/acta-diurna-dossier.png`.
- `node scripts/test-parity.mjs` (manifest deliberately not edited): `files=258`, `missingFiles=0`, `extraFiles=2` → `src/game/arenaPropaganda.test.ts` (this seat — **needs a manifest row**) and `src/game/verdictMemory.test.ts` (task-49, still unregistered); `problems=3` files, all peer-owned: `arenaAudio.test.ts` (240 vs 224), `arenaFinisher.test.ts` (175 vs 103), `arenaHumiliation.test.ts` (25 vs 18). Lead/task-50 must refresh the manifest.

## Wave-2 task

**W2-PROP-04 — an Acta Diurna act + belief move from every arena verdict** (report § “W2-PROP-04”, procedural `docs/gamedev-team/wave-91/15-propagandist.md:129–140`; lead message m00002).

| Requirement | Where | Evidence |
|---|---|---|
| Pure `verdictActa(verdict, {fighter,victim})` | `src/game/actaDiurna.ts:146–206` | Case 1: three distinct ≤140 headlines each naming the victim; unknown/absent → null; nameless/corrupt/long inputs safe |
| Belief delta mapping | `src/game/propagandaEngine.ts:34–66` | Case 2: slay fear +2, spare trust +2, humiliate resentment +2; unknown → null; returned copy is not shared state |
| Wire at `applyArenaOutcomePost`, guarded by `outcome.spectacleVerdict` | `src/game/strategyEngine.ts:3776`, `:3794–3845` | Case 3 (real thumb then settlement) + Case 4 (seeded outcome, no thumb): one act, one belief move |
| Exactly one chronicle entry, headline is the verdictActa text ≤140 naming the victim | `src/game/spectacleInterventions.ts:888–970` (headline at `:917`) + settle dedupe `strategyEngine.ts:3804–3815` | Case 3: chronicle count `before + 1` after thumb **and** after settlement; newestActaChronicle headline === verdictActa(...) and includes the fallen name; Case 4: `before + 1` |
| Belief applies once at settlement (not at the thumb) | `strategyEngine.ts:3844` | Case 3: after the thumb `propagandaBelief` is still the fresh `undefined`; after settlement it is exactly the mapped delta; public mood moves only on that axis by exactly +2 (case 3, counterfactual check) |
| No-verdict outcomes byte-identical | early return `strategyEngine.ts:3797` | Case 5: `JSON.stringify` of `polityChronicle` and `propagandaBelief` unchanged for no verdict and for an unknown verdict |
| Legacy `undefined` `propagandaBelief` no throw, clamped −100..100 | `addPropagandaBelief` `propagandaEngine.ts:53–66` | Case 6: undefined → `{0,2,0}`; 99 + slay → fear 100; −100 + spare → −98; NaN/250/undefined → `{0,100,0}`, all finite in range |
| New consolidated test file | `src/game/arenaPropaganda.test.ts` (6 cases, 316 lines) | Full-suite log: `✔ arenaPropaganda.test.ts — 6 cases`; waits on the parity manifest row |
| Extend `tests/e2e/acta-diurna.mjs` with one seeded-verdict assertion | `tests/e2e/acta-diurna.mjs:552–629` (+59) | E2E exit 0: `verdictLine` cycle 38 carries the verdictActa headline; screenshots/QA probes before it unchanged |
| Docs only where now false | `docs/arena-breeding-gambling.md:274` (one sentence in the existing verdict-memory paragraph), `docs/zersetzung-and-propaganda.md:103` (one appended sentence: verdict moves the same belief register) | No other doc text changed |

### Findings

- **Wording chosen** (each ≤140 with typical names; `fighter` clause is ` for <fighter>`):
  - `slay`: `The arena claims <victim> — the crowd bays for <fighter>`
  - `spare`: `The sands spare <victim> — the thumbs turn up for <fighter>`
  - `humiliate`: `The sands mock <victim> as <propLabel> (+N more) — the crowd howls for <fighter>`
- **Pins moved (allowed by the lead):** `src/game/verdictMemory.test.ts` — only the assertions that pinned the old `Arena verdict — <thumb>: …` headline wording were updated to the new prefixes (`^The sands mock `, `^The arena claims `, `^The sands spare `, `/the crowd bays/`, `/thumbs turn up/`); the prop-label, `(+N more)`, victim-name, body, deed, history, payout and board assertions are untouched. The file remains task-49's untracked new file.
- **`withVerdictMemory` gained an optional `fighter?: string`** (passed from `combat.spectatorBout?.fighter?.name` at its three call sites in `src/game/spectacleInterventions.ts:1039/1091/1116`) so the verdict-time headline is the same `verdictActa` input the settlement would compute. Settle-time fallback for a seeded outcome resolves the victim as `spectatorBout.victim.name` → first fallen `arenaFoes` → `arenaOpponent.name` → `the fallen opponent`, and the fighter as `spectatorBout.fighter.name` → first `arenaFighters` name.
- **Files this seat changed:** `src/game/actaDiurna.ts` (+59), `src/game/propagandaEngine.ts` (+42), `src/game/spectacleInterventions.ts` (verdict headline + fighter argument only; peer deltas in the file were not touched), `src/game/strategyEngine.ts` (imports + `settleVerdictPropaganda` + the one `return` in `applyArenaOutcomePost`), `src/game/verdictMemory.test.ts` (headline pins only), `src/game/arenaPropaganda.test.ts` (new), `tests/e2e/acta-diurna.mjs` (+59), `docs/arena-breeding-gambling.md` (single shared paragraph), `docs/zersetzung-and-propaganda.md` (one sentence appended — outside the original write scope, reported to lead), `docs/screenshots/acta-diurna-{live,dossier}.png` (regenerated by the E2E run). **No commit.**
- `src/game/strategyEngine.ts` and `src/game/spectacleInterventions.ts` carry other seats' pre-existing working-tree edits; my diff there is limited to the hunks named above.
- Caveats: (1) the parity gate stays red until the lead refreshes the manifest with `arenaPropaganda.test.ts` (and task-49's `verdictMemory.test.ts`) and the three peer test files settle; (2) if a future verdict is written directly into `arenaVerdictHistory` without going through `withVerdictMemory`, its settlement will still post the act, but the act will be the two-field wording without the prop label.

## Confidence

**High** on the helper, mapping, settlement wiring, idempotent single act and clamp — each has a direct public-entry test (6/6 CASES) plus the full 260-case suite green and the real-browser E2E green. **Medium-high** on the copy choice: the exact phrases are pinned by `verdictMemory.test.ts` and by the E2E `VERDICT_HEADLINE` literal, so a later wording change must move those pins too; the lead may prefer different phrasing without changing any mechanic. Residual risk is limited to the two caveats above (manifest refresh, settlement-only legacy path wording).
