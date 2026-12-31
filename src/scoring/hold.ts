import { noteSpans } from '../model/spans';
import type { ScoreInput, ScoreResult } from './match';

export type Verdict = 'good' | 'short' | 'long';
export interface HeldNote {
  verdict: Verdict;
  /** 1, 0.5 or 0. */
  points: number;
  /** Press and release in ticks. */
  from: number;
  to: number;
  tied: boolean;
}
export interface HoldResult {
  startScore: number;
  lengthScore: number;
  /** Keyed by event index; only notes that were tapped. */
  notes: Record<number, HeldNote>;
}

/** Room after the written end. */
const LATE = 0.1;

/** Adds note lengths to a scored run. The score becomes the average of start and length. */
export function scoreHold(res: ScoreResult, r: ScoreInput & { rawReleases: number[] }): ScoreResult {
  const lat = r.latencyMs / 1000;
  const spans = noteSpans(r.exercise);
  const notes: Record<number, HeldNote> = {};
  let points = 0;
  for (const s of spans) {
    const n = res.notes[s.idx];
    if (!n || n.grade === 'miss') continue;
    const press = r.tStart + s.tick * r.spt + n.dt;
    let i = 0;
    r.rawTaps.forEach((t, j) => { if (Math.abs(t - lat - press) < Math.abs(r.rawTaps[i] - lat - press)) i = j; });
    const release = r.rawReleases[i] - lat;
    const off = release - (r.tStart + s.end * r.spt);
    // Early enough to tongue the next note.
    const early = Math.max(0.08, Math.min(0.2, (s.end - s.tick) * r.spt * 0.2));
    const within = (k: number) => off >= -early * k - 1e-9 && off <= LATE * k + 1e-9;
    const p = within(1) ? 1 : within(2) ? 0.5 : 0;
    points += p;
    notes[s.idx] = {
      verdict: p === 1 ? 'good' : off < 0 ? 'short' : 'long', points: p,
      from: (press - r.tStart) / r.spt, to: (release - r.tStart) / r.spt,
      tied: s.end - s.tick > r.exercise.events[s.idx].d,
    };
  }
  const lengthScore = Math.round((points / spans.length) * 100);
  return { ...res, score: Math.round((res.score + lengthScore) / 2), hold: { startScore: res.score, lengthScore, notes } };
}
