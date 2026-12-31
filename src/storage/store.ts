import { isMeterId } from '../model/meters';
import { maxLevel } from '../model/patterns';
import type { MeterId } from '../model/types';

export const STORAGE_KEY = 'rhythm-dojo:v1';

export interface Settings {
  meter: MeterId;
  level: number;
  bars: number;
  tempo: number;
  click: 'sub' | 'beats' | 'off';
  countIn: number;
  showCounts: boolean;
  follow: boolean;
  tapSound: boolean;
  /** Tap delay compensation in ms. */
  latency: number;
  /** Unset follows the system. */
  theme?: 'light' | 'dark';
  arve?: boolean;
  /** Note lengths are scored too. */
  hold?: boolean;
}

export interface LevelStats { tries: number; best: number; recent: { s: number; bpm: number }[] }
export interface PickStats { right: number; total: number; streak: number; best: number }

export interface Store {
  settings: Settings;
  /** Keyed by "meter|level". */
  stats: Record<string, LevelStats>;
  pick: PickStats;
  persist(): void;
}

const DEFAULTS: Settings = {
  meter: '4/4', level: 1, bars: 2, tempo: 72, click: 'sub', countIn: 1,
  showCounts: true, follow: true, tapSound: true, latency: 30,
};

/** Version of the level ladder that saved history belongs to. */
const LADDER = 2;

export function createStore(storage: () => Storage = () => localStorage): Store {
  let saved: { ladder?: number; settings?: Partial<Settings>; stats?: Record<string, LevelStats>; pick?: Partial<PickStats> } = {};
  try { saved = JSON.parse(storage().getItem(STORAGE_KEY) || '{}') || {}; } catch { saved = {}; }
  const settings: Settings = { ...DEFAULTS, ...saved.settings };
  if (!isMeterId(settings.meter)) settings.meter = '4/4';
  if (!(settings.level >= 1)) settings.level = 1;
  settings.level = Math.min(settings.level, maxLevel(settings.meter));
  const stats = saved.stats || {};
  // Levels that got new content lose their old history.
  if (saved.ladder !== LADDER)
    for (const key of Object.keys(stats)) {
      const [meter, level] = key.split('|');
      if (Number(level) >= (meter === '6/8' ? 2 : 3)) delete stats[key];
    }
  const pick: PickStats = { right: 0, total: 0, streak: 0, best: 0, ...saved.pick };
  return {
    settings, stats, pick,
    persist() {
      try { storage().setItem(STORAGE_KEY, JSON.stringify({ ladder: LADDER, settings, stats, pick })); } catch { /* storage unavailable */ }
    },
  };
}

/** Hold mode keeps its own history. */
export const statsKey = (meter: string, level: number, hold?: boolean): string => `${meter}|${level}${hold ? '|hold' : ''}`;

export function recordRun(stats: Store['stats'], key: string, score: number, bpm: number): LevelStats {
  const s = stats[key] || (stats[key] = { tries: 0, best: 0, recent: [] });
  s.tries++; s.best = Math.max(s.best, score);
  s.recent.push({ s: score, bpm });
  if (s.recent.length > 12) s.recent.shift();
  return s;
}
