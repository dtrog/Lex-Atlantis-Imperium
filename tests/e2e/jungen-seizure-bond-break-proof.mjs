#!/usr/bin/env node
/**
 * Wave 207 — the shadow-seizure Mirror archive in the browser. Proves that a Junge
 * at the darkness ledge (85) seizes the most-invested bond in reach (the consort)
 * and ARCHIVES it — the Speculum Mentis (§16.1) preserve, not the Wave 204 downgrade.
 * The spouse is removed from the citizen roll, spouseAgentId / spouseName are severed,
 * she is committed to the Insane Asylum at psyche 0 (Shadow-broken), and the polity
 * chronicle names the victim ('The shadow took him: Octavius Vex breaks Aurelia-VII').
 * Seed: one enrolled Junge heir at darkness 85 (zersetzung + torture already sealed so
 * the seizure seals nothing) and a single citizen 'Aurelia-VII' at affinity 90 /
 * Sworn Partner, married as the consort (dynasty.spouseAgentId). One cycle advance fires the seizure.
 * New screenshots: docs/screenshots/wave-207-bond-before.png,
 * docs/screenshots/wave-207-citizens-archived.png, docs/screenshots/wave-207-seizure-chronicle.png,
 * docs/screenshots/wave-209-digest-note.png (Wave 209: the digest names the severed bond).
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-seizure-bond-break-proof.mjs
 * Finishes in ~22 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_BOND_BEFORE = SHOT('wave-207-bond-before.png');
const SHOT_ARCHIVED = SHOT('wave-207-citizens-archived.png');
const SHOT_CHRONICLE = SHOT('wave-207-seizure-chronicle.png');
const SHOT_DIGEST_NOTE = SHOT('wave-209-digest-note.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby=save-load-modal-title]';
const HEIR_ID = 'heir_205';
const HEIR_NAME = 'Octavius Vex';
const CITIZEN_ID = 'agent_bond';
const CITIZEN_NAME = 'Aurelia-VII';
const BOND_BEFORE = 'Sworn Partner (+90)';
const HEADLINE = 'The shadow took him: Octavius Vex breaks Aurelia-VII';
const DIGEST_NOTE = HEADLINE + ' — the Mirror has archived the bond.';
let phase = 'boot';

const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissDeed = async () => {
    const present = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid=deed-cinematic]')));
    if (!present) return 'absent';
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid=deed-cinematic-skip]')) || Boolean(document.querySelector('[data-testid=deed-cinematic-close]:not(:disabled)')), 3000, 50, 'the deed cinematic never offered a skip or close control');
    const action = await cdp.evaluate(() => {
      const skip = document.querySelector('[data-testid=deed-cinematic-skip]');
      if (skip && !skip.disabled) { skip.click(); return 'skipped'; }
      const close = document.querySelector('[data-testid=deed-cinematic-close]');
      if (close && !close.disabled) { close.click(); return 'closed'; }
      return 'no-control';
    });
    assert.notEqual(action, 'no-control', 'the deed cinematic offers a skip or close control');
    await driver.waitFor(() => !document.querySelector('[data-testid=deed-cinematic]'), 5000, 60, 'the deed cinematic did not close');
    return action;
  };

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const readBond = async () => cdp.evaluate(({ name }) => {
    const btn = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').includes(name));
    if (!btn) return 'missing';
    return (btn.textContent || '').replace(/\s+/g, ' ').trim();
  }, { name: CITIZEN_NAME });

  const captureText = async (needle, file, label) => {
    const scrolled = await cdp.evaluate(({ needle }) => {
      const matches = Array.from(document.querySelectorAll('div, button')).filter((e) => (e.textContent || '').includes(needle) && e.getClientRects().length > 0);
      if (matches.length === 0) return 'missing';
      matches.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
      const el = matches[0];
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(40, r.height / 2));
      return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
    }, { needle });
    assert.equal(scrolled, 'clear', label + ' is not the visible top element: ' + scrolled);
    await sleep(200);
    await writeFile(file, await cdp.captureScreenshot());
    say('screenshot', path.basename(file));
  };

  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid=world3d-view]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby=save-load-modal-title]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, citizenId, citizenName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.cycle = 1;
    c.dinarii = 1000;
    c.zersetzungRecords = [];
    const base = (c.autonomousAgents && c.autonomousAgents[0]) || {};
    c.autonomousAgents = [{
      ...base,
      id: citizenId,
      name: citizenName,
      relationship: { affinity: 90, bondStatus: 'Sworn Partner', owedFavors: 0, lastInteraction: 'A bond sworn in the shadow of the aquila.' },
    }];
    c.dynasty = {
      ...(c.dynasty || {}),
      spouseAgentId: citizenId,
      spouseName: citizenName,
      heirs: [{
        id: heirId, name: heirName, gender: 'male',
        stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
        generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
        inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
        isDesignatedHeir: false, tutoringLevel: 0, affinity: 40,
        politicalStance: 'Shadow Intrigue', autonomyMood: 'Harmonious',
        willingToJoinMission: true, psyche: 100,
        jungen: {
          enrolled: true, trainingCycles: 4, graduated: false, darkness: 85, gang: [],
          mindRites: {
            zersetzung: { sealed: true, cycle: 1, targetId: citizenId },
            torture: { sealed: true, cycle: 1, victimId: citizenId, techniqueId: 'iron' },
          },
          operations: [], psychiatristSessions: 0, heat: 0, viceDoses: [],
        },
      }],
    };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, citizenId: CITIZEN_ID, citizenName: CITIZEN_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby=save-load-modal-title]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, heirId, citizenId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const a = (c.autonomousAgents || []).find((x) => x.id === citizenId);
    return {
      cycle: c.cycle, dinarii: c.dinarii,
      heirs: (c.dynasty?.heirs || []).length,
      darkness: h?.jungen?.darkness ?? null,
      citizens: (c.autonomousAgents || []).length,
      affinity: a?.relationship?.affinity ?? null,
      bondStatus: a?.relationship?.bondStatus ?? null,
    };
  }, { key: KEY, heirId: HEIR_ID, citizenId: CITIZEN_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1, 'the seed starts in cycle 1');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.darkness, 85, 'the Junge heir is seeded at the seizure ledge (85)');
  assert.equal(pre.citizens, 1, 'one citizen was seeded');
  assert.equal(pre.affinity, 90, 'the citizen is seeded at affinity 90');
  assert.equal(pre.bondStatus, 'Sworn Partner', 'the citizen is seeded as a Sworn Partner');
  say('seeded', JSON.stringify(pre));

  phase = 'before-bond';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentCitizens = await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-citizens]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizens, true, 'the Citizens subtab was not found');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').includes(name)), 6000, 60, 'the citizen card did not render', [CITIZEN_NAME]);
  await dismissToast();
  const bondBefore = await readBond();
  assert.ok(bondBefore.includes(BOND_BEFORE), 'the citizen bond before the seizure is ' + BOND_BEFORE + ': ' + bondBefore);
  say('bond before', bondBefore);
  await captureText(CITIZEN_NAME, SHOT_BOND_BEFORE, 'citizen bond before');

  phase = 'advance-cycle';
  const hud = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid=hud-advance-cycle-btn]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud, 'clicked', 'the HUD advance-cycle button: ' + hud);
  await sleep(400);
  const hadPreflight = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight) {
    const crossed = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed, true, 'the preflight dialog did not offer Cross the Cycle');
    await sleep(300);
  }
  say('preflight', hadPreflight);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role=dialog]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open');
  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => /^(Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim()) && !b.disabled && b.getClientRects().length > 0);
      if (!btn) return null;
      btn.click();
      return (btn.textContent || '').trim();
    });
    if (step) { say('overlay', step); await sleep(450); }
    if (await cdp.evaluate(() => Boolean(document.querySelector('[data-testid=deed-cinematic]')))) {
      const action = await dismissDeed();
      say('deed', action);
      await sleep(250);
    }
    if (!step) break;
  }
  const digestTop = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role=dialog]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop, 'clear', 'the cycle ledger digest is the visible top element');
  phase = 'digest-note';
  const digestNote = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role=dialog]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim() : 'missing';
  });
  assert.ok(digestNote.includes(DIGEST_NOTE), 'the digest names the severed bond: ' + digestNote.slice(0, 220));
  say('digest note', digestNote.slice(0, 160));
  await captureText(DIGEST_NOTE, SHOT_DIGEST_NOTE, 'digest severed-bond note');
  const sealed = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role=dialog]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed, 'clicked', 'the Seal the Ledger button could not be clicked: ' + sealed);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role=dialog]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the digest did not close');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 2; }, 4000, 50, 'the cycle did not become 2', [{ key: KEY }]);

  phase = 'post-advance';
  const post = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const entry = (c.polityChronicle || []).find((e) => (e.headline || '').includes('The shadow took him'));
    return {
      cycle: c.cycle,
      darkness: h?.jungen?.darkness ?? null,
      citizens: (c.autonomousAgents || []).length,
      spouseAgentId: c.dynasty?.spouseAgentId ?? null,
      spouseName: c.dynasty?.spouseName ?? null,
      headline: entry ? entry.headline : null,
      asylum: (c.asylumInmates || []).length,
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(post, 'the campaign is readable after the cycle advance');
  assert.equal(post.cycle, 2, 'the cycle rolled from 1 to 2');
  assert.ok(post.darkness < 85, 'the seizure shed the darkness below the ledge: ' + post.darkness);
  assert.equal(post.citizens, 0, 'the consort is archived off the citizen roll');
  assert.equal(post.spouseAgentId, null, 'the marriage is severed: spouseAgentId cleared');
  assert.equal(post.spouseName, null, 'the marriage is severed: spouseName cleared');
  assert.equal(post.headline, HEADLINE, 'the chronicle names the victim: ' + post.headline);
  assert.ok(post.asylum >= 1, 'the broken mind is committed to the Insane Asylum');
  say('post-advance', JSON.stringify(post));

  phase = 'after-archive';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-citizens]'); if (b) b.click(); });
  await driver.waitFor(() => Array.from(document.querySelectorAll('*')).some((e) => (e.textContent || '').includes('Insane Asylum (')), 6000, 60, 'the Insane Asylum section did not render');
  await dismissToast();
  const stillPresent = await cdp.evaluate(({ name }) => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').includes(name)), { name: CITIZEN_NAME });
  assert.equal(stillPresent, false, 'the consort no longer appears on the citizen roll');
  say('citizen archived', stillPresent ? 'still-present' : 'gone');
  await captureText('Insane Asylum (', SHOT_ARCHIVED, 'Insane Asylum roster');

  phase = 'chronicle';
  const wentChronicle = await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-chronicle]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentChronicle, true, 'the Chronicle subtab was not found');
  await driver.waitFor(() => Array.from(document.querySelectorAll('div')).some((d) => (d.textContent || '').includes('The shadow took him')), 6000, 60, 'the seizure chronicle entry did not render');
  await dismissToast();
  const chronicleText = await cdp.evaluate(() => {
    const el = Array.from(document.querySelectorAll('div')).find((d) => (d.textContent || '').includes('The shadow took him:'));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : 'missing';
  });
  assert.ok(chronicleText.includes(HEADLINE), 'the chronicle headline names the victim: ' + chronicleText.slice(0, 200));
  say('chronicle', chronicleText.slice(0, 140));
  await captureText('The shadow took him', SHOT_CHRONICLE, 'seizure chronicle entry');

  console.log('WAVE207_JUNGEN_SEIZURE_MIRROR_ARCHIVE_PROOF_OK');
  console.log('WAVE209_JUNGEN_SEIZURE_DIGEST_NOTE_PROOF_OK');
} finally {
  if (driver) await driver.close();
}
