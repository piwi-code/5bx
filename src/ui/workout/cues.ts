let ctx: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from a click handler. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, delay: number, length: number): void {
  if (!ctx || ctx.state !== 'running') return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.25, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

export function playCue(cue: 'count' | 'start' | 'end'): void {
  if (cue === 'count') tone(660, 0, 0.12);
  if (cue === 'start') tone(990, 0, 0.5);
  if (cue === 'end') {
    tone(784, 0, 0.3);
    tone(523, 0.2, 0.5);
  }
  if (cue !== 'count') navigator.vibrate?.(200);
}
