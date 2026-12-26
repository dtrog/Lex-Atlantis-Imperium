#!/usr/bin/env node
/**
 * Wave 152 — the Zersetzung cap holds at 2/2 and drops to 0/2 with the new cycle.
 * Drives the real app: seed a Speculator, one heir and one slave, each already
 * struck twice this cycle (two records each in the shared Zersetzung ledger).
 * Polity -> Domus & Lineage -> House & Heirs: the heir's count line reads
 * '2/2 — the next strike is refused until the next cycle.' beside the
 * Speculator edge; a third Simple Sabotage click is refused by toast and
 * spends no DA, writes no record and leaves psyche at 80. The slave's details
 * read the same 2/2 without the edge line; a third click is refused too
 * (workRate stays 70, health stays 64). Then the HUD advance is driven through
 * the cycle ledger digest; in cycle 2 both count lines read 0/2 again (two
 * left) and the heir's edge line returns — the cap has reset with the cycle.
 * Then the reset is spent: back to House & Heirs, one more Simple Sabotage
 * lands, the heir's count reads '1/2 — 1 left this cycle.', psyche 80 → 70,
 * 45 DA spent (1044 → 999) and a fifth record opens in cycle 2 — screenshot
 * docs/screenshots/wave-153-heir-restrike.png. Then the slave's reset count is
 * spent too: back to Servitude, one Simple Sabotage lands, the count reads
 * '1/2 — 1 left this cycle.' (no edge line), workRate 70 → 85, health 64 → 56,
 * 45 DA more (999 → 954) and a sixth record opens in cycle 2 — screenshot
 * docs/screenshots/wave-154-slave-restrike.png. Then the cap re-arms: back to
 * House & Heirs, the heir reads 1/2; a second cycle-2 Simple Sabotage reads
 * 2/2, takes psyche 70 → 60 with the Paranoia label (dinarii 954 → 909) and
 * writes a seventh record. A third click is refused by toast and changes
 * nothing: 909 DA, total 7, count still 2/2, psyche still 60. Then the slave
 * re-arms too: back to Servitude, Aelia reads 1/2 (no edge); a second cycle-2
 * Simple Sabotage reads 2/2, takes workRate 85 → 100 and health 56 → 48
 * (dinarii 909 → 864), and writes an eighth record. A third click is refused
 * by toast and changes nothing: 864 DA, total 8, count 2/2, workRate 100,
 * health 48.
 * Screenshots: docs/screenshots/wave-152-heir-count-two.png,
 * docs/screenshots/wave-152-heir-refused.png,
 * docs/screenshots/wave-152-slave-count-two.png,
 * docs/screenshots/wave-152-slave-refused.png,
 * docs/screenshots/wave-152-heir-reset.png,
 * docs/screenshots/wave-152-slave-reset.png,
 * docs/screenshots/wave-153-heir-restrike.png,
 * docs/screenshots/wave-154-slave-restrike.png,
 * docs/screenshots/wave-155-heir-cap-rearmed.png,
 * docs/screenshots/wave-155-heir-refused-again.png,
 * docs/screenshots/wave-156-slave-cap-rearmed.png,
 * docs/screenshots/wave-156-slave-refused-again.png.
 * Focused standalone proof — registered in fleet-manifest.json (group civic-domus-dark-verbs).
 * Run: CIVIC_E2E_BUILD=1 E2E_CHROME_NO_SANDBOX=1 node tests/e2e/zersetzung-cap-reset-proof.mjs
 * Finishes in ~25 s: inside the macOS Chrome BTM (~30 s) budget.
 */
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SHOT = (name) => path.join(REPO_ROOT, 'docs', 'screenshots', name);
const SHOT_HEIR_TWO = SHOT('wave-152-heir-count-two.png');
const SHOT_HEIR_REFUSED = SHOT('wave-152-heir-refused.png');
const SHOT_SLAVE_TWO = SHOT('wave-152-slave-count-two.png');
const SHOT_SLAVE_REFUSED = SHOT('wave-152-slave-refused.png');
const SHOT_HEIR_RESET = SHOT('wave-152-heir-reset.png');
const SHOT_SLAVE_RESET = SHOT('wave-152-slave-reset.png');
const SHOT_HEIR_RESTRIKE = SHOT('wave-153-heir-restrike.png');
const SHOT_SLAVE_RESTRIKE = SHOT('wave-154-slave-restrike.png');
const SHOT_HEIR_REARMED = SHOT('wave-155-heir-cap-rearmed.png');
const SHOT_HEIR_REFUSED_AGAIN = SHOT('wave-155-heir-refused-again.png');
const SHOT_SLAVE_REARMED = SHOT('wave-156-slave-cap-rearmed.png');
const SHOT_SLAVE_REFUSED_AGAIN = SHOT('wave-156-slave-refused-again.png');
const KEY = 'lex_atlantis_imperium_slots_v2';
const DIALOG = '[aria-labelledby="save-load-modal-title"]';
const HEIR_ID = 'heir_152';
const HEIR_NAME = 'Octavius Vex';
const SLAVE_ID = 'slave_152';
const SLAVE_NAME = 'Aelia the Bound';
const COUNT_ZERO = 'Strikes this cycle: 0/2 — 2 left this cycle.';
const COUNT_ONE = 'Strikes this cycle: 1/2 — 1 left this cycle.';
const COUNT_TWO = 'Strikes this cycle: 2/2 — the next strike is refused until the next cycle.';
const EDGE_LINE = "Speculator's Commission: +2 psyche on this strike.";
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

  const clickSimpleSabotage = async (id) => cdp.evaluate(({ id }) => {
    const count = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const details = count && count.closest('details');
    if (!details) return 'nodetails';
    const btn = Array.from(details.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === 'Simple Sabotage');
    if (!btn) return 'nobutton';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { id });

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
  const seeded = await cdp.evaluate(({ key, dialog, heirId, heirName, slaveId, slaveName }) => {
    const archive = JSON.parse(localStorage.getItem(key) || 'null');
    const c = archive && archive.autosave && archive.autosave.payload && archive.autosave.payload.campaign;
    if (!c) return 'no-campaign';
    c.vetting = { ...(c.vetting || {}), completed: true, duelWon: true };
    c.unlockedOfficeIds = Array.from(new Set([...(c.unlockedOfficeIds || []), 'civis', 'legifer', 'speculator']));
    c.currentOfficeId = 'speculator';
    c.dinarii = Math.max(Number(c.dinarii) || 0, 1000);
    const cyc = Number(c.cycle) || 1;
    // Two Simple Sabotage strikes already landed on each target this cycle:
    // heir psyche 100 -> 80 (10 per strike incl. the Speculator edge), affinity
    // 40 -> 0, mood Rebellious; slave workRate 40 -> 70, health 80 -> 64.
    c.dynasty = {
      ...(c.dynasty || {}),
      heirs: [
        {
          id: heirId, name: heirName, gender: 'male',
          stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
          generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex',
          inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Intrigue',
          isDesignatedHeir: false, tutoringLevel: 0, affinity: 0,
          politicalStance: 'Shadow Intrigue', autonomyMood: 'Rebellious',
          willingToJoinMission: true, psyche: 80,
        },
      ],
    };
    c.slaves = [
      {
        id: slaveId, name: slaveName, gender: 'female', origin: 'Test', capturedCycle: 0,
        stats: { might: 3, agility: 4, intellect: 4, charisma: 5, cunning: 3, resilience: 4 },
        working: false, health: 64, workRate: 70, rations: 'full',
      },
    ];
    c.zersetzungRecords = [
      { id: 'zers_152_h2', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: heirId, targetKind: 'heir', targetName: heirName, cycle: cyc, summary: 'Simple Sabotage against your kin ' + heirName + ' (psyche 90→80).' },
      { id: 'zers_152_h1', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: heirId, targetKind: 'heir', targetName: heirName, cycle: cyc, summary: 'Simple Sabotage against your kin ' + heirName + ' (psyche 100→90).' },
      { id: 'zers_152_s2', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: slaveId, targetKind: 'slave', targetName: slaveName, cycle: cyc, summary: 'Simple Sabotage against slave ' + slaveName + ' (+15 work, -8 health).' },
      { id: 'zers_152_s1', techniqueId: 'simple_sabotage', techniqueName: 'Simple Sabotage', targetId: slaveId, targetKind: 'slave', targetName: slaveName, cycle: cyc, summary: 'Simple Sabotage against slave ' + slaveName + ' (+15 work, -8 health).' },
    ];
    localStorage.setItem(key, JSON.stringify(archive));
    const dlg = document.querySelector(dialog);
    const btn = Array.from((dlg && dlg.querySelectorAll('button')) || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  }, { key: KEY, dialog: DIALOG, heirId: HEIR_ID, heirName: HEIR_NAME, slaveId: SLAVE_ID, slaveName: SLAVE_NAME });
  assert.equal(seeded, 'clicked', 'Load Autosave could not be clicked: ' + seeded);
  await driver.waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000, 60, 'Save dialog did not close after Load Autosave');
  await sleep(600);

  const pre = await cdp.evaluate(({ key, heirId, slaveId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const s = (c.slaves || []).find((x) => x.id === slaveId);
    return {
      cycle: c.cycle, office: c.currentOfficeId, dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      heirRecords: (c.zersetzungRecords || []).filter((r) => r.targetId === heirId && r.targetKind === 'heir' && r.cycle === c.cycle).length,
      slaveRecords: (c.zersetzungRecords || []).filter((r) => r.targetId === slaveId && r.targetKind === 'slave' && r.cycle === c.cycle).length,
      heirPsyche: h ? h.psyche : null, slaveWork: s ? s.workRate : null, slaveHealth: s ? s.health : null,
    };
  }, { key: KEY, heirId: HEIR_ID, slaveId: SLAVE_ID });
  assert.ok(pre, 'the seeded campaign was not saved');
  assert.equal(pre.cycle, 1, 'the seed starts in cycle 1');
  assert.equal(pre.office, 'speculator');
  assert.equal(pre.total, 4, 'two records per target landed this cycle');
  assert.equal(pre.heirRecords, 2);
  assert.equal(pre.slaveRecords, 2);
  assert.equal(pre.heirPsyche, 80);
  assert.equal(pre.slaveWork, 70);
  assert.equal(pre.slaveHealth, 64);
  say('seeded', JSON.stringify(pre));

  phase = 'lineage';
  await driver.clickNavTab(/^Polity$/i);
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="polity-subtab-lineage"]')), 8000, 80, 'the Polity subtabs did not appear');
  const wentLineage = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="polity-subtab-lineage"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentLineage, true, 'the Domus & Lineage subtab was not found');
  await driver.waitFor(() => Boolean(document.querySelector('[data-testid="domus-subtab-family"]')), 8000, 80, 'the Domus subtabs did not appear');
  const tabs = await cdp.evaluate(() => ({
    family: document.querySelector('[data-testid="domus-subtab-family"]')?.getAttribute('aria-selected'),
    servitude: Boolean(document.querySelector('[data-testid="domus-subtab-servitude"]')),
    cards: document.querySelectorAll('[data-testid="domus-heir-card"]').length,
  }));
  assert.equal(tabs.family, 'true', 'House & Heirs is the default Domus subtab');
  assert.equal(tabs.servitude, true, 'the seeded slave opens the Servitude subtab');
  assert.equal(tabs.cards, 1, 'one heir card is rendered');
  say('lineage', JSON.stringify(tabs));

  phase = 'heir-capped';
  const openedHeir = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: HEIR_NAME });
  assert.equal(openedHeir, 'clicked', 'the heir Zersetzung summary was not found: ' + openedHeir);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not render', [HEIR_ID]);

  const heirCapped = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(heirCapped.count, COUNT_TWO, 'the heir count line reads 2/2 — the next strike is refused');
  assert.equal(heirCapped.edge, EDGE_LINE, 'the Speculator edge line stands beside the heir count at the cap');
  say('heir count two', JSON.stringify(heirCapped));
  await captureCount(HEIR_ID, SHOT_HEIR_TWO);

  phase = 'heir-refused';
  const heirClicked = await clickSimpleSabotage(HEIR_ID);
  assert.equal(heirClicked, 'clicked', 'the heir Simple Sabotage button could not be clicked: ' + heirClicked);
  await driver.waitFor(({ name }) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 60, 'the heir cap-refusal toast did not appear', [{ name: HEIR_NAME }]);
  const heirToast = await cdp.evaluate(({ name }) => {
    const el = Array.from(document.querySelectorAll('[role="status"]')).find((n) => (n.textContent || '').includes(name + ' has already been worked 2 times this cycle'));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }, { name: HEIR_NAME });
  assert.ok(heirToast && heirToast.includes('has already been worked 2 times this cycle'), 'the heir refusal toast names the cap');
  assert.ok(heirToast.includes('the shadow leaves the target in peace until the next cycle'), 'the heir refusal toast names the reset');
  say('heir refusal toast', JSON.stringify(heirToast));
  const heirRefused = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    return {
      dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      forTarget: (c.zersetzungRecords || []).filter((r) => r.targetId === id && r.targetKind === 'heir' && r.cycle === c.cycle).length,
      psyche: h ? h.psyche : null,
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(heirRefused.dinarii, pre.dinarii, 'a refused third heir strike spends no DA');
  assert.equal(heirRefused.total, 4, 'a refused third heir strike writes no record');
  assert.equal(heirRefused.forTarget, 2, 'the heir still has exactly two records this cycle');
  assert.equal(heirRefused.psyche, 80, 'a refused third heir strike leaves psyche untouched');
  assert.equal(heirRefused.count, COUNT_TWO, 'the heir count line still reads 2/2 after the refusal');
  say('heir refused', JSON.stringify(heirRefused));
  await captureCount(HEIR_ID, SHOT_HEIR_REFUSED);
  await dismissToast();

  phase = 'slave-capped';
  const wentServitude = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-servitude"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentServitude, true, 'the Servitude Domus subtab could not be clicked');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the slave Zersetzung summary did not render', [SLAVE_NAME]);
  const openedSlave = await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    if (!sum) return 'nosummary';
    const details = sum.closest('details');
    if (details && !details.open) sum.click();
    return 'clicked';
  }, { name: SLAVE_NAME });
  assert.equal(openedSlave, 'clicked', 'the slave Zersetzung summary was not found: ' + openedSlave);
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the slave count line did not render', [SLAVE_ID]);

  const slaveCapped = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
  }), { id: SLAVE_ID });
  assert.equal(slaveCapped.count, COUNT_TWO, 'the slave count line reads 2/2 — the next strike is refused');
  assert.equal(slaveCapped.edge, false, 'a slave has no psyche meter: no Speculator edge line');
  say('slave count two', JSON.stringify(slaveCapped));
  await captureCount(SLAVE_ID, SHOT_SLAVE_TWO);

  phase = 'slave-refused';
  const slaveClicked = await clickSimpleSabotage(SLAVE_ID);
  assert.equal(slaveClicked, 'clicked', 'the slave Simple Sabotage button could not be clicked: ' + slaveClicked);
  await driver.waitFor(({ name }) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 60, 'the slave cap-refusal toast did not appear', [{ name: SLAVE_NAME }]);
  const slaveToast = await cdp.evaluate(({ name }) => {
    const el = Array.from(document.querySelectorAll('[role="status"]')).find((n) => (n.textContent || '').includes(name + ' has already been worked 2 times this cycle'));
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }, { name: SLAVE_NAME });
  assert.ok(slaveToast && slaveToast.includes('has already been worked 2 times this cycle'), 'the slave refusal toast names the cap');
  say('slave refusal toast', JSON.stringify(slaveToast));
  const slaveRefused = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const s = (c.slaves || []).find((x) => x.id === id);
    return {
      dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      forTarget: (c.zersetzungRecords || []).filter((r) => r.targetId === id && r.targetKind === 'slave' && r.cycle === c.cycle).length,
      workRate: s ? s.workRate : null, health: s ? s.health : null,
    };
  }, { key: KEY, id: SLAVE_ID });
  assert.equal(slaveRefused.dinarii, pre.dinarii, 'a refused third slave strike spends no DA');
  assert.equal(slaveRefused.total, 4, 'a refused third slave strike writes no record');
  assert.equal(slaveRefused.forTarget, 2, 'the slave still has exactly two records this cycle');
  assert.equal(slaveRefused.workRate, 70, 'a refused third slave strike leaves workRate untouched');
  assert.equal(slaveRefused.health, 64, 'a refused third slave strike leaves health untouched');
  say('slave refused', JSON.stringify(slaveRefused));
  await captureCount(SLAVE_ID, SHOT_SLAVE_REFUSED);
  await dismissToast();

  phase = 'advance';
  const hud = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="hud-advance-cycle-btn"]');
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
  await driver.waitFor(() => Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 8000, 100, 'the cycle ledger digest did not open');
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

  const digestTop = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'missing';
    const r = dlg.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(60, r.height / 2));
    return hit && dlg.contains(hit) ? 'clear' : 'covered';
  });
  assert.equal(digestTop, 'clear', 'the cycle ledger digest is the visible top element');
  say('digest top', digestTop);

  const sealed = await cdp.evaluate(() => {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find((d) => /Seal the Ledger/i.test(d.textContent || ''));
    if (!dlg) return 'nodigest';
    const btn = Array.from(dlg.querySelectorAll('button')).find((b) => /^Seal the Ledger$/i.test((b.textContent || '').trim()));
    if (!btn) return 'nobtn';
    if (btn.disabled) return 'disabled';
    btn.click();
    return 'clicked';
  });
  assert.equal(sealed, 'clicked', 'the Seal the Ledger button could not be clicked: ' + sealed);
  await driver.waitFor(() => !Array.from(document.querySelectorAll('[role="dialog"]')).some((d) => /Seal the Ledger/i.test(d.textContent || '')), 5000, 60, 'the cycle ledger digest did not close after Seal');
  await sleep(250);
  await driver.waitFor(({ key }) => { const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign; return Boolean(c) && c.cycle === 2; }, 4000, 50, 'the cycle did not become 2 after sealing the ledger', [{ key: KEY }]);
  const post = await cdp.evaluate(({ key, heirId, slaveId }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === heirId);
    const s = (c.slaves || []).find((x) => x.id === slaveId);
    return {
      cycle: c.cycle, dinarii: c.dinarii, total: (c.zersetzungRecords || []).length,
      thisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length,
      heirThere: Boolean(h), slaveThere: Boolean(s),
      heirPsyche: h ? h.psyche : null, slaveWork: s ? s.workRate : null, slaveHealth: s ? s.health : null,
    };
  }, { key: KEY, heirId: HEIR_ID, slaveId: SLAVE_ID });
  assert.equal(post.cycle, 2, 'the cycle rolled to 2');
  assert.equal(post.thisCycle, 0, 'the new cycle opens with no Zersetzung records yet');
  assert.equal(post.total, 4, 'the old cycle records remain in the shared ledger');
  assert.equal(post.heirThere, true, 'the heir is still in the dynasty after the cycle');
  assert.equal(post.slaveThere, true, 'the slave is still in the household after the cycle');
  // The turn of the cycle pays income (1000 → 1044); the two refused strikes
  // spent nothing above: right after each refusal dinarii was still pre.dinarii.
  assert.ok(post.dinarii >= pre.dinarii, 'the cycle advance does not charge the refused strikes');
  say('after cycle', JSON.stringify(post));

  phase = 'heir-reset';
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
  const heirReset = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
  }), { id: HEIR_ID });
  assert.equal(heirReset.count, COUNT_ZERO, 'in cycle 2 the heir count line reads 0/2 — two left');
  assert.equal(heirReset.edge, EDGE_LINE, 'the Speculator edge line returns with the reset heir count');
  say('heir reset', JSON.stringify(heirReset));
  await captureCount(HEIR_ID, SHOT_HEIR_RESET);

  phase = 'slave-reset';
  const wentServitude2 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-servitude"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentServitude2, true, 'the Servitude Domus subtab could not be clicked after the cycle');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the slave Zersetzung summary did not return after the cycle', [SLAVE_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: SLAVE_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the slave count line did not return after the cycle', [SLAVE_ID]);
  const slaveReset = await cdp.evaluate(({ id }) => ({
    count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
    edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
  }), { id: SLAVE_ID });
  assert.equal(slaveReset.count, COUNT_ZERO, 'in cycle 2 the slave count line reads 0/2 — two left');
  assert.equal(slaveReset.edge, false, 'the slave still has no Speculator edge line after the reset');
  say('slave reset', JSON.stringify(slaveReset));
  await captureCount(SLAVE_ID, SHOT_SLAVE_RESET);

  console.log('WAVE152_ZERSETZUNG_CAP_RESET_PROOF_OK');

  phase = 'heir-restrike';
  // The reset cap must be spendable again: return to House & Heirs, open the
  // heir, and land one Simple Sabotage in cycle 2.
  const wentFamily2 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentFamily2, true, 'the House & Heirs Domus subtab could not be clicked after the reset');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return for the post-reset strike', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return for the post-reset strike', [HEIR_ID]);
  const heirBeforeRestrike = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null;
  }, { id: HEIR_ID });
  assert.equal(heirBeforeRestrike, COUNT_ZERO, 'the reset heir count still reads 0/2 before the post-reset strike');

  const restrikeClicked = await clickSimpleSabotage(HEIR_ID);
  assert.equal(restrikeClicked, 'clicked', 'the heir Simple Sabotage button could not be clicked after the reset: ' + restrikeClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 1/2 after the reset', [{ id: HEIR_ID, want: COUNT_ONE }]);
  say('heir restrike count flipped');
  await driver.waitFor(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && c.cycle === 2 && (c.zersetzungRecords || []).filter((r) => r.cycle === 2).length === 1;
  }, 4000, 50, 'the post-reset Zersetzung record did not reach the autosave', [{ key: KEY }]);

  const heirRestrike = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rec = (c.zersetzungRecords || []).find((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir');
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      cycle: c.cycle, dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      thisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      record: rec ? { cycle: rec.cycle, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, summary: rec.summary } : null,
      psyche: h ? h.psyche : null,
      disorder: h ? (h.disorder ?? null) : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(heirRestrike.cycle, 2, 'the post-reset strike lands in cycle 2');
  assert.equal(heirRestrike.count, COUNT_ONE, 'the heir count line reads 1/2 after the post-reset strike');
  assert.equal(heirRestrike.edge, EDGE_LINE, 'the Speculator edge line stands beside the post-reset count');
  assert.equal(heirRestrike.total, 5, 'the post-reset strike writes a fifth record into the shared ledger');
  assert.equal(heirRestrike.thisCycle, 1, 'the post-reset strike is the first record of cycle 2');
  assert.equal(heirRestrike.heirThisCycle, 1, 'the heir has exactly one cycle-2 record');
  assert.ok(heirRestrike.record, 'the post-reset heir record is in the ledger');
  assert.equal(heirRestrike.record.cycle, 2, 'the ledger record is stamped with cycle 2');
  assert.equal(heirRestrike.record.techniqueName, 'Simple Sabotage');
  assert.equal(heirRestrike.record.targetKind, 'heir');
  assert.equal(heirRestrike.record.targetName, HEIR_NAME);
  assert.ok(heirRestrike.record.summary.startsWith('Simple Sabotage against your kin Octavius Vex (psyche 80→70)'), 'the ledger summary names the 80→70 drop: ' + heirRestrike.record.summary);
  assert.ok(heirRestrike.record.summary.includes("The Speculator's Commission adds +2 psyche."), 'the ledger summary keeps the Speculator edge note');
  assert.equal(heirRestrike.psyche, 70, 'Simple Sabotage + the Speculator edge: psyche 80→70 after the reset');
  assert.equal(heirRestrike.disorder, null, 'psyche 70 is above the paranoia threshold');
  assert.equal(heirRestrike.dinarii, post.dinarii - 45, 'the post-reset Simple Sabotage costs 45 DA (1044 → 999)');
  say('heir restrike', JSON.stringify(heirRestrike));
  say('heir restrike deed cinematic', await dismissDeed());
  await captureCount(HEIR_ID, SHOT_HEIR_RESTRIKE);

  console.log('WAVE153_ZERSETZUNG_RESET_RESTRIKE_PROOF_OK');


  phase = 'slave-restrike';
  // The reset must reopen the slave's count too: Servitude, open Aelia, read
  // 0/2, then land one Simple Sabotage in cycle 2.
  const wentServitude3 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-servitude"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentServitude3, true, 'the Servitude Domus subtab could not be clicked for the post-reset slave strike');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the slave Zersetzung summary did not return for the post-reset strike', [SLAVE_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: SLAVE_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the slave count line did not return for the post-reset strike', [SLAVE_ID]);
  const slaveBeforeRestrike = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
    };
  }, { id: SLAVE_ID });
  assert.equal(slaveBeforeRestrike.count, COUNT_ZERO, 'the reset slave count still reads 0/2 before the post-reset strike');
  assert.equal(slaveBeforeRestrike.edge, false, 'the slave still has no Speculator edge line before the post-reset strike');

  const slaveRestrikeClicked = await clickSimpleSabotage(SLAVE_ID);
  assert.equal(slaveRestrikeClicked, 'clicked', 'the slave Simple Sabotage button could not be clicked after the reset: ' + slaveRestrikeClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the slave count line did not flip to 1/2 after the reset', [{ id: SLAVE_ID, want: COUNT_ONE }]);
  say('slave restrike count flipped');
  await driver.waitFor(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && c.cycle === 2 && (c.zersetzungRecords || []).filter((r) => r.cycle === 2).length === 2;
  }, 4000, 50, 'the post-reset slave Zersetzung record did not reach the autosave', [{ key: KEY }]);

  const slaveRestrike = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const s = (c.slaves || []).find((x) => x.id === id);
    const rec = (c.zersetzungRecords || []).find((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'slave');
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
      cycle: c.cycle, dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      thisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length,
      slaveThisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'slave').length,
      record: rec ? { cycle: rec.cycle, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, summary: rec.summary } : null,
      workRate: s ? s.workRate : null,
      health: s ? s.health : null,
    };
  }, { key: KEY, id: SLAVE_ID });
  assert.equal(slaveRestrike.cycle, 2, 'the post-reset slave strike lands in cycle 2');
  assert.equal(slaveRestrike.count, COUNT_ONE, 'the slave count line reads 1/2 after the post-reset strike');
  assert.equal(slaveRestrike.edge, false, 'the post-reset slave count keeps no Speculator edge line');
  assert.equal(slaveRestrike.total, 6, 'the post-reset slave strike writes a sixth record into the shared ledger');
  assert.equal(slaveRestrike.thisCycle, 2, 'cycle 2 now holds two records — the heir and the slave');
  assert.equal(slaveRestrike.slaveThisCycle, 1, 'the slave has exactly one cycle-2 record');
  assert.ok(slaveRestrike.record, 'the post-reset slave record is in the ledger');
  assert.equal(slaveRestrike.record.cycle, 2, 'the slave ledger record is stamped with cycle 2');
  assert.equal(slaveRestrike.record.techniqueName, 'Simple Sabotage');
  assert.equal(slaveRestrike.record.targetKind, 'slave');
  assert.equal(slaveRestrike.record.targetName, SLAVE_NAME);
  assert.equal(slaveRestrike.record.summary, 'Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).', 'the slave ledger summary names the work and health move');
  assert.equal(slaveRestrike.workRate, 85, 'Simple Sabotage after the reset: workRate 70 → 85');
  assert.equal(slaveRestrike.health, 56, 'Simple Sabotage after the reset: health 64 → 56');
  assert.equal(slaveRestrike.dinarii, heirRestrike.dinarii - 45, 'the post-reset slave Simple Sabotage costs 45 DA (999 → 954)');
  say('slave restrike', JSON.stringify(slaveRestrike));
  say('slave restrike deed cinematic', await dismissDeed());
  await captureCount(SLAVE_ID, SHOT_SLAVE_RESTRIKE);

  console.log('WAVE154_ZERSETZUNG_SLAVE_RESTRIKE_PROOF_OK');


  phase = 'heir-recap';
  // The cycle-2 cap must re-arm: from 1/2 the heir's second strike reaches
  // 2/2, drops psyche 70 → 60 (Paranoia: the ≤60 threshold) and a third
  // click must be refused again without changing anything.
  const wentFamily3 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-family"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentFamily3, true, 'the House & Heirs Domus subtab could not be clicked for the re-armed cap');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the heir Zersetzung summary did not return for the re-armed cap', [HEIR_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: HEIR_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the heir count line did not return for the re-armed cap', [HEIR_ID]);
  const heirBeforeRecap = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    const edge = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      edge: edge ? (edge.textContent || '').replace(/\s+/g, ' ').trim() : null,
    };
  }, { id: HEIR_ID });
  assert.equal(heirBeforeRecap.count, COUNT_ONE, 'the heir reads 1/2 before the second cycle-2 strike');
  assert.equal(heirBeforeRecap.edge, EDGE_LINE, 'the Speculator edge line still stands before the second cycle-2 strike');

  const recapClicked = await clickSimpleSabotage(HEIR_ID);
  assert.equal(recapClicked, 'clicked', 'the heir Simple Sabotage button could not be clicked for the re-armed cap: ' + recapClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the heir count line did not flip to 2/2 after the second cycle-2 strike', [{ id: HEIR_ID, want: COUNT_TWO }]);
  say('heir recap count flipped to 2/2');
  await driver.waitFor(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && c.cycle === 2 && (c.zersetzungRecords || []).filter((r) => r.cycle === 2).length === 3;
  }, 4000, 50, 'the second cycle-2 heir Zersetzung record did not reach the autosave', [{ key: KEY }]);

  const heirRecap = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const h = (c.dynasty?.heirs || []).find((x) => x.id === id);
    const rec = (c.zersetzungRecords || []).find((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir');
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      edge: (() => { const el = document.querySelector('[data-testid="zersetzung-edge-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      cycle: c.cycle, dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      thisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length,
      heirThisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'heir').length,
      record: rec ? { cycle: rec.cycle, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, summary: rec.summary } : null,
      psyche: h ? h.psyche : null,
      disorder: h ? (h.disorder ?? null) : null,
      affinity: h ? h.affinity : null,
      autonomyMood: h ? h.autonomyMood : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(heirRecap.cycle, 2, 'the re-armed cap strike lands in cycle 2');
  assert.equal(heirRecap.count, COUNT_TWO, 'the heir count line is back at 2/2 after the second cycle-2 strike');
  assert.equal(heirRecap.edge, EDGE_LINE, 'the Speculator edge line stands beside the re-armed 2/2 count');
  assert.equal(heirRecap.total, 7, 'the re-armed cap strike writes a seventh record into the shared ledger');
  assert.equal(heirRecap.thisCycle, 3, 'cycle 2 now holds three records — two heir and one slave');
  assert.equal(heirRecap.heirThisCycle, 2, 'the heir has two cycle-2 records — the cap is full again');
  assert.ok(heirRecap.record, 'the second cycle-2 heir record is in the ledger');
  assert.equal(heirRecap.record.cycle, 2, 'the second cycle-2 heir record is stamped cycle 2');
  assert.equal(heirRecap.record.techniqueName, 'Simple Sabotage');
  assert.equal(heirRecap.record.targetKind, 'heir');
  assert.equal(heirRecap.record.targetName, HEIR_NAME);
  assert.equal(heirRecap.record.summary, 'Simple Sabotage against your kin Octavius Vex (psyche 70→60, Paranoia). The Speculator\'s Commission adds +2 psyche.', 'the ledger summary names the 70→60 drop and the Paranoia label');
  assert.equal(heirRecap.psyche, 60, 'Simple Sabotage + the Speculator edge: psyche 70→60 after the reset is spent');
  assert.equal(heirRecap.disorder, 'Paranoia', 'psyche 60 crosses the Paranoia threshold');
  assert.equal(heirRecap.affinity, -40, 'affinity falls 20 more: −20 → −40');
  assert.equal(heirRecap.autonomyMood, 'Rebellious', 'the mood stays Rebellious');
  assert.equal(heirRecap.dinarii, slaveRestrike.dinarii - 45, 'the second cycle-2 Simple Sabotage costs 45 DA (954 → 909)');
  say('heir recap', JSON.stringify(heirRecap));
  say('heir recap deed cinematic', await dismissDeed());
  await captureCount(HEIR_ID, SHOT_HEIR_REARMED);

  // The cap is armed again: a third cycle-2 click must be refused by toast and
  // leave the ledger, the purse, the psyche and the caption untouched.
  const recapRefuseClicked = await clickSimpleSabotage(HEIR_ID);
  assert.equal(recapRefuseClicked, 'clicked', 'the heir Simple Sabotage button could not be clicked for the re-armed refusal: ' + recapRefuseClicked);
  await driver.waitFor((name) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 50, 'the re-armed cap refusal toast did not appear', [HEIR_NAME]);
  const recapRefusal = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const h = c ? (c.dynasty?.heirs || []).find((x) => x.id === id) : null;
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      dinarii: c ? c.dinarii : null,
      total: c ? (c.zersetzungRecords || []).length : null,
      thisCycle: c ? (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length : null,
      psyche: h ? h.psyche : null,
      disorder: h ? (h.disorder ?? null) : null,
    };
  }, { key: KEY, id: HEIR_ID });
  assert.equal(recapRefusal.count, COUNT_TWO, 'the refused third cycle-2 click leaves the count at 2/2');
  assert.equal(recapRefusal.dinarii, heirRecap.dinarii, 'the refused third click spends no DA (909)');
  assert.equal(recapRefusal.total, 7, 'the refused third click writes no eighth record');
  assert.equal(recapRefusal.thisCycle, 3, 'cycle 2 still holds three records after the refusal');
  assert.equal(recapRefusal.psyche, 60, 'the refused third click leaves psyche at 60');
  assert.equal(recapRefusal.disorder, 'Paranoia', 'the refused third click leaves the Paranoia label in place');
  say('heir recap refusal', JSON.stringify(recapRefusal));
  await captureCount(HEIR_ID, SHOT_HEIR_REFUSED_AGAIN);
  await dismissToast();

  console.log('WAVE155_ZERSETZUNG_REARMED_CAP_PROOF_OK');


  phase = 'slave-recap';
  // The slave's cap must re-arm too: from 1/2 a second strike reaches 2/2,
  // workRate 85 → 100 (clamped) and health 56 → 48; a third click is refused.
  const wentServitude4 = await cdp.evaluate(() => { const b = document.querySelector('[data-testid="domus-subtab-servitude"]'); if (!b) return false; b.click(); return true; });
  assert.equal(wentServitude4, true, 'the Servitude Domus subtab could not be clicked for the re-armed slave cap');
  await driver.waitFor((name) => Array.from(document.querySelectorAll('summary')).some((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name)), 6000, 60, 'the slave Zersetzung summary did not return for the re-armed cap', [SLAVE_NAME]);
  await cdp.evaluate(({ name }) => {
    const sum = Array.from(document.querySelectorAll('summary')).find((el) => (el.textContent || '').includes('Zersetzung — Decompose ' + name));
    const details = sum && sum.closest('details');
    if (details && !details.open) sum.click();
  }, { name: SLAVE_NAME });
  await driver.waitFor((id) => Boolean(document.querySelector('[data-testid="zersetzung-count-' + id + '"]')), 4000, 50, 'the slave count line did not return for the re-armed cap', [SLAVE_ID]);
  const slaveBeforeRecap = await cdp.evaluate(({ id }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
    };
  }, { id: SLAVE_ID });
  assert.equal(slaveBeforeRecap.count, COUNT_ONE, 'the slave reads 1/2 before the second cycle-2 strike');
  assert.equal(slaveBeforeRecap.edge, false, 'the slave has no edge line before the second cycle-2 strike');

  const slaveRecapClicked = await clickSimpleSabotage(SLAVE_ID);
  assert.equal(slaveRecapClicked, 'clicked', 'the slave Simple Sabotage button could not be clicked for the re-armed cap: ' + slaveRecapClicked);
  await driver.waitFor(({ id, want }) => {
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return Boolean(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want;
  }, 4000, 50, 'the slave count line did not flip to 2/2 after the second cycle-2 strike', [{ id: SLAVE_ID, want: COUNT_TWO }]);
  say('slave recap count flipped to 2/2');
  await driver.waitFor(({ key }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    return Boolean(c) && c.cycle === 2 && (c.zersetzungRecords || []).filter((r) => r.cycle === 2).length === 4;
  }, 4000, 50, 'the second cycle-2 slave Zersetzung record did not reach the autosave', [{ key: KEY }]);

  const slaveRecap = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    if (!c) return null;
    const s = (c.slaves || []).find((x) => x.id === id);
    const rec = (c.zersetzungRecords || []).find((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'slave');
    return {
      count: (() => { const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]'); return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null; })(),
      edge: Boolean(document.querySelector('[data-testid="zersetzung-edge-' + id + '"]')),
      cycle: c.cycle, dinarii: c.dinarii,
      total: (c.zersetzungRecords || []).length,
      thisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length,
      slaveThisCycle: (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle && r.targetId === id && r.targetKind === 'slave').length,
      record: rec ? { cycle: rec.cycle, techniqueName: rec.techniqueName, targetKind: rec.targetKind, targetName: rec.targetName, summary: rec.summary } : null,
      workRate: s ? s.workRate : null,
      health: s ? s.health : null,
    };
  }, { key: KEY, id: SLAVE_ID });
  assert.equal(slaveRecap.cycle, 2, 'the re-armed slave cap strike lands in cycle 2');
  assert.equal(slaveRecap.count, COUNT_TWO, 'the slave count line is back at 2/2 after the second cycle-2 strike');
  assert.equal(slaveRecap.edge, false, 'the slave still has no Speculator edge line beside the re-armed 2/2 count');
  assert.equal(slaveRecap.total, 8, 'the re-armed slave cap strike writes an eighth record into the shared ledger');
  assert.equal(slaveRecap.thisCycle, 4, 'cycle 2 now holds four records — two heir and two slave');
  assert.equal(slaveRecap.slaveThisCycle, 2, 'the slave has two cycle-2 records — its cap is full again');
  assert.ok(slaveRecap.record, 'the second cycle-2 slave record is in the ledger');
  assert.equal(slaveRecap.record.cycle, 2, 'the second cycle-2 slave record is stamped cycle 2');
  assert.equal(slaveRecap.record.techniqueName, 'Simple Sabotage');
  assert.equal(slaveRecap.record.targetKind, 'slave');
  assert.equal(slaveRecap.record.targetName, SLAVE_NAME);
  assert.equal(slaveRecap.record.summary, 'Simple Sabotage against slave Aelia the Bound (+15 work, -8 health).', 'the second cycle-2 slave summary keeps the work and health move');
  assert.equal(slaveRecap.workRate, 100, 'Simple Sabotage after the reset: workRate 85 → 100 (clamped)');
  assert.equal(slaveRecap.health, 48, 'Simple Sabotage after the reset: health 56 → 48');
  assert.equal(slaveRecap.dinarii, recapRefusal.dinarii - 45, 'the second cycle-2 slave Simple Sabotage costs 45 DA (909 → 864)');
  say('slave recap', JSON.stringify(slaveRecap));
  say('slave recap deed cinematic', await dismissDeed());
  await captureCount(SLAVE_ID, SHOT_SLAVE_REARMED);

  // The slave's cap is armed again: a third cycle-2 click must be refused by
  // toast and leave the ledger, the purse and the body untouched.
  const slaveRecapRefuseClicked = await clickSimpleSabotage(SLAVE_ID);
  assert.equal(slaveRecapRefuseClicked, 'clicked', 'the slave Simple Sabotage button could not be clicked for the re-armed refusal: ' + slaveRecapRefuseClicked);
  await driver.waitFor((name) => Array.from(document.querySelectorAll('[role="status"]')).some((el) => (el.textContent || '').includes(name + ' has already been worked 2 times this cycle')), 3000, 50, 'the re-armed slave cap refusal toast did not appear', [SLAVE_NAME]);
  const slaveRecapRefusal = await cdp.evaluate(({ key, id }) => {
    const c = JSON.parse(localStorage.getItem(key) || 'null')?.autosave?.payload?.campaign;
    const s = c ? (c.slaves || []).find((x) => x.id === id) : null;
    const el = document.querySelector('[data-testid="zersetzung-count-' + id + '"]');
    return {
      count: el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : null,
      dinarii: c ? c.dinarii : null,
      total: c ? (c.zersetzungRecords || []).length : null,
      thisCycle: c ? (c.zersetzungRecords || []).filter((r) => r.cycle === c.cycle).length : null,
      workRate: s ? s.workRate : null,
      health: s ? s.health : null,
    };
  }, { key: KEY, id: SLAVE_ID });
  assert.equal(slaveRecapRefusal.count, COUNT_TWO, 'the refused third cycle-2 slave click leaves the count at 2/2');
  assert.equal(slaveRecapRefusal.dinarii, slaveRecap.dinarii, 'the refused third slave click spends no DA (864)');
  assert.equal(slaveRecapRefusal.total, 8, 'the refused third slave click writes no ninth record');
  assert.equal(slaveRecapRefusal.thisCycle, 4, 'cycle 2 still holds four records after the refusal');
  assert.equal(slaveRecapRefusal.workRate, 100, 'the refused third slave click leaves workRate at 100');
  assert.equal(slaveRecapRefusal.health, 48, 'the refused third slave click leaves health at 48');
  say('slave recap refusal', JSON.stringify(slaveRecapRefusal));
  await captureCount(SLAVE_ID, SHOT_SLAVE_REFUSED_AGAIN);
  await dismissToast();

  console.log('WAVE156_ZERSETZUNG_SLAVE_REARMED_CAP_PROOF_OK');
} catch (err) {
  console.error('E2E FAIL [' + phase + ']', err && err.stack ? err.stack : err);
  try { console.error('URL', driver && driver.baseUrl); } catch {}
  process.exitCode = 1;
} finally {
  try { if (driver) await driver.close(); } catch (e) { console.error('close:', e && e.message); }
}
