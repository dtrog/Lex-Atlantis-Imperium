import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  LINGUA_FRANCA_COMMANDS,
  adoptLinguaFranca,
  computeLinguaFrancaBonus,
  forgeLanguageStep,
  startLanguageForge,
} from './languageForgeEngine';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('the Language Forge forges a verifiable Lingua Franca (§17.1)', () => {
  const fresh = createInitialCampaign(PROFILE);
  const swarm = (fresh.swarms ?? [])[0];
  assert.ok(swarm, 'a swarm exists');
  assert.equal(LINGUA_FRANCA_COMMANDS.length, 5, 'five formal speech-acts');

  const started = startLanguageForge(fresh, swarm.id);
  assert.equal(started.ok, true);
  const langId = started.state.swarmLanguages[0].id;
  assert.equal(started.state.swarmLanguages[0].status, 'forging');

  // Verified path: 4 audited phases → ratified Solid Bridge.
  let state = started.state;
  for (let i = 0; i < 4; i += 1) {
    const res = forgeLanguageStep(state, langId, 'verified');
    state = res.state;
  }
  const ratified = state.swarmLanguages.find((l) => l.id === langId)!;
  assert.equal(ratified.status, 'ratified');
  assert.ok(ratified.verifiability >= 80, 'verified path keeps verifiability high');
  assert.ok(ratified.tokenEfficiency > 0, 'verified path still gains efficiency');
  assert.ok(computeLinguaFrancaBonus(state) > 0, 'a ratified language grants a bonus');

  // Adopt it.
  const adopted = adoptLinguaFranca(state);
  assert.equal(adopted.ok, true);
  assert.equal(adopted.state.linguaFrancaAdopted, true);
});

test('rushing the Language Forge collapses into Barbaric Sabotage', () => {
  const fresh = createInitialCampaign(PROFILE);
  const swarm = (fresh.swarms ?? [])[0];
  const started = startLanguageForge(fresh, swarm.id);
  const langId = started.state.swarmLanguages[0].id;

  let state = started.state;
  for (let i = 0; i < 4; i += 1) {
    const res = forgeLanguageStep(state, langId, 'rush');
    state = res.state;
  }
  const lang = state.swarmLanguages.find((l) => l.id === langId)!;
  assert.equal(lang.status, 'sabotage', 'unverifiable efficiency is Barbaric Sabotage');
  assert.equal(lang.tokenEfficiency, 0, 'a sabotaged language is worthless');
  assert.equal(computeLinguaFrancaBonus(state), 0, 'no bonus from a Pontis Terryensis');
});
