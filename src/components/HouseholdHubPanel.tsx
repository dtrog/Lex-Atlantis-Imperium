import React, { useEffect, useRef, useState } from 'react';
import { canUseOffice } from '../game/access';
import { canAccessStageFeature } from '../game/progressionGuide';
import type { CampaignState, SubstanceId } from '../game/types';
import { ArtPlateStrip } from './ArtworkPanels';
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
  sellSubstance,
  treatDrugAddiction,
} from '../game/viceEngine';
import { RiteOfConsequence, diffConsequences, type RitePrompt } from './RiteOfConsequence';

interface HouseholdHubPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

const card = 'rounded border border-[#3B322B] bg-[#141118] p-3 space-y-1.5';
const btn = 'px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0] hover:border-[#D4A44A] disabled:opacity-40';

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

  const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
  const hasHeirs = (campaign.dynasty?.heirs?.length ?? 0) > 0;
  const hasSlaves = campaign.slaves.some((s) => s.health > 0);
  const stageUnlocked = canAccessStageFeature(campaign, 'domus_household');

  // Hide completely until domus/hegemon or married/has heirs
  if (!stageUnlocked && !hasSpouse && !hasHeirs) {
    return null;
  }

  const goals = campaign.familyGoals ?? [];
  const event = (campaign.householdEvents ?? []).find((e) => !e.resolved);
  const incidents = (campaign.agentIncidents ?? []).slice(0, 5);
  const tavern = campaign.tavernState;
  const vice = campaign.viceState;
  const drugLabs = campaign.drugLabs ?? [];
  const hasDrugLabs = drugLabs.length > 0;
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
  const spouseAlcoholic = hasSpouse && (campaign.spouseState?.alcoholism ?? 0) > 0;
  // Dependence is tracked as a 0-100 counter by the tavern/vice economies; the
  // boolean substanceAbuse flag alone carries no habit the rehab can reduce.
  const spouseAddicted = hasSpouse && (campaign.spouseState?.drugAddiction ?? 0) > 0;
  const worstHabit = (habit: 'alcoholism' | 'drugAddiction') =>
    campaign.dynasty.heirs
      .filter((h) => (h[habit] ?? 0) > 0)
      .sort((a, b) => (b[habit] ?? 0) - (a[habit] ?? 0))[0];
  const alcoholicHeir = worstHabit('alcoholism');
  const addictedHeir = worstHabit('drugAddiction');
  const hasActiveGoal = goals.some((goal) => goal.status === 'active');
  // buildDrugLab enforces the Chemist (or Imperator) office itself; a Hegemon
  // without that seat must not be shown a button the engine will reject.
  const canBuildDrugLab = canUseOffice(campaign, 'chemist');
  // Vice actions are Hegemon-stage powers. Existing dealers or labs must not
  // render a panel whose every button the engine will reject at domus.
  const showViceSection =
    canAccessStageFeature(campaign, 'vice_economy') || canUseOffice(campaign, 'chemist');

  const apply = (res: { state: CampaignState; ok: boolean; message: string }) => {
    onUpdate(res.state);
    setNotice(res.message);
  };

  // Dosing a household member is irreversible (dependence, health, affinity),
  // so preview the exact engine result before the dose is administered.
  const requestDose = (id: SubstanceId, target: 'spouse' | 'heir' | 'slave') => {
    const preview = consumeSubstance(campaign, id, target);
    if (!preview.ok) {
      setNotice(preview.message);
      return;
    }
    setRitePrompt({
      title:
        target === 'spouse'
          ? 'Dose the spouse'
          : target === 'heir'
            ? 'Dose an heir'
            : 'Dose a slave',
      clause: 'Lex Atlantis · Venenum Privatum',
      lines: diffConsequences(campaign, preview.state),
      confirmLabel: 'Administer the dose',
      execute: () => {
        const res = consumeSubstance(campaignRef.current, id, target);
        onUpdate(res.state);
        setNotice(res.message);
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
          <button type="button" className={btn} onClick={() => apply(buySubstance(campaign, id, 5))}>Buy 5</button>
          {item.stock >= 5 && (
            <button type="button" className={btn} onClick={() => apply(sellSubstance(campaign, id, 5))}>Sell 5</button>
          )}
          {item.stock > 0 && hasSpouse && (
            <button type="button" className={btn} onClick={() => requestDose(id, 'spouse')}>Dose spouse</button>
          )}
          {item.stock > 0 && hasHeirs && (
            <button type="button" className={btn} onClick={() => requestDose(id, 'heir')}>Dose heir</button>
          )}
          {item.stock > 0 && hasSlaves && (
            <button type="button" className={btn} onClick={() => requestDose(id, 'slave')}>Dose slave</button>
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
        {(hasSpouse || hasHeirs) && (
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={btn} onClick={provoke}>Provoke a Household Event</button>
            {!hasActiveGoal && (
              <button type="button" className={btn} onClick={() => onUpdate({ ...campaign, familyGoals: initialFamilyGoals(campaign) })}>
                {goals.length === 0 ? 'Set Household Goals' : 'Set New Household Goals'}
              </button>
            )}
          </div>
        )}
      </div>

      <ArtPlateStrip
        label="Domus Imperii · Courtship, the Nocturne Tavern & the Household Menagerie"
        plates={['loreCourtship', 'loreTavernViceDomus', 'loreBeastmaster']}
        columns={3}
      />

      {notice && (
        <div className="rounded border border-[#3DA68F]/50 bg-[#0F1E1B] px-2.5 py-1.5 text-[10px] text-[#7CE0C9]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {(hasSpouse || hasHeirs || goals.length > 0) && (
          <div className={card}>
            <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Household Goals</div>
            {goals.length === 0 ? (
              <p className="text-[10px] text-[#A39887]">No goals set yet. Click &ldquo;Set Household Goals&rdquo; to give your spouse and heirs clear ambitions.</p>
            ) : (
              goals.map((goal) => (
                <div key={goal.id} className="text-[10px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F5DBA0]">{goal.title}</span>
                    <span className="font-mono-num text-[#A39887]">{goal.progress}/{goal.target} · {goal.status}</span>
                  </div>
                  <p className="text-[#8B7B63]">{goal.ownerName} · {goal.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {(hasSpouse || hasHeirs || Boolean(event)) && (
          <div className={card}>
            <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Active Household Event</div>
            {!event ? (
              <p className="text-[10px] text-[#A39887]">The Domus is quiet. Advance a cycle or provoke an event.</p>
            ) : (
              <div className="space-y-1.5">
                <div className="text-[11px] font-display font-bold text-[#F5DBA0]">{event.headline}</div>
                <p className="text-[10px] text-[#C6BAA6]">{event.dialogue}</p>
                <div className="flex flex-wrap gap-1.5">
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
          </div>
        )}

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

        {showViceSection && (
          <div className={card}>
            <div className="flex items-center justify-between gap-2">
              <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Vice Economy</div>
              <span className="font-mono-num text-[10px] text-[#F08E8E]">heat {vice?.heat ?? 0} · dealers {vice?.dealers ?? 0} · comfort {vice?.comfortDistrict ? 'OPEN' : 'closed'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {(['soma', 'nectar', 'dust'] as SubstanceId[]).map(substanceRow)}
            </div>
            <div className="flex flex-wrap gap-1">
              {canBuildDrugLab && (
                <button type="button" className={btn} onClick={() => apply(buildDrugLab(campaign))}>Build Lab (600 DA · 3 Prom · 2 Aether)</button>
              )}
              {(vice?.heat ?? 0) > 0 && (
                <button type="button" className={btn} onClick={() => apply(bribeViceRegulators(campaign))}>Bribe Regulators (200 DA)</button>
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

            {hasDrugLabs && activeLab && (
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

            {hasDrugLabs && (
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

        {(hasSpouse || hasHeirs || hasSlaves) && (
          <div className={card}>
            <div className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">Domus Discipline</div>
            <p className="text-[10px] text-[#A39887]">Enforce household order directly over present members.</p>
            <div className="flex flex-wrap gap-1">
              {hasSpouse && (
                <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'spouse'))}>Strike Spouse</button>
              )}
              {hasHeirs && (
                <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'heir'))}>Strike Heir</button>
              )}
              {hasSlaves && (
                <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'slave'))}>Beat Slave</button>
              )}
            </div>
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
