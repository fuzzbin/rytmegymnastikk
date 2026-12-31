import './style.css';
import { arveName } from './model/meters';
import { maxLevel } from './model/patterns';
import { createEngine, type PlayRun, type Run } from './audio/run';
import { calibrate, calibrationMessage } from './scoring/calibration';
import { scoreHold } from './scoring/hold';
import { scoreRun } from './scoring/match';
import { suggestNudges, type Nudge } from './scoring/nudges';
import { createStore, recordRun, statsKey } from './storage/store';
import { $, hint } from './ui/dom';
import { bindKeyboard } from './ui/keyboard';
import { createPad } from './ui/pad';
import { bindPanels } from './ui/panels';
import { createPickView } from './ui/pick';
import { renderProgress } from './ui/progress';
import { showResult } from './ui/results';
import { createSettings } from './ui/settings';
import { appTitle } from './ui/summary';
import { isIOS } from './ui/silent-hint';
import { bindThemeSwitch } from './ui/theme';
import { createTapView } from './ui/tap-view';
import { createWakeLock } from './ui/wake-lock';

type Mode = 'tap' | 'pick';
let mode: Mode = 'tap';

const store = createStore();
const pad = createPad();
const wakeLock = createWakeLock();
const panels = bindPanels();
bindThemeSwitch(store);
const tapView = createTapView(store, pad);
const engine = createEngine(store.settings, { frame: onFrame, finish: onFinish });
const pickView = createPickView(store, {
  stopRun: () => stopRun(true),
  play: (ex) => startRun('pick', ex),
});
const settingsPanel = createSettings(store, {
  exerciseChanged() {
    if (mode === 'tap') newRhythm(); else pickView.newRound(false);
    renderProgress(store);
  },
  tempoChanged() { if (tapView.exercise() && !engine.current()) tapView.render(); },
  countsToggled() { if (!engine.current()) tapView.render(); },
  stopRun: () => stopRun(true),
  calibrate() {
    if (engine.current()?.kind === 'calib') return stopRun();
    if (mode !== 'tap') setMode('tap');
    panels.closeAll();
    startCalibration();
  },
});

const running = () => engine.current()?.kind;
const tapping = () => running() === 'tap' || running() === 'calib';

function updateButtons(): void {
  const kind = running();
  wakeLock.hold(!!kind);
  $('startBtn').textContent = kind === 'tap' ? 'Stopp' : 'Start';
  $('hearBtn').textContent = kind === 'listen' ? 'Stopp' : 'Hør den';
  $('pickPlay').textContent = kind === 'pick' ? 'Stopp' : 'Spill av';
  $('calibBtn').textContent = kind === 'calib' ? 'Stopp' : 'Kalibrer';
}

function stopRun(silent = false): void {
  const was = engine.stop();
  if (!was) return;
  tapView.sheet()?.hidePlayhead();
  if (!silent) {
    pad.big('');
    pad.small(was.kind === 'calib' ? 'Kalibrering stoppet' : hint('Stoppet. Trykk mellomrom for å starte på nytt', 'Stoppet. Tapp for å starte på nytt'));
  }
  updateButtons();
}

function startCalibration(): void {
  stopRun(true);
  engine.startCalibration();
  pad.big('');
  pad.small('Tapp på hvert klikk');
  updateButtons();
}

function startRun(kind: PlayRun['kind'], exercise = tapView.exercise()): void {
  stopRun(true);
  panels.closeAll();
  engine.start(kind, exercise);
  if (kind === 'tap') { tapView.clearFeedback(); tapView.render(); }
  pad.small(kind === 'tap' ? 'Opptelling…' : 'Lytt');
  updateButtons();
}

function newRhythm(): void {
  stopRun(true);
  tapView.newRhythm();
}

function onFrame(run: Run, heard: number): void {
  if (run.kind === 'calib') {
    const i = Math.floor((heard - run.t0) / run.spb);
    pad.big(i >= 0 && i < run.clicks.length ? String((i % 4) + 1) : '');
    return;
  }
  if (heard < run.tStart) {
    const b = Math.floor((heard - run.t0) / run.spb);
    pad.big(b >= 0 ? String((b % run.beats) + 1) : '');
    return;
  }
  if (run.kind === 'tap') {
    const prompt = run.hold ? 'Hold hver note' : 'Tapp hver note';
    if (pad.smallText() !== prompt) { pad.small(prompt); pad.big('●'); }
  }
  if (run.kind === 'listen') pad.big('♪');
  const tick = (heard - run.tStart) / run.spt;
  const sheet = tapView.sheet();
  if (store.settings.follow && run.kind !== 'pick' && tick < run.exercise.totalTicks) sheet?.movePlayhead(tick);
  else sheet?.hidePlayhead();
}

function onFinish(run: Run): void {
  tapView.sheet()?.hidePlayhead();
  updateButtons();
  if (run.kind === 'calib') return finishCalibration(run.clicks, run.rawTaps);
  if (run.kind === 'tap') return finishTap(run);
  pad.big('');
  pad.small(run.kind === 'listen' ? hint('Nå er det din tur: trykk mellomrom', 'Nå er det din tur: tapp her') : '');
}

function finishTap(run: PlayRun): void {
  const { settings } = store;
  const input = { ...run, latencyMs: settings.latency };
  const scored = scoreRun(input);
  const res = run.hold ? scoreHold(scored, { ...input, rawReleases: run.presses.ups(run.tEnd + 0.4) }) : scored;
  tapView.setFeedback(res);
  const stats = recordRun(store.stats, statsKey(run.exercise.meter, settings.level, run.hold), res.score, settings.tempo);
  store.persist();
  renderProgress(store);
  const nudges = suggestNudges(res.score, stats.recent.map((r) => r.s), settings.tempo, settings.level, maxLevel(settings.meter))
    .map((n) => (settings.arve && n.kind === 'levelUp' ? { ...n, label: `Bli ${arveName(settings.meter, n.level)}` } : n));
  showResult(res, run.exercise, nudges, applyNudge, !!settings.arve);
  pad.big('');
  pad.small(hint('Mellomrom for å prøve igjen, N for ny rytme', 'Tapp for å prøve igjen'));
}

function applyNudge(n: Nudge): void {
  if (n.kind === 'levelUp') {
    store.settings.level = n.level;
    store.persist();
    settingsPanel.sync();
    newRhythm();
    return;
  }
  settingsPanel.setTempo(n.bpm);
  if (n.kind === 'faster') newRhythm();
}

function finishCalibration(clicks: number[], taps: number[]): void {
  pad.big('');
  const result = calibrate(clicks, taps);
  if (!result) {
    $('calibMsg').textContent = 'For få tapp traff nær klikkene. Kalibrer på nytt og tapp på hvert klikk.';
    pad.small('Kalibreringen ble ikke fullført');
    return;
  }
  store.settings.latency = result.latency;
  store.persist();
  settingsPanel.sync();
  const message = calibrationMessage(result);
  $('calibMsg').textContent = message;
  pad.small(`${message} ${hint('Trykk mellomrom for å starte.', 'Tapp for å starte.')}`);
}

let arveTitle: string | undefined;

function showArve(): void {
  const on = !!store.settings.arve;
  $('arveBtn').setAttribute('aria-checked', String(on));
  if (on) arveTitle = appTitle(true, Math.random, arveTitle);
  document.title = $('title').textContent = on ? arveTitle! : appTitle(false);
  if (!on) $('arveLine').hidden = true;
}

$('arveBtn').addEventListener('click', () => {
  store.settings.arve = !store.settings.arve;
  store.persist();
  showArve();
  settingsPanel.fillLevels();
  renderProgress(store);
  // A running exercise keeps its sheet; the line above it follows at the next render.
  if (mode === 'tap' && !running()) tapView.render();
});

function tap(eventStamp: number, source: string | number = 'key'): void {
  if (engine.tap(eventStamp, source)) pad.flash();
}

const release = (eventStamp: number, source: string | number = 'key') => engine.release(eventStamp, source);

function showHold(): void {
  $('holdBtn').setAttribute('aria-checked', String(!!store.settings.hold));
}

$('holdBtn').addEventListener('click', () => {
  stopRun(true);
  store.settings.hold = !store.settings.hold;
  store.persist();
  showHold();
  renderProgress(store);
  tapView.clearFeedback();
  pad.big('');
  pad.small(store.settings.hold ? 'Holdemodus: hold hver note helt ut' : hint('Tapp her eller trykk mellomrom for å starte', 'Tapp her for å starte'));
  if (mode === 'tap') tapView.render();
});

function setMode(next: Mode): void {
  stopRun(true);
  mode = next;
  document.querySelectorAll<HTMLElement>('.modes button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
  $('tapMode').hidden = mode !== 'tap';
  $('pickMode').hidden = mode !== 'pick';
  $('layout').classList.toggle('picking', mode === 'pick');
  // The last tap result does not belong to the quiz.
  $('side').classList.toggle('quiz', mode === 'pick');
  if (mode === 'pick') pickView.show();
  else tapView.render();
}

$('startBtn').addEventListener('click', () => { if (running() === 'tap') stopRun(); else startRun('tap'); });
$('newBtn').addEventListener('click', newRhythm);
$('hearBtn').addEventListener('click', () => { if (running() === 'listen') stopRun(); else startRun('listen'); });
$('pickPlay').addEventListener('click', () => { if (running() === 'pick') stopRun(true); else startRun('pick', pickView.current()); });
document.querySelectorAll<HTMLElement>('.modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode as Mode)));

pad.el.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (tapping()) tap(e.timeStamp, e.pointerId);
  else if (!running() || running() === 'listen') startRun('tap');
});
// The finger may slide off the pad before it lifts.
for (const type of ['pointerup', 'pointercancel'] as const) window.addEventListener(type, (e) => release(e.timeStamp, e.pointerId));
// A long press must not open the context menu.
pad.el.addEventListener('contextmenu', (e) => e.preventDefault());
pad.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !running()) { e.preventDefault(); startRun('tap'); } });

bindKeyboard({
  tapping,
  running: () => !!running(),
  tapMode: () => mode === 'tap',
  tap,
  release,
  start: () => startRun('tap'),
  stop: () => stopRun(),
  newRhythm,
});
document.addEventListener('visibilitychange', () => { if (document.hidden && running()) stopRun(); });

let resizeTimer: ReturnType<typeof setTimeout>;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (running() === 'tap') return;
    if (mode === 'tap') tapView.render(); else pickView.resize();
  }, 150);
});

$('silentHint').hidden = !isIOS(navigator.userAgent, navigator.maxTouchPoints);
showArve();
showHold();
newRhythm();
renderProgress(store);
void document.fonts?.ready.then(() => { if (!engine.current()) tapView.render(); });
