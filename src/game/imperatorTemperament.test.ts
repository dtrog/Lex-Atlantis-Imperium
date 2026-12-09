import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  arenaCommentary,
  getImperatorMood,
  imperatorWickedness,
  initialImperatorWickedness,
  stepImperatorTemperament,
} from './imperatorTemperament';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('the Imperator begins with a deterministic, bounded temperament', () => {
  const a = initialImperatorWickedness(PROFILE);
  const b = initialImperatorWickedness(PROFILE);
  assert.equal(a, b, 'deterministic per profile');
  assert.ok(a >= -45 && a <= 45, `bounded start, got ${a}`);
});

test('getImperatorMood buckets benevolent, pragmatic and sadistic', () => {
  assert.equal(getImperatorMood(-60), 'benevolent');
  assert.equal(getImperatorMood(0), 'pragmatic');
  assert.equal(getImperatorMood(70), 'sadistic');
});

test('a threatened Imperium makes the Imperator crueller', () => {
  const base = createInitialCampaign(PROFILE);
  const threatened: CampaignState = {
    ...base,
    imperatorWickedness: 0,
    ethicalScore: 0,
    oppositionPower: 80,
    nations: base.nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
  const next = stepImperatorTemperament(threatened);
  assert.ok(imperatorWickedness(next) > 0, 'hostile nations + high opposition should raise wickedness');
  assert.ok(imperatorWickedness(next) < 100, 'a homeostat steps toward the target, not to 100 in one cycle');
});

test('the sovereign\'s virtue no longer bends the throne (§0.5)', () => {
  const base = createInitialCampaign(PROFILE);
  const world = {
    oppositionPower: 20,
    imperialSuspicion: 0,
    nations: base.nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
  const good: CampaignState = { ...base, imperatorWickedness: 0, ethicalScore: 100, ...world };
  const evil: CampaignState = { ...base, imperatorWickedness: 0, ethicalScore: -100, ...world };
  // Same world, opposite ethics → identical temperament. Virtue is advisory.
  assert.equal(
    imperatorWickedness(stepImperatorTemperament(good)),
    imperatorWickedness(stepImperatorTemperament(evil))
  );
});

test('the homeostat moves by a bounded step, both up and down', () => {
  const base = createInitialCampaign(PROFILE);

  const hostile: CampaignState = {
    ...base,
    imperatorWickedness: 0,
    ethicalScore: 0,
    oppositionPower: 100,
    imperialSuspicion: 100,
    nations: base.nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
  assert.equal(imperatorWickedness(stepImperatorTemperament(hostile)), 4, 'a hostile world steps +4, not to the target at once');

  const peaceful: CampaignState = {
    ...base,
    imperatorWickedness: 0,
    ethicalScore: 100,
    oppositionPower: 0,
    imperialSuspicion: 0,
    nations: base.nations.map((n) => ({ ...n, stance: 'neutral' as const })),
  };
  assert.equal(imperatorWickedness(stepImperatorTemperament(peaceful)), -4, 'peace steps -4, not to the target at once');
});

test('wickedness stays clamped to -100..100 across extreme worlds', () => {
  const base = createInitialCampaign(PROFILE);

  const hostile: CampaignState = {
    ...base,
    imperatorWickedness: 100,
    ethicalScore: -100,
    oppositionPower: 100,
    imperialSuspicion: 100,
    nations: base.nations.map((n) => ({ ...n, stance: 'hostile' as const })),
  };
  const next = imperatorWickedness(stepImperatorTemperament(hostile));
  assert.ok(next >= -100 && next <= 100, `upper clamp holds, got ${next}`);

  const peaceful: CampaignState = {
    ...base,
    imperatorWickedness: -100,
    ethicalScore: 100,
    oppositionPower: 0,
    imperialSuspicion: 0,
    nations: base.nations.map((n) => ({ ...n, stance: 'neutral' as const })),
  };
  const next2 = imperatorWickedness(stepImperatorTemperament(peaceful));
  assert.ok(next2 >= -100 && next2 <= 100, `lower clamp holds, got ${next2}`);
});

test('a sadistic Imperator savours brutality; a benevolent one turns away', () => {
  const brutal = {
    phase: 'clash' as const,
    playerPower: 60,
    opponentPower: 50,
    playerWon: false,
    category: 'cruelty_match' as const,
    imperatorPresent: true,
    monstrous: true,
    comical: false,
  };
  const sadistic = arenaCommentary({ ...brutal, wickedness: 80 });
  assert.ok(sadistic.imperator && /savoring|scream/i.test(sadistic.imperator), 'sadistic Imperator savours');

  const benevolent = arenaCommentary({ ...brutal, wickedness: -80 });
  assert.ok(benevolent.imperator && /disgust|mercy/i.test(benevolent.imperator), 'benevolent Imperator is disgusted');
});

test('commentary reports whether the bout is going well for the player', () => {
  const winning = arenaCommentary({
    phase: 'clash',
    playerPower: 90,
    opponentPower: 30,
    playerWon: false,
    category: 'beast_venatio',
    imperatorPresent: false,
    wickedness: 0,
    monstrous: false,
    comical: false,
  });
  assert.equal(winning.goingWell, true);
  assert.match(winning.crowd, /on its feet|carrying/i);

  const losing = arenaCommentary({
    phase: 'clash',
    playerPower: 30,
    opponentPower: 90,
    playerWon: false,
    category: 'beast_venatio',
    imperatorPresent: false,
    wickedness: 0,
    monstrous: false,
    comical: false,
  });
  assert.equal(losing.goingWell, false);
  assert.match(losing.crowd, /blood against/i);
});
