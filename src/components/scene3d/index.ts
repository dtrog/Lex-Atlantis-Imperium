export {
  THEME_RIG_PALETTES,
  HUMANOID_ARCHETYPE_PRESETS,
  HUMANOID_RIG_HEIGHT,
  BEAST_ARCHETYPE_PRESETS,
  buildArticulatedHumanoid,
  buildArticulatedBeast,
} from './rigFactory';
export type {
  VisualThemeId,
  HeroGender,
  RigWeaponKind,
  CrestStyle,
  HumanoidArchetype,
  BeastArchetype,
  HumanoidRigOptions,
  BeastRigOptions,
  HumanoidPresetConfig,
  BeastPresetConfig,
  ArticulatedRigParts,
  MaterialRestSnapshot,
  ArticulatedActorRig,
} from './rigFactory';

export {
  ActorAnimController,
  createActorAnimController,
  prefersReducedMotion,
  ATTACK_VARIANTS,
} from './actorAnimator';
export type {
  ActorAnimState,
  AttackVariant,
  SetActorStateOptions,
  ActorAnimControllerOptions,
  ActorAnimOptions,
  ActorAnimSnapshot,
} from './actorAnimator';

export {
  VFX_ELEMENT_COLORS,
  CombatVfxManager,
} from './combatVfx3d';
export type {
  VfxElementTheme,
  VfxElementKind,
  VfxKind,
  CombatVfxManagerOptions,
  Vec3Input,
  SlashArcOptions,
  ProjectileOptions,
  HitBurstOptions,
  ShockwaveRingOptions,
  FloatingCalloutOptions,
  ClashSparksOptions,
  WeaponClashOptions,
  GroundDustOptions,
  BloodMistOptions,
  HoloGlyphPulseOptions,
  VfxManagerStats,
} from './combatVfx3d';

export {
  buildArenaStadium,
  ARENA_CAMERA_ANCHORS,
  IMPERATOR_REACTION_DURATION,
  IMPERATOR_RIG_SCALE,
  PRAETORIAN_RIG_SCALE,
  IMPERATOR_OBJECT_NAME,
  PRAETORIAN_OBJECT_NAMES,
} from './arenaEnvironment';
export type {
  ArenaStadiumHandle,
  ArenaStadiumOptions,
  ImperatorReaction,
} from './arenaEnvironment';

export {
  configureCinematicRenderer,
  detectSoftwareWebGL,
  retireLostCinematicRenderer,
  shadowizeLight,
  enableRigShadows,
  enableFloorShadows,
  addDustMotes,
  ATMOSPHERE_MATERIALS,
} from './atmosphere';
export type {
  CinematicRendererOptions,
  DustMotesOptions,
  DustMotesHandle,
} from './atmosphere';

export { characterSnapshotRenderer } from './characterSnapshotRenderer';
export type { CharacterStageSlotConfig } from './characterSnapshotRenderer';

export { addInkOutline, createInkOutlineMaterial } from './inkOutline';
export type { InkOutlineOptions } from './inkOutline';
