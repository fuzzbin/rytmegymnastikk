import type { Settings } from '../storage/store';

export const summaryText = ({ level, meter, tempo, bars }: Pick<Settings, 'level' | 'meter' | 'tempo' | 'bars'>): string =>
  `Nivå ${level} · ${meter} · ${tempo} bpm · ${bars} ${bars === 1 ? 'takt' : 'takter'}`;
