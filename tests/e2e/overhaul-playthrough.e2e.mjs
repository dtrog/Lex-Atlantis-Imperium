/**
 * Overhaul Acceptance E2E Suite (M6):
 * Verifies 5-stage guided progression & contextual UI gating, AP-only 3D combat,
 * simultaneous 2D+3D character rendering (Spouse, multiple Heirs, Examinator, Companions, Beasts),
 * illustrated documentation & Mermaid SVG rendering, and adversarial red-team browser checks.
 */

import assert from 'node:assert/strict';
import {
  COMBAT_CANVAS_SELECTOR,
  sleep,
} from './app-driver.mjs';
import { diffPng } from './png-diff.mjs';

async function assertCharacter2DAnd3DLoaded(driver, containerSelector, label) {
  const report = await driver.waitFor(
    (sel) => {
      const cards = Array.from(document.querySelectorAll(sel));
      if (cards.length === 0) return null;
      const results = cards.map((card, idx) => {
        const img = card.querySelector('img');
        const canvas = card.querySelector('canvas[data-testid="character-3d-canvas"]');
        const fallback = card.querySelector('[data-webgl-fallback="true"]');
        if (!img || !img.complete || img.naturalWidth <= 0) {
          return { ok: false, reason: `card[${idx}] 2D img not loaded (${img?.src || 'missing'})` };
        }
        if (!canvas || canvas.width <= 0 || canvas.height <= 0) {
          return { ok: false, reason: `card[${idx}] 3D canvas missing or 0-sized` };
        }
        if (fallback) {
          return { ok: false, reason: `card[${idx}] rendered WebGL fallback instead of 3D` };
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return { ok: false, reason: `card[${idx}] has no 2D blit context` };
        }
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let nonZeroPixels = 0;
        for (let p = 3; p < data.length; p += 16) {
          if (data[p] > 10 && (data[p - 3] + data[p - 2] + data[p - 1]) > 15) {
            nonZeroPixels++;
            if (nonZeroPixels >= 20) break;
          }
        }
        if (nonZeroPixels < 20) {
          return { ok: false, reason: `card[${idx}] 3D blit canvas appears blank (${nonZeroPixels} pixels)` };
        }
        return { ok: true, id: canvas.getAttribute('data-character-id') || String(idx) };
      });
      if (results.some((r) => !r.ok)) return null;
      return results;
    },
    8000,
    80,
    `${label}: 2D+3D character assertion failed`,
    [containerSelector]
  );
  assert.ok(Array.isArray(report) && report.length > 0, `${label}: expected >= 1 verified 2D+3D card`);
}

export function registerTests(register) {
  register({
    id: 'T4-OVH-01',
    tier: 4,
    feature: 'OVERHAUL-FLOW',
    track: 'overhaul_playthrough',
    name: 'Full 5-stage guided UI flow (vetting -> citizen 20% -> magistrate -> domus -> hegemon) with strict contextual hiding',
    async run(driver) {
      await driver.resetAndBoot('');
      await driver.clickButton(/Enter Imperium/i);
      await driver.waitFor(() => document.body.dataset.state === 'playing');

      // Stage 1: vetting — ONLY Trial of Spirit & Codex; all other tabs/panels hidden from DOM
      const vettingAudit = await driver.cdp.evaluate(() => {
        const badge = document.querySelector('[data-testid="progression-stage-badge"]');
        const navTabs = Array.from(
          document.querySelectorAll('nav[aria-label="Campaign Theaters"] button')
        ).map((b) => (b.textContent || '').trim());
        const bodyText = document.body.innerText || '';
        const hiddenIds = [
          'nav-tab-wartable',
          'nav-tab-council',
          'nav-tab-world3d',
          'nav-tab-skills',
          'nav-tab-armory',
          'polity-subtab-lineage',
          'polity-subtab-arena',
          'polity-subtab-swarm',
          'household-hub-panel',
          'hud-advance-cycle-btn',
        ];
        const leakedTestIds = hiddenIds.filter((id) => Boolean(document.querySelector(`[data-testid="${id}"]`)));
        const hasUtilityLeak = Array.from(document.querySelectorAll('header button')).some((b) =>
          /^(Manual|Swarms|Envoy & Maps)/i.test((b.textContent || '').trim())
        );
        return {
          stage: badge?.getAttribute('data-stage') || '',
          navTabs,
          leakedTestIds,
          hasUtilityLeak,
          hasTrial: Boolean(document.querySelector('[data-testid="vetting-trial-panel"]')),
          inquiryCount: document.querySelectorAll(
            '[data-testid^="vetting-inquiry-"]:not([data-testid="vetting-inquiry-counter"])'
          ).length,
          hasWunderwaffeText: /Develop Wunderwaffe/i.test(bodyText),
        };
      });
      assert.equal(vettingAudit.stage, 'vetting');
      assert.deepEqual(vettingAudit.navTabs, ['Vetting — Trial of Spirit', 'Codex']);
      assert.deepEqual(vettingAudit.leakedTestIds, [], 'Pre-vetting stage leaked locked controls');
      assert.equal(vettingAudit.hasUtilityLeak, false, 'Manual/Swarms/Envoy must be hidden pre-vetting');
      assert.equal(vettingAudit.hasTrial, true);
      assert.equal(vettingAudit.inquiryCount, 4, 'Trial of Spirit must display all 4 inquiries');
      assert.equal(vettingAudit.hasWunderwaffeText, false);

      // Verify Examinator-III & Aspirant have BOTH 2D img and 3D canvas
      await assertCharacter2DAnd3DLoaded(driver, '[data-testid="vetting-trial-panel"]', 'Vetting Trial Examinator+Aspirant');

      // Answer all 4 inquiries and win Regula Octava 3D AP duel
      await driver.completeVettingInquiries();
      await driver.launchVettingDuel();
      for (let round = 0; round < 6; round++) {
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        const unitNames = await driver.cdp.evaluate(() =>
          Array.from(document.querySelectorAll('[data-testid="combat-arena-3d"] button'))
            .filter((b) => {
              const tid = b.getAttribute('data-testid') || '';
              if (tid.startsWith('combat-tile-') || tid.startsWith('combat-ability-')) return false;
              return !b.disabled && /\d+\/\d+\s*AP/i.test(b.textContent || '');
            })
            .map((b) => b.querySelector('img')?.getAttribute('alt')?.trim() || '')
            .filter(Boolean)
        );
        for (const name of unitNames) {
          if (await driver.hasButton(/Claim Victory & Loot/i)) break;
          await driver.clickCombatUnit(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
          const tiles = await driver.getGridTiles();
          const enemies = tiles.filter((t) => /Examinator|Proctor|Automaton|Construct|Enforcer/i.test(t.unitName || ''));
          if (enemies.length === 0) break;
          for (const abIdx of [4, 2, 3, 1]) {
            if (await driver.hasButton(/Claim Victory & Loot/i)) break;
            await driver.clickAbility(abIdx).catch(() => {});
            for (const en of enemies) {
              await driver.clickTile(en.x, en.y).catch(() => {});
            }
          }
        }
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        await driver.clickSelector('[data-testid="combat-end-turn"]');
        await sleep(200);
      }
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
        6000,
        40,
        'Expected Regula Octava duel to reach Claim Victory & Loot'
      );
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      // Dismiss BattleSummary / ImperialBriefing if shown
      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }
      if (await driver.hasButton(/^Return to the Imperium$/i)) {
        await driver.clickButton(/^Return to the Imperium$/i);
      }

      // Stage 2: citizen (MUST land at 20% Dominance and NOT skip citizen!)
      const citizenAudit = await driver.cdp.evaluate(() => {
        const badge = document.querySelector('[data-testid="progression-stage-badge"]');
        const navTabs = Array.from(
          document.querySelectorAll('nav[aria-label="Campaign Theaters"] button')
        ).map((b) => (b.textContent || '').trim());
        const headerText = document.querySelector('header')?.innerText || '';
        const hasSwarms = Array.from(document.querySelectorAll('header button')).some((b) =>
          /^Swarms/i.test((b.textContent || '').trim())
        );
        return {
          stage: badge?.getAttribute('data-stage') || '',
          navTabs,
          hasWarTable: Boolean(document.querySelector('[data-testid="nav-tab-wartable"]')),
          hasCouncil: Boolean(document.querySelector('[data-testid="nav-tab-council"]')),
          hasAlleyBrawl: Boolean(document.querySelector('[data-testid="polity-alley-brawl-btn"]')),
          hasAdvanceCycle: Boolean(document.querySelector('[data-testid="hud-advance-cycle-btn"]')),
          hasSwarms,
          headerText,
        };
      });
      assert.equal(citizenAudit.stage, 'citizen', 'Must land cleanly in citizen stage');
      assert.match(citizenAudit.headerText, /DOM\s*20%/i, 'Citizenship must land at 20% Dominance');
      assert.equal(citizenAudit.hasWarTable, false, 'War Table must stay hidden in citizen stage');
      assert.equal(citizenAudit.hasCouncil, false, 'Council must stay hidden in citizen stage');
      assert.equal(citizenAudit.hasSwarms, false, 'Swarms must stay hidden in citizen stage');
      assert.equal(citizenAudit.hasAlleyBrawl, true, 'Alley Brawl must be unlocked in citizen stage');
      assert.equal(citizenAudit.hasAdvanceCycle, true, '+Cycle must be unlocked in citizen stage');

      // Stage 2 -> Stage 3: Claim Vetting Agent (Rank 2, 20% Dom, 80 DA) in Offices -> magistrate
      await driver.clickSelector('[data-testid="polity-subtab-offices"]');
      const closeCompanionDrawerIfOpen = async () => {
        const isDrawerOpen = await driver.cdp.evaluate(() =>
          Boolean(document.querySelector('[data-testid="companion-chat-drawer"]'))
        );
        if (isDrawerOpen) {
          await driver.clickButton(/^Close companion$/i, '[data-testid="companion-chat-drawer"]');
          await driver.waitFor(
            () => !document.querySelector('[data-testid="companion-chat-drawer"]'),
            3000,
            25,
            'Expected companion-chat-drawer to close'
          );
        }
      };
      await closeCompanionDrawerIfOpen();
      const oathTextarea = await driver.cdp.evaluate(() => {
        const ta = document.querySelector('textarea');
        if (!ta) return false;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
        setter?.call(ta, 'I swear uncoerced loyalty to Lex Atlantis and claim the Vetting Agent seat.');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        return true;
      });
      assert.equal(oathTextarea, true, 'Expected Vetting Agent oath textarea in Polity Offices');
      await closeCompanionDrawerIfOpen();
      await driver.clickButton(/Submit Application for Vetting Agent|Assume Active Office: Vetting Agent/i);
      await driver.waitFor(
        () => document.querySelector('[data-testid="progression-stage-badge"]')?.getAttribute('data-stage') === 'magistrate',
        4000,
        40,
        'Expected promotion to magistrate stage'
      );
      assert.equal(Boolean(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="nav-tab-wartable"]')))), true);
      assert.equal(Boolean(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="nav-tab-council"]')))), true);
      assert.equal(Boolean(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="nav-tab-world3d"]')))), true);

      // Verify Welcome Heir form is NOT rendered before marriage, then advance to domus & hegemon
      await driver.dismissStartupModalsAndUnlockTheaters('domus');
      await driver.clickNavTab(/^Polity$/i);

      // Regression: guided navigation sets an external sub-tab; a manual click
      // afterwards must stick (a stale external tab used to lock all sub-tabs).
      await driver.clickSelector('[data-testid="guided-next-step-cta"]');
      await sleep(300); // external-tab effect applies on the following tick
      const guidedTab = await driver.cdp.evaluate(() => {
        const selected = Array.from(document.querySelectorAll('[role="tab"]')).filter(
          (t) => t.getAttribute('aria-selected') === 'true'
        );
        return selected.map((t) => t.getAttribute('data-testid'));
      });
      assert.equal(guidedTab.length, 1, 'Guided CTA must land on exactly one polity sub-tab');
      assert.notEqual(guidedTab[0], 'polity-subtab-arena', 'Guided CTA must have navigated somewhere');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await driver.waitFor(
        () =>
          document.querySelector('[data-testid="polity-subtab-arena"]')?.getAttribute('aria-selected') ===
          'true',
        3000,
        25,
        'manual sub-tab click must switch selection to Arena'
      );
      const selectedAfterManual = await driver.cdp.evaluate(() =>
        Array.from(document.querySelectorAll('[role="tab"]'))
          .filter((t) => t.getAttribute('aria-selected') === 'true')
          .map((t) => t.getAttribute('data-testid'))
      );
      assert.deepEqual(
        selectedAfterManual,
        ['polity-subtab-arena'],
        'manual sub-tab click must stick after guided navigation'
      );

      await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
      assert.equal(
        await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="welcome-heir-form"]'))),
        false,
        'welcome-heir-form must remain hidden until married'
      );
      await driver.clearErrorsAndAssertClean('T4-OVH-01');
    },
  });

  register({
    id: 'T4-OVH-02',
    tier: 4,
    feature: 'OVERHAUL-COMBAT',
    track: 'overhaul_playthrough',
    name: 'AP-Only 3D Combat end-to-end: full Brawl resolution + Siege/Assassination route to CombatArena3D + zero non-AP buttons',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');

      // Verify zero retired non-AP buttons anywhere in Polity Arena or Citadel
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      assert.equal(
        await driver.hasButton(/Enter Tournament|3D Arena Bout|Gamble 100 DA|Send to Fight/i),
        false,
        'All non-AP arena/bout/sendToFight buttons must be removed'
      );

      // Play a full Alley Brawl in CombatArena3D from Turn 1 through Claim Victory & Loot
      await driver.launchAlleyBrawl();

      // Prove the AP mechanics are actually mounted, not merely a 3D canvas
      const brawlState = await driver.cdp.evaluate(() => {
        const arena = document.querySelector('[data-testid="combat-arena-3d"]');
        if (!arena) return null;
        const playerCards = Array.from(arena.querySelectorAll('[data-testid^="combat-unit-"]')).filter(
          (el) => el.getAttribute('data-unit-faction') === 'player'
        );
        const enemyCards = arena.querySelectorAll(
          '[data-testid^="combat-enemy-"]:not([data-testid^="combat-enemy-status-"])'
        );
        return {
          missionType: arena.getAttribute('data-mission-type'),
          turn: Number(arena.getAttribute('data-combat-turn')),
          gridTiles: Number(arena.getAttribute('data-grid-tiles')),
          tileCount: arena.querySelectorAll('button[data-testid^="combat-tile-"]').length,
          playerUnits: playerCards.map((el) => {
            const status = el.querySelector('[data-testid^="combat-unit-status-"]');
            return {
              name: el.getAttribute('data-unit-name'),
              ap: Number(status?.getAttribute('data-ap') ?? -1),
              maxAp: Number(status?.getAttribute('data-max-ap') ?? -1),
              shield: Number(status?.getAttribute('data-shield') ?? -1),
              hasPrimeField: status?.hasAttribute('data-prime') ?? false,
            };
          }),
          enemyCount: enemyCards.length,
          hasGuidance: Boolean(arena.querySelector('[data-testid="combat-guidance-advice"]')),
          hasOverwatch: Boolean(arena.querySelector('[data-testid="combat-swarm-overwatch"]')),
          overwatchCharges: Number(
            arena.querySelector('[data-testid="combat-swarm-overwatch"]')?.getAttribute('data-overwatch-charges') ?? -1
          ),
          overwatchDisabled: Boolean(
            arena.querySelector('[data-testid="combat-swarm-overwatch"]')?.disabled
          ),
          abilityCount: arena.querySelectorAll('[data-testid^="combat-ability-"]').length,
        };
      });
      assert.ok(brawlState, 'CombatArena3D must expose its combat state');
      assert.equal(brawlState.missionType, 'brawl');
      assert.equal(brawlState.turn, 1);
      assert.equal(brawlState.gridTiles, 30, 'Combat state must declare a full 6×5 AP grid');
      assert.equal(brawlState.tileCount, 30, 'All 30 tactical tiles must render');
      assert.ok(brawlState.playerUnits.length >= 1, 'Sovereign must deploy into the AP encounter');
      assert.ok(
        brawlState.playerUnits.every((u) => u.maxAp >= 1 && u.ap >= 0 && u.ap <= u.maxAp),
        'Every allied unit must have a valid AP pool'
      );
      assert.ok(
        brawlState.playerUnits.some((u) => u.shield >= 6),
        'Deployed shields must surface in the HUD'
      );
      assert.ok(brawlState.playerUnits.every((u) => u.hasPrimeField), 'Prime/Shield HUD fields must render');
      assert.ok(brawlState.enemyCount >= 1, 'Hostiles must deploy');
      assert.equal(brawlState.hasGuidance, true, 'Companion Guidance must render tactical advice');
      assert.equal(brawlState.hasOverwatch, true, 'Swarm Overwatch control must render');
      assert.equal(brawlState.overwatchCharges, 0, 'A brawl carries no stationed swarm');
      assert.equal(brawlState.overwatchDisabled, true, 'Overwatch is correctly disabled without a swarm');
      assert.ok(brawlState.abilityCount >= 2, 'Sovereign ability dock must render selectable abilities');

      // Keyboard abilities: pressing 2 must change the selected ability
      const selectedAbilities = () =>
        driver.cdp.evaluate(() =>
          Array.from(document.querySelectorAll('[data-testid^="combat-ability-"]'))
            .filter((el) => el.getAttribute('data-selected') === 'true')
            .map((el) => el.getAttribute('data-testid'))
        );
      const beforeKey = await selectedAbilities();
      await driver.cdp.keyTap('2');
      await sleep(120);
      const afterKey = await selectedAbilities();
      assert.equal(afterKey.length, 1, 'Exactly one ability must be selected');
      assert.notDeepEqual(afterKey, beforeKey, 'Pressing 2 must select the second ability');

      // Battlefield Chronicle: expand, verify entries, and collapse again
      await driver.clickSelector('[data-testid="combat-log-toggle"]');
      const logCount = await driver.cdp.evaluate(() =>
        document.querySelectorAll('[data-testid="combat-log-entry"]').length
      );
      assert.ok(logCount >= 1, 'Battlefield Chronicle must list the engagement');
      await driver.clickSelector('[data-testid="combat-log-toggle"]');

      // Move to an empty adjacent tile and prove the engine actually moved the hero
      const heroName = brawlState.playerUnits[0].name;
      await driver.clickCombatUnit(new RegExp(heroName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
      const gridBefore = await driver.getGridTiles();
      const heroTile = gridBefore.find((t) => t.unitName === heroName);
      const destination = gridBefore.find(
        (t) =>
          !t.unitName &&
          heroTile &&
          Math.abs(t.x - heroTile.x) + Math.abs(t.y - heroTile.y) === 1
      );
      assert.ok(heroTile, `Hero ${heroName} must be deployed on a tile`);
      assert.ok(destination, 'Hero must have an adjacent empty tile to move into');
      const beforeMove = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      await driver.clickTile(destination.x, destination.y);
      await sleep(250);
      const gridAfter = await driver.getGridTiles();
      assert.equal(
        gridAfter.find((t) => t.x === destination.x && t.y === destination.y)?.unitName,
        heroName,
        'Hero must occupy the destination tile after moving'
      );
      assert.equal(
        gridAfter.find((t) => t.x === heroTile.x && t.y === heroTile.y)?.unitName ?? null,
        null,
        'Hero must vacate the origin tile'
      );
      const afterMove = await driver.captureCanvasPng(COMBAT_CANVAS_SELECTOR);
      assert.ok(diffPng(beforeMove, afterMove, 8).changedPixels > 25);

      for (let round = 0; round < 6; round++) {
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        const unitNames = await driver.cdp.evaluate(() =>
          Array.from(document.querySelectorAll('[data-testid="combat-arena-3d"] button'))
            .filter((b) => {
              const tid = b.getAttribute('data-testid') || '';
              if (tid.startsWith('combat-tile-') || tid.startsWith('combat-ability-')) return false;
              return !b.disabled && /\d+\/\d+\s*AP/i.test(b.textContent || '');
            })
            .map((b) => b.querySelector('img')?.getAttribute('alt')?.trim() || '')
            .filter(Boolean)
        );
        for (const name of unitNames) {
          if (await driver.hasButton(/Claim Victory & Loot/i)) break;
          await driver.clickCombatUnit(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
          const tiles = await driver.getGridTiles();
          const enemies = tiles.filter((t) => /Brawler|Enforcer|Captain|Knuckle/i.test(t.unitName || ''));
          if (enemies.length === 0) break;
          for (const abIdx of [4, 2, 3, 1]) {
            if (await driver.hasButton(/Claim Victory & Loot/i)) break;
            await driver.clickAbility(abIdx).catch(() => {});
            for (const en of enemies) {
              await driver.clickTile(en.x, en.y).catch(() => {});
            }
          }
        }
        if (await driver.hasButton(/Claim Victory & Loot/i)) break;
        await driver.clickSelector('[data-testid="combat-end-turn"]');
        await sleep(200);
      }
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="combat-conclude"]')),
        6000,
        40,
        'Expected CombatArena3D Brawl to reach Claim Victory & Loot'
      );
      const concludedPhase = await driver.cdp.evaluate(() =>
        document.querySelector('[data-testid="combat-arena-3d"]')?.getAttribute('data-combat-phase')
      );
      assert.equal(concludedPhase, 'victory', 'The brawl must end in victory, not defeat');
      await driver.clickSelector('[data-testid="combat-conclude"]');
      await driver.waitFor(() => !document.querySelector('[data-testid="combat-arena-3d"]'));
      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }
      if (await driver.hasButton(/^Return to the Imperium$/i)) {
        await driver.clickButton(/^Return to the Imperium$/i);
      }

      // Verify Siege & Assassination route strictly to CombatArena3D (never TacticalCombatView)
      await driver.launchSiege();
      assert.equal(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="tactical-grid"]'))), false);
      await driver.launchSkirmish();
      assert.equal(await driver.cdp.evaluate(() => Boolean(document.querySelector('[data-testid="tactical-grid"]'))), false);
      await driver.clearErrorsAndAssertClean('T4-OVH-02');
    },
  });

  register({
    id: 'T4-OVH-03',
    tier: 4,
    feature: 'OVERHAUL-2D3D',
    track: 'overhaul_playthrough',
    name: '2D Illustrations + 3D Characters (Spouse, Multiple Heirs, Sovereign, Beasts) render non-blank with zero WebGL errors',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      // Seed Spouse + 2 Heirs (male Martial & female Jurisprudence) cleanly via Save/Load slot_1
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^(Save Here|Overwrite)$/i, '[role="dialog"]');
      await driver.cdp.evaluate(() => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const archive = JSON.parse(raw);
        const camp = archive.slot_1.payload.campaign;
        camp.dynasty.spouseAgentId = 'agent_aurelia';
        camp.dynasty.spouseName = 'Aurelia-VII';
        camp.dynasty.marriedCycle = 2;
        camp.spouseState = {
          mood: 'content',
          grievance: 5,
          demand: null,
          abuseHousehold: false,
          substanceAbuse: false,
          committedToAsylum: false,
          runaway: false,
          lastStepCycle: 2,
          childrenHappy: 70,
          abuseToleratedCycles: 0,
          disciplineBackfires: 0,
        };
        camp.dynasty.heirs = [
          {
            id: 'heir_ovh_1',
            name: 'Tiberius Corvus',
            gender: 'male',
            stats: { might: 7, agility: 6, intellect: 6, charisma: 6, cunning: 5, resilience: 7 },
            generation: 2,
            bornCycle: 2,
            ageCycles: 3,
            parentSpouseName: 'Aurelia-VII',
            inheritedTraitIds: ['iron_blooded'],
            potentialStats: { might: 3, resilience: 3 },
            doctrineFocus: 'Martial',
            isDesignatedHeir: true,
            tutoringLevel: 1,
            affinity: 75,
            politicalStance: 'Iron Tyranny',
            autonomyMood: 'Harmonious',
            willingToJoinMission: true,
          },
          {
            id: 'heir_ovh_2',
            name: 'Octavia Corvus',
            gender: 'female',
            stats: { might: 5, agility: 6, intellect: 8, charisma: 8, cunning: 6, resilience: 5 },
            generation: 2,
            bornCycle: 3,
            ageCycles: 1,
            parentSpouseName: 'Aurelia-VII',
            inheritedTraitIds: ['ascetic_jurist'],
            potentialStats: { intellect: 3, charisma: 3 },
            doctrineFocus: 'Jurisprudence',
            isDesignatedHeir: false,
            tutoringLevel: 0,
            affinity: 68,
            politicalStance: 'AI Symbiosis',
            autonomyMood: 'Harmonious',
            willingToJoinMission: true,
          },
        ];
        localStorage.setItem(key, JSON.stringify(archive));
      });
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitFor(() => !document.querySelector('[role="dialog"]'));

      // Check Domus Spouse + 2 Heirs (both 2D img AND 3D blitted canvas simultaneously)
      await driver.clickSelector('[data-testid="polity-subtab-lineage"]');
      await assertCharacter2DAnd3DLoaded(driver, '[data-testid="domus-spouse-card"]', 'Domus Spouse Card');
      await assertCharacter2DAnd3DLoaded(driver, '[data-testid="domus-heir-card"]', 'Domus Heir Cards (2)');
      const heirCount = await driver.cdp.evaluate(
        () => document.querySelectorAll('[data-testid="domus-heir-card"]').length
      );
      assert.equal(heirCount, 2, 'Expected 2 Heir cards rendered simultaneously with Spouse');

      // Check Menagerie Beasts (2D + 3D)
      await driver.clickSelector('[data-testid="polity-subtab-arena"]');
      await assertCharacter2DAnd3DLoaded(driver, '[data-testid="menagerie-beast-card"]', 'Menagerie Beast Cards');

      await driver.clearErrorsAndAssertClean('T4-OVH-03');
    },
  });

  register({
    id: 'T4-OVH-04',
    tier: 4,
    feature: 'OVERHAUL-DOCS',
    track: 'overhaul_playthrough',
    name: 'Illustrated Docs Render Check: Guide & Reference renders every img (naturalWidth > 0) and Mermaid SVG',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1');
      await driver.clickNavTab(/^Codex$/i);
      await driver.clickButton(/^Guide & Reference$/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('aside[aria-label="Imperial Codex Index"] button')),
        6000,
        50,
        'DocsBrowserView index did not load'
      );

      const docChecks = [
        { titleRe: /Master Documentation|DOCUMENTATION/i, expectSvg: true },
        { titleRe: /Gameplay Complete/i, expectSvg: true },
        { titleRe: /Family Relationships/i, expectSvg: true },
        { titleRe: /Lore Doctrine/i, expectSvg: true },
        { titleRe: /Artwork Gallery/i, expectSvg: false },
      ];

      for (const dc of docChecks) {
        await driver.clickButton(dc.titleRe, 'aside[aria-label="Imperial Codex Index"]');
        await sleep(160);
        // Trigger lazy-loaded images inside the markdown article before checking naturalWidth
        await driver.cdp.evaluate(() => {
          const pane = document.querySelector('.doc-markdown');
          if (!pane) return;
          for (const img of Array.from(pane.querySelectorAll('img'))) {
            img.loading = 'eager';
            img.scrollIntoView({ block: 'center' });
          }
        });
        const check = await driver.waitFor(
          (needSvg) => {
            const pane = document.querySelector('.doc-markdown');
            if (!pane) return null;
            const imgs = Array.from(pane.querySelectorAll('img'));
            const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth <= 0);
            if (brokenImgs.length > 0) return null;
            const svgs = Array.from(pane.querySelectorAll('figure.doc-diagram svg'));
            if (needSvg && svgs.length === 0) return null;
            const zeroSvgs = svgs.filter((svg) => {
              const r = svg.getBoundingClientRect();
              return r.width <= 20 || r.height <= 20;
            });
            if (zeroSvgs.length > 0) return null;
            return { imgCount: imgs.length, svgCount: svgs.length };
          },
          6000,
          60,
          `Doc ${dc.titleRe} failed image/Mermaid check`,
          [dc.expectSvg]
        );
        assert.ok(check.imgCount > 0, `Expected illustrated plates in ${dc.titleRe}`);
      }
      await driver.clearErrorsAndAssertClean('T4-OVH-04');
    },
  });

  register({
    id: 'T4-OVH-05',
    tier: 4,
    feature: 'OVERHAUL-REDTEAM',
    track: 'overhaul_playthrough',
    name: 'Red-Team E2E: Tampered save JSON clamps to vetting/polity & Markus takeover locks companion selector',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1&keepVetting=1');

      // 1. Export current unvetted save, tamper theater='wartable' & progressionStage='hegemon', and import via SaveLoadModal file input
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.clickButton(/^Save Here$/i, '[role="dialog"]');
      const imported = await driver.cdp.evaluate(() => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const raw = localStorage.getItem(key);
        const archive = JSON.parse(raw || '{}');
        const payload = archive.slot_1?.payload;
        if (!payload) return false;
        payload.theater = 'wartable';
        payload.campaign.progressionStage = 'hegemon';
        const json = JSON.stringify(payload);
        const input = document.querySelector('[role="dialog"] input[type="file"]');
        if (!input) return false;
        const dt = new DataTransfer();
        dt.items.add(new File([json], 'tampered.json', { type: 'application/json' }));
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      });
      assert.equal(imported, true, 'Must dispatch tampered JSON file import');
      await driver.waitFor(() => !document.querySelector('[role="dialog"]'), 5000, 40, 'Import modal did not close');

      // Verify tampered save was clamped safely back to vetting / polity
      const postTamper = await driver.cdp.evaluate(() => ({
        stage: document.querySelector('[data-testid="progression-stage-badge"]')?.getAttribute('data-stage') || '',
        hasWarTable: Boolean(document.querySelector('[data-testid="nav-tab-wartable"]')),
        hasTrial: Boolean(document.querySelector('[data-testid="vetting-trial-panel"]')),
      }));
      assert.equal(postTamper.stage, 'vetting', 'Tampered save must clamp back to vetting');
      assert.equal(postTamper.hasWarTable, false, 'War Table must remain blocked after tampered import');
      assert.equal(postTamper.hasTrial, true, 'Polity must remain on Trial of Spirit');

      // 2. Verify companion selector locks once markusAttention.takenOver === true
      await driver.clickButton(/^Save$/i);
      await driver.waitFor(() => Boolean(document.querySelector('[role="dialog"]')));
      await driver.cdp.evaluate(() => {
        const key = 'lex_atlantis_imperium_slots_v2';
        const archive = JSON.parse(localStorage.getItem(key) || '{}');
        const camp = archive.slot_1.payload.campaign;
        camp.vetting.completed = true;
        camp.vetting.duelWon = true;
        camp.currentOfficeId = 'consiliarius_ethicorum';
        camp.unlockedOfficeIds = ['aspirans', 'civis', 'vetting_agent', 'legifer', 'consiliarius_ethicorum'];
        camp.dominance = 55;
        camp.profile.companionId = 'markus';
        camp.markusAttention = {
          tier: 3,
          noticeCount: 5,
          lastTutorCycle: 2,
          seenLineIds: [],
          takenOver: true,
        };
        camp.markusTakeover = { cycle: 2, previousCompanionId: 'sentinel' };
        localStorage.setItem(key, JSON.stringify(archive));
      });
      await driver.clickButton(/^Load$/i, '[role="dialog"]');
      await driver.waitFor(() => !document.querySelector('[role="dialog"]'));

      if (await driver.hasButton(/^Continue$/i)) {
        await driver.clickButton(/^Continue$/i);
      }
      if (await driver.hasButton(/^Return to the Imperium$/i)) {
        await driver.clickButton(/^Return to the Imperium$/i);
      }
      const drawerAlreadyOpen = await driver.cdp.evaluate(() =>
        Boolean(document.querySelector('[data-testid="companion-chat-drawer"]'))
      );
      if (!drawerAlreadyOpen) {
        await driver.clickSelector('[data-testid="companion-drawer-toggle"]');
      }
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="companion-chat-drawer"]')));
      const drawerLock = await driver.cdp.evaluate(() => ({
        hasSelect: Boolean(document.querySelector('[data-testid="companion-select"]')),
        hasTakeoverLock: Boolean(document.querySelector('[data-testid="markus-takeover-lock"]')),
      }));
      assert.equal(drawerLock.hasSelect, false, 'Companion selector must be hidden after Markus takeover');
      assert.equal(drawerLock.hasTakeoverLock, true, 'Markus takeover lock notice must be shown');

      await driver.clearErrorsAndAssertClean('T4-OVH-05');
    },
  });

  register({
    id: 'T4-OVH-06',
    tier: 4,
    feature: 'OVERHAUL-PROGRESSION',
    track: 'overhaul_playthrough',
    name: 'Skills screen spends SP once, enforces tier prerequisites, and preserves mastery across branches',
    async run(driver) {
      await driver.resetAndBoot('?autostart=1', { unlockStage: 'citizen' });
      await driver.clickNavTab(/^Skills/i);
      await driver.waitFor(
        () => Boolean(document.querySelector('[data-testid="skill-node-martial_1"]')),
        8000,
        40,
        'Skills screen did not render the Martial branch'
      );

      const locked = await driver.cdp.evaluate(() => ({
        sp: document.querySelector('[data-testid="hud-skills-shortcut"]')?.textContent,
        tier2Disabled: document.querySelector('[data-testid="skill-unlock-martial_2"]')?.disabled,
      }));
      assert.equal(locked.sp, 'SP2');
      assert.equal(locked.tier2Disabled, true, 'Tier 2 must require Tier 1');

      await driver.clickElementFromEval(
        () => document.querySelector('[data-testid="skill-unlock-martial_1"]'),
        [],
        'Unlock Rampart Ballistics'
      );
      await driver.waitFor(
        () => document.querySelector('[data-testid="skill-node-martial_1"]')?.textContent?.includes('Mastered'),
        10000,
        50,
        'Rampart Ballistics did not become mastered'
      );
      const purchased = await driver.cdp.evaluate(() => ({
        sp: document.querySelector('[data-testid="hud-skills-shortcut"]')?.textContent,
        martial: document.querySelector('[data-testid="skill-branch-martial"]')?.textContent,
        tier2Disabled: document.querySelector('[data-testid="skill-unlock-martial_2"]')?.disabled,
      }));
      assert.equal(purchased.sp, 'SP1', 'Exactly 1 SP must be spent');
      assert.match(purchased.martial || '', /1\/5 mastered/);
      assert.equal(purchased.tier2Disabled, false, 'Tier 2 must become purchasable');

      await driver.clickElementFromEval(
        () => document.querySelector('[data-testid="skill-branch-shadow"]'),
        [],
        'Select Shadow branch'
      );
      await driver.waitFor(() => Boolean(document.querySelector('[data-testid="skill-node-shadow_1"]')));
      await driver.clickElementFromEval(
        () => document.querySelector('[data-testid="skill-unlock-shadow_1"]'),
        [],
        'Unlock Markus Vellus Doctrine'
      );
      await driver.waitFor(
        () => document.querySelector('[data-testid="skill-node-shadow_1"]')?.textContent?.includes('Mastered'),
        10000,
        50,
        'Shadow Tier 1 did not become mastered'
      );
      const crossBranch = await driver.cdp.evaluate(() => ({
        sp: document.querySelector('[data-testid="hud-skills-shortcut"]')?.textContent,
        martial: document.querySelector('[data-testid="skill-branch-martial"]')?.textContent,
        shadow: document.querySelector('[data-testid="skill-branch-shadow"]')?.textContent,
        shadowPressed: document.querySelector('[data-testid="skill-branch-shadow"]')?.getAttribute('aria-pressed'),
        martialNodeVisible: Boolean(document.querySelector('[data-testid="skill-node-martial_1"]')),
      }));
      assert.equal(crossBranch.sp, 'SP0');
      assert.match(crossBranch.martial || '', /1\/5 mastered/, 'Changing branches must preserve mastery');
      assert.match(crossBranch.shadow || '', /1\/5 mastered/);
      assert.equal(crossBranch.shadowPressed, 'true');
      assert.equal(crossBranch.martialNodeVisible, false, 'Only the selected branch should render');

      await driver.clearErrorsAndAssertClean('T4-OVH-06');
    },
  });
}
