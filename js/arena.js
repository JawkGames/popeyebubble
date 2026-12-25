// Alan modeli: karo ızgarası, çarpışma sorguları, düşman giriş noktaları, sarmal (alttan düşen üstten gelir).
// Platformlar tek yönlüdür: alttan geçilir, üstüne basılır. Tavan (0. satır) yalnız yukarı gidişi keser.

import { COLS, ROWS, WALL_L, WALL_R, T_EMPTY, T_PLAT, T_CEIL, T_WALL } from './config.js';
import { LAYOUTS, GAPS } from './levels.js';

export class Arena {
  constructor(n) {
    const L = LAYOUTS[(n - 1) % LAYOUTS.length];
    this.layout = L;
    this.wind = { x: L.wind[0], y: L.wind[1] };
    this.grid = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    const g = this.grid;
    for (let r = 0; r < ROWS; r++) { g[r][0] = g[r][1] = g[r][COLS - 2] = g[r][COLS - 1] = T_WALL; }
    const gaps = new Set();
    for (const c of GAPS[L.gap] || []) { gaps.add(2 + c); gaps.add(29 - c); }
    this.gapCols = [...gaps].sort((a, b) => a - b);
    for (let c = WALL_L; c < WALL_R; c++) {
      if (!gaps.has(c)) { g[ROWS - 1][c] = T_PLAT; g[0][c] = T_CEIL; }
    }
    for (const [r, a, b] of L.p) {
      for (let c = a; c <= b; c++) { g[r][2 + c] = T_PLAT; g[r][29 - c] = T_PLAT; }
    }
    this.runs = this._runs();
  }

  tile(c, r) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return T_EMPTY;
    return this.grid[r][c];
  }

  /** x1..x2 aralığında r satırında üstüne basılabilir karo var mı */
  solidTop(x1, x2, r) {
    if (r <= 0 || r >= ROWS) return false;
    const c1 = Math.max(WALL_L, Math.floor(x1 + 0.08)), c2 = Math.min(WALL_R - 1, Math.floor(x2 - 0.08));
    for (let c = c1; c <= c2; c++) if (this.grid[r][c] === T_PLAT) return true;
    return false;
  }

  /** Tavanın altı kapalı mı (yukarı gidiş için) */
  ceilAt(x1, x2) {
    const c1 = Math.max(WALL_L, Math.floor(x1 + 0.08)), c2 = Math.min(WALL_R - 1, Math.floor(x2 - 0.08));
    for (let c = c1; c <= c2; c++) if (this.grid[0][c] === T_CEIL) return true;
    return false;
  }

  /**
   * Dikey hareket + iniş. e: { x, y, w, vy } (y = ayak). dy kadar ilerletir; platforma inerse true döner.
   * noLand: aşağı inerken platformları yok say (düşerek geçme).
   */
  moveY(e, dy, noLand = false) {
    const x1 = e.x - e.w / 2, x2 = e.x + e.w / 2;
    if (dy > 0) {
      const from = e.y, to = e.y + dy;
      if (!noLand) {
        for (let r = Math.ceil(from - 0.001); r <= Math.floor(to); r++) {
          if (r >= from - 0.001 && this.solidTop(x1, x2, r)) { e.y = r; return true; }
        }
      }
      e.y = to;
      return false;
    }
    e.y += dy;
    const top = e.y - e.h;
    if (top < 1 && top > -0.5 && this.ceilAt(x1, x2)) { e.y = 1 + e.h; e.vy = 0; }
    return false;
  }

  /** Ayak altı dolu mu */
  grounded(e) {
    const r = Math.round(e.y);
    return Math.abs(e.y - r) < 0.02 && this.solidTop(e.x - e.w / 2, e.x + e.w / 2, r);
  }

  /** x yönünde bir adım sonra ayak altı boşalıyor mu (kenar) */
  edgeAhead(e, dir, look = 0.15) {
    const r = Math.round(e.y);
    const x = dir > 0 ? e.x + e.w / 2 + look : e.x - e.w / 2 - look;
    return !this.solidTop(x - 0.05, x + 0.05, r);
  }

  /** Yan duvarlar */
  clampX(e) {
    const lo = WALL_L + e.w / 2, hi = WALL_R - e.w / 2;
    if (e.x < lo) { e.x = lo; return -1; }
    if (e.x > hi) { e.x = hi; return 1; }
    return 0;
  }

  /** Zemin boşluğundan aşağı düşeni tavandan geri getirir */
  wrap(e) {
    if (e.y - e.h > ROWS) { e.y -= ROWS; return true; }
    if (e.y < -1) { e.y += ROWS; return true; }
    return false;
  }

  /** Bir satırdaki kesintisiz platform parçaları: { r, a, b } (alan sütunu) */
  _runs() {
    const out = [];
    for (let r = 2; r < ROWS - 1; r++) {
      let a = -1;
      for (let c = WALL_L; c <= WALL_R; c++) {
        const on = c < WALL_R && this.grid[r][c] === T_PLAT;
        if (on && a < 0) a = c;
        if (!on && a >= 0) { out.push({ r, a, b: c - 1 }); a = -1; }
      }
    }
    return out;
  }

  /** n düşmanın giriş noktaları: üst satırlardan başlayıp aynalı çiftler halinde dağıtır */
  spawnPoints(n) {
    const runs = this.runs.filter((u) => u.b - u.a >= 1).sort((p, q) => p.r - q.r);
    const pts = [];
    const used = new Map();
    let i = 0;
    while (pts.length < n && runs.length) {
      const u = runs[i % runs.length];
      const k = used.get(u) || 0;
      used.set(u, k + 1);
      const len = u.b - u.a + 1;
      const frac = (k % 3 === 0 ? 0.5 : k % 3 === 1 ? 0.25 : 0.75);
      pts.push({ x: u.a + Math.max(0.8, Math.min(len - 0.8, len * frac)), y: u.r });
      i++;
    }
    if (!pts.length) for (let k = 0; k < n; k++) pts.push({ x: 6 + (k * 5) % 20, y: ROWS - 1 });
    return pts;
  }
}
