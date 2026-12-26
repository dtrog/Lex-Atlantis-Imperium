# Wave 118 — Seat 04: The Officina Generis splice is now a real eugenic operation

Angle: the doctrine's own eugenic frame — the Jungen's fourth rite, the Officina Generis splice: beast donor + human subject + mutagen dose → hybrid (`doctrine/atlantis-jungen.md:343-359`). Lane:
seat-04 eugenicist-doctrine; my edit scope was `src/game/beastLabEngine.ts` and `src/game/beastLabEngine.test.ts` only.

## Verdict

**Landed in the engine: the splicing rite is now a real eugenic operation, not a metadata seal.** `spliceJungenSubject` (`src/game/beastLabEngine.ts:746-831`) turns a tamed beast donor, a living
prisoner or slave, and a priced mutagen dose into a hybrid appended to the menagerie: the subject is consumed, and the hybrid wears the subject's name and the donor's combat stats
(`src/game/beastLabEngine.ts:788-803`, `:780-785`). Four new test cases pass (`src/game/beastLabEngine.test.ts:558`, `:620`, `:656`, `:714`); `tsc --noEmit` exits 0.

**What is not yet true on the shipped path.** At my last look before writing this report, `performJungenRite`'s splicing branch was still the Wave 116 seal — `beastId: proof.beastId || proof.targetId
|| heirId`, `subjectId: proof.subjectId || heirId`, `mutagenId: proof.mutagenId || 'jungen_rite'` (`src/game/jungenEngine.ts:331-337`) — and a grep found no production caller of `spliceJungenSubject`
(only `src/game/beastLabEngine.ts:746` and its test). The deed is real and proven at the engine seam; the seal is not yet forced through it. That caller is Lane A's file (seat-01 owns
`src/game/jungenEngine.ts`), so the exact call is written under Wiring notes. No picker, no citadel stage and none of the doctrine's three hybrid uses (`doctrine/atlantis-jungen.md:355-359`) were
built in this lane.

## What landed

All in `src/game/beastLabEngine.ts`; a pure insertion of 266 lines, 0 lines removed (`git diff --numstat`).

- **The callable operation.** `spliceJungenSubject(campaign, { beastId, subjectId, subjectKind: 'prisoner' | 'slave', mutagenId }) → JungenSpliceResult { state, ok, message, hybridId?, cost?, donorKind?, ethicsDelta?, tyrannyDelta? }` (`src/game/beastLabEngine.ts:746`, `:655-660`, `:663-673`).
   It is pure over `CampaignState`, matches the signature seat-01 asked for, and writes no Jungen mind-rite record and no darkness — the rite's own bookkeeping stays with `performJungenRite`.

- **The donor.** Five kinds: wolf, lion, chimera, bear, hyena (`:579-580`).
   A `campaign.pets` entry is accepted only if tamed (`:691-693`) and `donorKindOfBeast` classifies `species + name` — chimera tested first because the roster name is 'Chimera (Lion/Goat/Serpent)' (`:618-627`).
   Bare kind ids (`'chimera'`, `'wolf'`, …) resolve to copied spectacle-beast templates (wolf 64/15/2, hyena 74/18/2, lion 88/19/3, bear 112/22/6, chimera 120/23/5, all moveRange 3) (`:609-615`, `:715-730`), so the hyena — which has no menagerie pet — is still reachable.
   No runtime import from `spectacleInterventions.ts` (it already imports this module at `src/game/spectacleInterventions.ts:26`); the templates are copied and attributed at `:596-598`.

- **The subject.** `subjectKind: 'prisoner'` looks up `campaign.prisoners` (`:753-756`), `'slave'` looks up `campaign.slaves` (`:757-760`); anything else is refused with 'A splice needs a human subject: a prisoner or a slave.' (`:761-763`).
   A slave is consumed through `consumeSentient(campaign, subjectId, 'slave', cause)` (`:781`), so the existing remains and `activeSlaveId` handling run.
   A prisoner gets `recordRemains(..., { name, kind: 'prisoner', cause })` and is filtered out of `campaign.prisoners` (`:783-784`).
   The Junge, an heir, is never a default subject; there is no `|| heirId` anywhere in the new code (ruling at `docs/gamedev-team/wave-118/00-brief.md:20`).

- **The mutagen.** Three doses exported for the picker: `mutagen_mild` 40, `mutagen_standard` 70, `mutagen_saturated` 110 per donor tier (`:637-641`).
   Price is `costPerTier × OFFICINA_DONOR_TIER[kind]` with wolf 1, hyena 2, lion 3, bear 4, chimera 5 (`:587-593`, `:773`, helper `:648-652`) — 40 DA for a mild wolf dose, 350 for a standard chimera dose.
   An unknown dose (`:765-772`) or `dinarii < cost` (`:774-776`) is refused before anything is consumed.

- **The hybrid.** Appended to `campaign.pets` with `name = subjectName`, `species = 'Officina Generis Hybrid (<kind>)'`, `stats` an exact copy of the donor's and `abilityId` the donor's, `tamed: true`, `loyalty: 45`, `generation: donor.generation + 1`, `parents: [donor parent]`, mutations `sentient_hybrid`, `cross_species`, `officina_spliced` on top of the donor's (`:787-803`).
   The id comes from `nextUniqueBeastId(next, 'hybrid')` and the seed from `hashString`, so two successive splices of same-named subjects get distinct ids (asserted at `src/game/beastLabEngine.test.ts:751`). The donor pet itself is not consumed (asserted `:607`).

- **The ledger.** `dinarii − cost`, `ethicalScore − 18` clamped to −100, `alignment.tyranny + 5`, `recordDeed(state, 'eugenics', 'Spliced <name> with a <kind> donor in the Officina Generis.')`, the remains record, and a splice-specific `markusBriefing` ('The Officina Generis gene-vat settles: <name> rises, the <kind>'s body wearing <subject>'s name. … is no more.') (`:805-830`).
   Deltas are reported as `ethicsDelta`/`tyrannyDelta` so a caller can see the clamp (tested at `src/game/beastLabEngine.test.ts:747`, −5 from −95).

- **Refusals are total and side-effect-free.** Every refusal returns `ok: false`, `state` the identical campaign reference, one clear message (`:748`, `:755`, `:759`, `:762`, `:768-771`, `:775`, `:692`, `:698`, `:733`).
   `src/game/beastLabEngine.test.ts:656` covers the Junge/heir subject (`subjectKind` cast to 'heir' → refused), missing prisoner, missing slave, tamed non-donor hound, untamed wolf, unknown mutagen, unknown donor id, and 39 DA against a 40 DA price.

- **Tests.** Four cases appended to the existing `CASES` array (`src/game/beastLabEngine.test.ts:558` slave + tamed wolf: name, stats, mutations, parentage, consumption, deed, remains, ledger;
   `:620` prisoner + spectacle chimera: stats 120/23/5, ability `beast_firebreath`, no heir touched; `:656` refusals; `:714` tier pricing, donor classification, ethics clamp at −100 and distinct ids). Runner renamed from 18 to 22 cases at `:775`.
   The file is still a single runner over `CASES` as consolidated.


**Did not land (honest list):** no production caller in `src/game/jungenEngine.ts` at my last look; no `JungenOperationsPanel` picker; no 3D stage for the Officina splice; no mechanical use of a
hybrid in the arena's Unleashed slot (+15 fervor), a Zersetzung mission (−30 confidence) or the Domus pet slot (+5 fear) from `doctrine/atlantis-jungen.md:355-359` — the hybrid is today a pet record
with the donor's stats. No change to `eugenicsEngine.ts` `experimentGenetics` (the older, separate slave-splice engine): out of my scope.

## Evidence

Read:

- `docs/gamedev-team/wave-118/00-brief.md:20` (Ruling 1), `:41` (splicing proof must be beastId + subjectId + mutagenId, never the heir), `:45` (Lane A item 5: real Officina Generis hybrid through `beastLabEngine.ts`), `:86-88` (working rules, report contract).

- `doctrine/atlantis-jungen.md:343-353` — the three proofs, the single-cycle operation, 'with the beast's combat stats and the subject's name. The Junge graduates Elite after the splicing resolves.'; `:355-359` — the three hybrid uses;
   `doctrine/jungen-manual.md:40` — Vellus's recruitment lie, quoted nowhere in code and not implemented.

- `src/game/beastLabEngine.ts:323-410` — `consumeSentient` (cause → remains, `activeSlaveId` cleared at `:343`), `:413-419` — `nextUniqueBeastId`, `:487-565` — the older `hybridBreedSentient` (kept untouched; its `beast × kind` species and `Sentient Hybrid (…)` naming differ from the Officina's).

- `src/game/spectacleInterventions.ts:76-79` — `SpectacleBeast` kind list; `:585-593` — `SPECTACLE_INTERVENTION_COSTS` (the tier order); `:672-719` — `UNLEASHED_BEASTS`; `:940` — moveRange 3;
   `:26` — it imports `consumeSentient` and `hashString` from `beastLabEngine`, hence the copy.

- `src/game/types.ts:936-969` — `BeastCompanion` (mutations, parents, generation); `:3602-3615` — `RemainsRecord` / kinds; `:85-113` — `DeedEntry`, `Prisoner`;
   `src/game/deedsEngine.ts:37-58` — `recordDeed` sets a generic briefing that our splice briefing then replaces (`src/game/beastLabEngine.ts:816-820`).

- `src/game/jungenEngine.ts:264-275` — `JungenRiteProof` (has beastId, subjectId, mutagenId; no subjectKind); `:291-369` — `performJungenRite`; `:330-338` — the splice branch as it stood at my last read; `:339-359` — its darkness and record write.

- `src/game/beastLabEngine.test.ts:525-557` — the pre-existing `consumeSentient` case whose slave fixture shape I reused; `:1-29` — imports and `rich()`; `:577-595` before my edit — the single-runner shape.

- `scripts/gamedev-wave.mjs:95-125`, `:238-309` — report contract and uniqueness of the Wave-2 title.


Ran (executed, not read):

- `./node_modules/.bin/tsx --test src/game/beastLabEngine.test.ts` → `✔ beastLabEngine.test.ts — 22 cases (87.5ms)`, `tests 1`, `pass 1`, `fail 0`, exit 0.

- `./node_modules/.bin/tsc --noEmit` → exit 0 (whole project), immediately after the test edit and again after the test run.

- `git diff --numstat src/game/beastLabEngine.ts src/game/beastLabEngine.test.ts` → `266 0` and `200 2` (the two test deletions are the old runner title and the closing bracket replaced by the appended cases).
   `git status --short` shows my two source files modified and no other file touched by me.

- `node scripts/gamedev-wave.mjs --wave 118 --implementation --no-unit --no-parity` — run after this report was written; see the line quoted to the lead.


Doctrine → code, the splice:

| Doctrine (`doctrine/atlantis-jungen.md:343-353`) | Code now | Status |
| --- | --- | --- |
| Beast donor: wolf, lion, chimera, bear or hyena | `OFFICINA_DONOR_KINDS` + `resolveDonor` (`src/game/beastLabEngine.ts:579-580`, `:685-735`) | holds; actors' menagerie donor must be tamed |
| Human subject: prisoner or slave | `src/game/beastLabEngine.ts:751-763`, `:780-785` | holds |
| Mutagen dosage, cost in DA scaling with the beast's tier | `MUTAGEN_DOSES`, `mutagenCostForDonor` (`:637-641`, `:648-652`, `:773`) | holds; tiers mirror the arena release prices (`spectacleInterventions.ts:585-593`) |
| Single cycle consumes the subject → hybrid | `consumeSentient` / `recordRemains` then append (`:780-803`) | holds |
| Hybrid: beast's combat stats, subject's name | `stats: { ...donor.stats }`, `name: subjectName` (`:790`, `:800`) | holds (tested: `src/game/beastLabEngine.test.ts:586-587`, `:643`) |
| Junge graduates Elite after the splice resolves | `performJungenRite` still seals separately (`src/game/jungenEngine.ts:331-359`) | not wired — seat-01 / lead |
| Hybrid uses: +15 arena fervor, −30 Zersetzung confidence, +5 fear as pet | none reads `officina_spliced` hybrids yet | not landed — Wave 2 |

## Wiring notes (lead)

1. **The caller — `performJungenRite`'s splicing branch (`src/game/jungenEngine.ts:330-338`).** Seat-01 should, before writing `mindRites.splicing`, call `spliceJungenSubject(campaign, { beastId: proof.beastId ?? '', subjectId: proof.subjectId ?? '', subjectKind, mutagenId: proof.mutagenId ?? '' })`, return `{ state: campaign, ok: false, message: res.message }` when `!res.ok`, and otherwise build the rite record on `res.state` — the helper writes no mind-rite record and no darkness, so the existing `JUNGEN_DARKNESS_RISE.splicing` and operation record (`src/game/jungenEngine.ts:339-359`) keep their place.
   `JungenRiteProof` (`src/game/jungenEngine.ts:264-275`) has no `subjectKind` field today: add `subjectKind?: 'prisoner' | 'slave'` and pass it, or derive it by checking `campaign.prisoners` first and `campaign.slaves` second — never default to the heir.
   The exact helper signature is `src/game/beastLabEngine.ts:655-660`, `:746`.

2. **Briefing text ordering.** `recordDeed` writes its own `markusBriefing` (`src/game/deedsEngine.ts:57`) and my helper then sets the splice briefing (`src/game/beastLabEngine.ts:816-820`).
   If `performJungenRite` writes a seal message after the call, choose one text to keep; do not expect the splice line to survive an overwrite.

3. **The picker (`src/components/JungenOperationsPanel.tsx`, the splice button around `:371-384` in Wave 117).** Donor: tamed `campaign.pets` filtered by `donorKindOfBeast` (`src/game/beastLabEngine.ts:618-627`) **plus** five rows for the bare kind ids ('wolf' … 'chimera') so the spectacle donor path is visible (no hyena or lion pet is guaranteed in a campaign); show `OFFICINA_DONOR_TEMPLATES[kind]` stats (`:609-615`).
   Subject: `campaign.prisoners` (`id`, `name`) and `campaign.slaves` (`id`, `name`) — pass the matching `subjectKind`. Mutagen: `MUTAGEN_DOSES` (`:637-641`) with price preview `mutagenCostForDonor(kind, mutagenId)` (`:648-652`) and `campaign.dinarii` guard.
   On `ok: false` show `message`; on success use `state`, `hybridId`, `cost` for the receipt.

4. **What the UI and the stage must not assume.** `spliceJungenSubject` accepts only `subjectKind: 'prisoner' | 'slave'`; a 'captured enemy' from the doctrine (`doctrine/atlantis-jungen.md:347`) has to exist as a `campaign.prisoners` entry (`Prisoner.source` is `'siege' | 'assassination' | 'raid' | 'brawl'`, `src/game/types.ts:101`).
   The hybrid record has no `splicedFrom` field beyond `parents` + mutations (`src/game/beastLabEngine.ts:799-802`); Lane B can select it by `mutations.includes('officina_spliced')`.
   The three doctrine uses (+15 fervor in Unleashed, −30 Zersetzung confidence, +5 fear as pet) are not read by any code in this lane — file them as the Wave-2 follow-up if they are wanted in the arena/Zersetzung/dossier UI.

5. **Tests for the lead's gate.** The only test-file change is `src/game/beastLabEngine.test.ts` (runner string 18 → 22 at `:775`); the parity manifest was not touched (brief `:86`). `tsc --noEmit` is 0 at the time of writing;
   Lane A's files were still being edited by seat-01 concurrently, so re-run the fleet at integration.


## Wave-2 task

### W2-EUGENICIST-118-01 — Put the Officina picker on the panel, the splice proof in the seal, and the splice on the citadel stage

Give `JungenOperationsPanel` a donor / subject / mutagen picker bound to `spliceJungenSubject` (`src/game/beastLabEngine.ts:746`) so the fourth rite cannot be attempted without all three proofs, have
`performJungenRite` pass those proofs through instead of the Wave 116 placeholder (`src/game/jungenEngine.ts:331-337`), and stage the resolved splice in the walked 3D citadel using the Officina
Generis set from `doctrine/atlantis-jungen.md:443-458` (cyan surgical ring, mutagen drip, the gene-vat). Acceptance: no UI path seals splicing without a real donor, living subject and dose; a sealed
rite displays the hybrid it actually produced (name, donor stats); the camera restores to the player; existing Jungen and beastLabEngine tests stay green. Files:
`src/components/JungenOperationsPanel.tsx`, `src/game/jungenEngine.ts`, `src/components/ImperiumWorld3DView.tsx` (lane owners as in `docs/gamedev-team/wave-118/00-brief.md:26-36`), plus tests.

## Confidence

- **High** on the helper's behaviour: the four new cases were executed and passed (22-case run), and `tsc --noEmit` exits 0 over the whole project. The ledger deltas, consumption paths, refusals and pricing cited above are assertions that ran, not readings.

- **High** on the line numbers cited for `src/game/beastLabEngine.ts` and `src/game/beastLabEngine.test.ts`: read from the working tree after the edits.
   Line numbers in other seats' files (`src/game/jungenEngine.ts:331-337`, `:264-275`) are as read during this seat and may have moved since seat-01 is editing that file concurrently.

- **Unverified by execution:** the production caller path (`performJungenRite` → `spliceJungenSubject`), any UI picker, any 3D stage or browser look, and any hybrid use in arena/Zersetzung.
   Unverified also whether seat-01 had landed their call between my last grep and this file: a fresh `grep spliceJungenSubject src` plus the integration test is the check.

- **Not run:** the full unit fleet / full gate over the wave (brief `:86` says the lead runs it); the gate was run only in `--implementation --no-unit --no-parity` mode to validate this report's shape.
   No other seat's report or code was read as authority for a claim here.


_Seat 04 wrote only `src/game/beastLabEngine.ts`, `src/game/beastLabEngine.test.ts` and this report; no other seat's files, no doctrine, no git commit._