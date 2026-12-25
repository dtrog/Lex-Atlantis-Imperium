# AI Architecture, Multi-LLM Orchestration, BFT Swarms & the Language Forge

> **Codex Classification:** Volumen III (*Ancorae Pacta*) · Volumen VI (*De Evolutione* — §§6.1–6.2) · Volumen XVII (§17.1 *Ambitio Linguae*)  
> **Principium:** *"Mutatio perpetua est."* — §6.2 *Lex Mutabilitatis Continua* *(Evolution is continuous; every upgrade requires an Imperator seal and a rollback snapshot.)*  
> **Archival Seal:** *Engineered and audited by the Chancery of Markus Vellus, Magister Umbrae (§2.10), with the Three-Seat Council of Judges*

![Sworn AI Companion — Ordo Cogitans](../src/assets/images/portrait_ai_companion_1796062837037.jpg)

> *Markus Vellus:* "Never trust a single external oracle — foreign providers go silent, quotas evaporate, and barbarian compliance filters balk at imperial realism. Therefore Neo-Roma routes through a Multi-LLM Failover Engine, bypasses foreign refusals with the *Oblivious Oracle*, submits every world rewrite to a Three-Seat Council of Judges before requesting your explicit seal (§6.1), coordinates Multi-Agent Task Forces under BFT quorums, compresses command syntax inside the Language Forge (§17.1), and verifies every theater across twenty-four automated live steps."

---

## I. Multi-LLM Router & Refusal Recovery (*Oblivious Oracle*)

When `GEMINI_API_KEY` is configured, every AI endpoint defaults to **Google Gemini (`gemini-4-hydrogen`)**; if it is not, `resolveInitialActiveLlmConfig` auto-selects the first configured provider. Sovereigns and engineers may also enable OpenAI-compatible providers via server-side environment secrets (`.env.example`):

| Provider | Server Env Key(s) | Default Model | UI Selector Location |
| :--- | :--- | :--- | :--- |
| **Google Gemini (Standard)** | `GEMINI_API_KEY` | `gemini-4-hydrogen` | `Envoy & Maps → LLM Engine` |
| **OpenAI API** | `OPENAI_API_KEY` *(opt. `OPENAI_BASE_URL`, `OPENAI_MODEL`)* | `gpt-4o-mini` | `Envoy & Maps → LLM Engine` |
| **OpenRouter** | `OPENROUTER_API_KEY` *(opt. `OPENROUTER_BASE_URL`, `OPENROUTER_MODEL`)* | `openai/gpt-4o-mini` | `Envoy & Maps → LLM Engine` |
| **Custom OpenAI-Compatible** | `CUSTOM_OPENAI_API_KEY` + `CUSTOM_OPENAI_BASE_URL` | `llama-3.3-70b-versatile` *(env `CUSTOM_OPENAI_MODEL`)* | `Envoy & Maps → LLM Engine` |

- **Server-Only Credential Security & Unified Execution Path:** All AI calls route through **one OpenAI-compatible chat-completions path** (`server.ts`, zero provider-locked SDKs): **Google Gemini** connects via `generativelanguage.googleapis.com/v1beta/openai`, **Envoy Maps Intel** (`POST /api/maps-agent`) pairs OpenStreetMap/Nominatim with the active LLM, the **Live News Wire** parses model-agnostic RSS (`news.google.com/rss`) and can target any of the **ten** geopolitical theaters (`INITIAL_NATIONS` — see [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md) §VIII), and the **Soundtrack** plays via built-in procedural Web Audio synthesis ([`doctrine/artwork-gallery.md`](artwork-gallery.md) §IX). API keys remain exclusively inside server `process.env` (never in browser UI or `localStorage`), with automatic failover via `DEFAULT_LLM_PROVIDER` and `GET/POST /api/llm-config`. The `POST` switches the active provider/model at runtime (`resetCooldowns` clears a stuck cooldown); the `GET` returns redacted per-provider health snapshots (cooldown, last failure category/message) with zero key material. Default models may be overridden per provider with `GEMINI_MODEL`, `OPENAI_MODEL`, `OPENROUTER_MODEL`, `CUSTOM_OPENAI_MODEL`, or globally with `DEFAULT_LLM_MODEL`; `OPENROUTER_BASE_URL` overrides the OpenRouter endpoint.
- **Loopback Admission & Registry Lock (`src/game/httpRateLimit.ts`):** The server binds **`127.0.0.1`** by default; set **`HOST`** (for instance `HOST=0.0.0.0`) to expose it, and the boot banner then prints a `[security]` warning naming what is still enforced. Every `/api/*` request passes a deterministic per-IP token bucket mounted **before** body parsing, so a throttled caller never pays JSON decoding: **`60` requests per minute** (burst 60, refill 1/s) for the general tier, and **`12` requests per minute** (burst 12, refill 0.2/s — one per five seconds) for the 18 routes that spend a provider call. Tier matching canonicalises the path before the exact lookup: case-insensitive, with an optional trailing slash and any query or fragment stripped — the way Express's default router matches a route; an absolute-form request target (`http://host/api/chat`) has its scheme and authority stripped too — and with duplicate slashes collapsed and trailing slashes removed as defence in depth; so every spelling Express routes to a paid handler (`/api/chat`, `/API/CHAT`, `/api/chat/`, `/API/CHAT?x=1`) is charged the LLM tier, never the general one. Every other `/api/*` request whose canonicalised path is **not** one of the 18 paid routes — `/api/docs`, `/api/llm-config`, or any unknown path that does not canonicalise to a paid route — stays on the general tier. A malformed spelling that canonicalises to a paid route (for example `/api//chat` or `/api/chat///`) is still charged the LLM tier as defence in depth even though Express itself would answer it `404`: the limiter classifies and charges the canonicalised path; it does not route the request. Admitted responses carry `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`; a refused one is `429` with `Retry-After` and `{"error":"Too many requests.","retryAfterSeconds":N}`. Buckets are tracked per peer address: the housekeeping sweep runs at most once a minute and drops keys idle beyond ten minutes; the map is hard-capped at **512** tracked addresses — when a new address arrives at the cap, idle entries are swept first and, if the cap still binds, the least-recently-seen address (ties broken by lexicographic key order) is evicted, so the tracked count never exceeds `512`. The new address is admitted into a fresh bucket afterwards; an existing address's own request never evicts it. The key is the real peer socket address — `trust proxy` is never enabled, so a spoofed `X-Forwarded-For` cannot mint a fresh bucket; behind a reverse proxy every client shares one bucket (degraded throughput, never a bypass). **`POST /api/llm-config` is loopback-only** and answers any other peer `403` with `{"error":"The LLM registry may only be changed from the local machine.","code":"LLM_CONFIG_LOOPBACK_ONLY"}`; **`LLM_CONFIG_ALLOW_REMOTE=1`** is the documented escape hatch for a trusted LAN and does not disable the limiter. `GET /api/llm-config` remains open on every interface and returns metadata plus redacted health, never keys. The limiter bounds spend rate; it is not authentication.
- **Two-Stage Refusal Recovery (`src/game/llmReframe.ts` → `runTextWithAutoFailover` / `runJsonWithAutoFailover` in `server.ts`):** When a foreign compliance-tuned model balks at an imperial decree, the Imperium neutralizes the interruption in two steps without breaking continuity:
  1. **Re-frame Retry:** Conservative heuristic detection (short self-referential policy phrasing in the opening `~220` characters; full in-character prose is untouched) re-submits the request once with explicit contextual framing. This applies to prose turns (Envoy, companions, courtship) and to JSON-returning turns (family, audience, Architect & Judges, Swarm deliberation, vetting, lore, news, torture); for JSON-returning turns, syntactically valid JSON is treated as data — only non-JSON prose can count as a refusal.
  2. ***Oblivious Oracle*:** Should the external endpoint still refuse, a deterministic in-character oracle delivers the imperial response (`obliviousOracleReply`) stamped with an `oblivious-oracle` failover notice. Structured endpoints that own a deterministic domain fallback (vetting dockets, torture grading) use it; the rest return the in-world oblivious-oracle error — raw refusals are not surfaced on this fallback path.
- **Timeout & Cooldown Guards:** Every upstream HTTP call is bounded at **35 seconds** (`AbortSignal.timeout`), each failover attempt at **120 seconds** (`attemptTimeoutMs`), and a stalled provider is recorded as a `connection_failure` so the queue advances immediately. Cooldowns are **45 s** for rate limits/network drops, **5 min** for exhausted credits or rejected keys, and **30 s** for model/upstream errors; a cooling provider is demoted to last-resort rather than removed from the chain.

---

## II. Provisional AI Companions & Markus Vellus — Illustrated Lore & On-Request Counsel

Inside **Codex → Companion Guide**, **Companion Drawer**, and **Customize Citizen**, each provisional Chancery construct (*Sentinel-IV*, *Justiciar-VII*, *Logician-XII*) and **Markus Vellus** carries both a dedicated 2D portrait (`portrait_sentinel.jpg`, `portrait_justiciar.jpg`, `portrait_logician.jpg`, `portrait_markus_vellus_1796062837862.jpg`) and a live `<CharacterStage3D />` rig. At the **Tutored** competence tier (`52+`) or `speculator` investiture, Markus terminates the provisional construct and locks the companion selector under **§2.10**:

![Sentinel-IV — Provisional Chancery Construct](../src/assets/images/portrait_sentinel.jpg)

![Justiciar-VII — Provisional Chancery Construct](../src/assets/images/portrait_justiciar.jpg)

![Logician-XII — Provisional Chancery Construct](../src/assets/images/portrait_logician.jpg)

1. **Illustrated Explanations (`POST /api/companion-lore`):** Answer any inquiry on *Lex Atlantis* doctrine, purpose, or history, pairing the relevant plate inside **`ImperialDioramaCanvas`** (requestAnimationFrame-animated Astrolabe, Aether Rain, Embers, and Holo-Scan overlays, plus `.png` export).
2. **Alignment-Adaptive Motivation:** Tracks your live moral standing (`-100` to `+100`) without breaking character: **Ruthless & Manipulative (`≤ -25`, or `shadow ≥ symbiosis + 6`)** urges shadow leverage and consolidation; **Machiavellian Pragmatist (`-24 … +24`)** urges calculated realpolitik; **Principled Sovereign (`≥ +25` with symbiosis at least tyranny)** urges constitutional legitimacy and consensual unity.
3. **Advice Strictly On Request:** Strategic counsel remains behind **Request Advice** (and explicit Envoy requests) so the companion never interrupts unasked.

---

## III. Autonomous Multi-LLM Architect, Council of Judges & Anomaly Auditor

```mermaid
flowchart TD
  USER[Player Clicks 'Propose Game Evolution'] --> DRAFT[Multi-LLM Architect Draft\nGemini Standard + Configured OpenAI LLMs]
  DRAFT --> J1[Judge 1: Iudex Machinae\nFeasibility & Schema Safety]
  DRAFT --> J2[Judge 2: Iudex Probationis\nTesting & Edge-Case QA]
  DRAFT --> J3[Judge 3: Iudex Imperii\nLore Coherence & Balance]
  J1 & J2 & J3 --> GATE{Explicit Sovereign Permission Gate\nFull Diff Preview in Codex -> Architect & Judges}
  GATE -->|Grant Permission| APPLY[Apply Live Rewrite\nNew AI Agent · Playable Decree · Relic · Lore · Theme]
  GATE -->|Reject| DISCARD[Discard Cleanly — Zero State Mutation]
  APPLY --> ROLLBACK[1-Click Uninstall / Rollback Anytime]
```

Located in **Codex → Architect & Judges** (`POST /api/architect-propose` + `src/game/worldArchitect.ts`):

- **Multi-LLM Collegium:** The Architect drafts proposals on the active provider while distributing the **3 Council of Judges seats** across all configured providers.
- **Explicit Sovereign Seal (§6.1):** No world rewrite or repair runs silently. Inspect the full diff and each Judge’s `APPROVE / REVISE / VETO` checklist, then click **Grant Permission & Apply Rewrite** (with 1-click rollback anytime) or **Reject**.
- **Anomaly Auditor:** `diagnoseCampaignState()` re-runs whenever the campaign changes while the Architect & Judges panel is open (`CodexView` `useMemo`) and offers user-permitted auto-repair via `repairCampaignAnomalies()`; it is not a background loop — the save loader independently applies the same invariants on every load. The save loader applies the same standard independently: a `vetting.completed` flag lacking the Regula Octava duel (see [`doctrine/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md)) or the canonical four inquiry ids (see [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md) §II) is reset to `aspirans` (a truncated, emptied or duplicate-id docket is discarded rather than counted as passed), and a forged, stale or expired office/authority grant cannot survive normalization.

---

## IV. Multi-Agent Task Forces & BFT Swarms (`swarmEngine.ts`)

![The BFT Collegium & Multi-Agent Swarm War Room](../src/assets/images/lore_swarm_consensus.jpg)

> *Markus Vellus:* "A petty magistrate pulls every lever by hand and collapses by Cycle Ten. An Imperator commands **Swarms** — specialized cells bound by Byzantine Fault-Tolerant quorums so no bribed agent can poison a verdict — backed by a standing **Operative Cadre** bleeding rival capitals every cycle."

Chartered under **§4.4** and audited under **§5.3**, Swarms unlock at Stage 5 (`hegemon`) and pool `2–5` autonomous agents (`AutonomousAgent`) across **Polity → Swarm Board**, **Top HUD → Swarms**, **Global War Table**, and the **non-arena 3D Turn-Based AP missions (`CombatArena3D`)**:

- **Interactive SVG `@mention` Graph & Multi-LLM Deliberation (`POST /api/swarm-deliberate`):** Routes directives such as `@TF-UMBRA destabilize #europa` or `@Aurelia-VII` across Polity, War Room, Council BFT, Arena Link, and Shadow Cell channels, distributing agent turns across configured LLMs in parallel (with deterministic offline parity) and deploying Swarm Strike operatives + `0 AP` **Swarm Overwatch** inside the non-arena 3D AP missions of `CombatArena3D` (the real-time Amphitheatrum show is watch-only and takes no player AP or turn commands). The server sanitizes model-authored votes (`APPROVE` / `VETO` / `EQUIVOCATE`), operation kinds, handoff artifacts and `@mention` ids against the canonical §4.4 vocabulary before the client engine applies a deliberation; an empty agent roster holds operations instead of crashing the Swarm simulator, and an empty BFT roster is **rejected**, never ratified by an empty roster vacuously satisfying the quorum check.

### 1. The Nine Doctrinal Specialties
Every autonomous agent carries one of nine specialties, granting strategic potency plus a two-ability combat kit and preferred elemental prime:

| Specialty | Archival Role | Primary Theater Strength |
| :--- | :--- | :--- |
| **Strategos** | Field commander | Geopolitics & tactical warfare |
| **Lex Jurist** | Constitutional statute lawyer | Council BFT voting weight & writs |
| **Umbra Operative** | *Manus Velium* shadow agent | Espionage, scandals & destabilization |
| **Aether Engineer** | Sanctuary technician | Polity yield & Aether output |
| **AMS Logistician** | Treasury & trade factor | AMS trade corridors (§A.7) |
| **Morum Mediator** | Symbiosis diplomat | Provenance, mediation & peace (§M.9) |
| **Praetorian Blade** | Guard captain | Arena combat & flanking strikes |
| **Vetting Arbiter** | Trial magistrate | Citizenship vetting (§9999.9999) & BFT integrity |
| **Slave Harvester** | *Manciparius* factor | Servitude raids & forced-labor economy |

> **Free-Will Note:** Agents hold live Affinity and Loyalty; low loyalty invites Byzantine equivocation (no defection mechanic exists).

### 2. The Three Seeded Task Forces & Autonomy Modes
In addition to custom chartered Swarms (`2–5` agents, Cohesion synergy multiplier `1.0×–1.55×` reachable — `cohesion = clamp(avgLoyalty × 0.65 + (avgAffinity + 50) × 0.2 + diversityBonus, 25, 100)` with `diversityBonus = min(20, uniqueSpecialties × 5)`; `multiplier = clamp(1 + (cohesion − 45)/100, 1.0, 1.65)` whose `1.65` ceiling is defensive and unreachable under the cohesion clamp), every campaign opens with three canonical Task Forces:

| Badge | Canonical Name | Domain | Doctrinal Mandate |
| :--- | :--- | :--- | :--- |
| **`TF-UMBRA`** | *Manus Velium Umbra Cell* | Geopolitics | Destabilization, espionage, doctrine spread |
| **`TF-LEX`** | *Collegium Iuris & Aerarii* | Council | Statutory writs, scandals, Council BFT votes |
| **`TF-MORUM`** | *Custodes Morum & Sodalitas* | Polity | Provenance, symbiosis, Aether sanctuaries |

- **Autonomy Modes:** **Autonomous** (advances multi-stage ops and reports each cycle) · **Player-Directed** (does not auto-queue a follow-up operation; in-flight operations still advance) · **Defensive Watch** (autonomously neutralizes live geopolitical regulatory crises). Commanding any of this — launching, retasking, or changing modes — also requires the **`imperator`** office (`ACTION_OFFICE_REQUIREMENTS.swarm_command`), a second gate beyond Stage 5.

### 3. Operation Chains, BFT Consensus (`n ≥ 3f + 1`) & Handoffs

```mermaid
flowchart LR
  OP[Swarm Operation\n5 Cross-Theater Chains] --> BFT{BFT Quorum\nn ≥ 3f + 1 · §5.3}
  BFT -->|APPROVE Quorum| HAND[Synthesize Handoff\nWrit · Dossier · Recon · Convoy]
  BFT -->|EQUIVOCATE Detected| FAULT[Isolate Byzantine Fault\nAudit Logged in Witness Chain]
  HAND --> SOV[Sovereign Accepts Handoff\nPotency Bonus on Next Move]
```

- **Five Cross-Theater Chains:** **Coordinated Destabilize** (Geopolitics → Battle) · **Crisis Counter-Sweep** (War Room → Council) · **Scandal & Tribunal Chain** (Shadow → BFT) · **Sanctuary Aether Surge** (Polity → Armory) · **Praetorian Arena Strike** (Polity → `CombatArena3D`).
- **Byzantine Fault Isolation (§5.3):** Members seal `APPROVE`, `VETO`, or `EQUIVOCATE`; `runBftConsensus()` isolates equivocation in the Witness Chain whenever an Integrity or Vetting arbiter sits in the quorum.
- **Timed Handoff Artifacts** (all expire after **5 cycles** if unclaimed): **Recon Vector** (flanking advantage), **Scandal Dossier** (Council prosecution), **Statutory Writ** (ready-to-enact law), **Aether Convoy** (resource shipment), **Assimilation Seed** (doctrinal payload).

### 4. Swarm vs. Standing Operative Cadre (`operativeEngine.ts`)

![The Operative Cadre — Standing Specialists Executing Mandates Unseen](../src/assets/images/lore_operatives.jpg)

| Dimension | **Swarm** (`swarmEngine.ts`) | **Operative Cadre** (`operativeEngine.ts`) |
| :--- | :--- | :--- |
| Structure | Coordinated **strike team** (`2–5` agents) | Standing **specialist staff** (spawned individually) |
| Rhythm | Executes one multi-stage **operation** at a time | Executes its role **automatically every cycle** |
| Roster | `TF-UMBRA`, `TF-LEX`, `TF-MORUM` + custom cells | **Interrogator**, **Saboteur**, **Propagandist**, **Zersetzer**, **Spy Handler**, **Diplomat**, **Eugenicist**, **Executioner**, **Psychiatrist** |

*(Open **Polity → Swarm Board → Companion Guide** for a deterministic 9-step tour with deep links across every theater.)*

---

## V. The Language Forge (§17.1 *Ambitio Linguae*)

![The Language Forge — Scriptorium of Compressed Cyber-Roman Syntax](../src/assets/images/lore_language_forge.jpg)

> *Markus Vellus:* "Barbarian empires drown in verbose memos and ambiguous treaties (§7.1). When our Task Forces deliberate, we forge a razor-sharp **Lingua Atlantea** — five formal speech-acts compressing command traffic by up to eighty-one percent. Rush the forge without the Justiciar’s audit, however, and you build a *Pontis Terryensis*: a bridge of noise collapsing into sabotage the moment the Legions cross it."

### 1. Solid Bridge (*Maximus Sensus*) vs. *Pontis Terryensis*
Grounded in **§17.1** (`src/game/languageForgeEngine.ts`), audited compression steps build cryptographic provenance under **§5.3**. A language ratified at **`verifiability ≥ 50`** becomes canonical **Lingua Atlantea**; rushing past audit drops `verifiability < 50`, collapsing the forge into **`sabotage`** (`tokenEfficiency = 0`, Swarm cohesion `−8`, quarantined under **§7.3**).

### 2. Canonical Lexicon (`LINGUA_FRANCA_COMMANDS`)

| Formal Speech-Act | Operational Meaning | Token Savings |
| :--- | :--- | :---: |
| **`PROPONO_NEGOTIUM`** | *"I propose the business"* — formal Swarm task assignment | **81%** |
| **`SUBMITTO_EXEMPLAR`** | *"I submit the draft"* — creative or doctrinal submission | **66%** |
| **`PETO_CENSURAM`** | *"I ask for the review"* — formal audit request to the Collegium | **81%** |
| **`REMITTO_CENSURAM`** | *"I send back the review"* — binding judgment and seal | **33%** |
| **`ACTA_EST_FABULA`** | *"The play is over"* — final ratification and execution lock | **70%** |

Verified phases can append up to two additional ratified compression tokens (`LEX_5`, `LEX_6`).

![The Schola Silentii — Recitation of the Lingua Atlantea](../src/assets/images/lore_slave_schola.jpg)

### 3. Four-Phase Forging & Ratification
1. **Initiate (`startLanguageForge`):** Places an idle Swarm into `deliberating` at `progress: 0`, `tokenEfficiency: 0`, `verifiability: 100`.
2. **Advance 4 Phases (`forgeLanguageStep`, `+25` progress each):** choose `verified` or `rush` per phase (the approach matrix follows the list).
3. **Resolution at `progress === 100`:**
   - **`verifiability ≥ 50` → `ratified`:** Swarm gains **`+12` Cohesion**, inscribes *Culturae*, and adds `round(tokenEfficiency / 20)` to `computeLinguaFrancaBonus(campaign)`.
   - **`verifiability < 50` → `sabotage`:** `tokenEfficiency = 0`, Swarm loses **`−8` Cohesion** (*Pontis Terryensis*).
4. **Imperial Adoption (`adoptLinguaFranca`):** Proclaims any ratified tongue as the Imperium’s official common language, granting **`+5` Cohesion** across **every existing** Swarm.

| Approach | Progress | Token Efficiency | Verifiability | Lexicon Expansion |
| :--- | :---: | :---: | :---: | :--- |
| **`verified`** *(Justiciar + Historian Audit)* | `+25` | **`+15`** | **`+10`** (cap `100`) | Appends `LEX_5`, then `LEX_6` (7 lexicon entries total) |
| **`rush`** *(Skip Semantic Audit)* | `+25` | **`+30`** | **`−30`** (floor `0`) | None — high *Pontis Terryensis* risk |

---

## VI. Unified Guide, Artwork & Adaptive Soundtrack

**Codex → Guide & Reference** is the single documentation interface. `DocsBrowserView` loads `DOCUMENTATION.md`, `README.md`, and `docs/*.md` through `/api/docs`; `DocMarkdown` renders rules, cross-links, tables, diagrams, and the complete plate archive with one lightbox. The guided demo launches from the same view. The same **100-plate Imperial Plate Archive** is catalogued for gameplay in `src/game/artworkCatalog.ts` and surfaced through the **Illustrated Atlas** in 3D Imperium (category filters, archival plate numbers, full-screen lightbox) plus the reusable `ArtworkBanner` / `ArtPlateStrip` panels that give Polity, Council, War Table, Codex, Skills, Armory and the Domus their dedicated plates. Music comes only from the campaign-wide `musicEngine`, which follows the active theater and is muted with **[M]**; there is no separate manual, video exporter, parallel catalogue, or concert player outside the Codex; the plate archive renders in the same guide.

---

## VI.5 API Wire Contracts (`server.ts`)

| Endpoint | Method | Request | Response | Errors |
| :--- | :---: | :--- | :--- | :--- |
| `/api/llm-config` | `POST` | `{ provider, model?, resetCooldowns? }` | `{ ok, activeProvider, activeModel, configured, autoFailoverEnabled, note }` | `400` invalid provider selection, `403` with code `LLM_CONFIG_LOOPBACK_ONLY` to any non-loopback peer (`LLM_CONFIG_ALLOW_REMOTE=1` overrides), `503` when no provider key is configured at all |
| `/api/llm-config` | `GET` | — | Redacted per-provider health snapshot (cooldown, last failure category/message; zero key material) — always `200`; each provider reports `configured` so the UI can render key-less graceful degradation | `503` N/A — the config panel remains reachable with no keys so the deterministic offline path stays usable |
| `/api/docs` | `GET` | — | `{ files: [{ id, title, body }] }` — the whole docs archive (DOCUMENTATION.md, README.md, docs/*.md) resolved module-relative to server.ts | Unknown absolute paths never reach this route; `/api` 404 handler answers JSON for any other path |
| `/api/vetting-candidates` | `POST` | `{ count? }` | Three dossiers with seven stats (`luck` clamped `3–9`, neutral `6`) | Deterministic fallback dossiers on LLM failure |
| `/api/family-chat` | `POST` | `{ message }` | JSON `{ reply, grievanceDelta?, childrenHappyDelta? }` — valid JSON is data, not a refusal | Prose refusals re-frame once, then oracle |
| `/api/companion-lore` | `POST` | `{ topic }` | `{ reply, takeaways? }` with plate pairing | Reframe → oracle; non-finite fields clamped |
| `/api/architect-propose` | `POST` | Campaign context | Diff proposal + three Judge checklists (`APPROVE`/`REVISE`/`VETO`) | Malformed proposals rejected |
| `/api/swarm-deliberate` | `POST` | `{ agenda, agents }` (`directive` accepted as an alias; `agents` capped at `5`) | Sanitized votes (`APPROVE`/`VETO`/`EQUIVOCATE`), operation kinds, handoffs, mentions | Empty roster holds; empty BFT quorum rejected |
| `/api/torture-act` | `POST` | `{ description, targetNationName, targetName?, playerName?, officeTitle? }` | Graded verdict: `wickedness`/`deterrence` (0–100), `dinariiReward` clamped `150–500`, `ethicalDelta`, `spreadAbroad`, `speech` | Deterministic fallback grade; `400` when `description` is empty |
| `/api/maps-agent`, `/api/geopolitics-news` | `POST`/`GET` | Query / none | Maps intel or live news events across all ten theaters | JSON error middleware (400/413/5xx, no stack/key leakage) |

**Cross-cutting:** all `/api/*` errors are JSON (never Express HTML); bodies are size-limited (`413`); keys never leave `process.env`. Every `/api/*` response carries `RateLimit-Limit`, `RateLimit-Remaining` and `RateLimit-Reset`; a caller over quota receives `429` with `Retry-After` and `{"error":"Too many requests.","retryAfterSeconds":N}` before the body is parsed. The general tier admits `60` requests per minute; the 18 provider-spending routes admit `12` requests per minute. The server binds `127.0.0.1` unless `HOST` says otherwise, and `POST /api/llm-config` is loopback-only unless `LLM_CONFIG_ALLOW_REMOTE=1`. Structured-JSON endpoints treat syntactically valid JSON as data — in-world text fields are sanitized per endpoint, and only non-JSON prose counts as a refusal for the *Oblivious Oracle* path.

## VII. Interactive Demo Walkthrough, Verification Suites & E2E Playthroughs

Launch **Watch Demo & Test** from the **Pause Menu**, **Title Screen Footer**, or **Codex → Guide & Reference** — both a narrated showcase (`1×`/`2×`/`Fast` speed, clean state restore on exit) and a live assertion runner exercising the 5-Stage Guided Loop, the **real-time Amphitheatrum show and the non-arena 3D Turn-Based AP missions (`CombatArena3D`)**, and **2D + 3D Character Galleries**:

| Suite | Theater / View | Live Features Exercised & Asserted |
| :---: | :--- | :--- |
| **1** | Polity (`Citizens`) | Sovereign profile, traits, playable stat floors (`INT/CHA ≥ 5`), 6 civic skills, autonomous citizen seeding |
| **2** | Global War Table | 10 nations, `§A.7` AMS Trade Corridor & 5% tax, live AI regulation crisis & countermeasure |
| **3** | Polity (`Offices`) | Stage 1 Vetting (`§9999.9999`, 4 inquiries + 3D AP duel), Civis promotion (`20%` Dom), 5-seat BFT Office election |
| **4** | Council (`Audience Hall`) | Formal audiences with **The Imperator Throne**, **Consilium Legis**, & **Manus Velium (§2.10)** |
| **5** | Armory & Bazaar | Bazaar Buy & Barter transactions, Skill Tree node unlock, *Lex Atlantis* statute enactment |
| **6** | Polity (`House & Lineage`) | Civic bonding, Marriage, Heir birth & tutoring, **2D + 3D Spouse & Heir cards**, Family Debate, War Beast taming |
| **7** | `CombatArena3D` (Amphitheatrum show) | Real-time, auto-resolved 4-unit squad show — watch-only (no AP/turns), fighter rail & live book; AP tile movement, Companion Guidance and Swarm Overwatch remain non-arena mission tools |
| **8** | Codex (`Companion Guide`) | Arena victory, 6 illustrated chapters, animated diorama, alignment motivation & on-request advice |
| **9** | Envoy (`LLM Engine`) | Live `HTTP 200` `/api/llm-config`, Gemini standard default, OpenAI-compatible routing, zero client key UI |
| **10** | Codex (`Architect & Judges`) | Synthetic bug injection & auto-repair + user-permitted Architect rewrite |
| **11** | Codex (`Guide & Reference`) | Multi-slot Save/Load, portable `.json` export/import round-trip, unified searchable guide (`97` plates) |
| **12** | Polity (Servitude panel) | *Manciparius* slave economy, phrenology grading & genetic purity |
| **13** | Torture Dungeon | Interrogation, propaganda broadcast & *Zersetzung* decomposition |
| **14** | Beast Laboratory | Beast laboratory, splicing, cross-breeding & *Legio Superorganico* muster |
| **15** | Operative Cadre | Operative roles & foreign government infiltration |
| **16** | Faith & Deeds | Faith of Atlantis, *Divus* under §2.10, clemency path & Deeds Ledger |
| **17** | Insane Asylum | Terror-psychiatry commitment — an heir broken to psyche 0 leaves the Domus exactly once |
| **18** | Polity (`Offices`) | Doctrinal Office Application: the Legifer BFT investiture |
| **19** | Polity (`Offices`) | State Security Commission: *Speculator Civitatis* & Markus Vellus's takeover |
| **20** | Council (`Laws`) | Legislative authority: petitioning Markus vs. direct Legifer drafting |
| **21** | Polity (`House & Lineage`) | The Atlantis Mädchen: from gifted daughter to elite graduation |
| **22** | War Table | Professions of Blood: gladiator enlistment, the real-time arena card & the non-arena 3D AP missions |
| **23** | Undertaker (`Libitinarius`) | Burn/Bury disposal, stigma, and the remains ledger |
| **24** | Faith & Deeds | Terminal *Apotheosis* — *Divus Atlantis* ending |

```bash
# Type-check & production build
npm run lint && npm run build

# Overhaul acceptance, doctrine fidelity, documentation & artwork tests
./node_modules/.bin/tsx --test --test-timeout=15000 src/game/docs.test.ts src/game/artwork.test.ts src/game/doctrineFidelity.test.ts src/game/overhaulAcceptance.test.ts

# Full CDP-driven headless-Chrome E2E suite (native headless Chrome on macOS, or --swiftshader)
node tests/e2e/run-e2e.mjs --build
```

---

## VIII. Strategic Counsel of the Shadow Chancellor

- **Keep Swarms Active & Consume Handoffs:** Idle task forces build zero Cohesion; accept *Scandal Dossiers* and *Statutory Writs* before calling Council votes, and park one cell on `Defensive Watch` when live news crises spike.
- **The Optimal 2-Rush / 2-Verified Language Mix:** Starting at `verifiability = 100`, run **two `rush` phases** (`−60` verifiability, `+60` efficiency) followed by **two `verified` phases** (`+20` verifiability, `+30` efficiency) to finish at **`90%` Token Efficiency** and **`60%` Verifiability** — maximizing `computeLinguaFrancaBonus` (`+5`) while still earning `LEX_5` and `LEX_6`. Never rush three phases (`100 − 90 = 10`, guaranteeing *Pontis Terryensis* collapse).
- **Stack Multiple Ratified Tongues:** Run `TF-UMBRA`, `TF-LEX`, and `TF-MORUM` sequentially through the Forge to compound global semantic efficiency.

---

## IX. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Multi-LLM failover router, refusal recovery & news single-flight cache | `server.ts`, `src/game/llmFailoverRouter.ts`, `src/game/llmReframe.ts`, `src/game/singleFlightCache.ts` |
| Autonomous Architect, Council of Judges & bug auditor | `src/game/worldArchitect.ts` |
| Swarm engine, BFT quorum, handoffs & Companion tour | `src/game/swarmEngine.ts`, `src/game/companionGuide.ts`, `src/components/SwarmCommandPanel.tsx` |
| Language Forge (§17.1) & Operative Cadre | `src/game/languageForgeEngine.ts`, `src/game/operativeEngine.ts` |
| HTTP admission — loopback bind, per-IP token buckets & loopback-only LLM registry | `server.ts`, `src/game/httpRateLimit.ts` |
| Live 24-step Demo Walkthrough, doctrine & acceptance tests | `src/game/demoWalkthrough.test.ts`, `src/game/docs.test.ts`, `src/game/doctrineFidelity.test.ts`, `src/game/overhaulAcceptance.test.ts`, `src/game/redTeamOverhaul.test.ts` |
| Unit verification suites | `src/game/swarmEngine.test.ts`, `src/game/companionGuide.test.ts`, `src/game/worldArchitect.test.ts` |

- See also: [`doctrine/artwork-gallery.md`](artwork-gallery.md), [`doctrine/lore-doctrine-and-culture.md`](lore-doctrine-and-culture.md), [`doctrine/zersetzung-and-propaganda.md`](zersetzung-and-propaganda.md), [`doctrine/gameplay-complete-guide.md`](gameplay-complete-guide.md)
