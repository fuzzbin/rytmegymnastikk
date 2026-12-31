export function blip(dest: AudioNode, t: number, freq: number, dur: number, vol: number, type: OscillatorType = 'sine'): void {
  const ctx = dest.context;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}

export type ClickKind = 'accent' | 'beat' | 'sub';

export function clickAt(dest: AudioNode, t: number, kind: ClickKind): void {
  if (kind === 'accent') blip(dest, t, 1760, 0.05, 0.5);
  else if (kind === 'beat') blip(dest, t, 1320, 0.045, 0.34);
  else blip(dest, t, 990, 0.03, 0.13);
}

export function noteAt(dest: AudioNode, t: number): void {
  blip(dest, t, 523.25, 0.13, 0.5, 'triangle');
  blip(dest, t, 1046.5, 0.05, 0.16);
}

/** A note that sounds for `length` seconds. */
export function sustainAt(dest: AudioNode, t: number, length: number): void {
  const ctx = dest.context;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(523.25, t);
  const end = t + Math.max(0.08, length - 0.04);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.4, t + 0.01);
  g.gain.setValueAtTime(0.4, end - 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(end + 0.02);
}

/** The player's own tone, sounding until the returned function is called. */
export function startTone(dest: AudioNode): () => void {
  const ctx = dest.context;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = 330;
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.005);
  o.connect(g); g.connect(dest);
  o.start();
  return () => {
    g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.015);
    o.stop(ctx.currentTime + 0.1);
  };
}

export const tapBlip = (dest: AudioNode): void => blip(dest, dest.context.currentTime, 330, 0.07, 0.22);
