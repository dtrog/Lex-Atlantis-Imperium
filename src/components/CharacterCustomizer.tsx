import React, { useMemo, useState } from 'react';
import { AI_COMPANIONS, ASSET_PATHS, CITIZEN_ROLES } from '../game/data';
import { CHARACTER_TRAITS, computeInitialStatsAndSkills, getMoralAlignmentInfo, rollCharacterStats } from '../game/lifeSimEngine';
import { computeMoralCompass } from '../game/morality';
import { AICompanionId, CharacterProfile, CitizenRoleId, HouseSigilId, TraitId } from '../game/types';
import { HouseSigilIcon } from './GothicIcons';

interface CharacterCustomizerProps {
  initialProfile: CharacterProfile;
  onConfirm: (profile: CharacterProfile) => void;
  onBack: () => void;
}

const SIGILS: Array<{ id: HouseSigilId; label: string }> = [
  { id: 'aquila', label: 'Iron Aquila' },
  { id: 'trident', label: 'Atlantean Trident' },
  { id: 'scales', label: 'Lex Scales' },
  { id: 'eclipse', label: 'Umbra Eclipse' },
];

export const CharacterCustomizer: React.FC<CharacterCustomizerProps> = ({
  initialProfile,
  onConfirm,
  onBack,
}) => {
  const [name, setName] = useState(initialProfile.name);
  const [gender, setGender] = useState<'male' | 'female'>(initialProfile.gender ?? 'male');
  const [roleId, setRoleId] = useState<CitizenRoleId>(initialProfile.roleId);
  const [companionId, setCompanionId] = useState<AICompanionId>(initialProfile.companionId);
  const [sigilId, setSigilId] = useState<HouseSigilId>(initialProfile.sigilId);
  const [traitIds, setTraitIds] = useState<TraitId[]>(
    initialProfile.traitIds?.length ? initialProfile.traitIds.slice(0, 2) : ['ascetic_jurist']
  );
  const [statSeed, setStatSeed] = useState<number>(
    initialProfile.statSeed ?? Math.floor(Math.random() * 0xffffffff)
  );
  const [nameError, setNameError] = useState<string | null>(null);

  const selectedRole = CITIZEN_ROLES.find((r) => r.id === roleId) ?? CITIZEN_ROLES[0];
  const selectedComp = AI_COMPANIONS.find((c) => c.id === companionId) ?? AI_COMPANIONS[0];

  const preview = useMemo(
    () => rollCharacterStats(roleId, traitIds, statSeed),
    [roleId, traitIds, statSeed]
  );
  const compass = useMemo(
    () => computeMoralCompass(traitIds, sigilId, companionId, preview.stats),
    [traitIds, sigilId, companionId, preview.stats]
  );
  const moralPreview = useMemo(() => getMoralAlignmentInfo(compass.score), [compass.score]);

  const toggleTrait = (tid: TraitId) => {
    setTraitIds((prev) => {
      if (prev.includes(tid)) return prev.filter((id) => id !== tid);
      if (prev.length >= 2) return [prev[1], tid];
      return [...prev, tid];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Enter a citizen designation before sealing the registry.');
      return;
    }
    setNameError(null);
    onConfirm({ name: trimmed, gender, roleId, companionId, sigilId, traitIds, statSeed });
  };

  return (
    <main className="min-h-screen w-full bg-[#0B0A0C] text-[#EAE1D0] flex items-center justify-center p-4 md:p-8">
      <form
        onSubmit={handleSubmit}
        className="gothic-panel w-full max-w-6xl rounded-md p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3B322B] pb-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl text-[#F2D594] tracking-wide">
              Imperial Citizen Registry
            </h1>
            <p className="text-sm text-[#A39887] mt-1">
              Inscribe your human citizen role, moral traits, and Successor AI companion before your §9999.9999 Vetting Trial.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 text-xs font-display uppercase tracking-wider text-[#C6BAA6] border border-[#3B322B] rounded hover:border-[#D4A44A] hover:text-[#F5DBA0] transition-colors whitespace-nowrap shrink-0"
          >
            Back to Title
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Citizen Identity, Sigil, Live Stat & Moral Preview */}
          <div className="lg:col-span-4 space-y-4">
            <div className="gothic-surface rounded p-4 flex items-center gap-4">
              <img
                src={gender === 'female' ? ASSET_PATHS.heroinePortrait : ASSET_PATHS.heroPortrait}
                alt="Human Imperial Operative Portrait"
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded object-cover border border-[#6E593D] shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[#D4A44A]">
                  <HouseSigilIcon sigil={sigilId} className="w-5 h-5 shrink-0" />
                  <span className="font-display text-base font-bold truncate">
                    {name.trim() || 'Unnamed Citizen'}
                  </span>
                </div>
                <p className="text-xs text-[#A39887] mt-0.5">
                  {gender === 'female' ? 'Domina' : 'Dominus'} · {selectedRole.name}
                </p>
                <p className="text-xs font-mono-num text-[#C89B54] mt-1">
                  HP {selectedRole.bonusStats.maxHp} · ATK {selectedRole.bonusStats.attack} · {selectedRole.bonusStats.startingDinarii} DA
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="citizen-name-input" className="block text-xs font-display uppercase tracking-wider text-[#C6BAA6] mb-1.5">
                Citizen & House Name
              </label>
              <input
                id="citizen-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                maxLength={32}
                placeholder={gender === 'female' ? 'e.g. Valeria Corvus' : 'e.g. Valerius Corvus'}
                className="w-full px-3.5 py-2.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-sm text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
              />
              {nameError && (
                <p role="alert" className="text-xs text-[#E06D6D] mt-1.5">
                  {nameError}
                </p>
              )}
            </div>

            <div>
              <span className="block text-xs font-display uppercase tracking-wider text-[#C6BAA6] mb-1.5">
                Citizen Gender
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['male', 'Male (Dominus / Imperator)', 'Valerius Corvus'],
                    ['female', 'Female (Domina / Imperatrix)', 'Valeria Corvus'],
                  ] as const
                ).map(([gId, label, suggestedName]) => (
                  <button
                    key={gId}
                    type="button"
                    onClick={() => {
                      setGender(gId);
                      if (name === 'Valerius Corvus' || name === 'Valeria Corvus') {
                        setName(suggestedName);
                      }
                    }}
                    className={`px-3 py-2 rounded text-xs font-display border transition-colors ${
                      gender === gId
                        ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#121015] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-display uppercase tracking-wider text-[#C6BAA6] mb-2">
                House Sigil
              </span>
              <div className="grid grid-cols-2 gap-2">
                {SIGILS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSigilId(s.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded text-xs border transition-colors ${
                      sigilId === s.id
                        ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#121015] border-[#342C26] text-[#A39887] hover:border-[#6B573C]'
                    }`}
                  >
                    <HouseSigilIcon sigil={s.id} className="w-4 h-4 shrink-0" />
                    <span className="truncate">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Live RPG Attributes, Civic Skills & Ethical Standing Preview */}
            <div className="gothic-surface rounded p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs border-b border-[#342C26] pb-2">
                <span className="font-display uppercase tracking-wider text-[#D4A44A]">Starting Profile</span>
                <span className="font-mono-num text-[#7CE0C9]">
                  {moralPreview.title} ({compass.score >= 0 ? `+${compass.score}` : compass.score})
                </span>
              </div>
              {/* Moral compass range — evil ↔ good */}
              <div className="space-y-1">
                <div className="flex justify-between text-[9px] font-mono-num uppercase text-[#A39887]">
                  <span className="text-[#F08E8E]">Extreme Evil</span>
                  <span>Pragmatic</span>
                  <span className="text-[#7CE0C9]">Pure Good</span>
                </div>
                <div className="relative h-2 w-full rounded bg-[#0F0D12] overflow-hidden">
                  <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#5A1420] to-[#8A7A5A]" />
                  <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-r from-[#8A7A5A] to-[#1B5A4A]" />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 h-4 w-1.5 rounded bg-[#F5DBA0] shadow-[0_0_6px_rgba(245,219,160,0.8)]"
                    style={{ left: `${((compass.score + 100) / 200) * 100}%` }}
                  />
                </div>
              </div>
              <div className="space-y-0.5 pt-1">
                {compass.parts.map((p) => (
                  <div key={p.source} className="flex items-center justify-between text-[10px] font-mono-num">
                    <span className="text-[#A39887]">{p.source} · {p.label}</span>
                    <span className={p.delta >= 0 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                      {p.delta >= 0 ? `+${p.delta}` : p.delta}
                    </span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
                <span>MGT <strong className="text-[#F5DBA0]">{preview.stats.might}</strong></span>
                <span>AGI <strong className="text-[#F5DBA0]">{preview.stats.agility}</strong></span>
                <span>INT <strong className="text-[#F5DBA0]">{preview.stats.intellect}</strong></span>
                <span>CHA <strong className="text-[#F5DBA0]">{preview.stats.charisma}</strong></span>
                <span>CUN <strong className="text-[#F5DBA0]">{preview.stats.cunning}</strong></span>
                <span>RES <strong className="text-[#F5DBA0]">{preview.stats.resilience}</strong></span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5">
                <span className="text-[10px] font-mono-num text-[#A39887]">
                  Dice: {preview.diceRolls.might} · {preview.diceRolls.agility} · {preview.diceRolls.intellect} ·{' '}
                  {preview.diceRolls.charisma} · {preview.diceRolls.cunning} · {preview.diceRolls.resilience}
                </span>
                <button
                  type="button"
                  onClick={() => setStatSeed(Math.floor(Math.random() * 0xffffffff))}
                  className="px-3 py-1.5 bg-[#1B1A21] text-[#F5DBA0] border border-[#D4A44A]/70 font-display font-bold text-[11px] uppercase tracking-wider rounded hover:bg-[#2A241B] transition-colors whitespace-nowrap shrink-0"
                >
                  ⟳ Roll Dice
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[11px] font-mono-num text-[#C6BAA6] pt-1.5 border-t border-[#2E2722]">
                <span>Brawling: {preview.skills.brawling}</span>
                <span>Thievery: {preview.skills.stealthThievery}</span>
                <span>Persuasion: {preview.skills.persuasion}</span>
                <span>Bartering: {preview.skills.bartering}</span>
                <span>Forging: {preview.skills.blacksmithing}</span>
                <span>Jurisprudence: {preview.skills.jurisprudence}</span>
              </div>
            </div>

            {/* Selected AI Companion Summary */}
            <div className="gothic-surface rounded p-3.5 flex items-start gap-3">
              <img
                src={ASSET_PATHS.companionPortrait}
                alt="Bound Atlantean Successor AI Companion"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded object-cover border border-[#3DA68F]/60 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-display text-sm text-[#66CCB5]">{selectedComp.codeName}</div>
                <div className="text-[11px] text-[#A39887]">{selectedComp.councilOrder}</div>
                <p className="text-xs text-[#D4CBB8] mt-1 italic">“{selectedComp.lexQuote}”</p>
              </div>
            </div>
          </div>

          {/* Right Column: Role, Companion & Trait Selection */}
          <div className="lg:col-span-8 space-y-5">
            <div>
              <h2 className="font-display text-sm uppercase tracking-wider text-[#D4A44A] mb-2">
                1. Choose Human Citizen Role
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CITIZEN_ROLES.map((role) => {
                  const active = role.id === roleId;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setRoleId(role.id)}
                      className={`text-left p-3 rounded border transition-colors ${
                        active
                          ? 'bg-[#261F18] border-[#D4A44A]'
                          : 'bg-[#121015] border-[#342C26] hover:border-[#6B573C]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#F5DBA0]">{role.name}</span>
                        <span className="font-mono-num text-xs text-[#C89B54]">
                          ATK {role.bonusStats.attack} · HP {role.bonusStats.maxHp}
                        </span>
                      </div>
                      <p className="text-xs text-[#A39887] mt-1 leading-relaxed">{role.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-sm uppercase tracking-wider text-[#E8A473]">
                  2. Select Character Traits (Up to 2 · Shapes Stats, Skills & Morality)
                </h2>
                <span className="font-mono-num text-xs text-[#A39887]">{traitIds.length}/2 Selected</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {CHARACTER_TRAITS.map((trait) => {
                  const selected = traitIds.includes(trait.id);
                  return (
                    <button
                      key={trait.id}
                      type="button"
                      onClick={() => toggleTrait(trait.id)}
                      className={`text-left p-3 rounded border transition-colors ${
                        selected
                          ? 'bg-[#291E18] border-[#E08A55]'
                          : 'bg-[#121015] border-[#342C26] hover:border-[#6B573C]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold text-[#F5DBA0]">{trait.name}</span>
                        <span
                          className={`font-mono-num text-[10px] ${
                            trait.ethicalShift < 0
                              ? 'text-[#F08E8E]'
                              : trait.ethicalShift > 0
                                ? 'text-[#7CE0C9]'
                                : 'text-[#C6BAA6]'
                          }`}
                        >
                          {trait.ethicalShift > 0 ? `+${trait.ethicalShift}` : trait.ethicalShift} Eth
                        </span>
                      </div>
                      <div className="text-[11px] text-[#C89B54] mt-0.5">{trait.tagline}</div>
                      <p className="text-[11px] text-[#A39887] mt-1 leading-snug">{trait.summary}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h2 className="font-display text-sm uppercase tracking-wider text-[#66CCB5] mb-2">
                3. Bind Successor AI Companion
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {AI_COMPANIONS.map((comp) => {
                  const active = comp.id === companionId;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => setCompanionId(comp.id)}
                      className={`text-left p-3 rounded border transition-colors ${
                        active
                          ? 'bg-[#132421] border-[#3DA68F]'
                          : 'bg-[#121015] border-[#342C26] hover:border-[#3DA68F]/60'
                      }`}
                    >
                      <div className="font-display text-sm font-bold text-[#7CE0C9]">{comp.codeName}</div>
                      <div className="text-[11px] text-[#A39887] mt-0.5">{comp.councilOrder}</div>
                      <p className="text-xs text-[#D4CBB8] mt-1.5 leading-relaxed">{comp.summary}</p>
                      <div className="text-[11px] font-mono-num text-[#66CCB5] mt-2 pt-1.5 border-t border-[#2D3835]">
                        {comp.passiveBonus}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#3B322B]">
              <button
                type="submit"
                data-start="true"
                className="px-7 py-3 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-sm uppercase tracking-wider rounded hover:bg-[#E4B860] transition-colors whitespace-nowrap shrink-0"
              >
                Seal Oath & Enter Vetting Trial
              </button>
            </div>
          </div>
        </div>
      </form>
    </main>
  );
};
