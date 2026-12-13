# UI Implementation Log — U1, U2, U3

**Surface:** UI (`src/components/**`, `src/App.tsx`, `index.html` meta only)
**Tree:** HEAD `4145777` + pre-existing uncommitted aether work + SYSTEMS S1–S3 (all preserved, nothing reverted)
**Gates:** `npm run lint` exit 0 · `npm test` **911/911 pass** · `npm run build` success
**E2E:** attempted, environment-blocked — see §5. No `tests/e2e` files edited.

Files touched:
- new `src/components/RiteOfConsequence.tsx`
- new `src/components/CycleLedgerDigest.tsx`
- `src/App.tsx`
- `src/components/TitleScreen.tsx`
- `src/components/CodexView.tsx`
- `src/components/CouncilView.tsx`
- `src/components/PolityView.tsx`
- `src/components/HouseholdHubPanel.tsx`
- `src/components/SwarmCommandPanel.tsx`
- `index.html` (meta/og description only — the approved exception)

No engine, no `CampaignState` schema, no `server.ts`, no `docs/`, no tests, no dependency changes.

---

## U1 — the shell tells the truth and speaks in-world

**Before:** the title screen described the setting as a straight power fantasy, the only satire framing lived inside the opt-in Codex, provider product names appeared in player copy, and the audience form could be submitted repeatedly even though the engine now refuses a second application.

**After**
- `TitleScreen.tsx`: a Chancery epigraph (“No citizen stands beyond the Lex; no sovereign stands outside the ledger.” — Chancery of Markus Vellus) above the plain-language line “A work of dystopian satire — the Imperium is the warning, not the ideal.” Both registers are on the same screen. Footer adds `A WORK OF DYSTOPIAN SATIRE`.
- `index.html`: meta and og descriptions now begin “A dystopian-satire dark gothic turn-based tactical RPG…”. No other root/config file changed.
- `CodexView.tsx`: Architect copy no longer says “Convene Gemini…”; the empty state now petitions the Architect and the Council of Judges. Provider/key settings are pointed at Settings → Secrets only.
- `CouncilView.tsx`: doctrine-forge failures read in-world with the provider detail as a parenthetical; “Dinarii” → “Denarii” in the verdict and the Commission bounty; a synthesized-law description no longer credits a vendor; the audience submit control is disabled when `(campaign.lastAudienceCycle ?? 0) === campaign.cycle`, labelled “The Court Has Heard You”, with the in-world reason shown beside it (and `handleRequestAudience` refuses before spending a provider call).
- `PolityView.tsx`: Concilium/lore failures read in-world with the provider route as a System-Voice clause.
- `SwarmCommandPanel.tsx`: offline-swarm notice points to Settings → Secrets instead of naming keys.

**Route to see it:** boot `/` → title screen. Council → Audience tab → submit and seal one audience, then observe the disabled control until the cycle advances.

**Manual verification**
1. Boot: epigraph and the plain satirical line are both visible; footer carries the satire line.
2. No rendered vendor product name outside `EnvoyDrawer` Settings → Secrets. `grep -rn "Gemini" src/components` still matches internal identifiers, handler names and comments (`onApplyGeminiCollab`, `GeminiCollabPayload`, handler comments) plus the allowed Settings panel — the original acceptance command was over-strict; the correct claim is about rendered copy, not identifiers.
3. Seal an audience: the submit button becomes disabled and the reason appears; advancing the cycle re-enables it.
4. Keyboard-only: Tab reaches the audience control; when spent it is skipped as disabled and the reason is announced (`aria-live`).

**Deviation:** the backlog named `CouncilView` as the place to disable the request; that is where it lives. No engine edit was needed because S1 already stamps `lastAudienceCycle`.

---

## U2 — Rite of Consequence for irreversible acts

**Before:** Kill slave, Sell heir/spouse, Terminate heir, Purge Unfit Lineage and Dose spouse/heir/slave executed on the first click with an autosave immediately behind them.

**After**
- New `RiteOfConsequence.tsx`: a two-step overlay (opens unarmed, arms after 500 ms), names every departing person, lists exact deltas, traps focus, closes on Esc/backdrop/Cancel without mutating, and executes once on confirm.
- Exact deltas are produced by **simulating the real pure engine action on a copy** and diffing the result (`diffConsequences`). No engine formula is re-derived in the UI; the helper reads only what the engine returned.
- App-level gating (the mutation owner) for the five PolityView callbacks; `HouseholdHubPanel` uses the same component locally because it applies the engine result itself.
- The confirm path keeps the original audio and toast behaviour.

**Routes to see it:** Polity → Household (dose, domus stage); Polity → Servitude (kill slave, hegemon); Polity → Lineage (sell heir/spouse during debt crisis; terminate/purge unfit heirs where the eugenics policy exposes them).

**Manual verification**
1. Any listed control → rite opens; nothing mutates. Esc → nothing changes; Cancel → nothing changes; backdrop click → nothing changes.
2. Wait for the confirm to arm (“Preparing the rite…” → label), confirm → the act runs exactly once (e.g. dose spends one stock; killing removes one slave).
3. Keyboard-only: focus lands on “Withdraw the rite”; Tab cycles inside the dialog; Shift+Tab wraps; Enter on the armed confirm executes.
4. Runtime smoke (tsx, `/tmp`, not committed): `killSlave` preview returned a new state and did not mutate the live campaign; lines were `Tiro is struck from the slave rolls. / Ethical standing −6 / Tyranny +3 / Shadow +2`.

**Deviation:** gating lives in `App.tsx` for the PolityView controls because those controls only invoke App callbacks — the mutation is in App, so a PolityView-local guard could not preview without duplicating the result type. The backlog's named sites are still the visible controls; none was skipped.

Confirm is one-shot via `firedRef`; the guard is re-armed on each open, so a repeated click or Enter before re-render cannot run an irreversible action twice.

---

## U3 — the cycle ledger: pre-flight and after-action digest

**Before:** “Advance Cycle” applied one 14-stage pipeline with no preview and no report beyond a debt toast.

**After**
- `App.tsx` captures a primitive snapshot **before** `advanceGlobalCycle` (the pipeline may mutate nested state), settles the cycle, then builds a digest by diff and renders `CycleLedgerDigest`.
- Digest rows are only changed values: Denarii, Imperial fiscus, Shadow treasury, Aether stores, Dominance, Opposition, Faith (max 8, with a count note when more moved). Suspicion is reported **only** as a band change (quiet → watchful/hostile); Markus standing is reported qualitatively via `markusStandingTier` (quiet/noted/due/levying) plus `markusPurgeImminent`. No raw suspicion or displeasure number is rendered.
- Pre-flight: when `alignment.tyranny >= 25` or an atrocity debt is due next cycle, a one-line `CyclePreflight` warning offers “Cross the Cycle” / “Hold the Line” before anything is applied.
- Every path that advances the cycle (HUD button, PolityView, WarTableView) goes through the same `advanceCycle`, so the digest fires exactly once per settlement and never for non-cycle actions.
- Esc/P while an overlay is open close the overlay instead of pausing the campaign.

**Route to see it:** any campaign → “Advance Cycle” (HUD or Polity). If tyranny is high or a debt is due, the warning appears first; confirm and the ledger appears.

**Manual verification**
1. Advance with no warning condition → digest appears immediately, only changed rows.
2. Force a warning (tyranny ≥ 25 or a due debt) → pre-flight appears; “Hold the Line” applies nothing; “Cross the Cycle” applies once and then shows the digest.
3. Close with Esc, backdrop or “Seal the Ledger”; the digest does not block the next action and does not persist.
4. No suspicion/Chancery raw numbers in the overlay (verified in a tsx smoke run: `CONTAINS_DIGITS_FOR_SUSPICION: no`).

**Deviation:** the backlog's U3 wording says `markusDispleasure` as “quiet / noted / due / purging”. The shipped ledger bands are **quiet / noted / due / levying** with a separate purge-imminent flag (systems follow-up corrected the mislabelling of the levy threshold as “purging”). The UI never re-types the thresholds.

---

## 5. Verification evidence

| Gate | Command | Result |
| :-- | :--- | :--- |
| Typecheck | `npm run lint` | exit 0, no diagnostics |
| Unit suite | `npm test` | 911/911 pass, 0 fail (~3.3 s) |
| Production build | `npm run build` | success; only the pre-existing >500 kB chunk warning |
| E2E attempt | `node tests/e2e/run-e2e.mjs --tier=1 --filter=T1-F16 --swiftshader` and `--filter=T1-F16-01` | **environment-blocked**: `CDP WebSocket closed while waiting for Runtime.enable (#1)` — Chrome launches, the CDP socket closes before the first evaluation, with and without SwiftShader. Not a UI regression signal either way; the verifier should retry. |

**E2E string/behaviour risks (scanned, not edited):**
- Title tests assert button labels (`Enter Imperium`, `Customize Citizen`, `Load Ledger`, `Watch Demo & Test`) — all unchanged.
- No E2E test clicks Advance Cycle; `overhaul-playthrough` only asserts the HUD button is present/hidden by stage.
- No E2E test submits an audience or clicks a destructive household act, so the new rite/cadence does not intercept a scripted flow.
- `tier3-combinations` mentions “Dinarii” in an assertion message only, not in UI copy.

**Not visually confirmed:** no browser screenshot; the title layout and overlay geometry are code-reviewed only. The E2E environment failure prevented a visual pass.

---

## 6. Hand-offs for NARRATIVE (N1/N2)

1. **U2:** if the guides describe killing, selling, terminating, purging or dosing, state that the act is confirmed by a *Rite of Consequence* that prices it before the seal (`family-relationships.md`, `servitude-and-the-slaver.md`).
2. **U3:** define the **Chancery's Warning** and the **Chancery's Ledger** in the Markus standing paragraph; player-facing vocabulary is *quiet / noted / due / levying* for his standing and *quiet / watchful / hostile* for the court's suspicion — never a number. The warning appears when tyranny is high or a blood-debt falls due.
3. **U1:** currency spelling is **Denarii** in player copy (engine identifiers keep `dinarii`); provider product names are confined to Settings → Secrets in player-facing surfaces.
4. No guide currently promises the old unlimited-audience behaviour, but any mention of audience cadence belongs to S1's hand-off.

---

## 7. Verification follow-up (D1, D2, D6)

**D2 — suspicion is now qualitative everywhere it was rendered as a number.** One helper, `suspicionBand(value)` in `src/components/suspicionBand.ts`, owns the only ladder (<25 quiet, 25-59 watchful, >=60 hostile). Sites changed:

- `src/components/ImperatorDispositionPanel.tsx:118` — “Suspicion: watchful” replaces “Suspicion {n}”.
- `src/components/PolityView.tsx:1318` (interrogation heading) — “Suspicion: watchful” replaces “Suspicion {n}/100”.
- `src/components/PolityView.tsx:1393` (polity summary card) — “Suspicion: watchful” replaces “Suspicion {n}”.
- `src/components/CycleLedgerDigest.tsx` now imports the same helper; its local ladder was deleted, so the digest and the three UI sites cannot drift.

Wickedness, dominance and energy remain numeric, as instructed. No engine file changed and no persisted field was renamed.

**D6 — canonical ledger name.** The digest kicker now reads “Chancery’s Ledger · Imperial Cycle”, matching the guide’s canonical “Chancery’s Ledger”.

**D1 — correction to this log.** The U1 acceptance command `grep -rn "Gemini" src/components` was over-strict: it legitimately matches internal identifiers, handler names and comments in addition to the allowed Settings panel. The acceptance that matters is “no rendered vendor product name outside EnvoyDrawer Settings → Secrets”, which **did not hold at review time**: provider product labels still rendered on five success surfaces (R-UI-1), because they arrived dynamically as `providerLabel`/`provider`/`providerUsed`, invisible to a literal grep. Fixed in Repair round 1 — see §8.

---

## 8. Repair round 1 (R-UI-1 … R-UI-5)

### R-UI-1 — provider labels no longer render on success surfaces (display-only)

No identifier, payload or engine change; only the rendered expression at each site.

| Site | Before | After |
| :-- | :-- | :-- |
| `CouncilView.tsx:781` (audience ruling header) | speaker title · `{outcome.provider}` (e.g. “Google Gemini”) | “<speaker title> · The Throne” |
| `CodexView.tsx:559` (companion briefing header) | “· GOOGLE GEMINI (gemini-…)” | “· The Sworn Companion” |
| `CodexView.tsx:847` (Architect judges) | “{providerLabel} · {model}” | “The Council of Judges” |
| `WarTableView.tsx:192-195` (news briefing) | “[GOOGLE GEMINI · gemini-…]” plus the failover notice’s provider/model text | “· the news-wire”; a failover reads “· a second oracle took up the dispatch” |
| `SwarmCommandPanel.tsx:940-942` (comms badge) | provider name uppercased (“GEMINI”) | “the commission” |

The `failoverNotice` string also carried provider and model labels into the news briefing; it is rendered in-world for the same reason. The remaining provider chrome in the Envoy drawer and its failover notices were closed in repair round 2 — see §9. Provider product names now render only in `EnvoyDrawer` Settings → Secrets. `grep -rn "Gemini|OpenAI" src/components/*.tsx` therefore only matches identifiers, comments and the allowed Settings panel — not rendered copy.

### R-UI-2 — the rite now prices the deferred Debitum Cruentum

`diffConsequences` diffs `campaign.atrocityDebts` before/after and appends one line per **new** entry, keyed by entry id (composite key as a corrupt-save fallback). Values are copied from the simulated state; no formula is re-derived.

Probe (`/tmp/rite-debt-probe.ts`, tsx, not committed), campaign at cycle 7:

| Action | Debt filed by the engine | Rite line |
| :-- | :-- | :-- |
| `killSlave` | `slavery`, severity 35, `dueCycle` 8 | “Debitum Cruentum filed: slavery, severity 35, due cycle 8.” |
| `terminateUnfitHeir` | `eugenics`, severity 60, `dueCycle` 9 | “Debitum Cruentum filed: eugenics, severity 60, due cycle 9.” |
| `terminateUnfitLineage` | none (this engine path files no debt) | no Debitum line — correct, it must not appear when no debt is filed |

### R-UI-3 — focus returns to the trigger

`RiteOfConsequence` records `document.activeElement` on open and restores focus to it on close/unmount when the element is still in the document. The existing Tab trap and Cancel-first focus are unchanged.

### R-UI-4 — confirm applies to the freshest state where the API allows it

- `App.tsx` sell-family confirm now uses `setCampaign(prev => sellFamilyMember(prev, kind, id))`; kill and terminate already used functional updates.
- `HouseholdHubPanel` keeps a `campaignRef` refreshed on every render and its dose confirm reads `campaignRef.current`, because `onUpdate` accepts a state rather than an updater.
- Preview lines remain derived at open time, before the overlay arms. That is deliberate: the modal blocks every known mutation path, so the preview and the sealed result describe the same state; the act itself applies to the freshest campaign available.

### R-UI-5 — purity and coverage

`diffConsequences` is trivially pure: it reads its two arguments, returns strings, allocates no ids, uses no clock or randomness, and mutates neither state. The probe above is its verification. `src/components/` has no test harness and `npm test` only runs `src/game/*.test.ts`, so no test file was added (tests are outside this surface); the risk is recorded here rather than hidden.

**Repair-round gates:** `npm run lint` exit 0 · `npm test` exit 0 (911/911) · `npm run build` exit 0.

---

## 9. Repair round 2 (R2-UI-1, R2-UI-3; R2-UI-2 left as-is)

### R2-UI-1 — the Envoy drawer's provider chrome is now in-world

Five display expressions in `src/components/EnvoyDrawer.tsx`; no router payload, server code or state plumbing changed. `activeProvider`/`activeModel` remain for the Settings form.

| Site | Before | After |
| :-- | :-- | :-- |
| `:323` drawer header | `{codeName} · GEMINI (gemini-…)` | `{codeName} · The Envoy attends` |
| `:645` loading (maps) | “Querying strategic map coordinates via GEMINI (model)…” | “The oracle is charting the route...” |
| `:646` loading (advisory) | “Consulting GEMINI (model)…” | “The oracle is consulting the archive...” |
| `:229-230` chat failover notice | `[Auto-failover: Google Gemini (…) → OpenAI API (…)]` | `[a second oracle takes up the dispatch]` |
| `:262-263` maps failover notice | same verbatim router notice | `[a second oracle takes up the dispatch]` |

Provider and model detail stays available where the player can act on it: the Settings → Secrets panel (`EnvoyDrawer.tsx:154` notice, provider list, suggested models, cooldown controls). The actionable missing-key guidance remains in that panel.

### R2-UI-3 — audience suffix no longer contradicts §2.10

`CouncilView.tsx:781` now renders `{speakerTitle} · in Audience`, so a latin title such as *Magister Umbrae · §2.10 & §13.6* no longer acquires a “· The Throne” claim that the doctrine contradicts. The authority’s own title is untouched.

### R2-UI-2 — left as-is by captain ruling

The debt line keeps `severity N` because the Codex now promises severity **and** due cycle; no further telemetry tokens were added.

**Round-2 gates:** `npm run lint` exit 0 · `npm test` 911/911 pass, 0 fail · `npm run build` exit 0.

**Test-count correction:** the earlier 909/909 in this log was the count before the last systems tests landed; the authoritative count on this tree is **911/911**.
