// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTA_DIURNA_HEADLINE_MAX,
  newestActaChronicle,
  verdictActa,
  type VerdictActaInput,
} from './actaDiurna';
import { advanceArenaShow, startArenaShow } from './arenaShow';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { computePublicMood } from './npcSentiment';
import { addPropagandaBelief, verdictBeliefDelta } from './propagandaEngine';
import { spectacleVerdict } from './spectacleInterventions';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import type { CampaignState, CombatState, CombatVisualEvent, SpectacleVerdict } from './types';

const PROFILE = {
  name: 'Verdict Propaganda Test',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

/** Fresh campaign with one heir — the spectator child_ludus card needs one to watch. */
function freshCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const heir = {
    id: 'heir_verdict_propaganda',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: true,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
  };
  return { ...base, dynasty: { ...base.dynasty, heirs: [heir] } };
}

function victoryCombat(campaign: CampaignState, events: CombatVisualEvent[] = []): CombatState {
  const heir = campaign.dynasty.heirs[0];
  const base = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'child_ludus' as const,
      fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
    },
  });
  return {
    ...base,
    crowdDemand: undefined,
    phase: 'victory' as const,
    units: base.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
    boutEvents: events,
  };
}

const VERDICTS: SpectacleVerdict[] = ['slay', 'spare', 'humiliate'];
const EXPECTED_DELTA: Record<SpectacleVerdict, { trust: number; fear: number; resentment: number }> = {
  slay: { trust: 0, fear: 2, resentment: 0 },
  spare: { trust: 2, fear: 0, resentment: 0 },
  humiliate: { trust: 0, fear: 0, resentment: 2 },
};
const WANT_PREFIX: Record<SpectacleVerdict, RegExp> = {
  slay: /^The arena claims /,
  spare: /^The sands spare /,
  humiliate: /^The sands mock /,
};

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['verdictActa: three verdicts, three distinct <=140 headlines that each name the victim', () => {
    const input: VerdictActaInput = { fighter: 'Aurelia Vex', victim: 'Decimus Varro' };
    const headlines = VERDICTS.map((verdict) => verdictActa(verdict, input));
    for (let i = 0; i < VERDICTS.length; i += 1) {
      const headline = headlines[i];
      assert.ok(typeof headline === 'string' && headline.length > 0, `${VERDICTS[i]} has a headline`);
      assert.ok(headline!.length <= ACTA_DIURNA_HEADLINE_MAX, `${VERDICTS[i]} headline fits the Acta (${headline!.length})`);
      assert.ok(headline!.includes('Decimus Varro'), `${VERDICTS[i]} headline names the victim`);
      assert.match(headline!, WANT_PREFIX[VERDICTS[i]]);
      assert.doesNotMatch(headline!, /undefined|null|NaN/);
    }
    assert.notEqual(headlines[0], headlines[1]);
    assert.notEqual(headlines[1], headlines[2]);
    assert.notEqual(headlines[0], headlines[2]);

    // Unknown / absent verdict authors nothing.
    assert.equal(verdictActa(undefined, input), null);
    assert.equal(verdictActa(null, input), null);
    assert.equal(verdictActa('', input), null);
    assert.equal(verdictActa('banish', input), null);
    assert.equal(verdictActa('SLAY', input), null);

    // Missing or corrupt names fall back to authored copy, never to "undefined".
    for (const verdict of VERDICTS) {
      const nameless = verdictActa(verdict, { fighter: undefined, victim: null });
      assert.ok(nameless, `${verdict} still authors a headline without names`);
      assert.doesNotMatch(nameless!, /undefined|null|NaN/);
      assert.ok(nameless!.includes('the fallen opponent'));
      const noInput = verdictActa(verdict);
      assert.ok(noInput && noInput.length <= ACTA_DIURNA_HEADLINE_MAX);
    }

    // A pathologically long victim is clipped to fit but still named.
    const longName = 'Maximus ' + 'a'.repeat(120);
    for (const verdict of VERDICTS) {
      const clipped = verdictActa(verdict, { fighter: 'Aurelia Vex', victim: longName });
      assert.ok(clipped && clipped.length <= ACTA_DIURNA_HEADLINE_MAX);
      assert.ok(clipped!.includes(longName.slice(0, 30)), `${verdict} long-name headline still names the victim`);
      assert.ok(clipped!.includes('…'), `${verdict} long-name headline marks the cut name`);
    }
  }],

  ['verdictBeliefDelta: slay fear +2, spare trust +2, humiliate resentment +2; unknown is null', () => {
    assert.deepEqual(verdictBeliefDelta('slay'), { trust: 0, fear: 2, resentment: 0 });
    assert.deepEqual(verdictBeliefDelta('spare'), { trust: 2, fear: 0, resentment: 0 });
    assert.deepEqual(verdictBeliefDelta('humiliate'), { trust: 0, fear: 0, resentment: 2 });
    assert.equal(verdictBeliefDelta(undefined), null);
    assert.equal(verdictBeliefDelta(null), null);
    assert.equal(verdictBeliefDelta('banish'), null);
    // A caller mutating the returned delta cannot poison the shared map.
    const first = verdictBeliefDelta('slay');
    first!.fear = 99;
    assert.equal(verdictBeliefDelta('slay')!.fear, 2);
  }],

  ['real thumb -> settlement: one Acta act with the verdictActa wording, one belief move, mood follows', () => {
    for (const choice of VERDICTS) {
      const campaign = freshCampaign();
      const combat = victoryCombat(campaign);
      const fallen = combat.units.filter((u) => u.faction === 'enemy');
      assert.ok(fallen.length > 0, 'the card has fallen enemies');
      const heir = campaign.dynasty.heirs[0];
      const chronicleBefore = (campaign.polityChronicle ?? []).length;
      const beliefBefore = campaign.propagandaBelief;
      assert.equal(beliefBefore, undefined, 'the fresh campaign has no belief register');

      const thumb = spectacleVerdict(campaign, combat, choice);
      assert.equal(thumb.ok, true, thumb.message);
      assert.equal(thumb.combat.spectacleVerdict, choice);

      // The thumb itself does not move belief: that happens once, at settlement.
      assert.deepEqual(thumb.campaign.propagandaBelief, beliefBefore);
      assert.equal((thumb.campaign.polityChronicle ?? []).length, chronicleBefore + 1, 'the thumb posts one act');

      const props = choice === 'humiliate' ? (thumb.combat.spectacleHumiliations ?? []) : [];
      const expectedAct = verdictActa(choice, {
        fighter: heir.name,
        victim: fallen[0].name,
        propLabel: props[0]?.propLabel,
        others: fallen.length - 1,
      });
      assert.ok(expectedAct, 'verdictActa authors the act');
      assert.equal((thumb.campaign.polityChronicle ?? [])[0]?.headline, expectedAct, 'the thumb posts the verdictActa wording');
      assert.ok(expectedAct!.includes(fallen[0].name), 'the act names the fallen victim');

      const outcome = buildCombatOutcome(thumb.combat, thumb.campaign);
      assert.equal(outcome.spectacleVerdict, choice, 'the outcome carries the verdict');
      const next = applyCombatOutcome(thumb.campaign, outcome);

      // Exactly ONE chronicle entry for the verdict: settlement does not re-post.
      assert.equal((next.polityChronicle ?? []).length, chronicleBefore + 1, `${choice}: no second chronicle entry at settlement`);
      const newest = newestActaChronicle(next);
      assert.ok(newest, `${choice}: the Acta board has a newest act`);
      assert.ok(newest!.headline.includes(fallen[0].name), `${choice}: the board's newest act names the victim`);
      assert.equal(newest!.headline, expectedAct, `${choice}: the board prints the verdictActa headline`);
      assert.doesNotMatch(newest!.headline, /undefined|null|NaN/);
      assert.equal((next.arenaVerdictHistory ?? []).length, 1, `${choice}: one verdict history row`);

      // One belief move, exactly the mapped delta, at settlement only.
      const expectedBelief = {
        trust: 0 + EXPECTED_DELTA[choice].trust,
        fear: 0 + EXPECTED_DELTA[choice].fear,
        resentment: 0 + EXPECTED_DELTA[choice].resentment,
      };
      assert.deepEqual(next.propagandaBelief, expectedBelief, `${choice}: the settlement applies exactly one belief delta`);

      const beforeMood = computePublicMood(thumb.campaign);
      const afterMood = computePublicMood(next);
      // Counterfactual: the settled city with an untouched (zero) belief
      // register. The difference between the two moods is the belief move and
      // nothing else — settlement's other effects are identical on both sides.
      const counterfactualMood = computePublicMood({ ...next, propagandaBelief: { trust: 0, fear: 0, resentment: 0 } });
      if (choice === 'slay') {
        assert.ok(afterMood.fear > beforeMood.fear, 'slay raises the city\'s fear');
        assert.equal(afterMood.fear, counterfactualMood.fear + 2, 'slay moves fear by exactly +2');
        assert.equal(afterMood.trust, counterfactualMood.trust, 'slay does not move trust');
        assert.equal(afterMood.resentment, counterfactualMood.resentment, 'slay does not move resentment');
      } else if (choice === 'spare') {
        assert.ok(afterMood.trust > beforeMood.trust, 'spare raises the city\'s trust');
        assert.equal(afterMood.trust, counterfactualMood.trust + 2, 'spare moves trust by exactly +2');
        assert.equal(afterMood.fear, counterfactualMood.fear, 'spare does not move fear');
        assert.equal(afterMood.resentment, counterfactualMood.resentment, 'spare does not move resentment');
      } else {
        assert.ok(afterMood.resentment > beforeMood.resentment, 'humiliate raises the city\'s resentment');
        assert.equal(afterMood.resentment, counterfactualMood.resentment + 2, 'humiliate moves resentment by exactly +2');
        assert.equal(afterMood.trust, counterfactualMood.trust, 'humiliate does not move trust');
        assert.equal(afterMood.fear, counterfactualMood.fear, 'humiliate does not move fear');
      }
    }
  }],

  ['seeded arena outcome (no thumb): settlement still posts its one act naming the victim and moves belief once', () => {
    const campaign = freshCampaign();
    const combat = victoryCombat(campaign);
    const baseOutcome = buildCombatOutcome(combat, campaign);
    assert.equal(baseOutcome.spectacleVerdict, undefined);
    const seeded = {
      ...baseOutcome,
      spectacleVerdict: 'slay' as const,
      spectatorBout: {
        ...baseOutcome.spectatorBout!,
        victim: { kind: 'unterkind' as const, id: 'seeded_victim', name: 'Decimus Varro' },
      },
    };
    assert.equal(campaign.arenaVerdictHistory, undefined, 'the legacy outcome never went through the thumb');
    const chronicleBefore = (campaign.polityChronicle ?? []).length;
    const next = applyCombatOutcome(campaign, seeded);

    assert.equal((next.polityChronicle ?? []).length, chronicleBefore + 1, 'settlement posts exactly one act');
    const top = (next.polityChronicle ?? [])[0];
    assert.equal(top?.kind, 'arena');
    assert.match(top?.id ?? '', /^arena_verdict_/);
    assert.match(top?.headline ?? '', /^The arena claims Decimus Varro/);
    assert.equal(newestActaChronicle(next)?.headline, top?.headline);
    assert.deepEqual(next.propagandaBelief, { trust: 0, fear: 2, resentment: 0 });
    assert.ok(computePublicMood(next).fear > computePublicMood(campaign).fear, 'the city fears more after the seeded slay');
    assert.equal((next.arenaVerdictHistory ?? []).length, 0, 'settlement does not fabricate a thumb history row');
  }],

  ['W2-PROP-101A — the Trial of the Thumb settles its belief once and keeps its ledger (spare trust +2, humiliate resentment +2)', () => {
  for (const choice of ['spare', 'humiliate'] as const) {
    let campaign = freshCampaign();
    assert.equal(campaign.vetting.arenaTrial, undefined, 'a fresh campaign has not faced the trial');
    let combat = startArenaShow(createCombatEncounter(campaign.nations[0], 'arena_trial', campaign), campaign);
    let elapsedMs = 0;
    while (!combat.arenaShow?.finished && elapsedMs < 25_000) {
      const tick = advanceArenaShow(campaign, combat, 100);
      campaign = tick.campaign;
      combat = tick.combat;
      elapsedMs += 100;
    }
    assert.equal(combat.arenaShow?.finished, true, 'the trial show terminates');
    assert.equal(combat.phase, 'victory', 'the fresh retinue wins the trial');
    const chronicleBefore = (campaign.polityChronicle ?? []).length;
    assert.equal(spectacleVerdict(campaign, combat, 'slay').ok, false, 'the trial still refuses the slay thumb');
    const thumb = spectacleVerdict(campaign, combat, choice);
    assert.equal(thumb.ok, true, thumb.message);
    assert.equal(thumb.campaign.vetting.arenaTrial?.completed, true, 'the thumb records the trial ledger');
    assert.equal(thumb.campaign.vetting.arenaTrial?.verdict, choice === 'spare' ? 'spared' : 'humiliated');
    assert.equal(thumb.campaign.propagandaBelief, undefined, 'the thumb alone still does not move belief');
    assert.equal((thumb.campaign.polityChronicle ?? []).length, chronicleBefore + 1, 'the thumb posts one act');
    assert.match(thumb.campaign.polityChronicle[0]?.id ?? '', /^arena_verdict_/);
    const outcome = buildCombatOutcome(thumb.combat, thumb.campaign);
    assert.equal(outcome.missionType, 'arena_trial');
    assert.equal(outcome.spectacleVerdict, choice, 'the trial outcome carries the verdict');
    const next = applyCombatOutcome(thumb.campaign, outcome);
    assert.deepEqual(
      next.propagandaBelief,
      choice === 'spare' ? { trust: 2, fear: 0, resentment: 0 } : { trust: 0, fear: 0, resentment: 2 },
      `${choice}: the trial verdict settles exactly one belief delta`,
    );
    assert.deepEqual(next.vetting.arenaTrial, thumb.campaign.vetting.arenaTrial, `${choice}: the trial ledger is intact`);
    assert.equal(next.vetting.arenaTrial?.completed, true, 'the trial stays completed after settlement');
    assert.equal((next.polityChronicle ?? []).length, chronicleBefore + 1, `${choice}: settlement posts no second act`);
    assert.equal(
      (next.polityChronicle ?? []).filter((entry) => entry.id.startsWith('arena_verdict_')).length,
      1,
      `${choice}: exactly one arena_verdict_ chronicle entry`,
    );
    assert.equal(newestActaChronicle(next)?.headline, thumb.campaign.polityChronicle[0]?.headline, 'the same act is still the newest on the board');
    assert.equal((next.arenaVerdictHistory ?? []).length, 1, `${choice}: one verdict history row from the thumb`);
    assert.equal(next.dinarii, thumb.campaign.dinarii, `${choice}: the trial takes no purse`);
  }
}],
  ['no verdict (or an unknown one): polityChronicle and propagandaBelief stay byte-identical', () => {
    const campaign: CampaignState = {
      ...freshCampaign(),
      propagandaBelief: { trust: 12, fear: -7, resentment: 3 },
    };
    const combat = victoryCombat(campaign);
    const plain = buildCombatOutcome(combat, campaign);
    assert.equal(plain.spectacleVerdict, undefined);
    const next = applyCombatOutcome(campaign, plain);
    assert.equal(JSON.stringify(next.polityChronicle), JSON.stringify(campaign.polityChronicle), 'chronicle bytes unchanged');
    assert.equal(JSON.stringify(next.propagandaBelief), JSON.stringify(campaign.propagandaBelief), 'belief bytes unchanged');
    assert.deepEqual(next.propagandaBelief, { trust: 12, fear: -7, resentment: 3 });

    const unknown = { ...plain, spectacleVerdict: 'banish' as unknown as SpectacleVerdict };
    const nextUnknown = applyCombatOutcome(campaign, unknown);
    assert.equal(JSON.stringify(nextUnknown.polityChronicle), JSON.stringify(campaign.polityChronicle), 'unknown verdict leaves chronicle bytes unchanged');
    assert.equal(JSON.stringify(nextUnknown.propagandaBelief), JSON.stringify(campaign.propagandaBelief), 'unknown verdict leaves belief bytes unchanged');
  }],

  ['legacy undefined propagandaBelief and near-limit beliefs: no throw, clamped -100..100', () => {
    const fresh = freshCampaign();
    const combat = victoryCombat(fresh);
    const baseOutcome = buildCombatOutcome(combat, fresh);
    const withVerdict = (verdict: SpectacleVerdict) => ({ ...baseOutcome, spectacleVerdict: verdict });

    // Legacy save: no propagandaBelief at all.
    assert.equal(fresh.propagandaBelief, undefined);
    const legacy = applyCombatOutcome(fresh, withVerdict('slay'));
    assert.deepEqual(legacy.propagandaBelief, { trust: 0, fear: 2, resentment: 0 });

    const nearHigh: CampaignState = { ...fresh, propagandaBelief: { trust: 99, fear: 99, resentment: 99 } };
    assert.deepEqual(applyCombatOutcome(nearHigh, withVerdict('slay')).propagandaBelief, { trust: 99, fear: 100, resentment: 99 });

    const nearLow: CampaignState = { ...fresh, propagandaBelief: { trust: -100, fear: -100, resentment: -100 } };
    assert.deepEqual(applyCombatOutcome(nearLow, withVerdict('spare')).propagandaBelief, { trust: -98, fear: -100, resentment: -100 });
    assert.deepEqual(applyCombatOutcome(nearLow, withVerdict('humiliate')).propagandaBelief, { trust: -100, fear: -100, resentment: -98 });

    // Corrupt stored values never produce NaN or escape the clamp.
    const corrupt: CampaignState = {
      ...fresh,
      propagandaBelief: { trust: NaN, fear: 250, resentment: undefined as unknown as number },
    };
    const healed = applyCombatOutcome(corrupt, withVerdict('slay')).propagandaBelief!;
    assert.deepEqual(healed, { trust: 0, fear: 100, resentment: 0 });
    for (const value of Object.values(healed)) {
      assert.ok(Number.isFinite(value) && value >= -100 && value <= 100, 'clamped and finite');
    }

    // The clamp helper itself: undefined current starts at zero, unknown delta is a no-op.
    assert.deepEqual(addPropagandaBelief(undefined, { fear: 2 }), { trust: 0, fear: 2, resentment: 0 });
    assert.deepEqual(addPropagandaBelief({ trust: 5, fear: 5, resentment: 5 }, null), { trust: 5, fear: 5, resentment: 5 });
    assert.deepEqual(addPropagandaBelief({ trust: 120, fear: -120, resentment: 0 }, undefined), { trust: 100, fear: -100, resentment: 0 });
  }],
];

test('arenaPropaganda.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaPropaganda.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) }
  );
});
