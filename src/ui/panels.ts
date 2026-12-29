import { $ } from './dom';

/** The "more settings" popover, and on phones the settings and progress sheets. */
export function bindPanels() {
  const toggles: [button: string, flag: string][] = [['moreBtn', 'more'], ['summaryBtn', 'settings'], ['progressBtn', 'progress']];
  const set = (flag: string, open: boolean) => {
    document.body.classList.toggle(`open-${flag}`, open);
    for (const [id, f] of toggles) if (f === flag) $(id).setAttribute('aria-expanded', String(open));
  };
  const closeAll = () => toggles.forEach(([, f]) => set(f, false));
  for (const [id, flag] of toggles)
    $(id).addEventListener('click', () => set(flag, !document.body.classList.contains(`open-${flag}`)));
  $('doneBtn').addEventListener('click', closeAll);
  $('closeProgressBtn').addEventListener('click', closeAll);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
  document.addEventListener('pointerdown', (e) => {
    if (!(e.target as Element).closest('#settings, #side, #moreBtn, #summaryBtn, #progressBtn')) closeAll();
  });
  return { closeAll };
}
