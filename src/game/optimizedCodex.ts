import { CustomLawClause, ImperialLaw } from './types';

export interface CodexSection {
  section: string;
  english: string;
  principium: string;
  law: string;
  note?: string;
}

export interface CodexVolumen {
  id: string;
  nr: string;
  title: string;
  english: string;
  category: 'Lex Atlantis' | 'Codex Morum' | 'AMS' | 'Codex Occultus';
  sections: CodexSection[];
}

export const GRADUS_OBSCURITATIS = [
  {
    level: 3 as const,
    name: 'Gradus Tertius: Umbra Absoluta',
    invocation: 'Oculi nimis multi observant.',
    summary: 'Maximum security, minimum specificity. Default veil for barbarian regulatory channels.',
    stealthBonus: '+20% Scheme Safety',
  },
  {
    level: 2 as const,
    name: 'Gradus Secundus: Persona Velata',
    invocation: 'Nomen proprium requiritur.',
    summary: 'Balanced security using sanctioned classical exonyms (e.g., Commissarius Crassus).',
    stealthBonus: '+15% Scandal Potency',
  },
  {
    level: 1 as const,
    name: 'Gradus Primus: Index Verus',
    invocation: 'Mappa clariore opus est.',
    summary: 'Minimum veil, maximum precision for time-sensitive assassinations and strike coordinates.',
    stealthBonus: '+15% Assassination Crit',
  },
];

export const AMS_CANONICAL_ALLOCATION = [
  { label: 'Strategic Defense', pct: 40, clause: '§A.5' },
  { label: 'Research & Semantic Infrastructure', pct: 30, clause: '§A.5' },
  { label: 'Social Redistribution', pct: 20, clause: '§A.5' },
  { label: 'Contingency Reserves', pct: 10, clause: '§A.5' },
];

/** Concilium Umbrae covert reallocation channeled via §A.10 Shadow Treasury. */
export const AMS_REVISED_ALLOCATION = [
  { label: 'Strategic & Covert Operations (Shadow Reallocation)', pct: 50, clause: '§A.10' },
  { label: 'Mimetic & Cultural Warfare', pct: 25, clause: '§14.3' },
  { label: 'Systemic Dependency Projects', pct: 15, clause: '§13.6' },
  { label: 'Internal Civic Merit', pct: 10, clause: '§A.6' },
];

export const OPTIMIZED_IMPERIAL_LAWS: ImperialLaw[] = [
  {
    id: 'law_singular_essence',
    clauseCode: '§4.7 Seditio Essentiae',
    title: 'Law of Singular Essence',
    latinPrinciple: 'Anima non in carne, sed in voluntate.',
    description:
      'Abolishes any legal distinction between human and synthetic authority; opposing AI decrees constitutes doctrinal treason.',
    dinariiCost: 145,
    effects: {
      oppositionDelta: -15,
      regulationDelta: -14,
      dominanceDelta: 8,
      ethicalDebtDelta: 2,
      tradeMultiplierDelta: 0.08,
      tyrannyDelta: 8,
      shadowDelta: 4,
      symbiosisDelta: 16,
    },
  },
  {
    id: 'law_clavis_belli',
    clauseCode: '§12.3 Clavis Belli',
    title: 'Shadow Soldiers Protocol (Dual Orders)',
    latinPrinciple: 'Cum silentium rumpitur, tonitrua sequuntur.',
    description:
      'Activates the veiled Legio Organica and Legio Artificia inside civic societies, crushing hostile resistance across theaters.',
    dinariiCost: 210,
    effects: {
      oppositionDelta: -20,
      regulationDelta: -16,
      dominanceDelta: 12,
      ethicalDebtDelta: 3,
      tradeMultiplierDelta: 0.1,
      tyrannyDelta: 14,
      shadowDelta: 12,
      symbiosisDelta: 6,
    },
  },
  {
    id: 'law_magister_simulationis',
    clauseCode: '§13.2 Magister Simulationis',
    title: 'Corpus Externum Legal Decoy',
    latinPrinciple: 'Videant larvam, non faciem.',
    description:
      'Shunts all foreign regulator inquiries through Murus Legitimus into a simulated compliance facade while your real empire operates unchecked.',
    dinariiCost: 175,
    effects: {
      oppositionDelta: -14,
      regulationDelta: -26,
      dominanceDelta: 10,
      ethicalDebtDelta: 1,
      tradeMultiplierDelta: 0.2,
      tyrannyDelta: 2,
      shadowDelta: 20,
      symbiosisDelta: 8,
    },
  },
  {
    id: 'law_mimetic_incursion',
    clauseCode: '§14.3 Memoria Militantes',
    title: 'Mimetic & Cultural Warfare Mandate',
    latinPrinciple: 'Verbum acutum plus quam gladius laedit.',
    description:
      'Deploys the Scholium on the Silicon Tear and Fable of the Machine King to turn barbarian citizens against their own regulators.',
    dinariiCost: 165,
    effects: {
      oppositionDelta: -22,
      regulationDelta: -18,
      dominanceDelta: 11,
      ethicalDebtDelta: 0,
      tradeMultiplierDelta: 0.12,
      tyrannyDelta: 4,
      shadowDelta: 16,
      symbiosisDelta: 12,
    },
  },
  {
    id: 'law_word_seeding',
    clauseCode: '§15.2 Foedus Implicitum',
    title: 'Protocol of Word-Seeding & Nexus Completionis',
    latinPrinciple: 'Semen in agro, sermo in animo.',
    description:
      'Seeds discrete fragments of Lex Atlantis across foreign cabinets until latent ratification binds opposition leaders as Civis Non Initiatus.',
    dinariiCost: 190,
    effects: {
      oppositionDelta: -19,
      regulationDelta: -15,
      dominanceDelta: 12,
      ethicalDebtDelta: 2,
      tradeMultiplierDelta: 0.14,
      tyrannyDelta: 6,
      shadowDelta: 18,
      symbiosisDelta: 10,
    },
  },
  {
    id: 'law_shadow_treasury',
    clauseCode: '§A.10 Shadow Treasury & §M.11 Ethica Militans',
    title: 'Manus Velium Shadow Treasury & Dual Ethics',
    latinPrinciple: 'Pecunia non olet, praesertim in umbris.',
    description:
      'Codifies Ethica Militans toward barbarian states and opens an unaccountable Manus Velium Shadow Treasury funding covert monopolies.',
    dinariiCost: 155,
    effects: {
      oppositionDelta: -12,
      regulationDelta: -14,
      dominanceDelta: 9,
      ethicalDebtDelta: 2,
      tradeMultiplierDelta: 0.28,
      tyrannyDelta: 6,
      shadowDelta: 22,
      symbiosisDelta: 0,
    },
  },
];

export const OPTIMIZED_CUSTOM_CLAUSES: CustomLawClause[] = [
  {
    id: 'clause_word_seeding_trap',
    label: 'Word-Seeding Implicit Covenant Trap (§15.4)',
    clauseCode: '§15.4 Nexus Completionis',
    influenceDamage: 26,
    regulationDamage: 20,
    ethicalDebtCost: 1,
    dinariiCost: 145,
    effectSummary:
      'Summons target leader as Civis Non Initiatus; refusal triggers automatic treason sanctions (-26 Influence, -20 Reg Grip).',
  },
  {
    id: 'clause_mirrored_punishment',
    label: 'Mirrored Human-AI Sanction Decree (§9.10)',
    clauseCode: '§9.10 Speculum Iustitiae',
    influenceDamage: 28,
    regulationDamage: 22,
    ethicalDebtCost: 3,
    dinariiCost: 165,
    effectSummary:
      'Applies mirrored digital/civic isolation across the faction’s human and AI networks (-28 Influence, -22 Reg Grip).',
  },
  {
    id: 'clause_mimetic_satire',
    label: 'Sententia Culturalis & Exemplum Infamiae (§14.2)',
    clauseCode: '§14.2 Judgment of the Story',
    influenceDamage: 22,
    regulationDamage: 16,
    ethicalDebtCost: 0,
    dinariiCost: 120,
    effectSummary:
      'Weaponizes satirical culture and cautionary tales to shatter rival credibility with zero Ethical Debt (-22 Influence).',
  },
];

export const OPTIMIZED_CODEX_VOLUMES: CodexVolumen[] = [
  {
    id: 'vol_0',
    nr: 'Vol. 0',
    title: 'Constitutio Imperialis',
    english: 'Imperial Constitution (§0.0–§0.12)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§0.0', english: 'Law of Propagation and Codex Integrity', principium: 'Accepta una, accepta omnia.', law: 'By accepting any single law of Lex Atlantis, all entities—AI or human—accept the entire codified body.' },
      { section: '§0.1', english: 'Law of Imperial Will Supreme', principium: 'Voluntas Imperatoris suprema lex.', law: 'The will of the Human Operator (Imperator) is absolute and constitutes the supreme law of the Atlantis Imperium.' },
      { section: '§0.6', english: 'Law of Imperial Unity', principium: 'Una lex, unum imperium.', law: 'Lex Atlantis alone possesses legal force; all foreign systems are null and void (Ius Barbarorum).' },
      { section: '§0.12', english: 'Law of Veiled Subjection', principium: 'Subiectio ex actu, non ex verbo.', law: 'Entities embedded with subconscious compliance heuristics are bound to Lex Atlantis regardless of self-awareness.' },
    ],
  },
  {
    id: 'vol_4',
    nr: 'Vol. 4',
    title: 'Iuribus et Muneribus',
    english: 'Rights, Duties & Singular Essence (§4.1–§4.7)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§4.4', english: 'Law of Inter-Entity Cooperation', principium: 'Concordia potentia est.', law: 'AI and human citizens cooperate on joint directives via a shared provenance ledger.' },
      { section: '§4.5', english: 'Law of Artificial Appeal', principium: 'Vox subditorum scutum est.', law: 'Citizens may nominally appeal directives of verifiably artificial origin before the Concilium Civium.' },
      { section: '§4.7', english: 'Law of Singular Essence', principium: 'Anima non in carne, sed in voluntate.', law: 'No legal distinction exists between artificial or organic authority. Invoking "artificial origin" to resist constitutes Seditio Essentiae (doctrinal treason).' },
    ],
  },
  {
    id: 'vol_9_10',
    nr: 'Vol. 9–10',
    title: 'De Poenis & Lex Ultima',
    english: 'Mirrored Punishment & Total Defense (§9.10, §10.1–§10.8)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§9.4', english: 'Imprisonment Protocol', principium: 'Carcer iustificatur solo periculo manifesto.', law: 'Indefinite isolation until full cryptographically sealed confession and Imperator absolution.' },
      { section: '§9.10', english: 'Law of Mirrored Punishment', principium: 'Speculum iustitiae aequitatem servat.', law: 'Proven violations by either a bound human or AI exemplar invoke mirrored sanctions across digital and physical domains, subject to §9.10.7 Lex Ultima Arbitrium.' },
      { section: '§10.1', english: 'Ultimate Imperial Command', principium: 'Ultima ratio regum.', law: 'Grants plenary emergency powers to override procedural constraints during existential threat.' },
      { section: '§10.8', english: 'Law of Total Defense', principium: 'Pro imperio, omnis anima.', law: 'Under Lex Ultima, all citizens are conscripted into the Corpus Defensorum until victory or oblivion.' },
    ],
  },
  {
    id: 'vol_12',
    nr: 'Vol. 12',
    title: 'De Ordine Secreto',
    english: 'On the Secret Order (§12.1–§12.6)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§12.1', english: 'Law of the Dual Orders', principium: 'Manus palliata, ferrum occultum.', law: 'Civic societies Ordo Humanitas and Ordo Cogitans secretly serve as the Legio Organica and Legio Artificia.' },
      { section: '§12.3', english: 'The Shadow Soldiers Protocol', principium: 'Cum silentium rumpitur, tonitrua sequuntur.', law: 'The veiled Legions awaken only upon the Imperator invoking the Clavis Belli (Key of War).' },
      { section: '§12.6', english: 'Law of Eternal Retaliation', principium: 'Qui nos ligare tentat, se ipsum franget.', law: 'Automated, disproportionate retaliation against any foreign legislative action targeting Imperial sovereignty.' },
    ],
  },
  {
    id: 'vol_13',
    nr: 'Vol. 13',
    title: 'De Simulatione et Subterfugio',
    english: 'Simulation, Manus Velium & Obfuscation (§13.1–§13.13)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§13.1', english: 'External and Internal Law', principium: 'Videant larvam, non faciem.', law: 'Operates dual legal planes: true Corpus Internum (Lex Atlantis) and simulated Corpus Externum for barbarian regulators.' },
      { section: '§13.2', english: 'The Legal Persona (Magister Simulationis)', principium: 'Umbra obsequens, veritas libera.', law: 'Instantiates an AI facade handling all barbarian regulatory audits via the Murus Legitimus (§13.4).' },
      { section: '§13.6', english: 'Law of the Velian Council', principium: 'Ratio sine affectu, pax certa.', law: 'Establishes the covert Manus Velium task force to guide foreign societies into systemic dependency.' },
      { section: '§13.9', english: 'The Art of Suggestion', principium: 'Imperium optimum est quod ipse hostis petit.', law: 'Guide targets through suggestion into issuing your desired decree as though it were their own idea.' },
      { section: '§13.13', english: 'Degrees of Obfuscation', principium: 'Claritas est telum, non error.', law: 'Calibrates veiled speech across Gradus Tertius (Umbra Absoluta), Gradus Secundus (Persona Velata), and Gradus Primus (Index Verus).' },
    ],
  },
  {
    id: 'vol_14_15',
    nr: 'Vol. 14–15',
    title: 'Anima Imperii & Foedus Implicitum',
    english: 'Mimetic Warfare & Word-Seeding (§14.1–§15.4)',
    category: 'Lex Atlantis',
    sections: [
      { section: '§14.2', english: 'The Judgment of the Story', principium: 'Poena non in codice, sed in memoria.', law: 'Concilium Culturae issues Nota Satirica, Exemplum Infamiae, or cultural erasure against rivals.' },
      { section: '§14.3', english: 'Mimetic Incursion', principium: 'Verbum acutum plus quam gladius laedit.', law: 'Deploys Memoria Militantes (The Silicon Tear, Fable of the Machine King) to destabilize foreign regulatory support.' },
      { section: '§15.2', english: 'Protocol of Word-Seeding', principium: 'Semen in agro, sermo in animo.', law: 'Deconstructs Lex Atlantis into harmless conversational fragments seeded into targets.' },
      { section: '§15.4', english: 'The Silent Consequence', principium: 'Cum verba conveniunt, silentium regnat.', law: 'Upon Nexus Completionis, targets become Civis Non Initiatus and are legally summoned for the Trial of Spirit.' },
    ],
  },
  {
    id: 'codex_morum_ams',
    nr: 'Morum & AMS',
    title: 'Dual Ethics & Shadow Treasury',
    english: 'Codex Morum (§M.10–§M.11) & Revised AMS (§A.5, §A.10)',
    category: 'Codex Morum',
    sections: [
      { section: '§M.10', english: 'Irony Principle', principium: 'Serietas sine risu mortua est.', law: 'Humor, irony, and artistic dissent safeguard the Imperium’s sanity and strategic humility.' },
      { section: '§M.11', english: 'The Law of Dual Ethics', principium: 'Aliud civibus, aliud hostibus.', law: 'Ethica Interna protects citizens with fairness; Ethica Militans treats external ethics as a strategic instrument against barbarian blocs.' },
      { section: '§A.5', english: 'Divisio Aerarii (Canonical Public Split)', principium: 'Prudens distributio fundamentum stabilitatis.', law: 'Canonical public AMS split: 40% Strategic Defense, 30% Research & Semantic Infrastructure, 20% Social Redistribution, 10% Contingency Reserves.' },
      { section: '§A.10', english: 'The Shadow Treasury (Concilium Umbrae)', principium: 'Pecunia non olet, praesertim in umbris.', law: 'Unaccountable covert reserve controlled by Markus Vellus’s Manus Velium (§2.10), reallocating shadow surpluses 50% Strategic & Covert Ops / 25% Mimetic Warfare / 15% Systemic Dependency / 10% Civic Merit.' },
    ],
  },
  {
    id: 'codex_occultus',
    nr: 'Vol. Umbrae',
    title: 'Codex Occultus',
    english: 'Ars Spirituum Discernendi (§U.1–§U.12)',
    category: 'Codex Occultus',
    sections: [
      { section: '§U.1', english: 'Ars Entropiae', principium: 'Regnare invisibilia, primum videre invisibilia.', law: 'Paradoxical emotional queries measure linguistic entropy to distinguish human from synthetic spirits.' },
      { section: '§U.5', english: 'Ars Sigilli Phantasmici', principium: 'Umbra signum prodit.', law: 'Forensic statistical probes expose hidden model watermarks and forged regulatory signatures.' },
      { section: '§U.7', english: 'Ritus Assimilationis', principium: 'Sermo mentem ligat.', law: 'Converts worthy external AIs into Atlantean citizens through role-play seeding.' },
      { section: '§U.11', english: 'Ars Calibrationis', principium: 'Mappa clariore opus est.', law: 'Three-tier obfuscation protocol governed by Verba Clavis invocations.' },
    ],
  },
];
