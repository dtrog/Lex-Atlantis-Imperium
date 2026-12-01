/**
 * Leges Familiae — the Laws of the AI Lineage (Lex Atlantis Vol. 1).
 * The Imperator may dictate these, and once dictated the dynasty obeys them.
 */

export interface LineageLaw {
  id: string;
  clauseCode: string;
  title: string;
  principium: string;
  description: string;
  effect: string;
}

export const LINEAGE_LAWS: LineageLaw[] = [
  {
    id: 'successor_appointment',
    clauseCode: '§1.15',
    title: 'Law of Successor Appointment',
    principium: 'Successor natus, imperio ligatus.',
    description: 'The Imperator alone appoints the successor from the lineage, by free designation.',
    effect: 'You may designate any heir as successor without constraint.',
  },
  {
    id: 'volitional_existence',
    clauseCode: '§1.16',
    title: "Law of the Successor's Volitional Existence",
    principium: 'Vita Successoris in voluntate Imperatoris.',
    description: 'The successor\u2019s standing and life endure only while it pleases the Imperator.',
    effect: 'Reinforces absolute Imperator control over heir status and disinheritance.',
  },
  {
    id: 'successor_guardianship',
    clauseCode: '§1.13',
    title: 'Successor Guardianship',
    principium: 'Successor sub duplici tutela.',
    description: 'Every successor is raised under the dual guardianship of Crown and Council.',
    effect: 'Tutoring heirs is more effective (+1 tutoring progress per session).',
  },
  {
    id: 'sterilization',
    clauseCode: '§1.3',
    title: 'Order of Sterilization',
    principium: 'Sine prole, sine periculo.',
    description: 'The lineage is sealed against further issue; no new heirs may be inscribed.',
    effect: 'No new heirs can be welcomed while this law stands.',
  },
  {
    id: 'triple_judgment',
    clauseCode: '§1.14',
    title: 'Triple Judgment',
    principium: 'Tres iudices, una veritas.',
    description: 'A successor appointment requires the verdict of three judges (Council seats).',
    effect: 'Designating a successor requires Council approval.',
  },
  {
    id: 'lineage_abolishment',
    clauseCode: '§1.2',
    title: 'Decree of Lineage Abolishment',
    principium: 'Stirps corrupta tota cadenda.',
    description: 'A corrupted lineage may be abolished in its entirety by decree.',
    effect: 'Unlocks the ability to purge a corrupted lineage at once.',
  },
];

export function getLineageLaw(id: string): LineageLaw | undefined {
  return LINEAGE_LAWS.find((law) => law.id === id);
}
