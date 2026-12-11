// ============================================================
// CHROME UPRISING — sintetizador ligero con Web Audio API
// Sin archivos de audio: todo generado proceduralmente.
// ============================================================

let ctx = null;
let master = null;
let noiseBuf = null;
let muted = false;

export function initAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    // buffer de ruido blanco reutilizable
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}

export function isMuted() { return muted; }
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; }
export function toggleMute() { setMuted(!muted); return muted; }

function tone({ freq = 440, end = 0, dur = 0.1, type = "square", vol = 0.2, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end > 0) osc.frequency.exponentialRampToValueAtTime(end, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.3, freq = 1000, delay = 0 }) {
  if (!ctx || muted || !noiseBuf) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(freq, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.15), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur);
}

// ---------- API de efectos ----------
export const sfx = {
  shoot_PULSE()  { tone({ freq: 950, end: 420, dur: 0.07, type: "square", vol: 0.14 }); },
  shoot_SPREAD() { tone({ freq: 700, end: 300, dur: 0.1, type: "sawtooth", vol: 0.12 }); tone({ freq: 900, end: 380, dur: 0.08, type: "square", vol: 0.08, delay: 0.02 }); },
  shoot_RAIL()   { tone({ freq: 180, end: 1400, dur: 0.18, type: "sawtooth", vol: 0.16 }); noise({ dur: 0.12, vol: 0.1, freq: 3000 }); },
  shoot_SEEKER() { tone({ freq: 320, end: 640, dur: 0.12, type: "square", vol: 0.1 }); },
  jump()         { tone({ freq: 240, end: 540, dur: 0.12, type: "triangle", vol: 0.18 }); },
  dash()         { noise({ dur: 0.16, vol: 0.22, freq: 1800 }); tone({ freq: 500, end: 120, dur: 0.14, type: "sawtooth", vol: 0.1 }); },
  hit()          { tone({ freq: 1500, end: 700, dur: 0.05, type: "square", vol: 0.1 }); },
  hurt()         { tone({ freq: 300, end: 90, dur: 0.22, type: "sawtooth", vol: 0.25 }); noise({ dur: 0.2, vol: 0.2, freq: 900 }); },
  explode()      { noise({ dur: 0.4, vol: 0.35, freq: 1200 }); tone({ freq: 140, end: 40, dur: 0.35, type: "sawtooth", vol: 0.2 }); },
  bigExplode()   { noise({ dur: 0.9, vol: 0.45, freq: 1500 }); tone({ freq: 90, end: 30, dur: 0.8, type: "sawtooth", vol: 0.3 }); },
  alarm() {
    for (let i = 0; i < 3; i++) {
      tone({ freq: 880, dur: 0.16, type: "square", vol: 0.2, delay: i * 0.4 });
      tone({ freq: 660, dur: 0.16, type: "square", vol: 0.2, delay: i * 0.4 + 0.2 });
    }
  },
  implant() {
    tone({ freq: 440, dur: 0.09, type: "triangle", vol: 0.2 });
    tone({ freq: 660, dur: 0.09, type: "triangle", vol: 0.2, delay: 0.09 });
    tone({ freq: 880, dur: 0.16, type: "triangle", vol: 0.22, delay: 0.18 });
  },
  pickup() { tone({ freq: 620, end: 1240, dur: 0.12, type: "triangle", vol: 0.18 }); },
  select() { tone({ freq: 520, dur: 0.06, type: "square", vol: 0.14 }); },
  deny()   { tone({ freq: 200, end: 120, dur: 0.15, type: "square", vol: 0.15 }); },
};

// Reproduce un evento emitido por la simulación (world.events)
export function playEvent(ev) {
  if (!ctx || muted) return;
  if (ev.startsWith("shoot_")) {
    const fn = sfx["shoot_" + ev.slice(6)];
    if (fn) fn();
    return;
  }
  if (sfx[ev]) sfx[ev]();
}