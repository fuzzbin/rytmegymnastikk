/** Audio-clock time of a tap, corrected for how late the event handler ran. */
export function tapTime(audioNow: number, perfNow: number, eventStamp?: number): number {
  if (typeof eventStamp !== 'number') return audioNow;
  const lag = (perfNow - eventStamp) / 1000;
  return lag > 0 && lag < 0.1 ? audioNow - lag : audioNow;
}
