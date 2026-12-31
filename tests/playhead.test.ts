import { describe, expect, it } from 'vitest';
import { generate } from '../src/model/generator';
import { METERS } from '../src/model/meters';
import type { MeterId } from '../src/model/types';
import { layoutSheet, tickToX } from '../src/notation/layout';
import { seeded } from './legacy';

const cases = (Object.keys(METERS) as MeterId[]).flatMap((meter) => [320, 700, 1200].map((width) => [meter, width] as const));

describe.each(cases)('playhead in %s at %i px', (meter, width) => {
  const ex = generate(meter, 4, 4, null, seeded(5));
  const layout = layoutSheet(ex, width);
  const bar = METERS[meter].bar;
  const at = (tick: number) => tickToX(layout, ex, tick)!;

  it('is on every note exactly when it sounds', () => {
    for (const e of ex.events) expect(at(e.tick).x).toBeCloseTo(layout.xs[e.idx]);
  });

  it('puts a slightly early tap for a downbeat just before that note, not at the barline', () => {
    for (let b = 1; b < 4; b++) {
      const early = at(b * bar - 0.3), note = at(b * bar);
      const last = ex.barEvents[b - 1].at(-1)!;
      // 0.3 ticks short of the note, as a share of the way from the previous one.
      if (early.row === note.row) expect((note.x - early.x) / (note.x - layout.xs[last.idx])).toBeCloseTo(0.3 / last.d);
    }
  });

  it('crosses a barline without jumping, unless the music moves to a new line', () => {
    for (let b = 1; b < 4; b++) {
      const before = at(b * bar - 0.001), after = at(b * bar);
      if (before.row === after.row) expect(after.x - before.x).toBeCloseTo(0, 0);
    }
  });
});
