import { describe, expect, it } from 'vitest';
import { build } from '../src/model/exercise';
import { noteSpans } from '../src/model/spans';
import { renderSheet } from '../src/notation/render';
import { arveComment } from '../src/scoring/arve';
import { scoreHold } from '../src/scoring/hold';
import { scoreRun } from '../src/scoring/match';
import { scoreLine, tipFor } from '../src/scoring/tips';
import { createPresses } from '../src/audio/taps';

// 4/4 at 60 bpm: quarter note = 1 s. Half, quarter rest, quarter.
const ex = build('4/4', [[{ src: '2', pos: 0, span: 2 }, { src: '4r', pos: 2, span: 1 }, { src: '4', pos: 3, span: 1 }]]);
const tied = build('4/4', [[{ src: '4~ 4', pos: 0, span: 2 }, { src: '2', pos: 2, span: 2 }]]);
const run = (presses: [number, number][], e = ex, latencyMs = 0) => {
  const lat = latencyMs / 1000;
  const input = { exercise: e, tStart: 10, tEnd: 14, spt: 1 / 12, rawTaps: presses.map((p) => p[0] + lat), latencyMs };
  return scoreHold(scoreRun(input), { ...input, rawReleases: presses.map((p) => p[1] + lat) });
};

describe('noteSpans', () => {
  it('lasts to the rest or the next note', () => expect(noteSpans(ex).map((s) => [s.tick, s.end])).toEqual([[0, 24], [36, 48]]));
  it('includes tied notes', () => expect(noteSpans(tied).map((s) => [s.tick, s.end])).toEqual([[0, 24], [24, 48]]));
});

describe('scoreHold', () => {
  const length = (release: number) => run([[10, release], [13, 14]]).hold!.notes[0].verdict;
  it('gives full marks for full length', () => {
    expect(run([[10, 12], [13, 14]])).toMatchObject({ score: 100, hold: { startScore: 100, lengthScore: 100 } });
  });
  it('allows a tongue gap, at most 200 ms', () => {
    expect(length(11.81)).toBe('good');
    expect(length(11.79)).toBe('short');
    expect(length(12.09)).toBe('good');
    expect(length(12.11)).toBe('long');
  });
  it('gives at least 80 ms of gap on fast notes', () => {
    const fast = build('2/4', [[{ src: '8 8', pos: 0, span: 1 }, { src: '4', pos: 1, span: 1 }]]);
    const input = { exercise: fast, tStart: 10, tEnd: 10.6, spt: 0.025, rawTaps: [10, 10.15, 10.3], latencyMs: 0 };
    const res = scoreHold(scoreRun(input), { ...input, rawReleases: [10.075, 10.225, 10.6] });
    expect(res.hold!.lengthScore).toBe(100);
  });
  it('gives half credit for nearly right, none for a tap', () => {
    expect(run([[10, 11.7], [13, 14]]).hold!.lengthScore).toBe(75);
    expect(run([[10, 10.1], [13, 14]]).hold!.lengthScore).toBe(50);
  });
  it('averages start and length', () => expect(run([[10, 10.1], [13, 13.1]])).toMatchObject({ score: 50, hold: { startScore: 100, lengthScore: 0 } }));
  it('gives a missed note no length', () => expect(run([[10, 12]]).hold).toMatchObject({ startScore: 50, lengthScore: 50 }));
  it('wants a tie held through', () => {
    const res = run([[10, 11], [12, 14]], tied);
    expect(res.hold!.notes[0].verdict).toBe('short');
  });
  it('compensates the delay on releases too', () => expect(run([[10, 12], [13, 14]], ex, 150).hold!.lengthScore).toBe(100));
});

describe('hold feedback', () => {
  const short = run([[10, 10.5], [13, 13.3]]), long = run([[10, 12.6], [13, 14.3]]);
  it('shows both scores', () => expect(scoreLine(short)).toMatch(/^Innsats 100 %, lengde 0 %\./));
  it('says what went wrong with the length', () => {
    expect(tipFor(short, ex)).toMatch(/for tidlig/);
    expect(tipFor(long, ex)).toMatch(/pause/);
    expect(tipFor(run([[10, 11], [12, 14]], tied), tied)).toMatch(/[Bb]indebue/);
  });
  it('lets Arve comment on length', () => {
    expect(arveComment(short, ex, () => 0)).not.toBe(arveComment(long, ex, () => 0));
    expect(arveComment(short, ex, () => 0)).toMatch(/luft|hold/i);
  });
  it('draws written and held length', () => {
    const { html } = renderSheet(ex, 600, { hold: true, feedback: short });
    expect(html.match(/class="written"/g)).toHaveLength(2);
    expect(html.match(/class="held"/g)).toHaveLength(2);
    expect(renderSheet(ex, 600, { feedback: short }).html).not.toContain('class="held"');
  });
});

describe('createPresses', () => {
  it('pairs each press with its release', () => {
    const p = createPresses();
    p.press(1, 'key'); p.release(2, 'key'); p.press(3, 7); p.release(4, 7);
    expect([p.downs, p.ups(9)]).toEqual([[1, 3], [2, 4]]);
  });
  it('ends the previous press at a new one and ignores its late release', () => {
    const p = createPresses();
    p.press(1, 1); p.press(2, 2); p.release(2.5, 1); p.release(3, 2);
    expect(p.ups(9)).toEqual([2, 3]);
  });
  it('counts a press still down as held to the end', () => {
    const p = createPresses();
    p.press(1, 'key');
    expect(p.ups(9)).toEqual([9]);
  });
});
