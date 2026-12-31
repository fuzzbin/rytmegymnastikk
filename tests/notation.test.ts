import { describe, expect, it } from 'vitest';
import { METERS } from '../src/model/meters';
import type { Exercise, MeterId } from '../src/model/types';
import { tickToX, type SheetOptions } from '../src/notation/layout';
import { renderSheet } from '../src/notation/render';
import { scoreRun } from '../src/scoring/match';
import { loadLegacy, seeded } from './legacy';
import { prototypeExercise } from './prototype';

function legacyRender(legacy: any, ex: Exercise, width: number, o: SheetOptions) {
  const el = { clientWidth: width, innerHTML: '', querySelectorAll: () => [] };
  const copy = structuredClone(ex); // the prototype writes x onto events
  const layout = legacy.renderSheet(el, copy, o);
  // Intentional differences: Norwegian counting syllables and labels.
  const html = el.innerHTML
    .replace(/>(\(?)trip(\)?)</g, '>$1tri$2<')
    .replace(/>(\(?)let(\)?)</g, '>$1ol$2<')
    .replace(/Rhythm notation, row/g, 'Noter, linje');
  return { html, layout };
}

describe('renderSheet', () => {
  it('produces the same SVG as the prototype', () => {
    const legacy = loadLegacy(), random = seeded(7);
    for (const meter of Object.keys(METERS) as MeterId[])
      for (let level = 1; level <= 6; level++)
        for (let i = 0; i < 6; i++) {
          const ex = prototypeExercise(legacy, meter, level, [1, 2, 4][i % 3]);
          const tapTicks = ex.events.map((e) => e.tick + random() * 0.5);
          const res = scoreRun({ exercise: ex, tStart: 1, tEnd: 1 + ex.totalTicks * 0.05, spt: 0.05, rawTaps: tapTicks.map((t) => 1 + t * 0.05), latencyMs: 0 });
          for (const width of [0, 320, 700, 1100])
            for (const o of [{}, { counts: true }, { compact: true }, { counts: true, feedback: res }] as SheetOptions[]) {
              // Cut time triplets are counted on purpose; the prototype left them blank.
              if (meter === '2/2' && o.counts && ex.events.some((e) => e.tup)) continue;
              const old = legacyRender(legacy, ex, width, o);
              const sheet = renderSheet(ex, width, o);
              // Tap marks share the playhead's mapping, tested in playhead.test.ts.
              const noTaps = (html: string) => html.replace(/<line [^>]*stroke-width="2.2"[^>]*\/>/g, '');
              expect(noTaps(sheet.html)).toBe(noTaps(old.html));
              // The playhead between barlines and the last note differs on purpose.
              for (const t of [0, ex.events[Math.floor(ex.events.length / 3)].tick, ex.totalTicks - 0.01])
                expect(tickToX(sheet.layout, ex, t)).toEqual(legacy.tickToX(old.layout, ex, t));
            }
        }
  });
});
