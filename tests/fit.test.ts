import { describe, expect, it } from 'vitest';
import { generate } from '../src/model/generator';
import { fitScale } from '../src/notation/fit';
import { layoutSheet } from '../src/notation/layout';
import { seeded } from './legacy';

const opts = { counts: true, feedback: { notes: {}, tapTicks: [] } };
const short = generate('4/4', 2, 2, null, seeded(1));
const long = generate('4/4', 6, 4, null, seeded(1));
const height = (ex: typeof short, width: number, scale: number) => {
  const l = layoutSheet(ex, width / scale, opts);
  return l.rows.length * l.height * scale;
};

describe('fitScale', () => {
  it('enlarges the music as far as there is room', () => {
    expect(fitScale(short, 1240, 450, opts)).toBe(1.75);
  });
  it('shrinks to stay within the height', () => {
    const s = fitScale(long, 1240, 400, opts);
    expect(s).toBeLessThan(1.75);
    expect(height(long, 1240, s)).toBeLessThanOrEqual(400);
  });
  it('never goes below normal size, even if that does not fit', () => {
    expect(fitScale(long, 600, 50, opts)).toBe(1);
  });
});
