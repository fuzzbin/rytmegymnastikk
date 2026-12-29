export type Nudge =
  | { kind: 'faster'; bpm: number; label: string }
  | { kind: 'levelUp'; level: number; label: string }
  | { kind: 'slower'; bpm: number; label: string };

/** Suggested next steps. `recentScores` includes the run just scored. */
export function suggestNudges(score: number, recentScores: number[], tempo: number, level: number): Nudge[] {
  const out: Nudge[] = [];
  const last3 = recentScores.slice(-3);
  if (score >= 90) out.push({ kind: 'faster', bpm: tempo + 6, label: `Speed up to ${Math.min(220, tempo + 6)} bpm` });
  if (last3.length === 3 && last3.every((s) => s >= 90) && level < 6)
    out.push({ kind: 'levelUp', level: level + 1, label: `Move to level ${level + 1}` });
  if (score < 60 && tempo > 50) out.push({ kind: 'slower', bpm: tempo - 8, label: `Slow down to ${Math.max(30, tempo - 8)} bpm` });
  return out;
}
