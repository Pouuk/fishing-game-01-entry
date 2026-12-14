// Synthesised sound: no audio files, just oscillators and filtered noise.
// The context starts on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.2, delay = 0, type = 'lowpass') {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(t0);
}

export const sfx = {
  castCharge() { tone(180, 0.35, 'sine', 0.05, 420); },
  castRelease() { noise(0.32, 2600, 0.14, 0, 'bandpass'); },
  plop() { tone(340, 0.16, 'sine', 0.22, 90); noise(0.14, 900, 0.12); },
  nibble() { tone(880, 0.07, 'triangle', 0.10); },
  bite() { tone(1180, 0.12, 'triangle', 0.2); tone(1560, 0.16, 'triangle', 0.18, null, 0.07); },
  hook() { noise(0.1, 3200, 0.2, 0, 'highpass'); tone(520, 0.14, 'square', 0.07, 780); },
  reelClick() { noise(0.03, 4200, 0.06, 0, 'highpass'); },
  strain() { tone(96, 0.22, 'sawtooth', 0.06, 74); },
  splash(big = false) { noise(big ? 0.55 : 0.3, 1100, big ? 0.34 : 0.2); },
  lineBreak() { tone(1400, 0.2, 'square', 0.12, 300); noise(0.2, 2000, 0.16); },
  escape() { tone(620, 0.3, 'sine', 0.14, 240); },
  catchJingle(legendary = false) {
    const notes = legendary ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.34, 'triangle', 0.17, null, i * 0.11));
  },
  coin() { tone(1320, 0.09, 'square', 0.07); tone(1760, 0.16, 'square', 0.07, null, 0.06); },
  buy() { tone(784, 0.12, 'triangle', 0.14); tone(1047, 0.2, 'triangle', 0.14, null, 0.09); },
  denied() { tone(220, 0.18, 'square', 0.08, 180); },
  uiClick() { tone(740, 0.05, 'triangle', 0.07); },
};
