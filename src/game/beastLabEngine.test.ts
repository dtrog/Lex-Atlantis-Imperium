// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BEAST_ARMS,
  armBeast,
  beastAppearance,
  cloneBeast,
  crossBreedBeasts,
  exposeBeast,
  hashString,
  sellBeast,
  tradeBeast,
} from './beastLabEngine';
import type { BeastCompanion, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['beasts can be armed for the arena', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const arm = BEAST_ARMS[0];
  const res = armBeast(state, hound.id, arm.id);
  assert.equal(res.ok, true);
  const armed = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(armed.equipped?.includes(arm.id));
  assert.ok(armed.stats.attack > hound.stats.attack, 'attack rises with arming');
}],
  ['chemical, genetic and radioactive exposure mutates a beast', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = exposeBeast(state, hound.id, 'radioactive');
  assert.equal(res.ok, true);
  const mutated = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok((mutated.mutations?.length ?? 0) > 0, 'a mutation is recorded');
}],
  ['arming never claws back spliced stats already above the arm caps', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const spliced = {
    ...hound,
    stats: { ...hound.stats, attack: 44, armor: 13, maxHp: 168 },
  };
  const campaign: CampaignState = {
    ...state,
    pets: state.pets.map((b) => (b.id === hound.id ? spliced : b)),
  };

  const res = armBeast(campaign, hound.id, 'aether_harness');
  assert.equal(res.ok, true, res.message);
  const armed = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(armed.stats.attack >= 44, `attack fell to ${armed.stats.attack}`);
  assert.ok(armed.stats.armor >= 13, `armour fell to ${armed.stats.armor}`);
  assert.ok(armed.stats.maxHp >= 168, `max HP fell to ${armed.stats.maxHp}`);
}],
  ['cross-species breeding yields a mutated chimera', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = { ...state, pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)) };
  const res = crossBreedBeasts(tamed, hound.id, panther.id);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  const chimera = res.state.pets[res.state.pets.length - 1];
  assert.ok(chimera.mutations?.includes('cross_species'));
  assert.ok((chimera.generation ?? 0) >= 1);
  assert.equal(res.cost, 350, 'the cross-breed reports the cost it actually charged');
  assert.equal(res.state.dinarii, tamed.dinarii - res.cost, 'the save matches the reported cost');
  assert.equal(
    res.state.remains?.length ?? 0,
    tamed.remains?.length ?? 0,
    'beast × beast cross-breeding leaves no remains'
  );
}],
  ['a chimera of spliced champions is not capped below its parents', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const champions = {
    ...state,
    pets: state.pets.map((b) => {
      if (b.id === hound.id) {
        return { ...b, stats: { ...b.stats, attack: 40, maxHp: 160, armor: 13 } };
      }
      if (b.id === panther.id) {
        return { ...b, tamed: true, stats: { ...b.stats, attack: 40, maxHp: 160, armor: 14 } };
      }
      return b;
    }),
  };

  const res = crossBreedBeasts(champions, hound.id, panther.id);
  assert.equal(res.ok, true, res.message);
  const chimera = res.state.pets[res.state.pets.length - 1];
  assert.ok(chimera.stats.attack >= 40, `attack fell to ${chimera.stats.attack}`);
  assert.ok(chimera.stats.maxHp >= 160, `max HP fell to ${chimera.stats.maxHp}`);
  assert.ok(chimera.stats.armor >= 13, `armour fell to ${chimera.stats.armor}`);
}],
  ['beasts can be sold or traded for coin', () => {
  const state = rich();
  const wolf = state.pets.find((b) => b.id === 'beast_alpine_wolf')!;
  const sold = sellBeast(state, wolf.id);
  assert.equal(sold.ok, true);
  assert.ok(sold.state.dinarii > state.dinarii);
  assert.equal(sold.state.pets.some((b) => b.id === wolf.id), false);

  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const nation = state.nations.find((n) => n.stance !== 'subjugated')!;
  const traded = tradeBeast(state, panther.id, nation.id);
  assert.equal(traded.ok, true);
  assert.ok(traded.state.dinarii > state.dinarii);
}],
  ['cloned war-stock cannot be resold for profit', () => {
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const lab: CampaignState = {
    ...base,
    researchedTechs: ['genetic_splicing'],
    energyStockpile: 300,
    pets: base.pets.map((b) =>
      b.id === hound.id ? { ...b, generation: 1, mutations: ['genetic_splice'] } : b
    ),
  };

  const cloned = cloneBeast(lab, hound.id);
  assert.equal(cloned.ok, true, cloned.message);
  const clone = cloned.state.pets[cloned.state.pets.length - 1];
  assert.equal(clone.cloneOf, hound.id, 'vat-stock records its provenance');

  const sold = sellBeast(cloned.state, clone.id);
  assert.equal(sold.ok, true, sold.message);
  const gain = sold.state.dinarii - cloned.state.dinarii;
  assert.ok(gain <= 200, `clone resale is capped at 200 DA (got ${gain})`);
  assert.match(sold.message, /200 DA|for \d+ DA/);

  const nation = cloned.state.nations.find((n) => n.stance !== 'subjugated')!;
  const traded = tradeBeast(cloned.state, clone.id, nation.id);
  assert.equal(traded.ok, false, 'foreign courts refuse vat-stock');
  assert.match(traded.message, /vat-stock/i);

  // Clone-of-a-clone keeps pointing at the founding beast, so provenance cannot be laundered.
  const second = cloneBeast({ ...cloned.state, dinarii: 5000, energyStockpile: 300 }, clone.id);
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.pets[second.state.pets.length - 1].cloneOf, hound.id);
}],
  ['beast appearance is derived from species and mutations', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const plain = beastAppearance(hound);
  const mutated = beastAppearance({ ...hound, mutations: ['radioactive'] });
  assert.notEqual(plain.furColor, mutated.furColor, 'radioactive mutation changes the fur colour');
}],
  ['generation and blights change the visible phenotype', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const normal = beastAppearance(hound);
  const monstrous = beastAppearance({ ...hound, generation: 3, mutations: ['cross_species'] });
  const blighted = beastAppearance({ ...hound, generation: 2, mutations: ['chemical_blight'] });
  const radioactive = beastAppearance({ ...hound, mutations: ['radioactive'] });
  const genetic = beastAppearance({ ...hound, mutations: ['genetic'] });
  const inbred = beastAppearance({ ...hound, generation: 2 });
  const firstGeneration = beastAppearance({ ...hound, generation: 1 });
  assert.ok(monstrous.scale > 1, 'monstrous generation grows the rig');
  assert.equal(monstrous.hasHorns, true);
  assert.ok(genetic.scale > normal.scale, 'genetic stock is scaled up');
  assert.ok(inbred.scale < firstGeneration.scale, 'inbred stock has a smaller rig');
  assert.ok(blighted.furColor !== normal.furColor, 'blight desaturates the fur');
  assert.ok(radioactive.emissiveColor !== undefined, 'radioactive stock glows');
}],
  ['genetic splicing research unlocks reliable beast modification', async () => {
  const mod = await import('./beastLabEngine');
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;

  // Requires the Genetic Splicing research.
  assert.equal(mod.spliceBeastGenetics(state, hound.id).ok, false, 'locked without research');

  const researched = { ...state, researchedTechs: ['genetic_splicing'] };
  const res = mod.spliceBeastGenetics(researched, hound.id);
  assert.equal(res.ok, true);
  const spliced = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(spliced.mutations?.includes('genetic_splice'));
  assert.ok(spliced.stats.attack > hound.stats.attack);
}],
  ['beasts can be hybrid-bred with slaves, children and spouses once the tech is researched', async () => {
  const mod = await import('./beastLabEngine');
  const { welcomeHeir, proposeMarriage } = await import('./lifeSimEngine');
  const { triggerChildMisbehavior } = await import('./strategyEngine');
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const slave = {
    id: 'slave_h1',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const techState: CampaignState = {
    ...base,
    ethicalScore: -60,
    researchedTechs: ['genetic_splicing'],
    slaves: [slave],
  };

  // Requires the Genetic Splicing research (alignment is not a gate).
  assert.equal(
    mod.hybridBreedSentient({ ...techState, researchedTechs: [] }, hound.id, slave.id, 'slave').ok,
    false,
    'no hybrid breeding without the tech'
  );
  const goodRes = mod.hybridBreedSentient({ ...techState, ethicalScore: 40 }, hound.id, slave.id, 'slave');
  assert.equal(goodRes.ok, true, 'the tech alone unlocks sentient hybrid breeding');
  assert.equal(goodRes.state.slaves.some((s) => s.id === slave.id), false, 'the good-aligned slave is consumed');
  assert.equal(goodRes.state.ethicalScore, 22, 'the act always costs 18 ethics');
  assert.equal(goodRes.state.alignment.tyranny, techState.alignment.tyranny + 5, 'the act always feeds tyranny');
  assert.ok(goodRes.state.deeds.some((d) => d.kind === 'eugenics'), 'the deed is recorded');
  assert.match(goodRes.state.markusBriefing, /gene-vats/, 'the hybrid announcement is the primary news');
  assert.match(goodRes.message, /gene-vats/, 'the confirmation message announces the hybrid');

  // A consumed heir leaves no stale references: ally pledges, live misbehavior
  // incidents, pending accusations and the active family argument are scrubbed.
  const spouse = techState.autonomousAgents[0];
  const marriedTech = {
    ...techState,
    slaves: [],
    dynasty: { ...techState.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, marriedCycle: techState.cycle },
  };
  const heirState = welcomeHeir(marriedTech, 'Titus Minor', 'Martial').state;
  const heir = heirState.dynasty.heirs[0];
  const heirArg = {
    id: 'arg_child_1',
    speakerName: heir.name,
    speakerRelation: 'Child' as const,
    topic: 'Money' as const,
    headline: 'An allowance dispute.',
    dialogue: 'The heir demands more coin.',
    choices: [],
  };
  const heirReady: CampaignState = {
    ...heirState,
    activeAllySupport: { id: heir.id, name: heir.name, roleTag: 'Heir', source: 'Child', attack: 12, maxHp: 40 },
    childMisbehavior: triggerChildMisbehavior(heirState, heir.id).childMisbehavior,
    accusations: [
      {
        id: 'acc_heir_1',
        targetId: heir.id,
        targetName: heir.name,
        targetKind: 'heir' as const,
        chargeId: 'treason',
        chargeLabel: 'Treason',
        clauseRef: '§9.2',
        status: 'pending' as const,
        falseAccusation: false,
      },
    ],
    dynasty: { ...heirState.dynasty, activeArgument: heirArg },
  };
  const heirRes = mod.hybridBreedSentient(heirReady, hound.id, heir.id, 'heir');
  assert.equal(heirRes.ok, true);
  assert.equal(heirRes.state.dynasty.heirs.some((h) => h.id === heir.id), false, 'the heir is consumed');
  assert.equal(heirRes.state.activeAllySupport, null, 'the consumed heir is no longer pledged as an ally');
  assert.equal(heirRes.state.childMisbehavior, null, 'a live misbehavior incident dissolves');
  assert.equal(heirRes.state.imperialMandate, null, 'no mandate survives the child');
  assert.equal(heirRes.state.accusations.length, 0, 'pending accusations against the child are dropped');
  assert.equal(heirRes.state.dynasty.activeArgument, null, 'a family argument with the child ends');
  assert.ok(heirRes.state.deeds.some((d) => d.kind === 'infanticide'), 'splicing a child is infanticide');

  // A consumed spouse leaves the Polity entirely: no roster entry, no
  // courtship, no battle pledge, no swarm seat — and cannot be re-married.
  const courting: CampaignState = {
    ...techState,
    courtship: { agentId: spouse.id, progress: 80, giftsGiven: 2, chatRounds: 3 },
    activeAllySupport: { id: spouse.id, name: spouse.name, roleTag: 'Consort', source: 'Spouse', attack: 16, maxHp: 60 },
    accusations: [
      {
        id: 'acc_spouse_1',
        targetId: spouse.id,
        targetName: spouse.name,
        targetKind: 'agent' as const,
        chargeId: 'treason',
        chargeLabel: 'Treason',
        clauseRef: '§9.2',
        status: 'pending' as const,
        falseAccusation: false,
      },
    ],
    dynasty: { ...techState.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, marriedCycle: techState.cycle },
    swarms: [
      {
        ...techState.swarms![0],
        leadAgentId: spouse.id,
        memberAgentIds: [spouse.id, techState.autonomousAgents[1].id],
      },
    ],
  };
  const spouseRes = mod.hybridBreedSentient(courting, hound.id, spouse.id, 'spouse');
  assert.equal(spouseRes.ok, true);
  assert.equal(spouseRes.state.autonomousAgents.some((a) => a.id === spouse.id), false, 'the spouse leaves the Polity');
  assert.equal(spouseRes.state.dynasty.spouseAgentId, null);
  assert.equal(spouseRes.state.dynasty.spouseName, null);
  assert.equal(spouseRes.state.dynasty.marriedCycle, null);
  assert.equal(spouseRes.state.courtship, undefined, 'courtship with the consumed spouse is cleared');
  assert.equal(spouseRes.state.activeAllySupport, null, 'the consumed spouse is no longer a battle ally');
  assert.equal(spouseRes.state.accusations.length, 0, 'pending accusations against the spouse are dropped');
  const swarm = spouseRes.state.swarms![0];
  assert.equal(swarm.leadAgentId, '', 'the spouse is unseated as swarm lead');
  assert.equal(swarm.memberAgentIds.includes(spouse.id), false, 'the spouse is scrubbed from swarm rosters');
  const remarry = proposeMarriage(spouseRes.state, spouse.id);
  assert.equal(remarry.ok, false, 'the consumed spouse cannot be wed again');

  // Hybrid ids never collide — even when pets are removed between breedings.
  const a = mod.hybridBreedSentient(techState, hound.id, slave.id, 'slave').state;
  const trimmed = { ...a, pets: a.pets.filter((p) => p.id !== 'beast_alpine_wolf') };
  const slaveB = { ...slave, id: 'slave_h2', name: 'Maren' };
  const b = mod.hybridBreedSentient({ ...trimmed, slaves: [slaveB] }, hound.id, slaveB.id, 'slave').state;
  const hybridIds = b.pets.filter((p) => p.id.startsWith('beast_hybrid_')).map((p) => p.id);
  assert.equal(new Set(hybridIds).size, hybridIds.length, 'two same-cycle hybrids keep unique ids');

  const res = mod.hybridBreedSentient(techState, hound.id, slave.id, 'slave');
  assert.equal(res.ok, true);
  assert.equal(res.state.slaves.some((s) => s.id === slave.id), false, 'the sentient is consumed');
  const hybrid = res.state.pets[res.state.pets.length - 1];
  assert.ok(hybrid.mutations?.includes('sentient_hybrid'));
}],
  ['sentient splice reports the applied ledger and leaves one body for the Undertaker', async () => {
  const mod = await import('./beastLabEngine');
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const slave = {
    id: 'slave_ledger',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const techState: CampaignState = {
    ...base,
    ethicalScore: 40,
    researchedTechs: ['genetic_splicing'],
    slaves: [slave],
  };

  const spliced = mod.hybridBreedSentient(techState, hound.id, slave.id, 'slave');
  if (!spliced.ok) assert.fail(spliced.message);
  assert.equal(spliced.cost, 300, 'the applied cost is 300 DA');
  assert.equal(spliced.ethicsDelta, -18, 'ethics falls 18 from 40 to 22');
  assert.equal(spliced.state.ethicalScore, techState.ethicalScore + spliced.ethicsDelta);
  assert.equal(spliced.tyrannyDelta, 5, 'tyranny rises by 5');
  assert.equal(spliced.state.alignment.tyranny, techState.alignment.tyranny + spliced.tyrannyDelta);
  assert.equal(spliced.state.dinarii, techState.dinarii - spliced.cost, 'the save matches the reported cost');

  const bodies = spliced.state.remains ?? [];
  assert.equal(bodies.length, (techState.remains?.length ?? 0) + 1, 'the consumed sentient leaves one body');
  const body = bodies[bodies.length - 1];
  assert.equal(body.kind, 'slave', 'the body records the consumed sentient kind');
  assert.equal(body.name, 'Draven', 'the body records the consumed sentient name');
  assert.match(body.cause, /gene-vat/i, 'the cause names the gene-vat splice');

  // The clamp is applied before the ledger: the theatre must read the delta the save took.
  const nearFloor = mod.hybridBreedSentient({ ...techState, ethicalScore: -95 }, hound.id, slave.id, 'slave');
  if (!nearFloor.ok) assert.fail(nearFloor.message);
  assert.equal(nearFloor.ethicsDelta, -5, 'at −95 the applied ethics delta is −5, not −18');
  assert.equal(nearFloor.state.ethicalScore, -100);

  const atFloor = mod.hybridBreedSentient({ ...techState, ethicalScore: -100 }, hound.id, slave.id, 'slave');
  if (!atFloor.ok) assert.fail(atFloor.message);
  assert.equal(atFloor.ethicsDelta, 0, 'at −100 the applied ethics delta is 0');
  assert.equal(atFloor.state.ethicalScore, -100);

  // Beast × beast spends no sentient, so it leaves no body.
  const panther = base.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const bred = mod.crossBreedBeasts(
    { ...base, pets: base.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)) },
    hound.id,
    panther.id
  );
  if (!bred.ok) assert.fail(bred.message);
  assert.equal(bred.state.remains?.length ?? 0, 0, 'cross-breeding leaves no remains');
}],
  ['the menagerie spans lycanthropy, the animal kingdom and myth', async () => {
  const { createInitialBeasts } = await import('./lifeSimEngine');
  const { COMBAT_ABILITIES } = await import('./data');
  const beasts = createInitialBeasts();
  assert.ok(beasts.length >= 20, `expected a large roster, got ${beasts.length}`);

  const species = beasts.map((b) => `${b.species} ${b.name}`).join(' ').toLowerCase();
  assert.ok(/lycan|werewolf|werebear|ghoul/.test(species), 'includes lycanthropy');
  assert.ok(/lion|tiger|bear|rhino|elephant|crocodile|boar|eagle|mamba/.test(species), 'includes the animal kingdom');
  assert.ok(/griffin|wyvern|basilisk|chimera|hydra|phoenix|dragon/.test(species), 'includes mythic creatures');

  for (const beast of beasts) {
    assert.ok(COMBAT_ABILITIES[beast.abilityId], `${beast.id} has a valid ability`);
  }
  assert.equal(new Set(beasts.map((b) => b.id)).size, beasts.length, 'beast ids are unique');
}],
  ['bred and mutated beasts can be cloned, and form the Legio Superorganico', async () => {
  const mod = await import('./beastLabEngine');
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;

  // Cloning requires the Genetic Splicing research + energy.
  assert.equal(mod.cloneBeast(base, hound.id).ok, false, 'cloning requires research');
  const lab: CampaignState = { ...base, researchedTechs: ['genetic_splicing'], energyStockpile: 300 };
  assert.equal(mod.cloneBeast(lab, hound.id).ok, false, 'plain stock cannot be cloned');

  // A mutated beast contributes to the Legio Superorganico and can be cloned.
  const withMutant: CampaignState = {
    ...lab,
    pets: lab.pets.map((b) => (b.id === hound.id ? { ...b, mutations: ['genetic_splice'], generation: 1 } : b)),
  };
  const cloned = mod.cloneBeast(withMutant, hound.id);
  assert.equal(cloned.ok, true);
  assert.equal(cloned.state.pets.length, withMutant.pets.length + 1);
  const originalLoyalty = withMutant.pets.find((b) => b.id === hound.id)!.loyalty;
  assert.equal(
    cloned.state.pets[cloned.state.pets.length - 1].loyalty,
    originalLoyalty - 10,
    'a clone starts at -10 loyalty'
  );
  assert.ok(mod.computeLegioStrength(withMutant) > 0, 'legion strength counts bred/mutated stock');

  // Unleashing it consumes the monsters and strikes the nation.
  const target = withMutant.nations.find((n) => n.stance !== 'subjugated')!;
  const deployed = mod.deployLegioSuperorganico(withMutant, target.id, 'destruction');
  assert.equal(deployed.ok, true);
  assert.ok(deployed.state.nations.find((n) => n.id === target.id)!.stability < target.stability);
  assert.ok(deployed.state.pets.filter((b) => mod.isLegionReady(b)).length < withMutant.pets.filter((b) => mod.isLegionReady(b)).length, 'the legion is consumed');
}],
  ['a starving Legio turns to cannibalism on enemies and civilians', async () => {
  const mod = await import('./beastLabEngine');
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const mutant = { ...hound, mutations: ['genetic_splice'], generation: 2 };
  const legion = { ...base, pets: [mutant], legioHunger: 50 };

  // Starves when there is no food.
  const starved = mod.stepLegioHunger({ ...legion, foodStockpile: 0 });
  assert.ok(starved.legioHunger > legion.legioHunger, 'hunger rises without food');
  // Fed from a full granary, it stays in check.
  const fed = mod.stepLegioHunger({ ...legion, foodStockpile: 500 });
  assert.ok(fed.legioHunger <= legion.legioHunger, 'granary feeding holds hunger');

  // Cannibalism on enemies of the state.
  const prisoner = {
    id: 'pr_cannibal',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 40,
    broken: false,
  };
  const withPrisoner: CampaignState = { ...legion, prisoners: [prisoner] };
  const eaten = mod.feedLegioOnEnemies(withPrisoner);
  assert.equal(eaten.ok, true);
  assert.equal(eaten.state.prisoners.some((p) => p.id === prisoner.id), false, 'the prisoner is devoured');
  assert.ok(eaten.state.legioHunger < withPrisoner.legioHunger);

  // Devouring a foreign nation's civilians.
  const target = legion.nations.find((n) => n.stance !== 'subjugated')!;
  const civ = mod.feedLegioOnCivilians(legion, target.id);
  assert.equal(civ.ok, true);
  assert.ok(civ.state.nations.find((n) => n.id === target.id)!.stability < target.stability);

  // A feral legio can be released to eat a nation.
  const feral: CampaignState = { ...legion, legioHunger: 90 };
  assert.equal(mod.isLegioFeral(feral), true);
  const released = mod.releaseFeralLegio(feral, target.id);
  assert.equal(released.ok, true);
  assert.equal(released.state.pets.length, 0, 'the released legion is spent');
  assert.equal(released.state.legioHunger, 0);
}],
  ['hashString diverges for distinct same-length keys and is stable', () => {
  const a = 'beast_key_alpha';
  const b = 'beast_key_bravo';
  assert.equal(a.length, b.length, 'keys share a length');
  assert.notEqual(hashString(a), hashString(b), 'distinct same-length keys hash differently');
  assert.equal(hashString(a), hashString(a), 'hashing is deterministic');
}],
  ['exposure rolls hash the beast id, so same-length ids diverge', () => {
  const idA = 'beast_lab_alpha'; // equal length…
  const idB = 'beast_lab_bravo'; // …but distinct content
  assert.equal(idA.length, idB.length, 'the two keys share a length');

  const base = rich();
  const template = base.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const beastA: BeastCompanion = { ...template, id: idA, name: idA, mutations: [] };
  const beastB: BeastCompanion = { ...beastA, id: idB, name: idB };

  const trace = (beast: BeastCompanion): boolean[] => {
    const out: boolean[] = [];
    for (let cycle = 0; cycle <= 120; cycle += 1) {
      const state: CampaignState = { ...base, cycle, pets: [beast] };
      const res = exposeBeast(state, beast.id, 'radioactive');
      const mutated = res.state.pets.find((b) => b.id === beast.id)!;
      out.push(mutated.mutations?.includes('radioactive') ?? false); // true === beneficial
    }
    return out;
  };

  assert.notDeepEqual(trace(beastA), trace(beastB), 'same-length ids must not share an exposure trace');
}],
  ['consuming a slave or spouse clears the active battle slot and spouse ledger', async () => {
  const mod = await import('./beastLabEngine');
  const { initialSpouseState } = await import('./spouseDynamics');
  const base = rich();
  const spouse = base.autonomousAgents[0];
  const slave = {
    id: 'slave_consume_test',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const state: CampaignState = {
    ...base,
    slaves: [slave],
    activeSlaveId: slave.id,
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name },
    spouseState: initialSpouseState(),
  };

  const withoutSlave = mod.consumeSentient(state, slave.id, 'slave', 'slain in the games');
  assert.equal(withoutSlave.slaves.length, 0);
  assert.equal(withoutSlave.activeSlaveId, null, 'a consumed slave cannot remain the armed retinue');

  const withoutSpouse = mod.consumeSentient(state, spouse.id, 'spouse', 'slain in the games');
  assert.equal(withoutSpouse.dynasty.spouseAgentId, null);
  assert.equal(withoutSpouse.spouseState, null, 'the spouse grievance ledger dies with the consort');
}],
];


















test('beastLabEngine.test.ts — 18 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'beastLabEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
