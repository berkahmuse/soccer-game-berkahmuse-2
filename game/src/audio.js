// Procedural WebAudio sounds: whistle, kick, tackle thud and crowd roar.
// No audio files; everything is synthesized after the first user gesture.
let ctx = null;
let crowdGain = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    startCrowdBed();
  } catch (e) { ctx = null; }
}

function startCrowdBed() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = 700; filter.Q.value = 0.4;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0.035;
  src.connect(filter); filter.connect(crowdGain); crowdGain.connect(ctx.destination);
  src.start();
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx) return;
  const osc = ctx.createOscillator(); const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g); g.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + dur);
}

export function playWhistle(long) {
  if (!ctx) return;
  const dur = long ? 0.85 : 0.32;
  for (let i = 0; i < 3; i++) tone(2350 + i * 90, dur, "square", 0.018);
}
export function playKick(power) { tone(120 + power * 60, 0.13, "sine", 0.16 + power * 0.14, 45); }
export function playPass() { tone(150, 0.09, "sine", 0.09, 70); }
export function playTackle() { tone(90, 0.16, "triangle", 0.14, 40); }
export function playPost() { tone(880, 0.35, "triangle", 0.07, 620); }
export function playGoalRoar() {
  if (!ctx || !crowdGain) return;
  const t = ctx.currentTime;
  crowdGain.gain.cancelScheduledValues(t);
  crowdGain.gain.setValueAtTime(0.035, t);
  crowdGain.gain.linearRampToValueAtTime(0.30, t + 0.25);
  crowdGain.gain.exponentialRampToValueAtTime(0.045, t + 3.2);
  tone(523, 0.5, "triangle", 0.05); tone(659, 0.5, "triangle", 0.05); tone(784, 0.8, "triangle", 0.06);
}
export function playSave() { tone(300, 0.18, "triangle", 0.10, 140); }
