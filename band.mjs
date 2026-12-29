// The Keelhaul Kettle Band • a little original syncopated 6/8 harbour tune.
// AudioTime, not the frame rate, schedules the notes. Start only on a gesture.
let ctx,
  bus,
  noise,
  at,
  beat = 0,
  phase = 'home',
  level = 0.55,
  enabled = true;
export function settings(volume, on) {
  level = volume;
  enabled = on;
  if (bus) bus.gain.setTargetAtTime(on ? level * 0.55 : 0, ctx.currentTime, 0.023);
}
export function arrange(value) {
  phase = value;
}
function tone(t, hz, life, amp, wave = 'sine', end = hz) {
  const s = ctx.createOscillator(),
    g = ctx.createGain();
  s.type = wave;
  s.frequency.setValueAtTime(hz, t);
  s.frequency.exponentialRampToValueAtTime(end, t + life);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.009);
  g.gain.exponentialRampToValueAtTime(0.0001, t + life);
  s.connect(g).connect(bus);
  s.start(t);
  s.stop(t + life + 0.02);
}
function hiss(t, life, vol, hz) {
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  s.buffer = noise;
  f.type = 'lowpass';
  f.frequency.value = hz;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + life);
  s.connect(f).connect(g).connect(bus);
  s.start(t);
  s.stop(t + life);
}
const line = [
  [76, 0, 72, 69, 0, 71, 72, 0, 79, 76, 0, 0],
  [74, 0, 0, 69, 71, 0, 76, 0, 74, 0, 0, 0],
  [71, 0, 67, 64, 0, 67, 72, 0, 71, 67, 0, 64],
  [65, 0, 69, 0, 72, 0, 71, 0, 0, 0, 0, 0],
  [0, 72, 76, 81, 0, 0, 79, 0, 76, 72, 0, 74],
  [77, 0, 0, 76, 0, 72, 69, 0, 0, 0, 0, 72],
  [74, 0, 71, 67, 0, 71, 74, 0, 77, 76, 0, 74],
  [72, 0, 0, 0, 0, 67, 69, 0, 64, 0, 0, 0],
];
const roots = [45, 38, 40, 41, 45, 41, 43, 36];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function score() {
  if (!enabled || document.hidden) return;
  if (at < ctx.currentTime) at = ctx.currentTime + 0.03;
  while (at < ctx.currentTime + 0.2) {
    const i = beat % 12,
      bar = Math.floor(beat / 12) % 8,
      root = roots[bar],
      note = line[bar][i];
    const action = phase === 'battle' || phase === 'drain';
    if (i % 3 === 0) tone(at, hz(root + (i === 3 ? 7 : i === 9 ? 12 : 0)), 0.51, 0.16, 'triangle');
    if (i === 2 || i === 8) {
      hiss(at, 0.055, 0.045, 3500);
      tone(at, hz(root + 19), 0.23, 0.055, 'triangle');
    }
    if (action) {
      if (i % 3 === 0) tone(at, 145, 0.22, 0.22, 'sine', 38);
      if (i % 3 === 1) hiss(at, 0.13, 0.13, 1050);
    }
    if (note && (Math.floor(beat / 96) % 3 !== 2 || i % 3 === 0)) {
      const pitch = hz(note - (phase === 'shop' ? 12 : 0));
      tone(at, pitch, 0.49, 0.085, 'sine');
      tone(at, pitch * 2.01, 0.12, 0.026);
      tone(at + 0.18, pitch, 0.37, 0.011);
    }
    beat++;
    at += action ? 0.116 : phase === 'build' ? 0.143 : 0.176;
  }
}
export function wake(music = true) {
  if (!enabled || !window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.connect(ctx.destination);
    bus.gain.value = level * 0.55;
    at = ctx.currentTime + 0.02;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const a = noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    if (music) {
      score(); // Queue the first beat on the same gesture as playback.
      setInterval(() => {
        if (ctx.state === 'running') score();
      }, 75);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend();
      else if (enabled) ctx.resume().catch(() => {});
    });
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
export function fx(k) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + 0.006;
  if (k === 'fire') {
    hiss(t, 0.28, 0.36, 1800);
    tone(t, 152, 0.38, 0.42, 'sine', 32);
    tone(t + 0.05, 680, 0.18, 0.08, 'triangle', 235);
  } else if (k === 'stone') {
    hiss(t, 0.17, 0.21, 2600);
    tone(t, 330, 0.095, 0.13, 'triangle', 77);
  } else if (k === 'clang') {
    tone(t, 1030, 0.32, 0.092);
    tone(t, 1930, 0.24, 0.078);
  } else if (k === 'breach') {
    for (const f of [493, 740, 987]) tone(t, f, 0.74, 0.12, 'triangle', f * 0.91);
  } else if (k === 'horn') {
    for (const f of [147, 220, 293]) tone(t, f, 0.84, 0.17, 'triangle', f * 1.06);
    hiss(t, 0.46, 0.09, 700);
  } else if (k === 'drop') {
    tone(t, 225, 0.16, 0.35, 'triangle', 95);
    hiss(t, 0.13, 0.34, 1600);
    tone(t + 0.05, 380, 0.1, 0.13, 'triangle', 200);
  } else if (k === 'coin') {
    tone(t, 880, 0.22, 0.22);
    tone(t + 0.09, 1320, 0.29, 0.14);
  } else if (k === 'bell') {
    for (const [f, v] of [
      [622, 0.2],
      [1250, 0.09],
      [1708, 0.04],
      [2440, 0.03],
    ])
      tone(t, f, 1.32, v);
  } else if (k === 'win') {
    [0, 3, 7, 12, 15, 19].forEach((n, i) => tone(t + i * 0.11, hz(60 + n), 0.64, 0.17, 'triangle'));
  } else tone(t, 520, 0.115, 0.13, 'sine', 730);
}
