import type { Exercise, Tick } from './types';

/** How long each note to be tapped sounds, tied notes included. */
export function noteSpans(ex: Exercise): { idx: number; tick: Tick; end: Tick }[] {
  const out: { idx: number; tick: Tick; end: Tick }[] = [];
  for (const e of ex.events) {
    if (e.onset) out.push({ idx: e.idx, tick: e.tick, end: e.tick + e.d });
    else if (e.tiedFrom && out.length) out[out.length - 1].end = e.tick + e.d;
  }
  return out;
}
