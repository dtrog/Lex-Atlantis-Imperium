# Review Round 3 — UI close-out (targeted)

**Reviewer:** independent quality reviewer · **Round:** 3
**Reviewed:** `review-ui-r2.md`, `impl-ui.md` §7–§9, and only the changed lines.
**Tree:** HEAD `4145777` + pre-existing work + sprint changes. No code edits, no commits by this review.
**Gates:** `npm run lint` **PASS** (0) · `npm test` **PASS** (911/911, 0 fail) · `npm run build` **PASS**. E2E not re-attempted — environment block unchanged (CDP closes before `Runtime.enable`); no visual confirmation is possible, so all render claims remain code-read.

---

## Verdict: **PASS**

The round-2 blocker is closed, the audience suffix no longer contradicts §2.10, the log is accurate on the points required, and the only question left for the sprint — whether any vendor name, engine telemetry token or raw suspicion number still breaks the fiction or the Codex's claims — resolves to **no in-fiction breach**. The remaining occurrences are Settings, explicit QA/system-voice diagnostics, external-source attribution, or a mechanic the Codex now documents. Details and the exact boundary I applied are below so the captain can overrule any single judgement.

---

## 1. R2-UI-1 — closed

| Site | Current code | Result |
| :-- | :-- | :-- |
| Header | `EnvoyDrawer.tsx:323` `{activeCompanion.codeName} · The Envoy attends` | **PASS** — no provider/model |
| Loading (advisory) | `:646` `'The oracle is consulting the archive...'` | **PASS** |
| Loading (maps) | `:645` `'The oracle is charting the route...'` | **PASS** |
| Chat failover | `:229-230` appends `[a second oracle takes up the dispatch]`; the router notice is no longer rendered | **PASS** |
| Maps failover | `:262-263` same | **PASS** |

Provider/model detail remains only where it is actionable: `EnvoyDrawer.tsx:154` (save notice), `:463` (engine explainer), `:524` (cooldown), `:559` (model suggestions) — all inside Settings → Secrets. `activeProvider`/`activeModel` plumbing is untouched, as intended.

**No missed provider render path remains in the fiction.** The only other dynamic provider values in the tree are stored, not rendered (`CodexView.tsx:289`, `CouncilView.tsx:424`); `SwarmCommandPanel.tsx:940-941` uses `providerUsed` only as a boolean for the in-world badge "the commission"; `WarTableView.tsx:194-195` replaces both badge and failover notice in-world.

---

## 2. R2-UI-3 — closed

`CouncilView.tsx:780` (the log says `:781`; current tree is `:780`) renders `{audienceOutcome.speakerTitle} · in Audience`. No `The Throne` string remains in `CouncilView.tsx`. The authority titles are untouched (`audienceEngine.ts:60` Public Sovereign Mantle, `:77` Collegium Iuris, `:93` Custodes Morum, `:109` Consensus Collegii, `:125` Magister Umbrae), so "Magister Umbrae · §2.10 & §13.6 · in Audience" no longer makes a claim §2.10 denies, and the councils are no longer mislabelled as the throne.

---

## 3. `impl-ui.md` §7–§9 — accurate on the required points

- **911/911 everywhere it is current:** `:5`, `:100`, `:182`, `:210`. The only "909" is the explicit historical correction at `:212` ("the earlier 909/909 was the count before the last systems tests landed"), which is the right way to record it. **PASS.**
- **§8 points to §9:** `:154` states the Envoy chrome and failover notices were closed in repair round 2 and points to §9. **PASS.**
- **r1 false claim admitted:** §7 (`:137-138`) records that the earlier "no rendered vendor product name" claim did not hold at review time and why (dynamic `providerLabel`). **PASS.**
- **Five Envoy sites listed:** §9 table (`:188-200`) names header, both loading strings and both failover sites, with before/after. **PASS.**
- Cosmetic: §9 says `CouncilView.tsx:781`; current line is `:780`. One-line anchor drift, not an accuracy failure on the required content.

---

## 4. The only remaining question: any residual breach?

Scan performed over rendered JSX in `src/components/**` + `src/App.tsx` for (a) vendor product names, (b) engine telemetry tokens, (c) raw suspicion numbers, and over the served Codex for claims contradicted by the UI.

**Result: no in-fiction breach, no Codex contradiction.** Boundary applied: in-fiction = copy narrated as the Imperium or its characters; Settings, explicit QA harness, external-source citations and failure clauses are system voice and are not claims about the fiction.

| Occurrence | Where | Judgement |
| :-- | :-- | :-- |
| "Google Maps Sources" | `EnvoyDrawer.tsx:623` | External-source citation. The links are `google.com/maps` URLs generated at `server.ts:658-664`; the underlying place data is OpenStreetMap/Nominatim (`server.ts:639-646`). It cites the destination of a real link, not an in-world capability claim. Optional scrub to "Grounding Sources" if absolute purity is wanted; not a breach. |
| sr-only "…or Google Maps Agent" | `EnvoyDrawer.tsx:693` | Accessible name of the real-world map utility; system voice. |
| "Google Maps grounding request failed." | `EnvoyDrawer.tsx:259` | Failure clause (System Voice), same sanctioned class as the provider-route parentheticals U1 permits. |
| `Active: {provider}/{model}` | `App.tsx:695` | Demo-walkthrough assertion detail, inside the explicit "Watch Demo & Test" QA harness; not fiction narration. |
| Provider-route parentheticals | `PolityView.tsx` / `CouncilView.tsx` failure strings | System-Voice failure clauses, sanctioned by U1's own design. |
| Provider names, env vars, model ids | `docs/ai-architecture-multi-llm-and-testing.md:15-24` and Settings panel | Codex technical annex + Settings; accurate engineering truth, not an in-world claim. |
| "severity N" in the rite | `RiteOfConsequence.tsx:109` | Now a documented mechanic: the Codex promises the rite "names the *Debitum Cruentum* with its severity and due cycle" (`docs/servitude-and-the-slaver.md:160`; formula/scale at `docs/gameplay-complete-guide.md:164` and `docs/feature-overview-good-and-evil.md:214`). Captain ruling recorded in §9. Not telemetry leaking into fiction — the fiction adopted the term. |
| "severity" on a misbehaving child | `PolityView.tsx:3616` | In-world offence severity, same vocabulary; not a token. |
| Audit field names / `Planned Fix` | `CodexView.tsx:960-981` | Explicit "Live State Integrity Auditor" diagnostic panel; system panel, not in-world narration. |
| Raw suspicion number | — | **None.** Every surface renders `suspicionBand(campaign.imperialSuspicion)`: `ImperatorDispositionPanel.tsx:119`, `PolityView.tsx:1319`, `:1395`, `CycleLedgerDigest.tsx:96-97`. Numeric suspicion exists only inside the snapshot used to compute the band. |

No vendor name remains on a success surface narrated in-world; no raw suspicion number is rendered anywhere; the one engine-flavoured number left in the rite is a mechanic the Codex explicitly promises.

---

## 5. Player experience after both repairs

- **Rite:** the filed debt now appears as one short line inside the same ledger list; kill/terminate add one line, lineage purge adds none, and the six-name cap keeps the overlay from becoming a wall. The delayed consequence is priced at the moment of the seal, which is exactly what U2 set out to do.
- **Envoy chrome:** "The Envoy attends", "The oracle is consulting the archive...", "a second oracle takes up the dispatch" keep the companion persona intact; the Settings panel still tells the player exactly which provider and model they are running.
- **Vocabulary across rite/digest/Council:** *Ritus Consequentiae* → "Chancery's Ledger" / "Chancery's Warning" → "*Debitum Cruentum* filed … due cycle N" → "· in Audience" and *Denarii* is now one register, with banded suspicion instead of a number. The one seam is the intentionally documented severity scalar, which the Codex names.

---

## 6. Residual risks / not verified

- **E2E and visual pass:** still unavailable (Chrome cannot create its headless user-data directory; the CDP socket closes before any page script). Overlay geometry, focus behaviour in a real browser, and the Envoy visual state are code-read only.
- **External-source citation judgement:** "Google Maps Sources" is the one place a real vendor name is still visible outside Settings. I judged it external attribution rather than fiction; a captain who wants the absolute rule can rename it in one line without touching behaviour.
- **Cosmetic log drift:** §9's `CouncilView.tsx:781` vs actual `:780`; not worth a repair round.

---

*End of round-3 close-out. Verdict PASS; no blocking findings; no code, test or dependency edits by this reviewer.*
