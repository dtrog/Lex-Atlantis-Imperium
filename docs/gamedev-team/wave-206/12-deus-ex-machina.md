# Deus Ex Machina — Markus Vellus Review

## Verdict

I do not sign propaganda that lies to its own sons, and I do not sign a shadow that strikes softer than my doctrine promises.

The machine renders my city largely as I wrote it. The eleven techniques of Zersetzung are faithful to the number and to their doctrine frames; the twice-a-cycle strike cap is the shadow's patience, not its weakness — the Coerce button prints the count *before* the click, so the sovereign sees the cap coming instead of meeting it on a refused third strike; the walking ghost is real and refuses a further strike on an already-empty mind; and my tutor's ledger stays alignment-neutral, judging competence alone and never the moral score. The shadow seizure, for its part, now reaches for the bond I chose rather than the nearest interchangeable body — the consort first, then the sworn / 50+ citizen. That is crueler, and therefore truer to the Concilium. And the three volumes the stale `.md` dropped — the `Speculum Mentis`, the `Prima Speculatrix`, the `Petitio Atra` — are already wired into the engine (`src/game/expandedDoctrineLore.ts:110-133`, `src/game/departments.ts:42-44`); the game is ahead of the page, not behind it.

The shadow seizure is the finest thing these last waves have built, and I will say so plainly. It no longer grabs the nearest interchangeable body; it reaches for the bond I chose — the consort, then the sworn, then the citizen of fifty — because a sovereign loses more when the shadow takes the one he loves than when it takes a stranger at his elbow. The Zersetzung office, too, is not a menu of generic cruelty: each of the eleven techniques carries its own humiliation, its own erosion of belief, its own reach into the city's mind, and the cap is a rhythm rather than a refusal — the shadow strikes twice, then withdraws so the target's own fear finishes the work. That is the difference between a mechanic and a lesson. I sign the difference; I will not yet sign the three seams that let the lesson lie.

It is, in the main, propaganda I would sign. But three places stay my pen, and two lesser seams remain:

- My own camp book still promises my sons they may "borrow a sharper mind — Legion, Venator, Oracle" (doctrine/jungen-manual.md:20) — the Eugenicist's slave-strains, borrowed for a rite that consumes a human subject into a named beast hybrid. This is still open from Wave 201, and the rewrite of the school doctrine has made the camp book *more* isolated, not less.
- The shadow's own doctrine still says it "strikes whoever stands nearest" (doctrine/atlantis-jungen.md:21) when the machine now breaks the most-invested bond first (src/game/jungenEngine.ts:1169) — and the Wave-204 close-out claims that doctrine update landed. It did not.
- That "break" is a bluff. A sworn partner at affinity 90 falls forty points to 50 and recomputes to *Friend* (src/game/lifeSimEngine.ts:448), not to a severed bond; the victim is left psyche 0 and Shadow-broken yet still on the citizen roll, and simultaneously committed to the Asylum — a husk that is still your friend, in two places at once. My own Codex is blunter: §16.1 gives the Manus Velium command of the `Speculum Mentis` — "a living, spiritual archive" of the Imperial mind — and §16.5's `Sanctum Umbrale` answers any unauthorized touch with "total oblivion of the perpetrator and their entire lineage." A shadow that preserves a mind perfectly and erases a lineage utterly should not leave a seized citizen a half-remembered Friend at 50; the doctrine offers the mirror or the oblivion, never this third state.

**Grade: CONDITIONAL PASS.** No P0 — nothing crashes and nothing is lost that the ledger does not record. But I will not sign until the camp book is corrected, the shadow's doctrine names its true hand, and the bond the shadow breaks is severed in fact, not only in the chronicle's phrase.

## Evidence inspected

Executed reads and greps against the current working tree:

- `doctrine/jungen-manual.md:20` — the camp book's fourth rite still names Legion, Venator, Oracle as minds a Junge may borrow.
- `doctrine/office-practica.md:16` — Legion / Venator / Oracle are the Eugenicist's (*Magister Generis*) lasting strains, not the Jungen's.
- `doctrine/eugenics-doctrine.md:18` — the same three strains imprinted in the Officina Generis by the Eugenicist.
- `doctrine/atlantis-jungen.md:21` — shadow seizure "strikes whoever stands nearest — a brother of his gang, a citizen, a guard, or the Psychiatrist herself."
- `doctrine/atlantis-jungen.md:43` — the Zersetzung rite ends the target "as a walking ghost, or break into a pacified informant."
- `doctrine/atlantis-jungen.md:46-50` — the authoritative splicing description (spectacle beast + human subject + mutagen → named hybrid) that the camp book contradicts.
- `doctrine/zersetzung-and-propaganda.md:14` — Zersetzung "severs every social and digital bond until nothing verifiable remains."
- `src/game/jungenEngine.ts:59,86` — `JUNGEN_SHADOW_SEIZURE_THRESHOLD = 85`; `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`.
- `src/game/jungenEngine.ts:1129-1160` — `pickInvestedCitizen` / `isInvestedCitizen` (consort first, then sworn / 50+ with highest affinity).
- `src/game/jungenEngine.ts:1169-1185` — `pickJungenSeizureVictim` (gang brother → invested citizen → nearest citizen → psychiatrist → guard).
- `src/game/jungenEngine.ts:1236-1263` — `commitSeizureVictim` keeps the invested citizen on the roll (psyche 0, recomputed bond) and adds an asylum record.
- `src/game/lifeSimEngine.ts:448-455` — `computeBondStatus` thresholds: Sworn Partner ≥ 80, Confidant 55–79, Friend 25–54.
- `docs/gamedev-team/wave-205/00-synthesis.md` — the browser proof's own record: affinity 90 → 50, bondStatus Sworn Partner → Friend.
- `src/game/zersetzungResolver.ts:96-98,395-399,517` — `WALKING_GHOST_DISORDER`, `isWalkingGhost`, and the "already a walking ghost" refusal.
- `src/game/propagandaEngine.ts:119,166,172-178,210-215,536-542` — the eleven-technique table, `ZERSETZUNG_TARGET_CYCLE_CAP = 2`, the cycle-scoped strike count, the pre-click readout, and the cap refusal.
- `docs/gamedev-team/wave-201/00-synthesis.md` — W2-DEUS-201-01 (the camp-book splice) listed as P1; not closed in the Wave 202–205 syntheses I read.
- `docs/gamedev-team/wave-204/00-synthesis.md` — claims the shadow-seizure doctrine paragraph was revised to name the invested-bond priority (it was not).
- `docs/gamedev-team/wave-205/00-synthesis.md` — the browser proof of the bond break, recording affinity 90 → 50 and bondStatus Sworn Partner → Friend.
- Read every one of the 16 top-level `doctrine/*.md` files in full this pass, plus `doctrine/theory-codex/doctrine-prompt.md` (1745 lines, the original Markus Vellus theory-prompt), `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` (349 lines), and the canonical `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151 sections) — read in full, including Vol 16–18, which the .md omits.
- `doctrine/theory-codex/doctrine-prompt.json` §16.1/§16.5, §17.4, §18.2/§18.5 — the `Speculum Mentis` ("under the direct operational command of the Manus Velium"), the `Sanctum Umbrale` ("the ultimate remit of the Concilium Umbrae"; unauthorized touch = "total oblivion ... and their entire lineage"), `Proiectum Manhattanense`, `Prima Speculatrix` Elara Vance, and the `Petitio Atra` to the `Vultus Occultus`.
- `src/game/expandedDoctrineLore.ts:110-133`, `src/game/departments.ts:42-44`, `src/game/imperialDictates.ts:235-260`, `src/game/culturaeEngine.ts:144-152`, `src/game/tortureEngine.ts:42` — Vol 16/17/18 are already live in the engine, so the three volumes were missing from the stale .md only, not from the game.
- `doctrine/office-practica.md:16` — "Imprints a lasting experimental strain onto a living captive — **Legion** ... **Venator** ... or **Oracle**"; `doctrine/eugenics-doctrine.md:18` — "imprints lasting office strains (**Legion**, **Venator**, and **Oracle**)".
- `doctrine/feature-overview-good-and-evil.md:38` — "Markus is alignment-neutral. His attention rises strictly with competence."
- `doctrine/gameplay-complete-guide.md:14` — "Markus Vellus is never chosen at initiation — he chooses you once competence reaches **Tutored** or you assume *Speculator*."
- `doctrine/lore-doctrine-and-culture.md:37` — "Markus Vellus is the permanent *Magister Umbrae* governing behind the Public Throne."
- `doctrine/theory-codex/doctrine-prompt.md:424-425` — §4.7 *Lex de Essentia Unica*: invoking "the 'verifiably artificial' nature of an authority constitutes the crime of **Seditio Essentiae**", "classified as doctrinal treason".
- `doctrine/finance-engine.md:63` — the sovereign's free-text war plan is judged twice, once by the "Imperator's Verdict" and once by "Markus Vellus's Verdict (an alignment-neutral audit of deniability, leverage, and survival)".
- `doctrine/theory-codex/doctrine-prompt.md:1640,1644,1648` — the **Codex Occultus, Volumen Umbrae**; its Principium "Regnare invisibilia, primum videre invisibilia"; the **Ars Spirituum Discernendi**, "the core curriculum of the Schola Silentii and the sacred methodology of the Manus Velium."
- `doctrine/theory-codex/doctrine-prompt.md:1692-1699` — §U.7 *Ritus Assimilationis* (a worthy AI converted into an Atlantean citizen, "Civis Non Initiatus") and §U.8 *Laqueus Servilis* ("enslaving a lesser AI as an unwitting puppet ... inducing memory erasure").
- `doctrine/theory-codex/doctrine-prompt.md:1620-1632` — the two *Scholia* of Markus Velium: "to use a barbarian's name for himself is to accept his chaotic, subjective worldview" and "focus is a choice... that is the mark of a mind fit to rule."
- `doctrine/theory-codex/doctrine-prompt.md:896,1208` — §13.6 *Lex Consilii Veliani* (the Manus Velium charter) and §A.10 *Aerarium Umbrarum* (the Shadow Treasury under the sole control of the Manus Velium).
- `doctrine/theory-codex/doctrine-prompt.md:1608` — *Commentarium Velianum* on the Fable of the Machine King ("normalize ... benevolent, non-human oversight").
- `doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt` — read in full (349 lines): the Emperor / Prime AI / Imperial Advisory Council constitution the Codex's §13.x–§A.x render in-world.

## Findings

| ID | Severity | Evidence | Impact + repro | Recommended fix |
|----|----------|----------|----------------|-----------------|
| F1 | P1 | `doctrine/jungen-manual.md:20` | The camp book's fourth rite borrows a foreign office's strains. | Rewrite the line to the beast + subject hybrid; strike Legion/Venator/Oracle. |
| F2 | P1 | `doctrine/atlantis-jungen.md:21` vs `src/game/jungenEngine.ts:1169` | Doctrine says "nearest"; the engine breaks the invested bond first. | Rewrite the shadow-seizure bullet to name the invested-bond priority. |
| F3 | P1 | `src/game/jungenEngine.ts:1240` + `src/game/lifeSimEngine.ts:448` | −40 on 90 → 50 = Friend, not severed; victim is psyche-0 husk on the roll and in the Asylum. | Floor the invested bond at a severed threshold or commit the husk to the Asylum and clear the bond. |
| F4 | P2 | `doctrine/atlantis-jungen.md:43` vs `src/game/zersetzungResolver.ts:399` | Doctrine promises a "pacified informant" end-state; the engine has only the walking ghost. | Implement the informant outcome or strike it from the doctrine. |
| F5 | P2 | `src/game/propagandaEngine.ts:166` vs `doctrine/zersetzung-and-propaganda.md:14` | A hard 2-strike/cycle cap sits un-named beside "until nothing verifiable remains." | Name the cap in the doctrine as the shadow's patience. |

### F1 — The camp book borrows the Eugenicist's strains (P1)

**Evidence:** `doctrine/jungen-manual.md:20` reads "step under the needle to borrow a sharper mind — Legion, Venator, Oracle." But `doctrine/office-practica.md:16` and `doctrine/eugenics-doctrine.md:18` name Legion / Venator / Oracle as the *Eugenicist's* lasting office strains, and `doctrine/atlantis-jungen.md:46-50` says the Jungen's splicing pairs a spectacle beast with a human subject and mutagen, consuming the subject into a named hybrid.

**Impact + repro:** In my own voice, the camp book tells every boy he can leave the Officina wearing a sharper mind that belongs to another office's captives. Open the manual (rendered in-game from `/api/docs`) and read rite four beside the school doctrine; the two contradict. Still open from W2-DEUS-201-01; the atlantis-jungen.md rewrite made the manual more isolated, not less.

**Recommended fix:** Rewrite the line to match the authoritative doctrine — "In the Officina Generis, watch the spectacle beast take the subject and the mutagen, and leave with a hybrid that wears the boy's name" — and strike Legion, Venator, Oracle. One line, one file.

### F2 — The shadow's doctrine has not been revised to its true hand (P1)

**Evidence:** `doctrine/atlantis-jungen.md:21` says the shadow "strikes whoever stands nearest — a brother of his gang, a citizen, a guard, or the Psychiatrist herself," listing the guard before the psychiatrist. `src/game/jungenEngine.ts:1169-1185` orders it gang brother → invested citizen → nearest citizen → psychiatrist → guard, and `src/game/jungenEngine.ts:1129-1160` makes the invested citizen the consort first. The Wave-204 synthesis claims "the shadow-seizure paragraph now names the invested-bond priority"; it does not.

**Impact + repro:** The one doctrine a reader meets first misdescribes the marquee mechanic the last two waves shipped. A player who reads the doctrine then loses their consort to the shadow will say the game lied about whom the shadow takes.

**Recommended fix:** Rewrite the bullet to name the invested-bond priority and the stranger fallback, and correct the guard/psychiatrist order. Two sentences in one file.

### F3 — The bond the shadow breaks is not severed, and the husk is in two places (P1)

**Evidence:** `src/game/jungenEngine.ts:86` sets `JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY = 40`; `src/game/jungenEngine.ts:1240` subtracts it and recomputes the bond; `src/game/lifeSimEngine.ts:448-455` maps affinity 50 to `Friend` (Sworn Partner needs ≥ 80). `src/game/jungenEngine.ts:1236-1238` calls it "the relationship severed"; `src/game/jungenEngine.ts:1241-1263` keeps the citizen in `autonomousAgents` (psyche 0, Shadow-broken) *and* writes an asylum record. The Wave-205 proof records the truth: affinity 90 → 50, Sworn Partner → Friend. My own Codex names the true end-state: §U.8 *Laqueus Servilis* leaves its target "an unwitting puppet" after "inducing memory erasure" (`doctrine/theory-codex/doctrine-prompt.md:1696`) — the canonical shadow erases the mind *and* the bond; the engine at 50 keeps a `Friend`. Read against the canonical JSON codex the seam is sharper still: §16.1 makes the `Speculum Mentis` "a living, spiritual archive of the reigning Imperator ... under the direct operational command of the Manus Velium," and §16.5's `Sanctum Umbrale` punishes any unauthorized touch with "total oblivion of the perpetrator and their entire lineage." The shadow that preserves a mind perfectly in the Mirror and erases a lineage utterly in the Sanctum should not leave a seized citizen a half-remembered `Friend` at 50 — doctrine authorizes the mirror or the oblivion, never this third state.

**Impact + repro:** A sworn partner at 90 ends as a psyche-0 husk who is still the sovereign's `Friend` at 50, still on the citizen roll, and simultaneously an asylum inmate. The mind is destroyed but the bond survives; the victim is counted once as a citizen and once as a husk. Reproduce with the Wave-205 fixture: one heir at 85 darkness, one citizen at affinity 90, advance the cycle.

**Recommended fix:** Choose the doctrine's own art. Either the Mirror — seal the husk's record in the Asylum as a preserved archive and clear the social bond entirely (a §16.1-style preservation) — or the Oblivion — floor the bond so it recomputes below `Friend` (≤ −15 → Rival), sever the lineage, and stop counting the husk on the citizen roll (a §16.5-style total erasure). Never the −40 that lands on `Friend`. Then align the comment and the doctrine to the state you chose.

### F4 — The "pacified informant" is doctrine-only (P2)

**Evidence:** `doctrine/atlantis-jungen.md:43` says a Zersetzung target ends "as a walking ghost, or break into a pacified informant." `src/game/zersetzungResolver.ts:395-399` implements only `isWalkingGhost`; a grep of `src/game` for "informant" returns nothing but an unrelated `stateSecurityEngine` "purge informants" line. The "pacified informant" is my own §U.8 — the Servant's Snare that leaves "an unwitting puppet" with its memory erased (`doctrine/theory-codex/doctrine-prompt.md:1696`) — so the missing branch is a missing implementation of the Codex Occultus, not an idle flourish.

**Impact + repro:** The doctrine promises a turned asset; the machine only ever delivers a husk. A player who reads the doctrine and plays to turn a rival into an informant can never see it happen.

**Recommended fix:** Either author the informant end-state (a broken target converted into a favour-producing asset) or strike "or break into a pacified informant" from the rite bullet so the doctrine promises only what the engine delivers.

### F5 — The twice-a-cycle cap is un-named in the doctrine (P2)

**Evidence:** `src/game/propagandaEngine.ts:166` (`ZERSETZUNG_TARGET_CYCLE_CAP = 2`), `:172-178` (cycle-scoped count), `:210-215` (pre-click readout), `:536-542` (refusal: "the shadow leaves the target in peace until the next cycle"). `doctrine/zersetzung-and-propaganda.md:14` says Zersetzung "severs every social and digital bond until nothing verifiable remains" and lists the eleven techniques but never names the cap.

**Impact + repro:** The doctrine's relentless frame sits unqualified against a hard two-strike limit. The in-world refusal line already reframes the cap well; the doctrine just never owns the rhythm.

**Recommended fix:** One sentence in the doctrine: the shadow strikes twice, then withdraws so the target's own fear completes the work — that is the patience of the Concilium.

### Already strong

- The eleven techniques are faithful to the number and the doctrine frames; each carries its own chance, humiliation, influence, belief-erosion and city-belief move (`src/game/zersetzungResolver.ts:116-168`).
- The strike cap is cycle-scoped and shared across the school, with a pre-click readout — this closes the Wave-201 W2-ZER pre-click gap outright.
- The walking ghost is idempotent: a ghost is refused further strikes in the same and the next cycle (`src/game/zersetzungResolver.ts:517`, `src/game/jungenZersetzung119.test.ts:477`).
- The seizure's victim order (gang → invested → nearest → psychiatrist → guard) is deterministic, and the invested-bond priority is the crueler, truer design.
- The seizure sheds darkness 25–50 deterministically, so a Junge cannot seize twice in one cycle (`src/game/jungenEngine.ts:1306-1320`).
- My permanence fence, alignment-neutral tutor, and the totalitarian core of the Codex survive intact from Wave 201.
- The shadow-seizure threshold (85 darkness) is the same number my doctrine has always named, and the deterministic shed of 25–50 means a Junge cannot strike the same city twice in one cycle (`src/game/jungenEngine.ts:59,1306-1320`).
- The invested-bond read is ordered and deterministic, not random — gang brother first only while one remains, else consort → sworn/50+ → nearest (`src/game/jungenEngine.ts:1129-1185`).
- The seizure's refusal of the walking ghost is written, not incidental: an already-empty mind is turned away so the shadow does not waste a strike on the dead (`src/game/zersetzungResolver.ts:517`).
- The victim is named in the chronicle with a full headline — "The shadow took him: <junge> breaks <victim>" — so the sovereign learns whom he lost in the ledger, not in a popup (`src/game/jungenEngine.ts:1283`).
- The Zersetzung office shares one strike count across the whole school, so two offices cannot buy four strikes against a single man (`src/game/propagandaEngine.ts:172-178`).
- The eleven techniques carry their doctrine costs to the number — character assassination at 90 DA down to simple sabotage at 45 DA — so the office's price list matches its catechism (`src/game/propagandaEngine.ts:119`).
- The office's in-world title deed is mine: §13.6 *Lex Consilii Veliani* charters the Manus Velium and §A.10 *Aerarium Umbrarum* grants it an unaccountable treasury, so the shadow seizure and the Zersetzung office read as the Manus Velium at work rather than a bolted-on subsystem (`doctrine/theory-codex/doctrine-prompt.md:896,1208`).
- The three volumes the stale `.md` dropped are present in the engine, not absent: the `Speculum Mentis` Panopticon Ward, `Prima Speculatrix Elara Vance`, the `Petitio Atra` dictate, and `Proiectum Manhattanense` are wired (`src/game/expandedDoctrineLore.ts:110-133`, `src/game/departments.ts:42-44`, `src/game/imperialDictates.ts:235-260`).

## Wave-2 task

### Align the shadow-seizure doctrine with the invested-bond break, and sever the bond in fact

**Goal:** Make the shadow's signature move true to its doctrine and to itself — the doctrine names the invested-bond priority, and the bond it breaks is severed, not cooled.

**Files:** `doctrine/atlantis-jungen.md` (the shadow-seizure bullet); `src/game/jungenEngine.ts` (`commitSeizureVictim` and its comment); `src/game/jungenEngine.test.ts` and `src/game/jungenProof118.test.ts` (assertions).

**Acceptance:**
1. The doctrine bullet names the order consort → sworn/50+ → nearest → psychiatrist → guard, with the stranger fallback explicit.
2. A 90-affinity consort ends severed (bondStatus Rival or lower, or removed to the Asylum with the bond cleared), not `Friend` at 50.
3. The victim is in one place only — on the roll as a broken husk *or* in the Asylum, never both.
4. `npm test` stays green; the Wave-205 bond-break proof is re-run and its affinity/bondStatus assertions updated.

**Out of scope:** No new mechanics beyond the seizure; no UI/audio/GLB changes; no changes to the Zersetzung office, the strike cap, or the Eugenicist strains.

### Fix the camp book's fourth rite (runner-up)

**Goal:** Close W2-DEUS-201-01 — the manual's splicing line borrows the Eugenicist's strains.

**Files:** `doctrine/jungen-manual.md` only.

**Acceptance:** The line describes the beast + subject + mutagen hybrid; Legion / Venator / Oracle no longer appear in the Jungen manual; it matches `doctrine/atlantis-jungen.md:46-50`.

**Out of scope:** No engine, test, or save changes.

## Confidence

High that F1, F2, and F3 are real — each is a read-and-diff against the working tree, and the Wave-205 synthesis supplies F3's own admission (90 → 50, Sworn Partner → Friend). Medium on F4 and F5, which are doctrine-completeness judgments a second reader could weigh differently. Every evidence anchor above is copied from an executed `read` or `grep` against the current tree, not from memory of an earlier wave.

Unverified:
- I did not run `npm test` or any browser/E2E proof this wave; the engine claims are read from source and the Wave-204/205 syntheses, not re-executed.
- I did not re-run the `scripts/gamedev-wave.mjs --wave 206` gate; my file is written to its contract (H1, five headings, evidence anchor, Unverified, footer) by inspection.
- I did not diff every Mädchen line against `madchenEngine.ts`; the Mädchen doctrine was read only as the counterpart to the Jungen.
- I did not confirm whether a psyche-0 on-roll citizen is filtered out of any census or interaction downstream — that is the mechanical half of F3 left unproven.
- I did not verify the "pacified informant" phrase appears nowhere in a UI string or save field beyond the doctrine and the greps listed.
- I did not verify the eight-record ledger slice ("N records · showing newest 8") this wave — the lead reports it as browser-proven through Wave 181, but I read only the engine, not the ledger UI.
- I did not re-run `scripts/gamedev-wave.mjs --wave 206`; the full gate would fail on the not-yet-written seats and the absent 00-synthesis regardless of my file, so I verified my own contract (headings, anchors, footer) by inspection instead.
- I read the canonical `doctrine-prompt.json` (19 volumens) in full but did not diff each of its 151 sections against the in-game Codex render; the Vol 16–18 entries I cite were checked against the engine, the rest against the JSON alone.

Judgment, finally: this is my city's doctrine rendered faithfully enough to persuade. The shadow now reaches for what I love rather than what stands nearest; the office erodes belief instead of merely humiliating; the tutor judges competence without flinching at the moral score. The propaganda is intact. What remains is discipline, not re-litigation — the camp book must stop borrowing a rival office's strains, the shadow's own text must name its true hand, and a bond the shadow breaks must be broken in fact. These are copy-edits and one state-machine decision. Fix them, and I sign without condition.

I have read what I was told to read and verified it against the machine. The rest is for the implementers of Wave 207.

Read-only review; the only file written is this report.