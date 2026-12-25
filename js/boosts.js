// Kalıcı güçler (ayakkabı, şeker…): bölümde bulunan ya da uzun reklamla alınan güç can kaybedilene kadar sürer,
// kısa reklamla alınan güç BOOST_SPECS.short saniye sürer. Ispanak / saat / çapa anlık etkilidir (game.js).

import { BOOST_SPECS } from './config.js';

export class BoostManager {
  constructor() { this.active = new Map(); } // id -> { timer } (timer = Infinity: can kaybedilene dek)

  clear() { this.active.clear(); }

  /** secs: verilmezse can kaybedilene kadar */
  grant(id, secs) {
    const cur = this.active.get(id);
    if (!secs) this.active.set(id, { timer: Infinity });
    else if (!cur || cur.timer !== Infinity) this.active.set(id, { timer: (cur ? cur.timer : 0) + secs });
  }

  grantShort(id) { this.grant(id, BOOST_SPECS[id] && BOOST_SPECS[id].short); }

  tick(dt) {
    for (const [id, b] of this.active) {
      if (b.timer === Infinity) continue;
      b.timer -= dt;
      if (b.timer <= 0) this.active.delete(id);
    }
  }

  /** Can kaybedilince süresiz güçler gider, kalan süreli güçler devam eder */
  onDeath() { for (const [id, b] of this.active) if (b.timer === Infinity) this.active.delete(id); }

  has(id) { return this.active.has(id); }

  get mods() { return { shoes: this.has('shoes'), rapid: this.has('rapid'), range: this.has('range') }; }

  list() { return [...this.active.entries()].map(([id, b]) => ({ id, timer: b.timer })); }
}
