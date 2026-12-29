import { describe, expect, it, vi } from 'vitest';
import { isIOS } from '../src/ui/silent-hint';
import { createWakeLock } from '../src/ui/wake-lock';

function fakeApi() {
  const released: ReturnType<typeof vi.fn>[] = [];
  const request = vi.fn(async () => {
    const release = vi.fn(async () => {});
    released.push(release);
    return { release };
  });
  return { api: { request }, request, released };
}
const settle = () => new Promise((r) => setTimeout(r));

describe('wake lock', () => {
  it('is taken once while active and released afterwards', async () => {
    const { api, request, released } = fakeApi();
    const lock = createWakeLock(() => api);
    lock.hold(true); lock.hold(true); await settle();
    expect(request).toHaveBeenCalledTimes(1);
    lock.hold(false); await settle();
    expect(released[0]).toHaveBeenCalled();
  });
  it('releases a lock that arrives after the run has stopped', async () => {
    const { api, released } = fakeApi();
    const lock = createWakeLock(() => api);
    lock.hold(true); lock.hold(false); await settle();
    expect(released[0]).toHaveBeenCalled();
  });
  it('keeps exactly one lock through a quick restart', async () => {
    const { api, released } = fakeApi();
    const lock = createWakeLock(() => api);
    lock.hold(true); lock.hold(false); lock.hold(true); await settle();
    expect(released.filter((r) => !r.mock.calls.length)).toHaveLength(1);
  });
  it('does nothing when unsupported or refused', async () => {
    expect(() => createWakeLock(() => undefined).hold(true)).not.toThrow();
    const lock = createWakeLock(() => ({ request: () => Promise.reject(new Error('low battery')) }));
    lock.hold(true); await settle(); lock.hold(false);
  });
});

describe('isIOS', () => {
  it('recognises iPhone and iPad, including iPads that claim to be Macs', () => {
    expect(isIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIOS('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIOS('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false);
  });
});
