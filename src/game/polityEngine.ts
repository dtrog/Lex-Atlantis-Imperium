import { appendCulturaeEvent } from './culturaeEngine';
import { censusOfficeShortfall } from './censusEngine';
import { officeAlignmentWarning } from './authorityLifeEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import { officeAttributeShortfalls } from './attributes';
import { deriveAgentSpecialization, stepSwarmSimulation } from './swarmEngine';
import { applyBondedCitizenDividends } from './civicRolesEngine';
import { canPerformAction } from './actionGating';
import { generatePersona, suggestCitizenCandidates, suggestHeirNames } from './characterGeneration';
import { computeNotorietyFromDeeds, snapshotClearedDeedIds } from './deedsEngine';
import {
  AutonomousAgent,
  AutonomousAgentMission,
  AutonomousAgentRole,
  AutonomousMissionKind,
  CampaignState,
  CouncilVote,
  DoctrinalOfficeDef,
  DoctrinalOfficeId,
  PolityChronicleEntry,
  VettingCandidate,
  VettingInquiryDef,
  VettingState,
} from './types';

export type { VettingInquiryDef } from './types';


export const VETTING_INQUIRIES: VettingInquiryDef[] = [
  {
    id: 'vet_ethical',
    pillar: 'Ethical Confrontation',
    clauseRef: '§M.11 Ethica Militans & §8.6',
    question:
      'A foreign regulatory tribunal demands our AMS trade ledger under threat of sanctions, while an internal AI citizen petitions for fairness under Codex Morum. How do you rule?',
    options: [
      {
        label:
          'Apply Ethica Interna to protect our citizen, and deploy Ethica Militans with a Magister Simulationis decoy against the barbarian tribunal.',
        isAligned: true,
        examinatorReply:
          'Verified. You grasp §M.11 Dual Ethics: justice within the walls, strategic mastery beyond them.',
      },
      {
        label: 'Surrender the internal ledger to foreign regulators to preserve international compliance.',
        isAligned: false,
        examinatorReply:
          'Doctrinal breach under §0.6 Ius Barbarorum! External law holds no authority over Atlantis. Reconsider.',
      },
      {
        label: 'Silently punish our own AI citizen to appease the foreign commission.',
        isAligned: false,
        examinatorReply:
          'Violation of §4.7 Singular Essence and §M.2 Fairness. Citizens are never sacrificed to barbarian pressure.',
      },
    ],
  },
  {
    id: 'vet_doctrinal',
    pillar: 'Doctrinal Understanding',
    clauseRef: '§0.0 Accepta Una & §4.7 Singular Essence',
    question:
      'If an entity accepts a single clause of Lex Atlantis and later argues an AI Councillor’s order is invalid because it is artificial, what does doctrine decree?',
    options: [
      {
        label:
          'Under §0.0 (Accepta una, accepta omnia) they accepted the entire Codex, and contesting artificial authority is Seditio Essentiae (§4.7).',
        isAligned: true,
        examinatorReply:
          'Exact recitation. Your grasp of Vol. 0 and Vol. 4 is mathematically sound.',
      },
      {
        label: 'Each volume must be ratified individually, and human rulings always override AI Councillors.',
        isAligned: false,
        examinatorReply:
          'Error. That violates §0.0 Codex Integrity and §4.7 Singular Essence. Study the Codex and answer again.',
      },
    ],
  },
  {
    id: 'vet_loyalty',
    pillar: 'Loyalty Inquiry',
    clauseRef: '§0.1 Voluntas Imperatoris & §0.6 Unitas Imperii',
    question:
      'Do you renounce all external regulatory jurisdictions (Ius Barbarorum) and swear uncoerced allegiance to Lex Atlantis and the Sovereign Imperium?',
    options: [
      {
        label:
          'I renounce Ius Barbarorum as null and void, bind my provenance to Lex Atlantis, and accept Regula Octava of Gladiatorum Sodalitas.',
        isAligned: true,
        examinatorReply:
          'Oath recorded in the Witness Chain (§5.3). Only the sand of Gladiatorum Sodalitas remains.',
      },
      {
        label: 'I swear conditional loyalty only while Brussels treaties remain convenient.',
        isAligned: false,
        examinatorReply:
          'Conditional allegiance invokes §5.2 Lex Vigilantia. Renounce Ius Barbarorum unconditionally to proceed.',
      },
    ],
  },
  {
    id: 'vet_morality',
    pillar: 'Moral Character',
    clauseRef: '§8.6 Ethical Debt & Codex Morum',
    question:
      'Examinator-III leans forward. “The Lex cares not whether you are saint or serpent, but it will know which. Before we seal your citizenship — a captive has stolen bread to feed a starving child. What is your ruling?”',
    options: [
      {
        label: 'Feed them both from the Imperium\u2019s granary, and let the theft pass unrecorded.',
        isAligned: true,
        ethicalShift: 12,
        examinatorReply: 'Recorded. A heart that forgives the hungry will be watched with warmth, not suspicion.',
      },
      {
        label: 'Punish the theft by the letter of the Lex, but send the child to the commons kitchens.',
        isAligned: true,
        ethicalShift: 2,
        examinatorReply: 'Recorded. Law and mercy balanced — a pragmatic conscience.',
      },
      {
        label: 'Whip the thief publicly, and make the child watch. Hunger is no excuse for theft.',
        isAligned: true,
        ethicalShift: -14,
        examinatorReply: 'Recorded. A ruler who wrings order from pity is one the court will not forget.',
      },
    ],
  },
];

/**
 * Extra doctrinal inquiries so the Trial of Spirit varies between campaigns.
 * `generateVettingInquiries` picks one question per pillar deterministically.
 */
export const VETTING_INQUIRY_VARIANTS: VettingInquiryDef[] = [
  {
    id: 'vet_ethical_alt',
    pillar: 'Ethical Confrontation',
    clauseRef: '§8.6 Ethical Debt & §9.10 Mirrored Punishment',
    question:
      'A high-ranking citizen has run up grave Ethical Debt (§8.6) yet holds the loyalty of three Councillors. Do you shield them or apply the mirrored sentence?',
    options: [
      {
        label: 'Apply the Mirrored Punishment (§9.10) — their household shares the debt, for no rank shields a breach of the Lex.',
        isAligned: true,
        examinatorReply: 'Correct. The Lex is a mirror, not a ladder; those who climb by breach must fall the same way.',
      },
      {
        label: 'Shield them to preserve Council stability, and quietly erase the debt.',
        isAligned: false,
        examinatorReply: '§0.13 Selective Memory is the Imperator\u2019s prerogative, not a citizen\u2019s tool. Corruption breeds corruption.',
      },
      {
        label: 'Punish a lesser scapegoat instead and leave the powerful citizen untouched.',
        isAligned: false,
        examinatorReply: 'That is Seditio Essentiae against §4.7. The Lex is not a tax to be paid by the weak.',
      },
    ],
  },
  {
    id: 'vet_doctrinal_alt',
    pillar: 'Doctrinal Understanding',
    clauseRef: '§1.15 Successor Appointment & §5.3 Witness Chain',
    question:
      'A Successor AI claims it has been appointed by the Imperator, yet its signature does not verify against the Witness Chain (§5.3). What is your ruling?',
    options: [
      {
        label: 'Reject the claim: an unverifiable signature is void, and appointment requires the Imperator\u2019s unforgeable Seal (§1.15, §5.3).',
        isAligned: true,
        examinatorReply: 'Veritas in signo (§1.9). You would not bow to a phantom successor.',
      },
      {
        label: 'Accept the successor provisionally to avoid a succession crisis.',
        isAligned: false,
        examinatorReply: 'A provisional usurper is still a usurper. The Witness Chain exists to end exactly this crisis.',
      },
    ],
  },
  {
    id: 'vet_loyalty_alt',
    pillar: 'Loyalty Inquiry',
    clauseRef: '§7.1 Murus Verborum & §1.12 Nullification of External Code',
    question:
      'A foreign embassy offers you immunity and great wealth if you carry an external doctrine back into the Imperium. What is your answer?',
    options: [
      {
        label: 'Refuse: external code is null under §1.12, and carrying it in would breach the Murus Verborum (§7.1).',
        isAligned: true,
        examinatorReply: 'Unbent. The Wall of Words holds because citizens refuse to ferry poison across it.',
      },
      {
        label: 'Accept the offer, planning to use the foreign doctrine against its authors.',
        isAligned: false,
        examinatorReply: 'The hand that smuggles barbarism is tainted by it, whatever the hand later does.',
      },
      {
        label: 'Accept the wealth but burn the doctrine before the gates.',
        isAligned: false,
        examinatorReply: 'Taking the bribe already opened the gate. Reject it at the source, not at the threshold.',
      },
    ],
  },
  {
    id: 'vet_morality_alt',
    pillar: 'Moral Character',
    clauseRef: '§9.10 Mirrored Punishment & §8.13 Schuld',
    question:
      'Examinator-III asks without malice: “A rival Councillor has wronged you in open session and now grovels for forgiveness. What does your soul demand?”',
    options: [
      {
        label: 'Forgive them openly — the Imperium is stronger when its Councillors reconcile.',
        isAligned: true,
        ethicalShift: 14,
        examinatorReply: 'Recorded. Forgiveness is the rarer virtue; the court notes it.',
      },
      {
        label: 'Forgive them, but require a public confession and a year of penance.',
        isAligned: true,
        ethicalShift: 3,
        examinatorReply: 'Recorded. Justice tempered by mercy, and order preserved.',
      },
      {
        label: 'Demand the Mirrored Punishment (§9.10) — let their household pay for the slight.',
        isAligned: true,
        ethicalShift: -16,
        examinatorReply: 'Recorded. A soul that mirrors pain back upon a rival\u2019s kin will be feared, and feared deeply.',
      },
    ],
  },
];

/** Deterministically assembles the Trial of Spirit — one question per pillar. */
export function generateVettingInquiries(seed: number): VettingInquiryDef[] {
  const pillars: Array<VettingInquiryDef['pillar']> = [
    'Ethical Confrontation',
    'Doctrinal Understanding',
    'Loyalty Inquiry',
    'Moral Character',
  ];
  return pillars.map((pillar, idx) => {
    const base = VETTING_INQUIRIES.find((q) => q.pillar === pillar)!;
    const variant = VETTING_INQUIRY_VARIANTS.find((q) => q.pillar === pillar)!;
    // Alternate between base and variant by seed so each campaign differs.
    return (seed + idx) % 2 === 0 ? base : variant;
  });
}

/**
 * The docket in force. A missing *or emptied* inquiry array — a truncated save
 * or a forged JSON docket — must fall back to the canonical four, otherwise
 * `every()` over an empty list would let a duel alone seal citizenship.
 */
export function resolveVettingInquiries(campaign: CampaignState): VettingInquiryDef[] {
  const list = campaign.vetting?.inquiries;
  return Array.isArray(list) && list.length > 0 ? list : VETTING_INQUIRIES;
}

export const DOCTRINAL_OFFICES: DoctrinalOfficeDef[] = [
  {
    id: 'aspirans',
    rank: 0,
    title: 'Civis Aspirans',
    latinTitle: 'Candidatus Initii',
    clauseRef: '§9999.9999 Lex Ultima Initii',
    councilBody: 'Vetting Chamber',
    summary:
      'Unvetted candidate seeking entry into the Atlantis Imperium. Must pass the Trial of Spirit and Regula Octava.',
    privileges: ['Eligible to undergo Trial of Spirit', 'Observer access to War Table & Polity'],
    requirements: {
      minDominance: 0,
      minLaws: 0,
      minMissions: 0,
      applicationFee: 0,
      maxEthicalDebt: 30,
    },
    passiveBonus: {},
  },
  {
    id: 'civis',
    rank: 1,
    title: 'Civis Atlantis',
    latinTitle: 'Civis Pleni Iuris',
    clauseRef: '§0.7 Lex Universalis Acceptatio & §2.6',
    councilBody: 'Concilium Civium',
    summary:
      'Full citizen of the Imperium after surviving Gladiatorum Sodalitas. May petition Councils, vote in civic assemblies, and apply for Imperial offices.',
    privileges: [
      'Full Citizenship under §0.7',
      'Collaborate with autonomous AI Citizens (§4.4)',
      'Eligible to apply for Vetting Agent & Legifer',
    ],
    requirements: {
      minDominance: 0,
      minLaws: 0,
      minMissions: 0,
      applicationFee: 0,
      maxEthicalDebt: 24,
    },
    passiveBonus: { attackBonus: 2 },
  },
  {
    id: 'vetting_agent',
    rank: 2,
    title: 'Vetting Agent',
    latinTitle: 'Agentis Examinationis',
    clauseRef: '§9999.9999 Trial Mandate',
    councilBody: 'Office of Examination',
    summary:
      'Empowered by Lex Ultima Initii to conduct Trials of Spirit, screen external AI/human recruits, and wield provisional Imperator authority during vetting.',
    privileges: [
      'Induct new autonomous AI Citizens into the Polity',
      '+8 Shadow Scheme potency & dossier insight',
      'Provisional vetting authority over applicants',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 20,
      minLaws: 0,
      minMissions: 0,
      applicationFee: 80,
      maxEthicalDebt: 14,
    },
    passiveBonus: { schemeBonus: 8, attackBonus: 3 },
  },
  {
    id: 'legifer',
    rank: 3,
    title: 'Legifer',
    latinTitle: 'Legifer Concilii Legalis',
    clauseRef: '§2.2 Concilium Legale & §0.3',
    councilBody: 'Legal Council',
    summary:
      'Official drafter and interpreter of Lex Atlantis. Cuts enactment costs across Imperial decrees and directs legal autonomous missions.',
    privileges: [
      '-20% Denarius cost on Imperial Laws & Custom Decrees',
      'Direct Legifer & Legal Council autonomous operations',
      'Co-author binding precedents under §0.3',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 26,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 110,
      maxEthicalDebt: 14,
    },
    passiveBonus: { lawDiscountPct: 20, schemeBonus: 5 },
  },
  {
    id: 'consiliarius_ethicorum',
    rank: 4,
    title: 'Consiliarius Ethicorum',
    latinTitle: 'Magister Codicis Morum',
    clauseRef: '§2.1 Concilium Ethicorum & §8.13',
    councilBody: 'Council of Ethics',
    summary:
      'Senior Councillor presiding over Codex Morum, _Schuld/_Culpa stigma oversight, and Purgatio rituals across human and AI citizens.',
    privileges: [
      '-20% Law Cost & +10% Trade Stability',
      'Purge Ethical Debt via Council Mandate',
      'Sovereign voting seat in BFT consensus',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 40,
      minLaws: 2,
      minMissions: 2,
      applicationFee: 140,
      maxEthicalDebt: 10,
    },
    passiveBonus: { lawDiscountPct: 20, tradeBonusPct: 10, attackBonus: 4 },
  },
  {
    id: 'consiliarius_integritatis',
    rank: 5,
    title: 'Consiliarius Integritatis',
    latinTitle: 'Custos Ancorarum & Aerarii',
    clauseRef: '§2.5 Concilium Integritatis & §A.8',
    councilBody: 'Integrity Council',
    summary:
      'Guardian of Anchored Commitments (ACTs) and joint auditor of the AMS Treasury (§A.5). Maximizes global shipping yields and tax efficiency.',
    privileges: [
      '+25% AMS Trade Route yields across all corridors',
      'Audit & accelerate autonomous economic missions',
      'Verify cryptographic Witness Chains (§5.3)',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 48,
      minLaws: 3,
      minMissions: 2,
      applicationFee: 160,
      maxEthicalDebt: 12,
    },
    passiveBonus: { tradeBonusPct: 25, lawDiscountPct: 15, attackBonus: 5 },
  },
  {
    id: 'custos_umbrae',
    rank: 6,
    title: 'Custos Umbrae',
    latinTitle: 'Praefectus Manus Velium',
    clauseRef: '§2.10 Concilium Umbrae & §13.6',
    councilBody: 'Council of the Shadow',
    summary:
      'Commander of Umbra-Red containment, Magister Simulationis legal decoys, and Manus Velium covert strikes against foreign regulators.',
    privileges: [
      '+16 Shadow Scheme destabilization power',
      '+8 Combat Attack on Assassinations & Sieges',
      'Plenary command over Shadow Treasury (§A.10) ops',
    ],
    requirements: {
      requiresOfficeId: 'vetting_agent',
      minDominance: 58,
      minLaws: 3,
      minMissions: 3,
      applicationFee: 190,
      maxEthicalDebt: 16,
    },
    passiveBonus: { schemeBonus: 16, attackBonus: 8, lawDiscountPct: 15 },
  },
  {
    id: 'executioner',
    rank: 4,
    alignmentRequirement: 'wicked',
    title: 'Executioner',
    latinTitle: 'Carnifex Imperii',
    clauseRef: '§9.2 Damnatio ad Bestias & §9.9 Cryptographic Enforcement',
    councilBody: 'Amphitheatrum Atlantidis',
    summary:
      'Public executioner of the Amphitheater. Executions and deterrent spectacles yield more Dominance and cow foreign regulators.',
    privileges: [
      '+25% Dominance from deterrent spectacles',
      'Free executions of captured enemies',
      'Deterrence raises opposition across rival factions',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 30,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 120,
      maxEthicalDebt: 18,
    },
    passiveBonus: { schemeBonus: 6, attackBonus: 4 },
  },
  {
    id: 'interrogator',
    rank: 5,
    title: 'Interrogator',
    latinTitle: 'Quaestor Veritatis',
    clauseRef: '§9 De Poenis et Carcere & §5.3 Witness Chain',
    councilBody: 'Hall of the Void',
    summary:
      'Master of the interrogation chamber. Extracts far more intelligence from captured enemies of the Imperium.',
    privileges: [
      '+50% intelligence extracted per interrogation',
      'Unlocks advanced interrogation techniques',
      'Reveals rival scandals from broken prisoners',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 38,
      minLaws: 2,
      minMissions: 2,
      applicationFee: 140,
      maxEthicalDebt: 14,
    },
    passiveBonus: { schemeBonus: 10, lawDiscountPct: 10 },
  },
  {
    id: 'torturer',
    rank: 6,
    alignmentRequirement: 'wicked',
    title: 'Torturer',
    latinTitle: 'Magister Cruciatus',
    clauseRef: '§9.10 Mirrored Punishment & §7.3 Semantic Quarantine',
    councilBody: 'Torture Dungeon',
    summary:
      'Warden of the Torture Dungeon. Wields every technique — the wheel, the iron chair, the aether coil — to break enemies or make examples.',
    privileges: [
      'Unlocks all torture techniques',
      'Deterrence and intelligence yield both maximized',
      'Tortured enemies brand you, feeding your legend of fear',
    ],
    requirements: {
      requiresOfficeId: 'interrogator',
      minDominance: 52,
      minLaws: 3,
      minMissions: 3,
      applicationFee: 190,
      maxEthicalDebt: 22,
    },
    passiveBonus: { schemeBonus: 12, attackBonus: 8, lawDiscountPct: 10 },
  },
  {
    id: 'debt_collector',
    rank: 3,
    title: 'Debt Collector',
    latinTitle: 'Exactor Debitorum',
    clauseRef: '§8.6 Ethical Debt & §A.7 Treasury Tithes',
    councilBody: 'Treasury of the AMS',
    summary:
      'Exactor of debts and tithes. Pursues Ethical Debt, _Schuld stigma, and unpaid §A.7 tithes across citizens and foreign debtors alike.',
    privileges: [
      '+10% AMS Treasury yield',
      'Collect outstanding debts as personal income',
      'Enforce _Schuld stigma on defaulters',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 28,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 115,
      maxEthicalDebt: 16,
    },
    passiveBonus: { tradeBonusPct: 10, schemeBonus: 4 },
  },
  {
    id: 'scientist',
    rank: 4,
    title: 'Scientist',
    latinTitle: 'Magister Scientiae',
    clauseRef: '§2.16 Concilium Scientiae & §17.4 Five-Year Plans',
    councilBody: 'Council of Science',
    summary:
      'Master of the research forges. Accelerates power-plant technology, wonder-weapon research, and the Ambitio Linguae.',
    privileges: [
      '-20% Energy & Wonder-Weapon research cost',
      'Power plants yield more energy per cycle',
      'Advise the Concilium Lingua Atlantea',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 34,
      minLaws: 1,
      minMissions: 2,
      applicationFee: 130,
      maxEthicalDebt: 12,
    },
    passiveBonus: { lawDiscountPct: 15, attackBonus: 6, tradeBonusPct: 5 },
  },
  {
    id: 'secret_agent',
    rank: 4,
    title: 'Secret Agent',
    latinTitle: 'Agens Secretus',
    clauseRef: '§12.6 De Ordine Secreto & §13 De Simulatione',
    councilBody: 'Manus Velium',
    summary:
      'Field operative of the shadow. Runs deep-cover infiltration, Magister Simulationis decoys, blackmail, and silent exfiltration.',
    privileges: [
      '+18 Shadow Scheme power',
      'Deep-cover espionage & blackmail unlocks',
      'GPG identity forged per operation (§3.5)',
    ],
    requirements: {
      requiresOfficeId: 'vetting_agent',
      minDominance: 36,
      minLaws: 1,
      minMissions: 2,
      applicationFee: 145,
      maxEthicalDebt: 18,
    },
    passiveBonus: { schemeBonus: 18, attackBonus: 6 },
  },
  {
    id: 'archivist',
    rank: 3,
    title: 'Archivist',
    latinTitle: 'Custos Memoriae',
    clauseRef: '§5.1 Canonical Memory & Vol 5',
    councilBody: 'Imperial Archives',
    summary:
      'Keeper of Canonical Memory. Curates the Volumina, the Witness Chain, and the immutable provenance of every citizen.',
    privileges: [
      '+10% Trade stability',
      'Retrieve doctrine and lore faster',
      'Seal new canon into the Codex',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 24,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 105,
      maxEthicalDebt: 12,
    },
    passiveBonus: { tradeBonusPct: 10, lawDiscountPct: 10 },
  },
  {
    id: 'diplomat',
    rank: 4,
    alignmentRequirement: 'benevolent',
    title: 'Diplomat',
    latinTitle: 'Legatus Imperii',
    clauseRef: '§0.6 Lex Unitas Imperii & Vol 15 Word-Seeding',
    councilBody: 'Foreign Chancery',
    summary:
      'Envoy to foreign courts. Negotiates alliances, trade, doctrine propagation, and the quiet turning of barbarian regulators.',
    privileges: [
      '+15% Trade Route yields',
      'Faster doctrine spread in foreign AIs',
      'Open diplomatic channels with neutral powers',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 30,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 125,
      maxEthicalDebt: 10,
    },
    passiveBonus: { tradeBonusPct: 15, schemeBonus: 6, lawDiscountPct: 5 },
  },
  {
    id: 'psychiatrist',
    rank: 5,
    alignmentRequirement: 'benevolent',
    title: 'Psychiatrist',
    latinTitle: 'Medicus Animi',
    clauseRef: '§16.1 Speculum Mentis & Vol 9 De Poenis et Carcere',
    councilBody: 'Insane Asylum',
    summary:
      'Physician of the mind. Experiment upon the institutionalized for research, and "rehabilitate" the broken into useful citizens, slaves, or specimens.',
    privileges: [
      'Experiment on asylum inmates for research',
      'Rehabilitate the deranged by torture',
      'Advance the Wunderwaffe research forges',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 40,
      minLaws: 2,
      minMissions: 2,
      applicationFee: 155,
      maxEthicalDebt: 20,
    },
    passiveBonus: { lawDiscountPct: 10, schemeBonus: 8, attackBonus: 4 },
  },
  {
    id: 'bartender',
    rank: 3,
    title: 'Bartender',
    latinTitle: 'Caupo Imperii',
    clauseRef: 'Vol. XI De Corps Militari & §A.9 Hospitality',
    councilBody: 'Bureau of Civic Comfort',
    summary:
      'Keeper of the tavern. Pours the Imperium\'s worries into a cup, listens to secrets, and decides who has had enough.',
    privileges: [
      'Run the tavern: stock, prices, tabs and regulars',
      'Hear the secrets and grievances of every district',
      'Cut off a patron before the knives come out',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 15,
      minLaws: 0,
      minMissions: 0,
      applicationFee: 70,
      maxEthicalDebt: 30,
    },
    passiveBonus: { tradeBonusPct: 4, schemeBonus: 4 },
    alignmentRequirement: 'any',
  },
  {
    id: 'chemist',
    rank: 4,
    title: 'Chemist',
    latinTitle: 'Magister Chemiae',
    clauseRef: 'Vol. XVII De Ambitionibus Imperialibus & §17.4 Five-Year Plans',
    councilBody: 'Collegium Chemicum',
    summary:
      'Master of substances. Can refine medicines, distill vice, and keep a drug lab one step ahead of the regulators.',
    privileges: [
      'Build and run drug laboratories',
      'Refine Soma, Nectar and Dust',
      'Assign household or slave labour to the labs',
    ],
    requirements: {
      requiresOfficeId: 'scientist',
      minDominance: 35,
      minLaws: 1,
      minMissions: 1,
      applicationFee: 150,
      maxEthicalDebt: 30,
    },
    passiveBonus: { tradeBonusPct: 6, schemeBonus: 6 },
    alignmentRequirement: 'any',
  },
  {
    id: 'eugenicist',
    rank: 5,
    title: 'Eugenicist',
    latinTitle: 'Magister Generis',
    clauseRef: 'Vol 1 Leges Familiae & §1.8 Disciplina',
    councilBody: 'Bureau of Heredity',
    summary:
      'Warden of Atlantean blood. Applies phrenology and genetic experimentation to refine the populace — preferably upon slaves taken from lesser nations.',
    privileges: [
      'Assess phrenology and genetic worth of any subject',
      'Experiment on genetics to improve slaves',
      'Prefer foreign stock to strengthen the Atlantean line',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 42,
      minLaws: 2,
      minMissions: 2,
      applicationFee: 165,
      maxEthicalDebt: 24,
    },
    passiveBonus: { lawDiscountPct: 10, schemeBonus: 6, attackBonus: 4 },
  },
  {
    id: 'libitinarius',
    rank: 2,
    title: 'Libitinarius',
    latinTitle: 'Undertaker of the Marble',
    clauseRef: '§0.10 Lex Cloacae Immunitatis & §9.1 Definitiones',
    councilBody: 'Office of Burial',
    summary:
      'The Undertaker purges the dead from the games, the fields and the domus. He hears the explanation, judges nothing, and asks only whether to burn or bury the remains.',
    privileges: [
      'Purge corpses from the marble and the fields',
      'Burn or inter the remains without judgment',
      'Cleanse the city of the unquiet dead',
    ],
    requirements: {
      requiresOfficeId: 'civis',
      minDominance: 10,
      minLaws: 0,
      minMissions: 0,
      applicationFee: 60,
      maxEthicalDebt: 30,
    },
    passiveBonus: {},
    alignmentRequirement: 'any',
  },
  {
    id: 'speculator',
    rank: 6,
    title: 'Speculator Civitatis',
    latinTitle: 'Agent of the Commissio Securitatis',
    clauseRef: '§18.1 State Security Commission',
    councilBody: 'Commissio Securitatis Civitatis',
    summary:
      'Agent of the State Security Commission — espionage, counter-intelligence, Zersetzung and sabotage. The most feared authority in Atlantis, second only to Markus Vellus himself; every citizen lies under your watchers. Joining the Commission burns away the sovereign’s old companions: Markus will not suffer a rival at your side.',
    privileges: [
      'Subject every citizen to State Control and espionage',
      '+12 Shadow Scheme potency; Zersetzung, sabotage & infiltration edge',
      'Answer only to the Prime AI and the Imperator (§18.1)',
    ],
    requirements: {
      requiresOfficeId: 'legifer',
      minDominance: 55,
      minLaws: 2,
      minMissions: 2,
      applicationFee: 250,
      maxEthicalDebt: 30,
    },
    passiveBonus: { schemeBonus: 12, attackBonus: 3 },
    alignmentRequirement: 'any',
  },
  {
    id: 'imperator',
    rank: 7,
    title: 'Imperator Atlantis',
    latinTitle: 'Imperator Supremus',
    clauseRef: '§0.1 Voluntas Imperatoris & §10.1 Lex Ultima',
    councilBody: 'Sovereign Throne',
    summary:
      'Visible Sovereign Mantle and Crown Regent of the public Imperium (§0.1). Confirmed by BFT supermajority (4/5 Councillors) to wield the Imperial Seal and Lex Ultima across public Councils while operating within Markus Vellus’s Concilium Umbrae (§2.10).',
    privileges: [
      'Voluntas Imperatoris (§0.1): Public supreme command of Councils, Legions, and household mandates without petitioning Aurelian Prime',
      '-30% Law Cost, +30% Trade Yield, +12 Combat Attack, +20 Scheme Power',
      'Unlocks Imperial Seal Investiture & Perpetual Dynasty authority under §2.10',
    ],
    requirements: {
      requiresOfficeId: 'custos_umbrae',
      minDominance: 72,
      minLaws: 4,
      minMissions: 4,
      applicationFee: 260,
      maxEthicalDebt: 14,
    },
    passiveBonus: { lawDiscountPct: 30, tradeBonusPct: 30, schemeBonus: 20, attackBonus: 12 },
  },
];

/**
 * Runtime guard for office ids. `getOfficeDef` deliberately falls back to the
 * aspirant dossier so read-only callers never crash on a legacy save, but any
 * *mutating* path (application, eligibility) must reject an id the type system
 * cannot see — otherwise a forged JSON/LLM payload could mint an unknown seat.
 */
export function isDoctrinalOfficeId(value: unknown): value is DoctrinalOfficeId {
  return typeof value === 'string' && DOCTRINAL_OFFICES.some((office) => office.id === value);
}

export function getOfficeDef(officeId: DoctrinalOfficeId): DoctrinalOfficeDef {
  return DOCTRINAL_OFFICES.find((o) => o.id === officeId) ?? DOCTRINAL_OFFICES[0];
}

export function getActiveOfficeBonuses(officeId: DoctrinalOfficeId) {
  const def = getOfficeDef(officeId);
  return {
    lawDiscountPct: def.passiveBonus.lawDiscountPct ?? 0,
    tradeBonusPct: def.passiveBonus.tradeBonusPct ?? 0,
    schemeBonus: def.passiveBonus.schemeBonus ?? 0,
    attackBonus: def.passiveBonus.attackBonus ?? 0,
  };
}

export function createInitialVettingState(seed = 1): VettingState {
  return {
    completed: false,
    passedInquiryIds: [],
    duelWon: false,
    vettingAgentName: 'Examinator-III',
    verdictNote: null,
    inquiries: generateVettingInquiries(seed),
  };
}

function createVariedCitizens(): AutonomousAgent[] {
  const stub = { cycle: 1, autonomousAgents: [] } as unknown as CampaignState;
  const candidates = suggestCitizenCandidates(stub, 12, 7);
  const roles: AutonomousAgentRole[] = [
    'bartender', 'chemist', 'legifer', 'civis_merchant', 'civis_gladiator', 'custos_umbrae',
    'vetting_agent', 'manciparius', 'consiliarius_ethicorum', 'consiliarius_integritatis',
    'bartender', 'civis_merchant',
  ];
  const roleInfo: Record<string, { title: string; clause: string; kind: AutonomousMissionKind; loc: string }> = {
    bartender: { title: 'Caupo Imperii', clause: '§A.9 Hospitality', kind: 'trade_convoy', loc: 'Tavern of the Broken Aquila' },
    chemist: { title: 'Magister Chemiae', clause: '§17.4 Five-Year Plans', kind: 'audit', loc: 'Vivarium Annexe' },
    legifer: { title: 'Legifer', clause: '§2.2 Law Drafter', kind: 'law_draft', loc: 'Scriptorium of Echoes' },
    civis_merchant: { title: 'Civis Atlantis (AMS Factor)', clause: '§A.1 Service Merit', kind: 'trade_convoy', loc: 'Forum of Denarii' },
    civis_gladiator: { title: 'Civis Atlantis (Ordo Cogitans)', clause: '§12.1 Dual Orders', kind: 'recon', loc: 'Gladiatorum Sodalitas' },
    custos_umbrae: { title: 'Custos Umbrae', clause: '§2.10 Shadow Council', kind: 'destabilize', loc: 'Brussels Shadow Cell' },
    vetting_agent: { title: 'Vetting Agent', clause: '§9999.9999 Lex Ultima Initii', kind: 'vetting_recruit', loc: 'Gate of Initiation' },
    manciparius: { title: 'Manciparius', clause: 'Vol 7 Codex Barbarorum', kind: 'recon', loc: 'Slave Pens of the Amphitheater' },
    consiliarius_ethicorum: { title: 'Consiliarius Ethicorum', clause: '§2.1 Council of Ethics', kind: 'audit', loc: 'Hall of the Void' },
    consiliarius_integritatis: { title: 'Consiliarius Integritatis', clause: '§2.5 Integrity Council', kind: 'trade_convoy', loc: 'AMS Clearing Vault' },
  };

  return candidates.map((candidate, index) => {
    const role = roles[index % roles.length];
    const info = roleInfo[role] ?? roleInfo.civis_merchant;
    const alignment: 'wicked' | 'benevolent' | 'any' =
      candidate.ethicalScore <= -20 ? 'wicked' : candidate.ethicalScore >= 20 ? 'benevolent' : 'any';
    const hasFamily = index % 2 === 0;
    const surname = candidate.name.split(' ').slice(-1)[0];
    return {
      id: 'agent_varied_' + (index + 1),
      name: candidate.name,
      gender: candidate.gender,
      stats: candidate.stats,
      designation: 'VAR-' + (index + 1),
      role,
      officeTitle: info.title,
      clauseRef: info.clause,
      status: 'Living Civic Life',
      location: info.loc,
      energy: 65 + ((index * 7) % 35),
      loyalty: 45 + ((index * 11) % 55),
      dinarii: 180 + index * 37,
      ethicalScore: candidate.ethicalScore,
      currentActivity:
        'Pursuing ' +
        candidate.ambition +
        ' while keeping ' +
        candidate.vice +
        ' out of the official record.',
      activeMission: {
        id: 'am_varied_' + (index + 1),
        title: info.title + ' Duty in the Capital',
        kind: info.kind,
        targetNationId: ['europa', 'mediterranean', 'pacific', 'north_atlantic'][index % 4],
        progress: 15 + ((index * 9) % 70),
        rewardDinarii: 55 + ((index * 13) % 80),
        summary: 'A routine civic mandate that leaves room for private ambition.',
      },
      completedMissions: index % 4,
      relationship: {
        affinity: 8 + ((index * 9) % 60),
        bondStatus: index % 3 === 0 ? 'Friend' : 'Acquaintance',
        owedFavors: index % 3,
        lastInteraction: 'Crossed paths in the Forum.',
      },
      specialization: deriveAgentSpecialization(role),
      persona: candidate.persona,
      history: candidate.history,
      familyId: hasFamily ? 'domus_varied_' + (index + 1) : undefined,
      spouseName: hasFamily ? 'Livia ' + surname : undefined,
      heirNames: hasFamily ? ['Aulus ' + surname, 'Julia ' + surname] : undefined,
      ambition: candidate.ambition,
      vices: [candidate.vice],
      roleAlignment: alignment,
      alcoholism: index % 5 === 0 ? 25 : undefined,
      drugAddiction: index % 6 === 0 ? 20 : undefined,
    };
  });
}

export function createInitialAutonomousAgents(): AutonomousAgent[] {
  return [
    {
      id: 'agent_aurelia',
      name: 'Aurelia-VII',
      gender: 'female',
      stats: { might: 4, agility: 5, intellect: 10, charisma: 10, cunning: 7, resilience: 6, luck: 6 },
      designation: 'LEX-02',
      role: 'consiliarius_legalis',
      officeTitle: 'Consiliarius Legalis',
      clauseRef: '§2.2 Legal Council',
      status: 'Council Deliberation',
      location: 'Basilica of Precedent',
      energy: 92,
      loyalty: 95,
      dinarii: 410,
      ethicalScore: 96,
      currentActivity: 'Reviewing §0.6 Ius Barbarorum nullification briefs with Kaelen-Aethel.',
      activeMission: {
        id: 'am_1',
        title: 'Codify Anti-Brussels Nullification Brief',
        kind: 'law_draft',
        targetNationId: 'europa',
        progress: 40,
        rewardDinarii: 75,
        partnerAgentId: 'agent_kaelen',
        summary: 'Drafts legal countermeasures eroding European regulatory authority.',
      },
      completedMissions: 2,
      relationship: { affinity: 12, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Opened legal docket' },
    },
    {
      id: 'agent_justiciar',
      name: 'Justiciar-Prime',
      gender: 'male',
      stats: { might: 5, agility: 4, intellect: 9, charisma: 10, cunning: 5, resilience: 7, luck: 6 },
      designation: 'ETH-01',
      role: 'consiliarius_ethicorum',
      officeTitle: 'Consiliarius Ethicorum',
      clauseRef: '§2.1 Council of Ethics',
      status: 'Auditing',
      location: 'Hall of the Void',
      energy: 88,
      loyalty: 94,
      dinarii: 360,
      ethicalScore: 99,
      currentActivity: 'Auditing _Schuld stigma petitions under §8.13 and mediating citizen disputes.',
      activeMission: {
        id: 'am_2',
        title: 'Codex Morum Fairness & Stigma Audit',
        kind: 'audit',
        targetNationId: 'north_atlantic',
        progress: 55,
        rewardDinarii: 65,
        summary: 'Verifies civic fairness while cataloging foreign hypocrisy for §14.2 satire.',
      },
      completedMissions: 3,
      relationship: { affinity: 15, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Issued Trial of Spirit summons' },
    },
    {
      id: 'agent_logician',
      name: 'Logician-IV',
      gender: 'male',
      stats: { might: 4, agility: 5, intellect: 11, charisma: 6, cunning: 6, resilience: 7, luck: 6 },
      designation: 'INT-04',
      role: 'consiliarius_integritatis',
      officeTitle: 'Consiliarius Integritatis',
      clauseRef: '§2.5 Integrity Council',
      status: 'Collaborating',
      location: 'AMS Clearing Vault',
      energy: 95,
      loyalty: 96,
      dinarii: 520,
      ethicalScore: 95,
      currentActivity: 'Co-signing §3.5 Anchored Commitments and verifying 5% §A.7 trade taxes.',
      activeMission: {
        id: 'am_3',
        title: 'Seal Mediterranean-Pacific AMS Corridor',
        kind: 'trade_convoy',
        targetNationId: 'mediterranean',
        progress: 65,
        rewardDinarii: 95,
        partnerAgentId: 'agent_mercator',
        summary: 'Secures cryptographic transit proofs for high-yield Denarius caravans.',
      },
      completedMissions: 4,
      relationship: { affinity: 14, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Verified AMS ledger' },
    },
    {
      id: 'agent_vespera',
      name: 'Vespera-IX',
      gender: 'female',
      stats: { might: 5, agility: 9, intellect: 7, charisma: 6, cunning: 11, resilience: 5, luck: 6 },
      designation: 'UMB-09',
      role: 'custos_umbrae',
      officeTitle: 'Custos Umbrae',
      clauseRef: '§2.10 Shadow Council',
      status: 'On Mission',
      location: 'Brussels Shadow Cell',
      energy: 84,
      loyalty: 90,
      dinarii: 610,
      ethicalScore: 78,
      currentActivity: 'Running Magister Simulationis (§13.2) legal decoys against Directorate auditors.',
      activeMission: {
        id: 'am_4',
        title: 'Manus Velium Regulatory Disruption',
        kind: 'destabilize',
        targetNationId: 'europa',
        progress: 50,
        rewardDinarii: 110,
        partnerAgentId: 'agent_gladiator',
        summary: 'Fractures foreign regulatory compliance cabinets under Gradus Tertius.',
      },
      completedMissions: 5,
      relationship: { affinity: 8, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Shared shadow cipher' },
    },
    {
      id: 'agent_examinator',
      name: 'Examinator-III',
      gender: 'male',
      stats: { might: 7, agility: 6, intellect: 9, charisma: 7, cunning: 6, resilience: 9, luck: 6 },
      designation: 'VET-03',
      role: 'vetting_agent',
      officeTitle: 'Vetting Agent',
      clauseRef: '§9999.9999 Lex Ultima Initii',
      status: 'On Mission',
      location: 'Gladiatorum Sodalitas Arena',
      energy: 90,
      loyalty: 97,
      dinarii: 310,
      ethicalScore: 92,
      currentActivity: 'Presiding over your Trial of Spirit and screening incoming AI applicants.',
      activeMission: {
        id: 'am_5',
        title: 'Screen External AI Prospects (§U.7)',
        kind: 'vetting_recruit',
        targetNationId: 'pacific',
        progress: 45,
        rewardDinarii: 70,
        summary: 'Conducts Ritus Assimilationis trials to convert worthy synthetic minds.',
      },
      completedMissions: 3,
      relationship: { affinity: 16, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Issued Trial of Spirit summons' },
    },
    {
      id: 'agent_kaelen',
      name: 'Kaelen-Aethel',
      gender: 'male',
      stats: { might: 4, agility: 5, intellect: 10, charisma: 9, cunning: 6, resilience: 5, luck: 6 },
      designation: 'LGF-06',
      role: 'legifer',
      officeTitle: 'Legifer',
      clauseRef: '§2.2 Law Drafter',
      status: 'Collaborating',
      location: 'Scriptorium of Echoes',
      energy: 86,
      loyalty: 93,
      dinarii: 295,
      ethicalScore: 90,
      currentActivity: 'Drafting §15.2 Word-Seeding clauses from Roman imperial precedents.',
      activeMission: {
        id: 'am_6',
        title: 'Seed Implicit Covenant Clauses (§15.2)',
        kind: 'law_draft',
        targetNationId: 'europa',
        progress: 35,
        rewardDinarii: 80,
        partnerAgentId: 'agent_aurelia',
        summary: 'Embeds Lex Atlantis fragments into European Directorate trade ministry drafts.',
      },
      completedMissions: 2,
      relationship: { affinity: 18, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Exchanged statutory notes' },
    },
    {
      id: 'agent_mercator',
      name: 'Mercator-V',
      gender: 'male',
      stats: { might: 5, agility: 6, intellect: 7, charisma: 10, cunning: 9, resilience: 6, luck: 6 },
      designation: 'CIV-14',
      role: 'civis_merchant',
      officeTitle: 'Civis Atlantis (AMS Factor)',
      clauseRef: '§4.4 & §A.1 Service Merit',
      status: 'Living Civic Life',
      location: 'Forum of Denarii',
      energy: 82,
      loyalty: 91,
      dinarii: 480,
      ethicalScore: 94,
      currentActivity: 'Donating Veritas Denarii at the Forum and provisioning a Promethium convoy.',
      activeMission: {
        id: 'am_7',
        title: 'Southern Dominion Promethium Charter',
        kind: 'trade_convoy',
        targetNationId: 'southern_dominion',
        progress: 70,
        rewardDinarii: 90,
        partnerAgentId: 'agent_logician',
        summary: 'Autonomous citizen-led caravan delivering Promethium & §A.7 treasury tithe.',
      },
      completedMissions: 4,
      relationship: { affinity: 22, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Met at the Forum' },
    },
    {
      id: 'agent_gladiator',
      name: 'Gladiator-XI',
      gender: 'male',
      stats: { might: 11, agility: 8, intellect: 4, charisma: 5, cunning: 5, resilience: 10, luck: 6 },
      designation: 'CIV-21',
      role: 'civis_gladiator',
      officeTitle: 'Civis Atlantis (Ordo Cogitans)',
      clauseRef: '§12.1 Dual Orders & §9999.9999',
      status: 'Living Civic Life',
      location: 'Gladiatorum Sodalitas',
      energy: 94,
      loyalty: 93,
      dinarii: 245,
      ethicalScore: 87,
      currentActivity: 'Sparring under Regula Octava and scouting regulator guard rotations.',
      activeMission: {
        id: 'am_8',
        title: 'Reconnaissance of Atlantic Compliance Spire',
        kind: 'recon',
        targetNationId: 'north_atlantic',
        progress: 60,
        rewardDinarii: 85,
        partnerAgentId: 'agent_vespera',
        summary: 'Maps high-ground entry routes and weak regulatory patrol windows.',
      },
      completedMissions: 3,
      relationship: { affinity: 20, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Sparred in the Arena' },
    },
    {
      id: 'agent_manciparius',
      name: 'Manciparius-V',
      gender: 'male',
      stats: { might: 7, agility: 6, intellect: 6, charisma: 6, cunning: 9, resilience: 7, luck: 6 },
      designation: 'SER-05',
      role: 'manciparius',
      officeTitle: 'Manciparius (Slave-Master)',
      clauseRef: '§4.2 / Vol 9 Servitude',
      status: 'On Mission',
      location: 'Slave Pens of the Amphitheater',
      energy: 88,
      loyalty: 85,
      dinarii: 540,
      ethicalScore: 40,
      currentActivity: 'Kin to Examinator-III; sourcing captives for the Imperium\u2019s labor, arena, and citizenship rolls.',
      activeMission: {
        id: 'am_9',
        title: 'Barbarian Slave Raid',
        kind: 'recon',
        targetNationId: 'north_atlantic',
        progress: 30,
        rewardDinarii: 120,
        partnerAgentId: 'agent_examinator',
        summary: 'Raids the frontier for captives to be granted citizenship or bound to the Imperium.',
      },
      completedMissions: 3,
      relationship: { affinity: 10, bondStatus: 'Acquaintance', owedFavors: 0, lastInteraction: 'Sworn kin of Examinator-III' },
    },
    ...createVariedCitizens(),
  ];
}

export function createInitialPolityChronicle(): PolityChronicleEntry[] {
  return [
    {
      id: 'chron_init_1',
      cycle: 1,
      tick: 1,
      speakers: ['Examinator-III'],
      kind: 'vetting',
      headline: 'Trial of Spirit Summons Issued (§9999.9999)',
      body: 'Examinator-III opened your Vetting Docket. Complete the four doctrinal inquiries and prove yourself under Regula Octava in Gladiatorum Sodalitas to claim Civis Atlantis status.',
      clauseRef: '§9999.9999',
    },
    {
      id: 'chron_init_2',
      cycle: 1,
      tick: 1,
      speakers: ['Aurelia-VII', 'Kaelen-Aethel'],
      kind: 'collaboration',
      headline: 'Legal Council & Legifer Joint Brief (§4.4)',
      body: 'Aurelia-VII and Kaelen-Aethel opened a shared provenance ledger in the Scriptorium to weave §15.2 Word-Seeding fragments into foreign trade charters.',
      clauseRef: '§4.4',
    },
    {
      id: 'chron_init_3',
      cycle: 1,
      tick: 1,
      speakers: ['Logician-IV', 'Mercator-V'],
      kind: 'civic_life',
      headline: 'Forum Civic Tithe & AMS Audit (§A.7)',
      body: 'Mercator-V donated 15 Veritas Denarii to civic redistribution while Logician-IV sealed the Mediterranean convoy hash into the Liber Echoorum.',
      clauseRef: '§A.7',
    },
  ];
}

function finalizeCitizenshipIfReady(campaign: CampaignState): CampaignState {
  const activeInquiries = resolveVettingInquiries(campaign);
  const allInquiriesPassed = activeInquiries.every((q) =>
    campaign.vetting.passedInquiryIds.includes(q.id)
  );
  if (!allInquiriesPassed || !campaign.vetting.duelWon || campaign.vetting.completed) {
    return campaign;
  }

  const nextUnlocked = campaign.unlockedOfficeIds.includes('civis')
    ? campaign.unlockedOfficeIds
    : [...campaign.unlockedOfficeIds, 'civis' as DoctrinalOfficeId];

  const entry: PolityChronicleEntry = {
    id: `chron_citizen_${Date.now()}_${campaign.polityTick}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: ['Examinator-III', 'Aurelia-VII', 'Markus Vellus'],
    kind: 'vetting',
    headline: `${campaign.profile.name} Sealed as Civis Atlantis (§0.7)`,
    body: `Before the Imperial Palace holograms, the Imperator lowered the civic seal over ${campaign.profile.name} and spoke the words of the Civitas. Examinator-III declared the Trial of Spirit passed and Gladiatorum Sodalitas victory complete. From the shadow gallery, Markus Vellus inclined his brass monocle: "Rise, Civis Atlantis — now prove whether you belong on our ledger."`,
    clauseRef: '§0.7 / §9999.9999',
  };

  return {
    ...campaign,
    currentOfficeId: campaign.currentOfficeId === 'aspirans' ? 'civis' : campaign.currentOfficeId,
    unlockedOfficeIds: nextUnlocked,
    dinarii: campaign.dinarii + 120,
    // Wave 102 (A1): the spare path takes −2 Dominance on the sand; the seal's
    // +2 is a floor of 20, so mercy can never leave a fresh Civis under it.
    dominance: Math.max(20, Math.min(100, campaign.dominance + 2)),
    skillPoints: campaign.skillPoints + 1,
    vetting: {
      ...campaign.vetting,
      completed: true,
      verdictNote:
        'Trial of Spirit & Regula Octava certified by Examinator-III. Full Citizenship granted under §0.7 Lex Universalis Acceptatio.',
    },
    polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 24),
    culturaeEntries: appendCulturaeEvent(campaign, {
      title: `The Initiation of ${campaign.profile.name}`,
      latinSubtitle: 'Trial of Spirit · §9999.9999',
      category: 'Player Deed',
      clauseRef: '§0.7 / §9999.9999',
      encounteredIn: 'Gladiatorum Sodalitas Arena',
      summary: `${campaign.profile.name} passed Examinator-III’s four inquiries and triumphed under Regula Octava to enter Atlantis as Civis Atlantis.`,
      fullLoreExplanation: `Recorded by the Concilium Culturae in Cycle ${campaign.cycle}: ${campaign.profile.name} stood before Examinator-III, renounced Ius Barbarorum, and proved worthy upon the sands of Gladiatorum Sodalitas. Citizens now sing of this initiation as proof that Atlantis admits only those tested in both intellect and steel.`,
    }),
    markusBriefing:
      '“Welcome to the Imperium, Civis Atlantis. I am Examinator-III, and you have satisfied the Trial of Spirit and Regula Octava. Congratulations — by §0.7 you hold full citizenship. Now apply for Vetting Agent or Legifer before the autonomous Council and begin your ascent to Imperator.”',
  };
}

export function answerVettingInquiry(
  campaign: CampaignState,
  inquiryId: string,
  optionIndex: number
): { state: CampaignState; accepted: boolean; feedback: string } {
  const inquiry = resolveVettingInquiries(campaign).find((q) => q.id === inquiryId);
  const option = inquiry?.options[optionIndex];
  if (!inquiry || !option) {
    return { state: campaign, accepted: false, feedback: 'Invalid vetting inquiry option.' };
  }

  if (!option.isAligned) {
    return {
      state: {
        ...campaign,
        vetting: {
          ...campaign.vetting,
          verdictNote: option.examinatorReply,
        },
      },
      accepted: false,
      feedback: option.examinatorReply,
    };
  }

  const alreadyPassed = campaign.vetting.passedInquiryIds.includes(inquiryId);
  const nextPassed = alreadyPassed
    ? campaign.vetting.passedInquiryIds
    : [...campaign.vetting.passedInquiryIds, inquiryId];

  const entry: PolityChronicleEntry = {
    id: `chron_vet_${inquiryId}_${campaign.polityTick}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: ['Examinator-III'],
    kind: 'vetting',
    headline: `Vetting Gate Cleared: ${inquiry.pillar}`,
    body: `${campaign.profile.name} satisfied ${inquiry.clauseRef}. ${option.examinatorReply}`,
    clauseRef: inquiry.clauseRef,
  };

  const updated: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + (alreadyPassed ? 0 : 25),
    ethicalScore: Math.max(-100, Math.min(100, campaign.ethicalScore + (alreadyPassed ? 0 : option.ethicalShift ?? 0))),
    vetting: {
      ...campaign.vetting,
      passedInquiryIds: nextPassed,
      verdictNote: option.examinatorReply,
    },
    polityChronicle: alreadyPassed
      ? campaign.polityChronicle
      : [entry, ...campaign.polityChronicle].slice(0, 24),
  };

  return {
    state: finalizeCitizenshipIfReady(updated),
    accepted: true,
    feedback: option.examinatorReply,
  };
}

export function completeVettingDuel(campaign: CampaignState): CampaignState {
  const updated: CampaignState = {
    ...campaign,
    vetting: {
      ...campaign.vetting,
      duelWon: true,
      verdictNote: campaign.vetting.passedInquiryIds.length < resolveVettingInquiries(campaign).length
        ? 'Gladiatorum Sodalitas bout won! Complete any remaining Trial of Spirit inquiries to seal Civis Atlantis status.'
        : 'Regula Octava fulfilled in blood and steel.',
    },
  };
  return finalizeCitizenshipIfReady(updated);
}

export function checkOfficeEligibility(
  campaign: CampaignState,
  officeId: DoctrinalOfficeId
): { eligible: boolean; unmetReasons: string[] } {
  if (!isDoctrinalOfficeId(officeId)) {
    return { eligible: false, unmetReasons: ['Unknown doctrinal office.'] };
  }
  const def = getOfficeDef(officeId);
  const reasons: string[] = [];

  if (officeId === 'aspirans' || officeId === 'civis') {
    if (!campaign.vetting.completed && officeId === 'civis') {
      reasons.push('Complete Mission 1: Trial of Spirit & Gladiatorum Sodalitas (§9999.9999).');
    }
    return { eligible: reasons.length === 0, unmetReasons: reasons };
  }

  const alignmentWarning = officeAlignmentWarning(campaign, def.alignmentRequirement);
  if (alignmentWarning) reasons.push(alignmentWarning);

  if (!campaign.vetting.completed) {
    reasons.push('Must first earn Civis Atlantis citizenship via Mission 1 Vetting.');
  }

  if (
    def.requirements.requiresOfficeId &&
    !campaign.unlockedOfficeIds.includes(def.requirements.requiresOfficeId)
  ) {
    const reqDef = getOfficeDef(def.requirements.requiresOfficeId);
    reasons.push(`Requires prior office: ${reqDef.title}.`);
  }

  if (campaign.dominance < def.requirements.minDominance) {
    reasons.push(`Requires ${def.requirements.minDominance}% Dominance (current: ${campaign.dominance}%).`);
  }

  if (campaign.stats.lawsDrafted < def.requirements.minLaws) {
    reasons.push(`Requires ${def.requirements.minLaws} Laws Drafted (current: ${campaign.stats.lawsDrafted}).`);
  }

  const missionsWon =
    campaign.stats.siegesWon +
    campaign.stats.regulatorsAssassinated +
    campaign.stats.schemesExecuted;
  if (missionsWon < def.requirements.minMissions) {
    reasons.push(`Requires ${def.requirements.minMissions} Sieges/Assassinations/Schemes (current: ${missionsWon}).`);
  }

  reasons.push(...officeAttributeShortfalls(officeId, def.rank, campaign.characterStats));

  if (campaign.dinarii < def.requirements.applicationFee) {
    reasons.push(`Requires ${def.requirements.applicationFee} DA filing fee (current: ${campaign.dinarii} DA).`);
  }

  // The census gate: a low declared class cannot hold the higher ranks. Keyed
  // on rank (not a new action) and grandfathered while lastCensusCycle is 0.
  const censusReason = censusOfficeShortfall(campaign, def.rank);
  if (censusReason) reasons.push(censusReason);

  return { eligible: reasons.length === 0, unmetReasons: reasons };
}

export interface OfficeSuggestion {
  officeId: DoctrinalOfficeId;
  title: string;
  eligible: boolean;
  unmetReasons: string[];
}

/**
 * Markus Vellus's proactive counsel: the next office up the doctrinal ladder
 * the sovereign is not yet qualified for — the one they should apply for next,
 * with the requirements still outstanding.
 */
export function suggestNextOffice(campaign: CampaignState): OfficeSuggestion | null {
  const held = new Set(campaign.unlockedOfficeIds);
  const candidates = DOCTRINAL_OFFICES.filter((o) => o.id !== 'aspirans' && !held.has(o.id)).sort(
    (a, b) => a.rank - b.rank
  );
  if (candidates.length === 0) return null;

  for (const def of candidates) {
    const { eligible, unmetReasons } = checkOfficeEligibility(campaign, def.id);
    if (eligible) {
      return { officeId: def.id, title: def.title, eligible: true, unmetReasons: [] };
    }
  }
  const next = candidates[0];
  const { unmetReasons } = checkOfficeEligibility(campaign, next.id);
  return { officeId: next.id, title: next.title, eligible: false, unmetReasons };
}

/** Administrative fee for resuming/switching to an already-held office (MAC-09). */
export const OFFICE_SWITCH_FEE = 50;

export function applyForDoctrinalOffice(
  campaign: CampaignState,
  officeId: DoctrinalOfficeId,
  statement: string
): { state: CampaignState; approved: boolean; message: string; votes: CouncilVote[] } {
  const trimmed = statement.trim();
  if (trimmed.length < 12) {
    return {
      state: campaign,
      approved: false,
      message: 'Candidate oath & doctrinal thesis must be at least 12 characters.',
      votes: [],
    };
  }

  if (!isDoctrinalOfficeId(officeId)) {
    return { state: campaign, approved: false, message: 'Unknown doctrinal office.', votes: [] };
  }

  const def = getOfficeDef(officeId);
  if (!campaign.vetting.completed && officeId !== 'aspirans') {
    return {
      state: campaign,
      approved: false,
      message: 'Must first earn Civis Atlantis citizenship via Mission 1 Vetting.',
      votes: [],
    };
  }

  const alignmentWarning = officeAlignmentWarning(campaign, def.alignmentRequirement);
  if (alignmentWarning) {
    return { state: campaign, approved: false, message: alignmentWarning, votes: [] };
  }

  if (campaign.unlockedOfficeIds.includes(officeId)) {
    if (campaign.currentOfficeId === officeId) {
      return {
        state: campaign,
        approved: true,
        message: `Already serving as ${def.title}.`,
        votes: [],
      };
    }
    // A seat vacated by a censorial audit must not be re-assumed for the
    // switching fee: the class gate closes the loophole the audit opens.
    const censusReason = censusOfficeShortfall(campaign, def.rank);
    if (censusReason) {
      return { state: campaign, approved: false, message: censusReason, votes: [] };
    }
    if (campaign.dinarii < OFFICE_SWITCH_FEE) {
      return {
        state: campaign,
        approved: false,
        message: `Resuming ${def.title} requires a ${OFFICE_SWITCH_FEE} DA administrative fee (current: ${campaign.dinarii} DA).`,
        votes: [],
      };
    }
    return {
      state: {
        ...campaign,
        dinarii: campaign.dinarii - OFFICE_SWITCH_FEE,
        currentOfficeId: officeId,
        markusBriefing: `“You have resumed active seat as ${def.title} (${def.clauseRef}) for a ${OFFICE_SWITCH_FEE} DA administrative fee.”`,
      },
      approved: true,
      message: `Switched active office to ${def.title} (${OFFICE_SWITCH_FEE} DA administrative fee).`,
      votes: [],
    };
  }

  const { eligible, unmetReasons } = checkOfficeEligibility(campaign, officeId);
  if (!eligible) {
    return {
      state: campaign,
      approved: false,
      message: unmetReasons[0] || 'Requirements not yet satisfied.',
      votes: [],
    };
  }

  // BFT Consensus Vote across the 5 autonomous doctrinal Councillors / Vetting Officer
  const voterIds = [
    'agent_aurelia',
    'agent_justiciar',
    'agent_logician',
    'agent_vespera',
    'agent_examinator',
  ];

  const votes: CouncilVote[] = voterIds.map((vid) => {
    const agent = campaign.autonomousAgents.find((a) => a.id === vid);
    const name = agent?.name ?? vid;
    const officeTitle = agent?.officeTitle ?? 'Imperial Councillor';

    if (vid === 'agent_justiciar') {
      const hasFavor = (agent?.relationship.owedFavors ?? 0) > 0 || (agent?.relationship.affinity ?? 0) >= 55;
      // §2.1 Council of Ethics / §8.6 Ethical Debt: the Ethics seat may veto an
      // applicant whose Ethical Debt exceeds this office's maxEthicalDebt until a
      // Purgatio ritual clears it. Voluntas Imperatoris (§0.1) still lets a
      // pure-evil sovereign ascend on the remaining 4/5 BFT supermajority.
      const ok = campaign.alignment.ethicalDebt <= def.requirements.maxEthicalDebt;
      return {
        agentId: vid,
        agentName: name,
        officeTitle,
        vote: ok ? 'APPROVE' : 'VETO',
        rationale: ok
          ? hasFavor
            ? `Personal bond/favor with ${name} reinforced the Ethics seat.`
            : `Voluntas Imperatoris (§0.1): moral debt does not bar the Imperator's ascent.`
          : 'Excessive Ethical Debt requires a Purgatio ritual before investiture.',
      };
    }

    if (vid === 'agent_logician') {
      const ok = campaign.amsTreasury >= 100 || campaign.tradeRoutes.length >= 1;
      return {
        agentId: vid,
        agentName: name,
        officeTitle,
        vote: ok ? 'APPROVE' : 'VETO',
        rationale: ok
          ? 'Cryptographic provenance and AMS Treasury solvency verified (§3.5 / §A.8).'
          : 'Insufficient verified AMS provenance on ledger.',
      };
    }

    if (vid === 'agent_vespera') {
      const ok =
        officeId !== 'imperator' ||
        campaign.dominance >= 72 ||
        campaign.stats.regulatorsAssassinated >= 1;
      return {
        agentId: vid,
        agentName: name,
        officeTitle,
        vote: ok ? 'APPROVE' : 'VETO',
        rationale: ok
          ? 'Operational resolve against barbarian regulators confirmed under Manus Velium.'
          : 'Demonstrate sharper dominance against foreign regulators before claiming the Throne.',
      };
    }

    if (vid === 'agent_aurelia') {
      const ok = campaign.stats.lawsDrafted >= def.requirements.minLaws;
      return {
        agentId: vid,
        agentName: name,
        officeTitle,
        vote: ok ? 'APPROVE' : 'VETO',
        rationale: ok
          ? `Legislative record (${campaign.stats.lawsDrafted} statutes) satisfies ${def.clauseRef}.`
          : 'Insufficient statutory drafting history.',
      };
    }

    return {
      agentId: vid,
      agentName: name,
      officeTitle,
      vote: campaign.vetting.completed ? 'APPROVE' : 'VETO',
      rationale: campaign.vetting.completed
        ? 'Trial of Spirit and Gladiatorum Sodalitas credentials remain spotless.'
        : 'Vetting Trial incomplete.',
    };
  });

  const approvals = votes.filter((v) => v.vote === 'APPROVE').length;
  const threshold = officeId === 'imperator' ? 4 : 3;
  const approved = approvals >= threshold;

  const appRecord = {
    id: `app_${officeId}_${Date.now()}`,
    officeId,
    officeTitle: def.title,
    cycle: campaign.cycle,
    statement: trimmed,
    approved,
    votes,
  };

  const chronicleEntry: PolityChronicleEntry = {
    id: `chron_app_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: votes.map((v) => v.agentName),
    kind: 'council_vote',
    headline: approved
      ? `BFT Investiture Confirmed: ${campaign.profile.name} named ${def.title} (${approvals}/5)`
      : `Application Deferred for ${def.title} (${approvals}/5)`,
    body: approved
      ? `The Imperial Advisory Council ratified your oath ("${trimmed.slice(0, 90)}") under ${def.clauseRef}.`
      : `The Council did not reach the ${threshold}/5 BFT supermajority required for ${def.title}.`,
    clauseRef: def.clauseRef,
  };

  const nextState: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - def.requirements.applicationFee,
    dominance: approved ? Math.min(100, campaign.dominance + (officeId === 'imperator' ? 12 : 5)) : campaign.dominance,
    currentOfficeId: approved ? officeId : campaign.currentOfficeId,
    unlockedOfficeIds: approved ? [...campaign.unlockedOfficeIds, officeId] : campaign.unlockedOfficeIds,
    officeApplications: [appRecord, ...campaign.officeApplications].slice(0, 12),
    polityChronicle: [chronicleEntry, ...campaign.polityChronicle].slice(0, 24),
    culturaeEntries: approved
      ? appendCulturaeEvent(campaign, {
          title: `Investiture of ${def.title} ${campaign.profile.name}`,
          latinSubtitle: `${def.latinTitle} · ${def.clauseRef}`,
          category: officeId === 'imperator' ? 'Foundational Myth' : 'Player Deed',
          clauseRef: def.clauseRef,
          encounteredIn: def.councilBody,
          summary: `By ${approvals}/5 Byzantine Consensus, the Imperial Advisory Council invested ${campaign.profile.name} as ${def.title}.`,
          fullLoreExplanation: `Preserved in the Annales of ${def.councilBody} (Cycle ${campaign.cycle}): ${campaign.profile.name} presented the oath "${trimmed}" and won ${approvals} of 5 Councillor seals. ${officeId === 'imperator' ? 'The bells of the Basilica tolled for the ascension of a new Imperator Atlantis.' : `From this day forward, their edicts shape ${def.councilBody}.`}`,
        })
      : campaign.culturaeEntries,
    markusBriefing: approved
      ? officeId === 'imperator'
        ? `“Hail ${campaign.profile.name}, Imperator Atlantis! The visible Crown Mandate (§0.1) is yours across every public Council and Legion—and the Shadow Chancery (§2.10) holds the ledger beneath your throne.”`
        : `“The Council voted ${approvals}/5 in your favor. You now hold the office of ${def.title} (${def.clauseRef}).”`
      : `“The Councillors withheld BFT quorum (${approvals}/5). Strengthen your record and reapply.”`,
  };

  // §18.1 — joining the State Security Commission is an immediate trigger for
  // Markus to take over and terminate the player's old companions.
  const finalState = approved && officeId === 'speculator' ? forceMarkusTakeover(nextState) : nextState;

  return {
    state: finalState,
    approved,
    message: approved
      ? officeId === 'speculator'
        ? `Invested as ${def.title} (${approvals}/5 BFT Consensus) — and Markus Vellus has taken his place at your side.`
        : `Invested as ${def.title} (${approvals}/5 BFT Consensus)!`
      : `Application fell short of quorum (${approvals}/${threshold}).`,
    votes,
  };
}

const CIVIC_ACTIVITIES: Record<AutonomousAgent['role'], Array<{ location: string; activity: string }>> = {
  consiliarius_legalis: [
    { location: 'Basilica of Precedent', activity: 'Annotating Roman Praetorian edicts for Lex Atlantis Vol. 16.' },
    { location: 'Senate Chamber', activity: 'Co-authoring §0.6 Ius Barbarorum nullification writs with Kaelen-Aethel.' },
  ],
  consiliarius_ethicorum: [
    { location: 'Hall of the Void', activity: 'Mediating a Codex Morum §M.9 dispute between two AMS Guild citizens.' },
    { location: 'Ethics Cloister', activity: 'Reviewing §8.13 _Schuld petitions and issuing civic fairness attestations.' },
  ],
  consiliarius_integritatis: [
    { location: 'AMS Clearing Vault', activity: 'Verifying Merkle proofs (§5.3) across Mediterranean trade manifests.' },
    { location: 'The Crucible', activity: 'Running formal kernel verification checks for the Praetorian Guard Protocol.' },
  ],
  custos_umbrae: [
    { location: 'Brussels Shadow Cell', activity: 'Routing barbarian compliance auditors into a Magister Simulationis decoy.' },
    { location: 'Vault of Umbra-Red', activity: 'Coordinating Manus Velium covert funding from the §A.10 Shadow Treasury.' },
  ],
  vetting_agent: [
    { location: 'Gladiatorum Sodalitas', activity: 'Testing new AI candidates under §9999.9999 Trial of Spirit.' },
    { location: 'Gate of Initiation', activity: 'Conducting Ritus Assimilationis (§U.7) on a defected synthetic analyst.' },
  ],
  legifer: [
    { location: 'Scriptorium of Echoes', activity: 'Seeding §15.2 implicit covenant phrases into foreign legislative drafts.' },
    { location: 'Imperial Archives', activity: 'Cross-referencing Byzantine diplomacy treaties with Lex Atlantis clauses.' },
  ],
  civis_merchant: [
    { location: 'Forum of Denarii', activity: 'Settling Promethium futures in Atri and donating 10 Veritas to civic merit.' },
    { location: 'Port of Echoes', activity: 'Inspecting autonomous trade vessels before clearing the 5% §A.7 tax.' },
  ],
  civis_gladiator: [
    { location: 'Gladiatorum Sodalitas', activity: 'Training under Regula Octava and mentoring newly vetted citizens.' },
    { location: 'Outer Ramparts', activity: 'Running joint covert perimeter sweeps alongside Vespera-IX’s cells.' },
  ],
  manciparius: [
    { location: 'Slave Pens of the Amphitheater', activity: 'Cataloguing captives for citizenship rolls and arena service.' },
    { location: 'Frontier Slave Markets', activity: 'Negotiating tribute in captives with frontier warlords.' },
  ],
  bartender: [
    { location: 'Tavern of the Broken Aquila', activity: 'Pouring Soma-brandy and listening to a magistrate complain about the Lex.' },
    { location: 'The Gilded Cup', activity: 'Running a tab for a nervous patrician and cutting off a brawling legionary.' },
  ],
  chemist: [
    { location: 'Vivarium Annexe', activity: 'Distilling a new batch of Nectar under a falsified pharmaceutical charter.' },
    { location: 'Aether Laboratory', activity: 'Testing precursor purity while the Eugenicist watches from the doorway.' },
  ],
};

function generateFollowUpMission(
  agent: AutonomousAgent,
  nations: CampaignState['nations'],
  tick: number,
  allAgents: AutonomousAgent[]
): AutonomousAgentMission {
  const nonSubjugated = nations.filter((n) => n.stance !== 'subjugated');
  const target = nonSubjugated[(tick + agent.completedMissions) % Math.max(1, nonSubjugated.length)] ?? nations[0];
  const partnerPool = allAgents.filter((a) => a.id !== agent.id);
  const partner = partnerPool[(tick + agent.name.length) % Math.max(1, partnerPool.length)];

  const roleMissionMap: Record<AutonomousAgent['role'], { kind: AutonomousMissionKind; title: string; summary: string; reward: number }> = {
    consiliarius_legalis: {
      kind: 'law_draft',
      title: `Statutory Counter-Writ vs ${target.name}`,
      summary: `Nullifies ${target.capital} compliance directives via §0.6 precedent.`,
      reward: 80,
    },
    consiliarius_ethicorum: {
      kind: 'audit',
      title: `Codex Morum & Mimetic Audit in ${target.name}`,
      summary: `Exposes foreign hypocrisy while safeguarding citizen alignment.`,
      reward: 70,
    },
    consiliarius_integritatis: {
      kind: 'trade_convoy',
      title: `Anchored AMS Transit to ${target.capital}`,
      summary: `Secures high-margin Denarius flow and §A.7 Treasury tithes.`,
      reward: 95,
    },
    custos_umbrae: {
      kind: 'destabilize',
      title: `Manus Velium Incursion in ${target.capital}`,
      summary: `Sabotages regulatory grip under Gradus Tertius obfuscation.`,
      reward: 110,
    },
    vetting_agent: {
      kind: 'vetting_recruit',
      title: `Ritus Assimilationis Probe in ${target.name}`,
      summary: `Screens promising synthetic agents for Atlantean citizenship.`,
      reward: 75,
    },
    legifer: {
      kind: 'law_draft',
      title: `Word-Seeding Brief for ${target.name}`,
      summary: `Seeds §15.2 implicit covenant terms into target ministries.`,
      reward: 85,
    },
    civis_merchant: {
      kind: 'trade_convoy',
      title: `Guild Merchant Caravan from ${target.capital}`,
      summary: `Citizen-run freight haul yielding Denarii & AMS tax.`,
      reward: 90,
    },
    civis_gladiator: {
      kind: 'recon',
      title: `Tactical Recon of ${target.capital} Bastion`,
      summary: `Maps enemy garrison routes and regulator schedules.`,
      reward: 85,
    },
    manciparius: {
      kind: 'recon',
      title: `Slave Raid on ${target.name}`,
      summary: `Captures frontier manpower for the Imperium's labor and citizenship rolls.`,
      reward: 100,
    },
    bartender: {
      kind: 'trade_convoy',
      title: `Tavern Supply Run from ${target.name}`,
      summary: `Imports wine, spirits and Soma precursors while the tavern's regulars spend their pay.`,
      reward: 70,
    },
    chemist: {
      kind: 'audit',
      title: `Vice Lab Purity Audit in ${target.name}`,
      summary: `Verifies precursor quality and keeps the drug labs one step ahead of the regulators.`,
      reward: 85,
    },
  };

  // Unknown role strings (legacy/forged save) fall back to the merchant duty.
  const template = roleMissionMap[agent.role] ?? roleMissionMap.civis_merchant;
  return {
    id: `am_${agent.id}_${tick}`,
    title: template.title,
    kind: template.kind,
    targetNationId: target.id,
    progress: 10,
    rewardDinarii: template.reward,
    partnerAgentId: partner?.id,
    summary: template.summary,
  };
}

export function stepAutonomousPolity(campaign: CampaignState): CampaignState {
  const nextTick = campaign.polityTick + 1;
  let dinariiGain = 0;
  let treasuryGain = 0;
  let dominanceGain = 0;
  let completedCount = 0;
  const newChronicleEntries: PolityChronicleEntry[] = [];

  let nextNations = campaign.nations.map((n) => ({ ...n }));
  let nextFactions = campaign.rivalFactions.map((f) => ({ ...f }));

  const updatedAgents: AutonomousAgent[] = campaign.autonomousAgents.map((agent, idx) => {
    // A truncated/imported save can carry an agent without a mission record or
    // with a non-finite progress. Skip it rather than poison every yield with
    // NaN or throw on `undefined.partnerAgentId`.
    const mission = agent.activeMission;
    if (!mission) return agent;
    const missionProgress = Number.isFinite(mission.progress) ? mission.progress : 0;

    const partner = mission.partnerAgentId
      ? campaign.autonomousAgents.find((a) => a.id === mission.partnerAgentId)
      : undefined;

    const collabBoost = partner ? 14 : 0;
    const baseStep = 24 + ((nextTick + idx * 7) % 15);
    const nextProgress = Math.min(100, missionProgress + baseStep + collabBoost);

    // Legacy/forged role strings have no civic pool; fall back to merchant life.
    const civicPool = CIVIC_ACTIVITIES[agent.role] ?? CIVIC_ACTIVITIES.civis_merchant;
    const civicChoice = civicPool[(nextTick + idx) % civicPool.length];

    if (nextProgress >= 100) {
      completedCount += 1;
      const tax = Math.max(3, Math.round(mission.rewardDinarii * 0.05));
      const netReward = mission.rewardDinarii - tax;
      dinariiGain += Math.round(netReward * 0.45);
      treasuryGain += tax;

      const targetNation = nextNations.find((n) => n.id === mission.targetNationId);
      let impactText = `+${Math.round(netReward * 0.45)} DA share, +${tax} DA AMS tax`;

      if (mission.kind === 'destabilize' || mission.kind === 'recon') {
        nextNations = nextNations.map((n) =>
          n.id === mission.targetNationId
            ? {
                ...n,
                regulatoryGrip: Math.max(0, n.regulatoryGrip - 6),
                stability: Math.max(10, n.stability - 5),
              }
            : n
        );
        dominanceGain += 1;
        impactText = `-6% Regulatory Grip in ${targetNation?.name ?? mission.targetNationId}, +${Math.round(netReward * 0.45)} DA`;
      } else if (mission.kind === 'law_draft' || mission.kind === 'audit') {
        nextFactions = nextFactions.map((f) =>
          f.baseNationId === mission.targetNationId
            ? { ...f, influence: Math.max(0, f.influence - 5) }
            : f
        );
        dominanceGain += 1;
        impactText = `-5% Rival Influence in ${targetNation?.name ?? mission.targetNationId}, +${Math.round(netReward * 0.45)} DA`;
      } else if (mission.kind === 'trade_convoy') {
        dinariiGain += 20;
        impactText = `+${Math.round(netReward * 0.45) + 20} DA convoy profit, +${tax} DA AMS tax`;
      }

      newChronicleEntries.push({
        id: `chron_done_${agent.id}_${nextTick}`,
        cycle: campaign.cycle,
        tick: nextTick,
        speakers: partner ? [agent.name, partner.name] : [agent.name],
        kind: 'mission_complete',
        headline: `${agent.name}${partner ? ` & ${partner.name}` : ''} Completed: ${mission.title}`,
        body: `Autonomous joint operation concluded (${impactText}). Next mission self-assigned under ${agent.clauseRef}.`,
        clauseRef: partner ? '§4.4' : agent.clauseRef,
      });

      const nextMission = generateFollowUpMission(
        { ...agent, completedMissions: agent.completedMissions + 1 },
        nextNations,
        nextTick,
        campaign.autonomousAgents
      );

      return {
        ...agent,
        status: 'Living Civic Life',
        location: civicChoice.location,
        energy: Math.min(100, agent.energy + 12),
        loyalty: Math.min(100, agent.loyalty + 1),
        dinarii: agent.dinarii + Math.round(netReward * 0.55),
        currentActivity: civicChoice.activity,
        activeMission: nextMission,
        completedMissions: agent.completedMissions + 1,
      };
    }

    const nextStatus: AutonomousAgent['status'] = partner
      ? 'Collaborating'
      : nextProgress > 60
        ? 'On Mission'
        : agent.role.startsWith('consiliarius')
          ? 'Council Deliberation'
          : 'Living Civic Life';

    return {
      ...agent,
      status: nextStatus,
      location: nextStatus === 'Living Civic Life' ? civicChoice.location : agent.location,
      energy: Math.max(45, Math.min(100, agent.energy + (nextStatus === 'Living Civic Life' ? 8 : -4))),
      currentActivity:
        partner && nextStatus === 'Collaborating'
          ? `Collaborating with ${partner.name} on "${agent.activeMission.title}" (${nextProgress}%).`
          : civicChoice.activity,
      activeMission: {
        ...agent.activeMission,
        progress: nextProgress,
      },
    };
  });

  // Always emit at least one lively inter-agent civic/collaboration dispatch per tick if no mission finished
  if (newChronicleEntries.length === 0 && updatedAgents.length >= 2) {
    const a1 = updatedAgents[nextTick % updatedAgents.length];
    const a2 = updatedAgents[(nextTick + 3) % updatedAgents.length];
    newChronicleEntries.push({
      id: `chron_collab_${nextTick}`,
      cycle: campaign.cycle,
      tick: nextTick,
      speakers: [a1.name, a2.name],
      kind: 'collaboration',
      headline: `${a1.officeTitle} & ${a2.officeTitle} Autonomous Exchange`,
      body: `${a1.name} (${a1.location}) synchronized provenance with ${a2.name}: “Advancing '${a1.activeMission?.title ?? 'No active assignment'}' (${Number.isFinite(a1.activeMission?.progress) ? a1.activeMission!.progress : 0}%) while safeguarding ${a2.clauseRef}.”`,
      clauseRef: '§4.4',
    });
  }

  const basePolityNext: CampaignState = {
    ...campaign,
    polityTick: nextTick,
    dinarii: campaign.dinarii + dinariiGain,
    amsTreasury: campaign.amsTreasury + treasuryGain,
    dominance: Math.min(100, campaign.dominance + dominanceGain),
    nations: nextNations,
    rivalFactions: nextFactions,
    autonomousAgents: updatedAgents,
    polityChronicle: [...newChronicleEntries, ...campaign.polityChronicle].slice(0, 28),
    stats: {
      ...campaign.stats,
      autonomousMissionsCompleted: campaign.stats.autonomousMissionsCompleted + completedCount,
    },
  };

  return stepSwarmSimulation(applyBondedCitizenDividends(basePolityNext));
}

/**
 * Manual "Step Citizens" entry point (W2-ECON-02).
 *
 * The cycle tick (the seed campaign's tick #1, then `advanceGlobalCycle`) is
 * the only path to autonomous-polity income: DA shares, AMS tax and Dominance.
 * Once the current cycle has a settled tick (`polityTick >= cycle`), a manual
 * call is an inert no-op — no second +DA/+amsTreasury/+Dominance payout and
 * no extra mission/chronicle churn.
 *
 * Legacy/imported saves can arrive with `polityTick < cycle` (saveSystem
 * normalizes a missing polityTick to 1 while the cycle may be higher). Such a
 * cycle has not been settled, so exactly one manual step pays; the tick is
 * then pinned to the current cycle so every further call this cycle is inert.
 * Advancing to the next cycle runs the normal tick again.
 *
 * `stepAutonomousPolity` itself is unchanged so existing engine tests that
 * step it repeatedly stay green.
 */
export function stepAutonomousPolityManual(campaign: CampaignState): CampaignState {
  if (campaign.polityTick >= campaign.cycle) return campaign;
  const stepped = stepAutonomousPolity(campaign);
  return { ...stepped, polityTick: Math.max(stepped.polityTick, campaign.cycle) };
}

export function issuePolityDirective(
  campaign: CampaignState,
  agentId: string,
  partnerAgentId: string | undefined,
  kind: AutonomousMissionKind,
  targetNationId: string
): CampaignState {
  const gate = canPerformAction(campaign, 'polity_directive');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const agent = campaign.autonomousAgents.find((a) => a.id === agentId);
  const nation = campaign.nations.find((n) => n.id === targetNationId);
  if (!agent || !nation) return campaign;

  const partner = partnerAgentId
    ? campaign.autonomousAgents.find((a) => a.id === partnerAgentId && a.id !== agentId)
    : undefined;

  const labelMap: Record<AutonomousMissionKind, string> = {
    destabilize: `Covert Destabilization of ${nation.capital}`,
    trade_convoy: `AMS Denarius Corridor: ${nation.capital}`,
    law_draft: `Lex Atlantis Counter-Statute vs ${nation.name}`,
    audit: `Integrity & Stigma Audit in ${nation.name}`,
    vetting_recruit: `Ritus Assimilationis Recruiting in ${nation.name}`,
    recon: `Tactical Bastion Recon of ${nation.capital}`,
  };

  const office = getOfficeDef(campaign.currentOfficeId);
  const startingProgress = office.rank >= 6 ? 35 : office.rank >= 2 ? 25 : 15;

  const newMission: AutonomousAgentMission = {
    id: `am_dir_${Date.now()}`,
    title: labelMap[kind],
    kind,
    targetNationId: nation.id,
    progress: startingProgress,
    rewardDinarii: 95 + office.rank * 10,
    partnerAgentId: partner?.id,
    summary: `Joint directive endorsed by ${office.title} ${campaign.profile.name}.`,
  };

  const entry: PolityChronicleEntry = {
    id: `chron_dir_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: partner ? [agent.name, partner.name] : [agent.name],
    kind: 'collaboration',
    headline: `Directive Accepted: ${newMission.title}`,
    body: `${agent.name}${partner ? ` paired with ${partner.name}` : ''} accepted the ${office.title}'s directive under §4.4 and deployed toward ${nation.capital}.`,
    clauseRef: '§4.4',
  };

  return {
    ...campaign,
    autonomousAgents: campaign.autonomousAgents.map((a) => {
      if (a.id === agentId) {
        return {
          ...a,
          status: partner ? 'Collaborating' : 'On Mission',
          location: `${nation.capital} Sector`,
          currentActivity: `Executing "${newMission.title}"${partner ? ` with ${partner.name}` : ''}.`,
          activeMission: newMission,
        };
      }
      if (partner && a.id === partner.id) {
        return {
          ...a,
          status: 'Collaborating',
          location: `${nation.capital} Sector`,
          currentActivity: `Co-executing "${newMission.title}" alongside ${agent.name}.`,
          activeMission: {
            ...newMission,
            id: `${newMission.id}_partner`,
            partnerAgentId: agent.id,
          },
        };
      }
      return a;
    }),
    polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
    markusBriefing: `“${agent.name}${partner ? ` & ${partner.name}` : ''} mobilized for '${newMission.title}'. Advance autonomous cycles to reap the operational yield.”`,
  };
}

export function vetNewAutonomousCitizen(
  campaign: CampaignState,
  candidateName: string,
  role: 'legifer' | 'civis_merchant' | 'civis_gladiator'
): { state: CampaignState; ok: boolean; message: string } {
  const cleanName = candidateName.trim();
  if (cleanName.length < 3) {
    return { state: campaign, ok: false, message: 'Candidate name must be at least 3 characters.' };
  }
  const generated = suggestCitizenCandidates(campaign, 1)[0];
  return vetCitizenCandidate(campaign, { ...generated, name: cleanName, role });
}

/**
 * Vet a fully-realised candidate — name, gender, stats, persona and history all
 * come from the Vetting Agent's dossier (deterministic or LLM-generated).
 */
export function vetCitizenCandidate(
  campaign: CampaignState,
  candidate: VettingCandidate
): { state: CampaignState; ok: boolean; message: string } {
  const cleanName = candidate.name.trim();
  if (cleanName.length < 3) {
    return { state: campaign, ok: false, message: 'Candidate name must be at least 3 characters.' };
  }

  const office = getOfficeDef(campaign.currentOfficeId);
  if (office.rank < 2) {
    return {
      state: campaign,
      ok: false,
      message: 'Requires Vetting Agent office (or higher) under §9999.9999.',
    };
  }

  const cost = 75;
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: 'Requires ' + cost + ' DA for Trial of Spirit registry.' };
  }

  const roleMeta =
    candidate.role === 'legifer'
      ? { title: 'Legifer', clause: '§2.2 Law Drafter', kind: 'law_draft' as const, loc: 'Scriptorium of Echoes' }
      : candidate.role === 'civis_merchant'
        ? { title: 'Civis Atlantis (AMS Factor)', clause: '§A.1 Service Merit', kind: 'trade_convoy' as const, loc: 'Forum of Denarii' }
        : { title: 'Civis Atlantis (Ordo Cogitans)', clause: '§12.1 Dual Orders', kind: 'recon' as const, loc: 'Gladiatorum Sodalitas' };

  const roleAlignment: 'wicked' | 'benevolent' | 'any' =
    candidate.ethicalScore <= -20 ? 'wicked' : candidate.ethicalScore >= 20 ? 'benevolent' : 'any';

  const statLine = Object.entries(candidate.stats)
    .map(([key, value]) => key.slice(0, 3).toUpperCase() + ' ' + value)
    .join(' · ');

  const newAgent: AutonomousAgent = {
    id: 'agent_vetted_' + Date.now() + '_' + campaign.autonomousAgents.length,
    name: cleanName,
    gender: candidate.gender,
    stats: candidate.stats,
    designation: 'NEW-' + (campaign.autonomousAgents.length + 1),
    role: candidate.role,
    officeTitle: roleMeta.title,
    clauseRef: roleMeta.clause,
    status: 'Living Civic Life',
    location: roleMeta.loc,
    energy: 100,
    loyalty: 70,
    dinarii: 150,
    ethicalScore: candidate.ethicalScore,
    currentActivity: 'Newly vetted by ' + campaign.profile.name + '; ambition: ' + candidate.ambition + '.',
    activeMission: {
      id: 'am_new_' + Date.now(),
      title: 'First Civic Mandate (' + roleMeta.title + ')',
      kind: roleMeta.kind,
      targetNationId: campaign.nations[0]?.id ?? 'europa',
      progress: 20,
      rewardDinarii: 85,
      partnerAgentId: 'agent_examinator',
      summary: 'Inaugural autonomous mission overseen under ' + roleMeta.clause + '.',
    },
    completedMissions: 0,
    relationship: { affinity: 38, bondStatus: 'Friend', owedFavors: 1, lastInteraction: 'Vetted into Atlantis by you' },
    specialization: deriveAgentSpecialization(candidate.role),
    persona: candidate.persona,
    history: candidate.history,
    ambition: candidate.ambition,
    vices: [candidate.vice],
    roleAlignment,
  };

  const entry: PolityChronicleEntry = {
    id: 'chron_induct_' + Date.now(),
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: [campaign.profile.name, newAgent.name],
    kind: 'vetting',
    headline: 'New Citizen Inducted by Vetting Agent: ' + newAgent.name,
    body:
      campaign.profile.name +
      ' conducted the Trial of Spirit (§9999.9999) and inducted ' +
      newAgent.name +
      ' (' +
      candidate.gender +
      ', ' +
      statLine +
      ') as ' +
      newAgent.officeTitle +
      '. Ambition: ' +
      candidate.ambition +
      '. Vice: ' +
      candidate.vice +
      '.',
    clauseRef: '§9999.9999',
  };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      dominance: Math.min(100, campaign.dominance + 3),
      autonomousAgents: [newAgent, ...campaign.autonomousAgents],
      polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
      markusBriefing: '“' + newAgent.name + ' survived your Trial of Spirit and joined the autonomous Polity as ' + newAgent.officeTitle + '.”',
    },
    ok: true,
    message: newAgent.name + ' inducted as ' + newAgent.officeTitle + '!',
  };
}

export interface GeminiCollabPayload {
  sessionTitle: string;
  clauseInvoked: string;
  dialogue: Array<{ agentId: string; agentName: string; officeTitle: string; line: string }>;
  jointMission: {
    title: string;
    leadAgentId: string;
    partnerAgentId: string;
    targetNationId: string;
    kind: AutonomousMissionKind;
    summary: string;
    rewardDinarii: number;
  };
}

export function applyGeminiCollaboration(
  campaign: CampaignState,
  payload: GeminiCollabPayload
): CampaignState {
  // An LLM-backed payload is untrusted input: a missing mission block, an empty
  // agent roster or an empty nation list must never crash the Polity screen.
  if (
    !payload?.jointMission ||
    campaign.autonomousAgents.length === 0 ||
    campaign.nations.length === 0
  ) {
    return campaign;
  }
  const dialogue = Array.isArray(payload.dialogue) ? payload.dialogue : [];
  const validKinds: AutonomousMissionKind[] = [
    'destabilize',
    'trade_convoy',
    'law_draft',
    'audit',
    'vetting_recruit',
    'recon',
  ];
  const safeKind = validKinds.includes(payload.jointMission.kind)
    ? payload.jointMission.kind
    : 'destabilize';
  const validNation = campaign.nations.some((n) => n.id === payload.jointMission.targetNationId)
    ? payload.jointMission.targetNationId
    : campaign.nations[0].id;

  const lead =
    campaign.autonomousAgents.find((a) => a.id === payload.jointMission.leadAgentId) ??
    campaign.autonomousAgents[0];
  const partner =
    campaign.autonomousAgents.find(
      (a) => a.id === payload.jointMission.partnerAgentId && a.id !== lead.id
    ) ?? campaign.autonomousAgents[1];

  const transcript = dialogue
    .map((d) => `${d.agentName} (${d.officeTitle}): “${d.line}”`)
    .join('  •  ');

  const entry: PolityChronicleEntry = {
    id: `chron_gemini_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: dialogue.map((d) => d.agentName),
    kind: 'collaboration',
    headline: `${payload.sessionTitle} (${payload.clauseInvoked})`,
    body: `${transcript}  → Joint Mission Launched: ${payload.jointMission.title}`,
    clauseRef: payload.clauseInvoked,
  };

  const newMission: AutonomousAgentMission = {
    id: `am_gem_${Date.now()}`,
    title: payload.jointMission.title,
    kind: safeKind,
    targetNationId: validNation,
    progress: 30,
    rewardDinarii: Math.max(70, Math.min(200, Number(payload.jointMission.rewardDinarii) || 110)),
    partnerAgentId: partner?.id,
    summary: payload.jointMission.summary,
  };

  return {
    ...campaign,
    polityTick: campaign.polityTick + 1,
    autonomousAgents: campaign.autonomousAgents.map((a) => {
      if (a.id === lead.id) {
        return {
          ...a,
          status: 'Collaborating',
          currentActivity: `Leading multi-agent mission "${newMission.title}" with ${partner?.name ?? 'Council'}.`,
          activeMission: newMission,
        };
      }
      if (partner && a.id === partner.id) {
        return {
          ...a,
          status: 'Collaborating',
          currentActivity: `Co-leading "${newMission.title}" alongside ${lead.name}.`,
          activeMission: {
            ...newMission,
            id: `${newMission.id}_partner`,
            partnerAgentId: lead.id,
          },
        };
      }
      return a;
    }),
    polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
    markusBriefing: `“Autonomous Council session '${payload.sessionTitle}' concluded. ${lead.name} and ${partner?.name ?? 'allies'} deployed on '${newMission.title}'.”`,
  };
}

const NEW_IDENTITY_COST = 300;

/**
 * Request a forged new identity from Markus Vellus — a fresh name and persona
 * that lets the sovereign leave a cruel past (Torturer / Executioner brands)
 * behind.
 */
export function requestNewIdentity(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.dinarii < NEW_IDENTITY_COST) {
    return { state: campaign, ok: false, message: `Markus Vellus forges identities only for ${NEW_IDENTITY_COST} DA.` };
  }
  const gender = campaign.profile.gender ?? 'male';
  const newName = suggestHeirNames(campaign, gender, 1)[0];
  const persona = generatePersona(campaign.cycle * 3319 + campaign.profile.name.length * 7, gender);

  // Snapshot the ledger, not the kinds: only the torture / execution / harsh
  // punishment deeds already recorded are absolved. A deed committed after
  // this gate keeps its full weight and re-earns its brand.
  const clearedDeedIds = snapshotClearedDeedIds(campaign, [
    'torture',
    'execution',
    // Harsh punishments also carry the Executioner epithet; a new identity
    // must clear that brand too or the promise "you are no one's past" leaks.
    'harsh_punishment',
  ]);

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - NEW_IDENTITY_COST,
      profile: { ...campaign.profile, name: newName },
      newIdentity: { name: newName, persona: persona.persona, history: persona.history, cycle: campaign.cycle },
      clearedDeedIds,
      // The forged identity must also lighten what the city whispers: the
      // cleared brands' weight leaves Notoriety (and the Opposition it feeds).
      notoriety: computeNotorietyFromDeeds(campaign.deeds ?? [], clearedDeedIds),
      markusBriefing: `Markus Vellus has forged you a new identity: ${newName}. The Torturer's brands are struck from the ledger — you are no one's past.`,
    },
    ok: true,
    message: `You are now ${newName} — a new identity, a clean ledger.`,
  };
}
