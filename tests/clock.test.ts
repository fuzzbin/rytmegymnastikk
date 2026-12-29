import { describe, expect, it } from 'vitest';
import { heardTime } from '../src/audio/clock';

const stamp = (contextTime: number, performanceTime: number) => () => ({ contextTime, performanceTime });

describe('heardTime', () => {
  it('follows the output timestamp, extrapolated to now', () => {
    expect(heardTime({ currentTime: 10, getOutputTimestamp: stamp(9.8, 1000) }, 1010)).toBeCloseTo(9.81);
  });
  it('takes the larger delay when the timestamp under-reports, as WebKit does', () => {
    expect(heardTime({ currentTime: 10, outputLatency: 0.18, getOutputTimestamp: stamp(9.997, 1000) }, 1000)).toBeCloseTo(9.82);
  });
  it('uses the reported latency when there is no usable timestamp', () => {
    expect(heardTime({ currentTime: 10, outputLatency: 0.18 }, 1000)).toBeCloseTo(9.82);
    expect(heardTime({ currentTime: 10, outputLatency: 0.18, getOutputTimestamp: stamp(0, 0) }, 1000)).toBeCloseTo(9.82);
    expect(heardTime({ currentTime: 10, baseLatency: 0.01, outputLatency: 0 }, 1000)).toBeCloseTo(9.99);
  });
  it('ignores implausible timestamps', () => {
    expect(heardTime({ currentTime: 10, outputLatency: 0.05, getOutputTimestamp: stamp(3, 1000) }, 1000)).toBeCloseTo(9.95);
    expect(heardTime({ currentTime: 10, outputLatency: 0.05, getOutputTimestamp: stamp(10.4, 1000) }, 1000)).toBeCloseTo(9.95);
  });
  it('falls back to the scheduling clock when nothing is reported', () => {
    expect(heardTime({ currentTime: 10 }, 1000)).toBe(10);
  });
});
