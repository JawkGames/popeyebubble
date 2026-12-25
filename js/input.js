// Girdi: klavye ve dokunmatik tuşlar (bilgisayarda da görünür, fareyle de çalışır).
// Dokunmatik: solda yön alanı (parmağın yarısına göre sol / sağ, kaydırınca değişir), sağda ZIPLA ve BALONCUK tuşları.

const KEY_LEFT = new Set(['ArrowLeft', 'KeyA']);
const KEY_RIGHT = new Set(['ArrowRight', 'KeyD']);
const KEY_JUMP = new Set(['ArrowUp', 'KeyW', 'Space', 'KeyZ', 'KeyK']);
const KEY_FIRE = new Set(['KeyX', 'KeyJ', 'KeyC', 'ControlLeft', 'ControlRight', 'Enter', 'ShiftLeft']);

export class Input {
  constructor() {
    this.keys = { l: false, r: false, j: false, f: false };
    this.touch = { dir: 0, j: false, f: false };
    this.jumpPressed = false;
    this.lastDir = 0;
    this.onKey = null; // (code) => bool : oyun dışı kısayollar
    window.addEventListener('keydown', (e) => this._key(e, true));
    window.addEventListener('keyup', (e) => this._key(e, false));
    window.addEventListener('blur', () => this.reset());
  }

  get dirX() {
    const k = this.keys;
    if (this.touch.dir) return this.touch.dir;
    if (k.l && k.r) return this.lastDir;
    return k.l ? -1 : k.r ? 1 : 0;
  }
  get jumpHeld() { return this.keys.j || this.touch.j; }
  get fireHeld() { return this.keys.f || this.touch.f; }

  reset() {
    this.keys = { l: false, r: false, j: false, f: false };
    this.touch = { dir: 0, j: false, f: false };
    this.jumpPressed = false;
    document.querySelectorAll('.tbtn.on').forEach((b) => b.classList.remove('on'));
    if (this.pad) this.pad.dataset.dir = '0';
  }

  endFrame() { this.jumpPressed = false; }

  _key(e, down) {
    const c = e.code;
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (KEY_LEFT.has(c)) { this.keys.l = down; if (down) this.lastDir = -1; e.preventDefault(); }
    else if (KEY_RIGHT.has(c)) { this.keys.r = down; if (down) this.lastDir = 1; e.preventDefault(); }
    else if (KEY_JUMP.has(c)) {
      if (down && !e.repeat && !this.keys.j) this.jumpPressed = true;
      this.keys.j = down;
      e.preventDefault();
    } else if (KEY_FIRE.has(c)) {
      if (c === 'Enter' && e.target && e.target.tagName === 'BUTTON') return;
      this.keys.f = down;
      e.preventDefault();
    } else if (down && !e.repeat && this.onKey && this.onKey(c)) e.preventDefault();
  }

  /** Dokunmatik öğeleri bağlar: pad (yön alanı), jump, fire */
  attach({ pad, jump, fire }) {
    this.pad = pad;
    const opt = { passive: false };
    const ids = new Map(); // pointerId -> yön
    const setDir = (e) => {
      const r = pad.getBoundingClientRect();
      const d = e.clientX < r.left + r.width / 2 ? -1 : 1;
      ids.set(e.pointerId, d);
      this._padDir(ids);
    };
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (_) { /* yok say */ } setDir(e); }, opt);
    pad.addEventListener('pointermove', (e) => { if (ids.has(e.pointerId)) { e.preventDefault(); setDir(e); } }, opt);
    const end = (e) => { ids.delete(e.pointerId); this._padDir(ids); };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);

    const hold = (el, key, onDown) => {
      const held = new Set();
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* yok say */ }
        if (!held.size && onDown) onDown();
        held.add(e.pointerId);
        this.touch[key] = true;
        el.classList.add('on');
      }, opt);
      const up = (e) => { held.delete(e.pointerId); if (!held.size) { this.touch[key] = false; el.classList.remove('on'); } };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    };
    hold(jump, 'j', () => { this.jumpPressed = true; });
    hold(fire, 'f');
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _padDir(ids) {
    let d = 0;
    for (const v of ids.values()) d = v; // en son dokunan parmak geçerli
    this.touch.dir = d;
    this.pad.dataset.dir = String(d);
  }
}
