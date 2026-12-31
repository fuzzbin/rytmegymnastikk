export interface KeyboardHooks {
  /** A run that takes taps is active. */
  tapping(): boolean;
  running(): boolean;
  tapMode(): boolean;
  tap(eventStamp: number): void;
  release(eventStamp: number): void;
  start(): void;
  stop(): void;
  newRhythm(): void;
}

const isField = (t: EventTarget | null) => t instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName);

export function bindKeyboard(h: KeyboardHooks): void {
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      const tapping = h.tapping();
      if (!tapping && (isField(e.target) || !h.tapMode())) return;
      e.preventDefault();
      if (e.repeat) return;
      if (tapping) h.tap(e.timeStamp);
      else h.start();
    } else if (e.key === 'Escape' && h.running()) {
      h.stop();
    } else if ((e.key === 'n' || e.key === 'N') && !isField(e.target) && !e.metaKey && !e.ctrlKey && !e.altKey && h.tapMode()) {
      h.newRhythm();
    }
  }, true);
  window.addEventListener('keyup', (e) => {
    if (e.code !== 'Space') return;
    h.release(e.timeStamp);
    if (h.tapMode() && !isField(e.target)) e.preventDefault();
  }, true);
}
