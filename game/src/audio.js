// Synthesised sound: no audio files, just oscillators and filtered noise.
// The context is created on the first user gesture (browser policy), and
// every cue is a short envelope so nothing can drone or clip.

export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise(seconds, filterFrom, filterTo, volume, delay = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(filterFrom, t0);
    filter.frequency.exponentialRampToValueAtTime(filterTo, t0 + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(kind, data = {}) {
      if (!ensure() || muted) return;
      switch (kind) {
        case 'cast': noise(0.35, 500, 2400, 0.16); break;
        case 'plop': tone(420, 90, 0.22, 'sine', 0.3); noise(0.18, 900, 300, 0.12); break;
        case 'nibble': tone(300, 180, 0.12, 'sine', 0.12); break;
        case 'bite': noise(0.3, 1400, 500, 0.3); tone(880, 880, 0.14, 'triangle', 0.18); break;
        case 'hook': tone(520, 940, 0.16, 'triangle', 0.22); noise(0.2, 1600, 700, 0.16); break;
        case 'surge': noise(0.45, 700, 1800, 0.14); break;
        case 'spook': noise(0.25, 1200, 400, 0.18); break;
        case 'caught': {
          const base = data.rarity >= 2 ? 660 : 523;
          [0, 4, 7, 12].forEach((step, i) => {
            tone(base * Math.pow(2, step / 12), base * Math.pow(2, step / 12),
              0.34, 'triangle', 0.2, i * 0.09);
          });
          noise(0.4, 1000, 350, 0.2);
          break;
        }
        case 'snapped': tone(1400, 120, 0.28, 'sawtooth', 0.14); noise(0.2, 2400, 600, 0.2); break;
        case 'escaped':
        case 'missed': tone(392, 262, 0.4, 'triangle', 0.16); break;
        case 'coin': tone(1320, 1760, 0.18, 'square', 0.07); break;
        case 'buy': tone(784, 784, 0.14, 'triangle', 0.16); tone(1046, 1046, 0.22, 'triangle', 0.16, 0.1); break;
        case 'click': tone(700, 700, 0.06, 'triangle', 0.1); break;
        case 'day': [523, 659, 784].forEach((f, i) => tone(f, f, 0.4, 'sine', 0.14, i * 0.14)); break;
        default: break;
      }
    },
  };
}
