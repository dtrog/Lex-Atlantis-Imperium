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

// W2-LORE-91-01 — what the bronze face is actually cut with (set by the view
// when the CanvasTexture is painted from actaDiurnaInscription).
const readActaFace = () =>
  driver.cdp.evaluate(() => {
    const host = document.querySelector('[data-world-canvas]');
    const raw = host?.getAttribute('data-acta-face-lines') || '';
    let lines = [];
    try {
      lines = JSON.parse(raw);
    } catch {
      lines = [];
    }
    return { key: host?.getAttribute('data-acta-face-key') || '', lines };
  });

// Projected label-card QA for the captured Acta frame (world-label-legibility
// probe, extended with venue card rects + venueOverlaps for W2-LORE-91-01).
const readLabelQa = () =>
  driver.cdp.evaluate(() => {
    const qa = typeof window.__lexWorldLabelQa === 'function' ? window.__lexWorldLabelQa() : null;
    if (!qa) return null;
    return {
      labels: qa.labels,
      venueLabels: qa.venueLabels || [],
      venueOverlaps: qa.venueOverlaps || [],
      otherLabels: qa.otherLabels || [],
      actaFaceRect: qa.actaFaceRect || null,
      camera: qa.camera,
      canvas: qa.canvas,
    };
  });

const clipWords = (text, max) => {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  let cut = clean.slice(0, max - 1);
  if (clean[max - 1] !== ' ') {
    const space = cut.lastIndexOf(' ');
    if (space > 0) cut = cut.slice(0, space);
  }
  return `${cut.replace(/[\s,;:.–—-]+$/u, '')}…`;
};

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
  assert.match(boardDossier.text, /Acta Diurna · Cycle 1/i, 'F-04: the header stamps the printed act’s own cycle');
  assert.equal(/posted this cycle/i.test(boardDossier.text), false, 'F-04: no “Posted this cycle” stamp remains');

  // W2-LORE-91-01 — the bronze face is cut from actaDiurnaInscription: cycle +
  // newest act, war footing, pending dispatch (or its authored fallback).
  const freshFace = await readActaFace();
  const freshFaceLines = [
    'CYCLE 1 — “Trial of Spirit Summons Issued (§9999.9999)”',
    'HOSTILE WAR · 3 POWERS',
    'No dispatch waits upon the city’s answer.',
  ];
  assert.deepEqual(freshFace.lines, freshFaceLines, 'the bronze face carries the three live cut lines');
  assert.ok(freshFaceLines.every((line) => line.length <= 56), 'each cut line fits the 56-char bronze measure');
  assert.equal(freshFace.key, freshFaceLines.join('\n'), 'the face key is the three lines joined');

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
  assert.match(seededDossier.text, /Acta Diurna · Cycle 37/i, 'F-04: the header stamps the printed entry’s cycle (37)');
  assert.equal(/posted this cycle/i.test(seededDossier.text), false, 'F-04: the seeded header never says “Posted this cycle”');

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

  // W2-LORE-91-01 — after the reload the bronze has been re-cut to the seeded
  // record: cycle 37 + the 43-char-clipped act, the same war footing, and the
  // pending dispatch's title + actor within 56 chars (never its hidden body).
  const seededFace = await readActaFace();
  const faceAct = `CYCLE 37 — “${clipWords(seeded.longHeadline, 43)}”`;
  const seededFaceLines = [
    faceAct,
    'HOSTILE WAR · 3 POWERS',
    'UNANSWERED — “The harbour tithe” — Nyx of the Harbour',
  ];
  assert.deepEqual(seededFace.lines, seededFaceLines, 'the bronze face is re-cut from the seeded record');
  assert.ok(seededFaceLines.every((line) => line.length <= 56), 'every seeded cut line fits the 56-char measure');
  assert.equal(seededFace.key, seededFaceLines.join('\n'), 'the face key follows the new lines');
  assert.notEqual(seededFace.key, freshFace.key, 'the accent changes when the record changes');
  assert.ok(faceAct.endsWith('…”'), 'the face clips the chronicle act with an ellipsis');
  assert.equal(seeded.longHeadline.charAt(faceAct.length - 14), ' ', 'the face cut lands on a word boundary');
  for (const hidden of ['E2E_HIDDEN_BODY', 'HIDDEN_OUTCOME_TEXT_E2E', 'THE_OLDER_DEMAND_E2E']) {
    assert.equal(seededFace.key.includes(hidden), false, `the bronze face never receives ${hidden}`);
  }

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

  // W2-LORE-91-01: the captured frame is framed on the board and carries zero
  // overlapping venue-label boxes (positive-area intersection, the same
  // metric as world-label-legibility.mjs). No label card sits on the bronze
  // reading face, and the face fills a good part of the frame.
  const frameQa = await readLabelQa();
  assert.ok(frameQa, 'the world label QA probe is available for the captured frame');
  assert.ok(
    Math.abs(frameQa.camera.target[0] - 2.9) < 0.01 && Math.abs(frameQa.camera.target[2] - 8.95) < 0.01,
    'the Acta roster click frames the board as its camera target'
  );
  assert.ok(frameQa.camera.position[2] < 8.95 - 2.5, 'the Acta camera stands north of the reading face');
  const faceRect = frameQa.actaFaceRect;
  assert.ok(faceRect, 'the QA probe projects the Acta reading face');
  const faceW = faceRect.right - faceRect.left;
  const faceH = faceRect.bottom - faceRect.top;
  assert.ok(
    faceW >= frameQa.canvas.width * 0.3 && faceH >= frameQa.canvas.height * 0.25,
    `the Acta face fills the frame (${Math.round(faceW)}×${Math.round(faceH)} px of ${frameQa.canvas.width}×${frameQa.canvas.height})`
  );
  assert.ok(
    Math.abs((faceRect.left + faceRect.right) / 2 - frameQa.canvas.width / 2) < frameQa.canvas.width * 0.12 &&
      Math.abs((faceRect.top + faceRect.bottom) / 2 - frameQa.canvas.height / 2) < frameQa.canvas.height * 0.15,
    'the Acta face is centred in the frame'
  );
  const cardCollides = (a, b) =>
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const drawnVenues = frameQa.venueLabels.filter((label) => label.visible && label.onScreen);
  assert.ok(drawnVenues.length >= 1, 'the Libitinarius venue card beside the board is not withdrawn');
  for (let i = 0; i < drawnVenues.length; i += 1) {
    for (let j = i + 1; j < drawnVenues.length; j += 1) {
      const a = drawnVenues[i];
      const b = drawnVenues[j];
      const overlapW = Math.min(a.rectPx.right, b.rectPx.right) - Math.max(a.rectPx.left, b.rectPx.left);
      const overlapH = Math.min(a.rectPx.bottom, b.rectPx.bottom) - Math.max(a.rectPx.top, b.rectPx.top);
      assert.equal(
        overlapW > 0 && overlapH > 0,
        false,
        `venue cards ${a.title} and ${b.title} overlap by ${overlapW.toFixed(1)}×${overlapH.toFixed(1)} px`
      );
    }
  }
  assert.deepEqual(frameQa.venueOverlaps, [], 'zero overlapping venue-label boxes in the captured Acta frame');
  for (const label of drawnVenues) {
    assert.equal(cardCollides(label.rectPx, faceRect), false, `venue card ${label.title} does not cover the Acta face`);
  }
  const onScreenOther = frameQa.otherLabels.filter((label) => label.visible && label.onScreen);
  for (const label of onScreenOther) {
    assert.equal(cardCollides(label.rectPx, faceRect), false, `“${label.title}” label does not sit on the Acta face`);
  }
  const frameVenues = drawnVenues.map((label) => label.title);
  const frameOtherCards = onScreenOther.map((label) => label.title);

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

  // W2-PROP-04 — a seeded arena verdict ("slay") reaches the board as its
  // newest act: the one-line verdictActa wording, ≤140 chars, naming the
  // fallen opponent. Re-seed it as the newest chronicle entry and reload
  // through the real Load Autosave path so the board reads it.
  const VERDICT_HEADLINE = 'The arena claims Decimus Varro — the crowd bays for Aurelia Vex';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(
    (sel) => Boolean(document.querySelector(sel)),
    6000,
    40,
    'The Save dialog did not open for the verdict seed',
    [DIALOG]
  );
  const verdictSeeded = await driver.cdp.evaluate(({ key, headline }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return { ok: false, reason: 'no autosave campaign' };
    camp.polityChronicle = [
      {
        id: 'arena_verdict_e2e_slay',
        cycle: 38,
        tick: 1,
        speakers: ['The Praeco', 'The Tiers'],
        kind: 'arena',
        headline,
        body: 'E2E_VERDICT_BODY',
      },
      ...(Array.isArray(camp.polityChronicle) ? camp.polityChronicle : []),
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    return { ok: true };
  }, { key: KEY, headline: VERDICT_HEADLINE });
  assert.equal(verdictSeeded.ok, true, `the verdict seed failed: ${verdictSeeded.reason || ''}`);

  await driver.activateButtonByText(/^Load Autosave$/i, DIALOG);
  await driver.waitFor(
    (sel) => !document.querySelector(sel),
    6000,
    40,
    'The Save dialog did not close after the verdict seed reload',
    [DIALOG]
  );
  await sleep(900);
  await ensureWorld('the seeded arena-verdict board');
  await selectEntity('entity_acta_diurna');
  const verdictBoard = await readActa();
  assert.equal(verdictBoard.present, true, 'the Acta Diurna block is present after the verdict reload');
  assert.equal(verdictBoard.lines.length, 4, 'four posted lines after the verdict reload');
  const verdictLine = verdictBoard.lines[2];
  assert.ok(verdictLine.includes('cycle 38'), 'the seeded arena verdict is the newest act (cycle 38)');
  assert.ok(
    verdictLine.includes(`“${VERDICT_HEADLINE}”`),
    'the board prints the verdictActa headline verbatim'
  );
  assert.ok(VERDICT_HEADLINE.length <= 140, 'the verdict act fits the Acta measure');
  assert.ok(VERDICT_HEADLINE.includes('Decimus Varro'), 'the verdict act names the fallen victim');
  assert.ok(!verdictBoard.dossierText.includes('E2E_VERDICT_BODY'), 'the board never leaks the act body');

  // W2-LORE-98-01 — the bronze face speaks the verdict as a whole sentence
  // (victim named once, no ellipsis) and the Veteran repeats its belief line.
  const verdictFace = await readActaFace();
  const verdictFaceLine = 'CYCLE 38 — “The arena claims Decimus Varro”';
  assert.equal(verdictFace.lines[0], verdictFaceLine, 'the bronze face carries the short verdict face');
  assert.ok(verdictFace.lines[0].length <= 56, 'the verdict face fits the 56-char measure');
  assert.ok(!verdictFace.lines.some((line) => line.includes('…')), 'the verdict face is cut by word, never elided');
  assert.equal((verdictFaceLine.match(/Decimus Varro/g) || []).length, 1, 'the victim is named once on the face');
  assert.equal(verdictFaceLine.includes('Aurelia Vex'), false, 'the fighter is not named on the bronze face');
  assert.equal(verdictFace.key, verdictFace.lines.join('\n'), 'the face key follows the verdict lines');
  const verdictVeteran = await selectEntity('entity_veteran_citizen');
  assert.ok(
    verdictVeteran.text.includes('The city holds its breath; fear rises in the Forum.'),
    'the Veteran adds the verdict belief line to the crier blurb'
  );
  assert.ok(!verdictVeteran.text.includes('trust rises in the Forum'), 'only the landed verdict belief is quoted');
  assert.ok(!verdictVeteran.text.includes('resentment rises in the Forum'), 'the other verdict beliefs stay out of the blurb');
  await selectEntity('entity_acta_diurna');

  await driver.clearErrorsAndAssertClean('acta-diurna');

  result.steps.push({
    seeded: {
      headlineChars: seeded.longHeadline.length,
      clipped: quoted,
      clippedChars: quoted.length,
      chronicle: seededBoard.lines[2],
      dispatch: dispatchLine,
      veteranCarriesCrier: true,
      faceLines: seededFace.lines,
      verdictLine,
      frameVenues,
      frameOtherCards,
      faceRectPx: [Math.round(faceW), Math.round(faceH)],
      venueOverlaps: frameQa.venueOverlaps.length,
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
