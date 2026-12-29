import type { Store } from '../storage/store';
import { $ } from './dom';

export type Theme = 'light' | 'dark';

export const resolveTheme = (saved: Theme | undefined, systemDark: boolean): Theme => saved ?? (systemDark ? 'dark' : 'light');

/** The button names the mode it switches to. */
export function bindThemeSwitch(store: Store): void {
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const button = $('themeBtn');
  const current = () => resolveTheme(store.settings.theme, system.matches);
  const apply = () => {
    if (store.settings.theme) document.documentElement.dataset.theme = store.settings.theme;
    button.textContent = current() === 'dark' ? 'Lys modus' : 'Mørk modus';
  };
  button.addEventListener('click', () => {
    store.settings.theme = current() === 'dark' ? 'light' : 'dark';
    store.persist();
    apply();
  });
  system.addEventListener('change', apply);
  apply();
}
