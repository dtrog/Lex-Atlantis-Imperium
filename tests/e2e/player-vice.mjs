#!/usr/bin/env node
/**
 * Focused E2E proof for Wave 22 / W2-KINDS-01 — the sovereign's own habit.
 *
 * A Hegemon campaign is seeded through the real autosave (dealers closed,
 * Aether stores 100, clean habit) and resumed with Quick Resume. The run proves:
 *   - the Vice tab shows "Your habit 0/100" with no withdrawal line or Treat button;
 *   - "Take Soma" opens the irreversible rite with the engine's exact preview
 *     (Your dependence +8, Substance stock −1, Ethical standing −2), then the
 *     habit is 8/100 and no Domus theatre is staged for a private dose;
 *   - one real Advance Cycle with no dealer pushes withdrawal to 3/100 and the
 *     read-out shows the Aether Grid cost for the coming cycle (habit 8 → 1);
 *   - "Treat Your Own Addiction (150 DA)" clears the habit and withdrawal and
 *     costs exactly 150 DA; the archive carries both states.
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/player-vice.mjs
 *   PLAYER_VICE_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/player-vice.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const VICE_SHOT = path.join(OUT_DIR, 'player-vice-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';

const driver = await AppDriver.start({
  build: process.env.PLAYER_VICE_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

const readVice = () =>
  driver.cdp.evaluate(() => {
    const visible = (el) => Boolean(el && el.offsetParent !== null);
    const text = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
    const take = document.querySelector('[data-testid="vice-player-take-soma"]');
    const treat = document.querySelector('[data-testid="vice-player-treat"]');
    const body = (document.body.textContent || '').replace(/\s+/g, ' ');
    return {
      habit: text('[data-testid="vice-player-habit"]'),
      withdrawal: text('[data-testid="vice-player-withdrawal"]') || null,
      treatVisible: visible(treat),
      treatDisabled: treat ? Boolean(treat.disabled) : null,
      takeSomaVisible: visible(take),
      takeSomaDisabled: take ? Boolean(take.disabled) : null,
      saysTaken: body.includes('You take the Soma'),
      saysTreated: body.includes('The physician begins your treatment'),
    };
  });

const readArchive = () =>
  driver.cdp.evaluate((key) => {
    try {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const campaign = archive?.autosave?.payload?.campaign;
      if (!campaign) return null;
      const vice = campaign.viceState || {};
      return {
        cycle: campaign.cycle,
        dinarii: campaign.dinarii,
        energy: campaign.energyStockpile,
        somaStock: vice.substances?.soma?.stock,
        habit: vice.playerAddiction,
        withdrawal: vice.playerWithdrawal,
        dealers: vice.dealers,
        comfortDistrict: vice.comfortDistrict,
      };
    } catch {
      return null;
    }
  }, SAVE_STORAGE_KEY);

/**
 * Settle the overlays an Advance Cycle can stack. The digest (Seal the
 * Ledger), an Imperial Briefing auto-opened by the new mission (Accept the
 * Assignment → Return to the Imperium) and a Chancery preflight (Cross the
 * Cycle) can appear in different orders. Always clear the topmost control
 * first, then look again.
 */
async function settleCycleOverlays() {
  for (let round = 0; round < 8; round += 1) {
    const state = await driver.cdp.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const has = (re) => buttons.some((b) => re.test((b.textContent || '').trim()) && b.getBoundingClientRect().width > 0);
      return {
        preflight: has(/^Cross the Cycle$/i),
        accept: has(/^Accept the Assignment$/i),
        ret: has(/^Return to the Imperium$/i),
        seal: has(/^Seal the Ledger$/i),
      };
    });
    if (state.accept) {
      await driver.clickButton(/^Accept the Assignment$/i);
      await driver.waitFor(
        () => Array.from(document.querySelectorAll('button')).some((b) => /^Return to the Imperium$/i.test((b.textContent || '').trim())),
        4000,
        50,
        'the accepted briefing did not offer "Return to the Imperium"'
      );
      await driver.clickButton(/^Return to the Imperium$/i);
      await sleep(250);
      continue;
    }
    if (state.ret) {
      await driver.clickButton(/^Return to the Imperium$/i);
      await sleep(250);
      continue;
    }
    if (state.preflight) {
      await driver.clickButton(/^Cross the Cycle$/i);
      await sleep(300);
      continue;
    }
    if (state.seal) {
      await driver.clickButton(/^Seal the Ledger$/i);
      await sleep(300);
      continue;
    }
    return;
  }
  throw new Error('the cycle overlays did not settle');
}

try {
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(
    () => {
      try {
        return Boolean(JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null')?.autosave?.payload?.campaign);
      } catch {
        return false;
      }
    },
    10000,
    100,
    'the autosave did not appear before the vice reseed'
  );

  // Seed a calm, clean economy through the real autosave: dealers closed, no
  // comfort district, habit 0, Aether stores 100. Then relaunch and Quick Resume.
  const archiveRaw = await driver.cdp.evaluate((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(archiveRaw, 'an autosave archive should exist before the vice reseed');
  const archive = JSON.parse(archiveRaw);
  const seedCamp = archive?.autosave?.payload?.campaign;
  assert.ok(seedCamp, 'the autosave should carry a campaign payload');
  seedCamp.viceState = {
    ...(seedCamp.viceState || {}),
    dealers: 0,
    comfortDistrict: false,
    playerAddiction: 0,
    playerWithdrawal: 0,
    lastStepCycle: 0,
  };
  seedCamp.imperatorWickedness = 0;
  seedCamp.energyStockpile = 100;
  const seededRaw = JSON.stringify(archive);
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.cdp.evaluate((key, raw) => localStorage.setItem(key, raw), SAVE_STORAGE_KEY, seededRaw);
  await driver.reload();
  await sleep(500);
  await driver.waitFor(
    () => Array.from(document.querySelectorAll('button')).some((button) => /^Quick Resume$/i.test((button.textContent || '').trim())),
    8000,
    60,
    'no Quick Resume button after the vice relaunch'
  );
  await driver.clickButton(/^Quick Resume$/i);
  await sleep(1800);
  await driver.waitFor(
    () => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')),
    10000,
    60,
    'the campaign navigation did not resume after Quick Resume'
  );
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]'))))) {
    await driver.clickNavTab(/^Polity$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
    10000,
    60,
    'the Polity tabs did not return after Quick Resume'
  );
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    8000,
    50,
    'the Domus household hub did not mount on the lineage tab'
  );
  await driver.clickSelector('[data-testid="household-hub-tab-vice"]');
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="vice-player-habit"]');
      return Boolean(el && el.offsetParent !== null && (el.textContent || '').includes('Your habit 0/100'));
    },
    6000,
    50,
    'the Vice tab did not show the clean sovereign habit read-out'
  );

  // 1) A clean sovereign: habit 0, no withdrawal line, no Treat button.
  const initial = await readVice();
  assert.equal(initial.habit, 'Your habit 0/100');
  assert.equal(initial.withdrawal, null, 'a clean sovereign has no withdrawal line');
  assert.equal(initial.treatVisible, false, 'Treat should only appear when there is a habit');
  assert.equal(initial.takeSomaVisible, true, 'Take Soma should be available with stock');
  assert.equal(initial.takeSomaDisabled, false, 'Take Soma should be enabled at 600 DA');
  const seeded = await readArchive();
  assert.ok(seeded, 'the seeded campaign should be in the autosave');
  assert.equal(seeded.dealers, 0, 'the seed should close the dealers');
  assert.equal(seeded.energy, 100, 'the seed should have 100 Aether stores');
  const beforeDinarii = seeded.dinarii;

  // 2) Take Soma: the rite previews the engine's exact numbers and the habit is
  //    written; a private dose does not stage a Domus chamber.
  await driver.clickSelector('[data-testid="vice-player-take-soma"]');
  await driver.waitFor(
    () => Boolean(document.querySelector('[role="dialog"][aria-labelledby="rite-title"]')),
    5000,
    50,
    'Take Soma did not open the Rite of Consequence preview'
  );
  await driver.waitFor(
    () =>
      Array.from(document.querySelectorAll('[role="dialog"][aria-labelledby="rite-title"] button')).some(
        (b) => /^Take the dose$/i.test((b.textContent || '').trim()) && !b.disabled
      ),
    5000,
    50,
    'the "Take the dose" button never became ready'
  );
  const preview = await driver.cdp.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
    const buttons = Array.from(dialog?.querySelectorAll('button') || []);
    return {
      title: (dialog?.querySelector('#rite-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
      lines: Array.from(dialog?.querySelectorAll('#rite-consequence li') || []).map((li) =>
        (li.textContent || '').replace(/\s+/g, ' ').replace(/^·\s*/, '').trim()
      ),
      confirmReady: buttons.some((b) => /^Take the dose$/i.test((b.textContent || '').trim()) && !b.disabled),
    };
  });
  assert.equal(preview.title, 'Take Soma', 'the preview should name the sovereign dose');
  assert.ok(preview.lines.includes('Your dependence +8'), `the preview should show dependence +8: ${preview.lines.join(' | ')}`);
  assert.ok(preview.lines.includes('Substance stock −1'), `the preview should spend one Soma: ${preview.lines.join(' | ')}`);
  assert.ok(preview.lines.includes('Ethical standing −2'), `the preview should show the ethical cost: ${preview.lines.join(' | ')}`);
  assert.equal(preview.confirmReady, true, 'the "Take the dose" button never became ready');
  await driver.clickButton(/^Take the dose$/i, '[role="dialog"]');
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="vice-player-habit"]');
      return Boolean(el && (el.textContent || '').includes('Your habit 8/100') && !document.querySelector('[data-testid="domus-cinematic"]'));
    },
    6000,
    50,
    'taking Soma did not raise the habit to 8/100'
  );
  const afterTake = await readVice();
  assert.equal(afterTake.habit, 'Your habit 8/100');
  assert.equal(afterTake.withdrawal, null, 'a dose resets withdrawal to zero');
  assert.equal(afterTake.treatVisible, true, 'Treat should appear once there is a habit');
  assert.equal(afterTake.saysTaken, true, 'the engine message for taking Soma should be shown');
  assert.equal(
    await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="domus-cinematic"]'))),
    false,
    'a sovereign taking their own dose must not stage a household chamber'
  );
  await driver.waitFor(
    (key) => {
      try {
        const v = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.viceState;
        return v?.playerAddiction === 8 && v?.playerWithdrawal === 0;
      } catch {
        return false;
      }
    },
    8000,
    100,
    'the autosave never recorded the sovereign habit',
    [SAVE_STORAGE_KEY]
  );

  // 3) One real Advance Cycle with dealers closed: withdrawal 3/100 and the
  //    Grid cost (max(1, round(8/20)) = 1) is shown for the coming cycle.
  await driver.clickSelector('[data-testid="polity-advance-cycle-btn"]');
  await driver.waitFor(
    () =>
      Array.from(document.querySelectorAll('button')).some((b) =>
        /^(Seal the Ledger|Cross the Cycle|Accept the Assignment)$/i.test((b.textContent || '').trim())
      ),
    6000,
    40,
    'Advance Cycle did not surface the cycle ledger digest or a briefing'
  );
  await settleCycleOverlays();
  await driver.waitFor(
    () =>
      !Array.from(document.querySelectorAll('button')).some((b) =>
        /^(Seal the Ledger|Cross the Cycle|Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim())
      ),
    5000,
    50,
    'a cycle overlay was still open after settling'
  );
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="vice-player-withdrawal"]');
      return Boolean(el && (el.textContent || '').includes('withdrawal 3/100'));
    },
    8000,
    50,
    'one unsupplied cycle did not show withdrawal 3/100'
  );
  const afterCycle = await readVice();
  assert.equal(afterCycle.habit, 'Your habit 8/100', 'withdrawal alone should not change the habit');
  assert.ok(
    afterCycle.withdrawal?.includes('withdrawal 3/100'),
    `the withdrawal read-out should be visible: ${afterCycle.withdrawal}`
  );
  assert.ok(
    afterCycle.withdrawal?.includes('Aether grid −1 energy this cycle'),
    `the read-out should show the Grid cost: ${afterCycle.withdrawal}`
  );
  await driver.waitFor(
    (key) => {
      try {
        const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        return camp?.viceState?.playerWithdrawal === 3 && camp?.viceState?.playerAddiction === 8;
      } catch {
        return false;
      }
    },
    8000,
    100,
    'the autosave never recorded withdrawal 3/100 after the cycle',
    [SAVE_STORAGE_KEY]
  );
  const beforeTreat = await readArchive();
  assert.ok(beforeTreat, 'the campaign should be saved before treatment');
  assert.equal(beforeTreat.cycle, 2, 'the sealed cycle should be cycle 2');
  assert.equal(beforeTreat.withdrawal, 3);
  assert.equal(beforeTreat.habit, 8);

  // Capture while the withdrawal line and Treat button are both visible.
  await driver.cdp.evaluate(() =>
    document.querySelector('[data-testid="vice-player-habit"]')?.scrollIntoView({ block: 'center' })
  );
  await sleep(400);
  await writeFile(VICE_SHOT, await driver.cdp.captureScreenshot());

  // 4) Treat: 150 DA, habit and withdrawal cleared.
  await driver.clickSelector('[data-testid="vice-player-treat"]');
  await driver.waitFor(
    () => {
      const el = document.querySelector('[data-testid="vice-player-habit"]');
      return Boolean(el && (el.textContent || '').includes('Your habit 0/100') && !document.querySelector('[data-testid="vice-player-withdrawal"]'));
    },
    6000,
    50,
    'Treat Your Own Addiction did not clear the habit and withdrawal'
  );
  const afterTreat = await readVice();
  assert.equal(afterTreat.habit, 'Your habit 0/100');
  assert.equal(afterTreat.withdrawal, null, 'treatment clears the withdrawal line');
  assert.equal(afterTreat.treatVisible, false, 'Treat disappears once the habit is clear');
  assert.equal(afterTreat.saysTreated, true, 'the physician message should be shown');
  await driver.waitFor(
    (key, expectedDinarii) => {
      try {
        const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        return camp?.viceState?.playerAddiction === 0 && camp?.viceState?.playerWithdrawal === 0 && camp?.dinarii === expectedDinarii;
      } catch {
        return false;
      }
    },
    8000,
    100,
    'the autosave never recorded the cleared habit and the 150 DA fee',
    [SAVE_STORAGE_KEY, beforeTreat.dinarii - 150]
  );
  const treated = await readArchive();
  assert.ok(treated, 'the campaign should be saved after treatment');
  assert.equal(treated.dinarii, beforeTreat.dinarii - 150, 'treatment should cost exactly 150 DA');
  assert.equal(treated.somaStock, beforeTreat.somaStock, 'treatment should not change Soma stock');
  assert.equal(treated.cycle, 2, 'treatment should not move the cycle');
  assert.ok(treated.withdrawal === 0 && treated.habit === 0, 'the archive should carry a clear habit and withdrawal');

  await driver.clearErrorsAndAssertClean();
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-view"]')?.scrollIntoView({ block: 'start' }));
  const result = {
    ok: true,
    initial: { habit: initial.habit, withdrawal: initial.withdrawal, treatVisible: initial.treatVisible },
    preview: { title: preview.title, lines: preview.lines },
    afterTake: { habit: afterTake.habit, withdrawal: afterTake.withdrawal, treatVisible: afterTake.treatVisible },
    afterCycle: { habit: afterCycle.habit, withdrawal: afterCycle.withdrawal },
    beforeTreat: { cycle: beforeTreat.cycle, dinarii: beforeTreat.dinarii, energy: beforeTreat.energy, habit: beforeTreat.habit, withdrawal: beforeTreat.withdrawal },
    treated: { dinarii: treated.dinarii, somaStock: treated.somaStock, habit: treated.habit, withdrawal: treated.withdrawal },
    shot: VICE_SHOT,
    dinariiBeforeTreat: beforeTreat.dinarii,
    dinariiBeforeTake: beforeDinarii,
  };
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  try {
    await driver.cdp.evaluate(() => document.querySelector('[data-testid="vice-player-habit"]')?.scrollIntoView({ block: 'center' }));
    await writeFile(path.join(OUT_DIR, 'player-vice-failure-live.png'), await driver.cdp.captureScreenshot());
  } catch {}
  throw error;
} finally {
  await driver.close();
}
