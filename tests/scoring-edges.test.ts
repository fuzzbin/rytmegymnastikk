import { describe, expect, it } from 'vitest';
import { build } from '../src/model/exercise';
import type { Exercise } from '../src/model/types';
import { scoreRun, type ScoreResult } from '../src/scoring/match';
import { scoreLine, tipFor } from '../src/scoring/tips';

const START = 10;
/** Default 1/12 s per tick is 60 bpm in quarter notes. */
const run = (exercise: Exercise, rawTaps: number[], spt = 1 / 12) =>
  scoreRun({ exercise, tStart: START, tEnd: START + exercise.totalTicks * spt, spt, rawTaps, latencyMs: 0 });
const bar = (meter: '4/4' | '2/4', ...srcs: [string, number][]) => {
  let pos = 0;
  return build(meter, [srcs.map(([src, span]) => { const p = { src, pos, span }; pos += span; return p; })]);
};
const quarters = bar('4/4', ['4', 1], ['4', 1], ['4', 1], ['4', 1]);
const onBeats = [10, 11, 12, 13];
const shifted = (s: number) => onBeats.map((t) => t + s);

describe('grades', () => {
  it.each([[0.034, 'perfect'], [0.036, 'good'], [0.069, 'good'], [0.071, 'ok'], [0.199, 'ok'], [0.201, 'miss']])(
    'grades a tap %f s late as %s', (late, grade) => {
      expect(run(quarters, shifted(late)).notes[0].grade).toBe(grade);
      expect(run(quarters, shifted(-late)).notes[0].grade).toBe(grade);
    });
  it('weighs the grades 1, 0.85 and 0.5', () => {
    expect(run(quarters, shifted(0.05)).score).toBe(85);
    expect(run(quarters, shifted(0.1))).toMatchObject({ score: 50, onTime: 0, miss: 0 });
  });
  it('never narrows the window below 60 ms, however fast', () => {
    const fast = bar('2/4', ['8t 8t 8t', 1], ['4', 1]);
    const spt = 0.015; // 60 ms between triplet eighths
    const taps = fast.events.map((e) => START + e.tick * spt);
    expect(run(fast, taps.map((t, i) => (i === 3 ? t + 0.055 : t)), spt).miss).toBe(0);
  });
});

describe('extra and missing taps', () => {
  it('handles no taps at all', () => {
    expect(run(quarters, [])).toMatchObject({ score: 0, miss: 4, extras: 0, mean: 0, tapTicks: [] });
  });
  it('never goes below zero', () => {
    expect(run(quarters, [10.5, 10.6, 11.5, 11.6, 12.5]).score).toBe(0);
  });
  it('matches a double tap once, to the nearer time', () => {
    const res = run(quarters, [9.9, 10.01, 11, 12, 13]);
    expect(res.extras).toBe(1);
    expect(res.notes[0].dt).toBeCloseTo(0.01);
  });
  it('gives one tap to one note only', () => {
    expect(run(quarters, [10.5])).toMatchObject({ extras: 1, miss: 4 });
  });
});

describe('start and end of the run', () => {
  it('counts an early tap on the first downbeat', () => {
    expect(run(quarters, [9.85, 11, 12, 13])).toMatchObject({ miss: 0, extras: 0 });
  });
  it('ignores taps in the count-in and after the last bar', () => {
    expect(run(quarters, [6, 9.79, ...onBeats, 14.25])).toMatchObject({ extras: 0, score: 100 });
  });
});

describe('ties, rests and triplets', () => {
  it('counts a tap on the held part of a tie as extra', () => {
    const tied = bar('4/4', ['8 8~ 8 8', 2], ['2', 2]);
    const onsets = tied.events.filter((e) => e.onset).map((e) => START + e.tick / 12);
    expect(onsets).toHaveLength(4);
    expect(run(tied, onsets)).toMatchObject({ score: 100, extras: 0 });
    expect(run(tied, [...onsets, START + 1])).toMatchObject({ extras: 1 });
  });
  it('notes a miss that follows a rest', () => {
    const rests = bar('4/4', ['8r 8', 1], ['8r 8', 1], ['2', 2]);
    expect(run(rests, [START + 2])).toMatchObject({ miss: 2, missAfterRest: 2 });
  });
  it('tells straight eighths from triplets', () => {
    const trip = bar('2/4', ['8t 8t 8t', 1], ['4', 1]);
    const res = run(trip, [10, 10.5, 11]);
    expect(res.miss).toBe(1);
    expect(res.notes[1].grade).toBe('ok'); // 167 ms late for the second triplet
  });
});

describe('feedback text', () => {
  const base: ScoreResult = { score: 70, total: 8, onTime: 6, miss: 0, extras: 0, notes: {}, tapTicks: [], mean: 0, meanBeat: 0, meanOff: 0, nOff: 0, missAfterRest: 0 };
  const tied = bar('4/4', ['4~ 8 8', 2], ['2', 2]);
  it.each<[string, Partial<ScoreResult>, RegExp]>([
    ['many misses', { miss: 3 }, /Senk tempoet/],
    ['extra taps with ties', { extras: 2 }, /overbinding betyr hold/],
    ['misses after rests', { missAfterRest: 2 }, /rett etter en pause/],
    ['late off-beats', { nOff: 3, meanOff: 0.05 }, /mellom slagene kom omtrent 50 ms for sent/],
    ['rushing', { mean: -0.03 }, /i snitt 30 ms foran/],
    ['dragging', { mean: 0.04 }, /40 ms bak/],
    ['a clean run', { score: 95 }, /^Rent spilt/],
    ['nothing in particular', {}, /røde og gule prikkene/],
  ])('gives advice for %s', (_, over, expected) => {
    expect(tipFor({ ...base, ...over }, tied)).toMatch(expected);
  });
  it('summarises the run', () => {
    expect(scoreLine({ ...base, miss: 1, extras: 2 })).toBe('6 av 8 noter i tide, 1 bom, 2 ekstra tapp.');
    expect(scoreLine({ ...base, extras: 1 })).toBe('6 av 8 noter i tide, 1 ekstra tapp.');
  });
});
