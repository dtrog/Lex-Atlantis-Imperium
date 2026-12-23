#!/usr/bin/env node
/**
 * Wave 11 — the Eugenecist's Frankenstein cross-breeding cinematic.
 *
 * Proves, in a real browser against the built app, that:
 *   1. "Hybrid w/ Slave" opens the operating-theatre 3D overlay, transfixes
 *      the room (prep → charge → fallen), NAMES THE FALLEN on screen while the
 *      shackled sentient is covered, then lets THE PROGENY rise on the slab;
 *   2. the engine state is real: the slave is consumed, a Sentient Hybrid is
 *      added, DA and ethics/tyranny move, and the lineage survives a reload;
 *   3. "Hybrid w/ Heir" stages the same ritual with the heir's name and role;
 *   4. "Cross-Breed" uses the same theatre for a beast × beast chimera, with
 *      no fallen sentient (both parents survive).
 *
 * Usage:
 *   E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs
 *   CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/eugenics-cinematic.mjs
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'docs', 'screenshots');
const FALLEN_SHOT = path.join(OUT_DIR, 'eugenics-fallen-live.png');
const PROGENY_SHOT = path.join(OUT_DIR, 'eugenics-progeny-live.png');
const SAVE_STORAGE_KEY = 'lex_atlantis_imperium_slots_v2';
const SAVE_DIALOG = '[aria-labelledby="save-load-modal-title"]';
const BEAST_ID = 'beast_molossian_hound';
const SLEEP = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

/**
 * The operating theatre mounts a second full Three.js scene with its own
 * shadow map, so a slow GPU can make a single CDP evaluate exceed the 15s
 * transport timeout. Retry the evaluate before declaring the page dead.
 */
async function evaluateRetry(fnOrExpr, ...args) {
  let lastErr = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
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

/** Click a visible, enabled button whose normalised text matches the regex. */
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

async function ensureBeastDrawer() {
  const isOpen = await driver.cdp.evaluate(
    (id) => Boolean(document.querySelector(`[data-testid="menagerie-actions-${id}"]`)),
    BEAST_ID,
  );
  if (isOpen) return;
  await driver.clickSelector(`[data-testid="menagerie-manage-${BEAST_ID}"]`);
  await waitForCondition(
    (id) => Boolean(document.querySelector(`[data-testid="menagerie-actions-${id}"]`)),
    5000,
    40,
    'The Keeper’s Ledger drawer did not open for Brutus',
    [BEAST_ID],
  );
}

/**
 * W2-DOMUS-GPU-02: the multi-theatre freeze is cumulative — on a loaded host
 * each further Three.js theatre makes the next CDP evaluate time out.  Relaunch
 * the browser between theatres so no single page ever plays more than one; the
 * autosave carries the campaign (and the new pets) across the restart.
 */
async function relaunchAndOpenMenagerie(label) {
  await sleep(900);
  const archiveRaw = await evaluateRetry((key) => localStorage.getItem(key), SAVE_STORAGE_KEY);
  assert.ok(archiveRaw, `The autosave archive must exist before the ${label} browser restart`);
  await driver.relaunchBrowser();
  await driver.resetAndBoot('', { clearStorage: false });
  await evaluateRetry(
    (key, raw) => {
      localStorage.setItem(key, raw);
      return true;
    },
    SAVE_STORAGE_KEY,
    archiveRaw,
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
    `No Quick Resume button after the ${label} relaunch`,
  );
  await clickButtonByText('Quick Resume');
  await sleep(1800);
  const polityShown = await evaluateRetry(() =>
    Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
  );
  if (!polityShown) await driver.clickNavTab(/^Polity$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    8000,
    40,
    `Polity did not show the Arena subtab after the ${label} relaunch`,
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-view-house"]')),
    8000,
    40,
    `The Arena view tabs did not render after the ${label} relaunch`,
  );
  // A plain boot (no ?autostart=1) lands the Arena on its compact Command Deck
  // (`arenaView === 'hub'`), which does not mount the Menagerie panel. The
  // initial seed boots with ?autostart=1 and lands on `all`, so only the
  // relaunched path has to pick the Menagerie tab explicitly.
  await driver.clickSelector('[data-testid="arena-view-house"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-menagerie"]')),
    7000,
    40,
    `The Imperial Menagerie did not render after the ${label} relaunch`,
  );
  await ensureBeastDrawer();
}

/** Snapshot the cinematic DOM at the current phase. */
async function readCinematic() {
  return await evaluateRetry(() => {
    const root = document.querySelector('[data-testid="eugenics-cinematic"]');
    if (!root) return { mounted: false };
    const text = (testid) =>
      (document.querySelector(`[data-testid="${testid}"]`)?.textContent || '').replace(/\s+/g, ' ').trim();
    const close = document.querySelector('[data-testid="eugenics-close"]');
    const wrap = document.querySelector('[data-testid="eugenics-canvas-wrap"]');
    const canvas = wrap?.querySelector('canvas');
    return {
      mounted: true,
      mode: root.getAttribute('data-mode'),
      phase: root.getAttribute('data-phase'),
      title: text('eugenics-cinematic-title'),
      phaseTitle: text('eugenics-phase-title'),
      phaseLine: text('eugenics-phase-line'),
      subjectName: text('eugenics-subject-name'),
      subjectRole: text('eugenics-subject-role'),
      fallenCard: Boolean(document.querySelector('[data-testid="eugenics-fallen-card"]')),
      fallenName: text('eugenics-fallen-name'),
      fallenKicker: text('eugenics-fallen-kicker'),
      fallenLine: text('eugenics-fallen-line'),
      progenyCard: Boolean(document.querySelector('[data-testid="eugenics-progeny-card"]')),
      progenyName: text('eugenics-progeny-name'),
      closeDisabled: close ? close.disabled : null,
      closeLabel: close ? (close.textContent || '').trim() : '',
      eugenicistLoaded: wrap ? wrap.getAttribute('data-eugenicist-loaded') : null,
      shroudLoaded: wrap ? wrap.getAttribute('data-eugenics-shroud-loaded') : null,
      inkLines: Number(wrap?.getAttribute('data-ink-stage-lines') || 0),
      canvas: canvas ? { width: canvas.width, height: canvas.height } : null,
      bodyHasFallen: /THE FALLEN/i.test(
        document.querySelector('[data-testid="eugenics-fallen-card"]')?.textContent || '',
      ),
    };
  });
}

async function waitPhase(phase, timeoutMs, label) {
  await waitForCondition(
    (wanted) =>
      document.querySelector('[data-testid="eugenics-cinematic"]')?.getAttribute('data-phase') === wanted,
    timeoutMs + 22000,
    50,
    `${label}: the cinematic never reached data-phase="${phase}"`,
    [phase],
  );
}

async function waitOverlayGone() {
  await waitForCondition(
    () => !document.querySelector('[data-testid="eugenics-cinematic"]'),
    25000,
    40,
    'The operating-theatre overlay did not close',
  );
  await sleep(350);
}

async function waitOverlayOpen(label) {
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="eugenics-cinematic"]')),
    25000,
    60,
    `${label} did not open the operating theatre`,
  );
}

try {
  console.error('[e2e] boot');
  await driver.resetAndBoot('?autostart=1');
  await sleep(800);

  // ---------------------------------------------------------------- seed through Save & Load
  console.error('[e2e] open save dialog');
  await driver.activateButtonByText(/^Save$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')),
    5000,
    40,
    'Save dialog did not open for the eugenics seed',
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
  const seeded = await driver.cdp.evaluate((key) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const camp = archive?.autosave?.payload?.campaign;
    if (!camp) return 'no autosave campaign';
    camp.researchedTechs = Array.from(new Set([...(camp.researchedTechs || []), 'genetic_splicing']));
    camp.dinarii = Math.max(3200, Number(camp.dinarii) || 0);
    camp.energyStockpile = Math.max(400, Number(camp.energyStockpile) || 0);
    const stats = { might: 34, agility: 42, intellect: 46, charisma: 38, cunning: 31, resilience: 36 };
    camp.slaves = [
      ...(camp.slaves || []).filter((slave) => slave.id !== 'slave_e2e_aelia'),
      {
        id: 'slave_e2e_aelia',
        name: 'Aelia the Bound',
        gender: 'female',
        origin: 'E2E Carthage',
        capturedCycle: 1,
        stats,
        working: false,
        health: 84,
        workRate: 50,
        rations: 'full',
      },
    ];
    camp.dynasty = {
      ...camp.dynasty,
      heirs: [
        ...(camp.dynasty.heirs || []).filter((heir) => heir.id !== 'heir_e2e_caius'),
        {
          id: 'heir_e2e_caius',
          name: 'Caius Corvus',
          gender: 'male',
          stats,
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
    for (const id of ['beast_caspian_panther', 'beast_alpine_wolf']) {
      const beast = (camp.pets || []).find((pet) => pet.id === id);
      if (beast) beast.tamed = true;
    }
    localStorage.setItem(key, JSON.stringify(archive));
    return 'ok';
  }, SAVE_STORAGE_KEY);
  assert.equal(seeded, 'ok', `The autosave seed must succeed (got ${seeded})`);
  await driver.activateButtonByText(/^Load Autosave$/i, SAVE_DIALOG);
  console.error('[e2e] loaded autosave');
  await waitForCondition(
    () => !document.querySelector('[aria-labelledby="save-load-modal-title"]'),
    5000,
    40,
    'Save dialog did not close after loading the seeded autosave',
  );
  await sleep(900);

  // ---------------------------------------------------------------- Menagerie
  console.error('[e2e] open Polity menagerie');
  await driver.clickNavTab(/^Polity$/i);
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')),
    8000,
    40,
    'Polity did not show the Arena subtab after loading the seeded campaign',
  );
  await driver.clickSelector('[data-testid="polity-subtab-arena"]');
  await waitForCondition(
    () => Boolean(document.querySelector('[data-testid="arena-menagerie"]')),
    7000,
    40,
    'The Imperial Menagerie did not render',
  );
  await ensureBeastDrawer();
  console.error('[e2e] drawer open');
  const seedState = await readArchiveCampaign();
  assert.ok(seedState, 'The seeded campaign must be readable from the autosave');
  const seedPets = (seedState.pets || []).length;
  const seedDinarii = seedState.dinarii;

  // ---------------------------------------------------------------- 1. Hybrid w/ Slave
  console.error('[e2e] click Hybrid w/ Slave');
  await clickButtonByText('Hybrid w/ Slave');
  await waitOverlayOpen('Hybrid w/ Slave');
  const prep = await readCinematic();
  console.error('[e2e] prep read', JSON.stringify({ phase: prep.phase, subject: prep.subjectName }));
  assert.equal(prep.mounted, true);
  assert.equal(prep.mode, 'sentient', 'The hybrid path must open the sentient Frankenstein mode');
  assert.equal(prep.phase, 'prep', 'The theatre opens in the binding phase');
  assert.equal(prep.closeDisabled, true, 'Leaving is locked until the progeny is born');
  assert.equal(prep.canvas !== null, true, 'The theatre must mount a live 3D canvas');
  assert.equal(prep.bodyHasFallen, false, 'THE FALLEN must not be shown before the victim is taken');
  assert.match(prep.subjectName, /Aelia/, 'The bound subject card must name the slave');
  await waitForCondition(
    () => {
      const wrap = document.querySelector('[data-testid="eugenics-canvas-wrap"]');
      return (
        wrap?.getAttribute('data-eugenicist-loaded') === '1' &&
        wrap?.getAttribute('data-eugenics-shroud-loaded') === '1'
      );
    },
    6000,
    80,
    'The Eugenecist / Magister or draped shroud GLB did not load into the operating theatre',
  );
  const loaded = await readCinematic();
  assert.equal(loaded.shroudLoaded, '1', 'The draped oxblood shroud GLB must load for the fallen beat');
  if (!driver.swiftshader) {
    assert.ok(loaded.inkLines > 0, 'The Ink Stage Kit must draw contours on the operating theatre');
  }

  await waitPhase('charge', 5000, 'Hybrid w/ Slave');
  console.error('[e2e] charge');
  const charge = await readCinematic();
  assert.match(charge.phaseTitle, /TRANSFUSION/i, 'Phase II must announce the transfusion');

  await waitPhase('fallen', 5000, 'Hybrid w/ Slave');
  console.error('[e2e] fallen');
  const fallen = await readCinematic();
  assert.equal(fallen.fallenCard, true, 'THE FALLEN card must appear when the victim is taken');
  assert.equal(fallen.fallenName, 'Aelia the Bound', 'THE FALLEN card must name the sacrificed slave');
  assert.match(fallen.subjectRole, /slave of the house/i, 'The fallen card carries the slave role');
  assert.equal(fallen.bodyHasFallen, true, 'The page must visibly say THE FALLEN');
  assert.equal(fallen.fallenKicker, 'THE FALLEN', 'The card is THE FALLEN while the body is taken');
  assert.match(fallen.fallenLine, /takes what remains/i, 'The fallen line is present tense while the act is fresh');
  assert.equal(fallen.closeDisabled, true, 'Leaving stays locked during the fallen beat');
  assert.match(fallen.phaseLine, /Aelia the Bound is consumed/i, 'The narrative names who was consumed');
  await sleep(550);
  await writeFile(FALLEN_SHOT, await driver.cdp.captureScreenshot());

  await waitPhase('born', 5000, 'Hybrid w/ Slave');
  console.error('[e2e] born');
  await sleep(900);
  const born = await readCinematic();
  assert.equal(born.fallenCard, true, 'THE FALLEN remains on stage as a memorial at the birth');
  assert.equal(born.fallenName, 'Aelia the Bound');
  assert.equal(born.fallenKicker, 'IN MEMORIAM', 'At birth the fallen card is labelled as a memorial');
  assert.match(born.fallenLine, /took what remained/i, 'The memorial speaks of the consumed in the past tense');
  assert.doesNotMatch(born.fallenLine, /takes what remains/i, 'The birth frame no longer reads the consumed as a live state');
  assert.equal(born.progenyCard, true, 'THE PROGENY card must appear at birth');
  assert.match(born.progenyName, /Sentient Hybrid/, 'The born card names the sentient hybrid');
  assert.equal(born.closeDisabled, false, 'The theatre unlocks the leave button at birth');
  assert.equal(born.phase, 'born');
  await writeFile(PROGENY_SHOT, await driver.cdp.captureScreenshot());

  await waitForCondition(
    (key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      return Boolean(camp && camp.pets?.some((pet) => /Sentient Hybrid/.test(pet.name || '')));
    },
    6000,
    60,
    'The sentient hybrid never persisted to the autosave',
    [SAVE_STORAGE_KEY],
  );
  const afterSlave = await readArchiveCampaign();
  assert.ok(afterSlave, 'The autosave remains readable after the hybrid');
  assert.equal(afterSlave.slaves.some((slave) => slave.id === 'slave_e2e_aelia'), false, 'The slave was consumed');
  assert.equal(afterSlave.pets.length, seedPets + 1, 'Exactly one hybrid was added');
  const firstHybrid = afterSlave.pets[afterSlave.pets.length - 1];
  assert.match(firstHybrid.name, /Sentient Hybrid/, 'The newborn is a Sentient Hybrid');
  assert.equal(firstHybrid.name, born.progenyName, 'The card name matches the persisted hybrid');
  assert.equal(afterSlave.dinarii, seedDinarii - 300, 'The hybrid must cost 300 DA');
  assert.ok(afterSlave.ethicalScore < seedState.ethicalScore, 'The deed lowers ethics');
  assert.match(afterSlave.markusBriefing || '', /Aelia the Bound is no more/i, 'Markus records the fallen');
  await clickButtonByText('Leave the Theatre');
  console.error('[e2e] left slave theatre');
  await waitOverlayGone();

  // ---------------------------------------------------------------- 2. Hybrid w/ Heir
  console.error('[e2e] click Hybrid w/ Heir');
  await relaunchAndOpenMenagerie('Hybrid w/ Heir');
  await clickButtonByText('Hybrid w/ Heir');
  await waitOverlayOpen('Hybrid w/ Heir');
  await waitPhase('fallen', 9000, 'Hybrid w/ Heir');
  const heirFallen = await readCinematic();
  assert.equal(heirFallen.fallenName, 'Caius Corvus', 'THE FALLEN card must name the sacrificed heir');
  assert.match(heirFallen.subjectRole, /heir of the house/i, 'The fallen card carries the heir role');
  assert.match(heirFallen.phaseLine, /Caius Corvus is consumed/i, 'The heir is named as consumed');
  await waitPhase('born', 5000, 'Hybrid w/ Heir');
  console.error('[e2e] heir born');
  await sleep(600);
  await clickButtonByText('Leave the Theatre');
  await waitOverlayGone();
  await waitForCondition(
    (key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      return Boolean(camp && camp.pets?.filter((pet) => /Sentient Hybrid/.test(pet.name || '')).length >= 2);
    },
    6000,
    60,
    'The second (heir) hybrid never persisted to the autosave',
    [SAVE_STORAGE_KEY],
  );
  const afterHeir = await readArchiveCampaign();
  assert.equal(afterHeir.dynasty.heirs.some((heir) => heir.id === 'heir_e2e_caius'), false, 'The heir was consumed');
  assert.equal(afterHeir.pets.length, seedPets + 2, 'A second hybrid was added');

  // ---------------------------------------------------------------- 3. Cross-Breed (beast × beast)
  console.error('[e2e] click Cross-Breed');
  await relaunchAndOpenMenagerie('Cross-Breed');
  await clickButtonByText('Cross-Breed');
  await waitOverlayOpen('Cross-Breed');
  const crossPrep = await readCinematic();
  assert.equal(crossPrep.mode, 'beast', 'Cross-Breed must open the beast × beast mode');
  await waitPhase('fallen', 9000, 'Cross-Breed');
  const crossFallen = await readCinematic();
  assert.equal(crossFallen.fallenCard, false, 'No sentient is spent in a beast × beast cross-breed');
  assert.equal(crossFallen.bodyHasFallen, false, 'THE FALLEN must not be shown for beast × beast');
  await waitPhase('born', 5000, 'Cross-Breed');
  await sleep(600);
  const crossBorn = await readCinematic();
  const crossBornCampaign = await readArchiveCampaign();
  console.error(
    '[e2e] cross born pets',
    JSON.stringify(crossBornCampaign.pets.map((pet) => pet.name).slice(-5)),
    'dinarii',
    crossBornCampaign.dinarii,
  );
  assert.equal(crossBorn.progenyCard, true, 'The chimera card must appear at birth');
  assert.match(crossBorn.progenyName, /Chimera/, 'The beast × beast progeny is a Chimera');
  await clickButtonByText('Leave the Theatre');
  console.error('[e2e] clicked leave cross theatre');
  await waitOverlayGone();
  console.error('[e2e] left cross theatre');
  await waitForCondition(
    (key) => {
      const archive = JSON.parse(localStorage.getItem(key) || 'null');
      const camp = archive?.autosave?.payload?.campaign;
      return Boolean(camp && camp.pets?.some((pet) => /^Chimera/.test(pet.name || '')));
    },
    6000,
    60,
    'The chimera never persisted to the autosave',
    [SAVE_STORAGE_KEY],
  );
  const finalState = await readArchiveCampaign();
  assert.equal(finalState.pets.length, seedPets + 3, 'The cross-bred chimera was added');
  assert.ok(finalState.dinarii <= seedDinarii - 300 - 300 - 350, 'Both hybrids and the cross-breed cost their price');
  assert.equal(finalState.dynasty.heirs.length, (seedState.dynasty.heirs || []).length - 1, 'Only the heir was consumed');

  const result = {
    ok: true,
    seed: { pets: seedPets, dinarii: seedDinarii, ethics: seedState.ethicalScore, slave: 'Aelia the Bound', heir: 'Caius Corvus' },
    slave: {
      prep: { phase: prep.phase, subjectName: prep.subjectName, subjectRole: prep.subjectRole, closeDisabled: prep.closeDisabled },
      charge: { phaseTitle: charge.phaseTitle },
      fallen: {
        phaseTitle: fallen.phaseTitle,
        fallenName: fallen.fallenName,
        subjectRole: fallen.subjectRole,
        phaseLine: fallen.phaseLine,
        closeDisabled: fallen.closeDisabled,
        eugenicistLoaded: fallen.eugenicistLoaded,
        canvas: fallen.canvas,
      },
      born: {
        phase: born.phase,
        fallenName: born.fallenName,
        progenyName: born.progenyName,
        fallenCard: born.fallenCard,
        progenyCard: born.progenyCard,
        closeDisabled: born.closeDisabled,
        eugenicistLoaded: born.eugenicistLoaded,
      },
      persisted: { name: firstHybrid.name, species: firstHybrid.species, costDelta: seedDinarii - afterSlave.dinarii, ethicsDelta: afterSlave.ethicalScore - seedState.ethicalScore, slavesLeft: afterSlave.slaves.length },
    },
    heir: {
      fallenName: heirFallen.fallenName,
      subjectRole: heirFallen.subjectRole,
      phaseLine: heirFallen.phaseLine,
      heirsLeft: afterHeir.dynasty.heirs.length,
      hybridCount: afterHeir.pets.filter((pet) => /Sentient Hybrid/.test(pet.name || '')).length,
    },
    crossbreed: {
      mode: crossPrep.mode,
      fallenCardAtFallen: crossFallen.fallenCard,
      progenyName: crossBorn.progenyName,
      pets: finalState.pets.length,
      dinarii: finalState.dinarii,
    },
    screenshots: { fallen: FALLEN_SHOT, progeny: PROGENY_SHOT },
  };
  console.log(JSON.stringify(result, null, 2));
  await driver.clearErrorsAndAssertClean('eugenics-cinematic');
} finally {
  await driver.close();
}
