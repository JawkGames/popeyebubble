// Nesne çizimleri: baloncuklar, yiyecekler, güçler, mermiler. Kare biriminde, merkez (0,0), ±0.5 kutuya sığar.

import { INK, LW, TAU, circ, ell, rr, poly, blob, line, shine, tone, vol, pEll, pBlob, star, text } from './lib.js';

/** Baloncuk gövdesi (r = 0.5). rim: kenar rengi */
export function drawBubble(c, rim = '#59c8f0', fill = 'rgba(170,232,255,0.22)') {
  const g = c.createRadialGradient(-0.12, -0.14, 0.05, 0, 0, 0.5);
  g.addColorStop(0, 'rgba(255,255,255,0.35)');
  g.addColorStop(0.55, fill);
  g.addColorStop(0.92, rim + '66');
  g.addColorStop(1, rim + 'cc');
  c.beginPath(); c.arc(0, 0, 0.5, 0, TAU); c.fillStyle = g; c.fill();
  c.lineWidth = 0.035; c.strokeStyle = rim; c.stroke();
  shine(c, -0.18, -0.22, 0.13, 0.07, 0.85, -0.7);
  shine(c, 0.24, 0.2, 0.05, 0.03, 0.5, -0.7);
}

/** Düşmanlı baloncuk rengi kalan süreye göre: yeşil → sarı → kırmızı */
export function trapRim(frac) {
  if (frac > 0.5) return '#4fd86a';
  if (frac > 0.22) return '#ffc93c';
  return '#ff4f3c';
}

export function drawLetterBubble(c, ch) {
  drawBubble(c, '#ff7ad9', 'rgba(255,190,240,0.32)');
  text(c, ch, 0, 0.02, 0.5, '#ffffff', { stroke: '#b2287c', lw: 0.08 });
}

export function drawStormBubble(c, t) {
  drawBubble(c, '#f0c020', 'rgba(255,240,150,0.35)');
  c.save();
  c.rotate(Math.sin(t * 5) * 0.1);
  poly(c, [[0.05, -0.3], [-0.14, 0.04], [0.0, 0.04], [-0.06, 0.3], [0.16, -0.06], [0.02, -0.06]], '#fff36b', 0.03, '#b8860b');
  c.restore();
}

// ==================== yiyecekler ====================
const FOOD = {
  fish(c) {
    vol(c, pEll(-0.02, 0, 0.3, 0.17), '#5fa8e0', { x: 0, y: 0, r: 0.17 });
    poly(c, [[0.24, 0], [0.42, -0.16], [0.42, 0.16]], '#3c86c4', LW);
    circ(c, -0.18, -0.04, 0.04, '#fff', LW * 0.6); circ(c, -0.17, -0.04, 0.018, INK, 0);
    for (let i = 0; i < 3; i++) line(c, -0.02 + i * 0.07, -0.1, -0.02 + i * 0.07, 0.1, '#3c86c4', 0.015);
  },
  apple(c) {
    vol(c, pBlob([[0, -0.18], [0.22, -0.24], [0.3, 0.02], [0.18, 0.28], [0, 0.24], [-0.18, 0.28], [-0.3, 0.02], [-0.22, -0.24]]), '#e8352c', { x: 0, y: 0.02, r: 0.26 });
    line(c, 0, -0.18, 0.04, -0.34, '#5a3a1a', 0.035);
    blob(c, [[0.04, -0.27], [0.2, -0.38], [0.24, -0.28], [0.1, -0.24]], '#4cb34a');
  },
  orange(c) {
    vol(c, pEll(0, 0.03, 0.28, 0.27), '#ff9a1e', { x: 0, y: 0.03, r: 0.27 });
    for (let i = 0; i < 6; i++) circ(c, -0.12 + (i % 3) * 0.12, -0.05 + Math.floor(i / 3) * 0.14, 0.015, '#e07a0a', 0);
    blob(c, [[0, -0.24], [0.14, -0.33], [0.16, -0.24]], '#4cb34a');
  },
  cherry(c) {
    line(c, -0.12, 0.05, 0.05, -0.32, '#4a7a2a', 0.03);
    line(c, 0.14, 0.08, 0.05, -0.32, '#4a7a2a', 0.03);
    vol(c, pEll(-0.13, 0.15, 0.15, 0.15), '#d11a35', { x: -0.13, y: 0.15, r: 0.15 });
    vol(c, pEll(0.15, 0.18, 0.15, 0.15), '#e02440', { x: 0.15, y: 0.18, r: 0.15 });
  },
  burger(c) {
    vol(c, pBlob([[-0.32, -0.02], [-0.25, -0.24], [0, -0.3], [0.25, -0.24], [0.32, -0.02]]), '#e0a248', { x: 0, y: -0.14, r: 0.2 });
    for (let i = 0; i < 4; i++) ell(c, -0.15 + i * 0.1, -0.16 + (i % 2) * 0.04, 0.02, 0.012, '#fff6d8', 0);
    rr(c, -0.34, -0.03, 0.68, 0.07, 0.03, '#58b23c', LW * 0.8);
    rr(c, -0.32, 0.03, 0.64, 0.1, 0.04, '#7a3e20', LW);
    rr(c, -0.33, 0.12, 0.66, 0.05, 0.02, '#ffd23a', LW * 0.6);
    rr(c, -0.3, 0.16, 0.6, 0.1, 0.05, '#e0a248', LW);
  },
  melon(c) {
    c.beginPath(); c.arc(0, -0.08, 0.36, 0.05, Math.PI - 0.05); c.closePath();
    c.fillStyle = '#3e9a3a'; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(0, -0.08, 0.3, 0.05, Math.PI - 0.05); c.closePath(); c.fillStyle = '#ff5a6a'; c.fill();
    for (let i = 0; i < 5; i++) ell(c, -0.16 + i * 0.08, 0.04 + (i % 2) * 0.05, 0.015, 0.025, INK, 0);
  },
  pie(c) {
    vol(c, pBlob([[-0.36, 0.1], [-0.3, -0.12], [0, -0.2], [0.3, -0.12], [0.36, 0.1], [0, 0.24]]), '#d98c3c', { x: 0, y: 0, r: 0.3 });
    for (let i = 0; i < 4; i++) line(c, -0.24 + i * 0.16, -0.12, -0.18 + i * 0.16, 0.12, '#b46a24', 0.03);
    rr(c, -0.36, 0.08, 0.72, 0.1, 0.04, '#c07434', LW);
  },
  cake(c) {
    rr(c, -0.3, -0.05, 0.6, 0.32, 0.05, '#ffe4f0', LW);
    rr(c, -0.3, -0.05, 0.6, 0.08, 0.04, '#ff7ab8', LW * 0.6);
    rr(c, -0.2, -0.22, 0.4, 0.18, 0.04, '#fff4e0', LW);
    line(c, 0, -0.22, 0, -0.34, '#ff5a5a', 0.04);
    ell(c, 0, -0.38, 0.025, 0.04, '#ffd23a', 0);
    circ(c, -0.15, 0.12, 0.03, '#e02440', 0); circ(c, 0.15, 0.12, 0.03, '#e02440', 0);
  },
  pearl(c) {
    vol(c, pBlob([[-0.36, 0.18], [-0.3, -0.05], [0, -0.12], [0.3, -0.05], [0.36, 0.18], [0, 0.26]]), '#c9a6e8', { x: 0, y: 0.08, r: 0.28 });
    vol(c, pEll(0, 0.0, 0.14, 0.14), '#fbf7ff', { x: 0, y: 0, r: 0.14 });
    shine(c, -0.04, -0.05, 0.05, 0.03, 0.9);
  },
  chest(c) {
    rr(c, -0.34, -0.06, 0.68, 0.32, 0.04, '#8a5226', LW);
    c.beginPath(); c.moveTo(-0.34, -0.04); c.quadraticCurveTo(0, -0.34, 0.34, -0.04); c.closePath();
    c.fillStyle = '#a5652f'; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    for (const x of [-0.2, 0.2]) line(c, x, -0.2, x, 0.26, '#ffd34d', 0.035);
    rr(c, -0.06, -0.06, 0.12, 0.12, 0.02, '#ffd34d', LW * 0.8);
    star(c, 0.24, -0.28, 0.07, 0.03, 4, 0.3, '#fff9c0', 0);
  },
};

// ==================== güçler ====================
const POWER = {
  spinach(c) {
    // ıspanak konservesi
    rr(c, -0.22, -0.3, 0.44, 0.6, 0.05, '#c9ced6', LW);
    rr(c, -0.22, -0.18, 0.44, 0.36, 0.02, '#2f9a3a', LW * 0.7);
    for (let i = 0; i < 3; i++) blob(c, [[-0.12 + i * 0.12, 0.1], [-0.16 + i * 0.12, -0.04], [-0.1 + i * 0.12, -0.12], [-0.05 + i * 0.12, -0.03]], '#7de05a', 0.012);
    line(c, -0.22, -0.26, 0.22, -0.26, '#8a929c', 0.02);
    line(c, -0.22, 0.26, 0.22, 0.26, '#8a929c', 0.02);
    shine(c, -0.13, -0.05, 0.03, 0.14, 0.5);
  },
  shoes(c) {
    blob(c, [[-0.3, 0.1], [-0.28, -0.15], [-0.05, -0.12], [0.05, 0.0], [0.32, 0.05], [0.34, 0.18], [-0.3, 0.2]], '#e23a3a');
    line(c, -0.3, 0.17, 0.33, 0.17, '#ffffff', 0.05);
    for (let i = 0; i < 3; i++) line(c, -0.18 + i * 0.07, -0.08, -0.12 + i * 0.07, 0.0, '#ffffff', 0.02);
    for (let i = 0; i < 3; i++) line(c, -0.46, -0.1 + i * 0.1, -0.36, -0.1 + i * 0.1, '#ffd34d', 0.025);
  },
  rapid(c) {
    // sarı şeker
    poly(c, [[-0.3, 0], [-0.42, -0.12], [-0.42, 0.12]], '#ffcf2e', LW);
    poly(c, [[0.3, 0], [0.42, -0.12], [0.42, 0.12]], '#ffcf2e', LW);
    vol(c, pEll(0, 0, 0.27, 0.2), '#ffd84a', { x: 0, y: 0, r: 0.2 });
    for (let i = 0; i < 3; i++) line(c, -0.15 + i * 0.13, -0.17, -0.05 + i * 0.13, 0.17, '#ff8a1e', 0.03);
  },
  range(c) {
    poly(c, [[-0.3, 0], [-0.42, -0.12], [-0.42, 0.12]], '#5aa8ff', LW);
    poly(c, [[0.3, 0], [0.42, -0.12], [0.42, 0.12]], '#5aa8ff', LW);
    vol(c, pEll(0, 0, 0.27, 0.2), '#7cc0ff', { x: 0, y: 0, r: 0.2 });
    for (let i = 0; i < 3; i++) line(c, -0.15 + i * 0.13, -0.17, -0.05 + i * 0.13, 0.17, '#2a6fd6', 0.03);
  },
  clock(c) {
    circ(c, 0, 0.03, 0.32, '#ffd34d', LW);
    circ(c, 0, 0.03, 0.25, '#fffaf0', LW * 0.6);
    line(c, 0, 0.03, 0, -0.15, INK, 0.035);
    line(c, 0, 0.03, 0.12, 0.08, INK, 0.035);
    rr(c, -0.06, -0.4, 0.12, 0.08, 0.02, '#ffd34d', LW * 0.7);
  },
  anchor(c) {
    c.lineWidth = 0.09; c.strokeStyle = INK;
    c.beginPath(); c.moveTo(0, -0.3); c.lineTo(0, 0.3); c.moveTo(-0.16, -0.16); c.lineTo(0.16, -0.16); c.stroke();
    c.beginPath(); c.arc(0, 0.02, 0.3, 0.15, Math.PI - 0.15); c.stroke();
    c.lineWidth = 0.055; c.strokeStyle = '#9fb3c8';
    c.beginPath(); c.moveTo(0, -0.3); c.lineTo(0, 0.3); c.moveTo(-0.16, -0.16); c.lineTo(0.16, -0.16); c.stroke();
    c.beginPath(); c.arc(0, 0.02, 0.3, 0.15, Math.PI - 0.15); c.stroke();
    circ(c, 0, -0.38, 0.07, '#9fb3c8', LW);
  },
  life(c) {
    c.beginPath();
    c.moveTo(0, 0.32);
    c.bezierCurveTo(-0.45, 0.02, -0.3, -0.4, 0, -0.16);
    c.bezierCurveTo(0.3, -0.4, 0.45, 0.02, 0, 0.32);
    c.fillStyle = '#ff3d5a'; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
    shine(c, -0.13, -0.12, 0.07, 0.04, 0.7, -0.6);
  },
};

export function drawFood(c, id) { (FOOD[id] || FOOD.fish)(c); }
export function drawPower(c, id) { (POWER[id] || POWER.life)(c); }

/** Güç ikonu (arayüz): parlak yuvarlak zemin üstünde */
export function drawPowerIcon(c, id) {
  const g = c.createRadialGradient(-0.1, -0.12, 0.05, 0, 0, 0.5);
  g.addColorStop(0, '#fffbe6'); g.addColorStop(1, '#ffcf55');
  c.beginPath(); c.arc(0, 0, 0.47, 0, TAU); c.fillStyle = g; c.fill(); c.lineWidth = 0.04; c.strokeStyle = INK; c.stroke();
  c.save(); c.scale(0.82, 0.82); drawPower(c, id); c.restore();
}

// ==================== mermiler ====================
export function drawProjectile(c, type, t) {
  if (type === 'fire') {
    const g = c.createRadialGradient(0, 0, 0.02, 0, 0, 0.5);
    g.addColorStop(0, '#fffbe0'); g.addColorStop(0.4, '#9dff8a'); g.addColorStop(1, 'rgba(60,200,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.5, 0, TAU); c.fill();
    return;
  }
  c.save();
  c.rotate(t * 12);
  rr(c, -0.12, -0.32, 0.24, 0.5, 0.08, '#3fae6b', LW);
  rr(c, -0.06, -0.48, 0.12, 0.18, 0.03, '#3fae6b', LW);
  shine(c, -0.04, -0.1, 0.03, 0.14, 0.7);
  c.restore();
}

export { FOOD, POWER };
