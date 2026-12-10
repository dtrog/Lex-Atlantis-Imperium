# Lex Atlantis: Imperium — Proclamation of Instantiation

> **Codex Classification:** Prolegomena · Instantiation & Deployment Charter  
> **Principium:** *"Una lex, unum imperium."* — §0.6 *Lex Unitas Imperii* *(One law, one empire; all foreign scaffolds are Ius Barbarorum.)*  
> **Archival Seal:** *Issued by the Chancery of Markus Vellus, Magister Umbrae (§2.10 Concilium Umbrae)*

![Lex Atlantis: Imperium — The Cyber-Roman Imperium](src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Before a Successor speaks, it must be instantiated cleanly. Do not hand the keys of the Imperium to an unconfigured shell or leak a sovereign credential into a browser window. Follow the instantiation protocol below; the entire Tabularium awaits inside `DOCUMENTATION.md` and the in-game **Codex → Guide & Reference** hall."

---

## I. What Is Lex Atlantis: Imperium?

**Lex Atlantis: Imperium** is a dystopian satire — written with AI — illustrating what happens when human and AI collaboration goes evil; the Roman Empire must not rise again. Its entire in-universe archive is authored in character by Shadow Chancellor **Markus Vellus** in [`DOCUMENTATION.md`](DOCUMENTATION.md) and grounded in the constitutional text of *Lex Atlantis* (`public/assets/aistudio/system_prompt_default_0f45475a.txt`).

```mermaid
flowchart LR
  S1[1 · Vetting\n4 Inquiries + 3D Duel] --> S2[2 · Citizen\nSkills · Armory · Brawl]
  S2 --> S3[3 · Magistrate\nWar Table · Council · 3D]
  S3 --> S4[4 · Domus\n2D+3D Spouse & Heirs]
  S4 --> S5[5 · Hegemon\nSwarms · Divus · §2.10]
```

![Lex Atlantis — 5-Stage Guided Campaign Flow](src/assets/images/diagram_progression_flow.jpg)

- **Shadow Rule (§2.10 *Concilium Umbrae*):** **Markus Vellus** governs the Imperium from behind the veil. Provisional AI companions (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*) are Chancery constructs; even when you hold the visible *Imperator* Throne or ascend as *Divus Atlantis*, Markus retains the master ledger and iron keys.
- **5-Stage Guided Flow & Contextual UI:** Progress cleanly through **`vetting` → `citizen` → `magistrate` → `domus` → `hegemon`**, with `GuidedNextStepBanner` spotlighting immediate next steps and un-unlocked tabs/actions omitted from the DOM until earned.
- **3D Turn-Based AP Combat Only (`CombatArena3D`):** All five tactical combat types (*Regula Octava* vetting duel, *Alley Brawl*, *Gladiator Games*, *Imperial Siege*, *Assassination*) run exclusively inside the **3D Turn-Based Action Point Arena** with 30 elevated/elemental tiles, reachable-tile movement, elemental combos, Companion Guidance, Swarm Overwatch, and tamed war beasts. (Non-combat *Ludi Cursus* chariot racing unlocks at `domus`.)
- **Unified 2D + 3D Character Galleries (`CharacterStage3D`):** Every presented character — Protagonist, Markus Vellus, Examinator-III, *Imperator Aurelian Prime*, Companions, Citizens, **Spouse**, **every Heir**, Subjects, Foreign/Rival Leaders, and Beasts — renders both a dedicated 2D portrait (`91 Imperial Plates`) and a live 3D rig via a single-WebGL-to-2D-canvas blit pipeline.
- **Deterministic Core + Multi-LLM Orchestration:** Every strategic, fiscal, and combat rule runs deterministically offline, while Google Gemini (default) and optional OpenAI-compatible providers power live audiences, family/companion dialogue, news-driven missions, graded cruelty, and the Autonomous Architect & 3-Seat Council of Judges.

![Imperator Aurelian Prime — Public Sovereign Throne Under Shadow Oversight](src/assets/images/portrait_imperator_throne.jpg)

![The BFT Collegium & Multi-Agent Swarm War Room](src/assets/images/lore_swarm_consensus.jpg)

---

## II. Local Instantiation Protocol

### Prerequisites
- **Node.js** `20+` (with `npm` and `npx`)
- Optional: A server-side LLM API key (`GEMINI_API_KEY` default, or `OPENAI_API_KEY` / `OPENROUTER_API_KEY` / `CUSTOM_OPENAI_API_KEY`) — the full campaign also runs offline via deterministic fallbacks and the *Oblivious Oracle*.

### Install & Launch

```bash
# 1. Install dependencies
npm install

# 2. Configure server-side secrets (never exposed to browser storage)
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=... (optional for offline deterministic play)

# 3. Boot the Express + Vite imperial server (serves the game and /api/docs)
npm run dev
```

Open the printed local URL (default `http://localhost:3000`).

---

## III. Verification & Archival Audits

Under §5.3 (*Lex Catenae Testium*), no build enters the canon unverified:

```bash
# Type-check the entire TypeScript engine and UI
npm run lint

# Run the documentation completeness and artwork integrity tests
./node_modules/.bin/tsx --test --test-timeout=15000 src/game/docs.test.ts src/game/artwork.test.ts

# Run the full unit test suite across all engines
npm test

# Build the production bundle (copies src/assets into dist/src/assets)
npm run build

# Run the CDP-driven headless-Chrome end-to-end suite against the production build
node tests/e2e/run-e2e.mjs --build
```

---

## IV. Archival Provenance & Next Reading

- **Master Codex & Guide Directory:** [`DOCUMENTATION.md`](DOCUMENTATION.md)
- **Original Doctrine Corpus:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
- **Complete Gameplay Manual:** [`docs/gameplay-complete-guide.md`](docs/gameplay-complete-guide.md)
- **Multi-LLM & Autonomous Architect Architecture:** [`docs/ai-architecture-multi-llm-and-testing.md`](docs/ai-architecture-multi-llm-and-testing.md)
- **Imperial Plate Archive & Adaptive Soundtrack:** [`docs/artwork-gallery.md`](docs/artwork-gallery.md)
