import { describe, expect, it } from 'vitest';
import { resolveTheme } from '../src/ui/theme';
import { summaryText } from '../src/ui/summary';

describe('resolveTheme', () => {
  it('follows the system until the user chooses', () => {
    expect(resolveTheme(undefined, true)).toBe('dark');
    expect(resolveTheme(undefined, false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('summaryText', () => {
  it('lists level, meter, tempo and bars', () => {
    expect(summaryText({ level: 4, meter: '4/4', tempo: 72, bars: 2 })).toBe('Nivå 4 · 4/4 · 72 bpm · 2 takter');
    expect(summaryText({ level: 1, meter: '2/2', tempo: 60, bars: 1 })).toBe('Nivå 1 · 2/2 · 60 bpm · 1 takt');
  });
});
