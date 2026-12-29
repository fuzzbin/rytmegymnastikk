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

export const tapBlip = (dest: AudioNode): void => blip(dest, dest.context.currentTime, 330, 0.07, 0.22);
