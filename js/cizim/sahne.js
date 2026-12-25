// Kapak / menü sahnesi, oyun logosu ve uygulama ikonu. Yükleme ekranı aynı kapağı siyah-beyazdan renkliye boyar.

import { prep, text } from './lib.js';
import { drawScene } from './zemin.js';
import { drawPopeye, drawPopeyeHead } from './popeye.js';
import { drawEnemy } from './dusmanlar.js';
import { drawBubble, trapRim, drawFood } from './nesneler.js';

/** Logo: "POPEYE" sarı kalın harf, "BUBBLE" her harf bir baloncukta. Kare biriminde, genişlik ≈ 1, merkez (0,0) */
export function drawLogo(c, t = 0) {
  text(c, 'POPEYE', 0, -0.13, 0.27, '#ffd23a', { stroke: '#1c1512', lw: 0.07 });
  text(c, 'POPEYE', 0, -0.145, 0.27, '#ffe678', {});
  const L = 'BUBBLE';
  for (let i = 0; i < L.length; i++) {
    const x = -0.4 + i * 0.16, y = 0.12 + Math.sin(t * 2.2 + i * 0.9) * 0.015;
    c.save(); c.translate(x, y); c.scale(0.155, 0.155);
    drawBubble(c, '#3fb8ee', 'rgba(170,232,255,0.55)');
    c.restore();
    text(c, L[i], x, y + 0.005, 0.1, '#ffffff', { stroke: '#1a5c8a', lw: 0.03 });
  }
}

/** Kapak: liman sahnesi + baloncuk üfleyen Popeye + baloncuklara hapsolmuş düşmanlar + logo */
export function drawCover(c, W, H, t = 0, withLogo = true, sceneCanvas = null) {
  prep(c);
  if (sceneCanvas) c.drawImage(sceneCanvas, 0, 0, W, H);
  else drawScene(c, 'harbor', W, H, 5);
  c.fillStyle = 'rgba(10,30,60,0.18)'; c.fillRect(0, 0, W, H);
  const u = H; // ölçek
  // uçuşan baloncuklar
  const foes = ['thug', 'gull', 'crab', 'imp', 'jelly'];
  const spots = [[0.8, 0.6, 0.15], [0.92, 0.36, 0.11], [0.68, 0.84, 0.1], [0.94, 0.82, 0.12], [0.72, 0.3, 0.08]];
  spots.forEach(([fx, fy, s], i) => {
    const x = W * fx, y = u * fy + Math.sin(t * 1.5 + i) * u * 0.01, r = u * s;
    c.save(); c.translate(x, y); c.scale(r * 1.3, r * 1.3); drawEnemy(c, foes[i], { t: t + i, angry: false }); c.restore();
    c.save(); c.translate(x, y); c.scale(r * 2, r * 2); drawBubble(c, trapRim(0.8 - i * 0.1)); c.restore();
  });
  for (let i = 0; i < 10; i++) {
    const x = W * (0.3 + ((i * 0.137) % 0.4)), y = u * (0.92 - ((i * 0.21) % 0.5)), r = u * (0.012 + (i % 3) * 0.01);
    c.save(); c.translate(x, y); c.scale(r * 2, r * 2); drawBubble(c); c.restore();
  }
  // Popeye
  c.save(); c.translate(W * 0.22, u * 0.66); c.scale(u * 0.58, u * 0.58);
  drawPopeye(c, { view: 'side', time: t, blowT: (t * 0.8) % 1 * 0.4, strong: 0.3 });
  c.restore();
  c.save(); c.translate(W * 0.33, u * 0.86); c.scale(u * 0.08, u * 0.08); drawFood(c, 'chest'); c.restore();
  if (withLogo) {
    const ls = Math.min(W * 0.42, u * 0.62);
    c.save(); c.translate(W * 0.5, u * 0.05 + ls * 0.3); c.scale(ls, ls);
    drawLogo(c, t);
    c.restore();
  }
}

/** Uygulama ikonu: şeffaf zemin, baloncuk üfleyen Popeye başı (±0.5 kutu) */
export function drawIcon(c, transparent = true) {
  prep(c);
  if (!transparent) {
    const g = c.createRadialGradient(0, -0.1, 0.05, 0, 0, 0.7);
    g.addColorStop(0, '#7fd4ff'); g.addColorStop(1, '#1f6fb8');
    c.fillStyle = g; c.fillRect(-0.5, -0.5, 1, 1);
  }
  c.save(); c.translate(0.27, -0.27); c.scale(0.34, 0.34); drawBubble(c, '#3fb8ee', 'rgba(170,232,255,0.5)'); c.restore();
  c.save(); c.translate(0.4, -0.03); c.scale(0.15, 0.15); drawBubble(c, '#3fb8ee', 'rgba(170,232,255,0.5)'); c.restore();
  c.save(); c.translate(-0.04, -0.08); c.scale(0.78, 0.78); drawPopeyeHead(c); c.restore();
}

