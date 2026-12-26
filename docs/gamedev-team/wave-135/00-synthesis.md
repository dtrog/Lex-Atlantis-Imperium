# Wave 135 — Synthesis: the ledger is read aloud

Lead-solo implementation wave, 2026-12-25 (goal round 17). No seats were dispatched. The source is W2-ECON-134-01: Wave 134 gave the shadow's bill a cycle-stamped ledger that only the Cycle Ledger Digest printed. This wave splits that ledger son by son, reads it aloud on the Acta Diurna, and shows it in the Jungen panel.

## Verdict

**PASS** — `JungenCycleLedger` now carries a `sons[]` breakdown written by `settleJungenHeat` and `treatJungeDarkness` and repaired on load; `jungenLedgerActaLine` gives the Acta Diurna a fifth line for the cycle that owns the ledger; `JungenOperationsPanel` renders a `jungen-ledger` block with the totals and one line per son. 306/306 test files, parity 306 files / 3281 cases, tsc 0, gate exit 0.

## What landed

### Per-son ledger (`src/game/types.ts`, `src/game/jungenEngine.ts`)

- `JungenLedgerSon` (`types.ts:668`): `{ heirId: string; heat?: { billed; charged; cooled } | null; psychiatrist?: { sessions; paid } | null }`, referenced by `JungenCycleLedger.sons?: JungenLedgerSon[]` (`types.ts:664`).
- `settleJungenHeat` (`jungenEngine.ts:1048–1077`) shares the charged purse out in heir order: each son with heat gets `{ heirId, heat: { billed, charged: sonCharged, cooled: min(heat, 10) } }`; a carried psychiatrist fee for the same son is merged into his entry; a carried son that has only a psychiatrist fee is kept. The totals stay as before.
- `treatJungeDarkness` (`jungenEngine.ts:928–951`) upserts the same son entry with `psychiatrist: { sessions: +1, paid: +fee }` and preserves any heat line already in the carried ledger.
- `jungenLedgerSonLine(son, name)` (`jungenEngine.ts:1006`) — `Aurelia-VII: heat 60 DA billed, 60 DA charged, cooled 10; psychiatrist 1 session, 25 DA.`; falls back to the id when no name is passed, floors non-finite counts to 0, and returns `{name}: no bill this cycle.` for an empty son.

### Acta Diurna (`src/game/jungenStory.ts`, `src/game/actaDiurna.ts`)

- `jungenLedgerActaLine(campaign)` (`jungenStory.ts:724`) joins the `jungenHeatLedgerLine` and `jungenPsychiatristLedgerLine` sentences when `ledger.cycle === Math.floor(campaign.cycle)`; null when there is no ledger, the cycle does not match, or nothing is due.
- `ActaDiurnaBoard.jungenLedgerLine: string | null` (`actaDiurna.ts:114`), computed at `:513`, pushed after the whisper and the Mädchen line at `:527`, returned at `:540`. `lines` is five long on a settled cycle and four on a quiet one.

### The shadow ledger block (`src/components/JungenOperationsPanel.tsx:761–774`, `:808–831`)

- `shadowLedger` is read only when `Math.floor(campaign.jungenCycleLedger.cycle) === cycleNow`; `ledgerTotals` calls the same two line helpers as the digest.
- `<details data-testid="jungen-ledger">` with a `Shadow ledger · cycle N` summary; `data-testid="jungen-ledger-total"` for the totals; one `<li data-testid="jungen-ledger-son-{heirId}">` per son through `jungenLedgerSonLine` and the heir's name. It sits after the notice and before the strike panel, so it is visible to any player with a Junge.

### Save gate (`src/game/saveSystem.ts:1613–1646`)

- `normalizeJungenCycleLedger` now reads `sons`: trims `heirId`, drops nameless and duplicate ids, caps at 64 sons, floors/clamps `billed`/`charged`(`<= billed`)/`cooled` and `sessions`/`paid`, drops empty entries. A ledger with only sons is kept (no longer null), and the old ledger without sons still normalizes unchanged.

### Tests

- **New `src/game/jungenLedger135.test.ts` — 9 cases** (314 lines): per-son charge split on a full and a short purse; a heatless son left out; the psychiatrist fee accumulating son by son; the settle-after-treatment merge of fee and heat into one son line; `jungenLedgerSonLine` wording; `jungenLedgerActaLine` null conditions and combined text; the Acta board's fifth line and its absence; the normalizer's sons repair; the panel source tokens.
- Wave 134's 10-case suite re-derived to the `sons` shape: ledger deepEqual expectations at :106, :113, :128, :154, :161 and the multi-line treat-write source token at :221.

## Limits

- **No rendered proof.** The panel block and the Acta line are asserted at source level and through the pure board builder; no browser page has shown them (CDP 1006 wall, W2-HARNESS-123-01 still open).
- The charged purse is allocated **in heir order** — the first son bears the bill until the purse is empty. That is simple and deterministic, not pro-rata.
- The panel block is a closed `<details>`; the Acta line is an appended board line, not on the three-line bronze face.
- A clean house writes no ledger, so no zero line appears; a ledger carrying only `sons` is kept by the normalizer but the digest/Acta read the whole-house totals only.
- One ledger only: no history across cycles.

## Evidence inspected

- `src/game/types.ts:664`, `:668`; `src/game/jungenEngine.ts:928–951`, `:1006`, `:1048–1077`; `src/game/jungenStory.ts:724`; `src/game/actaDiurna.ts:114`, `:513`, `:527`, `:540`; `src/components/JungenOperationsPanel.tsx:761–774`, `:808–831`; `src/game/saveSystem.ts:1613–1646`.
- `npx tsc --noEmit` → 0; focused suites jungenLedger135 9, jungenLedger134 10, jungenHeatBill 12, actaDiurna 25, jungenStory 16, jungenUi 13 pass; `/tmp/refresh-parity.mjs` → WROTE 306 files, 3281 cases, 31842 raw=lexical → `PARITY OK`; `npm test` → 306 files / 306 pass / 0 fail (54.4 s); fleet-manifest 3 pass; `npm run build` exit 0.
- `node scripts/gamedev-wave.mjs --wave 135 --implementation --require-synthesis --json` → exit 0 after this file and `lead-report.md`.

## Unverified

- No rendered browser witness (panel or Acta line).
- No screenshot; nobody has read the ledger wording on screen yet.

## Wave-2 task

**W2-ECON-135-01 — Fair-share the charged heat purse across sons in proportion to their bills, and browser-prove the shadow ledger panel and the Acta Diurna fifth line in a rendered page.**

## Confidence

**High** on the ledger arithmetic, the norm and the pure Acta line. **Medium** on the rendered presentation: source-level and board-builder assertions only.
