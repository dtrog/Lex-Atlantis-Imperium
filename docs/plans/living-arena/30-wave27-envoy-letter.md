# 30 · Wave 27 — The Envoys Answer

Wave 25 put foreign envoys in the stands. Wave 27 lets them write: after a graded arena card
one attending envoy sends a follow-up **`envoy_letter`** dispatch the player answers in the
Nations tab.

## 1. A ninth dispatch kind

- `types.ts`: `WorldDispatchKind` gains `'envoy_letter'`; new `EnvoyLetterTone` (`triumph` |
  `win` | `dull_win` | `brave_loss` | `disgrace`) and `EnvoyLetterPayload`
  `{ nationId, tone, spectacle }`; the `WorldDispatch` union gains the variant.
- `livingWorld/model.ts`: `DISPATCH_KINDS` includes the kind; `normalizeEnvoyLetterPayload`
  requires a non-empty `nationId`, a known tone and clamps `spectacle` `0–100`.
- `livingWorld/step.ts`: the lapse switch handles the kind — an unanswered letter lapses
  normally and costs the pair **`−3` standing** (beyond the ordinary drift), never coin.
- No new save shape: it lives in the existing `livingWorld.dispatches` container.

## 2. Composing the letter — `arenaDiplomacy.ts`

`planEnvoyLetter(campaign, result)` is pure and deterministic:

- at most **one** pending `envoy_letter` at a time; no letter when `pending >= 3` or
  `dispatches >= 8`;
- the writer is the attending envoy (Wave 25's `arenaEnvoys`, up to 3) who felt the result most:
  the **highest-standing** attendee after a triumph, win or brave loss; the **lowest-standing**
  after a dull win or a disgrace;
- tone = the card's impression; `expiresCycle = cycle + 2`, `seq = state.seq + 1`,
  id `wd_<cycle>_<seq>_envoy_letter`, `source: 'nation'` (so it appears in the Nations tab),
  seed from `worldDispatchSeed('envoy_letter', cycle, seq, nationId)`;
- three priced answers per tone:

| Tone | Writer | Answers |
| :--- | :--- | :--- |
| Triumph | highest-standing | accept homage `+60 DA` / standing `+4`; demand more `+100 DA` / `−5`; decline `+1` |
| Win | highest-standing | accept courtesy `+30 DA` / `+2`; press for more `+50 DA` / `−4`; decline `+1` |
| Dull win | lowest-standing | promise better `+2`; gift `40 DA` / `+5`; dismiss `−4` |
| Brave loss | highest-standing | accept courtesy `+2`; ask for a loan `+50 DA` / `−3`; decline with dignity `+1` |
| Disgrace | lowest-standing | appease `80 DA` / `+4`; defy `−3` / Dominance `+1`; shift blame `−1` / Shadow `+1` |

`applyArenaDiplomacy` now applies the Wave 25 relation shifts and then calls
`planEnvoyLetter` + `appendEnvoyLetter` (deduped by id, `seq` kept monotonic). Since
`applyArenaOutcomePost` only calls it when `outcome.spectacleGrade` exists, graded arena cards
write letters and legacy ungraded outcomes never do.

The answers are ordinary `WorldResponse`s: the single resolver applies them exactly once, an
unaffordable answer is refused with the campaign unchanged, and an answered letter leaves the
live list into history.

## 3. UI

No new UI code: `WorldDispatchInbox` already renders any dispatch from the shared record, and a
`source: 'nation'` letter appears in the Nations tab with its three response buttons and cost
hints. The pending count (HUD badge) includes the letter.

## 4. Tests

- New `src/game/envoyLetter.test.ts` (10 tests): writer selection (highest for triumph, lowest
  for disgrace), all five tones with their three responses and prices, deterministic planning,
  normalizer acceptance and malformed-payload drop, one-pending and pending-cap guards, seq bump
  and no second letter, accept-homage applying `+60 DA`/`+4` exactly once and leaving the live
  list, unaffordable answers refused with an unchanged state, a lapse for `−3` standing versus a
  no-letter control (drift cancels) and a single lapsed record, no-attendees no-letter.
- New parity row `envoy-letter-tones` with an engine check in `docParityRegistry.test.ts`.
- Final: **1652 / 1652 unit tests pass**, lint clean, production build green.
- The generic inbox flow is already exercised in the browser by LA-02/LA-03; Wave 27 adds no
  browser-specific UI surface, so no new E2E test was added.

## 5. Docs

- `docs/living-world-dispatches.md`: nine kinds (four nations, four court, one arena),
  envoy-letter table row, new **Envoy's Letter** section, "The envoys answer" chain bullet.
- `docs/arena-breeding-gambling.md`: short "The envoy answers" paragraph in the World in the
  Stands section.
- `docs/gameplay-complete-guide.md`: new Envoys Answer bullet.
- `docs/feature-overview-good-and-evil.md`: new Envoys Answer ledger row.
- `DOCUMENTATION.md`: Wave 27 entry and parity sentence.
- `src/game/docParityRegistry.ts` / `.test.ts`: `envoy-letter-tones`.

## 6. Residuals

- The letter is a Nations-tab dispatch but not a planner dispatch; the cycle still issues at
  most one nation and one character planned dispatch, and the letter counts against the
  existing pending/live caps.
- One letter at a time; high-tempo card spam does not stack letters (by design).
- The working tree also carries the concurrent Wave 26 "Fine Print & Favour" changes and the
  Wave 25 diplomacy work; all uncommitted on top of `697fbf3`.
