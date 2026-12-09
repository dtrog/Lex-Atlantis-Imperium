import React, { useState } from 'react';
import type { CampaignState, SubstanceId, VettingCandidate } from '../game/types';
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
  serveDrink,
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

interface HouseholdHubPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

const card = 'rounded border border-[#3B322B] bg-[#141118] p-3 space-y-1.5';
const btn = 'px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0] hover:border-[#D4A44A] disabled:opacity-40';

export const HouseholdHubPanel: React.FC<HouseholdHubPanelProps> = ({ campaign, onUpdate }) => {
  const [notice, setNotice] = useState<string | null>(null);
  const goals = campaign.familyGoals ?? [];
  const event = (campaign.householdEvents ?? []).find((e) => !e.resolved);
  const incidents = (campaign.agentIncidents ?? []).slice(0, 5);
  const tavern = campaign.tavernState;
  const vice = campaign.viceState;

  const apply = (res: { state: CampaignState; ok: boolean; message: string }) => {
    onUpdate(res.state);
    setNotice(res.message);
  };

  const provoke = () => {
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
          <button type="button" className={btn} onClick={() => apply(sellSubstance(campaign, id, 5))}>Sell 5</button>
          <button type="button" className={btn} onClick={() => apply(consumeSubstance(campaign, id, 'spouse'))}>Dose spouse</button>
          <button type="button" className={btn} onClick={() => apply(consumeSubstance(campaign, id, 'heir'))}>Dose heir</button>
          <button type="button" className={btn} onClick={() => apply(consumeSubstance(campaign, id, 'slave'))}>Dose slave</button>
        </div>
      </div>
    );
  };

  return (
    <section className="gothic-panel rounded-lg p-4 space-y-3" aria-label="Household life, tavern and vice">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-2">
        <div>
          <div className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#C89B54]">Domus Imperii · Living Household</div>
          <h3 className="font-display text-base text-[#F5DBA0]">Family, Tavern & Vice</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={btn} onClick={provoke}>Provoke a Household Event</button>
          {goals.length === 0 && (
            <button type="button" className={btn} onClick={() => onUpdate({ ...campaign, familyGoals: initialFamilyGoals(campaign) })}>
              Set Household Goals
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="rounded border border-[#3DA68F]/50 bg-[#0F1E1B] px-2.5 py-1.5 text-[10px] text-[#7CE0C9]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <div className={card}>
          <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Household Goals</div>
          {goals.length === 0 ? (
            <p className="text-[10px] text-[#A39887]">No goals. Set them to give the spouse and heirs something to want.</p>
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

        <div className={card}>
          <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">The Tavern</div>
          {!tavern ? (
            <button type="button" className={btn} onClick={() => onUpdate(ensureTavern(campaign))}>Establish the Tavern</button>
          ) : (
            <div className="space-y-1.5 text-[10px] font-mono-num">
              <div className="text-[#C6BAA6]">stock {tavern.stock} · price {tavern.pricePerDrink} DA · regulars {tavern.regulars} · revenue {tavern.revenue}</div>
              <div className="flex flex-wrap gap-1">
                <button type="button" className={btn} onClick={() => apply(buyTavernStock(campaign, 50))}>Restock 50 (200 DA)</button>
                <button type="button" className={btn} onClick={() => apply(buyRound(campaign))}>Buy a Round (40 DA)</button>
                <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'spouse'))}>Serve Spouse</button>
                <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'heir'))}>Serve Heir</button>
                <button type="button" className={btn} onClick={() => apply(serveDrink(campaign, 'slave'))}>Serve Slave</button>
                <button type="button" className={btn} onClick={() => apply(treatAlcoholism(campaign, 'spouse'))}>Treat Spouse (100 DA)</button>
              </div>
            </div>
          )}
        </div>

        <div className={card}>
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Vice Economy</div>
            <span className="font-mono-num text-[10px] text-[#F08E8E]">heat {vice?.heat ?? 0} · dealers {vice?.dealers ?? 0} · comfort {vice?.comfortDistrict ? 'OPEN' : 'closed'}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {(['soma', 'nectar', 'dust'] as SubstanceId[]).map(substanceRow)}
          </div>
          <div className="flex flex-wrap gap-1">
            <button type="button" className={btn} onClick={() => apply(buildDrugLab(campaign))}>Build Lab (600 DA)</button>
            <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, campaign.drugLabs?.[0]?.id ?? '', 'slave'))}>Assign Slave to Lab</button>
            <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, campaign.drugLabs?.[0]?.id ?? '', 'heir'))}>Assign Heir to Lab</button>
            <button type="button" className={btn} onClick={() => apply(assignLabWorker(campaign, campaign.drugLabs?.[0]?.id ?? '', 'spouse'))}>Assign Spouse to Lab</button>
            <button type="button" className={btn} onClick={() => apply(bribeViceRegulators(campaign))}>Bribe Regulators (200 DA)</button>
            <button type="button" className={btn} onClick={() => apply(treatDrugAddiction(campaign, 'spouse'))}>Treat Spouse Addiction (150 DA)</button>
          </div>
          {(campaign.drugLabs ?? []).length > 0 && (
            <div className="text-[10px] font-mono-num text-[#A39887]">
              {(campaign.drugLabs ?? []).map((lab) => (
                <div key={lab.id}>{lab.name} · {lab.produces} · purity {lab.purity} · workers {lab.assignedSlaveIds.length + lab.assignedHeirIds.length + (lab.assignedSpouseIds?.length ?? 0)}</div>
              ))}
            </div>
          )}
        </div>

        <div className={card}>
          <div className="font-display text-xs uppercase tracking-wider text-[#F08E8E]">Domus Discipline</div>
          <p className="text-[10px] text-[#A39887]">The citadel actions are available here too: strike, beat, or dominate.</p>
          <div className="flex flex-wrap gap-1">
            <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'spouse'))}>Strike Spouse</button>
            <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'heir'))}>Strike Heir</button>
            <button type="button" className={btn} onClick={() => apply(brawlHouseholdMember(campaign, 'slave'))}>Beat Slave</button>
          </div>
        </div>

        <div className={card}>
          <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">Authority Incidents</div>
          {incidents.length === 0 ? (
            <p className="text-[10px] text-[#A39887]">No incidents yet. Advance a cycle.</p>
          ) : (
            incidents.map((incident) => (
              <div key={incident.id} className="text-[10px] border-t border-[#2F2823] pt-1 first:border-t-0">
                <div className="text-[#F5DBA0]">{incident.headline}</div>
                <div className="text-[#8B7B63]">{incident.detail}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
