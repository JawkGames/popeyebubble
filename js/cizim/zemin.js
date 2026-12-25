// Dünya görünümleri: arka plan sahneleri (tam ekran, bir kez çizilip saklanır) ve karolar (platform, yan duvar).
// Karo çizicileri kare biriminde: (0,0) sol üst, 1x1 kare.

import { INK, TAU, circ, ell, rr, poly, line, shine, tone, rgba, seeded, star } from './lib.js';

// ==================== karolar ====================
/** n: komşu var mı { l, r, u } (kenarları yuvarlatmak için) · col: dünya renkleri · rnd: 0..1 */
const TILE = {
  plank(c, col, n, rnd) {
    c.fillStyle = col.base; c.fillRect(0, 0, 1, 1);
    c.fillStyle = tone(col.base, 0.12); c.fillRect(0, 0, 1, 0.48);
    line(c, 0, 0.5, 1, 0.5, col.dark, 0.05);
    for (let i = 0; i < 2; i++) {
      const y = 0.2 + i * 0.5, x = 0.15 + rnd * 0.6;
      line(c, x - 0.12, y, x + 0.15, y + 0.02, tone(col.base, -0.18), 0.025);
    }
    if (rnd > 0.5) { line(c, 0.02, 0, 0.02, 1, col.dark, 0.04); circ(c, 0.12, 0.25, 0.035, '#5b5f66', 0); circ(c, 0.12, 0.75, 0.035, '#5b5f66', 0); }
    if (!n.u) { c.fillStyle = col.light; c.fillRect(0, 0, 1, 0.1); }
    edge(c, n, col);
  },
  crate(c, col, n, rnd) {
    c.fillStyle = col.base; c.fillRect(0, 0, 1, 1);
    c.strokeStyle = col.dark; c.lineWidth = 0.08; c.strokeRect(0.06, 0.06, 0.88, 0.88);
    line(c, 0.1, 0.1, 0.9, 0.9, tone(col.base, -0.22), 0.07);
    if (rnd > 0.5) line(c, 0.9, 0.1, 0.1, 0.9, tone(col.base, -0.22), 0.07);
    for (const [x, y] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]]) circ(c, x, y, 0.04, '#6b6f78', 0);
    if (!n.u) { c.fillStyle = col.light; c.fillRect(0, 0, 1, 0.08); }
    edge(c, n, col);
  },
  coral(c, col, n, rnd) {
    c.fillStyle = col.base; c.fillRect(0, 0, 1, 1);
    const r = seeded(Math.floor(rnd * 1e6));
    for (let i = 0; i < 4; i++) circ(c, r(), 0.2 + r() * 0.75, 0.05 + r() * 0.06, tone(col.base, -0.25), 0);
    for (let i = 0; i < 3; i++) circ(c, r(), 0.15 + r() * 0.8, 0.03, col.light, 0);
    if (!n.u) {
      c.fillStyle = col.light; c.fillRect(0, 0, 1, 0.1);
      for (let i = 0; i < 2; i++) ell(c, 0.25 + i * 0.5 + rnd * 0.1, 0.02, 0.1, 0.07, '#ff9ab5', 0);
    }
    edge(c, n, col);
  },
  stone(c, col, n, rnd) {
    c.fillStyle = col.base; c.fillRect(0, 0, 1, 1);
    line(c, 0, 0.5, 1, 0.5, col.dark, 0.05);
    const o = rnd > 0.5 ? 0.5 : 0;
    line(c, o, 0, o, 0.5, col.dark, 0.05);
    line(c, (o + 0.5) % 1 || 1, 0.5, (o + 0.5) % 1 || 1, 1, col.dark, 0.05);
    c.fillStyle = tone(col.base, 0.15); c.fillRect(0, 0.04, 1, 0.06);
    if (!n.u) {
      c.fillStyle = '#4c8f3a'; c.fillRect(0, 0, 1, 0.12);
      for (let i = 0; i < 3; i++) ell(c, 0.15 + i * 0.33 + rnd * 0.1, 0.14, 0.08, 0.05, '#3f7a30', 0);
    }
    edge(c, n, col);
  },
};

function edge(c, n, col) {
  c.strokeStyle = col.rim; c.lineWidth = 0.07;
  c.beginPath();
  if (!n.u) { c.moveTo(0, 0.035); c.lineTo(1, 0.035); }
  if (!n.d) { c.moveTo(0, 0.965); c.lineTo(1, 0.965); }
  if (!n.l) { c.moveTo(0.035, 0); c.lineTo(0.035, 1); }
  if (!n.r) { c.moveTo(0.965, 0); c.lineTo(0.965, 1); }
  c.stroke();
}

export function drawTile(c, style, col, n, rnd) { (TILE[style] || TILE.plank)(c, col, n, rnd); }

/** Yan duvar şeridi: w genişlik, h yükseklik (kare biriminde), left: sol duvar mı */
export function drawWall(c, world, w, h) {
  const col = world.col;
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, tone(col.wall, -0.35)); g.addColorStop(0.5, col.wall); g.addColorStop(1, tone(col.wall, -0.25));
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const r = seeded(w * 31 + h * 7);
  if (world.tile === 'plank' || world.tile === 'crate') {
    for (let y = 0; y < h; y += 1) {
      line(c, 0, y, w, y, rgba(INK, 0.35), 0.04);
      if (r() < 0.25) circ(c, w * 0.5, y + 0.5, 0.06, '#5b5f66', 0);
    }
    // halat sarılmış direk
    for (let y = 2; y < h; y += 6) {
      for (let k = 0; k < 4; k++) line(c, 0.1, y + k * 0.22, w - 0.1, y + k * 0.22 + 0.15, '#d9b26a', 0.12);
    }
  } else if (world.tile === 'coral') {
    for (let i = 0; i < h * 2; i++) circ(c, r() * w, r() * h, 0.08 + r() * 0.14, rgba('#bff7ff', 0.18), 0);
    for (let y = 1; y < h; y += 3) ell(c, w * (0.3 + r() * 0.4), y, 0.3, 0.18, rgba('#ff9ab5', 0.5), 0);
  } else {
    for (let y = 0; y < h; y += 1) {
      line(c, 0, y, w, y, rgba(INK, 0.4), 0.05);
      line(c, y % 2 ? w * 0.5 : w * 0.25, y, y % 2 ? w * 0.5 : w * 0.25, y + 1, rgba(INK, 0.35), 0.05);
    }
    for (let i = 0; i < h * 0.5; i++) ell(c, r() * w, r() * h, 0.12, 0.06, rgba('#5aa84a', 0.55), 0);
  }
  c.fillStyle = rgba('#ffffff', 0.08); c.fillRect(w * 0.12, 0, w * 0.1, h);
}

// ==================== arka plan sahneleri ====================
// W, H: piksel. Hepsi ekranı kaplar; alanın arkası çağıran tarafta koyulaştırılır.
const SCENE = {
  harbor(c, W, H, r) {
    sky(c, W, H, ['#4cb3ea', '#bfe9ff', '#ffe7b8']);
    sun(c, W * 0.78, H * 0.22, H * 0.09, '#fff6c8');
    clouds(c, W, H, r, 'rgba(255,255,255,0.85)');
    sea(c, W, H, H * 0.62, '#2f86c8', '#1b5a96', r);
    // deniz feneri
    const x = W * 0.12, b = H * 0.62;
    poly(c, [[x - H * 0.04, b], [x - H * 0.025, b - H * 0.3], [x + H * 0.025, b - H * 0.3], [x + H * 0.04, b]], '#f6f1e6', H * 0.004);
    for (let i = 0; i < 3; i++) rr(c, x - H * 0.036 + i * H * 0.004, b - H * (0.08 + i * 0.09), H * 0.072 - i * H * 0.008, H * 0.035, 0, '#e2453a', 0);
    rr(c, x - H * 0.03, b - H * 0.35, H * 0.06, H * 0.05, H * 0.006, '#fff3a6', H * 0.004);
    poly(c, [[x - H * 0.04, b - H * 0.35], [x, b - H * 0.39], [x + H * 0.04, b - H * 0.35]], '#2d2d38', 0);
    // uzak gemi
    ship(c, W * 0.55, H * 0.6, H * 0.12, '#6b4a2a');
    ship(c, W * 0.9, H * 0.61, H * 0.07, '#7a5636');
    // iskele direkleri
    for (let i = 0; i < 9; i++) rr(c, i * W * 0.12, H * 0.78, H * 0.03, H * 0.25, H * 0.006, '#5b3a1c', 0);
    c.fillStyle = '#8b5a2b'; c.fillRect(0, H * 0.78, W, H * 0.035);
  },
  ship(c, W, H, r) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4a2c14'); g.addColorStop(1, '#2a160a');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += H * 0.06) line(c, 0, y, W, y, 'rgba(0,0,0,0.35)', H * 0.004);
    for (let x = 0; x < W; x += H * 0.25) rr(c, x, 0, H * 0.04, H, 0, 'rgba(20,10,4,0.45)', 0);
    // lombozlar (deniz görünen yuvarlak pencereler)
    for (let i = 0; i < 6; i++) {
      const px = W * (0.08 + i * 0.17), py = H * 0.3;
      circ(c, px, py, H * 0.06, '#c79a3c', H * 0.006);
      const gg = c.createLinearGradient(0, py - H * 0.05, 0, py + H * 0.05);
      gg.addColorStop(0, '#9fdcff'); gg.addColorStop(0.55, '#5aa8e0'); gg.addColorStop(0.56, '#2f6fae'); gg.addColorStop(1, '#1d4f86');
      circ(c, px, py, H * 0.047, gg, 0);
    }
    // fenerler
    for (let i = 0; i < 4; i++) lantern(c, W * (0.16 + i * 0.23), H * 0.08, H * 0.05);
    // fıçılar ve halatlar
    for (let i = 0; i < 7; i++) barrel(c, W * (0.04 + i * 0.15 + r() * 0.03), H * 0.9, H * 0.09);
  },
  reef(c, W, H, r) {
    sky(c, W, H, ['#5fd3e8', '#1f7fb0', '#0b3b6e']);
    // ışık hüzmeleri
    c.save(); c.globalAlpha = 0.16;
    for (let i = 0; i < 6; i++) poly(c, [[W * (0.05 + i * 0.18), 0], [W * (0.12 + i * 0.18), 0], [W * (0.3 + i * 0.16), H], [W * (0.18 + i * 0.16), H]], '#ffffff', 0);
    c.restore();
    for (let i = 0; i < 40; i++) circ(c, r() * W, r() * H, H * (0.004 + r() * 0.01), 'rgba(220,250,255,0.35)', 0);
    // mercan siluetleri + yosun
    for (let i = 0; i < 14; i++) {
      const x = r() * W, h = H * (0.12 + r() * 0.2), col = ['#ff7a9c', '#ffb14a', '#b86be0', '#ff5a6a'][i % 4];
      for (let k = 0; k < 4; k++) ell(c, x + (r() - 0.5) * H * 0.08, H - h * (0.3 + k * 0.2), H * 0.03, h * 0.25, rgba(col, 0.75), 0, (r() - 0.5) * 0.8);
    }
    for (let i = 0; i < 18; i++) {
      const x = r() * W;
      c.beginPath(); c.moveTo(x, H);
      for (let k = 1; k <= 6; k++) c.lineTo(x + Math.sin(k + i) * H * 0.02, H - k * H * 0.04);
      c.lineWidth = H * 0.012; c.strokeStyle = 'rgba(70,170,90,0.8)'; c.stroke();
    }
    c.fillStyle = '#d9c38c'; c.fillRect(0, H * 0.95, W, H * 0.05);
  },
  isle(c, W, H, r) {
    sky(c, W, H, ['#151a33', '#2e3560', '#4f4a6e']);
    clouds(c, W, H, r, 'rgba(40,44,70,0.9)');
    for (let i = 0; i < 50; i++) circ(c, r() * W, r() * H * 0.45, H * 0.002, 'rgba(255,255,255,0.5)', 0);
    sea(c, W, H, H * 0.7, '#20304a', '#121c2e', r);
    // kayalık ada + cadı kulesi
    poly(c, [[W * 0.55, H * 0.72], [W * 0.62, H * 0.5], [W * 0.7, H * 0.46], [W * 0.78, H * 0.55], [W * 0.88, H * 0.72]], '#262433', 0);
    rr(c, W * 0.68, H * 0.22, H * 0.06, H * 0.26, 0, '#30293f', 0);
    poly(c, [[W * 0.68 - H * 0.02, H * 0.22], [W * 0.68 + H * 0.03, H * 0.1], [W * 0.68 + H * 0.08, H * 0.22]], '#3b2f52', 0);
    for (let i = 0; i < 3; i++) rr(c, W * 0.68 + H * 0.02, H * (0.27 + i * 0.06), H * 0.02, H * 0.025, 0, '#8dff9b', 0);
    // kırık direkli batık gemi
    ship(c, W * 0.18, H * 0.71, H * 0.1, '#2b2433', true);
  },
};

function sky(c, W, H, cols) {
  const g = c.createLinearGradient(0, 0, 0, H);
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function sun(c, x, y, r, col) {
  const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.2);
  g.addColorStop(0, col); g.addColorStop(0.35, 'rgba(255,240,180,0.6)'); g.addColorStop(1, 'rgba(255,240,180,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, TAU); c.fill();
}
function clouds(c, W, H, r, col) {
  for (let i = 0; i < 7; i++) {
    const x = r() * W, y = H * (0.08 + r() * 0.3), s = H * (0.04 + r() * 0.05);
    for (let k = 0; k < 5; k++) ell(c, x + (k - 2) * s * 0.9, y + Math.sin(k * 2) * s * 0.3, s, s * 0.7, col, 0);
  }
}
function sea(c, W, H, top, a, b, r) {
  const g = c.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(0, top, W, H - top);
  for (let i = 0; i < 60; i++) {
    const x = r() * W, y = top + r() * (H - top), w = H * (0.02 + r() * 0.04);
    line(c, x, y, x + w, y, 'rgba(255,255,255,0.25)', H * 0.003);
  }
}
function ship(c, x, y, s, col, wreck) {
  poly(c, [[x - s, y - s * 0.3], [x + s, y - s * 0.3], [x + s * 0.75, y], [x - s * 0.75, y]], col, 0);
  line(c, x, y - s * 0.3, x + (wreck ? s * 0.3 : 0), y - s * 1.4, tone(col, -0.2), s * 0.06);
  if (!wreck) {
    poly(c, [[x + s * 0.05, y - s * 1.3], [x + s * 0.7, y - s * 0.45], [x + s * 0.05, y - s * 0.45]], 'rgba(255,255,250,0.92)', 0);
    poly(c, [[x - s * 0.05, y - s * 1.1], [x - s * 0.6, y - s * 0.45], [x - s * 0.05, y - s * 0.45]], 'rgba(245,240,230,0.85)', 0);
  }
}
function lantern(c, x, y, s) {
  const g = c.createRadialGradient(x, y + s, s * 0.2, x, y + s, s * 4);
  g.addColorStop(0, 'rgba(255,210,120,0.55)'); g.addColorStop(1, 'rgba(255,210,120,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y + s, s * 4, 0, TAU); c.fill();
  line(c, x, 0, x, y, '#2a1a0c', s * 0.1);
  rr(c, x - s * 0.4, y, s * 0.8, s * 1.1, s * 0.15, '#ffd27a', s * 0.08);
}
function barrel(c, x, y, s) {
  ell(c, x, y, s * 0.6, s * 0.8, '#8a5226', s * 0.04);
  for (const k of [-0.45, 0.45]) line(c, x - s * 0.55, y + k * s, x + s * 0.55, y + k * s, '#4a4a52', s * 0.08);
}

export function drawScene(c, bg, W, H, seed = 1) {
  const r = seeded(seed * 977 + 3);
  (SCENE[bg] || SCENE.harbor)(c, W, H, r);
}

export { star };
