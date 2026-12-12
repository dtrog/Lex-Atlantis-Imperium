# Stage 8 — Intermediate Zoom Out: arena-breeding-gambling.md

**Target:** `docs/arena-breeding-gambling.md` (full file)

**Reviewer:** `egm-zoom-out` with `zoom-out-standard`. It had a fresh context plus the Stage 5, 6 and 7 report paths.

**Reviewer scope note:** The reviewer did not re-check any numbers against the code. It relied on findings the earlier stages had already verified. Claims that depend on `combatEngine`, `spectacleInterventions`, `warProfessionEngine`, `madchenEngine` and `viceEngine` remain unverified.

---

## Verdict

The Stage 5 assessment still holds. Stages 6 and 7 do not change the document's scope or shape; they make the required fixes more specific. The document is a codex page for a game that is already built, not a proposal. It passes the context-sufficiency check.

## Findings

**Z8-1. Major — risk of scope bloat from the reviewers' requests (whole document).**
- Taken literally, the requests would roughly double the document's length. They ask for:
  - Problem, Goals, Alternatives and Risks sections.
  - A stage ladder, a glossary of currencies and stats, and an explanation of squad roles.
  - Rules for combos and primes, the demand lifecycle, and Mädchen economics.
  - Armory edge cases.
  - Safeguards against killing heirs, and a content-rating section.
- Recommendation:
  - Do not add the spec-genre sections; accept the downgrade for genre mismatch.
  - Move the content and rating decision to a project-level policy document or `CLAUDE.md`.
  - For the glossary and stage ladder, link to a canonical page, or write one short shared page elsewhere.

**Z8-2. Major — the document carries too much code-level detail, and the corrections would add more (§VII.2, §III, §II.1).**
- The document duplicates the odds formulas, the overdose arithmetic, a gear table of 14 rows, and the penalty tuple for each card. These copies have already drifted from the code: the stake clamp, the purse formula, the overdose collapse condition, and the settlement rules for the Spectacle and Last Place markets.
- Fixing this by copying more code into the document would deepen the drift. Pick one of two approaches:
  - (a) Cut these sections down to player-facing rules and point to the constants in the code.
  - (b) Keep the exact figures and add one test that asserts the document's values against `ARENA_WEAPONS`, `ARENA_CIRCUIT_RANKS` and the odds functions.
- If the exact numbers stay, the minimal patch is:
  - State both stake ranges.
  - Say "purse base", not "winner's purse".
  - Note that the Spectacle market settles at humiliation of 40 or more.

**Z8-3. Major — penalty tuples (§II.1, lines 47 and 53). This is the one place where more structure is justified.**
- Replace the prose with one small table:
  - Rows: ridicule loss, ridicule survivor, Mädchen kill, Mädchen loss, owned-fighter loss, owned-fighter win.
  - Columns: Dominance, Ethical, Tyranny, Shadow.
- Make that table the single source of truth and link to it from the other documents.
- *Coordinator note:* the reviewer says `artwork-gallery.md` contradicts this document. That claim is **contested**. `artwork-gallery.md:154` applies `−2/−8/+4` only to owned fighters, which matches line 53. The contradiction claim in `family-relationships.md:83` is unverified.

**Z8-4. Major — title, filename and §III claim breeding content that the document does not contain.**
- Shrink the claim rather than adding breeding content:
  - Retitle to something like "Arena, Racing & Wagering". A change to the title only is the cheap option; renaming the file needs a check of every cross-reference first.
  - Drop the orphaned image `lore_breeding_ledger.jpg`.
- The §VII.1 cell "Inbred Stock: unlucky rolls" contradicts the code. Delete the phrase, or describe the generation-based modifiers accurately.

**Z8-5. Major — the behavioural exploits are game-design issues, not defects in the document.**
- The exploits are:
  - Betting first and then intervening in the race.
  - Gambling funded by loans.
  - Demand tags that are never checked.
  - Lethal cards with no hedge.
  - A single `attackBonus` stat that serves two disciplines.
- Keep these in a separate backlog. The document should only stop claiming things the code contradicts:
  - Retire the word "Safe" from "Safe Wagers".
  - State that a demand checks only the bracket and a spectacle floor of at most 30.
  - Soften "all fighting is AP" to "all tactical combat is AP".
  - Correct "queue every body for the Libitinarius".
  - Qualify "Circuit Ledger": races do not advance the circuit rank.

**Nits**
- Definitions of cycle, DA, bloodlust and the attribute scale: link to a glossary, or leave them out.
- Bookkeeping: test coverage in §VIII, anchor links, the ambiguous `§` sign, image placement, and the mix of minus signs.
- Line 41, "DOM-omission rule": reduce it to the fact that the button is disabled but visible.
- The Mädchen bonus appears in two bullets. Label them "on graduation" and "per settled contract".
- Dead data (`fighterLethality`, `infamyBonus`): remove it from the player-facing text, or delete it in the code.
- "Non-combat" racing that includes maulings: change the wording to "no squad combat".

## Net recommendation

1. The document's shape and size are about right. Its net length should not grow.
2. Make five small structural edits:
   - The penalty table (Z8-3).
   - The title and the orphaned image (Z8-4).
   - A decision on the figures in §VII.2 and §III (Z8-2).
   - Softening the overclaims (Z8-5).
   - Removing the dead-data lines.
3. Reject adding the spec-template sections, the glossary and the rating section to this file (Z8-1).
4. Send the game-design findings (IC-1 to IC-6) to a separate backlog.
