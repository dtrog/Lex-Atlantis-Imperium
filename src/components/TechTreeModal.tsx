import React, { useMemo } from 'react';
import { TECH_BRANCHES, TECHNOLOGIES, type TechBranch, type TechDef } from '../game/diplomacyEngine';
import type { CampaignState } from '../game/types';

interface TechTreeModalProps {
  campaign: CampaignState;
  onClose: () => void;
  onResearchTech: (techId: string) => { ok: boolean; message: string };
}

const BRANCH_ORDER: TechBranch[] = ['energy', 'doctrine', 'genetics', 'wunderwaffe'];

function reqNames(tech: TechDef): string[] {
  const ids = [...(tech.requires ? [tech.requires] : []), ...(tech.requiresAll ?? [])];
  return ids.map((id) => TECHNOLOGIES.find((t) => t.id === id)?.name ?? id);
}

function missingTechs(campaign: CampaignState, tech: TechDef): string[] {
  const ids = [...(tech.requires ? [tech.requires] : []), ...(tech.requiresAll ?? [])];
  return ids.filter((id) => !campaign.researchedTechs.includes(id));
}

/**
 * The Research Window — four lanes, one budget. Every node shows what it costs,
 * what it unlocks, why it matters and exactly which prerequisite is missing.
 */
export const TechTreeModal: React.FC<TechTreeModalProps> = ({ campaign, onClose, onResearchTech }) => {
  const researched = (id: string) => campaign.researchedTechs.includes(id);

  const recommended = useMemo(() => {
    const available = TECHNOLOGIES.filter((tech) => !researched(tech.id) && missingTechs(campaign, tech).length === 0);
    const affordable = available
      .filter((tech) => campaign.dinarii >= tech.costDinarii && campaign.energyStockpile >= tech.costEnergy)
      .sort((a, b) => a.tier - b.tier || a.costDinarii - b.costDinarii);
    if (affordable[0]) return affordable[0];
    const any = available.sort((a, b) => a.tier - b.tier)[0];
    if (any) return any;
    return TECHNOLOGIES.filter((tech) => !researched(tech.id)).sort((a, b) => a.tier - b.tier)[0] ?? null;
  }, [campaign]);

  const byBranch = useMemo(() => {
    const map = new Map<TechBranch, TechDef[]>();
    for (const branch of BRANCH_ORDER) map.set(branch, []);
    for (const tech of TECHNOLOGIES) {
      const list = map.get(tech.branch) ?? [];
      list.push(tech);
      map.set(tech.branch, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.tier - b.tier || a.costDinarii - b.costDinarii);
    return map;
  }, []);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3"
      role="dialog"
      aria-modal="true"
      data-testid="tech-tree-modal"
    >
      <div className="w-full max-w-6xl max-h-[92vh] overflow-hidden rounded-lg border border-[#D4A44A]/60 bg-[#0F0D12] shadow-[0_0_90px_rgba(212,164,74,0.25)] flex flex-col">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3B322B] px-4 py-3">
          <div>
            <div className="font-mono-num text-[9px] uppercase tracking-[0.28em] text-[#3EE8D2]">
              OFFICINA SCIENTIAE · RESEARCH WINDOW
            </div>
            <h2 className="font-display text-xl text-[#F5DBA0]">Four Lanes of the Imperium</h2>
            <p className="font-mono-num text-[10px] text-[#A39887] mt-0.5">
              {campaign.researchedTechs.length}/{TECHNOLOGIES.length} researched · {campaign.dinarii} DA · {campaign.energyStockpile} energy
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#5B4933] bg-[#1A1613] text-[#EAE1D0] text-xs font-display uppercase hover:border-[#D4A44A]"
          >
            Close the Research Window
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="rounded border border-[#2F2823] bg-[#141118] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm text-[#F5DBA0]">How to read this tree</h3>
                <p className="text-[10px] text-[#A39887] mt-0.5">
                  Research is permanent. Prerequisites are absolute. A lane that stalls usually means the Aether Grid is behind — energy gates every late node.
                </p>
              </div>
              <span className="font-mono-num text-[10px] text-[#C89B54]">4 lanes · {TECHNOLOGIES.length} nodes</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mt-2">
              {BRANCH_ORDER.map((id) => {
                const meta = TECH_BRANCHES[id];
                const total = byBranch.get(id)?.length ?? 0;
                const done = (byBranch.get(id) ?? []).filter((t) => researched(t.id)).length;
                return (
                  <div key={id} className="rounded border border-[#332B24] bg-[#100D14] p-2" style={{ borderLeftColor: meta.color, borderLeftWidth: 3 }}>
                    <div className="font-display text-[11px] font-bold" style={{ color: meta.color }}>{meta.name}</div>
                    <div className="font-mono-num text-[9px] text-[#7A7062]">{meta.latin} · {done}/{total}</div>
                    <p className="text-[9px] text-[#9C9283] leading-snug mt-1">{meta.blurb}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {recommended && (
            <div className="rounded border border-[#D4A44A]/60 bg-[#201A10] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#C89B54]">Recommended next</div>
                  <div className="font-display text-sm font-bold text-[#F5DBA0]">{recommended.name}</div>
                  <p className="text-[10px] text-[#C6BAA6] mt-0.5">{recommended.rationale}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-[10px] text-[#A39887]">{recommended.costDinarii} DA + {recommended.costEnergy} energy</div>
                  <button
                    type="button"
                    disabled={researched(recommended.id) || missingTechs(campaign, recommended).length > 0 || campaign.dinarii < recommended.costDinarii || campaign.energyStockpile < recommended.costEnergy}
                    onClick={() => onResearchTech(recommended.id)}
                    className="mt-1 px-3 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40"
                  >
                    Research now
                  </button>
                </div>
              </div>
            </div>
          )}

          {BRANCH_ORDER.map((branchId) => {
            const meta = TECH_BRANCHES[branchId];
            const techs = byBranch.get(branchId) ?? [];
            return (
              <section key={branchId} aria-label={meta.name + ' research lane'}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-[10px] px-2 py-0.5 rounded uppercase tracking-widest" style={{ background: '#1A1613', color: meta.color }}>
                    {meta.name}
                  </span>
                  <span className="font-mono-num text-[9px] text-[#7A7062]">{meta.latin}</span>
                  <div className="h-px flex-1" style={{ background: meta.color + '44' }} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {techs.map((tech) => {
                    const done = researched(tech.id);
                    const missing = missingTechs(campaign, tech);
                    const locked = missing.length > 0;
                    const affordable = campaign.dinarii >= tech.costDinarii && campaign.energyStockpile >= tech.costEnergy;
                    const disabled = done || locked || !affordable;
                    const status = done ? 'Researched' : locked ? 'Locked' : affordable ? 'Available' : 'Too costly';
                    return (
                      <article
                        key={tech.id}
                        className={'rounded border p-3 space-y-1.5 ' + (done ? 'border-[#3DA68F] bg-[#0F1E1B]' : locked ? 'border-[#3B322B] bg-[#121016] opacity-80' : 'border-[#4A3E33] bg-[#141118]')}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-[#2D2415] text-[#F5DBA0]">T{tech.tier}</span>
                            <span className="font-display text-sm font-bold text-[#F5DBA0] truncate">{tech.name}</span>
                          </div>
                          <span className={'font-mono-num text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider ' + (done ? 'bg-[#132622] text-[#7CE0C9]' : locked ? 'bg-[#1F1215] text-[#F08E8E]' : 'bg-[#2D2415] text-[#F5DBA0]')}>
                            {status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#C6BAA6] leading-snug">{tech.description}</p>
                        <p className="text-[10px] text-[#7CE0C9] leading-snug"><span className="text-[#A39887]">Effect: </span>{tech.effect}</p>
                        <p className="text-[10px] text-[#9C9283] leading-snug"><span className="text-[#A39887]">Why: </span>{tech.rationale}</p>
                        {reqNames(tech).length > 0 && (
                          <p className={'text-[10px] ' + (locked ? 'text-[#F08E8E]' : 'text-[#A39887]')}>
                            Requires: {reqNames(tech).join(' + ')}
                          </p>
                        )}
                        <p className="text-[10px] text-[#C89B54] leading-snug">Unlocks: {tech.unlocks.join(' · ')}</p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="font-mono-num text-[10px] text-[#A39887]">{tech.costDinarii} DA + {tech.costEnergy} energy</span>
                          <button
                            type="button"
                            disabled={disabled}
                            onClick={() => onResearchTech(tech.id)}
                            className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] hover:bg-[#1B3530] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            {done ? 'Researched' : locked ? 'Locked' : 'Research'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
