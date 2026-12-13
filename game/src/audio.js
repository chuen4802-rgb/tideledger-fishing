// Synthesised sound: no audio files, everything is WebAudio oscillators and
// filtered noise — cast whoosh, plop, bite ding, reel clicks, splash, coins.
let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

// Browsers require a user gesture; the first key or click wakes the lake up.
export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startLakeAmbience();
}

function tone(freqFrom, freqTo, seconds, type = 'sine', gain = 0.2, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(seconds, filterFreq, gain = 0.25, type = 'lowpass', delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle looping water: slow filtered noise, kept very quiet.
function startLakeAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noiseBurst(0.35, 1600, 0.12, 'bandpass'); },
  plop() { tone(420, 90, 0.22, 'sine', 0.3); noiseBurst(0.12, 900, 0.1); },
  nibble() { tone(880, 660, 0.09, 'sine', 0.08); },
  bite() { tone(1320, 1320, 0.16, 'sine', 0.22); tone(1760, 1760, 0.22, 'sine', 0.18, 0.09); },
  strike() { noiseBurst(0.18, 2400, 0.16, 'bandpass'); tone(300, 520, 0.14, 'triangle', 0.16); },
  reel() { tone(1900, 1500, 0.03, 'square', 0.025); },
  surge() { tone(180, 90, 0.4, 'sawtooth', 0.08); noiseBurst(0.3, 700, 0.14); },
  splash() { noiseBurst(0.45, 1100, 0.3); tone(300, 70, 0.35, 'sine', 0.18); },
  snap() { tone(2400, 300, 0.12, 'square', 0.2); },
  escape() { tone(520, 240, 0.35, 'sine', 0.14); },
  landed() {
    sfx.splash();
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.16, i * 0.09));
  },
  coin() { tone(1568, 1568, 0.1, 'square', 0.07); tone(2093, 2093, 0.24, 'square', 0.07, 0.07); },
  buy() { sfx.coin(); tone(784, 1047, 0.2, 'triangle', 0.14, 0.12); },
  denied() { tone(220, 180, 0.18, 'square', 0.08); },
  page() { noiseBurst(0.12, 3000, 0.06, 'highpass'); },
  fanfare() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 'triangle', 0.16, i * 0.13)); },
};
