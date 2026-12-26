#!/usr/bin/env node
/**
 * Wave 189 — the reloaded cycle-5 cap holds. The seed is the state the Wave 188
 * proof left behind: cycle 5, 17 records, heir Octavius Vex at 2/2 with psyche
 * 10 (Mental breakdown), affinity -100 and 771 DA. After Quick Resume the count
 * line still reads "Strikes this cycle: 2/2 — the next strike is refused until
 * the next cycle." with the Speculator edge, a further Simple Sabotage click is
 * refused (two-strikes toast, no state change), and the Overview ledger still
 * reads "Zersetzung Ledger17 records · showing newest 8" with rows 20→10,
 * 30→20, 40→30, 50→40, 60→50, 70→60, 80→70, 90→80 (cycles 5,5,4,4,3,3,2,2).
 * New screenshots: docs/screenshots/wave-189-heir-2of2-after-reload.png,
 * docs/screenshots/wave-189-ledger-after-reload.png,
 * docs/screenshots/wave-189-refused-after-reload.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cycle-five-reload-proof.mjs
 * Finishes in ~15 s: inside the macOS Chrome BTM (~30 s) budget.
 *
 * Wave 190 — extends this proof: after the reloaded 2/2 refusal the cycle is
 * advanced from 5 to 6 through the HUD, digest → Seal the Ledger. In cycle 6
 * the heir count line reads 0/2 with the Speculator edge, boundary probe 2
 * (cycle 6) is retargeted to the agent, and the ledger still reads
 * "Zersetzung Ledger17 records · showing newest 8" (cycles 5,5,4,4,3,3,2,2).
 * New screenshots: docs/screenshots/wave-190-heir-count-reset-cycle6.png,
 * docs/screenshots/wave-190-ledger-after-cycle6.png.
 *
 * Wave 191 — extends this proof: from the cycle-6 0/2 count line, one landed
 * Simple Sabotage takes Octavius Vex psyche 10→0 (Mental breakdown) and
 * commits him to the Insane Asylum: his 18th record reads "committed to the
 * Insane Asylum", he leaves dynasty.heirs, the asylum lists inmate_6_heir_170
 * (psyche 0), and the ledger flips to "Zersetzung Ledger18 records · showing
 * newest 8" with the break record first. New screenshots:
 * docs/screenshots/wave-191-heir-zero-cycle6.png,
 * docs/screenshots/wave-191-house-no-heirs.png,
 * docs/screenshots/wave-191-asylum-commitment.png,
 * docs/screenshots/wave-191-ledger-after-break.png.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-189-heir-2of2-after-reload.png');
const SHOT_LEDGER = SHOT('wave-189-ledger-after-reload.png');
const SHOT_REFUSED = SHOT('wave-189-refused-after-reload.png');
const SHOT_HEIR_RESET = SHOT('wave-190-heir-count-reset-cycle6.png');
const SHOT_LEDGER_CYCLE6 = SHOT('wave-190-ledger-after-cycle6.png');
const SHOT_HEIR_BEFORE_BREAK = SHOT('wave-191-heir-zero-cycle6.png');
const SHOT_HOUSE_EMPTY = SHOT('wave-191-house-no-heirs.png');
const SHOT_ASYLUM = SHOT('wave-191-asylum-commitment.png');
const SHOT_LEDGER_BREAK = SHOT('wave-191-ledger-after-break.png');
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
const FLIP_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 100→90). The Speculator's Commission adds +2 psyche.";
const STRIKE_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 90→80). The Speculator's Commission adds +2 psyche.";
const STRIKE2_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 80→70). The Speculator's Commission adds +2 psyche.";
const STRIKE3_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 70→60, Paranoia). The Speculator's Commission adds +2 psyche.";
const STRIKE4_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 60→50, Paranoia). The Speculator's Commission adds +2 psyche.";
const STRIKE5_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 50→40, Paranoid delusions). The Speculator's Commission adds +2 psyche.";
const STRIKE6_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 40→30, Paranoid delusions). The Speculator's Commission adds +2 psyche.";
const STRIKE7_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 30→20, Mental breakdown). The Speculator's Commission adds +2 psyche.";
const STRIKE8_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 20→10, Mental breakdown). The Speculator's Commission adds +2 psyche.";
const STRIKE9_SUMMARY = "Simple Sabotage against your kin Octavius Vex (psyche 10→0, Mental breakdown, committed to the Insane Asylum). The Speculator's Commission adds +2 psyche.";
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_THREE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FOUR_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FIVE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_SIX_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const PROBES = Array.from({ length: 8 }, (_, i) => (i === 6 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_TWO_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 6 — Time Is a Circle against agent Aurelia-VII (psyche 94→93).',
} : i === 4 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_FOUR_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 4 — Time Is a Circle against agent Aurelia-VII (psyche 96→95).',
} : i === 5 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_THREE_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 5 — Time Is a Circle against agent Aurelia-VII (psyche 95→94).',
} : i === 3 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_FIVE_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 3 — Time Is a Circle against agent Aurelia-VII (psyche 97→96).',
} : i === 2 ? {
  id: 'zers_170_' + i,
  techniqueId: 'time_is_a_circle',
  techniqueName: 'Time Is a Circle',
  ...CYCLE_SIX_AGENT,
  cycle: 8 - i,
  summary: 'Ledger boundary probe 2 — Time Is a Circle against agent Aurelia-VII (psyche 98→97).',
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
const STRIKE3_RECORD = {
  id: 'zers_3_11', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 3, summary: STRIKE3_SUMMARY,
};
const STRIKE4_RECORD = {
  id: 'zers_3_12', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 3, summary: STRIKE4_SUMMARY,
};
const STRIKE5_RECORD = {
  id: 'zers_4_13', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 4, summary: STRIKE5_SUMMARY,
};
const STRIKE6_RECORD = {
  id: 'zers_4_14', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 4, summary: STRIKE6_SUMMARY,
};
const STRIKE7_RECORD = {
  id: 'zers_5_15', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 5, summary: STRIKE7_SUMMARY,
};
const STRIKE8_RECORD = {
  id: 'zers_5_16', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage',
  targetId: HEIR_ID, targetKind: 'heir', targetName: HEIR_NAME, cycle: 5, summary: STRIKE8_SUMMARY,
};
// The state the Wave 188 proof left behind: cycle 5, 17 records, heir at 2/2, psyche 10 (Mental breakdown), affinity -100, 771 DA.
const START_RECORDS = [STRIKE8_RECORD, STRIKE7_RECORD, STRIKE6_RECORD, STRIKE5_RECORD, STRIKE4_RECORD, STRIKE3_RECORD, STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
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
    c.cycle = 5;
    c.dinarii = 771;
    c.zersetzungRecords = records;
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: -100,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
          willingToJoinMission: true, psyche: 10, disorder: 'Mental breakdown',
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
      disorder: h ? h.disorder : null,
    };
  }, { key: KEY, heirId: HEIR_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 5, 'the seed starts in cycle 5');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.records, 17, 'the seed writes the seventeen records the Wave 188 proof left behind');
  assert.equal(pre.thisCycle, 3, 'three cycle-5 records exist at the start (two heir strikes, one agent probe)');
  assert.equal(pre.heirThisCycle, 2, 'the heir has spent both cycle-5 strikes');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 10);
  assert.equal(pre.affinity, -100);
  assert.equal(pre.mood, 'Rebellious');
  assert.equal(pre.disorder, 'Mental breakdown');
  assert.equal(pre.dinarii, 771);
  say('seeded', JSON.stringify(pre));

  phase = 'reload';
  await driver.resetAndBoot('', { clearStorage: false });
  await driver.waitFor(() => Array.from(document.querySelectorAll('button')).some((b) => /^Quick Resume$/i.test((b.textContent || '').trim())), 8000, 80, 'Quick Resume did not appear after the reload');
  await driver.clickButton(/^Quick Resume$/i);
  await driver.waitFor(() => Boolean(document.querySelector('nav[aria-label="Campaign Theaters"]')), 10000, 80, 'the campaign did not resume after the reload');
  say('reloaded');

  phase = 'reloaded-state';
  const reloadedState = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      firstId: rs[0] ? rs[0].id : null,
      lastId: rs[rs.length - 1] ? rs[rs.length - 1].id : null,
      firstSummary: rs[0] ? rs[0].summary : null,
      psyche: h ? h.psyche : null,
      affinity: h ? h.affinity : null,
      mood: h ? h.autonomyMood : null,
      disorder: h ? h.disorder : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(reloadedState, 'the reloaded campaign is readable from the autosave');
  assert.equal(reloadedState.cycle, 5, 'the reload keeps cycle 5');
  assert.equal(reloadedState.dinarii, 771, '771 DA survive the reload');
  assert.equal(reloadedState.records, 17, 'seventeen records survive the reload');
  assert.equal(reloadedState.thisCycle, 3, 'thisCycle 3 survives the reload');
  assert.equal(reloadedState.heirThisCycle, 2, 'heirThisCycle 2 survives the reload');
  assert.equal(reloadedState.firstId, 'zers_5_16', 'the second cycle-5 strike is still first after the reload');
  assert.equal(reloadedState.lastId, 'zers_170_7', 'the oldest boundary probe is still last after the reload');
  assert.equal(reloadedState.firstSummary, STRIKE8_SUMMARY, 'the 20→10 summary survives the reload');
  assert.equal(reloadedState.psyche, 10, 'the heir psyche 10 survives the reload');
  assert.equal(reloadedState.affinity, -100, 'the heir affinity -100 survives the reload');
  assert.equal(reloadedState.mood, 'Rebellious');
  assert.equal(reloadedState.disorder, 'Mental breakdown', 'the Mental breakdown disorder survives the reload');
  say('reloaded state', JSON.stringify({ cycle: reloadedState.cycle, dinarii: reloadedState.dinarii, records: reloadedState.records, first: reloadedState.firstId, last: reloadedState.lastId, psyche: reloadedState.psyche, disorder: reloadedState.disorder, affinity: reloadedState.affinity }));

  phase = 'reloaded-ledger';
  const polityAfterReload = await cdp.evaluate(() => document.querySelector('[data-testid="nav-tab-polity"]')?.getAttribute('aria-current') === 'page');
  if (!polityAfterReload) { await driver.clickNavTab(/^Polity$/i); await sleep(350); }
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-overview"]')), 8000, 80, 'the Polity subtabs did not appear after the reload');
  const wentOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the reload');
  await dismissToast();
  const ledgerOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (ledgerOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the reload');
  }
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the reloaded Overview Zersetzung Ledger is readable');
  assert.equal(ledger.summary, 'Zersetzung Ledger17 records · showing newest 8', 'the seventeen-record summary survives the reload: ' + ledger.summary);
  assert.equal(ledger.rows.length, SLICE, 'the reloaded ledger still renders eight rows');
  assert.ok(ledger.rows[0].includes(STRIKE8_SUMMARY), 'row 0 is the 20→10 cycle-5 Simple Sabotage record: ' + ledger.rows[0].slice(0, 160));
  assert.ok(ledger.rows[1].includes(STRIKE7_SUMMARY), 'row 1 is the 30→20 cycle-5 Simple Sabotage record: ' + ledger.rows[1].slice(0, 160));
  assert.ok(ledger.rows[2].includes(STRIKE6_SUMMARY), 'row 2 is the 40→30 cycle-4 Simple Sabotage record: ' + ledger.rows[2].slice(0, 160));
  assert.ok(ledger.rows[3].includes(STRIKE5_SUMMARY), 'row 3 is the 50→40 cycle-4 Simple Sabotage record: ' + ledger.rows[3].slice(0, 160));
  assert.ok(ledger.rows[4].includes(STRIKE4_SUMMARY), 'row 4 is the 60→50 cycle-3 Simple Sabotage record: ' + ledger.rows[4].slice(0, 160));
  assert.ok(ledger.rows[5].includes(STRIKE3_SUMMARY), 'row 5 is the 70→60 cycle-3 Simple Sabotage record: ' + ledger.rows[5].slice(0, 160));
  assert.ok(ledger.rows[6].includes(STRIKE2_SUMMARY), 'row 6 is the 80→70 cycle-2 Simple Sabotage record: ' + ledger.rows[6].slice(0, 160));
  assert.ok(ledger.rows[7].includes(STRIKE_SUMMARY), 'row 7 is the 90→80 cycle-2 Simple Sabotage record: ' + ledger.rows[7].slice(0, 160));
  assert.equal(ledger.text.includes('Ledger boundary probe'), false, 'all boundary probes are out of the 17-record slice after the reload');
  assert.deepEqual(ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['5', '5', '4', '4', '3', '3', '2', '2'], 'the reloaded ledger row cycles are unchanged');
  say('reloaded ledger', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'reloaded-ledger-shot';
  const shown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(shown, 'clear', 'the reloaded Zersetzung Ledger is the visible top element: ' + shown);
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER));

  phase = 'reloaded-lineage';
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found after the reload');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear after the reload');

  phase = 'reloaded-heir-open';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found after the reload: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render after the reload', [HEIR_ID]);
  await dismissToast();

  const line = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(line.count, COUNT_TWO, 'the reloaded count line still reads 2/2: ' + line.count);
  assert.equal(line.edge, EDGE_LINE, 'the Speculator edge line stands beside the reloaded count');
  say('reloaded count line', JSON.stringify(line));
  await captureCount(HEIR_ID, SHOT_HEIR);

  phase = 'reloaded-refused';
  const clickedThird = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedThird, 'clicked', 'the heir Simple Sabotage button could not be clicked after the reload: ' + clickedThird);
  await driver.waitFor((name) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 50, 'the two-strikes refusal toast did not appear after the reload', [HEIR_NAME]);
  const refused = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    const toasts = Array.from(document.querySelectorAll('[role="status"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    return {
      dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      firstId: rs[0] ? rs[0].id : null,
      psyche: h ? h.psyche : null,
      disorder: h ? h.disorder : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      toasts,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(refused, 'the reloaded refused campaign is readable from the autosave');
  assert.ok(refused.toasts.some((t) => t.includes(HEIR_NAME + ' has already been worked 2 times this cycle')), 'the reloaded toast names the heir and the two-strikes cap: ' + JSON.stringify(refused.toasts));
  assert.ok(refused.toasts.some((t) => t.includes('the shadow leaves the target in peace until the next cycle')), 'the reloaded toast says the shadow leaves the target in peace');
  assert.equal(refused.dinarii, 771, 'the refused click after the reload costs nothing');
  assert.equal(refused.records, 17, 'the refused click after the reload writes no record');
  assert.equal(refused.thisCycle, 3, 'the refused click after the reload changes no cycle count');
  assert.equal(refused.heirThisCycle, 2, 'the heir is still at his two cycle-5 strikes after the reload');
  assert.equal(refused.firstId, 'zers_5_16', 'the newest record is still the second cycle-5 strike after the reload');
  assert.equal(refused.psyche, 10, 'the refused click after the reload does not move the heir psyche');
  assert.equal(refused.disorder, 'Mental breakdown', 'the disorder stays Mental breakdown after the reloaded refusal');
  assert.equal(refused.count, COUNT_TWO, 'the count line stays at 2/2 after the reloaded refusal');
  say('reloaded refusal', JSON.stringify({ dinarii: refused.dinarii, records: refused.records, psyche: refused.psyche, count: refused.count }));

  phase = 'reloaded-refused-shot';
  await captureCount(HEIR_ID, SHOT_REFUSED);
  await dismissToast();

  console.log('WAVE189_ZERSETZUNG_CYCLE_FIVE_RELOAD_PROOF_OK');

  phase = 'advance-cycle';
  const hud190 = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(hud190, 'clicked', 'the HUD advance-cycle button after the reload: ' + hud190);
  await sleep(400);
  const hadPreflight190 = await cdp.evaluate(() => Boolean(document.querySelector('#cycle-preflight-title')));
  if (hadPreflight190) {
    const crossed190 = await cdp.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find((x) => /^Cross the Cycle$/i.test((x.textContent || '').trim()));
      if (b && !b.disabled) { b.click(); return true; }
      return false;
    });
    assert.equal(crossed190, true, 'the preflight dialog did not offer Cross the Cycle after the reload');
    await sleep(300);
  }
  say('preflight', hadPreflight190);
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open after the reloaded cycle-5 cap');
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

  const digestTop190 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop190, 'clear', 'the cycle ledger digest is the visible top element after the reloaded cycle-5 cap');
  say('digest top', digestTop190);

  const sealed190 = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed190, 'clicked', 'the Seal the Ledger button could not be clicked after the reloaded cycle-5 cap: ' + sealed190);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 6; }, 4000, 50, 'the cycle did not become 6 after sealing the ledger', [{ key: KEY }]);

  const postCycle = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      psyche: h ? h.psyche : null, disorder: h ? h.disorder : null,
      firstId: rs[0] ? rs[0].id : null,
      cycleSix: rs.filter((r) => r.cycle === c.cycle).map((r) => ({ id: r.id, targetKind: r.targetKind, targetName: r.targetName, techniqueId: r.techniqueId })),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(postCycle, 'the campaign is readable after the cycle advance');
  say('post cycle raw', JSON.stringify(postCycle));
  assert.equal(postCycle.cycle, 6, 'the cycle rolled from 5 to 6');
  assert.equal(postCycle.records, 17, 'the seventeen records stay in the ledger through the cycle advance');
  assert.equal(postCycle.heirThisCycle, 0, 'the new cycle opens with no Zersetzung strike against the heir yet');
  assert.equal(postCycle.thisCycle, 1, 'the one cycle-6 record is the boundary agent probe, not an heir strike');
  assert.deepEqual(postCycle.cycleSix.map((r) => r.targetKind), ['agent'], 'the only cycle-6 record is the agent probe');
  assert.equal(postCycle.cycleSix[0].id, 'zers_170_2', 'the cycle-6 record is boundary probe 2');
  assert.equal(postCycle.psyche, 10, 'the cycle advance does not change the heir psyche');
  assert.equal(postCycle.disorder, 'Mental breakdown', 'the disorder stays Mental breakdown after the cycle advance');
  assert.equal(postCycle.firstId, 'zers_5_16', 'the last cycle-5 strike is still first after the cycle advance');
  assert.ok(Number.isFinite(postCycle.dinarii) && postCycle.dinarii >= 0, 'the dinarii after the cycle is a non-negative number: ' + postCycle.dinarii);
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
  assert.equal(resetLine.count, COUNT_ZERO, 'in cycle 6 the heir count line reads 0/2 — two left: ' + resetLine.count);
  assert.equal(resetLine.edge, EDGE_LINE, 'the Speculator edge line returns with the reset heir count');
  say('cycle reset line', JSON.stringify(resetLine));
  await captureCount(HEIR_ID, SHOT_HEIR_RESET);

  phase = 'cycle-ledger';
  const wentOverview190 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview190, true, 'the Polity Overview subtab was not found after the cycle');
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
  assert.equal(cycleLedger.summary, 'Zersetzung Ledger17 records · showing newest 8', 'the truncated summary survives the cycle advance: ' + cycleLedger.summary);
  assert.equal(cycleLedger.rows.length, SLICE, 'the ledger still renders eight rows after the cycle');
  assert.ok(cycleLedger.rows[0].includes(STRIKE8_SUMMARY), 'row 0 is the 20→10 strike after the cycle: ' + cycleLedger.rows[0].slice(0, 160));
  assert.ok(cycleLedger.rows[1].includes(STRIKE7_SUMMARY), 'row 1 is the 30→20 strike after the cycle: ' + cycleLedger.rows[1].slice(0, 160));
  assert.ok(cycleLedger.rows[2].includes(STRIKE6_SUMMARY), 'row 2 is the 40→30 strike after the cycle: ' + cycleLedger.rows[2].slice(0, 160));
  assert.ok(cycleLedger.rows[3].includes(STRIKE5_SUMMARY), 'row 3 is the 50→40 strike after the cycle: ' + cycleLedger.rows[3].slice(0, 160));
  assert.ok(cycleLedger.rows[4].includes(STRIKE4_SUMMARY), 'row 4 is the 60→50 strike after the cycle: ' + cycleLedger.rows[4].slice(0, 160));
  assert.ok(cycleLedger.rows[5].includes(STRIKE3_SUMMARY), 'row 5 is the 70→60 strike after the cycle: ' + cycleLedger.rows[5].slice(0, 160));
  assert.ok(cycleLedger.rows[6].includes(STRIKE2_SUMMARY), 'row 6 is the 80→70 strike after the cycle: ' + cycleLedger.rows[6].slice(0, 160));
  assert.ok(cycleLedger.rows[7].includes(STRIKE_SUMMARY), 'row 7 is the 90→80 strike after the cycle: ' + cycleLedger.rows[7].slice(0, 160));
  assert.equal(cycleLedger.text.includes('Ledger boundary probe'), false, 'all boundary probes stay out of the slice after the cycle');
  assert.deepEqual(cycleLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['5', '5', '4', '4', '3', '3', '2', '2'], 'the ledger row cycles are unchanged after the cycle');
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
  await writeFile(SHOT_LEDGER_CYCLE6, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER_CYCLE6));

  console.log('WAVE190_ZERSETZUNG_CYCLE_SIX_RESET_PROOF_OK');

  phase = 'break-lineage';
  const wentBreakLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentBreakLineage, true, 'the Domus & Lineage subtab was not found after the cycle reset');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear after the cycle reset');
  await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (b) b.click(); });
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return in cycle 6', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the cycle-6 heir count line did not return', [HEIR_ID]);
  await dismissToast();

  const breakLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(breakLine.count, COUNT_ZERO, 'the cycle-6 heir count line reads 0/2 before the breaking strike: ' + breakLine.count);
  assert.equal(breakLine.edge, EDGE_LINE, 'the Speculator edge line stands beside the cycle-6 0/2 count');
  say('break line', JSON.stringify(breakLine));
  await captureCount(HEIR_ID, SHOT_HEIR_BEFORE_BREAK);

  phase = 'break-strike';
  const clickedBreak = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedBreak, 'clicked', 'the cycle-6 Simple Sabotage button could not be clicked: ' + clickedBreak);

  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return false;
    const rs = c.zersetzungRecords || [];
    const inmates = c.asylumInmates || [];
    return rs.length === 18 && inmates.some((i) => i.originKind === 'heir' && i.originId === id);
  }, 5000, 60, 'the 18th record and the asylum commitment did not land in the autosave', [{ key: KEY, id: HEIR_ID }]);
  const breakDeed = await dismissDeed();
  say('break deed', breakDeed);

  phase = 'break-state';
  const afterBreak = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const rs = c.zersetzungRecords || [];
    const heirs = c.dynasty?.heirs || [];
    const inmate = (c.asylumInmates || []).find((i) => i.originKind === 'heir' && i.originId === id) || null;
    const first = rs[0] || null;
    const last = rs[rs.length - 1] || null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      heirs: heirs.length, hasHeir: heirs.some((h) => h.id === id),
      firstId: first ? first.id : null, lastId: last ? last.id : null,
      first, last,
      inmate: inmate ? {
        id: inmate.id, name: inmate.name, originKind: inmate.originKind, originId: inmate.originId,
        psyche: inmate.psyche, disorder: inmate.disorder, criminalRecord: inmate.criminalRecord,
        institutionalized: inmate.institutionalized, enslaved: inmate.enslaved, tortured: inmate.tortured,
        committedCycle: inmate.committedCycle, hasSnapshot: Boolean(inmate.heirSnapshot),
        snapshotName: inmate.heirSnapshot ? inmate.heirSnapshot.name : null,
      } : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(afterBreak, 'the post-break campaign is readable from the autosave');
  assert.equal(afterBreak.cycle, 6, 'the breaking strike stays in cycle 6');
  assert.equal(afterBreak.dinarii, postCycle.dinarii - 45, 'the breaking strike costs 45 DA');
  assert.equal(afterBreak.records, 18, 'the breaking strike writes the 18th Zersetzung record');
  assert.equal(afterBreak.thisCycle, 2, 'the breaking strike is the second cycle-6 record (one agent probe + one heir strike)');
  assert.equal(afterBreak.heirThisCycle, 1, 'the breaking strike is the first cycle-6 strike on the heir');
  assert.equal(afterBreak.heirs, 0, 'the broken heir is removed from dynasty.heirs');
  assert.equal(afterBreak.hasHeir, false, 'Octavius Vex is no longer in dynasty.heirs');
  assert.equal(afterBreak.firstId, 'zers_6_17', 'the breaking strike is the newest record: ' + afterBreak.firstId);
  assert.equal(afterBreak.lastId, 'zers_170_7', 'the oldest boundary probe is still last');
  assert.equal(afterBreak.first.cycle, 6);
  assert.equal(afterBreak.first.techniqueId, 'simple_sabotage');
  assert.equal(afterBreak.first.techniqueName, 'Simple Sabotage');
  assert.equal(afterBreak.first.targetId, HEIR_ID);
  assert.equal(afterBreak.first.targetKind, 'heir');
  assert.equal(afterBreak.first.targetName, HEIR_NAME);
  assert.equal(afterBreak.first.summary, STRIKE9_SUMMARY, 'the break summary reads psyche 10→0, Mental breakdown, committed to the Insane Asylum: ' + afterBreak.first.summary);
  assert.ok(afterBreak.inmate, 'the broken heir is committed to the Insane Asylum');
  assert.equal(afterBreak.inmate.id, 'inmate_6_heir_170');
  assert.equal(afterBreak.inmate.name, HEIR_NAME);
  assert.equal(afterBreak.inmate.originKind, 'heir');
  assert.equal(afterBreak.inmate.originId, HEIR_ID);
  assert.equal(afterBreak.inmate.psyche, 0);
  assert.equal(afterBreak.inmate.disorder, 'Mental breakdown');
  assert.equal(afterBreak.inmate.criminalRecord, 20);
  assert.equal(afterBreak.inmate.institutionalized, true);
  assert.equal(afterBreak.inmate.enslaved, false);
  assert.equal(afterBreak.inmate.tortured, false);
  assert.equal(afterBreak.inmate.committedCycle, 6);
  assert.equal(afterBreak.inmate.hasSnapshot, true);
  assert.equal(afterBreak.inmate.snapshotName, HEIR_NAME);
  say('after break', JSON.stringify({ records: afterBreak.records, first: afterBreak.firstId, psyche: afterBreak.inmate.psyche, disorder: afterBreak.inmate.disorder, heirs: afterBreak.heirs, dinarii: afterBreak.dinarii }));

  phase = 'break-house';
  await driver.waitFor((id) => !document.querySelector('[data-testid="zersetzung-count-' + id + '"]'), 4000, 50, 'the heir Zersetzung count line did not vanish after the break', [HEIR_ID]);
  await driver.waitFor(() => (document.body.innerText || '').includes('No heirs inscribed yet'), 4000, 50, 'the empty House & Heirs text did not appear after the break');
  const houseGone = await cdp.evaluate(() => ({
    heirCards: document.querySelectorAll('[data-testid="domus-heir-card"]').length,
    noHeirs: Array.from(document.querySelectorAll('p')).some((el) => (el.textContent || '').includes('No heirs inscribed yet')),
  }));
  assert.equal(houseGone.heirCards, 0, 'no domus heir cards remain after the break');
  assert.equal(houseGone.noHeirs, true, 'House & Heirs shows the empty-heir message after the break');
  say('house after break', JSON.stringify(houseGone));

  phase = 'break-house-shot';
  const houseShown = await cdp.evaluate(() => {
    const p = Array.from(document.querySelectorAll('p')).find((el) => (el.textContent || '').includes('No heirs inscribed yet'));
    if (!p) return 'missing';
    p.scrollIntoView({ block: 'center' });
    const r = p.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === p || p.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(houseShown, 'clear', 'the empty House & Heirs message is visible: ' + houseShown);
  await sleep(200);
  await writeFile(SHOT_HOUSE_EMPTY, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_HOUSE_EMPTY));

  phase = 'break-asylum';
  const wentCitizens = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-citizens"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentCitizens, true, 'the Citizens subtab was not found after the break');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]')), 6000, 60, 'the committed heir card did not appear in the Insane Asylum');
  await dismissToast();
  const asylum = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]');
    const h3 = Array.from(document.querySelectorAll('h3')).find((x) => (x.textContent || '').includes('Insane Asylum'));
    return {
      heading: h3 ? (h3.textContent || '').replace(/\s+/g, ' ').trim() : null,
      text: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      psychState: el ? el.getAttribute('data-psych-state') : null,
    };
  });
  assert.ok(asylum.heading && asylum.heading.includes('Insane Asylum (1)'), 'the Insane Asylum heading reports one inmate: ' + asylum.heading);
  assert.ok(asylum.text && asylum.text.includes('psyche 0'), 'the committed heir card reads psyche 0: ' + asylum.text);
  say('asylum', JSON.stringify(asylum));

  phase = 'break-asylum-shot';
  const asylumShown = await cdp.evaluate(() => {
    const el = document.querySelector('[data-testid="inmate-psych-state-inmate_6_heir_170"]');
    if (!el) return 'missing';
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === el || el.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(asylumShown, 'clear', 'the Insane Asylum heir card is visible: ' + asylumShown);
  await sleep(200);
  await writeFile(SHOT_ASYLUM, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_ASYLUM));

  phase = 'break-ledger';
  const wentBreakOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentBreakOverview, true, 'the Polity Overview subtab was not found after the break');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the break');
  await dismissToast();
  const breakOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (breakOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the break');
  }
  const breakLedger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(breakLedger, 'the Overview Zersetzung Ledger is readable after the break');
  assert.equal(breakLedger.summary, 'Zersetzung Ledger18 records · showing newest 8', 'the ledger summary flips to 18 records after the break: ' + breakLedger.summary);
  assert.equal(breakLedger.rows.length, SLICE, 'the ledger still renders eight rows after the break');
  assert.ok(breakLedger.rows[0].includes(STRIKE9_SUMMARY), 'row 0 is the breaking 10→0 strike: ' + breakLedger.rows[0].slice(0, 160));
  assert.ok(breakLedger.rows[0].includes('committed to the Insane Asylum'), 'row 0 names the asylum commitment');
  assert.ok(breakLedger.rows[1].includes(STRIKE8_SUMMARY), 'row 1 is the 20→10 strike: ' + breakLedger.rows[1].slice(0, 160));
  assert.ok(breakLedger.rows[2].includes(STRIKE7_SUMMARY), 'row 2 is the 30→20 strike: ' + breakLedger.rows[2].slice(0, 160));
  assert.ok(breakLedger.rows[3].includes(STRIKE6_SUMMARY), 'row 3 is the 40→30 strike: ' + breakLedger.rows[3].slice(0, 160));
  assert.ok(breakLedger.rows[4].includes(STRIKE5_SUMMARY), 'row 4 is the 50→40 strike: ' + breakLedger.rows[4].slice(0, 160));
  assert.ok(breakLedger.rows[5].includes(STRIKE4_SUMMARY), 'row 5 is the 60→50 strike: ' + breakLedger.rows[5].slice(0, 160));
  assert.ok(breakLedger.rows[6].includes(STRIKE3_SUMMARY), 'row 6 is the 70→60 strike: ' + breakLedger.rows[6].slice(0, 160));
  assert.ok(breakLedger.rows[7].includes(STRIKE2_SUMMARY), 'row 7 is the 80→70 strike: ' + breakLedger.rows[7].slice(0, 160));
  assert.equal(breakLedger.text.includes('Ledger boundary probe'), false, 'all boundary probes stay out of the slice after the break');
  assert.deepEqual(breakLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['6', '5', '5', '4', '4', '3', '3', '2'], 'the ledger row cycles after the break');
  say('break ledger', JSON.stringify({ summary: breakLedger.summary, rows: breakLedger.rows.length, visibleCycles: breakLedger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'break-ledger-shot';
  const breakShown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(breakShown, 'clear', 'the post-break Zersetzung Ledger is the visible top element: ' + breakShown);
  await sleep(200);
  await writeFile(SHOT_LEDGER_BREAK, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER_BREAK));

  console.log('WAVE191_ZERSETZUNG_HEIR_BREAK_ASYLUM_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
