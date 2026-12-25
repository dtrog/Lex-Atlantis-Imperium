import React, { useState } from 'react';
import type { CampaignState } from '../game/types';
import { WUNDERWAFFEN_CATALOG, type WunderwaffeBranch, type WunderwaffeDef } from '../game/psychwarEngine';
import { getTechDef } from '../game/diplomacyEngine';
import { canPerformAction } from '../game/actionGating';

interface WunderwaffenPanelProps {
  campaign: CampaignState;
  onDevelop: (weaponId: string) => void;
  onDeploy: (weaponId: string, nationId: string) => void;
}

const BRANCH_META: Record<WunderwaffeBranch, { name: string; color: string; blurb: string }> = {
  solar: { name: 'Solar', color: '#E0B04E', blurb: 'Mirror arrays and focused light.' },
  ballistic: { name: 'Ballistic', color: '#F08E8E', blurb: 'Rail bombardment and kinetic ruin.' },
  bio: { name: 'Bio', color: '#C792E8', blurb: 'Plague, flesh-gardens and grown colossi.' },
  psych: { name: 'Psych', color: '#3EE8D2', blurb: 'Deepfakes, dream choirs and semantic capture.' },
  void: { name: 'Void', color: '#8FA7FF', blurb: 'Aether phase and cyber burial.' },
  chronal: { name: 'Chronal', color: '#F5DBA0', blurb: 'The capstone. Defeat made permanent.' },
};

function missingTechs(campaign: CampaignState, weapon: WunderwaffeDef): string[] {
  const ids = [...(weapon.requiresTech ? [weapon.requiresTech] : []), ...(weapon.requiresTechs ?? [])];
  return ids.filter((id) => !campaign.researchedTechs.includes(id));
}

/**
 * The Wunderwerk — the wonder-weapon catalogue. Each card explains its branch,
 * its tech gate, its effect on the target and its moral bill. Deployment is
 * one-use: there is no undeploy, no refund, and no quiet way to do it.
 */
export const WunderwaffenPanel: React.FC<WunderwaffenPanelProps> = ({ campaign, onDevelop, onDeploy }) => {
  const [targetId, setTargetId] = useState('');
  const availableTargets = campaign.nations.filter((n) => n.stance !== 'subjugated');
  const target = availableTargets.find((n) => n.id === targetId) ?? availableTargets[0] ?? null;
  const gate = canPerformAction(campaign, 'develop_wonder_weapon');
  const deployGate = canPerformAction(campaign, 'deploy_wonder_weapon');
  const developedCount = campaign.wonderWeapons.length;
  // Additive potency from the three Wunderwerk nodes (doctrine/finance-engine.md §IV).
  const potency =
    1 +
    (campaign.researchedTechs.includes('wunderwaffe_ballistics') ? 0.1 : 0) +
    (campaign.researchedTechs.includes('aether_phase') ? 0.15 : 0) +
    (campaign.researchedTechs.includes('apotheosis_engine') ? 0.25 : 0);

  return (
    <section className="gothic-panel rounded-lg p-4 space-y-3" aria-label="Wunderwaffen wonder weapons">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#3B322B] pb-3">
        <div>
          <div className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#F08E8E]">OFFICINA MIRABILIS</div>
          <h3 className="font-display text-base text-[#F5DBA0]">Wunderwaffen — Wonder Weapons</h3>
          <p className="text-[11px] text-[#A39887] mt-0.5 max-w-3xl">
            One-use strategic rewrites. Develop with DA + energy, deploy once on a nation, and live with the map you made.
            Tech gates are absolute; late weapons need multiple research lanes to converge.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-[10px] text-[#7CE0C9]">{developedCount}/{WUNDERWAFFEN_CATALOG.length} developed</span>
          <span
            className="font-mono-num text-[10px] text-[#F5DBA0]"
            title="Wunderwaffe Ballistics +10%, Aether Phase +15%, Apotheosis Engine +25%"
          >
            Potency ×{potency.toFixed(2)}
          </span>
          <span className={'font-mono-num text-[10px] px-2 py-0.5 rounded border ' + (gate.allowed ? 'border-[#3DA68F] text-[#7CE0C9]' : 'border-[#8C2F36] text-[#F08E8E]')}>
            {gate.allowed ? 'Imperator authority' : 'Requires Imperator / mandate'}
          </span>
        </div>
      </div>

      {!gate.allowed && (
        <p className="text-[10px] text-[#F08E8E] rounded border border-[#5A2A2E] bg-[#1F1215] px-3 py-2">
          The Wunderwerk answers only to the Imperator. Accept an imperial mission that grants the office, or ascend the ladder.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <label className="font-mono-num text-[10px] uppercase tracking-wider text-[#A39887]" htmlFor="wunder-target">
          Target nation
        </label>
        <select
          id="wunder-target"
          value={target?.id ?? ''}
          onChange={(e) => setTargetId(e.target.value)}
          className="bg-[#100D14] border border-[#4A3E33] rounded px-2 py-1 text-[11px] text-[#EAE1D0] focus:border-[#D4A44A] outline-none"
        >
          {availableTargets.length === 0 ? (
            <option value="">Every nation is already subjugated</option>
          ) : (
            availableTargets.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} — stability {n.stability}, grip {n.regulatoryGrip}
              </option>
            ))
          )}
        </select>
        <span className="text-[10px] ink-meta">Deployment effects apply to this nation and are permanent.</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {WUNDERWAFFEN_CATALOG.map((weapon) => {
          const developed = campaign.wonderWeapons.includes(weapon.id);
          const deployed = campaign.deployedWonderWeapons.includes(weapon.id);
          const missing = missingTechs(campaign, weapon);
          const techBlocked = missing.length > 0;
          const canAfford = campaign.dinarii >= weapon.costDinarii && campaign.energyStockpile >= weapon.costEnergy;
          const branch = BRANCH_META[weapon.branch];
          return (
            <article key={weapon.id} className={'rounded border p-3 space-y-1.5 ' + (deployed ? 'border-[#3DA68F] bg-[#0F1E1B]' : developed ? 'border-[#D4A44A] bg-[#1A1610]' : 'border-[#4A3E33] bg-[#141118]')}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-num text-[9px] uppercase tracking-wider" style={{ color: branch.color }}>
                    {branch.name} · {weapon.epithet}
                  </div>
                  <div className="font-display text-sm font-bold text-[#F5DBA0]">{weapon.name}</div>
                </div>
                <span className={'font-mono-num text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider ' + (deployed ? 'bg-[#132622] text-[#7CE0C9]' : developed ? 'bg-[#2D2415] text-[#F5DBA0]' : 'bg-[#1F1215] text-[#A39887]')}>
                  {deployed ? 'Deployed' : developed ? 'Ready' : 'Not built'}
                </span>
              </div>
              <p className="text-[11px] text-[#C6BAA6] leading-snug">{weapon.description}</p>
              <p className="text-[10px] text-[#9C9283] leading-snug italic">{weapon.lore}</p>
              <p className="text-[10px] text-[#7CE0C9] leading-snug"><span className="text-[#A39887]">Effect: </span>{weapon.effectLine}</p>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono-num text-[9px] text-[#A39887]">
                <span>+{weapon.dominance} DOM</span>
                {potency > 1 && (
                  <span className="text-[#F5DBA0]">
                    → +{Math.round(weapon.dominance * potency)} deployed
                  </span>
                )}
                <span>−{weapon.stability} stability</span>
                <span>−{weapon.regulatoryGrip} grip</span>
                <span>+{weapon.doctrineSpread} doctrine</span>
                <span className={weapon.tyranny >= 8 ? 'text-[#F08E8E]' : ''}>+{weapon.tyranny} tyranny</span>
                {weapon.arenaFervor ? <span className="text-[#F5DBA0]">+{weapon.arenaFervor} arena fervour</span> : null}
              </div>
              {(weapon.requiresTech || weapon.requiresTechs) && (
                <p className={'text-[10px] ' + (techBlocked ? 'text-[#F08E8E]' : 'text-[#A39887]')}>
                  Requires: {[...(weapon.requiresTech ? [weapon.requiresTech] : []), ...(weapon.requiresTechs ?? [])]
                    .map((id) => getTechDef(id)?.name ?? id)
                    .join(' + ')}
                  {techBlocked ? ' — missing ' + missing.map((id) => getTechDef(id)?.name ?? id).join(' + ') : ''}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="font-mono-num text-[10px] text-[#A39887]">{weapon.costDinarii} DA + {weapon.costEnergy} energy</span>
                <div className="flex flex-wrap gap-1.5">
                  {!developed && (
                    <button
                      type="button"
                      disabled={!gate.allowed || techBlocked || !canAfford}
                      title={!gate.allowed ? gate.reason : techBlocked ? 'Missing technology' : !canAfford ? 'Not enough DA or energy' : undefined}
                      onClick={() => onDevelop(weapon.id)}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Develop
                    </button>
                  )}
                  {developed && !deployed && (
                    <button
                      type="button"
                      disabled={!deployGate.allowed || !target}
                      title={!deployGate.allowed ? deployGate.reason : !target ? 'No unsubjugated target' : undefined}
                      onClick={() => target && onDeploy(weapon.id, target.id)}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Deploy on {target ? target.name : '—'}
                    </button>
                  )}
                  {deployed && <span className="text-[10px] ink-meta italic">Spent. The map remembers.</span>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
