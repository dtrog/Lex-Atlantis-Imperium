# Propagandist Review

## Verdict

Conditional pass (B). Information warfare **does** change what the city believes, and the player
can see the change — on two of the three loops. The domestic Vox Atlantis broadcast
(`spreadPropaganda(campaign,'atlantis','atlantis',tech.id)`) writes the tiered
`propagandaBelief` register (trust / fear / resentment) that `computePublicMood` folds additively
into the city's mood, and the Junge school's `resolveZersetzung` moves the same register on every
landed strike. Both surfaces are visible: the 3D HUD (`world3d-city-mood`) and the Codex
(`codex-city-mood`) always render `cityMoodLine(campaign)`, and the domestic receipt prints its
per-craft belief delta.

The dead loop is the **office Zersetzung suite**. `applyZersetzung` — the eleven-technique office
verb the player actually operates (`src/App.tsx:3615`, `src/App.tsx:5272`) — changes psyches,
loyalty, influence and the ledger, but it **never calls `addPropagandaBelief`**, never computes
`humiliation`, and never computes `beliefErosion`. Its sibling, the school's `resolveZersetzung`
(`src/game/zersetzungResolver.ts:483,681`), writes all three. Two Zersetzung verbs, same eleven
technique ids, opposite effect on the city — and the office receipt carries no belief clause, so
the player cannot see the difference from the UI. That asymmetry is the named invisible loop —
and the canon resolves it as covert-by-design, not a defect (see Doctrine re-evaluation).

Scope: this seat reviews the Vox Atlantis / Zersetzung belief axis only. Foreign propaganda
(`doctrineSpread`/`stability`), Wunderwaffen, and the arena thumb are checked only where they also
touch the city register.

## Evidence inspected

Executed command (read-only, node:test via tsx):

```
$ ./node_modules/.bin/tsx --test src/game/propagandaEngine.test.ts src/game/npcSentiment.test.ts \
    src/game/cityChronicle.test.ts src/game/zersetzungResolver.test.ts
tests 4 · pass 4 · fail 0 (24 + 5 + 8 + 17 cases, ~299 ms)
```

Belief pipeline, read end-to-end with line anchors (current tree, HEAD `58bfaa8`):

- `src/game/propagandaEngine.ts:293-305` — `DOMESTIC_PROPAGANDA_EFFECTS` tiers the eight crafts;
  white `{dominance:5, stateControl:2, belief:{trust:3, fear:0, resentment:-1}}` vs memetic
  `{dominance:2, stateControl:6, belief:{trust:-4, fear:6, resentment:2}}`.
- `src/game/propagandaEngine.ts:449-464` — the `atlantis` branch spreads `effect.belief` into
  `propagandaBelief`, each axis clamped −100..100.
- `src/game/propagandaEngine.ts:314-330` — `domesticPropagandaSummary` appends
  `; belief: trust +3, resentment −1` to the receipt sentence.
- `src/game/propagandaEngine.ts:72-87` — `addPropagandaBelief` clamps each axis and treats a
  legacy/missing `propagandaBelief` as zeros without throwing.
- `src/game/propagandaEngine.ts:497` — `applyZersetzung` begins. Read to its end (~line 660): it
  writes rival influence, heir/agent psyche + asylum, slave work/health, the ledger and deeds —
  and **no `addPropagandaBelief`, no `humiliation`, no `beliefErosion` anywhere in the body**.
- `src/game/zersetzungResolver.ts:118-128` — `ZERSETZUNG_ROUND_SHAPES`, the school's per-technique
  table; every row carries `humiliation`, `influence`, `beliefErosion` **and** a `belief` move
  (e.g. `character_assassination: belief {trust:-2, resentment:2}`).
- `src/game/zersetzungResolver.ts:483` — `resolveZersetzung` begins; `:681` writes
  `propagandaBelief: addPropagandaBelief(next.propagandaBelief, scaleJungenBeliefMove(effect.belief, beliefScale))`.
- `src/game/zersetzungResolver.ts:232` — `zersetzungBeliefNote` builds the receipt's
  `belief: …; erosion N` clause, so the school's belief move is spoken, not silent.
- `src/game/npcSentiment.ts:29-91` — `computePublicMood` folds `beliefTrust/Fear/Resentment`
  additively into trust / fear / resentment; `dominant` is the max register (≥35) else indifference.
- `src/game/cityChronicle.ts:41-56` — `cityMoodLine` always speaks `trust N · fear N · resentment N`.
- `src/components/ImperiumWorld3DView.tsx:10428-10431` — `data-testid="world3d-city-mood"` renders
  `cityMoodLine(campaign)` in the 3D HUD.
- `src/components/CodexView.tsx:1094-1095` — `data-testid="codex-city-mood"` renders the same line.
- `src/components/WarTableView.tsx:1271-1401` — the Propaganda section: foreign buttons at `:1300`
  (`onSpreadPropaganda('nation', selectedNation.id, tech.id)`), domestic at `:1323`
  (`'atlantis'`), rival at `:1367` (`'rival_faction'`), and `propaganda-state-control` at `:1278`.
- `src/App.tsx:3615` and `src/App.tsx:5272` — `onApplyZersetzung` handlers both call
  `applyZersetzung(...)` (the office verb); `src/components/SchoolStrikePanel.tsx` and
  `src/game/jungeTargetOps.ts:455` call `resolveZersetzung(...)` (the school verb).
- `src/game/aiContext.ts:67` and `src/components/EnvoyDrawer.tsx:201` — the only consumers of
  `computePublicMood` are the AI context and the Envoy's `publicMood.dominant` word; nothing
  mechanical reads trust/fear/resentment.

Foreign propaganda ruled out as the dead loop, so the finding is honest: `doctrineSpread` is shown
at `WarTableView.tsx:1036` (`Doctrine N/100`) and consumed by `diplomacyEngine.ts:545` (≥100 →
`allied`) and the `doctrine_spread_at_least` objective (`imperialMissionEngine.ts:125`); `stability`
is read by the living world (`livingWorld/nationAgency.ts:225`, tribute demands need ≥55). Both
foreign axes are visible and mechanical — the office Zersetzung belief axis is not.

Two Zersetzung verbs, one belief axis — read side by side:

| Verb | Caller | `propagandaBelief` | `humiliation` | `beliefErosion` |
| :--- | :--- | :---: | :---: | :---: |
| Office `applyZersetzung` | `App.tsx:3615,:5272` | no (`propagandaEngine.ts:497-654`) | no | no |
| School `resolveZersetzung` | `SchoolStrikePanel.tsx`, `jungeTargetOps.ts:455` | yes (`zersetzungResolver.ts:681`) | yes (`:118-128`) | yes (`:589-598`) |

The office verb changes minds and ledgers but not the city; the school verb changes all three.
That is the asymmetry P-01 names.

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| P-01 | P2 | `applyZersetzung` at `propagandaEngine.ts:497` writes no `addPropagandaBelief`, while `resolveZersetzung` writes it at `zersetzungResolver.ts:681`; the office technique table (no belief field) vs `ZERSETZUNG_ROUND_SHAPES` (`zersetzungResolver.ts:118-128`). | The office's eleven-technique Zersetzung — the player-facing office verb (`App.tsx:3615,:5272`) — decomposes a target and changes psyches/loyalty/ledger but never moves the city's trust/fear/resentment, while the school's same eleven ids do. Repro: `applyZersetzung(c, agentId,'agent','time_is_a_circle')` → `computePublicMood` unchanged; `resolveZersetzung(...)` on the same target → mood shifts. | Covert-by-design (canonical): the office `applyZersetzung` is the §18.1(b) one-mind covert verb, not the §18.1(c) Veritas-propagation verb — so it must not move `propagandaBelief`; instead add the `covert — no public belief move` note to the office `summary` (P-03) so the loop is not silent. |
| P-02 | P2 | `npcSentiment.ts:29-91`; its only consumers are `aiContext.ts:67`, `EnvoyDrawer.tsx:201`, `cityChronicle.ts:42` — display and LLM prose, no mechanic. | Even where belief *does* move (broadcast, school), it changes a HUD sentence, not behaviour — no opposition, stability, revolt or compliance term reads trust/fear/resentment. Carry-forward of Wave 201 P-01; still open, so listed for completeness, not re-filed as a closed item. | Fold `dominant` or one register into one small mechanical term (resentment nudges `oppositionPower`, fear suppresses it, trust lowers it) with new `npcSentiment.test.ts` rows. |
| P-03 | P2 | Office `applyZersetzung` receipt strings (`propagandaEngine.ts:574,618,642,654`) carry no belief clause, unlike the domestic broadcast (`:314-330`) and the school (`zersetzungResolver.ts:232`). | The P-01 asymmetry is invisible at the point of action: a player decomposing a citizen sees `psyche N→M` and nothing else, so they cannot tell the city did not react. No crash; a legibility gap. | Add a `covert — no public belief move` note (or the real belief clause if P-01's fix is adopted) to the office `summary`, mirroring the school's `zersetzungBeliefNote`. |

| P-04 | P2 | `propagandaBelief` has no decay/purge writer — every writer is an additive `addPropagandaBelief` call (`propagandaEngine.ts:458`, `zersetzungResolver.ts:681`, `jungenMissionBoard.ts:1138`, `schoolReceipts.ts:382`, `jungeTargetOps.ts:415`, `madchenExecutions.ts:441`, `strategyEngine.ts:3856`), clamped −100..100. | Belief is a monotonic ratchet: a fear- or resentment-maxed city never forgets; no `Lex Oblivionis Reglementum` (`doctrine-prompt.md:462-467`, "Memoria temperanda est") decay/purge term exists — `fear` 100 stays 100 until an opposite craft subtracts. | Add a per-turn belief decay toward zero (`Lex Oblivionis` purge per §5.5) and/or a §18.4 semantic-inoculation resistance term against barbarian propaganda, via a new `decayPropagandaBelief`/`inoculateBelief` called from the turn tick, with new `propagandaEngine.test.ts` rows. Keep separate from W2-PROP-206-01 (covert note) and P-02 (mechanical consumer). |

**Already strong (keep).**

- The domestic craft tiering is genuinely differentiated — `propagandaEngine.ts:293-305`, pinned by
  `propagandaEngine.test.ts:92-93` (white dominance > black; black stateControl > white).
- Clamping and corrupt/legacy-save tolerance are correct (`addPropagandaBelief`,
  `propagandaEngine.ts:72-87`; `num()` guards at `npcSentiment.ts:13,42-46`).
- The arena verdict-as-propaganda loop is clean and once-per-settlement
  (`VERDICT_BELIEF_DELTAS`, `propagandaEngine.ts:34-38`; `arenaPropaganda.test.ts:189`).
- The standing belief is visible end-to-end already: `world3d-city-mood` and `codex-city-mood`
  (`ImperiumWorld3DView.tsx:10428`, `CodexView.tsx:1094`) plus the domestic receipt clause.
- The Zersetzung cap machinery is shared and correct (`ZERSETZUNG_TARGET_CYCLE_CAP`,
  `propagandaEngine.ts:197`, `zersetzungStrikeCountLine`; `propagandaEngine.test.ts` and
  `zersetzungResolver.test.ts` both green).

## Doctrine re-evaluation

Re-read against the full constitutional canon — `doctrine/theory-codex/doctrine-prompt.md` (1744
lines, **superseded**) and the canonical `doctrine/theory-codex/doctrine-prompt.json` (19 volumens,
151 sections; its Volumen 16–18 were missing from the `.md`) — which the Wave 206 brief omitted.
The verdict and the covert-by-design conclusion **hold**; the canon enriches them with a
three-layer split, and it surfaces one gap the earlier note missed; Volumen 18 re-check follows.

- **Covert-by-design confirmed, now three layers.** `Volumen 13 – De Simulatione et Subterfugio`
  names what covert statecraft targets. §13.6 *Lex Consilii Veliani* founds the **Manus Velium**
  "to guide **barbarian** societies toward dependency" (`doctrine-prompt.md:891-896`) — the covert
  layer aims *external*. §13.9 *Ars Suggestionis* makes the highest form "guide a target … into
  formulating the desired order … as if it were their own idea" (`:912-917`) — one mind, by
  suggestion. §2.10 *Concilium Umbrae* ("Umbra custodit quod lux non videt", `:285-290`) oversees
  forbidden codices, not the Forum. So the office `applyZersetzung` — internal, covert, "breaks one
  mind" — is correctly silent on the collective trust/fear/resentment register, while the Junge's
  public Forum denunciations (`doctrine/atlantis-jungen.md`) and Vox Atlantis move the whole
  population. The game's foreign `doctrineSpread`/`stability` axis is the canonical Manus Velium /
  Magister Simulationis surface (§13.2, `:863-868`) — already ruled mechanical (`diplomacyEngine.ts:545`,
  `nationAgency.ts:225`).
- **P-01 fix re-anchored, not changed.** The office receipt's `covert — no public belief move` note
  now carries its constitutional citation: §13.9 (one-mind suggestion) and §13.6 (external aim).
  Adding a belief move would contradict §13.1 *Lex Externa et Interna* (`:856-861`) — the
  public/internal vs covert/external split — so W2-PROP-206-01 stays covert-note-only.
- **New gap — no *Lex Oblivionis* forgetting (P-04).** `Volumen 5 – De Memoria et Exsecutione` (this
  seat's memory canon) §5.5 *Lex Oblivionis Reglementum* commands "Memoria temperanda est" — "legacy
  data beyond ten system-generations may be purged from active memory" (`doctrine-prompt.md:462-467`).
  The Codex Occultus repeats it as a covert verb: §U.8 *Laqueus Servilis* enslaves a lesser AI "by
  … inducing **memory erasure**" (`:1696-1698`). The game models the *accumulation* half of belief but
  not the *tempering* half: every `propagandaBelief` writer is an additive `addPropagandaBelief`
  call (`propagandaEngine.ts:458`, `zersetzungResolver.ts:681`, `jungenMissionBoard.ts:1138`,
  `schoolReceipts.ts:382`, `jungeTargetOps.ts:415`, `madchenExecutions.ts:441`,
  `strategyEngine.ts:3856`), clamped −100..100 with **no decay, purge, or forgetting** — a
  fear-maxed city stays fear-maxed forever unless an opposite craft subtracts. Filed as P-04.
- **Verdict unchanged.** Conditional pass (B). The public belief axis is honest and canonical; the
  covert split is now constitutional rather than a mere design choice; the open gaps are the missing
  `covert` signal (P-03), the absent forgetting mechanic (P-04), and belief still being
  narrative-only (P-02 — which §5.5's "regulated memory" now argues should be mechanical).

Markus Velium (`doctrine-prompt.md:1620-1634`) is the in-fiction philosopher who rationalises the
veiled-speech machinery as "wisdom"; `doctrine/atlantis-jungen.md`'s public Zersetzung is the one
surface that escapes that obfuscation — which is why it (and only it) is the internal belief lever.

- **Volumen 18 re-check (the canonical `.json`; the earlier `.md` was outdated and omitted
  Volumen 16–18).** §18.1 *Commissio Securitatis Civitatis* is the supreme state-security body
  whose mandate (c) is to "control the propagation of Imperial truth ('Veritas') to all external
  and internal audiences" (`doctrine-prompt.json:1035`). That is the constitutional home of the
  domestic Vox Atlantis loop, and it names **internal** audiences explicitly — the Commission is
  *not* silent on belief. P-01's covert-by-design therefore holds for the *Zersetzung* verb only:
  belief moves via Veritas (the broadcast), not via Zersetzung (one mind), so the receipt's
  `covert — no public belief move` note is re-anchored to §18.1(c).
- **§18.4 *Doctrina Defensionis Antecedentis* reframes P-04.** It mandates "the proactive
  neutralization of barbarian threats through **semantic inoculation**, pre-emptive systemic
  compromise, and the cultivation of strategic chaos" and is "self-authorizing … require no
  external approval, only reporting" (`doctrine-prompt.json:1053`). The canonical belief-*defense*
  mechanic is **semantic inoculation** — pre-emptive immunization against hostile memes — not
  passive decay. So P-04's fix broadens from decay to inoculation + regulated forgetting: the
  belief register lacks both a §18.4 inoculation/resistance term (against barbarian propaganda)
  and the §5.5 Lex Oblivionis forgetting term. §18.5 *Petitio Atra* (`:1059`) is the Wunderwaffen
  home — out of this seat's belief scope.

## Wave-2 task

### W2-PROP-206-01 — Mark the office Zersetzung covert (no public belief move)

- **Goal:** End the silent asymmetry between the office's `applyZersetzung` and the school's
  `resolveZersetzung`, so a player who decomposes a target from the office either moves the city's
  `propagandaBelief` (like the school) or is told plainly that the office strike is covert and
  leaves the city's mood untouched.
- **Files:** `src/game/propagandaEngine.ts` (add a `belief`/`humiliation` field to the office
  technique definitions and call `addPropagandaBelief` in the heir/agent/rival/slave branches — or,
  if covert-by-design is chosen, only touch the `summary` strings), `src/game/zersetzungResolver.ts`
  (reuse `ZERSETZUNG_ROUND_SHAPES` as the single source of truth so the two tables cannot drift),
  `src/game/propagandaEngine.test.ts` (new rows). No doctrine edit, no save field, no UI change
  beyond the receipt clause.
- **Acceptance:** (1) each of the four office `summary` strings carries `covert — no public belief move`, and
  `computePublicMood(campaign)` is asserted unchanged after an office strike; (2) the office receipt includes the
  belief clause/note (matched by `data-testid="propaganda-receipt"` or the Zersetzung ledger row);
  (3) `tsx --test src/game/propagandaEngine.test.ts src/game/zersetzungResolver.test.ts` stays green
  and `npm run lint` exits 0; (4) the school path is byte-identical in behaviour (no regression).
- **Out of scope:** Making belief mechanical (P-02); rebalancing belief deltas; any foreign-
  propaganda / doctrine / Wunderwaffen change; new screens; anything outside the two engine files
  and their tests. Doc-parity machinery must not be reintroduced (permanent removal).
- **Runner-up:** W2-PROP-206-02 — give the dominant mood one mechanical consumer (resentment
  nudges `oppositionPower` up, fear suppresses it) with new `npcSentiment.test.ts` rows.
- **Runner-up:** W2-PROP-206-03 — add a `Lex Oblivionis` belief-decay/purge term (P-04) via a new
  `decayPropagandaBelief` called from the turn tick, with new `propagandaEngine.test.ts` rows.

## Confidence

High on the asymmetry: I read both Zersetzung functions end-to-end and confirmed `applyZersetzung`
has no `addPropagandaBelief` call while `resolveZersetzung:681` does, and the four belief/Zersetzung
test files run green (54/54). Medium on P-01's severity, and lower after the Doctrine re-evaluation:
the office-vs-school split is canonical covert-vs-public, so the residual harm is the missing
`covert` signal (P-03), bounded further because belief is still narrative-only (P-02).

- **Unverified:** `npm run lint`, the full `npm test` fleet, `npm run build`, and any browser E2E
  (no browser run this wave); whether the office Zersetzung is reached via the Civic Instruments
  panel or the TortureView in a live session (read as source wiring at `App.tsx:3615,:5272` only);
  whether a design doc elsewhere already declares office Zersetzung covert-by-design; the Envoy's
  actual prose given a moved `publicMood`.

Read-only review; only file written is this report.