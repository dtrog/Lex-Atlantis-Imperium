import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CITIZEN_ROLES, COMBAT_ABILITIES, isSelectableAICompanion, SELECTABLE_AI_COMPANIONS } from '../game/data';
import { getCharacterPortrait } from '../game/characterPortraits';
import { ArtworkBanner } from './ArtworkPanels';
import {
  COURTSHIP_MIN_CHARISMA,
  COURTSHIP_MIN_INTELLECT,
  FRIENDSHIP_MIN_CHARISMA,
  FRIENDSHIP_MIN_INTELLECT,
  IMPERATOR_MIN_CHARISMA,
  LUCK_BIAS_CAP,
  LUCK_BIAS_PER_POINT,
  LUCK_NEUTRAL,
  MIGHT_WEAK_THRESHOLD,
  OFFICE_INTELLECT_RANK_FLOOR,
  OFFICE_MIN_INTELLECT,
  POLITICAL_MIN_CHARISMA,
  luckBias,
} from '../game/attributes';
import { CHARACTER_TRAITS, getMoralAlignmentInfo, rollCharacterStats } from '../game/lifeSimEngine';
import { SIGIL_MORAL, computeMoralCompass } from '../game/morality';
import { AICompanionId, CharacterProfile, CitizenRoleId, HouseSigilId, TraitId } from '../game/types';
import { CharacterStage3D } from './CharacterStage3D';
import type { HumanoidArchetype, VisualThemeId } from './scene3d';
import { DiceEmblem } from './FeatureEmblems';
import { HouseSigilIcon } from './GothicIcons';

interface CharacterCustomizerProps {
  initialProfile: CharacterProfile;
  onConfirm: (profile: CharacterProfile) => void;
  onBack: () => void;
}

const SIGILS: Array<{ id: HouseSigilId; label: string; lore: string }> = [
  { id: 'aquila', label: 'Iron Aquila', lore: 'Senatorial orthodoxy & legionary discipline.' },
  { id: 'trident', label: 'Atlantean Trident', lore: 'Maritime cartel ruthlessness & naval reach.' },
  { id: 'scales', label: 'Lex Scales', lore: 'Principled jurisprudence & Codex Morum equity.' },
  { id: 'eclipse', label: 'Umbra Eclipse', lore: 'Clandestine Manus Velium shadow doctrine.' },
];

export const CharacterCustomizer: React.FC<CharacterCustomizerProps> = ({
  initialProfile,
  onConfirm,
  onBack,
}) => {
  const [name, setName] = useState(initialProfile.name);
  const [gender, setGender] = useState<'male' | 'female'>(initialProfile.gender ?? 'male');
  const [roleId, setRoleId] = useState<CitizenRoleId>(initialProfile.roleId);
  const [companionId, setCompanionId] = useState<AICompanionId>(
    isSelectableAICompanion(initialProfile.companionId) ? initialProfile.companionId : 'sentinel'
  );
  const [sigilId, setSigilId] = useState<HouseSigilId>(initialProfile.sigilId);
  const [traitIds, setTraitIds] = useState<TraitId[]>(
    initialProfile.traitIds?.length ? initialProfile.traitIds.slice(0, 2) : ['ascetic_jurist']
  );
  const [statSeed, setStatSeed] = useState<number>(
    initialProfile.statSeed ?? Math.floor(Math.random() * 0xffffffff)
  );
  const [rollingDice, setRollingDice] = useState<boolean>(false);
  const [showAdvancedStats, setShowAdvancedStats] = useState<boolean>(false);
  const rollTimerRef = useRef<number | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    };
  }, []);

  const triggerDiceRoll = () => {
    setStatSeed(Math.floor(Math.random() * 0xffffffff));
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    setRollingDice(true);
    if (rollTimerRef.current !== null) window.clearTimeout(rollTimerRef.current);
    rollTimerRef.current = window.setTimeout(() => setRollingDice(false), 420);
  };

  const selectedRole = CITIZEN_ROLES.find((r) => r.id === roleId) ?? CITIZEN_ROLES[0];
  const selectedComp = SELECTABLE_AI_COMPANIONS.find((c) => c.id === companionId) ?? SELECTABLE_AI_COMPANIONS[0];
  const selectedSigil = SIGILS.find((s) => s.id === sigilId) ?? SIGILS[0];
  const selectedSigilMoral = SIGIL_MORAL[sigilId] ?? SIGIL_MORAL.aquila;

  const protagonistPortraitSrc = getCharacterPortrait('player', { gender });
  const selectedCompPortraitSrc = getCharacterPortrait('companion', { companionId: selectedComp.id });
  const protagonistTheme: VisualThemeId =
    sigilId === 'eclipse'
      ? 'obsidian_eclipse'
      : sigilId === 'trident'
        ? 'cyber_cyan'
        : roleId === 'tactician'
          ? 'crimson_siege'
          : 'imperial_gold';
  const companionArchetype: HumanoidArchetype =
    selectedComp.id === 'justiciar'
      ? 'justiciar'
      : selectedComp.id === 'logician'
        ? 'logician'
        : 'sentinel';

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
              Inscribe your human citizen role, moral traits, and Chancery companion before your §9999.9999 Vetting Trial.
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

        <ArtworkBanner
          plate={gender === 'female' ? 'heroinePortrait' : 'heroPortrait'}
          eyebrow="IMPERIAL CITIZEN REGISTRY · §9999.9999 TRIAL OF SPIRIT"
          title={gender === 'female' ? 'Imperatrix Atlantis — Prepare the Domina' : 'Civis Sovereign — Prepare the Dominus'}
          subtitle="Every citizen is registered against the Imperial Plate Archive before Examiner-III's four inquiries and the Regula Octava duel."
          heightClass="h-36 md:h-44"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Citizen Identity, Sigil, Live Stat & Moral Preview */}
          <div className="lg:col-span-4 space-y-4">
            <div className="gothic-surface rounded p-4 flex items-center gap-3.5">
              <div className="flex items-center gap-2 shrink-0">
                <img
                  src={protagonistPortraitSrc}
                  alt="Human Imperial Operative Portrait"
                  referrerPolicy="no-referrer"
                  className="w-16 h-20 rounded object-cover border border-[#6E593D]"
                />
                <CharacterStage3D
                  characterId="customizer-protagonist"
                  archetype="sovereign"
                  gender={gender}
                  visualTheme={protagonistTheme}
                  width={68}
                  height={84}
                  label={name.trim() || 'Citizen Preview'}
                  fallbackImageSrc={protagonistPortraitSrc}
                />
              </div>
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
              <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-[#A39887]">
                <span className="truncate">{selectedSigil.lore}</span>
                <span
                  className={`font-mono-num shrink-0 ${
                    selectedSigilMoral.delta >= 0 ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'
                  }`}
                >
                  {selectedSigilMoral.label} ({selectedSigilMoral.delta >= 0 ? `+${selectedSigilMoral.delta}` : selectedSigilMoral.delta})
                </span>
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
              <style>{`@keyframes customizerDieSpin { 0% { transform: rotate(0deg) scale(1); } 50% { transform: rotate(180deg) scale(1.15); } 100% { transform: rotate(360deg) scale(1); } }`}</style>
              <div className={`grid grid-cols-4 gap-1.5 text-[11px] font-mono-num transition-opacity ${rollingDice ? 'opacity-60' : 'opacity-100'}`}>
                <span>MGT <strong className="text-[#F5DBA0]">{preview.stats.might}</strong></span>
                <span>AGI <strong className="text-[#F5DBA0]">{preview.stats.agility}</strong></span>
                <span>INT <strong className="text-[#F5DBA0]">{preview.stats.intellect}</strong></span>
                <span>CHA <strong className="text-[#F5DBA0]">{preview.stats.charisma}</strong></span>
                <span>CUN <strong className="text-[#F5DBA0]">{preview.stats.cunning}</strong></span>
                <span>RES <strong className="text-[#F5DBA0]">{preview.stats.resilience}</strong></span>
                <span
                  className="col-span-2"
                  title={`Luck tilts household & social dice by ${(luckBias(preview.stats) * 100).toFixed(1)}%`}
                >
                  LCK <strong className="text-[#7CE0C9]">{preview.stats.luck ?? LUCK_NEUTRAL}</strong>{' '}
                  <span className="text-[10px] text-[#A39887]">
                    ({luckBias(preview.stats) >= 0 ? '+' : ''}
                    {(luckBias(preview.stats) * 100).toFixed(1)}%)
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5">
                <button
                  type="button"
                  aria-expanded={showAdvancedStats}
                  onClick={() => setShowAdvancedStats((v) => !v)}
                  className="text-[11px] font-display uppercase tracking-wider text-[#7CE0C9] hover:text-[#B2F5E5] underline underline-offset-2"
                >
                  {showAdvancedStats ? 'Hide Advanced Attributes & Dice' : 'Advanced Attributes & Dice'}
                </button>
                <button
                  type="button"
                  onClick={triggerDiceRoll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B1A21] text-[#F5DBA0] border border-[#D4A44A]/70 font-display font-bold text-[11px] uppercase tracking-wider rounded hover:bg-[#2A241B] transition-colors whitespace-nowrap shrink-0"
                >
                  <span
                    className="inline-block w-3.5 h-3.5"
                    style={rollingDice ? { animation: 'customizerDieSpin 0.35s linear infinite' } : undefined}
                  >
                    <DiceEmblem className="w-3.5 h-3.5" />
                  </span>
                  <span>Roll Dice</span>
                </button>
              </div>
              {showAdvancedStats && (
                <div className="space-y-2 pt-2 border-t border-[#2E2722]">
                  <div className="text-[10px] font-mono-num text-[#A39887]">
                    Dice (3d6): {preview.diceRolls.might} · {preview.diceRolls.agility} · {preview.diceRolls.intellect} ·{' '}
                    {preview.diceRolls.charisma} · {preview.diceRolls.cunning} · {preview.diceRolls.resilience} ·{' '}
                    {preview.diceRolls.luck}
                  </div>
                  <div className="rounded border border-[#2E2722] bg-[#0F0D12] p-2 space-y-1 text-[10px] font-mono-num">
                    <div className="uppercase tracking-wider text-[#C89B54]">Attribute Thresholds</div>
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[#A39887]">
                      <span className={preview.stats.intellect >= FRIENDSHIP_MIN_INTELLECT && preview.stats.charisma >= FRIENDSHIP_MIN_CHARISMA ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                        Friend: INT≥{FRIENDSHIP_MIN_INTELLECT} CHA≥{FRIENDSHIP_MIN_CHARISMA}
                      </span>
                      <span className={preview.stats.intellect >= COURTSHIP_MIN_INTELLECT && preview.stats.charisma >= COURTSHIP_MIN_CHARISMA ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                        Court: INT≥{COURTSHIP_MIN_INTELLECT} CHA≥{COURTSHIP_MIN_CHARISMA}
                      </span>
                      <span className={preview.stats.intellect >= OFFICE_MIN_INTELLECT && preview.stats.charisma >= POLITICAL_MIN_CHARISMA ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                        Rank {OFFICE_INTELLECT_RANK_FLOOR}+/Politics: INT≥{OFFICE_MIN_INTELLECT} CHA≥{POLITICAL_MIN_CHARISMA}
                      </span>
                      <span className={preview.stats.charisma >= IMPERATOR_MIN_CHARISMA ? 'text-[#7CE0C9]' : 'text-[#A39887]'}>
                        Throne: CHA≥{IMPERATOR_MIN_CHARISMA}
                      </span>
                      <span className={preview.stats.might >= MIGHT_WEAK_THRESHOLD ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                        Home Defense: MGT≥{MIGHT_WEAK_THRESHOLD}
                      </span>
                      <span className="text-[#A39887]">
                        LCK base {LUCK_NEUTRAL} (±{(LUCK_BIAS_PER_POINT * 100).toFixed(1)}%/pt, max ±{Math.round(LUCK_BIAS_CAP * 100)}%)
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-[11px] font-mono-num text-[#C6BAA6]">
                    <span>Brawling: {preview.skills.brawling}</span>
                    <span>Thievery: {preview.skills.stealthThievery}</span>
                    <span>Persuasion: {preview.skills.persuasion}</span>
                    <span>Bartering: {preview.skills.bartering}</span>
                    <span>Forging: {preview.skills.blacksmithing}</span>
                    <span>Jurisprudence: {preview.skills.jurisprudence}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Selected AI Companion / Shadow Chancellor Summary */}
            <div className="gothic-surface rounded p-3.5 flex items-start gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <img
                  src={selectedCompPortraitSrc}
                  alt={selectedComp.codeName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-[72px] rounded object-cover border border-[#3DA68F]/60"
                />
                <CharacterStage3D
                  characterId={`customizer-companion-${selectedComp.id}`}
                  archetype={companionArchetype}
                  width={58}
                  height={72}
                  label={selectedComp.codeName}
                  fallbackImageSrc={selectedCompPortraitSrc}
                />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono-num uppercase text-[#C89B54]">
                  Provisional Chancery Construct · Under Markus Vellus
                </div>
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
                  const sigName = COMBAT_ABILITIES[role.signatureAbilityId]?.name ?? role.signatureAbilityId;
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
                      <div className="text-[10px] font-mono-num text-[#7CE0C9] mt-0.5">
                        {role.title} · Sig: {sigName}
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
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h2 className="font-display text-sm uppercase tracking-wider text-[#66CCB5]">
                  3. Select Provisional Chancery Construct
                </h2>
                <span className="text-[11px] text-[#A39887]">
                  Sentinel-IV, Justiciar-VII &amp; Logician-XII are provisional constructs under Markus Vellus (§2.10)
                </span>
              </div>
              <div data-testid="companion-choice-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SELECTABLE_AI_COMPANIONS.map((comp) => {
                  const active = comp.id === companionId;
                  const compPortraitSrc = getCharacterPortrait('companion', { companionId: comp.id });
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      data-testid={`companion-choice-${comp.id}`}
                      aria-pressed={active}
                      onClick={() => setCompanionId(comp.id)}
                      className={`text-left p-3 rounded border transition-colors ${
                        active
                          ? 'bg-[#132421] border-[#3DA68F]'
                          : 'bg-[#121015] border-[#342C26] hover:border-[#3DA68F]/60'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <img
                          src={compPortraitSrc}
                          alt={comp.codeName}
                          referrerPolicy="no-referrer"
                          className="w-12 h-14 rounded object-cover border border-[#3DA68F]/50 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#7CE0C9]">{comp.codeName}</span>
                            <span className="text-[9px] font-mono-num uppercase px-1.5 py-0.5 rounded border border-[#3B322B] text-[#C89B54]">
                              Provisional Construct
                            </span>
                          </div>
                          <div className="text-[11px] text-[#A39887] mt-0.5">{comp.councilOrder}</div>
                        </div>
                      </div>
                      <p className="text-xs text-[#D4CBB8] mt-2 leading-relaxed">{comp.summary}</p>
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
