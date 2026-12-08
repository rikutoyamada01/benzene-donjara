// =========================================================================
// 2. SOUND ENGINE (Strong Attack, Crisp Decay — Sakurai #10 Sound)
// =========================================================================
let audioCtx = null;
let soundOn = true;

function getAudio() {
  if (!soundOn) return null;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, type, dur, vol = 0.16, delay = 0, endFreq = null) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008); // Fast punchy attack!
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseHit(dur = 0.14, vol = 0.32, delay = 0, freq = 1400) {
  const ctx = getAudio();
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2.2);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const flt = ctx.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(freq, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(ctx.destination);
  src.start(t);
}

const SFX = {
  cursor() { tone(660, 'square', 0.035, 0.06, 0, 820); },
  place(combo) {
    // Punchy Mahjong/Donjara tile clack + rising chime
    noiseHit(0.06, 0.24, 0, 2200);
    const f = 380 * Math.pow(1.07, Math.min(combo, 6));
    tone(f, 'triangle', 0.11, 0.18, 0, f * 1.25);
    tone(f * 1.5, 'sine', 0.14, 0.12, 0.03);
  },
  pass() { tone(280, 'triangle', 0.09, 0.1, 0, 190); },
  remove() { tone(480, 'sawtooth', 0.11, 0.09, 0, 200); },
  yakuReady() {
    tone(587.33, 'square', 0.09, 0.1, 0.04);
    tone(880, 'triangle', 0.2, 0.18, 0.11);
    tone(1174.66, 'triangle', 0.25, 0.16, 0.18);
  },
  benImpact() {
    // Heavy tile slam + sub punch + metallic ring
    noiseHit(0.22, 0.42, 0, 950);
    tone(140, 'sawtooth', 0.38, 0.32, 0, 38);
    tone(280, 'square', 0.16, 0.16, 0.02, 110);
    tone(987.77, 'triangle', 0.36, 0.14, 0.04, 1480);
  },
  lightPop() {
    noiseHit(0.08, 0.22, 0, 1600);
    tone(523.25, 'triangle', 0.14, 0.16, 0, 783.99);
    tone(783.99, 'sine', 0.18, 0.12, 0.04);
  },
  yakumanCharge(durSec = 0.85) {
    // Sakurai tension "tame": deep sub throb + rising pitch sweep + heartbeat ticks
    tone(55, 'sawtooth', durSec, 0.22, 0, 190);
    tone(110, 'triangle', durSec, 0.16, 0, 440);
    [0, 0.24, 0.46, 0.64, 0.76].forEach((t, idx) => {
      if (t < durSec) tone(320 + idx * 110, 'square', 0.045, 0.09, t);
    });
  },
  yakumanBlast(triple = false) {
    if (triple) {
      // 3-stage nitro detonation (2,4,6 positions!)
      [0, 0.16, 0.32].forEach((d, idx) => {
        noiseHit(0.18 + idx * 0.08, 0.38 + idx * 0.06, d, 750 + idx * 200);
        tone(130 - idx * 18, 'sawtooth', 0.32, 0.32, d, 32);
      });
      tone(1046.5, 'triangle', 0.55, 0.18, 0.34, 1567.98);
    } else {
      // Lock-on beep -> massive TNT blast
      tone(880, 'square', 0.07, 0.12, 0);
      tone(1174.66, 'square', 0.07, 0.12, 0.09);
      tone(1567.98, 'square', 0.09, 0.14, 0.18);
      noiseHit(0.45, 0.52, 0.24, 520);
      tone(110, 'sawtooth', 0.58, 0.38, 0.24, 26);
    }
  },
  crystalChime() {
    [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => tone(f, 'sine', 0.32, 0.12, 0.18 + i * 0.055));
  },
  suction() {
    tone(220, 'sine', 0.36, 0.16, 0, 960);
    noiseHit(0.28, 0.18, 0.04, 1800);
  },
  fanfare(rank) {
    if (rank === 'SS' || rank === 'S') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => tone(n, 'triangle', 0.32, 0.16, i * 0.065));
      tone(1046.5, 'sawtooth', 0.55, 0.09, 0.38);
    } else if (rank === 'A') {
      [440, 554.37, 659.25, 880].forEach((n, i) => tone(n, 'triangle', 0.26, 0.15, i * 0.07));
    } else if (rank === 'B') {
      [392, 493.88, 587.33].forEach((n, i) => tone(n, 'triangle', 0.22, 0.14, i * 0.08));
    } else {
      tone(330, 'triangle', 0.15, 0.11, 0);
      tone(277, 'triangle', 0.24, 0.11, 0.12);
    }
  },
  tick() { tone(920 + Math.random() * 240, 'square', 0.022, 0.045); },
  stamp() { noiseHit(0.08, 0.28, 0, 1200); tone(180, 'triangle', 0.14, 0.22, 0, 75); },
  done() { tone(1046.5, 'triangle', 0.34, 0.18, 0); tone(1567.98, 'sine', 0.36, 0.14, 0.04); }
};

function isSoundEnabled() {
  return soundOn;
}

function setSoundEnabled(enabled, playTest = false) {
  soundOn = Boolean(enabled);
  if (soundOn && playTest) SFX.cursor();
  return soundOn;
}

function toggleSound() {
  return setSoundEnabled(!soundOn, true);
}
