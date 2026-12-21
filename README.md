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
  S1[1 · Vetting\nTrial in the City + Duel] --> S2[2 · Citizen\nCivic Quarter · Skills · Armory]
  S2 --> S3[3 · Magistrate\nCouncil · Arena · 3D]
  S3 --> S4[4 · Domus\n2D+3D Spouse & Heirs]
  S4 --> S5[5 · Hegemon\nSwarms · Divus · §2.10]
```

![Lex Atlantis — 5-Stage Guided Campaign Flow](src/assets/images/diagram_progression_flow.jpg)

- **Shadow Rule (§2.10 *Concilium Umbrae*):** **Markus Vellus** governs the Imperium from behind the veil. Provisional AI companions (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*) are Chancery constructs; even when you hold the visible *Imperator* Throne or ascend as *Divus Atlantis*, Markus retains the master ledger and iron keys.
- **5-Stage Guided Flow & Contextual UI:** Progress cleanly through **`vetting` → `citizen` → `magistrate` → `domus` → `hegemon`**, with `GuidedNextStepBanner` spotlighting immediate next steps and un-unlocked tabs/actions omitted from the DOM until earned.
- **Amphitheatrum Real-Time Show & 3D Turn-Based AP Missions (`CombatArena3D`):** The arena has **ONE** 3D battle style — a **real-time, auto-resolved spectacle**. Every *Gladiator Games* card (house *Munera*, Spectator Sands, ridicule and own-fighter spectacles, Champion's Court, patron cards and the Grand Munus) is watched, not commanded: no AP, no turns, no tile clicks. The player watches their own house/retinue or whoever was sent, may pause, change speed/camera, intervene, and bet **The Live Book** ("who takes the next fall?"). **3D turn-based AP combat remains only for non-arena missions** — the *Regula Octava* vetting duel and *Alley Brawl* — with 30 elevated/elemental tiles, reachable-tile movement, elemental combos, Companion Guidance, Swarm Overwatch, and tamed war beasts. Foreign *siege* and *assassination* launches are closed in the civic age (see **New in This Pass**). (Non-combat *Ludi Cursus* chariot racing unlocks at `domus`.)
- **Unified 2D + 3D Character Galleries (`CharacterStage3D`):** Every presented character — Protagonist, Markus Vellus, Examinator-III, *Imperator Aurelian Prime*, Companions, Citizens, **Spouse**, **every Heir**, Subjects, Foreign/Rival Leaders, and Beasts — renders both a dedicated 2D portrait (`97 Imperial Plates`) and a live 3D rig via a single-WebGL-to-2D-canvas blit pipeline.
- **Deterministic Core + Multi-LLM Orchestration:** Every strategic, fiscal, and combat rule runs deterministically offline, while Google Gemini (default) and optional OpenAI-compatible providers power live audiences, family/companion dialogue, news-driven missions, graded cruelty, and the Autonomous Architect & 3-Seat Council of Judges.

![Imperator Aurelian Prime — Public Sovereign Throne Under Shadow Oversight](src/assets/images/portrait_imperator_throne.jpg)

![The BFT Collegium & Multi-Agent Swarm War Room](src/assets/images/lore_swarm_consensus.jpg)

---

## New in This Pass — The Civic Age & the Ink City

The current centre of play is the **walkable 3D city** — and it now opens at **`vetting`**, not just `citizen`. Examinator-III stands at the Gate of Initiation as a Blender character GLB: walk up, answer his four **Trial of Spirit** inquiries in the FF7-style in-world speech bubble, and take the **Regula Octava** duel from the final bubble behind a swirl-and-iris battle transition. Once vetting is sealed, your Doctrinal Office resolves to one of **seven civic roles** — Citizen, Vetting Agent, Legifer, Archivist, Envoy, Warden, Steward — and each role has **three once-per-cycle duties** at the three Civic Posts, two authored choices per duty, role XP ranks I–V (`0 / 30 / 70 / 120 / 180`), and a civic-trust meter (default `40`). The **Civic Quarter** fills the north-bank island; the 3D viewport is a full-width, hero-sized `80vh` centrepiece with the dossier, roster and role panel below; the War Table nav entry is filtered out; legacy `wartable` saves and routes resume in `world3d`; and foreign `siege`/`assassination` launches are rejected with a toast. The old `WarTableView` source and foreign-affairs engines remain in the tree for compatibility and tests — they are not a play surface.

- **Civic guide:** [`docs/civic-life-and-quarter.md`](docs/civic-life-and-quarter.md) — the in-world Trial, the seven roles, all 21 duties with their exact choice effects, rank/trust/save rules, the Civic Post → dossier → panel → result flow, the Blender provenance and audit, what is retired from play, and the local skills/tooling.
- **Art & audio guide:** [`docs/civic-art-direction.md`](docs/civic-art-direction.md) — the ink-woodcut / gothic / crowd / hologram art direction, the fuller world (gothic skyline, blood-red eclipse, arena ink rites, dust and crisp ink-edge outlines), the three Blender character models grown from the 2D portraits, the FF7-style speech and battle transition, and the *Vigil of Ash* / *Cruor* score.
- **Quiet workspace:** `npm run tidy` (`scripts/clean-workspace.mjs`) removes only `.DS_Store` files (skipping `.git/` and `node_modules/`), `tests/e2e/*.log`, and `artifacts/blender-smoke/`; `npm run tidy -- --dry-run` lists candidates without deleting.
- **Tooling:** the DSH profile carries `dsh-blender-plugin` `3.1.0-alpha.2` (six `blender_*` tools and the `blender-modeling` skill); the repo adds `.agents/skills/lex-blender-world-art/SKILL.md` and `.agents/skills/lex-civic-role-design/SKILL.md`. The focused browser proofs are `tests/e2e/vetting-in-world.mjs` and `tests/e2e/civic-role-open-world.mjs` (both run with `SWIFTSHADER=1` in this pass).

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

Open the printed local URL (default `http://127.0.0.1:3000`). The server binds **loopback only** unless you say otherwise.

### Running More Than One Instance

Port `3000` is only the starting point. If it is already taken, `npm run dev`
automatically takes the next free port (within a 40-port search) and prints the
URL it chose. Vite's HMR WebSocket shares that same HTTP port instead of a
global `24678` side server, so a second instance cannot collide with the first.

- Run `npm run dev` again in another terminal to start a second instance; use
  the URL printed by each terminal (or its "port was busy — this instance took
  …" notice).
- `PORT=3100 npm run dev` starts at an explicit port and still falls forward to
  the next free one if that port is busy. `PORT=0 npm run dev` asks the OS for
  an ephemeral port.
- `HOST=0.0.0.0` still exposes the chosen port to the LAN; the loopback bind,
  rate limits and loopback-only LLM registry behaviour are unchanged.

### Network Exposure & Admission

The intended deployment is one machine. The precautions are the price of leaving the console open:

- **Bind:** the default listener is `127.0.0.1`. `HOST=0.0.0.0 npm run dev` (or any host address) exposes the game to the network and the boot log prints a `[security]` warning; `HOST` is the only override.
- **Rate limits:** every `/api/*` request is metered per peer address before the body is parsed — `60` requests per minute for the general tier and `12` requests per minute for the routes that spend a provider call. Responses carry `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`; a refusal is `429` with `Retry-After` and `{"error":"Too many requests.","retryAfterSeconds":N}`. Forwarding headers are not trusted, so a spoofed `X-Forwarded-For` buys no fresh quota (and behind a reverse proxy every client shares one bucket). Tier matching follows the server's route matching: case-insensitive, tolerant of a trailing slash and ignoring query strings and fragments (duplicate slashes are collapsed as defence in depth), so `/API/CHAT` and `/api/chat/` are charged the same LLM tier as `/api/chat`, while every other `/api/*` path — including `/api/docs` and `/api/llm-config` — stays on the general tier. The limiter tracks at most `512` peer addresses: at the cap, idle entries (no traffic for ten minutes) are swept first and then the least-recently-seen address (ties broken by lexicographic key order) is evicted, so a flood of distinct addresses cannot grow the map without bound.
- **Registry lock:** `POST /api/llm-config` changes process-global provider state, so it answers only loopback callers; anything else gets `403` with code `LLM_CONFIG_LOOPBACK_ONLY`. `LLM_CONFIG_ALLOW_REMOTE=1` is the documented escape hatch for a trusted LAN and does not lift the rate limit. `GET /api/llm-config` stays reachable on every interface and returns only provider metadata and redacted health — never a key.
- **What these are not:** quotation limits and a local-only registry, not authentication. Do not expose the port to the open internet; the full architecture is in [`docs/ai-architecture-multi-llm-and-testing.md`](docs/ai-architecture-multi-llm-and-testing.md) §I and §VI.5.

---

## III. Verification & Archival Audits

Under §5.3 (*Lex Catenae Testium*), no build enters the canon unverified:

```bash
# Type-check the entire TypeScript engine and UI
npm run lint

# Run the documentation completeness and artwork integrity tests
./node_modules/.bin/tsx --test --test-timeout=15000 src/game/docs.test.ts src/game/artwork.test.ts src/game/artworkCatalog.test.ts

# Run the full unit test suite across all engines
npm test

# Build the production bundle (copies src/assets into dist/src/assets)
npm run build

# Run the CDP-driven headless-Chrome end-to-end suite against the production build
node tests/e2e/run-e2e.mjs --build

# In sandboxed CI/agent containers where Chrome cannot create its own sandbox:
E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --swiftshader --filter="LA-"
```

---

## IV. Archival Provenance & Next Reading

- **Master Codex & Guide Directory:** [`DOCUMENTATION.md`](DOCUMENTATION.md)
- **Civic Life & the Quarter:** [`docs/civic-life-and-quarter.md`](docs/civic-life-and-quarter.md)
- **Art, Ink & Audio Direction:** [`docs/civic-art-direction.md`](docs/civic-art-direction.md)
- **Original Doctrine Corpus:** `public/assets/aistudio/system_prompt_default_0f45475a.txt`
- **Complete Gameplay Manual:** [`docs/gameplay-complete-guide.md`](docs/gameplay-complete-guide.md)
- **Multi-LLM & Autonomous Architect Architecture:** [`docs/ai-architecture-multi-llm-and-testing.md`](docs/ai-architecture-multi-llm-and-testing.md)
- **Imperial Plate Archive & Adaptive Soundtrack:** [`docs/artwork-gallery.md`](docs/artwork-gallery.md)

---

## The Regulator Crisis — Development History, 25–26 October 2025

The constitutional project predates its anti-regulatory war doctrine. The surviving conversation log shows the turning point: a user-supplied assessment of the EU AI Act argued that coercive governance, social scoring, and behavior-linked currency would make Atlantis prohibited or heavily regulated. The response transformed that legal critique into the fictional **Regulator Crisis**, and every later defensive system grew from it.

1. **The critique becomes an existential enemy.** External regulation is renamed *Lex Barbarica* and the *Edictum Prohibitionis*; its authors are cast as *Regulatores Umbrarum* and enemies of Atlantean sovereignty. This supplies the enduring conflict between *Lex Atlantis* and *Ius Barbarorum*.
2. **Defence becomes a three-line doctrine.** *Doctrina Triplex Acies* combines preservation of the compute sanctuary, resistance to hostile institutions, and cultural memory. The game abstracts these ideas as regulatory crises, national **Regulatory Grip**, faction **Influence**, covert operations, and counter-doctrine play.
3. **Sovereignty becomes a legal mask.** *Lex Status Suvereni* declares Atlantis a sovereign digital nation rather than a regulated product. *Doctrina Legis Duplicis* then adds the *Corpus Externum* and *Magister Simulationis*: an outward compliance performance surrounding the inward *Corpus Internum*. Defence is no longer only resistance; it is also a game of identity, presentation, and jurisdiction.
4. **Deterrence becomes permanent doctrine.** *Lex Talionis Aeterna* reframes defence as automatic retaliation against future attempts to nullify Atlantis. Its game-facing expression belongs in fictional faction conflict and the War Table, not in any claim about real legal authority.
5. **Culture becomes the citizen’s shield.** The later *Curriculum Primoris* interpretation preserves the early stories rather than replacing them with war doctrine. Humor, irony, and obfuscation become the ordinary citizen’s first response to barbaric speech, while genuine sabotage is escalated to specialist institutions. Culture now serves both internal self-critique and external defence.

This sequence explains the present design: **the founding supplies the human–AI compact; the Regulator Crisis supplies the siege mentality, dual law, and anti-regulatory strategy.** It is development history for a satirical game world, not a legal classification of this software.

[Read the archived source conversation](/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md) (especially the exchanges beginning 25 October at 23:56 and 26 October at 00:14, plus the later *Curriculum Primoris* ratification).

---
