# Wave 117 — Storyteller & lore: the city half-remembers

*Seat 05 · Storyteller & lore · reports only, read-only review*

## Verdict

**Not yet — the city is a bulletin board, not a witness.** The narrative machinery exists and parts of it are good: a landed Jungen strike posts a whispered fifth Acta line (`src/game/actaDiurna.ts:509-511`), a Mädchen familicide posts a real Acta entry (`src/game/madchenOperations.ts:688-707`), and the Witness Chain lets Markus Vellus speak in the city's own record (`src/game/chanceryVeil.ts:303-315`). But the surfaces the player walks past do not carry the story of what the player did.

- **The bronze reads a truncated rumour.** The Acta face keeps three lines clipped to 56 characters (`src/game/actaDiurna.ts:516`, `:538-593`). Probed through `actaDiurnaInscription`, a cycle-12 whisper about “Marcus the baker” renders `CYCLE 12 — “A whisper in the Civic Quarter: Marcus…”` — the charge (turned on their friends / fallen silent) never reaches the face (`src/game/actaDiurna.ts:547-551`; `src/game/jungenStory.ts:270`, `:300-306`).
- **Vellus has no authored line in the world.** His dossier is whatever global `campaign.markusBriefing` string was written last (`src/components/ImperiumWorld3DView.tsx:1223`), overwritten by any system (`src/game/madchenExecutions.ts:453`, `src/game/madchenOperations.ts:479`, `src/game/jungeTargetOps.ts:570`, `src/game/jungenEngine.ts:637`). The doctrine's Vellus (`doctrine/atlantis-maedchen.md:3`, `:69`) never speaks on a school surface.
- **An heir's 3D dossier is school-blind.** A four-blood Mädchen and a four-rite Junge are both a `Generation … scion … Practicing … drills in the villa courtyard` with `Tutoring Lv.… · Affinity …` (`src/components/ImperiumWorld3DView.tsx:1295`, `:1301`). The ladder lives only in the Polity panel (`src/components/MadchenOperationsPanel.tsx:127`), though the Vellus manual promises “the city's own Dossier will show it” (`doctrine/madchen-manual.md:44`).
- **The newest strikes raise no curtain and leave no record.** `onMadchenStrike` (`src/App.tsx:3885-3903`) and `onJungeStrike` (`src/App.tsx:3911-3928`) never call `setStrikeCine` and never open `Zersetzung3D`; they toast and set a briefing. Neither strike engine writes `polityChronicle` (`src/game/madchenExecutions.ts:444-453`, `src/game/jungeTargetOps.ts:553-570`). The doctrine promises every execution and covert work “played as a short stage in the citadel's night” (`doctrine/atlantis-maedchen.md:63`).

## Evidence inspected

- `doctrine/atlantis-maedchen.md:3`, `:9`, `:18`, `:55`, `:57`, `:59`, `:63`, `:69` — the four bloods, “milestones, not a tally”, the Dossier contract, “First Blood sealed”, the citadel-night stage, Vellus's two quotes.
- `doctrine/madchen-manual.md:44` — Vellus: the school keeps a ledger, “Bloods and Drills”, “the city's own Dossier will show it”; `doctrine/jungen-manual.md:62` — “A whisper backed by four of my boys becomes a rumour”.
- `src/game/actaDiurna.ts:135-152`, `:482-513`, `:516`, `:538-593`, `:600-603` — clipping, the 4-vs-5-line board, `ACTA_FACE_LINE_MAX = 56`, the three-line inscription, the crier reading.
- `src/game/jungenStory.ts:268-307` — the 32-char whisper prefix, three endings, the 140-char cut; `src/game/actaDiurna.test.ts:921-955` pins the whisper and `:939` the crier reading it.
- `src/game/madchenOperations.ts:403-481` — quiet-work outcome: `recordDeed` plus `markusBriefing`, no chronicle; `:648-707` — familicide headline/body and `withFamilicideActa`; `:801` — briefing write.
- `src/game/madchenExecutions.ts:434-454`, `:517-527` — `madchenStrike` success message (“Bloodlust …, heat …, notoriety …”) and briefing; no chronicle write.
- `src/game/jungeTargetOps.ts:553-570` — landed strike records a deed, auto-seals the next rite, message is “Darkness N/100, heat N/100.”, then briefing; no chronicle write.
- `src/game/jungenEngine.ts:187`, `:222`, `:600-637` — authored enrolment and graduation briefings, the seizure chronicle entry, and the `join(' ')` briefing concat.
- `src/game/chanceryVeil.ts:303-330` — the only Vellus-authored chronicle entry (`speakers: ['Markus Vellus']`) and his briefing.
- `src/components/ImperiumWorld3DView.tsx:1191-1202`, `:1218-1229`, `:1287-1309`, `:9804-9850` — Junge Umbra dossier, Vellus dossier (`markusBriefing`), heir dossier, the Acta dossier block rendering all five lines with a four-thing footer.
- `src/components/ImperiumWorld3DView.tsx:4136`, `:4193`, `:8458` — the bronze slab texture is painted from `actaDiurnaInscription` and re-etched on its key.
- `src/components/MadchenOperationsPanel.tsx:102-174` — the only `Bloods n/4 · Drills n/4` Dossier, rendered by `src/components/PolityView.tsx:4924`; `src/components/JungenOperationsPanel.tsx:515-516`, `:566`.
- `src/game/madchenYardStory.ts:102-140`, `:161-170` — Vibia's yard board and vanguard line (drills only).
- `src/game/madchenStrikeCine.ts:37-135` — severity thresholds, titles and the two closing lines of the scene builder.
- `src/components/MadchenStrikeCinematic3D.tsx:96-100`, `:138-146`, `:151-181`, `:313-375` — black `0x06050a` scene, generic pillars, two humanoids, overlay header/title/footer.
- `src/components/Zersetzung3D.tsx:29-38` and `src/components/PolityView.tsx:3291` — the stage's props and its only opener, a generic agent-dossier 3D button.
- `src/App.tsx:3836-3846`, `:3874-3884`, `:3885-3903`, `:3911-3928`, `:5315-5318` — old executions stage via `setStrikeCine`; the Wave-114 and Wave-116 strikes do not; both overlays mount at the root.
- `src/game/progressionGuide.ts:700-771` — the only guided school steps: send to the school, open the mission board, seal the next rite.
- Probe (executed, `/tmp/seat05_probe.ts` via `./node_modules/.bin/tsx`, no repo writes): `createInitialCampaign` (`src/game/strategyEngine.ts`) plus one `jungen` strike record shaped as `src/game/actaDiurna.test.ts:1039-1064`, cycle 12. `actaDiurnaInscription` printed the three face lines quoted under F1; the crier line (`src/game/actaDiurna.ts:600-603`) contained the full whisper.
- Not run: the browser, a real save, the audio crier. The rendered bronze texture and on-screen dossier text are therefore read in code only (see Confidence).

### The doctrine yardstick

The promises the city is measured against in this report:

> *Markus Vellus:* "A girl of Atlantis does not learn to kill. She learns to be chosen — and then to be feared. The school takes her as she is and returns her to the city as something the city cannot look away from."
> — `doctrine/atlantis-maedchen.md:3`

> *Markus Vellus:* "A boy who can break a man with a whisper does not need to raise his hand. That is what I am giving you, my boy — the hand that is never seen."
> — `doctrine/atlantis-jungen.md:6`

> "The school keeps a ledger for you — *Bloods* and *Drills* — and the city's own Dossier will show it, so everyone can watch your climb."
> — `doctrine/madchen-manual.md:44`

> "Every execution and every covert work of the Mädchen is played as a short stage in the citadel's night before the verdict is read aloud: she steps out of the colonnade, the sword falls, the blood answers her bloodlust."
> — `doctrine/atlantis-maedchen.md:63`

> "A whisper backed by four of my boys becomes a rumour; a rumour backed by the gang becomes **the truth**."
> — `doctrine/jungen-manual.md:62`

Three verbs recur: the city **cannot look away** (`doctrine/atlantis-maedchen.md:3`), the city **watches and remembers** (`:5`), and a Junge's work arrives as **a rumour** other men repeat (`doctrine/jungen-manual.md:62`). A story wave can hold itself to three tests — is the deed visible where the player walks, is it attributed to a name the player knows, is it legible without opening a menu? Today the honest answer to all three is no or not yet (F1, F2, F4, F5).

### The story surfaces, at a glance

| Surface the player meets | What a landed school deed leaves there | Source |
| :--- | :--- | :--- |
| Walkable bronze Acta slab | Mädchen familicide: one chronicle line (also clipped); Jungen strike: a clipped whisper; Mädchen strike: nothing | `src/game/actaDiurna.ts:509-511`, `:547-551` |
| Acta dossier (`entity_acta_diurna`) | all five lines, but a footer that names four things | `src/components/ImperiumWorld3DView.tsx:9824-9846` |
| `polityChronicle` | only familicide, seizure and the Witness Chain write | `src/game/madchenOperations.ts:688-707`, `src/game/jungenEngine.ts:602-613`, `src/game/chanceryVeil.ts:303-315` |
| Chancellor Markus Vellus dossier | the last `markusBriefing` string from any system | `src/components/ImperiumWorld3DView.tsx:1223` |
| Heir dossier | school-blind `Tutoring Lv.N/3 · Affinity N` | `src/components/ImperiumWorld3DView.tsx:1295-1301` |
| Mädchen / Jungen strike handler | toast and briefing, no stage | `src/App.tsx:3885-3928` |
| `Zersetzung3D` stage | opened only by a generic agent-dossier button | `src/components/PolityView.tsx:3291` |
| Guided step (`progressionGuide`) | names the school and the next rite, in no voice | `src/game/progressionGuide.ts:700-771` |

### What is already right (do not rebuild)

- The whisper is generated per strike with the target's name and the method's ending (`src/game/jungenStory.ts:294-307`) and displaces the newest chronicle only when it is newer, or same-cycle without the target in the headline (`src/game/actaDiurna.ts:396-405`). Keep that rule.
- The crier already reads the whisper in full (`src/game/actaDiurna.ts:600-603`; test `src/game/actaDiurna.test.ts:939`); the fix is the bronze face and the dossier gloss, not a new feed.
- The Witness Chain shows the target shape for a school record: named speaker, clause, consequence (`src/game/chanceryVeil.ts:303-315`).
- The Junge enrolment and seizure lines are already in school voice (`src/game/jungenEngine.ts:187`, `:600-617`); they only live in the wrong field.
- World dossiers already read live state for the yard and for Junge Umbra (`src/components/ImperiumWorld3DView.tsx:1156-1158`, `:1196-1198`), so a school-aware heir dossier copies an existing pattern.
- The strike scene builder is pure: outcome in, title and closing line out (`src/game/madchenStrikeCine.ts:56-77`, `:99-109`), and the overlay consumes only that scene (`src/App.tsx:5315`). Its text survives whatever 3D-citadel renderer the wave adopts.

### Method note

- The probe was a throwaway script in `/tmp`, not in the repo; it imported `src/game/strategyEngine.ts` and `src/game/actaDiurna.ts` by absolute path and wrote nothing.
- It built `createInitialCampaign` (`src/game/strategyEngine.ts`), set cycle 12, attached one successful zersetzung record in the shape of `src/game/actaDiurna.test.ts:1039-1064`, and printed `jungenActaWhisper`, the five `board.lines`, `actaDiurnaInscription(campaign)` and the crier line.
- Names tried: “Marcus the baker”, “Brutus”, “Titus” — a full name and two short ones, to show both clip.
- No repo state was changed by the probe.

## Findings

### F1 — The bronze Acta chops the whisper before its accusation (biggest)

The board has room for the whisper only as a fifth line (`src/game/actaDiurna.ts:509-511`); the bronze slab is painted from the three-line inscription (`src/components/ImperiumWorld3DView.tsx:4136`, `:8458`). Its act line is built as `lead + clipActaHeadline(headline, budget)` where `budget = 56 - lead.length - 1` (`src/game/actaDiurna.ts:547-551`). The whisper's own prefix — “A whisper in the Civic Quarter: ” — is 32 characters (`src/game/jungenStory.ts:270`), so with cycle 12 (lead `CYCLE 12 — “`, 12 chars) only a first name fits before the ellipsis.

Probed output, cycle 12, one landed zersetzung (`actaDiurna.test.ts:1039-1064` shape):

- “Marcus the baker” → `CYCLE 12 — “A whisper in the Civic Quarter: Marcus…”`
- “Brutus” → `CYCLE 12 — “A whisper in the Civic Quarter: Brutus is…”`
- “Titus” → `CYCLE 12 — “A whisper in the Civic Quarter: Titus is…”`

The clause that is the whole story — `is said to have turned on their friends.`, `is said to have fallen silent.`, `is spoken of in the dark.` (`src/game/jungenStory.ts:300-306`) — never survives `clipActaHeadline` (`src/game/actaDiurna.ts:135-152`). The full sentence is still on the board (`:509-511`), in the Acta dossier (`src/components/ImperiumWorld3DView.tsx:9824-9842`) and the crier's line (`src/game/actaDiurna.ts:600-603`; `src/game/actaDiurna.test.ts:939`). The player walking the Forum sees a name and an ellipsis. The arena verdict got a dedicated short face form, `verdictFaceHeadline` (`src/game/actaDiurna.ts:550`); the whisper has none.

### F2 — Vellus's world voice is the last mechanical result string

`entity_markus.description: campaign.markusBriefing` (`src/components/ImperiumWorld3DView.tsx:1223`) is the only Vellus dialogue in the walkable world. That field is a single global scratch string: the Mädchen strike leaves “Bloodlust 26/100, heat 12, notoriety 30.” (`src/game/madchenExecutions.ts:526`, `:453`), a quiet operation leaves its message (`src/game/madchenOperations.ts:479`), a Junge strike leaves “Darkness 40/100, heat 18/100.” (`src/game/jungeTargetOps.ts:568-570`), and any college notice is appended with a space (`src/game/jungenEngine.ts:637`). His two authored lines in the doctrine (`doctrine/atlantis-maedchen.md:3`, `:69`) and the Vellus manual's letter (`doctrine/madchen-manual.md:13-15`) never surface there. Without a school state he is at best a secretary reading the last toast aloud, at worst an unrelated eugenics notice (`src/components/ImperiumWorld3DView.tsx:1073`, `:1223`).

### F3 — The 3D heir dossier cannot tell the two schools apart

Every heir gets the same `Generation N scion … Practicing <focus> drills in the villa courtyard` line, and its only school flag is whether a Mädchen enrolment exists for the portrait (`src/components/ImperiumWorld3DView.tsx:1295-1300`). The stats line is `Tutoring Lv.N/3 · Affinity N` (`:1301`); no `Bloods n/4`, no sealed rites, no darkness, no Elite mark. The Dossier the Vellus manual promises (“Bloods and Drills … the city's own Dossier will show it”, `doctrine/madchen-manual.md:44`) is only inside `MadchenOperationsPanel` (`src/components/MadchenOperationsPanel.tsx:127`), which lives in Polity (`src/components/PolityView.tsx:4924`). In the world, the girl with four sealed bloods is still “Practicing … drills” (`src/components/ImperiumWorld3DView.tsx:1295`) and the boy with four rites is indistinguishable from the boy who has none.

### F4 — The loudest deeds leave no city record; the quietest do

`polityChronicle` is written on a Mädchen familicide (`src/game/madchenOperations.ts:688-707`), a Junge seizure (`src/game/jungenEngine.ts:602-613`) and the Witness Chain (`src/game/chanceryVeil.ts:303-315`) — and nowhere else in the school loop. A successful `madchenStrike` of any target class (assassinate or humiliate: `src/game/madchenExecutions.ts:370-455`) records only a deed and the briefing (`:444-453`); a quiet sabotage, bombing or assassination records its `MadchenOperationRecord` and deed (`src/game/madchenOperations.ts:417-424`, `:465-473`) and a briefing (`:479`). A landed `jungeStrike` gets no chronicle entry either — only the whisper if it is the newest act (`src/game/actaDiurna.ts:396-405`, `:509-511`; `src/game/jungeTargetOps.ts:553-570`). So the public kill and the assassination of a Regulator never become “what the city is left with”, while a household death does.

### F5 — The citadel's night stage is a black room, and the new strikes never enter it

The doctrine's stage is “in the citadel's night” and opens over the outcome the ledger has written (`doctrine/atlantis-maedchen.md:63`, `:67`). The shipped `MadchenStrikeCinematic3D` is a fixed full-screen overlay with its own `THREE` scene, background `0x06050a`, a generic pillar floor and two built humanoids (`src/components/MadchenStrikeCinematic3D.tsx:96-100`, `:138-146`, `:151-181`, `:313-375`); its header is “The Mädchen's Work · {victimKind}” (`:328`). It reads no world position and shows no citizen, crowd, wet street or bronze. More important for Wave 117: only the old execution/operation handlers call `setStrikeCine` (`src/App.tsx:3842-3843`, `:3880-3881`); the Wave-114 `madchenStrike` path (`:3885-3903`) and the Wave-116 `jungeStrike` path (`:3911-3928`) do not. `Zersetzung3D` exists (`src/components/Zersetzung3D.tsx:34-39`) and takes only name and technique (`:34-38`) — opened solely by a generic agent dossier button (`src/components/PolityView.tsx:3291`), never by a school handler, and it knows no outcome, no Junge, no rite. The story of the deed is therefore told in a toast only.

### F6 — Two school voices disagree about what makes an Elite

Drillmaster Vibia and the Vanguard say `Four drills. Then the Elite mark. The yard does not shorten the count.` and `Grit N makes a candidate; N drills make a Mädchen.` (`src/game/madchenYardStory.ts:167`, `:139`, `:156`, `:118`) — no mention of the four bloods that doctrine makes the other half of the gate (`doctrine/atlantis-maedchen.md:9`, `:57`). The Dossier copy then says the four bloods each demand “one more slay and one more humiliation” (`src/components/MadchenOperationsPanel.tsx:112-113`), which contradicts “These are milestones, not a tally of corpses” (`doctrine/atlantis-maedchen.md:18`; the rite requirements at `:13-15` are a male Unterkind, then two Unterkind in one bout, then a beast and three Unterkind). The panel's operation ladder copy at `src/components/MadchenOperationsPanel.tsx:184` is accurate; Vibia and the blood paragraph are not.

### F7 — The Acta dossier shows five lines and describes four

The `entity_acta_diurna` block renders `acta.lines` — five when a whisper exists (`src/components/ImperiumWorld3DView.tsx:9824-9842`) — but its footer says only “the city's temper, its war, its newest act and the dispatch that still waits” (`:9844-9846`), and the comments still say “Four posted lines” (`:9799-9803`) and “The same four lines” (`:1409-1411`). A player who taps the board sees an unexplained teal fifth line with no voice, no speaker and no date (`src/components/ImperiumWorld3DView.tsx:9837-9840`). The whisper is the one new voice Wave 116 added, and the board's own gloss omits it.

### F8 — When Vellus does speak, it is only to punish; that is the model to copy

The Witness Chain entry (`src/game/chanceryVeil.ts:303-315`) is the only school record spoken in a named voice — `speakers: ['Markus Vellus']`, a headline with a clause number, a body that remembers “her first blood … in cycle n” — and his briefing is its exculpatory twin (`:326-330`). It proves the city can answer in character. But it is a lacuna audit: the only moment Vellus has a voice on the record is when the player's concealment is exposed. The rest of the loop keeps his doctrine voice (`doctrine/atlantis-jungen.md` and `doctrine/jungen-manual.md`) in the manuals. A story wave should generalise the Witness Chain's shape (named speaker, clause, consequence) to the deed itself, not just its uncover.

### F9 — The Junge's climax is a stat line

A landed zersetzung or torture reads `… lands zersetzung upon Marcus the baker. Darkness 40/100, heat 18/100.` (`src/game/jungeTargetOps.ts:567-569`); a slip reads “The coin is spent; heat rises to 18/100.” (`:569`). That is the only sentence the player gets at the moment the rite seals (`:556-562`), unless the whisper later displaces the newest chronicle (`src/game/actaDiurna.ts:396-405`). The authored voice that does exist is elsewhere: the enrolment line “He will learn to break a mind before he learns to hold a blade.” (`src/game/jungenEngine.ts:187`) and the shadow-took-him notice (`:615-617`). Both sit in `markusBriefing` and are overwritten by the next action (`:637`).

## Wave-2 task

### W2-LORE-117-01 — Make the city answer: an audible Acta, a speaking Vellus, a school-aware world dossier

**Lane:** Storyteller & lore, one implementation seat, roughly six files, no new renderer. This is the story half of the 3D-citadel wave: the deed becomes the city's record and the dossier remembers it.

1. **A face that keeps the accusation.** Add a short face form for the Jungen whisper (the way `verdictFaceHeadline` serves arena verdicts at `src/game/actaDiurna.ts:550`) so `CYCLE n — “…”` still says `turned on their friends` or `fell silent` within `ACTA_FACE_LINE_MAX = 56` (`src/game/actaDiurna.ts:516`, `:547-551`). Today the 32-char prefix in `src/game/jungenStory.ts:270` eats the budget. Test with a long target name; keep the full whisper on the board (`:509-511`).
2. **A city entry for each loud deed.** Add one pure school-chronicle writer — modelled on the Witness Chain entry (`src/game/chanceryVeil.ts:303-315`) — that posts one `polityChronicle` entry with a speaker for a Wave-114 Mädchen strike and for the quiet ladder (`src/game/madchenExecutions.ts:444-453`, `src/game/madchenOperations.ts:465-479`), and keeps the whisper for a Junge strike (`src/game/jungenStory.ts:294-307`). Only familicide, seizure and the Witness Chain write today (`src/game/madchenOperations.ts:688-707`, `src/game/jungenEngine.ts:602-613`).
3. **Vellus gets authored lines, not the last toast.** Replace `entity_markus.description: campaign.markusBriefing` (`src/components/ImperiumWorld3DView.tsx:1223`) with a small state-driven selection of authored Vellus lines (Elite count, last sealed blood, sealed rites), and leave the mechanical result to its toast (`src/game/madchenExecutions.ts:453`, `src/game/jungeTargetOps.ts:570`).
4. **A school-aware world dossier for the heir.** Read `Bloods n/4 · Drills n/4` (`src/components/MadchenOperationsPanel.tsx:127`) and sealed rites / darkness into the heir dossier's description or stats (`src/components/ImperiumWorld3DView.tsx:1295-1301`), as `entity_jungen_umbra` and the yard already read live state (`:1196-1198`, `:1156-1158`).
5. **Fix the two copy contradictions** in `src/game/madchenYardStory.ts:167` (and `:139`) and `src/components/MadchenOperationsPanel.tsx:112-113` to the doctrine's milestone wording (`doctrine/atlantis-maedchen.md:18`); add the fifth line to the Acta footer (`src/components/ImperiumWorld3DView.tsx:9844-9846`).

**Acceptance:** tests prove the bronze act line names the accusation at 56 chars; each landed school strike / quiet success yields exactly one chronicle entry or whisper; an heir with sealed bloods or rites differs in the world dossier; copy tests; then the implementation wave's own gate.

## Confidence

- **High** on the code reading: the clipping arithmetic and output were executed through `actaDiurnaInscription`; the five-line board, the `markusBriefing` writers, the school-blind heir dossier and the two unstaged handlers were read at the cited lines.
- **Medium** on interpretation: that the clipped clause is the narrative payload worth the whole fix, and that a school-aware world dossier (not only the Polity panel) is the right home for the ladder — a reading of `doctrine/madchen-manual.md:44`, not a mechanic.
- **Unverified:** no browser session was run for this report, so the bronze texture and on-screen dossier text were not seen rendered; the probe used a synthetic campaign and three names, not a save. Target-name length in real saves is unmeasured. Other seats' Wave-2 tasks were not inspected, so overlap is judged from the brief's seat table alone.

Only file written is this report. No app/tests/git changes.
