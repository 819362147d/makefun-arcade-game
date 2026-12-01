// audio.js — every sound is synthesized with WebAudio oscillators, so the
// game ships no audio files and works fully offline. The context is only
// created after a real user gesture (a key press or a click); before that,
// every call is a silent no-op, which also keeps the screenshot scenes mute.
let ctx = null;
let muted = false;
let master = null;

export function ensureAudio() {
  if (ctx !== null) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (ctx === null || muted || master === null) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, fromFreq, toFreq) {
  if (ctx === null || muted || master === null) return;
  const t0 = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(fromFreq, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t0 + dur);
  filter.Q.value = 1.1;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  paddle() {
    tone(240, 0.07, 'square', 0.16, 320);
  },
  wall() {
    tone(180, 0.05, 'square', 0.1, 150);
  },
  brick(combo) {
    const base = 420 + Math.min(combo, 8) * 40;
    tone(base, 0.09, 'triangle', 0.22, base * 1.6);
    noiseBurst(0.08, 0.14, 2600, 900);
  },
  core() {
    tone(520, 0.12, 'sawtooth', 0.16, 180);
    noiseBurst(0.12, 0.18, 1800, 500);
  },
  droneDown() {
    tone(300, 0.28, 'sawtooth', 0.2, 60);
    noiseBurst(0.25, 0.2, 1200, 200);
  },
  bossAlarm() {
    tone(196, 0.22, 'sawtooth', 0.18);
    setTimeout(() => tone(147, 0.22, 'sawtooth', 0.18), 200);
    setTimeout(() => tone(196, 0.3, 'sawtooth', 0.18), 400);
  },
  bossHit() {
    tone(190, 0.1, 'sawtooth', 0.16, 120);
    noiseBurst(0.07, 0.12, 2400, 1100);
  },
  bossDown() {
    tone(340, 0.7, 'sawtooth', 0.22, 40);
    noiseBurst(0.55, 0.24, 1500, 120);
    setTimeout(() => tone(523, 0.14, 'triangle', 0.18), 320);
    setTimeout(() => tone(784, 0.22, 'triangle', 0.18), 440);
  },
  split() {
    tone(660, 0.08, 'square', 0.14, 990);
    setTimeout(() => tone(880, 0.1, 'square', 0.12, 1320), 50);
  },
  laser() {
    tone(880, 0.14, 'square', 0.12, 220);
  },
  enemyShot() {
    tone(160, 0.18, 'sawtooth', 0.1, 90);
  },
  power() {
    tone(523, 0.09, 'sine', 0.2);
    setTimeout(() => tone(659, 0.09, 'sine', 0.2), 70);
    setTimeout(() => tone(784, 0.14, 'sine', 0.22), 140);
  },
  life() {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.2), i * 80));
  },
  shieldSave() {
    tone(700, 0.16, 'sine', 0.2, 1400);
    noiseBurst(0.1, 0.1, 3200, 1600);
  },
  lose() {
    tone(320, 0.5, 'sawtooth', 0.2, 70);
  },
  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.18), i * 90));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 160));
  },
  launch() {
    tone(300, 0.1, 'square', 0.14, 620);
  },
};
