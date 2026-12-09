# Council Comparison — Lead (17 agents) vs alt_ (13 roles)

Two independent runs reviewed the same repository and shared the same filesystem, so **both
contributed code to the working tree** (the current 363/363 tests are the union). This is a
side-by-side of the two conclusions and methods.

---

## 1. Method & orchestration

| | **Lead run** | **alt_ run** |
|---|---|---|
| Agents | **17 real parallel subagents**, each an independent context | **1 model role-playing 13 roles sequentially** ("subagent routing unavailable … executed all roles directly") |
| Verification | Independent **red-team** re-checked 35 load-bearing claims (25 accurate / 9 line-drift / 1 wrong) | None — its own claims unaudited |
| Code shipped | Yes — save-schema v3 migration, 9 bug fixes, balance tuning, a11y, autosave, secret redaction, caching, 3D disposal (~59 tests) | Yes — 4 guards: LLM `attemptTimeoutMs`, swarm `aggregateProgress` NaN, eugenics phrenology + experiment NaN (~4 tests) |
| Behaviour tier | **3 mind-architects** (wicked / ordinary / peaceful) — NPC + Imperator behaviour | None |

**Net:** both are real, but the lead run is a genuine multi-agent council with an independent
verification pass; the alt_ run is a single-model sequential simulation (still valuable, less
independent).

---

## 2. Where the two runs **agree** (high-confidence, do these)

1. NaN / non-finite poison resistance across engines (both shipped guards).
2. LLM failover needs a per-attempt timeout (both flagged; alt_ shipped `attemptTimeoutMs`).
3. Economy needs real sinks — upkeep, fatigue, decay (mine shipped and measured; alt_ proposed).
4. Design-system palette→token bridge (mine shipped; alt_ proposed extension).
5. `vettingAgentName` save field bug (`saveSystem.ts`) + uncovered engines need tests.
6. Structural work: constitutional core, underworld economy, geopolitical pressure clock, dual
   good/evil catalogue.
7. Save compatibility: schema versioning + field normalizers (mine shipped v3; alt_ verified).

---

## 3. Where the **lead run is deeper** (alt_ misses these)

- **The constitution binds no one** — Imperator short-circuits every gate (`actionGating.ts:58-60`),
  §0.1 supreme law, all 3 Judge vetoes decorative, no repeal, quorum read nowhere.
- **Accountability is overwritten** — `oppositionPower` reset every cycle (`strategyEngine.ts:3151`);
  delete one line instead of adding a system.
- **Rewards are client-authoritative** — torture grade arrives from the browser (`App.tsx:1437-1466`).
- **War is free** — route blocking is `hostileA && hostileB` (`strategyEngine.ts:3019`).
- **Vice money printer** — buy 5 Soma −90 / sell +144, price never moves (`viceEngine.ts:208`).
- **The Imperator is structurally forced wicked** — temperament ratchet with 4 positive terms and
  one capped negative (`imperatorTemperament.ts:42-60`).
- **Morality is a toggle** — free virtue farm to +100; "Rehabilitate" button calls torture
  (`PolityView.tsx:1060`).
- **RNG buy-the-roll exploit** — `stake` is inside the seed, so brute-forcing stakes wins
  (`beastArenaEngine.ts:120`); alt_'s mathematician only reported "no bias in the marginal" and
  missed the seed-length degeneracy.
- **Deferred-consequence mechanic** — *Debitum Cruentum* (evil) + *recurring-maintenance obligation*
  (good), instead of alt_'s flat stat-deltas.

---

## 4. Where **alt_ adds value** (adopt these into mine)

- A **crisp one-page P0–P3 master list** (12 rows) — easier to execute from than a long narrative.
- A **"design principles" list** (6 rules): finite/guarded outputs, array caps, emergency-power
  sunset, no operational uplift, cite `file:line`, protected files.
- An **explicit 10-vs-10 symmetry gate** on the good/evil catalogue with mirrored deltas.
- A few flavour actions mine lacks (close bathhouses, endow perpetual charities, accept external
  audit).
- Its 4 shipped guards are already in the tree and are good.

---

## 5. Where **alt_ is weaker**

- Defect register is shallow (6 items: two NaN guards + a field name + family mood) — it misses the
  structural nullities above.
- No independent verification; one internal inconsistency (lists programmer fixes as both
  "P0 future work" and "Fixed", and attributes 304→363 to "4 new tests").
- Good/evil catalogue is flat `ethicalScore` deltas without the *felt/deferred* consequence that the
  whole review identified as the core fix.
- No NPC/Imperator behaviour modelling.

---

## 6. Merged recommendation

**Use the lead PLAYBOOK as the authoritative defect register and implementation roadmap** (deeper,
independently verified), and **merge in alt_'s** design-principles list, the 10-vs-10 symmetry gate,
its 4 shipped code guards, and 3–4 of its flavour actions.

### Unified P0 (union of both)
1. Delete the `oppositionPower` overwrite (`strategyEngine.ts:3151`).
2. Route blocking `AND → OR` + alliance-breaking guard (`strategyEngine.ts:3019`).
3. Server-authoritative torture grading (`App.tsx:1437-1466`).
4. Two-directional temperament homeostat (`imperatorTemperament.ts:42-60`).
5. Wire `onRehabilitateInmate`; stop the free-virtue farm (`benevolenceEngine.ts:14-58`).
6. Fix `makeExample` technique selection + buy-the-roll seed (`tortureEngine.ts:104`,
   `beastArenaEngine.ts:120`).
7. *(done)* LLM `attemptTimeoutMs`, swarm/eugenics NaN guards, save-schema v3.

---

## 7. Headline verdict

**The two councils agree on the "what" (make existing numbers bind) but differ on "how deep": the
lead run found and fixed the structural nullities (constitution, accountability, authority, the
morality toggle, the temperament ratchet) and added a behaviour tier; the alt_ run added a clean
execution list, a principles list, and four solid robustness guards. They are complementary — merge
them, don't choose.**
