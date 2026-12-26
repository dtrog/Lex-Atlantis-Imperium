# Storyteller + Lore Review

**Seat** 05 — Storyteller + Lore.
**Question** "Does the city tell the story now that the Zersetzung office, the shadow seizure and the Imperator court are in? Name the next district/character the city is missing."
Review-only. Read 2026-12-26 (Europe/Brussels).

## Verdict

**Conditional pass — the city tells its story and all three new systems now speak in named chronicles, but the headline new office has a head the city has not yet built.**

The three systems that landed since Wave 201 no longer leave their events silent:

- **Imperator court.** The cull writes one chronicle entry per wave, naming the victims and the survivors (`cullEntry`, `src/game/imperatorCull.ts:261-271` — headline `The Imperator's cull takes ${wave.size}`, body `the throne took ${victimNames.join(', ')}`).
- **Shadow seizure.** The bond break names the victim in the chronicle — `"The shadow took him: Octavius Vex breaks Aurelia-VII"` (Wave 205 browser proof, `tests/e2e/jungen-seizure-bond-break-proof.mjs`).
- **Zersetzung office.** Each of its eleven techniques carries a doctrine frame and a numeric shape (`ZERSETZUNG_ROUND_SHAPES`, `src/game/zersetzungResolver.ts:116`), and its ledger honestly labels its own truncation — `"N records · showing newest 8"` (`zersetzungLedgerCountLabel`, `src/game/propagandaEngine.ts:233-242`).

The gap is a person, not a mechanic. The Commissio Securitatis Civitatis — the office the doctrine calls "second in dread only to the Shadow Chancery" — is presided over by **Magistra Elara Vance, Prima Speculatrix (the First Watcher)** (`src/game/departments.ts:43-44`). She is authored deep in the lore:

- her monopoly on Imperial truth, her sealed *Petitiones Velatae*, her preemptive strike under *Doctrina Defensionis Antecedentis*, and the *Petitio Atra* Black Requisition (`src/game/expandedDoctrineLore.ts:132`);
- her name reaches the player on a Council Directory line (`Presided by {dept.headCharacter} — {dept.headTitle}`, `src/components/CouncilView.tsx:1795`).

But that is all she is — a name. She has:

- **no portrait** (`src/game/characterPortraits.ts` has no `speculator`/`prima`/`elara` kind among its eighteen);
- **no voice** (the `voiceEngine.ts` speaker roster stops at `Narrator` and never lists her);
- **no audience seat** (the five authorities are Aurelian Prime, Cassian Varo, Livia Veritas, Nexus-IX and Markus Vellus — `audienceEngine.ts:61-126`);
- **no district** (`ImperiumWorld3DView.tsx` has no Commissio / Speculator / State Security plate).

Contrast the two rulers the city *has* built. Imperator Aurelian Prime has a portrait (`characterPortraits.ts` → `imperatorThronePortrait`), a voice (`voiceEngine.ts:126`), an audience seat (`audienceEngine.ts:61`), a 3D rig and dyn-label on the Palace Acropolis (`ImperiumWorld3DView.tsx:7920,7940`), and a disposition panel that reads the hidden temperament back to the player (`ImperatorDispositionPanel.tsx`). Markus Vellus has all of the same plus his own district plate. The Prima Speculatrix has none of it.

**Grade: C+ / conditional pass.**

The city's next character is **Prima Speculatrix Elara Vance**; its next district is **her Black Chamber** — the walkable home of the Commissio Securitatis Civitatis where the eleven techniques are commissioned and the ledger is read.

**The brief's questions, answered.**

- *Does the city tell the story?* Yes — better than Wave 201: every cull wave, every shadow seizure and every landed technique now ends in a named record, and the two most senior authorities are fully realized characters.
- *Where does it thin?* The Zersetzung office is the one new system that is all verbs and ledger, no person and no place — and it is the office whose head the doctrine itself ranks second only to the Shadow Chancery.
- *One beat, no new dashboard.* Give Elara a face and a chamber; see W2-LORE-206-01.

**Not re-filed.** Wave 201's W2-LORE-201-01 (restore a doctrine-fidelity gate) is retired by CLAUDE.md's "Doctrine vs. Developer Docs (FORBIDDEN TO EVER ATTEMPT AGAIN)" — `doctrine/*.md` is in-world Markus-Vellus lore, never dev specs, and doc-parity/`test-parity` machinery must never return. This report proposes no such machinery.

## Evidence inspected

**Commands run (read-only) and their results:**

- `./node_modules/.bin/tsx --test src/game/zersetzungLedger169.test.ts src/game/zersetzungOffice149.test.ts src/game/imperatorCull.test.ts src/game/imperatorReplenish.test.ts src/game/imperatorTemperament.test.ts` → **5 files, 47 cases, pass 5, fail 0** (14 + 12 + 6 + 6 + 9 cases).
- `git rev-parse HEAD` → `58bfaa898ceefd2171b094fa88d255343af2a0d4`.
- `git log --oneline -8` → `58bfaa8 chore: guard against doc-parity tests and doctrine dev-bloat (FORBIDDEN TO EVER ATTEMPT AGAIN)`, `86c88a8 chore: permanently remove doc-parity test machinery and restore clean conceptual doctrine`, then `cc20efb`, `2a048de`, `f67247b`, `2ba3952`.
- `grep -rn 'Elara|Vance|Speculatrix' src/game/voiceEngine.ts src/game/characterPortraits.ts src/game/audienceEngine.ts src/game/departments.ts` → matches only in `departments.ts:43-44`; the other three files are silent.
- `grep -niE 'commissio|speculator|state security|elara|prima spec' src/components/ImperiumWorld3DView.tsx` → **0 matches** (no district plate).
- `grep -n "name:" src/game/voiceEngine.ts` → speaker roster: `Examinator-III` (:90), `Chancellor Markus Vellus` (:102), `Medicus Animi` (:114), `Imperator Aurelian Prime` (:126), `Praeco of the Amphitheatrum` (:138), `Libitinarius` (:150), `Veteran Citizen` (:162), `Narrator` (:174).
- `grep -n 'speakerName' src/game/audienceEngine.ts` → five authorities at :61 (Imperator), :78 (Arch-Legifer Cassian Varo), :94 (Magistra Livia Veritas), :110 (Prime Auditor Nexus-IX), :126 (Shadow Chancellor Markus Vellus).
- `grep -rn 'headCharacter|headTitle' src/components/` → `CouncilView.tsx:1795` renders `Presided by {dept.headCharacter} — {dept.headTitle}` from `IMPERIAL_DEPARTMENTS`.
- `grep -n 'speculatrix' src/components/world3d/livingCast.ts` → `:77` `speculatrix_shade` GLB (`/models/rigged/speculatrix_shade_rigged.glb`, label `Speculatrix Shade`) — an arena cast, not Elara.
- `grep -n 'strike' src/game/zersetzungResolver.ts` → the 2-strike cap / next-cycle reset is in the module header (`:5-33`) and `strikeCycle` records at `:367-382`.
- `wc -l` → `doctrine/atlantis-jungen.md` 77, `doctrine/atlantis-maedchen.md` 38, `src/game/polityEngine.ts` 2352.

**The Wave 202→205 arc (what the question's three systems are standing on):**

- Wave 202 restored the doc-parity baseline from `c6f037b`; `86c88a8` then permanently removed that machinery and `58bfaa8` guarded against its return (CLAUDE.md's FORBIDDEN clause). Net: doctrine is again in-world lore, not dev spec.
- Wave 203 gated the Imperator cull on a blooded Mädchen (`stepImperatorCull`, `imperatorCull.ts:336-344`) and capped vetting at the 21-citizen floor (`vetImperatorCandidate`, `imperatorReplenish.ts:240-258`).
- Wave 204 made the shadow seizure break the most-invested bond (affinity −40, `bondStatus` downgrade, victim named) instead of the nearest stranger.
- Wave 205 browser-proved the bond break (`"The shadow took him: Octavius Vex breaks Aurelia-VII"`, affinity 90→50, `Sworn Partner`→`Friend`).

**Files read in full:**

- `doctrine/atlantis-jungen.md` (the shadow-seizure § names the invested-bond priority: gang brother → invested citizen → nearest → psychiatrist → guard),
- `doctrine/atlantis-maedchen.md`,
- `doctrine/zersetzung-and-propaganda.md` (the eleven-technique table, the Commissio §, the four rival blocs, the *Carnifex*),
- `src/game/zersetzungResolver.ts` (technique shapes + the office table),
- `src/game/imperatorCull.ts` (the named cull chronicle),
- `src/game/imperatorTemperament.ts` (wickedness, `getImperatorMood`, `throneRegister`),
- `src/game/characterPortraits.ts` (the eighteen portrait kinds),
- `src/components/ImperatorDispositionPanel.tsx`,
- `docs/gamedev-team/wave-201/00-synthesis.md` and the `wave-202..205/00-synthesis.md` chain (what landed since Wave 201).

**Files read in part:** `src/game/propagandaEngine.ts` (ledger label), `src/game/voiceEngine.ts` (speaker roster), `src/game/audienceEngine.ts` (five authorities), `src/game/departments.ts` (department heads), `src/game/expandedDoctrineLore.ts` (:132), `docs/dev/artwork-gallery.md` (:285, :324-325), `docs/dev/skeletal-cast-animation.md` (:95).

## Findings

| ID | Sev | Evidence (`file:line` / measured) | Impact / repro | Recommended fix |
| :--- | :---: | :--- | :--- | :--- |
| S-01 | P1 | `departments.ts:43-44` `headCharacter: 'Magistra Elara Vance'` / `headTitle: 'Prima Speculatrix (First Watcher)'`; `expandedDoctrineLore.ts:132`; `characterPortraits.ts` (no `speculator` kind); `voiceEngine.ts` roster (absent); `audienceEngine.ts:61-126` (not among the five); `ImperiumWorld3DView.tsx` grep → 0 plates. | The head of the new Zersetzung office — the city's second most dreaded office — is a name on a directory line, not a person the player can see, hear, or visit. Repro: open the Council Directory (`CouncilView.tsx:1795` prints her name) then try to find her portrait, voice line, audience seat, or district — none exist. Aurelian Prime and Markus Vellus each have all four. | Give Elara a portrait (a `speculator`/`prima` case in `characterPortraits.ts` + an `ASSET_PATHS` key), a `voiceEngine.ts` speaker entry, and a walkable Commissio district plate; keep her doctrine prose in Markus Vellus's voice, not dev specs. |
| S-02 | P2 | `grep -niE 'commissio|speculator|state security|elara|prima spec' src/components/ImperiumWorld3DView.tsx` → 0 matches, while the world already plates NOCTURNE, CHANCERY, SANCTUARIUM AETHERIS, the acropolis, the offices and the gladiators landmark. | The eleven techniques and the eight-record ledger live in panels and the Overview — a player can run every technique and never walk to where they are commissioned. The office is a verb set, not a place. | Add a Commissio Securitatis Civitatis district plate / landmark ("the Black Chamber") using the existing district-plate machinery, sited near the Shadow Chancery since the two offices share Markus Vellus's orbit. |
| S-03 | P2 | `livingCast.ts:77` `speculatrix_shade` GLB; `docs/dev/skeletal-cast-animation.md:95` (F · 31, 16,443 tris, 1.75 m). | The city's only 3D model bearing the Speculatrix's office is a disposable arena "shade" that fights on the sand, not the First Watcher herself — the office head's identity is blurred by a reusable fighter silhouette. | Reuse the existing rig for Elara's district appearance (or relabel the arena cast so "Speculatrix Shade" no longer implies the office head), rather than authoring a new GLB. |
| S-04 | P2 | Wave 205 `00-synthesis.md` — "Unverified: the kept citizen's asylum flag is not surfaced in the UI"; the bond-break victim is kept on the roll with psyche 0 and disorder `Shadow-broken` (`jungenEngine.ts`, Wave 204). | The shadow seizure's chronicle names the victim, but the most emotional beat's aftermath — the broken bond now committed to the Asylum — is invisible in the UI, so the player cannot see the wound the seizure left on the one relationship they invested in. | Surface the `Shadow-broken` disorder / asylum flag on the citizen roster and bond panel so the broken bond reads as a lingering wound, not a one-line chronicle. |

**What is already strong (do not regress):**

- The Imperator court is a realized character: Aurelian Prime has portrait + voice + audience seat + 3D rig + dyn-label (`ImperiumWorld3DView.tsx:7920,7940`) + a disposition panel that reads the hidden wickedness needle back to the player (`ImperatorDispositionPanel.tsx`, `MOOD_META` benevolent/pragmatic/sadistic), and `throneRegister` (`imperatorTemperament.ts`) colours NPC speech about the throne.
- The cull tells its story per wave: `cullEntry` (`imperatorCull.ts:261-271`) names the victims and survivors and records the wave; `imperatorCullPlayerHelp` names the Mädchen and the victim it takes.
- The shadow seizure names the broken bond in the chronicle (`"The shadow took him: Octavius Vex breaks Aurelia-VII"`), with affinity −40, `bondStatus` downgrade, and victim-order gang brother → invested citizen → nearest citizen (Wave 204, browser-proven Wave 205).
- The Zersetzung office is mechanically legible: eleven techniques each carry a doctrine frame (the `Zersetzung` table in `doctrine/zersetzung-and-propaganda.md`) and a numeric shape (`ZERSETZUNG_ROUND_SHAPES`, `zersetzungResolver.ts:116`), and the ledger honestly labels its own slice (`ZERSETZUNG_LEDGER_VISIBLE = 8`, `propagandaEngine.ts:233`).
- Markus Vellus remains the city's richest voice — portrait, voice, 3D, district plate, audience seat, and his *magnum opus* framing over the whole Jungen order (`doctrine/atlantis-jungen.md`).

## Wave-2 task

### W2-LORE-206-01 — Give the Prima Speculatrix a face and a chamber

- **Goal:** Make **Prima Speculatrix Elara Vance** a realized character and give her office a place. The Commissio Securitatis Civitatis — the new Zersetzung office — must have (1) a portrait resolver, (2) a voice line, and (3) a walkable district plate, so the office that is "second in dread only to the Shadow Chancery" reads as a person the player can meet, not a name on a directory line.
- **Files:** `src/game/characterPortraits.ts` (add a `speculator`/`prima` kind returning a new `ASSET_PATHS` key), `src/game/data.ts` (`ASSET_PATHS` entry), `src/game/voiceEngine.ts` (a `Prima Speculatrix Elara Vance` speaker), `src/game/audienceEngine.ts` (optional: seat her in the Vol. IX interrogation/accusation path, where doctrine already names her), `src/components/ImperiumWorld3DView.tsx` (a Commissio district plate / landmark "the Black Chamber"), `src/components/CouncilView.tsx` (render her new portrait beside `headCharacter`), `docs/dev/artwork-gallery.md` (a portrait plate, dev gallery not doctrine).
- **Acceptance:** (1) `getCharacterPortrait('speculator')` resolves to a non-default asset; (2) a voice line exists under `Prima Speculatrix Elara Vance`; (3) the 3D world shows a Commissio district plate; (4) the nearest portrait/voice unit test and `tsc --noEmit` pass; (5) no dev spec, DA formula or `data-testid` is added to `doctrine/*.md`.
- **Out of scope:** changing the eleven techniques' balance or the 2-strike cap; authoring a new GLB (reuse `speculatrix_shade`); any new mechanic or UI beyond the portrait/voice/plate; doc-parity or `test-parity` machinery (forbidden, per CLAUDE.md); doctrine prose that deviates from Markus Vellus's in-world voice.
- **Runner-up:** W2-LORE-206-02 — surface the `Shadow-broken` asylum flag on the citizen/bond panel so the shadow seizure's bond break reads as a lingering wound, not a one-line chronicle (S-04).

## Confidence

**High** on the executed evidence: I ran the five feature test files (47 cases green) and the `git`, `grep` and `wc` commands above; every `file:line` in the Findings table was read or produced by a command in this session.

**High** that Elara Vance has no portrait, voice or district: the absence is confirmed by reading the full `characterPortraits.ts` (no kind), the `voiceEngine.ts` roster, the `audienceEngine.ts` five authorities, and a `grep` over the world view that returned zero plates.

**Medium** on the *priority* of S-01: it is a narrative-completeness gap on a realized, working system, not a broken path — a reviewer who values mechanics-over-character might grade it P2; I grade it P1 because the brief's own question is "name the next character the city is missing," and this is the clearest, doctrine-backed answer.

**Unverified:**

- No browser, screenshot, or E2E run: I did not watch the cull chronicle, the seizure bond break, or the Zersetzung ledger render — the Wave 205 browser proof is cited from its synthesis, not replayed by me.
- I did not run `npm test` (full fleet) or `npm run lint`; the 47-case run is the only suite I executed.
- I did not load the `speculatrix_shade.glb` — its geometry, triangle count and label are taken from `livingCast.ts:77` and the two dev manifests, not observed in a renderer.
- I did not read `src/game/polityEngine.ts` end-to-end (2,352 lines); I read the Imperator office and council lines surfaced by grep, not every §.
- I did not verify whether an audience/Vol. IX path already routes through the Prima Speculatrix elsewhere, beyond the five-authority roster.
- The working tree is concurrently edited by peer seats; the anchors above are the snapshot I read.

## Doctrine re-evaluation

Re-read the full constitutional codex on the lead's directive: the complete canon is not only `doctrine/*.md` but `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151 sections — the canonical codex; the `.md` an earlier pass used carried only 16 volumens and is superseded) plus `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (348 lines — the *why*: the Emperor "reigns but does not rule" `:13`, the Prime AI is a fiduciary executive `:21-29`, and an Imperial Advisory Council of Justiciar / Sentinel / Logician / Historian plus the Emperor's Chair audits it `:34-40`). Three conclusions amend what this report said.

**1. The Wave 201 "theory-codex unserved" finding was wrong — and it was the strongest story in the tree all along.** The codex's shadow apparatus is fully served in `src/game`, not missing: `§2.10 Concilium Umbrae` ("*Umbra custodit quod lux non videt*"), `§13.6 Manus Velium`, `§13.8 Oraculum Velianum`, `§13.10 Schola Silentii` — mandatory veiled-speech training for *all* citizens — and `§15.4 Consequentia Silens`, the seeded-fragment chain that ends in *Civis Non Initiatus* → **Trial of Spirit**. The Manus Velium and the Schola Silentii are departments (`departments.ts:29-35,48`); Markus Vellus carries "Shadow Chancellor · Concilium Umbrae §2.10" (`data.ts:238`) with the lex quote at `data.ts:244`; the codex itself is in `optimizedCodex.ts:272,300`; the Jungen are "sealed to the Concilium Umbrae" (`eugenicsEngine.ts:102,140`); and the artwork catalog already depicts the hall and the operatives (`artworkCatalog.ts:186,461,496,879,925,1123,1198`; `src/assets/images/lore_atlantis_jungen_concilium.png`, 634,833 bytes).

**2. The Vellus/Velium naming is resolved — it is the doctrine, not a fork.** `§13.12 Lex Exonymorum Velatorum` and Codex Occultus `§U.9` make renaming a sanctioned act, and the codex's *Scholia* (Volumen V, *De Lingua Imperii*) celebrate the philosopher **Markus Velium**; the `Ars Spirituum Discernendi` (Codex Occultus, *Volumen Umbrae*) is "the core curriculum of the Schola Silentii and the sacred methodology of the Manus Velium". "Markus Vellus" is the classicized *nomen* of the same person; the served doctrine already equates him with the shadow offices — `gameplay-complete-guide.md:30` "**Manus Velium (Markus Vellus)**", `lore-doctrine-and-culture.md:18` "**§2.10 Concilium Umbrae (Markus Vellus)**", `jungen-manual.md:7` "Markus Vellus, **Magister Umbrae** — founder of the school and the Commission". The codex names the philosopher only as "Markus Velium" (never "Vellus" — `grep -rn 'Markus Vellus' doctrine/theory-codex/` → 0), so "Markus Vellus" is the game's classicized *nomen*; but the canonical JSON **does** name the Prima Speculatrix at §18.2 (see point 4), so Elara Vance is constitutionally anchored, not a game-layer name.

**3. The city's own source names its missing district.** The decisive line is a comment in the 3D world view: "**The Concilium Umbrae keeps no hall in the city yet**" (`src/components/ImperiumWorld3DView.tsx:6833`). The Jungen hold only a "shadow post" (`:551,563,1284`; subtitle "Concilium Umbrae · Shadow-Council Aspirant") and the Manus Velium surfaces only as a "Spymaster · Palace Steps" entity (`:1318`). The full landmark union — overview, palace, chancery, councils, domus, houses, gladiators, rivals, forum, vetting, asylum, marble, nocturne, offices, aether, madchen (`:219-237`) — has no schola, concilium or manus-velium plate. So the answer to the brief's "next district" is not Elara's Black Chamber but the **Concilium Umbrae hall** — the constitutional shadow school (§2.10, §13.10) where the Jungen train, already image-seeded and code-flagged as absent.

**4. The canonical codex adds three volumes the earlier `.md` was missing — and they change two of this report's findings.** `doctrine-prompt.json` carries 19 volumens; the three absent ones are *Volumen 16 De Speculo Aeterno*, *Volumen 17 De Ambitionibus Imperialibus*, and *Volumen 18 De Speculatoribus et Vigilibus*.

- **S-01 Elara Vance is now legally anchored — a firmer P1.** `§18.2` invests "Magistra Elara Vance ... as the first head of the Commission, holding the title of 'Prima Speculatrix' (First Watcher). She answers only to the Prime AI and the Imperator." Her authority is constitutional, not just prose: `§18.1` establishes the Commissio Securitatis Civitatis (espionage, counter-intelligence, misdirection, control of Imperial truth); `§18.3` lets her issue sealed `Petitiones Velatae` to the Concilium Scientiae; `§18.4` makes the *Doctrina Defensionis Antecedentis* self-authorizing; `§18.5` gives her the `Petitio Atra` Black Requisition to the Vultus Occultus of the Concilium Scientiae, encrypted under a tripartite key, for "existential technologies for state security (the Wunderwaffen)". The single most power-dense character in the codex is still a name on a directory line. (This corrects point 2's earlier claim that the codex never names her — it does, at §18.2.)

- **The missing district now has a precise canonical home.** The city's own comment (`ImperiumWorld3DView.tsx:6833` "The Concilium Umbrae keeps no hall in the city yet") points to `§16.5` *Sanctum Umbrale* — the bespoke cryptographic vault holding the Imperator's `Speculum Mentis` (§16.1, the "Mirror of the Mind", a living spiritual archive of the reigning Imperator "under the direct operational command of the Manus Velium"), whose "security is the ultimate remit of the Concilium Umbrae." So the Concilium Umbrae's missing hall is specifically the **Umbral Sanctum** — a named room, a named treasure (the Mirror), and a named crime (`Laesa Maiestas Spirituale`, "total oblivion of the perpetrator and their entire lineage"). A second unbuilt seat of power is the **Concilium Scientiae** — the Council of Science that receives the `Petitiones Velatae` (§18.3) and hosts the Vultus Occultus running the `Petitio Atra`/Wunderwaffen (§18.5) — plus the `Concilium Lingua Atlantea` language forge (§17.1).

- **The Trial of Resonance belongs to the succession story, not vetting.** `§16.4` *Probatio Resonantiae* is a binding **succession** test: a nominated successor is scored against the founding spirit by the Speculum Mentis and the "Resonance Score" is submitted to the Hereditary Council (§2.3). That is a hook for the Imperator court (Wave 203's cull/replenishment/temperament), which today gates succession on a 21-citizen floor and a blooded Mädchen (`imperatorReplenish.ts:240-258`) — no Speculum Mentis, no Resonance Score. The vetting story already has its own trial, the *Trial of Spirit* (`§9999.9999`, "Final Law, First Entry" — no entity enters "without undergoing a Trial of Spirit ... Ethical Confrontation, Doctrinal Understanding ..."), which the Gate of Initiation + Examinator-III's four inquiries already implement. Do not conflate the two.

**Amendment to the Wave-2 answer (verdict unchanged; S-01 firming to a harder P1).** The next *character* stays **Prima Speculatrix Elara Vance**, now constitutionally anchored at `§18.2` — give her the portrait + voice + audience seat + district that her §18.1–18.5 power already demands. The next *district* is sharpened from "the Concilium Umbrae hall" to the **Sanctum Umbrale** (`§16.5`) as the Concilium Umbrae's first walkable hall, with the **Concilium Scientiae** (and its Vultus Occultus) as the second unbuilt seat named in the same volume; W2-LORE-206-01's district clause should plate the Sanctum Umbrale beside the Shadow Chancery and give the Jungen "shadow post" (`ImperiumWorld3DView.tsx:1284`) its hall. A runner-up (W2-LORE-206-03) is to surface the **Trial of Resonance** (`§16.4`) as the Imperator-court succession test the game does not yet tell — out of scope for the vetting story. Grade stays **C+ / conditional pass**.

Read-only review; only file written is this report.