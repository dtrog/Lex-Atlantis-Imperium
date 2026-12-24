# The Mädchen: From First Blood to the Knife

**Short answer.** A Mädchen now has a playable escalation outside the arena as well as inside it: her first arena victory opens a bloodlust ledger, her bouts fill that ledger, and a graduated, blooded girl can spend it on sabotage, bombing and finally assassination. The real-time show now also carries three generated banner textiles on wind-rippled cloth, five unleashed beast kinds, a humiliation shock, a berserk heir state and heavier arena blood. All of it is wired into the existing save, the 3D theatre and the Polity UI.

![The first Mädchen show: live bloodlust meter, full-viewport arena and generated banner textiles](screenshots/madchen-first-blood-show-live.png)

## The ladder

`src/game/madchenOperations.ts` is the rules module. It records `firstBloodCycle`, `bloodlust`, `heat` and `operations` on `DynastyHeir.madchen`; the new optional fields and `MadchenOperationRecord` live in `src/game/types.ts`. A girl must be enrolled, graduated and blooded before the Dossier will offer any operation. The ladder is deliberately sequential and the UI says why a rung is locked.

| Rung | Cost | Base chance | Bloodlust cost | Effect on success | Gate |
| :--- | ---: | ---: | ---: | :--- | :--- |
| Sabotage | 45 DA | 62% | 15 | −10 stability, +5 infiltration, +4 heat | First blood, a live regulator target, enough DA, bloodlust ≥ 15 |
| Bombing | 90 DA | 52% | 25 | −20 stability, −8 garrison, +8 infiltration, +10 heat | A successful sabotage on that city, bloodlust ≥ 25 |
| Assassination | 150 DA | 42% | 40 | −25 stability, regulator killed, +25 heat and +10 notoriety | A successful bombing and sabotage on that city, bloodlust ≥ 40 |

- Every rung is priced in bloodlust before it is offered: `madchenOperationReadiness` refuses while `bloodlust < def.bloodCost` and the refusal names both numbers (`Bombing needs 25 bloodlust (has 22). …`). First Blood's 22 buys one sabotage (15) and leaves 7; bombing needs a second arena bout's worth and assassination a third's. The button label shows the price beside the DA cost (`Sabotage · 45 DA · 15 bloodlust`) and the title repeats it. Chance is still `clamp(base + bloodlust × 0.003 − heat × 0.002, 0.15, 0.95)`. A failure still spends the DA, adds 14 heat and refunds 5 bloodlust — the rung's price is charged on every attempt.
- Heat 80 locks the cell, but the lock is a rest beat, not a sentence: every `advanceGlobalCycle` calls `decayMadchenHeat` once, removing 8 heat from each enrolled Mädchen, clamped to 0–100 (and returning the same campaign reference when nothing changes). A failed operation at heat 67 raises her to 81 and a refusal; the next cycle cools her to 73 and `madchenOperationReadiness` is `ok:true` again. Heat 4 cools to 0; heat 100 cools to 92.
- Success records the operation (kind, target, cycle, success) and a Censor's Ledger deed for sabotage or bombing as `zersetzung`; assassination is recorded as its own deed. Repeated operations and failed attempts are kept in the record.
- The Dossier is rendered by `src/components/MadchenOperationsPanel.tsx` in **Polity → Domus & Lineage**, after the heirs list. It has a target selector, readable disabled reasons, per-girl bloodlust and heat, the last operations and a live notice. The buttons are `madchen-op-sabotage-<heirId>`, `madchen-op-bombing-<heirId>` and `madchen-op-assassination-<heirId>`.
- Arena victory is hooked in `src/game/strategyEngine.ts` via `recordMadchenArenaVictory`: the first win sets `firstBloodCycle` and +22 bloodlust, later wins add +8; bloodlust is clamped to 100. The spectator bout's meter reads that same ledger and shows the tier name, value and 'First blood · cycle N' when it exists.

## Bloodlust and the arena's living nerves

- **Tiers:** Cold (0), Hungry (25), Thirsting (50), Ravenous (75), Berserk (95). The header meter is `madchen-bloodlust-meter` with `data-bloodlust`, `data-tier` and `data-berserk` attributes, so the UI and tests read one source. It is hidden for bouts that are not a Mädchen's.
- **Offspring berserk:** when a player `child_ludus` heir enters a real-time arena show, `startArenaShow` marks the living heir `berserk`, adds +5 attack and removes 1 armour, logs `log_heir_berserk` and the theatre shows `arena-berserk-badge` ('Battle-fury · <name> is berserk'). The unit's nameplate also says BERSERK HEIR. This is a bout-local unit status; enemy children are not marked.
- **Humiliation shock:** a successful Humiliation verdict stores `campaign.arenaDestabilisation = {cycle, attack:2, armour:1, source:'humiliation'}`. The next gladiator bout (this cycle or next) enters every fighter with −2 attack and −1 armour and logs `log_humiliation_shock`. The save normaliser validates the optional field. It is consumed by the existing next-bout cycle comparison; a stale shock does not persist.
- **More beasts:** `SPECTACLE_BEASTS` now offers wolf, lion, chimera, bear and hyena. Bear is a 112 HP / 22 attack / 6 armour cave bear and hyena is a 74 HP / 18 attack / 2 armour pack hyena; both use the existing beast rig and colours and cost 260 / 210 DA in the Unleash menu.
- **Blood on the sand:** every damaging hit now emits blood mist; when the show is on sand and a strike does at least 12 damage, a second, heavier mist is added. The existing ≥14 persistent blood pools and their 16-pool cap are unchanged (they are pinned by other tests). This adds the spray and weight without touching those contracts.

## Art: three generated banner families with a wind shader

The three textile originals were generated with the configured **google-sub / gemini-3.1-flash-image** provider (`aspect_ratio: 2:3`, `image_size: 1K`) into `dsh-image-gen/`. They are retained there. The copies actually served to the game are 896-pixel-wide JPEGs under `public/textures/`: a crimson laurel/trident/serpent panel, a teal sea-serpent and gold braziers panel, and a scarlet lion/wheat/crossed-swords panel. All three are fetched by the same stadium and rotated across banner instances with `i % families`, so no two families are just a tint of the same cloth texture.

- `src/components/scene3d/arenaEnvironment.ts`: `bannerArtUrls` accepts the texture list; a `MeshStandardMaterial` for each texture is created and an `onBeforeCompile` patch displaces the banner's vertices in two sine waves, weighted by hang and by a per-instance phase from the instance matrix. The shader exposes `uBannerTime` and `uBannerStrength`; reduced motion holds strength at 0.3. The older untextured valance remains as trim.
- `CombatArena3D` passes `/textures/arena-banner-crimson.jpg`, `/textures/arena-banner-teal.jpg` and `/textures/arena-banner-lion.jpg`; the live container reports `data-arena-banner-ripple=true`, `data-arena-banner-families=3` and `data-arena-banner-textures-loaded=3`.
- The generated sheets are illustration inputs, not a claim of hand-painted physical cloth: the shader is a mesh ripple, not a cloth simulation.

## Live browser receipt

`tests/e2e/madchen-arena-gameplay.mjs` boots the production build, seeds a graduated female heir through the real Save dialog and Load Autosave, launches the Unterkind bout from **Polity → Arena & Beasts**, plays it at 2× and then uses the Dossier's actual buttons. It restores `Math.random` after the three deterministic rolls and verifies autosave rather than a mocked store.

- Before the operation: theatre `true`, show `live`, phase `player`, bloodlust `0/100` (`cold`), banner textures loaded `3`, families `3`, ripple `true`, stage **1416×723** at 1440×900.
- After the victory and conclusion: `firstBloodCycle = 1`, `bloodlust = 22`; the Dossier appears with sabotage enabled (label `Sabotage · 45 DA · 15 bloodlust`) and bombing disabled with the bloodlust refusal naming 25 and what she has (22); assassination is locked behind bombing.
- The E2E then seeds the autosaved heir to bloodlust 80 through Save → Load Autosave so the whole ladder is legal, and restores the autosave before the three deterministic rolls. Three clicks (sabotage → bombing → assassination) run bloodlust 80 → 65 → 40 → 0, produce heat 39, spend 285 DA, leave bloodlust 0, set Europan stability, infiltration and garrisonPower to **20 / 13 / 1**, kill High Commissioner Astrid Lindholm and leave three successful operation records. The E2E prints `MADCHEN_ARENA_GAMEPLAY_OK` and exits 0.
- The prior `tests/e2e/tier3-combinations.e2e.mjs` T3-19 was updated for the new defaults: from the 3D world it first opens Polity, and because every show is now the theatre it opens the verdict sheet before concluding. It passes (5,655 ms run).

![The settled verdict in the theatre: full-size stage and side sheet instead of black bands](screenshots/madchen-first-blood-verdict-live.png)
![Mädchen Dossier before the covert ladder: sabotage is enabled and the two later rungs are locked with reasons](screenshots/madchen-operations-firstblood-live.png)
![Mädchen Dossier after the sabotage, bombing and assassination: three success marks, heat 39 and no regulator](screenshots/madchen-operations-chain-live.png)

## Checks run

- `npm run lint` — passes.
- `npm test` — **2,330 pass, 0 fail**. Includes 7 new `madchenOperations` tests (first blood and cap, tiers, readiness gates, success effect chain, failure heat/bloodlust, the next-bout humiliation shock, and the child_ludus berserk state). Two existing arenaPlayability assertions were widened for the new optional berserk field and untouched contracts still pass.
- After the guide was added, a repeat of the full suite produced 2,329 passes and one cancelled H16 rate-limit test at its 90 s timeout under host load; running `src/game/httpRateLimit.server.test.ts` by itself then passed 2 / 2 (exit 0). The implementation run before the doc addition was the clean 2,330 / 0.
- `npm run build` — production bundle succeeds. `node --check` passes for the new E2E.
- `node tests/e2e/madchen-arena-gameplay.mjs` — exit 0, `MADCHEN_ARENA_GAMEPLAY_OK`; `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --filter=T3-19` — T3-19 passes after the new default-theatre flow.
- Wave 87 (bloodlust gate + heat cooling): `./node_modules/.bin/tsx --test src/game/madchenOperations.test.ts src/game/madchenBloodRites.test.ts src/game/madchenEngine.test.ts` — 23 pass, 0 fail; `src/game/chanceryVeil.test.ts` — 10 pass (the +0.05 chance and halved-heat veil are untouched).

## Limits and unverified edges

- The browser proof covers the happy path with deterministic successful rolls and seeds bloodlust 80 after checking the 22-bloodlust refusal; failure, the 80-heat lock, its 8-per-cycle cooling and the cap rules have unit coverage only, not separate browser screenshots.
- Blood, wind ripple and the berserk state are verified by code tests plus the theatre screenshot's live diagnostics where exposed; no frame-by-frame motion capture or GPU timing benchmark was taken. Headless Chromium uses software WebGL at 1440×900.
- The operation outcomes are applied to the current cycle's state; no diplomatic aftermath beyond the existing nation fields was authored, and no new Blender mesh was built in this pass. The new art is the three generated textile panels plus their shader, not a new character sculpt.

See also: [`docs/arena-humiliation-verdict.md`](arena-humiliation-verdict.md), [`docs/living-cast-arena.md`](living-cast-arena.md), [`docs/skeletal-cast-animation.md`](skeletal-cast-animation.md) and [`docs/artwork-gallery.md`](artwork-gallery.md).
