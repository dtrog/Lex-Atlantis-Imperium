# Wave 116 — Lane C: The Umbra's wake (W2-STORY-115-01)

## Shipped
- `src/game/jungenStory.ts` (new; pure, read-only over `campaign.dynasty.heirs[].jungen`):
  - `JUNGEN_SHADOW_TIERS: readonly JungenShadowTier[]` — Shadowless 0, Cunning 25, Dark 50, Umbrae 75, Seized 85 (`min` = `JUNGEN_SHADOW_SEIZURE_THRESHOLD`); `jungenShadowTier(darkness) → {id,label,min,copy}` (non-finite → Shadowless); `jungenShadowTierLabel(darkness)`.
  - `jungenUmbraBlurb(campaign): string` — standing post voice + lead Junge, `darkness n/100 — tier`, tier copy; after a `kind:'seizure'` op it contains `Seized` and `op.targetName` even after the darkness reset; names the roll when several sons are enrolled. No enrolled Junge → `JUNGEN_UMBRA_FALLBACK_BLURB` (base + 'The council waits…').
  - `jungenUmbraStatsLine(campaign): string` — `Concilium Umbrae · <name> (<rank>) · Darkness n/100 · <tier> · Brothers b/4`; fallback = `JUNGEN_UMBRA_FALLBACK_STATS` (today's literal post line + `no son enrolled`).
  - `newestJungenStrike(campaign): JungenLandedStrike | null` — newest landed `strike` op (`success === true`, non-empty targetName) across enrolled heirs (highest cycle, later wins ties); method read from the `detail` label or an optional `method` field. Failed rolls are skipped.
  - `jungenActaWhisper(campaign): string | null` / `jungenActaWhisperFor(targetName, method)` — `A whisper in the Civic Quarter: <target> is said to have turned on their friends.` (zersetzung) / `… fallen silent.` (torture), clipped to `JUNGEN_WHISPER_MAX = 140`.
- `src/game/actaDiurna.ts` wiring:
  - `newestActaChronicle` (:378) + `whisperIsNewerThanSource` (:396): a landed whisper is the newest act when newer than the newest polityChronicle entry, or the same cycle when that entry does not name the target; undated whispers never displace a dated act; Lane A's own entry naming the target is kept. Return shape unchanged `{cycle, headline, clipped}`.
  - `ActaDiurnaBoard.jungenWhisper: string | null` (:103); `actaDiurnaBoard` (:488) appends the whisper as the fifth `lines[]` entry only when one landed (:509). The 4-line fallback is byte-identical (lines[0..3] semantics preserved); the crier already reads `board.lines`.
- `src/components/ImperiumWorld3DView.tsx`: import :108; `entity_jungen_umbra` description → `jungenUmbraBlurb(campaign)` (:1194), statsLine → `jungenUmbraStatsLine(campaign)` (:1196). Old literal paragraph removed; all other fields/pins untouched.
- Tests: `src/game/jungenStory.test.ts` (new, 11 consolidated cases) and `src/game/actaDiurna.test.ts` (+4 cases → 23, runner label updated). Integration cases drive real `jungeStrike` (landed torture names the target in board + newest chronicle; failed roll leaves the 4 lines untouched) and real `checkJungenShadowSeizure` (victim named, `Seized` survives the drop).

## Verified
- `npx tsx --test src/game/jungenStory.test.ts src/game/actaDiurna.test.ts` → 2 tests / 34 cases pass, 0 fail.
- `npx tsx --test src/game/jungenStage.test.ts` → 4 cases pass (view source pins intact).
- `npx tsc --noEmit` → exit 0.

## Still Lane A / notes
- Lane A confirmed (m00238): `jungeStrike` never writes `polityChronicle` (success or slip); the only Jungen chronicle writer stays `checkJungenShadowSeizure` (one entry per seized Junge, unchanged). Deriving the whisper from `JungenRecord.operations` is therefore the primary path — `newestActaChronicle` synthesizes the newest act from the newest landed strike op's cycle, so the newest Acta/chronicle line names the target. If a target-naming chronicle entry exists at that cycle it is kept as the headline; the whisper still posts as `board.lines[4]`.
- Lane A is adding an optional `method?: string` to `JungenOperationRecord` (kept through normalize): `strikeMethodOf` prefers `op.method` ('zersetzung'|'torture') and falls back to the unchanged detail label; neither → the generic 'spoken of in the dark.' whisper. Seizure op read as-is: `kind:'seizure'`, `success:true`, `targetName`/`targetId` = victim (asylumInmates husk, roster removal and psychiatrist hire reset are Lane A's, out of my scope).
- No other files touched. Test-parity manifest refresh belongs to the lead.

## Verdict

PASS — Lane C landed as designed: the Umbra post now speaks from campaign state, the Acta carries the whisper of the newest landed strike, and the shadow tier names the darkness without changing any combat number.

## Wave-2 task

W2-JUNGEN-WHISPER-STORY-116-01 — let the Acta whisper and the Umbra dossier react to the newest seeded `jungeStrike` and the darkness tier, with fallbacks that keep the old literal copy when no son is enrolled.

## Confidence

High: 11 new jungenStory cases + 4 new actaDiurna cases green, tsc exit 0; test-parity manifest refresh is the lead's integration step. Browser E2E unverified.

