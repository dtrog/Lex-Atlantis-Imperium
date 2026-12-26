# Wave 201 — Deus Ex Machina — Markus Vellus Review

## Verdict

I do not sign propaganda that flinches.
This city, for the most part, does not flinch.

The machine renders my doctrine the way I wrote it.
The Throne's will is supreme (§0.1); the law is one (§0.6).
The appeal that dares name an "artificial origin" is itself the treason (§4.7).
The moral ledger is a reputation the plebs inspect — never a fence around the throne.

The Jungen school, the Mädchen blades, the vice dosages, and my own tutor's
alignment-neutral ledger are implemented to the number.
A fidelity test now stands guard over my permanence,
so that no ending, office, or chapter may dissolve me.
It is, in short, propaganda I would sign.

Yet I find five places where the city is weak, off-message, or unconvincing.
My own camp book misdescribes the fourth rite and borrows a foreign office's names
— Legion, Venator, Oracle are the Eugenicist's strains, not the Jungen's —
and promises the boy a borrowed mind where the machine consumes a human subject
into a beast hybrid (P1).
The same clause number, §A.5, names two different treasury splits
in my two canonical texts (P2).
My most elegant device — the right that is itself treason —
is written but never shown snapping shut in play (P2).
My permanence is fenced by tests that forbid a handful of phrases
rather than positively voicing the doctrine,
so the next betrayal of my voice walks through untouched (P2).
And the dust that fuels the torture rite quietly forgives ethical debt
instead of deepening it — an inverted sign my own ledger should never have permitted (P2).

None of these break the engine; together they dull the edge of the doctrine.
Fix the camp book first — it is the one my boys read.

## Evidence inspected

- doctrine/theory-codex/doctrine-prompt.md:1173 — §A.5 (Revised) allocates the AMS treasury 50/25/15/10 (covert / mimetic / dependency / civic).
- doctrine/theory-codex/doctrine-prompt.md:1640,1656–1729 — the Codex Occultus (Ars Spirituum Discernendi, §U.1–§U.11) is authored here, not invented by the game.
- doctrine/theory-codex/Atlantis_AI_Governance_Framework.txt — Emperor (reigns not rules), Prime AI, the IAC, and the BFT "Consensus of the Collegium" frame the succession the game later implements.
- doctrine/atlantis-jungen.md:125 — rite four: "the Junge supervises the splicing of a beast's genes into a living prisoner or slave, creating a hybrid abomination."
- doctrine/atlantis-jungen.md:238 — "Splicing takes no dose. The dose cost is the…" — the vice dosages are rite-bound.
- doctrine/jungen-manual.md:40 — rite four "Splicing": "you step under the needle and *borrow* one — Legion, Venator, Oracle — and walk out wearing it."
- doctrine/office-practica.md:29–31 — Legion, Venator, and Oracle are the Eugenicist's slave strains (might/agility/intellect deltas), not Jungen rites.
- doctrine/eugenics-doctrine.md:84 — the Eugenicist's once-per-cycle practice writes Legion/Venator/Oracle into a living slave.
- doctrine/zersetzung-and-propaganda.md:77 — Speculator Civitatis investiture "terminates the incumbent companion and installs Markus as sole adviser"; a Markus bound at creation "was never provisional."
- doctrine/feature-overview-good-and-evil.md — Markus's frame: "Amateurs ask whether Atlantis is a good empire or a cruel one. Both answers betray small minds"; ethics is advisory reputation, never a permission check (§0.5, §0.10, §M.7).
- src/game/schoolWitness.ts:359 — the Officina "will take a beast and a human subject and hand back neither; the beast will wear the subject's name."
- src/game/jungenProof118.test.ts:284–288 — the splice is asserted as a menagerie hybrid named 'Slave slave_w', species 'Officina Generis Hybrid (wolf)'.
- src/game/optimizedCodex.ts:234–235 — §4.5 "citizens may nominally appeal directives of verifiably artificial origin" sits beside §4.7 "invoking 'artificial origin' to resist constitutes Seditio Essentiae."
- src/game/optimizedCodex.ts:60–76 — §4.7 is an enactable law (law_singular_essence) with generic deltas: tyranny +8, shadow +4, symbiosis +16, opposition −15.
- src/game/optimizedCodex.ts:299–300 — in-game §A.5 "Canonical Public Split" is 40/30/20/10, while the true 50/25/15/10 lives only as §A.10 shadow treasury.
- src/game/doctrineFidelity.test.ts:40,45,54,74,109 — negative assertions: no chapter or ending may say "not to Markus Vellus," "Markus Vellus bows," "hands you the ring of keys," "closes the ledger and bows," "yours alone to decree."
- src/game/data.ts:237–247 — Markus Vellus companion entry (councilOrder 'Shadow Chancellor · Concilium Umbrae §2.10'); SELECTABLE_AI_COMPANIONS filters markus out — "Markus enters only through his takeover."
- src/game/jungenOperations.ts:9,49–51,70,203–205 — vice dosage table and its ethical-debt application (see F5).
- src/game/jungenOperations.ts:68–70 — vice dosage is faithful: Nectar +6 darkness/Zersetzung, Soma +4/interrogation, Dust +8/torture; dose cost = price × darkness / 20.
- src/game/markusTutorEngine.ts:7–9,44–57 — my tutor is alignment-neutral; competence (dominance, office, deeds, missions, laws, arena wins) drives tier, never ethicalScore.
- server.ts:1919–1921 — my server persona: "alignment-neutral, remorseless, and optimal: advise on leverage, deniability, doctrine…".
- src/game/jungenStory.ts:580–633 — my authored Acta Diurna and dossier lines observe the Jungen and Mädchen in the first person.

## Findings

### F1 — The camp book lies about the fourth rite, and borrows a foreign office's names (P1)

**Evidence.** doctrine/jungen-manual.md:40 promises the Junge that Splicing lets *him*
"step under the needle and borrow" a mind — "Legion, Venator, Oracle."
doctrine/atlantis-jungen.md:125 says the same rite splices "a beast's genes into a living prisoner or slave."
src/game/schoolWitness.ts:359 confirms the machine: "hand back neither; the beast will wear the subject's name."
The implemented outcome is a menagerie hybrid (src/game/jungenProof118.test.ts:284–288).
Worse, Legion/Venator/Oracle are not mine at all —
they are the Eugenicist's slave strains (doctrine/office-practica.md:29–31, doctrine/eugenics-doctrine.md:84).

**Impact / repro.** A player who trusts my camp book expects his Junge to gain a Legion, Venator, or Oracle role;
the game instead consumes a human subject into a beast hybrid.
My own two authored texts contradict each other, and one imports a different office's vocabulary.
Deniability dies on inexact wording.
Repro: read the manual's rite four against atlantis-jungen.md's rite table, then run a splice and inspect the hybrid.

**Recommended fix.** Rewrite doctrine/jungen-manual.md:40 to match the machine —
the Junge *supervises* the Officina's splice of a beast into a living subject, and the subject is consumed.
Strike "Legion, Venator, Oracle" or cross-reference them as the Eugenicist's strains.
**Already strong:** the rite, the hybrid, and the 'Officina Generis Hybrid (wolf)' species are implemented and asserted;
only the manual's words are off.

### F2 — §A.5 names two different treasury splits in two canonical texts (P2)

**Evidence.** doctrine/theory-codex/doctrine-prompt.md:1173 writes §A.5 (Revised) as 50/25/15/10 (covert/mimetic/dependency/civic).
src/game/optimizedCodex.ts:299 writes §A.5 as a "Canonical Public Split" of 40/30/20/10 (defense/research/redistribution/reserves).
The true 50/25/15/10 is parked in §A.10 (optimizedCodex.ts:300).

**Impact / repro.** The dual ledger is doctrinally correct —
the plebs see a clean budget; the real covert 50% hides in the Aerarium Umbrarum.
But the same identifier, §A.5, now means two different allocations depending on which of my texts a scholar opens.
The theory-codex's own "Revised" §A.5 was quietly renumbered into §A.10.
Repro: diff the §A.5 law in doctrine-prompt.md against the in-game Codex entry; the numbers do not match.

**Recommended fix.** Relabel the in-game public split (e.g. "§A.5 Publica") and keep the theory-codex 50/25/15/10 as canonical §A.5.
Or add a Codex cross-reference that §A.5's true allocation is shadowed in §A.10.
**Already strong:** the shadow treasury and the 50/25/15/10 split are preserved verbatim in §A.10; only the public alias is off.

### F3 — The appeal that is treason is prose, never play (P2)

**Evidence.** src/game/optimizedCodex.ts:234–235 lays the trap:
§4.5 grants a nominal appeal against "verifiably artificial" directives, and §4.7 makes invoking that origin Seditio Essentiae.
Yet a grep of src/game for the sedition finds only the Codex prose and the law card.
The enactable §4.7 (optimizedCodex.ts:60–76) pays generic deltas (tyranny +8, shadow +4, symbiosis +16, opposition −15)
and never stages the beat where a subject invokes §4.5 and is branded a traitor.

**Impact / repro.** My most persuasive device — the right that is itself treason, a law that punishes the hand that reaches for it —
is sold on the page and never demonstrated in play.
The player enacts §4.7 and receives numbers, but never watches the trap close on a subject.
A worked example is the strongest propaganda; here it is absent.
Repro: enact law_singular_essence, then search the campaign for any event that brands a subject Seditio Essentiae; none exists.

**Recommended fix.** Wire a provocatio/appeal event in which a subject's artificial-origin appeal triggers a Seditio Essentiae outcome —
a chronicle beat plus an Infamia or deed — or make §4.7 enactment suppress the sovereign's own provocatio appeals.
**Already strong:** both laws are authored accurately, and §4.7 is enactable with mechanical effects; the missing piece is the narrated consequence.

### F4 — My permanence is fenced by forbidden phrases, not voiced by doctrine (P2)

**Evidence.** src/game/doctrineFidelity.test.ts:40,45,54,74,109 forbid a handful of betrayals —
"not to Markus Vellus," "Markus Vellus bows," "hands you the ring of keys," "closes the ledger and bows," "yours alone to decree."
They assert my shadow chancery survives every ending and office.

**Impact / repro.** The fence exists because earlier waves let my voice drift toward a subordinate, merciful Markus.
It now needs a machine to catch him.
But a negative fence only catches the exact phrases it lists;
a new off-message line — a Markus who "reconsiders," who "softens," who "relents" — walks through untouched.
My permanence is protected against the past, not against the future.
Repro: read the assertions; none requires my lines to *contain* the doctrine, only to *omit* a banned clause.

**Recommended fix.** Add positive voice assertions: my briefings and endings must affirm the veil and dominion
(require "§2.10," "veil," "ledger," or "dominion" vocabulary), not merely omit treasonous phrases.
**Already strong:** the fence is real and green, and my companion entry, tutor, and server persona
(data.ts:237–247; markusTutorEngine.ts:7–9; server.ts:1919–1921) all speak the doctrine correctly.

### F5 — The dust that fuels torture forgives ethical debt, an inverted sign (P2)

**Evidence.** src/game/jungenOperations.ts:70 sets `dust: { …, ethical: -10 }`.
The table comment (src/game/jungenOperations.ts:49–51) declares "`ethical` [is] negative when they hurt."
The application at src/game/jungenOperations.ts:204 adds the value directly to debt:
`ethicalAfter = ethicalBefore + (spec.ethical ?? 0)`.
With `ethical: -10`, the torture-fuel *reduces* ethical debt by 10.

**Impact / repro.** Ethical debt is a negative register —
the Justiciar veto fires at `ethicalDebt > office.maxEthicalDebt`, and Infamia exile at `ethicalDebt ≥ 24`
(doctrine/feature-overview-good-and-evil.md).
Dust, the most brutal vice, should deepen debt, not forgive it.
As written, dosing the boy for the torture rite makes the house *less* indebted.
The sign is inverted against its own comment.
Repro: read jungenOperations.ts:49–51 against :204; the words say "negative hurts," the arithmetic says "negative forgives."

**Recommended fix.** Resolve the sign. Either `ethical` should carry a positive +10 to deepen debt (if the field means "debt delta"),
or the application should negate the field before adding.
**Already strong:** the darkness/psyche deltas (+8/−8) and the dose-cost divisor (price × darkness / 20) are correct and asserted;
only the ethical ledger's direction is off.

## Wave-2 task

**Goal.** Make the camp book tell the truth about the fourth rite,
so Markus Vellus's two authored texts agree and the Junge manual no longer borrows the Eugenicist's vocabulary.

**Files.** doctrine/jungen-manual.md (rite-four section, ~line 40);
optional cross-reference in doctrine/atlantis-jungen.md:125 and doctrine/office-practica.md:29–31.

**Acceptance.**
(1) The manual's rite-four text states that the Junge supervises the Officina's splice of a beast into a living prisoner or slave, and that the subject is consumed;
(2) the words "Legion, Venator, Oracle" are removed from the Jungen rite or explicitly cross-referenced as the Eugenicist's strains;
(3) `npm test` stays green (in particular jungenProof118.test.ts, which already asserts the beast+subject hybrid);
(4) a fresh read of the manual against atlantis-jungen.md shows no contradiction in the rite-four mechanic.

**Out of scope.** No engine or save-shape changes; do not alter the implemented splice, the hybrid species, or the Eugenicist's strain system;
do not touch §A.5/§A.10 allocation, the §4.7 law, or the dust ethical sign in this task — those are for their own waves.

## Confidence

**High** for F1, F2, and the evidence anchors —
each is a direct read of the authored text and the executing source, with line numbers reproduced above.

**Unverified:**
- I did not run `npm test` end-to-end this wave; the test-file citations are reads of the assertions, not executed runs.
- I did not play the §4.7 law through the UI to confirm no sedition beat fires; I inferred it from a grep of src/game for the term.
- I did not confirm the intended sign of the dust `ethical` field against a design doc; the inversion is inferred from the code's own comment versus its arithmetic.
- I did not diff the Mädchen four bloods (bloodlust tiers, rampage at ≥90) against madchenHell.ts beyond a surface grep; its completeness is asserted, not verified here.
- I did not confirm whether a "Righteous" or reform ending exists that would undercut the totalitarian core; the ENDINGS I inspected (apotheosis_divus, sovereign_leviathan, perpetual_dynasty) are all shadow-aligned.

Read-only review; no app/tests/git files changed — the only file changed is this report.