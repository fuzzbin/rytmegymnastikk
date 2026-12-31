import type { Item, NoteValue, Tick } from './types';

const DUR: Record<string, Tick> = { '1': 48, '2.': 36, '2': 24, '4.': 18, '4': 12, '8.': 9, '8': 6, '16': 3, '8t': 4, '4t': 8 };

/** Parses e.g. "8r 8" or "4~ 8 8": `r` rest, `~` tie to next, `t` triplet, `.` dotted. */
export function parsePattern(str: string): Item[] {
  return str.split(' ').map((raw) => {
    let tok = raw, tie = false, rest = false;
    if (tok.endsWith('~')) { tie = true; tok = tok.slice(0, -1); }
    if (tok.endsWith('r')) { rest = true; tok = tok.slice(0, -1); }
    const tup = tok.endsWith('t');
    const dot = tok.includes('.');
    const base = tok.replace('.', '').replace('t', '') as NoteValue;
    const d = DUR[tok];
    if (d === undefined) throw new Error(`Unknown note value "${raw}" in pattern "${str}"`);
    return { d, base, dot, rest, tie, tup };
  });
}
