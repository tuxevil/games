/* Sonidos UI sintetizados con WebAudio (sin archivos de audio). */

const Sound = (() => {
  let ctx = null;
  let enabled = localStorage.getItem("tg-sound") !== "off";

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function blip({ freq = 880, to = null, dur = 0.06, type = "square", gain = 0.035 } = {}) {
    if (!enabled) return;
    try {
      const ac = ensureCtx();
      if (!ac) return;
      const osc = ac.createOscillator();
      const vol = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (to) osc.frequency.exponentialRampToValueAtTime(to, ac.currentTime + dur);
      vol.gain.setValueAtTime(gain, ac.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(vol).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch (_) { /* audio no disponible */ }
  }

  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      localStorage.setItem("tg-sound", enabled ? "on" : "off");
      if (enabled) blip({ freq: 660, to: 990, dur: 0.09 });
      return enabled;
    },
    hover: () => blip({ freq: 1500, dur: 0.025, gain: 0.015 }),
    click: () => blip({ freq: 880, to: 440, dur: 0.07 }),
    confirm: () => blip({ freq: 523, to: 1046, dur: 0.12, gain: 0.04 }),
  };
})();