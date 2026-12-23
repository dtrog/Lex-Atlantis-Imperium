/**
 * The Barker's Box — the praeco's voice over the sand.
 *
 * Every line in the feed is derived from the bout's *structured* visual event
 * stream (`CombatVisualEvent[]`), never from the engine's log strings. The fold
 * is pure: the same `(combat, campaign, events, interventions, card)` tuple
 * always produces a byte-identical feed, which keeps the panel deterministic
 * across re-renders, `structuredClone`s and save reloads.
 *
 * Line choice uses the repo's FNV-1a hash (`hashString`), injected through
 * `hashString32` below so the module graph stays one-way (`arenaBarker →
 * beastLabEngine → types`). No `Math.random()`, no `Date.now()`.
 */
import { hashString } from './beastLabEngine';
import type { BoutNarrativeInput, CombatVisualEvent } from './types';

/** The three voices of the bowl. */
export type BarkerSpeaker = 'praeco' | 'crowd' | 'imperator';

/** The beats a bout can produce. */
export type BarkerBeatKind =
  | 'card_open'
  | 'first_blood'
  | 'big_hit'
  | 'combo'
  | 'near_death'
  | 'comeback'
  | 'lull'
  | 'kill'
  | 'finisher'
  | 'mercy'
  | 'mercy_refused'
  | 'humiliation'
  | 'card_close';

/** One line of commentary. `id` is a stable React key. */
export interface BarkerBeat {
  /** `barker_${turn}_${seq}_${kind}` — stable across renders. */
  id: string;
  kind: BarkerBeatKind;
  speaker: BarkerSpeaker;
  turn: number;
  seq: number;
  text: string;
  /** 0 card_open … 10 finisher / card_close. */
  priority: number;
}

/** The 4 lines the panel shows (last N of the feed). */
export const VISIBLE_BARKER_LINES = 4;

/** FNV-1a, uint32 — the repo's hash, reused so line choice is deterministic. */
const hashString32 = (value: string): number => hashString(value);

const PRIORITY: Record<BarkerBeatKind, number> = {
  card_open: 0,
  lull: 1,
  comeback: 2,
  big_hit: 3,
  combo: 4,
  near_death: 5,
  mercy: 6,
  mercy_refused: 7,
  humiliation: 8,
  first_blood: 8,
  kill: 9,
  finisher: 10,
  card_close: 10,
};

/**
 * Which voice owns a beat. The mob answers on the beats it owns (`lull`,
 * `kill`, `mercy`), the throne only closes the card, the praeco owns the open,
 * first blood and the finisher, and the middle beats rotate one line in three
 * to the crowd by hash so the feed never reads like one man talking.
 */
const FIXED_SPEAKERS: Partial<Record<BarkerBeatKind, BarkerSpeaker>> = {
  card_open: 'praeco',
  first_blood: 'praeco',
  finisher: 'praeco',
  lull: 'crowd',
  kill: 'crowd',
  mercy: 'crowd',
  mercy_refused: 'crowd',
  humiliation: 'crowd',
  card_close: 'imperator',
};

function speakerFor(kind: BarkerBeatKind, seq: number): BarkerSpeaker {
  const fixed = FIXED_SPEAKERS[kind];
  if (fixed) return fixed;
  // One middle beat in three belongs to the mob's answering roar.
  return hashString32(`${kind}|${seq}`) % 24 < 8 ? 'crowd' : 'praeco';
}

type SpeakerPools = Partial<Record<BarkerSpeaker, readonly string[]>>;

/**
 * Line pools. Every `(kind, speaker)` combination the rotation can reach holds
 * at least three lines, so `hash % pool.length` never degenerates to one voice.
 */
const LINES: Record<BarkerBeatKind, SpeakerPools> = {
  card_open: {
    praeco: [
      'Citizens of Neo-Roma — the sand is swept and the blood is owed. Watch!',
      'Hear me, tiers: the card is open, and the mob decides what it is worth.',
      'Gates open, marble wet, and the house has sent its offering. Begin!',
    ],
  },
  first_blood: {
    praeco: [
      'First blood! {fighter} writes the opening line in red.',
      'There it is — first blood, and the tiers are already on their feet.',
      'Blood on the marble! The card has found its voice in {fighter}.',
    ],
    crowd: [
      'First blood! The mob answers with one hungry roar.',
      'Blood! Blood! Ten thousand throats stamp for more of it.',
      'A wound opens, and the whole cavea opens with it.',
    ],
  },
  big_hit: {
    praeco: [
      'Oh, that one landed! {target} folds around the blow!',
      'A thunderous strike — the front rows are wearing the sand now.',
      'Bones and brass! That is the sound the crowd pays for.',
    ],
    crowd: [
      'A great roar rolls around the cavea at the sound of that hit.',
      'The tiers leap as one — the sand sprays into the first rows.',
      'The mob howls approval: that was a strike worth the ticket.',
    ],
  },
  combo: {
    praeco: [
      'A chained strike — the elements answer the blade!',
      'One-two, and the second carries the lightning. Beautiful, vicious work!',
      'That is a combination, citizens, and the sand has learned it.',
    ],
    crowd: [
      'The mob is on its feet — that combination was worth the whole card.',
      'A wall of sound answers the chained blow.',
      'The tiers clap the rhythm of the combo back at the sand.',
    ],
  },
  near_death: {
    praeco: [
      '{target} is swaying — one more blow and the sand takes them.',
      'Look at the knees! {target} is a single breath from the marble.',
      'The mob smells the end — {target} is barely standing.',
    ],
    crowd: [
      'The cavea holds its breath as {target} wobbles on the sand.',
      'A hush, then a hungry murmur — the mob can smell it.',
      'The tiers lean forward. They know what a swaying fighter means.',
    ],
  },
  comeback: {
    praeco: [
      'And they mend! {fighter} drags themselves back from the brink!',
      'A breath, a brace, and {fighter} is still in this card!',
      'The sand tries to take them and the house refuses!',
    ],
    crowd: [
      'The mob roars its disbelief — the fallen one stands again.',
      'A defiant cheer rolls round the tiers as the fighter rises.',
      'The cavea applauds the stubbornness of the doomed.',
    ],
  },
  lull: {
    crowd: [
      'The mob begins to talk among itself — this is not yet a show.',
      'A low, bored rumble rolls around the cavea.',
      'Feet shuffle in the tiers; someone shouts for blood, or a refund.',
    ],
    praeco: [
      'Nothing, citizens? The praeco sells you a card, not a nap.',
      'A quiet turn — the marble waits, and the mob grows restless.',
      'Hold, hold — the sand is only teasing. Strike, damn you!',
    ],
  },
  kill: {
    crowd: [
      'A body drops! The mob screams its delight at the marble.',
      'Down! The cavea erupts and the sand drinks deep.',
      'One fighter kneels to the mob, and does not rise.',
    ],
    praeco: [
      'The sand has taken its due — {target} will not rise.',
      'A kill, citizens! The praeco counts it with the rest of the toll.',
      'And there it ends — one more name for the Libitinarius.',
    ],
  },
  finisher: {
    praeco: [
      'MORS! {target} was finished — the mob will quote this for cycles.',
      'A merciless finish! The whole bowl is on its feet for that.',
      'The final stroke lands and the tiers roar the execution back.',
    ],
    crowd: [
      'The mob bellows for the execution and gets exactly what it paid for.',
      'A single, brutal end — the cavea will remember the sound.',
      'The tiers thunder; the sand is satisfied.',
    ],
  },
  mercy: {
    crowd: [
      'The mob sees the open hand and grudgingly respects it.',
      'A moment of mercy — some in the tiers clap, others spit.',
      'The thumbs turn up, and the cavea lets out a restless sigh.',
    ],
    praeco: [
      'Spared! The sovereign stays the blow, and the mob must swallow it.',
      'A life given back to the sand — the praeco notes it in the ledger.',
      'Mercy, citizens. Do not expect it twice.',
    ],
  },
  mercy_refused: {
    crowd: [
      'The thumbs turn down — the mob gets its execution.',
      'A verdict like a gate closing, and the cavea howls its approval.',
      'No mercy on the marble — the tiers drink it down.',
    ],
    praeco: [
      'The thumbs are turned. The body is the Imperium\u2019s to keep.',
      'Denied! The praeco has seen mercy sold cheap before; not today.',
      'A finish without quarter — the marble records it.',
    ],
  },
  humiliation: {
    crowd: [
      'The tiers roar with laughter — {target} has become the jest of the age!',
      'A pacifier and a pram! The mob howls until its ribs ache!',
      'No blood on the sand, only tears of laughter from ten thousand witnesses!',
    ],
    praeco: [
      'The thumbs turn to mockery! Citizens, behold the nursery of champions!',
      'No corpse for the Libitinarius — only a legend in a diaper.',
      'The mob mocks and the sand forgives: a humiliation, by the sovereign\u2019s grace!',
    ],
  },
  card_close: {
    imperator: [
      'The Imperator watches the sand settle, and says nothing at all.',
      'The Imperator lifts two fingers. The card is closed.',
      'The Imperator weighs the coin against the crowd, and nods once.',
    ],
  },
};

interface LineContext {
  fighter: string;
  target: string;
}

const fillLine = (template: string, ctx: LineContext): string =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key === 'fighter' ? ctx.fighter : key === 'target' ? ctx.target : match
  );

function pickLine(
  kind: BarkerBeatKind,
  speaker: BarkerSpeaker,
  key: string,
  seq: number,
  ctx: LineContext
): string {
  const pools = LINES[kind];
  const pool = pools[speaker] ?? pools.praeco ?? pools.crowd ?? pools.imperator ?? [''];
  const template = pool[hashString32(`${kind}|${speaker}|${key}|${seq}`) % pool.length];
  return fillLine(template, ctx);
}

/** Events in fold order: turn, then sequence, then arrival index (stable). */
function orderedEvents(events: readonly CombatVisualEvent[]): CombatVisualEvent[] {
  return events
    .map((event, index) => ({ event, index }))
    .sort((a, b) => {
      if (a.event.turn !== b.event.turn) return a.event.turn - b.event.turn;
      if (a.event.seq !== b.event.seq) return a.event.seq - b.event.seq;
      return a.index - b.index;
    })
    .map((entry) => entry.event);
}

/**
 * Pure fold of the bout's event stream into ordered beats. One pass, no state.
 *
 * Rules:
 * - `card_open` is synthetic at index 0; `card_close` is synthetic when the
 *   phase is terminal.
 * - `first_blood` fires once, on the first damaging hit.
 * - `big_hit` on `damage ≥ 20` or a flank/AoE strike; `combo` on a combo event.
 * - `near_death` when a tracked target crosses below 25 % of its max HP;
 *   `finisher` when a kill lands on a target already below 20 %.
 * - `lull` once per completed damage-free turn, at most once every two turns.
 * - `kill`/`finisher` always precede `card_close`; `mercy`/`mercy_refused` come
 *   from the recorded thumbs (`combat.spectacleVerdict`).
 */
export function deriveBoutBeats(input: BoutNarrativeInput): BarkerBeat[] {
  const { combat, card, events } = input;
  const cardKey = card
    ? `${card.category}:${card.fighter.kind}:${card.fighter.id}`
    : `${combat.missionType}:${combat.nationId}`;
  const ctx: LineContext = {
    fighter: card?.fighter.name || 'the house\u2019s fighter',
    target: card?.victim?.name || 'the opponent',
  };

  const beats: BarkerBeat[] = [];
  let seq = 0;
  const push = (kind: BarkerBeatKind, turn: number): void => {
    const speaker = speakerFor(kind, seq);
    beats.push({
      id: `barker_${turn}_${seq}_${kind}`,
      kind,
      speaker,
      turn,
      seq,
      text: pickLine(kind, speaker, cardKey, seq, ctx),
      priority: PRIORITY[kind],
    });
    seq += 1;
  };

  push('card_open', 1);

  const maxHpByUnit = new Map<string, number>();
  const hpEstimate = new Map<string, number>();
  for (const unit of combat.units) {
    const maxHp = Math.max(1, unit.maxHp);
    maxHpByUnit.set(unit.id, maxHp);
    hpEstimate.set(unit.id, maxHp);
  }

  const killedUnits = new Set<string>();
  let firstBloodFired = false;
  let currentTurn: number | null = null;
  let turnHadDamage = false;
  let lastLullTurn = Number.NEGATIVE_INFINITY;

  const finalizeTurn = (turn: number): void => {
    if (turnHadDamage) return;
    if (turn - lastLullTurn < 2) return;
    push('lull', turn);
    lastLullTurn = turn;
  };

  const registerKill = (unitId: string | undefined, turn: number, knownBefore?: number): void => {
    if (!unitId) return;
    if (killedUnits.has(unitId)) return;
    killedUnits.add(unitId);
    const maxHp = maxHpByUnit.get(unitId) ?? 0;
    const before = knownBefore ?? hpEstimate.get(unitId) ?? maxHp;
    hpEstimate.set(unitId, 0);
    if (maxHp > 0 && before < maxHp * 0.2) push('finisher', turn);
    else push('kill', turn);
  };

  for (const event of orderedEvents(events)) {
    if (currentTurn === null) {
      currentTurn = event.turn;
      turnHadDamage = false;
    } else if (event.turn !== currentTurn) {
      finalizeTurn(currentTurn);
      currentTurn = event.turn;
      turnHadDamage = false;
    }

    const damage = Math.max(0, event.damage ?? 0);
    switch (event.kind) {
      case 'hit': {
        if (damage > 0) {
          turnHadDamage = true;
          if (!firstBloodFired) {
            firstBloodFired = true;
            push('first_blood', event.turn);
          }
          if (damage >= 20 || event.isFlank || event.isAoE) push('big_hit', event.turn);
          const targetId = event.targetUnitId;
          if (targetId) {
            const maxHp = maxHpByUnit.get(targetId) ?? 0;
            const before = hpEstimate.get(targetId) ?? maxHp;
            const after = Math.max(0, before - damage);
            if (maxHp > 0 && after <= maxHp * 0.25 && before > maxHp * 0.25) {
              push('near_death', event.turn);
            }
            hpEstimate.set(targetId, after);
            if (event.defeated) registerKill(targetId, event.turn, before);
          }
        }
        break;
      }
      case 'combo': {
        turnHadDamage = true;
        push('combo', event.turn);
        break;
      }
      case 'heal':
      case 'shield': {
        const healedId = event.targetUnitId ?? event.unitId;
        const maxHp = maxHpByUnit.get(healedId) ?? 0;
        const current = hpEstimate.get(healedId) ?? maxHp;
        if (maxHp > 0 && current < maxHp * 0.4) push('comeback', event.turn);
        break;
      }
      case 'defeat': {
        registerKill(event.unitId, event.turn);
        break;
      }
      default:
        break;
    }
  }

  // Only a *completed* turn can be a lull: the newest turn group is still being
  // written to while the bout is live, so it is judged only once the engine has
  // advanced past it (or the card has settled).
  const terminal = combat.phase === 'victory' || combat.phase === 'defeat';
  if (currentTurn !== null && (terminal || combat.turn > currentTurn)) {
    finalizeTurn(currentTurn);
  }

  if (combat.spectacleVerdict === 'spare') push('mercy', combat.turn);
  else if (combat.spectacleVerdict === 'slay') push('mercy_refused', combat.turn);
  else if (combat.spectacleVerdict === 'humiliate') push('humiliation', combat.turn);

  if (combat.phase === 'victory' || combat.phase === 'defeat') push('card_close', combat.turn);

  return beats;
}

/**
 * Curated feed: beat selection + no-adjacent-repeat + cap.
 *
 * A beat whose kind repeats the previously emitted beat is dropped, except a
 * `kill`/`finisher` pair (the actual death may follow the killing blow by one
 * event). Identical adjacent text is dropped as well. `maxLines` truncates by
 * *lowest priority first*, preserving the surviving order.
 */
export function barkerLines(
  input: BoutNarrativeInput,
  opts?: { maxLines?: number }
): BarkerBeat[] {
  const maxLines = Math.max(1, Math.floor(opts?.maxLines ?? VISIBLE_BARKER_LINES));
  const curated: BarkerBeat[] = [];

  for (const beat of deriveBoutBeats(input)) {
    const previous = curated[curated.length - 1];
    if (previous) {
      if (previous.text === beat.text) continue;
      if (previous.kind === beat.kind) {
        const deathPair =
          (previous.kind === 'kill' && beat.kind === 'finisher') ||
          (previous.kind === 'finisher' && beat.kind === 'kill');
        if (!deathPair) continue;
      }
    }
    curated.push(beat);
  }

  if (curated.length <= maxLines) return curated;

  const kept = curated
    .map((beat, index) => ({ beat, index }))
    .sort((a, b) => {
      if (a.beat.priority !== b.beat.priority) return b.beat.priority - a.beat.priority;
      return b.index - a.index;
    })
    .slice(0, maxLines)
    .sort((a, b) => a.index - b.index)
    .map((entry) => entry.beat);

  return kept;
}
