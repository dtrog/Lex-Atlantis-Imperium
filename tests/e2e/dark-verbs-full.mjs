#!/usr/bin/env node
/**
 * Full browser proof of the two irreversible Dark Verbs (W2-H):
 *   • The Sentence — Executioner's Public Example on a war captive
 *   • The Whisper  — Rumor Seeding against a rival leader
 *
 * Boots at citizen, promotes the autosave campaign to Imperator (the one
 * office that satisfies both the Executioner and Custos Umbrae gates), adds
 * one prisoner, then drives the real in-world dossier buttons. Every applied
 * delta is compared with the autosaved campaign.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/dark-verbs-full.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SENTENCE_SHOT = path.join(OUT_DIR, 'dark-verb-sentence-live.png');
const WHISPER_SHOT = path.join(OUT_DIR, 'dark-verb-whisper-live.png');
const SAVE_KEY = 'lex_atlantis_imperium_slots_v2';


const driver = await AppDriver.start({
  build: process.env.CIVIC_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

try {
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
  await sleep(400);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    8000,
    40,
    'The 3D world did not mount for the full Dark Verbs proof',
  );
  await sleep(700);

  // ── Seed Imperator + one war captive via the real Save/Load flow ──
  await driver.activateButtonByText(/^Save$/i);
  const dialog = '[aria-labelledby="save-load-modal-title"]';
  await driver.waitFor(
    (selector) => Boolean(document.querySelector(selector)),
    5000,
    35,
    'Save dialog did not open for the Dark Verbs seed',
    [dialog],
  );
  await driver.waitFor(
    (selector) =>
      Array.from(document.querySelectorAll(`${selector} button`)).some((button) =>
        /^Load Autosave$/i.test((button.textContent || '').trim()),
      ),
    5000,
    35,
    'Save dialog did not offer Load Autosave',
    [dialog],
  );
  const seededInfo = await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return null;
    camp.currentOfficeId = 'imperator';
    camp.unlockedOfficeIds = [
      ...new Set([
        ...(camp.unlockedOfficeIds || []),
        'vetting_agent',
        'custos_umbrae',
        'executioner',
        'imperator',
      ]),
    ];
    camp.dominance = Math.max(60, Number(camp.dominance) || 0);
    camp.dinarii = Math.max(500, Number(camp.dinarii) || 0);
    const nation = (camp.nations || [])[0] || { id: 'carthage', name: 'Carthage' };
    // Keep the clamping counters off their bounds so the full nominal delta applies.
    camp.imperialSuspicion = Math.max(20, Number(camp.imperialSuspicion) || 0);
    if (nation && typeof nation === 'object') nation.stability = Math.max(10, Number(nation.stability) || 0);
    camp.prisoners = [
      {
        id: 'e2e_captive_1',
        name: 'Titus the Captive',
        originNationId: nation.id,
        originNationName: nation.name,
        source: 'raid',
        capturedCycle: Number(camp.cycle) || 1,
        infoValue: 35,
        broken: false,
      },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    const rival = (camp.rivalFactions || [])[0] || null;
    return {
      nationId: nation.id,
      rivalId: rival?.id || '',
      rivalLeader: rival?.leaderName || '',
      cycle: Number(camp.cycle) || 1,
    };
  }, SAVE_KEY);
  assert.ok(seededInfo && seededInfo.rivalLeader, 'The seeded autosave must expose rivals');
  await driver.activateButtonByText(/^Load Autosave$/i, dialog);
  await driver.waitFor(
    (selector) => !document.querySelector(selector),
    5000,
    35,
    'Save dialog did not close after loading the Dark Verbs seed',
    [dialog],
  );
  await sleep(900);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    7000,
    40,
    'The 3D world did not remount after the Dark Verbs seed',
  );

  const before = await driver.cdp.evaluate((key) => {
    const raw = localStorage.getItem(key);
    const camp = raw ? JSON.parse(raw)?.autosave?.payload?.campaign : null;
    return camp
      ? {
          dominance: camp.dominance,
          ethicalScore: camp.ethicalScore,
          imperialSuspicion: camp.imperialSuspicion,
          tyranny: camp.alignment?.tyranny,
          shadow: camp.alignment?.shadow,
          dinarii: camp.dinarii,
          remains: (camp.remains || []).length,
          prisoners: (camp.prisoners || []).length,
          influence: camp.rivalFactions?.[0]?.influence,
          stability: camp.nations?.[0]?.stability,
        }
      : null;
  }, SAVE_KEY);
  assert.ok(before && before.prisoners === 1, 'The seeded campaign should hold one war captive');
  assert.equal(before.remains, 0, 'The seeded campaign should start with an empty marble');

  // ── The Sentence ──
  await openWorldTravel(driver);
  const clickedOffices = await driver.cdp.evaluate(() => {
    const button = Array.from(document.querySelectorAll('button')).find((candidate) =>
      /^Doctrinal Offices$/i.test((candidate.textContent || '').replace(/\s+/g, ' ').trim()),
    );
    if (!button) return false;
    button.click();
    return true;
  });
  assert.equal(clickedOffices, true, 'Doctrinal Offices landmark was not found');
  await sleep(900);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-office-chip-executioner"]')),
    5000,
    35,
    'Executioner office chip did not mount',
  );
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-office-chip-executioner"]')?.click();
  });
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-rite-sentence"]')),
    5000,
    35,
    'The Sentence panel did not mount on the Executioner dossier',
  );
  const sentence = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world3d-rite-sentence"]');
    return {
      status: root?.getAttribute('data-status') || '',
      text: (root?.innerText || '').replace(/\s+/g, ' ').trim(),
      actionDisabled: Boolean(document.querySelector('[data-testid="world3d-rite-sentence-action"]')?.hasAttribute('disabled')),
    };
  });
  assert.equal(sentence.status, 'ready', 'The Sentence should be ready for Imperator with one captive');
  assert.match(sentence.text, /Titus the Captive/, 'The Sentence should name the first war captive');
  assert.match(sentence.text, /Dominance \+4/, 'The exact Dominance delta should be visible');
  assert.match(sentence.text, /Tyranny \+2/, 'The exact Tyranny delta should be visible');
  assert.equal(sentence.actionDisabled, false, 'The Sentence action should be enabled');

  await mkdir(OUT_DIR, { recursive: true });
  // Let the 4.2 s "Loaded" autosave toast clear before the Sentence capture.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('Auto-Ledger'),
    6000,
    100,
    'The Loaded Autosave toast did not clear before the Sentence capture',
  );
  await driver.cdp.evaluate(() => {
    document
      .querySelector('[data-testid="world3d-rite-sentence"]')
      ?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await sleep(450);
  await writeFile(SENTENCE_SHOT, await driver.cdp.captureScreenshot());

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-rite-sentence-action"]')?.click();
  });
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-rite-sentence-confirm"]')),
    4000,
    30,
    'Pronounce the sentence should arm the confirm step',
  );
  const armedCopy = await driver.cdp.evaluate(
    () => (document.querySelector('[data-testid="world3d-rite-sentence-confirm"]')?.textContent || '').trim(),
  );
  assert.match(armedCopy, /Let the axe fall/i, 'The confirm step should show the axe-fall CTA');
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-rite-sentence-confirm"]')?.click();
  });
  await driver.waitFor(
    () => (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '').trim().length > 12,
    5000,
    40,
    'The Sentence did not produce feedback',
  );
  await driver.waitFor(
    (key) => {
      try {
        return (JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign?.prisoners || []).length === 0;
      } catch {
        return false;
      }
    },
    5000,
    100,
    'The autosave did not show the prisoner removed after the Sentence',
    [SAVE_KEY],
  );
  await sleep(350);
  const afterSentence = await driver.cdp.evaluate((key) => {
    const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign || null;
    const feedback = (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
    return camp
      ? {
          dominance: camp.dominance,
          ethicalScore: camp.ethicalScore,
          imperialSuspicion: camp.imperialSuspicion,
          tyranny: camp.alignment?.tyranny,
          shadow: camp.alignment?.shadow,
          dinarii: camp.dinarii,
          remains: (camp.remains || []).length,
          prisoners: (camp.prisoners || []).length,
          influence: camp.rivalFactions?.[0]?.influence,
          stability: camp.nations?.[0]?.stability,
          feedback,
        }
      : null;
  }, SAVE_KEY);
  assert.ok(afterSentence, 'The campaign should still be readable after the Sentence');
  assert.equal(afterSentence.prisoners, 0, 'The Sentence must remove the prisoner');
  assert.equal(afterSentence.remains, before.remains + 1, 'The Sentence must leave one body for the Marble');
  assert.equal(afterSentence.dominance, Math.min(100, before.dominance + 4), 'Dominance +4');
  assert.equal(afterSentence.tyranny, before.tyranny + 2, 'Tyranny +2');
  assert.equal(afterSentence.ethicalScore, before.ethicalScore - 4, 'Ethics −4');
  assert.equal(afterSentence.imperialSuspicion, before.imperialSuspicion - 3, 'Suspicion −3');
  assert.equal(afterSentence.stability, before.stability - 2, 'Origin stability −2');
  assert.match(afterSentence.feedback, /public example|Titus|axe|sealed/i, 'The Sentence echoes an in-world result');

  // ── The Whisper — after the Sentence, against the first rival ──
  const rivalBefore = await driver.cdp.evaluate((key, rivalId) => {
    const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign || null;
    const rival = (camp?.rivalFactions || []).find((entry) => entry.id === rivalId) || (camp?.rivalFactions || [])[0];
    return rival
      ? {
          id: rival.id,
          leaderName: rival.leaderName,
          influence: rival.influence,
          shadow: camp.alignment?.shadow,
          dinarii: camp.dinarii,
        }
      : null;
  }, SAVE_KEY, seededInfo.rivalId);
  assert.ok(rivalBefore && rivalBefore.leaderName, 'A rival legation must exist for the Whisper');

  const clickedRival = await driver.cdp.evaluate((leaderName) => {
    const button = Array.from(document.querySelectorAll('[data-testid="world3d-dossier"] button')).find((candidate) =>
      (candidate.textContent || '').includes(leaderName),
    );
    if (!button) return false;
    button.click();
    return true;
  }, rivalBefore.leaderName);
  assert.equal(clickedRival, true, `Roster button for rival leader ${rivalBefore.leaderName} not found`);
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-rite-whisper"]')),
    5000,
    35,
    'The Whisper panel did not mount on the rival dossier',
  );
  const whisper = await driver.cdp.evaluate(() => {
    const root = document.querySelector('[data-testid="world3d-rite-whisper"]');
    return {
      status: root?.getAttribute('data-status') || '',
      text: (root?.innerText || '').replace(/\s+/g, ' ').trim(),
      actionDisabled: Boolean(document.querySelector('[data-testid="world3d-rite-whisper-action"]')?.hasAttribute('disabled')),
    };
  });
  assert.equal(whisper.status, 'ready', 'The Whisper should be ready for Imperator at hegemon with 60+ DA');
  assert.match(whisper.text, /60 DA/, 'The Whisper shows its exact 60 DA price');
  assert.match(whisper.text, /influence −9/, 'The Whisper shows the exact −9 influence');
  assert.match(whisper.text, /Shadow \+3/, 'The Whisper shows the exact +3 Shadow');
  assert.equal(whisper.actionDisabled, false, 'The Whisper action should be enabled');

  // Let the Sentence result toast clear so the Whisper capture is clean.
  await driver.waitFor(
    () => !(document.body.innerText || '').includes('The Executioner makes a public example'),
    6000,
    100,
    'The Sentence toast did not clear before the Whisper capture',
  );
  await driver.cdp.evaluate(() => {
    document
      .querySelector('[data-testid="world3d-rite-whisper"]')
      ?.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await sleep(450);
  await writeFile(WHISPER_SHOT, await driver.cdp.captureScreenshot());

  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-rite-whisper-action"]')?.click();
  });
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-rite-whisper-confirm"]')),
    4000,
    30,
    'Whisper it should arm the confirm step',
  );
  await driver.cdp.evaluate(() => {
    document.querySelector('[data-testid="world3d-rite-whisper-confirm"]')?.click();
  });
  await driver.waitFor(
    () => (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '').trim().length > 12,
    5000,
    40,
    'The Whisper did not produce feedback',
  );
  await driver.waitFor(
    (key, rivalId, expected) => {
      try {
        const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
        const rival = (camp?.rivalFactions || []).find((entry) => entry.id === rivalId);
        return Boolean(rival) && rival.influence <= expected && camp.alignment.shadow >= 3;
      } catch {
        return false;
      }
    },
    5000,
    100,
    'The autosave did not show the rival influence dropped',
    [SAVE_KEY, rivalBefore.id, rivalBefore.influence - 9],
  );
  await sleep(350);
  const afterWhisper = await driver.cdp.evaluate((key, rivalId) => {
    const camp = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign || null;
    const rival = (camp?.rivalFactions || []).find((entry) => entry.id === rivalId);
    return camp && rival
      ? {
          influence: rival.influence,
          shadow: camp.alignment?.shadow,
          dinarii: camp.dinarii,
          feedback: (document.querySelector('[data-testid="world3d-rite-feedback"]')?.textContent || '')
            .replace(/\s+/g, ' ')
            .trim(),
        }
      : null;
  }, SAVE_KEY, rivalBefore.id);
  assert.ok(afterWhisper, 'The campaign should still be readable after the Whisper');
  assert.equal(afterWhisper.influence, Math.max(0, rivalBefore.influence - 9), 'Influence −9 (clamped)');
  assert.equal(afterWhisper.shadow, rivalBefore.shadow + 3, 'Shadow +3');
  assert.equal(afterWhisper.dinarii, rivalBefore.dinarii - 60, 'The Whisper costs exactly 60 DA');
  assert.match(afterWhisper.feedback, /whisper|rumor|influence/i, 'The Whisper echoes an in-world result');

  await driver.clearErrorsAndAssertClean('dark-verbs-full');
  console.log(
    JSON.stringify(
      {
        ok: true,
        sentence: {
          offer: sentence.text.slice(0, 260),
          armedCopy,
          feedback: afterSentence.feedback,
          deltas: {
            dominance: afterSentence.dominance - before.dominance,
            tyranny: afterSentence.tyranny - before.tyranny,
            ethical: afterSentence.ethicalScore - before.ethicalScore,
            suspicion: afterSentence.imperialSuspicion - before.imperialSuspicion,
            stability: afterSentence.stability - before.stability,
            remains: afterSentence.remains - before.remains,
            prisoners: afterSentence.prisoners - before.prisoners,
          },
        },
        whisper: {
          leader: rivalBefore.leaderName,
          offer: whisper.text.slice(0, 260),
          feedback: afterWhisper.feedback,
          influenceBefore: rivalBefore.influence,
          influenceAfter: afterWhisper.influence,
          shadowBefore: rivalBefore.shadow,
          shadowAfter: afterWhisper.shadow,
          dinariiBefore: rivalBefore.dinarii,
          dinariiAfter: afterWhisper.dinarii,
        },
        screenshots: { sentence: SENTENCE_SHOT, whisper: WHISPER_SHOT },
      },
      null,
      2,
    ),
  );
} finally {
  await driver.close();
}
