/**
 * W2-VERB-SMOKE-01 — manifest for `npm run smoke:verbs` (scripts/verb-smoke.mjs).
 *
 * One entry per critical verb the wave-91 user reports came down to. Each entry
 * carries the five fields the wave-91 spec asks for — `id`, `seed`, `selector`,
 * `enabledBeforeClick`, `error` — plus the small amount of knowledge the runner
 * needs to reach the surface and decide what "the verb advanced" means:
 *
 *   seedSpec        plain JSON handed to `seedCampaignInPage` (page-side; no closures).
 *                   Every seed carries `hegemon: true`: the smoke boots `?autostart=1`
 *                   once (no stage-unlock round) and the seed promotes that autostart
 *                   campaign to the crowned hegemon exactly as
 *                   AppDriver.dismissStartupModalsAndUnlockTheaters does to slot_1, then
 *                   loads it through the app's own Save → "Load Autosave" dialog.
 *   verifySeed      Node-side check that the autosave really carries the seed
 *   prepare(ctx)    navigate to the surface and wait for the CTA to mount
 *   run(ctx)        ONLY runs after the runner saw the CTA enabled; performs the
 *                   real pointer click and waits for the next-state marker.
 *                   Returns the marker snapshot. Throw when the marker never lands.
 *   expect: 'expected-disabled'   deliberately ineligible seed: the CTA must be
 *                   found, disabled, and say why — recorded as `expected-disabled`,
 *                   never as a pass and never as a failure.
 *
 * The runner (not the manifest) decides pass / fail through `classifyOutcome`,
 * so the guard can be exercised without a browser by `--guard-fixture`.
 */

import { openWorldTravel } from './world-travel.mjs';

export const SAVE_KEY = 'lex_atlantis_imperium_slots_v2';
export const HEIR_ID = 'heir_e2e_lyra';
const HEIR_NAME = 'Lyra Corvus';

/** A crowned hegemon's heir at the camp: the exact shape the Mädchen E2Es seed. */
const HEIR_SEED = {
  id: HEIR_ID,
  name: HEIR_NAME,
  gender: 'female',
  parentSpouseName: 'Livia Corvus',
  tutoringLevel: 4,
  ageCycles: 20,
  combatLevel: 2,
  stats: { might: 34, agility: 36, intellect: 30, charisma: 30, cunning: 30, resilience: 38 },
};

/** Male Unterkinds for the first-blood Ludi; the female first entry is the decoy the resolver must skip. */
const UNTERKIND_SEED = [
  { id: 'unterkind_e2e_female', name: 'Corrupted Daughter', ageCycles: 11, gender: 'female' },
  { id: 'unterkind_e2e_male_1', name: 'Corrupted Brother', ageCycles: 12, gender: 'male' },
  { id: 'unterkind_e2e_male_2', name: 'Second Branded Son', ageCycles: 13, gender: 'male' },
  { id: 'unterkind_e2e_male_3', name: 'Third Branded Son', ageCycles: 14, gender: 'male' },
  { id: 'unterkind_e2e_male_4', name: 'Fourth Branded Son', ageCycles: 15, gender: 'male' },
  { id: 'unterkind_e2e_male_5', name: 'Fifth Branded Son', ageCycles: 16, gender: 'male' },
  { id: 'unterkind_e2e_male_6', name: 'Sixth Branded Son', ageCycles: 17, gender: 'male' },
];

/** First Blood rung: four drills done, not yet Elite, no blood spilled yet. */
const FIRST_BLOOD_SEED = {
  hegemon: true,
  minDinarii: 1200,
  arenaDestabilisationNull: true,
  unterkind: UNTERKIND_SEED,
  heir: { ...HEIR_SEED, madchen: { enrolled: true, trainingCycles: 4, graduated: false } },
};

/** Elite Mädchen with one first blood and enough bloodlust for the first legal operation (sabotage, 45 DA / 15). */
const OPERATIONS_READY_SEED = {
  hegemon: true,
  minDinarii: 1200,
  arenaDestabilisationNull: true,
  heir: {
    ...HEIR_SEED,
    madchen: { enrolled: true, trainingCycles: 4, graduated: true, firstBloodCycle: 1, bloodlust: 30, heat: 0 },
  },
};

/** The deliberately ineligible twin: enrolled but not Elite, so every operation must stay gated. */
const OPERATIONS_INELIGIBLE_SEED = {
  hegemon: true,
  minDinarii: 1200,
  heir: { ...HEIR_SEED, madchen: { enrolled: true, trainingCycles: 2, graduated: false } },
};

/** Clean cycle: a ruler with no narrowed eye and no blood debt due, so the HUD button advances directly. */
const ADVANCE_CYCLE_SEED = { hegemon: true, calmRule: true };

/** The bare stage-unlock the other E2Es get from resetAndBoot('?autostart=1'): nothing but a crowned hegemon. */
const HEGEMON_FRESH_SEED = { hegemon: true };

/** Navigate to Polity (works from any theater); waits until the Polity sub-tabs are mounted. */
async function gotoPolity(driver) {
  await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
  await driver.waitFor(
    () =>
      Boolean(
        document.querySelector('[data-testid="polity-subtab-arena"]') ||
          document.querySelector('[data-testid="polity-subtab-lineage"]')
      ),
    7000,
    60,
    'Polity sub-tabs did not mount'
  );
}

/** Polity section tabs sit under a sticky header; an in-page click is what the Mädchen E2Es use. */
async function clickPolitySubtab(driver, subtab) {
  const clicked = await driver.cdp.evaluate((name) => {
    const b = document.querySelector(`[data-testid="polity-subtab-${name}"]`);
    if (!b) return 'missing';
    b.click();
    return 'clicked';
  }, subtab);
  if (clicked !== 'clicked') throw new Error(`Polity subtab "${subtab}" is missing`);
}

/** Wave 114 — the school panels are compact: the legacy ledgers live inside collapsed <details>. Open one before a verb clicks its CTA. */
async function openMadchenLedger(driver, ledgerTestId) {
  await driver.waitFor(
    () => {
      const d = document.querySelector(`[data-testid="${ledgerTestId}"]`);
      if (d && !d.open) d.open = true;
      return Boolean(d?.open);
    },
    9000,
    80,
    `the ${ledgerTestId} ledger never mounted`,
    []
  );
}

/** Shared first-blood next-state check: the show is in theatre, bills the named Mädchen, and its clock runs. */
async function firstBloodShowMarker(driver, name = HEIR_NAME) {
  await driver.waitForCombatArenaReady();
  await driver.waitFor(
    () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true',
    7000,
    60,
    'the first-blood bout opened a combat arena but the real-time theatre never started'
  );
  const bill = await driver.waitFor(
    (heirName) => {
      const t = document.querySelector('[data-testid="arena-stage-bill"]')?.textContent?.replace(/\s+/g, ' ').trim();
      return t && t.includes(heirName) ? t : null;
    },
    8000,
    100,
    `the first-blood stage bill never named ${name}`,
    [name]
  );
  const elapsed = await driver.waitFor(
    () => {
      const e = Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0);
      return e > 500 ? e : null;
    },
    9000,
    100,
    'the show clock never advanced past its intro'
  );
  const phase = await driver.cdp.evaluate(
    () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-combat-phase') || null
  );
  if (!/vs/i.test(bill)) throw new Error(`the first-blood stage bill did not read as a bout: ${bill.slice(0, 160)}`);
  return { bill: bill.slice(0, 220), elapsed, combatPhase: phase };
}

export const VERBS = [
  {
    id: 'madchen-first-blood-domus',
    goal: 'Domus → Lineage: the blood-rite CTA "To the sand · win First Blood" launches the named Mädchen\'s real-time first-blood bout',
    seed: 'hegemon autostart + heir Lyra Corvus enrolled as a Mädchen (4 drills, 0 bloods, not Elite), 1200 DA, male Unterkind roster, no arena destabilisation',
    seedSpec: FIRST_BLOOD_SEED,
    verifySeed: (c) => {
      const h = c.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      return Boolean(h?.madchen?.enrolled) && h.madchen.graduated === false && Number(c.dinarii) >= 1200;
    },
    selector: `[data-testid="madchen-blood-rite-enter-${HEIR_ID}"]`,
    enabledBeforeClick: true,
    marker: 'combat-arena-3d[data-arena-theatre="true"] + arena-stage-bill names "Lyra Corvus vs …" + data-arena-elapsed > 500',
    prepare: async ({ driver }) => {
      await gotoPolity(driver);
      await clickPolitySubtab(driver, 'lineage');
      await openMadchenLedger(driver, 'madchen-blood-rites');
      await driver.waitFor(
        (id) => {
          const b = document.querySelector(`[data-testid="madchen-blood-rite-enter-${id}"]`);
          const r = b?.getBoundingClientRect();
          return Boolean(b && r && r.width > 0 && r.height > 0);
        },
        9000,
        80,
        'the Domus blood-rite card never offered the "win First Blood" CTA',
        [HEIR_ID]
      );
    },
    run: async ({ driver }) => {
      await driver.clickSelector(`[data-testid="madchen-blood-rite-enter-${HEIR_ID}"]`);
      return await firstBloodShowMarker(driver);
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. Mädchen first blood — Arena → Ludi Unterkind card
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'madchen-first-blood-arena',
    goal: 'Arena → "Ludi Unterkind — the Mädchen\'s First Blood": the arena card launches the same real-time first-blood bout',
    seed: 'hegemon autostart + heir Lyra Corvus enrolled as a Mädchen (4 drills, 0 bloods, not Elite), 1200 DA, male Unterkind roster, no arena destabilisation',
    seedSpec: FIRST_BLOOD_SEED,
    verifySeed: (c) => {
      const h = c.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      return Boolean(h?.madchen?.enrolled) && h.madchen.graduated === false && Number(c.dinarii) >= 1200;
    },
    selector: '[data-testid="arena-bout-unterkind"]',
    enabledBeforeClick: true,
    marker: 'combat-arena-3d[data-arena-theatre="true"] + arena-stage-bill names "Lyra Corvus vs …" + data-arena-elapsed > 500',
    prepare: async ({ driver }) => {
      await gotoPolity(driver);
      await clickPolitySubtab(driver, 'arena');
      await driver.waitFor(
        () => {
          const b = document.querySelector('[data-testid="arena-bout-unterkind"]');
          const r = b?.getBoundingClientRect();
          return Boolean(b && r && r.width > 0 && r.height > 0);
        },
        9000,
        80,
        'the Arena Ludi Unterkind card ("first blood") never mounted'
      );
    },
    run: async ({ driver }) => {
      await driver.clickSelector('[data-testid="arena-bout-unterkind"]');
      return await firstBloodShowMarker(driver);
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. Mädchen Operations → first legal operation (the always-disabled CTA report)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'madchen-op-first',
    goal: 'Mädchen Operations: the first legal operation (Sabotage, 45 DA / 15 bloodlust) is enabled for an Elite Mädchen with first blood, and clicking it spends the coin and records the operation',
    seed: 'hegemon autostart + heir Lyra Corvus Elite Mädchen (graduated, firstBloodCycle 1, bloodlust 30, heat 0), 1200 DA → sabotage is legal',
    seedSpec: OPERATIONS_READY_SEED,
    verifySeed: (c) => {
      const h = c.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      return Boolean(h?.madchen?.graduated) && h.madchen.firstBloodCycle !== undefined && h.madchen.bloodlust === 30;
    },
    selector: `[data-testid="madchen-op-sabotage-${HEIR_ID}"]`,
    enabledBeforeClick: true,
    marker: 'madchen-op-notice is set + autosave: heir.madchen.operations length +1 and dinarii −45',
    prepare: async ({ driver }) => {
      await gotoPolity(driver);
      await clickPolitySubtab(driver, 'lineage');
      await openMadchenLedger(driver, 'madchen-op-ladder');
      await driver.waitFor(
        (id) => {
          const panel = document.querySelector('[data-testid="madchen-operations-panel"]');
          const b = document.querySelector(`[data-testid="madchen-op-sabotage-${id}"]`);
          const r = b?.getBoundingClientRect();
          return Boolean(panel && b && r && r.width > 0 && r.height > 0);
        },
        9000,
        80,
        'the Mädchen Operations panel did not mount with the Sabotage CTA',
        [HEIR_ID]
      );
    },
    run: async ({ driver }) => {
      const before = await readCampaign(driver);
      const heirBefore = before.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      const opsBefore = heirBefore?.madchen?.operations?.length ?? 0;
      await driver.clickSelector(`[data-testid="madchen-op-sabotage-${HEIR_ID}"]`);
      const notice = await driver.waitFor(
        () => {
          const t = document.querySelector('[data-testid="madchen-op-notice"]')?.textContent?.replace(/\s+/g, ' ').trim();
          return t && t.length > 0 ? t : null;
        },
        3000,
        60,
        'no operation notice appeared after the Sabotage click'
      );
      const after = await waitForCampaign(
        driver,
        (c) => (c.dynasty?.heirs?.find((x) => x.id === HEIR_ID)?.madchen?.operations?.length ?? 0) > opsBefore,
        6000,
        'the autosaved Mädchen operations ledger'
      );
      const heirAfter = after.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      const opsAfter = heirAfter?.madchen?.operations?.length ?? 0;
      const dinariiDelta = Number(after.dinarii) - Number(before.dinarii);
      if (opsAfter !== opsBefore + 1) throw new Error(`operations ledger did not advance by exactly one (${opsBefore} → ${opsAfter})`);
      if (dinariiDelta !== -45) throw new Error(`Sabotage did not spend 45 DA (dinarii changed by ${dinariiDelta})`);
      return {
        notice: notice.slice(0, 200),
        opsBefore,
        opsAfter,
        dinariiDelta,
        bloodlustAfter: heirAfter?.madchen?.bloodlust,
      };
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. Deliberately ineligible seed → expected-disabled (not a failure, not a pass)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'madchen-op-first-ineligible',
    goal: 'Mädchen Operations with a not-yet-Elite Mädchen: the CTA is found, disabled, and the refusal names the designed gate (reported as expected-disabled, never clicked)',
    seed: 'hegemon autostart + heir Lyra Corvus enrolled Mädchen with 2 drills / not graduated / no first blood (deliberately ineligible), 1200 DA',
    seedSpec: OPERATIONS_INELIGIBLE_SEED,
    verifySeed: (c) => {
      const h = c.dynasty?.heirs?.find((x) => x.id === HEIR_ID);
      return Boolean(h?.madchen?.enrolled) && h.madchen.graduated === false && h.madchen.trainingCycles === 2;
    },
    selector: `[data-testid="madchen-op-sabotage-${HEIR_ID}"]`,
    enabledBeforeClick: false,
    expect: 'expected-disabled',
    disabledReasonPattern: 'Elite|ascend|blood',
    marker: 'n/a — no click; the disabled CTA must carry its refusal text (aria-describedby / title)',
    prepare: async ({ driver }) => {
      await gotoPolity(driver);
      await clickPolitySubtab(driver, 'lineage');
      await openMadchenLedger(driver, 'madchen-op-ladder');
      await driver.waitFor(
        (id) => {
          const panel = document.querySelector('[data-testid="madchen-operations-panel"]');
          const b = document.querySelector(`[data-testid="madchen-op-sabotage-${id}"]`);
          const r = b?.getBoundingClientRect();
          return Boolean(panel && b && r && r.width > 0 && r.height > 0);
        },
        9000,
        80,
        'the Mädchen Operations panel did not mount for the ineligible (enrolled, not Elite) seed',
        [HEIR_ID]
      );
    },
    run: null,
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. Arena show → fatality trigger (world → Gladiator Arena Fight → real-time show)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'arena-fatality-show',
    goal: 'Arena show: the world\'s "Enter the Real-Time Show" runs to a verdict, the victory sheet\'s Slay thumb starts the fatality wind-up',
    seed: 'hegemon autostart, fresh campaign (seed = stage promotion only) — the house hero reaches a victory verdict in the gladiator grudge show',
    seedSpec: HEGEMON_FRESH_SEED,
    selector: '[data-testid="world3d-launch-ap-combat"]',
    enabledBeforeClick: true,
    marker: 'spectacle-verdict → verdict overlay → spectacle-verdict-slay → combat-arena-3d[data-arena-fatality="wind-up"]',
    prepare: async ({ driver }) => {
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.clickButton(/Gladiator Arena Fight/i);
      await driver.waitFor(
        () => {
          const b = document.querySelector('[data-testid="world3d-launch-ap-combat"]');
          const r = b?.getBoundingClientRect();
          return Boolean(b && r && r.width > 0 && r.height > 0);
        },
        6000,
        80,
        'the Gladiator Arena prompt never exposed "Enter the Real-Time Show"'
      );
      await sleep(700);
    },
    run: async ({ driver }) => {
      await driver.clickSelector('[data-testid="world3d-launch-ap-combat"]');
      await driver.waitForCombatArenaReady();
      await driver.waitFor(
        () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-theatre') === 'true',
        6000,
        80,
        'the auto theatre did not start for the gladiator show'
      );
      await driver.waitFor(
        () => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 500,
        12000,
        100,
        'the show clock never passed its intro'
      );
      if (
        (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed'))) === '1'
      ) {
        await driver.clickSelector('[data-testid="spectacle-speed"]');
      }
      const verdict = await driver.waitFor(
        () => {
          const v = document.querySelector('[data-testid="spectacle-verdict"]');
          return v ? v.textContent.replace(/\s+/g, ' ').trim().slice(0, 300) : null;
        },
        75000,
        250,
        'the gladiator show never produced a verdict'
      );
      await sleep(300);
      // Wave 99 — the verdict sheet opens by itself after every arena show and
      // the header chip is a toggle: click it only when the sheet is closed.
      const verdictAutoOpen = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict',
      );
      if (!verdictAutoOpen) await driver.clickSelector('[data-testid="arena-theatre-verdict-open"]');
      await driver.waitFor(
        () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-overlay') === 'verdict',
        3000,
        60,
        'the verdict sheet did not open from the theatre'
      );
      const phase = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-combat-phase') || null
      );
      await driver.waitFor(
        () => {
          const b = document.querySelector('[data-testid="spectacle-verdict-slay"]');
          const r = b?.getBoundingClientRect();
          return Boolean(b && !b.disabled && r && r.width > 0 && r.height > 0);
        },
        4000,
        60,
        `the opened verdict (${phase}) did not expose a visible, enabled Slay thumb`
      );
      await driver.clickSelector('[data-testid="spectacle-verdict-slay"]');
      const fatality = await driver.waitFor(
        () => {
          const f = document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-fatality');
          return f && f !== 'none' ? f : null;
        },
        5000,
        25,
        'the Slay thumb never started the fatality wind-up (data-arena-fatality stayed none)'
      );
      const style = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-fatality-style') || null
      );
      return { verdict: verdict.slice(0, 160), combatPhase: phase, fatality, style };
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. Advance Cycle — HUD "Advance Cycle →"
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'advance-cycle',
    goal: 'HUD "Advance Cycle →" turns the Imperial Cycle: the autosaved campaign.cycle increments by one',
    seed: 'hegemon autostart with a calm ruler (tyranny clamped low, no blood debts due) so the HUD button advances without a forewarned preflight',
    seedSpec: ADVANCE_CYCLE_SEED,
    verifySeed: (c) => Boolean(c) && Number(c.cycle) >= 1,
    selector: '[data-testid="hud-advance-cycle-btn"]',
    enabledBeforeClick: true,
    marker: 'autosave campaign.cycle === cycleBefore + 1',
    prepare: async ({ driver }) => {
      await driver.waitFor(
        () => {
          const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
          const r = b?.getBoundingClientRect();
          return Boolean(b && r && r.width > 0 && r.height > 0);
        },
        7000,
        80,
        'the HUD "Advance Cycle →" button is not on screen'
      );
    },
    run: async ({ driver }) => {
      const before = await readCampaign(driver);
      const cycleBefore = Number(before.cycle);
      await driver.clickSelector('[data-testid="hud-advance-cycle-btn"]');
      const after = await waitForCampaign(
        driver,
        (c) => Number(c.cycle) !== cycleBefore,
        12000,
        'the autosaved campaign cycle to change after "Advance Cycle →"'
      );
      const cycleAfter = Number(after.cycle);
      if (cycleAfter !== cycleBefore + 1) throw new Error(`Advance Cycle changed cycle ${cycleBefore} → ${cycleAfter}, expected +1`);
      return { cycleBefore, cycleAfter };
    },
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. Enter the Civic Quarter — world Travel → "Civic Quarter & Forum"
  // ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'enter-civic-quarter',
    goal: 'World Travel → "Civic Quarter & Forum": the walkable world switches its active landmark to the Civic Quarter/Forum and the civic role panel is present',
    seed: 'hegemon autostart, fresh campaign (seed = stage promotion only) — the Civic Quarter is walkable from hegemon',
    seedSpec: HEGEMON_FRESH_SEED,
    selector: '[data-testid="world3d-landmark-forum"]',
    enabledBeforeClick: true,
    marker: '[data-world-canvas][data-world-active-landmark="forum"] after the click (was "palace" before)',
    prepare: async ({ driver }) => {
      await driver.navigateToWorld3D();
      await openWorldTravel(driver);
      await driver.waitFor(
        () => {
          const b = document.querySelector('[data-testid="world3d-landmark-forum"]');
          const r = b?.getBoundingClientRect();
          return Boolean(b && r && r.width > 0 && r.height > 0);
        },
        5000,
        60,
        'the Travel disclosure did not list a visible "Civic Quarter & Forum" landmark'
      );
    },
    run: async ({ driver }) => {
      const before = await driver.cdp.evaluate(
        () => document.querySelector('[data-world-canvas]')?.getAttribute('data-world-active-landmark') || null
      );
      await driver.clickSelector('[data-testid="world3d-landmark-forum"]');
      const after = await driver.waitFor(
        () => {
          const lm = document.querySelector('[data-world-canvas]')?.getAttribute('data-world-active-landmark');
          return lm === 'forum' ? lm : null;
        },
        8000,
        80,
        `the world never switched its active landmark to "forum" (still ${before})`
      );
      const civicRolePanel = await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="civic-role-panel"]')));
      return { landmarkBefore: before, landmarkAfter: after, civicRolePanel };
    },
  }
];

/**
 * Page-side seeder handed to `driver.cdp.evaluate(seedCampaignInPage, seedSpec)`.
 * MUST stay self-contained (no references to module scope): it is serialized and
 * evaluated inside the page. Mutates the autosave record the app is about to load
 * through its own Save / Load Autosave dialog.
 */
export function seedCampaignInPage(spec) {
  const key = 'lex_atlantis_imperium_slots_v2';
  const raw = localStorage.getItem(key);
  if (!raw) throw new Error('verb-smoke seed: no autosave archive in this browser (did the boot autosave?)');
  const archive = JSON.parse(raw);
  const camp = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
  if (!camp) throw new Error('verb-smoke seed: archive.autosave.payload.campaign is missing');

  if (spec && spec.hegemon) {
    // Same promotion AppDriver.dismissStartupModalsAndUnlockTheaters writes into slot_1
    // before it loads it: finish vetting, crown the hegemon, open the theaters. The smoke
    // applies it straight to the autosave so the boot needs no separate unlock round.
    if (camp.vetting) {
      camp.vetting.duelWon = true;
      camp.vetting.completed = true;
      const inq = Array.isArray(camp.vetting.inquiries) ? camp.vetting.inquiries : [];
      camp.vetting.passedInquiryIds = inq.map((q) => q.id);
    }
    camp.unlockedOfficeIds = ['aspirans', 'civis', 'vetting_agent', 'legifer', 'consiliarius_ethicorum'];
    camp.currentOfficeId = 'consiliarius_ethicorum';
    camp.dominance = Math.max(52, camp.dominance || 52);
    camp.dinarii = Math.max(600, camp.dinarii || 600);
    if (camp.assignedMission && camp.assignedMission.status === 'offered') {
      camp.assignedMission.status = 'accepted';
    }
  }
  if (spec && spec.minDinarii != null) camp.dinarii = Math.max(Number(camp.dinarii) || 0, Number(spec.minDinarii));
  if (spec && spec.calmRule) {
    // No narrowed eye (tyranny < 25) and no blood debt due → the HUD button advances without preflight.
    camp.alignment = { ...(camp.alignment || {}), tyranny: Math.min(Number(camp.alignment && camp.alignment.tyranny) || 0, 5) };
    camp.atrocityDebts = [];
  }
  if (spec && spec.arenaDestabilisationNull) camp.arenaDestabilisation = null;
  if (spec && Array.isArray(spec.unterkind)) {
    camp.unterkind = spec.unterkind.map((u) => ({ brand: 'Unterkind', ...u }));
  }
  if (spec && spec.heir) {
    const h = spec.heir;
    const heir = {
      id: h.id,
      name: h.name,
      gender: h.gender || 'female',
      generation: 2,
      bornCycle: 0,
      parentSpouseName: h.parentSpouseName || 'Livia Corvus',
      inheritedTraitIds: [],
      potentialStats: {},
      doctrineFocus: 'Martial',
      isDesignatedHeir: false,
      tutoringLevel: h.tutoringLevel != null ? h.tutoringLevel : 4,
      affinity: 22,
      politicalStance: 'Iron Tyranny',
      autonomyMood: 'Devoted',
      willingToJoinMission: false,
      stats: h.stats || { might: 34, agility: 36, intellect: 30, charisma: 30, cunning: 30, resilience: 38 },
      ageCycles: h.ageCycles != null ? h.ageCycles : 20,
      combatLevel: h.combatLevel != null ? h.combatLevel : 2,
      madchen: h.madchen,
    };
    camp.dynasty = { ...(camp.dynasty || {}), spouseName: h.parentSpouseName || 'Livia Corvus', heirs: [heir] };
  }
  localStorage.setItem(key, JSON.stringify(archive));
  return {
    dinarii: camp.dinarii,
    cycle: camp.cycle,
    dominance: camp.dominance,
    currentOfficeId: camp.currentOfficeId,
    unlockedOfficeIds: camp.unlockedOfficeIds,
    heirs: (camp.dynasty && camp.dynasty.heirs ? camp.dynasty.heirs : []).map((x) => ({
      id: x.id,
      madchen: x.madchen || null,
    })),
  };
}

/** Node-side read of the autosave campaign. */
export async function readCampaign(driver) {
  return await driver.cdp.evaluate((key) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw)?.autosave?.payload?.campaign ?? null;
    } catch {
      return null;
    }
  }, SAVE_KEY);
}

/** Poll the autosave until `predicate(campaign)` holds (the app debounces the write by 700 ms). */
export async function waitForCampaign(driver, predicate, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await readCampaign(driver);
    if (last && predicate(last)) return last;
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`autosave never reflected ${label} within ${timeoutMs}ms`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Pure verdict for one verb. `obs` is what the runner observed:
 *   cta           { found, disabled, visible, text, reason } from `probeCTA`
 *   runtimeError  browser exception / console.error / WebGL error, or null
 *   markerError   why the next-state marker never landed, or null (only when clicked)
 * Returns { status: 'passed' | 'failed' | 'expected-disabled', error }.
 */
export function classifyOutcome(verb, obs) {
  const problems = [];
  if (obs.runtimeError) problems.push(obs.runtimeError);
  const cta = obs.cta;
  if (verb.expect === 'expected-disabled') {
    if (!cta || !cta.found) {
      problems.push(
        `missing CTA for the deliberately ineligible seed: no element matches ${verb.selector} (gated-by-design must still render its disabled control)`
      );
    } else {
      if (!cta.disabled) problems.push(`ineligible seed did not gate the CTA: ${verb.selector} is enabled`);
      if (!cta.reason) problems.push(`disabled CTA shows no refusal reason: ${verb.selector}`);
      else if (verb.disabledReasonPattern && !new RegExp(verb.disabledReasonPattern, 'i').test(cta.reason)) {
        problems.push(`refusal reason does not name the designed gate (${verb.disabledReasonPattern}): ${cta.reason}`);
      }
    }
    if (problems.length) return { status: 'failed', error: problems.join(' | ') };
    return { status: 'expected-disabled', error: null };
  }
  if (!cta || !cta.found) problems.push(`missing CTA: no element matches ${verb.selector}`);
  else if (cta.disabled) problems.push(`CTA disabled for an eligible seed: ${verb.selector}${cta.reason ? ` — ${cta.reason}` : ''}`);
  else if (obs.markerError) problems.push(obs.markerError);
  if (problems.length) return { status: 'failed', error: problems.join(' | ') };
  return { status: 'passed', error: null };
}

/** Exit code from the result entries: any failure is 1; expected-disabled and passes never fail the run. */
export function exitCodeFor(entries) {
  return entries.some((e) => e.status === 'failed' || e.status === 'error') ? 1 : 0;
}

/**
 * Synthetic guard proof (`--guard-fixture`): feeds the same `classifyOutcome` an
 * exception, a disabled CTA for an eligible seed, a missing CTA, a dead marker, a
 * console.error, a WebGL loss, an enabled "ineligible" CTA and the honest
 * expected-disabled / passed cases. No browser involved.
 */
export function guardFixtureCases() {
  const base = VERBS.find((v) => v.id === 'madchen-op-first');
  const gated = VERBS.find((v) => v.id === 'madchen-op-first-ineligible');
  const enabledCta = { found: true, disabled: false, visible: true, text: 'Sabotage', reason: '' };
  const cases = [
    {
      label: 'browser exception during an eligible verb → failed naming the exception',
      verb: base,
      obs: { cta: enabledCta, runtimeError: 'browser exception: TypeError: Cannot read properties of undefined (reading \'id\')', markerError: null },
      expect: { status: 'failed', includes: ['browser exception', 'TypeError'] },
    },
    {
      label: 'eligible CTA disabled (the always-disabled report) → failed',
      verb: base,
      obs: { cta: { found: true, disabled: true, visible: true, text: 'Sabotage · 45 DA · 15 bloodlust', reason: 'She must ascend to Mädchen · Elite' }, runtimeError: null, markerError: null },
      expect: { status: 'failed', includes: ['disabled for an eligible seed', 'ascend'] },
    },
    {
      label: 'missing CTA for an eligible seed → failed',
      verb: base,
      obs: { cta: { found: false }, runtimeError: null, markerError: null },
      expect: { status: 'failed', includes: ['missing CTA'] },
    },
    {
      label: 'post-click console.error → failed',
      verb: base,
      obs: { cta: enabledCta, runtimeError: 'console.error: GL ERROR :GL_INVALID_OPERATION', markerError: null },
      expect: { status: 'failed', includes: ['console.error'] },
    },
    {
      label: 'WebGL context error → failed',
      verb: base,
      obs: { cta: enabledCta, runtimeError: 'webgl: canvas[0]: WebGL context lost', markerError: null },
      expect: { status: 'failed', includes: ['webgl'] },
    },
    {
      label: 'click did not advance the next-state marker → failed',
      verb: base,
      obs: { cta: enabledCta, runtimeError: null, markerError: 'no operation notice appeared after the Sabotage click' },
      expect: { status: 'failed', includes: ['no operation notice'] },
    },
    {
      label: 'healthy eligible verb → passed',
      verb: base,
      obs: { cta: enabledCta, runtimeError: null, markerError: null },
      expect: { status: 'passed', includes: [] },
    },
    {
      label: 'gated-by-design ineligible seed with refusal text → expected-disabled, not a failure',
      verb: gated,
      obs: { cta: { found: true, disabled: true, visible: true, text: 'Sabotage · 45 DA · 15 bloodlust', reason: 'She must ascend to Mädchen · Elite — four drills and all four bloods — before she works in the dark.' }, runtimeError: null, markerError: null },
      expect: { status: 'expected-disabled', includes: [] },
    },
    {
      label: 'ineligible seed whose CTA is enabled → failed (the gate leaked)',
      verb: gated,
      obs: { cta: enabledCta, runtimeError: null, markerError: null },
      expect: { status: 'failed', includes: ['did not gate the CTA'] },
    },
    {
      label: 'ineligible seed with the button hidden → failed (hiding the control is not expected-disabled)',
      verb: gated,
      obs: { cta: { found: false }, runtimeError: null, markerError: null },
      expect: { status: 'failed', includes: ['missing CTA'] },
    },
    {
      label: 'ineligible seed with no refusal text → failed (a disabled control must say why)',
      verb: gated,
      obs: { cta: { found: true, disabled: true, visible: true, text: 'Sabotage', reason: '' }, runtimeError: null, markerError: null },
      expect: { status: 'failed', includes: ['no refusal reason'] },
    },
  ];
  return cases;
}
