// ============================================================
// CHROME UPRISING — renderizado 2D cyberpunk (Canvas 2D)
// Sprites procedimentales, parallax, lluvia neón, HUD y CRT.
// ============================================================

import { LOGICAL_W, LOGICAL_H, PALETTE, WEAPONS, IMPLANTS, LEVEL } from "./config.js";

// ---------- letterbox ----------
export function getLetterbox(canvas) {
  const scale = Math.min(canvas.width / LOGICAL_W, canvas.height / LOGICAL_H);
  return {
    scale,
    offsetX: (canvas.width - LOGICAL_W * scale) / 2,
    offsetY: (canvas.height - LOGICAL_H * scale) / 2,
  };
}

// pseudo-aleatorio determinista para la ciudad
const prand = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- ciudad en parallax (3 capas, lazy) ----------
let cityLayers = null;
function buildCity() {
  const layers = [];
  const defs = [
    { count: 46, minH: 120, maxH: 320, speed: 0.15, color: "#0d1226", neonChance: 0.25 },
    { count: 40, minH: 180, maxH: 420, speed: 0.35, color: "#131a38", neonChance: 0.4 },
    { count: 34, minH: 240, maxH: 520, speed: 0.6, color: "#1b2447", neonChance: 0.55 },
  ];
  const neonColors = [PALETTE.cyan, PALETTE.magenta, PALETTE.green, PALETTE.amber];
  for (const d of defs) {
    const buildings = [];
    let x = 0;
    for (let i = 0; i < d.count; i++) {
      const w = 60 + prand(i * 3 + d.speed * 100) * 110;
      const h = d.minH + prand(i * 7 + 1) * (d.maxH - d.minH);
      buildings.push({
        x, w, h,
        signs: Array.from({ length: 3 }, (_, k) => ({
          oy: 20 + prand(i * 11 + k) * (h - 60),
          color: neonColors[Math.floor(prand(i * 13 + k) * neonColors.length)],
          on: prand(i * 17 + k) > 0.35,
        })),
      });
      x += w + 14 + prand(i * 5) * 60;
    }
    layers.push({ ...d, buildings, span: x });
  }
  return layers;
}

// ---------- lluvia ----------
let rainDrops = null;
function getRain() {
  if (!rainDrops) {
    rainDrops = Array.from({ length: 90 }, (_, i) => ({
      x: prand(i) * (LOGICAL_W + 200),
      y: prand(i + 99) * LOGICAL_H,
      len: 14 + prand(i + 7) * 18,
      speed: 700 + prand(i + 3) * 500,
    }));
  }
  return rainDrops;
}

export function draw(ctx, world, t) {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  drawBackground(ctx, world, t);
  drawCity(ctx, world, t);

  // mundo con cámara + shake
  const shakeX = world.camera.shake > 0 ? (Math.random() - 0.5) * 10 * world.camera.shake : 0;
  const shakeY = world.camera.shake > 0 ? (Math.random() - 0.5) * 10 * world.camera.shake : 0;
  ctx.save();
  ctx.translate(-world.camera.x + shakeX, shakeY);

  drawTerrain(ctx, world, t);
  drawPickups(ctx, world, t);
  drawEnemies(ctx, world, t);
  if (world.boss) drawBoss(ctx, world, t);
  drawPlayer(ctx, world, t);
  drawProjectiles(ctx, world);
  drawParticles(ctx, world);
  drawAllyDrone(ctx, world, t);

  ctx.restore();

  drawRain(ctx, t);
  drawHUD(ctx, world, t);
  drawOverlays(ctx, world, t);
  drawCRT(ctx, t);

  ctx.restore();
}

// ---------- fondo ----------
function drawBackground(ctx, world, t) {
  const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  g.addColorStop(0, "#0a0d1e");
  g.addColorStop(0.6, "#07080f");
  g.addColorStop(1, "#0d0a18");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
}

function drawCity(ctx, world, t) {
  if (!cityLayers) cityLayers = buildCity();
  for (const layer of cityLayers) {
    const off = (world.camera.x * layer.speed) % layer.span;
    for (let rep = -1; rep <= Math.ceil(LOGICAL_W / layer.span); rep++) {
      for (const b of layer.buildings) {
        const x = b.x - off + rep * layer.span;
        if (x + b.w < -20 || x > LOGICAL_W + 20) continue;
        const y = LOGICAL_H - 80 - b.h;
        ctx.fillStyle = layer.color;
        ctx.fillRect(x, y, b.w, b.h + 80);
        // antena
        if (prand(b.x) > 0.7) {
          ctx.fillRect(x + b.w / 2 - 1, y - 26, 2, 26);
          ctx.fillStyle = PALETTE.red;
          if (Math.sin(t * 3 + b.x) > 0) ctx.fillRect(x + b.w / 2 - 2, y - 30, 4, 4);
        }
        // carteles luminosos
        for (const s of b.signs) {
          if (!s.on) continue;
          const flicker = prand(b.x + s.oy + Math.floor(t * 8)) > 0.08;
          if (!flicker) continue;
          ctx.fillStyle = s.color;
          ctx.globalAlpha = 0.7;
          ctx.fillRect(x + 6, y + s.oy, b.w - 12, 3);
          ctx.globalAlpha = 1;
        }
      }
    }
  }
}

// ---------- terreno ----------
function drawTerrain(ctx, world, t) {
  for (const s of world.solids) {
    if (s.kind === "ground") {
      ctx.fillStyle = "#141a33";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = "#232c52";
      ctx.fillRect(s.x, s.y, s.w, 4);
      // línea de neón
      ctx.fillStyle = PALETTE.cyan;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(s.x, s.y, s.w, 1);
      ctx.globalAlpha = 1;
    } else if (s.kind === "cover") {
      ctx.fillStyle = "#1b2447";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = PALETTE.amber;
      ctx.globalAlpha = 0.6;
      ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
      ctx.globalAlpha = 1;
      // franjas de peligro
      ctx.fillStyle = PALETTE.amber;
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 3; i++) ctx.fillRect(s.x + 6 + i * 18, s.y + 6, 8, s.h - 12);
      ctx.globalAlpha = 1;
    } else if (s.kind === "arena") {
      // muro de la arena del jefe
      ctx.fillStyle = "#2a0f1c";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = PALETTE.red;
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6);
      ctx.fillRect(s.x + s.w - 3, s.y, 3, s.h);
      ctx.globalAlpha = 1;
    }
  }

  // plataformas one-way
  for (const p of world.platforms) {
    ctx.fillStyle = "#1b2447";
    ctx.fillRect(p.x, p.y, p.w, 12);
    ctx.fillStyle = PALETTE.cyan;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(p.x, p.y, p.w, 2);
    ctx.globalAlpha = 1;
    // soportes
    ctx.fillStyle = "#232c52";
    ctx.fillRect(p.x + 8, p.y + 12, 6, 8);
    ctx.fillRect(p.x + p.w - 14, p.y + 12, 6, 8);
  }
}

// ---------- jugador: silueta ciborg articulada ----------
function drawPlayer(ctx, world, t) {
  const p = world.player;
  if (world.state === "GAMEOVER") return;
  if (p.invulnTimer > 0 && Math.floor(t * 12) % 2 === 0) return; // parpadeo

  const cx = p.x + p.w / 2;
  const bottom = p.y + p.h;
  const crouch = p.crouching;
  const bodyH = crouch ? p.h : p.h;
  const hipY = bottom - (crouch ? 16 : 26);
  const shoulderY = p.y + (crouch ? 10 : 16);

  // estela de dash
  if (p.dashTimer > 0) {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(cx - p.facing * 26 - p.w / 2, p.y + 6, p.w, p.h - 12);
    ctx.globalAlpha = 1;
  }

  // piernas animadas al correr
  const running = Math.abs(p.vx) > 30 && p.onGround;
  const phase = p.x * 0.06;
  ctx.strokeStyle = "#39406b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  const legSwing = running ? Math.sin(phase) * 10 : (p.onGround ? 4 : 8);
  drawLeg(ctx, cx - 4, hipY, legSwing, bottom);
  drawLeg(ctx, cx + 4, hipY, -legSwing, bottom);
  // piernas cibernéticas (implante)
  if (p.implants.includes("legs")) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.5;
    drawLeg(ctx, cx - 4, hipY, legSwing, bottom);
    drawLeg(ctx, cx + 4, hipY, -legSwing, bottom);
  }

  // torso
  ctx.fillStyle = "#232c52";
  ctx.fillRect(cx - 9, shoulderY, 18, hipY - shoulderY + 4);
  // placa de pecho
  ctx.fillStyle = PALETTE.darkSteel;
  ctx.fillRect(cx - 7, shoulderY + 3, 14, 10);
  ctx.fillStyle = p.implants.includes("arm") ? PALETTE.amber : PALETTE.cyan;
  ctx.fillRect(cx - 4, shoulderY + 6, 8, 3);

  // cabeza + visera brillante
  ctx.fillStyle = "#2a3050";
  ctx.fillRect(cx - 7, p.y - 2, 14, 14);
  ctx.fillStyle = PALETTE.cyan;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(cx - 5 + p.facing * 2, p.y + 3, 8, 3);
  ctx.globalAlpha = 1;

  // brazo que gira en la dirección de apuntado (8 direcciones)
  const sx = cx, sy = shoulderY + 6;
  const ang = p.aimAngle;
  const armLen = 22;
  const ex = sx + Math.cos(ang) * armLen;
  const ey = sy + Math.sin(ang) * armLen;
  ctx.strokeStyle = p.implants.includes("arm") ? PALETTE.amber : "#39406b";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  // arma en la punta
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(ang);
  ctx.fillStyle = WEAPONS[p.weapon].color;
  ctx.fillRect(0, -3, 14, 6);
  ctx.fillStyle = "#e8ecff";
  ctx.fillRect(10, -2, 6, 4);
  ctx.restore();

  // mira láser (Óptica Táctica)
  if (p.implants.includes("optic")) {
    ctx.strokeStyle = PALETTE.red;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(ang) * 900, ey + Math.sin(ang) * 900);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // escudo subdérmico
  if (p.shieldActive) {
    ctx.strokeStyle = PALETTE.green;
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, p.y + p.h / 2, p.w + 8, p.h / 2 + 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawLeg(ctx, x, hipY, swing, bottom) {
  ctx.beginPath();
  ctx.moveTo(x, hipY);
  ctx.lineTo(x + swing * 0.5, hipY + (bottom - hipY) * 0.55);
  ctx.lineTo(x + swing, bottom);
  ctx.stroke();
}

// ---------- enemigos ----------
function drawEnemies(ctx, world, t) {
  for (const e of world.enemies) {
    if (e.dead) continue;
    const flash = e.hitFlash > 0;
    const cx = e.x + e.w / 2;

    if (e.type === "ANDROID") {
      const crouchH = e.crouching ? 0.75 : 1;
      const h = e.h * crouchH;
      const y = e.y + e.h - h;
      ctx.fillStyle = flash ? "#ffffff" : "#3a4266";
      ctx.fillRect(cx - 12, y + 6, 24, h - 20);
      ctx.fillRect(cx - 8, y, 16, 12);
      // piernas
      ctx.strokeStyle = "#2a3050";
      ctx.lineWidth = 4;
      const step = Math.sin(e.x * 0.08) * 6;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + h - 14); ctx.lineTo(cx - 5 + step, e.y + e.h);
      ctx.moveTo(cx + 5, y + h - 14); ctx.lineTo(cx + 5 - step, e.y + e.h);
      ctx.stroke();
      // ojo rojo
      ctx.fillStyle = e.stunTimer > 0 ? PALETTE.magenta : PALETTE.red;
      ctx.fillRect(cx - 4 + e.facing * 2, y + 4, 7, 3);
      // arma
      ctx.fillStyle = "#8a93b5";
      ctx.fillRect(cx + e.facing * 8, y + 14, e.facing * 14, 4);
    } else if (e.type === "DRONE") {
      ctx.fillStyle = flash ? "#ffffff" : "#4a2050";
      ctx.beginPath();
      ctx.ellipse(cx, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.magenta;
      ctx.fillRect(cx - 3, e.y + e.h / 2 - 3, 6, 6);
      // rotores
      ctx.strokeStyle = "#8a93b5";
      ctx.lineWidth = 2;
      const spin = Math.sin(t * 30) * 10;
      ctx.beginPath();
      ctx.moveTo(cx - 14 - spin, e.y - 2); ctx.lineTo(cx - 14 + spin, e.y - 2);
      ctx.moveTo(cx + 14 - spin, e.y - 2); ctx.lineTo(cx + 14 + spin, e.y - 2);
      ctx.stroke();
      if (e.stunTimer > 0) sparks(ctx, cx, e.y, t);
    } else if (e.type === "TURRET") {
      // base
      ctx.fillStyle = flash ? "#ffffff" : "#3a4266";
      ctx.fillRect(e.x, e.y + e.h - 14, e.w, 14);
      ctx.fillRect(cx - 12, e.y + 4, 24, e.h - 16);
      // cañón hacia el ángulo bloqueado (8 dir)
      const a = e.lockedAngle;
      ctx.save();
      ctx.translate(cx, e.y + 10);
      ctx.rotate(a);
      ctx.fillStyle = PALETTE.amber;
      ctx.fillRect(0, -3, 20, 6);
      ctx.restore();
      // aviso luminoso antes de disparar
      if (e.telegraph > 0) {
        ctx.fillStyle = PALETTE.red;
        ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 25);
        ctx.beginPath();
        ctx.arc(cx, e.y + 10, 8 + e.telegraph * 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (e.type === "SPIDER") {
      // Mecha Araña (élite)
      ctx.fillStyle = flash ? "#ffffff" : "#5a1830";
      ctx.beginPath();
      ctx.ellipse(cx, e.y + e.h / 2 - 4, e.w / 2, e.h / 2 - 4, 0, 0, Math.PI * 2);
      ctx.fill();
      // blindaje
      ctx.strokeStyle = PALETTE.steel;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, e.y + e.h / 2 - 4, e.w / 2 - 6, e.h / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // patas
      ctx.strokeStyle = "#8a2f4f";
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const ph = t * 6 + i;
        const lx = cx - e.w / 2 + (i * e.w) / 2;
        ctx.beginPath();
        ctx.moveTo(lx + 6, e.y + e.h / 2);
        ctx.lineTo(lx - 6, e.y + e.h - 2 + Math.sin(ph) * 2);
        ctx.moveTo(lx + e.w / 3, e.y + e.h / 2);
        ctx.lineTo(lx + e.w / 3 + 6, e.y + e.h - 2 + Math.cos(ph) * 2);
        ctx.stroke();
      }
      // núcleo exposed
      ctx.fillStyle = PALETTE.magenta;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4);
      ctx.fillRect(cx - 4, e.y + 6, 8, 8);
      ctx.globalAlpha = 1;
      if (e.stunTimer > 0) sparks(ctx, cx, e.y, t);
    }

    // barra de vida de élite
    if (e.elite && e.hp < e.maxHp) {
      ctx.fillStyle = "#00000066";
      ctx.fillRect(e.x, e.y - 8, e.w, 4);
      ctx.fillStyle = PALETTE.red;
      ctx.fillRect(e.x, e.y - 8, e.w * (e.hp / e.maxHp), 4);
    }
  }

  // drones de suministro
  for (const d of world.supplyDrones) {
    if (d.dead) continue;
    ctx.fillStyle = d.hitFlash > 0 ? "#ffffff" : "#0f3a2a";
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.fillStyle = PALETTE.green;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 5);
    ctx.fillRect(d.x + 4, d.y + d.h - 6, d.w - 8, 3);
    ctx.globalAlpha = 1;
    // hélice
    ctx.strokeStyle = "#8a93b5";
    ctx.lineWidth = 2;
    const spin = Math.sin(t * 25) * 14;
    ctx.beginPath();
    ctx.moveTo(d.x + d.w / 2 - 14 - spin, d.y - 3); ctx.lineTo(d.x + d.w / 2 + 14 + spin, d.y - 3);
    ctx.stroke();
    // etiqueta
    ctx.fillStyle = PALETTE.green;
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SUPPLY", d.x + d.w / 2, d.y - 8);
  }
}

function sparks(ctx, x, y, t) {
  ctx.strokeStyle = PALETTE.magenta;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    const a = t * 20 + i * 2.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10);
    ctx.stroke();
  }
}

// ---------- jefe ----------
function drawBoss(ctx, world, t) {
  const b = world.boss;
  const bob = Math.sin(b.bobPhase) * 8;
  const cx = b.x, cy = b.y + bob;
  const flash = b.hitFlash > 0;

  // láser (telegraph o fire)
  if (b.laser.state === "telegraph") {
    ctx.strokeStyle = PALETTE.red;
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 20);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(LEVEL.bossTriggerX, b.laser.y);
    ctx.lineTo(LEVEL.width, b.laser.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.red;
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("// LASER ARMING //", cx, b.laser.y - 12);
  } else if (b.laser.state === "fire") {
    ctx.fillStyle = PALETTE.red;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(LEVEL.bossTriggerX, b.laser.y - 7, LEVEL.width - LEVEL.bossTriggerX, 14);
    ctx.fillStyle = "#ffffff";
    ctx.globalAlpha = 0.9;
    ctx.fillRect(LEVEL.bossTriggerX, b.laser.y - 2, LEVEL.width - LEVEL.bossTriggerX, 4);
    ctx.globalAlpha = 1;
  }

  // estructura blindada
  ctx.fillStyle = flash ? "#ffffff" : (b.phase2 ? "#3a1024" : "#20264a");
  ctx.fillRect(cx - b.w / 2, cy - b.h / 2, b.w, b.h);
  // placas
  ctx.strokeStyle = b.phase2 ? PALETTE.red : PALETTE.steel;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  for (let i = 1; i < 4; i++) {
    ctx.strokeRect(cx - b.w / 2 + 10, cy - b.h / 2 + i * (b.h / 4) - 20, b.w - 20, 40);
  }
  ctx.globalAlpha = 1;
  // luces de advertencia
  ctx.fillStyle = b.phase2 ? PALETTE.red : PALETTE.amber;
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * (b.phase2 ? 10 : 3));
  ctx.fillRect(cx - b.w / 2 + 6, cy - b.h / 2 + 6, 8, 8);
  ctx.fillRect(cx + b.w / 2 - 14, cy + b.h / 2 - 14, 8, 8);
  ctx.globalAlpha = 1;

  // torretas destructibles
  for (const tr of b.turrets) {
    const tx = cx + tr.dx, ty = cy + tr.dy;
    if (tr.dead) {
      ctx.fillStyle = "#1a1a24";
      ctx.fillRect(tx - tr.w / 2, ty - tr.h / 2, tr.w, tr.h);
      continue;
    }
    ctx.fillStyle = flash ? "#ffffff" : "#3a4266";
    ctx.fillRect(tx - tr.w / 2, ty - tr.h / 2, tr.w, tr.h);
    ctx.fillStyle = PALETTE.amber;
    ctx.fillRect(tx - tr.w / 2, ty + tr.h / 2 - 4, tr.w * (tr.hp / b.turretHp), 3);
    // cañón apuntando al jugador
    const p = world.player;
    const a = Math.atan2(p.y - ty, p.x - tx);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(a);
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(0, -3, 18, 6);
    ctx.restore();
  }

  // núcleo central expuesto (columna luminosa)
  const pulse = 0.6 + 0.4 * Math.sin(t * (b.phase2 ? 8 : 3));
  const nx = cx + b.core.dx, ny = cy + b.core.dy;
  ctx.fillStyle = b.phase2 ? PALETTE.red : PALETTE.magenta;
  ctx.globalAlpha = pulse;
  ctx.fillRect(nx - 32, ny - 70, 64, 140);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(nx - 32.5, ny - 70.5, 65, 141);
  ctx.fillStyle = "#07080f";
  ctx.fillRect(nx - 14, ny - 40, 28, 80);
  // pulso interno
  ctx.fillStyle = b.phase2 ? PALETTE.red : PALETTE.magenta;
  ctx.globalAlpha = pulse;
  ctx.fillRect(nx - 10, ny - 30 + Math.sin(t * 5) * 20, 20, 20);
  ctx.globalAlpha = 1;
}

// ---------- proyectiles ----------
function drawProjectiles(ctx, world) {
  for (const pr of world.projectiles) {
    if (pr.dead) continue;
    ctx.fillStyle = pr.color;
    if (pr.kind === "beam") {
      ctx.globalAlpha = 0.9;
      ctx.fillRect(pr.x, pr.y - pr.h / 2, pr.w * Math.sign(pr.vx || 1), pr.h);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.8;
      ctx.fillRect(pr.x, pr.y - 1, pr.w * Math.sign(pr.vx || 1), 2);
      ctx.globalAlpha = 1;
    } else if (pr.kind === "missile") {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.fillRect(-6, -2, 12, 4);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-8, -1, 4, 2);
      ctx.restore();
    } else {
      ctx.fillRect(pr.x - pr.w / 2, pr.y - pr.h / 2, pr.w, pr.h);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(pr.x - pr.vx * 0.015, pr.y - 1, 2, 2);
      ctx.globalAlpha = 1;
    }
  }
  for (const pr of world.enemyProjectiles) {
    if (pr.dead) continue;
    if (pr.kind === "mortar") {
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = pr.color;
      ctx.fillRect(pr.x - 4, pr.y - 4, 8, 8);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = 0.6;
      ctx.fillRect(pr.x - 1, pr.y - 1, 2, 2);
      ctx.globalAlpha = 1;
    }
  }
}

function drawPickups(ctx, world, t) {
  for (const c of world.capsules) {
    if (c.dead) continue;
    const y = c.y + (c.landed ? Math.sin(c.bobPhase) * 3 : 0);
    ctx.fillStyle = "#0f1a33";
    ctx.fillRect(c.x, y, c.w, c.h);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 1, y + 1, c.w - 2, c.h - 2);
    ctx.fillStyle = WEAPONS[c.weapon].color;
    ctx.font = "bold 9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(c.weapon, c.x + c.w / 2, y + c.h / 2 + 3);
  }
  for (const m of world.modules) {
    if (m.dead) continue;
    const y = m.y + (m.landed ? Math.sin(m.bobPhase) * 3 : 0);
    ctx.save();
    ctx.translate(m.x + m.w / 2, y + m.h / 2);
    ctx.rotate(t * 2);
    ctx.fillStyle = PALETTE.magenta;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-m.w / 2, -m.h / 2, m.w, m.h);
    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(-m.w / 2, -m.h / 2, m.w, m.h);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawAllyDrone(ctx, world, t) {
  const a = world.allyDrone;
  if (!a) return;
  ctx.fillStyle = "#3a4266";
  ctx.fillRect(a.x - 7, a.y - 4, 14, 8);
  ctx.fillStyle = PALETTE.red;
  ctx.fillRect(a.x - 2, a.y - 2, 4, 4);
  ctx.strokeStyle = PALETTE.cyan;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  const spin = Math.sin(t * 30) * 8;
  ctx.beginPath();
  ctx.moveTo(a.x - 10 - spin, a.y - 6); ctx.lineTo(a.x + 10 + spin, a.y - 6);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// ---------- lluvia neón ----------
function drawRain(ctx, t) {
  const drops = getRain();
  ctx.strokeStyle = PALETTE.cyan;
  ctx.globalAlpha = 0.12;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const d of drops) {
    const y = (d.y + t * d.speed) % (LOGICAL_H + 40);
    const x = (d.x - t * d.speed * 0.3 + LOGICAL_W + 200) % (LOGICAL_W + 200) - 100;
    ctx.moveTo(x, y);
    ctx.lineTo(x - d.len * 0.3, y + d.len);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------
function drawHUD(ctx, world, t) {
  const p = world.player;
  ctx.textAlign = "left";
  ctx.font = "12px monospace";

  // vida
  ctx.fillStyle = "#00000088";
  ctx.fillRect(16, 14, 210, 46);
  ctx.strokeStyle = PALETTE.darkSteel;
  ctx.strokeRect(16.5, 14.5, 209, 45);
  ctx.fillStyle = PALETTE.white;
  ctx.fillText("INTEGRIDAD", 24, 30);
  for (let i = 0; i < p.maxHp; i++) {
    ctx.fillStyle = i < p.hp ? PALETTE.red : "#2a3050";
    ctx.fillRect(24 + i * 26, 38, 20, 8);
  }
  // escudo
  if (p.implants.includes("shield")) {
    ctx.fillStyle = p.shieldActive ? PALETTE.green : "#2a3050";
    ctx.fillRect(24, 50, 60 * (p.shieldActive ? 1 : Math.max(0, 1 - p.shieldRegenTimer / 10)), 4);
    ctx.fillStyle = PALETTE.green;
    ctx.fillText("SHLD", 90, 55);
  }

  // arma equipada
  const w = WEAPONS[p.weapon];
  ctx.fillStyle = "#00000088";
  ctx.fillRect(16, 66, 210, 22);
  ctx.fillStyle = w.color;
  ctx.fillText(`ARM: ${w.name}`, 24, 81);

  // núcleos biónicos
  ctx.fillStyle = "#00000088";
  ctx.fillRect(16, 94, 210, 22);
  ctx.fillStyle = PALETTE.magenta;
  ctx.fillText(`NUCLEOS ${"█".repeat(Math.min(p.cores, 5))}${"░".repeat(Math.max(0, 5 - p.cores))}`, 24, 109);

  // íconos de implantes
  let ix = 16;
  for (const id of p.implants) {
    const im = IMPLANTS.find((x) => x.id === id);
    ctx.fillStyle = im.color;
    ctx.fillRect(ix, 122, 10, 10);
    ctx.fillStyle = "#00000088";
    ctx.fillRect(ix + 2, 124, 6, 6);
    ix += 16;
  }

  // puntaje / combo (derecha)
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.white;
  ctx.font = "16px monospace";
  ctx.fillText(`SCORE ${String(p.score).padStart(7, "0")}`, LOGICAL_W - 20, 32);
  if (p.combo > 1) {
    ctx.fillStyle = PALETTE.amber;
    ctx.fillText(`COMBO x${p.combo}`, LOGICAL_W - 20, 52);
  }
  ctx.font = "12px monospace";
  ctx.fillStyle = PALETTE.steel;
  ctx.fillText(`KILLS ${p.kills}`, LOGICAL_W - 20, 70);

  // barra de vida del jefe
  if (world.boss && world.bossActive && world.boss.dying <= 0) {
    const b = world.boss;
    const bw = 460;
    const bx = (LOGICAL_W - bw) / 2;
    ctx.fillStyle = "#000000aa";
    ctx.fillRect(bx - 6, 12, bw + 12, 34);
    ctx.strokeStyle = PALETTE.red;
    ctx.strokeRect(bx - 5.5, 12.5, bw + 11, 33);
    ctx.fillStyle = PALETTE.red;
    ctx.textAlign = "center";
    ctx.font = "12px monospace";
    ctx.fillText(`${b.name}${b.phase2 ? " // OVERDRIVE" : ""}`, LOGICAL_W / 2, 26);
    ctx.fillStyle = "#2a3050";
    ctx.fillRect(bx, 32, bw, 8);
    ctx.fillStyle = b.phase2 ? PALETTE.red : PALETTE.magenta;
    ctx.fillRect(bx, 32, bw * Math.max(0, b.hp / b.maxHp), 8);
  }

  // toast
  if (world.toast) {
    ctx.textAlign = "center";
    ctx.font = "14px monospace";
    ctx.fillStyle = PALETTE.cyan;
    ctx.globalAlpha = Math.min(1, world.toast.timer);
    ctx.fillText(world.toast.text, LOGICAL_W / 2, 110);
    ctx.globalAlpha = 1;
  }

  // alerta de jefe
  if (world.bossAlertTimer > 0) {
    ctx.textAlign = "center";
    ctx.font = "bold 30px monospace";
    ctx.fillStyle = PALETTE.red;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 12);
    ctx.fillText("// BOSS DETECTED //", LOGICAL_W / 2, 200);
    ctx.font = "14px monospace";
    ctx.fillText("TITAN-9 OVERLORD // SECTOR BLOQUEADO", LOGICAL_W / 2, 226);
    ctx.globalAlpha = 1;
  }
}

// ---------- overlays por estado ----------
function drawOverlays(ctx, world, t) {
  ctx.textAlign = "center";

  if (world.state === "MENU") {
    overlay(ctx, 0.75);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = "bold 52px monospace";
    ctx.fillText("CHROME UPRISING", LOGICAL_W / 2, 220);
    ctx.fillStyle = PALETTE.magenta;
    ctx.font = "16px monospace";
    ctx.fillText("REBELIÓN CIBORG // SECTOR 07 // AÑO 2199", LOGICAL_W / 2, 254);

    ctx.fillStyle = PALETTE.white;
    ctx.font = "13px monospace";
    const lines = [
      "A/D o ←/→  correr · W/↑ apuntar arriba · S/↓ agachar o apuntar abajo en el aire",
      "ESPACIO o K saltar (↓+saltar atraviesa plataformas) · J o Z disparar",
      "SHIFT o L dash biónico · 1/2/3 elegir implante · P pausa · M silencio · R reiniciar",
      "",
      "Destruye drones SUPPLY para conseguir SPREAD / RAIL / SEEKER",
      "Acumula NÚCLEOS BIÓNICOS e instala implantes que alteran tu build",
    ];
    lines.forEach((l, i) => ctx.fillText(l, LOGICAL_W / 2, 320 + i * 24));

    ctx.fillStyle = PALETTE.green;
    ctx.font = "18px monospace";
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.fillText("// PULSE [ESPACIO] PARA DEPLOYAR //", LOGICAL_W / 2, 560);
    ctx.globalAlpha = 1;
  } else if (world.state === "UPGRADE_SELECT") {
    overlay(ctx, 0.6);
    ctx.fillStyle = PALETTE.magenta;
    ctx.font = "bold 26px monospace";
    ctx.fillText("// CYBERWARE DISPONIBLE //", LOGICAL_W / 2, 250);
    ctx.fillStyle = PALETTE.white;
    ctx.font = "13px monospace";
    ctx.fillText("Elige un implante biónico [1] [2] [3] o clic", LOGICAL_W / 2, 280);

    const rects = world.upgradeRects();
    world.upgradeOptions.forEach((im, i) => {
      const r = rects[i];
      ctx.fillStyle = "#10142a";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = im.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      ctx.fillStyle = im.color;
      ctx.font = "bold 13px monospace";
      ctx.fillText(`[${i + 1}] ${im.name}`, r.x + r.w / 2, r.y + 40);
      ctx.fillStyle = PALETTE.white;
      ctx.font = "11px monospace";
      wrapText(ctx, im.desc, r.x + r.w / 2, r.y + 80, r.w - 30, 16);
    });
  } else if (world.state === "PAUSED") {
    overlay(ctx, 0.55);
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = "bold 36px monospace";
    ctx.fillText("// PAUSA //", LOGICAL_W / 2, 340);
    ctx.fillStyle = PALETTE.white;
    ctx.font = "14px monospace";
    ctx.fillText("P para continuar · R para reiniciar", LOGICAL_W / 2, 380);
  } else if (world.state === "VICTORY") {
    overlay(ctx, 0.7);
    ctx.fillStyle = PALETTE.green;
    ctx.font = "bold 40px monospace";
    ctx.fillText("// SECTOR LIBERADO //", LOGICAL_W / 2, 220);
    ctx.fillStyle = PALETTE.white;
    ctx.font = "16px monospace";
    ctx.fillText("TITAN-9 OVERLORD DESTRUIDO", LOGICAL_W / 2, 260);
    const s = world.victoryStats || { score: 0, kills: 0, time: 0, implants: 0 };
    const lines = [
      `PUNTAJE FINAL   ${String(s.score).padStart(7, "0")}`,
      `BAJAS ROBÓTICAS ${s.kills}`,
      `IMPLANTES       ${s.implants}/5`,
      `TIEMPO          ${s.time.toFixed(1)} s`,
    ];
    lines.forEach((l, i) => ctx.fillText(l, LOGICAL_W / 2, 320 + i * 28));
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = "14px monospace";
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.fillText("R PARA REINICIAR LA OPERACIÓN", LOGICAL_W / 2, 480);
    ctx.globalAlpha = 1;
  } else if (world.state === "GAMEOVER") {
    overlay(ctx, 0.7);
    ctx.fillStyle = PALETTE.red;
    ctx.font = "bold 40px monospace";
    ctx.fillText("// SEÑAL PERDIDA //", LOGICAL_W / 2, 300);
    ctx.fillStyle = PALETTE.white;
    ctx.font = "14px monospace";
    ctx.fillText("La rebelión ha tomado el sector", LOGICAL_W / 2, 340);
    ctx.fillStyle = PALETTE.cyan;
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.fillText("R PARA REINTENTAR", LOGICAL_W / 2, 400);
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(7, 8, 15, ${alpha})`;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let lines = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      line = w;
      lines++;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, y + lines * lineHeight);
}

// ---------- CRT sutil ----------
let crtPattern = null;
function drawCRT(ctx, t) {
  if (!crtPattern) {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 4;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(0,0,0,0.10)";
    g.fillRect(0, 2, 4, 2);
    crtPattern = ctx.createPattern(c, "repeat");
  }
  ctx.fillStyle = crtPattern;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  // viñeta
  const vg = ctx.createRadialGradient(LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_H * 0.45, LOGICAL_W / 2, LOGICAL_H / 2, LOGICAL_H * 0.85);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
}