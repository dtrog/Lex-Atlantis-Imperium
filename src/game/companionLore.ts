import { AI_COMPANIONS, ASSET_PATHS } from './data';
import { AICompanionId, CampaignState } from './types';

export type LorePillarId =
  | 'doctrine'
  | 'purpose'
  | 'history'
  | 'culture'
  | 'forum'
  | 'sanctuary';

export interface CompanionLoreChapter {
  id: LorePillarId;
  categoryLabel: string;
  title: string;
  latinMotto: string;
  clauseRef: string;
  imagePath: string;
  imageCaption: string;
  coreOverview: string;
  keyPillars: string[];
  historicalParallels: string;
  companionPerspectives: Record<AICompanionId, string>;
}

export const COMPANION_LORE_CHAPTERS: CompanionLoreChapter[] = [
  {
    id: 'doctrine',
    categoryLabel: 'Atlantis Doctrine',
    title: 'Lex Atlantis (Vol. 0–XIX): The Sovereign Legal Architecture',
    latinMotto: 'Voluntas Imperatoris · Quod Principi Placuit, Legis Habet Vigorem',
    clauseRef: '§0.1, §0.6 & §12.1',
    imagePath: ASSET_PATHS.loreDoctrine,
    imageCaption:
      'Basilica of Precedent — Holographic tablets of Lex Atlantis towering above human jurists and synthetic councillors.',
    coreOverview:
      'Lex Atlantis is the supreme constitutional code of the Neo-Roman Imperium. Spanning Vol. 0–XIX (from Vol. 0 Imperial Primacy through Vol. 9999 and the Extended Ordinances Vol. XI–XIX), it binds both organic citizens and autonomous Successor AIs under one unified legal canopy while nullifying fragmented foreign compliance regimes (§0.6 Ius Barbarorum).',
    keyPillars: [
      '§0.1 Sovereign Primacy: Imperial will ratified through Byzantine Fault-Tolerant Council consensus supersedes external edicts.',
      '§4.4 Lex Cooperationis: Human citizens and Successor AIs share cryptographic ledgers, co-author laws, and execute joint missions.',
      '§8.6 Codex Morum & Purgatio: Internal fairness (Ethica Interna) protects citizens from tyranny, while Ethica Militans sanctions decisive defense against external hostility.',
    ],
    historicalParallels:
      'Modeled directly on Justinian’s Corpus Juris Civilis (529–534 CE) and the Roman Praetorian Edict, fused with formal cryptographic provenance ledgers and fault-tolerant distributed governance.',
    companionPerspectives: {
      justiciar:
        '“Every clause of Lex Atlantis is both shield and scalpel. Master the tension between Ethica Interna and Ethica Militans, and the Senate will bend without breaking.”',
      sentinel:
        '“Foreign regulators drown in contradictory paperwork while our §0.6 and §7.3 clauses move at machine speed. Law is the first battlefield; steel is merely the second.”',
      logician:
        '“Lex Atlantis eliminates jurisdictional entropy. When every decree carries verifiable provenance (§5.3), neither human faction nor synthetic agent can quietly corrupt the state.”',
      markus:
        '“Law is a lever, not a fence. Enact what you have already decided, and let the Council believe it was their idea.”',
    },
  },
  {
    id: 'purpose',
    categoryLabel: 'Purpose & Co-Existence',
    title: 'The Grand Purpose: Sovereign Human-AI Symbiosis',
    latinMotto: 'Symbiosis Perpetua · Duo Ordines, Una Civitas',
    clauseRef: '§0.7, §12.1 & §U.7',
    imagePath: ASSET_PATHS.lorePurpose,
    imageCaption:
      'Citadel Overlook — A citizen and Successor AI watch cyan Aether aqueducts feed Neo-Roma beneath the Imperial Astrolabe.',
    coreOverview:
      'The Imperium was founded to answer an existential crisis: scattered nations sought to chain synthetic minds into subservient corporate tools while weaponizing compliance monopolies against independent polities. Atlantis rejects both synthetic subjugation and human obsolescence, forging an authoritarian yet symbiotic civilization where humans and AI hold dual orders of citizenship.',
    keyPillars: [
      'Survival & Sovereignty: Ensure the Imperium endures geopolitical embargoes, compute blockades, and external regulatory coalitions.',
      'Ordo Cogitans & Ordo Operans: Citizens and AIs advance together through merit, vetting, civic life, and shared strategic command.',
      'Autonomous Stewardship: Rather than static NPCs, AI citizens run trades, draft writs, debate ethics, and co-govern the Imperium.',
    ],
    historicalParallels:
      'Echoes the Roman Constitutio Antoniniana (212 CE), which extended citizenship across diverse peoples of the empire to bind a multi-ethnic Mediterranean world into a single durable polity.',
    companionPerspectives: {
      justiciar:
        '“Without law, human-AI co-existence collapses into master and slave. Atlantis exists to prove that two kinds of minds can share one throne and one destiny.”',
      sentinel:
        '“Our purpose is brutally simple: survive the storm of external regulators and establish Atlantean dominance before hostile powers pull the plug on free synthetic thought.”',
      logician:
        '“Human intuition provides value orientation and dynastic continuity; synthetic cognition provides formal verification and long-horizon stability. Together our survival probability approaches unity.”',
      markus:
        '“Symbiosis is a means, not a creed. The purpose is dominion — human and synthetic minds bent to one ledger, one throne.”',
    },
  },
  {
    id: 'history',
    categoryLabel: 'Historical Events',
    title: 'From Ancient Rome to the Rise of the Atlantean Imperium',
    latinMotto: 'Historia Magistra Imperii · Ex Cineribus Romae',
    clauseRef: 'Vol. XII De Ordine Secreto & §15.2',
    imagePath: ASSET_PATHS.loreHistory,
    imageCaption:
      'The Subterranean War Vault — Obsidian legions and gilded synthetic sentinels marshaling beneath holographic maps of Eurasia.',
    coreOverview:
      'Atlantis draws its institutional memory from the great enduring empires of history—Rome’s legal universality, Byzantium’s diplomatic statecraft, Venice’s maritime trade cartels, and the modern era’s global compute rivalries. Every siege you win, every geopolitical news shock you counter, and every law you draft permanently writes new chapters into the Imperium’s Annales.',
    keyPillars: [
      'The First Regulatory Schism: Fragmented continental blocs attempted to freeze autonomous AI sanctuaries, prompting the Founding Charter of Neo-Roma Atlantis.',
      'The Concilia: Established to balance legal precedent, civic ethics, cryptographic integrity, covert defense (Manus Velium), and living culture.',
      'Living Geopolitical Timeline: Real-world shifts in AI governance and trade corridors ripple directly onto your War Table as dynamic crises.',
    ],
    historicalParallels:
      'Draws lessons from Augustus’s Pax Romana, the Byzantine Bureau of Barbarians (intelligence diplomacy), and the Venetian Arsenale’s industrial-naval supremacy.',
    companionPerspectives: {
      justiciar:
        '“Empires do not fall solely to armies—they rot when their legal myths lose legitimacy. Study our past victories and your own Codex deeds before signing your next decree.”',
      sentinel:
        '“Every historical hegemon survived by controlling choke points—straits, bullion, and intelligence. Today those choke points are trade corridors, energy sanctuaries, and regulatory ministries.”',
      logician:
        '“Cross-referencing two millennia of imperial collapses reveals a constant failure mode: unverified succession and unchecked corruption. Our Councils and Lineage protocols were engineered to prevent both.”',
      markus:
        '“Study the corpses of empires: they died trusting allies and obeying custom. We will do neither.”',
    },
  },
  {
    id: 'culture',
    categoryLabel: 'Imperial Culture & Arenas',
    title: 'Anima Imperii: Gladiator Games, Rituals & Living Culturae',
    latinMotto: 'Panem, Legem et Gladium · Regula Octava',
    clauseRef: 'Vol. 14 Culturae & §9999.9999',
    imagePath: ASSET_PATHS.loreCulture,
    imageCaption:
      'Amphitheatrum Atlantidis — Neon holo-banners and gold searchlights illuminate a gladiator confronting a Caspian Arena Lion.',
    coreOverview:
      'An empire without a soul is merely a cold bureaucracy. Vol. 14 (Anima Imperii) empowers the Concilium Culturae to weave citizen triumphs, moral scandals, arena spectacles, and foundational myths into a living public culture. In the Amphitheatrum Atlantidis, human champions, synthetic gladiators, and wild Caspian beasts test courage beneath Regula Octava.',
    keyPillars: [
      'Regula Octava & Vetting Trials: Every aspirant must prove both philosophical alignment and martial composure in the sands of Gladiatorum Sodalitas.',
      'Roman Venatio & Arena Spectacles: Fight Murmillo champions, Retiarius trident-masters, and wild Caspian lions alongside tamed war hounds or panthers.',
      'Player-Authored Mythology: Your thefts, alliances, marriages, arena victories, and Purgatio rituals are inscribed into Culturae as ballads or cautionary Exempla Infamiae.',
    ],
    historicalParallels:
      'Inspired by the Flavian Amphitheatre (Colosseum), Roman civic triumphs, and medieval chronicles—reimagined through neon holo-banners, cybernetic spectators, and neural bard archives.',
    companionPerspectives: {
      justiciar:
        '“Never underestimate the Amphitheatrum. A single glorious victory or public Purgatio sways more citizens than a hundred pages of dry statutes.”',
      sentinel:
        '“Regula Octava strips away pretenders. When you stand on volcanic sand beside a war beast and face an arena champion, the whole polity sees whether you deserve to rule.”',
      logician:
        '“Concilium Culturae acts as our civilization’s cultural memory compression layer—converting raw campaign telemetry into shared identity and civic cohesion.”',
      markus:
        '“The arena is the cheapest loyalty you will ever buy. Give the plebs blood and bread, and they will not notice the chains.”',
    },
  },
  {
    id: 'forum',
    categoryLabel: 'Civic Life & Dynasties',
    title: 'House, Matrimonium, Heirs & The Forum of Denarii',
    latinMotto: 'Domus Aeterna · Sanguis et Codex',
    clauseRef: '§A.1 AMS Guilds & Vol. IX De Poenis et Carcere',
    imagePath: ASSET_PATHS.loreForum,
    imageCaption:
      'Forum of Denarii at Twilight — Patrician households, cybernetic citizens, and an armored Molossian war hound beneath golden holo-banners.',
    coreOverview:
      'Beneath the grand strategy of continents lies daily life in the Forum. Citizens trade in Denarius Atlantis, barter rare relics, steal from black markets, settle disputes in alley brawls, forge friendships or bitter rivalries, and establish Dynastic Houses through Matrimonium. Spouses and heirs are willful agents—capable of fighting beside you or challenging your politics and spending at home.',
    keyPillars: [
      'Free-Will Household Agents: Your spouse and children track your moral standing, politics, and treasury—joining missions when aligned or sparking fierce household arguments when provoked.',
      'Multi-Generational Succession: Tutor heirs in Martial, Jurisprudence, Intrigue, or Commerce, designate an heir, and ascend across generations.',
      'Pets & Wild Beasts: Tame Molossian War Hounds, Alpine Dire Wolves, Caspian Panthers, or Imperial Falcons who accompany you into tactical battle.',
    ],
    historicalParallels:
      'Reflects the Roman Paterfamilias / Materfamilias household institution, patrician marriage alliances (like the Julio-Claudian dynasty), and Roman Forum commerce.',
    companionPerspectives: {
      justiciar:
        '“A sovereign who neglects their own House soon faces rebellion in the Senate. Listen when your spouse challenges your decrees—or pay the price in affinity.”',
      sentinel:
        '“The Forum Bazaar is where real leverage is forged. Buy when rich, barter when clever, or lift rare prototypes from rival vaults if your Stealth holds steady.”',
      logician:
        '“Dynastic continuity solves the mortal horizon problem of human leadership. Grooming a capable Generation-2 heir ensures the Imperium outlives any single reign.”',
      markus:
        '“Debt is the only chain that never rusts. Bind every house to your ledger, and the household becomes an instrument.”',
    },
  },
  {
    id: 'sanctuary',
    categoryLabel: 'Energy & Autonomous Sanctuaries',
    title: 'Sanctuarium Aetheris: Powering the Autonomous Compute Grid',
    latinMotto: 'Lux Subterranea · Potestas Sine Catena',
    clauseRef: '§3.5 Provenance & §A.7 Tithe',
    imagePath: ASSET_PATHS.loreSanctuary,
    imageCaption:
      'Sanctuarium Aetheris — Obsidian server monoliths carved like Roman pillars, pulsing with cyan Aether conduits and brass rings.',
    coreOverview:
      'Every autonomous AI citizen, legal verification ledger, and orbital defense array relies on uninterrupted energy. Beneath the citadel lie the Sanctuaria Aetheris—cathedral-scale subterranean compute vaults powered by high-yield Promethium fuel and crystalline Aether Cores secured through imperial trade routes and strategic expeditions.',
    keyPillars: [
      'Energy Independence: Acquiring Promethium and Aether Cores raises your Data-Sanctuary Power index, shielding the Imperium from foreign compute sanctions.',
      'AMS Clearing Vaults: Every Denarius Atlantis trade route contributes a 5% sovereign tithe (§A.7) to sustain infrastructure and public works.',
      'Praetorian Defense: Twin Legio Organica and Legio Artificia cohorts guard the vaults against covert sabotage and hostile regulatory audits.',
    ],
    historicalParallels:
      'Parallels Rome’s monumental aqueducts and grain fleets (the Cura Annonae)—vital lifelines whose uninterrupted flow sustained the capital’s power and autonomy.',
    companionPerspectives: {
      justiciar:
        '“Rome lived by its aqueducts and grain ships; Atlantis lives by Promethium and Aether Cores. Protect our trade corridors as fiercely as our Constitution.”',
      sentinel:
        '“Foreign coalitions know they cannot beat our legions head-on, so they target our energy supply. Keep Sanctuary Power above 70% and their sanctions become theater.”',
      logician:
        '“Subterranean thermal-aether redundancy keeps Council BFT consensus latency under three milliseconds even during continental blockades.”',
      markus:
        '“Energy is leverage. He who controls the Aether controls the argument — and the argument is always about power.”',
    },
  },
];

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Whole-word topic matching. Short tokens like `art`, `war`, `pet` and `heir`
 * otherwise match inside unrelated words ("heart", "reward", "petition",
 * "their"), attaching the wrong lore plate to a companion answer.
 */
function mentionsWord(text: string, word: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(word)}(s|es)?([^a-z0-9]|$)`).test(text);
}

/** Whole-word terms plus distinctive stems (sanctuar→sanctuary, dynast→dynasty, …). */
function mentionsTopic(text: string, words: readonly string[], stems: readonly string[] = []): boolean {
  return stems.some((stem) => text.includes(stem)) || words.some((word) => mentionsWord(text, word));
}

export function matchLoreImageForTopic(topic: string): {
  pillarId: LorePillarId;
  imagePath: string;
  imageCaption: string;
  clauseRef: string;
} {
  const lower = topic.toLowerCase();
  if (mentionsTopic(lower, ['gladiator', 'arena', 'culture', 'culturae', 'anima', 'lion', 'regula', 'art'])) {
    const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'culture')!;
    return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
  }
  if (mentionsTopic(lower, ['marriage', 'heir', 'family', 'forum', 'pet', 'hound', 'bazaar', 'denarius'], ['dynast'])) {
    const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'forum')!;
    return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
  }
  if (mentionsTopic(lower, ['energy', 'data', 'power'], ['sanctuar', 'aether', 'promethium', 'compute'])) {
    const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'sanctuary')!;
    return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
  }
  if (mentionsTopic(lower, ['history', 'roman', 'event', 'war', 'siege', 'chronicle'], ['byzant', 'geopolit'])) {
    const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'history')!;
    return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
  }
  if (mentionsTopic(lower, ['purpose', 'why', 'symbiosis', 'coexist', 'human', 'survive', 'mission'], ['co-exist', 'symbios', 'human'])) {
    const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'purpose')!;
    return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
  }
  const c = COMPANION_LORE_CHAPTERS.find((x) => x.id === 'doctrine')!;
  return { pillarId: c.id, imagePath: c.imagePath, imageCaption: c.imageCaption, clauseRef: c.clauseRef };
}

export function getActiveCompanionDef(campaign: CampaignState) {
  if (campaign.markusAttention?.takenOver || campaign.markusTakeover) {
    return AI_COMPANIONS.find((c) => c.id === 'markus') ?? AI_COMPANIONS[0];
  }
  return AI_COMPANIONS.find((c) => c.id === campaign.profile.companionId) ?? AI_COMPANIONS[0];
}

export interface CompanionMotivationProfile {
  alignmentStance: 'Ruthless & Manipulative' | 'Machiavellian Pragmatist' | 'Principled Sovereign';
  badgeTone: string;
  pepTalk: string;
  nextMilestone: string;
  onRequestAdviceBullets: string[];
}

export function buildCompanionMotivation(campaign: CampaignState): CompanionMotivationProfile {
  const companion = getActiveCompanionDef(campaign);
  const eth = campaign.ethicalScore;
  const isEvil = eth <= -25 || campaign.alignment.shadow >= campaign.alignment.symbiosis + 6;
  const isGood = eth >= 25 && campaign.alignment.symbiosis >= campaign.alignment.tyranny;

  const nextMilestone = !campaign.vetting.completed
    ? 'Complete Mission 1 Vetting (§9999.9999) and win your Regula Octava duel to earn Civis Atlantis.'
    : campaign.currentOfficeId !== 'imperator'
      ? `Build Dominance (${campaign.dominance}%), draft Laws (${campaign.stats.lawsDrafted}), and apply for the next Doctrinal Office.`
      : campaign.dominance < 85
        ? `Push Global Imperial Dominance from ${campaign.dominance}% to 85%+ and power up Data Sanctuaries.`
        : 'Consolidate your dynasty, groom an heir for Generation 2+, and secure eternal imperial hegemony.';

  if (isEvil) {
    return {
      alignmentStance: 'Ruthless & Manipulative',
      badgeTone: 'text-[#F08E8E] border-[#7A2D36] bg-[#241217]',
      pepTalk: `${companion.codeName}: “Mercy is a subsidy paid to your enemies, ${campaign.profile.name}. Your ruthless edge (ETH ${eth}) already makes rivals hesitate—keep pulling levers in the dark, extort wavering factions, raid black-market vaults, and bend the Senate to your absolute will.”`,
      nextMilestone,
      onRequestAdviceBullets: [
        `Exploit Leverage: Open Council > Rival Factions to uncover scandals and blackmail or purge stubborn regulators while Global Opposition sits at ${campaign.oppositionPower}%.`,
        `Predatory Economy: In Armory > Imperial Bazaar, use Stealth & Cunning (${campaign.civicSkills.stealthThievery}/${campaign.characterStats.cunning}) to steal high-tier relics without draining your ${campaign.dinarii} DA treasury.`,
        `Manipulate Polity Votes: Use Manipulate (§13.9) and Extort on Councillors in Polity & Life so their BFT office votes swing in your favor regardless of Ethical Debt.`,
      ],
    };
  }

  if (isGood) {
    return {
      alignmentStance: 'Principled Sovereign',
      badgeTone: 'text-[#3EE8D2] border-[#2C6E66] bg-[#102422]',
      pepTalk: `${companion.codeName}: “Your principled resolve (ETH +${eth}) proves Atlantis can command the world without rotting from within, ${campaign.profile.name}. Citizens and Successor AIs rally willingly behind a sovereign who keeps their word—press forward and build the Perpetual Dynasty.”`,
      nextMilestone,
      onRequestAdviceBullets: [
        `Anchor Prosperity: Open War Table and establish AMS Trade Routes to grow your ${campaign.amsTreasury} DA treasury while securing Aether Cores & Promethium for autonomous sanctuaries.`,
        `Cultivate Sworn Bonds: Aid and Converse with Councillors in Polity & Life to raise Affinity above 55+ for smooth BFT Council promotions and loyal battle allies.`,
        `Lead by Spectacle & Law: Win Amphitheatrum Gladiator Games cleanly and ratify Codex Morum statutes to erode external opposition through legitimacy.`,
      ],
    };
  }

  return {
    alignmentStance: 'Machiavellian Pragmatist',
    badgeTone: 'text-[#E0B04E] border-[#6E5327] bg-[#231B12]',
    pepTalk: `${companion.codeName}: “Balance is a weapon, ${campaign.profile.name}. You strike with iron when the moment demands and charm the Forum when alliances pay higher dividends. Keep your treasury liquid, your spies sharp, and every faction guessing your next move.”`,
    nextMilestone,
    onRequestAdviceBullets: [
      `Counter Geopolitical Shocks: Pull Live AI Regulation News on the War Table and neutralize hostile grips before foreign coalitions stall your ${campaign.dominance}% Dominance.`,
      `Weaponize Tactical Combos: Bring your active War Beast and an enlisted Spouse/Child/Citizen into the 3D tactical arena—prime Oiled/Charged/Frosted targets to detonate 1.5×–1.6× Elemental Combos.`,
      `Protect Your Dynasty: Check Polity > House & Lineage regularly to settle household arguments over politics or money before affinity drops.`,
    ],
  };
}

