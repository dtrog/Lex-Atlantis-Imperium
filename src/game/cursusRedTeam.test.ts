// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  RACE_HAZARD_BASE_COSTS,
  cursusHazardPreview,
  doseRacer,
  getCursusChampionship,
  interveneInRace,
  listRaceEntrants,
  placeRaceBet,
  proclaimCursusChampionship,
  raceHazardCost,
  resolveRace,
  sabotageRacer,
  startRace,
  unleashHazard,
} from './raceEngine';
import { cursusHilarityDividend } from './cursusChampionship';
import { normalizeCampaign } from './saveSystem';
import { initialViceState } from './viceEngine';
import type { CampaignState, RaceEvent } from './types';

const PROFILE = {
  name: 'Rufus Vex', gender: 'male' as const, roleId: 'tactician' as const,
  companionId: 'sentinel' as const, sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'iron_blooded' as const],
};
const BRUTUS = 'beast:beast_molossian_hound';

function base(): CampaignState {
  const c = createInitialCampaign(PROFILE);
  return { ...c, dinarii: 5000, pets: c.pets.map((p) => ({ ...p, tamed: true })) };
}

function activeChampion(b: CampaignState): CampaignState {
  const res = proclaimCursusChampionship(b, BRUTUS);
  assert.equal(res.ok, true, res.message);
  return res.state;
}

function startedChampion(): CampaignState {
  const state = activeChampion(base());
  const started = startRace(state, BRUTUS, 50);
  assert.equal(started.ok, true, started.message);
  return started.state;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Cursus red-team: a non-finite treasury is refused by every race money sink', () => {
  const b = base();
  const nan = { ...b, dinarii: Number.NaN };
  const proclaimed = proclaimCursusChampionship(nan, BRUTUS);
  assert.equal(proclaimed.ok, false);
  assert.equal(proclaimed.state, nan);
  const openStart = startRace(nan, listRaceEntrants(b)[0].key, 50);
  assert.equal(openStart.ok, false);
  assert.equal(openStart.state, nan);
  assert.equal(openStart.state.lastRace, nan.lastRace);

  const active = activeChampion(b);
  const champStart = startRace({ ...active, dinarii: Number.NaN }, BRUTUS, 50);
  assert.equal(champStart.ok, false);
  assert.equal(champStart.race, null);
  assert.ok(Number.isNaN(champStart.state.dinarii), 'refusal never rewrites the poisoned field');

  const running = startedChampion();
  const poisoned: CampaignState = { ...running, dinarii: Number.NaN };
  const rivalKey = running.lastRace!.entrants.find((e) => e.key !== BRUTUS)!.key;
  const withStock: CampaignState = {
    ...poisoned,
    tavernState: poisoned.tavernState ? { ...poisoned.tavernState, stock: 5 } : poisoned.tavernState,
    viceState: poisoned.viceState
      ? {
          ...poisoned.viceState,
          substances: { ...poisoned.viceState.substances, soma: { ...poisoned.viceState.substances.soma, stock: 5 } },
        }
      : { ...initialViceState(poisoned), substances: { ...initialViceState(poisoned).substances, soma: { ...initialViceState(poisoned).substances.soma, stock: 5 } } },
  };
  const hazard = unleashHazard(withStock, 'ravens');
  assert.equal(hazard.ok, false);
  assert.equal(hazard.state, withStock);
  const bet = placeRaceBet(withStock, BRUTUS, 50, 'win');
  assert.equal(bet.ok, false);
  assert.equal(bet.state, withStock);
  const dose = doseRacer(withStock, BRUTUS, 'alcohol');
  assert.equal(dose.ok, false);
  assert.equal(dose.state, withStock, 'a dry refusal must not consume the round or the stock');
  assert.equal(dose.state.lastRace, withStock.lastRace);
  const sabotage = sabotageRacer(withStock, rivalKey, 'chemical');
  assert.equal(sabotage.ok, false);
  assert.equal(sabotage.state, withStock);
  // Nothing was written to the poisoned save: resolving it settles cleanly.
  const resolved = resolveRace(withStock);
  assert.equal(resolved.ok, true, resolved.message);
  assert.equal(Number.isFinite(resolved.state.dinarii), false, 'NaN in, NaN out — never a fabricated credit');
  assert.ok((resolved.state.lastRace!.bets ?? []).length === 0, 'no bet was accepted');
}],
  ['Cursus red-team: zero and negative treasuries are refused; exact-price boundaries work', () => {
  const b = base();
  for (const dinarii of [0, -1, 119]) {
    const rich = proclaimCursusChampionship({ ...b, dinarii }, BRUTUS);
    assert.equal(rich.ok, false, 'bond must be covered at ' + dinarii);
    assert.equal(rich.state.dinarii, dinarii);
  }
  const exact = proclaimCursusChampionship({ ...b, dinarii: 120 }, BRUTUS);
  assert.equal(exact.ok, true);
  assert.equal(exact.state.dinarii, 0);
  const brokeStart = startRace(exact.state, BRUTUS, 10);
  assert.equal(brokeStart.ok, false);
  assert.equal(brokeStart.state, exact.state, 'a refused championship start returns the same state');

  const openCampaign = { ...b, dinarii: 69 };
  const e = listRaceEntrants(openCampaign)[0].key;
  assert.equal(startRace(openCampaign, e, 10).ok, false, '60 + 10 cannot be paid from 69');
  const atTotal = { ...b, dinarii: 70 };
  const started = startRace(atTotal, e, 10);
  assert.equal(started.ok, true);
  assert.equal(started.state.dinarii, 0);

  const zeroHazard = unleashHazard(started.state, 'angry_spouse');
  assert.equal(zeroHazard.ok, false, 'no free hazard at zero DA');
  assert.equal(zeroHazard.state, started.state);
  const zeroBet = placeRaceBet(started.state, e, 500, 'win');
  assert.equal(zeroBet.ok, false);
  assert.equal(zeroBet.state, started.state);
  const zeroSab = sabotageRacer(started.state, started.state.lastRace!.entrants.find((x) => x.key !== e)!.key, 'chemical');
  assert.equal(zeroSab.ok, false);
  assert.equal(zeroSab.state, started.state);

  const exactBet = placeRaceBet({ ...started.state, dinarii: 10 }, e, 10, 'win');
  assert.equal(exactBet.ok, true);
  assert.equal(exactBet.state.dinarii, 0);
  assert.equal(exactBet.state.lastRace!.bets![0].amount, 10);
}],
  ['Cursus red-team: prototype-key hazard names are rejected without charge or corruption', () => {
  const b = base();
  const started = startRace(b, listRaceEntrants(b)[0].key, 50).state;
  const dinariiBefore = started.dinarii;
  for (const bad of ['toString', '__proto__', 'constructor', 'valueOf', '']) {
    const res = unleashHazard(started, bad as never);
    assert.equal(res.ok, false, bad + ' must not be accepted as a hazard');
    assert.equal(res.state, started);
    assert.equal(res.state.dinarii, dinariiBefore);
    assert.equal(res.state.ethicalScore, started.ethicalScore);
    assert.equal(Number.isFinite(res.state.ethicalScore), true);
    assert.equal(res.state.lastRace, started.lastRace);
    const preview = cursusHazardPreview({ kind: bad as never, hazardsOnTrack: 0, priorKinds: [], houseStreak: 0, condition: 'clear' });
    assert.deepEqual(preview, { cost: 0, hilarity: 0, target: 'slowest', killsAt: 99, warning: 'Unknown hazard.' });
    assert.equal(raceHazardCost(bad as never, 0), 60);
  }
  for (const kind of Object.keys(RACE_HAZARD_BASE_COSTS) as Array<keyof typeof RACE_HAZARD_BASE_COSTS>) {
    assert.ok(Number.isFinite(raceHazardCost(kind, 0)));
  }
}],
  ['Cursus red-team: empty rosters cannot start a race or be paid a fabricated purse', () => {
  const b = base();
  const empty: CampaignState = {
    ...b,
    pets: [],
    slaves: [],
    dynasty: { ...b.dynasty, heirs: [], spouseAgentId: null, spouseName: null },
    autonomousAgents: [],
  };
  assert.equal(listRaceEntrants(empty).length, 0);
  const start = startRace(empty, BRUTUS, 50);
  assert.equal(start.ok, false);
  assert.equal(start.race, null);
  assert.equal(start.state, empty);
  const proclaim = proclaimCursusChampionship(empty, BRUTUS);
  assert.equal(proclaim.ok, false);
  assert.equal(proclaim.state, empty);

  const fabricatedRace = {
    id: 'race_x', cycle: 1, title: 't', wager: 50, purse: 0, imperatorPresent: false,
    imperatorMood: 'pragmatic', condition: 'clear', status: 'running', entrants: [],
    playerKey: BRUTUS, progress: 0, interventions: [], finish: [], spectacle: 0, prizePaid: 0,
    imperatorScore: 0, imperatorReaction: '', bets: [],
  } as unknown as RaceEvent;
  const fabricatedState = { ...empty, lastRace: fabricatedRace };
  const emptyResolve = resolveRace(fabricatedState);
  assert.equal(emptyResolve.ok, false);
  assert.equal(emptyResolve.state, fabricatedState, 'no consolation purse for an empty card');
  assert.equal(emptyResolve.state.dinarii, empty.dinarii);
  assert.equal(emptyResolve.state.lastRace.status, 'running', 'a refused resolve leaves the race untouched');

  const started = startRace(b, listRaceEntrants(b)[0].key, 50).state;
  const withoutPlayer: CampaignState = {
    ...started,
    lastRace: {
      ...started.lastRace!,
      entrants: started.lastRace!.entrants.filter((e) => e.key !== started.lastRace!.playerKey),
    },
  };
  const ghost = resolveRace(withoutPlayer);
  assert.equal(ghost.ok, false);
  assert.equal(ghost.state, withoutPlayer);
  assert.equal(ghost.state.dinarii, withoutPlayer.dinarii);
}],
  ['Cursus red-team: settlement is once-only and a round trip does not reopen it', () => {
  let state = startedChampion();
  for (const key of getCursusChampionship(state).activeRivalKeys) {
    const res = interveneInRace(state, 'decapitate', key);
    assert.equal(res.ok, true, res.message);
    state = res.state;
  }
  const dinariiBeforeResolve = state.dinarii;
  const first = resolveRace(state);
  assert.equal(first.ok, true, first.message);
  const after = first.state;
  assert.ok(after.dinarii > dinariiBeforeResolve);
  const second = resolveRace(after);
  assert.equal(second.ok, false);
  assert.equal(second.state, after, 'the second resolve returns the same state reference');
  assert.equal(second.state.dinarii, after.dinarii);
  assert.equal(getCursusChampionship(second.state).round, 2);
  // A saved + reloaded resolved race stays resolved and cannot pay again.
  const loaded = normalizeCampaign(JSON.parse(JSON.stringify(after)) as CampaignState);
  assert.equal(loaded.lastRace?.status, 'resolved');
  const third = resolveRace(loaded);
  assert.equal(third.ok, false);
  assert.equal(third.state, loaded);
  assert.equal(getCursusChampionship(loaded).round, 2);
  assert.equal(getCursusChampionship(loaded).phase, 'active');
  assert.equal(getCursusChampionship(loaded).momentum, getCursusChampionship(after).momentum);
  assert.equal(loaded.dinarii, after.dinarii);
}],
  ['Cursus red-team: legacy saves read idle and active saves survive a round trip', () => {
  const b = base();
  const legacy = { ...b } as Record<string, unknown>;
  delete legacy.cursusChampionship;
  const loadedLegacy = normalizeCampaign(JSON.parse(JSON.stringify(legacy)) as CampaignState);
  assert.equal(getCursusChampionship(loadedLegacy).phase, 'idle');
  assert.equal(getCursusChampionship(loadedLegacy).series, 0);

  const active = activeChampion(b);
  const loadedActive = normalizeCampaign(JSON.parse(JSON.stringify(active)) as CampaignState);
  assert.deepEqual(loadedActive.cursusChampionship, getCursusChampionship(active));
  assert.equal(getCursusChampionship(loadedActive).phase, 'active');
  assert.equal(getCursusChampionship(loadedActive).series, 1);
  assert.equal(getCursusChampionship(loadedActive).round, 1);

  const tampered = normalizeCampaign({
    ...active,
    cursusChampionship: { ...active.cursusChampionship, activeRivalKeys: ['rival:cursus_numidian_storm'] },
  } as CampaignState);
  assert.equal(getCursusChampionship(tampered).phase, 'idle', 'a short active-rival list never half-loads');
  assert.equal(getCursusChampionship(tampered).series, 1);
  assert.equal(getCursusChampionship(tampered).houseTitles, 0);
}],
  ['Cursus red-team: button-mashing free applause is hard-capped and never mints more than the dividend cap', () => {
  let state = startedChampion();
  const dinariiBefore = state.dinarii;
  const rival = getCursusChampionship(state).activeRivalKeys[0];
  for (let i = 0; i < 80; i += 1) {
    // Re-target a living rival if the first one collapses under the humiliation.
    const target = state.lastRace!.entrants.find((e) => e.key.startsWith('rival:') && e.alive !== false)!;
    const res = interveneInRace(state, 'humiliate', target ? target.key : rival);
    if (!res.ok) break;
    state = res.state;
    assert.ok((state.lastRace!.hilarity ?? 0) <= 100);
  }
  assert.equal(state.dinarii, dinariiBefore, 'free applause never charges or pays mid-race');
  assert.ok((state.lastRace!.hilarity ?? 0) <= 100);
  assert.ok(cursusHilarityDividend(state.lastRace!.hilarity ?? 0) <= 30);
  const resolved = resolveRace(state);
  assert.equal(resolved.ok, true, resolved.message);
  assert.ok(resolved.state.dinarii - dinariiBefore <= 30 + 150, 'one round can never mint more than dividend + top placement purse');
  assert.ok(resolved.state.dinarii - dinariiBefore >= 0);
}],
];







test('cursusRedTeam.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'cursusRedTeam.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
