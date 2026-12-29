import { isMeterId } from '../model/meters';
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

export function createStore(storage: () => Storage = () => localStorage): Store {
  let saved: { settings?: Partial<Settings>; stats?: Record<string, LevelStats>; pick?: Partial<PickStats> } = {};
  try { saved = JSON.parse(storage().getItem(STORAGE_KEY) || '{}') || {}; } catch { saved = {}; }
  const settings: Settings = { ...DEFAULTS, ...saved.settings };
  if (settings.level > 6 || settings.level < 1) settings.level = 1;
  if (!isMeterId(settings.meter)) settings.meter = '4/4';
  const stats = saved.stats || {};
  const pick: PickStats = { right: 0, total: 0, streak: 0, best: 0, ...saved.pick };
  return {
    settings, stats, pick,
    persist() {
      try { storage().setItem(STORAGE_KEY, JSON.stringify({ settings, stats, pick })); } catch { /* storage unavailable */ }
    },
  };
}

export function recordRun(stats: Store['stats'], key: string, score: number, bpm: number): LevelStats {
  const s = stats[key] || (stats[key] = { tries: 0, best: 0, recent: [] });
  s.tries++; s.best = Math.max(s.best, score);
  s.recent.push({ s: score, bpm });
  if (s.recent.length > 12) s.recent.shift();
  return s;
}
