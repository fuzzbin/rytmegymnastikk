import type { GeneratedExercise, MeterId } from '../src/model/types';
import { loadLegacy } from './legacy';

/** Exercises from the prototype's generator, which still has the sixteenth levels. */
export function prototypeExercise(legacy: ReturnType<typeof loadLegacy>, meter: MeterId, level: number, bars: number): GeneratedExercise {
  legacy.settings.meter = meter;
  return { ...legacy.generate(meter, level, bars), meter };
}
