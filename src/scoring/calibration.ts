/**
 * Tap delay in ms from tapping along to clicks: the median offset, ignoring the
 * first four clicks. Null if fewer than six clicks got a tap.
 */
export function calibrationLatency(clicks: number[], taps: number[]): number | null {
  const offs: number[] = [];
  clicks.forEach((c, i) => {
    if (i < 4) return;
    let best: number | null = null;
    for (const t of taps) { const d = t - c; if (Math.abs(d) < 0.25 && (best === null || Math.abs(d) < Math.abs(best))) best = d; }
    if (best !== null) offs.push(best);
  });
  if (offs.length < 6) return null;
  offs.sort((a, b) => a - b);
  const med = offs[Math.floor(offs.length / 2)];
  return Math.max(0, Math.min(250, Math.round(med * 1000)));
}
