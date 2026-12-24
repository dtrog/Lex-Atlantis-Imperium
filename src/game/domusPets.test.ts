// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createInitialCampaign } from './strategyEngine';
import { domusPet, domusPets, dosePet, lastPetDose, servePetAlcohol } from './domusPets';
import type { BeastCompanion, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const base = (over: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['domusPets lists only tamed companions; wild beasts stay in the pens', () => {
  const campaign = base();
  const names = domusPets(campaign).map((p) => p.id);
  assert.ok(names.includes('beast_molossian_hound'));
  assert.ok(!names.includes('beast_caspian_panther'));
  assert.equal(domusPet(campaign, 'beast_molossian_hound')?.name, 'Brutus (Molossian War Hound)');
  assert.equal(domusPet(campaign, 'beast_caspian_panther'), undefined);
}],
  ['servePetAlcohol spends a tavern stock, raises loyalty and refuses an empty cellar', () => {
  const campaign = base();
  const hound = domusPet(campaign, 'beast_molossian_hound')!;
  const stock = campaign.tavernState!.stock;
  const res = servePetAlcohol(campaign, hound.id);
  assert.equal(res.ok, true);
  assert.match(res.message, /laps at the bowl/);
  assert.equal(res.state.tavernState!.stock, stock - 1);
  assert.equal(domusPet(res.state, hound.id)!.loyalty, Math.min(100, hound.loyalty + 4));
  // the original campaign is untouched
  assert.equal(campaign.tavernState!.stock, stock);
  assert.equal(domusPet(campaign, hound.id)!.loyalty, hound.loyalty);

  const dry = base({ tavernState: { ...campaign.tavernState!, stock: 0 } });
  const refused = servePetAlcohol(dry, hound.id);
  assert.equal(refused.ok, false);
  assert.match(refused.message, /cellar is empty/);
  assert.equal(refused.state, dry);

  const noPet = servePetAlcohol(campaign, 'beast_completely_made_up');
  assert.equal(noPet.ok, false);
  assert.match(noPet.message, /not part of the household/);
}],
  ['dosePet spends vice stock, records the dose and applies the substance effect', () => {
  const campaign = base();
  const hound = domusPet(campaign, 'beast_molossian_hound')!;
  const somaBefore = campaign.viceState!.substances.soma.stock;
  const soma = dosePet(campaign, hound.id, 'soma');
  assert.equal(soma.ok, true);
  assert.match(soma.message, /given the Soma/);
  assert.equal(soma.state.viceState!.substances.soma.stock, somaBefore - 1);
  assert.equal(domusPet(soma.state, hound.id)!.loyalty, Math.min(100, hound.loyalty + 5));
  assert.deepEqual(domusPet(soma.state, hound.id)!.dosed, [{ substance: 'soma', cycle: campaign.cycle }]);
  assert.equal(lastPetDose(domusPet(soma.state, hound.id)!), `Soma · cycle ${campaign.cycle}`);

  const dustReady = base({
    viceState: {
      ...campaign.viceState!,
      substances: {
        ...campaign.viceState!.substances,
        dust: { ...campaign.viceState!.substances.dust, stock: 3 },
      },
    },
  });
  const dustBefore = dustReady.viceState!.substances.dust.stock;
  const dust = dosePet(dustReady, hound.id, 'dust');
  assert.equal(dust.ok, true);
  assert.equal(dust.state.viceState!.substances.dust.stock, dustBefore - 1);
  assert.equal(domusPet(dust.state, hound.id)!.stats.attack, hound.stats.attack + 1);
  assert.equal(domusPet(dust.state, hound.id)!.loyalty, Math.max(0, hound.loyalty - 3));
}],
  ['dosePet refuses missing stock, missing vice den and untamed beasts without mutating', () => {
  const campaign = base();
  const hound = domusPet(campaign, 'beast_molossian_hound')!;
  const empty = base({
    viceState: {
      ...campaign.viceState!,
      substances: { ...campaign.viceState!.substances, soma: { ...campaign.viceState!.substances.soma, stock: 0 } },
    },
  });
  const refused = dosePet(empty, hound.id, 'soma');
  assert.equal(refused.ok, false);
  assert.match(refused.message, /No Soma left/);
  assert.equal(refused.state, empty);

  const wild = dosePet(campaign, 'beast_caspian_panther', 'soma');
  assert.equal(wild.ok, false);
  assert.match(wild.message, /not part of the household/);
}],
  ['the Domus hub exposes the pet card, serve and per-substance dose buttons', () => {
  const ui = readFileSync(new URL('../components/HouseholdHubPanel.tsx', import.meta.url), 'utf8');
  assert.ok(ui.includes('data-testid="domus-pets"'));
  assert.ok(ui.includes('data-testid={`domus-pet-${pet.id}`}'));
  assert.ok(ui.includes('data-testid={`domus-pet-serve-${pet.id}`}'));
  assert.ok(ui.includes('data-testid={`domus-pet-dose-${pet.id}-${id}`}'));
  assert.ok(ui.includes('domusPets(campaign)'));
  assert.ok(ui.includes('servePetAlcohol(campaign, pet.id)'));
  assert.ok(ui.includes('dosePet(campaign, pet.id, id)'));
}],
  ['lastPetDose and dosePet survive a non-array dosed from a hand-edited state', () => {
  const campaign = base();
  const hound = domusPet(campaign, 'beast_molossian_hound')!;
  const raw = {
    ...hound,
    id: 'pet_raw_dose',
    name: 'Raw Doses',
    tamed: true,
    dosed: 'garbage',
  } as unknown as BeastCompanion;

  assert.equal(lastPetDose(raw), null);
  const state = base({ pets: [raw] });
  const res = dosePet(state, 'pet_raw_dose', 'soma');
  assert.equal(res.ok, true);
  assert.deepEqual(res.state.pets[0].dosed, [{ substance: 'soma', cycle: state.cycle }]);
  assert.equal(lastPetDose(res.state.pets[0]!), `Soma · cycle ${state.cycle}`);
}],
];






test('domusPets.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'domusPets.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
