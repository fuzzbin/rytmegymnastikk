/** Audio-clock time of a tap, corrected for how late the event handler ran. */
export function tapTime(audioNow: number, perfNow: number, eventStamp?: number): number {
  if (typeof eventStamp !== 'number') return audioNow;
  const lag = (perfNow - eventStamp) / 1000;
  return lag > 0 && lag < 0.1 ? audioNow - lag : audioNow;
}

/** Presses and releases of one run. `source` is 'key' or a pointer id. */
export function createPresses() {
  const downs: number[] = [], releases: number[] = [];
  let open: string | number | null = null;
  return {
    downs,
    press(at: number, source: string | number): void {
      if (open !== null) releases.push(at);
      downs.push(at);
      open = source;
    },
    release(at: number, source: string | number): boolean {
      if (open !== source) return false;
      releases.push(at);
      open = null;
      return true;
    },
    /** One release per press; a press still down lasts until `now`. */
    ups: (now: number): number[] => (open === null ? releases : [...releases, now]),
  };
}
