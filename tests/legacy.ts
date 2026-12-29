import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../legacy/rhythm-dojo.html', import.meta.url), 'utf8');

function between(from: string, to: string): string {
  const a = html.indexOf(from), b = html.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`Legacy section not found: ${from}`);
  return html.slice(a, b);
}

export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Runs the prototype's own pure functions, for side-by-side comparison. */
export function loadLegacy(seed = 1) {
  const code = between("const DUR = ", '/* ---------- Audio')
    + between('function scoreRun', 'function finishTap')
    + between('function tipFor', '/* ---------- Calibration');
  const math = Object.create(Math) as Math;
  math.random = seeded(seed);
  return new Function('Math', `${code}
    return { PATS, METERS, settings, generate, mutate, signature, countLabel, renderSheet, tickToX, scoreRun, tipFor };`)(math) as any;
}
