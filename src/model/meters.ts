import type { Family, Meter, MeterId, Tick } from './types';

export const METERS: Record<MeterId, Meter> = {
  '4/4': { bar: 48, beat: 12, sub: 6, top: '4', bottom: '4' },
  '3/4': { bar: 36, beat: 12, sub: 6, top: '3', bottom: '4' },
  '2/4': { bar: 24, beat: 12, sub: 6, top: '2', bottom: '4' },
  '2/2': { bar: 48, beat: 24, sub: 12, cut: true },
  '6/8': { bar: 36, beat: 18, sub: 6, top: '6', bottom: '8', compound: true },
};

/** What each level practises. */
export const LEVEL_NAMES: Record<Family, string[]> = {
  simple: ['Hel-, halv- og fjerdedelsnoter', 'Noen åttendedeler', 'Flere åttendedeler på rad', 'Bindebuer', 'Punkteringer', 'Åttendedelspauser', 'Synkoper', 'Synkoper med bindebuer og pauser', 'Åttendedelstrioler', 'Fjerdedelstrioler og alt blandet'],
  compound: ['Grunnrytmer', 'Åttendedelsgrupper', 'Åttendedelspauser', 'Bindebuer', 'Synkoper', 'Blandet med hemioler'],
};

/** The same levels in Arve mode. Arve is the orchestra's conductor. */
const ARVE_NAMES: Record<Family, string[]> = {
  simple: ['aspirant', 'junior', 'i hovedkorpset', 'på musikklinja', 'i janitsjarkorpset', 'som musikkstudent', 'som vikar i storbandet', 'som dirigent', 'som frilanser', 'som proff jazzmusiker'],
  compound: ['aspirant', 'junior', 'i hovedkorpset', 'som musikkstudent', 'som dirigent', 'som proff jazzmusiker'],
};

export const isMeterId = (v: unknown): v is MeterId => typeof v === 'string' && Object.hasOwn(METERS, v);
export const familyOf = (meter: MeterId): Family => (METERS[meter].compound ? 'compound' : 'simple');
/** Length of one pattern beat in ticks. */
export const unitOf = (meter: MeterId): Tick => (METERS[meter].compound ? 18 : 12);

export const arveName = (meter: MeterId, level: number): string => {
  const rank = ARVE_NAMES[familyOf(meter)][level - 1];
  return `Arve ${/^(aspirant|junior)$/.test(rank) ? 'som ' : ''}${rank}`;
};
export const levelName = (meter: MeterId, level: number, arve: boolean): string =>
  (arve ? arveName(meter, level) : LEVEL_NAMES[familyOf(meter)][level - 1]);
