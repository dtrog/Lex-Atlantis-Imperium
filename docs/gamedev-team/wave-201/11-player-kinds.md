# Wave 201 — Player Kinds Review

## Verdict

Conditional pass (grade C+/B-). Two of the seven canonical player kinds — the Ascetic and the Vice-Addict — are fully realized identities: each owns a dedicated plain-TS engine, a named wave task (W2-PK-01 `asceticEngine.ts`, W2-PK-02 `viceEngine.ts`), a persistent title ('Ascetic', asceticEngine.ts:55), a payoff loop, and a passing unit suite (18/18 cases for the ascetic). The other five kinds are verbs-and-echoes, not identities: the sadist, tyrant, Machiavellian, eugenicist, and role-player can all *do* their thing (torture, make example, cull, manipulate, experiment, hold office), but only the Machiavellian has a creation trait, only the civic role-player has a named title, and no single resolver maps a campaign to 'what kind of player am I'. The clearest defect is that the word 'sadistic' is a label on the NPC Imperator (imperatorTemperament.ts:16), not on the player whose torture deeds feed it. This is shippable — every kind has at least one supported verb — but the identity layer is fragmented across four disconnected systems (six traits, three moral stances, twenty-two offices, seven civic roles). Wave-2 should add one pure selector so all seven kinds get the same name-and-read-back the Ascetic already has.

## Evidence inspected

Executed commands (read-only):
- `./node_modules/.bin/tsx --test src/game/asceticEngine.test.ts` → 'asceticEngine.test.ts — 18 cases (167.866416ms)', tests 1 / pass 1 / fail 0, exit 0.
- `grep -n` probes over src/game/*.ts pinning every anchor below: imperatorTemperament.ts, tortureEngine.ts, asceticEngine.ts, viceEngine.ts, lifeSimEngine.ts, morality.ts, companionLore.ts, civicRoleEngine.ts, operativeEngine.ts, eugenicsEngine.ts, doctrineStance.ts, types.ts.
- `grep -n 'playerKind|PlayerKind|player_kind'` over src/ → 2 hits, both inside src/game/playerKinds118.test.ts; no source resolver exists in src/game/.

Files read (game logic, doctrine, prior-wave reference):
- src/game/asceticEngine.ts (407 lines) — the model of a fully supported kind.
- src/game/viceEngine.ts (805 lines) — the vice-addict loop.
- src/game/tortureEngine.ts, src/game/imperatorTemperament.ts — sadist/tyrant verbs and the throne mood.
- src/game/lifeSimEngine.ts — creation traits, manipulate/extort/pickpocket, 'Ruthless Schemer' life-sim title.
- src/game/morality.ts, src/game/doctrineStance.ts, src/game/companionLore.ts, src/game/types.ts — the identity read-back axes.
- src/game/civicRoleEngine.ts (seven civic roles), src/game/operativeEngine.ts (eugenicist office), src/game/eugenicsEngine.ts.
- doctrine/atlantis-maedchen.md, doctrine/atlantis-jungen.md, doctrine/feature-overview-good-and-evil.md.
- docs/gamedev-team/wave-98/00-synthesis.md, docs/gamedev-team/REPORT_TEMPLATE.md, .agents/skills/lex-gamedev-team/SKILL.md.

Exact copies (verified this wave):
- imperatorTemperament.ts:16 — "export type ImperatorMood = 'benevolent' | 'pragmatic' | 'sadistic';"
- morality.ts:42-44 — "case 'good': return 'Righteous'; case 'evil': return 'Ruthless'; default: return 'Unaligned';"
- doctrineStance.ts:15 — "Conduct-based doctrine: tyranny ≥ 25 means the realm rules by terror."
- asceticEngine.ts:31 — "export const OBSERVANCES: readonly AsceticObservance[] = ["
- asceticEngine.ts:55 — "export const ASCETIC_TITLE = 'Ascetic';"
- asceticEngine.ts:70 — "export const ASCETIC_BENEDICTION_AUCTORITAS = 40;"
- asceticEngine.ts:203 — "export function asceticTitle(campaign: CampaignState): string {"
- viceEngine.ts:65 — "export const PLAYER_DOSE_HIGH_ENERGY: Record<SubstanceId, number> = {"
- tortureEngine.ts:36 — "export const TORTURE_TECHNIQUES: TortureTechnique[] = ["
- tortureEngine.ts:368 — "Only one graded torture act may be performed per cycle."
- operativeEngine.ts:37 — "{ id: 'eugenicist', name: 'Eugenicist', title: 'Magister Generis', costDinarii: 260, ... }"
- companionLore.ts:258 — "alignmentStance: 'Ruthless & Manipulative' | 'Machiavellian Pragmatist' | 'Principled Sovereign';"
- companionLore.ts:281 — "alignmentStance: 'Ruthless & Manipulative',"
- civicRoleEngine.ts:75 — "/** The role's signature verb (distinct across all seven roles). */"
- civicRoleEngine.ts:166 — "export const CIVIC_ROLES: CivicRoleDef[] = ["
- viceEngine.ts:52 — "export function playerWithdrawalEnergyCost(playerAddiction: number, playerWithdrawal: number): number {"
- tortureEngine.ts:116 — "export function interrogatePrisoner("
- tortureEngine.ts:164 — "export function makeExample("
- lifeSimEngine.ts:73 — "id: 'ruthless_machiavellian',"
- lifeSimEngine.ts:418 — "title: 'Ruthless Schemer',"
- lifeSimEngine.ts:580 — "if (agent.relationship.lastCoercedCycle === campaign.cycle) {"
- companionLore.ts:265 — "export function buildCompanionMotivation(campaign: CampaignState): CompanionMotivationProfile {"
- civicRoleEngine.ts:981 — "export function civicRoleForOffice(officeId: DoctrinalOfficeId): CivicRoleId {"
- eugenicsEngine.ts:41 — "export function chooseEugenicsTraits("

## Findings

| ID | Sev | Evidence | Impact / repro | Recommended fix |
| --- | --- | --- | --- | --- |
| PK-201-01 | P1 | grep 'playerKind' over src/ hits only playerKinds118.test.ts; the identity axes are split across lifeSimEngine.ts:35 (6 traits), morality.ts:42-44 (3 stances), operativeEngine.ts:37 (22 offices), civicRoleEngine.ts:166 (7 roles) | No single resolver names a player's kind; a 40-cycle torture+cull run never reads 'you are a Tyrant' the way a 3-vow run reads 'Ascetic'. Repro: play dark, open dossier, no kind banner appears. | Add a pure `playerKind(campaign)` selector (Wave-2 task). |
| PK-201-02 | P1 | 'sadistic' is an ImperatorMood on the throne (imperatorTemperament.ts:16); player sadism lives in tortureEngine.ts:116 interrogatePrisoner / :164 makeExample / :368 one-per-cycle guard, all writing tyranny/shadow, never a player title | The only place 'sadistic' is printed as a label is the NPC mood; the player who commits the sadism is never named, conflating self and state. Repro: raise imperatorWickedness, read 'mood: sadistic' while your own kind stays blank. | Emit a player-facing Sadist/Tyrant title from alignment.tyranny + torture deeds, mirroring asceticTitle (asceticEngine.ts:203). |
| PK-201-03 | P2 | eugenicist is a hired office, 'Magister Generis' (operativeEngine.ts:37, :271), not a trait; no eugenicist entry in lifeSimEngine.ts:35-80 | Eugenicist identity evaporates on leaving office — it is a job, not a sovereign identity. Repro: dismiss the eugenicist operative, observe no residual 'eugenicist' label. | Treat office id as one signal, not the whole identity; derive a standing Eugenicist kind from eugenics deeds (culls, experiments). |
| PK-201-04 | P2 | Machiavellian has trait (lifeSimEngine.ts:73, ethicalShift -28), coercion guard (lifeSimEngine.ts:580, :642, :681), life-sim title 'Ruthless Schemer' (lifeSimEngine.ts:418), and a companion stance (companionLore.ts:258) — but no single persistent title like 'Ascetic' | The strongest verb+trait combo, yet its identity is scattered across four files with no unified read-back. Repro: full manipulation run shows trait + 'Ruthless Schemer' + companion text but no kind banner. | Consolidate into the resolver; reuse the stance already computed by buildCompanionMotivation (companionLore.ts:265). |
| PK-201-05 | P2 | Creation offers 6 traits (lifeSimEngine.ts:35); none for sadist, tyrant, vice-addict, eugenicist, or role-player | Creation taxonomy and kind taxonomy are different vocabularies; a player cannot choose 'be a sadist' at creation. Repro: open creation, count traits vs. the seven kinds. | Either add creation traits for the dark kinds or stop implying kind = trait; let the resolver name kinds post-hoc from deeds. |

### Loop vs identity scorecard

| Kind | Verb loop | Identity label | Verdict |
| --- | --- | --- | --- |
| Ascetic | keepObservance, Benediction, stipend (asceticEngine.ts:309/:70/:178) | 'Ascetic' title (asceticEngine.ts:55) | PASS |
| Vice-addict | dose high, withdrawal, dependence (viceEngine.ts:65/:52) | none (Empty-Cup cross-check only) | CONDITIONAL |
| Sadist | interrogate, makeExample, torture act (tortureEngine.ts:116/:164/:368) | none — 'sadistic' is the NPC mood | FAIL (identity) |
| Tyrant | torture/cull + tyranny axis (types.ts:3452) | 'terror' doctrine + 'Ruthless' stance, no title | CONDITIONAL |
| Machiavellian | manipulate/extort/pickpocket, guarded (lifeSimEngine.ts:576/:642/:681) | trait + 'Ruthless Schemer', no unified title | CONDITIONAL |
| Eugenicist | chooseEugenicsTraits, experiments, cull (eugenicsEngine.ts:41) | office 'Magister Generis' only (operativeEngine.ts:37) | CONDITIONAL |
| Role-player | 7 signature verbs, 21 duties (civicRoleEngine.ts:75/:885) | 7 Latin titles (civicRoleEngine.ts:166/:981) | PASS (other axis) |

### Identity surfaces today

Every place the code currently names a kind-ish label, so the fix reuses existing vocabulary instead of inventing new strings:
- asceticEngine.ts:203 asceticTitle → 'Ascetic' — the only true player-kind title in the codebase.
- companionLore.ts:258/:281 alignmentStance → 'Ruthless & Manipulative' | 'Machiavellian Pragmatist' | 'Principled Sovereign'.
- lifeSimEngine.ts:418 title → 'Ruthless Schemer' (a life-sim outcome label, not a kind).
- operativeEngine.ts:37 title → 'Magister Generis' (the eugenicist office title).
- civicRoleEngine.ts:166 CIVIC_ROLES → seven Latin role titles, each with a distinct verb (civicRoleEngine.ts:75).
- doctrineStance.ts:13 → 'reform' | 'terror' (a realm stance, not a personal kind).
- morality.ts:42-44 → 'Righteous' / 'Ruthless' / 'Unaligned' (the three-point moral compass).
- imperatorTemperament.ts:16 → 'benevolent' | 'pragmatic' | 'sadistic' (the NPC throne mood, not the player).
- lifeSimEngine.ts:35 CHARACTER_TRAITS → six creation names (silver_tongued, iron_blooded, shadow_fingered, ascetic_jurist, ruthless_machiavellian, benevolent_steward).
- types.ts:3452 alignment.tyranny / shadow → numeric axes with no human label.

### Doctrine mapping (Mädchen blade vs Jungen mind)

The seven kinds do not sit on a single ladder; the two doctrine paths (read this wave) each host a subset, and two kinds sit on neither:
- **Mädchen (blade / bloodlust)** — the sadist and the tyrant: slay / spare / humiliate verdicts and the Four Bloods ladder; the torture/execution verbs (tortureEngine.ts:116/:164) and the tyranny axis (types.ts:3452) are this path's mechanics.
- **Jungen (mind rites)** — the Machiavellian and the eugenicist: Zersetzung → Torture → Interrogation → Genetic Splicing; manipulate/extort/pickpocket (lifeSimEngine.ts:576/:642/:681) and chooseEugenicsTraits (eugenicsEngine.ts:41) are this path's mechanics.
- **Neither path** — the vice-addict and the ascetic are a body/temperance axis (indulgence vs. renunciation, viceEngine.ts vs. asceticEngine.ts), not a Mädchen/Jungen one.
- **Orthogonal** — the role-player is a civic-office axis (civicRoleEngine.ts), independent of the dark ladder entirely.
This split explains why there is no single resolver: the kinds were implemented under four different frames, and only the Ascetic was ever given a title.

### Notes on the seven-kind taxonomy

The canonical seven-kind list (sadist, vice-addict, tyrant, Machiavellian, eugenicist, ascetic, role-player) comes from the seat question in `.agents/skills/lex-gamedev-team/SKILL.md`; it is a review vocabulary, not a string the game prints. The game's own vocabulary is four overlapping sets — six creation traits (lifeSimEngine.ts:35), a three-point moral compass (morality.ts:42-44), twenty-two offices (operativeEngine.ts:37), and seven civic roles (civicRoleEngine.ts:166) — and no place reconciles them. Concretely:
- 'Tyrant' exists only as a numeric axis (alignment.tyranny, types.ts:3452) and a realm stance ('terror', doctrineStance.ts:13), never as a printed personal title.
- 'Sadist' exists only as the Imperator's mood (imperatorTemperament.ts:16).
- 'Vice-addict' exists only as a save counter (dependence / playerWithdrawal) and an Empty-Cup cross-check, never a title.
- 'Eugenicist' exists only as an office title (operativeEngine.ts:37).
- 'Machiavellian' exists as a trait label (lifeSimEngine.ts:73) and a companion stance (companionLore.ts:258), but no unified title.
- 'Role-player' is the only kind whose title set is richer than the Ascetic's, and it is a different (civic) axis.

### Per-kind audit

- **Ascetic** — verbs: keepObservance (asceticEngine.ts:309) with vows of alms / empty-cup / cold-lamp (asceticEngine.ts:31), Benediction at Auctoritas 40 (asceticEngine.ts:70), stipend 25+floor(Auctoritas/5) capped 50 (asceticEngine.ts:178). Identity: title 'Ascetic' (asceticEngine.ts:55) via asceticTitle (asceticEngine.ts:203), streak 3. **Full loop + identity + payoff — PASS.**
- **Vice-addict** — verbs: consumeSubstance player branch, first-dose high (viceEngine.ts:65), withdrawal energy cost (viceEngine.ts:52), dependence 0-100. Identity: no named title; read-back via the Ascetic Empty-Cup cross-check (asceticEngine.ts voidEmptyCupOnDose). **Full loop, weak title — CONDITIONAL.**
- **Sadist** — verbs: interrogatePrisoner (tortureEngine.ts:116), makeExample (tortureEngine.ts:164), applyTortureAct once/cycle (tortureEngine.ts:368), beastInterrogation. Identity: none player-facing; 'sadistic' is the throne's mood (imperatorTemperament.ts:16). **Verbs only, identity mislabeled — FAIL on identity.**
- **Tyrant** — verbs: the torture/execution verbs above plus cull and state-security; the alignment.tyranny axis (types.ts:3452). Identity: doctrineStance 'terror' at tyranny ≥25 (doctrineStance.ts:15), 'Ruthless' (morality.ts:43), companion 'Ruthless & Manipulative' (companionLore.ts:281). **Strong verbs + strong read-back, no title — CONDITIONAL.**
- **Machiavellian** — verbs: manipulate (lifeSimEngine.ts:576), extort (:642), pickpocket (:681), each once/cycle guarded (:580); Zersetzung/propaganda. Identity: trait 'ruthless_machiavellian' ethicalShift -28 (lifeSimEngine.ts:73), life-sim title 'Ruthless Schemer' (:418), companion 'Machiavellian Pragmatist' (companionLore.ts:258). **Strongest dark identity short of a title — CONDITIONAL.**
- **Eugenicist** — verbs: chooseEugenicsTraits (eugenicsEngine.ts:41), experimentGenetics, cull, beast splicing. Identity: office 'Magister Generis' (operativeEngine.ts:37, :271) — office-bound, no trait. **Verbs + office title only — CONDITIONAL (transactional).**
- **Role-player** — verbs: seven civic roles with distinct signature verbs (civicRoleEngine.ts:75, :166) and 21 duties (civicRoleEngine.ts:885). Identity: named Latin titles (Civis Atlantis, Examinator Civium, Scriptor Legis, Custos Tabularii, Vox Extera, Custos Quietis, Dispensator Horrei) via civicRoleForOffice (civicRoleEngine.ts:981). **Richest identity, orthogonal to the moral kinds — PASS (different axis).**

Already strong:
- Ascetic loop is complete and tested: observances (asceticEngine.ts:31), Auctoritas 0-100, title 'Ascetic' (asceticEngine.ts:55), Benediction tier at 40 (asceticEngine.ts:70), stipend cap (asceticEngine.ts:178), one-per-cycle guard (asceticEngine.ts:309); 18/18 tests pass.
- Vice-addict loop is complete: first-dose high (viceEngine.ts:65), withdrawal energy cost (viceEngine.ts:52), dependence counter; the Ascetic Empty Cup cross-checks the dose.
- Machiavellian coercion landed with a real exploit guard: once per cycle per agent (lifeSimEngine.ts:580, :642, :681), paid from the citizen's own purse.
- Torture loop is office-gated and once-per-cycle with atrocity debt (tortureEngine.ts:116/:164/:368).
- The companion is a strong identity mirror: it names the stance and coaches verbs (companionLore.ts:258, :265, :281).
- Civic roles give seven genuinely distinct signature verbs (civicRoleEngine.ts:75, :166).

## Wave-2 task

**W2-PK-201-01 — a single `playerKind` identity selector.**

- Goal: give every one of the seven kinds the same named-title-plus-read-back the Ascetic already has, from one pure, deterministic selector — no new save field, no React.
- Files: new `src/game/playerKinds.ts` (+ colocated `src/game/playerKinds.test.ts`); optionally surface the title beside the existing Codex alignment tiles only if a pure helper already exists to reuse.
- Acceptance:
  - `playerKind(campaign)` returns exactly one of the seven ids (sadist / vice-addict / tyrant / machiavellian / eugenicist / ascetic / role-player) for a bare `createInitialCampaign` save — no throw, no NaN.
  - Deterministic precedence documented in-code; inputs are tyranny/shadow (types.ts:3452), viceState addiction, ascetic streak/title (asceticEngine.ts:55, :203), current office (operativeEngine.ts:37), and traits (lifeSimEngine.ts:35).
  - `playerKindTitle(campaign)` mirrors asceticTitle (asceticEngine.ts:203) and returns a stable string for all seven kinds.
  - `./node_modules/.bin/tsx --test src/game/playerKinds.test.ts` passes; `npm run lint` reports 0 errors.
- Derivation precedence (sketch, to be documented in-code):
  1. If asceticTitle(campaign) is the held 'Ascetic' title → ascetic (asceticEngine.ts:203, :55).
  2. Else if currentOfficeId is 'eugenicist' → eugenicist (operativeEngine.ts:37).
  3. Else if alignment.tyranny ≥ 25 and torture/make-example deeds dominate → tyrant; torture-only sadism → sadist (types.ts:3452, tortureEngine.ts:368).
  4. Else if viceState.playerAddiction is high and ascetic streak is 0 → vice-addict (viceEngine.ts:52).
  5. Else if traits include ruthless_machiavellian or manipulation/extort deeds → machiavellian (lifeSimEngine.ts:73).
  6. Else if the current civic role is not 'citizen' → role-player (civicRoleEngine.ts:166, :981).
  7. Else fall back to 'citizen' (the pre-kind baseline).
- Out of scope: no screen/UI rewrite, no new CampaignState fields (derived only), no new art/audio, no changes to torture/vice/ascetic/civic engines, no doctrine text edits.

## Confidence

Medium-high. High: the ascetic and vice loops, the Machiavellian guard, the torture loop, and every cited file:line were read directly this wave, and the ascetic test was executed (18/18 pass, exit 0). Medium: I did not run the full `npm test` or `npm run lint`, nor open a browser to watch the Codex/dossier render — identity read-back is inferred from source contracts (companionLore.ts, asceticTitle) and the W2-PK-06 test name, not from a live UI.

Unverified:
- Whether the Codex/dossier renders a 'Tyrant' or 'Sadist' banner anywhere (grep over src/ found no such string).
- `npm run lint` and full `npm test` green-ness on the current dirty tree (HEAD cc20efbd1c6ce099fc733cfe998f9a7d87680e32).
- Browser/WebGL rendering of the identity panel (not opened this wave).
- Whether doctrineStance 'terror' (doctrineStance.ts:15) is player-visible or engine-only.
- Exact current viceState field names for addiction (viceEngine.ts was read for the loop, not for the full save shape).

Read-only: the only file written is this report.

