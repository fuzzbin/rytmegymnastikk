import { describe, expect, it } from 'vitest';
import { createStore, recordRun, STORAGE_KEY } from '../src/storage/store';
import { tapTime } from '../src/audio/taps';

const fake = (initial?: string) => {
  const data = new Map(initial ? [[STORAGE_KEY, initial]] : []);
  return () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) }) as Storage;
};

describe('store', () => {
  it('survives missing or broken storage', () => {
    const broken = createStore(() => { throw new Error('denied'); });
    expect(broken.settings.tempo).toBe(72);
    expect(() => broken.persist()).not.toThrow();
    expect(createStore(fake('not json')).settings.meter).toBe('4/4');
  });
  it('reads what the prototype saved and repairs bad values', () => {
    const s = createStore(fake('{"settings":{"tempo":90,"level":-3,"meter":"7/8"},"pick":{"right":2}}'));
    expect(s.settings).toMatchObject({ tempo: 90, level: 1, meter: '4/4' });
    expect(s.pick).toEqual({ right: 2, total: 0, streak: 0, best: 0 });
  });
  it('keeps the last 12 runs', () => {
    const stats = {};
    for (let i = 0; i < 15; i++) recordRun(stats, '4/4|1', i, 72);
    const s = recordRun(stats, '4/4|1', 50, 72);
    expect(s).toMatchObject({ tries: 16, best: 50 });
    expect(s.recent).toHaveLength(12);
  });
});

describe('tapTime', () => {
  it('subtracts handler lag only when plausible', () => {
    expect(tapTime(5, 1020, 1000)).toBeCloseTo(4.98);
    expect(tapTime(5, 2000, 1000)).toBe(5);
    expect(tapTime(5, 2000)).toBe(5);
  });
});
