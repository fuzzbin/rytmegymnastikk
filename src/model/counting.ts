import { METERS } from './meters';
import type { MeterId, Tick } from './types';

/** Counting syllable for a position in the bar, or '' if it has none. */
export function countLabel(meter: MeterId, pos: Tick, triplet?: Tick): string {
  const m = METERS[meter];
  // In cut time the eighth counting has no triplet syllables of its own.
  if (m.cut && triplet) {
    const r = pos % (triplet * 3);
    if (r) return r === triplet ? 'tri' : 'ol';
  }
  if (m.compound) { const r = pos % 6; return r === 0 ? String(pos / 6 + 1) : r === 3 ? '&' : ''; }
  if (m.cut) { const b = Math.floor(pos / 24), r = pos % 24; return r === 0 ? String(b + 1) : r === 6 ? 'e' : r === 12 ? '&' : r === 18 ? 'a' : ''; }
  const b = Math.floor(pos / 12), r = pos % 12;
  return r === 0 ? String(b + 1) : r === 3 ? 'e' : r === 6 ? '&' : r === 9 ? 'a' : r === 4 ? 'tri' : r === 8 ? 'ol' : '';
}
