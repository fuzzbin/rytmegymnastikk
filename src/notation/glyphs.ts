import type { RhythmEvent } from '../model/types';

export const f = (n: number): number => Math.round(n * 10) / 10;

export function headSVG(e: RhythmEvent, ex: number, cy: number): string {
  const x = f(ex);
  if (e.base === '1') return `<ellipse cx="${x}" cy="${cy}" rx="7.4" ry="4.7" fill="none" stroke="currentColor" stroke-width="2.4"/>`;
  const hollow = e.base === '2';
  let s = `<ellipse cx="${x}" cy="${cy}" rx="6.3" ry="4.4" transform="rotate(-20 ${x} ${cy})" ${hollow ? 'fill="none" stroke="currentColor" stroke-width="1.8"' : 'fill="currentColor"'}/>`;
  if (e.dot) s += `<circle cx="${f(x + 11)}" cy="${cy - 4}" r="2" fill="currentColor"/>`;
  return s;
}

export function restSVG(e: RhythmEvent, ex: number, cy: number): string {
  const x = f(ex);
  let s = '';
  switch (e.base) {
    case '1': s = `<rect x="${x - 6}" y="${cy}" width="12" height="5" fill="currentColor"/>`; break;
    case '2': s = `<rect x="${x - 6}" y="${cy - 5}" width="12" height="5" fill="currentColor"/>`; break;
    case '4': s = `<path d="M${x - 3} ${cy - 13} L${x + 3} ${cy - 6} L${x - 3} ${cy + 1} L${x + 3} ${cy + 7} Q${x - 5} ${cy + 4} ${x - 1} ${cy + 13}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`; break;
    case '8': s = `<circle cx="${x - 3}" cy="${cy - 6}" r="2.5" fill="currentColor"/><path d="M${x - 3} ${cy - 4.5} Q${x + 1} ${cy - 3} ${x + 4} ${cy - 7.5} L${x - 1} ${cy + 9}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`; break;
    case '16': s = `<circle cx="${x - 1.5}" cy="${cy - 8}" r="2.4" fill="currentColor"/><circle cx="${x - 4}" cy="${cy - 0.5}" r="2.4" fill="currentColor"/><path d="M${x - 1.5} ${cy - 6.5} Q${x + 2} ${cy - 5} ${x + 5} ${cy - 9.5} L${x - 2} ${cy + 14} M${x - 4} ${cy + 1} Q${x - 0.5} ${cy + 2.5} ${x + 2.6} ${cy - 1.6}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`; break;
  }
  if (e.dot) s += `<circle cx="${f(x + 9)}" cy="${cy - 4}" r="2" fill="currentColor"/>`;
  return s;
}

export function flagSVG(sx: number, top: number, n: number): string {
  let s = '';
  for (let k = 0; k < n; k++) {
    const t = top + k * 7;
    s += `<path d="M${sx} ${t} c0.6 6 9 8.6 8.4 19 c-0.4 -7 -5 -9.5 -8.4 -11.4 Z" fill="currentColor"/>`;
  }
  return s;
}
