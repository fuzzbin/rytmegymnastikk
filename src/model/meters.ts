import type { Family, Meter, MeterId, Tick } from './types';

export const METERS: Record<MeterId, Meter> = {
  '4/4': { bar: 48, beat: 12, sub: 6, top: '4', bottom: '4' },
  '3/4': { bar: 36, beat: 12, sub: 6, top: '3', bottom: '4' },
  '2/4': { bar: 24, beat: 12, sub: 6, top: '2', bottom: '4' },
  '2/2': { bar: 48, beat: 24, sub: 12, cut: true },
  '6/8': { bar: 36, beat: 18, sub: 6, top: '6', bottom: '8', compound: true },
};

export const LEVEL_NAMES: Record<Family, string[]> = {
  simple: ['Whole, half and quarter notes', 'Eighth notes', 'Eighth rests and dotted quarters', 'Syncopation and ties', 'Sixteenth notes', 'Triplets and tricky sixteenths'],
  compound: ['Dotted quarters and quarter-eighth', 'Eighth rests', 'Dotted eighths and sixteenths', 'Running sixteenths', 'Ties across the beat', 'Syncopated sixteenths'],
};

export const isMeterId = (v: unknown): v is MeterId => typeof v === 'string' && Object.hasOwn(METERS, v);
export const familyOf = (meter: MeterId): Family => (METERS[meter].compound ? 'compound' : 'simple');
/** Length of one pattern beat in ticks. */
export const unitOf = (meter: MeterId): Tick => (METERS[meter].compound ? 18 : 12);
