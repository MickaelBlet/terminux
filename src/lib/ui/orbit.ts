// Timing for a segment running clockwise around a w×h rectangle at constant speed,
// drawn as one bar per edge so each bar only animates `transform` (compositor-only).

export type Edge = "top" | "right" | "bottom" | "left";

export interface Track {
  edge: Edge;
  /** Edge length (px). */
  span: number;
  /** Fraction of the cycle the bar spends crossing its edge (enter to fully gone). */
  active: number;
  /** Cycle fraction at which the bar starts entering its edge, in [0, 1). */
  phase: number;
}

/** `seg`: segment length as a fraction of the perimeter. Bar length is `seg * perimeter`. */
export function orbitTracks(w: number, h: number, seg: number): { bar: number; tracks: Track[] } {
  const p = 2 * (w + h);
  if (p <= 0) return { bar: 0, tracks: [] };
  const bar = seg * p;
  const edges: [Edge, number][] = [
    ["top", w],
    ["right", h],
    ["bottom", w],
    ["left", h],
  ];
  let start = 0;
  const tracks = edges.map(([edge, span]) => {
    const phase = ((((start - bar) / p) % 1) + 1) % 1;
    start += span;
    return { edge, span, active: Math.min(1, (span + bar) / p), phase };
  });
  return { bar, tracks };
}
