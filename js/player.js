// Popeye: yürüme, zıplama (kenar payı + erken basış hatırlama), pipodan baloncuk üfleme, baloncuktan sekme,
// ölüm ve yeniden doğma. Güçler (ıspanak, ayakkabı, şeker…) çarpanlarla okunur.

import { PLAYER, POWER_MODS, BUBBLE } from './config.js';

export class Player {
  constructor() {
    this.w = PLAYER.w;
    this.h = PLAYER.h;
    this.reset();
  }

  reset() {
    this.x = PLAYER.start[0];
    this.y = PLAYER.start[1];
    this.vx = 0;
    this.vy = 0;
    this.face = 1;
    this.onGround = true;
    this.coyote = 0;
    this.buffer = 0;
    this.fireCd = 0;
    this.blowT = 9;       // son üflemeden beri geçen süre (çizim için)
    this.walkT = 0;
    this.invuln = PLAYER.invuln;
    this.dead = false;
    this.deadT = 0;
    this.superT = 0;      // ıspanak süresi
    this.punchT = 9;
    this.time = 0;
  }

  get alive() { return !this.dead; }

  /** b: güçler (boosts) · input · arena · onFire(x, y, dir, opts) */
  update(dt, input, arena, mods, onFire) {
    this.time += dt;
    this.blowT += dt;
    this.punchT += dt;
    if (this.dead) { this.deadT += dt; this._deadFall(dt); return; }
    if (this.invuln > 0) this.invuln -= dt;
    if (this.superT > 0) this.superT = Math.max(0, this.superT - dt);

    // yatay
    const speed = PLAYER.walk * (mods.shoes ? POWER_MODS.shoes : 1);
    const want = input.dirX * speed;
    const a = PLAYER.accel * dt;
    this.vx = this.vx < want ? Math.min(want, this.vx + a) : Math.max(want, this.vx - a);
    if (input.dirX) this.face = input.dirX;
    this.x += this.vx * dt;
    if (arena.clampX(this)) this.vx = 0;
    if (this.onGround && Math.abs(this.vx) > 0.4) this.walkT += dt * Math.abs(this.vx) * 0.28;

    // zıplama: kenar payı ve erken basış
    this.coyote = this.onGround ? PLAYER.coyote : this.coyote - dt;
    this.buffer = input.jumpPressed ? PLAYER.jumpBuffer : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) {
      this.vy = -PLAYER.jumpV;
      this.onGround = false;
      this.coyote = 0;
      this.buffer = 0;
      this.jumped = true;
    } else this.jumped = false;
    // kısa basışta daha alçak zıplama
    if (!input.jumpHeld && this.vy < -PLAYER.jumpV * 0.45) this.vy += PLAYER.gravity * dt * 1.6;

    this.vy = Math.min(PLAYER.maxFall, this.vy + PLAYER.gravity * dt);
    const landed = arena.moveY(this, this.vy * dt);
    if (landed) { this.vy = 0; this.onGround = true; } else this.onGround = this.vy >= 0 && arena.grounded(this);
    arena.wrap(this);

    // baloncuk üfle
    if (this.fireCd > 0) this.fireCd -= dt;
    if (input.fireHeld && this.fireCd <= 0) {
      let gap = PLAYER.fireGap * (mods.rapid ? POWER_MODS.rapid : 1);
      if (this.superT > 0) gap *= POWER_MODS.spinachFire;
      this.fireCd = gap;
      this.blowT = 0;
      const range = BUBBLE.range * (mods.range ? POWER_MODS.range : 1) * (this.superT > 0 ? 1.15 : 1);
      onFire(this.x + this.face * 0.75, this.y - this.h * 0.62, this.face, { range });
    }
  }

  /** Baloncuğun üstüne düşerken zıplama basılıysa sekme */
  bounce() {
    this.vy = -PLAYER.bounceV;
    this.onGround = false;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.deadT = 0;
    this.vy = -14;
    this.vx = 0;
    this.superT = 0;
  }

  _deadFall(dt) {
    if (this.deadT < 0.45) return; // kısa duraklama
    this.vy = Math.min(16, this.vy + PLAYER.gravity * 0.7 * dt);
    this.y += this.vy * dt;
  }

  respawn() {
    const keep = this.superT;
    this.reset();
    this.superT = keep;
  }

  /** Çarpışma kutusu (biraz küçük, adil olsun) */
  box(shrink = 0.18) {
    return { x1: this.x - this.w / 2 + shrink, x2: this.x + this.w / 2 - shrink, y1: this.y - this.h + shrink, y2: this.y - shrink * 0.5 };
  }
}
