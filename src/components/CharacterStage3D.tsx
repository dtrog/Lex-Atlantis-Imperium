import React, { useEffect, useId, useRef, useState } from 'react';
import {
  buildArticulatedBeast,
  buildArticulatedHumanoid,
  characterSnapshotRenderer,
  type BeastArchetype,
  type CrestStyle,
  type HeroGender,
  type HumanoidArchetype,
  type RigWeaponKind,
  type VisualThemeId,
} from './scene3d';

export interface CharacterStage3DProps {
  characterId: string;
  kind?: 'humanoid' | 'beast';
  archetype?: HumanoidArchetype;
  beastArchetype?: BeastArchetype;
  gender?: HeroGender;
  visualTheme?: VisualThemeId;
  doctrineFocus?: 'Martial' | 'Jurisprudence' | 'Intrigue' | 'Commerce' | string;
  madchenEnrolled?: boolean;
  mood?: string;
  weaponKind?: RigWeaponKind;
  crestStyle?: CrestStyle;
  hasShield?: boolean;
  hasHoloHalo?: boolean;
  isHologram?: boolean;
  cloakColor?: number;
  armorColor?: number;
  haloColor?: number;
  furColor?: number;
  bardingColor?: number;
  eyeColor?: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  hasHorns?: boolean;
  hasMane?: boolean;
  maneColor?: number;
  /** Wave 43 — monstrous phenotype controls threaded into the beast rig. */
  hornCount?: number;
  extraEyes?: number;
  spikes?: boolean;
  tusks?: boolean;
  bonePlates?: boolean;
  mandibles?: boolean;
  asymmetry?: number;
  hornColor?: number;
  scale?: number;
  width?: number;
  height?: number;
  label?: string;
  fallbackImageSrc?: string;
  turntableSpeed?: number;
  className?: string;
}

function resolveRimColor(
  kind: 'humanoid' | 'beast',
  archetype: HumanoidArchetype | undefined,
  mood: string | undefined,
  haloColor: number | undefined,
  eyeColor: number | undefined,
): number {
  if (haloColor !== undefined) return haloColor;
  if (kind === 'beast' && eyeColor !== undefined) return eyeColor;
  if (archetype === 'spouse' && mood) {
    const m = mood.toLowerCase();
    if (m === 'vengeful' || m === 'resentful') return 0xe8483c;
    if (m === 'restless') return 0xff9442;
    if (m === 'content') return 0xf2c45a;
  }
  if (archetype === 'sentinel' || archetype === 'barbarian_warlord' || archetype === 'barbarian_raider') {
    return 0xff6e42;
  }
  if (archetype === 'speculatrix' || archetype === 'rival_hologram') {
    return 0xb778d6;
  }
  return 0x3ee8d2;
}

export const CharacterStage3D: React.FC<CharacterStage3DProps> = ({
  characterId,
  kind = 'humanoid',
  archetype = 'citizen',
  beastArchetype = 'arena_lion',
  gender,
  visualTheme,
  doctrineFocus,
  madchenEnrolled,
  mood,
  weaponKind,
  crestStyle,
  hasShield,
  hasHoloHalo,
  isHologram,
  cloakColor,
  armorColor,
  haloColor,
  furColor,
  bardingColor,
  eyeColor,
  emissiveColor,
  emissiveIntensity,
  hasHorns,
  hasMane,
  maneColor,
  hornCount,
  extraEyes,
  spikes,
  tusks,
  bonePlates,
  mandibles,
  asymmetry,
  hornColor,
  scale,
  width = 128,
  height = 160,
  label,
  fallbackImageSrc,
  turntableSpeed = 0.28,
  className = '',
}) => {
  const reactId = useId();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'ready' | 'fallback'>('ready');

  const dpr = characterSnapshotRenderer.getRecommendedDpr();
  const backingWidth = Math.max(1, Math.round(width * dpr));
  const backingHeight = Math.max(1, Math.round(height * dpr));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = backingWidth;
    canvas.height = backingHeight;

    const rig =
      kind === 'beast'
        ? buildArticulatedBeast({
            archetype: beastArchetype,
            furColor,
            bardingColor,
            eyeColor,
            emissiveColor,
            emissiveIntensity,
            hasHorns,
            hornCount,
            extraEyes,
            spikes,
            tusks,
            bonePlates,
            mandibles,
            asymmetry,
            hornColor,
            hasMane,
            maneColor,
            isHologram,
            scale,
          })
        : buildArticulatedHumanoid({
            archetype,
            gender,
            visualTheme,
            doctrineFocus,
            madchenEnrolled,
            mood,
            weaponKind,
            crestStyle,
            hasShield,
            hasHoloHalo,
            isHologram,
            cloakColor,
            armorColor,
            haloColor,
            scale,
          });

    const slotId = `${characterId}::${reactId}`;
    const rimColor = resolveRimColor(kind, archetype, mood, haloColor, eyeColor);

    const unregister = characterSnapshotRenderer.register({
      id: slotId,
      targetCanvas: canvas,
      rig,
      rimColor,
      turntableSpeed,
      onStatusChange: setStatus,
    });

    return () => {
      unregister();
    };
  }, [
    characterId,
    reactId,
    kind,
    archetype,
    beastArchetype,
    gender,
    visualTheme,
    doctrineFocus,
    madchenEnrolled,
    mood,
    weaponKind,
    crestStyle,
    hasShield,
    hasHoloHalo,
    isHologram,
    cloakColor,
    armorColor,
    haloColor,
    furColor,
    bardingColor,
    eyeColor,
    emissiveColor,
    emissiveIntensity,
    hasHorns,
    hornCount,
    extraEyes,
    spikes,
    tusks,
    bonePlates,
    mandibles,
    asymmetry,
    hornColor,
    hasMane,
    maneColor,
    scale,
    backingWidth,
    backingHeight,
    turntableSpeed,
  ]);

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-amber-500/30 bg-[#0b090e] shadow-inner ${className}`}
      style={{
        width,
        height,
        backgroundImage:
          'radial-gradient(circle at 50% 40%, rgba(62,232,210,0.12), rgba(212,164,74,0.06) 45%, rgba(9,7,12,0.96) 80%)',
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="character-3d-canvas"
        data-character-id={characterId}
        aria-label={label ?? `3D character stage for ${characterId}`}
        width={backingWidth}
        height={backingHeight}
        style={{ width, height, display: 'block' }}
      />
      {status === 'fallback' && (
        <div
          data-webgl-fallback="true"
          className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-center text-[11px] text-amber-200/80 p-2"
        >
          {fallbackImageSrc ? (
            <img
              src={fallbackImageSrc}
              alt={label ?? characterId}
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <span className="font-mono uppercase tracking-wider">3D Stage</span>
          )}
        </div>
      )}
      <div className="pointer-events-none absolute bottom-1 right-1 rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-teal-300/80 border border-teal-500/25">
        3D
      </div>
    </div>
  );
};

export default CharacterStage3D;
