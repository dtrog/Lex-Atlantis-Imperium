#!/usr/bin/env node
/**
 * Wave 188 — the cycle-5 cap completes at Mental breakdown. A fresh focused proof seeded at the
 * exact state the Wave 187 proof left behind: cycle 5, sixteen records, the heir's count line
 * reading 1/2, psyche 20 (Mental breakdown), affinity -100, 816 DA.
 *
 * A second landed Simple Sabotage (45 DA) takes the heir to "Strikes this
 * cycle: 2/2 — the next strike is refused until the next cycle.": psyche
 * 20 → 10 (still Mental breakdown), affinity stays clamped at -100, dinarii 816 → 771,
 * records 16 → 17 (new zers_5_16 first), thisCycle 3, heirThisCycle 2. The
 * ledger flips to "Zersetzung Ledger17 records · showing newest 8" with rows:
 * the new strike, 30→20, 40→30, 50→40, 60→50, 70→60, 80→70, 90→80; cycles
 * 5,5,4,4,3,3,2,2 (every boundary probe leaves the slice). A third Simple Sabotage
 * click is refused by the two-strikes toast without touching the autosave.
 * Screenshots: docs/screenshots/wave-188-heir-count-2of2.png,
 * docs/screenshots/wave-188-ledger-seventeen-records.png,
 * docs/screenshots/wave-188-heir-third-refused.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cycle-five-cap-complete-proof.mjs
 * Finishes in ~20 s (boot ~11 s + ~5 s of driving): inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR = SHOT('wave-188-heir-count-2of2.png');
const SHOT_LEDGER = SHOT('wave-188-ledger-seventeen-records.png');
const SHOT_REFUSED = SHOT('wave-188-heir-third-refused.png');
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
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_170';
const HEIR_NAME = 'Octavius Vex';
const SLICE = 8;
const CYCLE_TWO_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_THREE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FOUR_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
const CYCLE_FIVE_AGENT = { targetId: 'agent_aurelia', targetKind: 'agent', targetName: 'Aurelia-VII' };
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
// The state the Wave 187 proof left behind: cycle 5, 16 records, heir at 1/2, psyche 20 (Mental breakdown), affinity -100, 816 DA.
const START_RECORDS = [STRIKE7_RECORD, STRIKE6_RECORD, STRIKE5_RECORD, STRIKE4_RECORD, STRIKE3_RECORD, STRIKE2_RECORD, RESET_STRIKE_RECORD, FLIP_RECORD, ...PROBES];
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
    c.dinarii = 816;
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
          willingToJoinMission: true, psyche: 20, disorder: 'Mental breakdown',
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
  assert.equal(pre.records, 16, 'the seed writes the sixteen records the Wave 187 proof left behind');
  assert.equal(pre.thisCycle, 2, 'two cycle-5 records exist at the start (one heir strike, one agent probe)');
  assert.equal(pre.heirThisCycle, 1, 'one cycle-5 heir strike stands at the start');
  assert.equal(pre.heirs, 1, 'one heir was seeded');
  assert.equal(pre.psyche, 20);
  assert.equal(pre.affinity, -100);
  assert.equal(pre.mood, 'Rebellious');
  assert.equal(pre.disorder, 'Mental breakdown');
  assert.equal(pre.dinarii, 816, 'the seed starts with 816 DA');
  say('seeded', JSON.stringify(pre));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');

  phase = 'heir-open';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render', [HEIR_ID]);
  await dismissToast();

  const preLine = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(preLine.count, COUNT_ONE, 'the seed stands at 1/2 before the second cycle-5 strike: ' + preLine.count);
  assert.equal(preLine.edge, EDGE_LINE, 'the Speculator edge line stands beside the heir count');
  say('count before strike', JSON.stringify(preLine));

  phase = 'strike';
  const clickedStrike = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedStrike, 'clicked', 'the heir Simple Sabotage button could not be clicked: ' + clickedStrike);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 2/2 after the second cycle-5 Simple Sabotage', [{ id: HEIR_ID, want: COUNT_TWO }]);
  say('heir count flipped to 2/2');
  await driver.waitFor(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return false;
    const rs = c.zersetzungRecords || [];
    return rs.length === 17 && Boolean(rs[0]) && rs[0].cycle === 5 && rs[0].targetId === id && rs[0].targetKind === 'heir' && rs[0].techniqueId === 'simple_sabotage';
  }, 4000, 50, 'the seventeenth Zersetzung record did not reach the autosave', [{ key: KEY, id: HEIR_ID }]);
  const strikeDeed = await dismissDeed();
  say('deed after strike', strikeDeed);

  phase = 'strike-state';
  const strike = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rs = c.zersetzungRecords || [];
    const pick = (r) => r ? { id: r.id, cycle: r.cycle, techniqueId: r.techniqueId, techniqueName: r.techniqueName, targetKind: r.targetKind, targetName: r.targetName, summary: r.summary } : null;
    return {
      cycle: c.cycle, dinarii: c.dinarii, records: rs.length,
      thisCycle: rs.filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: rs.filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      first: pick(rs[0]), last: pick(rs[rs.length - 1]),
      psyche: h ? h.psyche : null, disorder: h ? h.disorder : null,
      affinity: h ? h.affinity : null, mood: h ? h.autonomyMood : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(strike, 'the post-strike campaign is readable from the autosave');
  assert.equal(strike.cycle, 5, 'the strike happens in cycle 5');
  assert.equal(strike.records, 17, 'the strike writes the seventeenth record');
  assert.equal(strike.thisCycle, 3, 'three cycle-5 records now stand (two heir strikes, one agent probe)');
  assert.equal(strike.heirThisCycle, 2, 'the heir has spent both cycle-5 strikes');
  assert.equal(strike.first && strike.first.id, 'zers_5_16', 'the new record is zers_5_16 — cycle 5, index 16');
  assert.equal(strike.first && strike.first.cycle, 5);
  assert.equal(strike.first && strike.first.techniqueId, 'simple_sabotage');
  assert.equal(strike.first && strike.first.targetKind, 'heir');
  assert.equal(strike.first && strike.first.targetName, HEIR_NAME);
  assert.equal(strike.first && strike.first.summary, STRIKE8_SUMMARY, 'the new summary names the 20→10 drop, Mental breakdown and the Speculator edge');
  assert.equal(strike.last && strike.last.id, 'zers_170_7', 'the oldest boundary probe is record fifteen in the array');
  assert.equal(strike.psyche, 10, 'the heir psyche drops 20 → 10');
  assert.equal(strike.disorder, 'Mental breakdown', 'psyche 10 stays in the Mental breakdown band');
  assert.equal(strike.affinity, -100, 'affinity stays clamped at -100');
  assert.equal(strike.mood, 'Rebellious');
  assert.equal(strike.dinarii, 771, '816 − 45 = 771 DA');
  assert.equal(strike.count, COUNT_TWO);
  say('strike state', JSON.stringify({ records: strike.records, first: strike.first.id, last: strike.last.id, psyche: strike.psyche, disorder: strike.disorder, affinity: strike.affinity, dinarii: strike.dinarii }));

  phase = 'strike-shot';
  await captureCount(HEIR_ID, SHOT_HEIR);

  phase = 'strike-ledger';
  const wentOverview = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-overview"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentOverview, true, 'the Polity Overview subtab was not found after the strike');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="zersetzung-ledger"]')), 6000, 60, 'the Overview Zersetzung Ledger did not appear after the strike');
  await dismissToast();
  const ledgerOpen = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    if (!d.open) { const s = d.querySelector('summary'); if (s) s.click(); }
    return d.open ? 'open' : 'closed';
  });
  if (ledgerOpen !== 'open') {
    await driver.waitFor(() => { const d = document.querySelector('[data-testid="zersetzung-ledger"]'); return Boolean(d && d.open); }, 3000, 60, 'the Zersetzung Ledger did not open after the strike');
  }
  const ledger = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return null;
    const rows = Array.from(d.querySelectorAll('[data-testid^="zersetzung-record-"]')).map((el) => (el.textContent || '').replace(/\s+/g, ' ').trim());
    const summary = d.querySelector('summary');
    return { summary: summary ? (summary.textContent || '').replace(/\s+/g, ' ').trim() : '', rows, text: (d.textContent || '').replace(/\s+/g, ' ').trim() };
  });
  assert.ok(ledger, 'the post-strike Overview Zersetzung Ledger is readable');
  assert.equal(ledger.summary, 'Zersetzung Ledger17 records · showing newest 8', 'the summary counts seventeen records and keeps the slice note: ' + ledger.summary);
  assert.equal(ledger.rows.length, SLICE, 'the ledger still renders eight rows');
  assert.ok(ledger.rows[0].includes(STRIKE8_SUMMARY), 'row 0 is the new 20→10 cycle-5 Simple Sabotage record: ' + ledger.rows[0].slice(0, 160));
  assert.ok(ledger.rows[1].includes(STRIKE7_SUMMARY), 'row 1 is the 30→20 cycle-5 Simple Sabotage record: ' + ledger.rows[1].slice(0, 160));
  assert.ok(ledger.rows[2].includes(STRIKE6_SUMMARY), 'row 2 is the 40→30 cycle-4 Simple Sabotage record: ' + ledger.rows[2].slice(0, 160));
  assert.ok(ledger.rows[3].includes(STRIKE5_SUMMARY), 'row 3 is the 50→40 cycle-4 Simple Sabotage record: ' + ledger.rows[3].slice(0, 160));
  assert.ok(ledger.rows[4].includes(STRIKE4_SUMMARY), 'row 4 is the 60→50 cycle-3 Simple Sabotage record: ' + ledger.rows[4].slice(0, 160));
  assert.ok(ledger.rows[5].includes(STRIKE3_SUMMARY), 'row 5 is the 70→60 cycle-3 Simple Sabotage record: ' + ledger.rows[5].slice(0, 160));
  assert.ok(ledger.rows[6].includes(STRIKE2_SUMMARY), 'row 6 is the 80→70 Simple Sabotage record: ' + ledger.rows[6].slice(0, 160));
  assert.ok(ledger.rows[7].includes(STRIKE_SUMMARY), 'row 7 is the 90→80 Simple Sabotage record: ' + ledger.rows[7].slice(0, 160));
  assert.equal(ledger.text.includes('Ledger boundary probe'), false, 'every boundary probe has left the eight-row slice after the strike');
  assert.deepEqual(ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]), ['5', '5', '4', '4', '3', '3', '2', '2'], 'the post-strike ledger row cycles shift by one more');
  say('strike ledger', JSON.stringify({ summary: ledger.summary, rows: ledger.rows.length, visibleCycles: ledger.rows.map((t) => (t.match(/cycle (\d+)/) || [])[1]) }));

  phase = 'ledger-shot';
  const shown = await cdp.evaluate(() => {
    const d = document.querySelector('[data-testid="zersetzung-ledger"]');
    if (!d) return 'missing';
    d.scrollIntoView({ block: 'center' });
    const r = d.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return hit && (hit === d || d.contains(hit)) ? 'clear' : 'covered';
  });
  assert.equal(shown, 'clear', 'the post-strike Zersetzung Ledger is the visible top element: ' + shown);
  await sleep(200);
  await writeFile(SHOT_LEDGER, await cdp.captureScreenshot());
  say('screenshot', path.basename(SHOT_LEDGER));

  phase = 'refusal-lineage';
  const wentLineage2 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage2, true, 'the Domus & Lineage subtab was not found for the refusal');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear for the refusal');

  phase = 'refusal-heir-open';
  const openedHeir2 = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir2, 'clicked', 'the heir Zersetzung summary was not found for the refusal: ' + openedHeir2);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render for the refusal', [HEIR_ID]);
  await dismissToast();

  const lineBeforeThird = await cdp.evaluate((id) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }, HEIR_ID);
  assert.equal(lineBeforeThird, COUNT_TWO, 'the count line reads 2/2 before the third click');
  say('count before third click', lineBeforeThird);

  phase = 'third-refused';
  const clickedThird = await clickTechnique(HEIR_ID, 'Simple Sabotage');
  assert.equal(clickedThird, 'clicked', 'the heir Simple Sabotage button could not be clicked a third time: ' + clickedThird);
  await driver.waitFor((name) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 50, 'the two-strikes refusal toast did not appear after the third click', [HEIR_NAME]);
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
      psyche: h ? h.psyche : null, disorder: h ? h.disorder : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      toasts,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.ok(refused, 'the refused campaign is readable from the autosave');
  assert.ok(refused.toasts.some((t) => t.includes(HEIR_NAME + ' has already been worked 2 times this cycle')), 'the toast names the heir and the two-strikes cap: ' + JSON.stringify(refused.toasts));
  assert.ok(refused.toasts.some((t) => t.includes('the shadow leaves the target in peace until the next cycle')), 'the toast says the shadow leaves the target in peace');
  assert.equal(refused.dinarii, 771, 'the refused click costs nothing');
  assert.equal(refused.records, 17, 'the refused click writes no record');
  assert.equal(refused.thisCycle, 3, 'the refused click changes no cycle count');
  assert.equal(refused.heirThisCycle, 2, 'the heir is still at his two cycle-5 strikes');
  assert.equal(refused.firstId, 'zers_5_16', 'the newest record is still the second cycle-5 strike');
  assert.equal(refused.psyche, 10, 'the refused click does not move the heir psyche');
  assert.equal(refused.disorder, 'Mental breakdown');
  assert.equal(refused.count, COUNT_TWO, 'the count line stays at 2/2 after the refusal');
  say('third click refused', JSON.stringify({ dinarii: refused.dinarii, records: refused.records, psyche: refused.psyche, count: refused.count }));

  phase = 'refused-shot';
  await captureCount(HEIR_ID, SHOT_REFUSED);
  await dismissToast();

  console.log('WAVE188_ZERSETZUNG_CYCLE_FIVE_CAP_COMPLETE_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
