import { describe, expect, it } from 'vitest';
import { clickSchedule } from '../src/audio/clicks';
import { LEVEL_NAMES, arveName, levelName } from '../src/model/meters';
import { countLabel } from '../src/model/counting';
import { build } from '../src/model/exercise';
import { generate } from '../src/model/generator';
import { METERS, familyOf } from '../src/model/meters';
import { PATTERNS, maxLevel } from '../src/model/patterns';
import type { MeterId } from '../src/model/types';
import { renderSheet } from '../src/notation/render';
import { arveComment, arveQuizComment } from '../src/scoring/arve';
import { suggestNudges } from '../src/scoring/nudges';
import { tipFor } from '../src/scoring/tips';
import { createStore } from '../src/storage/store';
import { ARVE_TITLES, appTitle } from '../src/ui/summary';
import { seeded } from './legacy';

const meters = Object.keys(METERS) as MeterId[];

describe('level ladder', () => {
  it('has ten simple and six compound levels, each named', () => {
    expect([maxLevel('4/4'), maxLevel('6/8')]).toEqual([10, 6]);
    expect(LEVEL_NAMES.simple).toHaveLength(10);
    expect(LEVEL_NAMES.compound).toHaveLength(6);
  });
  it('has no sixteenths', () => {
    for (const p of [...PATTERNS.simple, ...PATTERNS.compound]) expect(p.items.map((i) => i.base), p.src).not.toContain('16');
  });
  it('fills every span exactly', () => {
    for (const [family, unit] of [['simple', 12], ['compound', 18]] as const)
      for (const p of PATTERNS[family]) expect(p.items.reduce((a, i) => a + i.d, 0), p.src).toBe(p.span * unit);
  });
  const introduces: [number, (s: string) => boolean][] = [
    [2, (s) => s === '8 8'], [3, (s) => s === '8 8 8 8'], [4, (s) => s.includes('4~')], [5, (s) => s.includes('.')],
    [6, (s) => s.includes('8r')], [7, (s) => s.startsWith('8 4')], [8, (s) => /~|^8r 4/.test(s)],
    [9, (s) => s.includes('8t')], [10, (s) => s.includes('4t')],
  ];
  it.each(introduces)('level %i practises its own element', (level, has) => {
    const own = PATTERNS.simple.filter((p) => p.lvl === level);
    expect(own.length).toBeGreaterThan(0);
    for (const p of own) expect(has(p.src), p.src).toBe(true);
  });
  it.each(meters)('%s uses the chosen level in every rhythm', (meter) => {
    const random = seeded(5);
    for (let level = 1; level <= maxLevel(meter); level++)
      for (let i = 0; i < 100; i++) {
        const ex = generate(meter, level, 1, null, random);
        const own = PATTERNS[familyOf(meter)].filter((p) => p.lvl === level).map((p) => p.src);
        expect(ex.placements.flat().some((p) => own.includes(p.src))).toBe(true);
      }
  });
});

describe('quarter triplets', () => {
  const ex = build('4/4', [[{ src: '4t 4t 4t', pos: 0, span: 2 }, { src: '2', pos: 2, span: 2 }]]);
  it('splits two beats in three', () => expect(ex.events.map((e) => e.tick)).toEqual([0, 8, 16, 24]));
  it('is drawn with a bracketed 3', () => {
    const { html } = renderSheet(ex, 600);
    expect(html).toContain('class="tuplet"');
    expect(html).toMatch(/>3<\/text>/);
  });
  it('is counted as every other eighth triplet', () => {
    expect([0, 8, 16].map((p) => countLabel('4/4', p, 8))).toEqual(['1', 'ol', 'tri']);
  });
  it('is counted in cut time too', () => {
    expect([0, 8, 16].map((p) => countLabel('2/2', p, 8))).toEqual(['1', 'tri', 'ol']);
    expect([0, 4, 8, 12, 16, 20].map((p) => countLabel('2/2', p, 4))).toEqual(['1', 'tri', 'ol', '&', 'tri', 'ol']);
  });
});

describe('metronome', () => {
  const ticks = (src: string, span: number) => {
    const ex = build('4/4', [[{ src, pos: 0, span }, { src: '2', pos: 2, span: 2 }, ...(span === 1 ? [{ src: '4', pos: 1, span: 1 }] : [])].sort((a, b) => a.pos - b.pos)]);
    return clickSchedule(METERS['4/4'], 48, 'sub', 48, ex.events).map((c) => c.tick);
  };
  it('clicks no eighth against an eighth triplet', () => expect(ticks('8t 8t 8t', 1)).toEqual([0, 12, 18, 24, 30, 36, 42]));
  it('keeps only the beats under a quarter triplet', () => expect(ticks('4t 4t 4t', 2)).toEqual([0, 12, 24, 30, 36, 42]));
  it('is unchanged without triplets', () => expect(clickSchedule(METERS['2/4'], 24, 'sub', 24).map((c) => c.kind)).toEqual(['accent', 'sub', 'beat', 'sub']));
});

describe('feedback for the new levels', () => {
  const res = (over: object) => ({ score: 80, onTime: 6, total: 8, miss: 0, extras: 0, missAfterRest: 0, nOff: 3, meanOff: 0.06, meanBeat: 0, mean: 0, notes: {}, tapTicks: [], ...over });
  const plain = build('2/4', [[{ src: '8 8', pos: 0, span: 1 }, { src: '4', pos: 1, span: 1 }]]);
  const triplet = build('2/4', [[{ src: '8t 8t 8t', pos: 0, span: 1 }, { src: '4', pos: 1, span: 1 }]]);
  it('counts eighths, not sixteenths', () => expect(tipFor(res({}), plain)).toContain('«1 &»'));
  it('counts triplets as triplets', () => expect(tipFor(res({}), triplet)).toContain('«1 tri ol»'));
  it('stops offering levels at the top of the meter', () => {
    const kinds = (level: number, top: number) => suggestNudges(95, [95, 95, 95], 72, level, top).map((n) => n.kind);
    expect(kinds(9, 10)).toContain('levelUp');
    expect(kinds(6, 6)).not.toContain('levelUp');
  });
});

describe('storage after the new ladder', () => {
  const fake = (json: string) => () => ({ getItem: () => json, setItem() {} }) as unknown as Storage;
  const stats = '"stats":{"4/4|2":{},"4/4|3":{},"2/2|6":{},"6/8|1":{},"6/8|2":{}}';
  it('drops history for levels that changed, once', () => {
    expect(Object.keys(createStore(fake(`{${stats}}`)).stats)).toEqual(['4/4|2', '6/8|1']);
    expect(Object.keys(createStore(fake(`{"ladder":2,${stats}}`)).stats)).toHaveLength(5);
  });
  it('keeps high levels and limits them to the meter', () => {
    expect(createStore(fake('{"ladder":2,"settings":{"level":9}}')).settings.level).toBe(9);
    expect(createStore(fake('{"settings":{"level":9,"meter":"6/8"}}')).settings.level).toBe(6);
  });
});

describe('Arve mode', () => {
  it('names every level after Arve, from aspirant to jazz pro', () => {
    for (const meter of ['4/4', '6/8'] as const) {
      const names = Array.from({ length: maxLevel(meter) }, (_, i) => arveName(meter, i + 1));
      expect(names[0]).toBe('Arve som aspirant');
      expect(names[1]).toBe('Arve som junior');
      expect(names.at(-1)).toBe('Arve som proff jazzmusiker');
      expect(new Set(names).size).toBe(names.length);
    }
    expect(levelName('4/4', 2, false)).toBe('Noen åttendedeler');
    expect(levelName('4/4', 2, true)).toBe('Arve som junior');
  });
  const base = { score: 75, onTime: 6, total: 8, miss: 0, extras: 0, missAfterRest: 0, nOff: 0, meanOff: 0, meanBeat: 0, mean: 0, notes: {}, tapTicks: [] };
  const ex = build('4/4', [[{ src: '1', pos: 0, span: 4 }]]);
  const comment = (over: object) => arveComment({ ...base, ...over }, ex, () => 0);
  it('matches what happened', () => {
    expect(comment({ score: 96 })).not.toBe(comment({ score: 30 }));
    expect(comment({ mean: -0.04 })).toMatch(/foran|løper|før/i);
    expect(comment({ mean: 0.04 })).toMatch(/bak|etter|sen/i);
    expect(comment({ miss: 5, score: 10 })).not.toBe(comment({}));
  });
  it('varies', () => expect(arveComment(base, ex, () => 0)).not.toBe(arveComment(base, ex, () => 0.99)));
  it('comments on the quiz', () => expect(arveQuizComment(true, () => 0)).not.toBe(arveQuizComment(false, () => 0)));
});

describe('title', () => {
  it('is the app name outside Arve mode', () => expect(appTitle(false)).toBe('Rytmegymnastikk'));
  it('picks one of the Arve titles', () => {
    const all = ARVE_TITLES.map((_, i) => appTitle(true, () => i / ARVE_TITLES.length));
    expect(all).toEqual(ARVE_TITLES);
    expect(ARVE_TITLES).toContain('Arves rytmerekruttskole');
    expect(ARVE_TITLES).toHaveLength(6);
  });
  it('never repeats the previous one', () => {
    for (const previous of ARVE_TITLES)
      for (let i = 0; i < 20; i++) expect(appTitle(true, () => i / 20, previous)).not.toBe(previous);
  });
});
