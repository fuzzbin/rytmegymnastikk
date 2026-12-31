import type { Exercise } from '../model/types';
import type { ScoreResult } from './match';

export function scoreLine(res: ScoreResult): string {
  let line = `${res.onTime} av ${res.total} noter i tide`;
  if (res.miss) line += `, ${res.miss} bom`;
  if (res.extras) line += `, ${res.extras} ekstra tapp`;
  return line + '.';
}

export function tipFor(res: ScoreResult, ex: Exercise): string {
  const ms = (v: number) => Math.abs(Math.round(v * 1000));
  if (res.miss > res.total / 3)
    return 'Mange noter gikk forbi uten et tapp. Senk tempoet til du klarer å lese ett slag foran der du spiller, og øk deretter gradvis.';
  if (res.extras >= 2 && ex.events.some((e) => e.tiedFrom))
    return 'Ekstra tapp havner ofte på overbundne noter. En overbinding betyr hold, så den andre noten er stum: tell den, ikke spill den.';
  if (res.missAfterRest >= 2)
    return `${res.missAfterRest} av bommene kom rett etter en pause. Tell pausene høyt («1 &») i stedet for å vente dem ut, så sitter neste innsats.`;
  if (res.nOff >= 2 && Math.abs(res.meanOff) > 0.03 && Math.abs(res.meanOff) > Math.abs(res.meanBeat) + 0.015)
    return `Notene mellom slagene kom omtrent ${ms(res.meanOff)} ms for ${res.meanOff < 0 ? 'tidlig' : 'sent'}, mens notene på slaget var jevnere. Tell underdelingene (${ex.events.some((e) => e.tup) ? '«1 tri ol»' : '«1 &»'}) inni deg, så får de et sted å lande.`;
  if (res.mean < -0.02) return `Du lå i snitt ${ms(res.mean)} ms foran. La hver note hvile på klikket i stedet for å strekke deg etter det.`;
  if (res.mean > 0.025) return `Du lå i snitt ${ms(res.mean)} ms bak. Kjenn underdelingen før hver note, så kommer du sammen med slaget og ikke etter.`;
  if (res.score >= 90) return 'Rent spilt. Skjul tellingen og den løpende streken, eller velg bare opptelling på metronomen, så blir det en ekte prima vista-test.';
  return 'Se hvor de røde og gule prikkene samler seg: det er den rytmefiguren du bør øve på. Prøv saktere hvis den fortsetter å glippe.';
}
