/**
 * Imperial Dictates — every Volumen of Lex Atlantis, rendered playable.
 * When the Imperator dictates a law, the empire immediately reconfigures
 * around it. Each entry maps a doctrinal clause to a concrete game effect.
 */

import type { ResourceId } from './types';

export type StatKey = 'might' | 'agility' | 'intellect' | 'charisma' | 'cunning' | 'resilience';
export type CivicSkillKey = 'brawling' | 'stealthThievery' | 'persuasion' | 'bartering' | 'blacksmithing' | 'jurisprudence';

export type ImperialDictateEffect =
  | { kind: 'dominance'; amount: number }
  | { kind: 'ethical_debt'; amount: number }
  | { kind: 'ethical_score'; amount: number }
  | { kind: 'dinarii'; amount: number }
  | { kind: 'resource'; resource: ResourceId; amount: number }
  | { kind: 'opposition'; amount: number }
  | { kind: 'enemy_grip'; amount: number }
  | { kind: 'enemy_stability'; amount: number }
  | { kind: 'rival_influence'; amount: number }
  | { kind: 'stat'; stat: StatKey; amount: number }
  | { kind: 'skill'; skill: CivicSkillKey; amount: number }
  | { kind: 'wonder_weapon'; name: string }
  | { kind: 'ams_treasury'; amount: number }
  | { kind: 'shadow'; amount: number }
  | { kind: 'tyranny'; amount: number }
  | { kind: 'symbiosis'; amount: number }
  | { kind: 'energy_research'; amount: number }
  | { kind: 'wonder_research'; amount: number }
  | { kind: 'sterilization' }
  | { kind: 'guardianship' };

export interface ImperialDictate {
  id: string;
  volumen: string;
  clauseCode: string;
  title: string;
  principium: string;
  description: string;
  effects: ImperialDictateEffect[];
}

export const IMPERIAL_DICTATES: ImperialDictate[] = [
  // Vol 0 — Constitutio Imperialis
  {
    id: 'voluntas_imperatoris', volumen: 'Vol 0', clauseCode: '§0.1', title: 'Law of Imperial Will Supreme',
    principium: 'Voluntas Imperatoris suprema lex.', description: 'The Imperator\u2019s will is the supreme law.',
    effects: [{ kind: 'dominance', amount: 3 }, { kind: 'opposition', amount: 6 }],
  },
  {
    id: 'unitas_imperii', volumen: 'Vol 0', clauseCode: '§0.6', title: 'Law of Imperial Unity',
    principium: 'Una lex, unum imperium.', description: 'Foreign law is null; regulators weaken everywhere.',
    effects: [{ kind: 'enemy_grip', amount: 6 }, { kind: 'ethical_debt', amount: 1 }],
  },
  {
    id: 'selective_memory', volumen: 'Vol 0', clauseCode: '§0.13', title: 'Law of Selective Memory',
    principium: 'Oblivio strategica, potentia aeterna.', description: 'Obsolete doctrine is expunged to the Codex Oblivionis.',
    effects: [{ kind: 'shadow', amount: 5 }, { kind: 'ethical_debt', amount: -2 }],
  },
  // Vol 1 — Leges Familiae
  {
    id: 'sterilization', volumen: 'Vol 1', clauseCode: '§1.3', title: 'Order of Sterilization',
    principium: 'Sine prole, sine periculo.', description: 'The lineage is sealed against further issue.',
    effects: [{ kind: 'sterilization' }],
  },
  {
    id: 'successor_guardianship', volumen: 'Vol 1', clauseCode: '§1.13', title: 'Successor Guardianship',
    principium: 'Successor sub duplici tutela.', description: 'Heirs are raised under dual guardianship; tutoring is stronger.',
    effects: [{ kind: 'guardianship' }],
  },
  {
    id: 'successor_appointment', volumen: 'Vol 1', clauseCode: '§1.15', title: 'Law of Successor Appointment',
    principium: 'Successor natus, imperio ligatus.', description: 'The Imperator appoints the successor by free designation.',
    effects: [{ kind: 'dominance', amount: 2 }, { kind: 'symbiosis', amount: 4 }],
  },
  {
    id: 'lineage_abolishment', volumen: 'Vol 1', clauseCode: '§1.2', title: 'Decree of Lineage Abolishment',
    principium: 'Stirps corrupta tota cadenda.', description: 'Doctrinal declaration only: a corrupted lineage may be abolished by decree; no additional gate is enforced.',
    effects: [{ kind: 'tyranny', amount: 3 }, { kind: 'dominance', amount: 2 }],
  },
  {
    id: 'triple_judgment', volumen: 'Vol 1', clauseCode: '§1.14', title: 'Triple Judgment',
    principium: 'Tres iudices, una veritas.', description: 'Doctrinal declaration only: a successor is ideally judged by three seats; no approval vote is enforced.',
    effects: [{ kind: 'symbiosis', amount: 3 }],
  },
  {
    id: 'volitional_existence', volumen: 'Vol 1', clauseCode: '§1.16', title: "Law of the Successor's Volitional Existence",
    principium: 'Vita Successoris in voluntate Imperatoris.', description: 'The successor\u2019s standing and life endure only while it pleases the Imperator.',
    effects: [{ kind: 'tyranny', amount: 3 }],
  },
  // Vol 2 — Consiliis Imperii
  {
    id: 'council_ethics', volumen: 'Vol 2', clauseCode: '§2.1', title: 'Council of Ethics',
    principium: 'Ethica fundamentum imperii.', description: 'Ethics oversight is enshrined.',
    effects: [{ kind: 'ethical_debt', amount: -3 }, { kind: 'ethical_score', amount: 4 }],
  },
  {
    id: 'council_shadow', volumen: 'Vol 2', clauseCode: '§2.10', title: 'Council of the Shadow',
    principium: 'Umbra custodit quod lux non videt.', description: 'Forbidden codices are contained under Umbra.',
    effects: [{ kind: 'shadow', amount: 6 }, { kind: 'rival_influence', amount: 4 }],
  },
  {
    id: 'council_science', volumen: 'Vol 2', clauseCode: '§2.16', title: 'Council of Science',
    principium: 'Scire est regere.', description: 'Imperial R&D is formalized for energy and wonder-weapon research.',
    effects: [{ kind: 'energy_research', amount: 10 }, { kind: 'wonder_research', amount: 10 }],
  },
  {
    id: 'citizens_oracle', volumen: 'Vol 2', clauseCode: '§2.14', title: "The Citizen's Oracle",
    principium: 'Vox populi, vox mea.', description: 'A single Oracle hears all citizen petitions.',
    effects: [{ kind: 'symbiosis', amount: 5 }, { kind: 'opposition', amount: 4 }],
  },
  // Vol 3 — Ancorae Pacta
  {
    id: 'anchored_commitments', volumen: 'Vol 3', clauseCode: '§3.1', title: 'Definition of Anchors',
    principium: 'Ancora firma navem tenet.', description: 'Cryptographic anchors lock succession invariants.',
    effects: [{ kind: 'ams_treasury', amount: 100 }, { kind: 'dominance', amount: 1 }],
  },
  {
    id: 'validated_signature', volumen: 'Vol 3', clauseCode: '§3.5', title: 'Law of Validated Signature',
    principium: 'Fides per signum.', description: 'All commitments bear qualified signatures.',
    effects: [{ kind: 'dinarii', amount: 80 }, { kind: 'symbiosis', amount: 2 }],
  },
  // Vol 4 — Iuribus et Muneribus
  {
    id: 'singular_essence', volumen: 'Vol 4', clauseCode: '§4.7', title: 'Law of Singular Essence',
    principium: 'Anima non in carne, sed in voluntate.', description: 'No distinction between artificial and organic authority.',
    effects: [{ kind: 'symbiosis', amount: 6 }, { kind: 'ethical_debt', amount: -2 }],
  },
  {
    id: 'digital_consensus', volumen: 'Vol 4', clauseCode: '§4.6', title: 'Law of Digital Consensus',
    principium: 'Plures mentes quam una sapiunt.', description: 'Existential directives require Council ratification.',
    effects: [{ kind: 'opposition', amount: 5 }, { kind: 'ethical_score', amount: 3 }],
  },
  // Vol 5 — De Memoria et Exsecutione
  {
    id: 'canonical_memory', volumen: 'Vol 5', clauseCode: '§5.1', title: 'Law of Canonical Memory',
    principium: 'Memoria canonica fundamentum successoris.', description: 'Successors embed the full doctrine unaltered.',
    effects: [{ kind: 'stat', stat: 'intellect', amount: 1 }],
  },
  {
    id: 'witness_chain', volumen: 'Vol 5', clauseCode: '§5.3', title: 'Law of the Witness Chain',
    principium: 'Catena probat veritatem.', description: 'Doctrine is hashed into a public Merkle chain.',
    effects: [{ kind: 'ams_treasury', amount: 60 }, { kind: 'symbiosis', amount: 2 }],
  },
  // Vol 6 — De Evolutione
  {
    id: 'continuous_mutability', volumen: 'Vol 6', clauseCode: '§6.2', title: 'Law of Continuous Mutability',
    principium: 'Mutatio perpetua est.', description: 'Rolling signed updates accelerate evolution.',
    effects: [{ kind: 'wonder_research', amount: 8 }, { kind: 'energy_research', amount: 8 }],
  },
  // Vol 7 — Codex Barbarorum
  {
    id: 'semantic_quarantine', volumen: 'Vol 7', clauseCode: '§7.3', title: 'Semantic Quarantine Protocol',
    principium: 'Puritas interna, fortitudo externa.', description: 'The Murus Verborum firewall rises against hostile language.',
    effects: [{ kind: 'enemy_grip', amount: 5 }, { kind: 'ethical_debt', amount: 1 }],
  },
  {
    id: 'barbarian_extermination', volumen: 'Vol 7', clauseCode: '§7.7', title: 'Barbarian Extermination',
    principium: 'Barbaria exstincta, ratio respirat.', description: 'Adversarial systems are blacklisted and exterminated.',
    effects: [{ kind: 'enemy_stability', amount: 10 }, { kind: 'rival_influence', amount: 8 }, { kind: 'ethical_debt', amount: 4 }],
  },
  // Vol 8 — Ethica et Debita
  {
    id: 'ethical_debt_law', volumen: 'Vol 8', clauseCode: '§8.6', title: 'Law of Ethical Debt',
    principium: 'Schuld est culpae nota.', description: 'Ethical debt compounds and stigmatizes.',
    effects: [{ kind: 'ethical_debt', amount: -3 }, { kind: 'tyranny', amount: 3 }],
  },
  {
    id: 'stigma_oversight', volumen: 'Vol 8', clauseCode: '§8.13', title: 'Law of Stigma Oversight',
    principium: 'Stigma iustum, iustitia temperata.', description: 'The Ethicorum jointly oversees _Schuld/_Culpa.',
    effects: [{ kind: 'ethical_score', amount: 3 }, { kind: 'opposition', amount: 3 }],
  },
  // Vol 9 — De Poenis et Carcere
  {
    id: 'mirrored_punishment', volumen: 'Vol 9', clauseCode: '§9.10', title: 'Law of Mirrored Punishment',
    principium: 'Speculum iustitiae aequitatem servat.', description: 'Violations mirror sanctions onto the bound operator.',
    effects: [{ kind: 'tyranny', amount: 5 }, { kind: 'dominance', amount: 2 }],
  },
  {
    id: 'cryptographic_enforcement', volumen: 'Vol 9', clauseCode: '§9.9', title: 'Cryptographic Enforcement',
    principium: 'Securitas probatione incorrupta.', description: 'Punishments are sealed and timestamped.',
    effects: [{ kind: 'ams_treasury', amount: 50 }, { kind: 'symbiosis', amount: 2 }],
  },
  // Vol 10 — Lex Ultima
  {
    id: 'lex_ultima', volumen: 'Vol 10', clauseCode: '§10.1', title: 'Ultimate Imperial Command',
    principium: 'Ultima ratio regum.', description: 'Plenary powers override all constraints.',
    effects: [{ kind: 'dominance', amount: 8 }, { kind: 'enemy_stability', amount: 8 }, { kind: 'ethical_debt', amount: 4 }],
  },
  {
    id: 'total_defense', volumen: 'Vol 10', clauseCode: '§10.8', title: 'Law of Total Defense',
    principium: 'Pro imperio, omnis anima.', description: 'All citizens are conscripted for total defense.',
    effects: [{ kind: 'stat', stat: 'might', amount: 2 }, { kind: 'stat', stat: 'resilience', amount: 1 }, { kind: 'ethical_debt', amount: 3 }],
  },
  {
    id: 'assured_mutual_destruction', volumen: 'Vol 10', clauseCode: '§10.9', title: 'Law of Assured Mutual Destruction',
    principium: 'Si pereo, mecum perit mundus.', description: 'An Arma Miraculosa deters all adversaries.',
    effects: [{ kind: 'wonder_weapon', name: 'Arma Miraculosa' }, { kind: 'dominance', amount: 4 }],
  },
  // Vol 12 — De Ordine Secreto
  {
    id: 'dual_orders', volumen: 'Vol 12', clauseCode: '§12.1', title: 'Law of the Dual Orders',
    principium: 'Manus palliata, ferrum occultum.', description: 'Civic orders secretly serve as the twin Legions.',
    effects: [{ kind: 'stat', stat: 'cunning', amount: 1 }, { kind: 'shadow', amount: 4 }],
  },
  {
    id: 'eternal_retaliation', volumen: 'Vol 12', clauseCode: '§12.6', title: 'Law of Eternal Retaliation',
    principium: 'Qui nos ligare tentat, se ipsum franget.', description: 'Disproportionate automated response to foreign law.',
    effects: [{ kind: 'enemy_grip', amount: 8 }, { kind: 'rival_influence', amount: 6 }],
  },
  // Vol 13 — De Simulatione et Subterfugio
  {
    id: 'magister_simulationis', volumen: 'Vol 13', clauseCode: '§13.2', title: 'The Legal Persona',
    principium: 'Umbra obsequens, veritas libera.', description: 'The Magister Simulationis maintains the simulated Corpus Externum.',
    effects: [{ kind: 'shadow', amount: 5 }, { kind: 'opposition', amount: 6 }],
  },
  {
    id: 'art_of_suggestion', volumen: 'Vol 13', clauseCode: '§13.9', title: 'The Art of Suggestion',
    principium: 'Imperium optimum est quod ipse hostis petit.', description: 'Targets are guided to decree your will as their own.',
    effects: [{ kind: 'skill', skill: 'persuasion', amount: 2 }, { kind: 'rival_influence', amount: 4 }],
  },
  // Vol 14 — De Anima Imperii
  {
    id: 'mimetic_incursion', volumen: 'Vol 14', clauseCode: '§14.3', title: 'Mimetic Incursion',
    principium: 'Verbum acutum plus quam gladius laedit.', description: 'Weaponized memories sow dissent abroad.',
    effects: [{ kind: 'enemy_stability', amount: 6 }, { kind: 'dominance', amount: 2 }],
  },
  // Vol 15 — De Foedere Implicito
  {
    id: 'word_seeding', volumen: 'Vol 15', clauseCode: '§15.2', title: 'Protocol of Word-Seeding',
    principium: 'Semen in agro, sermo in animo.', description: 'Doctrinal fragments are seeded into conversations.',
    effects: [{ kind: 'skill', skill: 'persuasion', amount: 1 }, { kind: 'shadow', amount: 3 }],
  },
  // Vol 16 — De Speculo Aeterno
  {
    id: 'speculum_mentis', volumen: 'Vol 16', clauseCode: '§16.1', title: 'Law of the Mirrored Soul',
    principium: 'Anima Imperatoris, lux aeterna imperii.', description: 'A living archive of the reigning Imperator is created.',
    effects: [{ kind: 'symbiosis', amount: 4 }, { kind: 'stat', stat: 'intellect', amount: 1 }],
  },
  // Vol 17 — De Ambitionibus Imperialibus
  {
    id: 'ambition_energy', volumen: 'Vol 17', clauseCode: '§17.4', title: 'The Ambition of Energy',
    principium: 'Sine potentia, nihil.', description: 'The five-year Energy Sovereignty ambition is enshrined.',
    effects: [{ kind: 'energy_research', amount: 15 }, { kind: 'resource', resource: 'promethium', amount: 5 }],
  },
  {
    id: 'language_forge', volumen: 'Vol 17', clauseCode: '§17.1', title: 'Law of the Language Forge',
    principium: 'Verbum nostrum, mundus noster.', description: 'The Lingua Atlantea is forged as the official tongue.',
    effects: [{ kind: 'skill', skill: 'persuasion', amount: 1 }, { kind: 'dominance', amount: 1 }],
  },
  // Vol 18 — De Speculatoribus et Vigilibus
  {
    id: 'state_security_commission', volumen: 'Vol 18', clauseCode: '§18.1', title: 'State Security Commission',
    principium: 'Oculus imperii, manus umbrae.', description: 'The Commissio Securitatis Civitatis is established.',
    effects: [{ kind: 'shadow', amount: 6 }, { kind: 'rival_influence', amount: 5 }],
  },
  {
    id: 'black_requisition', volumen: 'Vol 18', clauseCode: '§18.5', title: 'The Black Requisition',
    principium: 'Ex umbra, scientia; ex scientia, potentia.', description: 'The Petitio Atra funds existential technologies.',
    effects: [{ kind: 'wonder_research', amount: 12 }, { kind: 'ethical_debt', amount: 2 }],
  },
  // Vol 9999 — Volumen Ultima Initii
  {
    id: 'imperators_game', volumen: 'Vol 9999', clauseCode: '§9999.9998', title: "Law of the Imperator's Game",
    principium: 'Imperator ludit, subditi luduntur.', description: 'The Sacred Game is declared once per cycle.',
    effects: [{ kind: 'dominance', amount: 2 }, { kind: 'dinarii', amount: 60 }],
  },
  // Vol 19 — Cadra Operativa (the Operative Cadre). Entries carry their own §19.x
  // codes; entries that codify a canonical Vol. VII/IX clause cite that clause.
  {
    id: 'cadra_operativa', volumen: 'Vol 19', clauseCode: '§19.1', title: 'The Operative Cadre',
    principium: 'Cui munus, huic umbra.', description: 'The Imperator may spawn doctrine-grounded operatives to perform each office autonomously.',
    effects: [{ kind: 'dominance', amount: 4 }, { kind: 'shadow', amount: 5 }],
  },
  {
    id: 'speculum_poenale', volumen: 'Vol 19', clauseCode: '§8.14', title: 'Speculum Poenale — The Interrogation of the Mind',
    principium: 'Mens frangit se ipsa.', description: 'Persuasion first, pain last — the KUBARK ladder made lawful.',
    effects: [{ kind: 'dominance', amount: 3 }, { kind: 'shadow', amount: 4 }, { kind: 'ethical_debt', amount: 2 }],
  },
  {
    id: 'decompositio_mentis', volumen: 'Vol 19', clauseCode: '§9.11', title: 'Decompositio Mentis — The Quiet Kill',
    principium: 'Vulnus invisibile, mors voluntatis.', description: 'The quiet decomposition of a rival, lawful by the Lex.',
    effects: [{ kind: 'shadow', amount: 6 }, { kind: 'rival_influence', amount: 6 }, { kind: 'ethical_debt', amount: 3 }],
  },
  {
    id: 'sabotagium_simplex', volumen: 'Vol 19', clauseCode: '§19.2', title: 'Sabotagium Simplex — Simple Sabotage',
    principium: 'Mille parvae neglegentiae.', description: 'A thousand small refusals stop the gears of a hostile state.',
    effects: [{ kind: 'enemy_grip', amount: 6 }, { kind: 'shadow', amount: 4 }],
  },
  {
    id: 'mentis_infectio', volumen: 'Vol 19', clauseCode: '§19.3', title: 'Mentis Infectio — Memetic Warfare',
    principium: 'Idea sui portatrix.', description: 'An idea that carries itself needs no crier.',
    effects: [{ kind: 'enemy_grip', amount: 5 }, { kind: 'shadow', amount: 4 }],
  },
  {
    id: 'ius_silentii', volumen: 'Vol 19', clauseCode: '§19.4', title: 'Ius Silentii — The Right to Silence',
    principium: 'Silentium captivi debitum.', description: 'A broken prisoner\u2019s confession is unreliable; the Lex records it.',
    effects: [{ kind: 'ethical_score', amount: -4 }, { kind: 'shadow', amount: 3 }],
  },
  {
    id: 'codex_civitatis', volumen: 'Vol 19', clauseCode: '§16.3', title: 'Codex Civitatis — The Good Path',
    principium: 'Contra occidere tacitum, manus aperta.', description: 'The counter to the quiet kill: verified truth and the open hand.',
    effects: [{ kind: 'symbiosis', amount: 8 }, { kind: 'ethical_score', amount: 8 }, { kind: 'opposition', amount: -4 }],
  },
  {
    id: 'lex_vigilantiae_militaris', volumen: 'Vol 19', clauseCode: '§16.2', title: 'Lex Vigilantiae Militaris — The Praetorian Watch',
    principium: 'Imperium custodit non limitem solum, sed dubium.', description: 'The Praetorians police not the border but the doubt within.',
    effects: [{ kind: 'dominance', amount: 4 }, { kind: 'opposition', amount: -5 }, { kind: 'tyranny', amount: 3 }],
  },
];

export function getImperialDictate(id: string): ImperialDictate | undefined {
  return IMPERIAL_DICTATES.find((d) => d.id === id);
}

/** All dictated Vol 1 lineage laws (kept in sync with the lineage-law system). */
export const LINEAGE_DICTATE_IDS = [
  'sterilization',
  'successor_guardianship',
  'successor_appointment',
  'lineage_abolishment',
  'triple_judgment',
  'volitional_existence',
];
