// Coral Hour sound synth: every effect is generated with WebAudio, no
// audio files. Sounds map 1:1 onto mechanics event names.
let ctx = null;
let master = null;

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.2, filterFreq = 900, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

const SOUNDS = {
  cast: () => noise(0.35, 0.12, 1600),
  splash: () => { noise(0.3, 0.22, 700); tone(320, 0.18, 'sine', 0.1, 140); },
  nibble: () => tone(880, 0.09, 'sine', 0.12, 660),
  bite: () => { tone(1175, 0.14, 'triangle', 0.28); tone(1568, 0.2, 'triangle', 0.24, null, 0.09); },
  hook: () => { noise(0.22, 0.2, 900); tone(520, 0.16, 'triangle', 0.2, 780); },
  perfectHook: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.22, null, i * 0.07)),
  reel: () => tone(1900 + Math.random() * 500, 0.03, 'square', 0.045),
  creak: () => tone(140, 0.16, 'sawtooth', 0.07, 95),
  jump: () => { noise(0.26, 0.18, 800); tone(420, 0.2, 'sine', 0.1, 210); },
  catch: () => [659, 880, 1109, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.24, null, i * 0.09)),
  escape: () => tone(392, 0.3, 'triangle', 0.16, 233),
  break: () => { noise(0.12, 0.3, 2600); tone(220, 0.34, 'triangle', 0.16, 110, 0.05); },
  coin: () => { tone(1568, 0.12, 'square', 0.12); tone(2093, 0.24, 'square', 0.12, null, 0.08); },
  buy: () => [784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, null, i * 0.08)),
  denied: () => tone(196, 0.2, 'square', 0.12, 147),
  ui: () => tone(740, 0.06, 'sine', 0.1),
};

export function playEvent(name, muted) {
  if (muted || !ctx) return;
  const fn = SOUNDS[name];
  if (fn) fn();
}
