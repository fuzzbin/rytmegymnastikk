import { describe, expect, it } from 'vitest';
import { countLabel } from '../src/model/counting';
import { METERS } from '../src/model/meters';
import { PATTERNS } from '../src/model/patterns';
import type { MeterId } from '../src/model/types';
import { loadLegacy } from './legacy';

const meters = Object.keys(METERS) as MeterId[];

// Patterns and generator follow the new level ladder, see levels.test.ts.
describe('patterns', () => {
  it('fill exactly their span', () => {
    for (const [family, unit] of [['simple', 12], ['compound', 18]] as const)
      for (const p of PATTERNS[family]) expect(p.items.reduce((a, i) => a + i.d, 0), p.src).toBe(p.span * unit);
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
