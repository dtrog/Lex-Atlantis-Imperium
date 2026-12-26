/**
 * Wave 118 — the witness beat (seat-03, player psychology).
 *
 * Wave 117 found the psychological hole at the bottom of both schools: the deed
 * was written to the ledger before anyone had named the face, and the stage
 * that followed showed an anonymous body. This module is the pure payload the
 * UI and the world stage ask for before and after the ledger write:
 *
 *  - the pre-commitment text: the sentence the player owns before anything is written;
 *  - the named face: id, print name and the relation the player already reads;
 *  - the method-true outcome line: humiliate is mockery, sabotage is ruin,
 *    zersetzung is subversion, torture is a disappearance — never one ladder for all;
 *  - the aftermath line: what the city reads once the state has changed.
 *
 * It never mutates a campaign and has no React or Three import. The caller
 * builds a WitnessDeedInput from the roster entry it already has, calls
 * buildWitnessBeat, and — if the beat is non-null — shows preCommitment before
 * the engine call and outcomeLine / aftermathLine inside the stage after it.
 *
 * No gore by bloodlust: spec.gore is true only for the Mädchen's own blade
 * work (execution, assassinate, spectacle_execution). A humiliate, a sabotage,
 * a zersetzung or a mission-board word never receives the wound ladder.
 */

export type WitnessSchool = 'madchen' | 'jungen';

/** Ledger vocabulary for the Mädchen's deeds: the two blades, executions and the quiet ladder. */
export type MadchenWitnessMethod =
  | 'humiliate'
  | 'assassinate'
  | 'execution'
  | 'sabotage'
  | 'bombing'
  | 'assassination'
  | 'kidnapping'
  | 'arson'
  | 'garrison_turn'
  | 'spectacle_execution';

/** Ledger vocabulary for the Jungen's deeds: the four rites and the five mission-board methods. */
export type JungenWitnessMethod =
  | 'zersetzung'
  | 'torture'
  | 'interrogation'
  | 'splicing'
  | 'talk'
  | 'extort'
  | 'intimidate'
  | 'hire_actors'
  | 'destroy_character';

export type WitnessMethod = MadchenWitnessMethod | JungenWitnessMethod;

/** What kind of thing the deed actually does. The stage caption and the aftermath follow this, not bloodlust. */
export type WitnessOutcomeKind =
  | 'mockery'
  | 'killing'
  | 'ruin'
  | 'captivity'
  | 'subversion'
  | 'confession'
  | 'transformation'
  | 'social_ruin';

export interface WitnessFace {
  /** The target's stable id in the campaign (or a named place id when the deed ruins a place). */
  id: string;
  /** The name the stage must print. A witness beat has no 'the victim'. */
  name: string;
  /** How the game already names the relation: 'the consort', 'her own blood', 'a citizen of the forum'. */
  relation?: string;
}

export interface WitnessBystander {
  id?: string;
  name: string;
  /** Why they count: 'gang brother', 'the girls at drill', 'the hired psychiatrist'. */
  role?: string;
}

export interface WitnessDeedInput {
  school: WitnessSchool;
  /** The ledger's own vocabulary for the act. */
  method: WitnessMethod;
  /** The one who did it (the heir's print name). */
  actorName: string;
  target: WitnessFace;
  /** Who is close enough to see it and will speak of it. Empty means no beat: a witness beat needs a witness. */
  witnesses: readonly WitnessBystander[];
  /** Where the city will remember it happening (a landmark name, the yard row, the nation's capital). */
  place: string;
  /** True only when the engine's roll landed. Defaults to true when omitted. */
  success?: boolean;
  /**
   * The line read from the state AFTER the write (verdict, Asylum entry, heat, receipt). When given it is
   * used verbatim as the aftermath line; when omitted a grounded default for the method is written.
   */
  aftermath?: string;
}

/** One authored row of the witness table. Every line uses {target}, {actor}, {place} and {relation} tokens. */
export interface WitnessMethodSpec {
  school: WitnessSchool;
  method: WitnessMethod;
  label: string;
  outcome: WitnessOutcomeKind;
  /** True when the deed takes the target out of the world by its own rule (death, or the subject consumed into the hybrid). */
  lethal: boolean;
  /** True only where the bloodlust wound ladder is method-true: the Mädchen's own blade work. */
  gore: boolean;
  /** What the player is made to own before the ledger writes. */
  reading: string;
  /** The line held on the impact beat when the roll lands. */
  outcomeLine: string;
  /** The line held when the roll slips. */
  failLine: string;
  /** What the city reads after the success. */
  aftermathLine: string;
  /** What the city reads after the slip. */
  failAftermathLine: string;
  /** The confirm button's own words. */
  confirm: string;
}

export interface WitnessPreCommitment {
  title: string;
  kicker: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
}

/** Everything the UI or the world stage needs for one beat. Display strings are already filled in. */
export interface WitnessBeat {
  school: WitnessSchool;
  method: WitnessMethod;
  label: string;
  outcome: WitnessOutcomeKind;
  lethal: boolean;
  gore: boolean;
  success: boolean;
  /** The named face, trimmed. id is safe to resolve against the world's actor slots. */
  face: WitnessFace;
  /** Witness roll call, e.g. 'the yard (the girls at drill)'. Never empty. */
  witnesses: string[];
  witnessLine: string;
  kicker: string;
  preCommitment: WitnessPreCommitment;
  outcomeLine: string;
  aftermathLine: string;
}

export const WITNESS_CANCEL_LABEL = 'Cancel — costs nothing';

const WITNESS_KICKER: Readonly<Record<WitnessSchool, string>> = {
  madchen: 'The yard is watching. The girls at drill do not look away.',
  jungen: 'The gang is listening. Shadows do not forget a sentence.',
};

const RELATION_FALLBACK = 'the one she named';

const SPECS: readonly WitnessMethodSpec[] = [
  /* ------------------------------------------------------------------ */
  /* Atlantis Mädchen — the two blades, executions, the quiet ladder     */
  /* ------------------------------------------------------------------ */
  {
    school: 'madchen',
    method: 'humiliate',
    label: 'Humiliate',
    outcome: 'mockery',
    lethal: false,
    gore: false,
    reading: "{target}'s name will be dragged through the forum until it is a joke.",
    outcomeLine: "{target} stands in the forum and listens to the laughter. The name that opened doors is a punchline now.",
    failLine: 'The story does not catch. {target} walks through the laughter untouched, and the forum will remember who tried.',
    aftermathLine: '{target} is alive; the laughter is not going anywhere. {place} will use the name for a while.',
    failAftermathLine: '{target} keeps the name for now. The story dies in {place}, and the next attempt will be quieter.',
    confirm: "Put the name on the forum's tongue",
  },
  {
    school: 'madchen',
    method: 'assassinate',
    label: 'Assassinate',
    outcome: 'killing',
    lethal: true,
    gore: true,
    reading: '{target} will not wake tomorrow, and the city will ask who was unhappy enough to do it.',
    outcomeLine: 'The knife goes in once. {target} does not wake.',
    failLine: 'The blow misses. {target} is still breathing — and now knows someone tried.',
    aftermathLine: '{target} is dead. {place} will say the name quietly by morning; the ledger has already written why.',
    failAftermathLine: '{target} is alive. The ledger shows only the cost and a heat entry; {place} has nothing to bury.',
    confirm: 'Send the knife',
  },
  {
    school: 'madchen',
    method: 'execution',
    label: 'Execution',
    outcome: 'killing',
    lethal: true,
    gore: true,
    reading: "{target} — {relation} — will not see another dawn, and it will be {actor}'s own hand that saw to it.",
    outcomeLine: "{actor}'s hand does not shake. {target} — {relation} — falls, and does not get up.",
    failLine: 'The hand falters. {target} — {relation} — is still alive, and will remember the face above the blade.',
    aftermathLine: "{target} is dead by {actor}'s hand. {place} will count the empty chair before it counts the cost.",
    failAftermathLine: '{target} is alive. The ledger shows only the cost and a heat entry; {place} has nothing to bury.',
    confirm: 'Let it be done by her hand',
  },
  {
    school: 'madchen',
    method: 'sabotage',
    label: 'Sabotage',
    outcome: 'ruin',
    lethal: false,
    gore: false,
    reading: 'The grain roads into {place} will be cut and the garrison payroll will come up short, and no one will see whose hand did it.',
    outcomeLine: 'The grain roads into {place} go quiet: carts stand still and the garrison payroll comes up short. No one is carried out; that is the point.',
    failLine: 'The cut is found before it takes. The carts of {place} roll at dawn and the watch is asking questions.',
    aftermathLine: '{place} counts the cost in grain and coin. The ledger has one more quiet entry and the city has no name to hang on it.',
    failAftermathLine: 'No mark on {target}. The ledger shows only the cost, and {place} will be on its guard now.',
    confirm: 'Cut the grain roads',
  },
  {
    school: 'madchen',
    method: 'bombing',
    label: 'Bombing',
    outcome: 'ruin',
    lethal: false,
    gore: false,
    reading: 'The forum of {place} will be on fire before the watch turns the corner.',
    outcomeLine: 'The forum of {place} burns through the night; the watch arrives to the sound of falling timber.',
    failLine: 'The charge is found before it lights. The forum of {place} goes to sleep unburnt and the watch goes looking.',
    aftermathLine: '{place} rebuilds in charcoal and argument. The fire is counted in timber and coin, not in funerals.',
    failAftermathLine: 'No mark on {target}. The ledger shows only the cost, and {place} will be on its guard now.',
    confirm: 'Light the forum',
  },
  {
    school: 'madchen',
    method: 'assassination',
    label: 'Assassination',
    outcome: 'killing',
    lethal: true,
    gore: false,
    reading: '{target} will not wake, and {place} will have a vacancy before it has a name for the hand that made it.',
    outcomeLine: '{target} does not wake. The chair is empty and {place} has no one to swear to yet.',
    failLine: 'The night passes and {target} opens his eyes. The watch is at the door and the cell will need to cool.',
    aftermathLine: '{target} is dead. {place} has a Regulator in the ground and a vacancy to argue over; the ledger records the killing and the heat it cost.',
    failAftermathLine: '{target} is alive, and {place} has no vacancy to argue over. The ledger shows only the cost and a heat entry.',
    confirm: "Empty the Regulator's chair",
  },
  {
    school: 'madchen',
    method: 'kidnapping',
    label: 'Kidnapping',
    outcome: 'captivity',
    lethal: false,
    gore: false,
    reading: 'A magistrate will be taken off the streets of {place} alive, and the city will have to ask for him back.',
    outcomeLine: 'The magistrate is dragged through a door in {place} that will not open again until the ransom does.',
    failLine: 'The street is too well watched. The magistrate of {place} reaches his own door, and the watch has a description.',
    aftermathLine: "No one is carried out of {place}. A message is sent instead, and {target}'s absence has a price written beside it.",
    failAftermathLine: '{target} is still where the city can see them. The cost is spent and the watch is awake in {place}.',
    confirm: 'Take the magistrate',
  },
  {
    school: 'madchen',
    method: 'arson',
    label: 'Arson',
    outcome: 'ruin',
    lethal: false,
    gore: false,
    reading: 'The granaries and the barracks stores of {place} will be gone by morning, and the sky will be orange.',
    outcomeLine: 'The granaries of {place} burn until the night sky is orange; the barracks stores go with them.',
    failLine: 'The fire is put out before it takes. The granaries of {place} stand and the watch is walking the rows.',
    aftermathLine: '{place} loses its granaries and its barracks stores in one night. The ledger will call it Arson; the city will call it a hard winter.',
    failAftermathLine: 'No mark on {target}. The ledger shows only the cost, and {place} will be on its guard now.',
    confirm: 'Burn the stores',
  },
  {
    school: 'madchen',
    method: 'garrison_turn',
    label: 'Garrison Turn',
    outcome: 'subversion',
    lethal: false,
    gore: false,
    reading: 'The watch of {place} will answer a new mistress, and no oath will be seen to break.',
    outcomeLine: 'The watch of {place} changes hands over a signed paper and a full purse. No one draws a weapon; that is the elegance of it.',
    failLine: 'The watch of {place} keeps its oath — or the price was wrong. The purse is spent and the garrison is asking who sent it.',
    aftermathLine: 'The garrison of {place} answers a new order by morning. No one fell; the gates simply open for the other side.',
    failAftermathLine: '{target} is unchanged and {place} has nothing new to whisper about. The ledger shows only the cost.',
    confirm: 'Turn the watch',
  },
  {
    school: 'madchen',
    method: 'spectacle_execution',
    label: 'Spectacle Execution',
    outcome: 'killing',
    lethal: true,
    gore: true,
    reading: '{target} will be shamed in his own arena, before his own people, and everyone will see it.',
    outcomeLine: 'The blade falls in the foreigners’ own arena. {target} dies where his own people paid to watch.',
    failLine: 'The crowd is not with her and the guard reaches the sand first. {target} lives, and the shame is hers.',
    aftermathLine: '{target} is dead in his own arena, and {place} has a story it will tell for a generation.',
    failAftermathLine: '{target} lives and {place} has no spectacle to remember. The ledger shows only the cost and a heat entry.',
    confirm: 'Stage it before his own people',
  },

  /* ------------------------------------------------------------------ */
  /* Atlantis Jungen — the four rites and the five mission-board hands   */
  /* ------------------------------------------------------------------ */
  {
    school: 'jungen',
    method: 'zersetzung',
    label: 'Zersetzung',
    outcome: 'subversion',
    lethal: false,
    gore: false,
    reading: 'Nothing will be broken that can be pointed at — only trust, quietly, from the inside.',
    outcomeLine: 'Whispers go round the table until {target} trusts no one in it. No mark is left that a physician could find.',
    failLine: 'The whisper does not take. {target} laughs it off, and remembers who started it.',
    aftermathLine: 'The ledger records a Zersetzung against {target}; {place} will not see the damage until someone trusts the wrong person.',
    failAftermathLine: '{target} is unchanged and {place} has nothing new to whisper about. The ledger shows only the cost.',
    confirm: 'Begin the whispers',
  },
  {
    school: 'jungen',
    method: 'torture',
    label: 'Torture',
    outcome: 'killing',
    lethal: true,
    gore: false,
    reading: '{target} will be taken where no one can see, and will not come back whole.',
    outcomeLine: 'The long night ends the way the school said it would: {target} does not come out of the room, and {place} learns to fear what it cannot see.',
    failLine: 'The subject is taken from the room still breathing. {target} lives, and now knows what the school wanted from them.',
    aftermathLine: '{target} is gone, and the ledger has a Torture against the name and nothing for the forum to look at. {place} will fear the quiet more than the sight.',
    failAftermathLine: '{target} is alive. The ledger shows only the cost and a heat entry; {place} has nothing to bury.',
    confirm: 'Order the long night',
  },
  {
    school: 'jungen',
    method: 'interrogation',
    label: 'Interrogation',
    outcome: 'confession',
    lethal: false,
    gore: false,
    reading: 'The prisoner will give up the words they have been keeping, and every word will be entered against them.',
    outcomeLine: 'In {place} the prisoner talks until the words run dry; the truth is no longer a choice they are making.',
    failLine: 'The prisoner gives nothing the room in {place} can use. The ledger records the attempt, and the prisoner keeps what they know.',
    aftermathLine: 'What the prisoner knew is in the ledger now, signed and sealed; {target} leaves {place} with nothing left to trade.',
    failAftermathLine: '{target} still has the words. The ledger records a cost and nothing in {place} worth trading.',
    confirm: 'Collect the truth',
  },
  {
    school: 'jungen',
    method: 'splicing',
    label: 'Splicing',
    outcome: 'transformation',
    lethal: true,
    gore: false,
    reading: "The Officina Generis will take a beast and a human subject and hand back neither; the beast will wear the subject's name.",
    outcomeLine: "The Officina Generis closes its doors. What comes out has a beast's frame, {target}'s name and none of {target}'s objections.",
    failLine: "The Officina's furnace will not take the graft. {target} is carried out breathing and the ledgers are short a mutagen.",
    aftermathLine: '{target} is a name written on something that is not quite a person. {place} will talk about it for a long time.',
    failAftermathLine: "The Officina's door stays shut; {target} walks away whole and {place} has no monster to talk about.",
    confirm: 'Open the Officina',
  },
  {
    school: 'jungen',
    method: 'talk',
    label: 'Talk',
    outcome: 'social_ruin',
    lethal: false,
    gore: false,
    reading: "A calm word in the right ear will loosen {target}'s story.",
    outcomeLine: 'A calm word, a listening face, and {target} lets a little of their own story go.',
    failLine: '{target} hears the flattery for what it is and keeps the story to themselves.',
    aftermathLine: "{target}'s story has a new seam in it; {place} will read the seam before it reads the truth.",
    failAftermathLine: "{target}'s name survives {place} intact. The purse is lighter, and the school is not talking about it.",
    confirm: 'Put the word in',
  },
  {
    school: 'jungen',
    method: 'extort',
    label: 'Extort',
    outcome: 'social_ruin',
    lethal: false,
    gore: false,
    reading: '{target} will pay for silence, and the price will be the first of many.',
    outcomeLine: '{target} pays. The purse is heavier, and {target} has learned what the school already knows about them.',
    failLine: "{target} refuses to be squeezed and walks away. The school's name is one word closer to being spoken aloud.",
    aftermathLine: '{target} is poorer by more than coin; {place} will hear that the debt did not end when the payment did.',
    failAftermathLine: "{target}'s name survives {place} intact. The purse is lighter, and the school is not talking about it.",
    confirm: 'Squeeze the name',
  },
  {
    school: 'jungen',
    method: 'intimidate',
    label: 'Intimidate',
    outcome: 'social_ruin',
    lethal: false,
    gore: false,
    reading: '{target} will be made to understand what happens to people who make this easier than they have to.',
    outcomeLine: '{target} is shown what the school can do and agrees to everything without being asked twice.',
    failLine: 'The threat is spoken and it does not land. {target} walks away braver than before.',
    aftermathLine: '{target} does as they are told now; {place} will see the flinch in them before it sees the reason.',
    failAftermathLine: "{target}'s name survives {place} intact. The purse is lighter, and the school is not talking about it.",
    confirm: 'Make the threat land',
  },
  {
    school: 'jungen',
    method: 'hire_actors',
    label: 'Hire Actors',
    outcome: 'social_ruin',
    lethal: false,
    gore: false,
    reading: "Hired mouths will tell {target}'s neighbours a story until it sounds like their own memory.",
    outcomeLine: "The hired mouths tell the story with straight faces. By dusk {target}'s neighbours are repeating it as if they had been there.",
    failLine: 'The hired players are recognised for what they are. The story about {target} never leaves the tavern where they told it.',
    aftermathLine: "{target}'s neighbours have a story with no author; {place} will repeat it long after the actors have been paid.",
    failAftermathLine: "{target}'s name survives {place} intact. The purse is lighter, and the school is not talking about it.",
    confirm: 'Hire the play',
  },
  {
    school: 'jungen',
    method: 'destroy_character',
    label: 'Destroy Character',
    outcome: 'social_ruin',
    lethal: false,
    gore: false,
    reading: "{target}'s name will be broken, in public, until {place} cannot hear it without a smirk or a curse.",
    outcomeLine: 'The name goes round {place} until it is not a name any more — only a word for something ridiculous and spoiled.',
    failLine: 'The attack on the name does not hold; {target} answers it well and walks out with a reputation sharper than before.',
    aftermathLine: '{target} keeps the name, but {place} has decided what it means. The next creditor and the next lover will have heard.',
    failAftermathLine: "{target}'s name survives {place} intact. The purse is lighter, and the school is not talking about it.",
    confirm: 'Break the name',
  },
];

/** The methods each school may own, in the order the ledger lists them. */
export const WITNESS_METHODS: Readonly<Record<WitnessSchool, readonly WitnessMethod[]>> = {
  madchen: SPECS.filter((s) => s.school === 'madchen').map((s) => s.method),
  jungen: SPECS.filter((s) => s.school === 'jungen').map((s) => s.method),
};

/** Every authored row, for a UI that wants to table them (read-only). */
export const WITNESS_METHOD_SPECS: readonly WitnessMethodSpec[] = SPECS;

/** The row for one school × method; null when the other school owns the method. */
export function witnessMethodSpec(school: WitnessSchool, method: WitnessMethod): WitnessMethodSpec | null {
  return SPECS.find((s) => s.school === school && s.method === method) ?? null;
}

/**
 * May the stage drive the bloodlust wound ladder for this deed?
 * True only for the Mädchen's own blade work. Use spec.outcome for everything else.
 */
export function witnessGoreAllowed(school: WitnessSchool, method: WitnessMethod): boolean {
  return witnessMethodSpec(school, method)?.gore === true;
}

function clean(value: string | undefined | null): string {
  return typeof value === 'string' ? value.trim() : '';
}

function fillLine(
  template: string,
  vars: { target: string; actor: string; place: string; relation: string }
): string {
  return template.replace(/\{(target|actor|place|relation)\}/g, (_match, key: string) => vars[key as keyof typeof vars]);
}

/** 'Livia Vex (the consort)' — the name the stage prints, with the relation the player knows. */
export function witnessFaceLine(face: WitnessFace): string {
  const name = clean(face.name);
  const relation = clean(face.relation);
  return relation ? name + ' (' + relation + ')' : name;
}

/** The roll call of who saw it: trimmed, de-duplicated, blanks dropped, each with its role in parentheses. */
export function witnessRoster(witnesses: readonly WitnessBystander[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const witness of witnesses ?? []) {
    const name = clean(witness?.name);
    if (!name) continue;
    const role = clean(witness?.role);
    const entry = role ? name + ' (' + role + ')' : name;
    if (seen.has(entry)) continue;
    seen.add(entry);
    out.push(entry);
  }
  return out;
}

/** 'the yard (the girls at drill)' — the roll call of who saw it as one line. */
export function witnessWitnessLine(witnesses: readonly WitnessBystander[]): string {
  return witnessRoster(witnesses).join(', ');
}

/**
 * The witness beat for one deed, or null when there is nothing to witness:
 * an unnamed face, an unnamed actor, no place, or no one standing close enough to see it.
 * Pure — call it before the engine write for the pre-commitment and again after it
 * with the real success flag and the state-read aftermath line for the stage.
 */
export function buildWitnessBeat(input: WitnessDeedInput): WitnessBeat | null {
  const spec = witnessMethodSpec(input.school, input.method);
  if (!spec) return null;

  const actorName = clean(input.actorName);
  const targetId = clean(input.target?.id);
  const targetName = clean(input.target?.name);
  const targetRelation = clean(input.target?.relation);
  const place = clean(input.place);
  if (!actorName || !targetId || !targetName || !place) return null;

  const rollCall = witnessRoster(input.witnesses ?? []);
  if (rollCall.length === 0) return null;
  const witnessLine = rollCall.join(', ');

  const success = input.success !== false;
  const face: WitnessFace = { id: targetId, name: targetName };
  if (targetRelation) face.relation = targetRelation;

  const vars = {
    target: targetName,
    actor: actorName,
    place,
    relation: targetRelation || RELATION_FALLBACK,
  };
  const reading = fillLine(spec.reading, vars);
  const outcomeLine = fillLine(success ? spec.outcomeLine : spec.failLine, vars);
  const authoredAftermath = success ? spec.aftermathLine : spec.failAftermathLine;
  const callerAftermath = clean(input.aftermath);
  const aftermathLine = callerAftermath || fillLine(authoredAftermath, vars);
  const kicker = WITNESS_KICKER[input.school];
  const body =
    reading +
    ' Marked: ' +
    witnessFaceLine(face) +
    '. Seen by ' +
    witnessLine +
    '. ' +
    actorName +
    ' will answer for it — and nothing is written until you confirm.';

  return {
    school: input.school,
    method: input.method,
    label: spec.label,
    outcome: spec.outcome,
    lethal: spec.lethal,
    gore: spec.gore,
    success,
    face,
    witnesses: rollCall,
    witnessLine,
    kicker,
    preCommitment: {
      title: spec.label + ' — ' + targetName,
      kicker,
      body,
      confirmLabel: spec.confirm,
      cancelLabel: WITNESS_CANCEL_LABEL,
    },
    outcomeLine,
    aftermathLine,
  };
}
