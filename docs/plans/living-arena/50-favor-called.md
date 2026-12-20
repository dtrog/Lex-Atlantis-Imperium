# 50 · Favour Called (`favor_called`) — the tenth dispatch kind

Scope: the world-refresh's #2 candidate (41-world-refresh §3), the C3 design note
(02-living-world-audit §C3), adapted to the effect-only resolver: an agent with
`relationship.owedFavors > 0` calls the favour in — a stipend from the treasury or
the release of a real prisoner.

## Payload and eligibility

`kind: 'favor_called'`, `payload: FavorCalledPayload = { agentId, favorKind: 'stipend' | 'release_prisoner', amountDinarii, targetId }`.

- Only agents with `relationship.owedFavors > 0` enter the pool; the character planner runs from
  `citizen` onward (the existing stage gate).
- A citizen cannot call while their own favour is pending, and not for **3 cycles** after an answer
  (`favorCalledBlocked`, same shape as `petitionBlocked`).
- `planFavorCalled` is the first link in `planCharacterDispatch`'s `??` chain
  (`favor_called → petition → scandal → rivalry → arena challenge`).
- Deterministic draw via `worldDispatchSeed('favor_called', cycle, seq, …)`: the parity bit picks
  `release_prisoner` when `campaign.prisoners` is non-empty (the prisoner is chosen from the same
  seed); otherwise the ask is a stipend of `clamp(40 + round(loyalty), 60, 140)` DA.

## Answers (3)

| Answer | Price | What moves |
| :--- | :--- | :--- |
| **Honour the favour** | the stipend amount (a release is free) | `owedFavors −1`, affinity `+15`, loyalty `+8`; a release also removes the named prisoner and adds Ethical Score `+3` |
| **Buy out the favour** | `amountDinarii` DA | `owedFavors −1`, affinity `+4`, Shadow `+2` |
| **Refuse the favour** | free | `owedFavors` stays, affinity `−10`, loyalty `−5` |

## Plumbing

- `types.ts` — `'favor_called'` in `WorldDispatchKind`, `FavorCalledKind`, `FavorCalledPayload`, the
  `WorldDispatch` union arm, and a `WorldCommand` arm `{ kind: 'release_prisoner', prisonerId }`.
- `livingWorld/model.ts` — `DISPATCH_KINDS` entry; `normalizeFavorCalledPayload` (bad kind / missing
  `agentId` drops the dispatch); `normalizeCommands` + `applyWorldCommand` for `release_prisoner`
  (filters `campaign.prisoners`); `missingTarget` treats a vanished prisoner as an order that found
  nothing to act on.
- `livingWorld/characterAgency.ts` — `favorCalledBlocked`, `planFavorCalled`.
- `livingWorld/step.ts` — `lapseEffectsFor` → `{ affinity: −8, loyalty: −4 }` (no treasury, favour
  stays); lapse message.
- `docs/living-world-dispatches.md` — count ten, kind-table row, stage gate row, Favour Called
  section, lapse bullet; `docParityRegistry.ts` new row `living-world-favor-called` and the
  nine→ten pin updates.
- `livingWorldFavor.test.ts` — 8 tests: eligibility, honour, buy-out, refuse, release, lapse,
  three-cycle cooldown, malformed payload dropped by normalization.

## Verification

- `npm run lint` — clean
- `npm test` — **1952 / 1952 pass**, 0 fail (162 parity tests)
- `npm run build` — passes
