// @consolidated-by scripts/consolidate-tests.mjs
// Wave 118 — the earned rite. These cases pin the red-team holes shut: a rite
// without a live proof is refused (no fallback to the heir), all four rites
// seal on real targets, a landed strike seals only the next unsealed rite
// before the victim is spent, a seizure seals Zersetzung/torture through the
// victim it breaks, the cells join the fair-game pool, and the save keeps
// the strike method, the gang cap and the splice subject kind.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { hashString } from './beastLabEngine';
import { hashUnit } from './madchenKeeper';
import {
  addJungenDarkness,
  checkJungenShadowSeizure,
  enrollInJungen,
  heirJungenDarkness,
  isGraduatedJunge,
  JUNGEN_DARKNESS_RISE,
  JUNGEN_GUARD_TARGET_ID,
  JUNGEN_RITE_ORDER,
  JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY,
  JUNGEN_SHADOW_SEIZURE_DROP_MAX,
  JUNGEN_SHADOW_SEIZURE_DROP_MIN,
  jungenRiteTargets,
  jungenSpliceDonors,
  performJungenRite,
  sealedJungenRites,
  stepJungenTraining,
} from './jungenEngine';
import type { JungenRiteProof } from './jungenEngine';
import { computeBondStatus } from './lifeSimEngine';
import { JUNGE_STRIKE_METHOD_TABLE, jungeStrike, jungeTargetList } from './jungeTargetOps';
import { ZERSETZUNG_DARKNESS_REWARD, ZERSETZUNG_ROUND_TABLE, isWalkingGhost } from './zersetzungResolver';
import type { JungeStrikeMethod, JungeStrikeTarget } from './jungeTargetOps';
import { normalizeCampaign, normalizeJungenRecord } from './saveSystem';
import type { CampaignState, DynastyHeir, JungenMindRiteKind, Prisoner, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const HEIR_ID = 'heir_j';
const CYCLE = 7;

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: HEIR_ID,
  name: 'Octavius Vex',
  gender: 'male',
  // intellect + cunning = 16, exactly at the Jungen gate.
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const prisonerRow = (id: string, infoValue = 40): Prisoner => ({
  id,
  name: 'Prisoner ' + id,
  originNationId: 'lagoon',
  originNationName: 'Lagoon',
  source: 'raid',
  capturedCycle: 1,
  infoValue,
  broken: false,
});

const slaveRow = (id: string, workRate = 40): Slave => ({
  id,
  name: 'Slave ' + id,
  gender: 'male',
  origin: 'Market Auction',
  capturedCycle: 1,
  stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
  working: true,
  health: 80,
  workRate,
  rations: 'full',
});

/**
 * An enrolled Junge, a full purse, a pool of named citizens (clones of the
 * first real one), a prisoner, a spare slave and ten more of each so a landed
 * strike can be found for every method and kind.
 */
function house(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const donor = base.autonomousAgents[0];
  assert.ok(donor, 'the initial polity carries a citizen to clone');
  const extras = Array.from({ length: 24 }, (_, i) => ({ ...donor, id: `agent_x${i}`, name: `Citizen X${i}` }));
  const prisoners: Prisoner[] = [prisonerRow('prisoner_w'), ...Array.from({ length: 10 }, (_, i) => prisonerRow(`prisoner_t${i}`))];
  const slaves: Slave[] = [
    slaveRow('slave_w'),
    slaveRow('slave_spare'),
    ...Array.from({ length: 10 }, (_, i) => slaveRow(`slave_t${i}`)),
  ];
  const s: CampaignState = {
    ...base,
    cycle: CYCLE,
    dinarii: 1000,
    autonomousAgents: [...base.autonomousAgents, ...extras],
    prisoners,
    slaves,
    dynasty: { ...base.dynasty, heirs: [heir()] },
  };
  const enrolled = enrollInJungen(s, HEIR_ID);
  assert.equal(enrolled.ok, true, enrolled.message);
  return enrolled.state;
}

/** Real proofs for all four rites against the live rolls of `house()`. */
function proofsFor(state: CampaignState): Record<JungenMindRiteKind, JungenRiteProof> {
  const citizen = state.autonomousAgents[0];
  assert.ok(citizen, 'a citizen is on the rolls');
  return {
    zersetzung: { targetId: citizen.id, targetName: citizen.name },
    torture: { victimId: citizen.id, targetName: citizen.name },
    interrogation: { prisonerId: 'prisoner_w', infoYield: 10 },
    splicing: { beastId: 'wolf', subjectId: 'slave_w', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
  };
}

/** Junge · Elite through the real gate: four sealed rites, then four drills. */
function elite(): CampaignState {
  let s = house();
  const proofs = proofsFor(s);
  for (const kind of JUNGEN_RITE_ORDER) {
    const r = performJungenRite(s, HEIR_ID, kind, proofs[kind]);
    assert.equal(r.ok, true, r.message);
    s = r.state;
  }
  for (let i = 0; i < 4; i += 1) s = stepJungenTraining(s);
  assert.equal(isGraduatedJunge(s.dynasty.heirs.find((h) => h.id === HEIR_ID)), true, 'the fixture reaches Junge · Elite');
  return s;
}

/** A Wave 116 graduate: four drills, graduated flag, no rites sealed yet. */
function legacyGraduate(): CampaignState {
  const s = house();
  return {
    ...s,
    dynasty: {
      ...s.dynasty,
      heirs: s.dynasty.heirs.map((h) =>
        h.id === HEIR_ID ? { ...h, jungen: { ...h.jungen!, trainingCycles: 4, graduated: true } } : h
      ),
    },
  };
}

/** The deterministic darkness the shadow takes from Octavius at CYCLE. */
const SEIZURE_DROP =
  JUNGEN_SHADOW_SEIZURE_DROP_MIN +
  (hashString(`${HEIR_ID}|${CYCLE}|jungen_shadow_seizure`) %
    (JUNGEN_SHADOW_SEIZURE_DROP_MAX - JUNGEN_SHADOW_SEIZURE_DROP_MIN + 1));

function landedCitizen(
  campaign: CampaignState,
  method: JungeStrikeMethod,
  wantSuccess: boolean,
  exclude: string[] = []
): JungeStrikeTarget {
  // Wave 119 — Zersetzung is rolled by resolveZersetzung, not the old method-table seed.
  const chance =
    method === 'zersetzung' ? ZERSETZUNG_ROUND_TABLE.simple_sabotage.chance : JUNGE_STRIKE_METHOD_TABLE.torture.chance;
  for (const t of jungeTargetList(campaign, HEIR_ID)) {
    if (t.kind !== 'citizen' || exclude.includes(t.id)) continue;
    const unit =
      method === 'zersetzung'
        ? hashUnit(`${campaign.cycle}|${HEIR_ID}|${t.id}|zersetzung|simple_sabotage|0`)
        : hashUnit(`${campaign.cycle}|${HEIR_ID}|${t.id}|${method}|junge_strike`);
    if ((unit < chance) === wantSuccess) return { ...t, kind: 'citizen' };
  }
  throw new Error(`no ${wantSuccess ? 'landed' : 'slipped'} ${method} citizen in the fixture`);
}

function landedOfKind(campaign: CampaignState, method: JungeStrikeMethod, kind: 'prisoner' | 'slave') {
  const chance = JUNGE_STRIKE_METHOD_TABLE[method].chance;
  for (const t of jungeTargetList(campaign, HEIR_ID)) {
    if (t.kind !== kind) continue;
    const unit = hashUnit(`${campaign.cycle}|${HEIR_ID}|${t.id}|${method}|junge_strike`);
    if (unit < chance) return t;
  }
  throw new Error(`no landed ${method} ${kind} in the fixture`);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 118 — a rite without live proof is refused; nothing falls back to the heir', () => {
  let s = house();
  const citizen = s.autonomousAgents[0];
  assert.ok(citizen);
  const refused = (kind: JungenMindRiteKind, proof: JungenRiteProof, pattern: RegExp) => {
    const r = performJungenRite(s, HEIR_ID, kind, proof);
    assert.equal(r.ok, false, `${kind} must refuse on this proof`);
    assert.match(r.message, pattern);
    assert.equal(r.state, s, `${kind} refusal returns the campaign by reference`);
    assert.equal(sealedJungenRites(s.dynasty.heirs[0]).includes(kind), false, `${kind} stays unsealed`);
  };
  const purse = s.dinarii;
  refused('zersetzung', {}, /needs a real target/);
  refused('zersetzung', { targetId: HEIR_ID }, /cannot work a rite upon himself/);
  refused('zersetzung', { targetId: 'ghost' }, /needs a real target/);
  let r = performJungenRite(s, HEIR_ID, 'zersetzung', { targetId: citizen.id, targetName: citizen.name });
  assert.equal(r.ok, true, r.message);
  s = r.state;
  assert.equal(s.dynasty.heirs[0].jungen?.mindRites?.zersetzung?.targetId, citizen.id);
  refused('torture', {}, /needs a real victim/);
  refused('torture', { victimId: 'ghost' }, /needs a real victim/);
  refused('torture', { victimId: HEIR_ID }, /cannot work a rite upon himself/);
  r = performJungenRite(s, HEIR_ID, 'torture', { victimId: citizen.id });
  assert.equal(r.ok, true, r.message);
  s = r.state;
  assert.equal(s.dynasty.heirs[0].jungen?.mindRites?.torture?.victimId, citizen.id);
  assert.equal(s.dynasty.heirs[0].jungen?.mindRites?.torture?.techniqueId, 'graded_act');
  refused('interrogation', {}, /needs a real prisoner/);
  refused('interrogation', { prisonerId: 'ghost', infoYield: 10 }, /needs a real prisoner/);
  refused('interrogation', { prisonerId: 'prisoner_w', infoYield: 0 }, /yielded nothing/);
  r = performJungenRite(s, HEIR_ID, 'interrogation', { prisonerId: 'prisoner_w', infoYield: 10 });
  assert.equal(r.ok, true, r.message);
  s = r.state;
  assert.equal(s.dynasty.heirs[0].jungen?.mindRites?.interrogation?.prisonerId, 'prisoner_w');
  refused('splicing', {}, /needs a beast donor/);
  refused('splicing', { beastId: 'wolf', subjectId: HEIR_ID, mutagenId: 'mutagen_mild' }, /cannot work a rite upon himself/);
  refused('splicing', { beastId: 'wolf', mutagenId: 'mutagen_mild' }, /needs a human subject/);
  refused('splicing', { beastId: 'wolf', subjectId: 'slave_w', subjectKind: 'slave' }, /needs a mutagen dose/);
  refused(
    'splicing',
    { beastId: 'wolf', subjectId: 'ghost', subjectKind: 'slave', mutagenId: 'mutagen_mild' },
    /Slave not found/
  );
  // No refused proof spent a coin or a slave.
  assert.equal(s.dinarii, purse);
  assert.deepEqual(sealedJungenRites(s.dynasty.heirs[0]), ['zersetzung', 'torture', 'interrogation']);
  assert.equal(s.slaves.some((x) => x.id === 'slave_w'), true, 'the refused splices never touched the slave');
  // The old blanket 'already Junge · Elite' refusal is gone: a legacy graduate seals by proof.
  const g = legacyGraduate();
  const gProof = proofsFor(g);
  const manual = performJungenRite(g, HEIR_ID, 'zersetzung', gProof.zersetzung);
  assert.equal(manual.ok, true, manual.message);
  assert.deepEqual(sealedJungenRites(manual.state.dynasty.heirs[0]), ['zersetzung']);
}],
  ['Wave 118 — the four rites seal on live proof and the splice is a real Officina hybrid', () => {
  const s0 = house();
  const proofs = proofsFor(s0);
  assert.equal(sealedJungenRites(s0.dynasty.heirs[0]).length, 0);
  assert.equal(heirJungenDarkness(s0.dynasty.heirs[0]), 0);
  let s = s0;
  for (const kind of JUNGEN_RITE_ORDER) {
    const r = performJungenRite(s, HEIR_ID, kind, proofs[kind]);
    assert.equal(r.ok, true, r.message);
    s = r.state;
    assert.deepEqual(sealedJungenRites(s.dynasty.heirs[0]), JUNGEN_RITE_ORDER.slice(0, JUNGEN_RITE_ORDER.indexOf(kind) + 1));
  }
  // 18 + 12 + 15 + 20, no Chemist dose in this fixture.
  assert.equal(heirJungenDarkness(s.dynasty.heirs[0]), 65);
  const mr = s.dynasty.heirs[0].jungen?.mindRites;
  assert.equal(mr?.zersetzung?.targetId, citizenOf(proofs));
  assert.equal(mr?.torture?.victimId, citizenOf(proofs));
  assert.equal(mr?.torture?.techniqueId, 'graded_act');
  assert.equal(mr?.interrogation?.prisonerId, 'prisoner_w');
  assert.equal(mr?.interrogation?.infoYield, 10);
  assert.equal(mr?.splicing?.beastId, 'wolf');
  assert.equal(mr?.splicing?.subjectId, 'slave_w');
  assert.equal(mr?.splicing?.mutagenId, 'mutagen_mild');
  assert.equal(mr?.splicing?.subjectKind, 'slave');
  // The splice is seat-04's Officina hybrid, not a ledger line.
  assert.equal(s.slaves.some((x) => x.id === 'slave_w'), false, 'the splice subject is consumed');
  assert.equal(s.slaves.some((x) => x.id === 'slave_spare'), true);
  const hybrid = s.pets.find((p) => p.id.startsWith('beast_hybrid_'));
  assert.ok(hybrid, 'the hybrid is in the menagerie');
  assert.equal(hybrid.name, 'Slave slave_w');
  assert.match(hybrid.species, /Officina Generis Hybrid \(wolf\)/);
  assert.equal(hybrid.tamed, true);
  assert.equal(s.dinarii, s0.dinarii - 40, 'mutagen_mild on a tier-1 wolf donor');
  // Every rite wrote an operation with a real target and its rise.
  const ops = s.dynasty.heirs[0].jungen?.operations ?? [];
  assert.deepEqual(ops.map((o) => o.kind), [...JUNGEN_RITE_ORDER]);
  for (const o of ops) {
    assert.ok(o.targetId.length > 0 && o.targetId !== HEIR_ID, `rite ${o.kind} names a real target`);
    assert.equal(o.darknessDelta, JUNGEN_DARKNESS_RISE[o.kind as JungenMindRiteKind]);
  }
  assert.equal(sealedJungenRites(s0.dynasty.heirs[0]).length, 0, 'input not mutated');
}],
  ['Wave 118 — a landed strike seals only the next unsealed rite, before the victim is spent', () => {
  // A slipped strike changes nothing about the rites.
  let s = legacyGraduate();
  const slipped = landedCitizen(s, 'zersetzung', false);
  const miss = jungeStrike(s, HEIR_ID, slipped.id, 'zersetzung');
  assert.equal(miss.ok, true, miss.message);
  assert.equal(miss.outcome?.success, false);
  assert.deepEqual(sealedJungenRites(miss.state.dynasty.heirs[0]), []);
  assert.equal(heirJungenDarkness(miss.state.dynasty.heirs[0]), 0);
  const spent = [slipped.id];
  s = miss.state;
  // A landed Zersetzung seals Zersetzung: strike darkness + the rite's rise.
  const zVictim = landedCitizen(s, 'zersetzung', true, spent);
  const z = jungeStrike(s, HEIR_ID, zVictim.id, 'zersetzung');
  assert.equal(z.outcome?.success, true);
  assert.deepEqual(sealedJungenRites(z.state.dynasty.heirs[0]), ['zersetzung']);
  assert.equal(z.state.dynasty.heirs[0].jungen?.mindRites?.zersetzung?.targetId, zVictim.id);
  assert.equal(z.outcome?.darknessDelta, ZERSETZUNG_DARKNESS_REWARD + JUNGEN_DARKNESS_RISE.zersetzung);
  spent.push(zVictim.id);
  s = z.state;
  // Out of order: the next unsealed rite is torture, so a landed Zersetzung seals nothing.
  const oooVictim = landedCitizen(s, 'zersetzung', true, spent);
  const outOfOrder = jungeStrike(s, HEIR_ID, oooVictim.id, 'zersetzung');
  assert.equal(outOfOrder.outcome?.success, true);
  assert.deepEqual(sealedJungenRites(outOfOrder.state.dynasty.heirs[0]), ['zersetzung']);
  assert.equal(outOfOrder.outcome?.darknessDelta, ZERSETZUNG_DARKNESS_REWARD);
  spent.push(oooVictim.id);
  s = outOfOrder.state;
  // A landed torture seals torture through the victim it is about to kill.
  const tVictim = landedCitizen(s, 'torture', true, spent);
  const t = jungeStrike(s, HEIR_ID, tVictim.id, 'torture');
  assert.equal(t.outcome?.success, true);
  assert.deepEqual(sealedJungenRites(t.state.dynasty.heirs[0]), ['zersetzung', 'torture']);
  assert.equal(t.state.dynasty.heirs[0].jungen?.mindRites?.torture?.victimId, tVictim.id);
  assert.equal(t.outcome?.removed, true, 'torture still kills');
  assert.equal(t.state.autonomousAgents.some((a) => a.id === tVictim.id), false, 'the victim is gone');
  assert.equal(t.outcome?.darknessDelta, JUNGE_STRIKE_METHOD_TABLE.torture.darkness + JUNGEN_DARKNESS_RISE.torture);
  spent.push(tVictim.id);
  s = t.state;
  // Now the next unsealed rite is interrogation: a landed torture seals nothing more.
  const lateVictim = landedCitizen(s, 'torture', true, spent);
  const late = jungeStrike(s, HEIR_ID, lateVictim.id, 'torture');
  assert.equal(late.outcome?.success, true);
  assert.deepEqual(sealedJungenRites(late.state.dynasty.heirs[0]), ['zersetzung', 'torture']);
  assert.equal(late.outcome?.darknessDelta, JUNGE_STRIKE_METHOD_TABLE.torture.darkness);
  assert.equal(late.outcome?.removed, true);
  // With all four sealed a landed strike stops sealing for good.
  const e = elite();
  const done = landedCitizen(e, 'zersetzung', true);
  const after = jungeStrike(e, HEIR_ID, done.id, 'zersetzung');
  assert.equal(after.outcome?.success, true);
  assert.equal(sealedJungenRites(after.state.dynasty.heirs[0]).length, 4);
  assert.equal(after.outcome?.darknessDelta, ZERSETZUNG_DARKNESS_REWARD);
  assert.equal(after.state.dynasty.heirs[0].jungen?.operations?.filter((o) => o.kind === 'zersetzung').length, 1);
}],
  ['Wave 118 — a seizure seals Zersetzung or torture through the victim it breaks', () => {
  // The Zersetzung rung: nobody nearer is in reach, so the guard is broken and named.
  let g = house();
  g = { ...g, autonomousAgents: [], familyPsychiatrist: { hired: false, quality: 0, cycles: 0, treated: [] } };
  g = addJungenDarkness(g, HEIR_ID, 85);
  const gOut = checkJungenShadowSeizure(g);
  const gh = gOut.dynasty.heirs.find((h) => h.id === HEIR_ID);
  assert.ok(gh);
  assert.deepEqual(sealedJungenRites(gh), ['zersetzung']);
  assert.equal(gh.jungen?.mindRites?.zersetzung?.targetId, JUNGEN_GUARD_TARGET_ID);
  assert.equal(heirJungenDarkness(gh), 85 - SEIZURE_DROP + JUNGEN_DARKNESS_RISE.zersetzung);
  assert.deepEqual((gh.jungen?.operations ?? []).map((o) => o.kind), ['seizure', 'zersetzung']);
  assert.equal(gh.jungen?.operations?.[0].darknessDelta, -(SEIZURE_DROP));
  assert.ok(gOut.asylumInmates.some((i) => i.originId === JUNGEN_GUARD_TARGET_ID && i.originKind === 'citizen'));
  assert.ok((gOut.remains ?? []).some((r) => r.name === 'a guard at his post' && r.kind === 'citizen'), 'the guard is really dead');
  assert.equal(heirJungenDarkness(gh) < 85, true, 'one seizure per cycle');
  assert.equal(checkJungenShadowSeizure(gOut), gOut, 'idempotent once the darkness is sated');
  assert.deepEqual(sealedJungenRites(g.dynasty.heirs[0]), [], 'input not mutated');

  // The torture rung: Zersetzung is sealed by hand, then the shadow falls on a citizen.
  let t = house();
  const c0 = t.autonomousAgents[0];
  assert.ok(c0);
  const z = performJungenRite(t, HEIR_ID, 'zersetzung', { targetId: c0.id });
  assert.equal(z.ok, true, z.message);
  t = z.state;
  assert.equal(heirJungenDarkness(t.dynasty.heirs[0]), 18);
  t = addJungenDarkness(t, HEIR_ID, 85 - 18);
  const victim = t.autonomousAgents.find((a) => a.id !== c0.id);
  assert.ok(victim, 'a second citizen');
  t = { ...t, autonomousAgents: [victim] };
  const tOut = checkJungenShadowSeizure(t);
  const th = tOut.dynasty.heirs.find((h) => h.id === HEIR_ID);
  assert.ok(th);
  assert.deepEqual(sealedJungenRites(th), ['zersetzung', 'torture']);
  assert.equal(th.jungen?.mindRites?.torture?.victimId, victim.id);
  assert.equal(heirJungenDarkness(th), 85 - SEIZURE_DROP + JUNGEN_DARKNESS_RISE.torture);
  assert.deepEqual((th.jungen?.operations ?? []).map((o) => o.kind), ['zersetzung', 'seizure', 'torture']);
  assert.equal(tOut.autonomousAgents.some((a) => a.id === victim.id), false, 'the victim is committed, not left on the roll');
  assert.ok(tOut.asylumInmates.some((i) => i.originId === victim.id));

  // At the interrogation rung a seizure still breaks its victim but seals nothing.
  let q = house();
  const qc = q.autonomousAgents[0];
  assert.ok(qc);
  let qr = performJungenRite(q, HEIR_ID, 'zersetzung', { targetId: qc.id });
  assert.equal(qr.ok, true, qr.message);
  q = qr.state;
  qr = performJungenRite(q, HEIR_ID, 'torture', { victimId: qc.id });
  assert.equal(qr.ok, true, qr.message);
  q = qr.state;
  assert.equal(heirJungenDarkness(q.dynasty.heirs[0]), 30);
  q = addJungenDarkness(q, HEIR_ID, 85 - 30);
  const qv = q.autonomousAgents.find((a) => a.id !== qc.id);
  assert.ok(qv);
  q = { ...q, autonomousAgents: [qv] };
  const qOut = checkJungenShadowSeizure(q);
  const qh = qOut.dynasty.heirs.find((h) => h.id === HEIR_ID);
  assert.ok(qh);
  assert.deepEqual(sealedJungenRites(qh), ['zersetzung', 'torture']);
  assert.equal(heirJungenDarkness(qh), 85 - SEIZURE_DROP);
  assert.deepEqual((qh.jungen?.operations ?? []).map((o) => o.kind), ['zersetzung', 'torture', 'seizure']);
  assert.equal(qOut.autonomousAgents.length, 0, 'the citizen is broken and gone');
  assert.ok(qOut.asylumInmates.some((i) => i.originId === qv.id));
}],
  ['Wave 118 — the cells join the torture pool while Zersetzung stays mind-only', () => {
  const s = house();
  const targets = jungeTargetList(s, HEIR_ID);
  assert.ok(targets.some((t) => t.id === 'prisoner_w' && t.kind === 'prisoner'));
  assert.ok(targets.some((t) => t.id === 'slave_w' && t.kind === 'slave'));
  // The rite-panel helpers seat-02 wires: interrogation = prisoners with a yield; splicing = human subjects.
  const inter = jungenRiteTargets(s, HEIR_ID, 'interrogation');
  assert.ok(inter.length > 0);
  assert.ok(inter.every((t) => t.kind === 'prisoner' && (t.infoValue ?? 0) > 0));
  const subj = jungenRiteTargets(s, HEIR_ID, 'splicing');
  assert.ok(subj.some((t) => t.id === 'prisoner_w' && t.kind === 'prisoner'));
  assert.ok(subj.some((t) => t.id === 'slave_w' && t.kind === 'slave'));
  const zt = jungenRiteTargets(s, HEIR_ID, 'zersetzung');
  assert.ok(zt.some((t) => t.id === JUNGEN_GUARD_TARGET_ID && t.kind === 'guard'));
  assert.ok(zt.some((t) => t.id === 'prisoner_w' && t.kind === 'prisoner'));
  assert.ok(jungenSpliceDonors(s).some((d) => d.id === 'wolf' && d.source === 'spectacle' && d.tier === 1));

  // Torture a prisoner: the prisoner is killed through the remains ledger.
  let e = elite();
  const tp = landedOfKind(e, 'torture', 'prisoner');
  const r1 = jungeStrike(e, HEIR_ID, tp.id, 'torture');
  assert.equal(r1.outcome?.success, true);
  assert.equal(r1.outcome?.removed, true);
  assert.equal(r1.outcome?.targetKind, 'prisoner');
  assert.equal(r1.state.prisoners.some((p) => p.id === tp.id), false);
  assert.ok((r1.state.remains ?? []).some((r) => r.kind === 'prisoner' && r.name === tp.name));

  // Wave 119 — Zersetzung is mind-only: a prisoner is refused and nothing moves.
  e = elite();
  const zp = jungeTargetList(e, HEIR_ID).find((t) => t.kind === 'prisoner');
  assert.ok(zp, 'a prisoner is still listed for torture');
  const r2 = jungeStrike(e, HEIR_ID, zp.id, 'zersetzung');
  assert.equal(r2.ok, false, 'Zersetzung on a prisoner is refused');
  assert.match(r2.message, /works on the mind/);
  assert.equal(r2.state, e, 'a refusal does not rewrite the campaign');
  const pAfter = r2.state.prisoners.find((p) => p.id === zp.id);
  assert.ok(pAfter);
  assert.equal(pAfter.infoValue, 40, 'infoValue untouched');
  assert.equal(pAfter.broken, false, 'the prisoner is not broken');

  // Torture a slave: consumed through the sentient ledger.
  e = elite();
  const ts = landedOfKind(e, 'torture', 'slave');
  const r3 = jungeStrike(e, HEIR_ID, ts.id, 'torture');
  assert.equal(r3.outcome?.success, true);
  assert.equal(r3.outcome?.removed, true);
  assert.equal(r3.state.slaves.some((x) => x.id === ts.id), false);

  // Wave 119 — Zersetzung on a slave: refused, the slave's work rate and roll stand.
  e = elite();
  const zs = jungeTargetList(e, HEIR_ID).find((t) => t.kind === 'slave');
  assert.ok(zs, 'a slave is still listed for torture');
  const r4 = jungeStrike(e, HEIR_ID, zs.id, 'zersetzung');
  assert.equal(r4.ok, false, 'Zersetzung on a slave is refused');
  assert.match(r4.message, /works on the mind/);
  assert.equal(r4.state, e, 'a refusal does not rewrite the campaign');
  assert.equal(r4.state.slaves.find((x) => x.id === zs.id)?.workRate, 40, 'workRate untouched');
  assert.equal(r4.state.slaves.find((x) => x.id === zs.id)?.working, true, 'the slave is still on the roll');
}],
  ['Wave 118 — two sons at the ceiling do not both break the same victim', () => {
  let s = house();
  s = {
    ...s,
    dynasty: {
      ...s.dynasty,
      heirs: [
        s.dynasty.heirs[0],
        heir({ id: 'heir_k', name: 'Quintus Vex' }),
        heir({ id: 'heir_g', name: 'Gaius Vex' }),
      ],
    },
  };
  for (const id of ['heir_k', 'heir_g']) {
    const en = enrollInJungen(s, id);
    assert.equal(en.ok, true, en.message);
    s = en.state;
  }
  s = {
    ...s,
    dynasty: {
      ...s.dynasty,
      heirs: s.dynasty.heirs.map((h) =>
        h.id === HEIR_ID || h.id === 'heir_k' ? { ...h, jungen: { ...h.jungen!, gang: ['heir_g'] } } : h
      ),
    },
  };
  s = addJungenDarkness(s, HEIR_ID, 85);
  s = addJungenDarkness(s, 'heir_k', 85);
  const out = checkJungenShadowSeizure(s);
  const jh = out.dynasty.heirs.find((h) => h.id === HEIR_ID);
  const kh = out.dynasty.heirs.find((h) => h.id === 'heir_k');
  assert.ok(jh && kh, 'both marked sons remain on the roll');
  assert.equal(out.dynasty.heirs.some((h) => h.id === 'heir_g'), false, 'the gang brother is consumed once');
  // First son: the gang brother. Second son: a live citizen, not a phantom brother.
  const kSeizure = kh.jungen?.operations?.find((o) => o.kind === 'seizure');
  assert.ok(kSeizure);
  assert.notEqual(kSeizure.targetId, 'heir_g', 'the second son does not claim a victim already consumed');
  assert.ok(
    (out.asylumInmates ?? []).some((i) => i.originKind === 'citizen' && i.originId === kSeizure.targetId),
    'the second victim is a live citizen, committed to the Asylum'
  );
  // Wave 204 — the second son's mark is the most-invested bond in reach
  // (agent_varied_7 at affinity 62), so it is broken, not taken: the citizen
  // survives on the roll with the relationship severed and the mind committed.
  const brokenVictim = out.autonomousAgents.find((a) => a.id === kSeizure.targetId);
  assert.ok(brokenVictim, 'the invested bond survives on the roll (broken, not removed)');
  const beforeAffinity = s.autonomousAgents.find((a) => a.id === kSeizure.targetId)?.relationship.affinity ?? 0;
  assert.equal(
    brokenVictim.relationship.affinity,
    beforeAffinity - JUNGEN_SEIZURE_BOND_AFFINITY_PENALTY,
    'the bond loses 40 affinity'
  );
  assert.equal(brokenVictim.relationship.bondStatus, computeBondStatus(brokenVictim.relationship.affinity), 'bondStatus downgraded');
  assert.equal(brokenVictim.psyche, 0, 'the invested bond is committed to the Asylum');
  assert.equal(kh.jungen?.mindRites?.zersetzung?.sealed, true);
  assert.equal(kh.jungen?.mindRites?.zersetzung?.targetId, kSeizure.targetId);
  assert.equal(jh.jungen?.mindRites?.zersetzung?.targetId, 'heir_g');
}],
  ['Wave 118 — the save keeps the strike method, the gang cap and the splice subject kind', () => {
  const s = legacyGraduate();
  const v = landedCitizen(s, 'zersetzung', true);
  const r = jungeStrike(s, HEIR_ID, v.id, 'zersetzung');
  assert.equal(r.outcome?.success, true);
  const rec = r.state.dynasty.heirs[0].jungen;
  assert.ok(rec);
  const norm = normalizeJungenRecord(rec);
  assert.ok(norm);
  const strikeOp = norm.operations?.find((o) => o.kind === 'strike');
  assert.ok(strikeOp);
  assert.equal(strikeOp.method, 'zersetzung');
  assert.equal(strikeOp.targetId, v.id);
  assert.equal(norm.mindRites?.zersetzung?.targetId, v.id);
  assert.equal(norm.mindRites?.zersetzung?.sealed, true);

  // A bloated gang is capped at four by the record normalizer.
  const capped = normalizeJungenRecord({ ...rec, gang: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6'] });
  assert.ok(capped);
  assert.equal(capped.gang?.length, 4);

  // The splice subject kind survives the save.
  const er = elite().dynasty.heirs[0].jungen;
  assert.ok(er);
  const enorm = normalizeJungenRecord(er);
  assert.ok(enorm);
  assert.equal(enorm.mindRites?.splicing?.subjectKind, 'slave');
  assert.equal(enorm.mindRites?.splicing?.subjectId, 'slave_w');

  // Through the whole-campaign normalizer too: six enrolled brothers become a gang of four.
  let g = house();
  const brothers = Array.from({ length: 6 }, (_, i) => heir({ id: `heir_b${i}`, name: `Brother ${i}` }));
  g = { ...g, dynasty: { ...g.dynasty, heirs: [g.dynasty.heirs[0], ...brothers] } };
  for (const b of brothers) {
    const en = enrollInJungen(g, b.id);
    assert.equal(en.ok, true, en.message);
    g = en.state;
  }
  g = {
    ...g,
    dynasty: {
      ...g.dynasty,
      heirs: g.dynasty.heirs.map((h) =>
        h.id === HEIR_ID ? { ...h, jungen: { ...h.jungen!, gang: brothers.map((b) => b.id) } } : h
      ),
    },
  };
  const full = normalizeCampaign(g);
  const jr = full.dynasty.heirs.find((h) => h.id === HEIR_ID)?.jungen;
  assert.ok(jr);
  assert.equal(jr.gang?.length, 4);
  assert.ok((jr.gang ?? []).every((id) => brothers.some((b) => b.id === id)));
}],
];


function citizenOf(proofs: Record<JungenMindRiteKind, JungenRiteProof>): string {
  return String(proofs.zersetzung.targetId);
}







test('jungenProof118.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'jungenProof118.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
