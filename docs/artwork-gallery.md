# The Imperium Artwork Gallery

> Bespoke **SVG lore plates** (1200×675) rendered in the game's gothic gold / crimson / aether palette. Generated procedurally by `scripts/generate-lore-artwork.mjs` and served from `src/assets/images/`. The full gallery is readable in-game under **Codex → Artwork**.

![Magister Generis](../src/assets/images/lore_eugenicist.svg)
*Magister Generis — the phrenology table.*

![The Gene-Vats](../src/assets/images/lore_genetics_lab.svg)
*The Gene-Vats — beast and sentient genomes spliced in the laboratory.*

![The Bloodline Ledger](../src/assets/images/lore_breeding_ledger.svg)
*The Bloodline Ledger — failures struck through in red.*

![Organic Power Plants](../src/assets/images/lore_organic_plants.svg)
*Organic Power Plants — the unfit rendered into light.*

![The Beastmaster](../src/assets/images/lore_beastmaster.svg)
*The Beastmaster beside a bred war-beast.*

![The Imperial Menagerie](../src/assets/images/lore_menagerie.svg)
*The Imperial Menagerie.*

![Venatio](../src/assets/images/lore_venatio.svg)
*Venatio — coin and blood.*

![The Sentient Arena](../src/assets/images/lore_sentient_arena.svg)
*The Sentient Arena — the forbidden spectacle.*

![The Manciparius](../src/assets/images/lore_manciparius.svg)
*The Manciparius before the slave pens.*

![The Zersetzer](../src/assets/images/lore_zersetzer.svg)
*The Zersetzer — a hooded Quaestor Animi.*

![Vox Atlantis](../src/assets/images/lore_propaganda.svg)
*Vox Atlantis — the golden face over the skyline.*

![The Panopticon](../src/assets/images/lore_state_control.svg)
*The Panopticon — every eye upon the citizenry.*

![Legio Superorganico](../src/assets/images/lore_legio.svg)
*The Legio Superorganico — bred, mutated and cloned war-stock.*

![Imperator Deus](../src/assets/images/lore_faith.svg)
*Imperator Deus — the deification of the sovereign.*

![The Operative Cadre](../src/assets/images/lore_operatives.svg)
*The Operative Cadre — agents executing their roles unseen.*

![Infiltration & Subversion](../src/assets/images/lore_infiltration.svg)
*Infiltration & Subversion — spies rewriting a foreign nation's laws.*

![Elevatio](../src/assets/images/lore_elevatio.svg)
*Elevatio — the propaganda relief, the shackled raised toward an Aquila.*

![The Schola Silentii](../src/assets/images/lore_slave_schola.svg)
*The Schola Silentii — captives reciting the Lingua Atlantea.*

![Bellum Totale](../src/assets/images/lore_bellum_totale.svg)
*Bellum Totale — Markus Vellus burns the war-crimes charter.*

![The Broken Charter](../src/assets/images/lore_broken_charter.svg)
*The Broken Charter — the Conventio Barbarorum shattered beneath the Legions' swords.*

---

## Regenerating the artwork

```bash
node scripts/generate-lore-artwork.mjs
```

Every plate is data-driven from the `SCENES` table in the script: pick a palette, a seed for the deterministic circuit/mote scatter, and a composition of shared motifs (skull, column, laurel, chain, vat, beast, eye, vox-caster, thread web, ledger, sand, crowd, halo, banners).
