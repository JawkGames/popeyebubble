// Ses: assets/sounds içindeki OGG efektler + kodla çalınan özgün müzikler (adım sıralayıcı).
// Menü müziği geleneksel "Sailor's Hornpipe" (kamu malı) ezgisinden düzenlemedir; dünya müzikleri özgündür.
// Ses düğmesi: 1. dokunuş müziği kapatır, 2. dokunuş efektleri de kapatır, 3. dokunuş hepsini açar.

const SOUNDS = ['shoot', 'trap', 'pop', 'kill', 'jump', 'bounce', 'item', 'power', 'spinach', 'letter', 'life', 'die',
  'gameover', 'clear', 'victory', 'click', 'hurry', 'ghost', 'thunder', 'boom', 'escape', 'throw', 'stun', 'punch', 'appear', 'trans'];

// lead: sekizlik notalar (MIDI, 0 = sus), bass: dörtlük notalar
const TUNES = {
  menu: { bpm: 132,
    lead: [74, 73, 74, 69, 66, 69, 62, 66, 69, 74, 73, 74, 76, 78, 76, 74, 73, 71, 73, 69, 64, 69, 61, 64, 69, 73, 71, 73, 74, 76, 74, 0],
    bass: [50, 57, 50, 57, 45, 52, 45, 52, 50, 57, 50, 57, 45, 52, 50, 0] },
  world0: { bpm: 160,
    lead: [72, 76, 79, 76, 81, 79, 76, 72, 74, 77, 81, 77, 79, 0, 74, 0, 72, 76, 79, 84, 83, 79, 77, 74, 76, 74, 72, 71, 72, 0, 0, 0],
    bass: [48, 55, 48, 55, 53, 60, 55, 50, 48, 55, 52, 55, 53, 55, 48, 0] },
  world1: { bpm: 150,
    lead: [69, 0, 72, 69, 76, 74, 72, 71, 69, 71, 72, 74, 76, 0, 71, 0, 72, 74, 76, 77, 79, 77, 76, 74, 72, 71, 69, 68, 69, 0, 0, 0],
    bass: [45, 52, 45, 52, 48, 55, 43, 50, 45, 52, 40, 47, 45, 52, 45, 0] },
  world2: { bpm: 140,
    lead: [77, 81, 84, 81, 79, 77, 76, 72, 74, 77, 81, 79, 77, 0, 72, 0, 74, 76, 77, 79, 81, 84, 82, 81, 79, 77, 76, 74, 77, 0, 0, 0],
    bass: [41, 48, 41, 48, 46, 53, 48, 43, 41, 48, 45, 48, 46, 48, 41, 0] },
  world3: { bpm: 165,
    lead: [62, 65, 69, 65, 70, 69, 65, 62, 61, 64, 69, 64, 67, 0, 61, 0, 62, 65, 69, 74, 73, 69, 65, 69, 70, 69, 67, 65, 64, 0, 61, 0],
    bass: [38, 45, 38, 45, 34, 41, 36, 43, 38, 45, 33, 40, 34, 41, 38, 0] },
  boss: { bpm: 176,
    lead: [64, 67, 71, 76, 75, 71, 67, 64, 65, 69, 72, 77, 76, 72, 69, 65, 64, 67, 71, 76, 79, 76, 71, 67, 66, 69, 71, 75, 76, 0, 0, 0],
    bass: [40, 47, 40, 47, 41, 48, 41, 48, 40, 47, 43, 50, 35, 42, 40, 0] },
};

const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioManager {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.raw = new Map();
    this.buffers = new Map();
    this.track = null;
    this.tempo = 1;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.hidden = false;
  }

  /** Efekt dosyalarını indirir; her dosyada onProgress(0..1) çağrılır */
  async preload(onProgress) {
    let done = 0;
    await Promise.all(SOUNDS.map(async (name) => {
      try {
        const res = await fetch(`./assets/sounds/${name}.ogg`);
        if (res.ok) this.raw.set(name, await res.arrayBuffer());
      } catch (_) { /* ses inemezse oyun sessiz devam eder */ }
      done++;
      if (onProgress) onProgress(done / SOUNDS.length);
    }));
    if (this.ctx) this._decode();
  }

  _decode() {
    for (const [name, ab] of this.raw) {
      if (this.buffers.has(name)) continue;
      this.buffers.set(name, null);
      try { this.ctx.decodeAudioData(ab.slice(0), (buf) => this.buffers.set(name, buf), () => {}); } catch (_) { /* yok say */ }
    }
  }

  /** İlk dokunuşta ses motorunu açar */
  unlock() {
    if (this.hidden) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
      this.applyVolumes();
      this._decode();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (this.track && !this.timer) this._start();
  }

  applyVolumes() {
    if (!this.ctx) return;
    this.sfxGain.gain.value = this.settings.muted ? 0 : 0.9;
    this.musicGain.gain.value = this.settings.muted || this.settings.musicOff ? 0 : 0.5;
  }

  /** 0 = hepsi açık, 1 = müzik kapalı, 2 = hepsi kapalı */
  get soundState() { return this.settings.muted ? 2 : this.settings.musicOff ? 1 : 0; }

  cycleSound() {
    const s = (this.soundState + 1) % 3;
    this.settings.musicOff = s >= 1;
    this.settings.muted = s === 2;
    this.applyVolumes();
    return s;
  }

  setBackground(hidden) {
    this.hidden = hidden;
    if (!this.ctx) return;
    try { if (hidden) this.ctx.suspend(); else this.ctx.resume(); } catch (_) { /* yok say */ }
  }

  setMoving() { /* bu oyunda müzik yürümeye bağlı değil */ }

  play(name, vol = 1, rate = 1) {
    if (!this.ctx || this.settings.muted || this.hidden) return;
    const buf = this.buffers.get(name);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(this.sfxGain);
    src.start();
  }

  // ---------- müzik ----------
  music(key, tempo = 1) {
    if (this.track === key && this.timer) { this.tempo = tempo; return; }
    this.stopMusic();
    this.track = key;
    this.tempo = tempo;
    this.step = 0;
    if (this.ctx) this._start();
  }

  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  _start() {
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this._tick(), 50);
  }

  _tick() {
    const tune = TUNES[this.track], ctx = this.ctx;
    if (!tune || !ctx || ctx.state !== 'running') return;
    const stepDur = 60 / (tune.bpm * this.tempo) / 2;
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.02;
    while (this.nextTime < ctx.currentTime + 0.14) {
      const i = this.step % tune.lead.length;
      if (tune.lead[i]) this._note(tune.lead[i], this.nextTime, stepDur * 0.9, 'square', 0.075);
      if (i % 2 === 0 && tune.bass[(i / 2) % tune.bass.length]) this._note(tune.bass[(i / 2) % tune.bass.length], this.nextTime, stepDur * 1.7, 'triangle', 0.2);
      if (i % 4 === 2) this._hat(this.nextTime);
      this.step++;
      this.nextTime += stepDur;
    }
  }

  _note(midi, at, dur, type, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  _hat(at) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1800, at);
    o.frequency.exponentialRampToValueAtTime(300, at + 0.04);
    g.gain.setValueAtTime(0.025, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g);
    g.connect(this.musicGain);
    o.start(at);
    o.stop(at + 0.06);
  }
}
