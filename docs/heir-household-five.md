# The Whole Household — Three Mädchen and Two Sons in 3D

> Later pass (m07542): the children now have per-sibling recoloured wardrobes and real hand-held weapons; the old scroll was removed. See [heir-wardrobe-weapons.md](heir-wardrobe-weapons.md) and `screenshots/heir-wardrobe-live.png`. Text below describing the earlier household pass is kept as history.

**Short answer.** There were never five separate Blender child sculpts. Atlantis has one rigged daughter mesh (`heir_female`, used by every Mädchen and daughter) and one rigged son mesh (`heir_male`). The game also had a real bug: a four-heir cap in the world view dropped the fifth child before it could attach its Blender clone. With three enrolled Mädchen and two sons, only four children were ever created, so the second son did not exist in the 3D scene at all. The old close Domus camera also hid the last visible child behind the terrace colonnade. Both are fixed.

## What changed

- `src/components/ImperiumWorld3DView.tsx` now defines `RENDERED_HEIRS_LIMIT = 8` and uses it for the world entities, the dynamic rigs, the retinue lookup and `new NpcCrowdController(7, RENDERED_HEIRS_LIMIT)`. The former three `heirs.slice(0, 4)` calls are gone.
- `computeHeirCourtyardPose()` now takes a final `formationCount` argument. Up to four children keep the original close family row. With five or more, the children stand on a diagonal fan perpendicular to the wide Domus camera: home centre `(-8.25, 10.35)`, spacing `0.9`, direction `(0.531, 0.847)`, small living sway and a constant south-facing stance. All five are laterally separated instead of stacked in depth.
- For the five-plus-child layout the matriarch walks in her own lane to the left (`centre (-10.6, 10.4)`, radius `.22/.12`) rather than crossing in front of the middle child. The four-child portrait is unchanged.
- `jumpToLandmark('domus')` opens a wider group camera only when `campaign.dynasty.heirs.length >= 5`: position `[-13.5, 4.2, 14.0]`, target `[-7.6, 1.0, 10.3]`. The old close camera remains for smaller families. The landmark still auto-hides the overlapping nameplates and restores them on leaving.
- Roster positions now come from the same `computeHeirCourtyardPose(..., householdCount)` helper, so character clicks, retinue lookups and the live 3D positions agree.

## Live browser receipt

`tests/e2e/heir-household.mjs` seeds the five-child fixture through the real Save dialog and Load Autosave path: **Seraphina Corvus**, **Lyra Corvus**, **Cornelia Corvus** (three enrolled Mädchen) and **Aurelian Corvus**, **Gaius Corvus** (two sons). It reads the world from a fresh boot, then opens the Domus landmark.

- Before the seed: 34/34 high-res cast applied, `heir_female` 3, `heir_male` 1 (one default female ward, one male ward, the two static yard rigs).
- After the seed: **37/37 applied**, **heir_female 5**, **heir_male 2**, **53 skeletal animators**, 20 bones and live motion. The female counter includes the two static Mädchen-yard archetypes; the authoritative dynamic list is `__lexWorldCastList()`.
- The dynamic cast list returns exactly five seeded heirs, in roster order: three `heir_female` and two `heir_male`. Their screen anchor x positions in the official run were **572, 698, 820, 911, 992** — at least 60 px apart, all inside the 1147 px wide canvas, and all at y 559–571, well above the footer.
- The character roster returns five rows: Seraphina Corvus, Lyra Corvus, Cornelia Corvus, Aurelian Corvus and Gaius Corvus — all under **Spouse & Children**.
- Browser text after the load reported **46 interactive entities**, and the canvas remained at 37/37 high-res applied with no failed model.

![Three daughters and two sons in the wide Domus household portrait](screenshots/heir-household-five-live.png)

![The same five-child household in immersive mode](screenshots/heir-household-five-immersive-live.png)

## Run it yourself

The household sits at **3D Imperium → Domus: Spouse & Children**. With three enrolled daughters and two sons, the portrait opens wide enough to show all five: left to right, the three Mädchen wear teal, red and green coats with a glaive, sabre and trident; the two sons wear blue and ochre with a longsword and mace. All five palettes and weapons are described in [heir-wardrobe-weapons.md](heir-wardrobe-weapons.md). Click **Show Labels** to inspect names; the roster rows on the right can also focus each child individually.

```bash
npm run lint
npm test                       # 2,319 pass at this pass (2,323 after the wardrobe pass)
npm run build
node tests/e2e/heir-household.mjs
```

## Limits

- This is shared-rig instance display, not five independent character designs: every daughter/Mädchen uses the same 19-bone `heir_female` GLB and every son the same 19-bone `heir_male` GLB. The later wardrobe pass gives their outfits and weapons individual identities; no additional distinct head/body sculpts were created.
- The five-child composition is browser-verified. Slots 6–8 are now accepted by the cap and helper math, but no 6–8-child screenshot is claimed.
- The E2E runs in headless Chrome with software WebGL; screenshot evidence is 1440×900. Values such as moving count and motion are live snapshots and vary with the animation phase.
- The static Mädchen-yard diorama (Vanguard plus Drillmaster) is separate from these dynamic daughters. The three enrolled daughters are the actual dynasty heirs shown in the Domus household fan.