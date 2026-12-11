// ============================================================
// CHROME UPRISING — bucle principal (rAF) + conexión de módulos
// ============================================================

import { Input } from "./input.js";
import { World, STATES } from "./world.js";
import { draw, getLetterbox } from "./render.js";
import { initAudio, playEvent, toggleMute, isMuted } from "./audio.js";
import { LOGICAL_W, LOGICAL_H } from "./config.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const input = new Input();
const world = new World();

// ---------- resize ----------
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

// ---------- audio: desbloquear en la primera interacción ----------
function unlockAudio() {
  initAudio();
}
window.addEventListener("pointerdown", unlockAudio, { once: true });
window.addEventListener("keydown", unlockAudio, { once: true });

// ---------- clicks: menú y selector de mejoras ----------
canvas.addEventListener("click", (e) => {
  const { scale, offsetX, offsetY } = getLetterbox(canvas);
  const lx = (e.clientX - offsetX) / scale;
  const ly = (e.clientY - offsetY) / scale;

  if (world.state === STATES.MENU) {
    world.startGame();
    return;
  }
  if (world.state === STATES.UPGRADE_SELECT) {
    const rects = world.upgradeRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (lx >= r.x && lx <= r.x + r.w && ly >= r.y && ly <= r.y + r.h) {
        world.selectUpgrade(i);
        return;
      }
    }
  }
});

// ---------- bucle ----------
let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); // dt en segundos reales, capped
  last = now;

  const snap = input.poll();

  // silencio (M) — lo gestiona main.js junto al audio
  if (snap.mutePressed) {
    const m = toggleMute();
    world.notify(m ? "AUDIO SILENCIADO" : "AUDIO ACTIVO");
  }

  world.update(dt, snap);

  // eventos de audio emitidos por la simulación
  for (const ev of world.drainEvents()) playEvent(ev);

  // render con letterbox
  const { scale, offsetX, offsetY } = getLetterbox(canvas);
  ctx.fillStyle = "#07080f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.rect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.clip();
  draw(ctx, world, now / 1000);
  ctx.restore();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);