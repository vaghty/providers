import { describe, expect, it } from 'vitest';
import { lttb, type SeriesPoint } from '@/domain/downsample';

const series = (ys: number[]): SeriesPoint[] =>
  ys.map((y, x) => ({ x, y }));

describe('lttb', () => {
  it('returns the input untouched when it already fits', () => {
    const points = series([1, 2, 3]);
    expect(lttb(points, 10)).toEqual(points);
  });

  it('does not hand back the caller its own array', () => {
    // Callers treat the result as theirs — sorting it must not reorder the
    // series the chart is still holding.
    const points = series([1, 2, 3]);
    expect(lttb(points, 10)).not.toBe(points);
  });

  it('returns exactly the requested number of points', () => {
    const points = series(Array.from({ length: 365 }, (_, i) => i % 7));
    expect(lttb(points, 40)).toHaveLength(40);
  });

  it('always keeps the first and last point', () => {
    const points = series(Array.from({ length: 100 }, (_, i) => i));
    const out = lttb(points, 12);
    expect(out[0]).toEqual(points[0]);
    expect(out[out.length - 1]).toEqual(points[99]);
  });

  it('keeps a lone spike that every-Nth sampling would drop', () => {
    // The whole reason this is LTTB and not `filter((_, i) => i % n === 0)`.
    // The spike sits at index 47 — deliberately not a multiple of anything
    // the bucketing would land on.
    const ys = Array.from({ length: 200 }, () => 10);
    ys[47] = 900;
    const out = lttb(series(ys), 20);

    expect(out.some((point) => point.x === 47 && point.y === 900)).toBe(true);
  });

  it('keeps both a peak and a trough in the same series', () => {
    const ys = Array.from({ length: 200 }, () => 50);
    ys[30] = 400;
    ys[160] = -400;
    const out = lttb(series(ys), 24);

    expect(out.some((point) => point.y === 400)).toBe(true);
    expect(out.some((point) => point.y === -400)).toBe(true);
  });

  it('preserves ascending x order', () => {
    const points = series(Array.from({ length: 300 }, (_, i) => Math.sin(i)));
    const out = lttb(points, 50);
    const xs = out.map((point) => point.x);
    for (let i = 1; i < xs.length; i++) {
      expect(xs[i]).toBeGreaterThan(xs[i - 1] as number);
    }
  });

  it('degrades to a copy rather than throwing below three buckets', () => {
    const points = series([5, 6, 7, 8]);
    expect(lttb(points, 2)).toEqual(points);
    expect(lttb(points, 0)).toEqual(points);
  });

  it('handles an empty series', () => {
    expect(lttb([], 10)).toEqual([]);
  });

  it('survives a threshold one below the series length', () => {
    // The bucket arithmetic divides by (maxOut - 2) and indexes with
    // Math.floor; an off-by-one here reads points[length] as undefined and
    // throws on `.y`. Cheap to pin, and invisible until a specific range.
    const points = series(Array.from({ length: 10 }, (_, i) => i));
    expect(lttb(points, 9)).toHaveLength(9);
  });
});
