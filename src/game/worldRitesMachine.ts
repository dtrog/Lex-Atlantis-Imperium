/**
 * W4 — pure confirm/disarm state machine for the Three Dark Verbs panel.
 *
 * The Gutter's Cut is one click. The Sentence and the Whisper are two-step
 * (arm → confirm) because they are irreversible. This module owns that
 * lifecycle with no React, DOM, clock or randomness so it can be unit-tested
 * directly:
 *
 *   idle ──arm(sentence|whisper, key)──▶ armed
 *   armed ──confirm(matching rite+key)──▶ idle + focus request (success reset)
 *   armed ──cancel / Escape────────────▶ idle + focus request
 *   armed ──selection change───────────▶ idle + focus request (auto-disarm)
 *   armed ──armed offer key changes────▶ idle + focus request (auto-disarm)
 *   armed ──other offer / other rite changes──▶ still armed
 *
 * `focus` is a request, not a DOM action: the panel effect reads
 * `state.focus` (its nonce changes on every request, even to the same rite)
 * and returns keyboard focus to the rite's action control. Gutter can never
 * arm — `arm` accepts any `RiteKind` but ignores anything that is not
 * Sentence or Whisper.
 */

export type RiteKind = 'gutter' | 'sentence' | 'whisper';
/** Only these two rites have a second step. */
export type ConfirmRite = 'sentence' | 'whisper';

export interface ArmedRite {
  rite: ConfirmRite;
  /**
   * The exact offer key the player armed against: the Sentence subject id, or
   * `"<rivalId>:<influenceBefore>"` for the Whisper. A different key disarms.
   */
  key: string;
}

/** A pending "put keyboard focus back on the action control" request. */
export interface RiteFocusRequest {
  rite: ConfirmRite;
  /** Monotonic: increments on every request so the same target can be re-focused. */
  nonce: number;
}

export interface WorldRitesMachineState {
  /** The armed two-step rite, or null while idle. */
  armed: ArmedRite | null;
  /** Latest focus-restore request; null until something asks for focus. */
  focus: RiteFocusRequest | null;
  /** Keys last observed by `sync` — used to detect selection / offer moves. */
  selectionKey: string | null;
  sentenceKey: string | null;
  whisperKey: string | null;
}

export interface WorldRitesMachineKeys {
  selectionKey?: string | null;
  sentenceKey?: string | null;
  whisperKey?: string | null;
}

export type WorldRitesMachineEvent =
  | { type: 'arm'; rite: RiteKind; key: string }
  | { type: 'cancel' }
  | { type: 'confirm'; rite: RiteKind; key: string }
  | { type: 'escape' }
  | {
      type: 'sync';
      selectionKey: string | null;
      sentenceKey: string | null;
      whisperKey: string | null;
    };

export function isConfirmRite(value: unknown): value is ConfirmRite {
  return value === 'sentence' || value === 'whisper';
}

/** Initial machine state. Pass the keys of the first render so the first `sync` is a no-op. */
export function createWorldRitesMachineState(
  keys: WorldRitesMachineKeys = {}
): WorldRitesMachineState {
  return {
    armed: null,
    focus: null,
    selectionKey: keys.selectionKey ?? null,
    sentenceKey: keys.sentenceKey ?? null,
    whisperKey: keys.whisperKey ?? null,
  };
}

function nextFocus(state: WorldRitesMachineState, rite: ConfirmRite): RiteFocusRequest {
  return { rite, nonce: (state.focus?.nonce ?? 0) + 1 };
}

function idleWithFocus(
  state: WorldRitesMachineState,
  rite: ConfirmRite,
  patch: Partial<WorldRitesMachineState> = {}
): WorldRitesMachineState {
  return { ...state, ...patch, armed: null, focus: nextFocus(state, rite) };
}

export function worldRitesMachineReducer(
  state: WorldRitesMachineState,
  event: WorldRitesMachineEvent
): WorldRitesMachineState {
  switch (event.type) {
    case 'arm': {
      // Only Sentence and Whisper arm. Gutter is one click; a corrupt/unknown
      // rite and an empty key are ignored rather than arming something useless.
      if (!isConfirmRite(event.rite)) return state;
      if (typeof event.key !== 'string' || event.key.length === 0) return state;
      if (state.armed && state.armed.rite === event.rite && state.armed.key === event.key) {
        return state;
      }
      return { ...state, armed: { rite: event.rite, key: event.key } };
    }

    case 'cancel': {
      if (!state.armed) return state;
      return idleWithFocus(state, state.armed.rite);
    }

    case 'confirm': {
      // A confirm only lands on the exact armed rite + offer key. A stale or
      // mismatched confirm is ignored (it must never fire the engine).
      if (!state.armed) return state;
      if (!isConfirmRite(event.rite)) return state;
      if (state.armed.rite !== event.rite || state.armed.key !== event.key) return state;
      // Success reset: always return to idle, then ask the panel to put focus
      // back on the action control (or the rite container if the offer is gone).
      return idleWithFocus(state, state.armed.rite);
    }

    case 'escape': {
      if (!state.armed) return state;
      return idleWithFocus(state, state.armed.rite);
    }

    case 'sync': {
      const selectionChanged = state.selectionKey !== event.selectionKey;
      const sentenceChanged = state.sentenceKey !== event.sentenceKey;
      const whisperChanged = state.whisperKey !== event.whisperKey;
      if (!selectionChanged && !sentenceChanged && !whisperChanged) return state;

      const next: WorldRitesMachineState = {
        ...state,
        selectionKey: event.selectionKey,
        sentenceKey: event.sentenceKey,
        whisperKey: event.whisperKey,
      };
      if (!state.armed) return next;

      // Auto-disarm when the player picks another entity, or when the offer the
      // confirm was armed against moved (subject gone, rival influence changed,
      // sealed/spent, …). Focus goes back to the action control.
      const armedKeyNow =
        state.armed.rite === 'sentence' ? event.sentenceKey : event.whisperKey;
      if (selectionChanged || armedKeyNow !== state.armed.key) {
        return idleWithFocus(state, state.armed.rite, {
          selectionKey: event.selectionKey,
          sentenceKey: event.sentenceKey,
          whisperKey: event.whisperKey,
        });
      }
      // The other rite's offer moved: this armed confirm is still valid.
      return next;
    }

    default:
      return state;
  }
}

/**
 * DOM ids the panel uses for its focus targets. Shared with the reducer tests
 * so the "focus returns to the action control" contract is nameable without a
 * DOM: `riteActionControlId(uid,'sentence')` is `${uid}-sentence-action`.
 */
export function riteActionControlId(uid: string, rite: RiteKind): string {
  return `${uid}-${rite}-action`;
}

export function riteHeadingId(uid: string, rite: RiteKind): string {
  return `${uid}-${rite}-title`;
}

/** One candidate target, in priority order, for the panel's focus effect. */
export interface RiteFocusTarget {
  /** `action` = the rite's action button; `article` = its container (`tabIndex=-1`). */
  kind: 'action' | 'article';
  id: string;
}

/**
 * Ordered focus targets for a focus request. In the normal case (cancel,
 * Escape, confirm, same-rite campaign move) the requested rite's action
 * control is first. When a selection change auto-disarmed the confirm and the
 * player is now on a DIFFERENT rite, the requested rite is no longer on
 * screen — so the newly selected rite's action control comes next. Finally the
 * rite headings (articles) are the fallback for a successful Sentence whose
 * action control disappeared (the offer became spent/no-subject).
 */
export function riteFocusTargets(
  uid: string,
  requested: ConfirmRite,
  selected: RiteKind | null
): RiteFocusTarget[] {
  const targets: RiteFocusTarget[] = [
    { kind: 'action', id: riteActionControlId(uid, requested) },
  ];
  if (selected && selected !== requested) {
    targets.push({ kind: 'action', id: riteActionControlId(uid, selected) });
  }
  targets.push({ kind: 'article', id: riteHeadingId(uid, requested) });
  if (selected && selected !== requested) {
    targets.push({ kind: 'article', id: riteHeadingId(uid, selected) });
  }
  return targets;
}
