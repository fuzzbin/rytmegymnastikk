import type { Meter, RhythmEvent, Tick } from '../model/types';
import type { Settings } from '../storage/store';

export interface Click { tick: Tick; kind: 'accent' | 'beat' | 'sub' }

/**
 * Metronome clicks for `ticks` ticks. Subdivision clicks inside a triplet note
 * are left out: they would pull the player back to straight eighths.
 */
export function clickSchedule(m: Meter, ticks: Tick, mode: Settings['click'], accentEvery: Tick, events: readonly RhythmEvent[] = []): Click[] {
  const out: Click[] = [];
  for (let tick = 0; tick < ticks; tick += m.sub) {
    const isBeat = tick % m.beat === 0;
    if (!isBeat && (mode !== 'sub' || events.some((e) => e.tup && e.tick < tick && tick < e.tick + e.d))) continue;
    out.push({ tick, kind: tick % accentEvery === 0 ? 'accent' : isBeat ? 'beat' : 'sub' });
  }
  return out;
}
