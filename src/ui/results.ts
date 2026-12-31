import type { Exercise } from '../model/types';
import { arveComment } from '../scoring/arve';
import type { ScoreResult } from '../scoring/match';
import type { Nudge } from '../scoring/nudges';
import { scoreLine, tipFor } from '../scoring/tips';
import { $, button } from './dom';

export function showResult(res: ScoreResult, ex: Exercise, nudges: Nudge[], onNudge: (n: Nudge) => void, arve: boolean): void {
  $('scoreNum').textContent = String(res.score);
  $('scoreLine').textContent = scoreLine(res);
  $('tipLine').textContent = tipFor(res, ex);
  $('arveLine').textContent = arve ? `Arve: ${arveComment(res, ex)}` : '';
  $('arveLine').hidden = !arve;
  $('nudges').replaceChildren(...nudges.map((n) => button('btn', n.label, () => onNudge(n))));
  $('result').hidden = false;
}

export const hideResult = (): void => { $('result').hidden = true; };
