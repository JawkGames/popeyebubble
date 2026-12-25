// Düşmanlar: tek sınıf, davranış ENEMY_SPECS.kind ile seçilir (walker / flyer / floater / hopper).
// Ayrıca acele hayaleti (Ghost) ve son bölüm canavarı (Boss).

import { ENEMY_SPECS, ANGRY, GHOST, PLAYER, BOSS, PROJECTILES, WALL_L, WALL_R, ROWS } from './config.js';

const rand = (a, b) => a + Math.random() * (b - a);

export class Enemy {
  /** p: giriş noktası { x, y } */
  constructor(type, p, speedMul = 1, angry = false) {
    this.type = type;
    this.spec = ENEMY_SPECS[type];
    const s = this.spec.size;
    this.w = 1.35 * s;
    this.h = 1.65 * s;
    this.x = p.x;
    this.y = p.y;
    this.vx = 0;
    this.vy = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.mul = speedMul;
    this.angry = angry;
    this.hp = this.spec.hp;
    this.stunT = 0;
    this.thinkT = rand(0.4, 1.2);
    this.shootT = this.spec.shootGap ? rand(...this.spec.shootGap) : 0;
    this.windT = 0;          // mermi atmadan önceki duraklama
    this.anim = Math.random() * 10;
    this.onGround = false;
    this.entering = false;
    if (this.spec.kind === 'flyer') { this.vx = this.dir; this.vy = Math.random() < 0.5 ? -1 : 1; }
    if (this.spec.kind === 'floater') { this.baseY = this.y - this.h / 2; this.phase = Math.random() * 6; }
  }

  /** Bölüm başında yukarıdan süzülerek gelir */
  enterFrom(delay) {
    this.entering = true;
    this.targetY = this.y;
    this.y = -1 - delay * 4;
  }

  get speed() { return this.spec.speed * this.mul * (this.angry ? ANGRY.speed : 1); }
  get cx() { return this.x; }
  get cy() { return this.y - this.h / 2; }

  update(dt, g) {
    this.anim += dt * (this.angry ? 1.6 : 1);
    if (this.entering) {
      this.y += dt * 6;
      if (this.y >= this.targetY) {
        this.y = this.targetY; this.entering = false;
        if (this.spec.kind === 'floater') this.baseY = this.y - this.h / 2;
      }
      return;
    }
    if (g.freezeT > 0) return;
    if (this.stunT > 0) { this.stunT -= dt; this._fall(dt, g.arena); return; }
    switch (this.spec.kind) {
      case 'flyer': this._flyer(dt, g); break;
      case 'floater': this._floater(dt, g); break;
      case 'hopper': this._hopper(dt, g); break;
      default: this._walker(dt, g);
    }
    if (this.spec.shoot) this._shooter(dt, g);
  }

  _fall(dt, arena) {
    this.vy = Math.min(PLAYER.maxFall * 0.85, this.vy + PLAYER.gravity * dt);
    const landed = arena.moveY(this, this.vy * dt);
    if (landed) this.vy = 0;
    this.onGround = landed || (this.vy >= 0 && arena.grounded(this));
    if (!this.onGround) this.commit = false;
    arena.wrap(this);
  }

  _walker(dt, g) {
    const { arena, player } = g, sp = this.spec;
    if (this.windT > 0) {
      this.windT -= dt;
      if (this.windT <= 0 && this.shotDir) {
        const d = this.shotDir, P = PROJECTILES[this.spec.shoot];
        this.shotDir = 0;
        g.spawnProjectile(this.spec.shoot, this.x + d * 0.6, this.y - this.h * 0.55, d * P.speed, 0);
      }
      this._fall(dt, arena);
      return;
    }
    this.thinkT -= dt * (this.angry ? 1.6 : 1);
    if (this.onGround) {
      if (this.thinkT <= 0) {
        this.thinkT = rand(0.5, 1.4);
        const above = player.alive && player.y < this.y - 1.5;
        const below = player.alive && player.y > this.y + 1.5;
        if (above && Math.random() < sp.jump) { this.vy = -PLAYER.jumpV * 1.02; this.onGround = false; }
        else if (Math.random() < 0.45 && player.alive) this.dir = player.x < this.x ? -1 : 1;
        this.wantDrop = below;
      }
      if (this.onGround && !this.commit && arena.edgeAhead(this, this.dir)) {
        const drop = this.wantDrop ? 0.85 : sp.fall;
        if (Math.random() >= drop) this.dir = -this.dir;
        else this.commit = true; // kenardan düşmeye karar verdi
      }
      this.vx = this.dir * this.speed;
    }
    this.x += this.vx * dt;
    if (arena.clampX(this)) { this.dir = -this.dir; this.vx = this.dir * this.speed; }
    this._fall(dt, arena);
  }

  _hopper(dt, g) {
    const { arena, player } = g;
    if (this.onGround) {
      this.vx = 0;
      this.thinkT -= dt * (this.angry ? 1.7 : 1);
      if (this.thinkT <= 0) {
        this.thinkT = rand(0.35, 0.85);
        if (player.alive && Math.random() < 0.7) this.dir = player.x < this.x ? -1 : 1;
        const up = player.alive && player.y < this.y - 1.5 && Math.random() < 0.6;
        this.vy = -PLAYER.jumpV * (up ? 1.03 : 0.72);
        this.vx = this.dir * this.speed;
        this.onGround = false;
      }
    }
    this.x += this.vx * dt;
    if (arena.clampX(this)) { this.dir = -this.dir; this.vx = -this.vx; }
    this._fall(dt, arena);
  }

  _flyer(dt, g) {
    const s = this.speed * 0.78;
    this.x += this.vx * s * dt;
    this.y += this.vy * s * dt;
    const lo = WALL_L + this.w / 2, hi = WALL_R - this.w / 2;
    if (this.x < lo) { this.x = lo; this.vx = 1; }
    if (this.x > hi) { this.x = hi; this.vx = -1; }
    if (this.y - this.h < 1.2) { this.y = 1.2 + this.h; this.vy = 1; }
    if (this.y > ROWS - 1) { this.y = ROWS - 1; this.vy = -1; }
    this.dir = this.vx;
    if (g.player.alive && Math.random() < dt * 0.25) this.vy = g.player.y < this.y ? -1 : 1;
  }

  _floater(dt, g) {
    const { player } = g;
    this.phase += dt * 2.2;
    this.x += this.dir * this.speed * 0.55 * dt;
    const lo = WALL_L + this.w / 2, hi = WALL_R - this.w / 2;
    if (this.x < lo) { this.x = lo; this.dir = 1; }
    if (this.x > hi) { this.x = hi; this.dir = -1; }
    if (player.alive) this.baseY += Math.sign(player.y - player.h / 2 - this.baseY) * this.speed * 0.25 * dt;
    this.baseY = Math.max(2.5, Math.min(ROWS - 2, this.baseY));
    this.y = this.baseY + this.h / 2 + Math.sin(this.phase) * 1.1;
  }

  _shooter(dt, g) {
    const { player } = g;
    this.shootT -= dt * (this.angry ? 1.5 : 1);
    if (this.shootT > 0 || !player.alive) return;
    if (Math.abs(player.y - this.y) < 1.4 && this.onGround) {
      this.dir = player.x < this.x ? -1 : 1;
      this.windT = 0.35;
      this.shootT = rand(...this.spec.shootGap);
      this.shotDir = this.dir;
    } else this.shootT = 0.4;
  }

  box(shrink = 0.15) {
    return { x1: this.x - this.w / 2 + shrink, x2: this.x + this.w / 2 - shrink, y1: this.y - this.h + shrink, y2: this.y - shrink * 0.5 };
  }
}

/** Acele süresi dolunca gelen hayalet: her şeyin içinden geçer, yakalanamaz */
export class Ghost {
  constructor(x, y) {
    this.x = x; this.y = y; this.speed = GHOST.speed; this.anim = 0; this.r = 0.9;
  }

  update(dt, player) {
    this.anim += dt;
    this.speed = Math.min(GHOST.max, this.speed + GHOST.accel * dt * 10);
    if (!player.alive) return;
    const tx = player.x, ty = player.y - player.h / 2;
    const dx = tx - this.x, dy = ty - this.y, l = Math.hypot(dx, dy) || 1;
    this.x += (dx / l) * this.speed * dt;
    this.y += (dy / l) * this.speed * dt;
  }
}

/** Son bölüm canavarı */
export class Boss {
  constructor() {
    this.x = 16; this.y = 6; this.r = BOSS.r;
    this.hp = BOSS.hp; this.maxHp = BOSS.hp;
    this.dir = 1; this.t = 0; this.fireT = 2.5; this.minionT = BOSS.minionGap * 0.6;
    this.hitT = 0; this.enterT = 2;
  }

  update(dt, g) {
    this.t += dt;
    if (this.hitT > 0) this.hitT -= dt;
    if (this.enterT > 0) { this.enterT -= dt; this.y = 6 - this.enterT * 3; return; }
    if (g.freezeT > 0) return;
    const rage = 1 + (1 - this.hp / this.maxHp) * 0.8;
    this.x += this.dir * BOSS.speed * rage * dt;
    if (this.x < WALL_L + this.r) { this.x = WALL_L + this.r; this.dir = 1; }
    if (this.x > WALL_R - this.r) { this.x = WALL_R - this.r; this.dir = -1; }
    this.y = 7.5 + Math.sin(this.t * 0.9) * 3.5;
    this.fireT -= dt * rage;
    if (this.fireT <= 0 && g.player.alive) {
      this.fireT = BOSS.fireGap;
      const p = g.player, a0 = Math.atan2(p.y - p.h / 2 - this.y, p.x - this.x), sp = PROJECTILES.fire.speed;
      for (let i = 0; i < BOSS.fan; i++) {
        const a = a0 + (i - (BOSS.fan - 1) / 2) * 0.32;
        g.spawnProjectile('fire', this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r, Math.cos(a) * sp, Math.sin(a) * sp);
      }
      g.audio.play('throw', 0.7, 0.8);
    }
    this.minionT -= dt;
    if (this.minionT <= 0) {
      this.minionT = BOSS.minionGap;
      if (g.enemies.length < 3) g.addEnemy(BOSS.minion, { x: this.x, y: this.y + this.r });
    }
  }

  hit(dmg) {
    this.hp = Math.max(0, this.hp - dmg);
    this.hitT = 0.25;
    return this.hp <= 0;
  }
}

export { rand };
