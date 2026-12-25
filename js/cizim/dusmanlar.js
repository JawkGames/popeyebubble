// Düşman çizimleri (özgün tasarımlar). Her çizici kare biriminde, merkez (0,0), ayaklar y = 0.5, sağa bakar.
// o: { t: canlandırma zamanı, angry: kızgın (kırmızılaşır), stun: sersem } — çağıran taraf boya göre ölçekler / aynalar.

import { INK, LW, TAU, circ, ell, rr, poly, blob, line, limb, shine, tone, vol, pBlob, pEll, star } from './lib.js';

const RAGE = '#ff5a3c';
/** Kızgınken ana renkler kırmızıya kayar */
const hue = (col, o) => (o.angry ? mix(col, RAGE, 0.55) : col);
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

function eyeAngry(c, x, y, r, o, look = 1) {
  ell(c, x, y, r, r * 1.1, '#ffffff', LW * 0.8);
  circ(c, x + look * r * 0.35, y + r * 0.1, r * 0.5, o.angry ? '#c01010' : INK, 0);
  circ(c, x + look * r * 0.2, y - r * 0.15, r * 0.16, '#ffffff', 0);
  line(c, x - r * 1.1, y - r * 1.25, x + r * 1.1, y - r * (o.angry ? 0.55 : 0.85), INK, r * 0.55);
}

function stunStars(c, o) {
  if (!o.stun) return;
  for (let i = 0; i < 3; i++) {
    const a = o.t * 6 + (i * TAU) / 3;
    star(c, Math.cos(a) * 0.32, -0.55 + Math.sin(a) * 0.08, 0.07, 0.03, 5, a, '#ffe14d', 0.015);
  }
}

// ---------- korsan kabadayı (thug) ----------
function thug(c, o) {
  const sw = Math.sin(o.t * 9), bob = Math.abs(Math.cos(o.t * 9)) * 0.02;
  const SKIN = '#e8b08a', SH = hue('#d8443a', o);
  // bacaklar
  for (const [s, far] of [[-1, true], [1, false]]) {
    const fx = 0.02 + s * sw * 0.1;
    limb(c, -0.02, 0.28, fx, 0.44, 0.11, far ? '#2c2f45' : '#3a3e5c');
    ell(c, fx + 0.04, 0.46, 0.09, 0.045, far ? '#3b2412' : '#55331a', LW);
  }
  c.translate(0, -bob);
  // gövde: çizgili tişört
  vol(c, pBlob([[-0.25, 0.0], [-0.12, -0.12], [0.14, -0.12], [0.26, 0.02], [0.24, 0.27], [-0.22, 0.3]]), '#f3efe4', { x: 0, y: 0.1, r: 0.22 });
  c.save();
  c.beginPath(); blobPathLocal(c, [[-0.25, 0.0], [-0.12, -0.12], [0.14, -0.12], [0.26, 0.02], [0.24, 0.27], [-0.22, 0.3]]); c.clip();
  for (let i = 0; i < 4; i++) rr(c, -0.3, -0.08 + i * 0.1, 0.6, 0.045, 0.01, SH, 0);
  c.restore();
  line(c, -0.22, 0.27, 0.23, 0.25, '#3b2712', 0.04);
  // kafa: kel, bandana, sakal gölgesi
  vol(c, pEll(0.04, -0.27, 0.2, 0.18), SKIN, { x: 0.04, y: -0.27, r: 0.18 });
  ell(c, 0.08, -0.17, 0.15, 0.08, 'rgba(60,40,40,0.28)', 0);
  vol(c, pBlob([[-0.16, -0.3], [-0.12, -0.43], [0.06, -0.47], [0.22, -0.38], [0.2, -0.32], [-0.05, -0.36]]), SH, { x: 0.02, y: -0.39, r: 0.1 });
  poly(c, [[-0.16, -0.33], [-0.27, -0.36], [-0.25, -0.26]], SH, LW * 0.8);
  eyeAngry(c, 0.12, -0.27, 0.045, o);
  ell(c, 0.22, -0.22, 0.05, 0.045, tone(SKIN, -0.1), LW * 0.8);
  line(c, 0.1, -0.15, 0.2, -0.16, INK, 0.022);
  // kollar + yumruk
  const p = Math.sin(o.t * 9 + 1) * 0.05;
  limb(c, 0.1, -0.06, 0.24 + p, 0.08, 0.1, SKIN);
  circ(c, 0.27 + p, 0.1, 0.075, SKIN, LW);
  stunStars(c, o);
}

// basit yol kopyası (kırpma için)
function blobPathLocal(c, pts) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(pts[i], pts[(i + 1) % n]); c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  c.closePath();
}

// ---------- martı (gull) ----------
function gull(c, o) {
  const f = Math.sin(o.t * 14);
  const W = hue('#f4f6f8', o), G = hue('#9aa7b3', o);
  // arka kanat
  poly(c, [[-0.05, -0.02], [-0.35, -0.2 - f * 0.22], [-0.45, -0.05 - f * 0.25], [-0.15, 0.08]], tone(G, -0.15), LW);
  vol(c, pEll(0, 0.02, 0.3, 0.18, -0.1), W, { x: 0, y: 0.02, r: 0.2 });
  poly(c, [[-0.28, 0.02], [-0.45, -0.05], [-0.42, 0.1]], G, LW);
  // kafa
  vol(c, pEll(0.24, -0.12, 0.15, 0.13), W, { x: 0.24, y: -0.12, r: 0.13 });
  poly(c, [[0.35, -0.13], [0.55, -0.08], [0.36, -0.04]], '#ffa62b', LW);
  line(c, 0.36, -0.085, 0.5, -0.08, '#c4600a', 0.015);
  eyeAngry(c, 0.27, -0.15, 0.035, o);
  // ön kanat
  poly(c, [[0.0, 0.0], [-0.12, -0.28 - f * 0.25], [-0.3, -0.3 - f * 0.3], [-0.2, 0.05]], G, LW);
  // ayaklar
  line(c, -0.02, 0.18, -0.05, 0.3, '#ff9a2b', 0.03);
  line(c, 0.06, 0.18, 0.05, 0.3, '#ff9a2b', 0.03);
  stunStars(c, o);
}

// ---------- yengeç (crab) ----------
function crab(c, o) {
  const s = Math.sin(o.t * 16), R = hue('#e2452c', o);
  for (let i = 0; i < 3; i++) {
    for (const d of [-1, 1]) {
      const bx = d * (0.15 + i * 0.07), k = Math.sin(o.t * 16 + i + d) * 0.04;
      line(c, bx, 0.2, bx + d * 0.13, 0.42 + k, INK, 0.05);
      line(c, bx, 0.2, bx + d * 0.13, 0.42 + k, tone(R, -0.15), 0.03);
    }
  }
  vol(c, pEll(0, 0.12, 0.33, 0.2), R, { x: 0, y: 0.12, r: 0.22 });
  for (let i = 0; i < 4; i++) circ(c, -0.15 + i * 0.1, 0.05, 0.02, tone(R, 0.3), 0);
  // göz sapları
  for (const d of [-0.08, 0.1]) {
    line(c, d, -0.04, d + 0.02, -0.2, INK, 0.04);
    eyeAngry(c, d + 0.02, -0.24, 0.05, o);
  }
  // kıskaçlar
  for (const d of [-1, 1]) {
    const open = (Math.max(0, s * d)) * 0.25;
    c.save(); c.translate(d * 0.36, -0.08); c.rotate(d * -0.3);
    vol(c, pBlob([[-0.1, 0.06], [-0.06, -0.12], [0.08, -0.12], [0.12, 0.04], [0.0, 0.1]]), R, { x: 0, y: -0.02, r: 0.1 });
    poly(c, [[-0.02, -0.12], [0.02 + d * open * 0.1, -0.22 - open], [0.08, -0.1]], tone(R, 0.1), LW);
    c.restore();
  }
  ell(c, 0, 0.18, 0.08, 0.03, INK, 0);
  stunStars(c, o);
}

// ---------- şişe fırlatan deniz cini (imp) ----------
function imp(c, o) {
  const sw = Math.sin(o.t * 10), G = hue('#6fbf4e', o);
  for (const s of [-1, 1]) limb(c, 0, 0.25, s * sw * 0.08 + 0.02, 0.46, 0.08, s < 0 ? tone(G, -0.25) : G);
  // paçavra şort
  poly(c, [[-0.17, 0.12], [0.17, 0.12], [0.2, 0.3], [0.05, 0.27], [0.0, 0.32], [-0.08, 0.27], [-0.2, 0.3]], '#7b5a3a', LW);
  vol(c, pBlob([[-0.18, 0.15], [-0.15, -0.08], [0.0, -0.13], [0.16, -0.06], [0.18, 0.15]]), G, { x: 0, y: 0.03, r: 0.16 });
  // kafa + sivri kulaklar
  poly(c, [[-0.12, -0.3], [-0.36, -0.42], [-0.15, -0.22]], tone(G, -0.1), LW);
  vol(c, pEll(0.03, -0.27, 0.19, 0.17), G, { x: 0.03, y: -0.27, r: 0.17 });
  poly(c, [[0.18, -0.33], [0.34, -0.48], [0.2, -0.25]], tone(G, -0.1), LW);
  eyeAngry(c, 0.1, -0.29, 0.05, o);
  c.beginPath(); c.moveTo(0.04, -0.16); c.lineTo(0.2, -0.18); c.lineWidth = 0.025; c.strokeStyle = INK; c.stroke();
  for (let i = 0; i < 3; i++) poly(c, [[0.07 + i * 0.045, -0.165], [0.09 + i * 0.045, -0.13], [0.11 + i * 0.045, -0.168]], '#ffffff', 0.008);
  // elinde şişe
  const raise = o.wind ? -0.15 : 0;
  limb(c, 0.08, -0.04, 0.22, -0.02 + raise, 0.07, G);
  c.save(); c.translate(0.26, -0.06 + raise); c.rotate(-0.4);
  rr(c, -0.04, -0.12, 0.08, 0.16, 0.025, '#3fae6b', LW);
  rr(c, -0.018, -0.18, 0.036, 0.07, 0.01, '#3fae6b', LW * 0.8);
  shine(c, -0.012, -0.05, 0.012, 0.05, 0.7);
  c.restore();
  stunStars(c, o);
}

// ---------- denizanası (jelly) ----------
function jelly(c, o) {
  const P = hue('#b46be0', o);
  c.globalAlpha = 0.92;
  for (let i = 0; i < 5; i++) {
    const x = -0.2 + i * 0.1;
    c.beginPath(); c.moveTo(x, 0.05);
    for (let k = 1; k <= 4; k++) c.lineTo(x + Math.sin(o.t * 5 + i + k) * 0.05, 0.05 + k * 0.1);
    c.lineWidth = 0.035; c.strokeStyle = tone(P, -0.25); c.stroke();
  }
  c.beginPath(); c.ellipse(0, 0.02, 0.32, 0.36, 0, Math.PI, TAU); c.closePath();
  c.fillStyle = P; c.fill(); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
  shine(c, -0.12, -0.18, 0.1, 0.06, 0.5, -0.5);
  for (let i = 0; i < 6; i++) ell(c, -0.25 + i * 0.1, 0.04, 0.05, 0.03, tone(P, 0.25), 0);
  c.globalAlpha = 1;
  eyeAngry(c, -0.08, -0.1, 0.055, o, 0.5);
  eyeAngry(c, 0.1, -0.1, 0.055, o, 0.5);
  c.beginPath(); c.arc(0.01, -0.0, 0.06, 0.2, Math.PI - 0.2, true); c.lineWidth = 0.02; c.strokeStyle = INK; c.stroke();
  stunStars(c, o);
}

// ---------- sıçrayan kurbağa cini (hopper) ----------
function hopper(c, o) {
  const T = hue('#4f9e8a', o), air = o.air ? 1 : 0;
  // arka bacak
  limb(c, -0.12, 0.2, -0.25 + air * -0.05, 0.42 - air * 0.05, 0.1, tone(T, -0.25));
  ell(c, -0.26, 0.46, 0.12, 0.04, tone(T, -0.3), LW);
  vol(c, pBlob([[-0.3, 0.25], [-0.28, -0.05], [-0.05, -0.2], [0.25, -0.12], [0.32, 0.12], [0.15, 0.3]]), T, { x: 0, y: 0.05, r: 0.24 });
  ell(c, 0.05, 0.18, 0.18, 0.1, '#e9e2b4', 0);
  for (let i = 0; i < 4; i++) circ(c, -0.18 + i * 0.09, -0.02 + (i % 2) * 0.05, 0.025, tone(T, -0.2), 0);
  // gözler başın üstünde
  for (const x of [0.02, 0.2]) { circ(c, x, -0.2, 0.08, T, LW); eyeAngry(c, x + 0.01, -0.21, 0.045, o); }
  c.beginPath(); c.moveTo(0.06, -0.02); c.quadraticCurveTo(0.2, 0.06, 0.31, -0.02); c.lineWidth = 0.022; c.strokeStyle = INK; c.stroke();
  // ön bacak
  limb(c, 0.12, 0.2, 0.18 + air * 0.08, 0.44, 0.08, T);
  ell(c, 0.22 + air * 0.08, 0.46, 0.1, 0.035, tone(T, -0.15), LW);
  stunStars(c, o);
}

// ---------- iri korsan (brute) ----------
function brute(c, o) {
  const sw = Math.sin(o.t * 7), bob = Math.abs(Math.cos(o.t * 7)) * 0.02;
  const COAT = hue('#5b3e8c', o), SKIN = '#e3a682', BEARD = '#c2552b';
  for (const [s, far] of [[-1, true], [1, false]]) {
    const fx = s * sw * 0.09;
    limb(c, 0, 0.3, fx, 0.45, 0.13, far ? '#2b2b2b' : '#3d3d3d');
    rr(c, fx - 0.05, 0.42, 0.16, 0.07, 0.03, '#1e1410', LW);
  }
  c.translate(0, -bob);
  vol(c, pBlob([[-0.3, 0.1], [-0.25, -0.15], [0.0, -0.22], [0.27, -0.14], [0.32, 0.12], [0.2, 0.33], [-0.24, 0.33]]), COAT, { x: 0, y: 0.06, r: 0.27 });
  line(c, 0.02, -0.18, 0.05, 0.3, tone(COAT, -0.3), 0.02);
  for (let i = 0; i < 3; i++) circ(c, 0.1, -0.06 + i * 0.11, 0.022, '#ffd34d', LW * 0.6);
  line(c, -0.26, 0.24, 0.29, 0.22, '#2a1a0c', 0.05);
  rr(c, 0.0, 0.195, 0.07, 0.055, 0.01, '#ffd34d', LW * 0.6);
  // kafa, göz bandı, kızıl sakal
  vol(c, pEll(0.05, -0.33, 0.17, 0.15), SKIN, { x: 0.05, y: -0.33, r: 0.15 });
  blob(c, [[-0.08, -0.3], [0.2, -0.3], [0.24, -0.18], [0.12, -0.08], [-0.02, -0.12], [-0.1, -0.2]], BEARD);
  line(c, -0.1, -0.42, 0.2, -0.36, INK, 0.02);
  ell(c, 0.07, -0.37, 0.05, 0.045, INK, 0);
  eyeAngry(c, 0.15, -0.37, 0.04, o);
  ell(c, 0.22, -0.3, 0.05, 0.04, tone(SKIN, -0.1), LW * 0.8);
  // üç köşe şapka
  vol(c, pBlob([[-0.2, -0.43], [-0.1, -0.56], [0.1, -0.58], [0.26, -0.47], [0.05, -0.44]]), '#24202c', { x: 0.03, y: -0.5, r: 0.12 });
  star(c, 0.06, -0.51, 0.035, 0.015, 5, 0, '#f2f2f2', 0);
  // kol + kanca
  const p = Math.sin(o.t * 7 + 1) * 0.04;
  limb(c, 0.15, -0.08, 0.32 + p, 0.06, 0.12, COAT);
  c.beginPath(); c.arc(0.4 + p, 0.04, 0.06, -1.2, 2.2); c.lineWidth = 0.035; c.strokeStyle = '#c7d0da'; c.stroke();
  stunStars(c, o);
}

// ---------- acele hayaleti ----------
export function drawGhost(c, o) {
  const t = o.t;
  c.globalAlpha = 0.85;
  const g = c.createRadialGradient(0, 0, 0.1, 0, 0, 0.75);
  g.addColorStop(0, 'rgba(150,255,190,0.45)'); g.addColorStop(1, 'rgba(150,255,190,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.75, 0, TAU); c.fill();
  c.beginPath();
  c.moveTo(-0.32, 0.05);
  c.quadraticCurveTo(-0.34, -0.45, 0, -0.45);
  c.quadraticCurveTo(0.34, -0.45, 0.32, 0.05);
  for (let i = 0; i <= 6; i++) c.lineTo(0.32 - i * (0.64 / 6), 0.35 + Math.sin(t * 8 + i) * 0.05 * (i % 2 ? 1 : -1));
  c.closePath();
  c.fillStyle = '#e9fff1'; c.fill(); c.lineWidth = LW; c.strokeStyle = '#2c5c45'; c.stroke();
  c.globalAlpha = 1;
  // kafatası yüzü + yırtık denizci kepi
  ell(c, -0.11, -0.15, 0.08, 0.09, '#173326', 0);
  ell(c, 0.11, -0.15, 0.08, 0.09, '#173326', 0);
  circ(c, -0.1, -0.14, 0.025, '#7dff9f', 0);
  circ(c, 0.12, -0.14, 0.025, '#7dff9f', 0);
  poly(c, [[0, -0.07], [-0.03, -0.01], [0.03, -0.01]], '#173326', 0);
  for (let i = 0; i < 4; i++) rr(c, -0.1 + i * 0.05, 0.03, 0.035, 0.06, 0.01, '#f8fff9', 0.01, '#2c5c45');
  c.beginPath(); c.ellipse(0, -0.43, 0.22, 0.07, 0, Math.PI, TAU); c.fillStyle = '#dce7e0'; c.fill();
  line(c, -0.22, -0.43, 0.22, -0.43, '#2c5c45', 0.02);
}

// ---------- son bölüm canavarı: fırtına cadısı ----------
export function drawBoss(c, o) {
  const t = o.t, flash = o.hit > 0;
  // fırtına bulutu
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + t * 0.6;
    circ(c, Math.cos(a) * 0.35, 0.38 + Math.sin(a) * 0.08, 0.2, flash ? '#ffffff' : '#4a4f63', 0);
  }
  ell(c, 0, 0.38, 0.45, 0.16, flash ? '#ffffff' : '#5b6178', 0);
  // pelerin
  vol(c, pBlob([[-0.35, 0.35], [-0.32, -0.05], [-0.15, -0.4], [0.12, -0.42], [0.3, -0.1], [0.36, 0.35]]), flash ? '#ffffff' : '#4b2a6b', { x: 0, y: 0, r: 0.35 });
  // yüz (başlığın içinde)
  vol(c, pEll(0.05, -0.15, 0.17, 0.16), flash ? '#ffffff' : '#9bd08a', { x: 0.05, y: -0.15, r: 0.15 });
  poly(c, [[0.15, -0.18], [0.38, -0.1], [0.16, -0.08]], '#86bf74', LW);
  for (const x of [0.0, 0.13]) { circ(c, x, -0.2, 0.035, '#fff36b', 0); circ(c, x, -0.2, 0.015, '#d11', 0); }
  c.beginPath(); c.arc(0.06, -0.06, 0.07, 0.3, Math.PI - 0.3); c.lineWidth = 0.025; c.strokeStyle = INK; c.stroke();
  // yosun saçlar
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.moveTo(-0.12 + i * 0.03, -0.28);
    c.quadraticCurveTo(-0.25 - i * 0.02, -0.05, -0.18 + Math.sin(t * 3 + i) * 0.04, 0.12);
    c.lineWidth = 0.03; c.strokeStyle = '#2f7a4a'; c.stroke();
  }
  // asa
  line(c, 0.32, -0.45, 0.38, 0.35, '#5a3a1a', 0.045);
  const glow = 0.5 + Math.sin(t * 6) * 0.3;
  circ(c, 0.31, -0.5, 0.09, `rgba(140,255,160,${glow})`, 0.02, '#1d4f2b');
  circ(c, 0.31, -0.5, 0.04, '#e9ffe9', 0);
}

export const ENEMY_DRAW = { thug, gull, crab, imp, jelly, hopper, brute };

export function drawEnemy(c, type, o) {
  const f = ENEMY_DRAW[type];
  if (f) f(c, o);
}
