#!/usr/bin/env node
/**
 * Wave 178 — the reloaded cycle-2 cap clears on the next cycle. A fresh focused
 * proof seeded at the Wave 177 end state: cycle 2, eleven records (zers_2_10
 * first), heir count line 2/2, psyche 70, affinity -20, 909 DA. After Quick
 * Resume (fresh session, same localStorage) the cycle is advanced 2 → 3 via the
 * HUD button, the cycle digest and Seal the Ledger. The heir count line reads
 * "Strikes this cycle: 0/2 — 2 left this cycle." again with the Speculator edge,
 * and the ledger is unchanged: "Zersetzung Ledger11 records · showing newest
 * 8" with rows 80→70, 90→80, 100→90, probes 0..4; cycles 2,2,1,8,7,6,5,4
 * (probe 5 stays out).
 * Screenshots: docs/screenshots/wave-178-heir-count-reset-cycle3.png,
 * docs/screenshots/wave-178-ledger-after-cycle3.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cycle-three-reset-proof.mjs
 * Finishes in ~26 s (boot ~18 s + driving): inside the macOS Chrome BTM (~30 s) budget.
 */

import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-178-heir-count-reset-cycle3.png');
const SHOT_LEDGER = SHOT('wave-178-ledger-after-cycle3.png');
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const FLIP_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator\'s Commission adds +2 psyche.';
const STRIKE_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator\'s Commission adds +2 psyche.';
const STRIKE2_SUMMARY = 'Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator\'s Commission adds +2 psyche.';
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
// Wave 178: probe 5 also targets the agent. Its synthetic cycle is 3 (8 - 5), so
// left as an heir record it would count as one cycle-3 heir strike and the count
// line after the advance would read 1/2 instead of 0/2. Same retarget as probe 6
// got in Wave 174 for cycle 2. Probe 5 is outside the visible slice either way.
const CYCLE_THREE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const PROBES = Array.from({ length: 8 }, (_, i) => (i === 6 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_TWO_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 6 — Time Is a Circle against agent Aurelia-VII (psyche 94→93).',
} : i === 5 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_THREE_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 5 — Time Is a Circle against agent Aurelia-VII (psyche 95→94).',
} : {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  targetId: HEIR_ID,
  targetKind: 'heir',
  targetName: HEIR_NAME,
  cycle: 8 - i,
  summary: 'Ledger boundary probe ' + i + ' — Time Is a Circle against your kin Octavius Vex (psyche ' + (100 - i) + '→' + (99 - i) + ').',
}));
const FLIP_RECORD = {
  id: 'zers_1_8', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 1, summary: FLIP_SUMMARY,
};
const RESET_STRIKE_RECORD = {
  id: 'zers_2_9', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 2, summary: STRIKE_SUMMARY,
};
const STRIKE2_RECORD = {
  id: 'zers_2_10', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 2, summary: STRIKE2_SUMMARY,
};
// The state the Wave 177 proof left behind: cycle 2, 11 records, heir at 2/2, psyche 70, affinity -20, 909 DA.
const START_RECORDS = [STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
let phase = 'boot';


const t0 = Date.now();
const say = (label, extra) => console.log('[' + ((Date.now() - t0) / 1000).toFixed(1) + 's] ' + label, extra === undefined ? '' : extra);

let driver;
try {
  driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1', swiftshader: process.env.SWIFTSHADER === '1' });
  const cdp = driver.cdp;

  const dismissDeed = async () => {
    const present = await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')));
    if (!present) return 'absent';
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="deed-cinematic-skip"]')) || Boolean(document.querySelector('[data-testid="deed-cinematic-close"]:not(:disabled)')), 3000, 50, 'the deed cinematic never offered a skip or close control');
    const action = await cdp.evaluate(() => {
      const skip = document.querySelector('[data-testid="deed-cinematic-skip"]');
      if (skip && !skip.disabled) { skip.click(); return 'skipped'; }
      const close = document.querySelector('[data-testid="deed-cinematic-close"]');
      if (close && !close.disabled) { close.click(); return 'closed'; }
      return 'no-control';
    });
    assert.notEqual(action, 'no-control', 'the deed cinematic offers a skip or close control');
    await driver.waitFor(() => !document.querySelector('[data-testid="deed-cinematic"]'), 5000, 60, 'the deed cinematic did not close');
    return action;
  };

  const clickTechnique = async (id, label) => cdp.evaluate(({ id, label }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === label);
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id, label });

  const dismissToast = async () => {
    await cdp.evaluate(() => { const b = document.querySelector('button[aria-label="Dismiss notification"]'); if (b) b.click(); });
    await sleep(150);
  };

  const captureCount = async (id, file) => {
    const scrolled = await cdp.evaluate(({ id }) => {
      const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); if (!el) return 'missing';
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
    }, { id });
    assert.equal(scrolled, 'clear', 'the Zersetzung count line is the visible top element for ' + id + ': ' + scrolled);
    await sleep(200);
    await writeFile(file, await cdp.captureScreenshot());
    say('screenshot', path.basename(file));
  };



  phase = 'boot';
  await driver.resetAndBoot('?autostart=1');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000, 60, 'world3d-view did not mount');
  await sleep(400);
  say('booted');

  phase = 'seed';
  await driver.activateButtonByText(/^Save$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000, 60, 'Save dialog did not open');
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, records }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.cycle = 2;
    c.dinarii = 909;
    c.zersetzungRecords = records;
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: -20,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
          willingToJoinMission: true, psyche: 70,
        },
      ],
    };
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, records: START_RECORDS });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  phase = 'seed-check';
  const pre = await cdp.evaluate(({ key, heirId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === heirId && r.targetKind === 'heir').length,
      heirs: (c.dynasty?.heirs || []).length,
      psyche: h ? h.psyche : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 2, 'the seed starts in cycle 2');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 11, 'the seed writes the eleven records the Wave 176 proof left behind');
  assert.equal(pre.thisCycle, 3, 'three cycle-2 records exist at the start (two heir strikes, one agent probe)');
  assert.equal(pre.heirThisCycle, 2, 'the heir has spent both cycle-2 strikes');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 70);
  assert.equal(pre.affinity, -20);
  assert.equal(pre.mood, 'Rebellious');
  assert.equal(pre.dinarii, 909);
  say('seeded', JSON.stringify(pre));


  phase = 'reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  say('reloaded');

  phase = 'reloaded-polity';
  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="hud-advance-cycle-btn"]')), 8000, 80, 'the HUD advance-cycle button did not appear after the reload');

  phase = 'advance-cycle';
  const hud178 = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud178, 'clicked', 'the HUD advance-cycle button after the reload: ' + hud178);
  await sleep(400);
  const hadPreflight178 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight178) {
    const crossed178 = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed178, true, 'the preflight dialog did not offer Cross the Cycle after the reload');
    await sleep(300);
  }
  say('preflight', hadPreflight178);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open after the reloaded cap');
  say('digest open');

  for (let round = 0; round < 10; round += 1) {
    const step = await cdp.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => /^(Accept the Assignment|Return to the Imperium)$/i.test((b.textContent || '').trim()) && !b.disabled && b.getClientRects().length > 0);
      if (!btn) return null;
      btn.click();
      return (btn.textContent || '').trim();
    });
    if (step) { say('overlay', step); await sleep(450); }
    if (await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="deed-cinematic"]')))) {
      const action = await dismissDeed();
      say('deed', action);
      await sleep(250);
    }
    if (!step) break;
  }

  const digestTop178 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop178, 'clear', 'the cycle ledger digest is the visible top element after the reloaded cap');
  say('digest top', digestTop178);

  const sealed178 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed178, 'clicked', 'the Seal the Ledger button could not be clicked after the reloaded cap: ' + sealed178);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 3; }, 4000, 50, 'the cycle did not become 3 after sealing the ledger', [{ key: KEY }]);

  const postCycle = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      psyche: h ? h.psyche : null,
      firstId: rs[0] ? rs[0].id : null,
      cycleThree: rs.filter((r) => r.cycle === c.cycle).map((r) => ({ id: r.id, targetKind: r.targetKind, targetName: r.targetName, techniqueId: r.techniqueId })),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(postCycle, 'the campaign is readable after the cycle advance');
  assert.equal(postCycle.cycle, 3, 'the cycle rolled from 2 to 3');
  assert.equal(postCycle.records, 11, 'the eleven records stay in the ledger through the cycle advance');
  assert.equal(postCycle.heirThisCycle, 0, 'the new cycle opens with no Zersetzung strike against the heir yet');
  assert.equal(postCycle.thisCycle, 1, 'the one cycle-3 record is the boundary agent probe, not an heir strike');
  assert.deepEqual(postCycle.cycleThree.map((r) => r.targetKind), ['agent'], 'the only cycle-3 record is the agent probe');
  assert.equal(postCycle.cycleThree[0].id, 'zers_170_5', 'the cycle-3 record is boundary probe 5');
  assert.equal(postCycle.psyche, 70, 'the cycle advance does not change the heir psyche');
  assert.equal(postCycle.firstId, 'zers_2_10', 'the last cycle-2 strike is still first after the cycle advance');
  assert.ok(postCycle.dinarii >= 909, 'the cycle advance does not charge the refused strikes');
  say('after cycle', JSON.stringify(postCycle));


  phase = 'cycle-reset-line';
  if (!(await cdp.evaluate(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]'))))) {
    await driver.clickNavTab(/^Polity$/i);
    await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not return after the cycle');
  }
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (b) b.click(); });
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not return after the cycle');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return after the cycle', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return after the cycle', [HEIR_ID]);
  await dismissToast();

  const resetLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(resetLine.count, COUNT_ZERO, 'in cycle 3 the heir count line reads 0/2 — two left: ' + resetLine.count);
  assert.equal(resetLine.edge, EDGE_LINE, 'the Speculator edge line returns with the reset heir count');
  say('cycle reset line', JSON.stringify(resetLine));
  await captureCount(HEIR_ID, SHOT_HEIR);

  phase = 'cycle-ledger';
  const wentOverview178 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview178, true, 'the Polity Overview subtab was not found after the cycle');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the cycle');
  await dismissToast();
  const cycleOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (cycleOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the cycle');
  }

  const cycleLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(cycleLedger, 'the Overview Zersetzung Ledger is readable after the cycle');

  assert.equal(cycleLedger.summary, 'Zersetzung Ledger11 records · showing newest 8', 'the truncated summary survives the cycle advance: ' + cycleLedger.summary);
  assert.equal(cycleLedger.rows.length, SLICE, 'the ledger still renders eight rows after the cycle');
  assert.ok(cycleLedger.rows[0].includes(STRIKE2_SUMMARY), 'row 0 is the 80→70 strike after the cycle: ' + cycleLedger.rows[0].slice(0, 160));
  assert.ok(cycleLedger.rows[1].includes(STRIKE_SUMMARY), 'row 1 is the 90→80 strike after the cycle: ' + cycleLedger.rows[1].slice(0, 160));
  assert.ok(cycleLedger.rows[2].includes(FLIP_SUMMARY), 'row 2 is the 100→90 flip after the cycle: ' + cycleLedger.rows[2].slice(0, 160));
  for (let i = 3; i < SLICE; i++) {
    assert.ok(cycleLedger.rows[i].includes(PROBES[i - 3].summary), 'after the cycle row ' + i + ' is boundary probe ' + (i - 3) + ': ' + cycleLedger.rows[i].slice(0, 160));
  }
  assert.equal(cycleLedger.text.includes('Ledger boundary probe 5'), false, 'boundary probe 5 stays out of the slice after the cycle');
  assert.ok(cycleLedger.text.includes('Ledger boundary probe 4'), 'boundary probe 4 is still in the slice after the cycle');
  assert.deepEqual(cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['2', '2', '1', '8', '7', '6', '5', '4'], 'the ledger row cycles are unchanged after the cycle');
  say('cycle ledger', JSON.stringify({ summary: cycleLedger.summary, rows: cycleLedger.rows.length, visibleCycles: cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));


  phase = 'cycle-ledger-shot';
  const cycleShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(cycleShown, 'clear', 'the post-cycle Zersetzung Ledger is the visible top element: ' + cycleShown);
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER));

  console.log('WAVE178_ZERSETZUNG_CYCLE_THREE_RESET_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
