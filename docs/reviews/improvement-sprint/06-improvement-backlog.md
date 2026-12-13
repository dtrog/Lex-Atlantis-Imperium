# 06 — Improvement Backlog: What Ships This Sprint

**Sprint:** expert-panel improvement sprint · **Gate:** synthesis · **Author:** design architect
**Inputs:** `00-recon-map.md`, `01-historical-audit.md`, `02-red-team-audit.md`, `03-player-psychology-audit.md`, `04-machiavellian-audit.md`, `05-narrative-audit.md`
**Tree:** HEAD `4145777` + uncommitted aether-upkeep work; baseline lint 0, `npm test` 891/891. Line anchors are current-tree and must be re-read before editing.

---

## Sprint thesis

**Make the ledger visible, priced, and collectable — fix the closed loops, then put the price of power where the player can see it before they choose.**

Three accepted systems items close loops the game already computes but never settles (an audience the court can hear unlimited times, a clone that prints money, a judge whose verdict nobody reads). Three UI items make the consequences visible at the moment of choice. Two narrative items make the Codex tell the truth about its own institutions and mechanisms. Everything else is deferred with a reason.

---

## 0. Corrections applied before this document (do not relitigate)

1. **`cursus honorum` is not absent.** It is named in the shipped UI (`PolityView.tsx:1392`, `:2459`; `OfficeApplicationBanner.tsx:11`, `:38`, `:51`) and absent from `src/game/*.ts`, `docs/*.md` and `DOCUMENTATION.md`. The correct description is **"named in the UI, undefined in the Codex, untimed in the engine"**. No naming/rename item exists; the definition rides inside H1's canon paragraph (N1). The historian's O4 (tenure / *iteratio* / *prorogatio*) is a separate mechanics finding and remains deferred.
2. **The Ulpian motto ships.** `companionLore.ts:31` has *Quod Principi Placuit, Legis Habet Vigorem*; the only defect is that it renders without an English gloss, which is writer-N9 and deferred.
3. **The Markus lock is intentional.** `src/game/redTeamOverhaul.test.ts:742` pins that a taken-over campaign must never reach `companion_exile`. S3 preserves the lock and adds a price; it must not restore `companion_exile` or unlock `endCompanionship`/`chooseCompanion`.
4. **The tree is mid-feature.** Untracked `src/game/aetherCycle.ts` (+ test) and modified `financeEngine.ts` / `strategyEngine.ts` / `diplomacyEngine.ts` are in-flight work imported by `WarTableView.tsx:5`. Preserve, never revert.
5. **`docs.test.ts` reads engine source text** (`docs.test.ts:338-356`) and pins tuples. A SYSTEMS change can fail a NARRATIVE-owned test; that is a hand-off, not a bug. See §4.3.

---

## 1. Verdict table — every finding exactly once

Verdict vocabulary: **ACCEPT-NOW** (this sprint), **ACCEPT-LATER** (next sprint, work identified), **DEFER** (not now; reason), **REJECT** (do not do).

### 1.1 Recon weak points (`00-recon-map.md` §F)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| RW1 | `strategyEngine.ts` god module (3,811 lines, one composed cycle) | DEFER | Refactor is larger than any accepted item and would collide with the in-flight aether work. |
| RW2 | `fighterLethality` has zero production consumers | ACCEPT-LATER | Cheapest real fix (wire or remove) but needs a balance decision; not this sprint. |
| RW3 | UI duplicates engine thresholds (`PolityView` 45/60 vs `lifeSimEngine`) | ACCEPT-LATER | U1/U2 must not worsen it; shared constants are a follow-up. |
| RW4 | Vetting Agent 20%/80 DA unpinned in three places | ACCEPT-LATER | One parity row; do with the census revisit. |
| RW5 | `docs.test.ts` parses engine source literals | DEFER | Mitigated by the hand-off protocol in §4.3; rewriting the test is infrastructure work. |
| RW6 | Nested normalizers are manual (`dynasty`, `stats`) | DEFER | Guardrail: S1/S3 add **top-level** fields so the exhaustive registry forces repair. |
| RW7 | "Theater" overloaded (UI tab vs nation) | ACCEPT-LATER | Glossary line in N2/next sprint; not player-breaking. |
| RW8 | Zero component-level tests | DEFER | E2E remains the only UI net; adding a harness is its own sprint. |
| RW9 | In-flight aether work collides with all three surfaces | ACCEPT-NOW (constraint) | Protected by every item's acceptance and the final reversion audit. |
| RW10 | Sprint reports are not served in-game | ACCEPT-NOW (via N1) | Conclusions must be copied into served guides. |
| RW11 | `docs.test.ts` is a cross-layer test inside the engine glob | DEFER | Not wrong enough to justify churn now. |

### 1.2 Historical audit (`01`)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| H1 | Republic invoked, never institutionalised | ACCEPT-NOW (canon + vocabulary) / DEFER (assembly branch) | N1 defines the abolition and the Curia; a new assembly branch is M and risks stalling progression. |
| H2 | *Votum Suspensivum* / *Interdictum Temporale* canon-only | ACCEPT-NOW (label doctrine-only) | Wiring is M and would add a fourth systems item; docs must stop promising it. |
| H3 | Bourbon / post-classical / Ignatian Latin presented as Roman | ACCEPT-NOW (annexation gloss in N1) | One paragraph; turns provenance error into in-world doctrine. |
| H4 | Office Latin slips (genitive, non-word, English titles, gender) | ACCEPT-LATER | Cross-surface polish; needs engine display strings + docs in one coordinated change (N9). |
| O1 | Annona / urban plebs not modelled | ACCEPT-LATER | Strong next-sprint item (M); crowd is write-only in politics. |
| O2 | Census missing | ACCEPT-LATER | Headline next sprint; too large to do honestly alongside S1–S3. |
| O3 | Aerarium vs fiscus unresolved | DEFER | M–L second economy layer; cognitive-load risk. |
| O4 | Cursus honorum has no time/tenure | ACCEPT-LATER | S mechanics, but pacing-sensitive; needs its own pass with the 5-stage guide. |
| O5 | Proscriptio missing | DEFER | M; good theme, wrong sprint. |
| O6 | Damnatio memoriae missing | ACCEPT-LATER | S–M, highest thematic return per line; next-sprint top-5. |
| O7 | Clientela missing | DEFER | L; touches polity/family/departments. |

### 1.3 Red-team audit (`02`)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| RT-1 | Unlimited Imperial Audience (DA + dominance + stage skip) | **ACCEPT-NOW — S1** | P0: breaks the stage economy in one cycle; reproduced live. |
| RT-2 | Clone a beast, sell the copy (+464 DA/iteration) | **ACCEPT-NOW — S2** | P1: unbounded DA from energy; S-effort provenance cap. |
| RT-3 | Deterministic race + unlimited locked-odds bets | ACCEPT-LATER | P1, but needs a per-race seed decision and M effort; next-sprint top-5. |
| RT-4 | Paid LLM API on `0.0.0.0`, no auth/rate limit | ACCEPT-LATER | P1 operator risk; S-effort loopback + token bucket. Next-sprint #1 (flagged). |
| RT-5 | Save import accepts finite out-of-range values | ACCEPT-LATER | P2 self-cheat; clamp pass pairs with RT-6. |
| RT-6 | Free shadow via 1-DA embezzlement; alignment unbounded | ACCEPT-LATER | P2; clamp `alignment.*` in the same pass as RT-5. |
| RT-7 | 77/535 exported engine functions never named by tests | ACCEPT-LATER | Cheap test debt; do after the sprint's source changes settle. |
| RT-8 | Docs present audience and betting as bounded | ACCEPT-NOW (hand-off in N1) | Must land with S1; documenting a faucet would be worse. |

### 1.4 Player-psychology audit (`03`)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| 03-F1 | Irreversible atrocities are one click; no confirm anywhere | **ACCEPT-NOW — U2** | P0: autosaved irreversible loss with no priced moment. |
| 03-F2 | Satire declared only inside the opt-in Codex | **ACCEPT-NOW — U1** (merged 05-N1) | P0, converged across two lenses: the front door sells the Imperium as the ideal. |
| 03-F3 | Lethal arena card hides −2 DOM/−8 ETH/+4 TYR | ACCEPT-LATER | Decision locked (exact deltas, in-world note); UI capacity full. |
| 03-F4 | Growth invisible outside combat | ACCEPT-LATER | Partially improved by U3's digest; full fix is a progression screen. |
| 03-F5 | Costs charged before conditions/countdowns shown | ACCEPT-LATER | Specific per-system fixes; U2 covers the irreversible class. |
| 03-F6 | Suspicion load-bearing but nearly invisible | **ACCEPT-NOW — U3** (qualitative) | Resolved by captain decision 9: no exact number; pre-flight prose + qualitative digest. |
| 03-F7 | Necessary info only in hover `title`; a11y missing | DEFER | Broad pass; U1/U2 must use real labels on the controls they touch. |
| 03-F8 | Manual explains controls but not the meters | ACCEPT-LATER | Meter legend belongs with the next doc pass. |
| 03-F9 | First-run help hides itself; tour framed as test harness | DEFER | Tour rework is its own sprint; the captain-locked rule (tour restores the pre-tour snapshot by default) is recorded in §5 so it is not relitigated. |
| 03-F10 | Equipment comparisons need mental arithmetic | DEFER | Armory redesign; out of scope. |
| 03-F11 | Advance Cycle has no pre-flight and no report | **ACCEPT-NOW — U3** | P1: the core loop gives no feedback; digest is computed from state already in hand. |
| 03-F12 | No respec; capstone not previewed | DEFER | Captain decision 10: no respec; preview-only is a later UI pass. |

### 1.5 Machiavellian audit (`04`)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| 04-F1 | Markus takeover is a free upgrade; only ordinary loss condition removed | **ACCEPT-NOW — S3** (scoped) | P0 thesis defect; add rent + thresholds, preserve the intended lock. |
| 04-F2 | Markus grades plans; verdict never reaches a ledger | **ACCEPT-NOW — S3** | P0: the court's judge is cosmetic; wire into the same displeasure ledger. |
| 04-F3 | Betrayal unreachable; Codex claims dispositions drive refusals/courtship/volunteers | DEFER (mechanics) + ACCEPT-NOW (doc truth in N1) | Wiring is larger than the sprint; the false claim must be corrected now. |
| 04-F4 | Favors computed then ignored in the Ethics veto | ACCEPT-LATER | Captain decision 2 locked (one favor, spent, one voter); implement next sprint. |
| 04-F5 | No uncertainty channel | DEFER | Captain decision 4: display-only fog deferred; needs a determinism story. |
| 04-F6 | Subjugated nations can never revolt | DEFER | Captain decision 3: needs `NationState.unrest` + save + Divus-gate rebalance. |
| 04-F7 | Propaganda/betrayal atrocity reprisals never deposited | ACCEPT-LATER | Cheap wiring; the next-smallest live lever after S3. |
| 04-F8 | Suspicion is a single cliff at 100 | DEFER | Slope redesign after S3's ledger exists to hang it on. |
| 04-F9 | Rival factions never act against the player | DEFER | Needs a per-cycle hook and its own fixture; next sprint. |

### 1.6 Narrative audit (`05`)

| ID | Finding | Verdict | Reason |
| :-- | :--- | :--- | :--- |
| 05-N1 | Front door does not say this is satire | **ACCEPT-NOW — U1** (merged 03-F2) | Same P0 as the psychologist; one fix, two lenses. |
| 05-N2 | Vendor product names speak in the Empire's voice | **ACCEPT-NOW — U1** | P0 string-level; provider names belong only in Settings → Secrets. |
| 05-N3 | Architect surface is a sprint review, not a council | DEFER | Larger copy/IA pass; U1 only fixes the empty state's vendor sentence. |
| 05-N4 | Currency has three names, one not Latin | ACCEPT-NOW (split: U1 UI copy, N2 guides) | Cheap; the UI spellings are in U1, the guides in N2. |
| 05-N5 | Scheduler vocabulary in the player's status line | DEFER | UI copy pass after the framing work. |
| 05-N6 | Tutorial imperatives and identifiers inside the archive | **ACCEPT-NOW — N2** | P1 voice defect; move engineering truth to Marginalia. |
| 05-N7 | Honesty written as a QA note (`imperialDictates` strings) | ACCEPT-LATER | Display-only engine strings; coordinate with the Latin polish pass. |
| 05-N8 | Content-generating prompts omit the satire stance | ACCEPT-LATER | Cheap shared constant, but `server.ts` capacity is committed to S1/S3. |
| 05-N9 | Latin agreement, office titles, loanword policy | ACCEPT-LATER | Cross-surface (engine display strings + docs); next sprint as one coordinated change. |
| 05-N10 | Asylum's in-world name unused in UI | DEFER | Owner decision on renaming an institution beat. |
| 05-N11 | Defeat/promotion narrated by RPG, not Chancery | DEFER | Copy pass; not load-bearing. |
| 05-N12 | Empty states read as SaaS onboarding | DEFER | U1 fixes only the Codex vendor empty state. |

---

## 2. Conflict resolutions

1. **Suspicion legibility vs the hidden knife** (03-F6 vs 04-F5). Resolved by captain decision 9: the exact number stays hidden; U3 shows a **qualitative** standing line before and after the cycle, and N1's guide text explains how suspicion accrues. The knife stays hidden; the wound is foreseen. No HUD number.
2. **Historian depth vs sprint capacity.** Census, annona, aerarium and clientela are deferred; the Codex receives the institutions it can honestly describe (H1/H2/H3) without new systems. Depth that cannot ship with tests is not accepted as an "improvement".
3. **Red-team hardening vs player freedom.** RT-1 and RT-2 remove *faucets*, not choices: the audience still pays once per cycle and beasts can still be cloned, bred and fielded — they simply cannot be farmed. RT-4/RT-5/RT-6 are deferred but recorded as the first next-sprint work because they protect the operator and the save contract.
4. **Writer's voice vs engine identifiers** (05-N6). The fix is a register split, not a mechanics rewrite: body prose stays Chancery, engineering truth moves into a labelled `> *Marginalia (mechanical):*` blockquote. No guide loses information.
5. **Psychology friction vs Machiavellian temptation.** Friction applies only to *irreversible* actions (U2) and to the moment of committing a cycle (U3). It never adds friction to opportunism the game is about; S3's rent begins only *after* Markus takes over, and its first levy is accompanied by a briefing line.
6. **`markusApproval` exists but is dead** (04-F2). The sprint does not add a second judgement system: it routes the existing verdict into the new displeasure ledger (S3), so one judge has one ledger.

---

## 3. ACCEPT-NOW items (8)

Constants used: **P0/P1** = priority; **S/M** = effort. Every item is one focused session. Verify commands are run by the implementer and re-run by the verifier.

---

### S1 · SYSTEMS · P0 · S — One Imperial Audience per cycle

**Source:** RT-1, RT-8 (doc hand-off).
**Player-visible effect:** the court hears a petition once per cycle; no more infinite dominance and Denarii, and no more stage skip inside cycle 1.

**Files / functions**
- `src/game/types.ts` — add to `CampaignState`: `/** Cycle of the last applied Audience. One per cycle. */ lastAudienceCycle?: number;`
- `src/game/saveSystem.ts:372` — the registry is `Record<keyof CampaignState, CampaignFieldNormalizer>`; add `lastAudienceCycle: (value) => finiteNumber(value, 0)`. The exhaustive type forces this; do not bypass it.
- `src/game/audienceEngine.ts:321` `applyAudienceOutcome` — first statement:
  - if `finite(campaign.lastAudienceCycle) === finite(campaign.cycle)` → return `{ ...campaign, markusBriefing: 'The court has already received you this cycle. Even the Imperator's patience is a budget.' }` (no deltas, no culturae entry);
  - on the success path set `lastAudienceCycle: finite(campaign.cycle)`.
- `src/game/audienceEngine.test.ts` — new cases.

**Steps**
1. Add the field + normalizer; run `npm run lint` (registry must be complete).
2. Add the guard and the stamp in `applyAudienceOutcome`; keep the existing NaN/Infinity deltas intact.
3. Test: applying two outcomes in the same cycle changes nothing the second time; advancing `cycle` allows the next one; an old save without the field loads with `0`.
4. Hand the UI and doc consequences to U1 and N1 (below) in the item log.

**Acceptance**
- Second application in the same cycle is a no-op except `markusBriefing`; Denarii, dominance and ethics unchanged.
- `lastAudienceCycle === cycle` after a successful seal; old saves default to 0 and are not blocked in their current cycle unless an audience is applied.
- `npm run lint` exit 0; `npm test` green except documented doc/parity hand-offs.

**Verify:** `npm run lint`, `./node_modules/.bin/tsx --test src/game/audienceEngine.test.ts`, `npm test`.

**Risk:** a silent no-op is bad UX if U1 misses the disable; the two are shipped together. **Rollback:** delete the guard + field in one commit-sized change; old saves are unaffected by an unknown optional field.

**NARRATIVE hand-off:** `docs/gameplay-complete-guide.md:154` (audience reward) must state one audience per cycle; add a parity row only if the "one per cycle" rule is repeated in more than one guide.

---

### S2 · SYSTEMS · P1 · S — Cloned war-stock cannot be resold for profit

**Source:** RT-2.
**Player-visible effect:** cloning is a way to field a second beast, not a money printer; the Bazaar pays what the vat cost.

**Files / functions**
- `src/game/types.ts:498` `BeastCompanion` — add `/** Source beast id when this is vat-stock. */ cloneOf?: string;` (optional; old saves simply lack it).
- `src/game/beastLabEngine.ts:638` `cloneBeast` — set `cloneOf: beast.cloneOf ?? beast.id` on the clone.
- `src/game/beastLabEngine.ts:567` `sellBeast` — `const CLONED_BEAST_RESALE_CAP = 200;` and `const price = beast.cloneOf ? Math.min(rawPrice, CLONED_BEAST_RESALE_CAP) : rawPrice;` (clone cost is 200 DA + 60 energy, so the loop is net-negative in energy).
- `src/game/beastLabEngine.ts` `tradeBeast` — refuse cloned stock: `{ ok: false, message: 'Foreign courts will not take vat-stock.' }`.
- `src/game/beastLabEngine.test.ts` — new cases.

**Steps**
1. Add `cloneOf`; stamp it in `cloneBeast`.
2. Cap `sellBeast`; refuse `tradeBeast` for clones.
3. Tests: high-power drake clone → sell yields `dinarii_after <= dinarii_before`; trade refuses; a non-clone still sells at the old price.
4. Record the cap and refusal in the item log for N1.

**Acceptance**
- For any beast with `cloneOf`, `sellBeast` price ≤ 200 DA and `tradeBeast` is refused.
- Non-clone beasts are unchanged; existing cloned beasts without `cloneOf` are grandfathered (documented in the log).
- `npm run lint` 0; `npm test` green except documented hand-offs.

**Verify:** `npm run lint`, `./node_modules/.bin/tsx --test src/game/beastLabEngine.test.ts`, `npm test`.

**Risk:** players may have bred from clones; breeding is untouched. **Rollback:** remove the cap/refusal; `cloneOf` is inert without readers.

**NARRATIVE hand-off:** `docs/pets-and-beasts.md` (sale/trade section) must state the cap and the refusal; parity row for `200` only if repeated.

---

### S3 · SYSTEMS · P0 · M — The Chancery's Due: Markus's judgement becomes a ledger

**Source:** 04-F1, 04-F2 (and 04-F3 only insofar as its claim is corrected by N1).
**Player-visible effect:** after Markus takes the seat, his favour is a currency: ignoring him costs gold, suspicion and eventually a purge; pleasing him buys quiet.

**Design (sprint-scoped, no new ending, lock preserved)**
- New top-level `markusDispleasure?: number` (0–100, default 0). Top-level on purpose: the exhaustive normalizer forces a repair path; do **not** nest it in `markusAttention` (that normalizer is hand-built and drops unknown fields, `saveSystem.ts:1057`).
- Rent: after takeover (`markusAttention.takenOver || markusTakeover`), `+3` per cycle.
- Judgement: on mission resolution, use the existing `assessment.markusApproval` (`missionPlannerEngine.ts:269`) — `approve −6`, `disapprove +8`, `neutral +2`, clamped 0–100. This wires the verdict that currently dies at `missionPlannerEngine.ts:400-445`.
- At `>= 60`: levy `40 DA` (floored at 0), `+5` imperial suspicion, set displeasure to `40`, set `markusBriefing` naming the levy.
- At `>= 100`: remove the lowest-loyalty `autonomousAgents` entry if one exists (else `−5 dominance`), `+10` suspicion, `−5 dominance`, set displeasure to `60`, set `markusBriefing` naming the purge. **No ending, no new terminal state.**
- Clamp to `0..100` **before** thresholds; fire **at most one ledger event per cycle** (purge takes precedence over levy).
- Do not touch `endCompanionship`, `chooseCompanion`, or the discontent cap at 99.

**Files / functions**
- `src/game/types.ts` — `markusDispleasure?: number`.
- `src/game/saveSystem.ts` — normalizer `clamp(finiteNumber(value,0),0,100)`.
- `src/game/markusTutorEngine.ts` (or a new `src/game/markusLedger.ts` if that keeps the tutor engine clean) — `stepMarkusLedger(campaign)` pure helper.
- `src/game/strategyEngine.ts` — call the helper from `advanceGlobalCycle` (`:3654`, pipeline at `:3739`); keep the in-flight aether stages intact.
- `src/game/missionPlannerEngine.ts:400-446` — apply the verdict deltas beside `imperatorApproval`.
- Tests: `src/game/markusTutorEngine.test.ts` (or new `markusLedger.test.ts`) + `missionPlannerEngine.test.ts` + `saveSystem.test.ts` repair case.

**Steps**
1. Add the field + normalizer; lint.
2. Implement `stepMarkusLedger` (rent, thresholds, briefings) as a pure function; unit-test it without the cycle harness.
3. Wire it into the cycle pipeline; replay a takeover fixture through 25 cycles and assert the levy fires deterministically and the campaign still runs.
4. Route `markusApproval` into the helper's input via the mission reward path; test approve/disapprove deltas.
5. Add the save-repair test for a missing/out-of-range field.

**Acceptance**
- With takeover: displeasure rises `+3/cycle`; a levy at 60 moves exactly `−40 DA / +5 suspicion / →40`; at 100 it removes an agent **or** applies the documented fallback and no ending is set.
- Without takeover: displeasure is untouched.
- `companion_exile` remains unreachable after takeover (the pinned regression test stays green).
- `markusApproval` now changes at least one persisted number.
- Old saves load with displeasure 0.

**Verify:** `npm run lint`, `npm test`, `./node_modules/.bin/tsx --test src/game/redTeamOverhaul.test.ts`.

**Risk:** the cycle is one composed expression; a throw loses the cycle. Implement the helper defensively (finite guards) and place the call outside the composed inner expression. **Rollback:** remove the call; the field is inert and save-safe.

**NARRATIVE hand-off:** a Markus standing section in the guides (rent, levy at 60, purge at 100, what lowers it); parity rows for `40 DA`, `+5`, `60`, `100` if repeated. U3 displays the standing qualitatively.

---

### U1 · UI · P0 · S/M — The shell speaks in-world and tells the truth about the court

**Source:** 05-N1 + 03-F2 (merged), 05-N2, 05-N4 (UI part), S1's button state.
**Player-visible effect:** the first screen says this is dystopian satire, in both registers; provider names vanish from the fiction; the Council refuses a second audience with a reason.

**Files**
- `src/components/TitleScreen.tsx:50-53` — replace the descriptive tagline with: an in-world epigraph (Chancery voice) **and** one plain-language line, e.g. *"A work of dystopian satire — the Imperium is the warning, not the ideal."* Footer (`:106-110`) adds `A WORK OF DYSTOPIAN SATIRE`.
- `index.html:7,9,10` — **explicit scope exception:** meta/og/twitter description gains "A dystopian-satire strategy RPG…". No other root/config file may change.
- `src/components/CodexView.tsx:894` — replace *"let Gemini & the Council of Judges draft…"* with in-world copy (*"Petition the Architect above; the Council of Judges will draft a decree for your assent."*).
- `src/components/CouncilView.tsx:236` and `src/components/PolityView.tsx:694,701,726` — provider-name error strings become in-world failure lines with the provider hint as a second, System-Voice clause (e.g. *"The second oracle is silent. (Provider: …)"*).
- `src/components/CouncilView.tsx:783,808` — `Dinarii` → `Denarii`.
- `src/components/CouncilView.tsx` audience request button — disable when `campaign.lastAudienceCycle === campaign.cycle` with a visible in-world reason; keep existing `disabled` conditions.
- Provider names remain legitimate **only** in `EnvoyDrawer`'s Settings → Secrets panel.

**Steps**
1. Title screen: epigraph + caveat + footer; verify both registers read on one screen.
2. Meta description(s) in `index.html`.
3. Copy swaps in CodexView, CouncilView, PolityView; no test ids or button labels that E2E may rely on.
4. Audience-spent disabled state + reason text; guard for `undefined` on old saves.
5. Check `grep -n "Gemini" src/components` returns only the Settings panel.

**Acceptance**
- Two registers visible on the title screen; meta description contains "dystopian-satire".
- No vendor product name in player-facing copy outside `EnvoyDrawer` settings.
- A spent audience shows a disabled request control with a reason, not a silent no-op.
- No engine or `CampaignState` edits; global shortcuts unaffected; lint/test/build green.

**Verify:** `npm run lint`, `npm test`, `npm run build`, `grep -rn "Gemini" src/components`.

**Risk:** E2E may assert exact copy; keep button labels/testids stable and report any E2E string dependency rather than editing `tests/e2e` (out of scope). **Rollback:** copy-only; revert strings.

**NARRATIVE hand-off:** none required for the shell; N2 aligns the guides' currency spelling.

---

### U2 · UI · P0 · M — Rite of Consequence for irreversible acts

**Source:** 03-F1.
**Player-visible effect:** killing, selling, terminating, purging or dosing a household member requires a deliberate second step that states who leaves and what the Lex takes.

**Files**
- New `src/components/RiteOfConsequence.tsx` — overlay with `{ title, clause, consequenceLines: string[], confirmLabel, cancelLabel, onConfirm, onCancel }`; two-step (open → armed confirm, ≥400 ms), Esc/backdrop cancels, keyboard focus trapped, no new dependencies. `PunishmentCeremony.tsx` is the visual precedent but has narrow props (`offenderName/clause/mode/onDismiss`) — extend it or build beside it; do not fork its styling.
- `src/components/PolityView.tsx` — gate: Kill slave (`:3794`), Sell heir (`:1489`), Sell spouse (`:1498`), Terminate heir (`:3915`), Purge Unfit Lineage (`:3921`).
- `src/components/HouseholdHubPanel.tsx:140-146` — Dose spouse / heir / slave.

**Exact deltas without engine changes.** Every destructive action is already a pure exported engine function that returns the next `CampaignState`: `killSlave` (`slaveEconomyEngine.ts:100`), `sellFamilyMember` (`familySale.ts:21`, already used at `App.tsx:1704`), `terminateUnfitHeir` / `terminateUnfitLineage` (`eugenicsEngine.ts:81`, `:160`), `consumeSubstance` (`viceEngine.ts:347`). **Preview by simulation:** deep-clone `campaign` (or shallow-copy the fields the action touches), call the same function with the same arguments, diff the result, render the exact deltas and who leaves, then discard the simulated state. None of these functions use `Math.random` (verified: zero matches in the four modules), so the preview is the real outcome. Do not duplicate any formula in UI.

**Steps**
1. Build the component (armed confirm, no first-click execution, accessible labels).
2. Wrap each destructive handler; the confirm runs exactly the previous callback with the same argument.
3. Consequence lines: simulate the pure engine action on a copy and diff — roster change, Denarii, dominance, ethical/tyranny/affection, and any debt; label each line in-world. **Never re-derive an engine formula in UI** (recon RW3).
4. Verify cancel changes nothing; verify keyboard-only path.

**Acceptance**
- First activation of every listed control opens the rite and mutates nothing.
- Confirm executes once and only once; cancel/Esc changes no state.
- Consequence text names the person and shows the **exact deltas** produced by simulating the real engine action on a copy; no invented numbers or duplicated constants.
- No engine edits; lint/test/build green; the global shortcuts still work.

**Verify:** `npm run lint`, `npm test`, `npm run build`.

**Risk:** `PolityView` is 5,078 lines; use minimal local state per row, not a shared rewrite. **Rollback:** unwrap handlers; the component is inert if unreferenced.

**NARRATIVE hand-off:** one line in `docs/family-relationships.md` and `docs/servitude-and-the-slaver.md` that destructive acts are confirmed by a rite, if the guide describes the act.

---

### U3 · UI · P1 · S/M — The cycle ledger: pre-flight warning and after-action digest

**Source:** 03-F11, 03-F6 (qualitative), S3's standing readout.
**Player-visible effect:** advancing a cycle stops being blind: a short in-world warning before, and a Chancery ledger of what actually changed after — with suspicion described, never numbered.

**Files**
- `src/App.tsx:571-578` `advanceCycle` — capture `const before = campaign`, compute `next`, derive a digest by diffing a fixed list: `dinarii`, `imperialTreasury`, `amsTreasury`, `energyStockpile`, `dominance`, `oppositionPower`, `imperialSuspicion` (qualitative only), `faithLevel`; plus `markusDispleasure` as a tier word. Store in new state (derived, not persisted).
- New `src/components/CycleLedgerDigest.tsx` — dismissible overlay; max 8 rows; only changed values; Esc/close; no new deps. Rendered from `App.tsx`.
- Pre-flight: before applying, show a one-line warning when `tyranny >= 25` ("the court's eye will narrow") or a debt is due (existing check) — inside the same overlay or a small pre-step.
- `src/components/PolityView.tsx:1119-1126` — no new button; the existing Advance Cycle control triggers the same flow.

**Steps**
1. Extract a pure `diffCycle(before, after)` helper in the component file; unit-test it if a colocated test is possible, else keep it trivially pure.
2. Render only non-zero deltas; classify suspicion qualitatively (<25 quiet, 25–59 watchful, ≥60 hostile).
3. Show `markusDispleasure` as `quiet / noted / due / purging` words, never the raw value (captain decision 9/11).
4. Ensure the digest does not fire for non-cycle state changes.

**Acceptance**
- Every Advance Cycle shows the digest; no other action does.
- Only changed values appear; no exact suspicion number; Markus standing is textual.
- Digest is dismissible and does not block the next action; no engine change; lint/test/build green.

**Verify:** `npm run lint`, `npm test`, `npm run build`.

**Risk:** `advanceGlobalCycle` may mutate in place (it does); copy `before` by reference only if comparisons are made before assignment — capture primitive values **before** calling it. **Rollback:** remove the overlay; no state persisted.

**NARRATIVE hand-off:** if the digest introduces new player-facing terms (e.g. "the Chancery's due"), the Codex defines them in N1's standing paragraph.

---

### N1 · NARRATIVE · P0 · M — The Codex tells the truth about its institutions and its mechanics

**Source:** H1 (canon/vocab), H2 (label), H3 (annexation gloss), 04-F3 (false dispositions claim), RT-8, 05-N4 (guides), plus every accepted item's hand-off.
**Player-visible effect:** a player who reads the Codex learns the real ladder, the real Curia, what is doctrine-only, and the rules that actually bind them.

**Files**
- `docs/lore-doctrine-and-culture.md` — Vol. II: one **Cursus Honorum** definition ("the ladder of offices"; it is named in the UI at three anchors and undefined today), state that the doctrinal offices replaced the abolished magistracies (no consul/praetor/censor/tribune by design), that the **Curia** is the single body and "Senate docket" is its barbarian-era name, and that the surviving "civic assemblies" formula (`polityEngine.ts:283`) is a relic of the abolished *comitia* — an in-world euphemism, not a live right. Mark **§2.7 Votum Suspensivum** and **§2.8 Interdictum Temporale** as *doctrine-only, not enforced in this campaign*. Add the annexation gloss for *Ultima ratio regum*, *chirotheca rubra*, *Ars Spirituum Discernendi*.
- `docs/feature-overview-good-and-evil.md:28` — narrow "NPC dispositions (refusals, courtship matches, mission volunteers)" to what ships; verify the consumer before writing (the audit found only a briefing line).
- `docs/gameplay-complete-guide.md` — audience cadence (S1), beast resale cap (S2), Markus standing (S3); meter legend for suspicion if touched.
- `docs/pets-and-beasts.md` — clone resale/trade cap.
- `docs/family-relationships.md` / `docs/servitude-and-the-slaver.md` — one line for U2 if the act is described.
- `DOCUMENTATION.md` — completeness/directory rows for every changed guide.
- `src/game/docParityRegistry.ts` + `docParityRegistry.test.ts` — rows for cloned-beast resale cap `200 DA` and Markus displeasure thresholds `60 / 100` (and `40 DA / +5` if repeated); follow the existing registry pattern.

**Steps**
1. Write the institution paragraph first (definition + abolition + Curia + doctrine-only labels + annexation).
2. Correct the dispositions sentence.
3. Apply all hand-offs from S1/S2/S3/U1/U2/U3 and list them in the log.
4. Add parity rows and their test expectations.
5. Update `DOCUMENTATION.md`; run the docs suites.

**Acceptance**
- Every accepted item's hand-off appears in a served guide; no claim contradicts the implementing code.
- `cursus honorum` is defined once; no guide renames the ladder.
- §2.7/§2.8 are labelled doctrine-only.
- `npm test` green, including `docs.test.ts` and `docParityRegistry.test.ts`; `DOCUMENTATION.md` rows updated.

**Verify:** `npm run lint`, `npm test`, `./node_modules/.bin/tsx --test src/game/docs.test.ts src/game/docParityRegistry.test.ts`.

**Risk:** docs tests pin tuples and source literals — add rows rather than reflowing pinned tables; one canonical owner per mechanic. **Rollback:** docs-only.

**NARRATIVE hand-off:** this *is* the hand-off surface.

---

### N2 · NARRATIVE · P1 · S — The guides speak in the archive's voice, not the harness's

**Source:** 05-N6, 05-N4 (guides), RW7 (glossary note).
**Player-visible effect:** the Codex reads as a chancery, with engineering truth quarantined in marginalia — not as a changelog.

**Files**
- `docs/gameplay-complete-guide.md:60`, `:111` — move implementation detail (`deriveProgressionStage`, DOM gating, click-paths) into `> *Marginalia (mechanical):*` blockquotes; body prose in Chancery voice.
- `docs/artwork-gallery.md:7` — replace "Click any plate…" with in-world instruction.
- `docs/*.md` — Denarii/DA policy (N4): first mention *Denarius Atlantis (DA)*, then DA; never *Dinarii* in guides; fix plural spellings.
- Optional glossary line distinguishing "theater" (UI tab) from "theater" (nation); one sentence, no new doc.

**Steps**
1. Grep for "Click", "Tick", "Ops", "DOM", `deriveProgress`, "Dinarii" in guides.
2. Convert to Marginalia blocks; keep all information.
3. Verify no factual claim changed without reading the code.
4. Run docs tests.

**Acceptance**
- No body-prose imperative click-path in the edited sections; every identifier survives in a Marginalia block.
- Currency spelling policy applied; lint/test green.

**Verify:** `npm run lint`, `npm test`.

**Risk:** pinned tuples live in tables — do not reflow them. **Rollback:** docs-only.

**NARRATIVE hand-off:** none (this is the voice surface).

---

## 4. Work orders

### 4.1 SYSTEMS (dev-engine) — run in this order, one item at a time

- [ ] **S1** audience cadence: field + normalizer + guard + test → hand off button state to U1, guide text to N1.
- [ ] **S2** beast provenance: `cloneOf` + sell cap + trade refusal + tests → hand off cap text to N1.
- [ ] **S3** Markus ledger: field + normalizer + `stepMarkusLedger` + cycle hook + `markusApproval` wiring + tests → hand off standing text to N1 and display to U3.

Rules: only `src/game/**` + `server.ts`; never `docParityRegistry*` / `docs.test.ts` / `docs/` / `src/components/` / `src/App.tsx`. Preserve the aether work. Report any doc-parity failure with the exact tuple instead of editing it. No commits/resets.

### 4.2 UI (dev-ui) — run in this order; the same member owns all three, so no file races

- [ ] **U1** shell voice: title epigraph + caveat, `index.html` meta (only exception), vendor-name swaps, Denarii, audience-spent disabled state (reads `lastAudienceCycle` from S1).
- [ ] **U3** cycle ledger: pre-flight warning + digest + Markus standing (reads `markusDispleasure` from S3); never show an exact suspicion number.
- [ ] **U2** rite of consequence: one new component, wrapped handlers, no engine edits.

Rules: only `src/components/**`, `src/App.tsx`, and `index.html` meta. Do not edit `tests/e2e`; if E2E asserts old copy, report it. No engine/state-schema edits; if a value is missing, defer with a precise request.

### 4.3 NARRATIVE (dev-engine after S1–S3 and U1–U3) — truth first, voice second

- [ ] **N1** institution paragraph + doctrine-only labels + dispositions correction + **every hand-off** (S1, S2, S3, U1, U2, U3) + parity rows + `DOCUMENTATION.md`.
- [ ] **N2** marginalia register + currency policy + artwork-gallery instruction.

Rules: only `docs/*.md`, `DOCUMENTATION.md`, `docParityRegistry.ts`, `docParityRegistry.test.ts`, `docs.test.ts`. Never edit reports or peer logs. If `docs.test.ts` fails because a source literal moved, update the pinned expectation with the exact new tuple and record it.

### 4.4 Verification protocol (QA)

1. `npm run lint` → 0.
2. `npm test` → full pass; only allowed exceptions are documented parity hand-offs that NARRATIVE then closes.
3. `npm run build` → success.
4. `node tests/e2e/run-e2e.mjs --tier=1 --swiftshader` → attempt; report honestly if the environment blocks Chrome.
5. Re-run `git status --porcelain` and confirm: only in-scope files; the pre-existing aether set intact; no commits (`git log -1` unchanged); no scratch files.

---

## 5. Deferral ledger

| Item | Verdict | Unblocked by |
| :--- | :--- | :--- |
| RT-3 race seed + one race/cycle | ACCEPT-LATER | Captain decision on chance vs knowledge; add `RaceEvent.seed`. |
| RT-4 loopback + LLM rate limit | ACCEPT-LATER | Confirm whether LAN play is intended. **Do before exposing the port.** |
| RT-5/RT-6 save/alignment clamps | ACCEPT-LATER | One clamp pass + import tests. |
| RT-7 untested exports | ACCEPT-LATER | Add the 8 direct tests named in the audit. |
| 04-F4 favors at the ballot | ACCEPT-LATER | Decision already locked (one favor, spent, one voter); needs a parity row. |
| 04-F7 atrocity reprisal deposits | ACCEPT-LATER | Cheap wiring after S3's ledger shape exists. |
| O2 census | ACCEPT-LATER | Headline next sprint; needs `censusEngine.ts` + save repair + class hooks. |
| O6 damnatio memoriae | ACCEPT-LATER | Reuses deeds/chronicle/Witness Chain; next sprint. |
| O1 annona | ACCEPT-LATER | Crowd decay + opposition contribution. |
| H4 / 05-N9 Latin polish | ACCEPT-LATER | One coordinated engine-display + docs change. |
| 05-N8 satire stance in prompts | ACCEPT-LATER | Shared `SATIRE_STANCE` constant; `server.ts` capacity. |
| 03-F3 arena lethal-cost note | ACCEPT-LATER | Decision locked (exact deltas, in-world note). |
| 03-F5/F7/F8/F9/F10/F12 | DEFER | Each is a UI/system pass of its own. |
| 04-F5 uncertainty, 04-F6 revolt, 04-F8 suspicion slope, 04-F9 faction agency | DEFER | Captain decisions 3/4; each needs new state + determinism story. |
| O3/O4/O5/O7, H4, N3/N5/N7/N10/N11/N12 | DEFER | Capacity and/or owner decisions. |

**Next-sprint top five, ordered by leverage**

1. **RT-4** loopback bind + per-IP token bucket + loopback-only `/api/llm-config` (protects the operator's keys; S).
2. **O2 census** — the status-vs-honesty decision the game's thesis has been missing (M).
3. **RT-3 race seed** + one race per cycle (removes the last known money printer; M).
4. **O6 damnatio memoriae** — the archive becomes a weapon; reuses existing systems (S–M).
5. **O1 annona** — the crowd becomes a constituency; the arena becomes a budget (M).

Carry-over already decided: **04-F4** (favors at the ballot) ships as a small add-on next sprint because the captain has locked its rule.

**Captain decisions carried into deferred items (do not relitigate):**

- **04-F4** — one purchased favor, spent, may swing the Ethics veto for one voter; needs a doc + parity row. Ships next sprint.
- **03-F3** — arena lethal cards show the exact deltas inside an expandable in-world note. Ships next sprint.
- **03-F9** — the demo/tour restores the pre-tour snapshot by default; "keep" is an explicit choice. Ships with the tour rework.
- **03-F12** — no respec; permanence is the satire, preview-before-commit only.

---

## 6. Non-goals and guardrails

- **No new npm dependencies. No unrelated refactors. No commits, resets or stashes.** The tree holds someone else's aether work; it stays.
- **No save-breaking change.** Every new field is optional, defaulted in the exhaustive normalizer, and covered by a repair test. New fields are top-level unless a nested normalizer is explicitly extended.
- **Docs are gameplay.** One canonical owner per mechanic; no duplicated formulas; every volatile repeated value gets a parity row; `DOCUMENTATION.md` completeness rows follow every guide change.
- **Satire preserved.** The Imperium is the warning, not the ideal; no real-world harm instructions; satire framing lands in the shell, not as repeated disclaimers inside `docs/` (`docs.test.ts:111`).
- **The Markus lock stays.** S3 adds a price, never restores `companion_exile` or unlocks the companion seat.
- **Legibility over dread.** Every accepted consequence is visible before or at the moment of choice; no mechanic is made crueller to add difficulty.
- **One judge, one ledger.** `markusApproval` feeds the displeasure ledger; no parallel judgement system is introduced.

---

*Accepted: 8 items (3 SYSTEMS, 3 UI, 2 NARRATIVE). The implementers work from this file alone; line numbers are current-tree and must be re-read before editing. If an anchor disagrees with the code, the code wins and the item is corrected in the log — not silently re-scoped.*
