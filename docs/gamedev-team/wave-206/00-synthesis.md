# Wave 206 — Synthesis: the sixteen seats weigh the shadow

*Sixteen-seat elicitation review wave. Read with the 16 <NN>.md reports in this directory; this file is the merged, prioritized backlog (P1 → P2) that the next implementation waves resolve. No implementation shipped this wave (two gate-test fixes and one superseded-file deletion excepted).*

*Doctrine re-evaluation: mid-wave I discovered the full canon is not `doctrine/*.md` but `doctrine/theory-codex/doctrine-prompt.json` (19 volumens, 151 sections) + `Atlantis_AI_Governance_Framework.txt`. The `.md` every seat first read was a stale 16-volumen flattening missing Volumens 16–18 (De Speculo Aeterno, De Ambitionibus Imperialibus, De Speculatoribus et Vigilibus). Six seats re-evaluated against the `.json`; Markus Vellus (12) verified those three volumes are already wired in the engine (`expandedDoctrineLore.ts:110-133`, `tortureEngine.ts:42`, `culturaeEngine.ts:144-152`, `imperialDictates.ts:235-260`, `ImperiumWorld3DView.tsx:1065,3977`) — so the gap is documentation, not engine.*

## Verdict

CONDITIONAL — no P0 defect, but four seats independently return the same verdict on the Wave 204–205 shadow-seizure bond break: it is half-done. The engine now strikes the invested bond, yet the doctrine still names the nearest hand, the bond is not severed the way the Codex Occultus §U.8 requires (memory erasure to a puppet, not a −40 Friend), the same consort can be re-broken every cycle, and the after-cycle digest never names the severed bond. Close that cluster first, then the canon-serving gap, then the economy faucets, then identity/accessibility, then the harness drift.

## The cross-seat finding (repair before any other wave)

**The shadow-seizure bond break (Wave 204–205) is canonically incomplete — and the canon resolves it to a two-art dichotomy.** Four seats flag it from four angles; the doctrine re-evaluation collapsed them into one fix:

- **redteam RT-206-03** — the shadow re-breaks the same consort every cycle (affinity 90→50→10) and never clears `dynasty.spouseAgentId` (jungenEngine.ts:1139-1144,1239-1259).
- **deus-ex-machina F3** — §16.1 puts the `Speculum Mentis` "under the direct operational command of the Manus Velium" and §16.5 answers any unauthorized touch with "total oblivion of the perpetrator and their entire lineage." The shadow therefore knows exactly two arts: the *Mirror* (perfect preservation) and the *Oblivion* (total erasure). A flat `−40 → Friend-at-50` is a third state the doctrine never authorized. Fix: commit the seized citizen to the **Mirror** (archive the husk, clear the bond) or to the **Oblivion** (floor ≤ −15 → Rival, sever the lineage) — never the half-remembered Friend.
- **player-psychology PSY-206-01** — the severed bond is never named in the after-cycle digest and the consort`s `spouseState` is untouched (CycleLedgerDigest.tsx:111-140). §U.8 changes this *in kind*: the engine should erase to "Acquaintance", not Friend.
- **propagandist P-04** — §5.5 Lex Oblivionis + §U.8 mandate *regulated forgetting*, so the terminal state is forgetting, not a fixed −40.

Resolve the engine + doctrine wording (RT-206-03 / F3 / F2) in one wave with the mirror/oblivion fix, then surface the grief (PSY-206-01) the next.

## Backlog

### P1 — single-wave fixes

| id | finding (seat) | anchor |
|----|----------------|--------|
| W2-RT-206-01 | close the double-seizure with the mirror/oblivion fix: clear `spouseAgentId` + exclude Shadow-broken citizens from `pickInvestedCitizen` (01, 12, 03) | jungenEngine.ts:1139-1144,1239-1259; lifeSimEngine.ts:448 |
| W2-PSY-206-01 | surface the severed bond in the after-cycle digest + record grief on `spouseState` (03) | CycleLedgerDigest.tsx:111-140 |
| W2-HARNESS-206-03 | serve `doctrine/theory-codex/doctrine-prompt.json` as the canonical source via `/api/docs`; mark `expandedDoctrineLore.ts` as the transcript with an origin header (10, F-07) | server.ts:980-982, expandedDoctrineLore.ts:1 |
| W2-ECON-206-01 | close the brawl faucet: mint min(65, victim purse) + once-per-citizen-per-cycle (16, F1); plus the missing state-funded science/requisition economy — §18.3 Petitiones Velatae, §18.5 Petitio Atra, §17.4 energy all bill the household purse (16, F5) | lifeSimEngine.ts:627-628,774 |
| W2-ZER-206-01 | make the 2-strike cap symmetric: the Junge reads the shared `zersetzungRecords` ledger, not only `h.jungen.operations` (14; §18.4 "no external approval" makes the divergent ledger a Veritas breach) | propagandaEngine.ts:173-181,536-544 vs zersetzungResolver.ts:370-393,521-527 |
| W2-PSY-206-02 | bloodlust is still pure reward — add a wound/backlash (03, carry W2-PSY-201-02) | madchenExecutions.ts |
| W2-CHEM-206-01 | deployJungeViceTarget: poison-as-weapon, dust-in-drink / nectar-to-prisoner (13; the Concilium Scientiae §2.16 now anchors the Scientist office) | jungenOperations.ts |
| W2-PK-206-01 | nine-identity `playerKind()`/`playerKindTitle()` resolver + sadist/tyrant title, named after the canon shadow bodies (Manus Velium/Schola Silentii/Magister Simulationis) (11, carry W2-PK-201-01) | new src/game/playerKinds.ts |
| W2-AUDIO-201-01 | wire `voiceEngine.speak` into VettingSpeechOverlay for Examinator-III only — the shadow cast stays silent by law (§0.11/§13.7/§13.10) (09, carry) | voiceEngine.ts:869 (0 non-test imports) |
| W2-LORE-206-01 | give Prima Speculatrix Elara Vance a portrait + voice + seat, and build the §16.5 Sanctum Umbrale + Concilium Scientiae as the city`s two unbuilt seats of power (05; §18.2 makes her the most power-dense character in the codex) | departments.ts:43, expandedDoctrineLore.ts:132, ImperiumWorld3DView.tsx:6833 |
| W2-HARNESS-206-01 | re-sync the lex-gamedev-team skill to the gate (role-named H1 + identities, drop seat-NN + parity refs) + clamp the LLM context seam (10) | SKILL.md:64-66,142 vs gamedev-wave.mjs:249-250 |

### P2 — polish

| id | finding (seat) |
|----|----------------|
| W2-ONB-206-01 | reorder the guided CTA (Examinator-III inquiries lead) + delete dead `Seal Citizenship Record` copy (02); note the three-vs-four-pillar split (`.json` §9999.9999 names three, `generateVettingInquiries` ships four) |
| W2-EUGENICS-CULL-ANCHOR-206 | add a conceptual Markus-Vellus passage (no numbers) anchoring the Imperator cull (§0.1) (04); the §16.4 Trial of Resonance is a succession hook for this seat, not vetting |
| W2-ART-206-01 | register the Imperator court mood triad + tan-gold in the style bible (the doctrine is colour-silent, so the bible is the sole colour canon) + name the danger token after the Sentinel`s "Red Gauntlet" (06) |
| W2-CIVIC-CAST-206-01 | one deterministic `civilianHighResModel(agent)` resolver — never vanguard for a free non-Mädchen (§12.1/§12.5 code lineage vs organic) (07) |
| W2-PROG-206-01 | extract the 3D runtime lifecycle out of ImperiumWorld3DView.tsx 11,381 lines into a plain-TS world3d/ module (08, carry W2-PROG-201-02) |
| W2-PROP-206-01 | mark the office Zersetzung covert (belief moves via Veritas §18.1(c), not Zersetzung) (15); P-04 fix = semantic inoculation + regulated forgetting, not passive decay |
| W2-DEUS-206-02 | fix the camp book`s borrowed Eugenicist Legion/Venator/Oracle strains (12, F1) |
| W2-LORE-206-03 | surface the Trial of Resonance (§16.4) in Imperator succession (05, runner-up) |

## Evidence inspected

- 16/16 seat reports landed (`docs/gamedev-team/wave-206/01..16.md`); every report carries an executed `file:line` or quoted-passage anchor. Six seats re-evaluated against the canonical `.json` (19 volumens, 151 sections): deus-ex-machina, storyteller, chemist, zersetzunger, propagandist, economist.
- Markus Vellus (12) confirmed Volumens 16–18 are already wired in the engine and rewrote F3 to the mirror/oblivion dichotomy; grade unchanged (conditional pass, 3 P1 + 2 P2).
- Two redteam P1s were fixed in-wave: the gate test now matches the role-only H1 rule (18/18), and the unregistered stranger-fallback proof was deleted (fleet selftest 3/3).

## Unverified

- Every P1 above is a one- or two-seat reading until reproduced — treat W2-ECON-206-01, W2-ZER-206-01, W2-PSY-206-02 as needing a 5-minute reproduction before implementation.
- Ten of sixteen seats re-evaluated against the stale `.md` only (missing Vol 16–18); the six who read the `.json` absorbed those volumes, but the eugenicist (Trial of Resonance, §16.4) and redteam (Speculum Mentis) findings were not re-checked against them. Those two seats can be re-briefed before their Wave-2 tasks are implemented.
- The `.json` is reported unserved (zero src/ references beyond `expandedDoctrineLore.ts`); the exact serving point (Codex → Documentation vs a doctrine page) is undecided.

## Confidence

High that the shadow-seizure cluster is real (four seats, four anchors, now with a canonical mirror/oblivion resolution). Medium on the balance of the P1 list — anchors are precise but each is one or two seats` reading until reproduced. Medium that `doctrine-prompt.json` should be served as canonical (clearly authored canon, but whether it should be player-facing is a design call the next wave must make).