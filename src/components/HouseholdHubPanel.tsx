import React, { useEffect, useRef, useState } from 'react';
import { canUseOffice } from '../game/access';
import { canAccessStageFeature } from '../game/progressionGuide';
import type { CampaignState, SubstanceId } from '../game/types';
import {
  brawlHouseholdMember,
  generateHouseholdEvent,
  initialFamilyGoals,
  resolveHouseholdEvent,
} from '../game/familyLifeEngine';
import {
  buyRound,
  buyTavernStock,
  ensureTavern,
  MAX_DRINK_PRICE,
  MIN_DRINK_PRICE,
  serveDrink,
  setDrinkPrice,
  treatAlcoholism,
} from '../game/tavernEngine';
import {
  assignLabWorker,
  bribeViceRegulators,
  buildDrugLab,
  buySubstance,
  consumeSubstance,
  playerWithdrawalEnergyCost,
  sellSubstance,
  substanceLabel,
  treatDrugAddiction,
} from '../game/viceEngine';
import {
  ASCETIC_REWARD_DINARII_CAP,
  ASCETIC_REWARD_DINARII,
  ASCETIC_REWARD_ETHICS,
  OBSERVANCES,
  asceticAuctoritas,
  asceticBenediction,
  asceticStreak,
  asceticTitle,
  canKeepAsceticObservance,
  canKeepObservance,
  keepObservance,
} from '../game/asceticEngine';
import { domusPets, dosePet, lastPetDose, servePetAlcohol } from '../game/domusPets';
import {
  announceDomusCeremony,
  ceremonyForStrike,
  type DomusCeremonyLedgerRow,
} from '../game/domusCeremony';
import { RiteOfConsequence, diffConsequences, type RitePrompt } from './RiteOfConsequence';

interface HouseholdHubPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

const card = 'rounded border border-[#3B322B] bg-[#141118] p-3 space-y-1.5';
const btn = 'px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0] hover:border-[#D4A44A] disabled:opacity-40';
/** The three compounds a commissioned laboratory can be built to refine. */
const LAB_BUILD_OPTIONS: Array<{ id: SubstanceId; description: string }> = [
  { id: 'soma', description: 'For the nerves — cheap, steady demand.' },
  { id: 'nectar', description: 'For the courage — stronger and richer.' },
  { id: 'dust', description: 'For the night you will not remember — the premium compound.' },
];

export const HouseholdHubPanel: React.FC<HouseholdHubPanelProps> = ({ campaign, onUpdate }) => {
  const [notice, setNotice] = useState<string | null>(null);
  const [ritePrompt, setRitePrompt] = useState<RitePrompt | null>(null);
  // The confirmed act must apply to the freshest campaign, not the snapshot
  // taken when the rite opened (preview lines stay derived at open time).
  const campaignRef = useRef(campaign);
  useEffect(() => {
    campaignRef.current = campaign;
  }, [campaign]);
  // Lab staffing selections. Declared above the early return so the hook order
  // stays stable when the panel mounts/unmounts with the household stage.
  const [labChoiceId, setLabChoiceId] = useState<string>('');
  const [slaveChoiceId, setSlaveChoiceId] = useState<string>('');
  const [heirChoiceId, setHeirChoiceId] = useState<string>('');
  // Dosing picks its own row per household group; kept separate from the lab
  // staffing picks so choosing a worker there never retargets a dose.
  const [doseSlaveChoiceId, setDoseSlaveChoiceId] = useState<string>('');
  const [doseHeirChoiceId, setDoseHeirChoiceId] = useState<string>('');
  const [hubTab, setHubTab] = useState<'affairs' | 'tavern' | 'vice'>('affairs');

  const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
  const hasHeirs = (campaign.dynasty?.heirs?.length ?? 0) > 0;
  const hasSlaves = campaign.slaves.some((s) => s.health > 0);
  const stageUnlocked = canKeepAsceticObservance(campaign);

  const tavern = campaign.tavernState;
  const spouseAlcoholic = hasSpouse && (campaign.spouseState?.alcoholism ?? 0) > 0;
  const worstHabit = (habit: 'alcoholism' | 'drugAddiction') =>
    campaign.dynasty.heirs
      .filter((h) => (h[habit] ?? 0) > 0)
      .sort((a, b) => (b[habit] ?? 0) - (a[habit] ?? 0))[0];
  const alcoholicHeir = worstHabit('alcoholism');
  const showTavernTab =
    Boolean(tavern) || canUseOffice(campaign, 'bartender') || spouseAlcoholic || Boolean(alcoholicHeir);
  // Wave 127 — the Vice Economy stage gate guards the market, labs and the
  // sovereign's own habit. Dosing a household member needs only stock, so a
  // Domus household may open this tab for dosing before Hegemon.
  const viceEconomyOpen =
    canAccessStageFeature(campaign, 'vice_economy') || canUseOffice(campaign, 'chemist');
  const hasHouseholdDoseSupply = (['soma', 'nectar', 'dust'] as SubstanceId[]).some(
    (id) => (campaign.viceState?.substances?.[id]?.stock ?? 0) > 0
  );
  const canDoseHousehold = (hasSpouse || hasHeirs || hasSlaves) && hasHouseholdDoseSupply;
  const showViceSection = viceEconomyOpen || canDoseHousehold;

  useEffect(() => {
    if ((hubTab === 'tavern' && !showTavernTab) || (hubTab === 'vice' && !showViceSection)) {
      setHubTab('affairs');
    }
  }, [hubTab, showTavernTab, showViceSection]);

  // Hide completely until domus/hegemon or married/has heirs
  if (!stageUnlocked && !hasSpouse && !hasHeirs) {
    return null;
  }

  const goals = campaign.familyGoals ?? [];
  const event = (campaign.householdEvents ?? []).find((e) => !e.resolved);
  const incidents = (campaign.agentIncidents ?? []).slice(0, 3);
  const vice = campaign.viceState;
  const playerHabit = Math.max(
    0,
    Math.min(100, Number.isFinite(vice?.playerAddiction) ? vice!.playerAddiction! : 0)
  );
  const playerWithdrawal = Math.max(
    0,
    Math.min(100, Number.isFinite(vice?.playerWithdrawal) ? vice!.playerWithdrawal! : 0)
  );
  const playerEnergyCost =
    (vice?.dealers ?? 0) > 0 ? 0 : playerWithdrawalEnergyCost(playerHabit, playerWithdrawal);
  const drugLabs = campaign.drugLabs ?? [];
  const hasDrugLabs = drugLabs.length > 0;
  const householdPets = domusPets(campaign);
  // Staffing selections degrade to the first lab/worker when a saved id no
  // longer exists (sold, dead, or a lab removed by a sabotage/repair pass).
  const livingSlaves = campaign.slaves.filter((s) => s.health > 0);
  const activeLab = drugLabs.find((lab) => lab.id === labChoiceId) ?? drugLabs[0];
  const activeLabId = activeLab?.id ?? '';
  const selectedSlaveId = livingSlaves.some((s) => s.id === slaveChoiceId)
    ? slaveChoiceId
    : livingSlaves[0]?.id ?? '';
  const selectedHeirId = campaign.dynasty.heirs.some((h) => h.id === heirChoiceId)
    ? heirChoiceId
    : campaign.dynasty.heirs[0]?.id ?? '';
  const selectedDoseSlaveId = livingSlaves.some((s) => s.id === doseSlaveChoiceId)
    ? doseSlaveChoiceId
    : livingSlaves[0]?.id ?? '';
  const selectedDoseHeirId = campaign.dynasty.heirs.some((h) => h.id === doseHeirChoiceId)
    ? doseHeirChoiceId
    : campaign.dynasty.heirs[0]?.id ?? '';
  const labForWorker = (kind: 'slave' | 'heir' | 'spouse', id: string) =>
    drugLabs.find((lab) => {
      const ids =
        kind === 'slave'
          ? lab.assignedSlaveIds ?? []
          : kind === 'heir'
            ? lab.assignedHeirIds ?? []
            : lab.assignedSpouseIds ?? [];
      return ids.includes(id);
    })?.name;
  // Dependence is tracked as a 0-100 counter by the tavern/vice economies; the
  // boolean substanceAbuse flag alone carries no habit the rehab can reduce.
  const spouseAddicted = hasSpouse && (campaign.spouseState?.drugAddiction ?? 0) > 0;
  const addictedHeir = worstHabit('drugAddiction');
  const hasActiveGoal = goals.some((goal) => goal.status === 'active');
  // buildDrugLab enforces the Chemist (or Imperator) office itself; a Hegemon
  // without that seat must not be shown a button the engine will reject.
  const canBuildDrugLab = canUseOffice(campaign, 'chemist');

  const apply = (res: { state: CampaignState; ok: boolean; message: string }) => {
    onUpdate(res.state);
    setNotice(res.message);
  };

  const householdMember = (target: 'spouse' | 'heir' | 'slave', targetId?: string) => {
    if (target === 'spouse') {
      return { name: campaign.dynasty.spouseName ?? 'The spouse', role: 'the spouse' };
    }
    if (target === 'heir') {
      const heir = targetId ? campaign.dynasty.heirs.find((h) => h.id === targetId) : campaign.dynasty.heirs[0];
      return { name: heir?.name ?? 'An heir', role: 'an heir of the house' };
    }
    const slave = targetId ? campaign.slaves.find((s) => s.id === targetId) : campaign.slaves[0];
    return { name: slave?.name ?? 'A slave', role: 'a slave of the house' };
  };

  const brawl = (target: 'spouse' | 'heir' | 'slave') => {
    // A blow is not taken back. Show the exact ledger diff the engine will
    // produce, and only strike for real once the player arms and seals the rite.
    const preview = brawlHouseholdMember(campaign, target);
    if (!preview.ok) {
      setNotice(preview.message);
      return;
    }
    const member = householdMember(target);
    setRitePrompt({
      title: target === 'slave' ? `Beat ${member.name}` : `Strike ${member.name}`,
      clause: 'Lex Atlantis · The Heavy Hand',
      lines: diffConsequences(campaign, preview.state),
      confirmLabel: 'Seal the blow',
      execute: () => {
        const current = campaignRef.current;
        const res = brawlHouseholdMember(current, target);
        apply(res);
        if (!res.ok) return;
        const effects: DomusCeremonyLedgerRow[] = [];
        const add = (label: string, delta: number) => {
          if (!Number.isFinite(delta) || delta === 0) return;
          effects.push({ label, value: `${delta > 0 ? '+' : '−'}${Math.abs(delta)}` });
        };
        // The chamber ledger names what actually moved in the returned state.
        if (target === 'spouse') {
          add('GRIEVANCE', (res.state.spouseState?.grievance ?? 0) - (current.spouseState?.grievance ?? 0));
          const agentId = current.dynasty.spouseAgentId;
          if (agentId) {
            const affinityOf = (state: CampaignState) =>
              state.autonomousAgents.find((a) => a.id === agentId)?.relationship.affinity ?? 0;
            add('AFFINITY', affinityOf(res.state) - affinityOf(current));
          }
        } else if (target === 'heir') {
          const heir = res.state.dynasty.heirs[0];
          const prior = heir ? current.dynasty.heirs.find((h) => h.id === heir.id) : undefined;
          if (heir && prior) {
            add('AFFINITY', heir.affinity - prior.affinity);
            add('PSYCHE', (heir.psyche ?? 60) - (prior.psyche ?? 60));
          }
        } else {
          const slave = res.state.slaves[0];
          const prior = slave ? current.slaves.find((s) => s.id === slave.id) : undefined;
          if (slave && prior) {
            add('HEALTH', slave.health - prior.health);
            add('WORK RATE', slave.workRate - prior.workRate);
          }
        }
        // Carry the engine's own record into the chamber: the deed it just wrote
        // is the truth the strike copy names. No message regex.
        const deedsBefore = current.deeds?.length ?? 0;
        const deed =
          (res.state.deeds?.length ?? 0) > deedsBefore ? res.state.deeds[res.state.deeds.length - 1] : undefined;
        announceDomusCeremony(ceremonyForStrike({
          actorName: current.profile.name,
          targetName: member.name,
          targetRole: member.role,
          detail: target === 'spouse' ? 'the open hand' : target === 'heir' ? 'the rod' : 'the lash',
          deed: deed?.label,
          brand: deed?.epithet,
          ethicsDelta: res.state.ethicalScore - current.ethicalScore,
          tyrannyDelta: (res.state.alignment?.tyranny ?? 0) - (current.alignment?.tyranny ?? 0),
          effects,
        }));
      },
    });
  };

  // Dosing a household member is irreversible (dependence, health, affinity),
  // so preview the exact engine result before the dose is administered.
  const requestDose = (id: SubstanceId, target: 'player' | 'spouse' | 'heir' | 'slave', targetId?: string) => {
    const preview = consumeSubstance(campaign, id, target, targetId);
    if (!preview.ok) {
      setNotice(preview.message);
      return;
    }
    setRitePrompt({
      title:
        target === 'player'
          ? 'Take ' + substanceLabel(id)
          : target === 'spouse'
          ? 'Dose the spouse'
          : target === 'heir'
            ? 'Dose an heir'
            : 'Dose a slave',
      clause: 'Lex Atlantis · Venenum Privatum',
      lines: diffConsequences(campaign, preview.state),
      confirmLabel: target === 'player' ? 'Take the dose' : 'Administer the dose',
      execute: () => {
        const current = campaignRef.current;
        const res = consumeSubstance(current, id, target, targetId);
        onUpdate(res.state);
        setNotice(res.message);
        if (res.ok && target !== 'player') {
          // Taking a dose is the sovereign's own habit, not a household rite.
          const member = householdMember(target, targetId);
          announceDomusCeremony({
            kind: 'dose',
            actorName: current.profile.name,
            targetName: member.name,
            targetRole: member.role,
            detail: substanceLabel(id),
            ethicsDelta: res.state.ethicalScore - current.ethicalScore,
            tyrannyDelta: (res.state.alignment?.tyranny ?? 0) - (current.alignment?.tyranny ?? 0),
          });
        }
      },
    });
  };

  const provoke = () => {
    // Never replace a live event: its choices are the player's pending decision.
    if (event) {
      setNotice('Resolve the current household event before provoking another.');
      return;
    }
    const ev = generateHouseholdEvent(campaign);
    if (!ev) {
      setNotice('No spouse or heir to involve in a household event yet.');
      return;
    }
    onUpdate({ ...campaign, householdEvents: [ev] });
    setNotice(ev.headline);
  };

  const substanceRow = (id: SubstanceId) => {
    const item = vice?.substances[id];
    if (!item) return null;
    return (
      <div key={id} className="rounded border border-[#3B322B] px-2 py-1.5 text-[10px] font-mono-num">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#F5DBA0] uppercase">{id}</span>
          <span className="text-[#A39887]">stock {item.stock} · {item.price} DA · q{item.quality}</span>
        </div>
        <div className="flex flex-wrap gap-1 mt-1">
          {viceEconomyOpen && (
            <>
              <button type="button" className={btn} onClick={() => apply(buySubstance(campaign, id, 5))}>Buy 5</button>
              {item.stock >= 5 && (
                <button type="button" className={btn} onClick={() => apply(sellSubstance(campaign, id, 5))}>Sell 5</button>
              )}
              {item.stock > 0 && (
                <button
                  type="button"
                  className={btn}
                  data-testid={`vice-player-take-${id}`}
                  onClick={() => requestDose(id, 'player')}
                >
                  Take {substanceLabel(id)}
                </button>
              )}
            </>
          )}
          {item.stock > 0 && hasSpouse && (
            <button type="button" className={btn} onClick={() => requestDose(id, 'spouse')}>Dose spouse</button>
          )}
          {item.stock > 0 && hasHeirs && (
            <span className="inline-flex items-center gap-1">
              <select
                aria-label={`Heir to dose with ${substanceLabel(id)}`}
                data-testid={`vice-dose-heir-select-${id}`}
                className="rounded border border-[#4A3E33] bg-[#1A1620] px-1 py-0.5 text-[10px] text-[#EAE1D0]"
                value={selectedDoseHeirId}
                onChange={(e) => setDoseHeirChoiceId(e.target.value)}
              >
                {campaign.dynasty.heirs.map((heir) => (
                  <option key={heir.id} value={heir.id}>{heir.name}</option>
                ))}
              </select>
              <button
                type="button"
                className={btn}
                onClick={() => requestDose(id, 'heir', selectedDoseHeirId)}
              >
                Dose heir
              </button>
            </span>
          )}
          {item.stock > 0 && hasSlaves && (
            <span className="inline-flex items-center gap-1">
              <select
                aria-label={`Slave to dose with ${substanceLabel(id)}`}
                data-testid={`vice-dose-slave-select-${id}`}
                className="rounded border border-[#4A3E33] bg-[#1A1620] px-1 py-0.5 text-[10px] text-[#EAE1D0]"
                value={selectedDoseSlaveId}
                onChange={(e) => setDoseSlaveChoiceId(e.target.value)}
              >
                {livingSlaves.map((slave) => (
                  <option key={slave.id} value={slave.id}>{slave.name}</option>
                ))}
              </select>
              <button
                type="button"
                className={btn}
                onClick={() => requestDose(id, 'slave', selectedDoseSlaveId)}
              >
                Dose slave
              </button>
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      data-testid="household-hub-panel"
      className="gothic-panel rounded-lg p-4 space-y-3"
      aria-label="Household life, tavern and vice"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-2">
        <div>
          <div className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#C89B54]">Domus Imperii · Living Household</div>
          <h3 className="font-display text-base text-[#F5DBA0]">Family, Tavern &amp; Household Affairs</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(hasSpouse || hasHeirs) && (
            <>
              <button type="button" className={btn} onClick={provoke}>Provoke a Household Event</button>
              {!hasActiveGoal && (
                <button type="button" className={btn} onClick={() => onUpdate({ ...campaign, familyGoals: initialFamilyGoals(campaign) })}>
                  {goals.length === 0 ? 'Set Household Goals' : 'Set New Household Goals'}
                </button>
              )}
            </>
          )}
          {!tavern && (
            <button
              type="button"
              className={btn}
              onClick={() => {
                onUpdate(ensureTavern(campaign));
                setHubTab('tavern');
              }}
            >
              Establish Tavern
            </button>
          )}
        </div>
      </div>

      {(showTavernTab || showViceSection) && (
        <div role="tablist" aria-label="Household hub sections" className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'affairs' as const,
                label: 'Affairs & Goals',
                badge: event ? '!' : undefined,
              },
              ...(showTavernTab
                ? [
                    {
                      id: 'tavern' as const,
                      label: 'Nocturne Tavern',
                      badge: spouseAlcoholic || Boolean(alcoholicHeir) ? '!' : undefined,
                    },
                  ]
                : []),
              ...(showViceSection
                ? [
                    {
                      id: 'vice' as const,
                      label: viceEconomyOpen ? 'Vice & Labs' : 'Household Dosing',
                      badge:
                        (vice?.heat ?? 0) > 0
                          ? `heat ${vice!.heat}`
                          : hasDrugLabs
                            ? `${drugLabs.length} lab${drugLabs.length === 1 ? '' : 's'}`
                            : undefined,
                    },
                  ]
                : []),
            ]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-testid={`household-hub-tab-${tab.id}`}
              aria-selected={hubTab === tab.id}
              onClick={() => setHubTab(tab.id)}
              className={`px-2.5 py-1 rounded border text-[10px] font-display uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                hubTab === tab.id
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#2B1517] border border-[#8C3B3B] font-mono-num text-[9px] text-[#F08E8E]">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <div className="rounded border border-[#3DA68F]/50 bg-[#0F1E1B] px-2.5 py-1.5 text-[10px] text-[#7CE0C9]">
          {notice}
        </div>
      )}

      {/* Wave 94 (W2-PK-91-01) — Ascetic Observances live in the always-present
          Domus Hub body (guarded only by stageUnlocked), not behind the Hegemon /
          Chemist Vice & Labs tab. One vow per cycle; a 3-cycle chain with a
          coin-costing vow pays 25 + floor(Auctoritas/5) DA (max 50) +2 ethics. */}
      {stageUnlocked && (
        <div className={card} data-testid="ascetic-observances">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Ascetic Observances</div>
            <div className="text-right font-mono-num text-[10px] text-[#F5DBA0]">
              <span data-testid="ascetic-auctoritas">Auctoritas {asceticAuctoritas(campaign)}/100</span>
              {' · '}
              <span data-testid="ascetic-streak">Streak {asceticStreak(campaign)}</span>
              {asceticBenediction(campaign) && <span data-testid="ascetic-benediction"> · Benediction</span>}
              {asceticTitle(campaign) && <span data-testid="ascetic-title"> · {asceticTitle(campaign)}</span>}
            </div>
          </div>
          <p className="text-[10px] text-[#A39887]">
            One observance per cycle. Every third cycle in a chain earns the Codex label Ascetic and pays a civic
            stipend of {ASCETIC_REWARD_DINARII} + floor(Auctoritas / 5) DA (max {ASCETIC_REWARD_DINARII_CAP} DA) ·
            +{ASCETIC_REWARD_ETHICS} ethics — paid at streaks 3, 6, 9 … only when the chain holds at least one
            coin-costing vow. Empty Cups alone earn the label, not the coin.
          </p>
          <div className="flex flex-wrap gap-1">
            {OBSERVANCES.map((observance) => {
              const check = canKeepObservance(campaign, observance.id);
              return (
                <button
                  key={observance.id}
                  type="button"
                  className={btn}
                  data-testid={`ascetic-observance-${observance.id}`}
                  disabled={!check.ok}
                  title={check.ok ? observance.summary : check.message}
                  onClick={() => apply(keepObservance(campaign, observance.id))}
                >
                  {observance.label} · {observance.dinariiCost > 0 ? `${observance.dinariiCost} DA` : 'forgo a dose'} → +{observance.auctoritas} Auctoritas
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hubTab === 'affairs' && (
        <div className="space-y-3">
          {event && (
            <div className="rounded border border-[#8C3B3B] bg-[#1F1215] p-3 space-y-1.5">
              <div className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">Active Household Event</div>
              <div className="text-[12px] font-display font-bold text-[#F5DBA0]">{event.headline}</div>
              <p className="text-[11px] text-[#C6BAA6]">{event.dialogue}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {event.choices.map((choice) => (
                  <button
                    key={choice.id}
                    type="button"
                    className={btn}
                    title={choice.effectHint}
                    onClick={() => apply(resolveHouseholdEvent(campaign, event.id, choice.id))}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(goals.length > 0 || incidents.length > 0) && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {goals.length > 0 && (
                <div className={card}>
                  <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Household Goals</div>
                  {goals.map((goal) => (
                    <div key={goal.id} className="text-[10px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#F5DBA0]">{goal.title}</span>
                        <span className="font-mono-num text-[#A39887]">{goal.progress}/{goal.target} · {goal.status}</span>
                      </div>
                      <p className="text-[#8B7B63]">{goal.ownerName} · {goal.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {incidents.length > 0 && (
                <div className={card}>
                  <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Authority Incidents</div>
                  {incidents.map((incident) => (
                    <div key={incident.id} className="text-[10px] border-t border-[#2F2823] pt-1 first:border-t-0">
                      <div className="text-[#F5DBA0]">{incident.headline}</div>
                      <div className="text-[#8B7B63]">{incident.detail}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!event && goals.length === 0 && incidents.length === 0 && (
            <p className="text-[11px] text-[#A39887]">
              The Domus is calm. Advance a cycle, set household goals, or provoke an event.
            </p>
          )}

          {(hasSpouse || hasHeirs || hasSlaves) && (
            <details className="rounded border border-[#3B322B] bg-[#141118]">
              <summary className="cursor-pointer list-none px-3 py-2 flex items-center justify-between text-[10px] hover:bg-[#1A1419] rounded">
                <span className="font-display uppercase tracking-wider text-[#F08E8E]">Domus Discipline</span>
                <span className="text-[#A39887]">enforce order by force</span>
              </summary>
              <div className="px-3 pb-3 pt-2 border-t border-[#2F2823] flex flex-wrap gap-1.5">
                {hasSpouse && (
                  <button type="button" className={btn} onClick={() => brawl('spouse')}>Strike Spouse</button>
                )}
                {hasHeirs && (
                  <button type="button" className={btn} onClick={() => brawl('heir')}>Strike Heir</button>
                )}
                {hasSlaves && (
                  <button type="button" className={btn} onClick={() => brawl('slave')}>Beat Slave</button>
                )}
              </div>
            </details>
          )}

          {householdPets.length > 0 && (
            <div className={card} data-testid="domus-pets">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Pets of the Domus</div>
                <span className="font-mono-num text-[10px] text-[#A39887]">{householdPets.length} at the hearth</span>
              </div>
              <p className="text-[10px] text-[#8B7B63]">
                The hounds and cats of the house sit beneath the table — pour them from the tavern cellar or hand them a dose from the vice stock.
              </p>
              <div className="space-y-2">
                {householdPets.map((pet) => {
                  const last = lastPetDose(pet);
                  return (
                    <div
                      key={pet.id}
                      data-testid={`domus-pet-${pet.id}`}
                      className="rounded border border-[#3B322B] px-2 py-1.5 text-[10px] font-mono-num"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[#F5DBA0]">{pet.name}</span>
                        <span className="text-[#A39887]">
                          loyalty {pet.loyalty} · attack {pet.stats?.attack ?? 0}
                          {last ? ` · last dose: ${last}` : ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <button
                          type="button"
                          className={btn}
                          data-testid={`domus-pet-serve-${pet.id}`}
                          disabled={!tavern || (tavern?.stock ?? 0) <= 0}
                          onClick={() => apply(servePetAlcohol(campaign, pet.id))}
                        >
                          Serve Alcohol
                        </button>
                        {(['soma', 'nectar', 'dust'] as SubstanceId[]).map((id) => {
                          const stock = vice?.substances?.[id]?.stock ?? 0;
                          if (stock <= 0) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              className={btn}
                              data-testid={`domus-pet-dose-${pet.id}-${id}`}
                              onClick={() => apply(dosePet(campaign, pet.id, id))}
                            >
                              Dose {substanceLabel(id)} ({stock})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {hubTab === 'tavern' && (
        <div className={card}>
          <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">The Tavern</div>
          {!tavern ? (
            <button type="button" className={btn} onClick={() => onUpdate(ensureTavern(campaign))}>Establish the Tavern</button>
          ) : (
            <div className="space-y-1.5 text-[10px] font-mono-num">
              <div className="text-[#C6BAA6]">stock {tavern.stock} · price {tavern.pricePerDrink} DA · regulars {tavern.regulars} · revenue {tavern.revenue}</div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="uppercase tracking-wider text-[#A39887]">Drink price</span>
                <button
                  type="button"
                  className={btn}
                  disabled={tavern.pricePerDrink <= MIN_DRINK_PRICE}
                  aria-label="Lower drink price by 1 DA"
                  onClick={() => apply(setDrinkPrice(campaign, tavern.pricePerDrink - 1))}
                >
                  −1 DA
                </button>
                <span className="min-w-[3.5rem] text-center text-[#F5DBA0]">{tavern.pricePerDrink} DA</span>
                <button
                  type="button"
                  className={btn}
                  disabled={tavern.pricePerDrink >= MAX_DRINK_PRICE}
                  aria-label="Raise drink price by 1 DA"
                  onClick={() => apply(setDrinkPrice(campaign, tavern.pricePerDrink + 1))}
                >
                  +1 DA
                </button>
                <span className="text-[#8B7B63]">({MIN_DRINK_PRICE}–{MAX_DRINK_PRICE} DA allowed)</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <button type="button" className={btn} onClick={() => apply(buyTavernStock(campaign, 50))}>Restock 50 (200 DA)</button>
                <button type="button" className={btn} onClick={() => apply(buyRound(campaign))}>Buy a Round (40 DA)</button>
                {hasSpouse && tavern.stock > 0 && (
                  <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'spouse'))}>Serve Spouse</button>
                )}
                {hasHeirs && tavern.stock > 0 && (
                  <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'heir'))}>Serve Heir</button>
                )}
                {hasSlaves && tavern.stock > 0 && (
                  <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'slave'))}>Serve Slave</button>
                )}
                {spouseAlcoholic && (
                  <button type="button" className={btn} onClick={() => apply(treatAlcoholism(campaign, 'spouse'))}>Treat Spouse (100 DA)</button>
                )}
                {alcoholicHeir && (
                  <button type="button" className={btn} onClick={() => apply(treatAlcoholism(campaign, 'heir', alcoholicHeir.id))}>
                    Treat {alcoholicHeir.name.split(' ')[0]} (100 DA)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {hubTab === 'vice' && showViceSection && (
        <div className={card}>
            <div className="flex items-start justify-between gap-2">
              <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">{viceEconomyOpen ? 'Vice Economy' : 'Household Dosing'}</div>
              <div className="text-right space-y-0.5">
                <span className="block font-mono-num text-[10px] text-[#F08E8E]">heat {vice?.heat ?? 0} · dealers {vice?.dealers ?? 0} · comfort {vice?.comfortDistrict ? 'OPEN' : 'closed'}</span>
                <span className="block font-mono-num text-[10px] text-[#F5DBA0]" data-testid="vice-player-habit">
                  Your habit {playerHabit}/100
                </span>
                {playerWithdrawal > 0 && (
                  <span className="block font-mono-num text-[10px] text-[#F08E8E]" data-testid="vice-player-withdrawal">
                    withdrawal {playerWithdrawal}/100
                    {playerEnergyCost > 0
                      ? ` · Aether grid −${playerEnergyCost} energy this cycle`
                      : ' · supply keeps the craving at bay'}
                  </span>
                )}
              </div>
            </div>
            {!viceEconomyOpen && (
              <p className="font-mono-num text-[10px] text-[#A39887]" data-testid="vice-dose-only-note">
                Dosing only — buying, selling, labs and treatment open at Hegemon.
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {(['soma', 'nectar', 'dust'] as SubstanceId[]).map(substanceRow)}
            </div>
            {viceEconomyOpen && (
            <div className="flex flex-wrap gap-1">
              {canBuildDrugLab && (
                <div
                  className="w-full grid grid-cols-1 sm:grid-cols-3 gap-1.5"
                  data-testid="vice-build-lab-options"
                >
                  {LAB_BUILD_OPTIONS.map((opt) => (
                    <div
                      key={opt.id}
                      className="rounded border border-[#3B322B] px-2 py-1.5 text-[10px] font-mono-num space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#F5DBA0] uppercase">{substanceLabel(opt.id)}</span>
                        <span className="text-[#A39887]">600 DA · 3 Prom · 2 Aether</span>
                      </div>
                      <div className="text-[#A39887] leading-tight">{opt.description}</div>
                      <button
                        type="button"
                        className={btn}
                        data-testid={`vice-build-lab-${opt.id}`}
                        onClick={() => apply(buildDrugLab(campaign, opt.id))}
                      >
                        Build {substanceLabel(opt.id)} Lab
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {(vice?.heat ?? 0) > 0 && (
                <button type="button" className={btn} onClick={() => apply(bribeViceRegulators(campaign))}>Bribe Regulators (200 DA)</button>
              )}
              {playerHabit > 0 && (
                <button
                  type="button"
                  className={btn}
                  data-testid="vice-player-treat"
                  onClick={() => apply(treatDrugAddiction(campaign, 'player'))}
                >
                  Treat Your Own Addiction (150 DA)
                </button>
              )}
              {spouseAddicted && (
                <button type="button" className={btn} onClick={() => apply(treatDrugAddiction(campaign, 'spouse'))}>Treat Spouse Addiction (150 DA)</button>
              )}
              {addictedHeir && (
                <button type="button" className={btn} onClick={() => apply(treatDrugAddiction(campaign, 'heir', addictedHeir.id))}>
                  Treat {addictedHeir.name.split(' ')[0]} Addiction (150 DA)
                </button>
              )}
            </div>
            )}

            {viceEconomyOpen && hasDrugLabs && activeLab && (
              <div className="space-y-1.5 pt-1.5 border-t border-[#2F2823]">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
                  <span className="uppercase tracking-wider text-[#C89B54]">Laboratory Staffing</span>
                  {drugLabs.length > 1 ? (
                    <select
                      aria-label="Laboratory to staff"
                      className="rounded border border-[#4A3E33] bg-[#1A1620] px-1.5 py-0.5 text-[10px] text-[#EAE1D0]"
                      value={activeLab.id}
                      onChange={(e) => setLabChoiceId(e.target.value)}
                    >
                      {drugLabs.map((lab) => (
                        <option key={lab.id} value={lab.id}>{lab.name}</option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-[#C6BAA6]">{activeLab.name}</span>
                  )}
                  <span className="text-[#A39887]">{activeLab.produces} · purity {activeLab.purity}</span>
                </div>

                {hasSlaves && (
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      aria-label="Slave to assign"
                      className="rounded border border-[#4A3E33] bg-[#1A1620] px-1.5 py-0.5 text-[10px] text-[#EAE1D0]"
                      value={selectedSlaveId}
                      onChange={(e) => setSlaveChoiceId(e.target.value)}
                    >
                      {livingSlaves.map((slave) => {
                        const assignedTo = labForWorker('slave', slave.id);
                        return (
                          <option key={slave.id} value={slave.id}>
                            {slave.name}{assignedTo ? ` · ${assignedTo}` : ''}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      className={btn}
                      disabled={!selectedSlaveId}
                      onClick={() => apply(assignLabWorker(campaign, activeLabId, 'slave', selectedSlaveId))}
                    >
                      Assign Selected Slave
                    </button>
                    <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, activeLabId, 'slave'))}>
                      Auto-Assign Slave
                    </button>
                  </div>
                )}

                {hasHeirs && (
                  <div className="flex flex-wrap items-center gap-1">
                    <select
                      aria-label="Heir to assign"
                      className="rounded border border-[#4A3E33] bg-[#1A1620] px-1.5 py-0.5 text-[10px] text-[#EAE1D0]"
                      value={selectedHeirId}
                      onChange={(e) => setHeirChoiceId(e.target.value)}
                    >
                      {campaign.dynasty.heirs.map((heir) => {
                        const assignedTo = labForWorker('heir', heir.id);
                        return (
                          <option key={heir.id} value={heir.id}>
                            {heir.name}{assignedTo ? ` · ${assignedTo}` : ''}
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      className={btn}
                      disabled={!selectedHeirId}
                      onClick={() => apply(assignLabWorker(campaign, activeLabId, 'heir', selectedHeirId))}
                    >
                      Assign Selected Heir
                    </button>
                    <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, activeLabId, 'heir'))}>
                      Auto-Assign Heir
                    </button>
                  </div>
                )}

                {hasSpouse && (
                  <div className="flex flex-wrap gap-1">
                    <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, activeLabId, 'spouse'))}>
                      Assign Spouse to {activeLab.name}
                    </button>
                  </div>
                )}
              </div>
            )}

            {viceEconomyOpen && hasDrugLabs && (
              <div className="text-[10px] font-mono-num text-[#A39887]">
                {drugLabs.map((lab) => {
                  const workerNames = [
                    ...lab.assignedSlaveIds.map((id) => campaign.slaves.find((s) => s.id === id)?.name),
                    ...lab.assignedHeirIds.map((id) => campaign.dynasty.heirs.find((h) => h.id === id)?.name),
                    ...(lab.assignedSpouseIds ?? []).map(
                      (id) =>
                        campaign.autonomousAgents.find((a) => a.id === id)?.name ??
                        campaign.dynasty.spouseName ??
                        'Spouse'
                    ),
                  ].filter((name): name is string => Boolean(name));
                  return (
                    <div key={lab.id} className="border-t border-[#2F2823] pt-0.5 first:border-t-0 first:pt-0">
                      <div>
                        {lab.name} · {lab.produces} · purity {lab.purity} · workers {lab.assignedSlaveIds.length + lab.assignedHeirIds.length + (lab.assignedSpouseIds?.length ?? 0)}
                      </div>
                      {workerNames.length > 0 && (
                        <div className="text-[#6F6558]">→ {workerNames.join(', ')}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

          </div>
      )}
      <RiteOfConsequence
        open={Boolean(ritePrompt)}
        title={ritePrompt?.title ?? ''}
        clause={ritePrompt?.clause ?? ''}
        lines={ritePrompt?.lines ?? []}
        confirmLabel={ritePrompt?.confirmLabel ?? 'Administer the dose'}
        onConfirm={() => {
          const prompt = ritePrompt;
          setRitePrompt(null);
          prompt?.execute();
        }}
        onCancel={() => setRitePrompt(null)}
      />
    </section>
  );
};
