import { METERS, unitOf } from './meters';
import { patternFor } from './patterns';
import type { Exercise, GeneratedExercise, MeterId, Placement, RhythmEvent } from './types';

export function build(meter: MeterId, placements: Placement[][]): GeneratedExercise {
  const m = METERS[meter], unit = unitOf(meter);
  const events: RhythmEvent[] = [], barEvents: RhythmEvent[][] = [];
  placements.forEach((bar, b) => {
    const evs: RhythmEvent[] = [];
    bar.forEach((pl) => {
      let pos = pl.pos * unit;
      patternFor(meter, pl.src).items.forEach((it) => {
        const e: RhythmEvent = { ...it, pos, tick: b * m.bar + pos, bar: b, group: Math.floor(pos / unit), tiedFrom: false, onset: false, idx: 0 };
        evs.push(e); events.push(e); pos += it.d;
      });
    });
    barEvents.push(evs);
  });
  events.forEach((e, i) => {
    const prev = events[i - 1];
    e.tiedFrom = !!(prev && prev.tie && !e.rest);
    e.onset = !e.rest && !e.tiedFrom;
    e.idx = i;
  });
  return { meter, placements, events, barEvents, totalTicks: placements.length * m.bar };
}

/** What a rhythm sounds like: rests and held notes are indistinguishable. */
export const signature = (ex: Exercise): string => ex.events.filter((e) => e.onset).map((e) => e.tick).join(',');
