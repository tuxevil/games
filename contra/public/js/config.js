// ============================================================
// CHROME UPRISING — configuración global
// Física en px/s y px/s² (coordenadas lógicas 1280x720).
// ============================================================

export const LOGICAL_W = 1280;
export const LOGICAL_H = 720;

export const PHYS = {
  gravity: 2300,          // px/s²
  moveSpeed: 330,         // px/s
  accel: 2800,            // px/s²
  friction: 2400,         // px/s²
  jumpVel: 790,           // px/s (hacia arriba)
  maxFall: 1200,          // px/s
  coyoteTime: 0.10,       // s
  jumpBuffer: 0.10,       // s
  dropThroughTime: 0.22,  // s (Abajo + Salto atraviesa plataformas)
  platformTolerance: 6,   // px: prevBottom <= plat.y + tolerancia
  invulnTime: 1.2,        // s de invulnerabilidad tras daño
  dashSpeed: 880,         // px/s
  dashTime: 0.18,         // s
  dashCooldown: 1.1,      // s
  dashCooldownLegs: 0.55, // s con Piernas Cibernéticas
  playerMaxHp: 5,
  playerW: 30,
  playerH: 54,
  playerCrouchH: 36,
};

// ---------- Armas ----------
export const WEAPONS = {
  PULSE:  { name: "PULSE",  rate: 0.16, speed: 920,  dmg: 1, color: "#00fff7", kind: "bolt",    size: 12 },
  SPREAD: { name: "SPREAD", rate: 0.36, speed: 840,  dmg: 1, color: "#ffb800", kind: "bolt",    size: 10, count: 5, arc: 0.46 },
  RAIL:   { name: "RAIL",   rate: 0.52, speed: 2300, dmg: 3, color: "#ff00c8", kind: "beam",    size: 52, pierce: 99 },
  SEEKER: { name: "SEEKER", rate: 0.30, speed: 540,  dmg: 2, color: "#00ff41", kind: "missile", size: 10, homing: 5.5 },
};
export const WEAPON_ORDER = ["PULSE", "SPREAD", "RAIL", "SEEKER"];
export const CAPSULE_WEAPONS = ["SPREAD", "RAIL", "SEEKER"];

// ---------- Implantes biónicos (Cyberware) ----------
export const IMPLANTS = [
  { id: "legs",   name: "PIERNAS CIBERNÉTICAS", desc: "Doble salto · dash recargado 2x más rápido", color: "#00fff7" },
  { id: "arm",    name: "BRAZO OVERCLOCK",      desc: "+30% cadencia · proyectiles +25% velocidad", color: "#ffb800" },
  { id: "shield", name: "ESCUDO SUBDÉRMICO",    desc: "Absorbe 1 impacto · regenera cada 10 s",      color: "#00ff41" },
  { id: "emp",    name: "NÚCLEO EMP",           desc: "Dash libera pulso: borra balas, aturde 1.5 s", color: "#ff00c8" },
  { id: "optic",  name: "ÓPTICA TÁCTICA",       desc: "Mira láser · 20% crítico x2 · dron orbital",   color: "#ff2a55" },
];
export const UPGRADE_THRESHOLD = 5; // núcleos biónicos por selección

// ---------- Enemigos ----------
export const ENEMY_STATS = {
  ANDROID: { hp: 3,  w: 34, h: 56, speed: 95,  score: 100, burst: 3, burstGap: 0.14, fireRate: 1.9, bulletSpeed: 360, color: "#8a93b5" },
  DRONE:   { hp: 2,  w: 38, h: 24, speed: 120, score: 120, fireRate: 1.6, bulletSpeed: 400, color: "#ff00c8" },
  TURRET:  { hp: 4,  w: 40, h: 42, speed: 0,   score: 150, fireRate: 2.4, bulletSpeed: 520, color: "#ffb800" },
  SPIDER:  { hp: 10, w: 52, h: 38, speed: 240, score: 500, fireRate: 2.0, bulletSpeed: 420, color: "#ff2a55", elite: true },
};

export const BOSS = {
  name: "TITAN-9 OVERLORD",
  hp: 120,
  turretHp: 15,
  phase2At: 0.5,
};

// ---------- Escenario ----------
export const LEVEL = {
  width: 5200,
  height: 720,
  groundY: 640,
  bossTriggerX: 4400,
  arenaLeftX: 4420, // muro invisible tras activar el jefe
};

// ---------- Paleta cyberpunk ----------
export const PALETTE = {
  bg: "#07080f",
  cyan: "#00fff7",
  green: "#00ff41",
  magenta: "#ff00c8",
  amber: "#ffb800",
  red: "#ff2a55",
  steel: "#8a93b5",
  darkSteel: "#2a3050",
  panel: "#10142a",
  white: "#e8ecff",
};