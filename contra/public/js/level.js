// ============================================================
// CHROME UPRISING — definición del nivel lateral (5200 x 720)
// ============================================================

export const LEVEL = {
  width: 5200,
  height: 720,
  groundY: 640,
  bossTriggerX: 4400,
  arenaLeftX: 4420,
  milestones: [900, 1900, 2900, 3700], // hitos que otorgan 1 Núcleo Biónico
};

export function buildLevel() {
  // Sólidos: suelo, coberturas, muro izquierdo. (Arena derecha se cierra dinámicamente.)
  const solids = [
    { x: -60, y: LEVEL.groundY, w: LEVEL.width + 120, h: 120, kind: "ground" },
    { x: 880,  y: 594, w: 56, h: 46, kind: "cover" },
    { x: 1780, y: 594, w: 56, h: 46, kind: "cover" },
    { x: 2580, y: 594, w: 56, h: 46, kind: "cover" },
    { x: 3380, y: 594, w: 56, h: 46, kind: "cover" },
    { x: -60, y: -600, w: 60, h: 1400, kind: "wall" },
  ];

  // Plataformas atravesables (one-way). y = borde superior.
  const platforms = [
    { x: 300,  y: 500, w: 260 },
    { x: 700,  y: 500, w: 260 },
    { x: 520,  y: 380, w: 260 },
    { x: 1080, y: 470, w: 300 },
    { x: 1500, y: 360, w: 260 },
    { x: 1900, y: 500, w: 300 },
    { x: 2280, y: 400, w: 260 },
    { x: 2680, y: 500, w: 300 },
    { x: 3080, y: 380, w: 260 },
    { x: 3480, y: 470, w: 300 },
    { x: 3880, y: 500, w: 300 },
  ];

  // Zonas de spawn de la rebelión robótica.
  const spawns = [
    // Androides de patrulla (x, bottom-y sobre el suelo)
    { type: "ANDROID", x: 780 },
    { type: "ANDROID", x: 1350 },
    { type: "ANDROID", x: 1700 },
    { type: "ANDROID", x: 2150 },
    { type: "ANDROID", x: 2450 },
    { type: "ANDROID", x: 2900 },
    { type: "ANDROID", x: 3250 },
    { type: "ANDROID", x: 3650 },
    { type: "ANDROID", x: 4100 },
    // Drones cazadores (ancla x, y de vuelo)
    { type: "DRONE", x: 1050, y: 250 },
    { type: "DRONE", x: 2050, y: 220 },
    { type: "DRONE", x: 3000, y: 240 },
    { type: "DRONE", x: 3850, y: 210 },
    // Torretas autónomas (bottom-y sobre plataforma o suelo)
    { type: "TURRET", x: 1230, y: 470 },
    { type: "TURRET", x: 2410, y: 400 },
    { type: "TURRET", x: 3210, y: 380 },
    { type: "TURRET", x: 3990, y: 500 },
    // Mechas Araña (élite) — sueltan Módulo Cyberware
    { type: "SPIDER", x: 2200 },
    { type: "SPIDER", x: 3400 },
  ];

  // Drones de suministro: patrullan en vuelo y sueltan arma al morir.
  const supplyDrones = [
    { x1: 1450, x2: 2050, y: 190, weapon: "SPREAD" },
    { x1: 2700, x2: 3300, y: 160, weapon: "RAIL" },
    { x1: 3500, x2: 4100, y: 220, weapon: "SEEKER" },
  ];

  // Armas colocadas en el escenario (sobre plataformas).
  const pickups = [
    { x: 1620, y: 336, weapon: "SPREAD" },
    { x: 3180, y: 356, weapon: "SEEKER" },
  ];

  // Arena del jefe: muros que se activan al detectar TITAN-9.
  const arena = {
    triggerX: LEVEL.bossTriggerX,
    leftWall: { x: 4390, y: -600, w: 30, h: 1400, kind: "arena" },
    bossX: 4950,
    bossY: 450,
  };

  return { solids, platforms, spawns, supplyDrones, pickups, arena, width: LEVEL.width, height: LEVEL.height };
}