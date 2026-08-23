/**
 * Largest-Triangle-Three-Buckets, for drawing a long series into a short SVG.
 *
 * ── WHY DOWNSAMPLE AT ALL ─────────────────────────────────────────────────
 *
 * A year of daily stats is 365 points. The chart it is drawn into is about
 * 340 CSS pixels wide on the phone this dashboard is actually used on. That
 * is more path commands than there are pixels to put them on: every one of
 * them is parsed, transformed and rasterised to produce a line that could not
 * possibly show them apart. The cost is paid on every re-render, on the
 * mid-range Android behind a salon counter.
 *
 * ── WHY NOT EVERY-NTH ─────────────────────────────────────────────────────
 *
 * Taking every 5th point is one line of code and it is wrong here. The thing
 * a salon owner opens this screen to find is the spike — the Thursday before
 * Nowruz, the week they ran a promotion, the day everything stopped. A spike
 * is one point. Every-Nth keeps it only if the spike happens to land on a
 * multiple of N, so the chart silently deletes the information the screen
 * exists to convey, and does so differently each time the range changes.
 *
 * LTTB instead picks, from each bucket, the point forming the largest
 * triangle with its neighbours — which is a direct measure of how much a
 * point changes the shape of the line. Extremes win that contest, so peaks
 * and troughs survive and flat stretches collapse, which is exactly the
 * trade a reader of this chart wants made.
 *
 * First and last points are always kept: they anchor the line to the range
 * the header claims to be showing.
 */

export interface SeriesPoint {
  /** X in the series' own units — an index, not a pixel. */
  readonly x: number;
  readonly y: number;
}

/**
 * @param points  the full series, already in ascending x order
 * @param maxOut  how many points to keep; typically the chart's pixel width
 */
export function lttb<T extends SeriesPoint>(
  points: readonly T[],
  maxOut: number,
): T[] {
  // Nothing to do: fewer points than buckets, or a threshold so small that
  // "first and last" is already the whole answer. Returning a copy rather
  // than the input keeps the return type honest — callers may sort it.
  if (maxOut >= points.length || maxOut < 3) {
    return points.slice();
  }

  const first = points[0];
  const lastPoint = points[points.length - 1];
  // Narrowing, not defence: the length checks above already guarantee both,
  // but `noUncheckedIndexedAccess` cannot see that and a non-null assertion
  // would suppress the check rather than satisfy it.
  if (!first || !lastPoint) return points.slice();

  const out: T[] = [first];
  // Every bucket but the first and last point, which are reserved.
  const bucketSize = (points.length - 2) / (maxOut - 2);
  let previous = 0;

  for (let i = 0; i < maxOut - 2; i++) {
    // The average of the NEXT bucket stands in for "where the line is
    // heading". Using the next bucket's average rather than its first point
    // is what makes the choice robust to noise in the neighbour.
    const nextStart = Math.floor((i + 1) * bucketSize) + 1;
    const nextEnd = Math.min(
      Math.floor((i + 2) * bucketSize) + 1,
      points.length,
    );
    let avgX = 0;
    let avgY = 0;
    const nextCount = nextEnd - nextStart;
    for (let j = nextStart; j < nextEnd; j++) {
      const point = points[j];
      if (!point) continue;
      avgX += point.x;
      avgY += point.y;
    }
    // The final bucket can be empty when the series divides unevenly; fall
    // back to the last point so the triangle still has a third vertex.
    if (nextCount > 0) {
      avgX /= nextCount;
      avgY /= nextCount;
    } else {
      avgX = lastPoint.x;
      avgY = lastPoint.y;
    }

    const rangeStart = Math.floor(i * bucketSize) + 1;
    const rangeEnd = Math.floor((i + 1) * bucketSize) + 1;

    const anchor = points[previous] ?? first;
    const anchorX = anchor.x;
    const anchorY = anchor.y;

    let best: T | undefined;
    let bestIndex = rangeStart;
    let bestArea = -1;
    for (let j = rangeStart; j < rangeEnd; j++) {
      const candidate = points[j];
      if (!candidate) continue;
      // Twice the triangle's area via the cross product. The factor of two
      // and the absolute value are both monotonic, so dropping the halving
      // changes nothing about which point wins.
      const area = Math.abs(
        (anchorX - avgX) * (candidate.y - anchorY) -
          (anchorX - candidate.x) * (avgY - anchorY),
      );
      if (area > bestArea) {
        bestArea = area;
        best = candidate;
        bestIndex = j;
      }
    }

    // An empty bucket contributes nothing rather than a duplicate point —
    // which is why the output can be shorter than requested for a series
    // that divides very unevenly, and why the tests assert the length for
    // realistic sizes rather than for every size.
    if (best) {
      out.push(best);
      previous = bestIndex;
    }
  }

  out.push(lastPoint);
  return out;
}
