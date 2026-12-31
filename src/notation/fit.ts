import type { Exercise } from '../model/types';
import { layoutSheet, type SheetOptions } from './layout';

const SCALES = [1.75, 1.6, 1.45, 1.3, 1.15];

/** How much the sheet can be enlarged and still fit within `maxHeight`. */
export function fitScale(ex: Exercise, width: number, maxHeight: number, options: SheetOptions = {}): number {
  return SCALES.find((s) => {
    const l = layoutSheet(ex, width / s, options);
    return l.rows.length * l.height * s <= maxHeight;
  }) ?? 1;
}
