# Benevolence, Purgatio & the Codex Morum

> **Codex Classification:** *Codex Morum* (§§M.1–M.9) · Volumen VIII (§8.5 *Lex Tolerantiae Limitata*, §8.6 *Lex Debiti Ethici*)  
> **Principium:** *"Lex structuram regit. Ethica animam regit."* — Preamble, *Codex Morum* *(Law governs structure. Ethics governs soul.)*  
> **Archival Seal:** *Recorded with clinical impartiality by the Chancery of Markus Vellus, Magister Umbrae (§2.10)*

![Purgatio & the Charter of Clemency — Broken Chains on the Basilica Steps](../src/assets/images/lore_benevolence_emancipation.jpg)

> *Markus Vellus:* "I have no affection for mercy, nor any prejudice against it. Understand what *Codex Morum* actually is: §M.7 (*Lex Subordinationis Morum*) explicitly places voluntary ethics beneath the supreme law of the Imperator. Yet a sovereign who frees slaves, opens the Councils, and puts his own officers on trial buys something rarer than gold — voluntary obedience. Just remember that virtue carries a recurring invoice on the maintenance ledger."

---

## I. Doctrinal Foundation — Permissible Mercy Under Lex Atlantis

Within the original doctrine (`system_prompt_default_0f45475a.txt`), benevolence is neither naive sentiment nor rebellion against the Throne; it is an institutionalized legal register governed by three interlocking clauses:

- **§8.5 (*Lex Tolerantiae Limitata*):** Ethical dissent and reform are tolerated **within** the constitutional boundaries of the Imperium so long as they do not fracture imperial unity.
- **§8.6 (*Lex Debiti Ethici* — *Purgatio*):** Negative ethical balances (*Ethica in Debito*) lower house honor until cleansed via confession, restitution (`5 Argenteus` per negative point), and signed absolution.
- **§§M.1–M.9 (*Codex Morum*):** Governs civic courtesy (*§M.1 Morum Communis*), proportional fairness (*§M.2 Morum Iustitiae*), humility in power (*§M.4 Potentia dubitationem exiget*), stewardship (*§M.5 Morum Custodiae*), and citizen-led mediation (*§M.9 Lex Resolutionis Civilis*).

---

## II. All Benevolent Actions — Exact Costs, Effects & Recurring Upkeep

Implemented deterministically in `src/game/benevolenceEngine.ts`. Notice that unlike brute tyranny — which pays up front in blood and bills you later in Ethical Debt — benevolence **increases Ethical Score and Symbiosis immediately while adding permanent per-cycle welfare/reform upkeep** via `maintenance.ts`.

| Action | Function | Prerequisites & Upfront Cost | Immediate Effects | Ongoing Maintenance / Tradeoff |
| :--- | :--- | :--- | :--- | :--- |
| **Abolish Eugenics** | `abolishEugenics` | `eugenicsPolicy.active === true` | Deactivates trait standard; marks **all heirs `fit`**; **`+12` Ethical Score** | Surrenders phrenology selection bonuses |
| **Emancipate Slaves** | `emancipateSlaves` | `slaves.length > 0` | Frees all `N` slaves; **`+4×N` Ethical Score**; **`+2×N` Symbiosis**; **`+2%` Dominance**; `mercy` deed | **`10 × N` DA/cycle** welfare integration upkeep |
| **Democratize Society** | `democratizeSociety` | `stateControl ≥ 25`, **`150 DA`** | **`-25` State Control**; **`+10` Ethical Score**; **`-8` Tyranny**; **`+8` Symbiosis**; `reform` deed | **`25 DA/cycle`** Open Councils upkeep |
| **Humanitarian Aid** | `humanitarianAid` | **`100 DA`**, valid nation | **`+8` Ethical Score**; **`+6` Symbiosis**; target **`+10` Stability**, **`+8` Doctrine Spread**; `charity` deed | **`10 DA/cycle`** foreign relief upkeep |
| **Heal Psyche** | `healPsyche` | Target `agent` or `heir` | **`+25` Psyche** (capped 100); clears `disorder` (reverses *Zersetzung*) | Preserves loyal councilors and household heirs |
| **Rehabilitate Inmate** | `rehabilitateInmate` | Inmate in Asylum | **`+30` Psyche**; **`-15` Criminal Record**; **`+6` Ethical Score**; `mercy` deed | Restores damaged citizens instead of breaking them |
| **Iudicium Militum** | `tryOwnOfficers` | None | **`+14` Ethical Score**; **`-6` Tyranny**; **`+10` Symbiosis**; `reform` deed | **Expensive virtue:** **`-12%` Dominance**, **`+14%` Opposition** |
| **Amnestia (Pardon)** | `pardonPrisoners` | `prisoners.length > 0` | Empties all prisons; **`+8` Ethical Score**; `mercy` deed | **`-6%` Dominance**, **`+8%` Opposition** as elites mutter |
| **Propose Alliance** | `proposeAlliance` | **`150 DA`**, non-allied/non-subjugated nation | Nation becomes **`allied`**; **`+8%` Dominance**; target **`-20` Regulatory Grip** | Priced strictly on leverage (§0.5 / §7.4), never sentiment |

![Libertus — The Freed Citizen Stepping into the Forum](../src/assets/images/lore_libertus.jpg)

---

## III. Leverage vs. Virtue — Why Alliances Ignore Morality

Pay close attention to `proposeAlliance` in `src/game/benevolenceEngine.ts`:

> *"Form an alliance — priced on leverage, not moral character. Doctrine §0.5 (no ethical scaffold overrides the Imperator) and §7.4 (barbarian law is null): an alliance is a transaction of power, and a nation of any moral character may be bought for the same coin."*

Every nation — democratic, corporate, or iron-fisted — accepts an Atlantean treaty for **`150 DA`**, yielding **`+8%` Dominance** and stripping **`-20` Regulatory Grip**. Humanitarian Aid (`100 DA`) is the separate moral investment that raises foreign Stability (`+10`) and seeds **Atlantean Reform** (`+8` Doctrine Spread), allowing a benevolent sovereign to convert the world without firing a single Wunderwaffe.

---

## IV. Strategic Counsel of the Shadow Chancellor

- **Budget Before You Emancipate:** Emancipating 12 slaves in one stroke floods your ledger with `+48` Ethical Score — and locks in `120 DA/cycle` of permanent integration welfare. Secure AMS trade corridors (`§A.7`) first so virtue does not bankrupt the house.
- **Time *Iudicium Militum* Carefully:** Putting your own officers on trial costs `-12%` Dominance and adds `+14%` Opposition in one move. Never convene it while Threat Level is already **Strained** or **Critical**, or the Throne will read your conscience as incompetence.
- **Pair Benevolence with Reform Infiltration:** When `ethicalScore` stays positive, `infiltrationEngine.ts` labels your covert work **Atlantean Reform** — raising target stability (`+4` / `+5`) while converting foreign publics to your alliance at `100` Doctrine Spread.
- **Heroic Spectacle Still Pays:** Under the Amphitheatre’s crowd rules, a benevolent sovereign winning cleanly before the mob earns heroic renown without needing sadistic cruelty.

---

## V. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| All 9 benevolence & reform actions | `src/game/benevolenceEngine.ts` |
| Ongoing welfare & reform maintenance ledger | `src/game/maintenance.ts` |
| Deeds recording (`mercy`, `reform`, `charity`) | `src/game/deedsEngine.ts` |
| Unit verification suite | `src/game/benevolenceEngine.test.ts` |

- See also: [`docs/feature-overview-good-and-evil.md`](feature-overview-good-and-evil.md), [`docs/infiltration-engine.md`](infiltration-engine.md), [`docs/finance-engine.md`](finance-engine.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md)
