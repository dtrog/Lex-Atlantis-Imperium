#!/usr/bin/env node
/**
 * W2-LORE-01 — Acta Diurna: the Forum's bronze notice board (live UI proof).
 *
 * Boots a Magistrate+ city and proves the in-world board reads only existing
 * state, in the real 3D world:
 *   - the pickable count is 45 (the board is the one new pickable);
 *   - the fresh campaign's board repeats the live HUD mood line
 *     (`world3d-city-mood`) and the hostile-war footing word for word, posts the
 *     newest chronicle act (headline + cycle 1) and the authored
 *     "no dispatch waits" line — never undefined/null;
 *   - the Veteran Citizen's dossier now carries the crier line (mood, war,
 *     chronicle, dispatch), not the old "3D portrait from the 2D plate" copy;
 *   - after seeding a blank newest chronicle entry, a 300-char headline, an
 *     older act and two pending dispatches (one newer, one resolved newer), the
 *     board skips the blank, clips the 300-char act at a word boundary to
 *     <= 140 ending with `…`, and shows only the newest pending dispatch's
 *     title + actorName — never its body, responses or outcome;
 *   - the Veteran reads the same live lines after the reload.
 *
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/acta-diurna.mjs
 */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const SHOT = path.join(OUT_DIR, 'acta-diurna-live.png');
const SHOT_DOSSIER = path.join(OUT_DIR, 'acta-diurna-dossier.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const EXPECTED_PICKABLES = 45;

const driver = await AppDriver.start({
  build: process.env.CITY_STORY_E2E_BUILD === '1',
  swiftshader: process.env.SWIFTSHADER === '1',
});

const pickableCount = () =>
  driver.cdp.evaluate(() => {
    const match = (document.body.innerText || '').match(/(\d+) Interactive 3D Characters & Landmarks Active/);
    return match ? Number(match[1]) : null;
  });

const hudMood = () =>
  driver.cdp.evaluate(() =>
    (document.querySelector('[data-testid="world3d-city-mood"]')?.textContent || '').replace(/\s+/g, ' ').trim()
  );

const readDossier = () =>
  driver.cdp.evaluate(() => {
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    return {
      entityId: dossier?.getAttribute('data-entity-id') || '',
      text: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  });

const readActa = () =>
  driver.cdp.evaluate(() => {
    const block = document.querySelector('[data-testid="world3d-acta-diurna"]');
    const lines = Array.from(document.querySelectorAll('[data-testid^="acta-diurna-line-"]')).map((node) =>
      (node.textContent || '').replace(/\s+/g, ' ').trim()
    );
    const dossier = document.querySelector('[data-testid="world3d-dossier"]');
    return {
      present: Boolean(block),
      blocks: document.querySelectorAll('[data-testid="world3d-acta-diurna"]').length,
      text: (block?.innerText || '').replace(/\s+/g, ' ').trim(),
      lines,
      dossierText: (dossier?.innerText || '').replace(/\s+/g, ' ').trim(),
      pendingRows: document.querySelectorAll('[data-testid^="world3d-roster-entity_acta_diurna"]').length,
    };
  });

const selectEntity = async (entityId) => {
  await driver.waitFor(
    (id) => Boolean(document.querySelector(`[data-testid="world3d-roster-${id}"]`)),
    8000,
    40,
    `The roster row for ${entityId} did not mount`,
    [entityId]
  );
  await driver.cdp.evaluate((id) => {
    document.querySelector(`[data-testid="world3d-roster-${id}"]`)?.click();
  }, entityId);
  await driver.waitFor(
    (id) =>
      document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') === id,
    6000,
    40,
    `The dossier did not select ${entityId}`,
    [entityId]
  );
  await sleep(250);
  return readDossier();
};

const ensureWorld = async (label) => {
  await sleep(500);
  if (!(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="world3d-view"]'))))) {
    await driver.clickNavTab(/^3D Imperium$/i);
  }
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-testid="world3d-view"]')),
    9000,
    40,
    `The 3D world did not mount for ${label}`
  );
  await driver.waitFor(
    () => Boolean(document.querySelector('[data-world-canvas]')),
    8000,
    40,
    `The world canvas did not mount for ${label}`
  );
};

const result = { script: 'acta-diurna', steps: [] };

try {
  // -------------------------------------------------------------------------
  // 1) Fresh campaign: live lines from existing state, one new pickable.
  // -------------------------------------------------------------------------
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'magistrate' });
  await ensureWorld('the fresh-campaign board proof');

  const freshCount = await pickableCount();
  assert.equal(freshCount, EXPECTED_PICKABLES, 'the world advertises 45 pickables (44 + the Acta Diurna)');

  const mood0 = await hudMood();
  assert.ok(mood0.length > 20, 'the live HUD mood line is readable');

  const boardDossier = await selectEntity('entity_acta_diurna');
  assert.equal(boardDossier.entityId, 'entity_acta_diurna');
  const fresh = await readActa();
  assert.equal(fresh.present, true, 'the Acta Diurna dossier block is present');
  assert.equal(fresh.blocks, 1, 'there is exactly one Acta Diurna dossier block');
  assert.equal(fresh.lines.length, 4, 'the board posts four lines: mood, war, act, dispatch');
  assert.match(boardDossier.text, /Acta Diurna/, 'the dossier names the board');
  assert.match(boardDossier.text, /Forum Gazette/, 'the dossier carries the Forum Gazette category');
  assert.match(boardDossier.text, /Hostile War: 3/, 'the stat line reads the live Hostile War count');
  assert.match(boardDossier.text, /posted this cycle/i, 'the dossier frames the board as this cycle’s posting');

  assert.equal(fresh.lines[0], mood0, 'line 1 repeats the HUD cityMoodLine word for word');
  assert.equal(
    fresh.lines[1],
    '3 powers stand in Hostile War: Europan Regulatory Directorate, Eurasian Iron Syndicate, Celestial Mandate Directorate.',
    'line 2 repeats cityWarFooting().line word for word'
  );
  assert.match(fresh.lines[2], /^The newest act of the chronicle, cycle 1 — “Trial of Spirit Summons Issued \(§9999\.9999\)”$/);
  assert.match(fresh.lines[3], /^No dispatch waits upon the city’s answer\.$/);
  assert.doesNotMatch(fresh.text, /undefined|null|NaN/, 'the fresh board never prints undefined/null/NaN');
  assert.doesNotMatch(fresh.dossierText, /undefined|null|NaN/, 'the fresh dossier never prints undefined/null/NaN');

  // The board sits in the roster beside the rest of the city, and its row is
  // the only new one: the roster is rendered from worldEntities, so a single
  // matching row proves the one extra entity.
  assert.equal(fresh.pendingRows, 1, 'exactly one roster row carries entity_acta_diurna');

  // -------------------------------------------------------------------------
  // 2) The Veteran Citizen — the crier line replaces the old 2D-plate copy.
  // -------------------------------------------------------------------------
  const veteran = await selectEntity('entity_veteran_citizen');
  assert.match(veteran.text, /crier of the Acta Diurna/, 'the Veteran’s stat line names the crier office');
  assert.match(veteran.text, /Read the Acta and know your city:/, 'the Veteran speaks the crier line');
  assert.ok(veteran.text.includes(mood0), 'the Veteran reads the live mood line');
  assert.ok(
    veteran.text.includes('3 powers stand in Hostile War: Europan Regulatory Directorate, Eurasian Iron Syndicate, Celestial Mandate Directorate.'),
    'the Veteran reads the live war footing'
  );
  assert.ok(
    veteran.text.includes('Trial of Spirit Summons Issued (§9999.9999)'),
    'the Veteran reads the newest chronicle act'
  );
  assert.ok(!/3D portrait from the 2D plate/.test(veteran.text), 'the old production-language copy is gone');
  assert.doesNotMatch(veteran.text, /undefined|null|NaN/, 'the Veteran’s crier line never prints undefined/null/NaN');

  result.steps.push({
    fresh: {
      pickables: freshCount,
      mood: fresh.lines[0],
      war: fresh.lines[1],
      chronicle: fresh.lines[2],
      dispatch: fresh.lines[3],
    },
  });

  // -------------------------------------------------------------------------
  // 3) Seed a hostile save state: blank newest chronicle entry, 300-char
  //    headline, older act, pending dispatches and a resolved newer one.
  // -------------------------------------------------------------------------
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(
    (sel) => Boolean(document.querySelector(sel)),
    6000,
    40,
    'The Save dialog did not open',
    [DIALOG]
  );
  await driver.waitFor(
    (sel) => Array.from(document.querySelectorAll(sel + ' button')).some((b) => /^Load Autosave$/i.test((b.textContent || '').trim())),
    6000,
    40,
    'No Load Autosave action in the Save dialog',
    [DIALOG]
  );

  const seeded = await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return { ok: false, reason: 'no autosave campaign' };

    // A headline of exactly 300 characters, made of whole words.
    const words = [];
    let length = 0;
    let n = 0;
    while (length < 300) {
      const word = `act${String(n).padStart(2, '0')}`;
      const next = length + (words.length ? 1 : 0) + word.length;
      if (next > 300) break;
      words.push(word);
      length = next;
      n += 1;
    }
    const longHeadline = `${words.join(' ')}${'x'.repeat(300 - length)}`;
    if (longHeadline.length !== 300) return { ok: false, reason: `built ${longHeadline.length}` };

    const chronicle = (id, cycle, headline, body = '') => ({
      id,
      cycle,
      tick: 1,
      speakers: ['E2E'],
      kind: 'civic_life',
      headline,
      body,
    });
    camp.polityChronicle = [
      // newest, but blank -> skipped
      chronicle('chron_e2e_blank', 41, '   \n  ', 'E2E_BLANK_BODY'),
      // the first usable act: 300 chars, must be clipped on the board
      chronicle('chron_e2e_long', 37, longHeadline, 'E2E_LONG_BODY'),
      // older act — must not print
      chronicle('chron_e2e_old', 12, 'An older act that must not print', 'E2E_OLD_BODY'),
    ];

    const nationId = camp.nations?.[0]?.id || 'nation_e2e';
    const mkDispatch = (spec) => ({
      id: spec.id,
      kind: 'tribute_demand',
      cycle: spec.cycle,
      expiresCycle: spec.cycle + 2,
      seq: spec.seq,
      source: 'nation',
      actorId: nationId,
      actorName: spec.actorName,
      title: spec.title,
      body: spec.body,
      participants: [
        { kind: 'nation', id: nationId, name: spec.actorName, role: 'actor' },
        { kind: 'nation', id: 'player', name: 'Player', role: 'target' },
      ],
      responses: [
        {
          id: 'resp_pay',
          label: 'Pay the tithe',
          hint: 'HIDDEN_RESPONSE_HINT_E2E',
          requiresDinarii: 0,
          effects: {},
          outcomeText: 'HIDDEN_OUTCOME_TEXT_E2E',
        },
        {
          id: 'resp_refuse',
          label: 'Refuse the tithe',
          hint: 'HIDDEN_RESPONSE_HINT_E2E_2',
          requiresDinarii: 0,
          effects: {},
          outcomeText: 'HIDDEN_OUTCOME_TEXT_E2E_2',
        },
      ],
      status: spec.status,
      chosenResponseId: spec.status === 'resolved' ? 'resp_refuse' : null,
      resolvedCycle: spec.status === 'resolved' ? spec.cycle : null,
      consequenceNote: spec.status === 'resolved' ? 'HIDDEN_CONSEQUENCE_NOTE_E2E' : null,
      chainId: null,
      linkedMissionId: null,
      linkedRouteIds: [],
      seed: spec.seq,
      payload: { nationId, amountDinarii: 120 },
    });

    camp.livingWorld = {
      ...(camp.livingWorld || {}),
      version: 1,
      seq: 60,
      lastStepCycle: 37,
      history: [],
      relations: Array.isArray(camp.livingWorld?.relations) ? camp.livingWorld.relations : [],
      bonds: Array.isArray(camp.livingWorld?.bonds) ? camp.livingWorld.bonds : [],
      dispatches: [
        // older pending first in the array: the board must pick by cycle/seq, not order
        mkDispatch({
          id: 'wd_e2e_old',
          cycle: 30,
          seq: 1,
          title: 'THE_OLDER_DEMAND_E2E',
          actorName: 'OLD_ACTOR_E2E',
          body: 'E2E_OLD_BODY',
          status: 'pending',
        }),
        // newest pending: title + actorName may print; nothing else may
        mkDispatch({
          id: 'wd_e2e_new',
          cycle: 37,
          seq: 5,
          title: 'The harbour tithe',
          actorName: 'Nyx of the Harbour',
          body: 'E2E_HIDDEN_BODY',
          status: 'pending',
        }),
        // newer still, but resolved: not pending, must not print
        mkDispatch({
          id: 'wd_e2e_resolved',
          cycle: 38,
          seq: 6,
          title: 'RESOLVED_TITLE_E2E',
          actorName: 'Resolved Actor E2E',
          body: 'E2E_RESOLVED_BODY',
          status: 'resolved',
        }),
      ],
    };

    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true, longHeadline };
  }, KEY);
  assert.equal(seeded.ok, true, `the save seed failed: ${seeded.reason || ''}`);

  await driver.activateButtonByText(/^Load Autosave$/i, DIALOG);
  await driver.waitFor((sel) => !document.querySelector(sel), 6000, 40, 'The Save dialog did not close after Load Autosave', [DIALOG]);
  await sleep(900);
  await ensureWorld('the seeded-board proof');

  assert.equal(await pickableCount(), EXPECTED_PICKABLES, 'the loaded city still advertises 45 pickables');

  const seededDossier = await selectEntity('entity_acta_diurna');
  const seededBoard = await readActa();
  assert.equal(seededBoard.present, true);
  assert.equal(seededBoard.lines.length, 4, 'four posted lines after the reload');
  assert.match(seededDossier.text, /Hostile War: 3/, 'the war footing survives the reload');

  // Clipped headline: ≤ 140 chars, ends with `…`, cut on a word boundary, cycle 37.
  const actLine = seededBoard.lines[2];
  assert.ok(actLine.includes('cycle 37'), 'the posted act carries the newest usable cycle (37), not the blank 41 or the older 12');
  assert.ok(actLine.startsWith('The newest act of the chronicle, cycle 37 — “'), 'the act line is framed with its cycle');
  const quoted = actLine.split('“')[1]?.split('”')[0] || '';
  assert.ok(quoted.length > 100 && quoted.length <= 140, `the clipped headline fits in 140 chars (got ${quoted.length})`);
  assert.ok(quoted.endsWith('…'), 'the clipped headline ends with an ellipsis');
  const stem = quoted.slice(0, -1);
  assert.ok(seeded.longHeadline.startsWith(stem), 'what is posted is a prefix of the 300-char act');
  assert.equal(seeded.longHeadline.charAt(stem.length), ' ', 'the cut lands on a word boundary');
  assert.ok(!actLine.includes('An older act that must not print'), 'the older chronicle act is not posted');
  assert.ok(!actLine.includes('undefined') && !actLine.includes('null'), 'the clipped act prints no undefined/null');
  assert.doesNotMatch(seededBoard.dossierText, /undefined|null|NaN/, 'the seeded dossier prints no undefined/null/NaN');

  // Newest pending dispatch: title + actorName only.
  const dispatchLine = seededBoard.lines[3];
  assert.equal(
    dispatchLine,
    'Unanswered dispatch: “The harbour tithe” — set by Nyx of the Harbour.',
    'only the newest pending dispatch’s title and actorName are posted'
  );
  for (const hidden of [
    'E2E_HIDDEN_BODY',
    'E2E_OLD_BODY',
    'E2E_RESOLVED_BODY',
    'E2E_LONG_BODY',
    'E2E_BLANK_BODY',
    'HIDDEN_OUTCOME_TEXT_E2E',
    'HIDDEN_CONSEQUENCE_NOTE_E2E',
    'HIDDEN_RESPONSE_HINT_E2E',
    'THE_OLDER_DEMAND_E2E',
    'OLD_ACTOR_E2E',
    'RESOLVED_TITLE_E2E',
    'Resolved Actor E2E',
  ]) {
    assert.equal(seededBoard.dossierText.includes(hidden), false, `the dossier leaks ${hidden}`);
  }
  assert.ok(seededBoard.text.includes('The harbour tithe'), 'the board block shows the pending dispatch title');

  // The Veteran reads the same live lines after the reload (and no hidden text).
  const seededVeteran = await selectEntity('entity_veteran_citizen');
  assert.ok(seededVeteran.text.includes('The harbour tithe'), 'the Veteran reads the live dispatch title');
  assert.ok(seededVeteran.text.includes('Nyx of the Harbour'), 'the Veteran reads the live dispatch actor');
  assert.ok(seededVeteran.text.includes(quoted), 'the Veteran reads the clipped chronicle act');
  assert.ok(!seededVeteran.text.includes('E2E_HIDDEN_BODY'), 'the Veteran never reads the hidden body');
  assert.ok(!seededVeteran.text.includes('HIDDEN_OUTCOME_TEXT_E2E'), 'the Veteran never reads the hidden outcome');

  // Screenshots: the in-world board label, then the dossier block carrying the
  // seeded, clipped act and the newest pending dispatch's title + actor.
  await selectEntity('entity_acta_diurna');
  await sleep(900); // let the roster-triggered camera glide settle on the board
  await driver.cdp.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await sleep(250);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(SHOT, await driver.cdp.captureScreenshot());
  const dossierInView = await driver.cdp.evaluate(() => {
    const node = document.querySelector('[data-testid="world3d-acta-diurna"]');
    if (!node) return false;
    node.scrollIntoView({ block: 'center', behavior: 'instant' });
    return true;
  });
  assert.equal(dossierInView, true, 'the Acta Diurna dossier block can be scrolled into view');
  await sleep(350);
  await writeFile(SHOT_DOSSIER, await driver.cdp.captureScreenshot());

  await driver.clearErrorsAndAssertClean('acta-diurna');

  result.steps.push({
    seeded: {
      headlineChars: seeded.longHeadline.length,
      clipped: quoted,
      clippedChars: quoted.length,
      chronicle: seededBoard.lines[2],
      dispatch: dispatchLine,
      veteranCarriesCrier: true,
    },
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        script: result.script,
        pickables: EXPECTED_PICKABLES,
        fresh: result.steps[0].fresh,
        seeded: result.steps[1].seeded,
        screenshot: path.relative(REPO_ROOT, SHOT),
        dossierScreenshot: path.relative(REPO_ROOT, SHOT_DOSSIER),
      },
      null,
      2
    )
  );
} finally {
  await driver.close();
}
