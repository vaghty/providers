// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

// Typed rather than a bare `vi.fn()`: an untyped mock returns `any`, which
// makes the module factory below an unsafe return and — more to the point —
// would let this test keep passing if `getAgenda`'s signature changed under
// it. The generic is the contract the hook is being tested against.
const getAgenda =
  vi.fn<
    (from: string, to: string, signal?: AbortSignal) => Promise<unknown>
  >();
vi.mock('@/api/providers', () => ({
  getAgenda: (from: string, to: string, signal?: AbortSignal) =>
    getAgenda(from, to, signal),
}));

import { useAgenda } from '@/features/calendar/useAgenda';
import { __resetForTest } from '@/application/resource';

const AGENDA = {
  from: '2026-08-22',
  to: '2026-08-22',
  reservations: [],
  workingHours: [],
  exceptions: [],
};

beforeEach(() => {
  __resetForTest();
  getAgenda.mockReset();
  getAgenda.mockResolvedValue(AGENDA);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAgenda', () => {
  it('calls B6 once, instead of composing three endpoints', async () => {
    // Until Day 4 this hook fanned out to listReservations + getWorkingHours +
    // listExceptions and stitched the result. That version also paged the
    // reservation list at 100 rows and silently dropped anything past it.
    const { result } = renderHook(() => useAgenda('2026-08-22', '2026-08-22'));

    await waitFor(() => {
      expect(result.current.data).toEqual(AGENDA);
    });
    expect(getAgenda).toHaveBeenCalledTimes(1);
    expect(getAgenda).toHaveBeenCalledWith(
      '2026-08-22',
      '2026-08-22',
      undefined,
    );
  });

  it('issues ONE request when home and calendar mount on the same day', async () => {
    // D4-T15's acceptance criterion. Both screens call this hook; when they
    // want the same range they collide on one cache key, and the second mount
    // is handed the first one's in-flight promise.
    const home = renderHook(() => useAgenda('2026-08-22', '2026-08-22'));
    const calendar = renderHook(() => useAgenda('2026-08-22', '2026-08-22'));

    await waitFor(() => {
      expect(home.result.current.data).toEqual(AGENDA);
      expect(calendar.result.current.data).toEqual(AGENDA);
    });

    expect(getAgenda).toHaveBeenCalledTimes(1);
  });

  it('does NOT share between different ranges', async () => {
    // The other half of the property, and the one that would be a data bug
    // rather than a performance one: a key derived from the caller instead of
    // the request would paint today's bookings onto next month.
    const day = renderHook(() => useAgenda('2026-08-22', '2026-08-22'));
    const month = renderHook(() => useAgenda('2026-08-01', '2026-08-31'));

    await waitFor(() => {
      expect(day.result.current.data).toBeTruthy();
      expect(month.result.current.data).toBeTruthy();
    });

    expect(getAgenda).toHaveBeenCalledTimes(2);
  });

  it('surfaces a failure as a translated string, not a raw error', async () => {
    getAgenda.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useAgenda('2026-08-22', '2026-08-22'));

    await waitFor(() => {
      expect(result.current.error).toBeTruthy();
    });
    expect(typeof result.current.error).toBe('string');
  });
});
