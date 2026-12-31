/** Comments in the voice of Arve, the orchestra's conductor, for Arve mode. */
import type { Exercise, Random } from '../model/types';
import type { ScoreResult } from './match';
import { lengthFault } from './tips';

const COMMENTS = {
  great: [
    'Arve legger ned taktstokken og tar en kunstpause. Det er det høyeste han kan gi.',
    '«Sånn! Spill det akkurat slik på konserten, så slipper jeg å late som om jeg hørte noe annet.»',
    '«Hvem er du, og hva har du gjort med saksofonrekka?»',
    '«Dette var så presist at metronomen ble litt usikker på seg selv.»',
  ],
  good: [
    '«Bra! Nå mangler vi bare resten av takten på samme nivå.»',
    '«Det svinger. Ikke alltid samtidig med meg, men det svinger.»',
    '«Nesten! En gang til, og denne gangen ser du på dirigenten.»',
  ],
  weak: [
    '«Interessant tolkning. Komponisten hadde en annen.»',
    '«Vi tar det fra A. Og fra A mener jeg helt fra A.»',
    '«Jeg hørte noe. Jeg er bare ikke sikker på at det stod i noten.»',
  ],
  missing: [
    '«Hallo? Tenorsaksen? Vi begynte uten deg.»',
    '«Flisen kan ikke få skylda denne gangen. Det er ingen flis.»',
    '«Pause er fint, men ikke midt i soloen din.»',
  ],
  ties: [
    '«En bindebue betyr HOLD. Ikke «hold og spill en gang til for sikkerhets skyld».»',
    '«Bindebuen er ikke pynt. Jeg har sjekket.»',
  ],
  rests: [
    '«Pausen er ikke fri. Du skal telle i den, ikke tenke på kaffen.»',
    '«Etter pausen kommer det faktisk noter igjen. Hver eneste gang!»',
  ],
  rushing: [
    '«Du løper foran igjen. Det er ikke korpsmarsj med premie til førstemann.»',
    '«Flott tempo. Men resten av korpset er ikke kommet dit ennå, du ligger foran.»',
    '«Du kommer før slaget. Slaget føler seg oversett.»',
  ],
  dragging: [
    '«Du henger etter. Er det en ballade jeg ikke har fått beskjed om?»',
    '«Litt sent ute. Bussen går, og slaget gikk med den. Du står bak.»',
    '«Avslappet, ja. Men så langt bak slaget er selv ikke de store jazzheltene.»',
  ],
  short: [
    '«Mer luft! Den noten var betalt for i sin helhet, så hold den.»',
    '«Hold tonen! Du er blåser, ikke slagverker.»',
  ],
  long: [
    '«Pausen begynte. Saksofonen fikk tydeligvis ikke beskjeden.»',
    '«Nydelig lang tone. Synd den skulle vært kortere.»',
  ],
  quizRight: ['«Godt hørt! Ørene virker.»', '«Riktig. Du har faktisk hørt på øvelsen!»', '«Ja! Sånne ører vil jeg ha i korpset.»'],
  quizWrong: ['«Nei du. Hør en gang til, og ikke tenk på middagen.»', '«Godt forsøk. Feil, men godt.»', '«Den rytmen står i et annet stykke.»'],
};

const one = (list: string[], random: Random) => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

/** Follows the same order as the real tip, so the two never disagree. */
export function arveComment(res: ScoreResult, ex: Exercise, random: Random = Math.random): string {
  const kind = res.score >= 90 ? 'great'
    : res.miss > res.total / 3 ? 'missing'
    : lengthFault(res) ? (lengthFault(res) === 'long' ? 'long' : lengthFault(res) === 'tie' ? 'ties' : 'short')
    : res.extras >= 2 && ex.events.some((e) => e.tiedFrom) ? 'ties'
    : res.missAfterRest >= 2 ? 'rests'
    : res.mean < -0.02 ? 'rushing'
    : res.mean > 0.025 ? 'dragging'
    : res.score >= 70 ? 'good' : 'weak';
  return one(COMMENTS[kind], random);
}

export const arveQuizComment = (right: boolean, random: Random = Math.random): string =>
  one(right ? COMMENTS.quizRight : COMMENTS.quizWrong, random);
