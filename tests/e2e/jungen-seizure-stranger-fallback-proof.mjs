#!/usr/bin/env node
/**
 * Wave 206 — the stranger-only shadow-seizure fallback in the browser. Proves
 * that when no invested citizen (consort, sworn, or 50+ affinity) is in reach,
 * a Junge at the darkness ledge (85) still breaks a mind — but it removes the
 * nearest citizen (the first named agent on the roll) instead of breaking a
 * bond: the victim leaves the Polity roll, is committed to the Insane Asylum
 * (psyche 0 / Shadow-broken), and the surviving citizens keep their affinity
 * and bondStatus unchanged (no affinity −40, no downgrade).
 * Seed: one enrolled Junge heir at darkness 85 (zersetzung + torture already
 * sealed so the seizure seals nothing) and two citizens below the invested
 * threshold — 'Cassius Decimus' (affinity 20, Acquaintance) first, then
 * 'Decima the Fence' (affinity 40, Friend); spouseAgentId null. One cycle
 * advance fires the seizure and removes the first named citizen.
 * New screenshots: docs/screenshots/wave-206-strangers-before.png,
 * docs/screenshots/wave-206-stranger-removed.png,
 * docs/screenshots/wave-206-seizure-chronicle.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/jungen-seizure-stranger-fallback-proof.mjs
 * Finishes in ~22 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_BEFORE = SHOT('wave-206-strangers-before.png');
const SHOT_AFTER = SHOT('wave-206-stranger-removed.png');
const SHOT_CHRONICLE = SHOT('wave-206-seizure-chronicle.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby=save-load-modal-title]';
const HEIR_ID = 'heir_206';
const HEIR_NAME = 'Octavius Vex';
const CITIZEN1_ID = 'agent_stranger_1';
const CITIZEN1_NAME = 'Cassius Decimus';
const CITIZEN2_ID = 'agent_stranger_2';
const CITIZEN2_NAME = 'Decima the Fence';
const HEADLINE = 'The shadow took him: Octavius Vex breaks Cassius Decimus';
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

  const citizenPresent = async (name) => cdp.evaluate(({ name }) => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').includes(name)), { name });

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
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, citizen1Id, citizen1Name, citizen2Id, citizen2Name }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.cycle = 1;
    c.dinarii = 1000;
    c.zersetzungRecords = [];
    const base = (c.autonomousAgents && c.autonomousAgents[0]) || {};
    c.autonomousAgents = [
      { ...base, id: citizen1Id, name: citizen1Name, relationship: { affinity: 20, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'A stranger at the gate.' } },
      { ...base, id: citizen2Id, name: citizen2Name, relationship: { affinity: 40, bondStatus: 'Friend', owedFavors: 0, lastInteraction: 'A familiar face.' } },
    ];
    c.dynasty = {
      ...(c.dynasty || {}),
      spouseAgentId: null,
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
            zersetzung: { sealed: true, cycle: 1, targetId: citizen1Id },
            torture: { sealed: true, cycle: 1, victimId: citizen1Id, techniqueId: 'iron' },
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
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, citizen1Id: CITIZEN1_ID, citizen1Name: CITIZEN1_NAME, citizen2Id: CITIZEN2_ID, citizen2Name: CITIZEN2_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby=save-load-modal-title]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, heirId, citizen1Id, citizen2Id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const v1 = (c.autonomousAgents || []).find((x) => x.id === citizen1Id);
    const v2 = (c.autonomousAgents || []).find((x) => x.id === citizen2Id);
    return {
      cycle: c.cycle, dinarii: c.dinarii, heirs: (c.dynasty?.heirs || []).length,
      darkness: h?.jungen?.darkness ?? null, citizens: (c.autonomousAgents || []).length,
      first: (c.autonomousAgents || [])[0]?.id ?? null,
      v1Affinity: v1?.relationship?.affinity ?? null, v1Bond: v1?.relationship?.bondStatus ?? null,
      v2Affinity: v2?.relationship?.affinity ?? null, v2Bond: v2?.relationship?.bondStatus ?? null,
    };
  }, { key: KEY, heirId: HEIR_ID, citizen1Id: CITIZEN1_ID, citizen2Id: CITIZEN2_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1, 'the seed starts in cycle 1');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.darkness, 85, 'the Junge heir is seeded at the seizure ledge (85)');
  assert.equal(pre.citizens, 2, 'two citizens were seeded');
  assert.equal(pre.first, CITIZEN1_ID, 'the first citizen is the nearest (the stranger victim)');
  assert.ok(pre.v1Affinity < 50, 'the first citizen is below the invested threshold');
  assert.notEqual(pre.v1Bond, 'Sworn Partner', 'the first citizen is not sworn');
  assert.ok(pre.v2Affinity < 50, 'the second citizen is below the invested threshold');
  assert.notEqual(pre.v2Bond, 'Sworn Partner', 'the second citizen is not sworn');
  say('seeded', JSON.stringify(pre));

  phase = 'before';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]')), 8000, 80, 'the Polity subtabs did not appear');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-citizens]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').includes(name)), 6000, 60, 'the nearest citizen card did not render', [CITIZEN1_NAME]);
  await dismissToast();
  await captureText(CITIZEN1_NAME, SHOT_BEFORE, 'the nearest citizen before');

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
  const post = await cdp.evaluate(({ key, heirId, citizen1Id, citizen2Id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const v1 = (c.autonomousAgents || []).find((x) => x.id === citizen1Id);
    const v2 = (c.autonomousAgents || []).find((x) => x.id === citizen2Id);
    const entry = (c.polityChronicle || []).find((e) => (e.headline || '').includes('The shadow took him'));
    const inmates = c.asylumInmates || [];
    return {
      cycle: c.cycle, darkness: h?.jungen?.darkness ?? null,
      citizens: (c.autonomousAgents || []).length,
      victimOnRoll: Boolean(v1), survivorAffinity: v2?.relationship?.affinity ?? null,
      survivorBondStatus: v2?.relationship?.bondStatus ?? null, survivorDisorder: v2?.disorder ?? null,
      asylum: inmates.length, asylumFirstName: inmates[0]?.name ?? null,
      asylumFirstKind: inmates[0]?.originKind ?? null, asylumFirstDisorder: inmates[0]?.disorder ?? null,
      headline: entry ? entry.headline : null,
    };
  }, { key: KEY, heirId: HEIR_ID, citizen1Id: CITIZEN1_ID, citizen2Id: CITIZEN2_ID });
  assert.ok(post, 'the campaign is readable after the cycle advance');
  assert.equal(post.cycle, 2, 'the cycle rolled from 1 to 2');
  assert.ok(post.darkness < 85, 'the seizure shed the darkness below the ledge: ' + post.darkness);
  assert.equal(post.citizens, 1, 'the stranger is removed from the roll (2 -> 1)');
  assert.equal(post.victimOnRoll, false, 'the nearest citizen (stranger) is no longer on the roll');
  assert.equal(post.survivorAffinity, 40, 'the surviving citizen keeps affinity 40 (no bond break)');
  assert.equal(post.survivorBondStatus, 'Friend', 'the surviving citizen keeps bondStatus Friend');
  assert.equal(post.survivorDisorder, null, 'no citizen on the roll carries Shadow-broken (no bond break)');
  assert.ok(post.asylum >= 1, 'the broken mind is committed to the Insane Asylum');
  assert.equal(post.asylumFirstName, CITIZEN1_NAME, 'the asylum names the removed stranger');
  assert.equal(post.asylumFirstKind, 'citizen', 'the asylum record is a citizen');
  assert.equal(post.asylumFirstDisorder, 'Shadow-broken', 'the committed stranger carries Shadow-broken');
  assert.equal(post.headline, HEADLINE, 'the chronicle names the removed stranger: ' + post.headline);
  say('post-advance', JSON.stringify(post));

  phase = 'after';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid=polity-subtab-citizens]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-citizens]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').includes(name)), 6000, 60, 'the surviving citizen card did not re-render', [CITIZEN2_NAME]);
  await dismissToast();
  const victimGone = !(await citizenPresent(CITIZEN1_NAME));
  assert.equal(victimGone, true, 'the removed stranger is absent from the citizen roster');
  await captureText(CITIZEN2_NAME, SHOT_AFTER, 'the surviving citizen after');

  phase = 'chronicle';
  const wentChronicle = await cdp.evaluate(() => { const b = document.querySelector('[data-testid=polity-subtab-chronicle]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentChronicle, true, 'the Chronicle subtab was not found');
  await driver.waitFor(() => Array.from(document.querySelectorAll('div')).some((d) => (d.textContent || '').includes('The shadow took him')), 6000, 60, 'the seizure chronicle entry did not render');
  await dismissToast();
  const chronicleText = await cdp.evaluate(() => {
    const el = Array.from(document.querySelectorAll('div')).find((d) => (d.textContent || '').includes('The shadow took him:'));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : 'missing';
  });
  assert.ok(chronicleText.includes(HEADLINE), 'the chronicle headline names the removed stranger: ' + chronicleText.slice(0, 200));
  say('chronicle', chronicleText.slice(0, 140));
  await captureText('The shadow took him', SHOT_CHRONICLE, 'seizure chronicle entry');

  console.log('WAVE206_JUNGEN_SEIZURE_STRANGER_FALLBACK_PROOF_OK');
} finally {
  if (driver) await driver.close();
}
