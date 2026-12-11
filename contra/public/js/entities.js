// ============================================================
// CHROME UPRISING — fábricas de entidades
// (la lógica de IA/vida se resuelve en world.js)
// ============================================================

import { PHYS, ENEMY_STATS, BOSS } from "./config.js";

let uid = 0;
const nextId = () => ++uid;

// ---------- Jugador (ciborg) ----------
export function makePlayer() {
  return {
    id: nextId(),
    x: 120, y: 0, // se posiciona en reset()
    w: PHYS.playerW, h: PHYS.playerH,
    vx: 0, vy: 0,
    facing: 1,
    aimX: 1, aimY: 0,        // apuntado en 8 direcciones
    aimAngle: 0,
    crouching: false,
    onGround: false,
    jumpsUsed: 0,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    dropThroughTimer: 0,
    hp: PHYS.playerMaxHp,
    maxHp: PHYS.playerMaxHp,
    invulnTimer: 0,
    dashTimer: 0,
    dashCd: 0,
    weapon: "PULSE",
    fireCd: 0,
    // Cyberware
    cores: 0,
    implants: [],            // ids de implantes instalados
    shieldActive: false,
    shieldRegenTimer: 0,
    // estadísticas
    kills: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    shotsFired: 0,
  };
}

// ---------- Enemigos ----------
export function makeEnemy(type, x, y) {
  const s = ENEMY_STATS[type];
  const e = {
    id: nextId(),
    type,
    x, y,
    w: s.w, h: s.h,
    vx: 0, vy: 0,
    hp: s.hp,
    maxHp: s.hp,
    speed: s.speed,
    score: s.score,
    color: s.color,
    elite: !!s.elite,
    facing: -1,
    onGround: false,
    fireTimer: 0.8 + Math.random(),
    burstLeft: 0,
    burstTimer: 0,
    stunTimer: 0,
    // IA específica
    patrolDir: Math.random() < 0.5 ? -1 : 1,
    patrolMin: x - 140,
    patrolMax: x + 140,
    crouching: false,
    // drone
    anchorX: x, anchorY: y, phase: Math.random() * Math.PI * 2,
    // turret
    aimAngle: Math.PI, telegraph: 0, lockedAngle: Math.PI,
    // spider
    hopTimer: 1.0, mortarTimer: 1.4,
    hitFlash: 0,
    dead: false,
  };
  if (type === "TURRET") {
    e.vx = 0;
    e.fireTimer = 1.2;
  }
  if (type === "DRONE") {
    e.anchorX = x;
    e.anchorY = y;
    e.y = y;
  }
  return e;
}

export function makeSupplyDrone(cfg) {
  return {
    id: nextId(),
    type: "SUPPLY",
    x: (cfg.x1 + cfg.x2) / 2, y: cfg.y,
    w: 44, h: 28,
    hp: 3, maxHp: 3,
    x1: cfg.x1, x2: cfg.x2,
    vx: 90,
    weapon: cfg.weapon,
    bobPhase: Math.random() * Math.PI * 2,
    hitFlash: 0,
    dead: false,
  };
}

// ---------- Jefe ----------
export function makeBoss(x, y) {
  return {
    id: nextId(),
    type: "BOSS",
    name: BOSS.name,
    x, y,
    w: 220, h: 380,
    hp: BOSS.hp, maxHp: BOSS.hp,
    turretHp: BOSS.turretHp,
    phase2: false,
    dying: 0,
    hitFlash: 0,
    // torretas del jefe (subobjetos destructibles)
    turrets: [
      { dx: -70, dy: -120, w: 46, h: 36, hp: BOSS.turretHp, fireTimer: 1.5, dead: false },
      { dx: -70, dy: 150,  w: 46, h: 36, hp: BOSS.turretHp, fireTimer: 2.2, dead: false },
    ],
    core: { dx: -40, dy: 80, w: 80, h: 180 },
    // ataque láser
    laser: { state: "idle", timer: 0, cooldown: 4, y: 0 },
    summonTimer: 6,
    bobPhase: 0,
  };
}

// ---------- Proyectiles ----------
export function makeProjectile(opts) {
  return {
    id: nextId(),
    x: opts.x, y: opts.y,
    vx: opts.vx, vy: opts.vy,
    w: opts.w ?? 10, h: opts.h ?? 4,
    dmg: opts.dmg ?? 1,
    friendly: !!opts.friendly,
    kind: opts.kind || "bolt", // bolt | beam | missile | plasma | mortar
    color: opts.color || "#00fff7",
    life: opts.life ?? 2.2,
    pierce: opts.pierce ?? 0,
    hitIds: opts.pierce ? new Set() : null,
    gravity: opts.gravity ?? 0,
    homing: opts.homing ?? 0,
    crit: !!opts.crit,
    dead: false,
  };
}

// ---------- Cápsulas / drops ----------
export function makeCapsule(x, y, weapon) {
  return {
    id: nextId(),
    x, y, w: 26, h: 22,
    vx: 0, vy: -60,
    weapon,
    landed: false,
    bobPhase: Math.random() * Math.PI * 2,
    dead: false,
  };
}

export function makeModule(x, y) {
  return {
    id: nextId(),
    x, y, w: 22, h: 22,
    vx: 0, vy: -180,
    landed: false,
    bobPhase: Math.random() * Math.PI * 2,
    dead: false,
  };
}

// ---------- Partículas ----------
export function makeParticle(x, y, color, speed = 200, life = 0.5, size = 3) {
  const a = Math.random() * Math.PI * 2;
  const s = speed * (0.3 + Math.random() * 0.7);
  return {
    x, y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s - speed * 0.2,
    color,
    life,
    maxLife: life,
    size: size * (0.6 + Math.random() * 0.8),
    gravity: 900,
    dead: false,
  };
}

// ---------- Dron aliado orbital (Óptica Táctica) ----------
export function makeAllyDrone(player) {
  return {
    x: player.x, y: player.y - 60,
    angle: 0,
    fireTimer: 0.5,
    active: true,
  };
}