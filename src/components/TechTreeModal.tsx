import React, { useMemo } from 'react';
import { TECHNOLOGIES } from '../game/diplomacyEngine';
import type { CampaignState } from '../game/types';

interface TechTreeModalProps {
  campaign: CampaignState;
  onClose: () => void;
  onResearchTech: (techId: string) => { ok: boolean; message: string };
}

/**
 * The Research Window — the full technology tree, grouped by tier, showing each
 * tech's prerequisites, cost and status, with a research button per node.
 */
export const TechTreeModal: React.FC<TechTreeModalProps> = ({ campaign, onClose, onResearchTech }) => {
  const tiers = useMemo(() => {
    const byTier = new Map<number, typeof TECHNOLOGIES>();
    for (const tech of TECHNOLOGIES) {
      const list = byTier.get(tech.tier) ?? [];
      list.push(tech);
      byTier.set(tech.tier, list);
    }
    return Array.from(byTier.entries()).sort((a, b) => a[0] - b[0]);
  }, []);

  const isResearched = (id: string) => campaign.researchedTechs.includes(id);
  const isLocked = (req?: string) => Boolean(req) && !isResearched(req as string);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] overflow-hidden rounded-lg border border-[#D4A44A]/60 bg-[#0F0D12] shadow-[0_0_80px_rgba(212,164,74,0.25)] flex flex-col">
        <div className="flex items-center justify-between border-b border-[#3B322B] px-4 py-3">
          <div>
            <h2 className="font-display text-lg text-[#F5DBA0]">Research Window — Technology Tree</h2>
            <p className="font-mono-num text-[10px] text-[#A39887]">
              {campaign.researchedTechs.length}/{TECHNOLOGIES.length} technologies researched · {campaign.dinarii} DA ·{' '}
              {campaign.energyStockpile} energy
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#5B4933] bg-[#1A1613] text-[#EAE1D0] text-xs font-display uppercase hover:border-[#D4A44A]"
          >
            Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tiers.map(([tier, techs]) => (
            <div key={tier}>
              <div className="mb-2 flex items-center gap-2">
                <span className="font-mono-num text-[10px] px-2 py-0.5 rounded bg-[#2D2415] text-[#F5DBA0] uppercase tracking-widest">
                  Tier {tier}
                </span>
                <div className="h-px flex-1 bg-[#2F2823]" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {techs.map((tech) => {
                  const researched = isResearched(tech.id);
                  const locked = isLocked(tech.requires);
                  const affordable =
                    campaign.dinarii >= tech.costDinarii && campaign.energyStockpile >= tech.costEnergy;
                  const reqName = tech.requires ? TECHNOLOGIES.find((t) => t.id === tech.requires)?.name : null;
                  const disabled = researched || locked || !affordable;

                  return (
                    <div
                      key={tech.id}
                      className={`rounded border p-3 space-y-1.5 ${
                        researched
                          ? 'border-[#3DA68F] bg-[#0F1E1B]'
                          : locked
                            ? 'border-[#3B322B] bg-[#121016] opacity-70'
                            : 'border-[#4A3E33] bg-[#141118]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#F5DBA0]">{tech.name}</span>
                        <span
                          className={`font-mono-num text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider ${
                            researched
                              ? 'bg-[#132622] text-[#7CE0C9]'
                              : locked
                                ? 'bg-[#1F1215] text-[#F08E8E]'
                                : 'bg-[#2D2415] text-[#F5DBA0]'
                          }`}
                        >
                          {researched ? 'Researched' : locked ? 'Locked' : affordable ? 'Available' : 'Too costly'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#C6BAA6] leading-snug">{tech.description}</p>
                      <p className="text-[10px] text-[#7CE0C9] leading-snug">
                        <span className="text-[#A39887]">Effect: </span>
                        {tech.effect}
                      </p>
                      {reqName && (
                        <p className={`text-[10px] ${locked ? 'text-[#F08E8E]' : 'text-[#A39887]'}`}>
                          Requires: {reqName}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="font-mono-num text-[10px] text-[#A39887]">
                          {tech.costDinarii} DA + {tech.costEnergy} energy
                        </span>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => onResearchTech(tech.id)}
                          className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {researched ? 'Researched' : locked ? 'Locked' : 'Research'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
