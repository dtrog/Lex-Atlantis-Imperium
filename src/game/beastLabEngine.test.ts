import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BEAST_ARMS,
  armBeast,
  beastAppearance,
  crossBreedBeasts,
  exposeBeast,
  runBeastBout,
  sellBeast,
  tradeBeast,
} from './beastLabEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('beasts can be armed for the arena', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const arm = BEAST_ARMS[0];
  const res = armBeast(state, hound.id, arm.id);
  assert.equal(res.ok, true);
  const armed = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(armed.equipped?.includes(arm.id));
  assert.ok(armed.stats.attack > hound.stats.attack, 'attack rises with arming');
});

test('chemical, genetic and radioactive exposure mutates a beast', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = exposeBeast(state, hound.id, 'radioactive');
  assert.equal(res.ok, true);
  const mutated = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok((mutated.mutations?.length ?? 0) > 0, 'a mutation is recorded');
});

test('cross-species breeding yields a mutated chimera', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const panther = state.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const tamed = { ...state, pets: state.pets.map((b) => (b.id === panther.id ? { ...b, tamed: true } : b)) };
  const res = crossBreedBeasts(tamed, hound.id, panther.id);
  assert.equal(res.ok, true);
  const chimera = res.state.pets[res.state.pets.length - 1];
  assert.ok(chimera.mutations?.includes('cross_species'));
  assert.ok((chimera.generation ?? 0) >= 1);
});

test('beasts can be sold or traded for coin', () => {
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
});

test('an autonomous 3D bout returns a result and prize', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const res = runBeastBout(state, hound.id, 100);
  assert.equal(res.ok, true);
  assert.ok(res.bout);
  assert.ok(['player', 'enemy'].includes(res.bout!.winner));
  assert.equal(res.bout!.enemyName.length > 0, true);
});

test('beast appearance is derived from species and mutations', () => {
  const state = rich();
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const plain = beastAppearance(hound);
  const mutated = beastAppearance({ ...hound, mutations: ['radioactive'] });
  assert.notEqual(plain.furColor, mutated.furColor, 'radioactive mutation changes the fur colour');
});

test('genetic splicing research unlocks reliable beast modification', async () => {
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
});

test('beasts can be hybrid-bred with slaves, children and spouses once the tech is researched', async () => {
  const mod = await import('./beastLabEngine');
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

  const res = mod.hybridBreedSentient(techState, hound.id, slave.id, 'slave');
  assert.equal(res.ok, true);
  assert.equal(res.state.slaves.some((s) => s.id === slave.id), false, 'the sentient is consumed');
  const hybrid = res.state.pets[res.state.pets.length - 1];
  assert.ok(hybrid.mutations?.includes('sentient_hybrid'));
});

test('the menagerie spans lycanthropy, the animal kingdom and myth', async () => {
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
});

test('bred and mutated beasts can be cloned, and form the Legio Superorganico', async () => {
  const mod = await import('./beastLabEngine');
  const base = rich();
  const hound = base.pets.find((b) => b.id === 'beast_molossian_hound')!;

  // Cloning requires the Genetic Splicing research + energy.
  assert.equal(mod.cloneBeast(base, hound.id).ok, false, 'cloning requires research');
  const lab: CampaignState = { ...base, researchedTechs: ['genetic_splicing'], energyStockpile: 300 };
  const cloned = mod.cloneBeast(lab, hound.id);
  assert.equal(cloned.ok, true);
  assert.equal(cloned.state.pets.length, lab.pets.length + 1);

  // A mutated beast contributes to the Legio Superorganico.
  const withMutant: CampaignState = {
    ...lab,
    pets: lab.pets.map((b) => (b.id === hound.id ? { ...b, mutations: ['genetic_splice'], generation: 1 } : b)),
  };
  assert.ok(mod.computeLegioStrength(withMutant) > 0, 'legion strength counts bred/mutated stock');

  // Unleashing it consumes the monsters and strikes the nation.
  const target = withMutant.nations.find((n) => n.stance !== 'subjugated')!;
  const deployed = mod.deployLegioSuperorganico(withMutant, target.id, 'destruction');
  assert.equal(deployed.ok, true);
  assert.ok(deployed.state.nations.find((n) => n.id === target.id)!.stability < target.stability);
  assert.ok(deployed.state.pets.filter((b) => mod.isLegionReady(b)).length < withMutant.pets.filter((b) => mod.isLegionReady(b)).length, 'the legion is consumed');
});

test('a starving Legio turns to cannibalism on enemies and civilians', async () => {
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
});
