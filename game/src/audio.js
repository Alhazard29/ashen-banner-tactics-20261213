// Tiny WebAudio synth: no audio files, every sound is two oscillators and a filter.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type = 'triangle', gain = 0.12, slide = 0) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration, never a crash */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'sine', 0.06),
  step: () => tone(180, 0.05, 'triangle', 0.04),
  swing: () => tone(420, 0.12, 'sawtooth', 0.05, -260),
  bow: () => tone(900, 0.1, 'sine', 0.07, -500),
  hit: () => { tone(140, 0.16, 'square', 0.1, -60); tone(90, 0.2, 'triangle', 0.12); },
  crit: () => { tone(1200, 0.14, 'square', 0.08, -700); tone(160, 0.22, 'square', 0.12, -80); },
  miss: () => tone(520, 0.14, 'sine', 0.05, 240),
  fire: () => tone(220, 0.4, 'sawtooth', 0.09, 480),
  heal: () => { tone(523, 0.16, 'sine', 0.08); setTimeout(() => tone(784, 0.22, 'sine', 0.08), 90); },
  death: () => tone(300, 0.45, 'triangle', 0.12, -230),
  turn: () => tone(440, 0.12, 'triangle', 0.07),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.1), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.1), i * 160)),
};
