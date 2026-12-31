import { describe, expect, it } from 'vitest';
import { signature } from '../src/model/exercise';
import { generate, mutate } from '../src/model/generator';
import { METERS } from '../src/model/meters';
import { maxLevel, patternFor } from '../src/model/patterns';
import type { MeterId } from '../src/model/types';
import { seeded } from './legacy';

const cases = (Object.keys(METERS) as MeterId[]).flatMap((meter) =>
  Array.from({ length: maxLevel(meter) }, (_, i) => [meter, i + 1] as const));

describe.each(cases)('generate %s level %i', (meter, level) => {
  const random = seeded(level * 31 + METERS[meter].bar);
  const exercises = Array.from({ length: 300 }, (_, i) => generate(meter, level, [1, 2, 4][i % 3], null, random));

  it('fills every bar exactly, without gaps or overlaps', () => {
    for (const ex of exercises) {
      expect(ex.barEvents).toHaveLength(ex.placements.length);
      ex.barEvents.forEach((bar, b) => {
        let pos = 0;
        for (const e of bar) {
          expect(e.pos).toBe(pos);
          expect(e.tick).toBe(b * METERS[meter].bar + pos);
          pos += e.d;
        }
        expect(pos).toBe(METERS[meter].bar);
      });
      expect(ex.totalTicks).toBe(ex.barEvents.length * METERS[meter].bar);
    }
  });

  it('stays within the level, uses it, and gives every bar something to tap', () => {
    const top = Math.min(level, maxLevel(meter));
    for (const ex of exercises) {
      const levels = ex.placements.flat().map((p) => patternFor(meter, p.src).lvl);
      expect(Math.max(...levels)).toBe(top);
      for (const bar of ex.barEvents) expect(bar.some((e) => e.onset)).toBe(true);
    }
  });

  it('never ties into a rest, a barline or the end', () => {
    for (const ex of exercises)
      for (const bar of ex.barEvents)
        bar.forEach((e, i) => { if (e.tie) expect(bar[i + 1]?.rest).toBe(false); });
  });

  it('makes quiz distractors that sound different from each other', () => {
    for (const ex of exercises.slice(0, 50)) {
      const taken = new Set([signature(ex)]);
      const others = [mutate(ex, level, taken, random), mutate(ex, level, taken, random)];
      const found = others.filter((o) => o !== null);
      expect(new Set([ex, ...found].map(signature)).size).toBe(found.length + 1);
      for (const o of found) for (const bar of o.barEvents) expect(bar.reduce((a, e) => a + e.d, 0)).toBe(METERS[meter].bar);
    }
  });
});
