# Doctrinal Office Practica — The Five Offices at Work (Waves 16–17)

> **Codex Classification:** Volumen XIV (*Anima Imperii*) · The Five Doctrinal Offices of the Sand, the Alembic, the Mind and the Grave
> **Principium:** *"Officium tenet; opera facit."* — The office is held; the work is done.
> **Archival Seal:** *Recorded by the Chancery of Markus Vellus, Magister Umbrae (§2.10), at the request of the five offices*

![The Libitinarius — Undertaker of the Marble](../src/assets/images/lore_libitinarius_mortuary.jpg)

> *Markus Vellus:* "A seal on a door is only paint. In the sixteenth wave the five offices of the sand were given hands: the **Eugenicist** cuts a new strain from living flesh, the **Chemist** bends a mind with a draught, the **Psychiatrist** reshapes an inmate's psyche, the **Executioner** pronounces a sentence the city remembers, and the **Libitinarius** chooses what the dead pay forward. Hold the office — or hold the Imperium — choose one subject, choose one protocol, and the ledger changes. **One practice per office each cycle.** The callings remain the callings; these are the offices' own powers."

---

## I. The Offices at Work — One Practice per Office Each Cycle

At **Polity → Arena** (the same arena tab that carries the Eight Callings), the panel **`data-testid="office-practices"`** is mounted in its own full-width **`lg:col-span-12`** block **after `ArenaCallingsPanel`**. Its kicker is **The Offices at Work**, its title is **Doctrinal Office Practica**, and its subtitle is **Hold the office (or the Imperium) · one practice per office each cycle**. Five article cards are drawn in the stable order **`OFFICE_PRACTICE_IDS = ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius']`** — the same five arena-relevant offices that appear as Doctrinal Office callings, now with their own powers.

**Callings vs. practica.** A *calling* is office-flavoured and **not** office-gated (only the `polity_arena` stage gate applies; see [`docs/arena-callings.md`](arena-callings.md)). A *practice* is the office's own power and **is** office-gated. The gate is exactly `campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'` (checked by `officePracticeView`):

```
campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'
```

So an **Imperator** may exercise all five practices, while any other sovereign exercises only the one office they currently hold. The gate is checked in `officePracticeView`; the engine never consults `unlockedOfficeIds` for a practice. A practice then locks its office for the cycle: a new attempt is refused once **`lastCycle[officeId] === cycle`** (the engine writes the floored, non-negative current cycle). One practice per office per cycle — not one across all five offices; the Imperium can still act once in each office's name per cycle. A failed attempt never stamps the lock.

| Office (`id`) | Latin | Cost | Target (`targetLabel`) |
| :--- | :--- | :--- | :--- |
| **Eugenicist** (`eugenicist`) | *Magister Generis* | `40 DA` + `10 energy` | `Living slave below Splice Tier 3` |
| **Chemist** (`chemist`) | *Magister Chemiae* | `20 energy` | `Living slave` |
| **Psychiatrist** (`psychiatrist`) | *Medicus Mentis* | `10 DA` | `Non-enslaved asylum inmate` |
| **Executioner** (`executioner`) | *Carnifex Imperii* | `0 DA` · `0` energy | `War captive` |
| **Libitinarius** (`libitinarius`) | *Undertaker of the Marble* | `0 DA` · `0` energy | `Remains awaiting the rites` |

Executioner and Libitinarius cost `0 DA` and `0` energy. Every cost is paid from the treasury (`dinarii`) and the energy stockpile (`energyStockpile`) before the protocol resolves; a practice that cannot pay is refused, and the deduction floors at zero rather than going negative.

### The common contract

- **`officePracticeView(campaign, id)`** is pure and preview-only. It returns `{ id, name, latin, blurb, targetLabel, usedThisCycle, subjects, protocols }`: `subjects` is `{ id, name, detail }[]` (eligible targets in roster order), and `protocols` is `{ id, name, description, effect, costDinarii, costEnergy, available, reason }[]` (all three share the office's cost and its availability verdict/reason).
- **`performOfficePractice(campaign, officeId, protocolId, subjectId)`** returns **`{ state, ok, message }`**. It is pure: the input campaign is never mutated; on success it returns a new campaign with the cost paid, the protocol applied, `officePractices.lastCycle[officeId]` stamped with the current cycle, and `markusBriefing` set to the outcome message. On failure (`ok: false`) `state` is the unchanged input campaign and `message` says why; the lock is not consumed.
- **Availability order.** The engine settles the office-level verdict in one fixed order: **office gate → already practised → no subjects → costs lacking**. Only the first failing check supplies `reason`. An unheld office reports `Requires the office of <Office> (or the Imperium).`; a spent cycle reports `Already practised this cycle.`; an empty subject list reports the office's empty reason (below); lacking funds report e.g. `Requires 40 DA and 10 energy.`, `Requires 10 energy.`, `Requires 20 energy.` or `Requires 10 DA.` (a single lacking cost is named alone). All three protocol buttons show that same `reason` and are unavailable.
- **Subject and protocol validation.** An unknown office, unknown protocol, unavailable office/cost/cycle, or a `subjectId` outside the eligible list returns `ok: false` with `state` unchanged (an ineligible subject reads `Choose an eligible <targetLabel>.`). The UI also disables every protocol button when there is no subject: `const usable = protocol.available && hasSubject;`.

---

## II. Eugenicist — *Magister Generis*: The Splice Protocols

**Target:** living slaves with `geneticTier < 3` (`health > 0`; tier is floored and clamped to `0–3` for eligibility, so tier `0`, `1` and `2` are eligible and tier `3` is not). The subject detail is **`Splice tier N · health H`**. **Cost:** `40 DA` + `10 energy`. An empty list reports `No living slave below Splice Tier 3 is available.`

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Legion Strain** (`legion`) | `might +3`, `resilience +3`, `health −10`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Legion Strain'` |
| **Venator Strain** (`venator`) | `agility +4`, `cunning +2`, `health −8`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Venator Strain'` |
| **Oracle Strain** (`oracle`) | `intellect +4`, `charisma +2`, `health −6`; `geneticTier + 1` (cap `3`); `experimentalStrain = 'Oracle Strain'` |

Every splice raises `geneticTier + 1` up to the cap `3`, clamps the affected stats to `1–12`, holds health in `1–100` (the listed loss can never kill the subject — a health-5 slave lands at `1`), and writes the strain name into `experimentalStrain`. Untargeted stats keep their current values inside the same `1–12` bounds. The subject becomes an **experimental creature**: a splice to tier `2+` makes the slave eligible for the Eugenicist's **Ludi Monstrorum** calling spectacle (`monstrum_match`), and any living slave — spliced or not — can fight the **Slave Games** (`slave_ludus`). The `experimentalStrain` marker persists on the slave record through saves. (The Chemist's formulae also set `experimentalStrain`, with the draught's name.) For the separate gene-vat programme and phrenology, see [`docs/eugenics-doctrine.md`](eugenics-doctrine.md).

---

## III. Chemist — *Magister Chemiae*: The Draughts

**Target:** any living slave (`health > 0`), at any splice tier. The subject detail is **`Health H · <label>`**, where `<label>` is the current psych-state label (e.g. `Health 80 · Steady — no arena effect`). **Cost:** `20 energy` (`0 DA`). An empty list reports `No living slave is available.`

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Fury Tincture** (`fury`) | `psychState = 'feral'`; `might +2`, `health −6`; `experimentalStrain = 'Fury Tincture'` |
| **Serenity Draught** (`serenity`) | `psychState = 'serene'`; `resilience +2`, `health +8` (cap `100`); `experimentalStrain = 'Serenity Draught'` |
| **Clarity Tonic** (`clarity`) | `psychState = 'lucid'`; `intellect +2`; `experimentalStrain = 'Clarity Tonic'` |

The Chemist sets `Slave.psychState` and `Slave.experimentalStrain`, clamps the boosted stat to `1–12`, holds health in `1–100` (Fury can reduce a slave to `1`, never to death; Serenity caps at `100`), and leaves `geneticTier` untouched. The psych state is the lasting arena effect described in §VII; a draught on a slave who already has a state replaces it. An existing `experimentalStrain` is overwritten by the new draught's name.

---

## IV. Psychiatrist — *Medicus Mentis*: The Psychiatric Protocols

**Target:** **non-enslaved** asylum inmates (`!enslaved`) in roster order — an enslaved inmate is never a subject. The subject detail is **`Psyche P · <label>`** (psyche clamped to `0–100` and floored for display, then the current psych-state label). **Cost:** `10 DA` (`0` energy). An empty list reports `No non-enslaved asylum inmate is available.`

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Catharsis** (`catharsis`) | `psyche +20` (cap `100`), `criminalRecord −10` (floor `0`); `psychState = 'serene'` |
| **Aversion Therapy** (`aversion`) | `psyche −15` (floor `0`); `psychState = 'feral'` |
| **Conditioning** (`conditioning`) | `psyche −5` (floor `0`); `psychState = 'devout'` |

Each protocol sets `AsylumInmate.psychState`; psyche stays in `0–100` and the criminal record is never driven below `0`. The inmate is not removed, released, healed to a clean bill or otherwise changed beyond those numbers. Only Catharsis moves the criminal record. The office's Ludi Asyli calling spectacle still lists *all* asylum inmates (enslaved included) as possible fighters; the practice's non-enslaved filter applies only to treatment. For the asylum's other operations and paths into the institution, see [`docs/family-relationships.md`](family-relationships.md) §VIII.

---

## V. Executioner — *Carnifex Imperii*: The Sentences

**Target:** any prisoner in `campaign.prisoners`, in roster order; the detail is **`war captive`**. **Cost:** `0 DA` and `0` energy. An empty list reports `No prisoner awaits sentence.` Every protocol **executes and removes the chosen prisoner** from the roster outright (no remains record is queued by this practice, and no other roster is touched). The sentence's ledger effect depends on the protocol:

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Public Example** (`public_example`) | `dominance +4` (cap `100`), `imperialSuspicion −3` (floor `0`), `alignment.tyranny +1` |
| **Rooster Farce** (`rooster_farce`) | `dinarii +25`, `dominance +1`, `alignment.tyranny +1`, `ethicalScore −2` (clamped `−100..100`) |
| **Quiet Mercy** (`quiet_mercy`) | `ethicalScore +4`, `imperialSuspicion +1` |

`ethicalScore` stays within `−100..100`, `dominance` within `0–100`, `imperialSuspicion` within `0–100`, and the tyranny axis is clamped to `−100..100`. The payment/ethical deltas are applied once, on top of the execution; the prisoner is gone even when a clamped meter cannot move further.

---

## VI. Libitinarius — *Undertaker of the Marble*: The Funeral Protocols

**Target:** any remains record in `campaign.remains`, in roster order, any kind; the detail is **`awaiting the rites`**. **Cost:** `0 DA` and `0` energy. An empty list reports `No remains await the rites.` Every protocol **consumes** the chosen remains record (it is removed from the roster). This is an additional office practice — separate from the Undertaker's established `disposeRemains` burn/bury rites (state control or faith; see [`docs/family-relationships.md`](family-relationships.md) §VII) and separate from the Libitinarius calling trade, which keeps the bodies.

| Protocol (`id`) | Outcome |
| :--- | :--- |
| **Pyre** (`pyre`) | `ethicalScore +3`, `dominance +1` |
| **Grave** (`grave`) | `ethicalScore +2`, `imperatorArenaFavor +2` (clamped `−100..200`) |
| **Anatomical Study** (`study`) | `energyStockpile +20` (no upper clamp), `ethicalScore −2`, `alignment.shadow +1` |

The Pyre and Grave stay inside `ethicalScore −100..100`, `dominance 0–100` and `imperatorArenaFavor −100..200`; the shadow axis is clamped to `−100..100`. The **Anatomical Study** adds a flat `20` energy with **no upper clamp** — it never destroys existing stock (`energyStockpile` goes from `500` to `520`, not back down to a cap), and then applies the ethical and shadow costs.

---

## VII. The Psychology of the Sand — Psych States & the Arena Helper

Wave 16 adds a lasting, optional mental state to slaves and asylum inmates:

- **`PsychState = 'steady' | 'feral' | 'serene' | 'devout' | 'lucid'`** in `src/game/types.ts`.
- **`Slave.psychState?`** and **`Slave.experimentalStrain?`**; **`AsylumInmate.psychState?`** — all optional, so legacy rosters without them stay valid.
- **`PSYCH_STATE_LABELS`** carries the canonical label (and effect summary) for each state; the `psychStateLabel` helper (`psychStateLabel(value)`) reads it and `psychStateOf(value)` normalizes any absent, corrupt or unknown value to **`steady`**.

| State | Label (`PSYCH_STATE_LABELS`) | Arena effect on the subject's unit |
| :--- | :--- | :--- |
| `steady` | `Steady — no arena effect` | none |
| `feral` | `Feral — +15% attack` | attack + `round(attack × 0.15)` |
| `serene` | `Serene — +8 shield` | shield + `8` |
| `devout` | `Devout — +10% max HP` | maxHp + `round(maxHp × 0.10)`, and hp rises by the same amount (capped at the new max) |
| `lucid` | `Lucid — +5% attack, +3 shield` | attack + `round(attack × 0.05)`, shield + `3` |

### `applySubjectPsychologyToEncounter(combat, campaign, subjectId?)`

Pure helper in `src/game/officePractices.ts`:

- The subject id is the explicit `subjectId` argument, or when omitted **`combat.spectatorBout?.fighter?.id`**. The state is read from the slave with that id if one exists, otherwise from an asylum inmate with that id; a missing or invalid state is `steady` and changes nothing. The state comes from the campaign roster, not from the combat unit.
- It touches **only living `player` units** (`hp > 0`) whose id is one of **`ally_bout_<id>`**, **`slave_<id>`**, **`ally_<id>`** or **`pet_<id>`** for the subject's id. Enemies, dead units, other fighters and untargeted fields are untouched.
- Effects are applied once per matching living unit (attack rounding is `Math.round`): feral `attack + round(attack × 0.15)`; serene `shield + 8`; devout `maxHp + round(maxHp × 0.10)` with `hp` raised by the same amount, capped at the new max; lucid `attack + round(attack × 0.05)` and `shield + 3`. `steady`/absent/invalid leaves the combat as-is.
- It **never mutates the input**: changed encounters come back as a new `CombatState` with a new `units` array, and an unchanged encounter returns the **same combat object**. Non-finite `attack`/`shield`/`hp` are read as zero; a missing/non-finite `maxHp` is floored at the unit’s current `hp` (so the devout bonus can never kill a living unit).
- **Application order in the App.** Both `launchSpectatorBout` and `launchOwnFighterBout` call the helper after `createCombatEncounter` and before **`applyArenaCallingBoon`**, passing `fighter.id`:

```
encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);
if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);
```

In source that is the pair `encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);` followed by `if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling)`.

So the psych state applies to **normal arena cards** as well as **calling spectacles**, and stacks with the calling's rank boon (`+8%` per tier, see [`docs/arena-callings.md`](arena-callings.md) §XIII) because both are applied to the same encounter before `startArenaShow`. It is a single-show effect — nothing about the state is consumed or changed by the fight. A beast, spouse or heir has no psych state field and is unaffected; a slave or inmate with a state gets the bonus whenever their unit is fielded under one of the four ids above.

---

## VIII. The Panel, Copy & Wiring

`src/components/OfficePracticesPanel.tsx` renders the section from `OFFICE_PRACTICE_IDS.map((id) => officePracticeView(campaign, id))` — the engine owns every eligibility check, cost, lock and reason.

| Hook | Where it appears |
| :--- | :--- |
| `data-testid="office-practices"` | the section root |
| **The Offices at Work** / **Doctrinal Office Practica** / **Hold the office (or the Imperium) · one practice per office each cycle** | kicker / title / subtitle |
| `data-office-practice="<id>"` | each of the five article cards |
| `data-practice-used="true|false"` | the card (cycle lock already spent) |
| `data-practice-office-held="false|true"` | the card (office gate; `true` when held or Imperator) |
| `PERFORMED THIS CYCLE` / `OFFICE REQUIRED` / `NOT READY` / `READY` | the card badge, in that precedence |
| `data-testid="office-practice-subject-<id>"`, `aria-label="<Name> practice subject"` | the subject `<select>` (only when there is more than one subject) |
| `data-testid="office-practice-<office>-<protocol>"` | each of the three protocol buttons |
| `data-testid="office-practica-psych-legend"` | the psych-state legend (`Feral: +15% attack · Serene: +8 shield · Devout: +10% max HP · Lucid: +5% attack and +3 shield. Steady has no effect.`) |

**Subject selection.** The panel keeps a local `subjectChoices` map (`Partial<Record<OfficePracticeId, string>>`, not persisted). The effective `selectedSubjectId` is the preferred id only when `view.subjects.some((subject) => subject.id === preferred)`, otherwise `view.subjects[0]?.id` — a valid preference, else the first eligible subject. The subject `<select>` (`office-practice-subject-<id>`) renders only when `view.subjects.length > 1`, with `{subject.name} — {subject.detail}` options and `aria-label` `<Name> practice subject`; exactly one subject is shown as a line of text, and zero subjects shows the engine's empty reason. Each protocol button (`office-practice-<office>-<protocol>`) displays its name, its cost label (`N DA`, `N energy`, joined with ` · `, or `No materials`), its effect text, and — when unavailable — its reason. Buttons are `disabled={!usable}` with `aria-disabled={!usable}` where `usable = protocol.available && hasSubject`; clicking calls **`onPerformOfficePractice(view.id, protocol.id, selectedSubjectId)`**.

**Wiring.** `PolityView` mounts `<OfficePracticesPanel campaign={campaign} onPerformOfficePractice={onPerformOfficePractice} />` inside the full-width `lg:col-span-12` block after `ArenaCallingsPanel`, and types the prop **`onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void`**. `App.tsx` defines `performOfficePracticeAction`: it calls **`performOfficePractice(campaign, officeId, protocolId, subjectId)`**; on success it calls `setCampaign(res.state)` and `showToast(res.message)`; on failure it only shows the failure toast and leaves the campaign untouched. It switches no screen. The panel is passed as `onPerformOfficePractice={performOfficePracticeAction}`.

---

## IX. Save Compatibility & Normalization

- **Types.** `CampaignState.officePractices?` is the optional **`OfficePracticesState { lastCycle?: Partial<Record<OfficePracticeId, number>> }`**; the psych fields are the optional `Slave.psychState?`, `Slave.experimentalStrain?` and `AsylumInmate.psychState?` above. None is required for an older save.
- **Load normalizer.** `saveSystem.ts` registers **`officePractices: (value) => normalizeOfficePractices(value)`** in its field-normalizer table. `normalizeOfficePractices` is total and idempotent: a non-object or a missing/non-object `lastCycle` becomes `{}`; only the five known office ids survive (**unknown ids are dropped**); a stamp must be a finite number and is then **floored and clamped to non-negative** (`Math.max(0, Math.floor(n))`); non-numbers, `NaN` and infinities are dropped; an empty result is `{}`.
- **Legacy saves.** A save with no `officePractices` field loads with an empty object and every office unlocked for its next practice (the view treats a missing stamp as never practised). **`createInitialCampaign` never seeds `officePractices`** — the field first appears when a practice succeeds. No migration step is needed, and a corrupt cycle stamp cannot lock an office or grant a practice.
- **Roster fields.** `normalizeCampaign` passes the slave roster and asylum roster through its object-array sanitizers, so a saved `psychState` and `experimentalStrain` survive a reload; missing fields remain missing and `psychStateOf` reads them as `steady`.

---

## X. Strategic Counsel of the Shadow Chancellor

- **Splice early, then cash the tier.** A tier-1 slave becomes tier 2 with a single Eugenicist practice (`40 DA` + `10 energy`), which immediately qualifies for the Eugenicist's own **Ludi Monstrorum** calling spectacle, while every living slave (tier 3 included) qualifies for the **Slave Games**. The strain marker (`Legion Strain`, `Venator Strain`, `Oracle Strain`, or a Chemist draught) persists on the record. Pick the strain for the show you intend to run: Legion for a sturdy house, Venator for a fast hunter, Oracle for the intellect/charisma benches.
- **Chemist first, arena second.** Each draught sets a psych state *and* a stat: Fury is the cheapest source of `feral` (`+15%` attack on top of `might +2`) at a `−6` health cost; Serenity gives `serene` (`+8` shield) plus `resilience +2` and `+8` health; Clarity gives `lucid` (`+5%` attack and `+3` shield) plus `intellect +2`. A slave can carry one state at a time — the next draught or splice leaves the state as it was unless a Chemist protocol replaces it (a Eugenicist splice does **not** clear a Chemist's state).
- **The mind is a weapon.** Catharsis makes an inmate `serene` and repairs `psyche +20` / `criminalRecord −10`; Aversion makes them `feral`; Conditioning makes them `devout` (`+10%` max HP and matching current HP in the arena). Use the Psychiatrist before sending that inmate to the sand, and remember the practice only treats **non-enslaved** inmates while Ludi Asyli can field any inmate.
- **Sentence for the ledger you want.** Public Example trades a prisoner for dominance and calm suspicion; Rooster Farce turns the same death into `25 DA` and `+1` dominance at an ethical cost; Quiet Mercy buys ethics for a little suspicion. The prisoner is removed either way — and this practice does **not** queue a body for the Libitinarius, so choose between the sentence and a later funeral.
- **The dead are a budget.** Anatomical Study is the only repeatable-per-cycle practice that turns a remains record into `+20` energy with no upper clamp — valuable when the grid is full — at `ethicalScore −2` and `shadow +1`; Pyre and Grave trade the body for small ethical/dominance or arena-favour gains. This is separate from the Undertaker's `disposeRemains` burn/bury (State Control / Faith).
- **One per office, every cycle.** The Imperator holds every office and may use all five practices in one cycle (one per office), paying all five costs; any other officeholder uses only their own. A failed attempt (no subject, no funds, wrong protocol) costs nothing and does not spend the cycle's lock.

---

## XI. In the 3D Imperium — The Five Office Pavilions (Wave 17)

> *Markus Vellus:* "A seal on a door was paint; in the sixteenth wave it gained hands. Now the five offices have addresses. Walk the forum before the palace and you will find each one standing in marble, basalt and brass, its glyph lit above Latin. Click the stone and the dossier opens; click the dossier and the work begins where the works always begin — in the Arena tab."

The five playable offices now stand as **physical pavilions** in the open plaza before the palace, in the same order as `OFFICE_PRACTICE_IDS`. `OFFICE_WORLD_META` gives each a fixed place on the forum floor; `officePracticeView(campaign, id)` gives each a live dossier.

| Office (`id`) | Pavilion `(x, z)` | Glow | Glyph |
| :--- | :---: | :--- | :--- |
| **Eugenicist** (`eugenicist`) | `(-5.4, 2.7)` | teal `#7CE0C9` | octahedron |
| **Chemist** (`chemist`) | `(-2.8, 4.0)` | violet `#E6C7F5` | icosahedron |
| **Psychiatrist** (`psychiatrist`) | `(0, 4.4)` | blue `#8FB7FF` | sphere |
| **Executioner** (`executioner`) | `(2.8, 4.0)` | red `#F08E8E` | cone |
| **Libitinarius** (`libitinarius`) | `(5.4, 2.7)` | gold `#D8B06A` | cube |

Each pavilion is a `THREE.Group` placed at `(meta.x, 0, meta.z)` with a marble dais (a `CylinderGeometry(0.78, 0.92, 0.16, …)` drum), a basalt pedestal (`BoxGeometry(0.5, 0.95, 0.5)`), a brass torus band, a unique glowing `MeshBasicMaterial` glyph (the octahedron / icosahedron / sphere / cone / cube in the table) and a static label sprite carrying `meta.name` above `meta.latin`. Every mesh in the group is attached to the pickable entity id **`entity_office_<id>`**, so clicking any part of a pavilion selects that office's dossier. The top-panel intro copy now names the Doctrinal Office pavilions alongside the Frontier and the Arena.

**The landmark camera.** `WorldLandmarkId` gains `'offices'`; `LANDMARK_CAMERAS.offices` is labelled **Doctrinal Offices** with position `[0, 7.2, 13.5]` and target `[0, 0.4, 2.6]`. Its `landmarkEntityMap` entry selects the **held playable office** — the one where `OFFICE_PRACTICE_IDS` contains `campaign.currentOfficeId` — and otherwise the **eugenicist** pavilion (`entity_office_eugenicist`). The Imperator holds no single playable office id, so the map falls back to the eugenicist while every office dossier still reads as held.

**The five chips.** The top 3D panel adds a **Doctrinal Offices in the Forum** strip, `data-testid="world3d-offices"`, with five buttons `data-testid="world3d-office-chip-<id>"`. Each chip shows the office name in its glow colour, sets `aria-pressed` when its dossier is the selected entity, and carries the **`· Your office`** marker when held (`campaign.currentOfficeId === officeId || campaign.currentOfficeId === 'imperator'`). Clicking a chip calls `jumpToLandmark('offices')` and then `setSelectedEntityId('entity_office_<id>')` — the camera flies to the Doctrinal Offices landmark and that office's dossier opens in the right-hand panel. The landmark bar's **Doctrinal Offices** button also flies there and selects the held playable office (or the eugenicist).

**The dossiers.** Each office is a `WorldEntityMetadata` entry with category **`'Doctrinal Office'`**:

| Field | Value |
| :--- | :--- |
| `id` | `entity_office_<id>` |
| `name` | `Office of the <Name>` (e.g. `Office of the Eugenicist`) |
| `subtitle` | `<latin> · Your Office` when held, else `<latin> · Not currently held` |
| `category` | `'Doctrinal Office'` |
| `description` | `view.blurb` + access line + eligible-subject line (below) |
| `imagePath` | the office plate map (below) |
| `statsLine` | `Held by you · <practiceState> · N eligible` or `Not held · <practiceState> · N eligible` |
| `position` | `[x, 0, z]` from the pavilion table |
| `actionLabel` | **`Open Office Practica`** |
| `actionTarget` | **`{ kind: 'office_practice' }`** |

The access line is `You may enter this office’s practica from the Arena tab.` when held, otherwise `This office’s practica require holding the office of <Name> — or the Imperium.` The subject line is `No eligible <targetLabel> right now.` when the eligible list is empty, else `N eligible subject(s) — <first two names>…`. The `practiceState` precedence is `Practised this cycle` when `view.usedThisCycle`; `Office required` when not held; `Not ready` when the first protocol is unavailable; otherwise `Practice ready`. The plate map is **eugenicist** `ASSET_PATHS.loreEugenicist`, **chemist** `loreChemistViceVaults`, **psychiatrist** `loreMedicusAnimiAsylum`, **executioner** `loreDamnatioAdBestias`, **libitinarius** `loreLibitinariusMortuary`. The world entity count naturally rises by five; the structural scene key needs no new office fields.

**Opening the practica.** The dossier button handles `{ kind: 'office_practice' }` by calling the `onOpenOfficePractica?: () => void` prop when it is supplied, and falling back to `onNavigateTheater('polity')` when it is not. `App.tsx` passes a handler that plays the click, clears `setGuidePolityTab(null)`, sets `setGuidePolityTab('arena')` on the next tick (`window.setTimeout(..., 0)`), and calls `setTheater('polity')` — the same one-shot guide pattern as the other guide navigation. The dossier button therefore lands on **Polity → Arena**, where `OfficePracticesPanel` lives, with the Doctrinal Office Practica panel ready. The held state, gate, subjects, costs and cycle locks are unchanged by the 3D presentation; **no save field is added** and the tournament rules and saves are untouched. The source suite `src/game/world3dOfficesUi.test.ts` pins the five landmark ids, metadata, geometry, chips, camera, action target and App callback wiring.

---

## XII. Archival Provenance & Cross-References

| Concern | Source File |
| :--- | :--- |
| Practice ids, views, protocols, costs, performs, save normalizer, psych helper & labels | `src/game/officePractices.ts` |
| Types (`PsychState`, `OfficePracticeId`, `OfficePracticesState`, optional slave/inmate fields, `CampaignState.officePractices`) | `src/game/types.ts` |
| Save normalization mapping | `src/game/saveSystem.ts` (`normalizeOfficePractices`) |
| Panel, copy, testids & psych legend | `src/components/OfficePracticesPanel.tsx` |
| Full-width arena-tab mount & callback prop | `src/components/PolityView.tsx` |
| Practice callback, toast & arena psychology hooks (both launches, before rank boons) | `src/App.tsx` (`performOfficePracticeAction`, `launchSpectatorBout`, `launchOwnFighterBout`) |
| Five 3D office pavilions, `entity_office_<id>`, landmark `offices`, chips & dossiers | `src/components/ImperiumWorld3DView.tsx` (`OFFICE_WORLD_META`, `LANDMARK_CAMERAS.offices`) |
| Dossier → Arena one-shot guide wiring | `src/App.tsx` (`onOpenOfficePractica` on `ImperiumWorld3DView`) |
| Arena callings, Doctrinal Office callings, rank boons | `src/game/arenaCallings.ts`, [`docs/arena-callings.md`](arena-callings.md) |
| Environment/arena driver & spectacle settlement | `src/game/arenaShow.ts`, `src/game/combatEngine.ts`, [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md) |
| Eugenics programme, phrenology & gene-vats | `src/game/eugenicsGeneticsEngine.ts`, [`docs/eugenics-doctrine.md`](eugenics-doctrine.md) |
| Undertaker rites & asylum operations | `src/game/undertakerEngine.ts`, [`docs/family-relationships.md`](family-relationships.md) §VII–§VIII |
| Unit verification suites | `src/game/officePractices.test.ts`, `src/game/officePracticesUi.test.ts`, `src/game/world3dOfficesUi.test.ts`, `src/game/docParityRegistry.test.ts`, `src/game/arenaDocParity.test.ts` |

- See also: [`docs/arena-callings.md`](arena-callings.md), [`docs/arena-breeding-gambling.md`](arena-breeding-gambling.md), [`docs/gameplay-complete-guide.md`](gameplay-complete-guide.md), [`docs/eugenics-doctrine.md`](eugenics-doctrine.md), [`docs/family-relationships.md`](family-relationships.md), [`docs/servitude-and-the-slaver.md`](servitude-and-the-slaver.md)
