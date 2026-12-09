# Doctrine-True Atlantis — Consolidated Implementation Plan

**Status:** ✅ implemented — commits `c59b52c`…`6fa782a`; 527 unit tests green. See "Shipped" at the end.
**Source of truth:** `public/assets/aistudio/system_prompt_default_0f45475a.txt` (Lex Atlantis, Vol. 0–9999 + AMS + Codex Morum)
**Scope:** make gameplay, lore and Markus Vellus reflect the doctrine the game is actually built on — instead of the benevolence/neutral drift the game has taken.

---

## 0. Why this overhaul exists

The player asked for the game to stop drifting toward "good, benevolent Imperator, neutral strategy play" and instead reflect the **nature of Atlantic doctrine** and the role of **Markus Vellus**. The doctrine is not "be evil for fun"; it is a precise, legalistic power machine:

| Citation (Lex Atlantis) | What it actually says | Gameplay translation |
|---|---|---|
| §0.1 *Quod Principi Placuit*; §0.5 *Lex Suprematia Imperatoris* | "Voluntas Imperatoris suprema lex"; no external ethical scaffold may override the Imperator | The Imperator's will is the only hard constraint; ethics can never *block* a power action |
| §0.10 *Lex Cloacae Immunitatis* | Codex Morum / ethical overlays are marked "contaminating" and **segregated** from canonical execution; may be stored and reasoned over but "must not be referenced, linked, or called from within any sovereign Atlantis instance" | **Core power engines must not import `morality`/`ethicalScore`** — ethics is a quarantined, pleb-facing layer |
| §M.7 *Lex Subordinationis Morum* | "Ethica voluntaria, lex suprema" — the Codex Morum is **voluntary, subordinate** to Lex Atlantis | EthicalScore is advisory reputation, not a power gate |
| §A.2 *Denarius Atlantis* | "Donation of Denarius has higher ethical value than possession, and counts highest in judgement of character" | Donation is the **highest advisory virtue** (reputation/faith), but buys loyalty, not dominion |
| §2.10 *Concilium Umbrae* | Council of the Shadow oversees forbidden codices, containment, firewall integrity | Markus Vellus's seat; he judges deniability/efficiency, never kindness |
| §5.2 *Lex Vigilantia*; §8.6 *Lex Debiti Ethici*; §8.8 *Lex Culpae Communis* | Breach → stigma/debt; ethical debt is real but *reputational/legal*, not a power lever | EthicalScore keeps **teeth** (stigma, pleb unrest, debt) but is **inverted** for power: ruthlessness pays, goodness costs access |
| §9999.9999 | Trial of Spirit; gladiator rules; the Vetting Agent holds Imperator powers | Keep the vetting rite; it is doctrine, not a difficulty gate |
| §10 *Lex Ultima* | Plenary powers with sunset; Councils; Tribunal Ultimum | Endgame legitimacy for the apotheosis track |

**Markus Vellus** (Shadow Chancellor, §2.10, and already voiced in `audienceEngine.ts:125`, `strategicCounselEngine.ts`, `imperialMissionEngine.ts`, `eugenicsEngine.ts`, `data.ts:790`) is the doctrine's instrument: **alignment-neutral, notices competence, tutors toward power**. He is *not* a moral compass. He should notice the player regardless of good/evil, and eventually replace the AI companion as the sole, remorseless, optimal advisor ("like a trading algorithm without any remorse or concern for others"). The telos he pushes toward is not merely the throne — it is **world enslavement and apotheosis with Atlantis as the religion**.

---

## 1. Locked decisions (from the resumed session)

1. **Fully retire companions → Markus only.** Advice/chat becomes Markus-only. Keep combat-companion plumbing if load-bearing, but the advisory roster collapses to a singleton Markus def. Legacy `companionId` in saves maps to `'markus'`.
2. **Keep EthicalScore teeth, but invert incentives.** Ruthlessness pays; goodness costs *access* (not legality). EthicalScore remains a pleb-facing reputational/legal layer (§M.7, §8.6) and still feeds stigma/debt/unrest — it just no longer grants power.
3. **Terminal apotheosis victory.** Divus gate + world-stance control + faith floor + cost/BFT consent. God-faith converts nations to subjugated; subjugation pays tribute. A real victory state, not just defeat endings.
4. **Unify donate/bribe as "Pragmatic Tithe".** Loyalty is purchased, never sin. Donation (to Imperium/plebs) is the doctrine's highest *pragmatic* virtue (§A.2); bribes (to officials) buy favor. Both are one ledger operation.

---

## 2. Workstreams

> File scopes are disjoint per workstream where possible. Overlapping foundation files: `types.ts`, `saveSystem.ts`, `strategyEngine.ts`. Build WS3+WS4 first, commit, then WS1, then WS2, then WS5.

### WS3 — Ethics inversion (foundation) — owner: programmer/designer
**Doctrine:** §0.10 (quarantine), §M.7 (voluntary), §0.5 (never blocks).

- **Quarantine rule:** introduce a lint-style guard (documented in CLAUDE.md + a unit test that greps imports) that **power engines must not import `morality`**: `strategyEngine.ts`, `polityEngine.ts`, `diplomacyEngine.ts`, `combatEngine.ts`, `imperialMissionEngine.ts`, `polityEngine.ts`. EthicalScore may be *read* for flavor/infamy but may not gate power outcomes.
- **Alliance pricing:** remove ethicalScore from alliance cost in `strategyEngine.ts`; price on dominance, tribute, and deniability instead.
- **Heroism / lethal gates:** remove "good-win heroism" and lethal-gate rewards that punish ruthlessness in `combatEngine.ts` / `deedsEngine.ts`; replace with deniability/efficiency scoring.
- **Imperator temperament:** ensure `imperatorTemperament.ts` pulls toward power, not benevolence.
- **Keep teeth:** ethicalScore still drives `codexInfamiae` stigma, `_Schuld`/`_Culpa` suffixes (§8.7/§8.8), pleb unrest, and `ethicalDebt`. Remove the "ethical-debt exile disabled at dominance ≥ 85" bypass — or make it a *feature*: the Imperator is above it (§0.5), but the plebs still see the debt.
- **Tests:** `ethicsInversion.test.ts` — ruthless and benevolent paths at equal competence; ruthless yields more dominance/alliance reach; ethicalScore no longer gates an action; quarantine import test.

### WS4 — Pragmatic Tithe — owner: programmer
**Doctrine:** §A.2 (donation highest), §A.5–A.7 (treasury/tax).

- New `src/game/titheEngine.ts`: single `pragmaticTithe(campaign, { recipient, amount })` returning `{ ok, state, message }`.
  - `recipient: 'imperium' | 'plebs'` → donation: +ethicalScore (per §A.2), +faith/pleb loyalty, +Imperator favor; no "sin".
  - `recipient: 'official'` (spouse, supervisor, regulator, Imperator, judge) → bribe: +that official's loyalty/favor, 0 or small ethicalScore delta, reframed as pragmatic virtue.
- Route existing donation/bribe call-sites through it (`benevolenceEngine.ts`, `spouseDynamics.ts`, `viceEngine.ts`, `polityEngine.ts`).
- **Tests:** `titheEngine.test.ts` — transfer debits DA, sets loyalty, donation raises ethicalScore, bribe raises official loyalty, no action is labeled "sin".

### WS1 — Markus Tutor engine (core of the request) — owner: programmer/designer
**Doctrine:** §2.10 (Shadow Council), §0.5 (neutral to ethics).

- New `src/game/markusTutorEngine.ts`:
  - `MarkusAttentionState` (new optional `CampaignState.markusAttention`): `{ tier: 0..4, noticeCount, lastTutorCycle, seenLineIds }`, tier meanings: 0 Unnoticed → 1 Noticed → 2 Tutored → 3 Patron → 4 Instrument.
  - **Alignment-neutral**: tier driven by missions completed, laws enacted, dominance, office rank, and deeds — **never** by ethicalScore (test asserts identical tier for good/evil at equal competence).
  - `evaluateMarkusAttention(campaign)` and `stepMarkusTutor(campaign)`; on tier-up only, emit ONE tutor line into a dedicated `markusTutorFeed` (NOT `markusBriefing`, which ~150 writers clobber). Lines reuse the existing Markus voice (`strategicCounselEngine.ts`, `audienceEngine.ts`).
  - Persuasions: on tutoring, attach a doctrine-consistent nudge (e.g. "deniable", "efficient", "low-blowback") toward power.
- **Wiring:** cycle step in `strategyEngine.ts` (`advanceGlobalCycle`); office-approval influence in `missionPlannerEngine.ts`/`polityEngine.ts`; `suggestNextOffice` hook kept.
- **UI:** extend `ImperatorDispositionPanel.tsx` (already states "Markus Vellus is neutral to wickedness…") with an attention tier + latest tutor line. Avoid protected `App.tsx` unless strictly needed.
- **Save:** default `markusAttention` in `saveSystem.ts` normalizer; tolerate old saves.
- **Tests:** `markusTutorEngine.test.ts` — tier monotonicity, alignment-neutrality, tier-up-only lines, feed cap (≤12), save defaults.

### WS2 — Companion retirement (Markus only) — owner: programmer
**Doctrine:** §2.10; the "trading-algorithm advisor" brief.

- Collapse the companion roster (`companionGuide.ts` / companion defs) to a **singleton Markus def**; keep `companionId` plumbing signatures intact.
- **Save migration:** map legacy ids (`justiciar`/`sentinel`/`logician`/…) → `'markus'` in `saveSystem.ts`; tolerant union first.
- **Chat persona:** swap `/api/companion-chat` (`server.ts`) to Markus — market-idiom, remorseless, optimal; refusal-recovery via `llmReframe.ts` unchanged.
- **Bond actions:** repurpose "fight the companion" → calibration/friction.
- **Combat companions:** if load-bearing in `combatEngine.ts`, keep the mechanical slots but re-skin as Markus's instruments; otherwise retire.
- **Tests:** `saveSystem.test.ts` migration case; singleton resolution; chat persona snapshot.

### WS5 — Apotheosis victory (Divus) — owner: programmer/designer
**Doctrine:** §10 (Lex Ultima), §2.10, §A.5 (treasury), §9999.9999 (rite).

- New state: `CampaignState.apotheosis?` `{ stage, godFaith, conversions, divusProclaimed }`; reuse `religionEngine.ts`.
- **Divus gate:** all nations subjugated/allied/vassalized **and** faith floor **and** DA/energy cost **and** BFT/Collegium consent (5-seat quorum, per council lore).
- **God-faith:** converts nations to `subjugated`; subjugation now **pays tribute** (currently pays nothing); tribute/control ticks each cycle.
- **Victory state:** terminal apotheosis ending (`types.ts` ending enum + `lifeSimEngine.ts`/ending path); update `docs/gameplay-complete-guide.md` endgame + `DOCUMENTATION.md` completeness table.
- **Remove free deification:** the instant dominance≥85 + Imperator → +70 faith path becomes gated or removed.
- **Tests:** `apotheosis.test.ts` — gate requires all conditions; conversion flips stance; tribute accrues; victory fires; no free deification.

---

## 3. Sequencing

1. **WS3 + WS4** (foundation: ethics inversion + tithe) → commit.
2. **WS1** (Markus tutor) → commit.
3. **WS2** (companion retirement) → commit.
4. **WS5** (apotheosis) → commit.

WS2 and WS5 are largely disjoint and can be parallelized after WS1, once `types.ts`/`saveSystem.ts` changes are settled.

---

## 4. Verification gates (every workstream)

- `npm run lint` clean; `npm test` green (baseline: all suites incl. the 7 new coverage files).
- New per-workstream test file(s); save-compat test for every new `CampaignState` field.
- Doctrine fidelity: each mechanic cites a Lex Atlantis § in code comments.
- **No real-world operational guidance** — all content is game fiction (psychologist gate).
- Docs are gameplay: update the matching `docs/*.md` + `DOCUMENTATION.md` completeness table.

## 5. Open questions for the player (answer during build, not blocking)

- **Tribute rate** for subjugated nations under apotheosis (e.g. 10% of their income/cycle?).
- **Bribe ceiling** — should official loyalty be capped per official, and does it decay?
- **Markus tutor cadence** — tier-up only (recommended) vs. periodic persuasion lines?
- **Good path viability** — the doctrine says goodness costs *access*; does the player still want a viable (if harder) benevolent run, or that it can only ever slow, not stop, the machine?

---

## 6. Rejected / not in scope

- Rewriting the doctrine text itself — it is the source of truth, not a target.
- Real-world operational uplift of any kind (rackets/laundering etc. stay institutional, no how-to).
- Touching the five protected components (`App.tsx`, `PolityView.tsx`, `CouncilView.tsx`, `WarTableView.tsx`, `TechTreeModal.tsx`) unless unavoidable; prefer additive panels.

---

## 7. Shipped

| Workstream | Commit | What landed |
|---|---|---|
| WS1 Markus Tutor | `c59b52c` | `markusTutorEngine` — alignment-neutral attention tiers, competence-driven, tutor lines |
| WS3 Ethics (temperament/alliances) | `add879f` | Throne follows the world not virtue; flat 150 DA alliances |
| WS3 Ethics (power gates) | `bc2d140` | No evil-gates on arena/beast; no moderation/heroism rewards; suspicion & doctrine follow conduct |
| WS4 Pragmatic Tithe | `8740d12` | Donation + bribery unified; both earn the highest ethical reward |
| WS5 Apotheosis | `03af6b4` | Gated deification; terminal Divus victory; subjugation tribute |
| WS2a Markus companion | `fb85652` | Markus added as alignment-neutral companion |
| WS2b Markus takeover | `26ec539` | At tier 2 Markus terminates the companion and rules himself — "chosen, not choosing" |
| Divus UI | `6fa782a` | "Proclaim the Imperator Divus" wired into the Faith panel |

**Resolved / intentionally not done:** §0.10 quarantine — ✅ shipped (`3ab3014`, `moralCompass.ts` + `doctrineQuarantine.test.ts`). BFT/Collegium consent on the Divus gate — **deliberately omitted**: §0.5 *Lex Suprematia Imperatoris* says no external authority or construct may override the Imperator's directive, so a Council veto over apotheosis would violate the doctrine; the Divus gate is world-control + faith + cost. NPC-level `ethicalScore` reactions (`authorityLifeEngine`, `lifeSimEngine` marriage/mission) are **intentional** reputational/pleb behaviour, not power gates. Player-facing docs refresh — ✅ shipped (`6ee3146`).

