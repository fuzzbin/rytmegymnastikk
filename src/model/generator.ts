import { build, signature } from './exercise';
import { METERS, familyOf, unitOf } from './meters';
import { PATTERNS, maxLevel } from './patterns';
import type { Exercise, GeneratedExercise, MeterId, Pattern, Placement, Random } from './types';

export const randInt = (n: number, random: Random): number => Math.floor(random() * n);

function weighted<T>(items: T[], weights: number[], random: Random): T {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

/** Two-beat patterns only on strong beats, longer ones only at the start of a bar. */
function aligned(p: Pattern, pos: number, units: number): boolean {
  if (pos + p.span > units) return false;
  if (p.span === 1) return true;
  if (p.span === 2) return units === 3 ? true : pos % 2 === 0;
  return pos === 0;
}

export function generate(meter: MeterId, level: number, nBars: number, avoid?: Exercise | null, random: Random = Math.random): GeneratedExercise {
  const units = METERS[meter].bar / unitOf(meter);
  const pats = PATTERNS[familyOf(meter)];
  const eff = Math.min(level, maxLevel(meter));
  let last: GeneratedExercise | null = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const placements: Placement[][] = [];
    let hasCur = false;
    for (let b = 0; b < nBars; b++) {
      const bar: Placement[] = [];
      let pos = 0;
      while (pos < units) {
        const pool = pats.filter((p) => p.lvl <= eff && aligned(p, pos, units));
        const w = pool.map((p) =>
          (p.lvl === eff ? 3 : p.lvl >= eff - 1 ? 1.4 : 0.7) *
          (p.restOnly ? 0.4 : 1) *
          (eff > 1 && p.lvl === 1 && p.span > 1 ? 0.5 : 1));
        const p = weighted(pool, w, random);
        bar.push({ src: p.src, pos, span: p.span });
        if (p.lvl === eff) hasCur = true;
        pos += p.span;
      }
      placements.push(bar);
    }
    const ex = build(meter, placements);
    last = ex;
    if (!hasCur) continue;
    if (ex.barEvents.some((evs) => !evs.some((e) => e.onset))) continue;
    if (avoid && signature(ex) === signature(avoid) && attempt < 70) continue;
    return ex;
  }
  return last!;
}

/** A near copy with one pattern swapped, whose onsets differ from all in `taken`. */
export function mutate(ex: GeneratedExercise, level: number, taken: Set<string>, random: Random = Math.random): GeneratedExercise | null {
  const meter = ex.meter, units = METERS[meter].bar / unitOf(meter);
  const eff = Math.min(level, maxLevel(meter));
  const pats = PATTERNS[familyOf(meter)];
  for (let tries = 0; tries < 60; tries++) {
    const copy = ex.placements.map((bar) => bar.map((p) => ({ ...p })));
    const b = randInt(copy.length, random), i = randInt(copy[b].length, random), p = copy[b][i];
    const opts = pats.filter((q) => q.span === p.span && q.lvl <= eff && q.src !== p.src && aligned(q, p.pos, units));
    if (!opts.length) continue;
    copy[b][i].src = opts[randInt(opts.length, random)].src;
    const e2 = build(meter, copy);
    const sig = signature(e2);
    if (!taken.has(sig) && e2.events.some((e) => e.onset)) { taken.add(sig); return e2; }
  }
  // Fallback: a completely new rhythm
  for (let k = 0; k < 40; k++) {
    const e2 = generate(meter, level, ex.placements.length, null, random);
    const sig = signature(e2);
    if (!taken.has(sig)) { taken.add(sig); return e2; }
  }
  return null;
}
