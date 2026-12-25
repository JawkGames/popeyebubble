// Küçük varlıklar: baloncuk (boş / düşmanlı / harf / şimşek), patlayan düşmanın uçan gövdesi, yerdeki eşya,
// mermi, şimşek, puan yazısı ve parçacıklar. Hepsi aynı kalıpta: update(dt, …) → false dönerse silinir.

import { BUBBLE, PLAYER, WALL_L, WALL_R, ROWS } from './config.js';

export class Bubble {
  /** kind: normal | letter | storm · trapLife: düşman kaçma süresi */
  constructor(x, y, dir, opts = {}) {
    this.x = x; this.y = y; this.r = opts.r || BUBBLE.r;
    this.dir = dir;
    this.kind = opts.kind || 'normal';
    this.letter = opts.letter ?? -1;
    this.range = opts.range || BUBBLE.range;
    this.shootDur = (2 * this.range) / BUBBLE.speed;
    this.state = opts.float ? 'float' : 'shoot';
    this.t = 0;
    this.life = opts.life || (this.kind === 'letter' ? 16 : this.kind === 'storm' ? 13 : BUBBLE.life);
    this.trapped = null;   // { type, hp, angry }
    this.vx = 0; this.vy = 0;
    this.wob = Math.random() * 6;
    this.big = 1;
    this.rise = opts.rise || BUBBLE.rise;
  }

  get shooting() { return this.state === 'shoot'; }
  get left() { return this.life - this.t; }

  trap(enemy, life) {
    this.trapped = { type: enemy.type, angry: enemy.angry, hp: enemy.spec.hp, size: enemy.spec.size };
    this.state = 'float';
    this.t = 0;
    this.life = life;
    this.r = BUBBLE.r * Math.max(1, enemy.spec.size * 0.95);
  }

  /** false dönerse süresi doldu (boşsa söner, düşmanlıysa düşman kaçar) */
  update(dt, wind) {
    this.t += dt;
    this.wob += dt * 2.4;
    if (this.state === 'shoot') {
      const v = BUBBLE.speed * Math.max(0, 1 - this.t / this.shootDur);
      this.x += this.dir * v * dt;
      const lo = WALL_L + this.r * 0.8, hi = WALL_R - this.r * 0.8;
      if (this.x < lo || this.x > hi) { this.x = Math.max(lo, Math.min(hi, this.x)); this.state = 'float'; this.t = 0; }
      else if (this.t >= this.shootDur) { this.state = 'float'; this.t = 0; }
      return true;
    }
    // hava akımına doğru süzülme
    const dx = wind.x - this.x, dy = wind.y - this.y;
    const near = Math.hypot(dx, dy) < 2.2;
    const ax = Math.max(-1, Math.min(1, dx / 3)) * BUBBLE.drift;
    this.vx += (ax - this.vx) * Math.min(1, dt * 1.6);
    const wantVy = near ? Math.sin(this.wob) * 0.4 : (dy < 0 ? -this.rise : Math.min(this.rise, dy));
    this.vy += (wantVy - this.vy) * Math.min(1, dt * 2);
    this.x += (this.vx + Math.sin(this.wob * 0.7) * 0.15) * dt;
    this.y += this.vy * dt;
    const lo = WALL_L + this.r, hi = WALL_R - this.r;
    if (this.x < lo) this.x = lo;
    if (this.x > hi) this.x = hi;
    if (this.y < 1 + this.r) this.y = 1 + this.r;
    if (this.y > ROWS - this.r) this.y = ROWS - this.r;
    return this.t < this.life;
  }
}

/** Patlayan düşmanın dönerek uçan gövdesi; platforma düşünce eşyaya dönüşür */
export class Body {
  constructor(type, x, y, item, value) {
    this.type = type; this.x = x; this.y = y; this.w = 1; this.h = 1;
    this.vx = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4.5);
    this.vy = -11 - Math.random() * 5;
    this.spin = 0; this.t = 0;
    this.item = item; this.value = value;
  }

  /** dönen değer: 'land' (eşya bırak) · true (sürüyor) */
  update(dt, arena) {
    this.t += dt;
    this.spin += dt * 14 * Math.sign(this.vx);
    this.vy = Math.min(PLAYER.maxFall, this.vy + PLAYER.gravity * 0.75 * dt);
    this.x += this.vx * dt;
    if (arena.clampX(this)) this.vx = -this.vx * 0.8;
    if (this.t > 0.45 && this.vy > 0) { if (arena.moveY(this, this.vy * dt)) return 'land'; }
    else this.y += this.vy * dt;
    arena.wrap(this);
    return this.t < 7;
  }
}

/** Yerde duran eşya: food (yiyecek) · power (güç) */
export class Item {
  constructor(kind, id, x, y, value = 0) {
    this.kind = kind; this.id = id; this.x = x; this.y = y; this.value = value;
    this.w = 1.1; this.h = 1.1; this.vy = 0; this.t = 0;
    this.life = kind === 'power' ? 12 : 9;
  }

  update(dt, arena) {
    this.t += dt;
    if (!arena.grounded(this)) {
      this.vy = Math.min(PLAYER.maxFall, this.vy + PLAYER.gravity * 0.6 * dt);
      if (arena.moveY(this, this.vy * dt)) this.vy = 0;
      arena.wrap(this);
    }
    return this.t < this.life;
  }

  get blinking() { return this.life - this.t < 2; }
}

/** Mermi (şişe, ateş topu) */
export class Projectile {
  constructor(type, x, y, vx, vy, r) {
    this.type = type; this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.r = r; this.t = 0;
  }

  update(dt) {
    this.t += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    return this.x > WALL_L - 0.5 && this.x < WALL_R + 0.5 && this.y > 0.5 && this.y < ROWS && this.t < 8;
  }
}

/** Şimşek baloncuğundan çıkan yatay yıldırım */
export class Bolt {
  constructor(x, y, dir) { this.x = x; this.y = y; this.dir = dir; this.t = 0; this.hits = new Set(); }
  update(dt) {
    this.t += dt;
    this.x += this.dir * 15 * dt;
    return this.x > WALL_L - 1 && this.x < WALL_R + 1;
  }
}

/** Uçuşan puan yazısı */
export class Popup {
  constructor(text, x, y, color = '#fff6c8') { this.text = text; this.x = x; this.y = y; this.color = color; this.t = 0; }
  update(dt) { this.t += dt; this.y -= dt * 1.4; return this.t < 1.1; }
}

/** Basit parçacık (patlama damlaları, toz, kıvılcım) */
export class Particle {
  constructor(x, y, vx, vy, life, color, size, grav = 0) {
    Object.assign(this, { x, y, vx, vy, life, color, size, grav, t: 0 });
  }
  update(dt) {
    this.t += dt;
    this.vy += this.grav * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    return this.t < this.life;
  }
}
