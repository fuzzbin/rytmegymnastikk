type Sentinel = { release(): Promise<void> };
export interface WakeLockApi { request(type: 'screen'): Promise<Sentinel> }

/** Keeps the screen on while `hold(true)`. Silently does nothing where unsupported. */
export function createWakeLock(api: () => WakeLockApi | undefined = () => navigator.wakeLock) {
  let wanted = false;
  let current: Promise<Sentinel | null> | null = null;
  const release = (s: Sentinel | null) => { s?.release().catch(() => {}); };
  return {
    hold(active: boolean): void {
      if (active === wanted) return;
      wanted = active;
      if (active) current = api()?.request('screen').catch(() => null) ?? null;
      else { void current?.then(release); current = null; }
    },
  };
}
