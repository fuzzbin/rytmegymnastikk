export interface Audio { ctx: AudioContext; master: GainNode }

let audio: Audio | null = null;

/** Creates the AudioContext on first use (must follow a user gesture) and resumes it. */
export function getAudio(): Audio {
  if (!audio) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC({ latencyHint: 'interactive' });
    const master = ctx.createGain();
    master.gain.value = 0.85;
    master.connect(ctx.destination);
    audio = { ctx, master };
  }
  if (audio.ctx.state === 'suspended') void audio.ctx.resume();
  return audio;
}
