export interface Calibration {
  /** Median tap offset from the click in ms; negative is early. */
  measured: number;
  /** Compensation to apply: never negative, so early tapping still shows in the score. */
  latency: number;
}

/**
 * From tapping along to clicks, ignoring the first four. Null if fewer than six
 * clicks got a tap.
 */
export function calibrate(clicks: number[], taps: number[]): Calibration | null {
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
  const measured = Math.round(med * 1000);
  return { measured, latency: Math.max(0, Math.min(250, measured)) };
}

export function calibrationMessage({ measured, latency }: Calibration): string {
  return measured < 0
    ? `Du tappet i snitt ${-measured} ms foran klikket. Kompensasjonen settes til 0 ms.`
    : `Forsinkelsen er satt til ${latency} ms for denne enheten.`;
}
