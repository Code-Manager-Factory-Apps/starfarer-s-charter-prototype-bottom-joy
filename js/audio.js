const SAVE_KEY = 'starfarers_charter_proto_v1';

let context = null;
let master = null;
let engineOscA = null;
let engineOscB = null;
let engineGain = null;
let engineFilter = null;
let muted = false;

function readMute() {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(SAVE_KEY);
    return raw ? Boolean(JSON.parse(raw).muted) : false;
  } catch { return false; }
}

function persistMute(value) {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(SAVE_KEY);
    const state = raw ? JSON.parse(raw) : {};
    state.muted = value;
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch { /* Audio remains usable when storage is unavailable. */ }
}

function init() {
  muted = readMute();
  if (context) {
    if (context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.28;
    master.connect(context.destination);
    context.resume().catch(() => {});
    return context;
  } catch { context = null; return null; }
}

function setMuted(value) {
  muted = Boolean(value);
  persistMute(muted);
  if (context && master) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(muted ? 0 : 0.28, now, 0.025);
  }
  return muted;
}

function envelope(gain, start, peak, duration, tail = 0.04) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  return tail;
}

function tone({ frequency = 440, endFrequency = frequency, duration = 0.15, type = 'sine', volume = 0.22, delay = 0, filter = 5000 } = {}) {
  const c = init();
  if (!c || muted || !master) return;
  const start = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  const lowpass = c.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(filter, start);
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, frequency), start);
  if (endFrequency !== frequency) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  envelope(gain, start, volume, duration);
  osc.connect(lowpass);
  lowpass.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.06);
  osc.onended = () => { osc.disconnect(); lowpass.disconnect(); gain.disconnect(); };
}

function setEngine(r) {
  const c = init();
  if (!c || !master) return;
  const level = Math.max(0, Math.min(1, Number(r) || 0));
  if (level < 0.04) {
    if (engineGain) {
      const now = c.currentTime;
      engineGain.gain.cancelScheduledValues(now);
      engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      const a = engineOscA; const b = engineOscB; const g = engineGain; const f = engineFilter;
      setTimeout(() => {
        if (engineGain !== g) return;
        try { a?.stop(); b?.stop(); a?.disconnect(); b?.disconnect(); f?.disconnect(); g?.disconnect(); } catch { /* Already stopped. */ }
        engineOscA = engineOscB = engineGain = engineFilter = null;
      }, 500);
    }
    return;
  }
  if (!engineGain) {
    engineOscA = c.createOscillator();
    engineOscB = c.createOscillator();
    engineGain = c.createGain();
    engineFilter = c.createBiquadFilter();
    engineOscA.type = 'sawtooth';
    engineOscB.type = 'triangle';
    engineOscA.frequency.value = 48;
    engineOscB.frequency.value = 73;
    engineOscB.detune.value = -9;
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 250;
    engineGain.gain.value = 0.0001;
    engineOscA.connect(engineFilter);
    engineOscB.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    engineOscA.start(); engineOscB.start();
  }
  const now = c.currentTime;
  engineGain.gain.setTargetAtTime(muted ? 0.0001 : 0.025 + level * 0.045, now, 0.07);
  engineFilter.frequency.setTargetAtTime(160 + level * 620, now, 0.09);
  engineOscA.frequency.setTargetAtTime(42 + level * 30, now, 0.1);
  engineOscB.frequency.setTargetAtTime(65 + level * 44, now, 0.1);
}

export const AudioSys = {
  get muted() { return muted; },
  init,
  setMuted,
  setEngine,
  playLaser() { tone({ frequency: 940, endFrequency: 260, duration: 0.12, type: 'sawtooth', volume: 0.18, filter: 2600 }); },
  playHit() { tone({ frequency: 145, endFrequency: 48, duration: 0.22, type: 'square', volume: 0.28, filter: 900 }); },
  playChime() {
    tone({ frequency: 660, endFrequency: 790, duration: 0.18, type: 'sine', volume: 0.16 });
    tone({ frequency: 990, endFrequency: 1120, duration: 0.24, type: 'sine', volume: 0.12, delay: 0.11 });
  },
  playEvent() {
    tone({ frequency: 520, endFrequency: 880, duration: 0.28, type: 'triangle', volume: 0.18, filter: 2200 });
    tone({ frequency: 310, endFrequency: 510, duration: 0.24, type: 'sine', volume: 0.12, delay: 0.08 });
  },
  playBoost() { tone({ frequency: 180, endFrequency: 920, duration: 0.38, type: 'sawtooth', volume: 0.19, filter: 1400 }); },
};

muted = readMute();
