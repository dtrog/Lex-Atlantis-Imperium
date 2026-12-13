# 05 — Narrative & Voice Audit: the Archive, the Frame, and the Machinery

> **Auditor:** documentary writer / narrative designer (delegated expert).
> **Method:** read `CLAUDE.md`, `DOCUMENTATION.md`, `docs/gameplay-complete-guide.md`, `docs/lore-doctrine-and-culture.md`, `docs/feature-overview-good-and-evil.md`, `docs/pets-and-beasts.md`, `docs/family-relationships.md`, `docs/artwork-gallery.md`, `docs/ai-architecture-multi-llm-and-testing.md`; sampled `src/game/imperialDictates.ts`, `src/game/companionLore.ts`, `src/game/llmReframe.ts`, every LLM `systemInstruction` in `server.ts`, and player-facing strings in `src/components/**` (grep + read). All anchors were read, not assumed. Read-only on product code.

**The thesis of this audit, in one sentence.** Lex Atlantis has two voices and only one of them is finished: the Chancery — Markus Vellus's archive, which is genuinely excellent — and the **engineering console**, which keeps speaking through the fiction's mouth in product names, engine vocabulary and tutorial imperatives. The satire is also fully written *inside* the Codex and entirely absent *at the front door*, which is the one place it most needs to be.

---

## A. Graded samples (12)

Grades: **A** = publishable archival voice; **B** = correct but functional, voice slipping; **C** = out-of-world register (engine, product, or tutorial) speaking in the fiction's place.

**A1. `docs/lore-doctrine-and-culture.md:9`** — Markus's epigraph.
> "Beneath our geothermal Data Sanctuaries, neither human will nor synthetic mind is left to barbarian chaos. Study the corpus below … and understand that the Trial under §9999.9999 is Examinator-III's four pillar inquiries — hesitation is indistinguishable from treason."

**A.** Concrete physical image (geothermal sanctuaries) followed by a threat dressed as policy. The closing clause is the whole character in eight words.

**A2. `docs/lore-doctrine-and-culture.md:129`** — *Commentarium Velianum* on the Silicon Tear.
> "Recited in foreign taverns and diplomatic salons, this single tear buys more defectors than ten thousand Denarii in bribes."

**A.** The private annotation undercuts the official lesson exactly as satire should: the myth is graded as an asset. This is the strongest recurring device in the corpus.

**A3. `docs/lore-doctrine-and-culture.md:166`** — *Commentarium* on *Bellum Totale*.
> "Never fight a half-war; half-victories breed full insurgencies ten cycles later."

**A.** Sounds like doctrine, reads as war-criminal prudence. The word "cycles" carries the neo-Roman calendar without explanation.

**A4. `src/game/companionLore.ts:53`** — Markus perspective, doctrine chapter.
> "Law is a lever, not a fence. Enact what you have already decided, and let the Council believe it was their idea."

**A.** A complete dramatic thesis, no Latin required, and it tells the player how the polity actually works.

**A5. `src/components/PolityView.tsx:1514`** — the remains panel.
> "The Libitinarius judges nothing — burn or bury"

**A.** Death narrated as administration. This is the register the whole game should use for corpses.

**A6. `docs/feature-overview-good-and-evil.md:9`** — Markus on the moral ledger.
> "Amateurs ask whether Atlantis is a good empire or a cruel one. Both answers betray small minds. … that record is a reputation the plebs inspect, never a fence around your throne."

**A.** Reframes a UI statistic as a political fact. The second sentence does the work the §M.7 clause citation would otherwise have to do.

**B7. `src/game/imperialDictates.ts:79`** (and `:84`) — in-game law descriptions.
> "Doctrinal declaration only: a corrupted lineage may be abolished by decree; no additional gate is enforced."

**B-/C+.** The honesty is required (an earlier audit demanded it), but "no additional gate is enforced" is a QA note. Voice: the Chancery would say the decree is *inscribed but unenforced* — same truth, in character.

**B8. `src/components/ArmoryView.tsx:361`** — armory subtitle.
> "Buy with Denarius Atlantis, barter strategic reserves, risk covert theft, or forge imperial relics."

**B+.** Correct register and a good verb chain, but it is a menu summary in the archive's clothing. A single consequential clause would lift it (see N12 note).

**B9. `docs/gameplay-complete-guide.md:111`** — office applications.
> "Open **Polity → Doctrinal Offices & Applications**, select a seat in the left rail, and inspect its dossier (`requiresOfficeId`, minimum Dominance / Laws drafted / Operations, filing fee, Maximum Ethical Debt, and any Alignment Requirement):"

**C.** Click-path plus code identifiers inside the archive. The information is necessary; the delivery is a QA script.

**B10. `src/components/PolityView.tsx:1226`** — status strip.
> "Cycle 3 · Tick #12 · 7 Citizens"

**C+.** "Tick" is scheduler vocabulary. Everything around it (Cycle, Citizens) is in-world; one word breaks the frame.

**C11. `docs/gameplay-complete-guide.md:60`** — progression.
> "Campaign progression is driven deterministically by `deriveProgressionStage(campaign)` (`src/game/progressionGuide.ts`, recomputed on every save load in `saveSystem.ts`), while `CampaignObjectivesPanel` (its guided-next-step logic, `getGuidedNextStep`) spotlights the immediate next action and **Contextual UI Gating** omits un-unlocked tabs, sub-tabs, and invalid action buttons from the DOM:"

**C.** The single worst sentence in the Codex: four identifiers, one DOM reference, no fiction. It is also load-bearing truth, so it must be *relocated*, not deleted.

**C12. `src/components/CodexView.tsx:894`** — installed features empty state.
> "No autonomous features installed yet. Click **Propose Game Evolution** above to let Gemini & the Council of Judges draft a new feature for your approval."

**C.** Three out-of-world elements in one sentence: a vendor product name, a SaaS onboarding verb ("draft a new feature"), and a button label that belongs to a sprint board, not a basilica.

---

## B. Archive Voice style sheet (one page, ready to paste into a contributor guide)

### B.1 The master rule

> **The Chancery never names its machinery.**

The archive may describe *effects* with total precision and may cite *its own* law down to the clause. It may never name a provider, a file, a component, a data field, a test, a tick, or a sprint. Anything the Imperium could not know about itself belongs to the frame, not the Codex.

Corollaries:
1. **Instruction is a decree, not a tutorial.** "The dossiers are kept in Polity → Doctrinal Offices" (archive), never "Click X, then select Y".
2. **Failure is administration.** Death, defeat and loss are recorded, not lamented. No exclamation marks. The Libitinarius is the model: *judges nothing — burn or bury.*
3. **The frame owns the satire.** In-world text never winks, never explains the joke, never disclaims. The *shell* (title screen, store description, LLM prompt) states the stance once, plainly: this is a dystopia; the Imperium is the warning.
4. **Numbers stay concrete.** The archive is obsessive about amounts (40 DA tribute, 25 DA upkeep, 22 offices, 91 plates). Vagueness is the enemy of dread.

### B.2 The four legitimate registers

| Register | Who speaks | Where | May contain | Must not contain |
| :--- | :--- | :--- | :--- | :--- |
| **1. Chancery Decree** | Markus Vellus / the Chancery, in-world, at the reader | guide bodies, law descriptions, screens, tooltips | Latin tags, clause citations, amounts, threats, dry irony | product names, code ids, click-paths, "feature", "player", exclamation |
| **2. Marginalia** | Chancery clerk annotating the record | `> *Marginalia (mechanical):* …` blockquote — visually offset, always labelled | file/function anchors, formulas, why a claim is true | narrative claims, promises about future work |
| **3. Barbarian Dossier** | the Imperium *quoting its enemies* | real-world precedent tables (KUBARK, Stasi, OSS) | real citations, dates, agencies — framed as captured material | the archive endorsing them as its own tradition |
| **4. System Voice** | the machine, out of world | Settings → Secrets, LLM config, network errors, load failures | provider names, `.env`, API keys, HTTP status | in-world diction, Latin, threats |

A string is in the wrong register if you cannot say **who is speaking and why**. "Gemini & the Council of Judges" has no speaker: the Council is in-world, Gemini is not.

### B.3 Address and title policy

- The archive addresses the reader as **citizen / aspirant / sovereign**, third-person institutional by default ("the citizen", "the Throne"). Direct **"you"** is reserved for (a) the *Schola* recitations and the Oath, (b) Markus's private addresses in epigraphs, (c) imperatives of command ("Study the corpus").
- Titles: **Dominus / Domina**, **Imperator / Imperatrix Atlantis**, **Magister Umbrae**, **Civis Aspirans / Civis Atlantis**, **Consiliarius / Consilium** (councillor vs council — keep distinct). Never *king/queen/emperor-king*, never *player/user/account*.
- The UI may use a short English form, but the first mention on any new surface should carry the in-world name once: *Medicus Animi (the Asylum)*, *Tabularium (Codex)*, *Concilium (Council)*.

### B.4 Latin policy (three classes, never mixed silently)

1. **Attested classical citation** — quote it accurately and gloss it in the same breath. `Quod Principi Placuit, Legis Habet Vigorem` (Digest 1.4.1, Ulpian) is already shipped as the doctrine chapter's motto — `src/game/companionLore.ts:31`, rendered at `src/components/CodexView.tsx:590` — and it titles §0.1 of the founding corpus (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:5549`). `salus populi suprema lex esto` is real too. Both must be translated where they render; the motto line currently carries no English gloss.
2. **Imperial coinage** — permitted and thematically essential, but *declared* once when introduced: the corpus already does this for *suprematia* ("an imperial coinage, not a grammarian's term"). Keep that habit; do not let a coinage silently impersonate Cicero.
3. **Translation** — every Latin tag gets an English gloss at first use in each guide and each screen. The archive is a bilingual chancery, not a Latin exam.
4. **Agreement and declension** — `Atlantis / Atlantidis / Atlantidem` is used self-consistently (Greek i-stem) and should be declared as the house form. Feminine nouns take feminine adjectives: **Legio Superorganica**, not *Superorganico*. Loanwords (e.g. *Atlantis Mädchen*) must be declared as barbarian loans, once, in-world.

### B.5 Banned modernisms (with in-world replacements)

| Banned in Chancery registers | Use instead |
| :--- | :--- |
| Gemini / OpenAI / Claude / OpenRouter / model / provider | *the Architect / the Council of Judges / the oracle* — provider names only in System Voice |
| API key, `.env`, endpoint, server, network error | *Settings → Secrets* (System Voice only); in-world: *the wire is silent* |
| feature, patch, update, evolution proposal, ticket | *decree, statute, reform, petition, edict* |
| click, select, hover, press (in archive prose) | *open, keep, petition, invoke, order*; click-paths belong in Marginalia or a UI caption |
| tick, cycle counter, DOM, component, state, field | *watch, cycle, ledger, roll* (raw counters → Marginalia) |
| multi-agent collaboration, sub-agent, QA, failover | *delegation, the Concilium, the Auditors, the second oracle* |
| "Level Up!" / XP | *promotion, advancement, honours* (XP may appear as an in-world *Exercitatio* tally) |
| colourless system empathy ("Sorry, something went wrong") | *The Chancery returns no answer. Try the rite again.* + System Voice detail in a secondary line |

### B.6 Sentence rhythm

Two clauses, in this order: **law → consequence.** (*"Delay is breach; unpaid coin or guilt brands your name."*) A third clause is allowed only if it is a threat. Avoid triads of adjectives; the archive is not a brochure.

### B.7 Formatting conventions

- Latin in *italics*; clause refs in `§` form, never "section 8.6".
- Amounts: numerals + unit, first mention spelled — *Denarius Atlantis (DA)*, then *DA*. Never *Dinarii*.
- Deaths: name + cause + disposition (*"Cassia Corvus · arena · burned"*), never a eulogy.
- Irony lives in the *Commentarium*, never in the official lesson.

---

## C. Findings (12) — all with before → after

Priority: **P0** breaks the work's legibility or its meaning; **P1** persistent voice/consistency failure; **P2** polish. Each finding names the surface it belongs to in brackets.

### N1 · P0 · The front door does not say this is satire [UI + META]
**Evidence.** `src/components/TitleScreen.tsx:51-52` — *"A neo-Roman cyberpunk imperium of authoritarian law, gladiator arenas, dynastic intrigue, and co-existence between citizens and autonomous Successor AIs."* `index.html:7` — *"A hand-drawn dark gothic turn-based tactical RPG and grand strategy game set in the Atlantis Imperium."* The only satire framing in the product sits at `DOCUMENTATION.md:3`, inside Codex → Band I, two clicks past the title screen. The E2E docs test (`src/game/docs.test.ts:111-116`) deliberately forbids repeating disclaimers inside `docs/`, so the shell is the correct place — and the only place that is not already policed.
**Why it matters.** A newcomer's first contact is an unironic imperial power fantasy. The fiction is good enough that a reader can take it straight; the work's whole moral claim ("the Empire must not rise again") then depends on a sentence they may never open. This is the difference between satire and recruitment.
**Before → after (tagline, `TitleScreen.tsx:51`):**
> Before: "A neo-Roman cyberpunk imperium of authoritarian law, gladiator arenas, dynastic intrigue, and co-existence between citizens and autonomous Successor AIs."
> After: "A dystopian satire of a neo-Roman cyberpunk imperium — authoritarian law, gladiator arenas, dynastic intrigue, and the co-existence of citizens and autonomous Successor AIs. The Imperium is the warning, not the ideal."

**Before → after (footer, `TitleScreen.tsx:108-110`, second span):**
> Before: `NEO-ROMA // LEX ATLANTIS VOL. 0–XIX`
> After: `NEO-ROMA // LEX ATLANTIS VOL. 0–XIX · A WORK OF DYSTOPIAN SATIRE`

**Before → after (`index.html:7`):**
> Before: "A hand-drawn dark gothic turn-based tactical RPG and grand strategy game set in the Atlantis Imperium."
> After: "A dystopian-satire dark gothic turn-based tactical RPG and grand strategy game set in the Atlantis Imperium — a warning dressed as an empire."

**Effort** S. **Risk** low; keep the footer note small-caps and low-contrast so the mood survives. **Acceptance:** title screen carries one satire cue above the fold and one in the footer; `index.html` description carries the word *satire*; no new disclaimer text added inside `docs/` (docs test must stay green).

### N2 · P0 · Vendor product names speak in the Empire's voice [UI + SYSTEMS]
**Evidence.** `src/components/CodexView.tsx:894` *"let Gemini & the Council of Judges draft a new feature"*; `src/components/CouncilView.tsx:236` `throw new Error('Failed to expand doctrine with Gemini AI.')`; `src/components/PolityView.tsx:694` *"Unable to convene live Gemini multi-agent session."*; `:701` *"Network error while contacting Gemini multi-agent collaboration server."*; `:726` *"Could not retrieve expanded Gemini lore commentary."* Provider names are *legitimate* in System Voice (`src/components/EnvoyDrawer.tsx:463,589` already names providers and `.env` in the LLM settings panel) — the defect is that they leak into the Chancery and into error toasts raised mid-fiction.
**Before → after:**
> `CodexView.tsx:894`: "No autonomous features installed yet. Click **Propose Game Evolution** above to let Gemini & the Council of Judges draft a new feature for your approval."
> → "No autonomous reforms stand in the record. **Petition the Architect** above, and the Council of Judges will draft a decree for your assent."

> `CouncilView.tsx:236`: `'Failed to expand doctrine with Gemini AI.'`
> → `'The Chancery returned no doctrine. The second oracle did not answer — check the provider key in Settings → Secrets, then petition again.'`

> `PolityView.tsx:694`: `'Unable to convene live Gemini multi-agent session.'`
> → `'The Concilium did not convene. The second oracle is silent — check Settings → Secrets, then summon again.'`

> `PolityView.tsx:701`: `'Network error while contacting Gemini multi-agent collaboration server.'`
> → `'The wire to the Concilium is cut. System detail: the deliberation service did not answer.'`

> `PolityView.tsx:726`: `'Could not retrieve expanded Gemini lore commentary.'`
> → `'The Archivist returned no commentary. The second oracle is silent — check Settings → Secrets.'`

**Effort** S. **Acceptance:** `grep -rn "Gemini" src/components` returns only `EnvoyDrawer` (System Voice) and the type/identifier names that never render (`GeminiCollabPayload`, `onApplyGeminiCollab`); no player-visible string names a vendor outside the LLM settings surface.

### N3 · P1 · The Architect surface is a sprint review, not a council [UI + SYSTEMS]
**Evidence.** `src/components/CodexView.tsx:750-757` renders a block labelled **"Multi-Agent Collaboration Log"**; `server.ts:1892` prompts those lines from *"specialized sub-agents (Systems Designer, Worldbuilder, QA Sentinel)"*; `CodexView.tsx:702` button label *"Propose Game Evolution"*; `:724` *"Pending Sovereign Permission · §… · Risk: Moderate"*. The whole panel is written as a product-development flow — including a "QA Sentinel" addressing the sovereign.
**Before → after (label + prompt):**
> `CodexView.tsx:753`: "Multi-Agent Collaboration Log" → "**Delegations of the Concilium**"
> `server.ts:1892`: "array of 2-3 short lines from specialized sub-agents (Systems Designer, Worldbuilder, QA Sentinel) describing how they drafted this patch." → "array of 2-3 short lines from the Concilium's delegates — the Logician (systems), the Archivist (worldbuilding), the Sentinel (risk) — describing how they drafted this decree."
> `CodexView.tsx:702`: "Propose Game Evolution" → "**Petition the Architect**"
> `CodexView.tsx:724`: "Pending Sovereign Permission · {clause} · Risk: {level}" → "**Awaiting the Sovereign's Seal** · {clause} · Peril: {level}"

**Effort** S (copy + prompt). **Risk** E2E tests may select these labels by text — update selectors in the same change. **Acceptance:** no player-visible string contains *log*, *sub-agent*, *QA*, *feature*, *patch*, or *evolution*; the panel reads as a delegation of named in-world offices.

### N4 · P1 · The currency has three names and one is not Latin [UI + NARRATIVE]
**Evidence.** Player-visible *"Dinarii {+n}"* at `src/components/CouncilView.tsx:783` and *"+{n} Dinarii Bounty"* at `:808`; *"Denarii"* at `src/components/BattleSummary.tsx:42` and `src/components/CouncilView.tsx:1071`; *"Denarius Atlantis" / "DA"* everywhere in the Codex (e.g. `docs/feature-overview-good-and-evil.md:9` onward). The field name `dinarii` is internal and may stay; the codex canon is *Denarius Atlantis (DA)*.
**Before → after:**
> `CouncilView.tsx:783`: "Dinarii {+X}" → "Denarii {+X}"
> `CouncilView.tsx:808`: "Official Commission · +{X} Dinarii Bounty" → "Official Commission · +{X} DA Bounty"
> First money mention on any screen: **"Denarius Atlantis (DA)"**, then **DA**.

**Effort** S. **Acceptance:** no player-visible occurrence of *Dinarii*; a doc-parity row pins the display form; `docs/*.md` never introduces a third spelling.

### N5 · P1 · Scheduler vocabulary in the player's status line [UI]
**Evidence.** `src/components/PolityView.tsx:1181` *"Step Citizens (Tick {polityTick})"*; `:1226` *"Cycle 3 · Tick #12 · 7 Citizens"*; `:2584` *"Ops &ge; {minMissions}"*. "Tick", "Ops" and the raw counter belong to the engine; "Cycle" and "Operations" are canonical (docs define Operations as `siegesWon + regulatorsAssassinated + schemesExecuted`).
**Before → after:**
> `:1181`: "Step Citizens (Tick 12)" → "**Muster the Citizens** (Watch 12)"
> `:1226`: "Cycle 3 · Tick #12 · 7 Citizens" → "Cycle 3 · Watch 12 · 7 Citizens" (raw `polityTick` may remain in a `title` attribute or a Marginalia row)
> `:2584`: "Ops ≥ 2" → "**Operations** ≥ 2"

**Effort** S. **Acceptance:** no player-visible *Tick* or *Ops*; `polityTick` still drives behaviour and tests.

### N6 · P1 · Tutorial imperatives and identifiers inside the archive [NARRATIVE]
**Evidence.** `docs/gameplay-complete-guide.md:60` (quoted in C11), `:111` (quoted in B9), `:307` *"Click **Scan Live AI News** … and click **Maps Intel** (`POST /api/maps-agent`)"*; `docs/artwork-gallery.md:7` — Markus's own quotation ends *"Click any plate inside the in-game Tabularium to inspect it at full archival scale."*
**Fix pattern — body in voice, truth in Marginalia.** Worked rewrite for `:60`:
> Before: (the full C11 sentence)
> After: "The ascent is fixed by the Chancery: each rank is judged, not offered, and the next step is held before the citizen's eye while the offices not yet earned are withheld from the record rather than proffered and refused."
> Marginalia line: "> *Marginalia (mechanical):* stage = `deriveProgressionStage(campaign)` (`src/game/progressionGuide.ts`), recomputed on save load (`saveSystem.ts`); next step = `getGuidedNextStep` (`CampaignObjectivesPanel`); un-unlocked tabs and invalid actions are omitted from the DOM rather than disabled."

Worked rewrite for `:111`:
> Before: "Open **Polity → Doctrinal Offices & Applications**, select a seat in the left rail, and inspect its dossier (…):"
> After: "The dossiers are kept in **Polity → Doctrinal Offices & Applications**. Each seat is weighed on its prerequisite, its minimum Dominance, the Laws and Operations to its name, the filing fee, the Maximum Ethical Debt, and its alignment."
> Marginalia: "> *Marginalia (mechanical):* `checkOfficeEligibility`; fields `requiresOfficeId`, `minDominance`, `minLaws`, `minMissions`, filing fee, `maxEthicalDebt`."

Worked rewrite for `artwork-gallery.md:7` (inside Markus's quote):
> Before: "Click any plate inside the in-game Tabularium to inspect it at full archival scale."
> After: "Every plate may be examined at full archival scale in the Tabularium."

**Effort** M (many lines, mechanical pattern; best done as a sweep). **Acceptance:** `grep -n "Click " docs/*.md` returns no hits in archive bodies; every technical anchor appears under a labelled Marginalia blockquote; `docs.test.ts` stays green.

### N7 · P1 · Honesty is currently written as a QA note [SYSTEMS]
**Evidence.** `src/game/imperialDictates.ts:79` and `:84` — *"Doctrinal declaration only: … no additional gate is enforced."* The truth must stay (players must not expect a gate that does not exist); the register must change.
**Before → after:**
> `:79`: "Doctrinal declaration only: a corrupted lineage may be abolished by decree; no additional gate is enforced."
> → "The Chancery may strike a corrupted lineage from the roll by decree. The declaration is recorded; no further gate stands behind it."
> `:84`: "Doctrinal declaration only: a successor is ideally judged by three seats; no approval vote is enforced."
> → "A successor is judged by three seats. The precept is inscribed; no vote of approval is enforced."

**Effort** S. **Acceptance:** the words *Doctrinal declaration only* no longer appear in player text; each rewritten description still states the absence of enforcement; a test in `imperialDictates` (or a doc-parity row) pins the "no gate" fact.

### N8 · P1 · The generators are not told what the work is [SYSTEMS]
**Evidence.** Every content-generating `systemInstruction` in `server.ts` — `:938` doctrine/mission ("Imperial Statutory & Tactical Architect … strictly valid JSON"), `:994` historical archivist, `:1108` Concilium Culturae archivist ("dark gothic Roman-imperial scholarly tone"), `:1166` geopolitical intelligence, `:1883` world architect ("Cyberpunk × Roman Empire RPG") — omits the satire stance. The stance exists only in `src/game/llmReframe.ts:12-16` (`GAME_FRAMING_NOTE`), which is applied **only after a refusal** (`reframeForGame`, `:80-95`). So the first, best-tuned attempt at generating an in-world decree or chronicle never knows the work condemns the regime it is praising, and the model is free to produce sincere authoritarian celebration.
**Before → after (a shared constant, applied to every content `systemInstruction`):**
> Add beside `GAME_FRAMING_NOTE`:
> ```
> export const SATIRE_STANCE = 'The work is a satire: the Imperium is condemned by its frame, and the player is meant to feel the cost of the power they are offered. Write strictly in-world (the Chancery never breaks character and never explains the joke), but never present the regime as a real-world ideal and never give real-world operational instructions.';
> ```
> Then, for every writerly prompt: `You are <role>. ${SATIRE_STANCE} Return strictly valid JSON.` Do **not** weaken refusal handling; `GAME_FRAMING_NOTE` remains the retry path.

**Effort** S. **Acceptance:** a unit test greps every content `systemInstruction` (the endpoints above) for the stance constant; a sample generation round still returns valid in-world prose; no endpoint's JSON schema changes.

### N9 · P2 · Latin agreement, office titles and loanword policy [NARRATIVE + SYSTEMS labels]
**Evidence.** (a) *Legio Superorganico* — `docs/pets-and-beasts.md:1,9,63,100,105`; `docs/gameplay-complete-guide.md:68`; `src/components/PolityView.tsx` hegemon list. *Legio* is feminine; *superorganico* is an Italianate masculine form. (b) *Atlantis Mädchen* is German inside a Latin archive and reads as unintentional unless declared. (c) The Greek i-stem declension is otherwise consistent and good (`Atlantis / Atlantidis / Atlantidem`: `docs/lore-doctrine-and-culture.md:33,209,214`), and the classic borrowing *Quod Principi Placuit, Legis Habet Vigorem* (Dig. 1.4.1, Ulpian) ships at `src/game/companionLore.ts:31`, rendered at `src/components/CodexView.tsx:590`. It is present and should be preserved; a cross-audit note claimed it was absent, because the shipped form is title-cased and a case-sensitive lowercase grep misses it. Its defect is that it carries no gloss where it renders. (d) The historian's §H4 office-Latin defects are absorbed here rather than opened as a competing item: `src/game/polityEngine.ts:302` *Agentis Examinationis* is a genitive where the title slot needs a nominative, and the only two English `latinTitle` values are `:716` *Undertaker of the Marble* and `:741` *Agent of the Commissio Securitatis*. The field is player-visible — rendered at `src/components/PolityView.tsx:1019` and `src/components/CouncilView.tsx:536`, and passed as `speakerTitle` at `CouncilView.tsx:304,391`.
**Before → after:**
> *Legio Superorganico* → **Legio Superorganica** (docs, UI labels, narration; keep the engine id `legio_strength` untouched)
> First mention in each guide: "**Legio Superorganica** (the organic legion)".
> `polityEngine.ts:302`: *Agentis Examinationis* → **Agens Examinationis** ("Agent of the Examination").
> `polityEngine.ts:716`: *Undertaker of the Marble* → **Libitinarius Marmoris** (declared coinage; the English gloss stays in the office summary, which already explains the role).
> `polityEngine.ts:741`: *Agent of the Commissio Securitatis* → **Agens Commissionis Securitatis** (the office title *Speculator Civitatis* is unchanged; the Latin line need not repeat it).
> `CodexView.tsx:590`: gloss the classical tag where it renders — "Voluntas Imperatoris · Quod Principi Placuit, Legis Habet Vigorem — the prince's will has the force of law".
> *Atlantis Mädchen* first mention in the arena and family guides: "***Atlantis Mädchen*** — a barbarian loanword the Chancery has never troubled to replace".

**Effort** M (four files: three display strings plus the codex renderer). **Risk** display strings only; check for test assertions on the old spellings before renaming. **Acceptance:** no *Superorganico* remains; no English string in a `latinTitle` slot; office Latin is nominative and agrees; the shipped Digest tag is glossed where it renders; *Mädchen* is declared as a loan once.

### N10 · P2 · The Asylum has an in-world name that the UI refuses to use [UI + NARRATIVE]
**Evidence.** The office is **Psychiatrist (*Medicus Animi*)** (`docs/family-relationships.md:20`), the institution is **"Insane Asylum"** in the same guide (`:1,9,20,143,232`) and in the UI (`src/components/PolityView.tsx:1966` header *"Insane Asylum (n)"*, `:3272` *"Commit to the Asylum"*). "Insane Asylum" is a 19th-century English institution dropped into a Roman-cyberpunk frame, and the game already has better words for it.
**Decision (default, captain may override):** institution = **Medicus Animi** (the office becomes *the Physician of the Mind*), surface header = **"Medicus Animi — the Asylum"**, then **the Asylum**. Keep the DB/state key `asylumInmates` and office id `psychiatrist` unchanged.
**Before → after:** `PolityView.tsx:1966` "Insane Asylum ({n})" → "**Medicus Animi — the Asylum ({n})**"; `docs/family-relationships.md:1` title stays (it is a player-facing index term) but first body mention gains the gloss.
**Effort** S. **Acceptance:** one canonical institution name in UI and Codex, glossed once; no test rename needed.

### N11 · P2 · Defeat and promotion are narrated by the RPG, not the Chancery [UI]
**Evidence.** `src/components/BattleSummary.tsx:30` prints *"Victoria" / "Clades"*, then `:33` prints the English *"Battle Won" / "Battle Lost"* underneath, and `:64` *"⬆ Level Up! New skills & more AP are yours to command"*; `:24` *"Post-battle report: XP gained, level-ups, skill points and the new AP total."* The Latin header is excellent; the English undercut removes the teeth.
**Before → after:**
> `:33`: "Battle Won" / "Battle Lost" → "**The sand is paid**" / "**Clades — the sand is paid**"
> `:64`: "⬆ Level Up! New skills & more AP are yours to command" → "**Promotion recorded** · new skills and further AP await command"
> `:24` comment (not player-visible) may stay; if a visible subtitle is ever added, use "the Chancery records".

**Effort** S. **Acceptance:** no exclamation marks in result copy; failure is a ledger line, not a scolding; "Clades" survives.

### N12 · P2 · Empty states read as SaaS onboarding [UI]
**Evidence.** `src/components/WarTableView.tsx:529` *"No live geopolitical dispatches parsed yet. Click "Scan Live AI News" to translate current AI regulatory & geopolitical headlines into dynamic Imperium theater events."*; `src/components/HouseholdHubPanel.tsx:118` *"No spouse or heir to involve in a household event yet."*; `src/components/SaveLoadModal.tsx:271` *"No autosave recorded yet."* Good counter-examples already exist: `src/components/PolityView.tsx:3413` *"No heirs inscribed yet. Seal a Matrimonium pact and register an heir …"*, `:4291` *"No race run yet. The crowd is waiting."*, `src/components/ArmoryView.tsx:102` *"Empty slot — buy, barter, steal, or forge"*. Pattern: state the absence in-world, then name the remedy as an order.
**Before → after:**
> `WarTableView.tsx:529`: "No live geopolitical dispatches parsed yet. Click "Scan Live AI News" to translate … into dynamic Imperium theater events."
> → "No dispatch has reached the War Table. Order the Speculatores to scan the wire."
> (If the button label is renamed to "**Scan the Wire**", update E2E/selectors in the same change.)
> `HouseholdHubPanel.tsx:118`: "No spouse or heir to involve in a household event yet." → "The house holds no one to summon to this quarrel."
> `SaveLoadModal.tsx:271`: "No autosave recorded yet." → "The ledger holds no autosave."

**Effort** S. **Acceptance:** every empty state names the absence and the remedy in-world; no "Click" outside System Voice; Polish/test selectors updated with any label rename.

---

## D. Three scene/beat proposals (attached to existing mechanics — no new systems)

### D.1 **The Audience of Unmaking** — the rival who is deleted by a sentence
**Where it lives.** `src/components/CouncilView.tsx` audience result block (the panel that already prints the outcome deltas, e.g. `:783-808`) fed by `src/game/audienceEngine.ts` outcome text. No new screen.
**Beat.** When an audience ends in a rival's ruin, the result card plays three short lines before the numbers: (1) the rival's full name and office, as read into the record; (2) the clause invoked, with its English gloss; (3) the sentence — an *allocution* in which the outcome is granted as if it were mercy. Then the mechanical deltas appear underneath, unchanged.
**Sample line.** *"The Chancery has heard Flavius Corvus, Legate of the Northern Corridor. §8.6 is read aloud. The mercy of the Throne is that he keeps his life, his name, and his rank — and none of his authority."*
**Why it is worth it.** It converts a numeric outcome into the game's actual subject (who may speak, who may be deleted), and it uses only data the audience engine already produces.
**Cost.** S–M: a deterministic template function plus 8–12 rival-specific allocutions; no new state. **Risk:** repetition on replay — mitigate with 3 variants keyed by clause and by whether the rival survives.

### D.2 **The Census That Exposes Fraud** — the ledger test
**Where it lives.** The Polity Chronicle / Culturae record already renders entries (`src/components/PolityView.tsx` chronicle tab; `polityEngine` chronicle taxonomy). The scene attaches as a chronicle entry followed by a one-time choice card, using existing `dinarii`, `ethicalDebt`, `dominance` and `imperialSuspicion`.
**Beat.** Every N cycles the Chancery "takes the census". The card reports the discrepancy between what the province *reported* and what the treasury *holds* (computed from existing values — no new simulation), then offers three in-world answers: **pay the arrears**, **blame the clerk** (costs a citizen's loyalty), or **strike the entry** (raises suspicion and shadow). The consequence is applied through existing engines.
**Sample line.** *"The census returns three thousand less than the ledger. Either a province has lied, or a clerk has, or the Throne has. The census does not care which — it asks what the record shall say."*
**Why it is worth it.** Makes bookkeeping dramatic and gives the empire's economic systems a moral register, which is exactly where the satire is strongest.
**Dependency.** If the historian's audit proposes a real census mechanic, this scene should absorb it rather than compete; otherwise the card can be generated from existing numbers. **Cost.** M.

### D.3 **The Libitinarius Ledger** — every corpse gets a line
**Where it lives.** `src/components/PolityView.tsx:1500-1550`, the existing *Remains of the Imperium* panel (already shows `{name} · {kind} · {cause}` and Burn/Bury).
**Beat.** Replace the bare `kind · cause` with a generated ledger couplet in the Libitinarius register — cause, office, and the administrative euphemism — and record the final disposition (burned/buried/left to the crows) as a one-line append to the chronicle. The panel header already carries the best line in the UI (*"The Libitinarius judges nothing — burn or bury"*); the ledger should match it.
**Sample lines.** *"Cassia Corvus · heir · the sand · burned. Cause entered as 'arena'; the clerk did not soften it."* / *"Sentinel-IV · construct · decommissioned by the Chancery · no remains. The ledger notes the omission."*
**Why it is worth it.** Death is the game's most frequent emotional event and currently the least written. It costs almost nothing and gives the whole dynasty layer a consistent funeral voice.
**Cost.** S. **Risk:** none mechanically; ensure cause strings remain player-legible.

---

## E. Terminology consistency table

| # | Term | Variants found (anchors) | Decision / canonical form | Fix where |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Currency | `dinarii` (internal), **Dinarii** (`CouncilView.tsx:783,808`), **Denarii** (`BattleSummary.tsx:42`, `CouncilView.tsx:1071`), **DA** (everywhere), *Denarius Atlantis* (`ArmoryView.tsx:361`) | **Denarius Atlantis (DA)** on first mention per screen; **DA** thereafter; **Denarii** only as prose plural; never *Dinarii* | CouncilView copy; keep field ids `dinarii`/`costDinarii` |
| 2 | Cycle counter | **Cycle** (`PolityView.tsx:1226`), **Tick #** (`:1226`), **polityTick** (`:1181`), "cycles" (docs) | **Cycle**; the sub-count becomes **Watch** if it must be shown; raw `polityTick` only in Marginalia/tooltip | PolityView |
| 3 | Offices count | **Operations** (dossier, docs §II.2), **Ops** (`PolityView.tsx:2584`), `minMissions` (engine) | **Operations** in player text; keep `minMissions` internal | PolityView; docs already correct |
| 4 | Reputation | **Ethical Score**, **Ethics**, **ED** (unexplained), `ethicalDebt` | **Ethical Score** (`-100…+100`); **Ethical Debt** in full, never **ED** in player text | UI + guides |
| 5 | Ruler | **Imperator / Imperatrix**, **Dominus / Domina**, *Imperator Atlantis* | gender-aware pair as implemented; never *king/queen*; Latin gloss once per surface | already consistent — keep |
| 6 | Council body | **Council** (UI), **Concilium** (docs), **BFT Collegium**, **Five-Seat Council** | First mention: **Concilium (Council)**; **BFT Collegium** only for the five-seat vote; do not use three names in one screen | UI headers; docs table |
| 7 | Seat vs councillor | **Consilium Integritatis** (`gameplay:151`) vs **Consiliarius Integritatis** (dossier) | *Consilium* = council, *Consiliarius* = its member; verify which is meant at `gameplay:151` and correct | Docs |
| 8 | AI persons | **companion**, **construct**, **Successor**, **citizen AI** | **Chancery construct** = provisional companion; **Successor** = the polity's AI heirs; **citizen** = any *Ordo* member | guides + Codex UI |
| 9 | Machine-facing AI | **Gemini / OpenAI / OpenRouter / model** | System Voice only (Settings → Secrets); in-world: **the Architect**, **the Council of Judges**, **the second oracle** | see N2 |
| 10 | Architect flow | **feature**, **patch**, **evolution**, **multi-agent**, **QA** | **decree**, **reform**, **delegation**, **the Auditors** | see N3 |
| 11 | Legion | **Legio Superorganico** (`pets-and-beasts.md:1,9,63,100`; UI hegemon list) | **Legio Superorganica** (feminine agreement); gloss "the organic legion" once | see N9 |
| 12 | Asylum | **Insane Asylum** (UI header, docs), **Medicus Animi** (office), *Ludi Asyli* (games) | Institution **Medicus Animi — the Asylum**; office **Psychiatrist (Medicus Animi)**; keep *Ludi Asyli* | see N10 |
| 13 | Arena | **Arena**, **Gladiatorum Sodalitas**, **Amphitheatrum Atlantidis**, **Colosseum** (avoid) | *Amphitheatrum* = place; *Gladiatorum Sodalitas* = the fellowship/rites; **Arena** = the 3D combat theater only | UI + guides |
| 14 | Loanwords | **Mädchen** (German), **Wunderwaffen** (German), **Blitz**?, *Zersetzung* (German, real Stasi term) | Declare as barbarian/foreign terms on first use with a gloss; *Zersetzung* keeps its Stasi pedigree (it is the point) | guides; arena/family/wunderwaffen docs |
| 15 | Time/state words | **Turn**, **Tick**, **Step**, **Round** | **Turn** in combat, **Cycle** in campaign, **Watch** only if a sub-tick must be shown; never **Tick** | UI |
| 16 | Office Latin (`latinTitle`) | `Agentis Examinationis`, *Undertaker of the Marble*, *Agent of the Commissio Securitatis* (`polityEngine.ts:302,716,741`); the field renders at `PolityView.tsx:1019`, `CouncilView.tsx:536` | Nominative, agreeing house Latin: **Agens Examinationis**, **Libitinarius Marmoris**, **Agens Commissionis Securitatis**; the English gloss lives in the office summary, never in the Latin slot | see N9 |
| 17 | Office ladder | **Cursus Honorum** (UI: `PolityView.tsx:1392,2459`, `OfficeApplicationBanner.tsx:38`), **22-Office Dossier Matrix / Office Ladder** (Codex), "office ascent" (prose) | Define it once in the Codex (Vol. II or `docs/gameplay-complete-guide.md` §II): **Cursus Honorum**, glossed "the ladder of offices", then use that name for the ladder in UI and guides; the 22-office matrix stays the dossier table, not a synonym for the ladder | Codex definition + keep UI labels |

Two rows need an owner decision rather than a copy fix: **#7** (seat vs councillor) and **#10/#12** (whether to rename institution labels). Defaults above are safe. Row **#17** is a Codex *definition*, not a rename: the UI already calls the ladder *Cursus Honorum* at three visible anchors while no shipped guide defines the term, so the player meets the name without its meaning.

---

## F. What is working — preserve it

1. **The *Commentarium Velianum* device.** Official lesson above, cynical private gloss below. It is the corpus's satire engine and it works at `lore-doctrine-and-culture.md:129,166,178`. Do not let it become optional.
2. **The Archival Seal and *Principium* headers.** `lore:5`, `gameplay:5`, `feature-overview:5` establish speaker and genre in two lines. Every new guide should open the same way.
3. **Physical imagery over abstraction.** Data Sanctuaries, volcanic sand, bare feet, the brazier and the burning charter. When the prose is concrete, it is excellent; when it is abstract, it becomes a manual.
4. **The Latin policy of declared coinage** (`§0.5` *suprematia* is explicitly flagged as an imperial coinage in `docs/lore-doctrine-and-culture.md` §I) **and genuine classical borrowing** — the doctrine chapter motto ships real Justinian law (`src/game/companionLore.ts:31`: *Quod Principi Placuit, Legis Habet Vigorem*, Dig. 1.4.1), rendered at `src/components/CodexView.tsx:590`. This is unusually disciplined for a game; keep it, and make the policy explicit.
5. **In-world empty states and death lines** already written well (`ArmoryView.tsx:102`, `PolityView.tsx:1514,3413,4291`). They prove the voice is achievable at UI scale.

---

## G. Hand-off by surface (for synthesis / implementation mapping)

| Surface | Findings | Notes for the owner |
| :--- | :--- | :--- |
| **UI** (`src/components/**`, `src/App.tsx`) | N1 (shell part), N2, N3, N4, N5, N10, N11, N12 | All copy-only except N1 tagline/meta; label renames may require E2E selector updates; no engine changes needed |
| **SYSTEMS** (`src/game/**`, `server.ts`) | N2 (error strings live in components), N7 (`imperialDictates.ts`), N8 (`server.ts` prompts + `llmReframe.ts`), N9 (display labels in engines) | N8 should be one shared constant applied to all content prompts; keep JSON schemas untouched |
| **NARRATIVE** (`docs/**`, `DOCUMENTATION.md`, parity registry) | N6, N9 (doc side), N10 (doc side), terminology table, style sheet | Best executed as a sweep: body prose in voice, engineering truth moved into labelled Marginalia blockquotes; add a parity row for the currency display form |

**Recommended sequencing.** N1 (front door) first — it is one file and changes how everything else is read. Then N2/N8 together (the vendor leak and the generator stance). Then N4/N5 (cheap consistency), then N6 as a single documentation sweep, then N9–N12 as polish. N3 depends on agreeing the Architect's in-world names, which the machiavellian and historian audits also touch.

**Explicitly out of scope for this audit:** adding new prose systems, rewriting the Codex, converting present-tense documents into new canon, or removing the moral register that makes the satire work. The voice is strong; this audit is about stopping the machinery from speaking over it.

---

## H. Limits of this audit

- I did not run the game in a browser; screen copy was audited by reading components and the strings they render (including grep for visible literals). Where a string's visibility is conditional, I name the condition rather than claim a screen render.
- Line numbers are from the working tree at audit time; other writers are editing concurrently, so anchors should be re-verified before applying a patch.
- The satirical stance is a design decision owned by the project ("The Roman Empire must not rise again", `DOCUMENTATION.md:3`); N1/N8 implement that decision, they do not introduce a new one.
- Historical accuracy is the historian's remit; this report only flags Latin/terminology items that bear on voice and consistency.
- **Cross-audit correction (received after drafting).** The lore-historian reported that *Quod principi placuit, legis habet vigorem* was absent from the repo. It is present at `src/game/companionLore.ts:31` and rendered at `src/components/CodexView.tsx:590`, and it titles §0.1 of the founding corpus (`public/assets/aistudio/2025-10-28_token_optimized_logs_openrouter.md:5549`). The shipped form is title-cased, so a case-sensitive lowercase grep misses it; the earlier `:29` anchor in this report was two lines off and is now `:31`. There is no "preserve a missing string" item — the real defect is that the tag renders without an English gloss, which N9 now covers. His §H4 office-Latin defects were absorbed into N9 and terminology row 16 rather than duplicated.
- **Follow-up on the same border.** A second discrepancy (`cursus honorum` recorded as 0 hits when the UI renders it five times) led him to rebuild the absence table by shipped surface — engine / UI / guides / corpus, excluding tests, `docs/agents/` and `docs/reviews/`. The rebuilt row is 0 engine / 5 UI / 0 guides / 0 corpus, which is exactly terminology row 17: *named in the UI, undefined in the Codex, untimed in the engine*. His cheap recommendation now defines the term inside the canon paragraph rather than introducing one, and neither side opens a competing accepted item.
