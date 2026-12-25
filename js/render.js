// Çizim: alan ekrana sığacak kare boyunu seçer (yanlarda kalan yer dokunmatik tuşlara kalır), sahne ve karoları
// bir kez ara tuvale çizer, her karede yalnız hareketli varlıkları çizer. Bölüm geçişinde eski/yeni alan kayar.

import { COLS, ROWS, WALL_L, WALL_R, T_PLAT, T_CEIL, PLAYER, LETTERS, WORLDS, levelSpec } from './config.js';
import { Arena } from './arena.js';
import { prep, text, circ, seeded, TAU } from './cizim/lib.js';
import { drawScene, drawTile, drawWall } from './cizim/zemin.js';
import { drawPopeye } from './cizim/popeye.js';
import { drawEnemy, drawGhost, drawBoss } from './cizim/dusmanlar.js';
import { drawBubble, trapRim, drawLetterBubble, drawStormBubble, drawFood, drawPower, drawProjectile } from './cizim/nesneler.js';
import { drawCover } from './cizim/sahne.js';

const POPEYE_S = (PLAYER.h / 0.84) * 1.08; // Popeye çiziminin kare boyuna ölçeği
const TRANS_TIME = 1.25;

export class Render {
  constructor(canvas) {
    this.cv = canvas;
    this.c = canvas.getContext('2d');
    this.scenes = new Map();   // dünya -> sahne tuvali (ekran boyunda)
    this.bubbleCache = new Map();
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(2, Math.round(window.innerWidth * this.dpr));
    this.H = Math.max(2, Math.round(window.innerHeight * this.dpr));
    this.cv.width = this.W;
    this.cv.height = this.H;
    this.T = Math.min(this.H / ROWS, this.W / COLS);
    this.ox = (this.W - COLS * this.T) / 2;
    this.oy = (this.H - ROWS * this.T) / 2;
    this.scenes.clear();
    this.bubbleCache.clear();
    this.menuScene = null;
    if (this.game && this.game.arena) this.buildStage(this.game);
  }

  // ==================== ara tuvaller ====================
  _canvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
    return cv;
  }

  _scene(world) {
    if (!this.scenes.has(world.id)) {
      const cv = this._canvas(this.W, this.H), c = cv.getContext('2d');
      prep(c);
      drawScene(c, world.bg, this.W, this.H, WORLDS.indexOf(world) + 1);
      // alanın arkası koyulaşır ki karakterler öne çıksın
      c.fillStyle = 'rgba(8,12,24,0.55)';
      c.fillRect(this.ox + WALL_L * this.T, this.oy + this.T, (WALL_R - WALL_L) * this.T, (ROWS - 1) * this.T);
      this.scenes.set(world.id, cv);
    }
    return this.scenes.get(world.id);
  }

  /** Alanın karolarını (yan duvarlar dahil) ara tuvale çizer */
  _tiles(arena, world) {
    const T = this.T, cv = this._canvas(COLS * T, ROWS * T), c = cv.getContext('2d');
    prep(c);
    c.scale(T, T);
    const g = arena.grid, rnd = seeded(arena.layout.p.length * 97 + world.id.length);
    for (const x0 of [0, WALL_R]) { c.save(); c.translate(x0, 0); drawWall(c, world, 2, ROWS); c.restore(); }
    for (let r = 0; r < ROWS; r++) {
      for (let col = WALL_L; col < WALL_R; col++) {
        const t = g[r][col];
        if (t !== T_PLAT && t !== T_CEIL) continue;
        const solid = (cc, rr) => rr >= 0 && rr < ROWS && (g[rr][cc] === T_PLAT || g[rr][cc] === T_CEIL);
        const n = { l: solid(col - 1, r), r: solid(col + 1, r), u: r === 0 || solid(col, r - 1), d: r === ROWS - 1 || solid(col, r + 1) };
        c.save(); c.translate(col, r);
        drawTile(c, world.tile, world.col, n, rnd());
        c.restore();
      }
    }
    return cv;
  }

  buildStage(game) {
    this.game = game;
    this.world = game.spec.world;
    this.tiles = this._tiles(game.arena, this.world);
    this.nextTiles = null;
  }

  prepareNext(game, n) {
    const spec = levelSpec(n);
    this.nextWorld = spec.world;
    this.nextTiles = this._tiles(new Arena(n), spec.world);
  }

  // ==================== menü ====================
  drawMenu(t) {
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.menuScene) {
      this.menuScene = this._canvas(this.W, this.H);
      const mc = this.menuScene.getContext('2d');
      prep(mc);
      drawScene(mc, 'harbor', this.W, this.H, 5);
    }
    drawCover(c, this.W, this.H, t, true, this.menuScene);
  }

  // ==================== oyun ====================
  draw(g) {
    const c = this.c, T = this.T;
    c.setTransform(1, 0, 0, 1, 0, 0);
    let shx = 0, shy = 0;
    if (g.shake > 0) { shx = (Math.random() - 0.5) * g.shake * T * 0.5; shy = (Math.random() - 0.5) * g.shake * T * 0.5; }
    const trans = g.state === 'trans';
    const k = trans ? ease(Math.min(1, g.transT / TRANS_TIME)) : 0;
    // arka plan (dünya değişiyorsa çapraz geçiş)
    c.drawImage(this._scene(this.world), 0, 0);
    if (trans && this.nextWorld && this.nextWorld !== this.world) {
      c.globalAlpha = k; c.drawImage(this._scene(this.nextWorld), 0, 0); c.globalAlpha = 1;
    }
    if (this.world.id === 'isle' || (trans && this.nextWorld && this.nextWorld.id === 'isle')) this._lightning(g);
    // karolar
    const ax = this.ox + shx, ay = this.oy + shy;
    if (trans) {
      c.drawImage(this.tiles, ax, ay - k * ROWS * T);
      if (this.nextTiles) c.drawImage(this.nextTiles, ax, ay + (1 - k) * ROWS * T);
    } else c.drawImage(this.tiles, ax, ay);

    c.save();
    c.translate(ax, ay);
    c.scale(T, T);
    prep(c);
    if (!trans) {
      this._items(c, g);
      this._bodies(c, g);
      this._enemies(c, g);
      if (g.boss) this._boss(c, g);
      this._bubbles(c, g);
      this._projectiles(c, g);
      this._player(c, g);
      if (g.ghost) { c.save(); c.translate(g.ghost.x, g.ghost.y); c.scale(1.9, 1.9); drawGhost(c, { t: g.ghost.anim }); c.restore(); }
      this._bolts(c, g);
    } else this._transPlayer(c, g, k);
    this._particles(c, g);
    this._popups(c, g);
    c.restore();
    if (g.freezeT > 0 && !trans) {
      c.fillStyle = `rgba(150,220,255,${0.12 + Math.sin(g.stageT * 10) * 0.03})`;
      c.fillRect(this.ox + WALL_L * T, this.oy + T, (WALL_R - WALL_L) * T, (ROWS - 2) * T);
    }
  }

  _lightning(g) {
    const t = g.player.time;
    const f = Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 7.3) - 0.93) * 8;
    if (f > 0) { this.c.fillStyle = `rgba(220,230,255,${Math.min(0.35, f)})`; this.c.fillRect(0, 0, this.W, this.H); }
  }

  _player(c, g) {
    const p = g.player;
    if (!p.dead && p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0) return;
    const S = POPEYE_S;
    c.save();
    c.translate(p.x, p.y - 0.44 * S * 0.96);
    if (p.superT > 0) {
      const a = 0.35 + Math.sin(p.time * 14) * 0.15;
      const gr = c.createRadialGradient(0, 0, 0.2, 0, 0, 1.6);
      gr.addColorStop(0, `rgba(120,255,120,${a})`); gr.addColorStop(1, 'rgba(120,255,120,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill();
    }
    if (p.dead && p.deadT > 0.45) c.rotate((p.deadT - 0.45) * 9);
    c.scale(p.face * S, S);
    drawPopeye(c, {
      view: 'side', walk: p.walkT, moving: Math.abs(p.vx) > 0.5, air: p.onGround ? 0 : Math.sign(p.vy) || -1,
      blowT: p.blowT, punchT: p.punchT, strong: p.superT > 0 ? 1 : 0, time: p.time, dead: p.dead,
    });
    c.restore();
  }

  _transPlayer(c, g, k) {
    const f = g.transFrom || { x: PLAYER.start[0], y: PLAYER.start[1] };
    const x = f.x + (PLAYER.start[0] - f.x) * k, y = f.y + (PLAYER.start[1] - f.y) * k - 1;
    c.save(); c.translate(x, y - 0.1); c.scale(POPEYE_S * 0.8, POPEYE_S * 0.8);
    drawPopeye(c, { view: 'side', time: g.player.time, air: -1 });
    c.restore();
    this._bubbleAt(c, x, y - 0.25, 1.75, '#59c8f0');
  }

  _enemyDraw(c, e, x, y, scale, extra) {
    c.save();
    c.translate(x, y);
    c.scale((e.dir < 0 ? -1 : 1) * scale, scale);
    drawEnemy(c, e.type, extra);
    c.restore();
  }

  _enemies(c, g) {
    const frozen = g.freezeT > 0;
    for (const e of g.enemies) {
      const s = e.h * 1.14;
      let x = e.x;
      if (frozen) x += Math.sin(g.stageT * 40) * 0.04;
      if (e.entering) c.globalAlpha = 0.7;
      this._enemyDraw(c, e, x, e.y - s * 0.5, s, { t: frozen ? 0 : e.anim, angry: e.angry, stun: e.stunT > 0, wind: e.windT > 0, air: !e.onGround });
      c.globalAlpha = 1;
    }
  }

  _boss(c, g) {
    const B = g.boss;
    if (!B.trapped) {
      c.save(); c.translate(B.x, B.y); c.scale(B.dir < 0 ? -B.r * 2.1 : B.r * 2.1, B.r * 2.1);
      drawBoss(c, { t: B.t, hit: B.hitT });
      c.restore();
    }
    // can çubuğu
    const w = 14, x = 16 - w / 2, y = 1.35;
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x - 0.1, y - 0.1, w + 0.2, 0.6);
    c.fillStyle = '#8dff9b'; c.fillRect(x, y, (w * B.hp) / B.maxHp, 0.4);
  }

  /** Baloncuk gövdesi önbellekten (her renk ve boy için bir kez çizilir) */
  _bubbleAt(c, x, y, d, rim) {
    const px = Math.max(4, Math.round(d * this.T));
    const key = `${rim}|${px}`;
    let cv = this.bubbleCache.get(key);
    if (!cv) {
      cv = this._canvas(px + 2, px + 2);
      const bc = cv.getContext('2d');
      bc.translate(cv.width / 2, cv.height / 2); bc.scale(px, px);
      drawBubble(bc, rim);
      this.bubbleCache.set(key, cv);
    }
    c.drawImage(cv, x - d / 2 - 1 / this.T, y - d / 2 - 1 / this.T, cv.width / this.T, cv.height / this.T);
  }

  _bubbles(c, g) {
    for (const b of g.bubbles) {
      const left = b.left;
      if (!b.trapped && left < 2.2 && Math.floor(left * 8) % 2 === 0) continue;
      const wob = 1 + Math.sin(b.wob * 2) * 0.04;
      const d = b.r * 2 * wob;
      if (b.trapped) {
        if (b.trapped.type === 'boss') {
          c.save(); c.translate(b.x, b.y); c.scale(b.r * 1.7, b.r * 1.7); drawBoss(c, { t: b.t, hit: 0 }); c.restore();
          this._bubbleAt(c, b.x, b.y, d, '#ffd23a');
          continue;
        }
        const s = b.r * 1.35;
        c.save(); c.translate(b.x, b.y + 0.05); c.rotate(Math.sin(b.wob) * 0.15); c.scale(s, s);
        drawEnemy(c, b.trapped.type, { t: b.t * 0.3, angry: left < 2.5 });
        c.restore();
        this._bubbleAt(c, b.x, b.y, d, trapRim(left / b.life));
      } else if (b.kind === 'letter') {
        c.save(); c.translate(b.x, b.y); c.scale(d, d); drawLetterBubble(c, LETTERS[b.letter]); c.restore();
      } else if (b.kind === 'storm') {
        c.save(); c.translate(b.x, b.y); c.scale(d, d); drawStormBubble(c, b.t); c.restore();
      } else this._bubbleAt(c, b.x, b.y, d, '#59c8f0');
    }
  }

  _bodies(c, g) {
    for (const b of g.bodies) {
      c.save(); c.translate(b.x, b.y - 0.6); c.rotate(b.spin); c.scale(1.5, 1.5);
      drawEnemy(c, b.type, { t: 0, angry: false, stun: true });
      c.restore();
    }
  }

  _items(c, g) {
    for (const it of g.items) {
      if (it.blinking && Math.floor(it.t * 8) % 2 === 0) continue;
      const pop = Math.min(1, it.t * 5);
      c.save(); c.translate(it.x, it.y - 0.58 - (it.kind === 'power' ? Math.abs(Math.sin(it.t * 4)) * 0.15 : 0)); c.scale(1.15 * pop, 1.15 * pop);
      if (it.kind === 'power') {
        const gr = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.75);
        gr.addColorStop(0, 'rgba(255,250,170,0.75)'); gr.addColorStop(1, 'rgba(255,250,170,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 0.75, 0, TAU); c.fill();
        drawPower(c, it.id);
      } else drawFood(c, it.id);
      c.restore();
    }
  }

  _projectiles(c, g) {
    for (const q of g.projectiles) {
      c.save(); c.translate(q.x, q.y); c.scale(q.r * 2.4, q.r * 2.4); drawProjectile(c, q.type, q.t); c.restore();
    }
  }

  _bolts(c, g) {
    for (const b of g.bolts) {
      for (let pass = 0; pass < 2; pass++) {
        c.beginPath();
        const len = 3;
        for (let i = 0; i <= 8; i++) {
          const x = b.x - b.dir * len * (i / 8), y = b.y + (i % 2 ? 0.45 : -0.45) * (1 - i / 10) + (Math.random() - 0.5) * 0.2;
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.lineWidth = pass ? 0.12 : 0.4;
        c.strokeStyle = pass ? '#ffffff' : 'rgba(255,236,90,0.75)';
        c.stroke();
      }
      circ(c, b.x, b.y, 0.45, 'rgba(255,250,200,0.9)', 0);
    }
  }

  _particles(c, g) {
    for (const p of g.particles) {
      c.globalAlpha = Math.max(0, 1 - p.t / p.life);
      circ(c, p.x, p.y, p.size, p.color, 0);
    }
    c.globalAlpha = 1;
  }

  _popups(c, g) {
    for (const p of g.popups) {
      c.globalAlpha = Math.max(0, 1 - Math.max(0, p.t - 0.6) / 0.5);
      text(c, p.text, p.x, p.y, 0.62, p.color, { stroke: '#1c1512', lw: 0.12 });
    }
    c.globalAlpha = 1;
  }
}

function ease(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

