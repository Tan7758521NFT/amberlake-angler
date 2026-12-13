// Tiny synthesized soundscape: no audio files, everything is oscillators and noise.
// Browsers require a user gesture first, so the context wakes on the first input.

let ctx = null;
let master = null;
let muted = false;

export function wakeAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startLakeAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

// Gentle looping water: filtered noise breathing on a slow LFO.
function startLakeAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 2.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 480;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast()   { noiseBurst(0.35, 0.12, 2400); tone(700, 0.3, 'sine', 0.04, 180); },
  splash() { noiseBurst(0.4, 0.22, 900); },
  nibble() { tone(1150, 0.07, 'sine', 0.06); },
  bite()   { tone(880, 0.12, 'square', 0.07); setTimeout(() => tone(1320, 0.16, 'square', 0.07), 90); },
  hook()   { tone(320, 0.18, 'triangle', 0.16, 640); noiseBurst(0.25, 0.18, 1200); },
  reelTick() { tone(1900, 0.03, 'square', 0.025); },
  snap()   { noiseBurst(0.12, 0.3, 4000); tone(1500, 0.25, 'sawtooth', 0.08, 300); },
  escape() { tone(520, 0.4, 'sine', 0.1, 220); noiseBurst(0.3, 0.12, 800); },
  catchJingle(rare) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => tone(n, 0.34, 'triangle', 0.13), i * 105));
  },
  coin()   { tone(1568, 0.1, 'square', 0.06); setTimeout(() => tone(2093, 0.22, 'square', 0.06), 70); },
  buy()    { tone(784, 0.12, 'triangle', 0.12); setTimeout(() => tone(1175, 0.2, 'triangle', 0.12), 90); },
  denied() { tone(196, 0.22, 'square', 0.08); },
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => setTimeout(() => tone(n, 0.5, 'triangle', 0.11), i * 170)); },
};
