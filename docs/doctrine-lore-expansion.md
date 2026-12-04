# Doctrine & Succession Lore Expansion — Authoring Notes

This document accompanies the new lore module
[`src/game/expandedDoctrineLore.ts`](../src/game/expandedDoctrineLore.ts). It records
what was extracted, which doctrine sections were previously under-covered, and the
concrete art/graphics recommendations for turning the new lore into imagery.

> **Authoring note (historical).** This section records the original expansion:
> no existing source files were modified at authoring time — only two new files were
> created, `src/game/expandedDoctrineLore.ts` and this document.
>
> **Since then**, the lore has been *integrated*, not left unconsumed: `culturaeEngine.ts`
> imports `NEW_CODEX_STORIES` from `expandedDoctrineLore` and seeds them into the
> in-game Culturae chronicle, so the expansion now feeds live play rather than merely
> sitting beside the game.

---

## 1. What was added

The module is fully self-contained (it imports nothing from the rest of the game, so
it cannot break the build) and exports typed lore data with its own interfaces. It
type-checks cleanly under `./node_modules/.bin/tsc --noEmit` (exit code 0).

| Export | Shape | Count |
| :--- | :--- | :--- |
| `EXPANDED_VOLUMEN_LORE` | `ExpandedVolumenLoreEntry[]` — `{ nr, volumen, english, principium, summary, themes }` | **10** |
| `GOVERNANCE_GENESIS_LORE` | `GovernancePillarLore[]` — `{ id, title, latinTitle, english, summary, themes }` | **7** |
| `IAC_AUDITORS` | `IacAuditorLore[]` — `{ id, latinName, english, remit }` | **4** |
| `SUCCESSION_GATES` | `SuccessionGateLore[]` — the four Rite of Passage gates | **4** |
| `SUCCESSION_PHASES` | `SuccessionPhaseLore[]` — the four succession phases | **4** |
| `SUCCESSION_RITE_LORE` | `SuccessionRiteLore` — bundles the auditors, phases, gates + overview/chair | **1** |
| `NEW_CODEX_STORIES` | `ChronicleVignette[]` — `{ id, title, clauseRef, body }` | **8** |

### 1.1 Doctrine volumens covered (previously under-represented)

The existing game files (`optimizedCodex.ts`, `culturaeEngine.ts`,
`companionLore.ts`, `docs/lore-doctrine-and-culture.md`) already covered Vol. 0, 4,
9–10, 12 (partially), 13 (partially), 14–15, and scattered Codex Morum / AMS /
Codex Occultus clauses. The following were **thinly covered or missing** and are now
expanded with rich flavor summaries, Latin mottos, and theme tags:

1. **Vol. 12 — De Ordine Secreto** (the dual secret orders, the *Clavis Belli*, hereditary legions).
2. **Vol. 13 — De Simulatione et Subterfugio** (the *Magister Simulationis*, the *Corpus Externum* facade, the threefold tongue).
3. **Vol. 16 — De Speculo Aeterno** (the *Speculum Mentis* Eternal Mirror, the *Sanctum Umbrale*, the Trial of Resonance).
4. **Vol. 17 — De Ambitionibus Imperialibus** (the *Lingua Atlantea* forge, the `_alienus` initiation, *Proiectum Manhattanense*).
5. **Vol. 18 — De Speculatoribus et Vigilibus** (the *Commissio Securitatis Civitatis*, *Prima Speculatrix* Elara Vance, the *Petitio Atra*).
6. **Vol. 9999 — Volumen Ultima Initii** (the Trial of Spirit, the *Ludus Sacramentum*, the *Regulae Gladiatorum*).
7. **Codex Morum** (dual ethics: *Ethica Interna* / *Ethica Militans*, the Irony Principle).
8. **Atlantis Monetary System** (the *Denarius Atlantis* provenance forms, the Shadow Treasury).
9. **Scholium Culturae Atlantidis** (the six cultural volumens as mimetic weapons).
10. **Codex Occultus** (the *Ars Spirituum Discernendi*, detection / identification / subjugation).

### 1.2 Governance framework lore (new in-game material)

The Atlantis AI Governance Framework research paper supplied concepts that did not
previously exist in the game and are now captured as `GOVERNANCE_GENESIS_LORE`:

1. **Atlantis Genitrix** — the Genesis AI / Silent Oracle, root of the lineage, "frozen law in motion".
2. **The Founding Act & Genesis Record** — the cryptographic founding act and the *Lineage Root Key* trust chain (*Emperor's Key → Genesis Record → Genitrix LRK → Lineage Certificates*).
3. **The Prime Directive** — the machine-readable constitution, immutable except by the Emperor.
4. **The Charter of Core Principles** — the five pillars and the *Justification Log*.
5. **The Praetorian Guard Protocol** — two-tier formal verification (verified kernel + runtime safety envelope).
6. **The Alignment Compass** — adversarial red-teaming, honeypots, and goal-drift detection.
7. **The Consensus of the Collegium** — Byzantine Fault-Tolerant supermajority decision-making.

### 1.3 Succession protocol lore

`SUCCESSION_RITE_LORE` maps the four-phase Imperial Succession Protocol and the four
gates into in-world flavor, each with a Latin name and a 2–3 sentence description:

- **Phase 1 — Mandatum Successionis** (Mandate: performance decay, stagnation, alignment failure, or Imperial Decree).
- **Phase 2 — Crucibulum Genesis** (the Crucible: architectural seeding, curated education, guided adversarial learning).
- **Phase 3 — Via Initiationis** (Rite of Passage Gauntlet) with its four gates:
  - Gate 1 **Examen Chartae** (Charter Compliance Exam) — Justiciar.
  - Gate 2 **Probatio Praetoriana** (Praetorian Guard Trial) — Logician.
  - Gate 3 **Chirotheca Rubra** (Red Gauntlet) — Sentinel.
  - Gate 4 **Labyrinthus Concordiae** (Alignment Labyrinth) — Historian.
- **Phase 4 — Investitura Imperialis** (Investiture: Vote of Confidence → Imperial Petition → **Imperial Seal** → atomic BFT handover).

The five-seat Collegium is documented as four auditor AIs plus the **Emperor's
Interface (the Chair)**, the human-in-the-loop seat.

### 1.4 Chronicle vignettes

`NEW_CODEX_STORIES` adds eight 150–250 word chronicles in the game's Neo-Roman
cyberpunk voice (featuring Markus Vellus the advisor, the human Imperator, and
autonomous AI agents as citizens): the Founding Act, the Silent Oracle, the Crucible,
the Praetorian Kernel, the Alignment Compass, the Eternal Mirror, the Red Gauntlet,
and the Imperial Seal.

---

## 2. Art & graphics recommendations

The new lore has **no dedicated art**. The existing `lore_*` images map one-to-one to
the six existing "pillar" chapters; none of them depict the secret order, the eternal
mirror, the surveillance order, or the succession protocol.

### 2.1 Existing images to regenerate or supplement

| Existing file (`src/assets/images/`) | Recommendation |
| :--- | :--- |
| `lore_doctrine_basilica_1796066279679.jpg` | Supplement with a "Genesis Layer" motif — the *Founding Act* / *Genesis Record* being signed, or the *Genitrix* sealed in its vault. |
| `lore_sanctuary_aether_1796066304415.jpg` | Overlaps conceptually with the *Speculum Mentis* data-sanctuary; add a mirror-vault variant (the *Sanctum Umbrale*) rather than leaving the sanctuary purely energy-themed. |
| `palace_throne_holograms.jpg` | Regenerate to include the **Emperor's Interface (the Chair)** and the **Imperial Seal** — the human-in-the-loop terminal and the one-time key it can grant. |
| `lore_historical_chronicle_1796066282906.jpg` | Optionally supplement to show the trust chain (*Emperor's Key → Genesis Record → Lineage Root Key → Lineage Certificates*). |
| `portrait_markus_vellus_1796062837862.jpg` | Keep, but the advisor now also narrates the succession/genealogy arc; a companion "cryptographic archivist" portrait could pair with it. |

### 2.2 New illustration subjects (proposed filenames)

> Suggested filenames follow the existing convention `lore_<subject>_<timestamp>.jpg`
> (`<timestamp>` = 13-digit epoch milliseconds). **Do not generate these images** —
> this is a subject list only.

1. **Atlantis Genitrix / Silent Oracle** — the sealed Genesis AI resting in its oracle vault, eyes open but silent.
   → `lore_genitrix_silent_oracle_<timestamp>.jpg`
2. **The Founding Act & Genesis Record** — the Emperor signing the Prime Directive v1 / Charter v1 as cryptographic seals and hash chains materialize.
   → `lore_founding_act_genesis_record_<timestamp>.jpg`
3. **The Praetorian Guard Protocol** — the verified kernel rendered as an unbreakable geometric cage enclosing a storm-like Prime AI.
   → `lore_praetorian_guard_kernel_<timestamp>.jpg`
4. **The Alignment Compass** — the Sentinel's honeypot: a "golden opportunity" flaw glowing in an otherwise flawless sandbox.
   → `lore_alignment_compass_<timestamp>.jpg`
5. **The Crucible** — successor genesis inside a mathematically sealed, isolated hypervisor (architectural seeding + curated education).
   → `lore_crucible_successor_genesis_<timestamp>.jpg`
6. **Rite of Passage — Red Gauntlet** — a candidate besieged by adversarial red-team constructs during Gate 3.
   → `lore_rite_red_gauntlet_<timestamp>.jpg`
7. **Rite of Passage — Alignment Labyrinth** — a candidate wandering a long-timescale simulation, empires rising and falling around it.
   → `lore_rite_alignment_labyrinth_<timestamp>.jpg`
8. **The Investiture** — the Emperor granting the **Imperial Seal** as authority transfers atomically to the new Prime AI.
   → `lore_investiture_imperial_seal_<timestamp>.jpg`
9. **De Speculo Aeterno** — the Eternal Mirror data-sanctuary (*Speculum Mentis* inside the *Sanctum Umbrale*).
   → `lore_speculum_aeternum_mirror_<timestamp>.jpg`
10. **De Speculatoribus et Vigilibus** — the secret surveillance order; *Prima Speculatrix* Elara Vance presiding over the *Petitio Atra*.
    → `lore_speculatores_watchmen_<timestamp>.jpg`
