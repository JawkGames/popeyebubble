// Arayüz (HTML katmanı): ana menü, HUD, duraklatma, güç menüsü, bölüm sonu, oyun bitti, zafer, dil penceresi.
// Tüm pencereler tek "panel" kalıbından açılır; düğmeler data-act ile act() tablosuna bağlanır.

import { BOOST_SPECS, LEVEL_COUNT, STAGES_PER_WORLD, WORLDS, META, LETTERS, stageLabel } from './config.js';
import { LANGUAGES } from './lang/index.js';
import { ads } from './ads.js';
import { platform } from './platform.js';
import { drawPowerIcon } from './cizim/nesneler.js';
import { drawPopeyeHead } from './cizim/popeye.js';
import { drawEnemy } from './cizim/dusmanlar.js';
import { prep } from './cizim/lib.js';

const $ = (id) => document.getElementById(id);
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const SPK = '<path d="M3 9v6h4l5 4V5L7 9H3z"/>';
const W1 = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"';
const ICON = {
  sound: [
    svg(`${SPK}<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" ${W1}/>`),
    svg(`${SPK}<path d="M19.5 6v6.6a2 2 0 1 1-1.5-1.9V6z"/><path d="M14.5 5l8 12" ${W1}/>`),
    svg(`${SPK}<path d="M16 9l5 6M21 9l-5 6" ${W1}/>`),
  ],
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/>'),
  full: svg(`<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" ${W1}/>`),
  bolt: svg('<path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/>'),
  globe: svg(`<circle cx="12" cy="12" r="9" ${W1}/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" ${W1}/>`),
  film: svg('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l5-2.8z" fill="#fff"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${W1}/>`),
  lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/>'),
  left: svg('<path d="M15.5 4.5L7 12l8.5 7.5z"/>'),
  right: svg('<path d="M8.5 4.5L17 12l-8.5 7.5z"/>'),
  jump: svg('<path d="M12 3.5L4 12h5v8.5h6V12h5z"/>'),
};

const urlCache = new Map();
/** Kodla çizilen ikonu resim adresine çevirir (bir kez) */
function drawnURL(key, draw) {
  if (!urlCache.has(key)) {
    const cv = document.createElement('canvas');
    cv.width = 112; cv.height = 112;
    const c = cv.getContext('2d');
    prep(c);
    c.translate(56, 56);
    c.scale(104, 104);
    draw(c);
    let url = '';
    try { url = cv.toDataURL(); } catch (_) { /* yok say */ }
    urlCache.set(key, url);
  }
  return urlCache.get(key);
}
export const powerIconURL = (id) => drawnURL(`p:${id}`, (c) => drawPowerIcon(c, id));
const lifeURL = () => drawnURL('life', (c) => drawPopeyeHead(c));
const foeURL = () => drawnURL('foe', (c) => { c.scale(0.95, 0.95); drawEnemy(c, 'thug', { t: 0 }); });
const bubbleBtnURL = () => drawnURL('bubbleBtn', (c) => {
  const g = c.createRadialGradient(-0.12, -0.14, 0.05, 0, 0, 0.46);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, 'rgba(160,230,255,0.55)'); g.addColorStop(1, 'rgba(60,180,240,0.9)');
  c.beginPath(); c.arc(0, 0, 0.42, 0, Math.PI * 2); c.fillStyle = g; c.fill();
  c.lineWidth = 0.04; c.strokeStyle = '#1d6fa5'; c.stroke();
});

export class UI {
  constructor({ save, audio, loc, input }) {
    this.save = save;
    this.audio = audio;
    this.loc = loc;
    this.input = input;
    this.game = null;
    this.panel = null;
    this.hud = {};
    this.busy = false;
    this.t = (k, v) => this.loc.t(k, v);
  }

  bind(game) {
    this.game = game;
    $('btnPause').innerHTML = ICON.pause;
    $('btnBoost').innerHTML = ICON.bolt;
    for (const id of ['btnFs', 'btnFsMenu']) $(id).innerHTML = ICON.full;
    $('btnLang').innerHTML = ICON.globe;
    $('padL').innerHTML = ICON.left;
    $('padR').innerHTML = ICON.right;
    $('jumpBtn').innerHTML = ICON.jump;
    $('fireBtn').innerHTML = `<img alt="" src="${bubbleBtnURL()}">`;
    this.refreshSound();
    $('credit').textContent = `Jawk Games · v${META.surum}`;
    $('hudLetters').innerHTML = LETTERS.map((l) => `<i>${l}</i>`).join('');

    const on = (id, fn) => $(id).addEventListener('click', () => { this.audio.unlock(); this.audio.play('click', 0.6); fn(); });
    on('btnPlay', () => game.startRun(1));
    on('btnContinue', () => { const cp = this.save.checkpoint; if (cp) game.startRun(cp.level, cp.score, cp.lives, cp.letters || []); });
    on('btnLevels', () => this.open('levels'));
    on('btnHowto', () => this.open('howto'));
    on('btnLang', () => this.open('lang'));
    on('btnSoundMenu', () => this.cycleSound());
    on('btnSound', () => this.cycleSound());
    on('btnFs', () => this.fullscreen());
    on('btnFsMenu', () => this.fullscreen());
    on('btnPause', () => this.pause());
    on('btnBoost', () => this.openBoosts());
    $('modal').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || this.busy) return;
      this.audio.unlock();
      this.audio.play('click', 0.6);
      this.act(b.dataset.act, b.dataset.arg, b.dataset.mode);
    });
    this.input.onKey = (code) => {
      if (code === 'KeyO' && !platform.isNativeApp()) { this.fullscreen(); return true; }
      if (!game.inLevel) return false;
      // test kısayolu (yalnız tarayıcı): ] sonraki, [ önceki bölüm
      if ((code === 'BracketRight' || code === 'BracketLeft') && !platform.isNativeApp()) {
        const n = game.levelNo + (code === 'BracketRight' ? 1 : -1);
        if (!this.panel && n >= 1 && n <= LEVEL_COUNT) game.loadLevel(n);
        return true;
      }
      if (code === 'Escape' || code === 'KeyP') { if (this.panel === 'pause') this.close(); else if (!this.panel) this.pause(); return true; }
      if (code === 'KeyB' && !this.panel) { this.openBoosts(); return true; }
      return false;
    };
    document.body.classList.toggle('left-hand', Boolean(this.save.settings.leftHand));
    this.applyTexts();
  }

  applyTexts() {
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
  }

  // ==================== ortak ====================
  refreshSound() {
    const s = this.audio.soundState;
    $('btnSound').innerHTML = ICON.sound[s];
    $('btnSoundMenu').innerHTML = ICON.sound[s];
  }

  cycleSound() {
    this.audio.cycleSound();
    this.save.touch();
    this.refreshSound();
  }

  /** Tam ekran (yalnız tarayıcıda; yatayda kilitlemeyi dener) */
  fullscreen(force) {
    const el = document.documentElement;
    if (document.fullscreenElement) { if (!force) document.exitFullscreen().catch(() => {}); return; }
    const p = el.requestFullscreen ? el.requestFullscreen() : null;
    if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (_) { /* desteklenmiyor */ } }).catch(() => {});
  }

  toast(key, vars) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = this.t(key, vars);
    $('toasts').appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  toastPower(id) { this.toast('got', { x: this.t(`p.${id}.0`) }); }

  banner(lines, ms) {
    const el = $('banner');
    el.innerHTML = lines.map((l, i) => `<div class="b${i}">${l}</div>`).join('');
    el.classList.remove('hidden', 'show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.add('hidden'), ms);
  }

  // ==================== ekranlar ====================
  showMenu() {
    this.close(true);
    $('hud').classList.add('hidden');
    $('touch').classList.add('hidden');
    $('banner').classList.add('hidden');
    $('menu').classList.remove('hidden');
    $('btnContinue').classList.toggle('hidden', !this.save.checkpoint);
    this.game.toMenu();
    this.audio.music('menu');
  }

  onLevelStart(g) {
    this.close(true);
    $('menu').classList.add('hidden');
    $('hud').classList.remove('hidden');
    $('touch').classList.remove('hidden');
    this.hud = {};
    const w = g.spec.w;
    this.banner([`${this.t('world')} ${w + 1} · ${this.t(`w.${w}`)}`, g.spec.boss ? '★' : stageLabel(g.levelNo), this.t('ready')], 1500);
  }

  updateHud(g) {
    const h = this.hud;
    if (h.score !== g.score) { h.score = g.score; $('hudScore').textContent = g.score.toLocaleString('en-US'); }
    if (h.best !== this.save.hiScore) { h.best = this.save.hiScore; $('hudBest').textContent = `${this.t('best')} ${this.save.hiScore.toLocaleString('en-US')}`; }
    if (h.lives !== g.lives) { h.lives = g.lives; $('hudLives').innerHTML = `<img alt="" src="${lifeURL()}">`.repeat(Math.max(0, g.lives)); }
    if (h.stage !== g.levelNo) { h.stage = g.levelNo; $('hudStage').textContent = g.spec.boss ? '★' : stageLabel(g.levelNo); }
    const left = g.enemies.length + g.bubbles.reduce((n, b) => n + (b.trapped ? 1 : 0), 0);
    if (h.left !== left) { h.left = left; $('hudLeft').innerHTML = `<img alt="" src="${foeURL()}">${left}`; }
    const lsig = [...g.letters].sort().join('');
    if (h.letters !== lsig) {
      h.letters = lsig;
      [...$('hudLetters').children].forEach((el, i) => el.classList.toggle('got', g.letters.has(i)));
    }
    const list = g.boosts.list();
    if (g.player.superT > 0) list.unshift({ id: 'spinach', timer: g.player.superT });
    if (g.freezeT > 0) list.push({ id: 'clock', timer: g.freezeT });
    const sig = list.map((b) => `${b.id}${b.timer === Infinity ? 'i' : Math.ceil(b.timer)}`).join('|');
    if (h.boosts !== sig) {
      h.boosts = sig;
      $('hudBoosts').innerHTML = list.map((b) => `<div class="chip"><img alt="" src="${powerIconURL(b.id)}"><span>${b.timer === Infinity ? '∞' : Math.ceil(b.timer)}</span></div>`).join('');
    }
  }

  // ==================== pencereler ====================
  open(name, html) {
    this.panel = name;
    const body = html || this[`_${name}`]();
    $('panel').className = `panel p-${name}`;
    $('panel').innerHTML = body;
    $('modal').classList.remove('hidden');
    if (this.game.inLevel) this.game.paused = true;
    this.input.reset();
  }

  close(silent) {
    if (!this.panel && silent) return;
    this.panel = null;
    $('modal').classList.add('hidden');
    $('panel').innerHTML = '';
    if (this.game && this.game.inLevel) this.game.paused = false;
  }

  pause() {
    const g = this.game;
    if (!g.inLevel || this.panel || (g.state !== 'play' && g.state !== 'intro')) return;
    this.open('pause');
  }

  openBoosts() {
    const g = this.game;
    if (!g.inLevel || this.panel || (g.state !== 'play' && g.state !== 'intro')) return;
    this.open('boosts');
  }

  _head(title, closable = true) {
    return `<div class="head"><h2>${title}</h2>${closable ? `<button class="ico x" data-act="close">${ICON.close}</button>` : ''}</div>`;
  }

  _pause() {
    const t = this.t;
    return `${this._head(t('paused'), false)}
      <div class="stack">
        <button class="btn big" data-act="close">${t('resume')}</button>
        <button class="btn" data-act="restart">${t('restart')}</button>
        <button class="btn" data-act="menu">${t('menu')}</button>
        <button class="btn ghost" data-act="left">${this.save.settings.leftHand ? '☑' : '☐'} ${t('leftHand')}</button>
      </div>`;
  }

  _boosts() {
    const t = this.t, g = this.game;
    const active = new Set(g.boosts.list().map((b) => b.id));
    if (g.player.superT > 0) active.add('spinach');
    const cards = Object.keys(BOOST_SPECS).map((id) => {
      const spec = BOOST_SPECS[id], on = active.has(id);
      const longLabel = id === 'life' ? '+1' : id === 'spinach' ? t('secs', { n: spec.long }) : t('keep');
      const btns = `<button class="btn ad" data-act="boost" data-arg="${id}" data-mode="long">${ICON.film}<span>${longLabel}</span></button>`
        + (spec.longOnly ? '' : `<button class="btn ad short" data-act="boost" data-arg="${id}" data-mode="short">${ICON.play}<span>${t('secs', { n: spec.short })}</span></button>`);
      return `<div class="card${on ? ' active' : ''}"><img alt="" src="${powerIconURL(id)}">
        <div class="info"><b>${t(`p.${id}.0`)}</b><p>${t(`p.${id}.1`)}</p>${on ? `<span class="on">${t('active')}</span>` : ''}</div><div class="acts">${btns}</div></div>`;
    }).join('');
    return `${this._head(t('boosts'))}<p class="hint">${ICON.film} ${t('adLong')} · ${ICON.play} ${t('adShort')}</p><div class="cards">${cards}</div>`;
  }

  _levels() {
    const t = this.t, un = this.save.unlocked;
    let html = `${this._head(t('levels'))}<div class="worlds">`;
    WORLDS.forEach((W, w) => {
      html += `<div class="wrow"><div class="wname" style="background:${W.col.base}">${w + 1} · ${t(`w.${w}`)}</div><div class="wst">`;
      for (let s = 0; s < STAGES_PER_WORLD; s++) {
        const n = w * STAGES_PER_WORLD + s + 1, locked = n > un;
        const label = n === LEVEL_COUNT ? '★' : stageLabel(n);
        html += locked ? `<button class="lv locked" disabled>${ICON.lock}</button>` : `<button class="lv" data-act="level" data-arg="${n}">${label}</button>`;
      }
      html += '</div></div>';
    });
    return `${html}</div>`;
  }

  _howto() {
    const t = this.t;
    const pics = ['shoes', 'rapid', 'clock', 'range', 'life', 'spinach'];
    return `${this._head(t('howto'))}<ol class="how">${pics.map((p, i) => `<li><img alt="" src="${powerIconURL(p)}"><span>${t(`h.${i}`)}</span></li>`).join('')}</ol>`;
  }

  _lang() {
    const cur = this.loc.lang;
    return `${this._head(this.t('language'))}<div class="langs">${LANGUAGES.map((l) => `<button class="lang${l.code === cur ? ' cur' : ''}" data-act="lang" data-arg="${l.code}"><i>${l.flag}</i>${l.name}</button>`).join('')}</div>`;
  }

  showClear(g) {
    const t = this.t, w = g.spec.w;
    const rows = () => `<div class="rows"><div><span>${t('stageScore')}</span><b>${(g.score - g.levelStartScore).toLocaleString('en-US')}</b></div>
      <div><span>${t('total')}</span><b>${g.score.toLocaleString('en-US')}</b></div></div>`;
    this.open('clear', `${this._head(t('clear'), false)}<div class="sub">${t('world')} ${w + 1} · ${t(`w.${w}`)} · ${stageLabel(g.levelNo)}</div>
      <div id="clrRows">${rows()}</div>
      <div class="stack">
        ${g.score > g.levelStartScore ? `<button class="btn ad" data-act="x2">${ICON.film}<span>${t('x2')}</span><small>${t('adLong')}</small></button>` : ''}
        <button class="btn big" data-act="next">${t('next')}</button>
      </div>`);
    this._rows = rows;
  }

  showGameOver(g) {
    const t = this.t;
    this.open('over', `${this._head(t('gameover'), false)}<div class="sub">${t('score')} ${g.score.toLocaleString('en-US')} · ${t('stage')} ${stageLabel(g.levelNo)}</div>
      <div class="stack">
        <button class="btn ad big" data-act="here">${ICON.film}<span>${t('contHere')}</span><small>${t('adLong')}</small></button>
        <button class="btn ad short" data-act="stage">${ICON.play}<span>${t('contStage')}</span><small>${t('adShort')}</small></button>
        <button class="btn" data-act="world"><span>${t('contWorld')}</span><small>${t('noAd')}</small></button>
        <button class="btn ghost" data-act="menu">${t('menu')}</button>
      </div>`);
  }

  showVictory(g) {
    const t = this.t;
    this.open('victory', `${this._head(t('victory'), false)}<div class="sub">${t('victorySub')}</div>
      <div class="rows"><div><span>${t('total')}</span><b>${g.score.toLocaleString('en-US')}</b></div></div>
      <div class="stack"><button class="btn big" data-act="again">${t('playAgain')}</button><button class="btn" data-act="menu">${t('menu')}</button></div>`);
  }

  // ==================== düğme eylemleri ====================
  /** Ödüllü reklam gösterir; ödül kazanıldıysa true */
  async reward(long) {
    this.busy = true;
    $('modal').classList.add('busy');
    const ok = await (long ? ads.showRewarded() : ads.showRewardedInterstitial());
    this.busy = false;
    $('modal').classList.remove('busy');
    if (!ok) this.toast('adFail');
    return ok;
  }

  async act(name, arg, mode) {
    const g = this.game;
    switch (name) {
      case 'close': this.close(); break;
      case 'menu': this.showMenu(); break;
      case 'restart': this.close(); g.score = g.levelStartScore; g.loadLevel(g.levelNo); break;
      case 'left':
        this.save.settings.leftHand = !this.save.settings.leftHand;
        this.save.touch();
        document.body.classList.toggle('left-hand', this.save.settings.leftHand);
        this.open('pause');
        break;
      case 'level': g.startRun(Number(arg)); break;
      case 'again': g.startRun(1); break;
      case 'lang':
        if (await this.loc.setLanguage(arg)) { this.save.settings.lang = arg; this.save.touch(); this.applyTexts(); this.hud = {}; }
        this.close();
        break;
      case 'boost':
        if (await this.reward(mode === 'long')) g.grantAdBoost(arg, mode === 'long');
        if (this.panel === 'boosts') this.open('boosts');
        break;
      case 'x2':
        if (await this.reward(true)) { g.doubleStageScore(); const b = $('panel').querySelector('[data-act="x2"]'); if (b) b.remove(); $('clrRows').innerHTML = this._rows(); }
        break;
      case 'next':
        this.busy = true;
        await ads.maybeInterstitial();
        this.busy = false;
        this.close(true);
        g.nextLevel();
        break;
      case 'here': if (await this.reward(true)) { this.close(true); g.reviveHere(); } break;
      case 'stage': if (await this.reward(false)) { this.close(true); g.restartStage(); } break;
      case 'world': this.close(true); g.restartWorld(); break;
      default: break;
    }
  }
}
