import { LEVEL_NAMES, familyOf, levelName } from '../model/meters';
import { statsKey, type Store } from '../storage/store';
import { $ } from './dom';

export function renderProgress({ settings, stats }: Store): void {
  const names = LEVEL_NAMES[familyOf(settings.meter)];
  $('progTitle').textContent = `Din fremgang i ${settings.meter === '2/2' ? 'alla breve' : settings.meter}${settings.hold ? ', holdemodus' : ''}`;
  let html = '';
  for (let l = 1; l <= names.length; l++) {
    const s = stats[statsKey(settings.meter, l, settings.hold)];
    const recent = s ? s.recent.slice(-5) : [];
    const avg = recent.length ? Math.round(recent.reduce((a, x) => a + x.s, 0) / recent.length) : null;
    html += `<div class="prog-row${l === settings.level ? ' current' : ''}" title="${names[l - 1]}">
      <span class="lv">${l}</span><span class="nm">${levelName(settings.meter, l, !!settings.arve)}</span>
      <span class="val">${avg === null ? '–' : avg + '%'}</span>
      <span class="meter"><i style="width:${avg || 0}%"></i></span></div>`;
  }
  html += `<p class="hint">Søylene viser snittet av de fem siste forsøkene. Tre forsøk på 90 % eller bedre gir forslag om neste nivå.</p>`;
  $('progress').innerHTML = html;
}
