import { generate } from '../model/generator';
import { LEVEL_NAMES, familyOf } from '../model/meters';
import { maxLevel } from '../model/patterns';
import type { GeneratedExercise } from '../model/types';
import type { ScoreResult } from '../scoring/match';
import type { Store } from '../storage/store';
import { $ } from './dom';
import type { Pad } from './pad';
import { hideResult } from './results';
import { mountSheet, type MountedSheet } from './sheet';

/** The sheet for tap mode: current rhythm, description line and feedback. */
export function createTapView(store: Store, pad: Pad) {
  const { settings } = store;
  let ex: GeneratedExercise;
  let sheet: MountedSheet | null = null;
  let feedback: ScoreResult | null = null;

  function render(): void {
    if (!ex) return;
    const lvlName = LEVEL_NAMES[familyOf(settings.meter)][Math.min(settings.level, maxLevel(settings.meter)) - 1];
    const meterName = settings.meter === '2/2' ? 'Cut time' : settings.meter;
    const beatNote = settings.meter === '6/8' ? ' (dotted-quarter beat)' : settings.meter === '2/2' ? ' (half-note beat)' : '';
    $('meta').innerHTML = `<strong>Level ${settings.level}</strong>, ${lvlName.toLowerCase()}. ${meterName} at ${settings.tempo} bpm${beatNote}.`;
    sheet = mountSheet($('sheet'), ex, { counts: settings.showCounts, feedback });
    $('legend').hidden = !feedback;
  }

  function clearFeedback(): void {
    feedback = null;
    hideResult();
  }

  return {
    render,
    clearFeedback,
    exercise: () => ex,
    sheet: () => sheet,
    setFeedback(res: ScoreResult) { feedback = res; render(); },
    newRhythm() {
      ex = generate(settings.meter, settings.level, settings.bars, ex);
      clearFeedback();
      pad.big('');
      pad.small('Tap here or press Space to start');
      render();
    },
  };
}
