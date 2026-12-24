// @consolidated-by scripts/consolidate-tests.mjs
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Language Forge forges a verifiable Lingua Franca (§17.1)', () => {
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
}],
  ['rushing the Language Forge collapses into Barbaric Sabotage', () => {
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
}],
  ['a corrupt language record cannot poison the bonus or crash the forge', () => {
  const fresh = createInitialCampaign(PROFILE);
  const swarm = (fresh.swarms ?? [])[0];
  const started = startLanguageForge(fresh, swarm.id);
  const langId = started.state.swarmLanguages[0].id;

  // Hand-edited/imported records: NaN efficiency and a missing lexicon.
  const forged = {
    ...started.state,
    swarmLanguages: started.state.swarmLanguages.map((lang) =>
      lang.id === langId
        ? { ...lang, tokenEfficiency: Number.NaN, progress: Number.NaN, lexicon: undefined as unknown as typeof lang.lexicon }
        : lang
    ),
  };

  assert.ok(Number.isFinite(computeLinguaFrancaBonus(forged)), 'bonus math stays finite');

  // A *ratified* record with a forged NaN efficiency must not poison the bonus.
  const brokenRatified = {
    ...forged,
    swarmLanguages: [
      { ...forged.swarmLanguages.find((l) => l.id === langId)!, status: 'ratified' as const, tokenEfficiency: Number.NaN },
    ],
  };
  const bonus = computeLinguaFrancaBonus(brokenRatified);
  assert.ok(Number.isFinite(bonus), 'a forged ratified efficiency yields a finite bonus');
  assert.equal(bonus, 0, 'the corrupt efficiency contributes nothing');

  let state = forged;
  for (let i = 0; i < 4; i += 1) {
    state = forgeLanguageStep(state, langId, 'verified').state;
  }
  const lang = state.swarmLanguages.find((l) => l.id === langId)!;
  assert.equal(lang.status, 'ratified', 'a finite forge still ratifies after four audited phases');
  assert.ok(lang.lexicon.length >= LINGUA_FRANCA_COMMANDS.length, 'the canonical speech-acts are restored');
}],
];



test('languageForgeEngine.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'languageForgeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
