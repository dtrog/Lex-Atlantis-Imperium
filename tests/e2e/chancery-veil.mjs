#!/usr/bin/env node
/**
 * Nomen Indictum — The Unwritten Name (live UI proof).
 *
 * Seeds a Hegemon campaign in which Markus Vellus holds the companion seat and
 * Sexta Vex is an enrolled, graduated Mädchen whose first blood fell this cycle
 * (cycle 5, 50 bloodlust, 0 heat). Then:
 *   - the Council card offers the Unwritten Name beside Zersetzung (50 DA);
 *   - sealing it shows the receipt, removes the offer, records a pending veil;
 *   - the autosave carries chanceryVeils[0] (exposesOnCycle 9, exposed false)
 *     and the purse/standing moved exactly by the spec (−50 DA, +3 shadow,
 *     −2 ethical, −6 displeasure), with no new deed.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/chancery-veil.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(HERE, '..', '..', 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'chancery-veil-live.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_e2e_veil';

const driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });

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
  throw new Error(message + ' (after ' + timeoutMs + 'ms)' + (lastErr ? ' [lastErr: ' + lastErr.message + ']' : ''));
}

const result = { script: 'chancery-veil', steps: [] };

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(700);

  // ---- Seed the save ------------------------------------------------------
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition((sel) => Boolean(document.querySelector(sel)), 5000, 40, 'Save dialog did not open', [DIALOG]);
  await waitForCondition(
    (sel) => Array.from(document.querySelectorAll(sel + ' button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
    5000,
    40,
    'No Load Autosave action',
    [DIALOG],
  );
  const seeded = await evaluateRetry(
    (key, heirId) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return 'no autosave campaign';
      camp.vetting = camp.vetting || {};
      camp.vetting.duelWon = true;
      camp.vetting.completed = true;
      camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
      camp.unlockedOfficeIds = Array.from(
        new Set([...(camp.unlockedOfficeIds || []), 'aspirans', 'civis', 'legifer', 'consiliarius_ethicorum']),
      );
      camp.currentOfficeId = 'consiliarius_ethicorum';
      camp.cycle = 5;
      camp.dominance = Math.max(52, camp.dominance || 52);
      camp.dinarii = 1000;
      camp.ethicalScore = 0;
      camp.imperialSuspicion = 10;
      camp.stateControl = 10;
      camp.markusDispleasure = 20;
      camp.alignment = { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0, ...(camp.alignment || {}), shadow: 0 };
      camp.markusAttention = {
        tier: 2,
        noticeCount: 2,
        lastTutorCycle: 4,
        seenLineIds: [],
        ...(camp.markusAttention || {}),
        takenOver: true,
      };
      camp.markusTakeover = { cycle: 5, previousCompanionId: camp.profile?.companionId || 'sentinel' };
      camp.profile = { ...(camp.profile || {}), companionId: 'markus' };
      camp.deeds = Array.isArray(camp.deeds) ? camp.deeds : [];
      camp.polityChronicle = Array.isArray(camp.polityChronicle) ? camp.polityChronicle : [];
      camp.chanceryVeils = [];
      const heir = {
        id: heirId,
        name: 'Sexta Vex',
        gender: 'female',
        stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
        generation: 2,
        bornCycle: 0,
        ageCycles: 4,
        parentSpouseName: 'Livia Vex',
        inheritedTraitIds: [],
        potentialStats: {},
        doctrineFocus: 'Martial',
        isDesignatedHeir: false,
        tutoringLevel: 0,
        affinity: 40,
        politicalStance: 'Civic Reform',
        autonomyMood: 'Harmonious',
        willingToJoinMission: true,
        psyche: 100,
        madchen: {
          enrolled: true,
          trainingCycles: 4,
          graduated: true,
          firstBloodCycle: 5,
          bloodlust: 50,
          heat: 0,
          operations: [],
        },
      };
      camp.dynasty = {
        ...(camp.dynasty || {}),
        heirs: [...(((camp.dynasty || {}).heirs) || []).filter((h) => h.id !== heirId), heir],
      };
      localStorage.setItem(key, JSON.stringify(archive));
      return 'ok';
    },
    KEY,
    HEIR_ID,
  );
  assert.equal(seeded, 'ok');

  await driver.activateButtonByText(/^Load Autosave$/i, DIALOG);
  await waitForCondition((sel) => !document.querySelector(sel), 5000, 40, 'Save dialog did not close', [DIALOG]);
  await sleep(900);

  // ---- Open the Council and find the Nomen Indictum card -------------------
  const opened = await evaluateRetry(() => {
    const tab = document.querySelector('[data-testid="nav-tab-council"]');
    if (!tab) return false;
    tab.click();
    return true;
  });
  assert.equal(opened, true, 'the Council nav tab exists');

  // The Council opens on its Audience sub-tab; the Chancery cards live in Shadow Politics.
  const subTab = await waitForCondition(
    () => {
      const tab = Array.from(document.querySelectorAll('[role="tab"]')).find((b) => /Shadow Politics/i.test(b.textContent || ''));
      if (!tab) return false;
      tab.click();
      return true;
    },
    6000,
    60,
    'the Shadow Politics sub-tab did not appear in the Council',
  );
  assert.equal(Boolean(subTab), true);

  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="chancery-veil-offer"]')),
    10000,
    80,
    'the chancery-veil-offer card did not mount',
  );
  const before = await evaluateRetry(() => {
    const offer = document.querySelector('[data-testid="chancery-veil-offer"]');
    const seal = document.querySelector('[data-testid="chancery-veil-seal"]');
    const decline = document.querySelector('[data-testid="chancery-veil-decline"]');
    return {
      offerText: (offer?.textContent || '').replace(/\s+/g, ' ').trim(),
      sealDisabled: Boolean(seal?.disabled),
      sealTitle: seal?.getAttribute('title') || '',
      declineText: (decline?.textContent || '').replace(/\s+/g, ' ').trim(),
      cardText: (document.querySelector('[data-testid="chancery-veil-card"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    };
  });
  assert.equal(before.sealDisabled, false, 'the seal button is enabled at 1000 DA');
  assert.match(before.offerText, /Sexta Vex/, 'the offer names the newly blooded Mädchen');
  assert.match(before.offerText, /50 DA/, 'the offer states the 50 DA price');

  const readArchive = async () => {
    await evaluateRetry(() => window.dispatchEvent(new Event('pagehide')));
    await sleep(400);
    return await evaluateRetry((key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      if (!camp) return null;
      return {
        dinarii: camp.dinarii,
        ethicalScore: camp.ethicalScore,
        shadow: camp.alignment?.shadow,
        displeasure: camp.markusDispleasure,
        deeds: Array.isArray(camp.deeds) ? camp.deeds.length : -1,
        chronicle: Array.isArray(camp.polityChronicle) ? camp.polityChronicle.length : -1,
        chanceryVeils: camp.chanceryVeils || [],
      };
    }, KEY);
  };
  const stateBefore = await readArchive();
  assert.ok(stateBefore, 'autosave readable before the seal');
  assert.equal(stateBefore.dinarii, 1000, 'the seeded purse starts at 1000 DA');
  assert.equal(stateBefore.chanceryVeils.length, 0, 'no veil record before the seal');
  result.steps.push({ seeded: true, stateBefore });

  // ---- Seal it -------------------------------------------------------------
  const clicked = await evaluateRetry(() => {
    const seal = document.querySelector('[data-testid="chancery-veil-seal"]');
    if (!seal || seal.disabled) return false;
    seal.click();
    return true;
  });
  assert.equal(clicked, true, 'the seal button was clickable');

  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="chancery-veil-receipt"]')),
    5000,
    60,
    'the chancery-veil-receipt did not appear after sealing',
  );
  const after = await evaluateRetry(() => ({
    receipt: (document.querySelector('[data-testid="chancery-veil-receipt"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
    offerGone: !document.querySelector('[data-testid="chancery-veil-offer"]'),
    pending: (document.querySelector('[data-testid="chancery-veil-pending"]')?.textContent || '').replace(/\s+/g, ' ').trim(),
  }));
  assert.match(after.receipt, /unwritten/i, 'the receipt confirms the name is unwritten');
  assert.match(after.receipt, /cycle 9/i, 'the receipt states the deterministic exposure cycle');
  assert.equal(after.offerGone, true, 'the offer disappears once the record exists');
  assert.match(after.pending, /Sexta Vex/, 'the pending veil is visible on the card');
  assert.match(after.pending, /cycle 9/, 'the pending veil states its reckoning cycle');

  const stateAfter = await readArchive();
  assert.ok(stateAfter, 'autosave readable after the seal');
  assert.equal(stateAfter.dinarii, stateBefore.dinarii - 50, '50 DA left the purse');
  assert.equal(stateAfter.shadow, stateBefore.shadow + 3, '+3 shadow');
  assert.equal(stateAfter.ethicalScore, stateBefore.ethicalScore - 2, '-2 ethical');
  assert.equal(stateAfter.displeasure, stateBefore.displeasure - 6, '-6 markus displeasure');
  assert.equal(stateAfter.deeds, stateBefore.deeds, 'no deed was written at the seal');
  assert.equal(stateAfter.chronicle, stateBefore.chronicle, 'no Chronicle entry was written at the seal');
  assert.equal(stateAfter.chanceryVeils.length, 1);
  const record = stateAfter.chanceryVeils[0];
  assert.equal(record.id, 'veil_5_' + HEIR_ID);
  assert.equal(record.heirId, HEIR_ID);
  assert.equal(record.exposed, false);
  assert.equal(record.exposesOnCycle, 9);
  assert.equal(record.shielded, false);
  assert.equal(record.witnessHash, 'veil:5:' + HEIR_ID);

  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  result.steps.push({ before, after, stateBefore, stateAfter, screenshot: path.relative(path.join(HERE, '..', '..'), SHOT) });
  result.ok = true;
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('CHANCERY-VEIL E2E FAILED:', err?.stack || err);
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
}
