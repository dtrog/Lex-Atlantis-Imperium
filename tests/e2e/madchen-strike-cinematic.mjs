// Wave 108 — the Mädchen's strike cinema in a real browser.
// A seeded household holds an Elite Mädchen at 95 bloodlust and two heirs.
// She executes her own daughter: the engine settles the kill, and the 3D strike
// stage must open on top of the citadel world with the right victim class,
// severity (decapitate at 85+) and a severs-a-head beat, then close cleanly.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { AppDriver, sleep } from './app-driver.mjs';

const OUT = fileURLToPath(new URL('../../docs/screenshots/', import.meta.url));
const SLOT_KEY = 'lex_atlantis_imperium_slots_v2';
const HEIR_ID = 'heir_e2e_lyra';
const TARGET_ID = 'heir_e2e_brutus';

let driver = await AppDriver.start({ build: process.env.CIVIC_E2E_BUILD === '1' });
let cdp = driver.cdp;

async function waitFor(fn, timeout = 10000, poll = 120, args = []) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      const v = await cdp.evaluate(fn, ...args);
      if (v) return v;
    } catch (e) {
      last = e;
    }
    await sleep(poll);
  }
  throw new Error('waitFor timeout ' + timeout + (last ? ' ' + last.message : ''));
}

try {
  await driver.resetAndBoot('?autostart=1');
  await sleep(500);
  await waitFor(() => Boolean(document.querySelector('[data-testid="world3d-view"]')), 9000);
  await driver.activateButtonByText(/^Save$/i);
  await waitFor(() => Boolean(document.querySelector('[aria-labelledby="save-load-modal-title"]')), 5000);

  const res = await cdp.evaluate(
    (seed) => {
      const a = JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null');
      const c = a?.autosave?.payload?.campaign;
      if (!c) return 'none';
      c.dinarii = Math.max(Number(c.dinarii) || 0, 1200);
      const lyra = {
        ...seed.heir,
        id: seed.heirId,
        name: 'Lyra Corvus',
        gender: 'female',
        stats: seed.gritty,
        ageCycles: 20,
        madchen: {
          enrolled: true,
          firstBloodCycle: 1,
          trainingCycles: 4,
          graduated: true,
          bloodlust: 95,
          heat: 0,
          notoriety: 0,
          bloodRites: { completed: 4, fatalities: 4, humiliations: 0 },
        },
        combatLevel: 2,
      };
      const brutus = { ...seed.heir, id: seed.targetId, name: 'Brutus Corvus', gender: 'male', stats: { ...seed.gritty }, ageCycles: 17 };
      c.dynasty = { ...c.dynasty, spouseName: 'Livia Corvus', heirs: [lyra, brutus] };
      localStorage.setItem('lex_atlantis_imperium_slots_v2', JSON.stringify(a));
      const dlg = document.querySelector('[aria-labelledby="save-load-modal-title"]');
      const btn = Array.from(dlg?.querySelectorAll('button') || []).find((x) => /^Load Autosave$/i.test((x.textContent || '').trim()));
      if (!btn) return 'nobtn';
      if (btn.disabled) return 'disabled';
      btn.click();
      return 'clicked';
    },
    {
      heirId: HEIR_ID,
      targetId: TARGET_ID,
      gritty: { might: 34, agility: 36, intellect: 30, charisma: 30, cunning: 30, resilience: 38 },
      heir: {
        generation: 2,
        bornCycle: 0,
        parentSpouseName: 'Livia Corvus',
        inheritedTraitIds: [],
        potentialStats: {},
        doctrineFocus: 'Martial',
        isDesignatedHeir: false,
        tutoringLevel: 4,
        affinity: 22,
        politicalStance: 'Iron Tyranny',
        autonomyMood: 'Devoted',
        willingToJoinMission: false,
      },
    }
  );
  assert.equal(res, 'clicked');
  await waitFor(() => !document.querySelector('[aria-labelledby="save-load-modal-title"]'), 6000);
  await driver.clickNavTab(/^(Polity|Vetting.*)$/i);
  await sleep(500);
  await cdp.evaluate(() => document.querySelector('[data-testid="polity-subtab-lineage"]')?.click());
  await sleep(500);

  const opened = await cdp.evaluate(
    (heirId, targetId) => {
      const details = document.querySelector('[data-testid="madchen-executions-' + heirId + '"]');
      if (details) details.open = true;
      const btn = document.querySelector('[data-testid="madchen-exec-' + targetId + '-' + heirId + '"]');
      if (!btn) {
        return { missing: true, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 700) };
      }
      if (btn.disabled) return { disabled: true };
      const label = (btn.textContent || '').replace(/\s+/g, ' ').trim();
      btn.click();
      return { clicked: true, label };
    },
    HEIR_ID,
    TARGET_ID
  );
  console.log('EXEC CLICK', JSON.stringify(opened));
  assert.equal(opened.clicked, true, 'the family execution CTA must be available: ' + JSON.stringify(opened).slice(0, 600));

  const cine = await waitFor(
    () => {
      const el = document.querySelector('[data-testid="madchen-strike-cinematic"]');
      if (!el) return null;
      return {
        outcome: el.getAttribute('data-outcome'),
        severity: el.getAttribute('data-severity'),
        victimKind: el.getAttribute('data-victim-kind'),
        beat: el.getAttribute('data-beat'),
        title: document.querySelector('#madchen-strike-title')?.textContent?.replace(/\s+/g, ' ').trim() || '',
        verdict: document.querySelector('[data-testid="madchen-strike-verdict"]')?.textContent?.replace(/\s+/g, ' ').trim() || '',
        text: el.innerText.replace(/\s+/g, ' ').slice(0, 500),
      };
    },
    6000,
    80
  );
  console.log('STRIKE CINEMA', JSON.stringify(cine));
  assert.equal(cine.victimKind, 'family', 'the victim class reaches the stage');
  assert.ok(cine.outcome === 'success' || cine.outcome === 'failure', 'the outcome reaches the stage');
  if (cine.outcome === 'success') assert.equal(cine.severity, 'decapitate', '95 bloodlust decapitates');
  else assert.equal(cine.severity, 'miss', 'a failure is a miss');
  assert.match(cine.verdict, /Lyra Corvus/);
  assert.match(cine.verdict, /Brutus Corvus/);
  if (cine.outcome === 'success') assert.match(cine.title, /house closes its own account/i);
  else assert.match(cine.title, /goes wide/i);
  console.log('BROWSER ERRORS', JSON.stringify(cdp.getErrors()).slice(0, 2000));

  await sleep(400);
  await writeFile(OUT + 'madchen-strike-cinematic-live.png', await cdp.captureScreenshot());

  // The stage must advance on its own to its end beat and offer Close.
  const reachedDone = await waitFor(() => document.querySelector('[data-testid="madchen-strike-cinematic"]')?.getAttribute('data-beat') === 'done', 7000, 100);
  assert.equal(reachedDone, true, 'the 3-second stage reaches its done beat');
  const close = await cdp.evaluate(() => {
    const b = document.querySelector('[data-testid="madchen-strike-close"]');
    if (!b) return 'missing';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  });
  assert.equal(close, 'clicked');
  await waitFor(() => !document.querySelector('[data-testid="madchen-strike-cinematic"]'), 3000);

  await sleep(900);
  const settled = await cdp.evaluate(
    (heirId, targetId) => {
      const a = JSON.parse(localStorage.getItem('lex_atlantis_imperium_slots_v2') || 'null');
      const c = a?.autosave?.payload?.campaign;
      const h = c?.dynasty?.heirs?.find((x) => x.id === heirId);
      return {
        heirs: (c?.dynasty?.heirs || []).map((x) => x.id),
        bloodlust: h?.madchen?.bloodlust ?? null,
        heat: h?.madchen?.heat ?? null,
        dinarii: c?.dinarii ?? null,
      };
    },
    HEIR_ID,
    TARGET_ID
  );
  console.log('SETTLED', JSON.stringify(settled));
  if (cine.outcome === 'success') {
    assert.equal(settled.heirs.includes(TARGET_ID), false, 'a successful family execution removes the heir');
    assert.equal(settled.bloodlust, 35, 'bloodlust 95 - 60 for a family execution');
    assert.equal(settled.heat, 16, 'a family execution adds 16 heat');
  } else {
    assert.equal(settled.heirs.includes(TARGET_ID), true, 'a failed execution leaves the heir alive');
    assert.equal(settled.bloodlust, 40, 'a failed execution costs 60, refunds 5');
    assert.equal(settled.heat, 14, 'a failed execution adds 14 heat');
  }
  console.log('MADCHEN_STRIKE_CINEMATIC_OK');
} catch (e) {
  console.error('E2E FAIL', e.stack || e);
  try {
    console.error('BROWSER ERRORS', JSON.stringify(driver.cdp.getErrors()).slice(0, 4000));
  } catch {}
  process.exitCode = 1;
} finally {
  try {
    await driver.close();
  } catch {}
}
