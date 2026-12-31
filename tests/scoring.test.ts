import { describe, expect, it } from 'vitest';
import { build } from '../src/model/exercise';
import { METERS } from '../src/model/meters';
import type { Exercise, MeterId } from '../src/model/types';
import { calibrate, calibrationMessage } from '../src/scoring/calibration';
import { scoreRun } from '../src/scoring/match';
import { suggestNudges } from '../src/scoring/nudges';
import { loadLegacy, seeded } from './legacy';
import { prototypeExercise } from './prototype';

const run = (exercise: Exercise, rawTaps: number[], latencyMs = 0) => {
  const spt = 1 / 12; // 60 bpm in quarter notes
  return scoreRun({ exercise, tStart: 10, tEnd: 10 + exercise.totalTicks * spt, spt, rawTaps, latencyMs });
};
const quarters = build('4/4', [[0, 1, 2, 3].map((pos) => ({ src: '4', pos, span: 1 }))]);

describe('scoreRun', () => {
  it('grades exact taps as perfect', () => {
    expect(run(quarters, [10, 11, 12, 13])).toMatchObject({ score: 100, onTime: 4, miss: 0, extras: 0 });
  });
  it('subtracts the tap delay', () => {
    expect(run(quarters, [10.1, 11.1, 12.1, 13.1], 100).score).toBe(100);
  });
  it('penalises extra taps and counts misses', () => {
    expect(run(quarters, [10, 10.5, 11, 12, 13]).score).toBe(88);
    expect(run(quarters, [10, 11])).toMatchObject({ score: 50, miss: 2 });
  });
  it('ignores taps during the count-in', () => {
    expect(run(quarters, [7, 8, 9, 10, 11, 12, 13])).toMatchObject({ extras: 0, score: 100 });
  });
  it('expects no tap on a tied note', () => {
    const tied = build('4/4', [[{ src: '4~ 8 8', pos: 0, span: 2 }, { src: '2', pos: 2, span: 2 }]]);
    expect(tied.events.filter((e) => e.onset).map((e) => e.tick)).toEqual([0, 18, 24]);
    expect(run(tied, [10, 11.5, 12]).score).toBe(100);
    expect(run(tied, [10, 11, 11.5, 12]).extras).toBe(1);
  });
  it('matches triplets', () => {
    const trip = build('2/4', [[{ src: '8t 8t 8t', pos: 0, span: 1 }, { src: '4', pos: 1, span: 1 }]]);
    expect(run(trip, [10, 10 + 1 / 3, 10 + 2 / 3, 11]).score).toBe(100);
  });
  it('matches the prototype on sloppy random tapping', () => {
    const random = seeded(99);
    const legacy = loadLegacy();
    for (const meter of Object.keys(METERS) as MeterId[])
      for (let level = 1; level <= 6; level++)
        for (let i = 0; i < 20; i++) {
          const ex = prototypeExercise(legacy, meter, level, 2);
          const spt = 60 / (40 + random() * 160) / METERS[meter].beat, tStart = 5;
          const rawTaps: number[] = [];
          for (const e of ex.events) {
            if (random() < 0.8) rawTaps.push(tStart + e.tick * spt + (random() - 0.5) * 0.25);
            if (random() < 0.1) rawTaps.push(tStart + random() * ex.totalTicks * spt);
          }
          const tEnd = tStart + ex.totalTicks * spt;
          legacy.settings.latency = 30;
          const old = legacy.scoreRun({ ex, tStart, tEnd, spt, rawTaps });
          const res = scoreRun({ exercise: ex, tStart, tEnd, spt, rawTaps, latencyMs: 30 });
          expect(res).toEqual(old);
        }
  });
});

describe('calibrate', () => {
  const clicks = Array.from({ length: 16 }, (_, i) => i);
  it('takes the median offset', () => expect(calibrate(clicks, clicks.map((c) => c + 0.042))).toEqual({ measured: 42, latency: 42 }));
  it('does not compensate early tapping, but reports it', () => expect(calibrate(clicks, clicks.map((c) => c - 0.028))).toEqual({ measured: -28, latency: 0 }));
  it('gives up with too few taps', () => expect(calibrate(clicks, [4, 5, 6])).toBeNull());
});

describe('calibrationMessage', () => {
  it('states the delay that was set', () => {
    expect(calibrationMessage({ measured: 42, latency: 42 })).toBe('Forsinkelsen er satt til 42 ms for denne enheten.');
  });
  it('explains why early tapping gives 0 ms', () => {
    expect(calibrationMessage({ measured: -28, latency: 0 })).toBe('Du tappet i snitt 28 ms foran klikket. Kompensasjonen settes til 0 ms.');
  });
});

describe('suggestNudges', () => {
  const kinds = (...a: Parameters<typeof suggestNudges>) => suggestNudges(...a).map((n) => n.kind);
  it('offers a level up after three strong runs', () => expect(kinds(95, [92, 93, 95], 72, 2, 10)).toEqual(['faster', 'levelUp']));
  it('offers slowing down after a weak run', () => expect(kinds(40, [40], 72, 2, 10)).toEqual(['slower']));
});
