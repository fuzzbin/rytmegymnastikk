import { $ } from './dom';

export function createPad() {
  const el = $('pad'), big = $('padBig'), small = $('padSmall');
  // Only touch the DOM when the text changes; this is called every frame.
  const set = (node: HTMLElement, text: string) => { if (node.textContent !== text) node.textContent = text; };
  return {
    el,
    big: (text: string) => set(big, text),
    small: (text: string) => set(small, text),
    smallText: () => small.textContent,
    flash() {
      el.classList.add('hit');
      setTimeout(() => el.classList.remove('hit'), 90);
    },
  };
}

export type Pad = ReturnType<typeof createPad>;
