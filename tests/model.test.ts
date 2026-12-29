import { describe, expect, it } from 'vitest';
import { countLabel } from '../src/model/counting';
import { signature } from '../src/model/exercise';
import { generate, mutate } from '../src/model/generator';
import { METERS, unitOf } from '../src/model/meters';
import { PATTERNS } from '../src/model/patterns';
import type { Exercise, MeterId } from '../src/model/types';
import { loadLegacy, seeded } from './legacy';

const meters = Object.keys(METERS) as MeterId[];
const levels = [1, 2, 3, 4, 5, 6];
// The prototype also stores a pattern index on events, which nothing reads.
const events = (ex: any) => ex.events.map(({ pid: _pid, ...e }: any) => e);

describe('patterns', () => {
  it('match the prototype', () => {
    expect(PATTERNS).toEqual(loadLegacy().PATS);
  });
  it('fill exactly their span', () => {
    for (const [family, unit] of [['simple', 12], ['compound', 18]] as const)
      for (const p of PATTERNS[family]) expect(p.items.reduce((a, i) => a + i.d, 0), p.src).toBe(p.span * unit);
  });
});

describe('generator', () => {
  it.each(meters)('matches the prototype and fills every bar in %s', (meter) => {
    for (const level of levels) for (let seed = 1; seed <= 25; seed++) {
      const legacy = loadLegacy(seed), random = seeded(seed);
      const old = legacy.generate(meter, level, 4);
      const ex = generate(meter, level, 4, null, random);
      expect(events(ex)).toEqual(events(old));
      expect(ex.placements).toEqual(old.placements);

      for (const bar of ex.barEvents) {
        expect(bar.reduce((a, e) => a + e.d, 0)).toBe(METERS[meter].bar);
        expect(bar.some((e) => e.onset)).toBe(true);
      }
      expect(METERS[meter].bar % unitOf(meter)).toBe(0);

      const taken = new Set([signature(ex)]), oldTaken = new Set([legacy.signature(old)]);
      const d = mutate(ex, level, taken, random), oldD = legacy.mutate(old, level, oldTaken);
      expect(d && events(d)).toEqual(oldD && events(oldD));
      if (d) expect(signature(d as Exercise)).not.toBe(signature(ex));
    }
  });
});

describe('counting', () => {
  it('matches the prototype at every tick', () => {
    const legacy = loadLegacy();
    for (const meter of meters)
      for (let pos = 0; pos < METERS[meter].bar; pos++) {
        const old: string = legacy.countLabel(meter, pos);
        expect(countLabel(meter, pos)).toBe(({ trip: 'tri', let: 'ol' } as Record<string, string>)[old] ?? old);
      }
  });
});
