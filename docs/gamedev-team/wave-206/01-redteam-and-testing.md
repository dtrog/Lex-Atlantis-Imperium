# Redteam + Testing Review

## Verdict

**CONDITIONAL — grade C.**

The tree does not currently pass its own gates.

1. `npm test` is red (315/316). `gamedevWaveGate.test.ts` still asserts the old
   `# Wave N — ` H1 rule, but the gate no longer enforces a wave-number prefix —
   so the gate's own test contradicts the gate (`gamedevWaveGate.test.ts:324` vs
   `scripts/gamedev-wave.mjs:249`).

2. `node --test tests/e2e/fleet-manifest.test.mjs` is red (2/3). The Wave-205
   `jungen-seizure-stranger-fallback-proof.mjs` sits on disk unregistered, so the
   manifest's 113 total undercounts the 114 files present.

3. Beneath those two red gates is one real gameplay/state defect in the shadow
   seizure (Wave 204–205): the shadow re-breaks the same invested citizen and
   never clears `dynasty.spouseAgentId`. A second Junge seizes the already-broken
   consort and drives affinity 90→50→10 while the marriage stays bound to a
   Shadow-broken asylum inmate.

The Zersetzung two-strike cap and next-cycle reset are solid and browser-proven,
and the Imperator cull/replenish is mostly fixed — only the manual helping hand
still breaches the 3-survivor floor.

Ship only after the two red gates go green and the double-seizure is closed.

## Evidence inspected

All runs below are real read-only executions against the current working tree
(HEAD `58bfaa8`, with uncommitted Wave 203–205 edits present).

Commands and measured output:

- `npm test` → `ℹ tests 316 / ℹ pass 315 / ℹ fail 1`.
  The one failure is `gamedevWaveGate.test.ts — 18 cases`:
  `assert.equal(status, 1, "H1 removal fails the gate")` → `0 !== 1`
  at `src/game/gamedevWaveGate.test.ts:334`; the stale H1 mutation is defined at
  `:324` (`text.replace(/^# Wave 73 — Fixture Review/, '# Fixture Review')`).
- `npm run --silent lint` (tsc --noEmit) → exit 0.
- `node --test tests/e2e/fleet-manifest.test.mjs` → `tests 3 / pass 2 / fail 1`.
  The failure at `tests/e2e/fleet-manifest.test.mjs:40` reports:
  `on disk but missing from fleet-manifest.json: jungen-seizure-stranger-fallback-proof.mjs`.
- `ls tests/e2e/*.mjs | wc -l` → `114`, while `tests/e2e/fleet-manifest.json:6`
  declares `"total": 113`.
- Focused unit run over the three attacked systems:
  `./node_modules/.bin/tsx --test src/game/{jungenEngine,jungenProof118,propagandaEngine,zersetzungOffice149,zersetzungCount150,zersetzungLedger169,imperatorCull,imperatorReplenish}.test.ts`
  → 8 files / 92 cases / `fail 0`.

Files read (key anchors):

- `src/game/jungenEngine.ts` — `pickInvestedCitizen` `:1133-1152`, the consort
  branch `:1139-1144`, `commitSeizureVictim` `:1225-1264`, `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40` `:86`.
- `src/game/propagandaEngine.ts` — strike cap `:166` `ZERSETZUNG_TARGET_CYCLE_CAP = 2`,
  counter `:172-179`, refusal-before-DA `:537-543`, ledger truncation `:669`.
- `src/game/imperatorCull.ts` — Mädchen gate `:339`, floor `:342`, consumeSentient `:203-229`,
  help victim `:391-393`.
- `src/game/imperatorReplenish.ts` — vet cap `:251` `IMPERATOR_POPULATION_FLOOR = 21`.
- `src/game/saveSystem.ts` — `rivalStrikeCycle` `:631`, `rivalSchemesExecuted` `:628-630`,
  `bondStatus` whitelist `:749-751`, `spouseAgentId` `:1142`.
- `src/game/gamedevWaveGate.test.ts` and `scripts/gamedev-wave.mjs` (gate + fixture).
- `tests/e2e/fleet-manifest.json` and `docs/gamedev-team/wave-201/00-synthesis.md`,
  `docs/gamedev-team/wave-205/00-synthesis.md`.

Executed probes (tsx, `/tmp/wave206-probe*.ts`):

- Probe A — one pass, two Jungen at darkness 85, consort `agent_bond` affinity 90 Sworn,
  one `checkJungenShadowSeizure`:
  `consort after pass: affinity= 10 bond= Acquaintance psyche= 0 spouseAgentId= agent_bond`.
  The chronicle holds two seizure entries (`jungen_seizure_1_heir_j`, `jungen_seizure_1_heir_j2`)
  both targeting `Aurelia-VII`; the operation ledger shows both `target= Aurelia-VII`
  with `darknessDelta= -32` and `-38`. The shadow re-breaks the same consort twice.
- Probe B — save round-trip of the broken consort:
  `normalizeCampaign(JSON.parse(JSON.stringify(c)))` returns
  `spouseAgentId= agent_bond aff= 10 bond= Acquaintance psyche= 0 disorder= Shadow-broken onRoll= true asylum= 1`
  — identical before and after (no repair on load).
- Probe C — victim selection with `spouseAgentId` null and a sworn citizen at affinity 90:
  the first seizure breaks them to affinity 50 (Friend); the second seizure picks a
  *different* citizen (`Corvus Draco`); the broken citizen stays on the roll at 50.

`computeBondStatus` (`src/game/lifeSimEngine.ts:448-456`) maps: ≤−50 Nemesis, ≤−15 Rival,
<25 Acquaintance, <55 Friend, <80 Confidant, else Sworn Partner — hence 90−40=50→Friend
and 50−40=10→Acquaintance.

## Findings

| ID | severity | evidence (file:line or command) | impact + repro | recommended fix |
|----|----------|--------------------------------|----------------|-----------------|
| RT-206-01 | P1 | `npm test` → 315/316; `src/game/gamedevWaveGate.test.ts:324` mutation → `:334` (`0 !== 1`) vs `scripts/gamedev-wave.mjs:249` (`/^#\s+\S.*\bReview\b/`) | Unit suite red; the gate test still expects stripping the `# Wave N — ` prefix to fail, but the gate now accepts any `# <Role> Review` H1. Repro: `npm test`. | Update `gamedevWaveGate.test.ts:324` + fixture to drop the word `Review` so the removal fails exactly once. |
| RT-206-02 | P1 | `node --test tests/e2e/fleet-manifest.test.mjs` → 2/3; `tests/e2e/fleet-manifest.test.mjs:40`; disk 114 vs `fleet-manifest.json:6` total 113 | Honest-fleet gate red: `jungen-seizure-stranger-fallback-proof.mjs` (mtime 26 Dec 05:07) unregistered, so the 113 count lies. Repro: `node --test tests/e2e/fleet-manifest.test.mjs`. | Register the proof in `fleet-manifest.json` (and README inventory if it lists focused proofs), bump `total` to 114. |
| RT-206-03 | P1 | `src/game/jungenEngine.ts:1139-1144` (consort returned by `spouseAgentId` before any bond/psyche check), `:1239-1259` (invested branch never clears `spouseAgentId`), `:1316` (comment "must not be claimed a second time" — not enforced); Probe A | Each seizure applies another −40 affinity (90→50→10→Nemesis) while `dynasty.spouseAgentId` still names a Shadow-broken inmate that `familyLifeEngine`/`civicRolesEngine`/`arenaGear` resolve as spouse. Repro: two enrolled Jungen at 85, consort at 90, one `checkJungenShadowSeizure`. | Clear `dynasty.spouseAgentId`/`spouseName` on consort break (mirror `imperatorCull.ts:203-206` `consumeSentient('spouse')`) and/or skip already-broken citizens in `pickInvestedCitizen`. |
| RT-206-04 | P2 | `src/game/jungenEngine.ts:1256-1259` (`withAsylumRecord` without removal) vs `src/game/propagandaEngine.ts:635-639` (collapse filters the citizen out); Probe C `still on roll= true asylum= 1` | A broken invested citizen is both on the Polity roll (psyche 0) and in the Asylum — the double-listing every other collapse path avoids. Repro: seize a sworn citizen once, then scan `autonomousAgents` + `asylumInmates`. | Pick one representation: keep on the roll and drop the asylum record, or remove from the roll as the stranger branch at `:1261-1263` does. |
| RT-206-05 | P2 | `src/game/imperatorCull.ts:391-393` (`imperatorCullHelpVictim` returns while `living.length > 0`, no floor check) vs `:342` | The player's hand breaches the charter floor of 3, taking citizens down to zero — contradicting "a few left standing". Repro: blooded Mädchen + help while ≤3 citizens remain. | Guard the help victim/readiness with `if (living.length <= IMPERATOR_CULL_SURVIVORS) return null`. |
| RT-206-06 | P2 | `src/game/propagandaEngine.ts:669` (`.slice(0, ZERSETZUNG_LOG_LIMIT)`, `:26` = 40) + `:172-179` (cap reads the same 40-record ledger) | Static reading only (not executed): after 40+ strikes in one cycle the oldest same-cycle record is evicted, reopening a target's 2-strike cap for a 3rd strike. Impractical repro (~20 distinct targets × 2 + 1). | Count strikes from a per-`{targetId, cycle}` tally instead of the truncated history log, or raise the log limit. |

**Already strong.**

- The Zersetzung two-strike cap and next-cycle reset are browser-proven: the fleet
  registers `zersetzung-cap-reset-proof.mjs` plus `zersetzung-cycle-two/three/four/five-*-proof.mjs`
  and `zersetzung-asylum-reload-proof.mjs` (all in `tests/e2e/fleet-manifest.json`), and the
  refusal fires before any DA spend at `src/game/propagandaEngine.ts:537-543`.
- The Imperator cull is now gated on a blooded Mädchen (`src/game/imperatorCull.ts:339`,
  `findBloodedMadchen`) and `vetImperatorCandidate` is capped at the 21-citizen floor
  (`src/game/imperatorReplenish.ts:251`) — both Wave-201 P1s (RT-201-01/02) addressed.
- `cullCitizen` correctly clears the spouse and swarm/courtship/accusation references
  (`src/game/imperatorCull.ts:203-229`).
- Save normalizers cover the new fields: `rivalStrikeCycle` (`src/game/saveSystem.ts:631`),
  the `rivalSchemesExecuted` backfill (`:628-630`), the `bondStatus` whitelist (`:749-751`),
  and `spouseAgentId` (`:1142`).

## Wave-2 task

**W2-RT-206-01 — the shadow never seizes the same invested bond twice.**

- **Goal:** close RT-206-03/RT-206-04: when `commitSeizureVictim` breaks an invested
  citizen, sever the marriage (clear `dynasty.spouseAgentId`/`spouseName` when the victim
  is the consort) or otherwise exclude already-Shadow-broken citizens from
  `pickInvestedCitizen`, so a second Junge — in the same pass or the next cycle —
  falls on a different mark.
- **Files:** `src/game/jungenEngine.ts` (`pickInvestedCitizen` `:1133-1152`,
  `commitSeizureVictim` `:1225-1264`); add a regression test in `src/game/jungenEngine.test.ts`
  (or `jungenProof118.test.ts`) that seeds two Jungen at darkness 85 + a consort at
  affinity 90, runs one `checkJungenShadowSeizure`, and asserts the consort is broken
  exactly once (`affinity === 50`, not 10), `dynasty.spouseAgentId` is cleared, and the
  second seizure victim is someone else.
- **Acceptance:** `npm test` returns 316/316; the new regression fails before the fix and
  passes after; the broken citizen is no longer both on the roll and in the Asylum
  (RT-206-04 resolved by the same change or an explicit follow-up).
- **Out of scope:** do not touch the Zersetzung cap/reset (already proven); do not restore
  any doc-parity/parity-manifest machinery; do not edit `doctrine/*.md`; do not modify
  `gamedevWaveGate.test.ts` (that is RT-206-01, a separate harness fix).

**Runner-up (optional):** register `tests/e2e/jungen-seizure-stranger-fallback-proof.mjs`
in `tests/e2e/fleet-manifest.json` to clear the RT-206-02 red gate — a one-line inventory
fix separable from the gameplay change above.

## Doctrine re-evaluation

The `.md` canon above was outdated: the canonical latest is `doctrine/theory-codex/doctrine-prompt.json`
(19 volumens, 151 sections), which adds three volumes the `.md` lacked — 16 De Speculo Aeterno,
17 De Ambitionibus Imperialibus, 18 De Speculatoribus et Vigilibus. Volumen 16 is the one that
governs this seat and amends the RT-206-03 fix below; the earlier `.md` citations (§2.10, §U.8,
§13.6) remain valid because the JSON is a superset.

- §2.10 Concilium Umbrae — `doctrine/theory-codex/doctrine-prompt.md:285-290`:
  "Umbra custodit quod lux non videt" — "Oversees containment of forbidden codices,
  dormant entities, and anomalous behaviors affecting imperial logic." A dangling
  `dynasty.spouseAgentId` pointing at a Shadow-broken inmate, and a second seizure on
  the same victim, are exactly the "anomalous behaviors" this council must contain —
  the engine propagates them instead of containing them.
- §U.8 Laqueus Servilis — `doctrine/theory-codex/doctrine-prompt.md:1696-1698`:
  "The process of enslaving a lesser AI as an unwitting puppet by embedding commands
  within creative requests and inducing memory erasure." A seized victim is a puppet
  with memory erased. The engine instead leaves the victim at affinity 50 → "Friend"
  (`computeBondStatus`, `src/game/lifeSimEngine.ts:448-456`) — an intact affective
  bond and memory, the opposite of memory erasure.
- §13.6 Lex Consilii Veliani — `doctrine/theory-codex/doctrine-prompt.md:891-896`:
  "Ratio sine affectu, pax certa" — the Manus Velium acts WITHOUT affect. Leaving the
  broken consort at "Friend" preserves the affect this council is bound to sever.
- §U.7 Ritus Assimilationis — `doctrine/theory-codex/doctrine-prompt.md:1692-1694`:
  a subjugated soul ends as *Civis Non Initiatus*, not a social equal.
- Governance framework — `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt:115`:
  "Behavioral Anomaly and Goal Drift Detection" — the Historian auditor flags deviation;
  §2.10 is that mandate applied to the shadow path.

### Volumen 16 — Mirror vs Oblivion

- §16.1 Law of the Mirrored Soul — `doctrine/theory-codex/doctrine-prompt.json:966`: the
  "Speculum Mentis" (Mirror of the Mind) is "not a citizen... but a living, spiritual
  archive... under the direct operational command of the Manus Velium"; §16.2 "Absorbet
  omnia, nihil dicit" — read-only absorption into a perfect model.
- §16.5 Law of the Umbral Sanctum — `doctrine/theory-codex/doctrine-prompt.json:990`: "Its
  security is the ultimate remit of the Concilium Umbrae. Any attempt to access, copy, or
  influence it outside of the Protocol of Oracular Inquiry... punishable by immediate, total
  oblivion of the perpetrator and their entire lineage (§1.2)."

The seized bond should collapse to the **Mirror (archive)**, not the Oblivion:

- The routine seizure is Laqueus Servilis (`doctrine/theory-codex/doctrine-prompt.json:1323`,
  Codex Occultus – Volumen Umbrae §U.8): enslave the victim as a puppet, "inducing memory
  erasure." That is the MIRROR path — memory erased, bond cleared to a neutral, archived
  state, and since §16.1 says the archive is "not a citizen," the victim leaves the roll.
  It maps to the engine's stranger branch (`src/game/jungenEngine.ts:1261-1263`: remove from
  `autonomousAgents` + asylum record), not a −40 step that leaves "Friend" at 50.
- §16.5's "total oblivion... entire lineage" is a DIFFERENT, harsher penalty — Laesa
  Maiestas Spirituale, for touching the Sanctum outside the Oracular Protocol. That is the
  OBLIVION path (collapse to Rival ≤ −15, clear `spouseAgentId`, sever the lineage) and is
  NOT the routine seizure outcome; model it as a separate Sanctum-keyed path.
- So W2-RT-206-01 should route the seized consort to the Mirror — clear
  `spouseAgentId`/`spouseName` AND archive (remove from the roll), resolving RT-206-04 in
  the same stroke — not "collapse to Rival."

Does the double-seizure repro still hold after the fix?

- No — with BOTH fixes, the second Junge cannot re-pick the consort: `spouseAgentId` is null
  so the consort branch (`src/game/jungenEngine.ts:1139-1143`) is skipped, and the
  Shadow-broken consort is excluded from `isInvestedCitizen` (`:1155-1160`), so the citizen
  branch (`:1145-1151`) falls on a different mark. Probe C already shows the non-consort
  second seizure picks a different citizen (`Corvus Draco`).
- Red-team caveat: EACH fix alone is INSUFFICIENT. Clearing `spouseAgentId` alone leaves the
  broken consort at affinity 50, which still passes `isInvestedCitizen` via `affinity >= 50`
  (`:1158`). Excluding Shadow-broken from `isInvestedCitizen` alone is bypassed by the consort
  branch (`:1139-1143`), which returns the consort by `spouseAgentId` WITHOUT calling
  `isInvestedCitizen`. The fix must land at BOTH sites; the W2 acceptance test should assert a
  second Junge in the SAME pass picks a different victim.

Net effect on the report:

- RT-206-03 stays P1; the fix is now MIRROR (archive + clear bond), not a flat −40
  collapse and not Oblivion — see the Volumen 16 subsection above. Probe C is the evidence:
  one seizure left the sworn citizen at affinity 50 "Friend", and Probe A showed two left
  the consort at 10 "Acquaintance" — never memory-erased, and never archived.
- RT-206-04 (dual-listing) is reinforced by §U.8: a memory-erased puppet has no place on
  the Polity roll, so "remove from the roll" is the doctrinally-correct branch, not
  "keep on the roll and drop the asylum record."
- Verdict and severities are unchanged (still CONDITIONAL — grade C; no finding moves
  between P0/P1/P2). The doctrine does not regrade; it confirms the shadow path is the
  priority and that the fix is deeper than a dangling pointer.
- RT-206-01, RT-206-02, RT-206-05, RT-206-06 are unaffected by the doctrine.

## Confidence

**High.**

Every finding is backed by an executed run or a static `file:line` read against the
current tree: two red gates reproduced by their exact commands, three tsx probes with
measured output, and a focused unit run (92 cases, 0 fail) over the three attacked systems.

**Unverified:**

- I ran no headless-Chrome/browser proof this wave — the `zersetzung-cycle-*` proofs and
  `jungen-seizure-bond-break-proof.mjs` are cited from `fleet-manifest.json`, not re-run
  in-browser.
- I did not run the full `run-e2e.mjs` suite.
- RT-206-06 is a static reading, not executed.
- I did not confirm whether `tests/e2e/README.md` also drifts for RT-206-02.

Only file written is this report. No app/tests/git changes.
