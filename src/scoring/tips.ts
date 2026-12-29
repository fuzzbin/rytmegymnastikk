import type { Exercise } from '../model/types';
import type { ScoreResult } from './match';

export function scoreLine(res: ScoreResult): string {
  let line = `${res.onTime} of ${res.total} notes on time`;
  if (res.miss) line += `, ${res.miss} missed`;
  if (res.extras) line += `, ${res.extras} extra tap${res.extras > 1 ? 's' : ''}`;
  return line + '.';
}

export function tipFor(res: ScoreResult, ex: Exercise): string {
  const ms = (v: number) => Math.abs(Math.round(v * 1000));
  if (res.miss > res.total / 3)
    return 'Many notes went by without a tap. Drop the tempo until you can read one beat ahead of where you’re playing, then build speed back up.';
  if (res.extras >= 2 && ex.events.some((e) => e.tiedFrom))
    return 'Extra taps often land on tied notes. A tie means hold, so the second note is silent: count it, don’t play it.';
  if (res.missAfterRest >= 2)
    return `${res.missAfterRest} of the misses came right after a rest. Count rests out loud (“1 &”) instead of waiting them out, and the next entry will be there.`;
  if (res.nOff >= 2 && Math.abs(res.meanOff) > 0.03 && Math.abs(res.meanOff) > Math.abs(res.meanBeat) + 0.015)
    return `Your off-beat notes were ${res.meanOff < 0 ? 'early' : 'late'} by about ${ms(res.meanOff)} ms, while on-beat notes were steadier. Say the subdivisions (“1 e & a”) under your breath so the off-beats have a place to land.`;
  if (res.mean < -0.02) return `You were rushing by about ${ms(res.mean)} ms on average. Let each note sit on the click rather than reaching for it.`;
  if (res.mean > 0.025) return `You were landing about ${ms(res.mean)} ms behind on average. Feel the subdivision before each note so you arrive with the beat, not after it.`;
  if (res.score >= 90) return 'Clean. Hide the counting and the moving line, or switch the metronome to count-in only, to make it a real sight-reading test.';
  return 'Look at where the red and amber dots cluster: that rhythm figure is the one to drill. Try again at a slower tempo if it keeps slipping.';
}
