import { generate } from '../model/generator';
import { LEVEL_NAMES, arveName, familyOf } from '../model/meters';
import { maxLevel } from '../model/patterns';
import type { GeneratedExercise } from '../model/types';
import type { ScoreResult } from '../scoring/match';
import type { Store } from '../storage/store';
import { $, hint } from './dom';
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
    const meterName = settings.meter === '2/2' ? 'Alla breve' : settings.meter;
    const beatNote = settings.meter === '6/8' ? ' (slag på punktert fjerdedel)' : settings.meter === '2/2' ? ' (slag på halvnote)' : '';
    $('meta').innerHTML = `<strong>Nivå ${settings.level}</strong>, ${settings.arve ? `${arveName(settings.meter, settings.level)}: ` : ''}${lvlName.toLowerCase()}. ${meterName} i ${settings.tempo} bpm${beatNote}.`;
    // Only with a mouse: touch layouts give the room to the pad instead.
    const desktop = window.matchMedia('(pointer: fine) and (min-width: 701px)').matches;
    const room = desktop ? Math.max(170, window.innerHeight - 505) : undefined;
    sheet = mountSheet($('sheet'), ex, { counts: settings.showCounts, hold: !!settings.hold, feedback }, room);
    $('legend').hidden = !feedback;
    $('legendHold').hidden = !settings.hold;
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
      pad.small(settings.hold
        ? hint('Trykk mellomrom for å starte, og hold hver note helt ut', 'Tapp for å starte, og hold hver note helt ut')
        : hint('Tapp her eller trykk mellomrom for å starte', 'Tapp her for å starte'));
      render();
    },
  };
}
