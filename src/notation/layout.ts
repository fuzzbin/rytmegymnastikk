import { METERS } from '../model/meters';
import type { Exercise, Tick } from '../model/types';

export interface SheetOptions {
  compact?: boolean;
  counts?: boolean;
  /** Room for held lengths under the feedback. */
  hold?: boolean;
  feedback?: Feedback | null;
}

export interface Feedback {
  notes: Record<number, { grade: 'perfect' | 'good' | 'ok' | 'miss'; dt: number }>;
  tapTicks: number[];
  hold?: { notes: Record<number, { verdict: 'good' | 'short' | 'long'; points: number; from: number; to: number }> };
}

export interface BarLayout { row: number; x0: number; x1: number; pts: [Tick, number][] }
export interface RowLayout { x0: number; x1: number; bars: number[] }

export interface Layout {
  width: number;
  height: number;
  /** Staff line y. */
  cy: number;
  countsY: number;
  feedbackY: number;
  /** Width reserved for the time signature on the first row. */
  timeSigWidth: number;
  leftPad: number;
  bars: BarLayout[];
  rows: RowLayout[];
  /** Note x positions, indexed by event index. */
  xs: number[];
}

/** Proportional spacing, with bars packed into rows by the available width. */
export function layoutSheet(ex: Exercise, containerWidth: number, o: SheetOptions = {}): Layout {
  const m = METERS[ex.meter];
  const W = Math.max(250, Math.floor(containerWidth || 600));
  const sc = o.compact ? 0.88 : 1;
  const sp = (d: Tick) => (14 + 16 * Math.log2(1 + d / 3)) * sc;
  const nat = ex.barEvents.map((evs) => 16 * sc + evs.reduce((a, e) => a + sp(e.d), 0) + 6);
  const tsW = o.compact ? 32 : 40, lp = 4, rp = 4;

  const rows: number[][] = [];
  let cur: number[] = [], used = 0;
  nat.forEach((w, i) => {
    const avail = W - lp - rp - (rows.length === 0 ? tsW : 0);
    if (cur.length && used + w > avail) { rows.push(cur); cur = []; used = 0; }
    cur.push(i); used += w;
  });
  if (cur.length) rows.push(cur);

  const cy = o.compact ? 46 : 60;
  let h = cy + 24;
  const countsY = h + 12; if (o.counts) h += 24;
  const feedbackY = h + 12; if (o.feedback) h += o.hold ? 64 : 46;

  const layout: Layout = { width: W, height: h, cy, countsY, feedbackY, timeSigWidth: tsW, leftPad: lp, bars: [], rows: [], xs: [] };
  rows.forEach((row, ri) => {
    const tsx = ri === 0 ? tsW : 0;
    const avail = W - lp - rp - tsx;
    const natSum = row.reduce((a, b) => a + nat[b], 0);
    let s = avail / natSum;
    if (ri === rows.length - 1 && rows.length > 1 && s > 1.5) s = 1.5;
    let x = lp + tsx;
    row.forEach((bi) => {
      const bx = x, bw = nat[bi] * s;
      let acc = 12 * sc * s;
      const pts: [Tick, number][] = [];
      ex.barEvents[bi].forEach((e) => {
        const nx = bx + acc + 5;
        layout.xs[e.idx] = nx;
        pts.push([e.pos, nx]);
        acc += sp(e.d) * s;
      });
      pts.push([m.bar, bx + bw - 6]);
      layout.bars[bi] = { row: ri, x0: bx, x1: bx + bw, pts };
      x += bw;
    });
    // Within a line, a bar ends where the next one's first note is, so the
    // playhead crosses the barline at an even pace instead of jumping.
    row.slice(1).forEach((bi) => {
      const prev = layout.bars[bi - 1].pts;
      prev[prev.length - 1][1] = layout.bars[bi].pts[0][1];
    });
    layout.rows.push({ x0: lp, x1: x, bars: row });
  });
  return layout;
}

export function tickToX(layout: Layout, ex: Exercise, tick: number): { row: number; x: number } | null {
  const m = METERS[ex.meter];
  const b = Math.floor(tick / m.bar);
  const B = layout.bars[b];
  if (!B) return null;
  const p = tick - b * m.bar, pts = B.pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const [t0, x0] = pts[i], [t1, x1] = pts[i + 1];
    if (p >= t0 && p <= t1) return { row: B.row, x: x0 + (x1 - x0) * ((p - t0) / (t1 - t0 || 1)) };
  }
  return { row: B.row, x: pts[pts.length - 1][1] };
}
