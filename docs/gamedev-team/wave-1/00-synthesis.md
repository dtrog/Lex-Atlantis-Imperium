# Wave 1 Synthesis — The Atlantis Gamedevelopment Team

**Lead synthesis of ten Wave-1 review seats.** Inputs: `01-redteam-and-testing.md` … `10-deepseek-harness.md`. Wave 1 was read-only: no app code or tests were modified by the seats.

## One-paragraph verdict

The city has a real soul now — Basilica, Asylum Isle, arena rites, eclipse, gothic skyline, Examinator's speech trial and the *Vigil of Ash* score are worth protecting. But the **front door is still the 2D Polity trial**, **WASD is dead exactly where a new player spawns**, **the walk mask lets the sovereign walk on the ocean**, **all committed screenshots are the software-WebGL tier** (which disables the ink outlines, shadows, lights and ACES that make the hardware city look right), and **the audio mix is ~15–40 dB too quiet to be heard**. Fix truth, first-session routing and audibility before adding the next district.

## Seat-by-seat readout

| Seat | Headline | Wave-1 evidence | Proposed Wave-2 task | Disposition |
| :--- | :--- | :--- | :--- | :--- |
| Redteam + Testing | **Conditional pass; 11 findings (2 P1, 9 P2), no exploit** | `role="dialog"` guard kills WASD at spawn; rectangle bounds allow ocean walking; Asylum E2E text assertion is vacuous | Unlock WASD, land mask + bridge route, shared double-click guard, real CDP pointer tests | **Accepted, merged into W2-A** |
| Gameplay + Onboarding | **C+ first 10 minutes; B in-world trial; D- hand-off** | Clean `Enter Imperium` lands on 2D Polity trial; 2D trial is a parallel trial with a live CTA at 0/4; no role reveal; Next step jumps to Skills; 3D starts 448 px down | World-first first session, retire 2D trial, Citizen reveal, next-ready-duty guide, scroll/focus | **Accepted as W2-B** |
| Psychologist + Personas | Arena has the complete dark loop; the rest of the city is morally mute | `onHouseholdAction` never passed; `arena_humiliation` has no call site; Asylum actors hard-coded; dark verbs only in 2D | *The Three Dark Verbs*: Criminal Cut, Sadistic Sentence, Machiavellian Whisper | **Accepted as W2-H (after first session)** |
| Eugenicist | Deepest doctrine, almost absent from 3D; one wrong civic role mapping | `eugenicist: 'archivist'` gives it Archivist duties; lab is a dais+octahedron; `experimentalStrain` unread; `genitrix` is the Silent Oracle | *Officina Generis* atelier + Bloodline Registry ledger (presentational) | **Accepted as W2-G (after W2-C)** |
| Storyteller + Lore | City tells the official story, then goes mute after the Trial | 27→30 pickables but only Examinator speaks; 21 duty vignettes have no geometry; quarter GLB decorative; `Speculum Mentis` placed twice | *The Marble* (Libitinarius mortuary) + naming/inscription layer | **Accepted as W2-F (next district)** |
| Art Director | **1.66/5 (33/100)** — dark low-poly diorama, not woodcut | Every committed capture is SwiftShader; overview mean L 27.2 vs plates 47–84; 35 labels; 11 landmarks; examinator label clipped | Hero Frame v1: label budget, eye-level cameras, value/ink tokens, measurement gate | **Accepted as W2-C** |
| Art Refiner | Focused, code-level repair list — 20 anchored issues | Basilica rib vault missing two rotations; rose window no apse wall; bftCore y overwritten; Asylum actors sunk 20 cm; lanterns inside lintel; label atlas 1.7× upscale & 30-char truncation | *Basilica, framing & nameplate repair* | **Merged into W2-C** |
| Programmer | WASD cause proven; hardware draw budget 2,873/frame; 835 outline draws; E2E flake is a test race | W→IDLE, remove role→MOVE; 2,896 draws on M1 @60 fps; single 3.29 MB chunk; 4 GLBs = 1,113 primitives | Non-modal bubble marker + W-held regression | **Merged into W2-A** |
| Audio Engineer | **Conditional pass** — arena audio is the high-water mark; world score is effectively silent | `master 0.14 × padBus 0.5` ≈ −42…−72 dBFS; all pitched layers <208 Hz; chords always 0/3/7; zero audio calls from the 3D world | *Make the city heard*: Vigil v2, Cruor v2, world cue bus, crowd/iron bed, scheduler/ducking | **Accepted as W2-D** |
| DeepSeek Harness + AI | Wave playbook works but is not repeatable; AI surface misses context/fallbacks | No report validator, no skill/template, no synthesis owner; `/api/companion-chat` gets no campaign state; raw 500s printed; zero `/api/` calls in world view | *The Wave Kit* (skill, report template, `wave:check`, learnings) + runner-up W2-AI-01 context card | **Accepted as W2-E; W2-AI-01 queued** |

## Cross-cutting themes

1. **Truth before new content.** The first minute contradicts its own instructions: `Enter Imperium` opens a 2D trial, and the in-world speech bubble (a non-modal dialog) disables WASD. Both P1s are cheap. Fixing them is worth more than another district.
2. **The 3D world is hidden behind the old game.** 3D starts ~448 px down, below an 11-landmark / 5-office-chip header; the 2D Polity trial is still a full parallel trial; the Asylum CTA never deep-links. The wave plan cuts 2D chrome (retire 2D trial, collapse archive, canonical control line, fewer labels) and makes the clean start land in the city.
3. **Readability is the visual bottleneck, not polygon count.** All captures are `SWIFTSHADER=1`, which turns off outlines, shadows, ACES, PMREM, fog and point lights and drops DPR to 0.75. The art director's harsh score is partly a measurement of the software tier. W2-C should add a real-GPU capture path and a measured hero-frame gate, plus the label budget and the Basilica/Asylum geometry fixes.
4. **Hostile atmosphere is undersold by the mix.** The *idea* of *Vigil of Ash* is right; the chain gain and low-register content mean it is inaudible under the UI and arena. W2-D makes it heard and wires a world cue bus (walk, landmark, district, Examinator).
5. **Character-by-character means giving existing characters a point of view.** Only Examinator speaks. Markus has a GLB and voice; Medicus, Veteran Citizen, Libitinarius and the ordinary citizens need a line, a gesture, a ritual or a sign. W2-H/W2-F give 3 rituals and 1 new mortuary district; W2-G gives the Eugenecist a place.
6. **Harness / AI:** freeze the wave brief and validate reports (`wave:check`), write the `lex-gamedev-team` skill, and give every LLM voice the same campaign context card with an in-world failure line. No plugin installs were made or needed.
7. **Do not regress the sharp look.** No screen overlay; ink = `EdgesGeometry` outlines, materials and silhouettes. Reports that ask for more haze/hatching were resolved in favour of crisp model-space detail.

## Conflicts resolved

| Tension | Resolution |
| :--- | :--- |
| Art Director wants fewer labels/HUD; Gameplay wants discoverability | Fewer but smarter: context-sensitive prompts, a single canonical control line, landmark priority by role; not more chrome |
| Storyteller's next districts vs Art Director's *Marble* vs Eugenicist's *Officina* vs Psychologist's rituals | W2-B first (first session), then W2-C/D/E in parallel, then W2-F (Marble, also Art Director's next-district concept) → W2-G → W2-H |
| Programmer's staged extraction vs Art Refiner's same-file edits | Do W2-A/C before any extraction; extraction is W3 after wave-2 regression |
| Storyteller says `Speculum Mentis` appears twice, Art Director says Asylum weakest | In W2-C: use the Speculum name only for the mirror; rename Panopticon ward; raise Asylum value/readability via the art refiner's fixes |
| Hardware-only ink outlines vs screenshot proof | Add full-fidelity capture mode (hardware) to the E2E/evidence harness; keep software tier test path |
| 2D trial should be retired vs tests depend on it | W2-B leaves a read-only trial record + one in-world CTA; update pinned tests/E2E; keep engine untouched |

## Wave 2 execution plan (lead)

**W2-A · Input truth** *(accepted, implemented first)*
- `VettingSpeechOverlay` bubbles get `data-world-overlay="true"`; world key guard ignores only those; clear held keys while a real modal is open.
- `worldSimulators.ts`: `isWalkableWorldPoint`, bridge-aware `routeWalkTarget`, per-step slide/clamp in `computeSovereignStep`; shared drag/click helper.
- `ImperiumWorld3DView`: route single-click + double-click walks; double-click on a pickable selects instead of walking into it; add `data-testid="world3d-dossier" data-entity-id`; canonical footer copy.
- Tests: `world3dSimulation.test.ts` land-mask/bridge cases, `vettingSpeechOverlayUi.test.ts` source pin, real CDP `vetting-in-world.mjs` W-held assertion + dossier id.

**W2-B · World-first first session & Citizen reveal** — `App.tsx` start→`world3d`, return from duel to `world3d`, retire 2D trial CTA to read-only record, role reveal, Next-step → ready duty, scroll/focus fix; update `progressionGuide` + E2E.
**W2-C · Hero Frame v1 + Basilica/Asylum repair** — label budget, eye-level cameras, value/ink tokens, full-GPU capture path, Basilica vault/rose, Asylum grounding/lanterns, GLB emissive clamp.
**W2-D · Make the city heard** — Vigil of Ash v2, Cruor v2, world cue bus, crowd/iron bed, scheduler/ducking, integration points from report 09.
**W2-E · The Wave Kit** — `.agents/skills/lex-gamedev-team/SKILL.md`, `docs/gamedev-team/REPORT_TEMPLATE.md`, `scripts/gamedev-wave.mjs` + `npm run wave:check`, `LEARNINGS.md`, README ten-seat fix.
**W2-F · The Marble** — Mortuary of the Libitinarius (Storyteller P0, Art Director's next-district concept).
**W2-G · Officina Generis** — eugenicist atelier + Bloodline Registry (`W2-AI-01` can run in parallel).
**W2-H · Three Dark Verbs** — one ritual per player persona.
**W2-I · Every voice knows the city** — shared AI context card, in-world fallback line, prompt contracts.

### Next step in this round
Implement **W2-A** and run lint, the full unit suite, build and the vetting + civic E2Es. Wave 2 continues with W2-B next round.

## Confidence & limits

- High confidence on the redteam/programmer/audio/art-director technical findings: they were measured or source-pinned by their seats.
- Medium on UX pacing (Gameplay's probes were scripted, no human playtest) and on art-direction scores (software-only captures).
- **Unverified across Wave 1:** no seat tried a hardware-GPU capture; no human playtest; no LLM call was made; no plugin inventory beyond profile config was possible without approval.
- Every recommendation assumes the 3D world stays the primary surface and the removed screen overlay never returns.
