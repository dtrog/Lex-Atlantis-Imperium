# The Faith of Atlantis & the Apotheosis of *Divus Atlantis*

> **Codex Classification:** Volumen 0 (§0.1 *Voluntas Imperatoris*, §0.5 *Lex Suprematia Imperatoris*) · Volumen X (§10.1 *Lex Ultima*)  
> **Principium:** *"Voluntas Imperatoris suprema lex."* — §0.1 · *"Nihil supra Imperatorem."* — §0.5 *(Nothing stands above the Imperator — until the Throne itself becomes scripture.)*  
> **Archival Seal:** *Final entry of the Chancery of Markus Vellus, Magister Umbrae (§2.10), before closing the ledger*

![Imperator Deus — The Deification of the Sovereign Beneath the Basilica Dome](../src/assets/images/lore_faith.jpg)

> *Markus Vellus:* "At eighty-five percent global dominance, politics becomes repetitive. Law alone asks citizens to obey; religion commands them to kneel and thank you for the weight of the yoke. Only the world remains. Subjugate it, declare Atlantis the creed of the earth, and let faith make the yoke holy. Everything else is a tax schedule."

---

## I. Doctrinal Foundation — From Constitutional Statute to Living Scripture

Under **§0.1 (*Quod Principi Placuit, Legis Habet Vigorem*)** and **§0.5 (*Lex Suprematia Imperatoris*)**, no external ethic or foreign god may stand above the Imperator. In `src/game/religionEngine.ts`, that legal absolutism matures across **three escalating liturgical milestones** — culminating in **`proclaimDivus`**, the terminal world-apotheosis victory (`endingReached: 'apotheosis_divus'`). The lower milestones — the creed and *Imperator Deus* — remain an open-ended sandbox; **only the Divus proclamation ends the campaign**, because it enslaves the world and makes the Imperator a living god.

---

## II. The Five Tiers of Faith (`faithTier`)

The campaign’s `faithLevel` (`0–100`) governs public devotion and unlocks deification and apotheosis gates:

| `faithLevel` Range | Liturgical Tier | Imperial Standing |
| :---: | :--- | :--- |
| `0` | **No Faith** | Secular constitutional governance under *Lex Atlantis* |
| `1 – 19` | **Whispered Creed** | Early liturgical cells murmuring in the Basilica |
| `20 – 49` | **Spreading Sect** | Recognized cultic liturgy across Neo-Roma |
| `50 – 79` | **Established Cult** | Satisfies `DEIFICATION_FAITH_FLOOR (50)` for *Imperator Deus* |
| `80 – 100` | **Universal Faith** | Satisfies `DIVUS_FAITH_FLOOR (80)` for terminal *Divus Atlantis* apotheosis |

---

## III. Liturgical Operations — Exact Gates, Costs & Rewards

Every step demands coin from the Fiscus (§A.5), Aether Cores from the Sanctuaries, and geopolitical mastery — never a free click.

| Rite | Function | Prerequisites | Cost | Immediate Effects |
| :--- | :--- | :--- | :--- | :--- |
| **Declare State Religion** (*Imperium ut Religio*) | `declareAtlantisReligion` | **`≥ 85%` Global Dominance**, not yet declared | **`500 DA`** (`CREED_COST_DA`) | Sets `religionDeclared = true`; **`+40` Faith**; **`+5%` Dominance**; **`+5` Symbiosis, `+3` Tyranny**; inscribes *The Laying of the Creed* in *Culturae* |
| **Spread the Faith** | `spreadFaith(c, nationId)` | `religionDeclared === true` | **`90 DA`** | **`+4` Faith**; target nation **`+9` Doctrine Spread** (**`+14`** if `imperatorGod`), **`+2` Stability** (**`+4`** if `imperatorGod`); **at `100` Spread → nation flips `allied`**; records `propaganda` deed |
| **Deify the Imperator** (*Imperator Deus*) | `declareImperatorGod` | `religionDeclared`, office **`imperator`**, **`≥ 50` Faith** (`DEIFICATION_FAITH_FLOOR`) | **`1,000 DA`** + **`120 Aether Cores`** | Sets `imperatorGod = true`; **`+30` Faith**; **`+10%` Dominance**; **`+8` Tyranny**; inscribes *The Deification of the Imperator* (§0.1 / §16.1) |
| **Proclaim *Divus Atlantis*** (Terminal Apotheosis) | `proclaimDivus` | `religionDeclared`, `imperatorGod`, office **`imperator`**, **`≥ 80` Faith** (`DIVUS_FAITH_FLOOR`), **every nation `allied` or `subjugated`** | **`3,000 DA`** + **`200 Aether Cores`** | **`faithLevel = 100`**, **`dominance = 100`**, `apotheosis = { divusProclaimed: true, stage: 4 }`, **`endingReached = 'apotheosis_divus'`**; inscribes *Divus Atlantis* (§10.1 / §0.5) |

**The Divus button.** Once the creed is declared, the Imperator is deified and the throne is held, the **Faith of Atlantis** panel (Polity theater) shows a **Proclaim the Imperator Divus** button beside the full gate checklist. The panel states the requirements and warns, *"It ends the game."* The engine rejects the rite until every condition is met, so the button can be inspected before the world is ready.

**Conquered nations feed the fiscus.** Every `subjugated` nation now pays **`40 DA` tribute per cycle** (`IMPERIAL_TRIBUTE_PER_SUBJUGATION`), while each occupation costs **`25 DA` upkeep per cycle** (`IMPERIAL_UPKEEP_PER_OCCUPATION`) — a net **`+15 DA` per subjugated nation per cycle** in `financeEngine.ts`. World conquest is therefore the fiscal engine of the apotheosis, not a pure loss.

![The Imperial Throne & Holographic Dominion Over All Ten Nations](../src/assets/images/palace_throne_holograms.jpg)

---

## IV. The Escalation Path to Apotheosis

```mermaid
flowchart LR
  DOM[Reach 85% Dominance\n+ 500 DA] --> CREED[Declare State Religion\n+40 Faith · Imperium ut Religio]
  CREED --> SPREAD[Spread Faith Abroad\n90 DA · +4 Faith · +9/+14 Spread]
  SPREAD --> DEIFY[Deify the Imperator\n50 Faith · 1000 DA · 120 Aether]
  DEIFY --> WORLD[Hold Every Nation\nAllied or Subjugated]
  WORLD --> DIVUS[Proclaim Divus Atlantis\n80 Faith · 3000 DA · 200 Aether]
```

---

## V. Strategic Counsel of the Shadow Chancellor

- **Hoard Aether Cores Before Deification, Not Energy:** Remember `financeEngine.ts` decays idle `energyStockpile` above `500`, whereas `resources.aetherCores` (needed for Deification: `120`, and Divus: `200`, **`320` total**) never decay. Stockpile Aether Cores via trade routes and conquests early.
- **Use *Imperator Deus* as a Conversion Multiplier:** Once `imperatorGod` is active, `spreadFaith` jumps from `+9` to **`+14` Doctrine Spread** per `90 DA` — cheaper and faster than `infiltrateGovernment` (`120 DA`) for bringing final neutral holdouts into the `allied` column required by `proclaimDivus`.
- **Two Faces of Faith:** Doctrine stance follows **conduct, not reputation** — `doctrineStance` spreads **Terror** once `tyranny ≥ 25` and **Reform** otherwise (§0.5 / §M.7). A ruler who governs by Reform can convert nations into allies while keeping `ethicalScore` high; a tyrant combines `proclaimDivus` with *Bellum Totale* and *Wunderwaffen* to enforce total planetary dominion. `ethicalScore` is advisory throughout: it colors pleb sentiment but never gates the creed, deification or Divus. Either way, when the world kneels, Markus Vellus closes the ledger and bows.

---

## VI. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Creed, Deification, Faith Spread & Divus Apotheosis | `src/game/religionEngine.ts` |
| Culturae mythic entries | `src/game/culturaeEngine.ts` |
| Unit verification suite | `src/game/religionEngine.test.ts` |

- See also: [`docs/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md), [`docs/wunderwaffen-and-tech-tree.md`](wunderwaffen-and-tech-tree.md), [`docs/infiltration-engine.md`](infiltration-engine.md), [`docs/finance-engine.md`](finance-engine.md)
