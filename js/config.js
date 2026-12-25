// Popeye Bubble — tüm sabitler ve tablolar tek merkezde.
// Yeni düşman = ENEMY_SPECS kaydı (+ cizim/dusmanlar.js çizici), yeni güç = POWERUPS / BOOST_SPECS kaydı,
// yeni dünya = WORLDS kaydı, yeni bölüm = levels.js LAYOUTS satırı. Oyun mantığı yalnız bu tabloları okur.

import { deviceLanguage } from './lang/index.js';

// Oyun sürümü (her değişiklikte artırılır; Android sürüm adı da buradan okunur)
export const META = { surum: '1.0.0', ad: 'Popeye Bubble' };

// ==================== REKLAM (AdMob) ====================
export const AD_CONFIG = {
  appId: 'ca-app-pub-7983529419004158~9188791855',
  interstitialId: 'ca-app-pub-7983529419004158/3389991064',          // geçiş
  rewardedInterstitialId: 'ca-app-pub-7983529419004158/9763827728',  // ödüllü geçiş (kısa)
  rewardedId: 'ca-app-pub-7983529419004158/2623383505',              // düz ödüllü (uzun)
  isTestMode: false,
  interstitialCooldown: 75, // iki geçiş reklamı arası en az (sn)
  afterRewardQuiet: 45,     // ödüllü reklamdan sonra geçiş reklamı çıkmayan süre (sn)
};

// ==================== ALAN ====================
// Alan 32 x 26 kare: 0-1 ve 30-31. sütun yan duvar, 0. satır tavan, 25. satır zemin.
// Konumlar kare biriminde; varlıklar için x = orta, y = ayak (alt kenar).
export const COLS = 32;
export const ROWS = 26;
export const WALL_L = 2;          // oynanan alanın sol sınırı
export const WALL_R = COLS - 2;   // oynanan alanın sağ sınırı
export const FIXED_DT = 1 / 60;
export const T_EMPTY = 0, T_PLAT = 1, T_CEIL = 2, T_WALL = 3; // karo türleri

export const PLAYER = {
  lives: 3, maxLives: 7,
  w: 1.4, h: 1.9,
  walk: 6.0,            // kare/sn
  accel: 60,            // yatay hızlanma
  jumpV: 19.6,          // zıplama hızı (≈4.6 kare yükselir)
  gravity: 42,
  maxFall: 11,
  fireGap: 0.3,         // iki baloncuk arası en az süre (sn)
  invuln: 2.6,          // doğunca dokunulmazlık (sn)
  dieTime: 1.9,         // ölüm canlandırması (sn)
  start: [4.5, 25],     // başlangıç noktası (sol alt)
  coyote: 0.09,         // kenardan düştükten sonra hâlâ zıplanabilen süre
  jumpBuffer: 0.12,     // yere değmeden az önce basılan zıplama hatırlanır
  bounceV: 17.5,        // baloncuğun üstünden sekme hızı
};

export const BUBBLE = {
  r: 0.95,              // yarıçap (kare)
  speed: 25,            // atış hızı (doğrusal yavaşlar)
  range: 5.4,           // atış menzili (kare)
  rise: 1.55,           // yükselme hızı
  drift: 1.25,          // hava akımına doğru en çok yatay hız
  life: 11,             // boş baloncuğun ömrü (sn)
  blink: 2.2,           // sönmeden önce yanıp sönme süresi
  push: 3.2,            // baloncuklar arası itiş
  chain: 1.08,          // zincirleme patlama mesafesi (yarıçap toplamına oran)
};
// Aynı anda patlatılan düşman sayısına göre puan (1, 2, 3 …)
export const COMBO_SCORE = [1000, 2000, 4000, 8000, 16000, 32000, 64000];
export const EXTRA_LIFE_FIRST = 30000;
export const EXTRA_LIFE_EVERY = 70000;
export const LETTERS = ['S', 'A', 'I', 'L', 'O', 'R']; // altısı toplanınca +1 can ve bölüm geçilir
export const LETTER_BONUS = 10000;

// ==================== DÜŞMANLAR ====================
// kind: walker (yürür, zıplar) · flyer (çapraz uçar, duvardan seker) · floater (dalgalanarak süzülür) · hopper (sıçrar)
// speed: kare/sn · jump: oyuncu yukarıdaysa zıplama isteği (0..1) · fall: kenardan düşme isteği · hp: kaç baloncukla yakalanır
// shoot: attığı mermi türü (PROJECTILES) · size: boy çarpanı · score: puan/eşya çarpanı
export const ENEMY_SPECS = {
  thug:   { kind: 'walker', speed: 2.9, jump: 0.55, fall: 0.35, hp: 1, size: 1, score: 1 },
  gull:   { kind: 'flyer', speed: 3.1, hp: 1, size: 1, score: 1 },
  crab:   { kind: 'walker', speed: 4.3, jump: 0, fall: 1, hp: 1, size: 0.85, score: 1.2 },
  imp:    { kind: 'walker', speed: 2.5, jump: 0.4, fall: 0.3, hp: 1, size: 1, score: 1.5, shoot: 'bottle', shootGap: [2.6, 5.2] },
  jelly:  { kind: 'floater', speed: 2.3, hp: 1, size: 1, score: 1.5 },
  hopper: { kind: 'hopper', speed: 3.6, hp: 1, size: 0.95, score: 2 },
  brute:  { kind: 'walker', speed: 2.1, jump: 0.35, fall: 0.25, hp: 2, size: 1.35, score: 3 },
};
export const ANGRY = { speed: 1.55, color: '#ff4a3a' };   // baloncuktan kaçan / acele vaktindeki düşman
export const GHOST = { speed: 1.6, accel: 0.06, max: 5.2 }; // acele uyarısından sonra gelen yakalanamaz hayalet
export const PROJECTILES = {
  bottle: { speed: 7.5, r: 0.35, gravity: 0 },
  fire:   { speed: 6.2, r: 0.45, gravity: 0 },
};

// Son bölüm canavarı (deniz cadısı): baloncukla hırpalanır, şimşek daha çok vurur
export const BOSS = { hp: 36, r: 2.3, speed: 3.2, fireGap: 2.4, fan: 3, stormDmg: 4, minionGap: 11, minion: 'gull' };

// ==================== EŞYALAR ====================
// Düşman patlayınca düşen yiyecekler; daha büyük kombo daha değerli eşya verir.
export const FOODS = [
  { id: 'fish', score: 500 }, { id: 'apple', score: 700 }, { id: 'orange', score: 900 }, { id: 'cherry', score: 1200 },
  { id: 'burger', score: 1600 }, { id: 'melon', score: 2200 }, { id: 'pie', score: 3000 }, { id: 'cake', score: 4500 },
  { id: 'pearl', score: 7000 }, { id: 'chest', score: 12000 },
];
// Bölümde kendiliğinden çıkan güçler. time: sn (yoksa bölüm boyunca) · weight: çıkma ağırlığı
export const POWERUPS = {
  spinach: { time: 8, weight: 3 },   // dokunulmazlık + yumrukla düşman devirme + hızlı baloncuk
  shoes:   { weight: 3 },            // hızlı yürüme
  rapid:   { weight: 3 },            // hızlı atış
  range:   { weight: 3 },            // uzun menzil
  clock:   { time: 6, weight: 2 },   // düşmanlar donar
  anchor:  { weight: 1 },            // ekrandaki tüm düşmanlar eşyaya dönüşür
  life:    { weight: 1 },            // +1 can
};
export const POWER_MODS = { shoes: 1.35, rapid: 0.55, range: 1.55, spinachFire: 0.6 };
export const POWER_CHANCE = 0.5;      // bölüm başına güç çıkma olasılığı
export const POWER_AT = [7, 16];      // bölüm başladıktan kaç sn sonra çıkar

// Reklamla alınan güçler: long = uzun ödüllü (bölüm boyunca), short = kısa ödüllü geçiş (sn)
export const BOOST_SPECS = {
  spinach: { short: 8, long: 16, instant: true },
  shoes:   { short: 45 },
  rapid:   { short: 45 },
  range:   { short: 45 },
  life:    { instant: true, longOnly: true },
};

// ==================== DÜNYALAR ====================
export const STAGES_PER_WORLD = 8;
// tile: karo deseni · bg: arka plan sahnesi · pool: düşman -> ağırlık · fresh: o dünyada tanıtılan tür
// trap: yakalanan düşmanın baloncuktan kaçma süresi · storm: şimşek baloncuğu aralığı (sn, 0 = yok) · hurry: acele uyarısı (sn)
export const WORLDS = [
  { id: 'harbor', tile: 'plank', bg: 'harbor', music: 'world0', pool: { thug: 4, gull: 2 }, fresh: 'gull', freshFrom: 2, trap: 9, storm: 0, hurry: 48,
    col: { base: '#c98a4b', dark: '#7a4a22', light: '#f0c27e', rim: '#3b2210', wall: '#8c5a2e', glow: '#ffe7a8' } },
  { id: 'ship', tile: 'crate', bg: 'ship', music: 'world1', pool: { thug: 3, gull: 2, imp: 3, crab: 2 }, fresh: 'imp', trap: 8, storm: 0, hurry: 46,
    col: { base: '#b77b3a', dark: '#5e3815', light: '#e9b670', rim: '#2b170a', wall: '#6b4520', glow: '#ffd27a' } },
  { id: 'reef', tile: 'coral', bg: 'reef', music: 'world2', pool: { crab: 2, imp: 2, jelly: 4, gull: 1 }, fresh: 'jelly', trap: 7.5, storm: 13, hurry: 44,
    col: { base: '#e56f8f', dark: '#8a2c4e', light: '#ffb3c6', rim: '#3d0f24', wall: '#2f7f8f', glow: '#9ff4ff' } },
  { id: 'isle', tile: 'stone', bg: 'isle', music: 'world3', pool: { thug: 1, imp: 2, jelly: 2, crab: 1, hopper: 3, brute: 3 }, fresh: 'brute', trap: 7, storm: 11, hurry: 42,
    col: { base: '#6f7b86', dark: '#343c45', light: '#a9b6c2', rim: '#11161c', wall: '#3e4a3a', glow: '#8dff9b' } },
];
export const LEVEL_COUNT = WORLDS.length * STAGES_PER_WORLD; // 32 (sonuncusu canavar bölümü)
export const isBossLevel = (n) => n === LEVEL_COUNT;

/** Tohumlu rastgele (bölümler her açılışta aynı çıksın) */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ağırlıklı seçim: tablo { ad: ağırlık } */
export function pickWeighted(table, r) {
  const keys = Object.keys(table);
  let sum = 0;
  for (const k of keys) sum += table[k];
  let x = r() * sum;
  for (const k of keys) { x -= table[k]; if (x <= 0) return k; }
  return keys[keys.length - 1];
}

/** n. bölümün (1..32) ayarları — her şey buradan türetilir */
export function levelSpec(n) {
  const w = Math.floor((n - 1) / STAGES_PER_WORLD);
  const s = (n - 1) % STAGES_PER_WORLD;
  const W = WORLDS[w];
  const r = rng(n * 7919 + 17);
  const boss = isBossLevel(n);
  const count = boss ? 0 : Math.min(8, 3 + Math.floor((s + 2) / 2) + (w >= 2 ? 1 : 0));
  const enemies = [];
  if (!boss) {
    if (s >= (W.freshFrom || 0) && W.fresh) enemies.push(W.fresh); // her dünyanın yeni düşmanı mutlaka görünür
    while (enemies.length < count) enemies.push(pickWeighted(W.pool, r));
  }
  return {
    n, w, s, world: W, boss, enemies,
    speedMul: 1 + 0.05 * w + 0.018 * s,
    trap: W.trap - s * 0.12,
    hurry: W.hurry,
    storm: boss ? 3.6 : W.storm,
    power: !boss && r() < POWER_CHANCE ? { id: pickWeighted(Object.fromEntries(Object.entries(POWERUPS).map(([k, v]) => [k, v.weight])), r), at: POWER_AT[0] + r() * (POWER_AT[1] - POWER_AT[0]) } : null,
    seed: n * 131 + 7,
  };
}

export const stageLabel = (n) => `${Math.floor((n - 1) / STAGES_PER_WORLD) + 1}-${((n - 1) % STAGES_PER_WORLD) + 1}`;

export const DEFAULT_SETTINGS = { lang: deviceLanguage(), musicOff: false, muted: false, leftHand: false };
