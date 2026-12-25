// Oyun kuralları: bölüm kurma, çarpışmalar, baloncuk zinciri ve kombo puanı, eşyalar, güçler, harfler,
// acele hayaleti, şimşek baloncukları, canavar, ölüm / devam, bölüm sonu ve dünya geçişleri.

import {
  PLAYER, BUBBLE, COMBO_SCORE, EXTRA_LIFE_FIRST, EXTRA_LIFE_EVERY, LETTERS, LETTER_BONUS, FOODS, POWERUPS,
  BOOST_SPECS, LEVEL_COUNT, STAGES_PER_WORLD, BOSS, PROJECTILES, WALL_L, WALL_R, ROWS, levelSpec,
} from './config.js';
import { Arena } from './arena.js';
import { Player } from './player.js';
import { Enemy, Ghost, Boss } from './enemy.js';
import { Bubble, Body, Item, Projectile, Bolt, Popup, Particle } from './entities.js';
import { BoostManager } from './boosts.js';

const MAX_BUBBLES = 36;
const CLEAR_DELAY = 2.6;   // son düşman ölünce eşya toplamak için kalan süre
const TRANS_TIME = 1.25;   // bölümden bölüme kayma süresi

// Çarpışma yardımcıları
const boxHit = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
function circleBox(cx, cy, r, b) {
  const nx = Math.max(b.x1, Math.min(cx, b.x2)), ny = Math.max(b.y1, Math.min(cy, b.y2));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
}

export class Game {
  constructor({ save, audio, input, render, ui }) {
    this.save = save;
    this.audio = audio;
    this.input = input;
    this.render = render;
    this.ui = ui;
    this.player = new Player();
    this.boosts = new BoostManager();
    this.state = 'menu';
    this.paused = false;
    this.score = 0;
    this.lives = PLAYER.lives;
    this.letters = new Set();
    this.shake = 0;
    this.clearList();
  }

  get inLevel() { return this.state !== 'menu' && Boolean(this.arena); }

  clearList() {
    this.enemies = []; this.bubbles = []; this.bodies = []; this.items = []; this.projectiles = [];
    this.bolts = []; this.popups = []; this.particles = []; this.ghost = null; this.boss = null;
  }

  // ==================== akış ====================
  startRun(levelNo, score = 0, lives = PLAYER.lives, letters = []) {
    this.score = score;
    this.lives = lives;
    this.letters = new Set(letters);
    this.nextLife = score < EXTRA_LIFE_FIRST ? EXTRA_LIFE_FIRST
      : EXTRA_LIFE_FIRST + Math.ceil((score - EXTRA_LIFE_FIRST + 1) / EXTRA_LIFE_EVERY) * EXTRA_LIFE_EVERY;
    this.boosts.clear();
    this.loadLevel(levelNo);
  }

  loadLevel(n) {
    this.levelNo = n;
    this.spec = levelSpec(n);
    this.arena = new Arena(n);
    this.clearList();
    this.player.reset();
    this.player.superT = 0;
    const pts = this.arena.spawnPoints(this.spec.enemies.length);
    this.spec.enemies.forEach((type, i) => {
      const e = new Enemy(type, pts[i], this.spec.speedMul);
      if (e.spec.kind === 'flyer') e.y = Math.min(e.y, ROWS - 3);
      e.enterFrom(i * 0.12);
      this.enemies.push(e);
    });
    if (this.spec.boss) this.boss = new Boss();
    this.stageT = 0;
    this.freezeT = 0;
    this.hurried = false;
    this.clearT = 0;
    this.stormT = this.spec.storm ? this.spec.storm * 0.6 : 0;
    this.letterT = 14 + Math.random() * 8;
    this.powerDone = !this.spec.power;
    this.levelStartScore = this.score;
    this.doubled = false;
    this.killsThisStage = 0;
    this.state = 'intro';
    this.introT = 1.5;
    this.paused = false;
    this.render.buildStage(this);
    this.save.setCheckpoint(this._checkpoint(n, this.score, this.lives));
    this.ui.onLevelStart(this);
    this.audio.music(this.spec.boss ? 'boss' : this.spec.world.music);
  }

  _checkpoint(level, score, lives) { return { level, score, lives, letters: [...this.letters] }; }

  toMenu() {
    this.state = 'menu';
    this.arena = null;
    this.clearList();
  }

  // ==================== güncelleme ====================
  update(dt) {
    if (!this.inLevel || this.paused) return;
    this.shake = Math.max(0, this.shake - dt * 3);
    this._fx(dt);
    switch (this.state) {
      case 'intro':
        this.introT -= dt;
        for (const e of this.enemies) e.update(dt, this);
        if (this.boss) this.boss.update(dt, this);
        this.player.time += dt;
        if (this.introT <= 0) this.state = 'play';
        break;
      case 'play': this._play(dt); break;
      case 'dying': this._dying(dt); break;
      case 'trans':
        this.transT += dt;
        this.player.time += dt;
        if (this.transT >= TRANS_TIME) this.loadLevel(this.levelNo + 1);
        break;
      case 'bosswin':
        this.stateT += dt;
        this.player.update(dt, this.input, this.arena, this.boosts.mods, () => {});
        if (this.stateT > 3.2) this._victory();
        break;
      default: break;
    }
  }

  _fx(dt) {
    this.popups = this.popups.filter((p) => p.update(dt));
    this.particles = this.particles.filter((p) => p.update(dt));
  }

  _play(dt) {
    const p = this.player;
    this.stageT += dt;
    if (this.freezeT > 0) this.freezeT -= dt;
    this.boosts.tick(dt);
    p.update(dt, this.input, this.arena, this.boosts.mods, (x, y, dir, o) => this.fireBubble(x, y, dir, o));
    if (p.jumped) this.audio.play('jump', 0.45);
    this.audio.setMoving(p.onGround && Math.abs(p.vx) > 0.5);

    for (const e of this.enemies) e.update(dt, this);
    if (this.ghost) this.ghost.update(dt, p);
    if (this.boss) this.boss.update(dt, this);

    this._bubbles(dt);
    this._bodies(dt);
    this.items = this.items.filter((it) => it.update(dt, this.arena));
    this.projectiles = this.projectiles.filter((q) => q.update(dt));
    this.bolts = this.bolts.filter((b) => b.update(dt));
    this._collide();
    this._timers(dt);
    this._checkClear(dt);
  }

  // ---------- baloncuklar ----------
  fireBubble(x, y, dir, o) {
    x = Math.max(WALL_L + BUBBLE.r * 0.8, Math.min(WALL_R - BUBBLE.r * 0.8, x));
    const normals = this.bubbles.filter((b) => b.kind === 'normal' && !b.trapped);
    if (this.bubbles.length >= MAX_BUBBLES && normals.length) this._removeBubble(normals[0], true);
    this.bubbles.push(new Bubble(x, y, dir, { range: o.range }));
    this.audio.play('shoot', 0.55, 0.95 + Math.random() * 0.1);
  }

  _removeBubble(b, quiet) {
    const i = this.bubbles.indexOf(b);
    if (i >= 0) this.bubbles.splice(i, 1);
    if (!quiet) this.splash(b.x, b.y, b.r, b.kind === 'storm' ? '#fff27a' : '#c9f3ff');
  }

  _bubbles(dt) {
    const w = this.arena.wind, list = this.bubbles;
    // birbirini itme (az sayıda, basit çift döngü)
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.shooting) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.shooting) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = (a.r + b.r) * 0.92;
        if (d > 0.001 && d < m) {
          const k = ((m - d) / m) * BUBBLE.push * dt;
          a.x -= (dx / d) * k; a.y -= (dy / d) * k;
          b.x += (dx / d) * k; b.y += (dy / d) * k;
        }
      }
    }
    for (const b of [...list]) {
      if (b.update(dt, w)) continue;
      // süre doldu
      this._removeBubble(b, true);
      if (b.trapped) {
        const e = new Enemy(b.trapped.type, { x: b.x, y: b.y + b.r * 0.9 }, this.spec.speedMul, true);
        e.vy = -4;
        this.enemies.push(e);
        this.audio.play('escape', 0.7);
      } else this.splash(b.x, b.y, b.r, '#c9f3ff', 4);
    }
  }

  /** Dokunulan baloncuk ve ona değen tüm baloncuklar birlikte patlar */
  popChain(start) {
    const set = new Set([start]);
    const queue = [start];
    while (queue.length) {
      const a = queue.shift();
      for (const b of this.bubbles) {
        if (set.has(b) || b.shooting) continue;
        if (Math.hypot(b.x - a.x, b.y - a.y) < (a.r + b.r) * BUBBLE.chain) { set.add(b); queue.push(b); }
      }
    }
    let kills = 0;
    const killed = [];
    for (const b of set) {
      this._removeBubble(b);
      if (b.trapped && b.trapped.type !== 'boss') killed.push(b);
      else if (b.kind === 'letter') this.collectLetter(b.letter, b.x, b.y);
      else if (b.kind === 'storm') this.spawnBolt(b.x, b.y, this.player.face);
    }
    for (const b of killed) {
      this.killTrapped(b, kills);
      kills++;
    }
    if (set.size > 1 || kills) this.audio.play(kills ? 'kill' : 'pop', kills ? 0.9 : 0.6, 1 - Math.min(0.3, set.size * 0.03));
    else this.audio.play('pop', 0.55);
    if (kills >= 3) {
      this.spawnLetter(start.x, start.y);
      this.popups.push(new Popup(`${kills}x COMBO!`, start.x, start.y - 1.4, '#ffe14d'));
    }
    if (this.boss && this.boss.trapped && set.has(this.boss.trapped)) this._bossPopped();
    return kills;
  }

  /** Baloncuktaki düşmanı öldürür; chain: aynı patlamadaki kaçıncı düşman (0..) */
  killTrapped(b, chain) {
    const pts = COMBO_SCORE[Math.min(chain, COMBO_SCORE.length - 1)];
    this.addScore(pts, b.x, b.y);
    const tier = Math.min(FOODS.length - 1, this.spec.w * 2 + Math.min(chain, 4) + (Math.random() < 0.3 ? 1 : 0));
    const food = FOODS[tier];
    this.bodies.push(new Body(b.trapped.type, b.x, b.y + b.r * 0.6, food.id, food.score));
    this.splash(b.x, b.y, b.r * 1.3, '#bff1ff', 14);
    this.killsThisStage++;
  }

  /** Düşmanı doğrudan devirir (ıspanak yumruğu, donmuşken dokunma, şimşek, çapa) */
  knockOut(e, chain = 0) {
    const i = this.enemies.indexOf(e);
    if (i < 0) return;
    this.enemies.splice(i, 1);
    const pts = COMBO_SCORE[Math.min(chain, COMBO_SCORE.length - 1)];
    this.addScore(pts, e.x, e.cy);
    const tier = Math.min(FOODS.length - 1, this.spec.w * 2 + Math.min(chain, 3));
    const b = new Body(e.type, e.x, e.y - e.h * 0.3, FOODS[tier].id, FOODS[tier].score);
    b.vx = (e.x < this.player.x ? -1 : 1) * Math.abs(b.vx);
    this.bodies.push(b);
    this.burst(e.x, e.cy, '#ffffff', 10, 6);
    this.killsThisStage++;
  }

  // ---------- gövdeler ve eşyalar ----------
  _bodies(dt) {
    for (const b of [...this.bodies]) {
      const r = b.update(dt, this.arena);
      if (r === true) continue;
      this.bodies.splice(this.bodies.indexOf(b), 1);
      if (r === 'land') this.items.push(new Item('food', b.item, b.x, b.y, b.value));
    }
  }

  collectItem(it) {
    this.items.splice(this.items.indexOf(it), 1);
    if (it.kind === 'food') {
      this.addScore(it.value, it.x, it.y - 1);
      this.audio.play('item', 0.6, 0.9 + Math.random() * 0.2);
      this.sparkle(it.x, it.y - 0.5, '#fff19a');
      return;
    }
    this.applyPower(it.id);
    this.addScore(1000, it.x, it.y - 1);
  }

  applyPower(id, secs) {
    const p = this.player;
    switch (id) {
      case 'spinach': p.superT = Math.max(p.superT, secs || POWERUPS.spinach.time); this.ui.banner(['', this.ui.t('spinach')], 1100); this.audio.play('spinach', 0.9); break;
      case 'clock': this.freezeT = POWERUPS.clock.time; this.audio.play('power'); break;
      case 'anchor': {
        this.shake = 1;
        this.audio.play('boom', 0.9);
        [...this.enemies].forEach((e, i) => this.knockOut(e, i));
        break;
      }
      case 'life': this.gainLife(); break;
      default:
        if (secs) this.boosts.grant(id, secs); else this.boosts.grant(id);
        this.audio.play('power');
    }
    if (id !== 'life') this.ui.toastPower(id);
  }

  /** Reklamla alınan güç: long = uzun reklam */
  grantAdBoost(id, long) {
    const spec = BOOST_SPECS[id];
    if (id === 'life') this.gainLife();
    else if (id === 'spinach') this.applyPower('spinach', long ? spec.long : spec.short);
    else if (long) this.applyPower(id);
    else this.applyPower(id, spec.short);
  }

  gainLife() {
    this.lives = Math.min(PLAYER.maxLives, this.lives + 1);
    this.audio.play('life');
    this.ui.toast('extraLife');
  }

  addScore(pts, x, y) {
    this.score += pts;
    if (x !== undefined) this.popups.push(new Popup(String(pts), x, y));
    if (this.score >= this.nextLife) {
      this.nextLife += EXTRA_LIFE_EVERY;
      this.gainLife();
    }
    this.save.setHiScore(this.score);
  }

  // ---------- harfler ----------
  spawnLetter(x, y) {
    const need = LETTERS.map((_, i) => i).filter((i) => !this.letters.has(i));
    if (!need.length) return;
    const i = need[Math.floor(Math.random() * need.length)];
    this.bubbles.push(new Bubble(x ?? 6 + Math.random() * 20, y ?? ROWS - 1.5, 1, { kind: 'letter', letter: i, float: true }));
  }

  collectLetter(i, x, y) {
    if (this.letters.has(i)) { this.addScore(500, x, y); return; }
    this.letters.add(i);
    this.addScore(LETTER_BONUS / 10, x, y);
    this.audio.play('letter', 0.8);
    if (this.letters.size >= LETTERS.length) {
      this.letters.clear();
      this.addScore(LETTER_BONUS, x, y - 1);
      this.gainLife();
      this.ui.banner(['', 'SAILOR!'], 1500);
      if (!this.boss) [...this.enemies].forEach((e, k) => this.knockOut(e, k));
    }
  }

  // ---------- şimşek ----------
  spawnStorm() {
    const gaps = this.arena.gapCols;
    const x = gaps.length ? gaps[Math.floor(Math.random() * gaps.length)] + 0.5 : WALL_L + 2 + Math.random() * (WALL_R - WALL_L - 4);
    this.bubbles.push(new Bubble(x, ROWS - 1, 1, { kind: 'storm', float: true }));
  }

  spawnBolt(x, y, dir) {
    this.bolts.push(new Bolt(x, y, dir));
    this.audio.play('thunder', 0.8);
    this.shake = Math.max(this.shake, 0.4);
  }

  spawnProjectile(type, x, y, vx, vy) {
    this.projectiles.push(new Projectile(type, x, y, vx, vy, PROJECTILES[type].r));
    if (type === 'bottle') this.audio.play('throw', 0.5);
  }

  addEnemy(type, p) {
    const e = new Enemy(type, p, this.spec.speedMul);
    this.enemies.push(e);
    return e;
  }

  // ---------- çarpışmalar ----------
  _collide() {
    const p = this.player;
    const pb = p.box();
    // atış halindeki baloncuk -> düşman / canavar
    for (const b of [...this.bubbles]) {
      if (!b.shooting || b.trapped || b.kind !== 'normal') continue;
      for (const e of this.enemies) {
        if (e.entering) continue;
        if (!circleBox(b.x, b.y, b.r * 0.9, e.box(0))) continue;
        if (e.hp > 1) {
          e.hp--;
          e.stunT = 0.9;
          this._removeBubble(b);
          this.audio.play('stun', 0.7);
        } else {
          this.enemies.splice(this.enemies.indexOf(e), 1);
          b.trap(e, this.spec.trap);
          this.audio.play('trap', 0.75);
        }
        break;
      }
      if (this.boss && !this.boss.trapped && this.boss.enterT <= 0 && this.bubbles.includes(b) && Math.hypot(b.x - this.boss.x, b.y - this.boss.y) < b.r + this.boss.r * 0.85) {
        this._removeBubble(b);
        this._hitBoss(1);
      }
    }
    if (!p.alive) return;
    const safe = p.invuln > 0 || p.superT > 0;

    // oyuncu -> baloncuk (sekme ya da patlatma)
    for (const b of [...this.bubbles]) {
      if (!this.bubbles.includes(b)) continue;
      if (b.shooting && b.t < 0.12) continue;
      if (!circleBox(b.x, b.y, b.r * 0.92, pb)) continue;
      const onTop = p.vy > 0 && p.y < b.y - b.r * 0.15;
      if (onTop && this.input.jumpHeld && !b.trapped && b.kind === 'normal') {
        p.bounce();
        this.audio.play('bounce', 0.5);
        continue;
      }
      this.popChain(b);
    }

    // oyuncu -> düşman
    for (const e of [...this.enemies]) {
      if (e.entering || !boxHit(pb, e.box())) continue;
      if (p.superT > 0 || this.freezeT > 0) {
        p.punchT = 0;
        this.audio.play('punch', 0.85);
        this.knockOut(e);
      } else if (!safe) { this.killPlayer(); return; }
    }
    // mermiler
    for (const q of this.projectiles) {
      if (circleBox(q.x, q.y, q.r, pb) && !safe) { this.killPlayer(); return; }
    }
    // hayalet ve canavar
    if (this.ghost && !safe && Math.hypot(this.ghost.x - p.x, this.ghost.y - (p.y - p.h / 2)) < this.ghost.r + 0.6) { this.killPlayer(); return; }
    if (this.boss && !this.boss.trapped && !safe && circleBox(this.boss.x, this.boss.y, this.boss.r * 0.8, pb)) { this.killPlayer(); return; }

    // eşyalar
    for (const it of [...this.items]) {
      if (boxHit(pb, { x1: it.x - 0.55, x2: it.x + 0.55, y1: it.y - 1.1, y2: it.y })) this.collectItem(it);
    }

    // şimşek -> düşman / canavar
    for (const bolt of this.bolts) {
      for (const e of [...this.enemies]) {
        if (e.entering || bolt.hits.has(e)) continue;
        if (Math.abs(e.x - bolt.x) < 0.9 && Math.abs(e.cy - bolt.y) < e.h * 0.6 + 0.4) { bolt.hits.add(e); this.knockOut(e, bolt.hits.size - 1); }
      }
      if (this.boss && !this.boss.trapped && !bolt.hits.has(this.boss) && Math.abs(this.boss.x - bolt.x) < this.boss.r && Math.abs(this.boss.y - bolt.y) < this.boss.r) {
        bolt.hits.add(this.boss);
        this._hitBoss(BOSS.stormDmg);
      }
    }
  }

  _hitBoss(dmg) {
    const B = this.boss;
    this.audio.play('stun', 0.8, 0.8);
    this.addScore(100 * dmg, B.x, B.y - B.r);
    if (B.hit(dmg)) {
      // dev baloncuğa hapsolur, dokununca patlar
      const big = new Bubble(B.x, B.y, 1, { float: true, life: 9999, rise: 0.6 });
      big.trapped = { type: 'boss', hp: 1, size: 2.2 };
      big.r = B.r * 1.15;
      B.trapped = big;
      this.bubbles.push(big);
      this.enemies.forEach((e) => this.knockOut(e));
      this.projectiles.length = 0;
      this.audio.play('trap', 1, 0.7);
    }
  }

  _bossPopped() {
    this.addScore(100000, this.boss.x, this.boss.y);
    this.shake = 1.2;
    this.burst(this.boss.x, this.boss.y, '#ffe36b', 40, 10);
    this.boss = null;
    this.bodies.length = 0;
    this.state = 'bosswin';
    this.stateT = 0;
    this.audio.stopMusic();
    this.audio.play('victory');
  }

  // ---------- süreler ----------
  _timers(dt) {
    const p = this.player;
    // acele: düşmanlar kızar, sonra hayalet gelir
    if (!this.boss && this.enemies.length) {
      if (!this.hurried && this.stageT > this.spec.hurry) {
        this.hurried = true;
        this.enemies.forEach((e) => { e.angry = true; });
        this.ui.banner(['', this.ui.t('hurry')], 1300);
        this.audio.play('hurry', 0.9);
        this.audio.music(this.spec.world.music, 1.25);
      }
      if (this.hurried && !this.ghost && this.stageT > this.spec.hurry + 13) {
        this.ghost = new Ghost(p.x < 16 ? WALL_R - 1.5 : WALL_L + 1.5, 2.5);
        this.audio.play('ghost', 0.9);
      }
    }
    // şimşek baloncukları
    if (this.spec.storm) {
      this.stormT -= dt;
      if (this.stormT <= 0) { this.stormT = this.spec.storm * (0.8 + Math.random() * 0.4); this.spawnStorm(); }
    }
    // harf baloncukları
    this.letterT -= dt;
    if (this.letterT <= 0) { this.letterT = 18 + Math.random() * 10; if (Math.random() < 0.55) this.spawnLetter(); }
    // bölümün gücü
    if (!this.powerDone && this.stageT > this.spec.power.at) {
      this.powerDone = true;
      const runs = this.arena.runs.filter((u) => u.b - u.a >= 1);
      const u = runs[Math.floor(Math.random() * runs.length)];
      if (u) this.items.push(new Item('power', this.spec.power.id, u.a + 0.5 + Math.random() * (u.b - u.a), u.r));
      this.audio.play('appear', 0.6);
    }
  }

  _checkClear(dt) {
    if (this.boss) return;
    const busy = this.enemies.length || this.bodies.length || this.bubbles.some((b) => b.trapped);
    if (busy) { this.clearT = 0; return; }
    this.clearT += dt;
    if (this.clearT >= CLEAR_DELAY) this.winLevel();
  }

  // ==================== ölüm ====================
  killPlayer() {
    const p = this.player;
    if (this.state !== 'play' || p.dead) return;
    p.die();
    this.state = 'dying';
    this.audio.stopMusic();
    this.audio.play('die');
    this.shake = 0.5;
  }

  _dying(dt) {
    const p = this.player;
    p.update(dt, this.input, this.arena, this.boosts.mods, () => {});
    if (p.deadT < PLAYER.dieTime) return;
    this.lives--;
    this.boosts.onDeath();
    if (this.lives <= 0) {
      this.state = 'over';
      this.audio.play('gameover');
      this.ui.showGameOver(this);
      return;
    }
    this._respawn();
  }

  _respawn() {
    this.player.respawn();
    this.projectiles.length = 0;
    this.ghost = null;
    this.stageT = 0;
    this.hurried = false;
    this.enemies.forEach((e) => { e.angry = false; });
    this.state = 'play';
    this.audio.music(this.spec.boss ? 'boss' : this.spec.world.music);
  }

  /** Uzun reklam: kaldığın yerden 1 canla */
  reviveHere() {
    this.lives = 1;
    this._respawn();
    this.save.setCheckpoint(this._checkpoint(this.levelNo, this.levelStartScore, 1));
  }

  /** Kısa reklam: bölümün başından 1 canla */
  restartStage() {
    this.score = this.levelStartScore;
    this.lives = 1;
    this.loadLevel(this.levelNo);
  }

  /** Reklamsız: ulaşılan dünyanın ilk bölümünden, sıfırdan */
  restartWorld() {
    this.startRun(Math.floor((this.levelNo - 1) / STAGES_PER_WORLD) * STAGES_PER_WORLD + 1);
  }

  // ==================== bölüm sonu ====================
  winLevel() {
    this.state = 'clear';
    this.audio.setMoving(false);
    this.audio.stopMusic();
    this.audio.play('clear');
    this.save.levelDone(this.levelNo, this.score - this.levelStartScore);
    if (this.levelNo < LEVEL_COUNT) this.save.setCheckpoint(this._checkpoint(this.levelNo + 1, this.score, this.lives));
    this.ui.showClear(this);
  }

  doubleStageScore() {
    if (this.doubled) return;
    this.doubled = true;
    this.addScore(this.score - this.levelStartScore);
    this.save.levelDone(this.levelNo, this.score - this.levelStartScore);
    if (this.levelNo < LEVEL_COUNT) this.save.setCheckpoint(this._checkpoint(this.levelNo + 1, this.score, this.lives));
  }

  /** Bölüm sonu penceresinden sonra: alan aşağı kayar, Popeye baloncuk içinde başa taşınır */
  nextLevel() {
    if (this.levelNo >= LEVEL_COUNT) { this._victory(); return; }
    this.state = 'trans';
    this.transT = 0;
    this.transFrom = { x: this.player.x, y: this.player.y };
    this.render.prepareNext(this, this.levelNo + 1);
    this.audio.play('trans', 0.6);
  }

  _victory() {
    this.state = 'victory';
    this.save.levelDone(LEVEL_COUNT, this.score - this.levelStartScore);
    this.save.clearCheckpoint();
    this.ui.showVictory(this);
  }

  // ==================== efektler ====================
  burst(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = power * (0.35 + Math.random() * 0.65);
      this.particles.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s - 1, 0.45 + Math.random() * 0.4, color, 0.07 + Math.random() * 0.1, 12));
    }
  }

  /** Baloncuk patlaması: halka damlacıklar */
  splash(x, y, r, color, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      this.particles.push(new Particle(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0.35, color, 0.09, 4));
    }
  }

  sparkle(x, y, color) {
    for (let i = 0; i < 6; i++) this.particles.push(new Particle(x, y, (Math.random() - 0.5) * 4, -1.5 - Math.random() * 3, 0.5, color, 0.08, 6));
  }
}
