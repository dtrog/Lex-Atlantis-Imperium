// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CodexView } from '../components/CodexView';
import {
  ASCETIC_BENEDICTION_AUCTORITAS,
  ASCETIC_BENEDICTION_LABEL,
  ASCETIC_REWARD_DINARII,
  ASCETIC_REWARD_DINARII_CAP,
  ASCETIC_REWARD_ETHICS,
  ASCETIC_STIPEND_INTERVAL,
  ASCETIC_TITLE,
  EMPTY_CUP_OBSERVANCE_ID,
  OBSERVANCES,
  asceticAuctoritas,
  asceticBenediction,
  asceticStipend,
  asceticStreak,
  asceticTitle,
  canKeepAsceticObservance,
  canKeepObservance,
  keepObservance,
  normalizeAsceticAuctoritas,
  normalizeAsceticVow,
  reconcileAsceticVow,
  tookDoseThisCycle,
} from './asceticEngine';
import { deriveProgressionStage } from './progressionGuide';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { consumeSubstance } from './viceEngine';
import { normalizeCampaign } from './saveSystem';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A clean, defaulted ascetic campaign: 500 DA, no vow kept yet, 0 Auctoritas. */
const baseCampaign = (extra: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 500,
  asceticVow: { streak: 0, total: 0, lastCycle: -1 },
  auctoritas: 0,
  ...extra,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-PK-01 (1): one observance per cycle — a second vow is refused and the campaign stays deep-equal', () => {
    const start = baseCampaign({ cycle: 3 });
    const first = keepObservance(start, 'vigil-of-the-cold-lamp');
    assert.equal(first.ok, true, first.message);
    assert.notEqual(first.state, start);
    assert.equal(first.state.asceticVow!.lastCycle, 3);
    assert.equal(first.state.asceticVow!.streak, 1);
    assert.equal(first.state.dinarii, start.dinarii - 10);
    assert.equal(first.state.auctoritas, 3);

    const second = keepObservance(first.state, 'vow-of-alms');
    assert.equal(second.ok, false);
    assert.equal(second.state, first.state, 'a refusal returns the same campaign reference');
    assert.deepEqual(second.state, first.state);
    assert.equal(second.state.dinarii, first.state.dinarii, 'the refused vow never charges the purse');
    const check = canKeepObservance(first.state, 'vow-of-alms');
    assert.equal(check.ok, false);
    assert.match(check.message, /already kept/i);

    // Unknown ids are refused too, untouched.
    const unknown = keepObservance(first.state, 'vow-of-no-such-thing');
    assert.equal(unknown.ok, false);
    assert.equal(unknown.state, first.state);

    // The next cycle may keep a vow again, and the streak grows on consecutive cycles.
    const next = keepObservance({ ...first.state, cycle: 4 }, 'vow-of-alms');
    assert.equal(next.ok, true, next.message);
    assert.equal(next.state.asceticVow!.streak, 2);
    assert.equal(next.state.asceticVow!.total, 2);
    assert.equal(next.state.asceticVow!.lastCycle, 4);
  }],
  ['W2-PK-01 (2): an unaffordable observance is refused and the state stays unchanged', () => {
    const start = baseCampaign({ cycle: 2, dinarii: 29 });
    const check = canKeepObservance(start, 'vow-of-alms');
    assert.equal(check.ok, false);
    assert.match(check.message, /30 DA/);
    const attempt = keepObservance(start, 'vow-of-alms');
    assert.equal(attempt.ok, false);
    assert.equal(attempt.state, start);
    assert.deepEqual(attempt.state, start);
    assert.equal(attempt.state.dinarii, 29);
    assert.deepEqual(attempt.state.asceticVow, { streak: 0, total: 0, lastCycle: -1 });

    // Exactly affordable: pays the cost and leaves 0 DA.
    const exact = keepObservance({ ...start, dinarii: 30 }, 'vow-of-alms');
    assert.equal(exact.ok, true, exact.message);
    assert.equal(exact.state.dinarii, 0);
    assert.equal(exact.state.auctoritas, 8);

    // A zero-cost vow (Empty Cup) is still allowed when broke.
    const broke = keepObservance({ ...start, dinarii: 0 }, 'vow-of-the-empty-cup');
    assert.equal(broke.ok, true, broke.message);
    assert.equal(broke.state.dinarii, 0);
  }],
  ['W2-PK-94 (3): every third consecutive coin-costing vow pays 25 + floor(Auctoritas/5) DA and +2 ethics — at 3 and again at 6', () => {
    let campaign = baseCampaign({ cycle: 0, dinarii: 1000 });
    const startEthics = campaign.ethicalScore;
    let expectedEthics = startEthics;
    for (let i = 0; i < 6; i++) {
      const before = campaign.dinarii;
      const res = keepObservance({ ...campaign, cycle: i }, 'vigil-of-the-cold-lamp');
      assert.equal(res.ok, true, res.message);
      campaign = res.state;
      const streak = i + 1;
      assert.equal(campaign.asceticVow!.streak, streak);
      assert.equal(campaign.asceticVow!.total, streak);
      assert.equal(campaign.asceticVow!.lastCycle, i);
      assert.equal(campaign.auctoritas, streak * 3, 'only vigil (+3 Auctoritas) was kept');
      assert.equal(asceticStreak(campaign), streak);
      if (streak % 3 === 0) {
        const stipend = asceticStipend(campaign.auctoritas);
        expectedEthics += ASCETIC_REWARD_ETHICS;
        assert.equal(campaign.dinarii, before - 10 + stipend, `stipend paid at streak ${streak}`);
        assert.match(res.message, new RegExp(`pays ${stipend} DA`));
        assert.equal(
          normalizeAsceticVow(campaign.asceticVow).coinVows,
          undefined,
          'the coin ledger resets for the next 3-cycle block'
        );
      } else {
        assert.equal(campaign.dinarii, before - 10, `only the vow cost at streak ${streak}`);
        assert.doesNotMatch(res.message, /civic chest pays/);
        assert.equal(
          normalizeAsceticVow(campaign.asceticVow).coinVows,
          streak % 3,
          'coin-costing vows accumulate inside the 3-cycle block'
        );
      }
      assert.equal(
        normalizeAsceticVow(normalizeCampaign(campaign).asceticVow).coinVows,
        streak % 3 === 0 ? undefined : streak % 3,
        'the coin ledger survives save normalization inside the chain only'
      );
      assert.equal(campaign.ethicalScore, expectedEthics);
      assert.equal(asceticTitle(campaign), streak >= 3 ? ASCETIC_TITLE : '');
    }
    assert.equal(asceticStipend(9), 26, '9 Auctoritas at streak 3 → 25 + 1');
    assert.equal(asceticStipend(18), 28, '18 Auctoritas at streak 6 → 25 + 3');
    assert.equal(campaign.dinarii, 1000 - 6 * 10 + 26 + 28);
    assert.equal(campaign.ethicalScore, startEthics + 2 * ASCETIC_REWARD_ETHICS);
  }],
  ['W2-PK-94: three Empty Cups earn the Ascetic label but no denarii and no ethics', () => {
    let campaign = baseCampaign({ cycle: 0, dinarii: 500 });
    const startEthics = campaign.ethicalScore;
    let thirdMessage = '';
    for (let i = 0; i < 3; i++) {
      const res = keepObservance({ ...campaign, cycle: i }, EMPTY_CUP_OBSERVANCE_ID);
      assert.equal(res.ok, true, res.message);
      campaign = res.state;
      if (i === 2) thirdMessage = res.message;
    }
    assert.equal(campaign.asceticVow!.streak, 3);
    assert.equal(campaign.asceticVow!.total, 3);
    assert.equal(asceticTitle(campaign), 'Ascetic', 'the label is still earned by a free chain');
    assert.equal(campaign.auctoritas, 15, 'three Empty Cups = +5 Auctoritas each');
    assert.equal(campaign.dinarii, 500, 'the free chain is never paid a denarius');
    assert.equal(campaign.ethicalScore, startEthics, 'no ethics on a free chain either');
    assert.match(thirdMessage, /no denarii are paid/);
    assert.doesNotMatch(thirdMessage, /civic chest pays/);

    const fourth = keepObservance({ ...campaign, cycle: 3 }, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(fourth.ok, true, fourth.message);
    assert.equal(fourth.state.dinarii, 500);
    assert.equal(fourth.state.ethicalScore, startEthics);
    assert.equal(fourth.state.asceticVow!.streak, 4);
  }],
  ['W2-PK-94: a 3-cycle chain with at least one coin-costing vow pays; free Empty Cups cannot free-ride after a paid block', () => {
    // Two Empty Cups + Vow of Alms at the third step → 5+5+8 = 18 Auctoritas.
    let mixed = baseCampaign({ cycle: 0, dinarii: 500 });
    mixed = keepObservance({ ...mixed, cycle: 0 }, EMPTY_CUP_OBSERVANCE_ID).state;
    mixed = keepObservance({ ...mixed, cycle: 1 }, EMPTY_CUP_OBSERVANCE_ID).state;
    const mixedEthics = mixed.ethicalScore;
    const third = keepObservance({ ...mixed, cycle: 2 }, 'vow-of-alms');
    assert.equal(third.ok, true, third.message);
    assert.equal(third.state.auctoritas, 18);
    assert.equal(third.state.dinarii, 500 - 30 + asceticStipend(18), '30 DA alms cost, then 28 DA stipend');
    assert.equal(third.state.dinarii, 498);
    assert.equal(third.state.ethicalScore, mixedEthics + ASCETIC_REWARD_ETHICS);
    assert.equal(third.state.asceticVow!.streak, 3);
    assert.equal(asceticTitle(third.state), 'Ascetic');
    assert.match(third.message, /pays 28 DA/);

    // A paid block (three Vow of Alms at 500 start) followed by three free Empty Cups:
    // the streak reaches 6, but the free-only block draws no second stipend or ethics.
    let afterPaid = baseCampaign({ cycle: 0, dinarii: 500 });
    for (let i = 0; i < 3; i++) {
      afterPaid = keepObservance({ ...afterPaid, cycle: i }, 'vow-of-alms').state;
    }
    assert.equal(afterPaid.asceticVow!.streak, 3);
    assert.equal(afterPaid.auctoritas, 24);
    assert.equal(afterPaid.dinarii, 500 - 90 + asceticStipend(24));
    const paidDinar = afterPaid.dinarii;
    const paidEthics = afterPaid.ethicalScore;
    for (let i = 3; i < 6; i++) {
      const res = keepObservance({ ...afterPaid, cycle: i }, EMPTY_CUP_OBSERVANCE_ID);
      assert.equal(res.ok, true, res.message);
      afterPaid = res.state;
    }
    assert.equal(afterPaid.asceticVow!.streak, 6);
    assert.equal(afterPaid.asceticVow!.total, 6);
    assert.equal(afterPaid.auctoritas, 24 + 15);
    assert.equal(afterPaid.dinarii, paidDinar, 'streak 6 of a free-only block pays nothing');
    assert.equal(afterPaid.ethicalScore, paidEthics);
    assert.equal(asceticTitle(afterPaid), 'Ascetic');
  }],
  ['W2-PK-94: stipend formula and cap, with the Benediction tier named at 40 Auctoritas', () => {
    assert.equal(ASCETIC_REWARD_DINARII, 25);
    assert.equal(ASCETIC_REWARD_DINARII_CAP, 50);
    assert.equal(ASCETIC_STIPEND_INTERVAL, 3);
    assert.equal(ASCETIC_BENEDICTION_AUCTORITAS, 40);
    assert.equal(ASCETIC_BENEDICTION_LABEL, 'Benediction');
    assert.equal(asceticStipend(0), 25);
    assert.equal(asceticStipend(4), 25);
    assert.equal(asceticStipend(5), 26);
    assert.equal(asceticStipend(9), 26);
    assert.equal(asceticStipend(24), 29);
    assert.equal(asceticStipend(39), 32);
    assert.equal(asceticStipend(40), 33);
    assert.equal(asceticStipend(99), 44);
    assert.equal(asceticStipend(100), 45);
    assert.equal(asceticStipend(200), 50);
    assert.equal(asceticStipend(999), 50);
    assert.equal(asceticStipend(Number.NaN), 25);
    assert.equal(asceticStipend(-10), 25);

    // 39 Auctoritas before the vow + Vow of Alms (+8) → 47; stipend 25 + 9 = 34 DA.
    const atTier = baseCampaign({
      cycle: 2,
      dinarii: 500,
      asceticVow: { streak: 2, total: 2, lastCycle: 1 },
      auctoritas: 39,
    });
    assert.equal(asceticBenediction(atTier), false);
    const paid = keepObservance(atTier, 'vow-of-alms');
    assert.equal(paid.ok, true, paid.message);
    assert.equal(paid.state.auctoritas, 47);
    assert.equal(asceticBenediction(paid.state), true);
    assert.equal(paid.state.dinarii, 500 - 30 + 34);
    assert.equal(paid.state.ethicalScore, atTier.ethicalScore + ASCETIC_REWARD_ETHICS);
    assert.match(paid.message, /pays 34 DA/);
    assert.match(paid.message, /Benediction/);

    // Benediction alone does not pay a free-only chain.
    let free = baseCampaign({ cycle: 0, dinarii: 500, auctoritas: 40 });
    const freeEthics = free.ethicalScore;
    for (let i = 0; i < 3; i++) {
      free = keepObservance({ ...free, cycle: i }, EMPTY_CUP_OBSERVANCE_ID).state;
    }
    assert.equal(free.auctoritas, 55);
    assert.equal(asceticBenediction(free), true);
    assert.equal(free.dinarii, 500);
    assert.equal(free.ethicalScore, freeEthics);
    assert.equal(asceticTitle(free), 'Ascetic');
  }],
  ['W2-PK-94: the ascetic door opens at Domus — a household with no office can keep a vow', () => {
    const base = createInitialCampaign(PROFILE);
    assert.equal(deriveProgressionStage(base), 'vetting');
    assert.equal(canKeepAsceticObservance(base), false, 'the door is closed before Domus');

    const domusNoOffice: CampaignState = {
      ...base,
      vetting: { ...base.vetting, completed: true },
      currentOfficeId: 'aspirans',
      unlockedOfficeIds: ['aspirans'],
      cycle: 2,
      dominance: 30,
      dinarii: 100,
    };
    assert.equal(deriveProgressionStage(domusNoOffice), 'domus', 'Domus reached without a held office');
    assert.equal(canKeepAsceticObservance(domusNoOffice), true);
    const kept = keepObservance(domusNoOffice, 'vow-of-alms');
    assert.equal(kept.ok, true, kept.message);
    assert.equal(kept.state.dinarii, 100 - 30);
    assert.equal(kept.state.auctoritas, 8);

    const magistrate: CampaignState = {
      ...domusNoOffice,
      currentOfficeId: 'vetting_agent',
      unlockedOfficeIds: ['aspirans', 'vetting_agent'],
      dominance: 20,
    };
    assert.equal(deriveProgressionStage(magistrate), 'magistrate');
    assert.equal(canKeepAsceticObservance(magistrate), false);

    const hegemon: CampaignState = { ...domusNoOffice, dominance: 50 };
    assert.equal(deriveProgressionStage(hegemon), 'hegemon');
    assert.equal(canKeepAsceticObservance(hegemon), true);
  }],
  ['W2-PK-94: Hub renders ascetic observances outside the vice tab; Codex keeps a lapsed record and title-only-when-held', async () => {
    const hub = await readFile(new URL('../components/HouseholdHubPanel.tsx', import.meta.url), 'utf8');
    const hubBlock = hub.indexOf('data-testid="ascetic-observances"');
    assert.ok(hubBlock > 0, 'the ascetic block keeps its testid');
    assert.match(hub, /stageUnlocked\s*=\s*canKeepAsceticObservance\(campaign\)/);
    const viceGuard = hub.indexOf("{hubTab === 'vice' && showViceSection && (");
    const affairsGuard = hub.indexOf("{hubTab === 'affairs' && (");
    assert.ok(affairsGuard > 0 && viceGuard > 0);
    assert.ok(hubBlock < affairsGuard && affairsGuard < viceGuard, 'ascetic block sits in the always-present Hub body, before the affairs and vice tabs');
    const blockGuard = hub.lastIndexOf('{stageUnlocked && (', hubBlock);
    assert.ok(blockGuard > 0 && blockGuard < hubBlock, 'the block is guarded by Domus stage, not by the vice tab');

    const codex = await readFile(new URL('../components/CodexView.tsx', import.meta.url), 'utf8');
    assert.match(codex, /const asceticVow = asceticVowOf\(campaign\)/);
    const record = codex.indexOf('data-testid="codex-ascetic-record"');
    const title = codex.indexOf('data-testid="codex-ascetic-title"');
    assert.ok(record > 0 && title > record);
    const totalGuard = codex.lastIndexOf('{asceticVow.total > 0 && (', record);
    assert.ok(totalGuard > 0 && totalGuard < record, 'record renders whenever total > 0');
    const titleGuard = codex.lastIndexOf('{asceticTitle(campaign) && (', title);
    assert.ok(titleGuard > record && titleGuard < title, 'title line stays gated by asceticTitle');
  }],
  ['W2-PK-94: Codex actually renders the record for total > 0 (incl. lapsed streak 0) and the title only while held', () => {
    const renderCodex = (campaign: CampaignState): string =>
      renderToStaticMarkup(
        React.createElement(CodexView, {
          campaign,
          section: 'analysis',
          onSectionChange: () => {},
          onApplyArchitectProposal: () => ({ summary: '' }),
          onTriggerInstalledFeature: () => ({ ok: false, message: '' }),
          onUninstallInstalledFeature: () => {},
          onRepairStateAnomalies: () => ({ fixedCount: 0, report: '' }),
        })
      );
    const base = createInitialCampaign(PROFILE);

    const never = renderCodex({ ...base, asceticVow: { streak: 0, total: 0, lastCycle: -1 }, auctoritas: 0 });
    assert.ok(!never.includes('data-testid="codex-ascetic-record"'), 'no record before any observance');
    assert.ok(!never.includes('data-testid="codex-ascetic-title"'), 'no title before any observance');

    // Lapsed chain: total 2 is kept, live streak is 0 → no title line, record still renders.
    const lapsed = renderCodex({
      ...base,
      cycle: 5,
      asceticVow: { streak: 0, total: 2, lastCycle: 2 },
      auctoritas: 26,
    });
    assert.match(lapsed, /data-testid="codex-ascetic-record"/);
    assert.match(lapsed, /Observances kept: 2 · live streak: 0/);
    assert.match(lapsed, /lapsed — the record remains/);
    assert.ok(!lapsed.includes('data-testid="codex-ascetic-title"'), 'the Ascetic label is gone once the streak lapses');

    // Live 3-cycle chain at 40 Auctoritas: record + Ascetic title + named Benediction tier.
    const live = renderCodex({
      ...base,
      cycle: 5,
      asceticVow: { streak: 3, total: 5, lastCycle: 5 },
      auctoritas: 40,
    });
    assert.match(live, /data-testid="codex-ascetic-record"/);
    assert.match(live, /data-testid="codex-ascetic-title"/);
    assert.match(live, />Ascetic</);
    assert.match(live, /Observances kept: 5 · live streak: 3/);
    assert.match(live, /Benediction tier/);
  }],
  ['W2-PK-01 (4): a skipped cycle resets the streak to 0 but keeps the lifetime count', () => {
    // Two vows behind us: kept at cycle 5 (lastCycle 5, streak 2, total 2).
    const afterTwo = baseCampaign({
      cycle: 5,
      asceticVow: { streak: 2, total: 2, lastCycle: 5 },
      auctoritas: 6,
    });

    // Cycle 6 begins: no vow kept yet this cycle, the chain is still live.
    const cycle6 = { ...afterTwo, cycle: 6 };
    assert.equal(asceticStreak(cycle6), 2, 'the chain is live through the following cycle');

    // Cycle 6 is skipped entirely → advancing to cycle 7 breaks the chain.
    const cycle7 = reconcileAsceticVow({ ...cycle6, cycle: 7 });
    assert.equal(cycle7.asceticVow!.streak, 0);
    assert.equal(cycle7.asceticVow!.total, 2, 'lifetime count is kept');
    assert.equal(asceticStreak(cycle7), 0);
    assert.equal(asceticTitle(cycle7), '');

    // A vow after the gap restarts the streak at 1 and extends the lifetime count.
    const restarted = keepObservance(cycle7, 'vow-of-the-empty-cup');
    assert.equal(restarted.ok, true, restarted.message);
    assert.equal(restarted.state.asceticVow!.streak, 1);
    assert.equal(restarted.state.asceticVow!.total, 3);
    assert.equal(restarted.state.asceticVow!.lastCycle, 7);
  }],
  ['W2-PK-01 (4b): advanceGlobalCycle breaks a skipped streak while keeping the lifetime total', () => {
    const base = createInitialCampaign(PROFILE);
    const peaceful = (c: CampaignState): CampaignState => ({
      ...c,
      nations: c.nations.map((n) => ({ ...n, stance: 'allied' as const })),
    });
    // Started at cycle 10 with a live 2-cycle chain (last kept in cycle 10).
    let campaign = peaceful({
      ...base,
      cycle: 10,
      asceticVow: { streak: 2, total: 3, lastCycle: 10 },
      auctoritas: 6,
    });

    // One whole cycle passes with no vow: the chain is still live in cycle 11.
    campaign = advanceGlobalCycle(campaign);
    assert.equal(campaign.cycle, 11);
    assert.equal(asceticStreak(campaign), 2);
    assert.equal(campaign.asceticVow!.total, 3);

    // A second skipped cycle advances to 12 and the stored streak drops to 0.
    campaign = advanceGlobalCycle(campaign);
    assert.equal(campaign.cycle, 12);
    assert.equal(campaign.asceticVow!.streak, 0);
    assert.equal(campaign.asceticVow!.total, 3, 'lifetime total survives the reset');
    assert.equal(asceticStreak(campaign), 0);
    assert.equal(asceticTitle(campaign), '');
    assert.equal(campaign.auctoritas, 6);
  }],
  ['W2-PK-01 (5): an old save without asceticVow normalizes to the defaults without throwing', () => {
    const legacy = createInitialCampaign(PROFILE) as unknown as Record<string, unknown>;
    delete legacy.asceticVow;
    delete legacy.auctoritas;
    const normalized = normalizeCampaign(legacy as unknown as CampaignState);
    assert.deepEqual(normalized.asceticVow, { streak: 0, total: 0, lastCycle: -1 });
    assert.equal(normalized.auctoritas, 0);
    assert.equal(asceticStreak(normalized), 0);
    assert.equal(asceticTitle(normalized), '');
    assert.equal(asceticAuctoritas(normalized), 0);

    // Normalizer contract: finite/clamped, streak ≤ total, total ≥ 0, lastCycle integer ≥ -1.
    assert.deepEqual(normalizeAsceticVow(undefined), { streak: 0, total: 0, lastCycle: -1 });
    assert.deepEqual(normalizeAsceticVow(null), { streak: 0, total: 0, lastCycle: -1 });
    assert.deepEqual(normalizeAsceticVow({ streak: 99, total: 2, lastCycle: 3 }), {
      streak: 2,
      total: 2,
      lastCycle: 3,
    });
    assert.deepEqual(normalizeAsceticVow({ streak: -1, total: -5, lastCycle: -9.9 }), {
      streak: 0,
      total: 0,
      lastCycle: -1,
    });
    assert.deepEqual(normalizeAsceticVow({ streak: Number.NaN, total: Number.POSITIVE_INFINITY, lastCycle: 1.9 }), {
      streak: 0,
      total: 0,
      lastCycle: 1,
    });
    assert.equal(normalizeAsceticAuctoritas(999), 100);
    assert.equal(normalizeAsceticAuctoritas(-5), 0);
    assert.equal(normalizeAsceticAuctoritas(Number.NaN), 0);
    assert.equal(normalizeAsceticAuctoritas('100'), 0);
  }],
  ['W2-PK-01: Auctoritas is clamped to 0–100 and does not replace the other economy fields', () => {
    const almost = { ...baseCampaign({ cycle: 1 }), auctoritas: 97 };
    const first = keepObservance(almost, 'vow-of-alms');
    assert.equal(first.ok, true, first.message);
    assert.equal(first.state.auctoritas, 100, '97 + 8 clamps to 100');

    const full = { ...baseCampaign({ cycle: 2 }), auctoritas: 100 };
    const second = keepObservance(full, 'vow-of-alms');
    assert.equal(second.ok, true, second.message);
    assert.equal(second.state.auctoritas, 100);
    assert.equal(second.state.dinarii, full.dinarii - 30);

    const low = { ...baseCampaign({ cycle: 3 }), auctoritas: -5 };
    const third = keepObservance(low, 'vigil-of-the-cold-lamp');
    assert.equal(third.ok, true, third.message);
    assert.equal(third.state.auctoritas, 3, 'a negative stored value reads as 0, then the vow adds 3');
  }],
  ['W2-PK-01: the Empty Cup is refused after a dose this cycle; consumeSubstance stamps the cycle', () => {
    const base = createInitialCampaign(PROFILE);
    const hegemon: CampaignState = {
      ...base,
      vetting: { ...base.vetting, completed: true, duelWon: true },
      dominance: 50,
      cycle: 7,
      dinarii: 500,
    };

    const before = canKeepObservance(hegemon, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(before.ok, true, 'an empty cup is fine before any dose');

    // A real player dose through the vice engine stamps the cycle (gate passes at hegemon).
    const dosed = consumeSubstance(hegemon, 'soma', 'player');
    assert.equal(dosed.ok, true, dosed.message);
    assert.equal(dosed.state.viceState!.lastPlayerDoseCycle, 7);
    assert.equal(tookDoseThisCycle(dosed.state), true);

    const refused = keepObservance(dosed.state, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(refused.ok, false);
    assert.match(refused.message, /dose/i);
    assert.equal(refused.state, dosed.state, 'refusal leaves the dosed campaign untouched');

    // Another vow is still allowed after a dose (only the Empty Cup objects).
    const alms = keepObservance(dosed.state, 'vow-of-alms');
    assert.equal(alms.ok, true, alms.message);

    // Next cycle the stamp no longer applies and the Empty Cup is keepable again.
    const nextCycle = { ...dosed.state, cycle: 8 };
    assert.equal(tookDoseThisCycle(nextCycle), false);
    assert.equal(canKeepObservance(nextCycle, EMPTY_CUP_OBSERVANCE_ID).ok, true);
    const cup = keepObservance(nextCycle, EMPTY_CUP_OBSERVANCE_ID);
    assert.equal(cup.ok, true, cup.message);
    assert.equal(cup.state.dinarii, dosed.state.dinarii, 'the Empty Cup is free in dinarii');
    assert.equal(cup.state.auctoritas, asceticAuctoritas(dosed.state) + 5);
  }],
  ['W2-PK-01: the three vows are exported with stable ids, costs, and Auctoritas values', () => {
    assert.equal(OBSERVANCES.length, 3);
    const byId = new Map(OBSERVANCES.map((o) => [o.id, o]));
    assert.deepEqual(
      OBSERVANCES.map((o) => [o.id, o.dinariiCost, o.auctoritas]),
      [
        ['vow-of-alms', 30, 8],
        ['vow-of-the-empty-cup', 0, 5],
        ['vigil-of-the-cold-lamp', 10, 3],
      ]
    );
    for (const o of OBSERVANCES) {
      assert.ok(o.label.length > 0);
      assert.ok(o.summary.length > 0);
    }
  }],
];















test('asceticEngine.test.ts — 15 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'asceticEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
