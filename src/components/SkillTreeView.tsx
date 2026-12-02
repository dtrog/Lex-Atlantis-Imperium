import React from 'react';
import { ASSET_PATHS, SKILL_TREE } from '../game/data';
import { CHARACTER_TRAITS, getMoralAlignmentInfo } from '../game/lifeSimEngine';
import { CampaignState } from '../game/types';

interface SkillTreeViewProps {
  campaign: CampaignState;
  onUnlockSkill: (skillId: string) => void;
}

const BRANCHES = [
  {
    id: 'martial' as const,
    title: 'Branch I: Martial & Siege Tactics',
    subtitle: 'High-ground artillery, bastion durability, and Promethium bombardment.',
    accent: 'text-[#E06D44] border-[#8A3F25]',
  },
  {
    id: 'shadow' as const,
    title: 'Branch II: Shadow & Assassination',
    subtitle: 'Markus Vellus subversion doctrine, regulator slaying, and veiled lethality.',
    accent: 'text-[#C792E8] border-[#66417D]',
  },
  {
    id: 'imperial' as const,
    title: 'Branch III: Imperial Law & AI Synergy',
    subtitle: 'AMS trade monopolies, neural combo multipliers, and Lex Atlantis edicts.',
    accent: 'text-[#7CE0C9] border-[#2E7868]',
  },
  {
    id: 'statecraft' as const,
    title: 'Branch IV: Statecraft & the Collegium',
    subtitle: 'Persuasion, BFT quorum mastery, and the doctrinal kernel that seeds foreign minds.',
    accent: 'text-[#3EE8D2] border-[#1F6E63]',
  },
  {
    id: 'beastcraft' as const,
    title: 'Branch V: Beastcraft & the Legio',
    subtitle: 'Beastmastery, Venatio instinct, and the spliced might of the Legio Superorganico.',
    accent: 'text-[#D4A44A] border-[#6E5322]',
  },
  {
    id: 'dominion' as const,
    title: 'Branch VI: Dominion, Servitude & Eugenics',
    subtitle: 'The collar and the ledger, phrenology mastery, and the apotheosis of the throne.',
    accent: 'text-[#B83232] border-[#6E2424]',
  },
];

export const SkillTreeView: React.FC<SkillTreeViewProps> = ({ campaign, onUnlockSkill }) => {
  const moral = getMoralAlignmentInfo(campaign.ethicalScore);
  const activeTraits = (campaign.profile.traitIds ?? [])
    .map((tid) => CHARACTER_TRAITS.find((t) => t.id === tid))
    .filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="relative rounded-lg overflow-hidden border border-[#3E4A5C] min-h-[104px] flex items-end">
        <img
          src={ASSET_PATHS.loreSanctuary}
          alt="Sanctuarium Neural Doctrine Matrix"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/96 via-[#0C111C]/78 to-[#090B12]/45" />
        <div className="relative z-10 px-5 py-3.5 w-full flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
              DISCIPLINA IMPERII · SIX DOCTRINAL TREES OF MASTERY
            </div>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
              Imperial Character Sheet &amp; Neural Doctrine Mastery
            </h2>
          </div>
          <div className="font-mono-num text-xs bg-[#090B13]/85 border border-[#3C352C] rounded px-3 py-1.5 text-[#F5DBA0]">
            Level {campaign.level} · <strong>{campaign.skillPoints} SP Available</strong>
          </div>
        </div>
      </div>

      <div className="gothic-panel rounded-md px-5 py-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3B322B] pb-3">
          <div>
            <h2 className="font-display text-lg text-[#F5DBA0] tracking-wide">
              Imperial Character Sheet & Mastery Trees
            </h2>
            <p className="text-xs text-[#A39887] mt-0.5">
              {campaign.dynasty.houseName} (Gen {campaign.dynasty.generation}) · {moral.title} ({campaign.ethicalScore >= 0 ? `+${campaign.ethicalScore}` : campaign.ethicalScore})
              {activeTraits.length > 0 && ` · Traits: ${activeTraits.map((t) => t!.name).join(', ')}`}
            </p>
          </div>
          <div className="flex items-center gap-5 font-mono-num text-sm">
            <div>
              <span className="text-xs text-[#A39887] mr-1.5">Level</span>
              <span className="text-[#EAE1D0] font-semibold">{campaign.level}</span>
            </div>
            <div>
              <span className="text-xs text-[#A39887] mr-1.5">Available SP</span>
              <span className="text-[#F5DBA0] font-bold text-lg">{campaign.skillPoints}</span>
            </div>
          </div>
        </div>

        {/* 6 Core RPG Stats & 6 Civic Skills Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono-num">
          <div className="gothic-surface p-3 rounded flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#C89B54] uppercase font-display">Core Attributes</span>
            <div className="flex flex-wrap gap-3 text-[#EAE1D0]">
              <span>MGT <strong>{campaign.characterStats.might}</strong></span>
              <span>AGI <strong>{campaign.characterStats.agility}</strong></span>
              <span>INT <strong>{campaign.characterStats.intellect}</strong></span>
              <span>CHA <strong>{campaign.characterStats.charisma}</strong></span>
              <span>CUN <strong>{campaign.characterStats.cunning}</strong></span>
              <span>RES <strong>{campaign.characterStats.resilience}</strong></span>
            </div>
          </div>
          <div className="gothic-surface p-3 rounded flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#7CE0C9] uppercase font-display">Civic Skills</span>
            <div className="flex flex-wrap gap-3 text-[#EAE1D0]">
              <span>Brawl <strong>{campaign.civicSkills.brawling}</strong></span>
              <span>Stealth <strong>{campaign.civicSkills.stealthThievery}</strong></span>
              <span>Persuade <strong>{campaign.civicSkills.persuasion}</strong></span>
              <span>Barter <strong>{campaign.civicSkills.bartering}</strong></span>
              <span>Forge <strong>{campaign.civicSkills.blacksmithing}</strong></span>
              <span>Law <strong>{campaign.civicSkills.jurisprudence}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* What are Skills? — a plain-language explainer */}
      <section className="gothic-panel rounded-md p-4 space-y-2 border-[#3EE8D2]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#7CE0C9]">
            How Masteries Work
          </h3>
          <span className="font-mono-num text-[10px] text-[#A39887]">6 branches · 5 tiers each · 30 nodes</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px] leading-relaxed text-[#C6BAA6]">
          <div className="rounded border border-[#2A3440] bg-[#11161C] p-2.5">
            <div className="font-display text-[11px] uppercase text-[#F5DBA0] mb-1">Skill Points (SP)</div>
            Earn SP by <strong className="text-[#F5DBA0]">levelling up</strong> — you gain 1 SP per level from combat XP,
            plus bonuses on Gladiator victories and some narrative choices. Spend SP to permanently unlock a mastery node.
          </div>
          <div className="rounded border border-[#2A3440] bg-[#11161C] p-2.5">
            <div className="font-display text-[11px] uppercase text-[#F5DBA0] mb-1">Branches &amp; Tiers</div>
            Six doctrinal trees, each running <strong className="text-[#F5DBA0]">Tier 1 → Tier 5</strong>. A tier cannot be
            bought until the one before it is mastered, so each branch is a commitment — plan the path you want to the top.
          </div>
          <div className="rounded border border-[#2A3440] bg-[#11161C] p-2.5">
            <div className="font-display text-[11px] uppercase text-[#F5DBA0] mb-1">What a Node Gives</div>
            Nodes grant <strong className="text-[#F5DBA0]">combat stats</strong> (Attack, Max HP, Armor, Combo%),
            <strong className="text-[#F5DBA0]"> political potency</strong> (trade yield, scheme potency), and at key tiers a
            <strong className="text-[#F5DBA0]"> new combat ability</strong>. Read each card: cost in SP, effect, and the tier it requires.
          </div>
        </div>
        <p className="text-[10.5px] text-[#8B7B63] italic">
          Tip — rush a branch to Tier 3–5 for its ability unlocks (Orbital Lance, Siege Mortar, Umbra Execution, Edict of Erasure),
          or spread across branches for a stronger passive economy. Mastered nodes are permanent for this dynasty.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {BRANCHES.map((branch) => {
          const nodes = SKILL_TREE.filter((n) => n.branch === branch.id).sort((a, b) => a.tier - b.tier);
          return (
            <section key={branch.id} className="gothic-panel rounded-md p-5 flex flex-col gap-4">
              <div className="border-b border-[#3B322B] pb-3">
                <h3 className={`font-display text-sm font-bold uppercase tracking-wider ${branch.accent.split(' ')[0]}`}>
                  {branch.title}
                </h3>
                <p className="text-xs text-[#A39887] mt-1">{branch.subtitle}</p>
              </div>

              <div className="flex flex-col gap-3">
                {nodes.map((node, index) => {
                  const unlocked = campaign.unlockedSkillIds.includes(node.id);
                  const prereqMet = !node.requires || campaign.unlockedSkillIds.includes(node.requires);
                  const canBuy = !unlocked && prereqMet && campaign.skillPoints >= node.costSp;

                  return (
                    <React.Fragment key={node.id}>
                      {index > 0 && (
                        <div className="flex justify-center" aria-hidden="true">
                          <div
                            className={`w-px h-5 ${
                              prereqMet ? 'bg-[#D4A44A]' : 'bg-[#3A322B]'
                            }`}
                          />
                        </div>
                      )}
                      <div
                        className={`p-4 rounded border transition-colors ${
                          unlocked
                            ? 'bg-[#252017] border-[#D4A44A]'
                            : prereqMet
                              ? 'bg-[#19161D] border-[#4A3E33]'
                              : 'bg-[#121015] border-[#2A2420] opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold text-[#F5DBA0]">
                            Tier {node.tier} · {node.name}
                          </span>
                          <span className="font-mono-num text-xs text-[#C89B54] shrink-0">
                            {unlocked ? 'Mastered' : `${node.costSp} SP`}
                          </span>
                        </div>
                        <p className="text-xs text-[#C6BAA6] mt-1.5 leading-relaxed">
                          {node.description}
                        </p>
                        {!unlocked && (
                          <div className="mt-3">
                            <button
                              type="button"
                              disabled={!canBuy}
                              onClick={() => onUnlockSkill(node.id)}
                              className="w-full py-2 px-3 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider rounded hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                            >
                              {!prereqMet
                                ? 'Requires Previous Tier'
                                : campaign.skillPoints < node.costSp
                                  ? `Need ${node.costSp} SP`
                                  : `Unlock ${node.name}`}
                            </button>
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
