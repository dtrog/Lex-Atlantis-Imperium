// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOMUS_CEREMONY_KINDS,
  announceDomusCeremony,
  ceremonyForAdultery,
  ceremonyForDiscipline,
  ceremonyForSlaveOrder,
  ceremonyForStrike,
  clearDomusCeremonyListeners,
  domusCeremonyCopy,
  subscribeDomusCeremony,
  type DomusCeremonyScene,
} from './domusCeremony';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState, disciplineSpouse } from './spouseDynamics';
import { brawlHouseholdMember } from './familyLifeEngine';
import { disciplineSlave } from './slaveEconomyEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir, Slave } from './types';

const SCENES: Record<(typeof DOMUS_CEREMONY_KINDS)[number], DomusCeremonyScene> = {
  office: {
    kind: 'office',
    actorName: 'Valerius Corvus',
    title: 'Legifer',
    subtitle: 'Legifer Concilii Legalis',
    cost: 110,
    ethicsDelta: 2,
    tyrannyDelta: 1,
  },
  dose: {
    kind: 'dose',
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    targetRole: 'a slave of the house',
    detail: 'Soma',
    ethicsDelta: -4,
    tyrannyDelta: 1,
  },
  adultery: {
    kind: 'adultery',
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    targetRole: 'a slave of the house',
  },
  discipline: {
    kind: 'discipline',
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    targetRole: 'a slave of the house',
    detail: 'the lash — harder labour',
    ethicsDelta: -5,
  },
};

const LUCA = {
  name: 'Luca Vex',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A gate-open household with a spouse, an heir and a slave to strike or order. */
function withHousehold(): CampaignState {
  const base = createInitialCampaign(LUCA);
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_test',
    name: 'Livia Vex',
    gender: 'female',
    stats: { might: 4, agility: 5, intellect: 8, charisma: 8, cunning: 6, resilience: 5 },
    designation: 'CON-1',
    role: 'consiliarius_ethicorum',
    officeTitle: 'Consort of the Domus',
    clauseRef: '§4.4 Matrimonium',
    status: 'Living Civic Life',
    location: 'Domus Vex',
    energy: 80,
    loyalty: 80,
    dinarii: 100,
    ethicalScore: 25,
    currentActivity: 'Managing the household.',
    activeMission: {
      id: 'am_spouse', title: 'Household Duty', kind: 'audit', targetNationId: 'europa',
      progress: 20, rewardDinarii: 50, summary: 'Keeps the Domus in order.',
    },
    completedMissions: 1,
    relationship: { affinity: 60, bondStatus: 'Confidant', owedFavors: 0, lastInteraction: 'Shared dinner.' },
  };
  const heir: DynastyHeir = {
    id: 'heir_test_1', name: 'Aulus Vex', gender: 'male',
    stats: { might: 5, agility: 5, intellect: 6, charisma: 4, cunning: 5, resilience: 5 },
    generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 40, politicalStance: 'Civic Reform', autonomyMood: 'Harmonious', willingToJoinMission: true,
  };
  const slave: Slave = {
    id: 'slave_test_1', name: 'Aelia the Bound', gender: 'female', origin: 'Test', capturedCycle: 0,
    stats: { might: 3, agility: 4, intellect: 4, charisma: 5, cunning: 3, resilience: 4 },
    working: false, health: 80, workRate: 40, rations: 'full',
  };
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [heir] },
    spouseState: initialSpouseState(),
    slaves: [slave],
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['domus ceremony copy — four distinct rites, three authored beats each', () => {
  const copies = DOMUS_CEREMONY_KINDS.map((kind) => domusCeremonyCopy(SCENES[kind]));
  const headings = copies.map((c) => c.heading);
  assert.deepEqual(headings, ['THE INVESTITURE', 'THE TINCTURE', 'THE UNLAWFUL BED', 'HOUSEHOLD DISCIPLINE']);
  assert.deepEqual(new Set(headings).size, 4);
  for (const copy of copies) {
    assert.equal(copy.phases.length, 3);
    for (const phase of copy.phases) {
      assert.match(phase.label, /^[IVX]+ · /);
      assert.ok(phase.line.length >= 18, `beat line too short: ${phase.line}`);
    }
    assert.ok(copy.ledger.length >= 1);
    assert.ok(copy.eyebrow.startsWith('DOMUS CORVUS · '));
  }
}],
  ['domus ceremony copy — a caught affair is named as discovered and never says No one saw', () => {
  const copy = domusCeremonyCopy({ ...SCENES.adultery, outcome: 'caught', roll: 0.41443988191895187 });
  assert.equal(copy.title, 'A Discovered Affair');
  assert.equal(copy.secondaryValue, 'The household knows');
  assert.match(copy.phases[2].line, /household saw/i);
  assert.doesNotMatch(copy.phases[2].line, /No one saw/i);
  assert.ok(
    copy.ledger.some((row) => row.label === 'THE HOUSE' && row.value === 'CAUGHT'),
    'the ledger names the discovery',
  );
  assert.equal(copy.ledger.find((row) => row.label === 'LUCK CHECK')?.value, '42 / 100');
}],
  ['domus ceremony copy — a hidden affair stays unseen and carries the secret child', () => {
  const copy = domusCeremonyCopy({ ...SCENES.adultery, outcome: 'hidden', roll: 0.9881794720422477 });
  assert.equal(copy.title, 'A Secret Affair');
  assert.match(copy.phases[2].line, /No one saw/);
  assert.match(copy.phases[2].line, /child will be born in secret/);
  assert.ok(copy.ledger.some((row) => row.label === 'THE HOUSE' && row.value === 'UNSEEN'));
  assert.equal(copy.ledger.find((row) => row.label === 'LUCK CHECK')?.value, '99 / 100');
}],
  ['domus ceremony copy — a poisoned outcome is staged as the fatal branch and never coerced to caught', () => {
  // W2-PSY-01: the worst domestic outcome the engine returns. It must reach the
  // stage as a poisoning — not be renamed 'caught' at the last hop.
  const poisoned = domusCeremonyCopy({
    ...SCENES.adultery,
    outcome: 'poisoned',
    roll: 0.41443988191895187,
    threshold: 0.5,
  });
  assert.equal(poisoned.title, 'The Poisoned Bed');
  assert.notEqual(poisoned.title, 'A Discovered Affair');
  assert.match(poisoned.subtitle, /and/);
  assert.match(poisoned.secondaryValue, /spouse/i);
  assert.match(poisoned.phases[2].line, /poison|bitter/i, 'the third beat names the poisoning');
  assert.match(poisoned.phases[2].line, /does not rise from the bed/i, 'the third beat is a fatal scene');
  assert.equal(poisoned.phases[2].label, 'III · THE POISON');
  assert.ok(
    poisoned.ledger.some((row) => row.label === 'THE HOUSE' && row.value === 'POISONED'),
    'the ledger carries a THE HOUSE row that is not CAUGHT',
  );
  assert.ok(
    !poisoned.ledger.some((row) => row.label === 'THE HOUSE' && row.value === 'CAUGHT'),
    'a poisoning is never sold as a mere discovery',
  );
  assert.doesNotMatch(poisoned.title, /Secret|Discovered/);
  assert.equal(poisoned.ledger.find((row) => row.label === 'LUCK CHECK')?.value, '42 / 100 · 50 TO CATCH · POISONED');

  // The builder must pass the structured outcome through verbatim — message
  // says only "discovered", so the old message-only fallback would say caught.
  const scene = ceremonyForAdultery({
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    message: 'Your adultery has been discovered.',
    outcome: 'poisoned',
    roll: 0.41443988191895187,
    threshold: 0.5,
  });
  assert.equal(scene.outcome, 'poisoned');
  assert.equal(domusCeremonyCopy(scene).title, 'The Poisoned Bed');
  // Legacy callers without a structured outcome still read the message as before.
  const legacy = ceremonyForAdultery({ actorName: 'A', targetName: 'B', message: 'Your adultery has been discovered.' });
  assert.equal(legacy.outcome, 'caught');
  // A no-roll discipline scene still never says HELD (PSY-11 regression guard).
  const noRoll = domusCeremonyCopy({ ...SCENES.discipline, outcome: 'struck', roll: undefined });
  assert.ok(!noRoll.ledger.some((row) => row.value === 'HELD'));
}],
  ['domus ceremony copy — backfired discipline says so; a held lesson stays a landed lesson', () => {
  const backfired = domusCeremonyCopy({ ...SCENES.discipline, outcome: 'backfired', roll: 0.14458474493585527 });
  assert.equal(backfired.title, 'The Lesson Backfires');
  assert.equal(backfired.secondaryValue, 'The lesson did not hold');
  assert.match(backfired.phases[2].line, /backfires/i);
  assert.match(backfired.phases[2].line, /does not kneel/);
  assert.ok(backfired.ledger.some((row) => row.label === 'DISCIPLINE' && row.value === 'BACKFIRED'));
  assert.equal(backfired.ledger.find((row) => row.label === 'LUCK CHECK')?.value, '15 / 100');

  const held = domusCeremonyCopy({ ...SCENES.discipline, outcome: 'held', roll: 0.4512807675637305 });
  assert.equal(held.title, 'The Lesson');
  assert.equal(held.secondaryValue, 'Every ear is listening');
  assert.match(held.phases[2].line, /kneels/);
  assert.ok(held.ledger.some((row) => row.label === 'DISCIPLINE' && row.value === 'HELD'));
  assert.equal(held.ledger.find((row) => row.label === 'LUCK CHECK')?.value, '46 / 100');
}],
  ['domus outcome builders derive caught/hidden and backfired/held from real engine messages and announce', () => {
  const g = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.prototype.hasOwnProperty.call(g, 'window');
  const previousWindow = g.window;
  try {
    g.window = globalThis;
    const seen: DomusCeremonyScene[] = [];
    const off = subscribeDomusCeremony((scene) => seen.push(scene));
    announceDomusCeremony(
      ceremonyForAdultery({
        actorName: 'Valerius Corvus',
        targetName: 'Aelia the Bound',
        targetRole: 'a slave of the house',
        message: 'Your adultery has been discovered.',
        roll: 0.41443988191895187,
      }),
    );
    announceDomusCeremony(
      ceremonyForAdultery({
        actorName: 'Valerius Corvus',
        targetName: 'Aelia the Bound',
        targetRole: 'a slave of the house',
        message: 'A secret offspring is born: Bastard of Aelia.',
        roll: 0.9881794720422477,
      }),
    );
    announceDomusCeremony(
      ceremonyForDiscipline({
        actorName: 'Valerius Corvus',
        targetName: 'Livia Corvus',
        targetRole: 'the spouse',
        detail: 'the rod',
        message: 'Your discipline backfired — Livia Corvus is now content.',
        roll: 0.14458474493585527,
      }),
    );
    announceDomusCeremony(
      ceremonyForDiscipline({
        actorName: 'Valerius Corvus',
        targetName: 'Livia Corvus',
        targetRole: 'the spouse',
        detail: 'the rod',
        message: "The household is brought to heel — Livia Corvus's grievance eases.",
        roll: 0.4512807675637305,
      }),
    );
    assert.deepEqual(
      seen.map((scene) => scene.outcome),
      ['caught', 'hidden', 'backfired', 'held'],
    );
    assert.equal(domusCeremonyCopy(seen[0]).phases[2].line.includes('No one saw'), false);
    assert.equal(domusCeremonyCopy(seen[1]).phases[2].line.includes('No one saw'), true);
    assert.match(domusCeremonyCopy(seen[2]).phases[2].line, /backfires/i);
    assert.match(domusCeremonyCopy(seen[3]).phases[2].line, /kneels/);
    off();
  } finally {
    clearDomusCeremonyListeners();
    if (hadWindow) g.window = previousWindow;
    else delete g.window;
  }
}],
  ['domus ceremony copy — a weighted roll carries its threshold in one LUCK CHECK row', () => {
  const caught = domusCeremonyCopy({
    ...SCENES.adultery,
    outcome: 'caught',
    roll: 0.41443988191895187,
    threshold: 0.5,
    chance: 0.5,
    ethicsDelta: 0,
    tyrannyDelta: 0,
  });
  assert.equal(caught.ledger.find((r) => r.label === 'LUCK CHECK')?.value, '42 / 100 · 50 TO CATCH · CAUGHT');
  assert.equal(caught.ledger.some((r) => r.label === 'THE HOUSE'), false, 'the outcome lives in the LUCK CHECK row');
  assert.equal(caught.ledger.some((r) => r.label === 'ETHICS'), false, 'a zero ETHICS row is not printed');
  assert.equal(caught.ledger.some((r) => r.label === 'TYRANNY'), false, 'a zero TYRANNY row is not printed');

  const hidden = domusCeremonyCopy({
    ...SCENES.adultery,
    outcome: 'hidden',
    roll: 0.9881794720422477,
    threshold: 0.5,
  });
  assert.equal(hidden.ledger.find((r) => r.label === 'LUCK CHECK')?.value, '99 / 100 · 50 TO CATCH · UNSEEN');

  const backfired = domusCeremonyCopy({
    ...SCENES.discipline,
    outcome: 'backfired',
    roll: 0.14458474493585527,
    threshold: 0.2,
    chance: 0.1,
  });
  assert.equal(backfired.ledger.find((r) => r.label === 'LUCK CHECK')?.value, '15 / 100 · 20 TO BACKFIRE · BACKFIRED');
  assert.equal(backfired.ledger.some((r) => r.label === 'DISCIPLINE'), false);

  const held = domusCeremonyCopy({
    ...SCENES.discipline,
    outcome: 'held',
    roll: 0.4512807675637305,
    threshold: 0.5,
    chance: 0.5,
  });
  assert.equal(held.ledger.find((r) => r.label === 'LUCK CHECK')?.value, '46 / 100 · 50 TO BACKFIRE · HELD');
}],
  ['domus ceremony builders take explicit outcome and threshold, and never invent a held lesson', () => {
  const caught = ceremonyForAdultery({
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    targetRole: 'a slave of the house',
    message: 'The prose is irrelevant now.',
    outcome: 'caught',
    threshold: 0.5,
    chance: 0.4,
    roll: 0.41443988191895187,
  });
  assert.equal(caught.outcome, 'caught');
  assert.equal(caught.threshold, 0.5);
  const hidden = ceremonyForAdultery({
    actorName: 'Valerius Corvus',
    targetName: 'Aelia the Bound',
    targetRole: 'a slave of the house',
    message: 'Your adultery has been discovered.',
    outcome: 'hidden',
    threshold: 0.5,
    roll: 0.9881794720422477,
  });
  assert.equal(hidden.outcome, 'hidden', 'an explicit outcome overrides the old English prose heuristic');

  const backfired = ceremonyForDiscipline({
    actorName: 'Valerius Corvus',
    targetName: 'Livia Corvus',
    targetRole: 'the spouse',
    detail: 'the rod',
    message: 'The household is brought to heel.',
    outcome: 'backfired',
    threshold: 0.5,
    chance: 0.4,
    roll: 0.4512807675637305,
  });
  assert.equal(backfired.outcome, 'backfired');
  const held = ceremonyForDiscipline({
    actorName: 'Valerius Corvus',
    targetName: 'Livia Corvus',
    targetRole: 'the spouse',
    detail: 'the rod',
    message: 'Your discipline backfired.',
    outcome: 'held',
    threshold: 0.2,
    roll: 0.4512807675637305,
  });
  assert.equal(held.outcome, 'held');

  const noRoll = ceremonyForDiscipline({
    actorName: 'Valerius Corvus',
    targetName: 'Livia Corvus',
    targetRole: 'the spouse',
    detail: 'the rod',
    message: 'The household is brought to heel.',
  });
  assert.equal(noRoll.outcome, undefined, 'no roll, no held lesson');
  assert.equal(domusCeremonyCopy(noRoll).ledger.some((r) => r.value === 'HELD'), false);
}],
  ['domus ceremony copy — a spouse strike prints the applied rows and never HELD', () => {
  const campaign = withHousehold();
  const res = brawlHouseholdMember(campaign, 'spouse');
  const affinityOf = (state: CampaignState) =>
    state.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId)?.relationship.affinity ?? 0;
  const deed = res.state.deeds.at(-1)!;
  const scene = ceremonyForStrike({
    actorName: campaign.profile.name,
    targetName: campaign.dynasty.spouseName!,
    targetRole: 'the spouse',
    detail: 'the open hand',
    deed: deed.label,
    brand: deed.epithet,
    ethicsDelta: res.state.ethicalScore - campaign.ethicalScore,
    effects: [
      { label: 'GRIEVANCE', value: `+${(res.state.spouseState?.grievance ?? 0) - (campaign.spouseState?.grievance ?? 0)}` },
      { label: 'AFFINITY', value: `−${Math.abs(affinityOf(res.state) - affinityOf(campaign))}` },
    ],
  });
  const copy = domusCeremonyCopy(scene);
  assert.deepEqual(
    copy.ledger.filter((r) => ['ETHICS', 'GRIEVANCE', 'AFFINITY'].includes(r.label)).map((r) => `${r.label}:${r.value}`),
    ['ETHICS:-10', 'GRIEVANCE:+14', 'AFFINITY:−16']
  );
  assert.equal(copy.ledger.some((r) => r.label === 'LUCK CHECK'), false, 'a strike has no roll');
  assert.doesNotMatch(JSON.stringify(copy), /HELD/);
  assert.equal(copy.ledger.some((r) => r.label === 'THE DEED'), true);
  assert.equal(copy.ledger.some((r) => r.label === 'THE BRAND'), true);
}],
  ['domus ceremony copy — a slave order prints WORK RATE and HEALTH from the real engine result', () => {
  const campaign = withHousehold();
  const slave = campaign.slaves[0];
  const after = disciplineSlave(campaign, slave.id, 'work_harder');
  const scene = ceremonyForSlaveOrder({
    actorName: campaign.profile.name,
    before: campaign,
    after,
    slaveId: slave.id,
    mode: 'work_harder',
  });
  assert.ok(scene);
  const copy = domusCeremonyCopy(scene!);
  assert.deepEqual(
    copy.ledger.filter((r) => ['WORK RATE', 'HEALTH'].includes(r.label)).map((r) => `${r.label}:${r.value}`),
    ['WORK RATE:+20', 'HEALTH:−4']
  );
  assert.equal(copy.ledger.some((r) => r.label === 'LUCK CHECK'), false);
  assert.doesNotMatch(JSON.stringify(copy), /HELD/);
  assert.ok(copy.ledger.some((r) => r.label === 'THE ORDER' && r.value === 'CARRIED OUT'));
}],
  ['domus ceremony copy — office carries title, oath and cost', () => {
  const c = domusCeremonyCopy(SCENES.office);
  assert.equal(c.title, 'Legifer');
  assert.equal(c.primaryValue, 'Legifer');
  assert.equal(c.secondaryValue, 'Valerius Corvus');
  assert.equal(c.subtitle, 'Legifer Concilii Legalis');
  assert.match(c.phases[2].line, /Valerius Corvus rises as Legifer/);
  assert.deepEqual(c.ledger.map((row) => row.label), ['APPLICATION FEE', 'ETHICS', 'TYRANNY']);
  assert.equal(c.ledger[0].value, '−110 DA');
  assert.equal(c.ledger[1].value, '+2');
  assert.equal(c.ledger[2].value, '+1');
}],
  ['domus ceremony copy — dose, adultery and discipline name their target and instrument', () => {
  const dose = domusCeremonyCopy(SCENES.dose);
  assert.equal(dose.primaryValue, 'Soma');
  assert.equal(dose.secondaryValue, 'Aelia the Bound');
  assert.match(dose.subtitle, /Aelia the Bound · a slave of the house/);
  assert.match(dose.phases[2].line, /Aelia the Bound drinks/);

  const affair = domusCeremonyCopy(SCENES.adultery);
  assert.equal(affair.title, 'A Secret Affair');
  assert.match(affair.subtitle, /Valerius Corvus and Aelia the Bound/);
  assert.match(affair.phases[2].line, /Aelia the Bound slips out/);

  const discipline = domusCeremonyCopy(SCENES.discipline);
  assert.equal(discipline.primaryValue, 'the lash — harder labour');
  assert.equal(discipline.secondaryValue, 'Every ear is listening');
  assert.match(discipline.phases[0].line, /Aelia the Bound is called to the atrium/);
  assert.match(discipline.phases[2].line, /Aelia the Bound kneels/);
}],
  ['domus ceremony copy — default wording never leaves a blank', () => {
  const c = domusCeremonyCopy({ kind: 'office', actorName: '' });
  assert.equal(c.primaryValue, 'A Doctrinal Office');
  assert.equal(c.secondaryValue, 'The sovereign');
  assert.deepEqual(c.ledger, [{ label: 'THE SEAL', value: 'CURSUS HONORUM' }]);

  for (const kind of ['dose', 'adultery', 'discipline'] as const) {
    const copy = domusCeremonyCopy({ kind, actorName: '' });
    assert.equal(copy.title.length > 0, true);
    assert.equal(copy.subtitle.length > 0, true);
    assert.ok(copy.phases.every((p) => p.line.trim().length > 0));
    assert.ok(copy.ledger.every((row) => row.label.trim().length > 0 && row.value.trim().length > 0));
  }
}],
  ['domus ceremony copy — a real brawl strike names the deed ledger and never claims a held lesson', () => {
  const campaign = withHousehold();
  for (const target of ['spouse', 'heir', 'slave'] as const) {
    const res = brawlHouseholdMember(campaign, target);
    assert.equal(res.ok, true, `brawl ${target} should land`);
    assert.ok(res.state.deeds.length > (campaign.deeds?.length ?? 0), `brawl ${target} records a deed`);
    const deed = res.state.deeds[res.state.deeds.length - 1];
    const targetName =
      target === 'spouse'
        ? campaign.dynasty.spouseName
        : target === 'heir'
          ? campaign.dynasty.heirs[0]?.name
          : campaign.slaves[0]?.name;
    assert.ok(targetName, `fixture has a ${target}`);
    const scene = ceremonyForStrike({
      actorName: campaign.profile.name,
      targetName,
      targetRole: target === 'spouse' ? 'the spouse' : target === 'heir' ? 'the heir' : 'a slave of the house',
      detail: target === 'spouse' ? 'the open hand' : target === 'heir' ? 'the rod' : 'the lash',
      deed: deed.label,
      brand: deed.epithet,
      ethicsDelta: res.state.ethicalScore - campaign.ethicalScore,
    });
    assert.equal(scene.outcome, 'struck');
    const copy = domusCeremonyCopy(scene);
    const text = JSON.stringify(copy);
    assert.doesNotMatch(text, /kneels/i, `brawl ${target} must not claim anyone kneels`);
    assert.doesNotMatch(text, /HELD/, `brawl ${target} must not reuse the held lesson`);
    assert.doesNotMatch(text, /Every ear is listening/i, `brawl ${target} must not reuse the held copy`);
    assert.equal(copy.title, 'The Blow Is Struck');
    assert.ok(
      copy.ledger.some((row) => row.label === 'THE DEED' && row.value === deed.label.toUpperCase()),
      `the ledger names the recorded deed for ${target}`,
    );
    assert.ok(
      copy.ledger.some((row) => row.label === 'THE BRAND' && row.value === deed.epithet.toUpperCase()),
      `the ledger names the brand for ${target}`,
    );
  }
  // The three brawls carry different real deeds: spouse_beater vs harsh_punishment.
  const spouseDeed = brawlHouseholdMember(campaign, 'spouse').state.deeds.at(-1)!;
  const heirDeed = brawlHouseholdMember(campaign, 'heir').state.deeds.at(-1)!;
  assert.equal(spouseDeed.label, 'Beat your spouse');
  assert.equal(spouseDeed.epithet, 'Spouse-Beater');
  assert.equal(heirDeed.label, 'Punished beyond the sentence');
  assert.equal(heirDeed.epithet, 'Executioner');
}],
  ['domus ceremony copy — the real disciplineSpouse messages still map to backfired / held', () => {
  const base = withHousehold();
  let backfire: { message: string; roll?: number } | null = null;
  let held: { message: string; roll?: number } | null = null;
  for (let grievance = 0; grievance <= 100 && (!backfire || !held); grievance += 10) {
    for (let cycle = 1; cycle <= 40 && (!backfire || !held); cycle++) {
      const res = disciplineSpouse({ ...base, cycle, spouseState: { ...base.spouseState!, grievance } });
      if (!res.ok) continue;
      if (/backfired/.test(res.message) && !backfire) backfire = { message: res.message, roll: res.roll };
      if (!/backfired/.test(res.message) && !held) held = { message: res.message, roll: res.roll };
    }
  }
  assert.ok(backfire && held, 'the real spouse discipline roll produces both outcomes');
  const backfired = domusCeremonyCopy(
    ceremonyForDiscipline({
      actorName: 'Luca Vex',
      targetName: 'Livia Vex',
      targetRole: 'the spouse',
      detail: 'the rod',
      message: backfire.message,
      roll: backfire.roll,
    }),
  );
  assert.equal(backfired.title, 'The Lesson Backfires');
  assert.ok(backfired.ledger.some((row) => row.label === 'DISCIPLINE' && row.value === 'BACKFIRED'));
  const landed = domusCeremonyCopy(
    ceremonyForDiscipline({
      actorName: 'Luca Vex',
      targetName: 'Livia Vex',
      targetRole: 'the spouse',
      detail: 'the rod',
      message: held.message,
      roll: held.roll,
    }),
  );
  assert.equal(landed.title, 'The Lesson');
  assert.ok(landed.ledger.some((row) => row.label === 'DISCIPLINE' && row.value === 'HELD'));
}],
  ['domus ceremony copy — a slave order that changes nothing never announces a held lesson', () => {
  const campaign = withHousehold();
  const slave = campaign.slaves[0];
  const maxed: CampaignState = { ...campaign, slaves: [{ ...slave, workRate: 100 }] };
  const afterMaxed = disciplineSlave(maxed, slave.id, 'work_harder');
  assert.equal(afterMaxed.slaves[0], maxed.slaves[0], 'a maxed work rate is an engine no-op');
  assert.equal(
    ceremonyForSlaveOrder({
      actorName: campaign.profile.name, before: maxed, after: afterMaxed, slaveId: slave.id, mode: 'work_harder',
    }),
    null,
    'a no-op order announces nothing',
  );

  const reduced: CampaignState = { ...campaign, slaves: [{ ...slave, rations: 'reduced' }] };
  const afterReduced = disciplineSlave(reduced, slave.id, 'eat_less');
  assert.equal(afterReduced.slaves[0], reduced.slaves[0], 'already-reduced rations are an engine no-op');
  assert.equal(
    ceremonyForSlaveOrder({
      actorName: campaign.profile.name, before: reduced, after: afterReduced, slaveId: slave.id, mode: 'eat_less',
    }),
    null,
  );

  // Positive care modes are never punishment scenes, even when stats change.
  const lighter = disciplineSlave(campaign, slave.id, 'work_less');
  assert.notEqual(lighter.slaves[0], campaign.slaves[0]);
  assert.equal(
    ceremonyForSlaveOrder({
      actorName: campaign.profile.name, before: campaign, after: lighter, slaveId: slave.id, mode: 'work_less',
    }),
    null,
  );

  // Only a real, effective order announces: the copy says ordered, never held.
  const after = disciplineSlave(campaign, slave.id, 'work_harder');
  assert.ok(after.slaves[0].workRate > slave.workRate);
  const scene = ceremonyForSlaveOrder({
    actorName: campaign.profile.name, before: campaign, after, slaveId: slave.id, mode: 'work_harder',
  });
  assert.ok(scene);
  assert.equal(scene!.outcome, 'ordered');
  const copy = domusCeremonyCopy(scene!);
  const text = JSON.stringify(copy);
  assert.doesNotMatch(text, /kneels/i);
  assert.doesNotMatch(text, /HELD/);
  assert.doesNotMatch(text, /Every ear is listening/i);
  assert.equal(copy.title, 'The Order Is Carried Out');
  assert.ok(copy.ledger.some((row) => row.label === 'THE ORDER' && row.value === 'CARRIED OUT'));

  const reducedNow = ceremonyForSlaveOrder({
    actorName: campaign.profile.name,
    before: campaign,
    after: disciplineSlave(campaign, slave.id, 'eat_less'),
    slaveId: slave.id,
    mode: 'eat_less',
  });
  assert.ok(reducedNow, 'a real ration cut still announces');
  assert.equal(reducedNow!.outcome, 'ordered');
}],
  ['domus ceremony announcer is a safe no-op without a window and supports subscribers', () => {
  const g = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.prototype.hasOwnProperty.call(g, 'window');
  const previousWindow = g.window;
  try {
    delete g.window;
    // Headless (server/unit tests): no DOM, no throw.
    assert.doesNotThrow(() => announceDomusCeremony(SCENES.office));

    g.window = globalThis;
    const seen: string[] = [];
    const offA = subscribeDomusCeremony((scene) => seen.push(`A:${scene.kind}`));
    const offB = subscribeDomusCeremony((scene) => seen.push(`B:${scene.kind}`));
    announceDomusCeremony(SCENES.dose);
    assert.deepEqual(seen, ['A:dose', 'B:dose']);
    offA();
    announceDomusCeremony(SCENES.adultery);
    assert.deepEqual(seen, ['A:dose', 'B:dose', 'B:adultery']);
    // A listener that unsubscribes itself mid-dispatch must not break the rest.
    let selfOff: (() => void) | null = null;
    selfOff = subscribeDomusCeremony(() => {
      seen.push('C:once');
      selfOff?.();
    });
    announceDomusCeremony(SCENES.discipline);
    announceDomusCeremony(SCENES.office);
    assert.equal(seen.filter((entry) => entry === 'C:once').length, 1);
    offB();
    clearDomusCeremonyListeners();
    announceDomusCeremony(SCENES.office);
    assert.equal(seen.filter((entry) => entry === 'A:office').length, 0);
  } finally {
    clearDomusCeremonyListeners();
    if (hadWindow) g.window = previousWindow;
    else delete g.window;
  }
}],
];

















test('domusCeremony.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'domusCeremony.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
