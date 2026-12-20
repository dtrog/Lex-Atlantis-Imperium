import React, { useMemo, useState } from 'react';
import { ASSET_PATHS, SKILL_TREE } from '../game/data';
import { canBuySkill, skillPrereqMet } from '../game/access';
import { CHARACTER_TRAITS, getMoralAlignmentInfo } from '../game/lifeSimEngine';
import { CampaignState } from '../game/types';

interface SkillTreeViewProps {
  campaign: CampaignState;
  onUnlockSkill: (skillId: string) => void;
}

const BRANCHES = [
  {
    id: 'martial' as const,
    short: 'Martial',
    title: 'Branch I: Martial & Siege Tactics',
    subtitle: 'High-ground artillery, bastion durability, and Promethium bombardment.',
    accent: 'text-[#E06D44] border-[#8A3F25]',
    active: 'border-[#E06D44] bg-[#2A1710] text-[#F0A882]',
  },
  {
    id: 'shadow' as const,
    short: 'Shadow',
    title: 'Branch II: Shadow & Assassination',
    subtitle: 'Markus Vellus subversion doctrine, regulator slaying, and veiled lethality.',
    accent: 'text-[#C792E8] border-[#66417D]',
    active: 'border-[#8C5BB0] bg-[#22162B] text-[#DDB6F5]',
  },
  {
    id: 'imperial' as const,
    short: 'Imperial',
    title: 'Branch III: Imperial Law & AI Synergy',
    subtitle: 'AMS trade monopolies, neural combo multipliers, and Lex Atlantis edicts.',
    accent: 'text-[#7CE0C9] border-[#2E7868]',
    active: 'border-[#3DA68F] bg-[#132622] text-[#9BEBD9]',
  },
  {
    id: 'statecraft' as const,
    short: 'Statecraft',
    title: 'Branch IV: Statecraft & the Collegium',
    subtitle: 'Persuasion, BFT quorum mastery, and the doctrinal kernel that seeds foreign minds.',
    accent: 'text-[#3EE8D2] border-[#1F6E63]',
    active: 'border-[#3EE8D2] bg-[#0F2624] text-[#8FF7EB]',
  },
  {
    id: 'beastcraft' as const,
    short: 'Beastcraft',
    title: 'Branch V: Beastcraft & the Legio',
    subtitle: 'Beastmastery, Venatio instinct, and the spliced might of the Legio Superorganico.',
    accent: 'text-[#D4A44A] border-[#6E5322]',
    active: 'border-[#D4A44A] bg-[#241C10] text-[#F0D08F]',
  },
  {
    id: 'dominion' as const,
    short: 'Dominion',
    title: 'Branch VI: Dominion, Servitude & Eugenics',
    subtitle: 'The collar and the ledger, phrenology mastery, and the apotheosis of the throne.',
    accent: 'text-[#B83232] border-[#6E2424]',
    active: 'border-[#B83232] bg-[#261113] text-[#F08E8E]',
  },
];

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({ campaign, onUnlockSkill }) => {
  const [branchId, setBranchId] = useState<(typeof BRANCHES)[number]['id']>('martial');
  const moral = getMoralAlignmentInfo(campaign.ethicalScore);
  const unlockedIds = campaign.unlockedSkillIds ?? [];
  const activeTraits = (campaign.profile.traitIds ?? [])
    .map((tid) => CHARACTER_TRAITS.find((t) => t.id === tid))
    .filter(Boolean);

  const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0];
  const nodes = useMemo(
    () => SKILL_TREE.filter((n) => n.branch === branchId).sort((a, b) => a.tier - b.tier),
    [branchId]
  );
  const masteredInBranch = nodes.filter((n) => unlockedIds.includes(n.id)).length;
  const totalMastered = unlockedIds.filter((id) => SKILL_TREE.some((n) => n.id === id)).length;
  const nextNode = nodes.find((n) => !unlockedIds.includes(n.id));

  return (
    <div className="space-y-4">
      {/* Compact header: one banner instead of two stacked panels */}
      <div className="relative rounded-lg overflow-hidden border border-[#3E4A5C] min-h-[92px] flex items-end">
        <img
          src={ASSET_PATHS.loreSkillTreeSchola}
          alt="Schola of Six Doctrines — thirty doctrinal nodes across six marble pillars"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/96 via-[#0C111C]/82 to-[#090B12]/50" />
        <div className="relative z-10 px-5 py-3 w-full flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
              DISCIPLINA IMPERII · SIX MASTERY BRANCHES
            </div>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
              Skills &amp; Advancement
            </h2>
            <p className="text-[11px] text-[#A39887] mt-0.5">
              {campaign.dynasty.houseName} · {moral.title} (
              {campaign.ethicalScore >= 0 ? `+${campaign.ethicalScore}` : campaign.ethicalScore})
              {activeTraits.length > 0 && ` · ${activeTraits.map((t) => t!.name).join(', ')}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-num text-[11px] text-[#A39887]">
              Level <strong className="text-[#EAE1D0]">{campaign.level}</strong>
            </span>
            <span
              className={`font-mono-num text-sm rounded px-3 py-1.5 border ${
                campaign.skillPoints > 0
                  ? 'border-[#3DA68F] bg-[#132622] text-[#9BEBD9]'
                  : 'border-[#3C352C] bg-[#090B13]/85 text-[#C6BAA6]'
              }`}
            >
              <strong>{campaign.skillPoints}</strong> SP available
            </span>
          </div>
        </div>
      </div>

      {/* One-line guidance instead of a three-column explainer */}
      <div className="gothic-panel rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#C6BAA6]">
        <span>
          Pick a branch, then spend SP down its five tiers. Each tier unlocks the next.
        </span>
        <span className="font-mono-num text-[10px] text-[#8B7B63]">
          {totalMastered}/30 nodes mastered · {campaign.skillPoints} SP ready
        </span>
      </div>

      {/* Branch selector — one branch at a time keeps the page short */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
        {BRANCHES.map((b) => {
          const branchNodes = SKILL_TREE.filter((n) => n.branch === b.id);
          const mastered = branchNodes.filter((n) => unlockedIds.includes(n.id)).length;
          const selected = b.id === branchId;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setBranchId(b.id)}
              aria-pressed={selected}
              data-testid={`skill-branch-${b.id}`}
              className={`text-left rounded-md border px-3 py-2 transition-colors ${
                selected
                  ? b.active
                  : 'border-[#2E3142] bg-[#12141B] text-[#A4AEBF] hover:border-[#6B573C] hover:text-[#EAE1D0]'
              }`}
            >
              <div className="font-display text-xs font-bold uppercase tracking-wider">{b.short}</div>
              <div className="font-mono-num text-[10px] opacity-80 mt-0.5">{mastered}/5 mastered</div>
            </button>
          );
        })}
      </div>

      {/* Selected branch */}
      <section className="gothic-panel rounded-md p-4 sm:p-5 space-y-3">
        <div className="border-b border-[#3B322B] pb-2.5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className={`font-display text-sm font-bold uppercase tracking-wider ${branch.accent.split(' ')[0]}`}>
              {branch.title}
            </h3>
            <p className="text-xs text-[#A39887] mt-1">{branch.subtitle}</p>
          </div>
          <span className="font-mono-num text-[10px] text-[#8B7B63]">
            {masteredInBranch}/5 mastered
            {nextNode && ` · next: Tier ${nextNode.tier} (${nextNode.costSp} SP)`}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {nodes.map((node) => {
            const unlocked = unlockedIds.includes(node.id);
            const prereqMet = skillPrereqMet(campaign, node);
            const canBuy = canBuySkill(campaign, node);
            const status = unlocked
              ? 'Mastered'
              : !prereqMet
                ? 'Locked — previous tier required'
                : campaign.skillPoints < node.costSp
                  ? `Need ${node.costSp} SP`
                  : `${node.costSp} SP`;
            return (
              <div
                key={node.id}
                data-testid={`skill-node-${node.id}`}
                className={`rounded border px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${
                  unlocked
                    ? 'bg-[#252017] border-[#D4A44A]'
                    : prereqMet
                      ? 'bg-[#19161D] border-[#4A3E33]'
                      : 'bg-[#121015] border-[#2A2420] opacity-70'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#8B7B63]">
                      Tier {node.tier}
                    </span>
                    <span className="font-display text-sm font-bold text-[#F5DBA0]">{node.name}</span>
                  </div>
                  <p className="text-xs text-[#C6BAA6] mt-1 leading-relaxed">{node.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[11px] text-[#C89B54] min-w-[4.5rem] text-right">
                    {status}
                  </span>
                  {!unlocked && (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUnlockSkill(node.id)}
                      data-testid={`skill-unlock-${node.id}`}
                      className="px-3 py-1.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                    >
                      {canBuy
                        ? `Unlock · ${node.costSp} SP`
                        : prereqMet
                          ? `Need ${node.costSp} SP`
                          : 'Previous tier'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <details className="text-[11px] text-[#A39887]">
          <summary className="cursor-pointer select-none font-display uppercase tracking-wider text-[10px] text-[#7CE0C9]">
            How SP and tiers work
          </summary>
          <div className="mt-2 space-y-1.5 leading-relaxed">
            <p>
              Earn 1 SP per level from combat XP, plus bonuses on Gladiator victories and some narrative
              choices. Unlocks are permanent for this dynasty.
            </p>
            <p>
              A tier cannot be bought until the one before it is mastered. High tiers unlock abilities such as
              Orbital Lance, Siege Mortar, Umbra Execution, and Edict of Erasure; lower tiers mostly grant
              passive stats.
            </p>
          </div>
        </details>
      </section>
    </div>
  );
};
