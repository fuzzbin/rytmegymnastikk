export interface OutputClock {
  currentTime: number;
  outputLatency?: number;
  baseLatency?: number;
  getOutputTimestamp?(): { contextTime?: number; performanceTime?: number };
}

/** No real output chain delays sound longer than this. */
const MAX_LAG = 0.5;

/**
 * The audio-clock time of the sound reaching the listener now. `currentTime` is
 * ahead of it by the output latency, which is large with Bluetooth. Use this for
 * anything shown in time with the sound, not for scheduling or scoring.
 */
export function heardTime(ctx: OutputClock, perfNow: number): number {
  const reported = Math.min(MAX_LAG, ctx.outputLatency || ctx.baseLatency || 0);
  let measured = 0;
  const stamp = ctx.getOutputTimestamp?.();
  if (stamp?.contextTime && stamp.performanceTime) {
    const lag = ctx.currentTime - (stamp.contextTime + (perfNow - stamp.performanceTime) / 1000);
    if (lag >= 0 && lag <= MAX_LAG) measured = lag;
  }
  // Either source can under-report, so trust the larger one.
  return ctx.currentTime - Math.max(measured, reported);
}
