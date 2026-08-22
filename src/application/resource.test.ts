// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import {
  useResource,
  mutate,
  prefetch,
  __resetForTest,
} from '@/application/resource';

beforeEach(() => {
  __resetForTest();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useResource', () => {
  it('fetches data and returns it', async () => {
    const fetcher = vi.fn().mockResolvedValue({ name: 'Sara' });
    const { result } = renderHook(() =>
      useResource('/profile', fetcher),
    );

    // Initially loading
    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();

    await waitFor(() => {
      expect(result.current.data).toEqual({ name: 'Sara' });
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('returns cached data on subsequent mounts without refetching when fresh', async () => {
    const fetcher = vi.fn().mockResolvedValue('hello');

    // First mount: populates cache
    const { result: r1, unmount } = renderHook(() =>
      useResource('/greet', fetcher, { staleMs: 60_000 }),
    );
    await waitFor(() => {
      expect(r1.current.data).toBe('hello');
    });
    unmount();

    // Second mount: cache is fresh (< 60s), no new fetch
    fetcher.mockClear();
    const { result: r2 } = renderHook(() =>
      useResource('/greet', fetcher, { staleMs: 60_000 }),
    );
    expect(r2.current.data).toBe('hello');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('revalidates in the background when staleMs: 0', async () => {
    const fetcher = vi.fn().mockResolvedValue('v1');

    // First fetch
    const { result: r1, unmount } = renderHook(() =>
      useResource('/data', fetcher, { staleMs: 0 }),
    );
    await waitFor(() => {
      expect(r1.current.data).toBe('v1');
    });
    unmount();

    // Second mount: staleMs 0 means always revalidate
    fetcher.mockResolvedValue('v2');
    const { result: r2 } = renderHook(() =>
      useResource('/data', fetcher, { staleMs: 0 }),
    );

    // Should have stale data immediately
    expect(r2.current.data).toBe('v1');

    await waitFor(() => {
      expect(r2.current.data).toBe('v2');
    });

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent requests to the same key', async () => {
    let resolvePromise: (v: string) => void;
    const fetcher = vi.fn().mockImplementation(
      () => new Promise<string>((resolve) => { resolvePromise = resolve; }),
    );

    const { result: r1 } = renderHook(() =>
      useResource('/shared', fetcher),
    );
    const { result: r2 } = renderHook(() =>
      useResource('/shared', fetcher),
    );

    // Only one fetch despite two hooks
    expect(fetcher).toHaveBeenCalledOnce();

    act(() => { resolvePromise!('shared-data'); });

    await waitFor(() => {
      expect(r1.current.data).toBe('shared-data');
      expect(r2.current.data).toBe('shared-data');
    });
  });

  it('does not fetch when enabled is false', async () => {
    const fetcher = vi.fn().mockResolvedValue('nope');
    const { result } = renderHook(() =>
      useResource('/disabled', fetcher, { enabled: false }),
    );

    // Give it a tick to prove nothing fires
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
  });

  it('does not fetch when key is null', async () => {
    const fetcher = vi.fn().mockResolvedValue('nope');
    const { result } = renderHook(() =>
      useResource(null, fetcher),
    );

    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
  });

  it('surfaces errors while preserving undefined data on first failure', async () => {
    const err = new Error('network down');
    const fetcher = vi.fn().mockRejectedValue(err);

    const { result } = renderHook(() =>
      useResource('/fail', fetcher),
    );

    await waitFor(() => {
      expect(result.current.error).toBe(err);
    });

    expect(result.current.data).toBeUndefined();
    expect(result.current.isLoading).toBe(false);
  });
});

describe('mutate', () => {
  it('invalidates entries by prefix so next mount refetches', async () => {
    const fetcher = vi.fn().mockResolvedValue('original');

    const { result: r1, unmount } = renderHook(() =>
      useResource('/api/slots?date=Mon', fetcher, { staleMs: 60_000 }),
    );
    await waitFor(() => {
      expect(r1.current.data).toBe('original');
    });
    unmount();

    // Invalidate everything under /api/slots
    mutate('/api/slots');

    // Next mount should refetch because the entry was deleted
    fetcher.mockResolvedValue('updated');
    const { result: r2 } = renderHook(() =>
      useResource('/api/slots?date=Mon', fetcher, { staleMs: 60_000 }),
    );

    expect(r2.current.isLoading).toBe(true);
    await waitFor(() => {
      expect(r2.current.data).toBe('updated');
    });
  });

  it('does not invalidate entries that do not match the prefix', async () => {
    const f1 = vi.fn().mockResolvedValue('profile');
    const f2 = vi.fn().mockResolvedValue('slots');

    const { unmount: u1 } = renderHook(() =>
      useResource('/profile', f1, { staleMs: 60_000 }),
    );
    const { unmount: u2 } = renderHook(() =>
      useResource('/slots', f2, { staleMs: 60_000 }),
    );

    await waitFor(() => {});
    u1();
    u2();

    // Invalidate only /slots
    mutate('/slots');
    f1.mockClear();

    const { result } = renderHook(() =>
      useResource('/profile', f1, { staleMs: 60_000 }),
    );

    // Profile was not invalidated, so no new fetch
    expect(result.current.data).toBe('profile');
    expect(f1).not.toHaveBeenCalled();
  });
});

describe('prefetch', () => {
  it('populates the cache so useResource finds data immediately', async () => {
    const fetcher = vi.fn().mockResolvedValue('prefetched');

    await act(async () => {
      prefetch('/upcoming', fetcher);
      // Let the microtask resolve
      await new Promise((r) => setTimeout(r, 10));
    });

    const hookFetcher = vi.fn().mockResolvedValue('should not call');
    const { result } = renderHook(() =>
      useResource('/upcoming', hookFetcher, { staleMs: 60_000 }),
    );

    // Data is already there from prefetch
    expect(result.current.data).toBe('prefetched');
    expect(hookFetcher).not.toHaveBeenCalled();
  });

  it('does not refetch if the key is already cached', async () => {
    const f1 = vi.fn().mockResolvedValue('first');
    const f2 = vi.fn().mockResolvedValue('second');

    await act(async () => {
      prefetch('/cached', f1);
      await new Promise((r) => setTimeout(r, 10));
    });

    // Second prefetch is a no-op
    prefetch('/cached', f2);
    expect(f2).not.toHaveBeenCalled();
  });
});