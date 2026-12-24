// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import * as THREE from 'three';
import {
  EXPERIMENTAL_STRAINS,
  beastAppearance,
  beastStrainOf,
  cloneBeast,
  crossBreedBeasts,
  getBeastStrain,
  isLegionReady,
  runBeastExperiment,
} from './beastLabEngine';
import {
  HUMILIATION_CROWD_ECHO_BY_MOOD,
  HUMILIATION_FAVOR_BY_MOOD,
  humiliationCrowdEcho,
  humiliationImperatorFavor,
} from './arenaGear';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { welcomeHeir, heirStatVariance } from './lifeSimEngine';
import { gradeBout } from './spectacleGrade';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { buildArticulatedBeast } from '../components/scene3d/rigFactory';
import type { AutonomousAgent, BeastCompanion, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 5000,
  energyStockpile: 300,
});

function tamedBeast(beastId: string): { state: CampaignState; beast: BeastCompanion } {
  const base = rich();
  const beast = base.pets.find((b) => b.id === beastId)!;
  const tame = (b: BeastCompanion): BeastCompanion =>
    b.id === beastId ? { ...b, tamed: true, mutations: [...(b.mutations ?? [])] } : b;
  return { state: { ...base, pets: base.pets.map(tame) }, beast: tame(beast) };
}

function countNamed(root: THREE.Object3D, name: string): number {
  let count = 0;
  root.traverse((child) => {
    if (child.name === name) count += 1;
  });
  return count;
}

// ---------------------------------------------------------------------------
// Pillar 1 — Experimental strains
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 43 experimental strains are a complete, distinct, costly catalog', () => {
  assert.ok(EXPERIMENTAL_STRAINS.length >= 5, 'at least five named strains');
  const ids = new Set(EXPERIMENTAL_STRAINS.map((strain) => strain.id));
  assert.equal(ids.size, EXPERIMENTAL_STRAINS.length, 'strain ids are unique');
  for (const strain of EXPERIMENTAL_STRAINS) {
    assert.ok(strain.costDinarii >= 200 && strain.costDinarii <= 400, `${strain.id} cost`);
    assert.ok(strain.attackBonus > 0 && strain.armorBonus >= 0 && strain.hpBonus > 0, `${strain.id} stat bonuses`);
    assert.ok(strain.description.length > 12, `${strain.id} description`);
    assert.equal(getBeastStrain(strain.id), strain);
    const visible =
      (strain.hornCount ?? 0) > 0 ||
      (strain.extraEyes ?? 0) > 0 ||
      strain.spikes === true ||
      strain.tusks === true ||
      strain.mandibles === true ||
      strain.bonePlates === true;
    assert.ok(visible, `${strain.id} must be visually recognisable in 3D`);
    assert.equal(beastStrainOf({ id: 'x', name: 'X', mutations: [`strain_${strain.id}`] } as BeastCompanion), strain);
  }
  assert.equal(getBeastStrain('missing_strain'), undefined);
  assert.equal(beastStrainOf({ id: 'x', name: 'X', mutations: ['radioactive'] } as BeastCompanion), undefined);
}],
  ['runBeastExperiment grafts stats, a strain tag and a recognised phenotype', () => {
  const { state } = tamedBeast('beast_molossian_hound');
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const strain = getBeastStrain('crimson_colossus')!;
  const res = runBeastExperiment(state, hound.id, strain.id);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.dinarii, state.dinarii - strain.costDinarii);

  const experimented = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(experimented.mutations?.includes(`strain_${strain.id}`), 'strain tag is written');
  assert.equal(beastStrainOf(experimented)?.id, strain.id);
  assert.equal(isLegionReady(experimented), true, 'strain-tagged stock is legion-ready');
  assert.equal(experimented.stats.attack, Math.min(45, hound.stats.attack + strain.attackBonus));
  assert.equal(experimented.stats.armor, Math.min(14, hound.stats.armor + strain.armorBonus));
  assert.equal(experimented.stats.maxHp, Math.min(170, hound.stats.maxHp + strain.hpBonus));

  const look = beastAppearance(experimented);
  assert.equal(look.strainId, strain.id);
  assert.equal(look.strainName, strain.name);
  assert.equal(look.furColor, strain.furColor, 'strain overrides fur palette');
  assert.equal(look.hornCount, strain.hornCount);
  assert.equal(look.bonePlates, true);
  assert.equal(look.spikes, true);
  assert.ok(look.scale > 1, 'experimental stock visibly grows');
}],
  ['runBeastExperiment refuses untamed, unknown, repeated and unaffordable attempts', () => {
  const base = rich();
  const wild = base.pets.find((b) => b.id === 'beast_caspian_panther')!;
  assert.equal(runBeastExperiment(base, wild.id, 'crimson_colossus').ok, false, 'untamed stock refused');
  assert.equal(runBeastExperiment(base, 'nope', 'crimson_colossus').ok, false, 'unknown beast refused');

  const { state } = tamedBeast('beast_molossian_hound');
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  assert.equal(runBeastExperiment(state, hound.id, 'not_a_strain').ok, false, 'unknown strain refused');
  const poor = { ...state, dinarii: 10 };
  const refused = runBeastExperiment(poor, hound.id, 'crimson_colossus');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor, 'refusal returns the campaign untouched');

  const once = runBeastExperiment(state, hound.id, 'crimson_colossus');
  assert.equal(once.ok, true);
  const twice = runBeastExperiment(once.state, hound.id, 'crimson_colossus');
  assert.equal(twice.ok, false, 'one attempt per strain per beast');
  assert.match(twice.message, /already bears/i);
}],
  ['experimental strains never claw back spliced stats above their ceilings', () => {
  const { state } = tamedBeast('beast_molossian_hound');
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const spliced: CampaignState = {
    ...state,
    pets: state.pets.map((b) =>
      b.id === hound.id
        ? { ...b, stats: { ...b.stats, attack: 44, armor: 13, maxHp: 168 }, mutations: ['genetic_splice'] }
        : b
    ),
  };
  const res = runBeastExperiment(spliced, hound.id, 'crimson_colossus');
  assert.equal(res.ok, true, res.message);
  const out = res.state.pets.find((b) => b.id === hound.id)!;
  assert.ok(out.stats.attack >= 44 && out.stats.attack <= 45, `attack ${out.stats.attack}`);
  assert.ok(out.stats.armor >= 13 && out.stats.armor <= 14, `armor ${out.stats.armor}`);
  assert.ok(out.stats.maxHp >= 168 && out.stats.maxHp <= 170, `hp ${out.stats.maxHp}`);
  assert.ok(out.mutations?.includes('genetic_splice'), 'prior mutations survive');
}],
  ['a strain is inherited by cross-breeding and copied by cloning', () => {
  const { state } = tamedBeast('beast_molossian_hound');
  const hound = state.pets.find((b) => b.id === 'beast_molossian_hound')!;
  const upgraded = runBeastExperiment(state, hound.id, 'void_oracle').state;
  const partner = upgraded.pets.find((b) => b.id === 'beast_caspian_panther')!;
  const bred = crossBreedBeasts(
    { ...upgraded, pets: upgraded.pets.map((b) => (b.id === partner.id ? { ...b, tamed: true } : b)) },
    hound.id,
    partner.id
  );
  assert.equal(bred.ok, true, bred.message);
  const chimera = bred.state.pets[bred.state.pets.length - 1];
  assert.equal(beastStrainOf(chimera)?.id, 'void_oracle', 'progeny keeps the parent strain phenotype');
  assert.equal(beastAppearance(chimera).strainId, 'void_oracle');
  assert.ok(beastAppearance(chimera).extraEyes && beastAppearance(chimera).extraEyes! > 0);

  const lab: CampaignState = {
    ...upgraded,
    researchedTechs: ['genetic_splicing'],
    energyStockpile: 200,
  };
  const cloned = cloneBeast(lab, hound.id);
  assert.equal(cloned.ok, true, cloned.message);
  const copy = cloned.state.pets[cloned.state.pets.length - 1];
  assert.equal(beastStrainOf(copy)?.id, 'void_oracle', 'the vat copy wears the same strain');
  assert.equal(copy.mutations?.includes('strain_void_oracle'), true);
}],
  ['humiliation helpers scale by Imperator mood and clamp at three rigs', () => {
  assert.deepEqual(HUMILIATION_FAVOR_BY_MOOD, { benevolent: -1, pragmatic: 1, sadistic: 3 });
  assert.deepEqual(HUMILIATION_CROWD_ECHO_BY_MOOD, { benevolent: 0, pragmatic: 1, sadistic: 2 });

  assert.equal(humiliationImperatorFavor({ humiliation: true }, -60), -1);
  assert.equal(humiliationImperatorFavor({ humiliation: true }, 0), 1);
  assert.equal(humiliationImperatorFavor({ humiliation: true }, 60), 3);
  assert.equal(humiliationImperatorFavor({ humiliation: 9 }, 60), 9, 'rigs clamp at three');
  assert.equal(humiliationImperatorFavor({ humiliation: false }, 60), 0);
  assert.equal(humiliationImperatorFavor(undefined, 60), 0);
  assert.equal(humiliationImperatorFavor({ humiliation: 0 }, 60), 0);

  assert.equal(humiliationCrowdEcho({ humiliation: true }, -60), 2);
  assert.equal(humiliationCrowdEcho({ humiliation: true }, 0), 3);
  assert.equal(humiliationCrowdEcho({ humiliation: true }, 60), 4);
  assert.equal(humiliationCrowdEcho({ humiliation: 9 }, 60), 8, 'min(6, 3×2) + sadistic echo 2');
  assert.equal(humiliationCrowdEcho({ humiliation: false }, 60), 0);
  assert.equal(humiliationCrowdEcho(undefined, 60), 0);
}],
  ['a graded humiliation victory pays the mood-scaled echo once and moves throne favour', () => {
  const campaign = gearedArenaCampaign(60);
  const combat = {
    ...createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    phase: 'victory' as const,
    turn: 8,
    enemiesDefeated: 2,
  };
  const grade = gradeBout({ combat, campaign, events: [], interventions: [] });
  assert.ok(grade.humiliationLine, 'the card carries the throne reaction');
  assert.equal(grade.humiliationFavor, 3, 'sadistic throne +3 per humiliation rig');
  assert.equal(grade.humiliationEcho, 4, 'one rig echo 2 + sadistic +2');
  const baseOutcome = buildCombatOutcome(combat, campaign);
  assert.equal(baseOutcome.gear?.humiliation, true);
  const outcome = { ...baseOutcome, spectacle: grade.spectacle, spectacleGrade: grade };
  const settled = applyCombatOutcome(campaign, outcome);
  assert.equal(settled.imperatorArenaFavor, 3, 'sadistic Imperator rewards the shaming');
  assert.equal(settled.arenaRecord?.humiliations, 2, 'the humiliation is booked once');
  // Band fervor + the echo are both folded into grade.fervorDelta exactly once.
  const afterCircuit = normalizeArenaRecord(settled.arenaRecord).crowdFervor;
  assert.equal(afterCircuit, Math.min(100, 30 + grade.fervorDelta));
}],
  ['benevolent thrones punish humiliation, pragmatic ones shrug at the gate', () => {
  const campaign = gearedArenaCampaign(-60);
  const combat = {
    ...createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    phase: 'victory' as const,
    turn: 8,
    enemiesDefeated: 2,
  };
  const grade = gradeBout({ combat, campaign, events: [], interventions: [] });
  assert.equal(grade.humiliationFavor, -1);
  assert.equal(grade.humiliationEcho, 2);
  const settled = applyCombatOutcome(campaign, {
    ...buildCombatOutcome(combat, campaign),
    spectacle: grade.spectacle,
    spectacleGrade: grade,
  });
  assert.equal(settled.imperatorArenaFavor, -1, 'a benevolent throne disapproves');

  const pragmatic = gearedArenaCampaign(0);
  const pCombat = { ...combat };
  const pGrade = gradeBout({ combat: pCombat, campaign: pragmatic, events: [], interventions: [] });
  assert.equal(pGrade.humiliationFavor, 1);
  assert.equal(pGrade.humiliationEcho, 3);
}],
  ['ungraded legacy outcomes settle the raw humiliation echo once and clamp favour', () => {
  const campaign: CampaignState = { ...gearedArenaCampaign(60), imperatorArenaFavor: 199 };
  const combat = {
    ...createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    phase: 'victory' as const,
    turn: 8,
    enemiesDefeated: 2,
  };
  const outcome = buildCombatOutcome(combat, campaign);
  assert.equal(outcome.spectacleGrade, undefined, 'fixture is an ungraded legacy outcome');
  const settled = applyCombatOutcome(campaign, outcome);
  assert.equal(settled.imperatorArenaFavor, 200, 'favour clamps at 200');
  assert.equal(settled.arenaRecord?.crowdFervor, Math.min(100, 30 + gradeBaseFervor(combat, campaign) + 4));
}],
  ['heirStatVariance is deterministic, bounded −2..+2, and varies by key and stat', () => {
  const values: number[] = [];
  for (let i = 0; i < 40; i += 1) {
    const key = `seed|name_${i}`;
    const v = heirStatVariance(key, 'might');
    assert.ok(Number.isInteger(v) && v >= -2 && v <= 2, `variance ${v} in −2..+2`);
    assert.equal(heirStatVariance(key, 'might'), v, 'same key rolls the same number');
    values.push(v);
  }
  assert.ok(new Set(values).size >= 4, 'different seeds reach several outcomes');
  const perStat = new Set(
    ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'].map((stat) =>
      heirStatVariance('same_seed', stat)
    )
  );
  assert.ok(perStat.size >= 2, 'stats roll independently within the same birth');
}],
  ['welcomeHeir rolls varied main stats while Fortune stays the parental average', () => {
  let campaign = marriedCampaign();
  const signatures = new Set<string>();
  for (let i = 0; i < 12; i += 1) {
    const res = welcomeHeir(campaign, `Child ${i}`, 'Jurisprudence');
    assert.equal(res.ok, true, res.message);
    const heir = res.state.dynasty.heirs[res.state.dynasty.heirs.length - 1];
    const expectedLuck = Math.max(
      3,
      Math.min(
        12,
        Math.round(((campaign.characterStats.luck ?? 6) + (campaign.autonomousAgents[0]?.stats?.luck ?? 6)) / 2)
      )
    );
    assert.equal(heir.stats.luck, expectedLuck, 'Fortune is untouched by birth dice');
    for (const stat of ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'] as const) {
      assert.ok(Number.isInteger(heir.stats[stat]));
      assert.ok(heir.stats[stat] >= 3 && heir.stats[stat] <= 12, `${stat} stays clamped 3–12`);
    }
    signatures.add(
      ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience']
        .map((stat) => heir.stats[stat as keyof typeof heir.stats])
        .join(',')
    );
    const repeat = welcomeHeir(campaign, `Child ${i}`, 'Jurisprudence');
    const again = repeat.state.dynasty.heirs[repeat.state.dynasty.heirs.length - 1];
    assert.deepEqual(heir.stats, again.stats, 'same birth inputs reproduce the same stats');
    // Wave 102 — birth dice are name-independent (keyed by birthOrdinal), so
    // variation must come from successive births, not from renaming one campaign.
    campaign = res.state;
  }
  assert.ok(signatures.size >= 2, `heir main stats vary across births (${signatures.size} profiles)`);
}],
  ['buildArticulatedBeast renders monstrous strains with extra geometry and asymmetry', () => {
  const strain = getBeastStrain('crimson_colossus')!;
  const rig = buildArticulatedBeast({
    archetype: 'arena_lion',
    furColor: strain.furColor,
    bardingColor: strain.bardingColor,
    eyeColor: strain.eyeColor,
    scale: 1.2,
    hasMane: true,
    hasHorns: true,
    hornCount: strain.hornCount,
    extraEyes: 4,
    spikes: strain.spikes,
    tusks: true,
    bonePlates: strain.bonePlates,
    mandibles: strain.mandibles,
    asymmetry: 0.2,
    hornColor: 0xf2e6c8,
    emissiveColor: strain.emissiveColor,
    emissiveIntensity: strain.emissiveIntensity,
  });
  assert.ok(countNamed(rig.root, 'horn') >= 4, `four horns (${countNamed(rig.root, 'horn')})`);
  assert.equal(countNamed(rig.root, 'extra_eye'), 4, 'extra eyes climb the brow');
  assert.ok(countNamed(rig.root, 'spine_spike') >= 5, 'spikes along the spine');
  assert.ok(countNamed(rig.root, 'shoulder_spike') >= 2, 'shoulder spikes');
  assert.equal(countNamed(rig.root, 'tusk'), 2);
  assert.ok(countNamed(rig.root, 'bone_plate') >= 4, 'bone plate armour');
  assert.equal(countNamed(rig.root, 'brow_plate'), 1);
  assert.ok(Math.abs(rig.parts.torso.rotation.z) > 0, 'asymmetry lopsides the torso');
  assert.ok(rig.parts.beastLegs?.length === 4, 'quadruped rig intact');

  const box = new THREE.Box3().setFromObject(rig.root);
  assert.ok(Math.abs(box.min.y) < 1e-3, `monstrous rig still grounded (min.y ${box.min.y})`);
  rig.dispose();
}],
  ['Wave 43 laboratory and menagerie render their new lighting and ritual set-pieces', () => {
  const lab = readFileSync(join(process.cwd(), 'src/components/BeastBreeding3D.tsx'), 'utf8');
  assert.match(lab, /labRim = new THREE\.DirectionalLight/, 'laboratory rim light');
  assert.match(lab, /sigil\.name = 'lab_summoning_sigil'/, 'summoning sigil');
  assert.match(lab, /core\.name = 'lab_vat_core'/, 'glowing vat core');
  assert.match(lab, /cap\.name = 'lab_vat_ring'/, 'metal vat rings');
  assert.match(lab, /sigil\.rotation\.z = elapsed \* 0\.45/, 'sigil turns over time');
  assert.match(lab, /progenyColors\.strainName/, 'progeny overlay names the strain');
  assert.match(lab, /vatMat\.emissiveIntensity = 0\.8 \+ Math\.sin/, 'vats breathe');

  const zoo = readFileSync(join(process.cwd(), 'src/components/BeastZoo3D.tsx'), 'utf8');
  assert.match(zoo, /col\.name = 'zoo_colonnade_column'/, 'marble colonnade');
  assert.match(zoo, /lantern\.name = 'zoo_pen_lantern'/, 'pen lanterns');
  assert.match(zoo, /aura\.name = 'zoo_strain_aura'/, 'strain aura rings');
  assert.match(zoo, /new THREE\.PointLight\(0xffb45a, 0\.9, 10, 1\.5\)/, 'warm lantern light');
  assert.match(zoo, /camera\.position\.x = Math\.sin\(elapsed \* 0\.06\) \* 2\.4/, 'slow camera drift');
  assert.match(zoo, /aura\.mat\.emissiveIntensity = 1\.1 \+ Math\.sin/, 'aura pulse');
}],
  ['void and carrion strains add their signature mandibles and eyes', () => {
  const rig = buildArticulatedBeast({
    archetype: 'panther',
    scale: 1.1,
    hasHorns: true,
    hornCount: 2,
    extraEyes: 6,
    mandibles: true,
    asymmetry: 0.35,
  });
  assert.equal(countNamed(rig.root, 'extra_eye'), 6);
  assert.equal(countNamed(rig.root, 'mandible'), 2);
  assert.equal(countNamed(rig.root, 'mandible_tip'), 2);
  assert.ok(rig.parts.head.position.x > 0, 'asymmetric head offset');
  rig.dispose();
}],
];





// ---------------------------------------------------------------------------
// Pillar 2 — Humiliations that please the crowd and the Imperator
// ---------------------------------------------------------------------------


function gearedArenaCampaign(wickedness: number): CampaignState {
  const base = rich();
  const petId = 'beast_molossian_hound';
  const record = normalizeArenaRecord(base.arenaRecord);
  return {
    ...base,
    imperatorWickedness: wickedness,
    imperatorArenaFavor: 0,
    arenaArmory: ['diaper_of_shame'],
    arenaWeaponLoadouts: { [`beast:${petId}`]: 'diaper_of_shame' },
    arenaRecord: normalizeArenaRecord({
      ...record,
      crowdFervor: 30,
      crowdBoredom: 10,
      humiliations: 1,
    }),
    pets: base.pets.map((b) => (b.id === petId ? { ...b, tamed: true } : b)),
  };
}




function gradeBaseFervor(
  combat: Parameters<typeof gradeBout>[0]['combat'],
  campaign: CampaignState
): number {
  const grade = gradeBout({ combat, campaign, events: [], interventions: [] });
  // Remove this card's humiliation echo to recover the plain band delta.
  return grade.fervorDelta - (grade.humiliationEcho ?? 0);
}

// ---------------------------------------------------------------------------
// Pillar 3 — Random heir main stats
// ---------------------------------------------------------------------------


function marriedCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const spouse = {
    id: 'agent_livia',
    name: 'Livia-Secunda',
    stats: { might: 5, agility: 5, intellect: 8, charisma: 9, cunning: 6, resilience: 6, luck: 8 },
  } as unknown as AutonomousAgent;
  return {
    ...base,
    dinarii: 1000,
    autonomousAgents: [spouse],
    dynasty: {
      ...base.dynasty,
      spouseAgentId: spouse.id,
      spouseName: spouse.name,
      marriedCycle: base.cycle,
    },
  };
}


// ---------------------------------------------------------------------------
// Pillar 4 — Monstrous 3D geometry
// ---------------------------------------------------------------------------


// ---------------------------------------------------------------------------
// Pillar 5 — Graphics polish
// ---------------------------------------------------------------------------



test('wave43StrainsAndHumiliations.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave43StrainsAndHumiliations.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
