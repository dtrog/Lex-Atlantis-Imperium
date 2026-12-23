#!/usr/bin/env node
/**
 * Wave 12 — the four Domus ceremonies as 3D theatre.
 *
 * One seeded household exercises every handler that stages a ceremony:
 *   1. an approved Legifer investiture (Polity → Offices → Legifer application);
 *   2. dosing a slave through the Household Hub's Vice & Labs confirm rite;
 *   3. adultery from the spouse panel (the first living slave);
 *   4. disciplining the spouse (the spouse-panel Discipline button);
 *   5. disciplining a slave (the slave card's Work Harder button).
 *
 * Each first opens the stakes-first Rite of Consequence with the exact numbers
 * the engine will apply, then opens the shared `DomusCeremony3D` overlay after
 * the seal, moves through three 2.4 s beats, locks Leave until the third beat
 * ends, and persists the real engine result to the autosave. Screenshots are
 * written for all four kinds plus the wager prompt.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOTS = {
  office: path.join(OUT_DIR, 'domus-office-live.png'),
  dose: path.join(OUT_DIR, 'domus-dose-live.png'),
  adultery: path.join(OUT_DIR, 'domus-adultery-live.png'),
  discipline: path.join(OUT_DIR, 'domus-discipline-live.png'),
  wager: path.join(OUT_DIR, 'domus-wager-live.png'),
};
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';

const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

async function readArchiveCampaign() {
  return await driver.cdp.evaluate((key) => {
    try {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      return archive?.autosave?.payload?.campaign || null;
    } catch {
      return null;
    }
  }, SAVE_STORAGE_KEY);
}

/** The chamber's second Three.js scene can make one CDP evaluate exceed 15 s. */
async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      return await driver.cdp.evaluate(fnOrExpr, ...args);
    } catch (err) {
      lastErr = err;
      await sleep(250);
    }
  }
  throw lastErr;
}

async function waitForCondition(fnOrExpr, timeoutMs, pollMs, message, args = []) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const value = await evaluateRetry(fnOrExpr, ...args);
      if (value) return value;
    } catch (err) {
      lastErr = err;
    }
    await sleep(pollMs);
  }
  throw new Error(`${message} (after ${timeoutMs}ms)${lastErr ? ` [lastErr: ${lastErr.message}]` : ''}`);
}

async function clickButtonByText(source, flags = 'i', rootSelector = 'body') {
  const clicked = await evaluateRetry(
    (src, fl, selector) => {
      const re = new RegExp(src, fl);
      const root = document.querySelector(selector) || document.body;
      const button = Array.from(root.querySelectorAll('button')).find(
        (candidate) =>
          !candidate.disabled &&
          candidate.getClientRects().length > 0 &&
          re.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
      );
      if (!button) return false;
      button.click();
      return true;
    },
    source,
    flags,
    rootSelector,
  );
  assert.ok(clicked, `No enabled button matching /${source}/${flags} under ${rootSelector}`);
}

async function readChamber() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="domus-cinematic"]');
    if (!root) return { mounted: false };
    const text = (testid) =>
      (document.querySelector(`[data-testid="${testid}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
    const close = document.querySelector('[data-testid="domus-ceremony-close"]');
    const wrap = document.querySelector('[data-testid="domus-ceremony-canvas-wrap"]');
    const ledger = Array.from(document.querySelectorAll('[data-testid="domus-ceremony-ledger"] [data-testid="domus-ledger-value"]')).map(
      (node) => (node.textContent || '').trim(),
    );
    return {
      mounted: true,
      kind: root.getAttribute('data-kind'),
      phase: root.getAttribute('data-phase'),
      title: (document.querySelector('#domus-cinematic-title')?.textContent || '').replace(/\s+/g, ' ').trim(),
      phaseLabel: text('domus-phase-label'),
      phaseLine: text('domus-phase-line'),
      primary: text('domus-ceremony-primary'),
      secondary: text('domus-ceremony-secondary'),
      subtitle: text('domus-ceremony-subtitle'),
      ledger,
      ledgerText: text('domus-ceremony-ledger'),
      closeDisabled: close ? close.disabled : null,
      closeLabel: close ? (close.textContent || '').trim() : '',
      canvas: Boolean(wrap?.querySelector('canvas')),
      inkLines: Number(wrap?.getAttribute('data-ink-stage-lines') || 0),
      outcomeStaging: wrap?.getAttribute('data-outcome-staging') || null,
      witness: wrap?.getAttribute('data-witness') || null,
    };
  });
}

/** The stakes-first prompt that must be confirmed before any chamber opens. */
async function waitRitePrompt() {
  return await waitForCondition(
    () => {
      const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
      if (!dialog) return null;
      return {
        title: (dialog.querySelector('#rite-title')?.textContent || '').trim(),
        text: (dialog.textContent || '').replace(/\s+/g, ' ').trim(),
      };
    },
    6000,
    50,
    'The Rite of Consequence did not open'
  );
}

/** Wait for the two-step prompt to arm, then seal the named consequence. */
async function sealRite(label) {
  const pattern = `^${label}$`;
  const armed = await waitForCondition(
    (src) => {
      const dialog = document.querySelector('[role="dialog"][aria-labelledby="rite-title"]');
      if (!dialog) return false;
      const re = new RegExp(src, 'i');
      return Array.from(dialog.querySelectorAll('button')).some(
        (button) => !button.disabled && re.test((button.textContent || '').trim())
      );
    },
    4000,
    50,
    `The rite confirm button "${label}" never armed`,
    [pattern]
  );
  assert.ok(armed, `The rite confirm button "${label}" never armed`);
  await clickButtonByText(pattern);
  await waitForCondition(
    () => !document.querySelector('[role="dialog"][aria-labelledby="rite-title"]'),
    4000,
    50,
    'The rite prompt did not close after its seal'
  );
}

async function waitChamberOpen(kind) {
  await waitForCondition(
    (wanted) => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-kind') === wanted,
    8000,
    60,
    `The ${kind} ceremony did not open`,
    [kind],
  );
}

async function waitChamberGone(label) {
  await waitForCondition(
    () => !document.querySelector('[data-testid="domus-cinematic"]'),
    8000,
    50,
    `${label}: the chamber did not close`,
  );
  await sleep(550);
}

/**
 * Let one chamber play through, capture its final beat, then leave through the
 * real Close button. `onThird` runs while phase III is on screen (before close
 * unlocks at 6.6 s) so the test can screenshot that beat.
 */
async function playChamber(kind, label, onThird = null) {
  await waitChamberOpen(kind);
  const opening = await readChamber();
  assert.equal(opening.kind, kind);
  assert.equal(opening.phase, 'one', `${label}: begins at beat I`);
  assert.equal(opening.closeDisabled, true, `${label}: Leave is locked until the rite ends`);
  assert.equal(opening.canvas, true, `${label}: a live 3D canvas is mounted`);
  if (!driver.swiftshader) {
    assert.ok(opening.inkLines > 0, `${label}: the Ink Stage Kit drew contours on the hardware path`);
  }
  assert.ok(opening.phaseLabel.length > 0, `${label}: beat label is visible`);

  await waitForCondition(
    (wanted) => document.querySelector('[data-testid="domus-cinematic"]')?.getAttribute('data-phase') === wanted,
    9000,
    50,
    `${label}: the chamber never reached beat III`,
    ['three'],
  );
  await sleep(450);
  const third = await readChamber();
  assert.equal(third.phase, 'three');
  if (onThird) await onThird(third);

  await waitForCondition(
    () => {
      const close = document.querySelector('[data-testid="domus-ceremony-close"]');
      return Boolean(close && !close.disabled);
    },
    5000,
    60,
    `${label}: Leave never unlocked at the end of the rite`,
  );
  await clickButtonByText('Close the Chamber');
  await waitChamberGone(label);
  return { opening, third };
}

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  // ---------------------------------------------------------------- seed through Save & Load
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    40,
    'Save dialog did not open for the ceremonies seed',
  );
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('[aria-labelledby="save-load-modal-title"] button')).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    40,
    'Save dialog did not offer Load Autosave',
  );
  const seeded = await evaluateRetry((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    const stats = { might: 34, agility: 42, intellect: 50, charisma: 50, cunning: 31, resilience: 36 };
    camp.vetting.duelWon = true;
    camp.vetting.completed = true;
    camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((inquiry) => inquiry.id);
    camp.unlockedOfficeIds = ['aspirans', 'civis'];
    camp.currentOfficeId = 'civis';
    // Cycle 2 is the seed where the affair is discovered (roll 0.4144 < 0.5);
    // the archive is advanced to cycle 3 before the discipline step for the backfire.
    camp.cycle = 2;
    camp.dominance = 60;
    camp.dinarii = 3000;
    camp.energyStockpile = 400;
    camp.amsTreasury = 500;
    camp.ethicalScore = 0;
    camp.alignment = { ...(camp.alignment || {}), ethicalDebt: 0 };
    camp.characterStats = { ...(camp.characterStats || {}), ...stats };
    camp.stats = { ...(camp.stats || {}), lawsDrafted: 1, schemesExecuted: 1 };
    camp.dynasty = {
      ...camp.dynasty,
      spouseName: 'Livia Corvus',
      spouseAgentId: null,
      heirs: [
        ...(camp.dynasty.heirs || []).filter((heir) => heir.id !== 'heir_e2e_caius'),
        {
          id: 'heir_e2e_caius',
          name: 'Caius Corvus',
          gender: 'male',
          stats: { ...stats },
          generation: 2,
          bornCycle: 0,
          ageCycles: 5,
          parentSpouseName: 'Livia Corvus',
          inheritedTraitIds: [],
          potentialStats: {},
          doctrineFocus: 'Martial',
          isDesignatedHeir: true,
          tutoringLevel: 0,
          affinity: 22,
          politicalStance: 'Iron Tyranny',
          autonomyMood: 'Devoted',
          willingToJoinMission: false,
        },
      ],
    };
    camp.spouseState = {
      mood: 'content',
      grievance: 0,
      demand: null,
      abuseHousehold: false,
      substanceAbuse: false,
      committedToAsylum: false,
      runaway: false,
      lastStepCycle: 0,
      childrenHappy: 50,
      abuseToleratedCycles: 0,
      disciplineBackfires: 0,
    };
    camp.slaves = [
      ...(camp.slaves || []).filter((slave) => slave.id !== 'slave_e2e_aelia'),
      {
        id: 'slave_e2e_aelia',
        name: 'Aelia the Bound',
        gender: 'female',
        origin: 'E2E Carthage',
        capturedCycle: 1,
        stats: { ...stats },
        working: false,
        health: 84,
        workRate: 50,
        rations: 'full',
      },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    return 'ok';
  }, SAVE_STORAGE_KEY);
  assert.equal(seeded, 'ok', `The autosave seed must succeed (got ${seeded})`);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  await waitForCondition(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    40,
    'Save dialog did not close after loading the ceremonies seed',
  );
  await sleep(900);

  // ---------------------------------------------------------------- 1. Legifer investiture
  await driver.clickNavTab(/^Polity$/i);
  await sleep(350);
  await driver.clickSelector('[data-testid="polity-subtab-offices"]');
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => /RANK\s+3/i.test(b.textContent || '') && /Legifer/.test(b.textContent || ''),
      ),
    6000,
    50,
    'The offices panel did not list the Legifer card',
  );
  const picked = await evaluateRetry(() => {
    const button = Array.from(document.querySelectorAll('button')).find(
      (b) => /RANK\s+3/i.test(b.textContent || '') && /Legifer/.test(b.textContent || ''),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(picked, true, 'Legifer office card could not be selected');
  await waitForCondition(
    () => Boolean(document.querySelector('textarea')),
    5000,
    50,
    'The Legifer application form did not mount',
  );
  const wrote = await evaluateRetry(() => {
    const textarea = document.querySelector('textarea');
    if (!textarea) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(textarea, 'I swear to bind the statutes of Atlantis to one lawful measure and to hear the plebs through the Lex.');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  });
  assert.equal(wrote, true, 'The doctrinal thesis could not be typed');
  await sleep(150);
  await clickButtonByText('Submit Application for Legifer');
  const office = await playChamber('office', 'Legifer investiture', async (third) => {
    assert.equal(third.title, 'THE INVESTITURE');
    assert.equal(third.primary, 'Legifer');
    assert.equal(third.secondary, 'Valerius Corvus');
    assert.ok(third.ledger.includes('−110 DA'), `the fee is on the ledger: ${third.ledger.join(' / ')}`);
    await writeFile(SHOTS.office, await driver.cdp.captureScreenshot());
  });
  await waitForCondition(
    (key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      return archive?.autosave?.payload?.campaign?.currentOfficeId === 'legifer';
    },
    6000,
    60,
    'The approved office never persisted to the autosave',
    [SAVE_STORAGE_KEY],
  );

  // ---------------------------------------------------------------- lineage panel (dose / adultery / discipline)
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    7000,
    50,
    'The Domus household hub did not mount on the lineage tab',
  );

  // 2. Dose a slave — Vice & Labs → Soma → Dose slave → confirm the rite.
  await driver.clickSelector('[data-testid="household-hub-tab-vice"]');
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => !b.disabled && /^Dose slave$/i.test((b.textContent || '').trim()),
      ),
    6000,
    50,
    'No enabled Dose slave button in the Vice & Labs tab',
  );
  await clickButtonByText('Dose slave');
  await waitForCondition(
    () => document.body.textContent.includes('Administer the dose'),
    4000,
    50,
    'The dosing consequence preview did not open',
  );
  await clickButtonByText('Administer the dose');
  const dose = await playChamber('dose', 'Dose slave', async (third) => {
    assert.equal(third.primary, 'Soma');
    assert.equal(third.secondary, 'Aelia the Bound');
    assert.match(third.phaseLine, /Aelia the Bound drinks/i);
    await writeFile(SHOTS.dose, await driver.cdp.captureScreenshot());
  });

  // W2-DOMUS-GPU-02: the multi-chamber freeze is cumulative — on a loaded host
  // even the THIRD chamber can wedge mid-rite (observed 5× at adultery beat III
  // with unchanged source). Relaunch after every two chambers so no single page
  // ever plays more than two; the autosave still holds cycle 2, so the caught
  // adultery branch below needs no re-seed.
  await sleep(900);
  const preAdulteryRaw = await evaluateRetry((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(preAdulteryRaw, 'The autosave archive must exist before the pre-adultery browser restart');
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  assert.ok(
    await evaluateRetry(
      (key, raw) => {
        localStorage.setItem(key, raw);
        return true;
      },
      SAVE_STORAGE_KEY,
      preAdulteryRaw,
    ),
    'the autosave must be re-injected after the pre-adultery restart',
  );
  await driver.reload();
  await sleep(500);
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some((button) =>
        /^Quick Resume$/i.test((button.textContent || '').trim()),
      ),
    8000,
    60,
    'No Quick Resume button after the pre-adultery relaunch',
  );
  await clickButtonByText('Quick Resume');
  await sleep(1800);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
    8000,
    50,
    'The Polity tabs did not return after the pre-adultery relaunch',
  );
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await sleep(400);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    8000,
    50,
    'The lineage hub did not return after the pre-adultery relaunch',
  );

  // 3. Adultery — the spouse panel's Adultery button betrays the vow with the first living slave.
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => !b.disabled && /^Adultery$/i.test((b.textContent || '').trim()),
      ),
    6000,
    50,
    'No enabled Adultery button in the spouse panel',
  );
  await clickButtonByText('Adultery');
  const adulteryRite = await waitRitePrompt();
  assert.equal(adulteryRite.title, 'The Curtained Room · Aelia the Bound');
  assert.match(adulteryRite.text, /Catch chance 50% with your Luck · base threshold 50%\./);
  assert.match(
    adulteryRite.text,
    /If caught: grievance 0 → 40 \(\+40\) · Adulterer brand · deed weight 12\./
  );
  assert.match(adulteryRite.text, /If unseen: a secret heir is born to Aelia the Bound; no brand, no grievance\./);
  assert.doesNotMatch(adulteryRite.text, /Poison exposure/, 'a kind spouse does not poison');
  // Let the 500 ms arming tick pass so the screenshot shows the live action,
  // not the "Preparing the rite..." placeholder.
  await new Promise((resolve) => setTimeout(resolve, 650));
  await writeFile(SHOTS.wager, await driver.cdp.captureScreenshot());
  await sealRite('Risk the bed');
  const adultery = await playChamber('adultery', 'Adultery', async (third) => {
    assert.equal(third.title, 'THE UNLAWFUL BED');
    assert.equal(third.secondary, 'The household knows', 'the caught affair says the household knows');
    assert.match(third.phaseLine, /household saw/i, 'the caught affair says it was seen');
    assert.doesNotMatch(third.phaseLine, /No one saw/i, 'the caught affair never claims no one saw');
    assert.match(third.ledgerText, /CAUGHT/, 'the ledger names the discovery');
    assert.match(third.ledgerText, /LUCK CHECK\s*42 \/ 100/i, 'the luck roll is written into the ledger');
    assert.equal(third.outcomeStaging, 'witness', 'a caught affair stages a witness at the door');
    assert.equal(third.witness, 'true', 'the witness rig is present for a caught affair');
    await writeFile(SHOTS.adultery, await driver.cdp.captureScreenshot());
  });

  // Re-seed the autosave for the backfire branch (cycle 3, grievance 0 is the
  // roll where the rod is shrugged off: 0.1446 < 0.2 → backfired). The fourth
  // WebGL chamber in a single headless macOS page wedges the GPU process (see
  // W2-DOMUS-GPU-01/02 in docs/gamedev-team/LEARNINGS.md), so relaunch Chrome,
  // re-inject the autosave and resume through the real Quick Resume button.
  // Wave 86 retest: an in-page Save-dialog re-seed (no reload) still wedged —
  // Chrome died at Page.captureScreenshot on run 1 and at adultery beat III on
  // run 2 — so the browser relaunch remains load-bearing, geometry-only or not.
  await sleep(900);
  const afterAdulteryRaw = await evaluateRetry((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(afterAdulteryRaw, 'The autosave archive must exist before the mid-run browser restart');
  const afterAdultery = JSON.parse(afterAdulteryRaw);
  const afterAdulteryCamp = afterAdultery?.autosave?.payload?.campaign;
  assert.equal(afterAdulteryCamp?.cycle, 2, 'the caught affair is recorded in cycle 2');
  assert.equal(afterAdulteryCamp?.spouseState?.grievance, 40, 'a caught affair raises grievance by 40');
  assert.ok(
    (afterAdulteryCamp?.deeds ?? []).some((deed) => deed.kind === 'adultery'),
    'a caught affair is entered in the Censor ledger',
  );
  afterAdulteryCamp.cycle = 3;
  afterAdulteryCamp.spouseState = {
    ...afterAdulteryCamp.spouseState,
    grievance: 0,
    mood: 'content',
    disciplineBackfires: 0,
  };
  const archiveRaw = JSON.stringify(afterAdultery);
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  assert.ok(
    await evaluateRetry(
      (key, raw) => {
        localStorage.setItem(key, raw);
        return true;
      },
      SAVE_STORAGE_KEY,
      archiveRaw,
    ),
    'the re-seeded autosave must be written',
  );
  await driver.reload();
  await sleep(500);
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some((button) =>
        /^Quick Resume$/i.test((button.textContent || '').trim()),
      ),
    8000,
    60,
    'No Quick Resume button after the browser relaunch',
  );
  await clickButtonByText('Quick Resume');
  await sleep(1800);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')),
    8000,
    50,
    'The Polity tabs did not return after Quick Resume',
  );
  await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
  await sleep(400);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="household-hub-panel"]')),
    8000,
    50,
    'The lineage hub did not return after Quick Resume',
  );

  // 4. Discipline the spouse — the direct Discipline button in the spouse panel.
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => !b.disabled && /^Discipline$/i.test((b.textContent || '').trim()),
      ),
    6000,
    50,
    'No enabled Discipline button in the spouse panel',
  );
  await clickButtonByText('Discipline');
  const disciplineRite = await waitRitePrompt();
  assert.equal(disciplineRite.title, 'The Rod · Livia Corvus');
  assert.match(disciplineRite.text, /Grievance 0\/100 · backfire threshold 20% \(20% with your Luck\)\./);
  assert.match(disciplineRite.text, /If the lesson holds: grievance 0 → 0 \(−30\) · no brand\./);
  assert.match(disciplineRite.text, /If it backfires: grievance 0 → 18 \(\+18\) · the lesson fails\./);
  assert.match(disciplineRite.text, /Backfire 1 of 3 toward the Spouse-Beater brand\. Deed weight 20\./);
  // Wager accepted, then cancelled: the grievance must not move.
  await driver.cdp.keyTap('Escape');
  await waitForCondition(
    () => !document.querySelector('[role="dialog"][aria-labelledby="rite-title"]'),
    3000,
    50,
    'Escape did not close the discipline rite prompt'
  );
  await sleep(500);
  assert.equal(
    await evaluateRetry(() => Boolean(document.querySelector('[data-testid="domus-cinematic"]'))),
    false,
    'a cancelled wager must not open a chamber'
  );
  const afterCancelled = await readArchiveCampaign();
  assert.equal(afterCancelled?.spouseState?.grievance, 0, 'cancelling the discipline wager leaves grievance unchanged');
  assert.equal(afterCancelled?.spouseState?.disciplineBackfires, 0, 'cancelling the discipline wager leaves the backfire count unchanged');
  // Reopen and take the same wager for real.
  await clickButtonByText('Discipline');
  const disciplineRiteAgain = await waitRitePrompt();
  assert.match(disciplineRiteAgain.text, /Grievance 0\/100 · backfire threshold 20% \(20% with your Luck\)\./);
  await sealRite('Deliver the discipline');
  const discipline = await playChamber('discipline', 'Discipline spouse', async (third) => {
    assert.equal(third.title, 'HOUSEHOLD DISCIPLINE');
    assert.equal(third.primary, 'the rod');
    assert.equal(third.secondary, 'The lesson did not hold', 'the backfired discipline says the lesson did not hold');
    assert.match(third.subtitle, /Livia Corvus · the spouse/i, 'the spouse is named on the subject card');
    assert.match(third.phaseLine, /backfires/i, 'the backfired discipline says so');
    assert.match(third.ledgerText, /BACKFIRED/, 'the ledger names the backfire');
    assert.match(third.ledgerText, /LUCK CHECK\s*15 \/ 100/i, 'the luck roll is written into the ledger');
    assert.equal(third.outcomeStaging, 'upright', 'a backfired discipline leaves the target standing upright');
    await writeFile(SHOTS.discipline, await driver.cdp.captureScreenshot());
  });

  // 5. Discipline a slave — Work Harder in the slave card (workRate 50 < 100, so enabled).
  await sleep(300);
  await driver.clickSelector('[data-testid="domus-subtab-servitude"]');
  await waitForCondition(
    () =>
      Array.from(document.querySelectorAll('button')).some(
        (b) => !b.disabled && /^Work Harder$/i.test((b.textContent || '').trim()),
      ),
    6000,
    50,
    'No enabled Work Harder button in the slave card',
  );
  await clickButtonByText('Work Harder');
  const slaveOrderRite = await waitRitePrompt();
  assert.equal(slaveOrderRite.title, 'Order harder labour');
  assert.match(slaveOrderRite.text, /Aelia the Bound: health −4/);
  assert.match(slaveOrderRite.text, /Aelia the Bound: work rate \+20/);
  await sealRite('Carry out the order');
  const slaveDiscipline = await playChamber('discipline', 'Discipline slave', async (third) => {
    assert.equal(third.secondary, 'The order was carried out');
    assert.match(third.subtitle, /Aelia the Bound · a slave of the house/i, 'the slave is named on the subject card');
    assert.match(third.primary, /harder labour/i);
  });

  // ---------------------------------------------------------------- persistence
  await sleep(900);
  const saved = await readArchiveCampaign();
  assert.ok(saved, 'The autosave campaign must exist after the ceremonies');
  assert.equal(saved.currentOfficeId, 'legifer', 'The investiture persisted the active office');
  assert.ok(saved.unlockedOfficeIds.includes('legifer'), 'Legifer is in the unlocked office list');
  const aelia = saved.slaves.find((slave) => slave.id === 'slave_e2e_aelia');
  assert.ok(aelia, 'Aelia must still be in the household');
  assert.ok((aelia.drugAddiction ?? 0) >= 14, `The dosed slave shows drug addiction (got ${aelia.drugAddiction})`);
  assert.ok((aelia.workRate ?? 0) > 50, `Work Harder raised the slave's workRate (got ${aelia.workRate})`);
  assert.equal(saved.cycle, 3, 'the archive re-seed to cycle 3 is the cycle that persisted');
  assert.equal(saved.spouseState?.grievance, 18, 'the backfired discipline raises grievance to 18');
  assert.equal(saved.spouseState?.disciplineBackfires, 1, 'the backfire is counted once');

  console.log(JSON.stringify({
    ok: true,
    office: {
      kind: office.third.kind,
      title: office.third.title,
      primary: office.third.primary,
      ledger: office.third.ledger,
      persistedOffice: saved.currentOfficeId,
    },
    dose: { primary: dose.third.primary, target: dose.third.secondary, addiction: aelia.drugAddiction },
    adultery: { title: adultery.third.title, line: adultery.third.phaseLine },
    discipline: {
      title: discipline.third.title,
      instrument: discipline.third.primary,
      target: discipline.third.subtitle,
      slaveTarget: slaveDiscipline.third.subtitle,
      slaveInstrument: slaveDiscipline.third.primary,
      workRate: aelia.workRate,
    },
    screenshots: SHOTS,
  }, null, 2));
  await driver.clearErrorsAndAssertClean('domus-ceremonies');
} finally {
  await driver.close();
}
