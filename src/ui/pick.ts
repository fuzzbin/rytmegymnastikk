import { signature } from '../model/exercise';
import { arveQuizComment } from '../scoring/arve';
import { generate, mutate, randInt } from '../model/generator';
import type { GeneratedExercise } from '../model/types';
import type { Store } from '../storage/store';
import { $ } from './dom';
import { mountSheet } from './sheet';

export interface PickHooks {
  stopRun(): void;
  play(exercise: GeneratedExercise): void;
}

/** Hear and pick: one played rhythm among three notated ones. */
export function createPickView(store: Store, hooks: PickHooks) {
  const { settings, pick: stats } = store;
  let ex: GeneratedExercise | null = null;
  let options: GeneratedExercise[] = [];
  let minis: HTMLElement[] = [];
  let answered = false;

  function renderScore(): void {
    $('pickScore').textContent = stats.total
      ? `${stats.right} av ${stats.total} riktige, ${stats.streak} på rad (beste ${stats.best})`
      : 'Trykk Spill av for å høre den første rytmen';
  }

  function renderSheets(): void {
    options.forEach((o, i) => mountSheet(minis[i], o, { compact: true }));
  }

  function render(): void {
    const buttons = options.map((_, i) => {
      const b = document.createElement('button');
      b.className = 'choice';
      b.innerHTML = `<span class="letter">${'ABC'[i]}</span><div class="mini"></div>`;
      b.setAttribute('aria-label', `Alternativ ${'ABC'[i]}`);
      b.addEventListener('click', () => answer(i, b));
      return b;
    });
    $('choices').replaceChildren(...buttons);
    minis = buttons.map((b) => b.querySelector<HTMLElement>('.mini')!);
    renderSheets();
    renderScore();
  }

  function newRound(autoplay: boolean): void {
    hooks.stopRun();
    const target = generate(settings.meter, settings.level, Math.min(settings.bars, 2), ex);
    const taken = new Set([signature(target)]);
    const opts = [target];
    for (let i = 0; i < 2; i++) { const d = mutate(target, settings.level, taken); if (d) opts.push(d); }
    for (let i = opts.length - 1; i > 0; i--) { const j = randInt(i + 1, Math.random); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    ex = target; options = opts; answered = false;
    render();
    $('pickMsg').textContent = '';
    $('pickNext').hidden = true;
    if (autoplay) hooks.play(target);
  }

  function answer(i: number, btn: HTMLElement): void {
    if (answered) return;
    answered = true;
    const ok = options[i] === ex;
    (Array.from($('choices').children) as HTMLButtonElement[]).forEach((b, k) => { b.disabled = true; if (options[k] === ex) b.classList.add('correct'); });
    if (!ok) btn.classList.add('wrong');
    stats.total++;
    if (ok) { stats.right++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); }
    else stats.streak = 0;
    store.persist();
    $('pickMsg').textContent = ok ? 'Riktig.' : `Ikke den. Det var ${'ABC'[options.indexOf(ex!)]}. Trykk Spill av for å høre den igjen mens du leser.`;
    if (settings.arve) $('pickMsg').textContent += ` Arve: ${arveQuizComment(ok)}`;
    $('pickNext').hidden = false;
    renderScore();
    $('pickNext').focus();
  }

  $('pickNext').addEventListener('click', () => newRound(true));

  return {
    newRound,
    /** Shows the current round, or makes one if the meter changed. */
    show() { if (!ex || ex.meter !== settings.meter) newRound(false); else render(); },
    current(): GeneratedExercise { if (!ex) newRound(false); return ex!; },
    resize: renderSheets,
  };
}
