#!/usr/bin/env node
/**
 * Wave-two combined live playtest.
 *
 * One browser session: a fresh vetting campaign enters the optional Trial of the Thumb
 * from the 3D world, places the one-shot house ticket, wins nonlethally, chooses the
 * humiliation thumb, returns to the inquiry guide and persists its ledger. Then a versioned
 * seeded autosave lets the same session inspect the live ward dossier, the Eugenics arena
 * numbers for Legion / Venator / Oracle, and finally seals the Unwritten Name on the
 * Council. Seeds isolate slices; the trial itself is played from fresh storage.
 *
 * Run: E2E_CHROME_NO_SANDBOX=1 node tests/e2e/wave-two-playtest.mjs
 */
import assert from 'node:assert/strict';
import { writeFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';
import { openWorldTravel } from './world-travel.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SHOT = (name) => path.join(HERE, '..', '..', 'docs', 'screenshots', name);
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_e2e_wave2';
let driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
const HANDOFF = path.join(HERE, '.wave-two-playtest-handoff.json');
const wait = (fn, ms, msg, args = [], poll = 80) => driver.waitFor(fn, ms, poll, msg, args);
// A long arena teardown can leave headless Chrome's GPU channel stuck, so the
// combined proof launches a second fresh renderer from the persisted trial
// ledger. Retry only CDP transport timeouts, like the passing veil proof.
let rawEvaluate = driver.cdp.evaluate.bind(driver.cdp);
const retryEvaluate = async (fnOrExpr, ...args) => {
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try { return await rawEvaluate(fnOrExpr, ...args); }
    catch (err) {
      lastErr = err;
      if (!/CDP call timed out|CDP WebSocket closed/.test(String(err?.message))) throw err;
      await sleep(300);
    }
  }
  throw lastErr;
};
driver.cdp.evaluate = retryEvaluate;
const capture = async (name) => {
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try { await writeFile(SHOT(name), await driver.cdp.captureScreenshot()); return; }
    catch (err) { lastErr = err; if (!/CDP call timed out|CDP WebSocket closed/.test(String(err?.message))) throw err; await sleep(400); }
  }
  throw lastErr;
};
const readAutosave = () => driver.cdp.evaluate((key) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign || null; } catch { return null; }
}, KEY);
const result = { script: 'wave-two-playtest', steps: [] };
let phase = 'boot';

try {
  phase = 'fresh campaign enters the optional trial from the 3D arena';
  await driver.resetAndBoot('?autostart=1', { unlockStage: 'vetting' });
  await sleep(500);
  await driver.navigateToWorld3D();
  await openWorldTravel(driver);
  await driver.clickButton(/Gladiator Arena Fight/i);
  await sleep(700);
  await wait(() => Boolean(document.querySelector('[data-testid="world3d-launch-arena-trial"]')), 7000, 'vetting world prompt did not offer the trial');
  await driver.clickSelector('[data-testid="world3d-launch-arena-trial"]');
  await driver.waitForCombatArenaReady();
  await wait(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); return r?.getAttribute('data-arena-trial') === 'true' && r?.getAttribute('data-arena-theatre') === 'true'; }, 10000, 'trial did not open in the full theatre');
  await wait(() => Boolean(document.querySelector('[data-testid="arena-trial-coach"]')), 6000, 'trial coach did not show');
  const opened = await driver.cdp.evaluate(() => {
    const r = document.querySelector('[data-testid="combat-arena-3d"]');
    const s = r?.querySelector('[data-testid="arena-stage"]')?.getBoundingClientRect();
    return { trial: r?.getAttribute('data-arena-trial'), theatre: r?.getAttribute('data-arena-theatre'), coach: r?.getAttribute('data-arena-trial-coach'), stage: s ? [Math.round(s.width), Math.round(s.height)] : null, scroll: r ? [r.scrollHeight, r.clientHeight] : null };
  });
  assert.equal(opened.trial, 'true');
  assert.equal(opened.theatre, 'true');
  assert.equal(opened.coach, 'available');
  assert.ok(opened.stage && opened.stage[0] >= 1300 && opened.stage[1] >= 700, 'trial does not use the full arena: ' + JSON.stringify(opened.stage));
  assert.equal(opened.scroll && opened.scroll[0], opened.scroll && opened.scroll[1], 'trial opens without page scroll');
  await driver.clickSelector('[data-testid="arena-trial-coach"]');
  await wait(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-trial-coach') === 'placed', 5000, 'one-shot house ticket was not placed');
  await wait(() => Number(document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-elapsed') || 0) > 250, 12000, 'trial clock did not start');
  if (await driver.cdp.evaluate(() => document.querySelector('[data-testid="spectacle-speed"]')?.getAttribute('data-speed')) === '1') await driver.clickSelector('[data-testid="spectacle-speed"]');
  await wait(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); return r?.getAttribute('data-combat-phase') === 'victory' && r?.getAttribute('data-arena-overlay') === 'verdict'; }, 120000, 'trial never auto-opened its terminal verdict', [], 180);
  await sleep(300);
  const terminal = await driver.cdp.evaluate(() => { const r = document.querySelector('[data-testid="combat-arena-3d"]'); const v = r?.querySelector('[data-testid="spectacle-verdict"]'); const slay = r?.querySelector('[data-testid="spectacle-verdict-slay"]'); return { overlay:r?.getAttribute('data-arena-overlay'), trial:v?.getAttribute('data-trial'), slayDisabled:Boolean(slay?.disabled), text:(v?.innerText || '').replace(/\s+/g, ' ').trim() }; });
  assert.equal(terminal.trial, 'true');
  assert.equal(terminal.slayDisabled, true, 'a trial refuses the slay thumb');
  assert.match(terminal.text.replace(/\s+/g, ' '), /nonlethal/i);
  await driver.clickSelector('[data-testid="spectacle-verdict-humiliate"]');
  await wait(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'strike', 6500, 'trial mockery never reached its strike');
  await wait(() => document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-arena-humiliation') === 'none', 15000, 'trial mockery never restored');
  await sleep(300);
  await driver.clickSelector('[data-testid="arena-theatre-return"]');
  await wait(() => !document.querySelector('[data-testid="combat-arena-3d"]'), 9000, 'trial did not close back to the world');
  await wait(() => Boolean(document.querySelector('[data-testid="guided-next-step"]')), 8000, 'inquiry guide did not return after trial');
  const guide = await driver.cdp.evaluate(() => (document.querySelector('[data-testid="guided-next-step"]')?.innerText || '').replace(/\s+/g, ' ').trim());
  assert.match(guide, /Answer Examinator-III \(0\/4 Inquiries\)/i);
  assert.doesNotMatch(guide, /Trial of the Thumb/i);
  await driver.activateButtonByText(/^Save$/i);
  await wait((s) => Boolean(document.querySelector(s)), 5000, 'Save dialog missing', [DIALOG], 40);
  const afterTrial = await readAutosave();
  assert.deepEqual(afterTrial.vetting.arenaTrial, { completed: true, verdict: 'humiliated', cycle: afterTrial.cycle });
  assert.equal(afterTrial.vetting.completed, false, 'a trial does not complete vetting');
  result.steps.push({ id:'trial', opened, terminal:{ trial:terminal.trial, slayDisabled:terminal.slayDisabled, nonlethal:true }, returnedToInquiry:true, persistedTrial:afterTrial.vetting.arenaTrial });
  console.log('TRIAL PASS', JSON.stringify(result.steps[0]));

  // The arena proof above leaves headless Chrome's GPU channel unusable for a
  // second heavy world. Fresh processes let the remaining slices use a clean
  // renderer; the only state carried across is the real persisted trial ledger.
  await writeFile(HANDOFF, JSON.stringify(afterTrial));
  console.log('TRIAL HANDOFF SAVED; closing the used arena renderer');
  await driver.close();
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
  rawEvaluate = driver.cdp.evaluate.bind(driver.cdp);
  driver.cdp.evaluate = retryEvaluate;
  phase = 'fresh renderer begins from the persisted trial ledger';
  console.log('FRESH CHROME starts on the same test profile lineage');
  await driver.resetAndBoot('?autostart=1');
  await sleep(1000);
  await driver.activateButtonByText(/^Save$/i);
  await wait((s) => Boolean(document.querySelector(s)), 5000, 'Save dialog missing in the doctrine renderer', [DIALOG], 40);
  phase = 'seed advanced doctrine fixture into the same session';
  const seeded = await driver.cdp.evaluate((key, heirId, baseCampaign, dialog) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    if (!archive?.autosave?.payload) return 'no autosave slot';
    if (!baseCampaign) return 'no trial handoff';
    archive.autosave.payload.campaign = baseCampaign;
    const camp = archive.autosave.payload.campaign;
    camp.vetting = camp.vetting || {};
    camp.vetting.duelWon = true;
    camp.vetting.completed = true;
    camp.vetting.passedInquiryIds = (camp.vetting.inquiries || []).map((i) => i.id);
    camp.unlockedOfficeIds = Array.from(new Set([...(camp.unlockedOfficeIds || []), 'aspirans', 'civis', 'legifer', 'consiliarius_ethicorum', 'eugenicist', 'psychiatrist']));
    camp.currentOfficeId = 'eugenicist';
    camp.officePractices = {};
    camp.cycle = 5;
    camp.dominance = Math.max(52, camp.dominance || 52);
    camp.dinarii = 1000;
    camp.energyStockpile = 100;
    camp.ethicalScore = 0;
    camp.imperialSuspicion = 10;
    camp.stateControl = 10;
    camp.markusDispleasure = 20;
    camp.endingReached = false;
    camp.alignment = { tyranny:0, shadow:0, symbiosis:0, ethicalDebt:0, ...(camp.alignment || {}), shadow:0 };
    camp.markusAttention = { tier:2, noticeCount:2, lastTutorCycle:4, seenLineIds:[], ...(camp.markusAttention || {}), takenOver:true };
    camp.markusTakeover = { cycle:5, previousCompanionId:camp.profile?.companionId || 'sentinel' };
    camp.profile = { ...(camp.profile || {}), companionId:'markus' };
    camp.deeds = Array.isArray(camp.deeds) ? camp.deeds : [];
    camp.polityChronicle = Array.isArray(camp.polityChronicle) ? camp.polityChronicle : [];
    camp.chanceryVeils = [];
    const inmate = (id, name, psychState) => ({ id, name, originKind:'citizen', originId:'cit_'+id, psyche:50, disorder:'Asylum Melancholy', criminalRecord:30, institutionalized:true, enslaved:false, tortured:false, committedCycle:1, psychState });
    camp.asylumInmates = [inmate('wave2_feral','Tullus Brand','feral'), inmate('wave2_serene','Livia Calm','serene'), inmate('wave2_steady','Appius Steady','steady')];
    const s = { might:5, agility:5, intellect:5, charisma:5, cunning:5, resilience:5 };
    camp.slaves = [{ id:'wave2_slave', name:'Gaius Atlas', gender:'male', origin:'Captive', capturedCycle:1, stats:s, working:false, health:80, workRate:40, rations:'full', geneticTier:0 }];
    const heir = { id:heirId, name:'Sexta Vex', gender:'female', stats:{ might:6, agility:6, intellect:5, charisma:5, cunning:4, resilience:5 }, generation:2, bornCycle:0, ageCycles:4, parentSpouseName:'Livia Vex', inheritedTraitIds:[], potentialStats:{}, doctrineFocus:'Martial', isDesignatedHeir:false, tutoringLevel:0, affinity:40, politicalStance:'Civic Reform', autonomyMood:'Harmonious', willingToJoinMission:true, psyche:100, madchen:{ enrolled:true, trainingCycles:4, graduated:true, firstBloodCycle:5, bloodlust:50, heat:0, operations:[] } };
    camp.dynasty = { ...(camp.dynasty || {}), heirs:[...(((camp.dynasty || {}).heirs) || []).filter((h) => h.id !== heirId), heir] };
    const box = document.querySelector(dialog);
    const loadBtn = Array.from(box ? box.querySelectorAll('button') : []).find((b) => /^Load Autosave$/i.test((b.textContent || '').trim()));
    if (!loadBtn) return 'Load Autosave button missing';
    if (loadBtn.disabled) return 'Load Autosave disabled';
    localStorage.setItem(key, JSON.stringify(archive));
    // Write and click in one synchronous turn: the fresh-boot 700ms autosave cannot race.
    loadBtn.click();
    return { ward:camp.asylumInmates.map((i) => i.psychState), slave:camp.slaves[0].id, dinarii:camp.dinarii, cycle:camp.cycle, heir:heir.name, trial:camp.vetting?.arenaTrial || null };
  }, KEY, HEIR_ID, afterTrial, DIALOG);
  if (typeof seeded === 'string') throw new Error('seed failed: ' + seeded);
  assert.equal(seeded.cycle, 5);
  assert.deepEqual(seeded.trial, { completed:true, verdict:'humiliated', cycle:1 }, 'the real trial ledger survives the renderer handoff');
  await wait((s) => !document.querySelector(s), 5000, 'Save dialog did not close after loading the advanced fixture', [DIALOG], 40);
  console.log('LOADED advanced fixture built on the real trial ledger, fresh renderer');
  await sleep(2200);

  phase = 'ward reads back in the live Asylum dossier';
  console.log('NAVIGATING to 3D after seeded load');
  await driver.navigateToWorld3D();
  console.log('NAVIGATED, settling before travel');
  await sleep(800);
  console.log('OPENING travel');
  await openWorldTravel(driver);
  console.log('CLICKING asylum landmark');
  await driver.clickSelector('[data-testid="world3d-landmark-asylum"]');
  console.log('WAITING for asylum dossier');
  await wait(() => document.querySelector('[data-testid="world3d-dossier"]')?.getAttribute('data-entity-id') === 'entity_asylum', 16000, 'Asylum dossier did not select');
  const wardDossier = await driver.cdp.evaluate(() => (document.querySelector('[data-testid="world3d-dossier"]')?.innerText || '').replace(/\s+/g, ' ').trim());
  assert.match(wardDossier, /Inmates held: 3 · feral 1 · serene 1 · steady 1 · Panopticon ward · Medicus Animi on duty/);
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="world3d-dossier"]')?.scrollIntoView({ block: 'center' }));
  await sleep(450);
  await capture('wave-two-ward-live.png');
  result.steps.push({ id:'ward', text:'Inmates held: 3 · feral 1 · serene 1 · steady 1 · Panopticon ward · Medicus Animi on duty', screenshot:'wave-two-ward-live.png' });
  console.log('WARD PASS', JSON.stringify(result.steps[result.steps.length - 1]));

  phase = 'Eugenics preview reads the sand in the live office panel';
  const openOffice = await driver.cdp.evaluate(() => { document.querySelector('[data-testid="nav-tab-polity"]')?.click(); return true; });
  assert.equal(openOffice, true);
  await wait(() => Boolean(document.querySelector('[data-testid="polity-subtab-arena"]')), 5000, 'Polity Arena subtab missing');
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="polity-subtab-arena"]')?.click());
  await wait(() => Boolean(document.querySelector('[data-testid="office-practices"]')), 7000, 'office practices panel missing');
  await driver.cdp.evaluate(() => { const t = document.querySelector('[data-testid="office-practice-toggle-eugenicist"]'); if (t?.getAttribute('aria-expanded') !== 'true') t?.click(); document.querySelector('[data-testid="office-practices"]')?.scrollIntoView({ block:'start' }); });
  await wait(() => Boolean(document.querySelector('[data-testid="office-eugenicist-outcome-preview"]')), 5000, 'eugenics outcome preview did not appear');
  await sleep(250);
  const strainText = await driver.cdp.evaluate(() => (document.querySelector('[data-testid="office-eugenicist-outcome-preview"]')?.innerText || '').replace(/\s+/g, ' ').trim());
  assert.match(strainText, /on the sand: .*→.*\(\+1 armour\) · current strain: Unrefined/, 'Legion armour preview missing: ' + strainText);
  assert.match(strainText, /\(\+1 move\) · current strain: Unrefined/, 'Venator move preview missing: ' + strainText);
  assert.match(strainText, /\(no strain trait: Lucid is its axis\) · current strain: Unrefined/, 'Oracle Lucid preview missing: ' + strainText);
  await capture('wave-two-strain-live.png');
  result.steps.push({ id:'strain', previewMatches:['+1 armour','+1 move','Lucid is its axis'], currentStrain:'Unrefined', screenshot:'wave-two-strain-live.png' });
  console.log('STRAIN PASS', JSON.stringify(result.steps[result.steps.length - 1]));

  phase = 'Council seals the Unwritten Name and records its arithmetic';
  await driver.cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-council"]')?.click());
  await wait(() => Array.from(document.querySelectorAll('[role="tab"]')).some((b) => /Shadow Politics/i.test(b.textContent || '')), 6000, 'Shadow Politics subtab missing');
  await driver.cdp.evaluate(() => Array.from(document.querySelectorAll('[role="tab"]')).find((b) => /Shadow Politics/i.test(b.textContent || ''))?.click());
  await wait(() => Boolean(document.querySelector('[data-testid="chancery-veil-offer"]')), 10000, 'veil offer missing');
  const before = await driver.cdp.evaluate(() => { const offer=document.querySelector('[data-testid="chancery-veil-offer"]'); const seal=document.querySelector('[data-testid="chancery-veil-seal"]'); return { offer:(offer?.textContent||'').replace(/\s+/g,' ').trim(), disabled:Boolean(seal?.disabled) }; });
  assert.match(before.offer, /Sexta Vex/);
  assert.equal(before.disabled, false);
  const stateOf = async () => { await driver.cdp.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await sleep(400); return await driver.cdp.evaluate((key) => { const c=JSON.parse(localStorage.getItem(key)||'null')?.autosave?.payload?.campaign; return c ? { dinarii:c.dinarii, ethicalScore:c.ethicalScore, shadow:c.alignment?.shadow, displeasure:c.markusDispleasure, deeds:(c.deeds||[]).length, chronicle:(c.polityChronicle||[]).length, veils:c.chanceryVeils||[] } : null; }, KEY); };
  const stateBefore = await stateOf();
  await driver.clickSelector('[data-testid="chancery-veil-seal"]');
  await wait(() => Boolean(document.querySelector('[data-testid="chancery-veil-receipt"]')), 5000, 'veil receipt missing');
  const stateAfter = await stateOf();
  assert.equal(stateAfter.dinarii, stateBefore.dinarii - 50);
  assert.equal(stateAfter.shadow, stateBefore.shadow + 3);
  assert.equal(stateAfter.ethicalScore, stateBefore.ethicalScore - 2);
  assert.equal(stateAfter.displeasure, stateBefore.displeasure - 6);
  assert.equal(stateAfter.deeds, stateBefore.deeds);
  assert.equal(stateAfter.chronicle, stateBefore.chronicle);
  assert.equal(stateAfter.veils.length, 1);
  assert.equal(stateAfter.veils[0].exposesOnCycle, 9);
  assert.equal(stateAfter.veils[0].witnessHash, 'veil:5:' + HEIR_ID);
  await capture('wave-two-doctrine-combined-live.png');
  result.steps.push({ id:'veil', offerNamesHeir:true, before:stateBefore, after:stateAfter, screenshot:'wave-two-doctrine-combined-live.png' });
  console.log('VEIL PASS', JSON.stringify(result.steps[result.steps.length - 1]));
  await driver.clearErrorsAndAssertClean('wave-two combined playtest');
  result.ok = true;
  console.log('WAVE_TWO_COMBINED_OK ' + JSON.stringify(result));
} catch (error) {
  console.error('FAILED AT PHASE:', phase);
  console.error(error?.stack || error);
  try { const diag = driver.cdp.getErrors(); console.error('BROWSER DIAG', JSON.stringify({ consoleErrors: diag.consoleErrors.slice(-12), exceptions: diag.exceptions.slice(-12) }).slice(-14000)); } catch (diagError) { console.error('no browser diagnostics', diagError?.message); }
  process.exitCode = 1;
} finally {
  await driver.close().catch(() => {});
  await unlink(HANDOFF).catch(() => {});
}
