let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft pink-leaning noise for silk / cotton paper realism
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 3.1;
  }
  return buffer;
}

export function playRibbonSlide(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = 0.85;
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, duration);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1150, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
  filter.frequency.exponentialRampToValueAtTime(880, now + duration);
  filter.Q.setValueAtTime(2.4, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.52);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.04);
}

export function playWaxPop(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Soft tactile seal pop (low resonant thump)
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(78, now + 0.14);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25);

  // Delicate antique gold overtone ping
  const chime = ctx.createOscillator();
  chime.type = 'triangle';
  chime.frequency.setValueAtTime(784, now + 0.03);
  chime.frequency.exponentialRampToValueAtTime(1046.5, now + 0.22);

  const cGain = ctx.createGain();
  cGain.gain.setValueAtTime(0.0001, now + 0.03);
  cGain.gain.linearRampToValueAtTime(0.055, now + 0.06);
  cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

  chime.connect(cGain);
  cGain.connect(ctx.destination);
  chime.start(now + 0.03);
  chime.stop(now + 0.6);
}

export function playPaperOpen(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = 0.72;
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, duration);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(640, now);
  filter.frequency.exponentialRampToValueAtTime(1850, now + 0.34);
  filter.frequency.exponentialRampToValueAtTime(720, now + duration);
  filter.Q.setValueAtTime(1.4, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.16);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
  src.stop(now + duration + 0.04);
}

export function playRevealChime(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [349.23, 440.0, 523.25, 659.25, 783.99]; // Warm Fmaj9 harp chord
  notes.forEach((freq, i) => {
    const start = now + i * 0.085;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.065, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.0001, start);
    oGain.gain.linearRampToValueAtTime(0.015, start + 0.02);
    oGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.75);

    osc.connect(gain);
    overtone.connect(oGain);
    gain.connect(ctx.destination);
    oGain.connect(ctx.destination);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + 1.55);
    overtone.stop(start + 0.85);
  });
}
