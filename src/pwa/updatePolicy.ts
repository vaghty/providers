/**
 * When the update banner stops taking no for an answer.
 *
 * `registerType: 'prompt'` hands the user control, which is right for a booking
 * flow — but it has a failure mode: someone who always taps «بعداً» keeps running
 * a months-old bundle against an API that has moved on, and the resulting bugs
 * are undebuggable because the client is a version nobody is looking at.
 *
 * So the prompt is polite twice and then insistent. Pure functions here; the
 * storage read/write lives in `storage.ts` and the rendering in `UpdatePrompt.tsx`.
 */

/** Persisted across reloads — the whole point is to survive the user ignoring us. */
export interface UpdateNagState {
  /** How many times the user has dismissed this update prompt. */
  dismissals: number;
  /** Epoch ms of the first time an update was offered, or null if never. */
  firstOfferedAt: number | null;
}

export const EMPTY_NAG_STATE: UpdateNagState = {
  dismissals: 0,
  firstOfferedAt: null,
};

const MAX_DISMISSALS = 3;
const MAX_DEFERRAL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Whether the user may still dismiss the banner.
 *
 * Returns false once they have declined three times or deferred for a week,
 * whichever comes first — at which point the banner stays put until they update.
 */
export function isUpdateDismissible(
  state: UpdateNagState,
  now: number,
): boolean {
  if (state.dismissals >= MAX_DISMISSALS) return false;
  if (state.firstOfferedAt !== null && now - state.firstOfferedAt >= MAX_DEFERRAL_MS) {
    return false;
  }
  return true;
}

/** Records a dismissal, seeding `firstOfferedAt` if this is the first one. */
export function recordDismissal(
  state: UpdateNagState,
  now: number,
): UpdateNagState {
  return {
    dismissals: state.dismissals + 1,
    firstOfferedAt: state.firstOfferedAt ?? now,
  };
}

/**
 * Stamps the moment an update was first offered, so the 7-day clock starts even
 * if the user never interacts with the banner at all.
 */
export function markOffered(state: UpdateNagState, now: number): UpdateNagState {
  if (state.firstOfferedAt !== null) return state;
  return { ...state, firstOfferedAt: now };
}
