# Wave 112 — The Legifer Codices (brief)

**Imperator's request, 2026-12-25 (verbatim):**
> Add a Legifer agent that extends Atlantis doctrine in public/assets/aistudio/system_prompt_default_0f45475a.txt with the Lex, Codex Morem, Culturae for Atlantis Mädchen and Atlantis Jungen. Zersetzung should also be codified as well as propaganda. It can already run independently from these
>
> add it first fo review for the zersetzunger, propagandist, historian, psychiatrist, eugenecist (eugenics needs to be codified too), to evaluate the proposed doctrinal additiions and come to agreement
>
> Add more agents in parallel like I just asked first

## The job in one line

A **Legifer** writes the candidate additions to the canonical *Lex Atlantis* corpus; the
**Zersetzung officer, propagandist, historian, psychiatrist and eugenicist** evaluate them
independently, in parallel, and **must come to agreement before a single word is applied** to
`public/assets/aistudio/system_prompt_default_0f45475a.txt`.

## What must be codified

1. **Lex** — statute for the **Atlantis Mädchen** and the **Atlantis Jungen** (the two schools of the
   marked: enrolment by sex and stat, the camps, the four drills, the rites, the
   graduation, the ledgers: bloodlust and darkness, the psychiatrist/keeper, the sentences).
2. **Codex Morum** — the ethical manual's chapters for the same schools (new §M sections, not a
   rewrite of M.1–M.9).
3. **Culturae** — the school cultures: marks, colours, oaths, forms of address, songs, taboos.
4. **Zersetzung** — codified as an instrument of the state.
5. **Propaganda** — codified (Vox Atlantis, the Panopticon, the domestic broadcast).
6. **Eugenics** — codified (Magister Generis, the Bureau of Heredity, phrenology, the gene-vat, the
   Faith).

## The corpus and the sources of truth

- Canonical corpus (do not edit until agreement): `public/assets/aistudio/system_prompt_default_0f45475a.txt`
  — Vol. 0–10, Vol. 9999, AMS §§A.1–A.9, Codex Morum §§M.1–M.9. House style:
  `### §X.Y – Latin title` / **English title** / `*Principium:* "Latin maxim."` / **Law:** …
  with two trailing spaces after the Principium line.
- Mechanics of the Mädchen: `doctrine/madchen-first-blood-to-knife.md`,
  `doctrine/madchen-blood-rites.md`, `docs/madchen-strike-cinematic…` (wave-108 notes),
  `src/game/madchenEngine.ts`, `madchenBloodRites.ts`, `madchenOperations.ts`,
  `madchenExecutions.ts`, `madchenRampage.ts`, `familyPsychiatrist.ts`.
- Mechanics of the Jungen: `doctrine/atlantis-jungen.md`, `doctrine/atlantis-jungen-art.md`,
  `src/game/jungenEngine.ts`, `src/game/jungenOperations.ts`.
- Zersetzung & propaganda: `doctrine/zersetzung-and-propaganda.md`, `src/game/propagandaEngine.ts`.
- Eugenics: `doctrine/eugenics-doctrine.md` (and the eugenics engines it names).
- Culture & precedent: `doctrine/lore-doctrine-and-culture.md`.

## The names — hard rule

**The doctrine writes exactly: `Atlantis Mädchen` and `Atlantis Jungen`.**

Spell "Mädchen" with the umlaut (ä) whenever the umlaut is available — never translate it,
never substitute a colloquial English alternative, never "daughters"/"sons". Singular *Mädchen*,
plural *Mädchen*; singular *Junge*, plural *Jungen*. Do not translate. Use those two names
verbatim in every clause, heading and gloss.

## The rule of the wave

- Every seat writes its own working file under `docs/gamedev-team/wave-112/`.
- No seat edits the canonical prompt file directly. Only the Lead applies the agreed text, after
  all five reviewers have said **agree** to the same consolidated draft.
- Codified law must **match the mechanics that exist** — no new numbers, no new mechanic invented.
  Where the game has a number (threshold, cost, count), quote it exactly.
- Filing name convention: `01-legifer-v1.md`, `02-zersetzung-seat.md`, `03-propaganda-seat.md`,
  `04-psychiatrist-seat.md`, `05-eugenicist-seat.md`, `06-historian-seat.md`.
