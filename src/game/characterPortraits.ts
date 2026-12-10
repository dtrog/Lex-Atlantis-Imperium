/**
 * Pure portrait resolver mapping every character group in Lex Atlantis: Imperium
 * to a verified `ASSET_PATHS` illustration key.
 */
import { ASSET_PATHS } from './data';

export type CharacterPortraitKind =
  | 'player'
  | 'markus'
  | 'examinator'
  | 'imperator'
  | 'companion'
  | 'spouse'
  | 'heir'
  | 'citizen'
  | 'vettingCandidate'
  | 'slave'
  | 'prisoner'
  | 'asylumInmate'
  | 'operative'
  | 'nationLeader'
  | 'rivalLeader'
  | 'beast'
  | 'enemy';

export interface CharacterPortraitOpts {
  gender?: 'male' | 'female';
  companionId?: string;
  role?: string;
  doctrineFocus?: string;
  madchen?: boolean;
  species?: string;
  beastId?: string;
  archetype?: string;
  id?: string;
}

export function getCharacterPortrait(
  kind: CharacterPortraitKind,
  opts: CharacterPortraitOpts = {}
): string {
  switch (kind) {
    case 'player':
      return opts.gender === 'female' ? ASSET_PATHS.heroinePortrait : ASSET_PATHS.heroPortrait;
    case 'markus':
      return ASSET_PATHS.markusPortrait;
    case 'examinator':
      return ASSET_PATHS.examinatorPortrait;
    case 'imperator':
      return ASSET_PATHS.imperatorThronePortrait;
    case 'companion': {
      switch (opts.companionId) {
        case 'markus':
          return ASSET_PATHS.markusPortrait;
        case 'sentinel':
          return ASSET_PATHS.sentinelPortrait;
        case 'justiciar':
          return ASSET_PATHS.justiciarPortrait;
        case 'logician':
          return ASSET_PATHS.logicianPortrait;
        default:
          return ASSET_PATHS.companionPortrait;
      }
    }
    case 'spouse':
      return opts.gender === 'male'
        ? ASSET_PATHS.spouseMalePortrait
        : ASSET_PATHS.spouseFemalePortrait;
    case 'heir':
      if (opts.madchen) return ASSET_PATHS.heirDaughterPortrait;
      if (opts.doctrineFocus === 'Martial') return ASSET_PATHS.heirMartialPortrait;
      if (opts.doctrineFocus === 'Jurisprudence' || opts.doctrineFocus === 'Commerce') {
        return opts.gender === 'female'
          ? ASSET_PATHS.heirDaughterPortrait
          : ASSET_PATHS.heirScholarPortrait;
      }
      return opts.gender === 'female'
        ? ASSET_PATHS.heirDaughterPortrait
        : ASSET_PATHS.heirSonPortrait;
    case 'citizen': {
      switch (opts.role) {
        case 'consiliarius_legalis':
        case 'consiliarius_ethicorum':
        case 'consiliarius_integritatis':
          return ASSET_PATHS.councillorPortrait;
        case 'legifer':
          return ASSET_PATHS.citizenMagistratePortrait;
        case 'custos_umbrae':
          return ASSET_PATHS.citizenAgentPortrait;
        case 'vetting_agent':
          return ASSET_PATHS.examinatorPortrait;
        case 'civis_gladiator':
          return ASSET_PATHS.enemyGladiatorPortrait;
        case 'manciparius':
          return ASSET_PATHS.loreManciparius;
        case 'bartender':
          return ASSET_PATHS.loreTavernViceDomus;
        case 'chemist':
          return ASSET_PATHS.loreChemistViceVaults;
        case 'civis_merchant':
        default:
          return ASSET_PATHS.citizenMagistratePortrait;
      }
    }
    case 'vettingCandidate':
      if (opts.role === 'custos_umbrae') return ASSET_PATHS.citizenAgentPortrait;
      if (opts.role === 'civis_gladiator') return ASSET_PATHS.enemyGladiatorPortrait;
      return ASSET_PATHS.citizenMagistratePortrait;
    case 'slave':
      return ASSET_PATHS.loreManciparius;
    case 'prisoner':
      return ASSET_PATHS.loreInterrogation;
    case 'asylumInmate':
      return ASSET_PATHS.loreMedicusAnimiAsylum;
    case 'operative':
      return ASSET_PATHS.citizenAgentPortrait;
    case 'nationLeader':
      return ASSET_PATHS.barbarianPortrait;
    case 'rivalLeader':
      return ASSET_PATHS.rivalLeaders;
    case 'beast': {
      const hint = `${opts.species ?? ''} ${opts.beastId ?? ''}`.toLowerCase();
      if (hint.includes('panther')) return ASSET_PATHS.beastPantherPortrait;
      if (hint.includes('wolf')) return ASSET_PATHS.beastWolfPortrait;
      if (hint.includes('hound') || hint.includes('molossian')) return ASSET_PATHS.beastHoundPortrait;
      return ASSET_PATHS.beastLionPortrait;
    }
    case 'enemy': {
      const arch = `${opts.archetype ?? ''} ${opts.id ?? ''}`.toLowerCase();
      if (arch.includes('proctor') || arch.includes('examinator')) {
        return ASSET_PATHS.examinatorPortrait;
      }
      if (arch.includes('warlord') || arch.includes('raider') || arch.includes('barbarian')) {
        return ASSET_PATHS.barbarianPortrait;
      }
      if (
        arch.includes('regulator') ||
        arch.includes('enforcer') ||
        arch.includes('sniper') ||
        arch.includes('turret')
      ) {
        return ASSET_PATHS.enemyRegulatorPortrait;
      }
      return ASSET_PATHS.enemyGladiatorPortrait;
    }
    default:
      return ASSET_PATHS.loreDoctrine;
  }
}
