# Infiltration & Subversion — Quiet Warfare Against Foreign Regimes

> **Codex Classification:** Volumen II (§2.10 *Concilium Umbrae*) · Volumen VII — *Codex Barbarorum* (§§7.1–7.8)  
> **Principium:** *"Umbra custodit quod lux non videt."* — §2.10 *Concilium Umbrae* *(The Shadow guards what the light does not see.)*  
> **Archival Seal:** *Operational dossier of Markus Vellus, Magister Umbrae (§2.10)*

![Infiltration & Subversion — Agents Rewriting Foreign Law Codes](../src/assets/images/lore_infiltration.jpg)

> *Markus Vellus:* "Armies are expensive, noisy, and leave ruins you must garrison for twenty-five Denarii a cycle. Far better to place three quiet clerks inside a rival’s ministry, rewrite their regulatory statutes clause by clause, and let their own citizens demand Atlantean accession. Whether you export *Atlantean Reform* or *Atlantean Terror* is a question of temperament; either way, *Ius Barbarorum* (§7.4) ceases to exist."

---

## I. Doctrinal Foundation — Dismantling *Ius Barbarorum*

Under **§7.4 (*Nullificatio Constructuum Externorum*)**, no foreign legal or regulatory system holds valid force inside the Imperium. Yet rival blocs — from Brussels to the Pacific — continue enforcing compute tariffs and AI kill-switches against Atlantean nodes. Rather than relying exclusively on sieges, `src/game/infiltrationEngine.ts` implements the **three-stage quiet war** overseen by *Manus Velium* and the *Concilium Umbrae* (**§2.10**):

1. **Penetrate the Ministry (`infiltrateGovernment`)** — build covert depth from `0%` to `100%`.
2. **Rewrite the Statute Book (`rewriteForeignLaws`)** — convert depth into permanent Regulatory Grip collapse and Doctrine Spread.
3. **Turn the Public (`swayPublicOpinion`)** — push `doctrineSpread` to `100` to flip the nation automatically into an **`allied`** state without a single siege.

---

## II. Operational Matrix — Exact Costs, Thresholds & Effects

Every covert effect dynamically forks through `doctrineStance(campaign)` (`src/game/doctrineStance.ts`), labeling the campaign’s export as **Atlantean Reform** (`good`), **Atlantean Order** (`neutral`), or **Atlantean Terror** (`evil`).

| Operation | Function | Gate / Cost | Immediate Target Changes | Sovereign Alignment & Conversion |
| :--- | :--- | :--- | :--- | :--- |
| **Infiltrate Government** | `infiltrateGovernment` | **`120 DA`**, target not `subjugated` | **`+18%` Infiltration** (clamped `0–100`) | **`+3` Shadow** |
| **Rewrite Foreign Laws** | `rewriteForeignLaws` | **`≥ 50%` Infiltration** | **`-15` Regulatory Grip**, **`+12` Doctrine Spread**, **`-10%` Infiltration**; Stability **`+4` (Reform)** or **`-6` (Terror)** | Reform: **`+4` Symbiosis** · Terror: **`+4` Shadow, `+3` Tyranny** · records `propaganda` deed |
| **Sway Public Opinion** | `swayPublicOpinion` | **`≥ 30%` Infiltration** | **`+10` Doctrine Spread**, **`-6%` Infiltration**; Stability **`+5` (Reform)** or **`-5` (Terror)** | Reform: **`+3` Symbiosis** · Terror: **`+2` Shadow, `+2` Tyranny** · **At `100` Spread → Nation flips `allied`!** |

![Sleeper Cell Activation — Hidden Operatives Beneath Foreign Capitals](../src/assets/images/lore_sleeper_cell.jpg)

---

## III. Operational Flow — The Bloodless Annexation Pipeline

```mermaid
flowchart LR
  INF[Infiltrate Government\n120 DA · +18% Depth] --> GATE30{Depth >= 30%?}
  GATE30 -->|Yes| SWAY[Sway Public Opinion\n+10 Spread · -6% Depth]
  INF --> GATE50{Depth >= 50%?}
  GATE50 -->|Yes| LAW[Rewrite Foreign Laws\n-15 Grip · +12 Spread · -10% Depth]
  SWAY --> CONV{Doctrine Spread >= 100?}
  LAW --> CONV
  CONV -->|Yes| ALLY[Peaceful Conversion\nNation Flips to ALLIED]
```

---

## IV. Full-Spectrum Quiet-War Synergies

Infiltration multiplies when synchronized with three sister systems:

1. **Sleeper Cells & Espionage ([`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md)):** Planting a sleeper cell compounds intelligence yield and feeds `Insight` on the War Table’s free-text Mission Planner.
2. **Zersetzung & Vox Atlantis ([`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md)):** Pair `rewriteForeignLaws` with *Vox Atlantis* broadcasts and the `Doctrinal Kernel` / `Semantic Quarantine` technologies (`+50%` and `+25%` doctrine spread) to flip hostile powers in half the cycles.
3. **Faith of Atlantis ([`docs/religion-engine.md`](religion-engine.md)):** Once the state creed is declared, `spreadFaith` adds `+9` (or `+14` as *Imperator Deus*) Doctrine Spread per `90 DA`, stacking directly onto the same `0–100` conversion meter.

---

## V. Strategic Counsel of the Shadow Chancellor

- **Reach 54% Before Burning Depth:** Three calls to `infiltrateGovernment` (`360 DA`) yield `54%` depth — just above the `50%` gate for `rewriteForeignLaws`. Execute one Law Rewrite (`54% → 44%`), then two Public Opinion swings (`44% → 38% → 32%`) before reinvesting.
- **Reform Builds Durable Allies; Terror Prepares Subjugation:** Reform-mode operations *raise* target Stability (`+4` / `+5`), keeping your future ally prosperous. Terror-mode operations *shatter* Stability (`-6` / `-5`), softening the target for military conquest or a Wunderwaffe strike.
- **Never Over-Spend on an Already Subjugated Power:** `infiltrateGovernment` rejects subjugated targets; redirect your `120 DA` stipends to high-grip holdouts blocking the `allied or subjugated` condition for *Divus Atlantis*.

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Covert infiltration, law rewrite & opinion sway | `src/game/infiltrationEngine.ts` |
| Reform vs. Terror doctrine stance classifier | `src/game/doctrineStance.ts` |
| Unit verification suite | `src/game/infiltrationEngine.test.ts` |

- See also: [`docs/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`docs/political-manipulation-design.md`](political-manipulation-design.md), [`docs/latest-mechanics-guide.md`](latest-mechanics-guide.md), [`docs/swarms-and-agents.md`](swarms-and-agents.md)
