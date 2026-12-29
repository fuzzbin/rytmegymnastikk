import { LEVEL_NAMES, familyOf } from '../model/meters';
import type { Store } from '../storage/store';
import { $ } from './dom';

export function renderProgress({ settings, stats }: Store): void {
  const names = LEVEL_NAMES[familyOf(settings.meter)];
  $('progTitle').textContent = `Your progress in ${settings.meter === '2/2' ? 'cut time' : settings.meter}`;
  let html = '';
  for (let l = 1; l <= 6; l++) {
    const s = stats[`${settings.meter}|${l}`];
    const recent = s ? s.recent.slice(-5) : [];
    const avg = recent.length ? Math.round(recent.reduce((a, x) => a + x.s, 0) / recent.length) : null;
    html += `<div class="prog-row${l === settings.level ? ' current' : ''}">
      <span class="lv">${l}</span><span class="nm">${names[l - 1]}</span>
      <span class="val">${avg === null ? '–' : avg + '%'}</span>
      <span class="meter"><i style="width:${avg || 0}%"></i></span></div>`;
  }
  html += `<p class="hint">Bars show your average over the last five runs. Three runs at 90% or better unlock a level-up suggestion.</p>`;
  $('progress').innerHTML = html;
}
