// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  applyDamnatio,
  DAMNATIO_COST_DA,
  DAMNATIO_EXPOSURE_DELAY,
  DAMNATIO_MAX_RECORDS,
  DAMNATIO_STATE_CONTROL_SHIELD,
  damnatioEligibility,
  damnatioStrikes,
  damnatioTargets,
  stepDamnatio,
} from './damnatioEngine';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, PolityChronicleEntry } from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

const TARGET = 'geneva_coalition';

function vettedCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const inquiryIds = (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true, passedInquiryIds: inquiryIds },
    cycle: 5,
    dinarii: 1000,
    currentOfficeId: 'archivist',
    stateControl: 10,
    oppositionPower: 40,
    ethicalScore: 10,
    alignment: { ...base.alignment, shadow: 10, ethicalDebt: 0 },
    ...overrides,
  };
}

function chronicleEntry(id: string, overrides: Partial<PolityChronicleEntry> = {}): PolityChronicleEntry {
  return {
    id,
    cycle: 4,
    tick: 1,
    speakers: ['A Clerk'],
    kind: 'civic_life',
    headline: `Record ${id}`,
    body: 'A civic record.',
    ...overrides,
  };
}

function targetFaction(campaign: CampaignState) {
  const faction = campaign.rivalFactions.find((entry) => entry.id === TARGET);
  assert.ok(faction, 'fixture carries the Geneva coalition');
  return faction;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['D1 office gate: only the Archivist, Custos Umbrae or Imperator may strike', () => {
  const archivist = vettedCampaign();
  assert.equal(damnatioEligibility(archivist, TARGET).eligible, true);
  assert.equal(damnatioEligibility(vettedCampaign({ currentOfficeId: 'custos_umbrae' }), TARGET).eligible, true);
  assert.equal(damnatioEligibility(vettedCampaign({ currentOfficeId: 'imperator' }), TARGET).eligible, true);

  const civis = vettedCampaign({ currentOfficeId: 'civis' });
  const refused = damnatioEligibility(civis, TARGET);
  assert.equal(refused.eligible, false);
  assert.match(refused.reasons[0], /Archivist, the Custos Umbrae or the Imperator/);

  // A temporary mission grant does not make the act available.
  const granted = vettedCampaign({
    currentOfficeId: 'civis',
    activeAuthorityGrant: {
      officeId: 'archivist',
      grantedBy: 'markus',
      missionId: 'mission',
      expiresCycle: 99,
    },
  });
  assert.equal(damnatioEligibility(granted, TARGET).eligible, false);
}],
  ['D2 one strike per cycle, and the next cycle allows another', () => {
  const first = applyDamnatio(vettedCampaign(), TARGET);
  assert.equal(first.ok, true);

  const sameCycle = applyDamnatio(first.state, 'atlantic_hawks');
  assert.equal(sameCycle.ok, false);
  assert.equal(sameCycle.state, first.state, 'a refusal mutates nothing');
  assert.match(sameCycle.message, /will not strike twice/);

  const nextCycle = applyDamnatio({ ...first.state, cycle: 6 }, 'atlantic_hawks');
  assert.equal(nextCycle.ok, true);
}],
  ['D3 cost and conservation: 150 DA moves from the purse to the fiscus', () => {
  const start = vettedCampaign();
  const res = applyDamnatio(start, TARGET);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, start.dinarii - DAMNATIO_COST_DA);
  assert.equal(res.state.imperialTreasury, start.imperialTreasury + DAMNATIO_COST_DA);
  assert.equal(
    res.state.dinarii + res.state.imperialTreasury,
    start.dinarii + start.imperialTreasury
  );
  assert.match(res.message, /High Commissioner Astrid Lindholm/);
  assert.match(res.message, /150 DA/);
  assert.match(res.message, /cycle 9/);

  const poor = applyDamnatio(vettedCampaign({ dinarii: 100 }), TARGET);
  assert.equal(poor.ok, false);
  assert.match(poor.message, /150 DA; your purse holds 100/);
}],
  ['D4 strike effects: standing, Opposition, ethics, shadow and debt', () => {
  const start = vettedCampaign();
  const res = applyDamnatio(start, TARGET);
  const faction = targetFaction(res.state);
  assert.equal(faction.influence, targetFaction(start).influence - 25);
  assert.equal(res.state.oppositionPower, start.oppositionPower - 6);
  assert.equal(res.state.ethicalScore, start.ethicalScore - 8);
  assert.equal(res.state.alignment.shadow, start.alignment.shadow + 3);
  assert.equal(res.state.alignment.ethicalDebt, start.alignment.ethicalDebt + 1);

  const indebted = vettedCampaign({ alignment: { ...start.alignment, ethicalDebt: 30 } });
  assert.equal(applyDamnatio(indebted, TARGET).state.alignment.ethicalDebt, 30, 'ethical debt clamps at 30');
}],
  ['D5 not public yet: the strike records no deed and moves no notoriety', () => {
  const start = vettedCampaign();
  const res = applyDamnatio(start, TARGET);
  assert.deepEqual(res.state.deeds, start.deeds);
  assert.equal(res.state.notoriety, start.notoriety);
}],
  ['D6 the lacuna: up to three entries naming the target are erased, newest first', () => {
  const start = vettedCampaign({
    polityChronicle: [
      chronicleEntry('c1', { headline: 'Audience: High Commissioner Astrid Lindholm petitions' }),
      chronicleEntry('c2', { body: 'The wardens report that Lindholm keeps a private ledger.' }),
      chronicleEntry('c3', { speakers: ['Astrid Lindholm'] }),
      chronicleEntry('c4', { headline: 'Aqueduct repaired in the third district' }),
      chronicleEntry('c5', { body: 'A clerk mentions Lindholm in the margins.' }),
    ],
  });
  const res = applyDamnatio(start, TARGET);
  assert.equal(res.ok, true);
  assert.deepEqual(res.state.damnatio?.[0].erasedEntryIds, ['c1', 'c2', 'c3']);
  const survivors = res.state.polityChronicle.map((entry) => entry.id);
  assert.deepEqual(survivors, ['chron_damnatio_5_geneva_coalition', 'c4', 'c5']);
  const lacuna = res.state.polityChronicle[0];
  assert.equal(lacuna.kind, 'civic_life');
  assert.equal(lacuna.headline, 'Damnatio Memoriae: a name struck from the record');
  assert.match(lacuna.body, /§5\.3 · §14\.2/);
  assert.deepEqual(lacuna.speakers, ['Markus Vellus']);

  // No matching entry: nothing is erased, the lacuna is still written.
  const clean = applyDamnatio(vettedCampaign({ polityChronicle: [chronicleEntry('c9')] }), TARGET);
  assert.deepEqual(clean.state.damnatio?.[0].erasedEntryIds, []);
  assert.equal(clean.state.polityChronicle.length, 2);
  assert.equal(clean.state.polityChronicle[0].headline, 'Damnatio Memoriae: a name struck from the record');
}],
  ['D7 the Witness Chain record is complete and deterministic', () => {
  const start = vettedCampaign({
    polityChronicle: [chronicleEntry('c1', { headline: 'Astrid Lindholm speaks' })],
  });
  const res = applyDamnatio(start, TARGET);
  const record = res.state.damnatio?.[0];
  assert.ok(record);
  assert.equal(record.id, 'damnatio_5_geneva_coalition');
  assert.equal(record.targetFactionId, TARGET);
  assert.equal(record.targetName, 'High Commissioner Astrid Lindholm');
  assert.equal(record.targetTitle, 'Architect of the Antitrust Accord');
  assert.equal(record.cycle, 5);
  assert.equal(record.witnessHash, 'witness:5:geneva_coalition:c1');
  assert.equal(record.influenceDelta, 25);
  assert.equal(record.exposesOnCycle, 5 + DAMNATIO_EXPOSURE_DELAY);
  assert.equal(record.exposed, false);
  assert.deepEqual(record.erasedEntryIds, ['c1']);

  const source = readFileSync(join(process.cwd(), 'src/game/damnatioEngine.ts'), 'utf8');
  assert.doesNotMatch(source, /Math\.random/);
  assert.doesNotMatch(source, /Date\.now/);
}],
  ['D8 exposure: four cycles later the chain restores the name and brands the sovereign', () => {
  const start = vettedCampaign();
  const struck = applyDamnatio(start, TARGET);
  const record = struck.state.damnatio?.[0];
  assert.ok(record);
  assert.equal(record.exposesOnCycle, 9);

  const early = stepDamnatio({ ...struck.state, cycle: 8 });
  assert.equal(early.damnatio?.[0].exposed, false, 'not one cycle early');
  assert.equal(early.imperialSuspicion, struck.state.imperialSuspicion);

  const surfaced = stepDamnatio({ ...struck.state, cycle: 9 });
  assert.equal(surfaced.damnatio?.[0].exposed, true);
  assert.equal(targetFaction(surfaced).influence, targetFaction(start).influence, 'standing restored');
  assert.equal(surfaced.oppositionPower, start.oppositionPower, 'Opposition restored');
  assert.equal(
    surfaced.imperialSuspicion,
    Math.min(100, struck.state.imperialSuspicion + 12)
  );
  assert.equal(surfaced.dominance, struck.state.dominance - 4);
  assert.equal(surfaced.deeds.filter((deed) => deed.kind === 'zersetzung').length, 1);
  assert.ok(surfaced.polityChronicle[0].headline.includes('Witness Chain Surfaces a Lacuna'));

  const view = damnatioStrikes(surfaced)[0];
  assert.equal(view.status, 'exposed');
  assert.equal(view.cyclesRemaining, 0);
}],
  ['D9 the shield: under State Control ≥ 70 the chain stays silent for ever', () => {
  const shieldedCampaign = vettedCampaign({ stateControl: DAMNATIO_STATE_CONTROL_SHIELD });
  const shielded = applyDamnatio(shieldedCampaign, TARGET);
  assert.equal(shielded.ok, true);
  assert.equal(shielded.state.damnatio?.[0].exposesOnCycle, 0);
  assert.match(shielded.message, /sealed/);

  const view = damnatioStrikes(shielded.state)[0];
  assert.equal(view.status, 'shielded');

  const twentyLater = stepDamnatio({ ...shielded.state, cycle: 25 });
  assert.equal(twentyLater.damnatio?.[0].exposed, false);
  assert.equal(targetFaction(twentyLater).influence, targetFaction(shieldedCampaign).influence - 25);
}],
  ['D10 idempotence: an exposed record is never processed twice', () => {
  const struck = applyDamnatio(vettedCampaign(), TARGET).state;
  const once = stepDamnatio({ ...struck, cycle: 9 });
  const twice = stepDamnatio(once);
  assert.equal(twice, once, 'a settled chain is a same-state no-op');
  assert.equal(once.deeds.filter((deed) => deed.kind === 'zersetzung').length, 1);
  assert.equal(twice.imperialSuspicion, once.imperialSuspicion);
  assert.equal(
    twice.polityChronicle.filter((entry) => entry.headline.includes('Witness Chain')).length,
    1
  );
}],
  ['D12 ending and target guards: no strike after the reign, no unknown name', () => {
  const ended = { ...vettedCampaign(), endingReached: 'codex_infamiae_exile' as const };
  const refused = applyDamnatio(ended, TARGET);
  assert.equal(refused.ok, false);
  assert.match(refused.message, /reign is over/);
  assert.equal(stepDamnatio(ended), ended);

  assert.equal(applyDamnatio(vettedCampaign(), 'no_such_faction').ok, false);
  assert.match(damnatioEligibility(vettedCampaign(), 'no_such_faction').reasons[0], /No such name/);

  const disenfranchised = vettedCampaign({
    rivalFactions: vettedCampaign().rivalFactions.map((faction) =>
      faction.id === TARGET ? { ...faction, disenfranchised: true } : faction
    ),
  });
  assert.equal(damnatioEligibility(disenfranchised, TARGET).eligible, false);

  const spent = vettedCampaign({
    rivalFactions: vettedCampaign().rivalFactions.map((faction) =>
      faction.id === TARGET ? { ...faction, influence: 0 } : faction
    ),
  });
  assert.equal(damnatioEligibility(spent, TARGET).eligible, false);
}],
  ['the strike ledger is capped, newest first', () => {
  let state = vettedCampaign({ dinarii: 100_000 });
  const factionIds = state.rivalFactions.map((faction) => faction.id);
  for (let i = 0; i < DAMNATIO_MAX_RECORDS + 1; i += 1) {
    const factionId = factionIds[i % factionIds.length];
    state = {
      ...state,
      cycle: state.cycle + 1,
      rivalFactions: state.rivalFactions.map((faction) =>
        faction.id === factionId ? { ...faction, influence: 100 } : faction
      ),
      damnatio: (state.damnatio ?? []).map((record) => ({ ...record, exposed: true })),
    };
    const res = applyDamnatio(state, factionId);
    assert.equal(res.ok, true);
    state = res.state;
  }
  assert.equal(state.damnatio?.length, DAMNATIO_MAX_RECORDS);
  assert.equal(state.damnatio?.[0].cycle, state.cycle, 'newest first');
}],
  ['the targets list carries the leader, standing and the first refusal reason', () => {
  const targets = damnatioTargets(vettedCampaign({ currentOfficeId: 'civis' }));
  assert.ok(targets.length >= 3);
  const geneva = targets.find((target) => target.factionId === TARGET);
  assert.ok(geneva);
  assert.equal(geneva.leaderName, 'High Commissioner Astrid Lindholm');
  assert.equal(geneva.influence, 78);
  assert.equal(geneva.eligible, false);
  assert.match(geneva.reasons[0], /Archivist, the Custos Umbrae or the Imperator/);
}],
];













test('damnatioEngine.test.ts — 13 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'damnatioEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
