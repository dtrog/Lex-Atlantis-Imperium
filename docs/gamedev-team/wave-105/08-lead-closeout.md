# Wave 105 — Lead close-out

## Verdict

PASS at the unit/parity level — the owner's six requests are implemented and
covered. `npm run lint` clean, `npm test` 270/270, parity OK (270 files / 27,351
assertions / 2,817 cases). `npm run build` and browser E2Es were not re-run this
wave.

## Owner requests closed

- Second Blood: rite 2 bout is 2-vs-1 (two Unterkind), rite 3 = 3 Unterkind + a
  beast; the launcher, combat card and settlement all read `bloodRite`/`victims`.
- Adultery: hidden bastard sex is now rng-based (`female`/`male`), tested.
- Mädchen executions: family / pets / citizens at bloodlust 60 / 45 / 30 through
  `madchenExecutions.ts` and the panel section.
- Bloodlust roll: `rollMadchenBloodlust` (6–12), no training/Elite shortcut.
- New Player Path: `newPlayerPath.ts` + `NewPlayerPathPanel.tsx` (5 steps from
  live state).
- Heir interactions: praise / bribe / gift + LLM chat moves affinity and mood.

## Confidence

Unit-level only. The UI is type-checked and pinned by source tests; no browser
click-through, no `npm run build`. Subagent quota failed (`ACCOUNT_QUOTA` 402) for
several lanes, so the lead wrote those lanes directly; `w105-rites`,
`w105-missions`, `w105-newplayer` did finish and left notes.

## Next (deferred)

- E2E for the Second Blood bout and the new panel buttons.
- Re-run `npm run build`.
- `W2-MADCHEN-DISCIPLINE-DEFIANCE-01` (deferred in Wave 104) still open.
