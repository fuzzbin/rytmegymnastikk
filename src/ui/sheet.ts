import type { Exercise } from '../model/types';
import { fitScale } from '../notation/fit';
import { f } from '../notation/glyphs';
import { tickToX, type Layout, type SheetOptions } from '../notation/layout';
import { renderSheet } from '../notation/render';

export interface MountedSheet {
  layout: Layout;
  /** Shows the playhead at a tick position. */
  movePlayhead(tick: number): void;
  hidePlayhead(): void;
}

/** With `maxHeight`, the notation is enlarged to use the room available. */
export function mountSheet(el: HTMLElement, ex: Exercise, options: SheetOptions = {}, maxHeight?: number): MountedSheet {
  // Room for feedback is always counted, so the notes keep their size after a run.
  const scale = maxHeight ? fitScale(ex, el.clientWidth, maxHeight, { ...options, feedback: { notes: {}, tapTicks: [] } }) : 1;
  const { layout, html } = renderSheet(ex, el.clientWidth / scale, options);
  el.innerHTML = html;
  const heads = Array.from(el.querySelectorAll('svg'), (s) => s.querySelector('.ph')!);
  let visibleRow = -1;
  const hidePlayhead = () => {
    heads[visibleRow]?.setAttribute('visibility', 'hidden');
    visibleRow = -1;
  };
  return {
    layout,
    hidePlayhead,
    movePlayhead(tick) {
      const p = tickToX(layout, ex, tick);
      if (!p) return;
      if (p.row !== visibleRow) hidePlayhead();
      const ph = heads[p.row];
      ph.setAttribute('x1', String(f(p.x)));
      ph.setAttribute('x2', String(f(p.x)));
      ph.setAttribute('visibility', 'visible');
      visibleRow = p.row;
    },
  };
}
