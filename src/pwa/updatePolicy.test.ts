import { describe, expect, it } from 'vitest';
import {
  EMPTY_NAG_STATE,
  isUpdateDismissible,
  markOffered,
  recordDismissal,
} from '@/pwa/updatePolicy';

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

describe('isUpdateDismissible', () => {
  it('lets the user defer at first', () => {
    expect(isUpdateDismissible(EMPTY_NAG_STATE, NOW)).toBe(true);
  });

  it('stops taking no for an answer after three dismissals', () => {
    const state = { dismissals: 3, firstOfferedAt: NOW };
    expect(isUpdateDismissible(state, NOW)).toBe(false);
  });

  it('stops taking no for an answer after a week of deferral', () => {
    // Guards against the other failure mode: someone who never touches the
    // banner at all, and so never accumulates dismissals, running a stale
    // bundle indefinitely against an API that has moved on.
    const state = { dismissals: 1, firstOfferedAt: NOW - 7 * DAY };
    expect(isUpdateDismissible(state, NOW)).toBe(false);

    const stillFresh = { dismissals: 1, firstOfferedAt: NOW - 6 * DAY };
    expect(isUpdateDismissible(stillFresh, NOW)).toBe(true);
  });
});

describe('recordDismissal', () => {
  it('counts up and seeds the deferral clock on the first dismissal', () => {
    const first = recordDismissal(EMPTY_NAG_STATE, NOW);
    expect(first).toEqual({ dismissals: 1, firstOfferedAt: NOW });
  });

  it('keeps the original offer time on later dismissals', () => {
    const later = recordDismissal({ dismissals: 1, firstOfferedAt: NOW }, NOW + DAY);
    expect(later).toEqual({ dismissals: 2, firstOfferedAt: NOW });
  });
});

describe('markOffered', () => {
  it('starts the clock the first time an update is offered', () => {
    expect(markOffered(EMPTY_NAG_STATE, NOW).firstOfferedAt).toBe(NOW);
  });

  it('never restarts the clock, so a new build cannot reset the deadline', () => {
    const state = { dismissals: 0, firstOfferedAt: NOW };
    expect(markOffered(state, NOW + 5 * DAY)).toBe(state);
  });
});
