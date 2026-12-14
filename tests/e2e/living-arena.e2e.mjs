/**
 * Living Arena E2E smoke — the Wave 1-3 surfaces in a real browser.
 *
 * Covers the arena show (barker, crowd meter, crowd demand, career strip,
 * wager dock) and the living-world inbox (pending dispatch badge, drawer,
 * response resolution). Runs headless like every other tier-1 test.
 */
import assert from 'node:assert/strict';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function dismissTransientModals(driver) {
  // Order matters: accepting a briefing opens the return modal.
  for (let pass = 0; pass < 3; pass += 1) {
    let clicked = false;
    for (const re of [
      /^Accept the Assignment$/i,
      /^Return to the Imperium$/i,
      /^Acknowledge & Close$/i,
      /^Seal the Ledger$/i,
      /^Cross the Cycle$/i,
    ]) {
      if (await driver.hasButton(re)) {
        await driver.clickButton(re);
        clicked = true;
        await sleep(120);
      }
    }
    if (!clicked) break;
  }
}

export function registerTests(register) {
  register({
    id: 'LA-01',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Gladiator Games renders barker, crowd meter, crowd demand, career strip and a placeable wager',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.launchGladiatorGames();

      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-wager"]')),
        8000,
        40,
        'arena wager dock did not mount'
      );

      const surfaces = await driver.cdp.evaluate(() =>
        [
          'combat-arena-3d',
          'barker-box',
          'crowd-meter',
          'crowd-demand',
          'crowd-demand-label',
          'crowd-demand-progress',
          'arena-career',
          'arena-career-title',
          'arena-wager',
        ].map((id) => ({ id, present: Boolean(document.querySelector(`[data-testid="${id}"]`)) }))
      );
      for (const surface of surfaces) {
        assert.equal(surface.present, true, `missing arena surface: ${surface.id}`);
      }

      // Pick the win market and a 25 DA stake; the dock should lock the wager.
      await driver.clickSelector('[data-testid="arena-wager-win"]');
      await driver.clickSelector('[data-testid="arena-wager-amount-25"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="arena-wager-placed"]')),
        4000,
        40,
        'placed wager summary did not appear'
      );
      const placed = await driver.cdp.evaluate(() => {
        const el = document.querySelector('[data-testid="arena-wager-placed"]');
        return el
          ? {
              kind: el.getAttribute('data-kind'),
              amount: el.getAttribute('data-amount'),
              odds: el.getAttribute('data-odds'),
            }
          : null;
      });
      assert.equal(placed?.kind, 'win', 'placed wager should lock the win market');
      assert.equal(placed?.amount, '25', 'placed wager should lock the chosen stake');
      const odds = Number(placed?.odds);
      assert.ok(Number.isFinite(odds) && odds >= 1.4 && odds <= 3.5, `odds out of range: ${placed?.odds}`);

      // The live demand banner must expose its label and progress copy.
      const demandText = await driver.cdp.evaluate(
        () => document.querySelector('[data-testid="crowd-demand"]')?.textContent || ''
      );
      assert.ok(demandText.length > 10, 'crowd demand banner should render text');

      await driver.clearErrorsAndAssertClean('LA-01');
    },
  });

  register({
    id: 'LA-02',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: 'Advancing cycles generates a dispatch; the inbox opens and resolves a response',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      const badgePresent = await driver.cdp.evaluate(() =>
        Boolean(document.querySelector('[data-testid="hud-world-inbox-btn"]'))
      );
      assert.equal(badgePresent, true, 'hegemon HUD should expose the Dispatches button');

      let pending = 0;
      for (let i = 0; i < 6 && pending === 0; i += 1) {
        await driver.clickSelector('[data-testid="hud-advance-cycle-btn"]');
        await sleep(220);
        await dismissTransientModals(driver);
        await sleep(160);
        pending = await driver.cdp.evaluate(() =>
          Number(
            document.querySelector('[data-testid="hud-world-inbox-count"]')?.getAttribute('data-count') ?? 0
          )
        );
      }
      assert.ok(pending > 0, 'the living world should generate at least one pending dispatch');

      await driver.clickSelector('[data-testid="hud-world-inbox-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-inbox"]')),
        4000,
        40,
        'dispatch inbox did not open'
      );

      const before = await driver.cdp.evaluate(() => ({
        cards: document.querySelectorAll('[data-testid="world-dispatch-card"]').length,
        empty: Boolean(document.querySelector('[data-testid="world-dispatch-empty"]')),
      }));
      assert.ok(before.cards > 0, 'inbox should list at least one dispatch card');
      assert.equal(before.empty, false, 'inbox should not show the empty state while pending');

      const responseClick = await driver.cdp.evaluate(() => {
        const buttons = Array.from(
          document.querySelectorAll('[data-testid^="world-dispatch-response-"]')
        ).filter((b) => !b.disabled);
        const first = buttons[0];
        if (!first) return null;
        const testId = first.getAttribute('data-testid');
        const label = (first.textContent || '').trim().slice(0, 60);
        first.click();
        return { testId, label };
      });
      assert.ok(responseClick, 'a pending dispatch should offer an enabled response');
      await sleep(500);
      await dismissTransientModals(driver);

      const after = await driver.cdp.evaluate(() => ({
        inboxOpen: Boolean(document.querySelector('[data-testid="world-inbox"]')),
        cards: document.querySelectorAll('[data-testid="world-dispatch-card"]').length,
        empty: Boolean(document.querySelector('[data-testid="world-dispatch-empty"]')),
        pending: Number(
          document.querySelector('[data-testid="hud-world-inbox-count"]')?.getAttribute('data-count') ?? 0
        ),
      }));
      // The response either removed the card or launched a bout and closed the inbox.
      assert.ok(
        !after.inboxOpen || after.cards < before.cards || after.empty,
        `resolving a dispatch should consume it (before ${before.cards}, after ${after.cards})`
      );
      if (after.inboxOpen) {
        await driver.clickSelector('[data-testid="world-inbox-close"]');
      }

      await driver.clearErrorsAndAssertClean('LA-02');
    },
  });

  register({
    id: 'LA-03',
    tier: 1,
    feature: 'LA',
    track: 'living_arena',
    name: "Champion's Court: an accepted arena challenge brands the named champion and shows the banner",
    async run(driver) {
      const championName = 'Cassius the Unbroken';
      await driver.resetAndBoot('?autostart=1');
      await dismissTransientModals(driver);

      // Seed one accepted arena_challenge into the autosave, then load it via the
      // real Save & Load drawer (no manual save-slot click needed).
      let seeded = 'not seeded';
      for (let attempt = 0; attempt < 25 && seeded !== 'ok'; attempt += 1) {
        seeded = await driver.cdp.evaluate((challengerNameIn) => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const raw = localStorage.getItem(key);
        if (!raw) return 'no archive';
        const archive = JSON.parse(raw);
        const campaign = archive?.autosave?.payload?.campaign;
        if (!campaign) return 'no autosave campaign';
        const lw = campaign.livingWorld || {
          version: 1,
          seq: 0,
          dispatches: [],
          history: [],
          relations: [],
          bonds: [],
          lastStepCycle: 0,
        };
        const id = 'wd_e2e_champion';
        if (!lw.dispatches.some((d) => d.id === id)) {
          lw.dispatches = [
            {
              id,
              cycle: campaign.cycle || 1,
              expiresCycle: (campaign.cycle || 1) + 5,
              seq: 1,
              source: 'character',
              actorId: 'e2e_champion',
              actorName: challengerNameIn,
              title: 'A champion calls out the throne',
              body: 'The sand awaits an answer.',
              participants: [
                { kind: 'agent', id: 'e2e_champion', name: challengerNameIn, role: 'actor' },
              ],
              responses: [
                {
                  id: 'accept',
                  label: 'Enter the sand',
                  hint: 'Free · opens a real bout',
                  requiresDinarii: 0,
                  effects: {},
                  outcomeText: 'Accepted.',
                },
                {
                  id: 'refuse',
                  label: 'Refuse',
                  hint: 'Free',
                  requiresDinarii: 0,
                  effects: {},
                  outcomeText: 'Refused.',
                },
              ],
              status: 'accepted',
              chosenResponseId: 'accept',
              resolvedCycle: null,
              consequenceNote: null,
              chainId: null,
              linkedMissionId: null,
              linkedRouteIds: [],
              seed: 7,
              kind: 'arena_challenge',
              payload: {
                challengerAgentId: null,
                challengerName: challengerNameIn,
                target: 'player',
                stakes: 'purse',
                category: 'beast_venatio',
              },
            },
            ...(lw.dispatches || []),
          ].slice(0, 8);
          lw.seq = Math.max(Number(lw.seq) || 0, 1);
        }
        campaign.livingWorld = lw;
        localStorage.setItem(key, JSON.stringify(archive));
        return 'ok';
        }, championName);
        if (seeded !== 'ok') await sleep(200);
      }
      assert.equal(
        seeded,
        'ok',
        `the accepted challenge fixture must be seeded into the saved campaign (got: ${seeded})`
      );

      await driver.clickButton(/^Save$/i);
      await driver.waitFor(
        () =>
          Array.from(document.querySelectorAll('[role="dialog"] button')).some((b) =>
            /^Load Autosave$/i.test((b.textContent || '').trim())
          ),
        4000,
        25,
        'save dialog did not offer Load Autosave'
      );
      await driver.clickButton(/^Load Autosave$/i, '[role="dialog"]');
      await driver.waitFor(
        () => !document.querySelector('[role="dialog"]'),
        4000,
        25,
        'save dialog did not close after Load Autosave'
      );
      await sleep(250);
      await dismissTransientModals(driver);

      await driver.clickSelector('[data-testid="hud-world-inbox-btn"]');
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-inbox"]')),
        4000,
        40,
        'dispatch inbox did not open'
      );
      // The accepted challenge is a court (character) dispatch — open that tab.
      if (await driver.clickSelector('[data-testid="world-dispatch-tab-character"]').catch(() => false)) {
        await sleep(150);
      }
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="world-dispatch-enter-sand"]')),
        5000,
        40,
        'accepted challenge did not offer Enter the sand'
      );
      await driver.clickSelector('[data-testid="world-dispatch-enter-sand"]');
      await driver.waitForCombatArenaReady();
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="champion-court-banner"]')),
        6000,
        40,
        "Champion's Court banner did not mount"
      );
      const court = await driver.cdp.evaluate(() => {
        const banner = document.querySelector('[data-testid="champion-court-banner"]');
        return {
          text: banner?.textContent || '',
          bodyHasName: document.body.innerText.includes('Cassius the Unbroken'),
        };
      });
      assert.ok(
        court.text.includes('Cassius the Unbroken'),
        `banner should name the challenger (got: ${court.text.slice(0, 120)})`
      );
      assert.ok(/Champion/.test(court.text), "banner should read Champion's Court");
      assert.ok(/purse/i.test(court.text), 'banner should name the declared stake');
      assert.equal(court.bodyHasName, true, 'the named champion should appear in the bout UI');

      await driver.clearErrorsAndAssertClean('LA-03');
    },
  });
}
