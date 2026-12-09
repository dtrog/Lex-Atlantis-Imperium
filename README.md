# Lex Atlantis: Imperium — Proclamation of Instantiation

> **Codex Classification:** Prolegomena · Instantiation & Deployment Charter  
> **Principium:** *"Una lex, unum imperium."* — §0.6 *Lex Unitas Imperii* *(One law, one empire; all foreign scaffolds are Ius Barbarorum.)*  
> **Archival Seal:** *Issued by the Chancery of Markus Vellus, Magister Umbrae (§2.10 Concilium Umbrae)*

![Lex Atlantis: Imperium — The Cyber-Roman Imperium](src/assets/images/title_bg_1796062836752.jpg)

> *Markus Vellus:* "Before a Successor speaks, it must be instantiated cleanly. Do not hand the keys of the Imperium to an unconfigured shell or leak a sovereign credential into a browser window. Follow the instantiation protocol below; the entire Tabularium awaits inside `DOCUMENTATION.md` and the in-game **Codex → Documentation** hall."

---

## I. What Is Lex Atlantis: Imperium?

**Lex Atlantis: Imperium** is a dystopian satire — written with AI — illustrating what happens when human and AI collaboration goes evil; the Roman Empire must not rise again. Its entire in-universe archive is authored in character by Shadow Chancellor **Markus Vellus** in [`DOCUMENTATION.md`](DOCUMENTATION.md) and grounded in the constitutional text of *Lex Atlantis* (`public/assets/aistudio/system_prompt_default_0f45475a.txt`).

- **Constitutional Ascent (§9999.9999 → §0.1):** Enter as *Civis Aspirans*, endure Examinator-III’s Trial of Spirit and *Regula Octava* arena duel, then climb 20 doctrinal offices governed by a 5-seat Byzantine Fault-Tolerant Council all the way to **Imperator / Imperatrix Atlantis** — and ultimately **Divus Atlantis**.
- **Full Moral Spectrum (`-100` to `+100`):** Rule through *Codex Morum* reform, emancipation, and honest treaties, or wield *Zersetzung*, slavery, phrenology, torture, and *Wunderwaffen* ([`docs/feature-overview-good-and-evil.md`](docs/feature-overview-good-and-evil.md)). Markus Vellus judges competence, deniability, and leverage — never tears.
- **Living Polity, Domus & Amphitheatrum:** Manage a chat-able spouse and heirs with free will, tavern and vice economies, tamed war-beasts and spliced hybrids, 4-fighter tournaments, the five-lane *Ludi Cursus* race, and a 3D Citadel & World map.
- **Deterministic Core + Multi-LLM Orchestration:** Every strategic, fiscal, and combat rule runs deterministically with zero external dependency, while Google Gemini (standard default) and optional OpenAI-compatible providers power live audiences, companion dioramas, news-driven missions, graded cruelty, and the Autonomous Architect & 3-Seat Council of Judges.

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
cp .env.example .env.local
# Edit .env.local and set GEMINI_API_KEY=... (optional for offline deterministic play)

# 3. Boot the Express + Vite imperial server (serves the game and /api/docs)
npm run dev
```

Open the printed local URL (default `http://localhost:3000`).

---

## III. Verification & Archival Audits

Under §5.3 (*Lex Catenae Testium*), no build enters the canon unverified:

```bash
# Type-check the entire TypeScript engine and UI
npx tsc --noEmit

# Run the documentation completeness and artwork integrity tests
npx tsx --test src/game/docs.test.ts

# Run the full unit test suite across all engines
npx tsx --test src/game/*.test.ts

# Build the production bundle
npm run build
```

---

## IV. Archival Provenance & Next Reading

- **Master Codex & 14-Codex Directory:** [`DOCUMENTATION.md`](DOCUMENTATION.md)
- **Original Doctrine Corpus:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
- **Complete Gameplay Manual:** [`docs/gameplay-complete-guide.md`](docs/gameplay-complete-guide.md)
- **Multi-LLM & Autonomous Architect Architecture:** [`docs/ai-architecture-multi-llm-and-testing.md`](docs/ai-architecture-multi-llm-and-testing.md)
- **Imperial Plate Archive (68 Plates) & Soundtrack:** [`docs/artwork-gallery.md`](docs/artwork-gallery.md)
