// ============================================================
// CHROME UPRISING — simulación pura
// Sin acceso a document/window/ctx. Recibe snapshots de input.
// ============================================================

import { LOGICAL_W, PHYS, WEAPONS, IMPLANTS, UPGRADE_THRESHOLD, BOSS } from "./config.js";
import { buildLevel, LEVEL } from "./level.js";
import {
  makePlayer, makeEnemy, makeSupplyDrone, makeBoss,
  makeProjectile, makeCapsule, makeModule, makeParticle, makeAllyDrone,
} from "./entities.js";

export const STATES = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  UPGRADE_SELECT: "UPGRADE_SELECT",
  PAUSED: "PAUSED",
  VICTORY: "VICTORY",
  GAMEOVER: "GAMEOVER",
};

const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class World {
  constructor() {
    this.events = []; // cola de eventos de audio consumida por main.js
    this.reset();
    this.state = STATES.MENU;
    this.time = 0;
  }

  reset() {
    this.level = buildLevel();
    this.solids = this.level.solids.slice();
    this.platforms = this.level.platforms;

    this.player = makePlayer();
    this.player.x = 120;
    this.player.y = LEVEL.groundY - PHYS.playerH;

    this.enemies = [];
    for (const s of this.level.spawns) {
      let y;
      if (s.type === "DRONE") {
        y = s.y;
      } else {
        const h = s.type === "TURRET" ? 42 : s.type === "SPIDER" ? 38 : 56;
        const bottom = s.y !== undefined ? s.y : LEVEL.groundY;
        y = bottom - h;
      }
      this.enemies.push(makeEnemy(s.type, s.x, y));
    }

    this.supplyDrones = this.level.supplyDrones.map(makeSupplyDrone);
    this.capsules = this.level.pickups.map((p) => {
      const c = makeCapsule(p.x, p.y, p.weapon);
      c.landed = true;
      c.vy = 0;
      return c;
    });
    this.modules = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.allyDrone = null;

    this.boss = null;
    this.bossActive = false;
    this.bossAlertTimer = 0;
    this.arenaWall = null;

    this.camera = { x: 0, shake: 0 };
    this.milestonesLeft = LEVEL.milestones.slice();
    this.upgradeOptions = [];
    this.toast = null;
    this.elapsed = 0;
    this.victoryStats = null;

    this._emit("select");
  }

  emit(name) { this._emit(name); }
  _emit(name) { if (this.events.length < 32) this.events.push(name); }
  drainEvents() { const e = this.events; this.events = []; return e; }

  notify(text) { this.toast = { text, timer: 2.2 }; }

  // ---------- control externo (teclas / clicks) ----------
  togglePause() {
    if (this.state === STATES.PLAYING) this.state = STATES.PAUSED;
    else if (this.state === STATES.PAUSED) this.state = STATES.PLAYING;
    this._emit("select");
  }

  restart() {
    this.reset();
    this.state = STATES.PLAYING;
  }

  startGame() {
    this.reset();
    this.state = STATES.PLAYING;
  }

  // Rectángulos de las 3 cartas de mejora (coordenadas lógicas, para clicks)
  upgradeRects() {
    const cw = 260, ch = 150, gap = 40;
    const total = cw * 3 + gap * 2;
    const x0 = (LOGICAL_W - total) / 2;
    const y0 = 330;
    return this.upgradeOptions.map((_, i) => ({ x: x0 + i * (cw + gap), y: y0, w: cw, h: ch }));
  }

  selectUpgrade(i) {
    if (this.state !== STATES.UPGRADE_SELECT) return;
    if (i < 0 || i >= this.upgradeOptions.length) return;
    this.applyImplant(this.upgradeOptions[i].id);
    this.player.cores = 0;
    this.upgradeOptions = [];
    this.state = STATES.PLAYING;
    this._emit("implant");
  }

  applyImplant(id) {
    const p = this.player;
    if (!p.implants.includes(id)) p.implants.push(id);
    if (id === "shield") p.shieldActive = true;
    if (id === "optic" && !this.allyDrone) this.allyDrone = makeAllyDrone(p);
    const info = IMPLANTS.find((im) => im.id === id);
    this.notify(`IMPLANTE INSTALADO: ${info ? info.name : id}`);
  }

  // ---------- máquina de estados ----------
  update(dt, input) {
    this.time += dt;

    if (input.mutePressed) this._emit("noop"); // main.js gestiona el muteo de audio

    switch (this.state) {
      case STATES.MENU:
        if (input.jumpPressed || input.confirm || input.anyPressed) this.startGame();
        break;
      case STATES.PLAYING:
        if (input.pausePressed) { this.togglePause(); break; }
        if (input.restartPressed) { this.restart(); break; }
        this.updatePlaying(dt, input);
        break;
      case STATES.UPGRADE_SELECT:
        if (input.one) this.selectUpgrade(0);
        else if (input.two) this.selectUpgrade(1);
        else if (input.three) this.selectUpgrade(2);
        break;
      case STATES.PAUSED:
        if (input.pausePressed || input.confirm) { this.state = STATES.PLAYING; this._emit("select"); }
        if (input.restartPressed) this.restart();
        break;
      case STATES.VICTORY:
      case STATES.GAMEOVER:
        if (input.restartPressed || input.confirm) this.restart();
        break;
    }

    // toast siempre decae
    if (this.toast) {
      this.toast.timer -= dt;
      if (this.toast.timer <= 0) this.toast = null;
    }
    if (this.camera.shake > 0) this.camera.shake = Math.max(0, this.camera.shake - dt * 2);
    if (this.bossAlertTimer > 0) this.bossAlertTimer -= dt;
  }

  // ---------- simulación en PLAYING ----------
  updatePlaying(dt, input) {
    this.elapsed += dt;
    this.updatePlayer(dt, input);
    this.updateEnemies(dt);
    this.updateSupplyDrones(dt);
    if (this.boss) this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateAllyDrone(dt);
    this.updateCamera(dt);
    this.checkMilestones();
  }

  hasImplant(id) { return this.player.implants.includes(id); }

  // ---------- jugador ----------
  updatePlayer(dt, input) {
    const p = this.player;

    // apuntado en 8 direcciones
    let ax = 0, ay = 0;
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.up) ay -= 1;
    if (input.down && !p.onGround) ay += 1;
    if (ax === 0 && ay === 0) ax = p.facing;
    p.aimX = ax; p.aimY = ay;
    p.aimAngle = Math.atan2(ay, ax);
    p.crouching = p.onGround && input.down;

    // dash biónico
    p.dashCd = Math.max(0, p.dashCd - dt);
    if (input.dashPressed && p.dashCd <= 0 && p.dashTimer <= 0) {
      p.dashTimer = PHYS.dashTime;
      p.dashCd = this.hasImplant("legs") ? PHYS.dashCooldownLegs : PHYS.dashCooldown;
      const dir = input.left ? -1 : input.right ? 1 : p.facing;
      p.vx = dir * PHYS.dashSpeed;
      p.vy = 0;
      this._emit("dash");
      if (this.hasImplant("emp")) this.empPulse();
    }

    // movimiento horizontal
    const target = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
    } else if (target !== 0) {
      p.facing = target;
      const speed = PHYS.moveSpeed * (p.crouching ? 0.45 : 1);
      p.vx += clamp(target * speed - p.vx, -PHYS.accel * dt, PHYS.accel * dt);
    } else {
      const drop = PHYS.friction * dt;
      p.vx = Math.abs(p.vx) <= drop ? 0 : p.vx - Math.sign(p.vx) * drop;
    }

    // salto: coyote time + jump buffer + drop-through
    p.coyoteTimer = p.onGround ? PHYS.coyoteTime : Math.max(0, p.coyoteTimer - dt);
    p.jumpBufferTimer = input.jumpPressed ? PHYS.jumpBuffer : Math.max(0, p.jumpBufferTimer - dt);
    p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);

    if (p.jumpBufferTimer > 0) {
      if (input.down && p.onGround && !this.onSolidBelow()) {
        // atravesar plataforma: se ignora colisión one-way 0.22 s
        p.dropThroughTimer = PHYS.dropThroughTime;
        p.vy = Math.max(p.vy, 60);
        p.jumpBufferTimer = 0;
        this._emit("jump");
      } else if (p.coyoteTimer > 0 || p.jumpsUsed === 0) {
        const maxJumps = this.hasImplant("legs") ? 2 : 1;
        if (p.coyoteTimer > 0) p.jumpsUsed = 1;
        else p.jumpsUsed += 1;
        if (p.jumpsUsed <= maxJumps) {
          p.vy = -PHYS.jumpVel;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          this._emit("jump");
          this.burst(p.x + p.w / 2, p.y + p.h, "#00fff7", 6, 120, 0.3);
        }
      }
    }
    // soltar la tecla corta el salto
    if (!input.jump && p.vy < -260) p.vy = -260;

    // gravedad (se suspende durante dash)
    if (p.dashTimer <= 0) {
      p.vy = Math.min(p.vy + PHYS.gravity * dt, PHYS.maxFall);
    }

    this.moveAndCollide(p, dt);

    if (p.onGround) p.jumpsUsed = 0;

    // invulnerabilidad
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);

    // escudo subdérmico
    if (this.hasImplant("shield") && !p.shieldActive) {
      p.shieldRegenTimer -= dt;
      if (p.shieldRegenTimer <= 0) { p.shieldActive = true; this.notify("ESCUDO SUBDÉRMICO ONLINE"); }
    }

    // disparo
    p.fireCd = Math.max(0, p.fireCd - dt);
    if (input.fire && p.fireCd <= 0 && p.dashTimer <= 0) this.fireWeapon();

    // combo
    if (p.comboTimer > 0) {
      p.comboTimer -= dt;
      if (p.comboTimer <= 0) p.combo = 0;
    }

    // muro de la arena del jefe
    if (this.arenaWall && p.x < this.arenaWall.x + this.arenaWall.w) {
      p.x = this.arenaWall.x + this.arenaWall.w;
      p.vx = Math.max(0, p.vx);
    }
    // no se puede pasar del todo al cuerpo del jefe
    if (this.boss) {
      const maxX = this.boss.x - this.boss.w / 2 - 8;
      if (p.x > maxX) { p.x = maxX; p.vx = Math.min(0, p.vx); }
    }
    p.x = clamp(p.x, 0, LEVEL.width - p.w);

    // muerte
    if (p.hp <= 0) {
      this.bigBurst(p.x + p.w / 2, p.y + p.h / 2, "#ff2a55", 40);
      this.camera.shake = 1.5;
      this._emit("bigExplode");
      this.state = STATES.GAMEOVER;
    }
  }

  onSolidBelow() {
    const p = this.player;
    const probe = { x: p.x + 4, y: p.y + p.h, w: p.w - 8, h: 6 };
    return this.solids.some((s) => overlaps(probe, s));
  }

  fireWeapon() {
    const p = this.player;
    const w = WEAPONS[p.weapon];
    const rateMul = this.hasImplant("arm") ? 1 / 1.3 : 1;
    p.fireCd = w.rate * rateMul;
    const speedMul = this.hasImplant("arm") ? 1.25 : 1;

    const mx = p.x + p.w / 2 + p.aimX * 26;
    const my = p.y + (p.crouching ? p.h - 18 : 22) + p.aimY * 10;

    const crit = this.hasImplant("optic") && Math.random() < 0.2;
    const dmg = crit ? w.dmg * 2 : w.dmg;

    if (w.kind === "beam") {
      // RAIL: haz perforante
      this.projectiles.push(makeProjectile({
        x: mx, y: my,
        vx: p.aimX * w.speed * speedMul, vy: p.aimY * w.speed * speedMul,
        w: Math.abs(p.aimX) > 0 ? w.size : 6, h: Math.abs(p.aimX) > 0 ? 6 : w.size,
        dmg, friendly: true, kind: "beam", color: w.color,
        life: 1.2, pierce: w.pierce, crit,
      }));
    } else if (w.count) {
      // SPREAD: abanico de 5
      const base = Math.atan2(p.aimY, p.aimX);
      for (let i = 0; i < w.count; i++) {
        const a = base + (i - (w.count - 1) / 2) * (w.arc / (w.count - 1)) * 2;
        this.projectiles.push(makeProjectile({
          x: mx, y: my,
          vx: Math.cos(a) * w.speed * speedMul, vy: Math.sin(a) * w.speed * speedMul,
          dmg, friendly: true, kind: "bolt", color: w.color, size: w.size, crit,
        }));
      }
      this.projectiles.forEach((pr) => { if (pr.kind === "bolt" && pr.color === w.color) { pr.w = w.size; pr.h = 4; } });
    } else {
      this.projectiles.push(makeProjectile({
        x: mx, y: my,
        vx: p.aimX * w.speed * speedMul, vy: p.aimY * w.speed * speedMul,
        dmg, friendly: true, kind: w.kind, color: w.color,
        homing: w.homing || 0, crit,
      }));
      const pr = this.projectiles[this.projectiles.length - 1];
      pr.w = w.size; pr.h = w.size > 6 ? w.size : 4;
    }

    p.shotsFired++;
    this.burst(mx, my, w.color, 3, 160, 0.15);
    this._emit("shoot_" + p.weapon);
  }

  empPulse() {
    const p = this.player;
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    for (const b of this.enemyProjectiles) {
      if (!b.dead && Math.hypot(b.x - cx, b.y - cy) < 190) {
        b.dead = true;
        this.burst(b.x, b.y, "#ff00c8", 4, 120, 0.25);
      }
    }
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < 240) {
        e.stunTimer = Math.max(e.stunTimer, 1.5);
        this.burst(e.x + e.w / 2, e.y, "#ff00c8", 5, 140, 0.3);
      }
    }
    this.camera.shake = Math.max(this.camera.shake, 0.4);
  }

  damagePlayer(dmg) {
    const p = this.player;
    if (p.invulnTimer > 0 || this.state !== STATES.PLAYING) return;
    if (p.shieldActive) {
      p.shieldActive = false;
      p.shieldRegenTimer = 10;
      p.invulnTimer = 0.6;
      this.burst(p.x + p.w / 2, p.y + p.h / 2, "#00ff41", 14, 240, 0.4);
      this.notify("ESCUDO ABSORBIÓ EL IMPACTO");
      this._emit("hit");
      return;
    }
    p.hp -= dmg;
    p.invulnTimer = PHYS.invulnTime;
    this.camera.shake = Math.max(this.camera.shake, 0.6);
    this.burst(p.x + p.w / 2, p.y + p.h / 2, "#ff2a55", 10, 220, 0.35);
    this._emit("hurt");
  }

  // ---------- física y colisiones ----------
  moveAndCollide(e, dt) {
    // horizontal
    e.x += e.vx * dt;
    for (const s of this.solids) {
      if (!overlaps(e, s)) continue;
      if (e.vx > 0) e.x = s.x - e.w;
      else if (e.vx < 0) e.x = s.x + s.w;
      e.vx = 0;
    }

    // vertical
    const prevBottom = e.y + e.h;
    e.y += e.vy * dt;
    e.onGround = false;
    for (const s of this.solids) {
      if (!overlaps(e, s)) continue;
      if (e.vy >= 0) { e.y = s.y - e.h; e.vy = 0; e.onGround = true; }
      else { e.y = s.y + s.h; e.vy = 0; }
    }
    // plataformas one-way: prevBottom <= plat.y + 6 && vy >= 0 && sin dropThrough
    if (e.vy >= 0 && (e.dropThroughTimer ?? 0) <= 0) {
      for (const pl of this.platforms) {
        if (e.x + e.w > pl.x && e.x < pl.x + pl.w &&
            prevBottom <= pl.y + PHYS.platformTolerance &&
            e.y + e.h >= pl.y) {
          e.y = pl.y - e.h;
          e.vy = 0;
          e.onGround = true;
        }
      }
    }
  }

  // ---------- enemigos ----------
  updateEnemies(dt) {
    const p = this.player;
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;

    for (const e of this.enemies) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
        if (Math.random() < 0.2) this.burst(e.x + e.w / 2, e.y + e.h / 2, "#ff00c8", 1, 80, 0.2);
        continue;
      }

      const ecx = e.x + e.w / 2, ecy = e.y + e.h / 2;
      const distToPlayer = Math.hypot(pcx - ecx, pcy - ecy);

      switch (e.type) {
        case "ANDROID": this.aiAndroid(e, dt, pcx, pcy, distToPlayer); break;
        case "DRONE": this.aiDrone(e, dt, pcx, pcy, distToPlayer); break;
        case "TURRET": this.aiTurret(e, dt, pcx, pcy, distToPlayer); break;
        case "SPIDER": this.aiSpider(e, dt, pcx, pcy, distToPlayer); break;
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  aiAndroid(e, dt, pcx, pcy, dist) {
    const engaged = dist < 620 && Math.abs(pcy - (e.y + e.h / 2)) < 120;
    if (engaged) {
      // se detiene, se agacha y dispara ráfagas
      e.vx = 0;
      e.crouching = true;
      e.facing = pcx > e.x ? 1 : -1;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.burstLeft <= 0) {
        e.burstLeft = 3;
        e.burstTimer = 0;
        e.fireTimer = 1.9;
      }
      if (e.burstLeft > 0) {
        e.burstTimer -= dt;
        if (e.burstTimer <= 0) {
          this.enemyShotAt(e, pcx, pcy, 360, "plasma");
          e.burstLeft--;
          e.burstTimer = 0.14;
        }
      }
    } else {
      e.crouching = false;
      if (e.x <= e.patrolMin) e.patrolDir = 1;
      if (e.x >= e.patrolMax) e.patrolDir = -1;
      e.vx = e.patrolDir * 95;
      e.facing = e.patrolDir;
      e.fireTimer = Math.max(e.fireTimer, 0.6);
    }
    e.vy = Math.min(e.vy + 2300 * dt, 1200);
    const oldH = e.h;
    e.h = e.crouching ? 40 : 56;
    e.y += oldH - e.h;
    this.moveAndCollide(e, dt);
  }

  aiDrone(e, dt, pcx, pcy, dist) {
    e.phase += dt * 2.2;
    e.x = e.anchorX + Math.sin(e.phase) * 120;
    e.y = e.anchorY + Math.sin(e.phase * 1.7) * 34;
    e.facing = pcx > e.x ? 1 : -1;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 700) {
      this.enemyShotAt(e, pcx, pcy, 400, "plasma");
      e.fireTimer = 1.6 + Math.random() * 0.6;
    }
  }

  aiTurret(e, dt, pcx, pcy, dist) {
    const raw = Math.atan2(pcy - (e.y + e.h / 2), pcx - (e.x + e.w / 2));
    // apunta en 8 direcciones
    const oct = Math.round(raw / (Math.PI / 4)) * (Math.PI / 4);
    e.lockedAngle = oct;
    e.fireTimer -= dt;
    if (dist < 640) {
      if (e.fireTimer <= 0.6 && e.fireTimer > 0) e.telegraph = 0.6 - e.fireTimer; // aviso luminoso
      if (e.fireTimer <= 0) {
        this.enemyShotAngle(e.x + e.w / 2, e.y + e.h / 2, oct, 520, "plasma");
        e.fireTimer = 2.4;
        e.telegraph = 0;
      }
    } else {
      e.fireTimer = Math.max(e.fireTimer, 0.8);
      e.telegraph = 0;
    }
  }

  aiSpider(e, dt, pcx, pcy, dist) {
    e.vy = Math.min(e.vy + 2300 * dt, 1200);
    if (e.onGround) {
      e.vx *= 0.86;
      e.hopTimer -= dt;
      if (e.hopTimer <= 0 && dist < 700) {
        e.vy = -640;
        e.vx = Math.sign(pcx - (e.x + e.w / 2)) * 260;
        e.hopTimer = 1.3 + Math.random() * 0.5;
      }
    }
    this.moveAndCollide(e, dt);

    e.mortarTimer -= dt;
    if (e.mortarTimer <= 0 && dist < 800) {
      // mortero en arco hacia el jugador
      const t = 1.1;
      const sx = e.x + e.w / 2, sy = e.y;
      const vx = (pcx - sx) / t;
      const vy = (pcy - sy) / t - 0.5 * 1400 * t;
      this.projectiles.push(makeProjectile({
        x: sx, y: sy, vx, vy, dmg: 1, friendly: false,
        kind: "mortar", color: "#ff2a55", gravity: 1400, life: 3,
      }));
      const pr = this.projectiles[this.projectiles.length - 1];
      pr.w = 12; pr.h = 12;
      e.mortarTimer = 2.0 + Math.random() * 0.6;
    }
  }

  enemyShotAt(e, tx, ty, speed, kind) {
    const a = Math.atan2(ty - (e.y + e.h / 2), tx - (e.x + e.w / 2));
    this.enemyShotAngle(e.x + e.w / 2, e.y + e.h / 2, a, speed, kind);
  }

  enemyShotAngle(x, y, angle, speed, kind) {
    this.enemyProjectiles.push(makeProjectile({
      x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      dmg: 1, friendly: false, kind, color: kind === "mortar" ? "#ff2a55" : "#ff5f7a",
      life: 3,
    }));
    const pr = this.enemyProjectiles[this.enemyProjectiles.length - 1];
    pr.w = 8; pr.h = 8;
  }

  // ---------- drones de suministro ----------
  updateSupplyDrones(dt) {
    for (const d of this.supplyDrones) {
      if (d.dead) continue;
      d.hitFlash = Math.max(0, d.hitFlash - dt);
      d.bobPhase += dt * 3;
      d.x += d.vx * dt;
      if (d.x < d.x1) { d.x = d.x1; d.vx = Math.abs(d.vx); }
      if (d.x + d.w > d.x2) { d.x = d.x2 - d.w; d.vx = -Math.abs(d.vx); }
      d.y += Math.sin(d.bobPhase) * 12 * dt;
    }
    this.supplyDrones = this.supplyDrones.filter((d) => !d.dead);
  }

  // ---------- jefe TITAN-9 ----------
  updateBoss(dt) {
    const b = this.boss;
    if (!b) return;
    const p = this.player;
    const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;

    if (b.dying > 0) {
      b.dying -= dt;
      if (Math.random() < 0.5) {
        this.bigBurst(b.x + (Math.random() - 0.5) * b.w, b.y + (Math.random() - 0.5) * b.h, Math.random() < 0.5 ? "#ffb800" : "#ff2a55", 12);
      }
      this.camera.shake = 1;
      if (b.dying <= 0) {
        this._emit("bigExplode");
        this.victoryStats = {
          score: p.score,
          kills: p.kills,
          time: this.elapsed,
          implants: p.implants.length,
          accuracyShots: p.shotsFired,
        };
        this.state = STATES.VICTORY;
      }
      return;
    }

    b.bobPhase += dt;
    b.hitFlash = Math.max(0, b.hitFlash - dt);
    const hpFrac = b.hp / b.maxHp;
    if (!b.phase2 && hpFrac <= BOSS.phase2At) {
      b.phase2 = true;
      this.notify("TITAN-9 // OVERDRIVE ACTIVADO");
      this._emit("alarm");
      this.camera.shake = 1.2;
    }

    const burstRate = b.phase2 ? 1.2 : 2.2;
    const turretRate = b.phase2 ? 0.95 : 1.6;

    // torretas del jefe
    for (const t of b.turrets) {
      if (t.dead) continue;
      t.fireTimer -= dt;
      if (t.fireTimer <= 0) {
        const tx = b.x + t.dx, ty = b.y + t.dy + Math.sin(b.bobPhase) * 8;
        this.enemyShotAt({ x: tx - 20, y: ty - 18, w: 40, h: 36 }, pcx, pcy, 430, "plasma");
        t.fireTimer = turretRate;
      }
    }

    // ráfagas del núcleo
    b.coreFireTimer = (b.coreFireTimer ?? 1.5) - dt;
    if (b.coreFireTimer <= 0) {
      const cx = b.x + b.core.dx, cy = b.y + b.core.dy + Math.sin(b.bobPhase) * 8;
      const base = Math.atan2(pcy - cy, pcx - cx);
      for (let i = 0; i < 3; i++) {
        this.enemyShotAngle(cx, cy, base + (i - 1) * 0.18, 460, "plasma");
      }
      b.coreFireTimer = burstRate;
    }

    // Fase 2: barrido láser telegrafiado + invocación de drones
    const laser = b.laser;
    if (b.phase2) {
      if (laser.state === "idle") {
        laser.cooldown -= dt;
        if (laser.cooldown <= 0) {
          laser.state = "telegraph";
          laser.timer = 1.1;
          laser.y = pcy;
        }
      } else if (laser.state === "telegraph") {
        laser.timer -= dt;
        if (laser.timer <= 0) {
          laser.state = "fire";
          laser.timer = 1.4;
          this._emit("shoot_RAIL");
          this.camera.shake = Math.max(this.camera.shake, 0.7);
        }
      } else if (laser.state === "fire") {
        laser.timer -= dt;
        // daño del haz: franja horizontal de 14px a lo ancho de la arena
        if (Math.abs(pcy - laser.y) < 16 && p.y < laser.y + 14 && p.y + p.h > laser.y - 14) {
          this.damagePlayer(1);
        }
        if (laser.timer <= 0) {
          laser.state = "idle";
          laser.cooldown = 3.2;
        }
      }

      b.summonTimer -= dt;
      if (b.summonTimer <= 0) {
        b.summonTimer = 8;
        const anchorX = clamp(pcx + 200, 4460, 5100);
        const d = makeEnemy("DRONE", anchorX, 220);
        d.anchorX = anchorX;
        this.enemies.push(d);
        this.burst(anchorX, 220, "#ff00c8", 10, 160, 0.4);
      }
    }

    // contacto con el cuerpo del jefe
    const body = { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h };
    if (overlaps(p, body)) this.damagePlayer(1);
  }

  spawnBoss() {
    const a = this.level.arena;
    this.boss = makeBoss(a.bossX, a.bossY);
    this.bossActive = true;
    this.bossAlertTimer = 3;
    this.arenaWall = a.leftWall;
    if (!this.solids.includes(this.arenaWall)) this.solids.push(this.arenaWall);
    this._emit("alarm");
    this.camera.shake = 1.2;
  }

  damageEnemy(e, dmg, crit) {
    e.hp -= dmg;
    e.hitFlash = 0.1;
    this._emit("hit");
    if (crit) this.burst(e.x + e.w / 2, e.y + e.h / 2, "#ff2a55", 6, 200, 0.3);
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      const p = this.player;
      p.kills++;
      p.combo++;
      p.comboTimer = 3;
      p.score += Math.round(e.score * (1 + p.combo * 0.1));
      this.burst(e.x + e.w / 2, e.y + e.h / 2, e.color, e.elite ? 26 : 12, 260, 0.5);
      this._emit("explode");
      if (e.type === "SPIDER") {
        // élite: siempre suelta Módulo Cyberware
        this.modules.push(makeModule(e.x + e.w / 2, e.y));
      }
    }
  }

  // ---------- proyectiles ----------
  updateProjectiles(dt) {
    const p = this.player;

    // proyectiles del jugador
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.life -= dt;
      if (pr.life <= 0) { pr.dead = true; continue; }

      if (pr.homing > 0) {
        const target = this.nearestTarget(pr.x, pr.y);
        if (target) {
          const want = Math.atan2(target.y - pr.y, target.x - pr.x);
          const cur = Math.atan2(pr.vy, pr.vx);
          let diff = want - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = clamp(diff, -pr.homing * dt, pr.homing * dt);
          const sp = Math.hypot(pr.vx, pr.vy);
          const na = cur + turn;
          pr.vx = Math.cos(na) * sp;
          pr.vy = Math.sin(na) * sp;
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.x < -50 || pr.x > LEVEL.width + 50 || pr.y < -200 || pr.y > LEVEL.height + 50) { pr.dead = true; continue; }

      // choca con coberturas/suelo
      let blocked = false;
      for (const s of this.solids) {
        if (overlaps(pr, s)) { blocked = true; break; }
      }
      if (blocked) {
        pr.dead = true;
        this.burst(pr.x, pr.y, pr.color, 3, 120, 0.2);
        continue;
      }

      // colisión con enemigos
      for (const e of this.enemies) {
        if (e.dead || (pr.hitIds && pr.hitIds.has(e.id))) continue;
        if (!overlaps(pr, e)) continue;
        this.damageEnemy(e, pr.dmg, pr.crit);
        if (pr.pierce > 0) {
          pr.hitIds.add(e.id);
          pr.pierce--;
        } else { pr.dead = true; break; }
      }
      if (pr.dead) continue;

      // drones de suministro
      for (const d of this.supplyDrones) {
        if (d.dead || (pr.hitIds && pr.hitIds.has(d.id))) continue;
        if (!overlaps(pr, d)) continue;
        d.hp -= pr.dmg;
        d.hitFlash = 0.1;
        this._emit("hit");
        if (d.hp <= 0) {
          d.dead = true;
          this.player.score += 200;
          this.capsules.push(makeCapsule(d.x + d.w / 2, d.y, d.weapon));
          this.burst(d.x + d.w / 2, d.y + d.h / 2, "#00ff41", 14, 240, 0.5);
          this._emit("explode");
          this.notify(`CÁPSULA DE ${d.weapon} LIBERADA`);
        }
        if (!(pr.pierce > 0)) { pr.dead = true; break; }
      }
      if (pr.dead) continue;

      // jefe
      const b = this.boss;
      if (b && b.dying <= 0) {
        const bob = Math.sin(b.bobPhase) * 8;
        for (const t of b.turrets) {
          if (t.dead || (pr.hitIds && pr.hitIds.has(t))) continue;
          const box = { x: b.x + t.dx - t.w / 2, y: b.y + t.dy + bob - t.h / 2, w: t.w, h: t.h };
          if (!overlaps(pr, box)) continue;
          t.hp -= pr.dmg;
          this._emit("hit");
          if (t.hp <= 0) {
            t.dead = true;
            this.player.score += 400;
            this.player.kills++;
            this.bigBurst(b.x + t.dx, b.y + t.dy + bob, "#ffb800", 20);
            this._emit("explode");
            this.notify("TORRETA DEL TITAN-9 DESTRUIDA");
          }
          if (!(pr.pierce > 0)) { pr.dead = true; break; }
        }
        if (pr.dead) continue;
        const coreBox = { x: b.x + b.core.dx - b.core.w / 2, y: b.y + b.core.dy + bob - b.core.h / 2, w: b.core.w, h: b.core.h };
        if (overlaps(pr, coreBox)) {
          b.hp -= pr.dmg;
          b.hitFlash = 0.12;
          this._emit("hit");
          if (pr.pierce > 0) { pr.hitIds.add("core"); pr.pierce--; }
          else pr.dead = true;
          if (b.hp <= 0 && b.dying <= 0) {
            b.hp = 0;
            b.dying = 1.4;
            this.player.score += 5000;
            this.player.kills++;
            this.camera.shake = 1.5;
            this.notify("TITAN-9 OVERLORD // NÚCLEO CRÍTICO");
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);

    // proyectiles enemigos
    for (const pr of this.enemyProjectiles) {
      if (pr.dead) continue;
      pr.life -= dt;
      if (pr.life <= 0) { pr.dead = true; continue; }
      if (pr.gravity) pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.y > LEVEL.height + 40 || pr.x < -50 || pr.x > LEVEL.width + 50) { pr.dead = true; continue; }

      let blocked = false;
      for (const s of this.solids) {
        if (overlaps(pr, s)) { blocked = true; break; }
      }
      if (blocked) {
        pr.dead = true;
        this.burst(pr.x, pr.y, pr.color, 3, 100, 0.2);
        continue;
      }

      if (overlaps(pr, p) && p.invulnTimer <= 0) {
        this.damagePlayer(pr.dmg);
        pr.dead = true;
      }
    }
    this.enemyProjectiles = this.enemyProjectiles.filter((pr) => !pr.dead);
  }

  nearestTarget(x, y) {
    let best = null, bestD = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y);
      if (d < bestD) { bestD = d; best = { x: e.x + e.w / 2, y: e.y + e.h / 2 }; }
    }
    for (const d of this.supplyDrones) {
      if (d.dead) continue;
      const dd = Math.hypot(d.x - x, d.y - y);
      if (dd < bestD) { bestD = dd; best = { x: d.x, y: d.y }; }
    }
    const b = this.boss;
    if (b && b.dying <= 0) {
      const d = Math.hypot(b.x + b.core.dx - x, b.y - y);
      if (d < bestD) best = { x: b.x + b.core.dx, y: b.y };
    }
    return best;
  }

  // ---------- cápsulas y módulos ----------
  updatePickups(dt) {
    const p = this.player;
    for (const c of this.capsules) {
      if (c.dead) continue;
      c.bobPhase += dt * 4;
      if (!c.landed) {
        c.vy = Math.min(c.vy + 1400 * dt, 900);
        const prevBottom = c.y + c.h;
        c.y += c.vy * dt;
        for (const s of this.solids) {
          if (overlaps(c, s)) { c.y = s.y - c.h; c.vy = 0; c.landed = true; }
        }
        if (c.vy >= 0) {
          for (const pl of this.platforms) {
            if (c.x + c.w > pl.x && c.x < pl.x + pl.w && prevBottom <= pl.y + 6 && c.y + c.h >= pl.y) {
              c.y = pl.y - c.h; c.vy = 0; c.landed = true;
            }
          }
        }
      }
      if (overlaps(c, p)) {
        c.dead = true;
        p.weapon = c.weapon;
        this._emit("pickup");
        this.notify(`ARMA EQUIPADA: ${c.weapon}`);
        this.burst(c.x + c.w / 2, c.y, "#00fff7", 10, 200, 0.4);
      }
    }
    this.capsules = this.capsules.filter((c) => !c.dead);

    for (const m of this.modules) {
      if (m.dead) continue;
      m.bobPhase += dt * 4;
      if (!m.landed) {
        m.vy = Math.min(m.vy + 1400 * dt, 900);
        const prevBottom = m.y + m.h;
        m.y += m.vy * dt;
        for (const s of this.solids) {
          if (overlaps(m, s)) { m.y = s.y - m.h; m.vy = 0; m.landed = true; }
        }
        if (m.vy >= 0) {
          for (const pl of this.platforms) {
            if (m.x + m.w > pl.x && m.x < pl.x + pl.w && prevBottom <= pl.y + 6 && m.y + m.h >= pl.y) {
              m.y = pl.y - m.h; m.vy = 0; m.landed = true;
            }
          }
        }
      }
      if (overlaps(m, p)) {
        m.dead = true;
        this.player.cores++;
        this._emit("pickup");
        this.notify("MÓDULO CYBERWARE // +1 NÚCLEO BIÓNICO");
        this.burst(m.x + m.w / 2, m.y, "#ff00c8", 12, 220, 0.4);
        this.checkUpgrade();
      }
    }
    this.modules = this.modules.filter((m) => !m.dead);
  }

  checkMilestones() {
    const p = this.player;
    while (this.milestonesLeft.length && p.x >= this.milestonesLeft[0]) {
      this.milestonesLeft.shift();
      p.cores++;
      this.notify("HITO DEL SECTOR // +1 NÚCLEO BIÓNICO");
      this.checkUpgrade();
    }
    if (!this.bossActive && p.x >= LEVEL.bossTriggerX) this.spawnBoss();
  }

  checkUpgrade() {
    const p = this.player;
    if (this.state !== STATES.PLAYING || p.cores < UPGRADE_THRESHOLD) return;
    const available = IMPLANTS.filter((im) => !p.implants.includes(im.id));
    if (available.length === 0) {
      p.cores = 0;
      p.score += 1000;
      this.notify("TODOS LOS IMPLANTES INSTALADOS // +1000 PTS");
      return;
    }
    // 3 implantes al azar
    const pool = available.slice();
    const options = [];
    while (options.length < 3 && pool.length) {
      const i = Math.floor(Math.random() * pool.length);
      options.push(pool.splice(i, 1)[0]);
    }
    this.upgradeOptions = options;
    this.state = STATES.UPGRADE_SELECT;
    this._emit("select");
  }

  // ---------- dron aliado (Óptica Táctica) ----------
  updateAllyDrone(dt) {
    const a = this.allyDrone;
    if (!a) return;
    const p = this.player;
    a.angle += dt * 2.4;
    const tx = p.x + p.w / 2 + Math.cos(a.angle) * 52;
    const ty = p.y - 34 + Math.sin(a.angle) * 20;
    a.x += (tx - a.x) * Math.min(1, dt * 8);
    a.y += (ty - a.y) * Math.min(1, dt * 8);
    a.fireTimer -= dt;
    if (a.fireTimer <= 0) {
      const target = this.nearestTarget(a.x, a.y);
      if (target && Math.hypot(target.x - a.x, target.y - a.y) < 600) {
        const ang = Math.atan2(target.y - a.y, target.x - a.x);
        this.projectiles.push(makeProjectile({
          x: a.x, y: a.y,
          vx: Math.cos(ang) * 800, vy: Math.sin(ang) * 800,
          dmg: 1, friendly: true, kind: "bolt", color: "#ff2a55", life: 1.4,
        }));
        const pr = this.projectiles[this.projectiles.length - 1];
        pr.w = 8; pr.h = 3;
        a.fireTimer = 0.85;
      } else {
        a.fireTimer = 0.2;
      }
    }
  }

  // ---------- cámara ----------
  updateCamera(dt) {
    const p = this.player;
    let target;
    if (this.bossActive) {
      // cámara bloqueada en la arena del jefe
      target = LEVEL.width - LOGICAL_W;
    } else {
      target = p.x + p.w / 2 - LOGICAL_W * 0.38;
    }
    target = clamp(target, 0, LEVEL.width - LOGICAL_W);
    this.camera.x += (target - this.camera.x) * Math.min(1, dt * 6);
  }

  // ---------- partículas ----------
  burst(x, y, color, n = 8, speed = 200, life = 0.4) {
    for (let i = 0; i < n; i++) this.particles.push(makeParticle(x, y, color, speed, life));
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  bigBurst(x, y, color, n = 30) {
    this.burst(x, y, color, n, 340, 0.7);
    this.burst(x, y, "#ffffff", Math.floor(n / 3), 260, 0.4);
  }

  updateParticles(dt) {
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) { pt.dead = true; continue; }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => !pt.dead);
  }
}