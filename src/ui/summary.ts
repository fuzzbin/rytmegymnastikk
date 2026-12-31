import type { Random } from '../model/types';
import type { Settings } from '../storage/store';

export const summaryText = ({ level, meter, tempo, bars }: Pick<Settings, 'level' | 'meter' | 'tempo' | 'bars'>): string =>
  `Nivå ${level} · ${meter} · ${tempo} bpm · ${bars} ${bars === 1 ? 'takt' : 'takter'}`;

export const ARVE_TITLES = [
  'Arves rytmerekruttskole',
  'Arves Rytmeakademi for Vordende Jazzløver',
  'Arves takt og tone',
  'Arvegymnastikk',
  'Arves bootcamp for bakpå-spillere',
  'Tell, din tosk! – med Arve',
];

/** In Arve mode, a random title other than `previous`. */
export function appTitle(arve: boolean, random: Random = Math.random, previous?: string): string {
  if (!arve) return 'Rytmegymnastikk';
  const titles = ARVE_TITLES.filter((t) => t !== previous);
  return titles[Math.floor(random() * titles.length)];
}
