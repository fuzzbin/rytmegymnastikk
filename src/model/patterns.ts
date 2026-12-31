import { familyOf } from './meters';
import { parsePattern } from './parse';
import type { Family, MeterId, Pattern } from './types';

/** [source, span in beats, level] */
type Raw = [string, number, number];

const RAW: Record<Family, Raw[]> = {
  simple: [
    ['4', 1, 1], ['4r', 1, 1], ['2', 2, 1], ['2r', 2, 1], ['2.', 3, 1], ['1', 4, 1],
    ['8 8', 1, 2],
    ['8 8 8 8', 2, 3],
    ['4~ 4', 2, 4], ['4 4~ 4 4', 4, 4],
    ['4. 8', 2, 5],
    ['8r 8', 1, 6], ['8 8r', 1, 6], ['8r 8 8 8', 2, 6],
    ['8 4 8', 2, 7], ['8 4.', 2, 7], ['8 4 4 8', 3, 7],
    ['8 8~ 8 8', 2, 8], ['4~ 8 8', 2, 8], ['8 8~ 4', 2, 8], ['8r 8~ 8 8', 2, 8], ['8r 4 8', 2, 8],
    ['8t 8t 8t', 1, 9],
    ['4t 4t 4t', 2, 10],
  ],
  compound: [
    ['4 8', 1, 1], ['4.', 1, 1], ['4.r', 1, 1], ['2.', 2, 1],
    ['8 8 8', 1, 2], ['8 4', 1, 2],
    ['8r 8 8', 1, 3], ['4 8r', 1, 3], ['8 8r 8', 1, 3], ['8 8 8r', 1, 3],
    ['4.~ 4.', 2, 4], ['4.~ 8 8 8', 2, 4], ['4 8~ 4.', 2, 4],
    ['8 8 8~ 8 8 8', 2, 5], ['8 4~ 8 8 8', 2, 5],
    ['4 4 4', 2, 6], ['8r 4 8r 4', 2, 6],
  ],
};

const toPattern = ([src, span, lvl]: Raw): Pattern => {
  const items = parsePattern(src);
  return { src, span, lvl, items, restOnly: items.every((i) => i.rest) };
};

export const PATTERNS: Record<Family, Pattern[]> = {
  simple: RAW.simple.map(toPattern),
  compound: RAW.compound.map(toPattern),
};

const BY_SRC: Record<Family, Map<string, Pattern>> = {
  simple: new Map(PATTERNS.simple.map((p) => [p.src, p])),
  compound: new Map(PATTERNS.compound.map((p) => [p.src, p])),
};

export function patternFor(meter: MeterId, src: string): Pattern {
  const p = BY_SRC[familyOf(meter)].get(src);
  if (!p) throw new Error(`No pattern "${src}" for ${meter}`);
  return p;
}

export const maxLevel = (meter: MeterId): number => Math.max(...PATTERNS[familyOf(meter)].map((p) => p.lvl));
