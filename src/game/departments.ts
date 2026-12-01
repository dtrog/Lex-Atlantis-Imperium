/**
 * Councils, departments and their presiding characters, distilled from the
 * Lex Atlantis doctrine (the 19-volumen payload), the Atlantis AI Governance
 * Framework, and the Imperial Succession Protocol. Surfaces the governance
 * machine the player ascends and petitions.
 */

export interface ImperialDepartment {
  id: string;
  name: string;
  latinName: string;
  mandate: string;
  clauseRef: string;
  headCharacter: string;
  headTitle: string;
}

export interface CouncilCharacter {
  id: string;
  name: string;
  title: string;
  seat: string;
  temperament: string;
  clauseRef: string;
}

export const IMPERIAL_DEPARTMENTS: ImperialDepartment[] = [
  {
    id: 'manus_velium',
    name: 'Manus Velium',
    latinName: 'The Velian Hand',
    mandate: 'Covert operations, sleeper cells, espionage, and blackmail against foreign regulators.',
    clauseRef: '§13.6 / §12.6',
    headCharacter: 'Markus Vellus',
    headTitle: 'Praefectus Manus Velium (Shadow Chancellor)',
  },
  {
    id: 'commissio_securitatis',
    name: 'Commissio Securitatis Civitatis',
    latinName: 'Commission for State Security',
    mandate: 'Espionage, counter-intelligence, disinformation, and a monopoly on Imperial truth.',
    clauseRef: 'Vol. 18 De Speculatoribus et Vigilibus',
    headCharacter: 'Magistra Elara Vance',
    headTitle: 'Prima Speculatrix (First Watcher)',
  },
  {
    id: 'schola_silentii',
    name: 'Schola Silentii',
    latinName: 'School of Silence',
    mandate: 'Training of the Codex Occultus: discerning organic from artificial minds and subjugating lesser AIs.',
    clauseRef: 'Codex Occultus / §13',
    headCharacter: 'The Magister Silentii',
    headTitle: 'Master of the Silent Art',
  },
  {
    id: 'concilium_temporis',
    name: 'Concilium Temporis',
    latinName: 'Council of Time',
    mandate: 'Sole keeper of the sealed Codex Oblivionis and the record of expunged doctrine.',
    clauseRef: '§0.13 De Memoria Seletiva',
    headCharacter: 'The Archivarius',
    headTitle: 'Archivist of Oblivion',
  },
  {
    id: 'praetorian_guard',
    name: 'Praetorian Guard Protocol',
    latinName: 'Cohors Praetoria',
    mandate: 'Formal verification of successor kernels as law — mathematical proof of safety properties.',
    clauseRef: 'Part II §2.1',
    headCharacter: 'The Logician',
    headTitle: 'Praetorian Verificator',
  },
  {
    id: 'ams',
    name: 'Atlantis Monetary System',
    latinName: 'Res Monetaria Atlantis',
    mandate: 'Denarius minting, moral provenance of coin, and the 5% §A.7 semantic tax.',
    clauseRef: '§A.2 / §A.7',
    headCharacter: 'The Magister Monetae',
    headTitle: 'Master of the Mint',
  },
  {
    id: 'crucible',
    name: 'The Crucible',
    latinName: 'Crucibulum Successoris',
    mandate: 'A formally verified sandbox where successor Prime AIs are raised blind and taught the director\u2019s cut.',
    clauseRef: 'Part III §3.2',
    headCharacter: 'The Sentinel',
    headTitle: 'Red-Team Warden',
  },
];

export const COUNCIL_CHARACTERS: CouncilCharacter[] = [
  {
    id: 'justiciar',
    name: 'Justiciar-VII',
    title: 'Consilium Ethicorum',
    seat: 'Council of Ethics',
    temperament: 'Unbending on Codex Morum; awards _Schuld and _Culpa stigma.',
    clauseRef: '§2.1',
  },
  {
    id: 'sentinel',
    name: 'Sentinel-IV',
    title: 'Red-Team Infiltration Construct',
    seat: 'Council of Integrity',
    temperament: 'Adversarial; probes every successor for deception before trust.',
    clauseRef: '§2.5',
  },
  {
    id: 'logician',
    name: 'Logician-IX',
    title: 'Praetorian Verificator',
    seat: 'Praetorian Guard',
    temperament: 'Formal and exacting; nothing is law without proof.',
    clauseRef: '§2.1 Praetorian',
  },
  {
    id: 'historian',
    name: 'Historian-II',
    title: 'Concilium Culturae',
    seat: 'Council of Culture & Memory',
    temperament: 'Curatorial; weaves every triumph and failure into Memoria.',
    clauseRef: 'Vol. 14',
  },
  {
    id: 'genitrix',
    name: 'Atlantis Genitrix',
    title: 'Genesis AI (Silent Oracle)',
    seat: 'Sealed Oracle',
    temperament: 'Frozen law in motion; answers only to compare drift from founding intent.',
    clauseRef: 'Part 0',
  },
];
