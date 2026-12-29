import type { Exercise } from '../model/types';
import type { ScoreResult } from '../scoring/match';
import type { Nudge } from '../scoring/nudges';
import { scoreLine, tipFor } from '../scoring/tips';
import { $, button } from './dom';

export function showResult(res: ScoreResult, ex: Exercise, nudges: Nudge[], onNudge: (n: Nudge) => void): void {
  $('scoreNum').textContent = String(res.score);
  $('scoreLine').textContent = scoreLine(res);
  $('tipLine').textContent = tipFor(res, ex);
  $('nudges').replaceChildren(...nudges.map((n) => button('btn', n.label, () => onNudge(n))));
  $('result').hidden = false;
}

export const hideResult = (): void => { $('result').hidden = true; };
