# Wave 112 — Seat 04 · The Psychiatrist

**Seat:** player-psychology · **Round:** candidate doctrine for review · **Date:** 2026-12-25
**Scope:** the mind of the two schools (bloodlust / darkness, keeper, family psychiatrist, the Psychiatrist of the Jungen) and the new Codex Morum chapters for the marked child, the keeper, the physician, the school's discipline.

> **Naming correction applied throughout (Imperator, 2026-12-25):** the seats are called **Mädchen** and **Jungen** (a **Junge**) — never the English words for them. Diacritics are kept.

---

## 1. Header — proposed placement and codes (the Legifer may renumber)

Proposed new volume, inserted after §10.7 and before Volumen 9999:

> `## Volumen 11 – Lex Animi Scholarum`
> `*Volume 11 – Law of the Mind of the Schools*`

If the Legifer folds the two schools into one scholar's volume, these six statutes can become its sub-chapters without change of text.

| Proposed code | Latin title | English title | Covers |
| :--- | :--- | :--- | :--- |
| §11.1 | Lex Sanguinis et Famis | Law of Blood and Hunger | Mädchen bloodlust 0–100; tiers Cold/Hungry/Thirsting/Ravenous/Berserk at 0/25/50/75/95; First Blood +22; later victory −8; cycle hunger 6–12; the bloodlust roll |
| §11.2 | Lex Quattuor Sanguinum | Law of the Four Bloods | the four bloods and their seals; Fourth Blood at bloodlust ≥ 90; the Mädchen graduation gate |
| §11.3 | Lex Custodiae et Medici Familiaris | Law of Custody and the Household Physician | the Keeper (quality 0–5; ≥ 3 full-time psychiatrist; drain 10; failure and the outburst tiers 75/85/95); the Family Psychiatrist (Medicus Familiae) |
| §11.4 | Lex Tenebrarum | Law of Darkness | Jungen gate (intellect + cunning ≥ 16); darkness 0–100; rise 18/12/15/20; seizure at ≥ 85; drop 25–50; victim order |
| §11.5 | Lex Rituum et Gregis | Law of the Rites and the Gang | the four mind rites (Zersetzung, Torture, Interrogation, Splicing); JUNGEN_MAX_GANG = 4 |
| §11.6 | Lex Medici Animi | Law of the Physician of the Mind | the Psychiatrist of the Jungen: d6 + 3 per session, at most 4 sessions; the root unreachable |

Codex Morum additions, appended **after §M.9** inside the existing `# ⚖️ Codex Morum` block. M.1–M.9 are not rewritten, only continued:

| Proposed code | Latin title | English title |
| :--- | :--- | :--- |
| §M.10 | Tutela Pueri Signati | Stewardship of the Marked Child |
| §M.11 | Officium Custodis | The Keeper's Duty |
| §M.12 | Officium Medici Animi | The Physician's Duty |
| §M.13 | Disciplina Scholarum | The Discipline of the Schools |

---

## 2. Candidate text — Lex (insert as Volumen 11)

### §11.1 – Lex Sanguinis et Famis
**Law of Blood and Hunger**

*Principium:* "Sanguis sitit; fames numquam dormit."  
**Law:** Every enrolled Mädchen carries a **bloodlust** meter from 0 to 100. Its five tiers are **Cold (0)**, **Hungry (25)**, **Thirsting (50)**, **Ravenous (75)** and **Berserk (95)**. Bloodlust wakes only on the sand: her first arena victory sets the first-blood cycle once and adds **+22**; every later victory sates her by **−8**. The hunger does not sleep: each cycle every Mädchen who has taken First Blood gains **6–12** bloodlust, clamped at 100; the same die of **6–12** may be rolled for one such Mädchen on demand, and it moves bloodlust alone, never her drills or her cycles. A Mädchen who has not yet bled does not hunger.

### §11.2 – Lex Quattuor Sanguinum
**Law of the Four Bloods**

*Principium:* "Arma docentur; sanguines probant."  
**Law:** The school raises her; the city witnesses her. The ladder has four bloods and no other:
1. **First Blood** — defeat the arena's male Unterkind in the Ludi Unterkind bout. Any victory seals it: slay, humiliate or spare.
2. **Second Blood** — slay two Unterkind in one bout, the double execution; it seals only on the verdict **slay**.
3. **Third Blood** — slay one beast and three Unterkind in one bout; it seals only on the verdict **slay**.
4. **Fourth Blood** — bloodlust **90** or above: the near-berserk rampage resolves, and she takes the Elite mark.

Second and Third Blood seal only in the single marked rite-bout that fields the rite's own victims — two Unterkind; one beast and three Unterkind. A humiliation on that bout does not seal it; two separate single slays are not a double execution; a beast alone is not a Third Blood. The ladder is not a tally of fatalities or humiliations. Fourth Blood is no verdict at all: the rampage is its only seal. By the training gate, a Mädchen graduates when one of her four disciplines — **Gladius, Silence, Venom, Beastmastery**, each 0–4 — stands at **4** and all four bloods are sealed; and the Fourth Blood, being the rampage itself, sets the Elite mark when it resolves. The mark is earned, never counted, and paid once.

### §11.3 – Lex Custodiae et Medici Familiaris
**Law of Custody and the Household Physician**

*Principium:* "Qui furentem custodit, domum servat."  
**Law:** A Mädchen at the edge is held by two posts, not by her own will.
1. **The Keeper.** One enrolled Mädchen may be given a keeper — a staffed, funded post of quality 0–5, at **6, 14, 26, 40 or 60 DA a cycle** for quality 1–5. A funded keeper of quality **3** or above is a full-time psychiatrist: each cycle, while the Mädchen is below Berserk, she drains **10 bloodlust** and suppresses the outburst roll. A keeper fails when the post is empty, the stipend cannot be paid, or her quality is below the higher of the Mädchen's bloodlust tier (0–4) and her notoriety tier (0 below 75; 1 at 75; 2 at 85; 3 at 95). A Mädchen at **Berserk (95)** or **notoriety 75** or above whose keeper fails has exactly one outburst that cycle, at her escalation tier: a citizen attacked (notoriety 75–84): +8 imperial suspicion and a deed; an office-holder or Regulator harassed (notoriety 85–94, or Berserk 95–98): +12 heat, −6 dominance; or a sibling assaulted (notoriety 95 or above, or Berserk 99): +8 household fear, −6 imperial suspicion, with injury possible. Once she is Berserk (95), even a funded full-time keeper cannot reach her.
2. **The Family Psychiatrist** (*Medicus Familiae*). The house may engage a physician of quality 1–5 at **6, 14, 26, 40 or 60 DA a cycle**, charged every cycle; an unpaid stipend lets the post lapse. Once per patient per cycle she may sit with the consort (grievance −(4 + 4q)), an offspring (psyche +(4 + 4q), affinity +q), or an enrolled Mädchen (bloodlust −(4 + 3q), heat −q), where q is her quality. Her sessions do not touch the darkness of a Junge.

### §11.4 – Lex Tenebrarum
**Law of Darkness**

*Principium:* "Umbra crescit, dum mens frangitur."  
**Law:** Every Junge of the Concilium Umbrae carries **darkness**, 0–100, the shadow of his mind. Only a male heir whose intellect and cunning together reach **16** is taken. Every successful mind rite darkens him by its own measure: **Zersetzung 18, Torture 12, Interrogation 15, Splicing 20**; the meter is clamped at 100. At **85** and above the shadow seizes him: without the sovereign's leave he breaks a mind, taking the nearest victim in this order — a brother of his gang, a citizen of the city, the family psychiatrist if one attends the house, and failing all these a guard at his post. The seizure sheds a deterministic **25–50** darkness, so no Junge seizes twice in one cycle. It is written in his ledger and the chronicle as *The shadow took him*, and it cannot be undone. Anyone is fair game.

### §11.5 – Lex Rituum et Gregis
**Law of the Rites and the Gang**

*Principium:* "Non uno ictu, sed quattuor artibus."  
**Law:** The school of the Jungen teaches four mind rites, each a ladder of its own and each repeatable once unlocked: **Zersetzung** (the word: the Junge and his gang erode a target's belief through dialogue until it cracks); **Torture** (the wound: a graded act before an audience, for deterrence and information); **Interrogation** (the silence: a high-value prisoner broken to feed the strategic maps); and **Splicing** (the beast: in the Officina Generis, a beast's genes put into a living subject). A Junge may hold at most **four** other enrolled Jungen in his **gang** (JUNGEN_MAX_GANG = 4) — the same gang from which the shadow takes its first victim. Rites and gang are recorded in his ledger; the darkness each rite pays is that of §11.4.

### §11.6 – Lex Medici Animi
**Law of the Physician of the Mind**

*Principium:* "Sanat quater; postea umbra dominatur."  
**Law:** The psychiatrist of the Concilium Umbrae attends the darkness of a Junge and nothing else. Each session rolls **d6** and sheds **d6 + 3** darkness, to a floor of 0; she may sit with him at most **four** times in all (JUNGEN_PSYCHIATRIST_MAX_SESSIONS = 4). Beyond the fourth there is a root she cannot reach: a fifth session is refused without cost, and the Junge belongs to the shadow alone. A session is likewise refused when he carries no darkness. The physician is not immune: the shadow may fall on the family psychiatrist, if one attends the house, as on any other.

---

## 3. Candidate text — Codex Morum (append after §M.9)

### §M.10 – Tutela Pueri Signati
**Stewardship of the Marked Child**

*Principium:* "Signatus non est deserendus."  
**Law:** The marked child of either school is a trust, not a tool. The Imperium may take a Mädchen into the camps or a Junge into the Concilium Umbrae, but it may not forget what it has taken: the ledgers — bloodlust, darkness, heat, notoriety, the sealed rites — are kept honestly and opened to the sovereign. The family that gave the child keeps the duty to see the post funded and the physician attending; the school keeps the duty to answer for what it makes. The mark is the Imperium's own signature; to cast the marked child off is to tear the signature from the law. So long as this Codex binds, no Mädchen and no Junge is abandoned to the ledger it carries.

### §M.11 – Officium Custodis
**The Keeper's Duty**

*Principium:* "Vigilia custodis salus domus."  
**Law:** The keeper's duty is the Mädchen's mind, not the appearance of her record. The post is staffed and paid (6, 14, 26, 40 or 60 DA a cycle for qualities 1–5) and shall not be left vacant while a Mädchen is at the edge. A keeper of quality 3 or above is a full-time psychiatrist and is owed the resources of her office: each funded cycle she drains 10 bloodlust and keeps the outburst from coming. When a keeper fails — absent, unpaid, or too junior for the Mädchen's tier — the failure is the post's, not the Mädchen's; and when a Mädchen is Berserk (95), the school shall say plainly that even the full-time keeper can no longer reach her, rather than blame the child for a limit the Lex has written.

### §M.12 – Officium Medici Animi
**The Physician's Duty**

*Principium:* "Sana quod potes; fatere quod non potes."  
**Law:** The physician of the mind owes the truth before the cure. To the Junge, the Psychiatrist gives d6 + 3 darkness a session for at most four sessions; beyond the fourth she shall not pretend to reach the root. To the Mädchen, the full-time keeper gives 10 bloodlust a cycle, and the family psychiatrist — once per patient per cycle, and never beyond the measure of her quality — eases the consort's grievance by 4 + 4q, an offspring's psyche by 4 + 4q, or an enrolled Mädchen's bloodlust by 4 + 3q and heat by q. She shall not promise what the four sessions and the Berserk threshold deny, nor take a post whose stipend the house cannot pay. She does not reach the darkness of a Junge by any power not written in the Lex.

### §M.13 – Disciplina Scholarum
**The Discipline of the Schools**

*Principium:* "Disciplina sine veritate coactio est."  
**Law:** The discipline of the schools is to be kept honestly: the four disciplines of the Mädchen (Gladius, Silence, Venom, Beastmastery, each 0–4) and the four mind rites of the Jungen (Zersetzung, Torture, Interrogation, Splicing). No mark is granted that the ledger has not sealed; no blood is counted that did not fall in the marked bout; no darkness is waived that the rite added; no rite is invented beyond what the school can teach. A school that lies about what it makes of its children has failed the Codex more than any child it breaks. Let both schools teach that the Elite mark is earned, not given for attendance, and that the end of the discipline is a servant of the Imperium, not a wound in the household.

---

## 4. (a) Sources checked (read, not guessed)

**Doctrine / documentation**
- `docs/gamedev-team/wave-112/00-brief.md` — the request and the wave rule (numbers must match the engines; no invented mechanics).
- `doctrine/madchen-blood-rites.md` — Wave 104 ladder (lines 17–28), sealing conditions and the old ladder (44–49), numbers that moved +22 / −8 (56), rampage graduation (28).
- `doctrine/madchen-first-blood-to-knife.md` — operations ladder and bloodlust (11–21), tiers and berserk heir (25–29).
- `doctrine/atlantis-jungen.md` — darkness and seizure (90–120), the four mind rites (131–141), the gang and JUNGEN_MAX_GANG = 4 (143–162), graduation (377–389), the record shape (55–88).
- `doctrine/zersetzung-and-propaganda.md` — five doctrinal grounds and the eleven techniques (13–58), the Psyche impact table (42), the torturer's graded act (254–290). Used for tone only; the detailed Zersetzung law belongs to the Zersetzung officer.
- `public/assets/aistudio/system_prompt_default_0f45475a.txt` — house style; §8.5 Lex Tolerantiae Limitata (484–488); Codex Morum §§M.1–M.9 (782–843); no backticks anywhere in the canon (checked: 0 occurrences).

**Engines (source of truth for every number)**
- `src/game/madchenOperations.ts` — MAX 100, FIRST_BLOOD_GAIN 22, VICTORY_SATIATION 8, HEAT_DECAY 8, EXCESS_PENALTY 0.004 (lines 27–35); tiers 0/25/50/75/95 (170–176); first victory +22 / later −8 (210–218); `rollMadchenBloodlust` die 6–12 (282–312); `stepMadchenHunger` 6–12 per cycle, only past First Blood, clamp 100 (320–335).
- `src/game/madchenBloodRites.ts` — RAMPAGE_BLOODLUST 90 (30); the four rites (56–61); `recordMadchenBloodRiteBout` seals 2 and 3 only on a marked rite-bout with the right victims and verdict slay (278–321; victim check 313–318).
- `src/game/madchenRampage.ts` — suspicion 6, heat 5, fear 8, max victims 4 (25–31); eligibility: enrolled, ungraduated, 3 bloods sealed, bloodlust ≥ 90 (155–159); sets graduated and completed 4 (167–185).
- `src/game/madchenKeeper.ts` — max quality 5, full-time at ≥ 3, drain 10, Berserk 95, notoriety risk 75, authority 85, sibling 95, sibling bloodlust 99, suspicion 8, heat 12, stability loss 6, fear 8, standing loss 6, injury roll 0.5 (33–52); tier/required-quality functions (220–257); failing predicate (271–285); cycle step with cost, drain, suppression and one outburst (516–602).
- `src/game/familyPsychiatrist.ts` — max quality 5 and cost ladder 6/14/26/40/60 (19–22); titles (25–32); effects 4+4q (spouse, offspring) and 4+3q (bloodlust) with heat −q (148–156); targets and one-per-cycle rule (159–224); stipend settle and lapse (327–349).
- `src/game/madchenTraining.ts` — the four disciplines gladius/silence/venom/beastmastery, max level 4 (19–22); graduation gate: ONE discipline at 4 AND all four bloods (103–112); legacy trainingCycles ignored (7–8).
- `src/game/madchenEngine.ts` — MADCHEN_POTENTIAL 14, graduate purse 30 DA and 5 glory (17–28); graduation grant (100–140); `graduateMadchenIfReady` (188–193).
- `src/game/jungenEngine.ts` — potential 16, training cycles 4, graduate 30 DA / 5 glory, darkness max 100, seizure threshold 85, max sessions 4, max gang 4, rise 18/12/15/20 (31–56); potential gate (95–110); graduation gate = four training cycles (124–128); `jungePsychiatristRoll` d6 and `treatJungeDarkness` d6+3 with the four-session refusal (262–315); victim order gang → citizen → family psychiatrist → guard (323–337); seizure drop 25–50 and chronicle (347–416).
- `src/game/jungenOperations.ts` — vice darkness bonus Nectar 6 / Soma 4 / Dust 8 and side effects (52–55). Not codified in the Lex above; left to the eugenicist's vice chapter.
- `src/game/strategyEngine.ts` — cycle order: keeper → Jungen training → seizure (4830–4835). Confirms the seizure is a cycle-settle event.
- `doctrine/lore-doctrine-and-culture.md` — the citizen oath cites Codex §§M.1–M.11 (line 250); see D6 below.

---

## 5. Mechanical discrepancies found (for the Legifer — do not carry them into the consolidated draft)

- **D1 — Mädchen graduation.** `doctrine/madchen-blood-rites.md:45` still says "four drill cycles are complete". The live gate is `madchenTraining.ts:108`: ONE discipline at level 4 AND all four bloods sealed; the legacy `trainingCycles` counter is display-only (`madchenTraining.ts:7–8`). §11.2 follows the live gate; do not reinstate "four drill cycles".
- **D2 — later victories.** `doctrine/madchen-first-blood-to-knife.md:21` says later victories "add +8"; the live rule is **−8** (`madchenOperations.ts:215`, `MADCHEN_VICTORY_SATIATION = 8`). §11.1 follows −8.
- **D3 — Jungen graduation.** `doctrine/atlantis-jungen.md:379–381` says graduation follows the four sealed rites; `jungenEngine.ts:124–128` gates on four training cycles, with the rites carried on `mindRites`. The engine is authoritative for this draft: §11.4–11.5 do not say the rites gate the purse. If the Legifer wants the rite gate, the engine must change first (out of this seat's scope).
- **D4 — psychiatrist once per cycle.** `doctrine/atlantis-jungen.md:114` says "once per training cycle"; `treatJungeDarkness` enforces only the four-session cap (`jungenEngine.ts:279–287`). §11.6 does not claim a per-cycle limit.
- **D5 — the rampage bypasses the discipline gate.** `madchenRampage.ts:167–185` sets `graduated: true` without checking a discipline level. §11.2 states both the training gate and the rampage's own resolution; the consolidated text must not claim the discipline gate is the only road to Elite.
- **D6 — Codex citation in the oath.** `doctrine/lore-doctrine-and-culture.md:250` cites Codex §§M.1–M.11 while the canon has M.1–M.9. After M.10–M.13 are added the oath citation must be reconciled (historian / Legifer), or the Codex years read inconsistently.
- **D7 — family psychiatrist and the Junge.** The family psychiatrist's target list (`familyPsychiatrist.ts:185–221`) treats any heir not enrolled in the Mädchen as an "offspring" (psyche/affinity), never as a darkness patient; `treatJungeDarkness` is not gated on the family post being hired. The Lex must not merge the two offices or claim the family psychiatrist reduces darkness.

---

## 6. (b) REVIEW CHECKLIST — what I will check in the consolidated draft before I say "agree"

1. **Every number is the engine's number.** Tiers 0/25/50/75/95; First Blood **+22**; later victory **−8**; cycle hunger and the roll **6–12**; rampage **90**; keeper quality **≥ 3** full-time, drain **10**, stipend ladder **6/14/26/40/60**; outburst tiers **75/85/95** (and Berserk **99** for the sibling), with **+8** suspicion, **+12** heat, **−6** dominance, **+8** fear, **−6** imperial suspicion. Any drift → not agreed.
2. **Darkness.** 0–100; gate **16**; rise **18/12/15/20** for Zersetzung/Torture/Interrogation/Splicing; seizure at **≥ 85**; drop **25–50**; victim order gang → citizen → family psychiatrist → guard; **JUNGEN_MAX_GANG = 4**; psychiatrist **d6 + 3**, **max 4** sessions, refusal at the fifth without cost. Any drift → not agreed.
3. **No conflations.** The first arena victory (+22) is not the same act as the First Blood rite (male Unterkind bout, any verdict); the bloodlust roll moves bloodlust only, never drills/cycles; the Fourth Blood is the rampage only, never a verdict; the family psychiatrist does not treat a Junge's darkness; the Jungen rites are recorded but do not gate the graduation purse (D3).
4. **Graduation gates match the live code and both roads.** Mädchen: one discipline at 4 AND four bloods — plus the rampage's own resolution (D5). Jungen: four training cycles. If the consolidated draft says "four drills" or "four rites seal graduation", I will not agree until the Legifer either rewrites it or the engine changes.
5. **No new rights against §8.5 / §M.7.** The Codex additions are voluntary ethics, expressly subordinate to the Lex and to §8.5 Lex Tolerantiae Limitata; they create no procedural right of appeal, no new review body, no new penalty, and do not touch §8.6 ethical-debt accounting. New M sections sit after §M.9 and M.1–M.9 are untouched.
6. **House style.** `### §X.Y – Latin title`, English title line, `*Principium:* "…"` ending with two trailing spaces, `**Law:**`; no backticks (the canon has none); Latin maxims translated by the English title, not annotated. Codes sequential with the Legifer's final numbering; no collision with the eugenicist / Zersetzung / propaganda / historian chapters.
7. **The naming correction.** No instance of the English words for Mädchen/Jungen anywhere in my chapters or the consolidated draft — "Mädchen" and "Jungen" (singular "Junge") with diacritics only.
8. **Overlap discipline.** My §11.5 names the four rites; it does not restate the Zersetzung techniques, the torture tables, the vice doses or the splicing economy. If the consolidated draft has the Zersetzung officer's technique law and my rite ladder saying different things about belief erosion or darkness, the darkness figures must come from `JUNGEN_DARKNESS_RISE` only.
9. **The oath citation (D6).** The consolidated package resolves §§M.1–M.11 in `doctrine/lore-doctrine-and-culture.md:250` against the final M numbering (change the oath text or leave a note), so the canon does not cite a Codex section that does not exist.
10. **Review paper trail.** The final consolidated draft still carries the four Codex chapters with the duties stated as duties of the office (keeper, physician) and not as the child's fault; §M.10 does not promise the child an immunity the Lex does not give (the Elite mark is still earned; the ledgers are still kept). If any of this is blurred, I do not agree.

---

## 7. Blocking concerns for the Legifer (short)

- None blocking for **my** chapters. The blocking items are the source discrepancies **D1–D6** above: the consolidated draft must pick the engine's rule (or the engine must be changed outside this wave) and the final M numbering must reconcile D6.
- The lead's brief wording "four drill cycles" must not enter the Lex — see D1.

*Seat 04 · Psychiatrist — candidate text, no canonical file touched.*
