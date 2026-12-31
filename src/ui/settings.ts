import { LEVEL_NAMES, familyOf, levelName } from '../model/meters';
import { maxLevel } from '../model/patterns';
import type { MeterId } from '../model/types';
import type { Settings, Store } from '../storage/store';
import { $, button } from './dom';
import { summaryText } from './summary';

export interface SettingsHooks {
  /** Meter, level or bar count changed: a new rhythm is needed. */
  exerciseChanged(): void;
  tempoChanged(): void;
  countsToggled(): void;
  stopRun(): void;
  calibrate(): void;
}

export function createSettings(store: Store, hooks: SettingsHooks) {
  const { settings } = store;
  const input = (id: string) => $<HTMLInputElement>(id);
  const segments: (() => void)[] = [];

  function segment(id: string, values: string[], labels: string[], get: () => unknown, set: (v: string) => void): void {
    const el = $(id);
    const buttons = values.map((v, i) => {
      const b = button('', labels[i], () => { set(v); sync(); });
      b.removeAttribute('class');
      b.dataset.v = v;
      return b;
    });
    el.replaceChildren(...buttons);
    segments.push(() => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(get())))));
  }

  function fillLevels(): void {
    const sel = $<HTMLSelectElement>('levelSel');
    sel.innerHTML = LEVEL_NAMES[familyOf(settings.meter)].map((_, i) => `<option value="${i + 1}">${i + 1}. ${levelName(settings.meter, i + 1, !!settings.arve)}</option>`).join('');
    sel.value = String(settings.level);
  }

  function sync(): void {
    segments.forEach((s) => s());
    $<HTMLSelectElement>('levelSel').value = String(settings.level);
    input('tempo').value = String(settings.tempo);
    $('tempoRead').innerHTML = `${settings.tempo} <small>bpm</small>`;
    $<HTMLSelectElement>('clickSel').value = settings.click;
    input('showCounts').checked = settings.showCounts;
    input('followLine').checked = settings.follow;
    input('tapSound').checked = settings.tapSound;
    input('latency').value = String(settings.latency);
    $('latRead').textContent = String(settings.latency);
    $('summaryBtn').textContent = summaryText(settings);
  }

  function setTempo(v: number): void {
    settings.tempo = Math.max(30, Math.min(220, Math.round(v)));
    store.persist(); sync();
    hooks.tempoChanged();
  }

  segment('meterSeg', ['4/4', '3/4', '2/4', '2/2', '6/8'], ['4/4', '3/4', '2/4', '2/2', '6/8'], () => settings.meter,
    (v) => { settings.meter = v as MeterId; settings.level = Math.min(settings.level, maxLevel(settings.meter)); store.persist(); fillLevels(); hooks.exerciseChanged(); });
  segment('barsSeg', ['1', '2', '4'], ['1', '2', '4'], () => settings.bars,
    (v) => { settings.bars = Number(v); store.persist(); hooks.exerciseChanged(); });
  segment('countSeg', ['1', '2'], ['1 takt', '2 takter'], () => settings.countIn,
    (v) => { settings.countIn = Number(v); store.persist(); });

  const on = (id: string, type: string, fn: (el: HTMLInputElement) => void) => $(id).addEventListener(type, (e) => fn(e.target as HTMLInputElement));
  on('levelSel', 'change', (el) => { settings.level = Number(el.value); store.persist(); sync(); hooks.exerciseChanged(); });
  on('tempo', 'input', (el) => { hooks.stopRun(); setTempo(Number(el.value)); });
  on('tempoDown', 'click', () => { hooks.stopRun(); setTempo(settings.tempo - 4); });
  on('tempoUp', 'click', () => { hooks.stopRun(); setTempo(settings.tempo + 4); });
  on('clickSel', 'change', (el) => { settings.click = el.value as Settings['click']; store.persist(); });
  on('showCounts', 'change', (el) => { settings.showCounts = el.checked; store.persist(); hooks.countsToggled(); });
  on('followLine', 'change', (el) => { settings.follow = el.checked; store.persist(); });
  on('tapSound', 'change', (el) => { settings.tapSound = el.checked; store.persist(); });
  on('latency', 'input', (el) => { settings.latency = Number(el.value); store.persist(); $('latRead').textContent = String(settings.latency); });
  on('calibBtn', 'click', () => hooks.calibrate());

  fillLevels();
  sync();
  return { sync, setTempo, fillLevels };
}
