// Early Bird sound. Everything is synthesised here with WebAudio: no files, no libraries.
//
//   audio.unlock()                 inside the first tap (safe to call on every tap)
//   audio.event(ev, ctx)           one simulation event -> sound. ctx = { side, mine, x }
//   audio.ui(name)                 interface sounds
//   audio.music(track)             menu | calm | battle | final | win | lose | null
//   audio.intensity(0..1)          extra layers of the current track
//   audio.settings.set({ music, sfx })
//
// ui() knows: tap open close select error buy upgrade ready join leave countdown go cash gift, every bird id (its call)
// and every worm id. Other names are silent. Emotes 0..11: giggle, wow, aww, raspberry, yay, hmm, uh-oh, snore, kiss,
// grumble, bleh, woohoo.
//
// Every sound is a small "patch": a function that builds a WebAudio graph at a given time on any context. After the
// first tap the patches are rendered in the background into buffers, so a voice in a battle is one buffer player and
// never a pile of oscillators. Until its buffer is ready a patch simply runs live. Music is a sequencer that writes
// notes ahead on the audio clock. Hear everything: tools/audiotest.html. Measure everything: tools/audiotest.mjs.

const RATE = 32000;                                                       // sample rate of everything rendered ahead: 16 kHz of treble, a third less memory
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const db = (d) => Math.pow(10, d / 20);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midi = (s) => {                                                    // 'f#5' -> 78, 'bb3' -> 58
  const m = /^([a-g])([#b]*)(-?\d)$/.exec(s);
  if (!m) throw new Error('bad note ' + s);
  let n = STEP[m[1]] + 12 * (+m[3] + 1);
  for (const c of m[2]) n += c === '#' ? 1 : -1;
  return n;
};
const nz = (s) => hz(midi(s));
const rng = (a) => () => {                                               // small seeded generator, so renders repeat
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const link = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };

// ------------------------------------------------------------------ curves
// A curve is a number or [v0, t1, v1, t2, v2, ...], seconds from the start of the sound.
// Pitches and filters glide in even musical steps. Levels rise straight and fall like a real decay.
function glide(p, t, c, k = 1) {
  if (typeof c === 'number') { p.setValueAtTime(c * k, t); return; }
  p.setValueAtTime(c[0] * k, t);
  for (let i = 1; i < c.length; i += 2) p.exponentialRampToValueAtTime(c[i + 1] * k, t + c[i]);
}
function level(p, t, c, a = 1) {                                         // returns the length
  let v = c[0] * a, at = 0;
  p.setValueAtTime(v, t);
  for (let i = 1; i < c.length; i += 2) {
    at = c[i];
    const n = c[i + 1] * a;
    if (n >= v || v <= 0) p.linearRampToValueAtTime(n, t + at);
    else if (n > 0) p.exponentialRampToValueAtTime(n, t + at);
    else { p.exponentialRampToValueAtTime(v * 0.001, t + at); p.linearRampToValueAtTime(0, t + at + 0.004); }
    v = n;
  }
  return at + 0.006;
}

// ------------------------------------------------------------------ shared raw material
const pools = {};
function pool(rate) {                                                    // noise tables, one set per sample rate
  if (pools[rate]) return pools[rate];
  const r = rng(77), n = Math.floor(rate * 2), white = new Float32Array(n), wob = new Float32Array(n);
  for (let i = 0; i < n; i++) white[i] = r() * 2 - 1;
  const pts = 64, v = Array.from({ length: pts }, () => r() * 2 - 1);     // smooth random movement: 32 bends a second
  for (let i = 0; i < n; i++) {
    const x = (i / n) * pts, a = Math.floor(x), f = x - a, s = f * f * (3 - 2 * f);
    wob[i] = v[a % pts] * (1 - s) + v[(a + 1) % pts] * s;
  }
  return (pools[rate] = { white, wob, bufs: new Map() });
}
const pulse = (d, n = 36) => Array.from({ length: n }, (_, i) => (2 / ((i + 1) * Math.PI)) * Math.sin((i + 1) * Math.PI * d));
const WAVES = {
  nasal: pulse(0.12), reedy: pulse(0.24), hollow: pulse(0.42, 24),
  whistle: [1, 0.05, 0.02], ocarina: [1, 0.14, 0.09, 0.02, 0.015],
  squeeze: [1, 0.55, 0.62, 0.3, 0.32, 0.16, 0.12, 0.08, 0.05, 0.03],
  bassoon: [0.45, 0.8, 1, 0.8, 0.5, 0.3, 0.24, 0.15, 0.1, 0.06, 0.05, 0.03],
  tuba: [1, 0.75, 0.5, 0.3, 0.17, 0.1, 0.05, 0.03],
  choir: [1, 0.35, 0.2, 0.06, 0.08, 0.04],
};
const waveCache = new WeakMap(), curveCache = {};
const tanh = (k) => {
  if (curveCache[k]) return curveCache[k];
  const c = new Float32Array(2049);
  for (let i = 0; i < 2049; i++) c[i] = Math.tanh((i / 1024 - 1) * k) / Math.tanh(k);
  return (curveCache[k] = c);
};

// ------------------------------------------------------------------ the synth
// One Kit = one place to build a sound: a context, an output and a random stream.
class Kit {
  constructor(ctx, out, seed = 1) { this.c = ctx; this.out = out; this.r = rng(seed); this.p = pool(RATE); }
  rr(a, b) { return a + (b - a) * this.r(); }
  buf(name) {
    let b = this.p.bufs.get(name);
    if (!b) { const d = this.p[name]; b = this.c.createBuffer(1, d.length, RATE); b.getChannelData(0).set(d); this.p.bufs.set(name, b); }
    return b;
  }
  gain(v) { const g = this.c.createGain(); g.gain.value = v; return g; }
  filt(t, [type, f, q = 0.7]) { const b = this.c.createBiquadFilter(); b.type = type; b.Q.value = q; glide(b.frequency, t, f); return b; }
  drive(k) { const s = this.c.createWaveShaper(); s.curve = tanh(k); s.oversample = '2x'; return s; }
  src(w, f, t) {
    const o = this.c.createOscillator();
    if (WAVES[w]) {
      let m = waveCache.get(this.c); if (!m) waveCache.set(this.c, m = {});
      if (!m[w]) { const h = WAVES[w], im = new Float32Array(h.length + 1); im.set(h, 1); m[w] = this.c.createPeriodicWave(new Float32Array(h.length + 1), im); }
      o.setPeriodicWave(m[w]);
    } else o.type = w;
    glide(o.frequency, t, f);
    return o;
  }
  noise(name, rate = 1) { const s = this.c.createBufferSource(); s.buffer = this.buf(name); s.loop = true; s.playbackRate.value = rate; return s; }
  go(s, t, d) { if (s.loop) s.start(t, this.r() * 1.9); else s.start(t); s.stop(t + d); }
  // movement on any parameter. kind 'wob' = smooth random, otherwise a waveform. rate in Hz.
  lfo(t, d, param, kind, rate, depth, wait = 0) {
    const g = this.gain(0), s = kind === 'wob' ? this.noise('wob', rate / 32) : this.src(kind, rate, t);
    level(g.gain, t, wait ? [0, wait, 0, wait * 2, depth] : [depth]);
    s.connect(g); g.connect(param); this.go(s, t, d);
  }
  // source -> [am] -> [filters] -> [drive] -> level -> out
  run(t, s, o) {
    const g = this.gain(0), d = level(g.gain, t, o.g, o.a ?? 1);
    let n = s;
    if (o.am) { const [kind, rate, depth] = o.am, m = this.gain(1 - depth / 2); this.lfo(t, d, m.gain, kind, rate, depth / 2); n = link(n, m); }
    if (o.fl) for (const f of Array.isArray(o.fl[0]) ? o.fl : [o.fl]) n = link(n, this.filt(t, f));
    if (o.drive) n = link(n, this.drive(o.drive));
    link(n, g, o.to || this.out);
    if (s.start) this.go(s, t, d);
    return d;
  }
  osc(t, w, f, o) {                                                      // o.vib = [Hz, cents, wait, kind]   o.fm = [Hz curve, depth in Hz]
    if (f > this.c.sampleRate * 0.46) return;                            // too high for anybody
    const s = this.src(w, f, t), d = this.run(t, s, o);
    if (o.vib) this.lfo(t, d, s.detune, o.vib[3] || 'sine', o.vib[0], o.vib[1], o.vib[2]);
    if (o.fm) { const m = this.src('sine', o.fm[0], t), g = this.gain(0); level(g.gain, t, [].concat(o.fm[1])); m.connect(g); g.connect(s.frequency); this.go(m, t, d); }
    if (o.fuzz) { const m = this.noise('white'), g = this.gain(o.fuzz); m.connect(g); g.connect(s.frequency); this.go(m, t, d); }
  }
  hiss(t, o) { const s = this.noise('white', o.rate || 1); this.run(t, s, o); }
  // a throat: a buzzing source and some breath through moving resonances v = [[Hz curve, level, Q], ...]
  voice(t, f, o) {
    const inp = this.gain(1), sum = this.gain(1), s = this.src(o.w || 'nasal', f, t);
    const d = this.run(t, sum, { ...o, am: null, fl: o.post });
    let n = s;
    if (o.am) { const [kind, rate, depth] = o.am, m = this.gain(1 - depth / 2); this.lfo(t, d, m.gain, kind, rate, depth / 2); n = link(n, m); }
    link(n, inp);
    if (o.br) { const h = this.noise('white'), g = this.gain(0); level(g.gain, t, [].concat(o.br)); link(h, g, inp); this.go(h, t, d); }
    for (const [fc, lv, q = 5] of o.v) link(inp, this.filt(t, ['bandpass', fc, q]), this.gain(lv), sum);
    if (o.dry) link(inp, this.gain(o.dry), sum);
    if (o.vib) this.lfo(t, d, s.detune, o.vib[3] || 'sine', o.vib[0], o.vib[1], o.vib[2]);
    this.go(s, t, d);
  }

  // ---- foley building blocks
  puff(t, f, q, d, a, at = 0.002) { this.hiss(t, { fl: ['bandpass', f, q], g: [0, at, 1, d, 0], a }); }
  tick(t, f, a, d = 0.006) { this.hiss(t, { fl: ['highpass', f], g: [0, 0.0006, 1, d, 0], a }); }
  thud(t, f0, f1, d, a) { this.osc(t, 'sine', [f0, d * 0.6, f1], { g: [0, 0.003, 1, d, 0], a }); }
  drop(t, f0, f1, d, a) { this.osc(t, 'sine', [f0, d * 0.75, f1], { g: [0, 0.004, 1, d * 0.4, 0.6, d, 0], a }); }                    // a bubble: pitch flips up
  knock(t, f, a, d = 0.05) { this.osc(t, 'sine', [f * 1.06, 0.01, f], { g: [0, 0.001, 1, d, 0], a }); this.osc(t, 'sine', f * 1.73, { g: [0, 0.001, 0.6, d * 0.55, 0], a }); this.tick(t, 2500, a * 0.5, 0.005); }   // wood
  bar(t, f, a, d = 0.35) {                                                                                                             // marimba bar
    this.osc(t, 'sine', f, { g: [0, 0.002, 1, d, 0], a }); this.osc(t, 'sine', f * 3.93, { g: [0, 0.001, 0.3, d * 0.3, 0], a });
    this.osc(t, 'sine', f * 9.2, { g: [0, 0.001, 0.09, 0.03, 0], a }); this.hiss(t, { fl: ['lowpass', 1800], g: [0, 0.001, 0.25, 0.012, 0], a });
  }
  ding(t, f, a, d = 0.5) { for (const [k, lv, l] of [[1, 1, 1], [2.756, 0.42, 0.5], [5.404, 0.2, 0.22]]) this.osc(t, 'sine', f * k, { g: [0, 0.0015, lv, d * l, 0], a }); }   // little bell
  coin(t, a, k = 1) {                                                                                                                  // one coin landing on others
    const b = this.rr(2700, 3500) * k;
    for (const [m, lv, l] of [[1, 0.8, 0.16], [1.31, 0.55, 0.12], [1.87, 0.7, 0.1], [2.43, 0.35, 0.07]]) this.osc(t, 'sine', b * m * this.rr(0.98, 1.02), { g: [0, 0.0008, lv, l * this.rr(0.8, 1.3), 0], a });
    this.tick(t, 5000, a * 0.6, 0.004);
  }
  tweet(t, f, d, a, w = 'whistle') { this.osc(t, w, f, { g: [0, Math.min(0.012, d * 0.2), 1, d * 0.7, 0.7, d, 0], a }); }               // one whistled chirp
  toot(t, d, f, a, o = {}) {                                                                                                           // the noble fart
    const { bend = [1.25, 0.04, 1, d * 0.7, 0.85, d, 0.6], wet = 0.35, flap = 21 } = o;
    this.voice(t, bend.map((v, i) => (i % 2 ? v : v * f)), {
      w: 'reedy', v: [[[f * 3, d, f * 2.2], 1, 2.4], [[700, d, 480], 0.8, 3], [1450, 0.35, 3]], dry: 0.12, br: wet,
      vib: [30, 170, 0, 'wob'], g: [0, 0.008, 1, d * 0.75, 0.75, d, 0], am: ['wob', flap, 0.75], drive: 2.2, a,
    });
  }
  splat(t, d, a, f = 1) { this.hiss(t, { fl: ['bandpass', [2100 * f, d * 0.3, 950 * f, d, 380 * f], 1], am: ['wob', this.rr(30, 46), 0.9], g: [0, 0.004, 1, d * 0.35, 0.45, d, 0], a }); }
  whoosh(t, d, f, q, a, peak = 0.4) { this.hiss(t, { fl: ['bandpass', [f[0], d * peak, f[1], d, f[2]], q], g: [0, d * peak, 1, d, 0], a }); }
  crumble(t, d, n, f, a) { for (let i = 0; i < n; i++) this.puff(t + d * Math.pow(this.r(), 1.4), f * this.rr(0.5, 1.7), 2.5, this.rr(0.006, 0.022), a * this.rr(0.3, 1), 0.001); }
  boom(t, d, a, f = 1) {
    this.hiss(t, { fl: ['lowpass', [3200 * f, d * 0.12, 900 * f, d, 130 * f], 0.6], g: [0, 0.004, 1, d * 0.25, 0.42, d, 0], a, drive: 2.5 });
    this.osc(t, 'sine', [170 * f, d * 0.25, 62 * f, d, 38 * f], { g: [0, 0.004, 1, d * 0.8, 0], a: a * 0.9, drive: 2 });
    this.osc(t, 'triangle', [420 * f, d * 0.2, 130 * f], { g: [0, 0.003, 0.5, d * 0.3, 0], a });
  }
  // dinosaurs: half roar, half honk. s = size, 1 for a tier 5. hk = how much goose is in it
  roar(t, d, a, s = 1, open = 1, hk = 1) {
    const f = 92 / s, h = f * 4.7, q = d * 0.16, bus = this.gain(1), out = this.gain(a);
    link(bus, this.drive(2.2), this.filt(t, ['highpass', 90]), out, this.out);
    const env = [0, d * 0.06, 0.55, d * 0.2, 1, d * 0.62, 0.8, d, 0];
    const v = [[[430 * open, d * 0.22, 860 * open, d * 0.6, 700 * open, d, 300], 1, 3], [[1050, d * 0.22, 1650 * open, d * 0.6, 1300, d, 700], 0.8, 4], [[2300, d * 0.3, 2900, d, 1900], 0.4, 5]];
    this.voice(t, [f * 0.75, d * 0.2, f * 1.45, d * 0.6, f * 1.2, d, f * 0.6], { w: 'nasal', v, dry: 0.15, br: 0.28, vib: [24, 180, 0, 'wob'], am: ['sawtooth', 27 / Math.sqrt(s), 0.7], g: env, to: bus, a: 1.5 });
    this.voice(t, [f * 1.52, d * 0.2, f * 2.9, d * 0.55, f * 2.3, d, f * 1.1], { w: 'reedy', v, vib: [19, 140, 0, 'wob'], am: ['wob', 60, 0.6], g: env, to: bus, a: 1 });
    this.osc(t, 'sine', [f * 0.9, d * 0.3, f, d, f * 0.55], { g: [0, d * 0.1, 0.5, d, 0], to: bus });
    if (hk) this.voice(t + d * 0.1, [h * 0.58, q * 0.5, h * 0.62, q, h, d * 0.5, h * 1.06, d * 0.72, h * 0.94, d * 0.86, h * 0.5], {
      w: 'nasal', v: [[[560, q, 1050, d * 0.7, 980, d * 0.86, 520], 1.25, 4], [[1400, q, 2200, d * 0.86, 1300], 0.9, 5], [3300, 0.3, 6]], dry: 0.12, br: 0.06,
      am: ['sawtooth', 62, 0.35], vib: [23, 50, 0, 'wob'], g: [0, 0.015, 0.7, q, 0.65, q + 0.02, 1, d * 0.7, 0.85, d * 0.86, 0], to: bus, a: 1.5 * hk,
    });
  }
  // a real string: a burst of noise runs round a loop and gets softer on every lap. ring = seconds to silence
  pluck(t, f, d, a, { ring = 1, soft = 0.45, cut = 0.5, body = 0 } = {}) {
    const key = ['s', f.toFixed(1), d, ring, soft, cut].join(), sr = RATE; let b = this.p.bufs.get(key);
    if (!b) {
      b = this.c.createBuffer(1, Math.floor(d * sr), sr); const x = b.getChannelData(0), P = sr / f, N = Math.floor(P - soft - 0.1), fr = P - soft - N, c = (1 - fr) / (1 + fr), g = Math.pow(10, (-3 * P) / (sr * ring)), e = new Float32Array(N), l = new Float32Array(N), r = rng(Math.round(f * 7)), q = Math.max(1, Math.floor(N * 0.18));
      let lp = 0, top = 1e-6, z = 0, ax = 0, ay = 0; for (let i = 0; i < N; i++) { lp += (r() * 2 - 1 - lp) * cut; e[i] = lp; } for (let i = 0; i < N; i++) { l[i] = e[i] - e[(i + N - q) % N]; top = Math.max(top, Math.abs(l[i])); }
      for (let i = 0, p = 0; i < x.length; i++) { const y = l[p], s = g * ((1 - soft) * y + soft * z); x[i] = y / top; z = y; ay = c * (s - ay) + ax; ax = s; l[p] = ay; if (++p === N) p = 0; }
      this.p.bufs.set(key, b);
    }
    for (const [fl, k] of body ? [[['highpass', 140], 1], [['bandpass', body, 2], 0.8]] : [[['highpass', 60], 1]]) { const s = this.c.createBufferSource(); s.buffer = b; this.run(t, s, { fl, g: [0, 0.0008, 1, d * 0.75, 0.8, d - 0.01, 0], a: a * k }); }
  }
}

// ------------------------------------------------------------------ effects
// name: { d: seconds, n: variants, v: importance 1..5, f(k, t, i) }
// Optional: gap = shortest time between two starts, max = voices of this sound at once,
// jit = random detune in cents, tone: 1 = tuned, follows the key of the music, rv = room.
const C5 = nz('c5'), E5 = nz('e5'), G5 = nz('g5'), C6 = nz('c6'), D6 = nz('d6'), E6 = nz('e6'), G6 = nz('g6'), A6 = nz('a6'), C7 = nz('c7'), E7 = nz('e7');
const SFX = {
  // ---- interface
  tap: { d: 0.12, n: 2, v: 2, gap: 0.04, jit: 40, f(k, t) { k.drop(t, 560, 980, 0.055, 0.7); k.puff(t, 2600, 0.9, 0.012, 0.2); } },
  open: { d: 0.4, v: 2, tone: 1, f(k, t) { k.whoosh(t, 0.16, [700, 2200, 3200], 1.2, 0.35, 0.6); k.bar(t + 0.02, G5, 0.6, 0.18); k.bar(t + 0.09, C6, 0.7, 0.26); } },
  close: { d: 0.4, v: 2, tone: 1, f(k, t) { k.whoosh(t, 0.16, [2600, 1500, 600], 1.2, 0.35, 0.3); k.bar(t + 0.01, C6, 0.6, 0.16); k.bar(t + 0.08, G5, 0.65, 0.24); } },
  select: { d: 0.32, v: 2, tone: 1, gap: 0.05, f(k, t) { k.bar(t, C6, 0.7, 0.2); k.bar(t + 0.012, E6, 0.35, 0.16); } },
  error: { d: 0.42, v: 3, gap: 0.25, max: 1, f(k, t) {                                                                                          // "nuh-uh"
    const v = (a) => [[a, 1, 4], [1150, 0.6, 5], [2500, 0.2, 6]];
    k.voice(t, [235, 0.05, 215, 0.12, 200], { w: 'reedy', v: v([350, 0.05, 620, 0.12, 560]), g: [0, 0.012, 1, 0.09, 0.8, 0.125, 0], br: 0.1 });
    k.voice(t + 0.17, [180, 0.06, 168, 0.2, 140], { w: 'reedy', v: v([600, 0.2, 480]), g: [0, 0.01, 1, 0.12, 0.8, 0.21, 0], br: 0.1 });
    k.knock(t, 210, 0.4, 0.07); k.knock(t + 0.17, 165, 0.4, 0.09);
  } },
  buy: { d: 0.4, v: 3, tone: 1, gap: 0.05, f(k, t) { k.tick(t, 1800, 0.5, 0.012); k.tick(t + 0.035, 2600, 0.5, 0.01); k.bar(t + 0.03, G5, 0.5, 0.12); k.bar(t + 0.085, D6, 0.6, 0.2); k.coin(t + 0.09, 0.22); } },
  upgrade: { d: 0.9, v: 3, tone: 1, gap: 0.1, rv: 0.2, f(k, t) { [G5, C6, E6, G6].forEach((f, i) => { k.bar(t + i * 0.055, f, 0.55, 0.3); k.ding(t + i * 0.055 + 0.01, f * 2, 0.1, 0.4); }); k.whoosh(t, 0.34, [600, 2600, 5200], 1.3, 0.25, 0.75); } },
  ready: { d: 0.5, v: 3, tone: 1, rv: 0.2, f(k, t) { k.tweet(t, [E6 * 0.85, 0.05, E6, 0.1, E6 * 1.02], 0.11, 0.6); k.tweet(t + 0.14, [G6 * 0.84, 0.05, G6, 0.16, G6 * 0.97], 0.2, 0.7); k.bar(t, C5, 0.35, 0.2); k.bar(t + 0.14, G5, 0.35, 0.3); } },
  join: { d: 0.7, v: 3, tone: 1, rv: 0.25, f(k, t) { k.drop(t, 300, 640, 0.08, 0.5); [C6, E6, G6].forEach((f, i) => k.tweet(t + 0.06 + i * 0.09, [f * 0.88, 0.04, f, 0.11, f * (i === 2 ? 1.04 : 0.98)], i === 2 ? 0.26 : 0.1, 0.55)); k.bar(t + 0.24, C5, 0.4, 0.3); k.bar(t + 0.24, E5, 0.3, 0.3); } },
  leave: { d: 0.7, v: 3, tone: 1, rv: 0.25, f(k, t) { [G5, E5, C5].forEach((f, i) => k.tweet(t + i * 0.12, [f * 1.06, 0.05, f, 0.14, f * (i === 2 ? 0.88 : 0.97)], i === 2 ? 0.3 : 0.13, 0.55, 'ocarina')); k.whoosh(t + 0.26, 0.24, [1800, 900, 400], 1, 0.16, 0.3); } },
  countdown: { d: 0.45, v: 3, tone: 1, rv: 0.15, f(k, t) { k.knock(t, 820, 0.5, 0.05); k.bar(t, C5, 0.7, 0.34); k.bar(t, C5 * 2, 0.22, 0.2); } },
  go: { d: 2.4, v: 4, tone: 1, rv: 0.25, f(k, t) { [C5, E5, G5, C6, E6].forEach((f, i) => k.bar(t + i * 0.012, f, 0.5, 0.6)); k.knock(t, 1640, 0.4, 0.05); k.whoosh(t, 0.3, [500, 2400, 5000], 1, 0.3, 0.7); crow(k, t + 0.2, 0.62, 1.06); } },
  cash: { d: 0.85, v: 3, tone: 1, gap: 0.08, f(k, t) { k.puff(t, 1700, 1.2, 0.03, 0.5); k.tick(t + 0.03, 2800, 0.5, 0.02); k.thud(t, 260, 150, 0.05, 0.5); k.ding(t + 0.085, C7, 0.45, 0.6); k.ding(t + 0.085, E7, 0.3, 0.5); for (let i = 0; i < 4; i++) k.coin(t + 0.12 + i * 0.05 + k.rr(0, 0.02), 0.28 - i * 0.04); } },
  gift: { d: 0.95, v: 3, tone: 1, rv: 0.3, f(k, t) { ['c6', 'd6', 'e6', 'g6', 'a6', 'c7'].forEach((n, i) => k.ding(t + i * 0.042, nz(n), 0.3 + i * 0.03, 0.4)); k.whoosh(t, 0.3, [900, 3500, 6000], 1.5, 0.25, 0.8); k.coin(t + 0.3, 0.3); k.bar(t + 0.26, C5, 0.4, 0.3); k.bar(t + 0.26, G5, 0.3, 0.3); } },
  emote: { d: 0.6, n: 12, v: 3, gap: 0.12, max: 2, f(k, t, i) {
    const say = (t, f, d, v, o) => k.voice(t, f, { w: 'reedy', v, g: [0, 0.02, 1, d * 0.75, 0.8, d, 0], br: 0.12, ...o });
    k.drop(t, 380, 900, 0.05, 0.35);
    if (i === 0) for (let j = 0; j < 4; j++) say(t + 0.02 + j * 0.105, [470 - j * 18, 0.04, 520 - j * 22, 0.08, 420 - j * 20], 0.08, [[[500, 0.05, 820], 1, 4], [1900, 0.5, 5], [3000, 0.2, 5]], { br: 0.5 });                    // hehehe
    if (i === 1) say(t + 0.02, [300, 0.16, 560, 0.34, 420, 0.42, 380], 0.42, [[[380, 0.16, 760, 0.42, 360], 1, 4], [[780, 0.16, 1250, 0.42, 700], 0.7, 5], [2600, 0.12, 5]], { vib: [6, 25, 0.15] });                             // wow
    if (i === 2) say(t + 0.02, [520, 0.1, 500, 0.45, 300], 0.45, [[[820, 0.45, 520], 1, 4], [[1250, 0.45, 850], 0.7, 5], [2500, 0.12, 5]], { vib: [7, 40, 0.1] });                                                                // aww
    if (i === 3) k.toot(t + 0.02, 0.42, 150, 0.9, { bend: [1.1, 0.06, 1, 0.2, 1.25, 0.3, 0.95, 0.42, 0.8], wet: 0.8, flap: 34 });                                                                                                   // pffft
    if (i === 4) say(t + 0.02, [380, 0.07, 620, 0.32, 720, 0.4, 640], 0.4, [[[320, 0.08, 850, 0.4, 700], 1, 4], [[2300, 0.08, 1750, 0.4, 2100], 0.6, 5], [3000, 0.2, 5]], { vib: [8, 40, 0.1] });                               // yay
    if (i === 5) say(t + 0.02, [300, 0.12, 250, 0.38, 430], 0.38, [[330, 1, 5], [1100, 0.12, 5], [2300, 0.06, 5]], { w: 'choir', br: 0.05 });                                                                                     // hmm?
    if (i === 6) { say(t + 0.02, [420, 0.05, 470, 0.14, 440], 0.15, [[600, 1, 4], [1250, 0.7, 5], [2600, 0.2, 5]]); say(t + 0.22, [340, 0.08, 330, 0.3, 285], 0.32, [[[560, 0.1, 470, 0.3, 360], 1, 4], [[1050, 0.3, 780], 0.7, 5], [2500, 0.12, 5]]); }   // uh-oh
    if (i === 7) { k.hiss(t + 0.02, { fl: ['bandpass', [500, 0.25, 1300], 2.5], am: ['sawtooth', 28, 0.9], g: [0, 0.08, 0.9, 0.26, 0] }); k.tweet(t + 0.32, [900, 0.2, 520], 0.24, 0.3); }                                                                    // snore
    if (i === 8) { k.drop(t + 0.02, 700, 1700, 0.07, 0.9); k.puff(t + 0.06, 2600, 1.5, 0.05, 0.6); say(t + 0.12, [420, 0.12, 620, 0.34, 520], 0.36, [[[420, 0.12, 860, 0.34, 700], 1, 4], [[900, 0.12, 1300], 0.7, 5], [2700, 0.12, 5]], { vib: [7, 30, 0.1] }); }   // mwah
    if (i === 9) say(t + 0.02, [150, 0.2, 190, 0.45, 130], 0.48, [[[450, 0.2, 700, 0.45, 420], 1, 3], [[1100, 0.45, 900], 0.7, 4], [2300, 0.2, 5]], { am: ['sawtooth', 34, 0.85], br: 0.4, drive: 2 });                                                            // grrr
    if (i === 10) for (let j = 0; j < 3; j++) say(t + 0.02 + j * 0.15, [430 + j * 40, 0.05, 530 + j * 40, 0.11, 400 + j * 40], 0.12, [[[480, 0.05, 860], 1, 4], [[1900, 0.1, 1400], 0.6, 5], [2900, 0.2, 5]], { am: ['square', 32, 0.7] });                       // bleh bleh bleh
    if (i === 11) { say(t + 0.02, [400, 0.1, 620, 0.2, 560], 0.2, [[[320, 0.1, 480], 1, 4], [820, 0.5, 4], [2400, 0.12, 5]]); say(t + 0.23, [500, 0.1, 860, 0.3, 640], 0.34, [[[420, 0.1, 620], 1, 4], [900, 0.5, 4], [2500, 0.12, 5]], { vib: [8, 30, 0.1] }); }      // woohoo
  } },

  // ---- birds shooting. Quiet and tiny: they happen all the time
  sEgg: { d: 0.16, n: 3, v: 1, gap: 0.07, max: 2, jit: 80, f(k, t) { k.drop(t, 300, 620, 0.07, 0.8); k.puff(t, 1100, 1, 0.03, 0.45); } },
  sBomb: { d: 0.32, n: 2, v: 1, gap: 0.12, max: 2, jit: 60, f(k, t) { k.thud(t, 330, 95, 0.16, 0.9); k.whoosh(t, 0.2, [350, 900, 260], 1.6, 0.8, 0.2); k.tick(t, 1500, 0.3, 0.012); } },
  sNeedle: { d: 0.09, n: 3, v: 1, gap: 0.07, max: 2, jit: 90, f(k, t) { k.osc(t, 'triangle', [3300, 0.03, 1700, 0.05, 1250], { g: [0, 0.001, 0.7, 0.05, 0] }); k.tick(t, 4000, 0.35, 0.008); } },
  sDart: { d: 0.26, n: 3, v: 2, gap: 0.1, max: 2, jit: 60, f(k, t) {                                                                                 // thwip
    k.knock(t, 430, 0.35, 0.035); k.hiss(t + 0.004, { fl: ['bandpass', [1300, 0.045, 5200, 0.13, 2600], 2.2], g: [0, 0.012, 1, 0.045, 0.55, 0.13, 0] });
    k.osc(t + 0.01, 'sine', [700, 0.05, 2300, 0.08, 1700], { g: [0, 0.01, 0.35, 0.08, 0] }); k.osc(t + 0.05, 'triangle', [190, 0.12, 170], { g: [0, 0.004, 0.3, 0.12, 0], vib: [38, 90], fl: ['highpass', 260] });
  } },
  sTalon: { d: 0.2, n: 3, v: 1, gap: 0.09, max: 2, jit: 70, f(k, t) { k.hiss(t, { fl: ['bandpass', [900, 0.05, 3600, 0.14, 1500], 1.6], g: [0, 0.04, 1, 0.14, 0] }); k.osc(t + 0.02, 'sine', [1900, 0.09, 900], { g: [0, 0.015, 0.22, 0.09, 0] }); } },
  sSnow: { d: 0.18, n: 3, v: 1, gap: 0.08, max: 2, jit: 70, f(k, t) { k.puff(t, 520, 0.8, 0.09, 1, 0.012); k.puff(t, 2600, 0.7, 0.05, 0.22, 0.01); k.thud(t, 260, 150, 0.06, 0.4); } },
  sIcicle: { d: 0.26, n: 3, v: 1, gap: 0.08, max: 2, jit: 70, f(k, t) { k.ding(t, k.rr(2300, 2800), 0.35, 0.2); k.hiss(t, { fl: ['bandpass', [2200, 0.06, 5200, 0.12, 3400], 2], g: [0, 0.03, 0.6, 0.12, 0] }); } },
  sRoll: { d: 0.8, n: 2, v: 2, gap: 0.3, max: 1, f(k, t) { k.hiss(t, { fl: [['lowpass', [320, 0.3, 700, 0.75, 380], 0.8], ['highpass', 90]], am: ['sine', 9, 0.7], g: [0, 0.1, 1, 0.45, 0.8, 0.76, 0] }); k.crumble(t, 0.7, 16, 1300, 0.4); k.puff(t, 700, 0.8, 0.12, 0.6, 0.02); } },
  sFire: { d: 0.36, n: 3, v: 1, gap: 0.1, max: 2, jit: 60, f(k, t) { k.hiss(t, { fl: ['bandpass', [420, 0.07, 1300, 0.32, 420], 0.8], am: ['wob', 24, 0.6], g: [0, 0.03, 1, 0.12, 0.5, 0.33, 0] }); k.thud(t, 300, 110, 0.12, 0.4); } },
  sFlame: { d: 0.44, n: 4, v: 1, gap: 0.16, max: 2, jit: 60, f(k, t) { k.hiss(t, { fl: ['bandpass', [500, 0.1, 1000, 0.4, 600], 0.6], am: ['wob', 34, 0.8], g: [0, 0.07, 1, 0.24, 0.8, 0.4, 0] }); k.crumble(t + 0.05, 0.3, 5, 2600, 0.35); } },
  sWater: { d: 0.24, n: 4, v: 1, gap: 0.09, max: 2, jit: 70, f(k, t) { k.hiss(t, { fl: ['bandpass', [900, 0.05, 2400, 0.2, 1500], 1.2], am: ['wob', 60, 0.8], g: [0, 0.015, 1, 0.08, 0.5, 0.2, 0] }); k.drop(t + 0.02, k.rr(380, 480), 900, 0.06, 0.45); k.drop(t + 0.09, 600, k.rr(1100, 1500), 0.04, 0.25); } },
  sWave: { d: 1.15, n: 1, v: 2, gap: 0.4, max: 1, f(k, t) { k.hiss(t, { fl: ['bandpass', [300, 0.4, 1500, 1.1, 500], 0.5], am: ['wob', 14, 0.45], g: [0, 0.35, 1, 0.65, 0.7, 1.1, 0] }); k.hiss(t, { fl: ['lowpass', [260, 0.4, 600, 1.1, 200]], g: [0, 0.3, 0.9, 1.05, 0] }); for (let i = 0; i < 9; i++) k.drop(t + 0.35 + k.r() * 0.6, k.rr(400, 900), k.rr(900, 1700), 0.05, 0.16); } },
  sSplinter: { d: 0.16, n: 3, v: 1, gap: 0.08, max: 2, jit: 80, f(k, t) { k.knock(t, k.rr(900, 1150), 0.5, 0.03); k.crumble(t + 0.004, 0.05, 5, 3000, 0.5); k.hiss(t, { fl: ['bandpass', [1500, 0.05, 4200], 1.8], g: [0, 0.02, 0.4, 0.07, 0] }); } },
  sSaw: { d: 0.44, n: 2, v: 2, gap: 0.14, max: 1, jit: 40, f(k, t) { k.osc(t, 'sawtooth', [230, 0.08, 480, 0.4, 340], { fl: ['bandpass', [1400, 0.1, 2700, 0.4, 1900], 1.4], am: ['square', 46, 0.6], g: [0, 0.02, 0.8, 0.2, 0.5, 0.4, 0], fuzz: 60 }); k.osc(t, 'sine', [2100, 0.1, 2900, 0.4, 2300], { g: [0, 0.02, 0.14, 0.4, 0], vib: [23, 60] }); k.whoosh(t, 0.36, [900, 3000, 1500], 1.6, 0.5, 0.3); } },
  sHeart: { d: 0.3, n: 2, v: 1, gap: 0.12, max: 2, tone: 1, rv: 0.2, f(k, t) { k.tweet(t, [E5, 0.05, G5, 0.14, G5], 0.15, 0.6, 'ocarina'); k.tweet(t + 0.05, [G5, 0.05, C6, 0.16, C6], 0.17, 0.5, 'ocarina'); } },
  sCoin: { d: 0.3, n: 3, v: 1, gap: 0.09, max: 2, jit: 90, f(k, t) { k.coin(t, 0.7, 0.9); k.osc(t, 'sine', [1500, 0.08, 2500], { g: [0, 0.01, 0.16, 0.08, 0] }); } },
  sPoop: { d: 0.26, n: 4, v: 1, gap: 0.1, max: 2, jit: 90, f(k, t, i) { k.toot(t, k.rr(0.07, 0.15), [150, 210, 120, 175][i], 0.8, { bend: [1, 0.05, i % 2 ? 1.5 : 0.8, 0.15, i % 2 ? 1.7 : 0.6], wet: 0.5 }); k.drop(t + 0.05, 260, 560, 0.06, 0.35); } },
  sWord: { d: 0.34, n: 5, v: 1, gap: 0.14, max: 2, jit: 60, f(k, t, i) {                                                                             // parrot trash talk: nonsense syllables
    const V = { a: [800, 1250], e: [520, 1900], i: [320, 2350], o: [500, 880], u: [350, 760] }, s = ['aeo', 'ui', 'oae', 'iu', 'eoa'][i];
    [...s].forEach((c, j) => { const f0 = k.rr(330, 520), d = 0.26 / s.length; k.voice(t + j * d, [f0 * 0.85, d * 0.3, f0 * 1.1, d, f0 * 0.8], { w: 'nasal', v: [[[V[c][0] * 0.6, d * 0.35, V[c][0]], 1, 4], [V[c][1], 0.8, 6], [3200, 0.3, 6]], am: ['square', 70, 0.35], g: [0, 0.008, 1, d * 0.6, 0.8, d * 0.95, 0], br: 0.15 }); });
  } },
  sHook: { d: 0.4, n: 2, v: 2, gap: 0.15, max: 2, jit: 50, f(k, t) { k.whoosh(t, 0.22, [600, 2400, 1200], 1.6, 0.7, 0.5); for (let i = 0; i < 5; i++) { const x = t + 0.03 + i * 0.032; k.osc(x, 'square', k.rr(1500, 2100), { fl: ['bandpass', 3100, 2], g: [0, 0.001, 0.3, 0.025, 0] }); k.tick(x, 3500, 0.25, 0.006); } k.ding(t + 0.2, 1370, 0.3, 0.16); } },
  sIce: { d: 0.5, n: 2, v: 1, gap: 0.3, max: 1, jit: 60, rv: 0.2, f(k, t) { k.hiss(t, { fl: ['bandpass', [1500, 0.2, 3800, 0.45, 2200], 0.9], g: [0, 0.14, 0.7, 0.45, 0] }); for (let i = 0; i < 4; i++) k.ding(t + i * 0.06, k.rr(2000, 3600), 0.12, 0.2); } },
  peck: { d: 0.3, n: 4, v: 1, gap: 0.17, max: 2, jit: 60, f(k, t, i) { const n = [4, 5, 4, 6][i], f = [1050, 980, 1150, 1080][i]; for (let j = 0; j < n; j++) { const x = t + j * k.rr(0.037, 0.043), a = 0.5 + 0.5 * Math.sin(((j + 1) / (n + 1)) * Math.PI); k.knock(x, f * (1 + j * 0.012), a, 0.034); k.thud(x, 420, 300, 0.02, a * 0.5); } } },

  // ---- hits. The quietest things in the game
  hit: { d: 0.08, n: 4, v: 1, gap: 0.05, max: 3, jit: 160, f(k, t) { k.puff(t, k.rr(700, 1100), 1.2, 0.03, 0.8); k.thud(t, 330, 170, 0.035, 0.7); } },
  hWet: { d: 0.1, n: 4, v: 1, gap: 0.06, max: 2, jit: 160, f(k, t) { k.drop(t, k.rr(320, 460), k.rr(700, 1000), 0.045, 0.7); k.splat(t, 0.05, 0.5, 0.8); } },
  hSpark: { d: 0.1, n: 4, v: 1, gap: 0.06, max: 2, jit: 120, f(k, t) { k.osc(t, 'sawtooth', [k.rr(1200, 2000), 0.03, 500], { fuzz: 900, fl: ['highpass', 700], g: [0, 0.001, 0.8, 0.045, 0] }); k.tick(t, 3500, 0.5, 0.01); } },
  hIce: { d: 0.14, n: 4, v: 1, gap: 0.06, max: 2, jit: 120, f(k, t) { k.ding(t, k.rr(2400, 3400), 0.5, 0.09); k.tick(t, 4500, 0.4, 0.008); } },
  hFire: { d: 0.12, n: 3, v: 1, gap: 0.08, max: 2, jit: 120, f(k, t) { k.puff(t, k.rr(900, 1500), 0.9, 0.07, 0.8, 0.006); k.crumble(t, 0.06, 3, 3200, 0.5); } },
  crit: { d: 0.3, n: 3, v: 2, gap: 0.12, max: 2, jit: 60, f(k, t) { k.tick(t, 1500, 1, 0.02); k.puff(t, 2100, 1, 0.07, 0.9); k.thud(t, 420, 95, 0.1, 0.9); k.ding(t + 0.01, 1900, 0.22, 0.2); k.osc(t, 'sawtooth', [1900, 0.05, 300], { fl: ['lowpass', 3500], g: [0, 0.001, 0.25, 0.05, 0] }); } },

  // ---- splashes: the six elements
  yolk: { d: 0.34, n: 4, v: 2, gap: 0.08, max: 3, jit: 90, f(k, t) {
    for (let j = 0; j < 3; j++) k.tick(t + j * 0.01 + k.r() * 0.004, k.rr(2600, 4200), 0.55 - j * 0.12, 0.011);
    k.splat(t + 0.016, k.rr(0.16, 0.22), 1); k.thud(t + 0.012, 250, 95, 0.08, 0.6); k.drop(t + k.rr(0.12, 0.17), k.rr(260, 340), k.rr(560, 720), 0.07, 0.22);
  } },
  poop: { d: 0.52, n: 6, v: 2, gap: 0.1, max: 3, jit: 90, f(k, t, i) {
    if (i === 0) { k.puff(t, 900, 1, 0.03, 0.6); k.drop(t + 0.012, 240, 720, 0.11, 1); k.splat(t + 0.03, 0.12, 0.35, 0.6); }                                  // plop
    if (i === 1) { k.toot(t, 0.13, 115, 0.7, { wet: 0.7 }); k.splat(t + 0.1, 0.22, 0.9, 0.7); k.thud(t + 0.1, 220, 80, 0.09, 0.6); }                             // splort
    if (i === 2) { k.drop(t, 420, 1050, 0.07, 0.8); k.puff(t, 1400, 1, 0.02, 0.4); k.drop(t + 0.13, 230, 640, 0.12, 1); k.splat(t + 0.14, 0.1, 0.3, 0.5); }      // plip plop
    if (i === 3) { k.hiss(t, { fl: ['bandpass', [420, 0.09, 1500, 0.2, 500, 0.3, 900], 6], am: ['wob', 55, 0.9], g: [0, 0.02, 1, 0.18, 0.8, 0.3, 0], a: 1.6 }); k.drop(t + 0.24, 260, 700, 0.09, 0.8); }   // squelch
    if (i === 4) { k.toot(t, 0.15, 165, 0.7, { bend: [1, 0.06, 1.1, 0.15, 1.75], wet: 0.25, flap: 30 }); k.drop(t + 0.18, 230, 760, 0.12, 1); k.splat(t + 0.19, 0.1, 0.35, 0.6); }                              // toot, plop
    if (i === 5) { k.splat(t, 0.28, 1, 0.6); k.thud(t, 200, 70, 0.12, 0.8); for (let j = 0; j < 3; j++) k.drop(t + 0.14 + j * 0.085, 330 - j * 40, 760 - j * 90, 0.06, 0.4 - j * 0.09); }                     // big one with drips
  } },
  fire: { d: 0.62, n: 3, v: 2, gap: 0.12, max: 2, jit: 70, rv: 0.1, f(k, t) {
    k.hiss(t, { fl: ['bandpass', [280, 0.09, 1250, 0.55, 330], 0.65], am: ['wob', 17, 0.65], g: [0, 0.05, 1, 0.17, 0.55, 0.56, 0] });
    k.hiss(t, { fl: ['lowpass', [350, 0.1, 800, 0.5, 180]], g: [0, 0.03, 0.8, 0.46, 0] }); k.crumble(t + 0.05, 0.42, 9, 2600, 0.5);
  } },
  water: { d: 0.62, n: 4, v: 2, gap: 0.1, max: 3, jit: 80, rv: 0.1, f(k, t) {
    k.puff(t, 1500, 0.5, 0.035, 0.9); k.hiss(t + 0.01, { fl: ['bandpass', [750, 0.08, 2100, 0.42, 1300], 0.8], am: ['wob', 38, 0.6], g: [0, 0.03, 0.9, 0.12, 0.42, 0.42, 0] });
    k.thud(t, 300, 110, 0.09, 0.5); for (let j = 0; j < 7; j++) k.drop(t + 0.06 + 0.36 * k.r(), k.rr(420, 950), k.rr(1000, 2100), k.rr(0.03, 0.055), k.rr(0.12, 0.34));
  } },
  ice: { d: 0.62, n: 3, v: 2, gap: 0.1, max: 2, jit: 50, rv: 0.25, tone: 1, f(k, t) {
    const s = ['c7', 'd7', 'e7', 'g7', 'a7', 'g6', 'a6']; for (let j = 0; j < 6; j++) k.ding(t + j * k.rr(0.026, 0.045), nz(s[Math.floor(k.r() * 7)]), 0.42 - j * 0.045, k.rr(0.16, 0.3));
    k.crumble(t, 0.14, 9, 5200, 0.5); k.puff(t, 3200, 0.7, 0.05, 0.4);
  } },
  zap: { d: 0.36, n: 4, v: 2, gap: 0.09, max: 2, jit: 90, f(k, t) {
    k.osc(t, 'sawtooth', [k.rr(340, 460), 0.05, 190, 0.28, 120], { fuzz: 1500, fl: [['highpass', 480], ['lowpass', 5200]], am: ['square', k.rr(92, 116), 0.8], g: [0, 0.002, 1, 0.06, 0.5, 0.13, 0.7, 0.28, 0] });
    k.osc(t, 'square', [2900, 0.04, 900, 0.07, 1900, 0.14, 420], { fl: ['lowpass', 4200], g: [0, 0.001, 0.4, 0.14, 0] }); k.tick(t, 2800, 0.9, 0.014); k.crumble(t + 0.05, 0.2, 7, 4200, 0.5);
  } },
  plain: { d: 0.22, n: 3, v: 2, gap: 0.08, max: 2, jit: 100, f(k, t) { k.puff(t, 650, 0.7, 0.08, 1, 0.004); k.thud(t, 280, 90, 0.12, 0.9); k.crumble(t, 0.1, 4, 1500, 0.3); } },

  // ---- worms
  pop: { d: 0.2, n: 6, v: 2, gap: 0.042, max: 5, jit: 170, f(k, t, i) { const f = [430, 520, 380, 610, 470, 560][i]; k.drop(t, f, f * 2.6, 0.06, 1); k.tick(t, 1800, 0.4, 0.007); k.splat(t + 0.004, 0.07, 0.42, 1.1); if (i % 3 === 0) k.drop(t + 0.055, f * 1.5, f * 3, 0.035, 0.3); } },
  popJelly: { d: 0.42, n: 2, v: 2, gap: 0.1, max: 2, jit: 100, f(k, t) { k.drop(t, 330, 900, 0.06, 0.9); k.osc(t + 0.03, 'triangle', [420, 0.12, 520, 0.36, 380], { vib: [15, 330], g: [0, 0.008, 0.6, 0.36, 0] }); k.splat(t, 0.09, 0.4, 1); } },
  popBig: { d: 0.95, n: 2, v: 4, gap: 0.2, max: 2, rv: 0.2, f(k, t) { k.boom(t, 0.4, 0.45, 1.2); k.splat(t, 0.42, 1, 0.7); k.drop(t + 0.02, 120, 620, 0.2, 1); for (let j = 0; j < 8; j++) k.drop(t + 0.14 + j * 0.06 + k.r() * 0.03, k.rr(300, 700), k.rr(800, 1600), 0.05, 0.34 - j * 0.03); } },
  blast: { d: 1.15, n: 2, v: 4, gap: 0.12, max: 2, rv: 0.25, f(k, t) { k.boom(t, 0.85, 1); k.tick(t, 900, 0.8, 0.03); k.crumble(t + 0.08, 0.8, 24, 2400, 0.35); k.osc(t + 0.1, 'sine', [2600, 0.5, 700], { g: [0, 0.04, 0.1, 0.5, 0], vib: [11, 60] }); } },
  spawn: { d: 0.3, n: 4, v: 1, gap: 0.08, max: 2, jit: 130, f(k, t, i) { const f = [260, 310, 230, 350][i]; k.drop(t + 0.03, f, f * 2.3, 0.1, 0.9); k.crumble(t, 0.14, 7, 900, 0.6); k.puff(t, 480, 0.8, 0.09, 0.5, 0.02); } },
  spawnBig: { d: 1.25, n: 1, v: 4, gap: 0.5, max: 1, rv: 0.2, f(k, t) { k.hiss(t, { fl: ['lowpass', [180, 0.3, 700, 1.1, 200]], am: ['wob', 13, 0.7], g: [0, 0.2, 1, 0.5, 0.6, 1.1, 0] }); k.crumble(t, 0.8, 26, 900, 0.7); k.roar(t + 0.18, 0.95, 0.5, 1.35, 0.7, 0.2); } },
  bite: { d: 0.24, n: 6, v: 1, gap: 0.075, max: 3, jit: 140, f(k, t, i) {
    const crunch = (x, a) => { k.hiss(x, { fl: ['bandpass', k.rr(950, 1700), 1.3], am: ['wob', 120, 1], g: [0, 0.003, 1, 0.045, 0], a }); k.crumble(x, 0.035, 4, 2400, a * 0.7); k.thud(x, 230, 130, 0.035, a * 0.6); };
    crunch(t, 1); crunch(t + k.rr(0.085, 0.1), 0.75);
    if (i > 3) k.voice(t, [310, 0.06, 350, 0.17, 250], { w: 'reedy', v: [[[300, 0.05, 700, 0.17, 300], 1, 4], [[2100, 0.06, 1150, 0.17, 900], 0.5, 5]], g: [0, 0.02, 0.55, 0.13, 0.4, 0.18, 0] });                                      // nyom
  } },
  coin: { d: 0.26, n: 4, v: 1, gap: 0.09, max: 2, jit: 100, f(k, t, i) { k.coin(t, 0.7); if (i % 2) k.coin(t + 0.05, 0.45); } },
  coins: { d: 0.6, n: 3, v: 2, gap: 0.12, max: 2, jit: 60, f(k, t) { for (let j = 0; j < 7; j++) k.coin(t + j * 0.045 + k.r() * 0.03, 0.62 - j * 0.06, k.rr(0.85, 1.15)); } },
  gulp: { d: 0.9, n: 3, v: 3, gap: 0.2, max: 2, jit: 40, f(k, t, i) {
    k.hiss(t, { fl: ['bandpass', [350, 0.16, 1900], 3.5], g: [0, 0.13, 1, 0.17, 0], a: 1.2 }); k.puff(t + 0.17, 500, 1, 0.04, 0.8);                                                                                    // shloop
    k.osc(t + 0.21, 'sine', [520, 0.07, 190, 0.13, 260, 0.2, 120], { g: [0, 0.01, 1, 0.12, 0.7, 0.21, 0] }); k.voice(t + 0.21, [150, 0.2, 90], { v: [[[600, 0.2, 280], 1, 3], [900, 0.3, 4]], g: [0, 0.01, 0.6, 0.2, 0], br: 0.2 });   // gulp
    if (i === 2) k.voice(t + 0.5, [105, 0.1, 128, 0.3, 82], { w: 'reedy', v: [[[480, 0.1, 720, 0.3, 420], 1, 3], [[950, 0.3, 800], 0.7, 4], [2300, 0.15, 5]], am: ['wob', 60, 0.9], br: 0.5, g: [0, 0.02, 0.9, 0.24, 0.8, 0.32, 0], drive: 1.6 });    // excuse me
  } },
  eaten: { d: 1.35, n: 3, v: 4, gap: 0.2, max: 2, rv: 0.15, jit: 30, f(k, t, i) {                                                                              // the sad squawk
    const f = [760, 680, 850][i], sq = [[[1150, 0.3, 1000, 0.85, 700], 1, 4], [[2500, 0.3, 2200, 0.85, 1500], 0.7, 5], [3700, 0.25, 6]];
    k.voice(t, [f * 0.8, 0.05, f * 1.35, 0.16, f * 1.2, 0.3, f * 1.02, 0.5, f * 0.86, 0.72, f * 0.62, 0.9, f * 0.42], { v: sq, vib: [8.5, 95, 0.12], am: ['wob', 42, 0.55], br: [0.5, 0.1, 0.2, 0.9, 0.35], g: [0, 0.015, 1, 0.3, 0.9, 0.7, 0.6, 0.92, 0], drive: 1.5 });
    k.osc(t + 0.93, 'sine', [330, 0.08, 150, 0.12, 210, 0.18, 95], { g: [0, 0.01, 0.8, 0.12, 0.6, 0.19, 0] }); k.puff(t + 0.92, 480, 1, 0.05, 0.5);                                                     // gulp
    for (let j = 0; j < 6; j++) k.puff(t + 0.05 + j * 0.07, 1500, 0.8, 0.045, 0.16, 0.015);                                                                                                               // feathers
  } },
  nest: { d: 0.3, n: 4, v: 3, gap: 0.16, max: 2, jit: 70, f(k, t) { k.knock(t, k.rr(330, 420), 0.8, 0.07); k.crumble(t, 0.13, 10, 1700, 0.9); k.thud(t, 210, 90, 0.11, 0.8); } },
  nestBig: { d: 1.1, n: 2, v: 5, gap: 0.5, max: 1, rv: 0.2, f(k, t) {
    k.boom(t, 0.45, 0.7); k.crumble(t, 0.5, 34, 1500, 0.9); k.knock(t, 260, 0.9, 0.14); k.knock(t + 0.07, 340, 0.6, 0.1);
    for (const [j, f] of [[0, 520], [1, 560], [2, 900]]) k.voice(t + 0.26 + j * 0.15, [f * 0.8, 0.03, f, 0.09, f * 0.75, j === 2 ? 0.36 : 0.1, f * 0.6], { v: [[1050, 1, 4], [2300, 0.7, 5], [3500, 0.3, 6]], g: j === 2 ? [0, 0.01, 1, 0.16, 0.8, 0.38, 0] : [0, 0.006, 0.9, 0.1, 0], am: ['wob', 60, 0.5], br: 0.3 });   // bok bok bagawk!
  } },

  // ---- the goose. HA-ONK: a short low note that cracks up into a proud nasal one, and shuts like a door
  honk: { d: 0.62, n: 4, v: 4, gap: 0.12, max: 3, jit: 45, rv: 0.12, f(k, t, i) { honk(k, t, [1, 1.07, 0.93, 1][i], [0.32, 0.27, 0.36, 0.2][i], 1); if (i === 3) honk(k, t + 0.24, 1.09, 0.24, 0.85); } },
  honkBig: { d: 1.5, n: 2, v: 5, gap: 0.3, max: 2, rv: 0.4, f(k, t) { for (const [m, a] of [[0.74, 1], [0.935, 0.8], [1.11, 0.55]]) honk(k, t, m, 0.72, a); k.osc(t, 'sawtooth', [150, 0.06, 185, 0.7, 178], { fl: ['lowpass', 900], g: [0, 0.03, 0.6, 0.6, 0.5, 0.74, 0] }); honk(k, t + 0.86, 1, 0.2, 0.55); } },
};
function honk(k, t, m, d, a) {
  const f = 335 * m, g = 545 * m, c = 0.055, e = d - 0.05;
  k.hiss(t, { fl: ['bandpass', 1300 * m, 1.4], g: [0, 0.008, 0.5, 0.045, 0], a });                                                                                                                              // H
  k.voice(t, [f * 0.9, 0.02, f, c, f * 1.04, c + 0.008, g * 0.98, e * 0.6, g * 1.03, e, g * 0.9, d, g * 0.62], {
    w: 'nasal', v: [[[620 * m, c, 760 * m, c + 0.03, 1180 * m, e, 1080 * m, d, 600 * m], 1.25, 4.5], [[1500, c, 1700, c + 0.03, 2350, e, 2250, d, 1500], 0.9, 6], [3500, 0.35, 6]], dry: 0.1,
    am: ['sawtooth', 74 * m, 0.42], vib: [27, 45, 0, 'wob'], br: 0.12, g: [0, 0.01, 0.75, c, 0.7, c + 0.015, 1, e, 0.85, d, 0], drive: 2.6, a,
  });
}
function crow(k, t, s, m) {                                                                                                                                                                                     // cock-a-doodle-DOO. s = length, m = pitch
  const v = (a, b) => [[a, 1, 3.5], [b, 0.85, 4.5], [3300, 0.4, 5]], o = { dry: 0.12, br: 0.12, drive: 2 };
  const syl = (at, d, f, a, b, lv) => k.voice(t + at * s, f.map((x, i) => (i % 2 ? x * s : x * m)), { ...o, v: v(a, b), g: [0, 0.014, lv, d * s * 0.7, lv * 0.85, d * s, 0], am: ['wob', 60, 0.3] });
  syl(0, 0.17, [430, 0.05, 520, 0.17, 455], 900, 1900, 0.75);
  syl(0.21, 0.13, [560, 0.05, 640, 0.13, 600], 1050, 2000, 0.7);
  syl(0.37, 0.27, [640, 0.08, 850, 0.27, 760], [950, 0.2, 800], 1800, 0.9);
  k.voice(t + 0.68 * s, [640, 0.09, 960, 0.5, 1010, 0.8, 900, 1.05, 640, 1.2, 470].map((x, i) => (i % 2 ? x * s : x * m)), { ...o, v: v([850, 0.12 * s, 1250, 0.7 * s, 1050, 1.2 * s, 620], [1700, 0.12 * s, 2300, 1.2 * s, 1500]), vib: [11, 22, 0.3 * s], am: ['wob', 50, 0.35], g: [0, 0.03, 1, 0.75 * s, 0.9, 1.02 * s, 0.4, 1.22 * s, 0] });
}
// ---- one voice per bird: heard when it lands, is upgraded, fused or sold
const beak = (a, b, c = 3300) => [[a, 1, 4], [b, 0.8, 5], [c, 0.3, 6]];
Object.assign(SFX, {
  hen: { d: 0.62, n: 2, v: 3, gap: 0.1, max: 2, jit: 60, f(k, t, i) { for (const [at, f, d] of i ? [[0, 430, 0.07], [0.12, 450, 0.07], [0.24, 470, 0.26]] : [[0, 440, 0.08], [0.15, 460, 0.28]]) k.voice(t + at, d > 0.2 ? [f, 0.05, f * 1.2, 0.12, f * 1.75, d, f * 1.2] : [f * 0.9, 0.02, f * 1.1, d, f * 0.8], { v: beak([850, d, 1150], 2100), g: [0, 0.007, 1, d * 0.7, 0.75, d, 0], am: ['wob', 60, 0.5], br: 0.25, drive: 1.5 }); } },   // bok-bok-bagawk
  pigeon: { d: 0.75, n: 2, v: 3, gap: 0.1, max: 2, jit: 40, f(k, t) { for (const [at, f, d] of [[0, 330, 0.16], [0.2, 400, 0.34]]) k.voice(t + at, [f * 0.9, d * 0.35, f * 1.12, d, f * 0.92], { w: 'choir', v: [[f * 1.1, 1, 3], [820, 0.8, 4], [1500, 0.3, 4]], am: ['sine', 27, 0.8], g: [0, 0.03, 1, d * 0.75, 0.85, d, 0], br: 0.12, dry: 0.4 }); } },                                                                                      // crroo-coo
  woodpecker: { d: 0.62, n: 2, v: 3, gap: 0.1, max: 2, jit: 40, f(k, t) { for (let j = 0; j < 7; j++) k.knock(t + j * 0.036, 980 + j * 14, 0.45 + 0.07 * j, 0.032); k.voice(t + 0.31, [1500, 0.04, 2250, 0.1, 1850], { v: beak(1900, 3100, 4300), g: [0, 0.006, 0.8, 0.08, 0.6, 0.11, 0], br: 0.2 }); k.voice(t + 0.45, [1550, 0.04, 2350, 0.12, 1800], { v: beak(1900, 3100, 4300), g: [0, 0.006, 0.9, 0.09, 0.6, 0.13, 0], br: 0.2 }); } },
  hummingbird: { d: 0.55, n: 2, v: 3, gap: 0.1, max: 2, jit: 60, f(k, t) { k.osc(t, 'reedy', [170, 0.12, 215, 0.4, 190], { am: ['sine', 52, 0.9], fl: ['bandpass', 900, 0.8], g: [0, 0.06, 0.8, 0.3, 0.6, 0.45, 0] }); for (const [at, f] of [[0.08, 3300], [0.16, 3700], [0.24, 3400], [0.36, 3900]]) k.tweet(t + at, [f * 0.8, 0.02, f, 0.05, f * 0.7], 0.05, 0.32); } },
  owl: { d: 1.05, n: 2, v: 3, gap: 0.1, max: 2, jit: 30, rv: 0.2, f(k, t) { for (const [at, d, a] of [[0, 0.14, 0.8], [0.24, 0.12, 0.75], [0.42, 0.44, 1]]) k.voice(t + at, [330, d * 0.3, 392, d * 0.8, 372, d, 330], { w: 'choir', v: [[400, 1, 2.5], [780, 0.7, 4], [1250, 0.16, 4]], dry: 0.5, br: 0.16, g: [0, 0.03, a, d * 0.8, a * 0.8, d, 0], vib: [6, 16, 0.1] }); } },                                                                       // hoo, hoo-hooo
  goose: { d: 0.5, n: 2, v: 3, gap: 0.1, max: 2, jit: 50, f(k, t, i) { honk(k, t, i ? 1.12 : 1.02, 0.22, 0.9); honk(k, t + 0.24, i ? 1.2 : 1.1, 0.15, 0.55); } },
  dove: { d: 1.0, n: 2, v: 3, gap: 0.1, max: 2, jit: 30, rv: 0.25, f(k, t) { k.tweet(t, [440, 0.1, 523, 0.2, 660, 0.3, 560], 0.32, 0.8, 'ocarina'); k.tweet(t + 0.38, [523, 0.2, 500], 0.22, 0.65, 'ocarina'); k.tweet(t + 0.64, [523, 0.24, 494], 0.26, 0.6, 'ocarina'); k.puff(t, 900, 0.8, 0.3, 0.05, 0.1); } },
  penguin: { d: 0.6, n: 2, v: 3, gap: 0.1, max: 2, jit: 50, f(k, t) { for (const [at, d, f] of [[0, 0.17, 290], [0.22, 0.3, 310]]) k.voice(t + at, [f * 0.8, d * 0.3, f * 1.25, d, f * 0.75], { v: beak([700, d * 0.4, 1050, d, 700], 1700, 2700), am: ['sawtooth', 44, 0.7], g: [0, 0.012, 1, d * 0.75, 0.85, d, 0], br: 0.2, drive: 1.8 }); } },                                                                            // mwaaak
  firehawk: { d: 0.95, n: 2, v: 3, gap: 0.1, max: 2, jit: 40, rv: 0.2, f(k, t) { k.voice(t, [1500, 0.07, 2350, 0.25, 2200, 0.7, 1450], { w: 'reedy', v: [[[1900, 0.1, 2500, 0.7, 1600], 1, 3], [3600, 0.4, 5]], am: ['wob', 90, 0.6], br: 0.7, g: [0, 0.02, 1, 0.3, 0.8, 0.74, 0], drive: 1.6 }); k.crumble(t + 0.1, 0.5, 6, 2600, 0.2); } },                                                                          // kreeeaaar
  pelican: { d: 0.65, n: 2, v: 3, gap: 0.1, max: 2, jit: 50, f(k, t) { k.voice(t, [150, 0.06, 215, 0.3, 135], { v: [[[420, 0.08, 780, 0.3, 480], 1, 3], [[1100, 0.3, 900], 0.7, 4], [2200, 0.25, 5]], am: ['square', 36, 0.7], g: [0, 0.014, 1, 0.24, 0.8, 0.32, 0], br: 0.35, drive: 1.8 }); for (let j = 0; j < 4; j++) k.drop(t + 0.26 + j * 0.06, k.rr(380, 600), k.rr(900, 1300), 0.05, 0.3); } },
  magpie: { d: 0.55, n: 2, v: 3, gap: 0.1, max: 2, jit: 60, f(k, t) { for (let j = 0; j < 6; j++) k.voice(t + j * 0.068, [900, 0.015, 1250, 0.045, 850], { v: beak(1500, 2700, 4000), br: 1.4, g: [0, 0.004, 0.6 + 0.08 * j, 0.03, 0.6, 0.047, 0], drive: 1.6 }); k.coin(t + 0.42, 0.25); } },                                                                             // chak-chak-chak
  parrot: { d: 0.75, n: 2, v: 3, gap: 0.1, max: 2, jit: 50, f(k, t) { k.voice(t, [650, 0.05, 1150, 0.18, 1000, 0.25, 700], { v: beak([1200, 0.1, 1700, 0.25, 1200], 2700), am: ['square', 72, 0.6], br: 0.5, g: [0, 0.01, 1, 0.2, 0.8, 0.26, 0], drive: 1.8 }); k.voice(t + 0.33, [420, 0.09, 520, 0.16, 640, 0.32, 380], { v: [[[560, 0.1, 480, 0.3, 420], 1, 4], [[1900, 0.12, 1000, 0.3, 780], 0.8, 5], [3000, 0.35, 6]], g: [0, 0.012, 0.9, 0.24, 0.8, 0.33, 0], am: ['square', 72, 0.25], br: 0.1 }); } },   // rrawk! 'ello

  // ---- building and fixing
  place: { d: 0.3, n: 3, v: 3, gap: 0.08, max: 2, jit: 70, f(k, t) { k.drop(t, 230, 560, 0.09, 0.8); k.puff(t, 520, 0.7, 0.07, 0.9, 0.004); k.crumble(t + 0.01, 0.12, 6, 2300, 0.4); k.thud(t, 240, 100, 0.08, 0.6); } },
  flap: { d: 0.62, n: 3, v: 2, gap: 0.12, max: 2, jit: 60, f(k, t) { for (let j = 0; j < 6; j++) k.hiss(t + j * 0.088, { fl: ['bandpass', [480, 0.03, 1150, 0.075, 520], 0.9], g: [0, 0.022, 1 - j * 0.14, 0.078, 0] }); } },
  dino: { d: 1.9, v: 4, gap: 0.4, max: 1, tone: 1, rv: 0.35, f(k, t) {                                                                                        // ta-ta-TAAA
    const hit = (at, notes, d, a) => { for (const n of notes) for (const c of [-7, 7]) k.osc(t + at, 'squeeze', nz(n) * Math.pow(2, c / 1200), { fl: ['lowpass', [700, 0.05, 3400, d, 1100], 0.8], g: [0, 0.018, 0.22, d * 0.6, 0.16, d, 0], a }); k.thud(t + at, 190, 72, 0.2, 0.9 * a); };
    hit(0, ['c4', 'g4', 'c5'], 0.11, 0.8); hit(0.15, ['c4', 'g4', 'c5'], 0.11, 0.8); hit(0.3, ['eb4', 'bb4', 'eb5'], 0.2, 0.9); hit(0.55, ['c4', 'g4', 'c5', 'e5', 'g5'], 1.0, 1);
    for (const [j, n] of ['c6', 'e6', 'g6', 'c7'].entries()) k.ding(t + 0.57 + j * 0.05, nz(n), 0.2, 0.7);
  } },
  fuse: { d: 1.9, v: 4, gap: 0.4, max: 1, tone: 1, rv: 0.3, f(k, t) {                                                                                         // two birds spin into one
    for (const [w, s] of [['ocarina', 1], ['whistle', 1.5]]) k.osc(t, w, [220 * s, 0.8, 880 * s], { am: ['sine', 7 + 6 * s, 0.85], vib: [9 * s, 120], g: [0, 0.1, 0.4, 0.75, 0.6, 0.82, 0] });
    k.whoosh(t, 0.86, [300, 3600, 5000], 1.4, 0.7, 0.92); k.boom(t + 0.84, 0.4, 0.5, 1.4); k.drop(t + 0.84, 200, 980, 0.14, 0.9);
    ['c5', 'e5', 'g5', 'c6', 'e6', 'g6'].forEach((n, j) => { k.bar(t + 0.86 + j * 0.04, nz(n), 0.45, 0.6); k.ding(t + 0.9 + j * 0.05, nz(n) * 2, 0.12, 0.6); });
  } },
  mega: { d: 2.6, v: 5, gap: 0.6, max: 1, tone: 1, rv: 0.5, f(k, t) {                                                                                         // the bang before the biggest roar
    k.whoosh(t, 0.3, [250, 2600, 5200], 0.9, 1, 0.92); k.boom(t + 0.28, 1.2, 1, 0.8);
    for (const n of ['c3', 'g3', 'c4', 'eb4', 'g4', 'c5']) for (const c of [-9, 8]) k.osc(t + 0.28, 'squeeze', nz(n) * Math.pow(2, c / 1200), { fl: ['lowpass', [2600, 0.5, 1200, 1.6, 500], 0.8], g: [0, 0.01, 0.13, 0.6, 0.08, 1.7, 0] });
    for (let j = 0; j < 10; j++) k.ding(t + 0.34 + j * 0.07, nz(['c7', 'g6', 'eb7', 'c6', 'g7'][j % 5]), 0.09, 0.6);
  } },
  heal: { d: 0.55, n: 3, v: 1, gap: 0.7, max: 1, tone: 1, rv: 0.3, f(k, t, i) { const n = [['e5', 'g5'], ['g5', 'c6'], ['c5', 'e5']][i]; k.tweet(t, [nz(n[0]) * 0.97, 0.05, nz(n[0])], 0.24, 0.5, 'ocarina'); k.tweet(t + 0.09, [nz(n[1]) * 0.97, 0.05, nz(n[1])], 0.32, 0.5, 'ocarina'); k.ding(t + 0.1, nz(n[1]) * 2, 0.08, 0.3); } },
  healBig: { d: 1.2, v: 3, gap: 0.4, max: 1, tone: 1, rv: 0.35, f(k, t) { ['c5', 'e5', 'g5', 'c6', 'e6'].forEach((n, j) => { k.tweet(t + j * 0.06, [nz(n) * 0.97, 0.04, nz(n)], 0.6 - j * 0.04, 0.32, 'ocarina'); k.ding(t + j * 0.06, nz(n) * 2, 0.1, 0.5); }); k.whoosh(t, 0.5, [600, 2200, 4200], 1, 0.12, 0.8); } },
  healWorm: { d: 0.42, n: 3, v: 1, gap: 0.8, max: 1, jit: 60, f(k, t) { [330, 420, 540].forEach((f, j) => k.drop(t + j * 0.085, f, f * 1.7, 0.075, 0.7 - j * 0.1)); k.puff(t, 700, 1, 0.1, 0.15, 0.03); } },
  shield: { d: 0.55, n: 2, v: 2, gap: 0.3, max: 1, jit: 40, rv: 0.25, f(k, t) { k.hiss(t, { fl: ['bandpass', [500, 0.2, 2300, 0.45, 1500], 3.5], g: [0, 0.12, 1, 0.45, 0] }); k.tweet(t + 0.03, [392, 0.16, 784], 0.34, 0.4, 'ocarina'); k.tweet(t + 0.06, [588, 0.16, 1176], 0.34, 0.25, 'ocarina'); } },
  tape: { d: 0.42, n: 2, v: 2, gap: 0.25, max: 1, jit: 60, f(k, t) { k.osc(t, 'square', [70, 0.24, 210], { fl: ['bandpass', [1500, 0.24, 3800], 1.4], g: [0, 0.02, 0.8, 0.22, 1, 0.245, 0] }); k.puff(t, 3500, 1, 0.24, 0.3, 0.1); k.knock(t + 0.25, 1300, 0.9, 0.03); k.tick(t + 0.25, 2500, 0.8, 0.012); } },                                                                                                              // zzzip-clack
  nestUp: { d: 1.15, v: 3, gap: 0.3, max: 1, tone: 1, rv: 0.2, f(k, t) { for (const j of [0, 1, 2]) { k.knock(t + j * 0.12, 620 + j * 60, 0.8, 0.05); k.crumble(t + j * 0.12, 0.06, 4, 1800, 0.5); } ['g5', 'c6', 'e6'].forEach((n, j) => k.bar(t + 0.4 + j * 0.08, nz(n), 0.6, 0.45)); k.tweet(t + 0.6, [nz('g6') * 0.85, 0.05, nz('g6'), 0.2, nz('g6')], 0.24, 0.35); } },
  mutate: { d: 0.95, n: 3, v: 3, gap: 0.2, max: 1, f(k, t, i) {                                                                                               // bubbling potion, then something grew
    for (let j = 0; j < 6; j++) k.drop(t + j * 0.055 + k.r() * 0.02, k.rr(300, 460) * (1 + j * 0.08), k.rr(800, 1200), 0.05, 0.4);
    k.osc(t + 0.3, 'reedy', [110, 0.34, 330], { vib: [13, 260], fl: ['lowpass', [500, 0.34, 2400], 3], g: [0, 0.05, 0.8, 0.3, 0.9, 0.36, 0] });
    if (i === 0) { k.thud(t + 0.66, 260, 80, 0.16, 1); k.puff(t + 0.66, 500, 0.8, 0.08, 0.7); }
    if (i === 1) for (let j = 0; j < 3; j++) { k.knock(t + 0.64 + j * 0.07, 1500 + j * 200, 0.7, 0.025); k.tick(t + 0.64 + j * 0.07, 3000, 0.5); }
    if (i === 2) k.hiss(t + 0.62, { fl: ['bandpass', [500, 0.1, 1600, 0.24, 600], 5], am: ['wob', 50, 0.9], g: [0, 0.03, 1, 0.24, 0], a: 1.6 });
  } },
  steal: { d: 0.5, n: 3, v: 2, gap: 0.22, max: 1, jit: 50, f(k, t) { k.hiss(t, { fl: ['bandpass', [700, 0.06, 3400, 0.12, 1600], 1.8], g: [0, 0.05, 0.8, 0.12, 0] }); for (let j = 0; j < 3; j++) k.coin(t + 0.09 + j * 0.05, 0.6 - j * 0.1); k.tweet(t + 0.05, [1200, 0.06, 1900], 0.07, 0.2); } },
  boing: { d: 0.7, n: 2, v: 2, gap: 0.12, max: 2, jit: 90, f(k, t) { k.osc(t, 'reedy', [150, 0.06, 240, 0.6, 170], { vib: [17, 420], fl: ['bandpass', [700, 0.1, 1700, 0.6, 600], 2.5], g: [0, 0.004, 1, 0.6, 0] }); k.tick(t, 1500, 0.3, 0.01); } },

  // ---- bigger bangs and bites
  boom: { d: 0.8, n: 3, v: 3, gap: 0.12, max: 2, jit: 70, rv: 0.2, f(k, t) { k.boom(t, 0.5, 1, 1.15); k.crumble(t + 0.04, 0.4, 10, 1900, 0.35); } },
  boomPoop: { d: 1.0, n: 2, v: 3, gap: 0.16, max: 2, jit: 60, rv: 0.12, f(k, t) { k.boom(t, 0.45, 0.8, 1); k.splat(t + 0.03, 0.4, 1, 0.65); for (let j = 0; j < 6; j++) k.drop(t + 0.18 + j * 0.09 + k.r() * 0.04, k.rr(230, 420), k.rr(560, 900), 0.07, 0.5 - j * 0.06); } },
  chomp: { d: 0.45, n: 2, v: 3, gap: 0.2, max: 2, jit: 60, f(k, t) { k.knock(t, 520, 1, 0.05); k.puff(t, 1200, 0.9, 0.06, 1); k.thud(t, 300, 80, 0.12, 0.9); k.crumble(t + 0.01, 0.1, 9, 1800, 0.7); k.puff(t + 0.16, 700, 1, 0.06, 0.45, 0.01); } },
  burp: { d: 0.6, n: 2, v: 3, gap: 0.6, max: 1, jit: 50, f(k, t, i) { const f = i ? 92 : 112; k.voice(t, [f, 0.12, f * 1.3, 0.4, f * 0.75], { w: 'reedy', v: [[[420, 0.12, 760, 0.42, 380], 1, 3], [[900, 0.12, 1200, 0.42, 800], 0.7, 4], [2400, 0.2, 5]], am: ['wob', 60, 0.9], br: 0.5, g: [0, 0.02, 1, 0.34, 0.85, 0.44, 0], drive: 1.8 }); } },
  jingle: { d: 2.0, n: 2, v: 2, gap: 6, max: 1, tone: 1, rv: 0.2, f(k, t, i) {                                                                                // the earworm hums the theme of the game, slightly drunk
    const n = i ? ['e5', 'd#5', 'e5', 0, 'c5', 0, 'a5', 'e5'] : ['g5', 0, 'c6', 'e6', 0, 'd#6', 'e6', 'c6'];
    n.forEach((x, j) => { if (!x) return; const f = nz(x) / 2, d = j === 7 ? 0.34 : 0.17; k.voice(t + j * 0.2, [f * 0.94, 0.05, f, d, f * 0.98], { w: 'reedy', v: [[[500, 0.06, 900, d, 700], 1, 4], [[1500, 0.06, 1900, d, 1500], 0.7, 5], [2900, 0.2, 5]], vib: [7, 45], g: [0, 0.015, 0.9, d * 0.8, 0.7, d, 0], br: 0.05 }); k.ding(t + j * 0.2, f * 4, 0.12, 0.3); });
  } },

  // ---- dinosaurs
  roar: { d: 2.0, n: 3, v: 5, gap: 0.3, max: 2, jit: 40, rv: 0.3, f(k, t, i) { k.roar(t, [1.35, 1.5, 1.2][i], 1, [1, 1.12, 0.86][i], [1, 0.92, 1.1][i]); k.thud(t, 120, 50, 0.3, 0.5); } },
  roarMega: { d: 4.2, v: 5, gap: 1, max: 1, rv: 0.55, f(k, t) {
    k.roar(t, 2.7, 1, 1.55, 0.95); k.roar(t + 0.05, 2.4, 0.6, 1.1, 1.05, 0.6); k.boom(t, 1.4, 0.8, 0.7); k.roar(t + 2.35, 1.1, 0.4, 1.7, 0.8);
    k.hiss(t, { fl: [['lowpass', 420], ['highpass', 60]], am: ['wob', 11, 0.7], g: [0, 0.4, 0.8, 1.8, 0.5, 2.9, 0] }); k.crumble(t + 0.2, 2.2, 40, 800, 0.4);
  } },
  quake: { d: 3.2, v: 5, gap: 1, max: 1, rv: 0.25, f(k, t) {
    k.hiss(t, { fl: [['lowpass', [160, 0.6, 520, 2, 260], 1], ['highpass', 45]], am: ['wob', 12, 0.8], g: [0, 0.5, 1, 1.4, 0.9, 2.6, 0], a: 1.6, drive: 2 }); k.osc(t, 'triangle', [46, 1, 68, 2.4, 40], { vib: [9, 300, 0, 'wob'], g: [0, 0.4, 0.8, 1.6, 0.7, 2.5, 0], drive: 3 });
    k.crumble(t, 2.2, 90, 620, 0.9); k.crumble(t + 0.3, 1.6, 30, 1900, 0.3); for (let j = 0; j < 9; j++) k.knock(t + 0.25 + j * 0.13 + k.r() * 0.06, k.rr(260, 620), k.rr(0.2, 0.5), 0.05);
    k.boom(t + 1.0, 0.9, 0.8, 0.8); k.roar(t + 1.0, 1.5, 0.55, 1.6, 0.75, 0.2);
  } },

  // ---- powers
  sic: { d: 0.95, v: 4, gap: 0.4, max: 1, rv: 0.2, f(k, t) { k.tweet(t, [900, 0.12, 1850, 0.2, 1900], 0.22, 0.7); k.tweet(t + 0.27, [1250, 0.07, 2350, 0.2, 1150], 0.24, 0.8); k.puff(t, 2000, 2, 0.4, 0.06, 0.05); for (const j of [0, 1]) k.voice(t + 0.56 + j * 0.13, [240, 0.03, 330, 0.09, 210], { v: beak(800, 1500, 2600), am: ['sawtooth', 48, 0.8], g: [0, 0.008, 0.9, 0.1, 0], br: 0.4, drive: 2 }); } },
  rage: { d: 1.25, v: 4, gap: 0.4, max: 1, rv: 0.15, f(k, t) { for (let j = 0; j < 4; j++) { const f = [190, 235, 280, 330][j]; k.voice(t + j * 0.025, [f * 0.8, 0.25, f * 1.25, 0.8, f * 1.4, 0.95, f], { v: [[[600, 0.3, 950, 0.95, 800], 1, 3.5], [[1300, 0.3, 1900], 0.7, 5], [3000, 0.3, 5]], am: ['sawtooth', 31 + j * 3, 0.8], vib: [22, 160, 0, 'wob'], g: [0, 0.12, 0.5, 0.75, 0.6, 0.98, 0], br: 0.4, drive: 2 }); } k.whoosh(t, 0.9, [200, 1500, 700], 0.8, 0.6, 0.7); } },
  burrow: { d: 1.0, v: 4, gap: 0.4, max: 1, f(k, t) { k.osc(t, 'reedy', [620, 0.5, 90], { fl: ['lowpass', [2600, 0.5, 400], 2], vib: [14, 130], g: [0, 0.02, 0.8, 0.42, 0.6, 0.52, 0] }); k.crumble(t, 0.75, 42, 800, 1); k.hiss(t, { fl: ['bandpass', [900, 0.6, 260], 0.8], am: ['square', 15, 0.8], g: [0, 0.04, 0.7, 0.7, 0] }); k.drop(t + 0.7, 200, 480, 0.12, 0.6); } },
  mud: { d: 1.05, v: 4, gap: 0.4, max: 1, f(k, t) { k.splat(t, 0.4, 1, 0.5); k.thud(t, 200, 65, 0.16, 0.9); for (const [at, f, d] of [[0.2, 150, 0.16], [0.42, 190, 0.14], [0.6, 130, 0.2]]) { k.drop(t + at, f, f * 2.4, d, 0.9); k.hiss(t + at, { fl: ['bandpass', [500, d, 1700], 4], am: ['wob', 45, 0.8], g: [0, 0.02, 1.6, d, 0] }); } } },
  rooster: { d: 2.6, v: 5, gap: 0.6, max: 1, rv: 0.35, f(k, t) { crow(k, t, 1, 1); } },
  flyby: { d: 1.75, v: 4, gap: 0.4, max: 1, rv: 0.15, f(k, t) { for (let j = 0; j < 14; j++) k.hiss(t + j * 0.082 + k.r() * 0.02, { fl: ['bandpass', [420, 0.03, 1100, 0.07, 480], 0.9], g: [0, 0.02, 0.35 + 0.65 * Math.sin((j / 13) * Math.PI), 0.075, 0] }); k.osc(t + 0.3, 'whistle', [1900, 0.8, 520], { g: [0, 0.08, 0.4, 0.7, 0.32, 0.82, 0], vib: [6, 20] }); for (const [at, f] of [[0.05, 380], [0.32, 420], [0.55, 360]]) k.voice(t + at, [f, 0.06, f * 1.2, 0.16, f * 0.9], { w: 'choir', v: [[f, 1, 3], [820, 0.6, 4]], am: ['sine', 27, 0.8], g: [0, 0.03, 0.5, 0.17, 0] }); } },
  hug: { d: 1.7, v: 4, gap: 0.4, max: 1, tone: 1, rv: 0.4, f(k, t) { for (const [j, n] of ['c4', 'e4', 'g4', 'c5', 'e5'].entries()) { const f = nz(n); k.voice(t + j * 0.02, [f * 0.94, 0.14, f, 0.8, f, 1.15, f * 0.95], { w: 'choir', v: [[[500, 0.25, 850, 1.1, 480], 1, 2.5], [[900, 0.25, 1250, 1.1, 850], 0.8, 4], [2600, 0.12, 4]], dry: 0.25, br: 0.06, vib: [5.2, 18, 0.2], g: [0, 0.1, 0.5, 0.8, 0.45, 1.2, 0] }); } ['g5', 'c6', 'e6', 'g6'].forEach((n, j) => k.ding(t + 0.25 + j * 0.09, nz(n), 0.16, 0.6)); for (const at of [0.1, 0.3, 0.75, 0.95]) k.thud(t + at, 150, 80, 0.1, 0.4); } },   // awww
  barrage: { d: 1.75, n: 2, v: 4, gap: 0.6, max: 1, rv: 0.2, f(k, t, i) {                                                                                     // a silly war horn, then a hundred tiny war cries
    const f = i ? nz('a3') : nz('g3');
    for (const [at, m, d] of [[0, 1, 0.14], [0.2, 1.335, 0.42]]) k.voice(t + at, [f * m * 0.9, 0.04, f * m, d, f * m * 0.98], { w: 'reedy', v: [[600, 1, 2.2], [[1100, d * 0.4, 1500, d, 1100], 0.7, 4], [2600, 0.2, 5]], dry: 0.3, vib: [6, 25, 0.12], g: [0, 0.025, 1, d * 0.8, 0.8, d, 0], drive: 1.8 });
    for (let j = 0; j < 9; j++) { const q = k.rr(420, 820), d = k.rr(0.5, 0.75), x = t + 0.5 + k.r() * 0.14; k.voice(x, [q * 0.8, 0.1, q * 1.2, d, q * 1.05], { w: 'reedy', v: [[[500, 0.1, 950], 1, 4], [[2000, 0.1, 1600], 0.5, 5], [3000, 0.2, 5]], vib: [k.rr(6, 10), 60], g: [0, 0.05, 0.22, d * 0.7, 0.2, d, 0], br: 0.1 }); }
    for (let j = 0; j < 14; j++) k.thud(t + 0.5 + j * 0.06, k.rr(170, 260), 95, 0.05, 0.35);
  } },

  // ---- weather and big moments
  thunder: { d: 2.6, n: 2, v: 3, gap: 2, max: 1, rv: 0.4, f(k, t) { k.hiss(t, { fl: [['lowpass', [1400, 0.15, 500, 1.6, 170], 0.7], ['highpass', 70]], am: ['wob', 15, 0.8], g: [0, 0.05, 1, 0.35, 0.5, 0.6, 0.7, 2, 0], drive: 2 }); k.hiss(t + 0.02, { fl: ['bandpass', [2600, 0.2, 700], 0.6], am: ['wob', 60, 1], g: [0, 0.01, 0.4, 0.25, 0] }); } },
  loan: { d: 1.05, v: 5, gap: 0.6, max: 1, rv: 0.12, f(k, t) {                                                                                                 // uh-oh
    k.voice(t, [330, 0.05, 372, 0.17, 350], { w: 'reedy', v: [[[620, 0.06, 760, 0.17, 700], 1, 4], [1250, 0.8, 5], [2600, 0.22, 5]], g: [0, 0.008, 1, 0.13, 0.9, 0.18, 0], br: 0.1 });
    k.voice(t + 0.27, [300, 0.06, 282, 0.3, 262, 0.55, 225], { w: 'reedy', v: [[[620, 0.12, 500, 0.5, 340], 1, 4], [[1050, 0.15, 880, 0.5, 720], 0.8, 5], [2500, 0.14, 5]], g: [0, 0.01, 1, 0.38, 0.85, 0.58, 0], vib: [6, 25, 0.15], br: 0.06 });
  } },
  overtime: { d: 3.5, v: 5, gap: 3, max: 1, rv: 0.25, f(k, t) {                                                                                                // hand-cranked siren
    const f = [240, 0.7, 640, 0.95, 660, 1.45, 330, 2.1, 690, 2.35, 700, 3.15, 210], g = [0, 0.3, 0.8, 2.4, 0.9, 3.2, 0];
    k.osc(t, 'hollow', f, { g, fl: [['bandpass', [700, 0.8, 1300, 1.45, 800, 2.2, 1400, 3.1, 600], 0.7]], vib: [31, 18] }); k.osc(t, 'reedy', f.map((x, j) => (j % 2 ? x : x * 1.2)), { g, a: 0.45, fl: ['lowpass', 2600] });
    for (let j = 0; j < 4; j++) k.knock(t + 0.05 + j * 0.8, 1500, 0.3, 0.04);
  } },
  victory: { d: 3.0, v: 4, gap: 2, max: 1, rv: 0.3, f(k, t) {                                                                                                  // everybody cheers, confetti
    for (let j = 0; j < 10; j++) { const q = k.rr(330, 760), d = k.rr(0.8, 1.6), x = t + k.r() * 0.3; k.voice(x, [q * 0.8, 0.15, q * 1.25, d, q * 0.95], { w: 'reedy', v: [[[500, 0.12, 900], 1, 4], [[2100, 0.12, 1700], 0.55, 5], [3000, 0.2, 5]], vib: [k.rr(5, 8), 50], g: [0, 0.08, 0.2, d * 0.6, 0.18, d, 0], br: 0.15 }); }
    for (let j = 0; j < 14; j++) { const q = k.rr(1500, 2500); k.tweet(t + 0.3 + k.r() * 1.7, [q * 0.8, 0.04, q, 0.09, q * k.rr(0.8, 1.2)], k.rr(0.07, 0.14), 0.16); }
    for (let j = 0; j < 9; j++) { const x = t + 0.1 + j * 0.17 + k.r() * 0.08; k.drop(x, k.rr(350, 600), k.rr(1000, 1600), 0.05, 0.4); k.puff(x, 1800, 0.7, 0.05, 0.3); }
    for (let j = 0; j < 26; j++) k.puff(t + 0.2 + j * 0.075 + k.r() * 0.05, k.rr(1100, 1900), 1.2, 0.02, 0.3 * (1 - j / 34));                                    // clapping wings
  } },
  defeat: { d: 2.7, v: 4, gap: 2, max: 1, rv: 0.15, f(k, t) {                                                                                                   // a balloon that lost the will to live
    k.voice(t, [420, 0.15, 560, 0.5, 400, 0.8, 470, 1.2, 300, 1.55, 340, 1.9, 150], { w: 'reedy', v: [[[900, 1, 700, 1.9, 380], 1, 3], [[1900, 1.9, 900], 0.7, 4], [2900, 0.25, 5]], am: ['wob', 44, 0.75], vib: [11, 220, 0, 'wob'], br: 0.35, g: [0, 0.03, 0.9, 1.2, 0.8, 1.95, 0] });
    k.toot(t + 2.02, 0.12, 120, 0.5); k.toot(t + 2.2, 0.09, 100, 0.35); k.drop(t + 2.38, 230, 620, 0.12, 0.6);
  } },
});

// ---- the fifteen element combos: each flavour comes with the rising sting below
Object.assign(SFX, {
  methane: { d: 1.35, rv: 0.25, f(k, t) { k.toot(t, 0.24, 130, 0.9, { bend: [0.9, 0.1, 1, 0.24, 1.9], wet: 0.5, flap: 30 }); k.boom(t + 0.22, 0.75, 1, 0.95); k.crumble(t + 0.3, 0.6, 14, 2400, 0.35); k.toot(t + 0.95, 0.1, 190, 0.3); } },
  sewer: { d: 1.35, f(k, t) { k.hiss(t, { fl: ['bandpass', [1300, 0.3, 1000, 1.1, 330], 1.1], am: ['sine', 8, 0.6], g: [0, 0.05, 1, 0.6, 0.8, 1.15, 0] }); k.hiss(t, { fl: ['bandpass', [600, 1.1, 260], 5], am: ['wob', 30, 1], g: [0, 0.2, 1.4, 1.15, 0] }); for (let j = 0; j < 8; j++) k.drop(t + 0.35 + j * 0.1, 520 - j * 38, 980 - j * 85, 0.08, 0.45); } },   // flush
  popsicle: { d: 0.85, tone: 1, rv: 0.25, f(k, t) { k.drop(t, 240, 760, 0.11, 0.9); k.splat(t + 0.02, 0.1, 0.4, 0.6); ['e6', 'g6', 'c7', 'e7', 'g7'].forEach((n, j) => k.ding(t + 0.12 + j * 0.03, nz(n), 0.32, 0.25)); k.crumble(t + 0.1, 0.16, 12, 4800, 0.6); k.knock(t + 0.32, 1250, 0.8, 0.05); } },
  gasspark: { d: 0.95, f(k, t) { k.toot(t, 0.5, 140, 0.8, { bend: [1, 0.15, 1.2, 0.3, 0.9, 0.5, 1.3], wet: 0.4, flap: 26 }); for (const at of [0.06, 0.2, 0.27, 0.43]) k.osc(t + at, 'sawtooth', [700, 0.06, 260], { fuzz: 1700, fl: ['highpass', 700], g: [0, 0.002, 0.8, 0.07, 0] }); k.boom(t + 0.52, 0.3, 0.5, 1.5); } },
  rotten: { d: 1.15, f(k, t) { k.splat(t, 0.16, 0.7); k.toot(t + 0.08, 0.72, 118, 1, { bend: [1.3, 0.1, 1, 0.35, 1.12, 0.55, 0.85, 0.72, 0.55], wet: 0.8, flap: 17 }); k.drop(t + 0.86, 210, 560, 0.12, 0.6); } },
  fried: { d: 1.1, f(k, t) { k.splat(t, 0.12, 0.6); k.hiss(t + 0.03, { fl: [['highpass', 2300], ['lowpass', 7500]], am: ['wob', 90, 0.9], g: [0, 0.03, 0.8, 0.3, 0.55, 0.95, 0] }); k.crumble(t + 0.05, 0.8, 50, 3200, 0.8); k.hiss(t, { fl: ['bandpass', [400, 0.1, 1100, 0.4, 500], 0.7], g: [0, 0.05, 0.6, 0.4, 0] }); } },
  steam: { d: 1.15, f(k, t) { k.hiss(t, { fl: [['highpass', [900, 0.15, 2600]], ['lowpass', 8000]], g: [0, 0.02, 1, 0.3, 0.6, 0.95, 0] }); k.osc(t + 0.12, 'whistle', [1250, 0.3, 2100, 0.7, 2200, 0.85, 1500], { vib: [17, 40], g: [0, 0.2, 0.3, 0.6, 0.28, 0.85, 0] }); k.puff(t, 700, 0.7, 0.12, 0.6); } },                                                        // kettle
  meltdown: { d: 1.15, rv: 0.15, f(k, t) { k.tick(t, 1500, 1, 0.03); k.crumble(t, 0.12, 14, 2600, 0.9); k.osc(t + 0.05, 'triangle', [1500, 0.7, 170], { vib: [9, 90], g: [0, 0.03, 0.7, 0.55, 0.45, 0.72, 0] }); k.hiss(t + 0.05, { fl: ['bandpass', [2400, 0.7, 400], 1.2], g: [0, 0.04, 0.6, 0.7, 0] }); for (let j = 0; j < 4; j++) k.drop(t + 0.6 + j * 0.1, 420 - j * 50, 900 - j * 80, 0.06, 0.4); } },
  plasma: { d: 1.0, rv: 0.25, f(k, t) { k.osc(t, 'sawtooth', [2600, 0.22, 420, 0.4, 210], { fl: ['lowpass', [6000, 0.4, 1200], 2], vib: [44, 140], g: [0, 0.004, 0.8, 0.4, 0] }); k.osc(t, 'square', [1700, 0.25, 260], { fl: ['lowpass', 3200], g: [0, 0.004, 0.3, 0.3, 0] }); k.boom(t + 0.1, 0.5, 0.8, 1.3); } },
  frozen: { d: 1.05, tone: 1, rv: 0.35, f(k, t) { ['c6', 'e6', 'g6', 'b6', 'c7', 'e7', 'g7'].forEach((n, j) => k.ding(t + j * 0.032, nz(n), 0.34, 0.4)); k.hiss(t, { fl: ['bandpass', [1200, 0.25, 5600], 1.6], am: ['wob', 80, 0.9], g: [0, 0.2, 0.8, 0.3, 0] }); k.crumble(t + 0.05, 0.3, 26, 4600, 0.6); k.knock(t + 0.27, 900, 1, 0.07); k.thud(t + 0.27, 320, 110, 0.1, 0.7); } },
  conduct: { d: 1.05, f(k, t) { for (const [at, d, a] of [[0, 0.16, 1], [0.19, 0.12, 0.8], [0.35, 0.34, 0.9]]) k.osc(t + at, 'sawtooth', [420, 0.05, 200, d, 130], { fuzz: 1700, fl: [['highpass', 480], ['lowpass', 5200]], am: ['square', 100, 0.8], g: [0, 0.002, a, d * 0.7, a * 0.7, d, 0] }); k.tick(t, 2500, 0.9, 0.016); k.crumble(t, 0.65, 16, 4200, 0.5); for (let j = 0; j < 4; j++) k.drop(t + 0.1 + j * 0.13, k.rr(500, 800), k.rr(1300, 1900), 0.04, 0.25); } },
  poached: { d: 1.0, f(k, t) { k.splat(t, 0.14, 0.6); for (let j = 0; j < 16; j++) k.drop(t + 0.04 + j * 0.046 + k.r() * 0.02, k.rr(260, 620), k.rr(700, 1300), k.rr(0.04, 0.07), 0.55 - j * 0.02); k.hiss(t, { fl: ['bandpass', [500, 0.4, 900, 0.8, 600], 0.9], am: ['wob', 34, 0.9], g: [0, 0.1, 0.4, 0.8, 0] }); } },                                    // simmering
  superconduct: { d: 1.15, rv: 0.15, f(k, t) { k.tick(t, 2500, 1, 0.02); k.osc(t, 'sawtooth', [880, 0.1, 760, 0.85, 62], { fl: ['lowpass', [3600, 0.85, 420], 2], am: ['square', 24, 0.35], g: [0, 0.006, 0.8, 0.7, 0.6, 0.88, 0] }); k.ding(t, 2300, 0.4, 0.4); k.ding(t + 0.04, 2750, 0.3, 0.3); k.crumble(t, 0.2, 9, 4200, 0.6); } },                       // power cut
  froyolk: { d: 0.95, tone: 1, rv: 0.2, f(k, t) { k.splat(t, 0.16, 0.8); k.toot(t + 0.12, 0.3, 210, 0.45, { bend: [1, 0.15, 1.15, 0.3, 1.4], wet: 0.6, flap: 34 }); ['g6', 'c7', 'e7', 'g7'].forEach((n, j) => k.ding(t + 0.3 + j * 0.05, nz(n), 0.34, 0.35)); k.crumble(t + 0.28, 0.14, 8, 5000, 0.4); } },
  scrambled: { d: 1.05, f(k, t) { k.splat(t, 0.1, 0.5); k.osc(t, 'reedy', [330, 0.7, 520], { vib: [12, 700, 0, 'triangle'], fl: ['bandpass', [800, 0.35, 1900, 0.7, 900], 1.6], g: [0, 0.03, 0.8, 0.6, 0.7, 0.74, 0] }); for (let j = 0; j < 12; j++) k.tick(t + j * 0.06, 3200, 0.35, 0.012); k.osc(t + 0.72, 'reedy', [200, 0.05, 330, 0.24, 210], { vib: [21, 400], fl: ['bandpass', 1200, 2], g: [0, 0.005, 0.8, 0.26, 0] }); } },   // egg beater, boing
  sting: { d: 1.15, v: 4, gap: 0.07, max: 3, tone: 1, rv: 0.35, f(k, t) { [[0, 'c5', 0.7], [0.055, 'g5', 0.75], [0.11, 'c6', 1]].forEach(([at, n, a], j) => { k.bar(t + at, nz(n), 0.6 * a, 0.45); k.ding(t + at, nz(n) * 2, 0.24 * a, j === 2 ? 0.8 : 0.4); }); k.tweet(t + 0.11, [C6 * 0.9, 0.04, C6, 0.2, C6], 0.26, 0.24); } },
  bigCombo: { d: 1.7, v: 5, gap: 0.5, max: 1, tone: 1, rv: 0.4, f(k, t) { ['g5', 'c6', 'd6', 'e6', 'g6', 'c7'].forEach((n, j) => { k.bar(t + j * 0.045, nz(n), 0.5, 0.4); k.ding(t + j * 0.045, nz(n) * 2, 0.12, 0.7); }); for (const n of ['c4', 'g4', 'c5', 'e5']) for (const c of [-7, 7]) k.osc(t + 0.27, 'squeeze', nz(n) * Math.pow(2, c / 1200), { fl: ['lowpass', [900, 0.06, 3600, 0.8, 900], 0.8], g: [0, 0.015, 0.14, 0.4, 0.1, 0.9, 0] }); k.tweet(t + 0.3, [nz('e6') * 0.8, 0.07, nz('g6'), 0.4, nz('g6')], 0.5, 0.25); k.thud(t + 0.27, 190, 70, 0.22, 0.8); } },
});
for (const k of ['methane', 'sewer', 'popsicle', 'gasspark', 'rotten', 'fried', 'steam', 'meltdown', 'plasma', 'frozen', 'conduct', 'poached', 'superconduct', 'froyolk', 'scrambled']) Object.assign(SFX[k], { v: 4, gap: 0.14, max: 2, jit: 40, rx: 1 });
// a shower that loops without a seam: played between rain on and rain off
SFX.rain = { d: 4, v: 2, loop: 1, f(k, t) {
  k.hiss(t, { fl: [['highpass', 1100], ['lowpass', 7000, 0.4]], am: ['wob', 5, 0.3], g: [0.3, 4.2, 0.3] }); k.hiss(t, { fl: ['bandpass', 650, 0.6], g: [0.14, 4.2, 0.14] });
  for (let j = 0; j < 110; j++) k.puff(t + k.r() * 3.96, k.rr(1500, 5200), 4, k.rr(0.006, 0.02), k.rr(0.2, 0.9), 0.001);
  for (let j = 0; j < 26; j++) { const f = k.rr(700, 1500); k.drop(t + k.r() * 3.9, f, f * k.rr(1.4, 2.2), 0.035, k.rr(0.05, 0.2)); }
} };
// ---- the last few
Object.assign(SFX, {
  plink: { d: 0.36, v: 3, gap: 0.09, max: 3, tone: 1, rv: 0.1, f(k, t) { k.ding(t, C6, 0.5, 0.26); k.ding(t + 0.003, C6 * 2, 0.16, 0.16); k.coin(t, 0.14); } },                                          // my money
  duo: { d: 0.95, n: 2, v: 4, gap: 0.45, max: 1, tone: 1, rv: 0.2, f(k, t, i) {                                                                                                                   // two friends, one slap
    const a = i ? E6 : C6, b = i ? A6 : G6; k.tweet(t, [a * 0.85, 0.04, a, 0.09, a], 0.1, 0.4); k.tweet(t + 0.11, [b * 0.85, 0.04, b, 0.1, b], 0.13, 0.4); k.whoosh(t + 0.06, 0.38, [400, 2600, 4200], 1.2, 0.7, 0.9);
    k.puff(t + 0.43, 1600, 0.8, 0.05, 1); k.thud(t + 0.43, 320, 90, 0.12, 1); k.boom(t + 0.43, 0.28, 0.4, 1.4); for (const f of [C5, E5, G5, C6]) k.bar(t + 0.43, f, 0.35, 0.35);
  } },
  alarm: { d: 0.75, n: 2, v: 4, gap: 4.5, max: 1, jit: 50, rv: 0.12, f(k, t) { for (let j = 0; j < 5; j++) k.voice(t + j * 0.085, [1700, 0.015, 2300, 0.05, 1500], { v: beak(2300, 3400, 4600), br: 0.5, g: [0, 0.004, 0.9, 0.035, 0.7, 0.055, 0] }); k.tweet(t + 0.47, [2500, 0.05, 3300, 0.2, 2100], 0.22, 0.4); } },   // Mama Robin: get off my nest
  fallen: { d: 2.35, v: 5, gap: 0.5, max: 1, rv: 0.25, f(k, t) {                                                                                                                                   // something very big sits down for good
    k.roar(t, 0.8, 0.8, 1.2, 0.9); k.voice(t + 0.78, [520, 0.1, 570, 0.5, 300, 0.95, 120], { w: 'nasal', v: [[[1000, 0.9, 420], 1, 4], [[2100, 0.9, 900], 0.7, 5], [3200, 0.2, 6]], vib: [8, 90, 0.1], am: ['wob', 40, 0.5], br: 0.15, g: [0, 0.02, 0.9, 0.6, 0.8, 0.98, 0], drive: 1.5 });
    k.boom(t + 1.75, 0.45, 0.9, 0.9); k.crumble(t + 1.78, 0.3, 14, 1100, 0.5); k.drop(t + 1.86, 200, 640, 0.14, 0.7);
  } },
  dig: { d: 2.15, v: 4, gap: 0.6, max: 1, rv: 0.15, f(k, t) {                                                                                                                                      // a surprise tunnel: closer and closer for two seconds
    k.hiss(t, { fl: [['lowpass', [220, 1.9, 900], 0.9], ['highpass', 60]], am: ['wob', 14, 0.8], g: [0, 0.3, 0.4, 1.9, 1, 2.05, 0], drive: 2 }); k.osc(t, 'reedy', [90, 1.9, 260], { fl: ['lowpass', [500, 1.9, 1700], 2], vib: [13, 160], g: [0, 0.3, 0.25, 1.9, 0.6, 2.02, 0] });
    for (let j = 0, x = 0; x < 1.95; j++) { k.knock(t + x, 240 + j * 16, 0.35 + x * 0.25, 0.05); k.crumble(t + x, 0.06, 3, 1300, 0.4 + x * 0.2); x += 0.24 - x * 0.085; }
  } },
  erupt: { d: 1.05, v: 4, gap: 0.5, max: 1, jit: 40, rv: 0.2, f(k, t) {                                                                                                                            // and there they are
    k.boom(t, 0.45, 0.8, 1.1); k.drop(t, 160, 980, 0.16, 1); k.crumble(t + 0.02, 0.5, 22, 1500, 0.7); k.osc(t + 0.05, 'whistle', [500, 0.35, 2100], { g: [0, 0.03, 0.35, 0.3, 0.3, 0.38, 0], vib: [9, 40] });
    for (let j = 0; j < 4; j++) { const q = k.rr(480, 800); k.voice(t + 0.38 + j * 0.05, [q * 0.8, 0.08, q * 1.25, 0.3, q], { w: 'reedy', v: [[[500, 0.08, 950], 1, 4], [[2000, 0.1, 1600], 0.5, 5]], g: [0, 0.03, 0.3, 0.24, 0.26, 0.32, 0], br: 0.1 }); }
  } },
  fizz: { d: 0.6, n: 2, v: 1, gap: 0.3, max: 1, f(k, t) { k.hiss(t, { fl: ['bandpass', [5200, 0.5, 6800], 1.2], am: ['wob', 70, 0.9], g: [0, 0.03, 0.7, 0.4, 0.8, 0.55, 0] }); k.crumble(t, 0.5, 14, 4800, 0.6); } },        // lit fuse
});

// ------------------------------------------------------------------ the band
// Plucked, struck and blown instruments are patches too, baked at a few pitches or once per chord.
// Whistle, ocarina, kazoo and horn are played live: one oscillator per phrase that slides from note to note.
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], 6: [0, 4, 7, 9] };
const chord = (s) => { const m = /^([A-G][#b]?)(.*)$/.exec(s); return { r: midi(m[1].toLowerCase() + '1') % 12, iv: QUAL[m[2]] }; };
const voicing = (s, lo, n) => { const c = chord(s), out = []; for (let m = lo; out.length < n; m++) if (c.iv.includes((m - c.r + 144) % 12)) out.push(m); return out; };
const ALLCH = ['C', 'C7', 'A7', 'Dm', 'G7', 'F', 'Fm', 'D7', 'Am', 'E7', 'B7', 'Bb'];
const INS = {
  piz: { d: 0.55, m: [43, 47, 51, 55, 59, 63], rv: 0.1, f(k, t, m) { const f = hz(m); k.pluck(t, f, 0.5, 0.9, { ring: 0.5, soft: 0.42, cut: 0.34 }); k.osc(t, 'triangle', f, { g: [0, 0.003, 0.5, 0.2, 0], fl: ['lowpass', 900] }); k.puff(t, 320, 1, 0.02, 0.3); } },
  tub: { d: 0.42, m: [43, 47, 51, 55, 59], f(k, t, m) { const f = hz(m); k.osc(t, 'tuba', [f * 0.94, 0.028, f, 0.4, f * 0.985], { fl: [['lowpass', [800, 0.035, 2800, 0.3, 1000], 0.8], ['highpass', 130]], g: [0, 0.012, 1, 0.11, 0.66, 0.26, 0.45, 0.4, 0] }); k.puff(t, 420, 1, 0.045, 0.25, 0.008); } },
  bsn: { d: 0.32, m: [46, 51, 56, 61, 66], rv: 0.08, f(k, t, m) { const f = hz(m); k.voice(t, [f * 0.95, 0.022, f], { w: 'bassoon', v: [[470, 1, 1.8], [1150, 0.6, 3], [2500, 0.14, 4]], dry: 0.5, br: 0.04, g: [0, 0.011, 1, 0.13, 0.78, 0.29, 0] }); } },
  mar: { d: 0.55, m: [58, 63, 68, 73, 78, 83], rv: 0.14, f(k, t, m) { k.bar(t, hz(m), 0.9, 0.42); } },
  xyl: { d: 0.3, m: [66, 71, 76, 81, 86, 91], rv: 0.1, f(k, t, m) { const f = hz(m); k.osc(t, 'sine', f, { g: [0, 0.001, 0.9, 0.2, 0] }); k.osc(t, 'sine', f * 3, { g: [0, 0.001, 0.34, 0.09, 0] }); k.osc(t, 'sine', f * 6.1, { g: [0, 0.001, 0.12, 0.035, 0] }); k.tick(t, 3000, 0.18, 0.004); } },
  uke: { d: 0.85, ch: 2, rv: 0.1, f(k, t, s, up) { const n = voicing(s, 60, 4); if (up) n.reverse().pop(); n.forEach((m, j) => k.pluck(t + j * (up ? 0.009 : 0.014), hz(m), 0.75, up ? 0.42 : 0.5, { ring: up ? 0.5 : 0.8, soft: 0.4, cut: 0.5, body: 430 })); } },
  stb: { d: 0.2, ch: 1, rv: 0.1, f(k, t, s) { for (const m of voicing(s, 64, 3)) for (const c of [-6, 6]) k.osc(t, 'squeeze', hz(m + c / 100), { fl: ['lowpass', [1100, 0.02, 3000, 0.15, 1300], 0.7], g: [0, 0.007, 0.25, 0.07, 0.18, 0.15, 0] }); } },
  kick: { d: 0.22, n: 1, f(k, t) { k.thud(t, 190, 62, 0.15, 0.7); k.osc(t, 'triangle', [760, 0.025, 260, 0.06, 170], { g: [0, 0.001, 0.8, 0.07, 0] }); k.puff(t, 1500, 0.7, 0.014, 0.8); } },
  brush: { d: 0.2, n: 2, f(k, t) { k.hiss(t, { fl: ['bandpass', [2300, 0.1, 1700], 0.6], g: [0, 0.004, 1, 0.05, 0.35, 0.16, 0] }); k.thud(t, 260, 190, 0.05, 0.35); } },
  snare: { d: 0.22, n: 3, f(k, t) { k.hiss(t, { fl: [['highpass', 1300], ['lowpass', 7500]], g: [0, 0.001, 1, 0.045, 0.4, 0.16, 0] }); k.thud(t, 300, 185, 0.08, 0.9); k.tick(t, 2500, 0.5, 0.005); } },
  hat: { d: 0.06, n: 3, f(k, t) { k.hiss(t, { fl: ['highpass', 6800], g: [0, 0.001, 1, 0.035, 0] }); } },
  shak: { d: 0.1, n: 3, f(k, t) { k.hiss(t, { fl: ['bandpass', k.rr(5000, 5800), 1.1], g: [0, 0.02, 1, 0.05, 0.35, 0.085, 0] }); } },
  snap: { d: 0.14, n: 2, rv: 0.2, f(k, t) { k.puff(t, 1900, 2.5, 0.012, 0.6, 0.001); k.puff(t + 0.011, 2400, 3.5, 0.045, 1.4, 0.001); k.osc(t + 0.011, 'sine', [1350, 0.03, 1150], { g: [0, 0.001, 0.3, 0.03, 0] }); } },
  wood: { d: 0.12, n: 2, rv: 0.12, f(k, t, i) { k.knock(t, i ? 830 : 1180, 0.9, 0.05); } },
  tom: { d: 0.34, n: 2, f(k, t, i) { const f = i ? 1 : 1.42; k.thud(t, 215 * f, 92 * f, 0.28, 1); k.osc(t, 'triangle', [420 * f, 0.1, 190 * f], { g: [0, 0.002, 0.4, 0.12, 0] }); k.puff(t, 800, 0.8, 0.03, 0.5); } },
  tamb: { d: 0.16, n: 2, f(k, t) { k.hiss(t, { fl: ['highpass', 6000], am: ['wob', 110, 0.9], g: [0, 0.002, 1, 0.13, 0] }); for (let j = 0; j < 4; j++) k.osc(t + j * 0.008, 'sine', k.rr(5200, 7600), { g: [0, 0.001, 0.16, 0.08, 0] }); } },
  clock: { d: 0.07, n: 2, rv: 0.1, f(k, t, i) { k.knock(t, i ? 1500 : 2050, 0.9, 0.022); } },
  crash: { d: 1.3, n: 1, f(k, t) { k.hiss(t, { fl: ['highpass', [2600, 0.9, 5200]], g: [0, 0.002, 1, 0.12, 0.45, 1.2, 0] }); for (let j = 0; j < 7; j++) k.osc(t, 'square', k.rr(2600, 7200), { fl: ['highpass', 3000], g: [0, 0.002, 0.05, k.rr(0.3, 0.9), 0] }); } },
  bird: { d: 0.5, n: 5, rv: 0.25, f(k, t, i) {                                                                                                   // somebody up in the tree has an opinion
    const s = [[[0, 2600, 3300, 0.07], [0.1, 3300, 2700, 0.06], [0.2, 2600, 3500, 0.09]], [[0, 3900, 3000, 0.1], [0.15, 3900, 3000, 0.1]], [[0, 2300, 2900, 0.05], [0.07, 2400, 3000, 0.05], [0.14, 2500, 3100, 0.05], [0.21, 2600, 3200, 0.05], [0.3, 3400, 2500, 0.13]], [[0, 3100, 3100, 0.16], [0.2, 2600, 2500, 0.2]], [[0, 2700, 3900, 0.12]]][i];
    for (const [at, a, b, d] of s) k.tweet(t + at, [a, d * 0.6, b, d, b * 0.96], d, 0.5);
  } },
};
for (const k in INS) { const P = INS[k]; if (P.m) { P.n = P.m.length; P.key = P.m; } else if (P.ch) { P.key = []; for (let u = 0; u < P.ch; u++) for (const c of ALLCH) P.key.push([c, u]); P.n = P.key.length; } }
const LEADS = {
  whi: { w: 'whistle', vib: [5.3, 26], gl: 0.07, leg: 1, at: 0.035, rel: 0.05, sc: 0.93, br: 0.05, bf: 2600, echo: 0.24 },
  oca: { w: 'ocarina', vib: [4.6, 16], gl: 0.03, at: 0.016, rel: 0.05, sc: 0.95, br: 0.05, bf: 1800, echo: 0.2 },
  kaz: { w: 'reedy', vib: [6.2, 34], gl: 0.035, at: 0.012, rel: 0.035, sc: 0.88, br: 0.02, bf: 2200, drive: 2.4, v: [[800, 1, 2], [1900, 0.8, 3], [3300, 0.35, 4]], dry: 0.2, echo: 0.1 },
  hrn: { w: 'sawtooth', det: [-7, 6], vib: [5.4, 14], gl: 0.02, at: 0.02, rel: 0.05, sc: 0.97, lp: [2400, 1300], echo: 0.14 },
};

// ------------------------------------------------------------------ the tunes, all written for this game
// One theme for the whole match: the worm tiptoes (a c e, d# e), the bird in the tree sees it (cuck-oo).
// form: sections of 8 bars; 'A2' uses A where a part has no line of its own for it. ch: one chord per bar, or two.
// Lines: bars between |, 8 or 16 cells each, short lines repeat. a4 = note, 1 3 5 8 = tone of the chord, < = just below
// the next root, - = hold, . = rest, % = bar before, ! = loud, , = soft. Drums: x, X loud, o soft.
// on = how much is going on in the match (0..1) before this part joins. calm and battle share form and chords, so
// the music can change between them on any beat without losing its place.
const CHEAT = {
  form: 'A B A2 C A3 B2 A4 D',
  ch: { A: 'Am Am E7 E7 Am Dm Am,E7 Am', B: 'F C G7 C F C B7 E7', C: 'Am Am Bb Am Dm Am B7 E7', D: 'Dm Am Dm Am F C B7 E7' },
  tip: 'a4 . c5 e5 . d#5 e5 . | c5 . a4 . . . . . | g#4 . b4 e5 . d#5 e5 . | b4 . g#4 . . . . . | a4 . c5 e5 . g5 f#5 . | f5 . d5 . . . . . | e5 . c5 . b4 . g#4 . | a4 . . e4 . g#4 a4 .',
  low: 'a3 . c4 e4 . d#4 e4 . | c4 . a3 . . . . . | g#3 . b3 e4 . d#4 e4 . | b3 . g#3 . . . . . | a3 . c4 e4 . g4 f#4 . | f4 . d4 . . . . . | e4 . c4 . b3 . g#3 . | a3 . . e3 . g#3 a3 .',
  cuc: '. | . . . . c6 . a5 . | . | . . . . d6 . b5 . | . | . . . . f6 . d6 . | . | . . . . . e6 c6 .',
  sun: 'a5 - - c6 - - a5 . | g5 - - e5 - - . . | f5 - - g5 - - f5 . | e5 - - c5 - - . . | a5 - - c6 - - d6 . | c6 - - g5 - e5 . . | d#5 . f#5 . a5 . f#5 . | g#5 - - - e5 - . .',
  dig: 'a3 . . a3 . g#3 a3 . | c4 . b3 . a3 . . . | a#3 . . a#3 . a3 a#3 . | a3 . e3 . . . . . | d4 . . d4 . c#4 d4 . | c4 . e4 . a3 . . . | d#4 . f#4 . a4 . f#4 . | g#4 . . . . . . .',
  ask: 'f5 . . d5 . . a4 . | e5 . . c5 . . a4 . | f5 . . d5 . . f5 . | e5 - - . . . . . | a5 . . f5 . . c5 . | g5 . . e5 . . c5 . | f#5 . . d#5 . . b4 . | e5 . . . . . . .',
};
const TUNES = {
  menu: { bpm: 98, swing: 0.63, form: 'A A2 B A3 C A4 B2 A5',
    ch: { A: 'C C A7 A7 Dm G7 C G7', A2: 'C C A7 A7 Dm G7 C C7', A3: 'C C A7 A7 Dm G7 C C', A5: 'C C A7 A7 Dm G7 C G7', B: 'F Fm C A7 D7 D7 G7 G7', C: 'Am E7 Am D7 F C D7 G7' },
    parts: [
      { i: 'whi', lv: 0, pan: 0.1, s: {
        A: 'g5 . c6 e6 - d#6 e6 . | d6 - c6 . a5 - g5 . | a5 . c#6 e6 - d#6 e6 . | g6 - - e6 - - . . | f6 - - e6 d6 - a5 . | b5 . d6 f6 - e6 d6 . | e6 - - - c6 - . . | .',
        A2: 'g5 . c6 e6 - d#6 e6 . | d6 - c6 . a5 - g5 . | a5 . c#6 e6 - d#6 e6 . | g6 - - e6 - - . . | f6 - g6 f6 d6 - a5 . | b5 . d6 f6 - e6 d6 . | d6 - e6 . c6 - - - | - - . . . . . .',
        A4: '. | . | . | . | f6 - - e6 d6 - a5 . | b5 . d6 f6 - e6 d6 . | e6 - - - c6 - . . | .',
        A5: 'g5 . c6 e6 - d#6 e6 . | d6 - c6 . a5 - g5 . | a5 . c#6 e6 - d#6 e6 . | g6 - - a6 g6 - e6 . | f6 - g6 f6 d6 - a5 . | b5 . d6 f6 - e6 d6 . | e6 - - d6 c6 - . . | . . . . g6 . e6 .',
        B: 'a5 - c6 - f6 - - e6 | d6 - c6 - g#5 - - . | g5 - c6 - e6 - - d6 | c#6 - - - - - . . | d6 . d6 e6 f#6 - e6 d6 | c6 - - a5 - - . . | b5 . b5 c6 d6 - e6 d6 | g5 - - - . . . .',
        C: '. | . . . . . . b5 . | c6 - - . . . . . | . | . | . . . . . g5 c6 . | . | .' } },
      { i: 'oca', lv: -7, pan: -0.3, s: {
        A: '',
        A2: 'e5 . g5 c6 - b5 c6 . | b5 - a5 . f5 - e5 . | e5 . a5 c#6 - c6 c#6 . | e6 - - c#6 - - . . | d6 - - d6 a5 - f5 . | g5 . b5 d6 - c6 b5 . | b5 - c6 . g5 - - - | - - . . . . . .',
        A4: 'e5 - - - g5 - - - | f5 - - - e5 - - - | e5 - - - c#5 - - - | e5 - - - - - . . | . | . | . | .',
        A5: 'e5 . g5 c6 - b5 c6 . | b5 - a5 . f5 - e5 . | e5 . a5 c#6 - c6 c#6 . | e6 - - e6 - - c#6 . | d6 - - d6 a5 - f5 . | g5 . b5 d6 - c6 b5 . | c6 - - b5 g5 - . . | . . . . e6 . c6 .',
        B2: 'c5 - - - a5 - - - | g#5 - - - f5 - - - | e5 - - - g5 - - - | g5 - - - - - . . | f#5 - - - a5 - - - | f#5 - - - - - . . | f5 - - - b5 - - - | . ' } },
      { i: 'mar', lv: -5, pan: 0.3, s: {
        A: '. | . | . | . . . . . . c#5 e5 | . | . | . | . . b4 d5 g5 . f5 d5',
        A2: '. | . | . | . . . . . . c#5 e5 | . | . | . | . . c5 e5 a#5 . g5 e5',
        A3: '. | . | . | . . . . . . c#5 e5 | . | . | . | . . c5 e5 g5 . c6 .',
        A5: '. | . | . | . . . . . . c#5 e5 | . | . | . | .',
        A4: 'g4 . c5 e5 . d#5 e5 . | d5 . c5 . a4 . g4 . | a4 . c#5 e5 . d#5 e5 . | g5 . . e5 . . c#5 e5 | . | . | . | . . b4 d5 g5 . f5 d5',
        B: '. . . . . . . . | . . . . . f5 g#5 . | . | . . . . . e5 g5 . | . | . . . . . f#5 a5 . | . | . . b4 d5 f5 . d5 b4',
        C: 'a5 . e5 . c5 . e5 . | g#5 . e5 . b4 . e5 . | a5 . e5 . c5 d5 e5 . | f#5 . . a5 . f#5 d5 . | a5 . f5 . c5 . f5 a5 | g5 . e5 . c5 . . . | f#5 . a5 . c6 . a5 f#5 | g5 . b5 . d6 . . .' } },
      { i: 'uke', lv: -8, pan: -0.15, s: { A: 'x . x u . u x u', B: 'x . . u . u x .', C: '. . x . . u x u' } },
      { i: 'piz', lv: -3, lo: 43, s: {
        A: '1 . . . 5 . . . | 1 . . . 5 . < . | 1 . . . 5 . . . | 1 . . . 5 . < . | 1 . . . 5 . . . | 1 . . . 5 . < . | 1 . . . 5 . . . | 1 . 3 . 5 . < .',
        B: '1 . 3 . 5 . 3 . | 1 . 3 . 5 . < .', C: '1 . . 5 . . 8 . | 1 . . 5 . . < .' } },
      { i: 'shak', lv: -15, pan: 0.35, s: { A: 'o.x.o.x.o.x.o.x.', A4: 'o.x.o.xoo.x.o.xo' } },
      { i: 'snap', lv: -12, pan: -0.25, s: { A: '', A2: '....x.......x...', A3: '....x.......x...', B: '....x.......x...', C: '....x.......x..o', A4: '....x.......x...', A5: '....x.......x...' } },
      { i: 'kick', lv: -12, s: { A: '', A2: 'x.......o.......', A3: 'x.......o.......', B: 'x.......o.......', A5: 'x.......o.......' } },
      { i: 'bird', lv: -14, pan: 0.45, s: { A: '. | . | . | . . . . . ? . . | . | . | . | . . . . ? . . .', B: '. | . | . | . . . . ? . . . | . | . | . | . . . . . . . .', C: '. . . . . . . . | . | . | . . . . . . ? . | . | . . . . . ? . .| . | . . . . . . ? .' } },
    ] },
  calm: { bpm: 114, swing: 0.6, form: CHEAT.form, ch: CHEAT.ch,
    parts: [
      { i: 'mar', lv: 0, pan: 0.2, s: {
        A: CHEAT.tip, A3: '', A4: CHEAT.tip,
        B: '. 3 . 5 . 3 . 5', B2: '. 3 5 . 8 . 5 3',
        C: '. | . . . . . c5 e5 . | . | . | . | . . . . . c5 e5 . | d#5 . f#5 . a5 . f#5 . | g#5 . . . . . . .', D: CHEAT.ask }, lo: 64 },
      { i: 'piz', lv: -2, lo: 45, s: {
        A: 'a2 . e3 . a3 . e3 . | a3 . g3 . f#3 . f3 . | e3 . b2 . e3 . b2 . | e3 . e3 . f#3 . g#3 . | a3 . e3 . a2 . c3 . | d3 . a2 . d3 . d#3 . | e3 . c3 . b2 . e3 . | a2 . . e3 . g#2 a2 .',
        B: 'f3 . . . c3 . . . | c3 . . . g2 . . . | g2 . . . d3 . . . | c3 . . . e3 . . . | f3 . . . c3 . . . | c3 . . . g2 . . . | b2 . . . d#3 . . . | e3 . e3 . f#3 . g#3 .',
        C: 'a2 . . . . . e3 . | a2 . . . . . . . | a#2 . . . . . f3 . | a2 . . . . . . . | d3 . . . . . a2 . | a2 . . . . . . . | b2 . . . . . . . | e3 . . . . . . .',
        D: 'd3 . a2 . d3 . a2 . | a2 . e3 . a2 . c3 . | d3 . a2 . d3 . f3 . | e3 . c3 . a2 . . . | f3 . c3 . f3 . c3 . | c3 . g2 . c3 . g2 . | b2 . f#3 . b2 . f#3 . | e3 . . . . . . .' } },
      { i: 'oca', lv: -1, pan: -0.25, s: { A: CHEAT.cuc, B: CHEAT.sun, B2: '', C: '. | . | . | . . . . e6 . c6 . | . | . | . | . . . . d6 . b5 .', D: '. | . | . | . | . | . | . | . . . . . d6 b5 .' } },
      { i: 'whi', lv: -3, pan: -0.25, s: { B2: CHEAT.sun } },
      { i: 'bsn', lv: -2, pan: 0.05, s: {
        A: '', A2: CHEAT.low, A3: CHEAT.low, A4: '', B: '. | . . . . . e4 d#4 e4 | . | . . . . . g3 g#3 a3 | . | . . . . . . e4 . | . | .',
        C: CHEAT.dig, D: '. | . | . | . . . . . a3 b3 c4 | . | . | . | . . . . . . . .' } },
      { i: 'snap', lv: -11, pan: -0.3, s: { A: '....x.......x...', C: '....x.......x... | ....x.......x..o' } },
      { i: 'shak', lv: -16, pan: 0.4, on: 0.05, s: { A: '..x...x...x...x.', B: 'o.x.o.x.o.x.o.x.', C: '', D: 'o.x.o.x.o.x.o.x.' } },
      { i: 'uke', lv: -8, pan: -0.1, on: 0.12, s: { A: '. . x . . . x .', B: 'x . . u . . x u', C: '. . . . . . . .', D: '. . x . . . x u' } },
      { i: 'wood', lv: -14, pan: 0.3, on: 0.1, s: { A: '................ | ........x..o..x.', B: '', C: 'x..x..x...x.x...', D: '................ | ........x..o..x.' } },
      { i: 'kick', lv: -12, on: 0.25, s: { A: 'x.......x.......', C: 'x.....x.........' } },
      { i: 'brush', lv: -12, pan: 0.1, on: 0.25, s: { A: '....x.......x...', B: '..o.x..o..o.x..o', C: '', D: '..o.x..o..o.x..o' } },
      { i: 'boing', lv: -15, s: { A: '', C: '. | . | . | . | . | . | . | . . . . x . . .' } },
    ] },
  battle: { bpm: 132, swing: 0.55, form: CHEAT.form, ch: CHEAT.ch,
    parts: [
      { i: 'kaz', lv: 0, pan: 0.12, s: {
        A: CHEAT.tip, A2: '. | . . . . c5 a4 c5 a4 | . | . . . . d5 b4 d5 b4 | . | . . . . f5 d5 f5 d5 | . | . . . . . . . .',
        A3: 'a4 a4 c5 e5 . d#5 e5 . | c5 . a4 . . . . . | g#4 g#4 b4 e5 . d#5 e5 . | b4 . g#4 . . . . . | a4 a4 c5 e5 . g5 f#5 . | f5 . d5 . . . . . | e5 . c5 e5 b4 . g#4 b4 | a4 . . e4 . g#4 a4 .', A4: CHEAT.tip,
        B: '. | . . . . . e5 d#5 e5 | . | . . . . . g4 g#4 a4 | . | . . . . . . e5 . | . | .', B2: '',
        C: '. | . . . . . c5 e5 . | . | . | . | . . . . . c5 e5 . | d#5 . f#5 . a5 . f#5 . | g#5 - - - . . . .', D: CHEAT.ask } },
      { i: 'hrn', lv: -1, pan: -0.2, s: {
        A: '. | . . . . c6 a5 c6 a5 | . | . . . . d6 b5 d6 b5 | . | . . . . f6 d6 f6 d6 | . | .', A2: CHEAT.tip,
        B: CHEAT.sun, B2: CHEAT.sun,
        C: '', D: '. | . | . | . . . . a4 . c5 . | . | . | . | e5 . b4 . g#4 . b4 .' } },
      { i: 'bsn', lv: -3, pan: 0.05, s: { A: '', A2: CHEAT.low, A4: CHEAT.low, B: '', C: CHEAT.dig, D: '' } },
      { i: 'tub', lv: -4, lo: 45, s: {
        A: '1 . 1 1 . 1 5 . | 1 . 1 1 . 1 5 <', B: '1 . . 1 . . 5 . | 1 . . 1 . 5 < .', C: '1 . . . . . 5 . | 1 . . . . . . .', D: '1 1 5 5 1 1 5 <' } },
      { i: 'kick', lv: -9, s: { A: 'x...x...x...x...', B: 'x.....x.x.....x.', C: 'x.....x.x.......', D: 'x...x...x...x...' } },
      { i: 'snare', lv: -10, pan: 0.05, s: { A: '....x.......x... | % | % | ....x.......x.ox', B: '....x.......x..o', C: '................ | ............x.oo | ................ | ........x.x.x.xx', D: '....x..o.o..x... | % | % | ....x.......x.xx' } },
      { i: 'stb', lv: -9, pan: -0.1, on: 0.06, s: { A: '. x . x . x . x', B: '. . x . . . x .', C: '. . . . . . . . | . . . . x . . .', D: '. x . x . x . x' } },
      { i: 'hat', lv: -14, pan: 0.35, on: 0.14, s: { A: 'o.x.o.x.o.x.o.x.', B: 'x.x.x.x.x.x.x.x.', C: '..x...x...x...x.', D: 'oox.oox.oox.oox.' } },
      { i: 'mar', lv: -7, pan: 0.3, lo: 64, on: 0.3, s: { A: '1 3 5 3 8 5 3 5', B: '5 3 1 3 5 8 5 3', C: '', D: '. 3 . 5 . 3 . 5' } },
      { i: 'tamb', lv: -15, pan: -0.35, on: 0.42, s: { A: '..x...x...x...x.', B: 'x.x.x.x.x.x.x.x.', C: '', D: 'x.xxx.xxx.xxx.xx' } },
      { i: 'tom', lv: -10, pan: 0.1, on: 0.22, s: { A: '. | . | . | ............0.01 | . | . | . | ........0.0.1.11', B: '. | . | . | . | . | . | . | ......0.0.1.1.11', C: '0.....1...0...1.', D: '. | . | . | ............0.01 | . | . | . | ........0.0.1.11' } },
      { i: 'whi', lv: -7, pan: -0.4, on: 0.55, s: { A: '', B: 'c6 - - f6 - - c6 . | c6 - - g5 - - . . | b5 - - d6 - - b5 . | g5 - - e5 - - . . | c6 - - f6 - - f6 . | e6 - - c6 - g5 . . | a5 . b5 . d#6 . b5 . | b5 - - - g#5 - . .' } },
    ] },
  final: { bpm: 156, swing: 0.5, key: 2, form: 'A B A2 C',
    ch: { A: 'Am Am E7 E7 Am Dm Am,E7 Am', B: 'F C G7 C F Dm B7 E7', C: 'Am Am E7 E7 Am Am Dm E7' },
    parts: [
      { i: 'clock', lv: -9, pan: 0.25, s: { A: '0...1...' } },
      { i: 'xyl', lv: 0, pan: 0.15, lo: 69, s: {
        A: 'a4 b4 c5 e5 d#5 e5 c5 e5 | d5 c5 b4 c5 a4 . e5 . | g#4 a4 b4 e5 d#5 e5 b4 e5 | d5 c5 b4 a4 g#4 . e5 . | a4 b4 c5 e5 d#5 e5 g5 f#5 | f5 e5 d5 e5 f5 a5 f5 . | e5 c5 a4 c5 b4 d5 g#4 b4 | a4 . e4 . a4 . . .',
        A2: 'a5 b5 c6 e6 d#6 e6 c6 e6 | d6 c6 b5 c6 a5 . e6 . | g#5 a5 b5 e6 d#6 e6 b5 e6 | d6 c6 b5 a5 g#5 . e6 . | a5 b5 c6 e6 d#6 e6 g6 f#6 | f6 e6 d6 e6 f6 a5 f6 . | e6 c6 a5 c6 b5 d6 g#5 b5 | a5 . e5 . a5 . . .',
        B: '1 3 5 3 8 5 3 5', C: '. | . . . . . . e5 . | . | . . . . . . e5 . | . | . . . . . . e5 . | f5 . a5 . f5 . a5 . | g#5 a5 b5 g#5 b5 . . .' } },
      { i: 'hrn', lv: -1, pan: -0.15, s: {
        A: '. | . . . . . . c6 a5 | . | . . . . . . d6 b5 | . | . | . | .',
        B: 'a5 - - - c6 - - - | g5 - - - e5 - . . | f5 - - - g5 - - - | e5 - - - . . g5 . | a5 - - - c6 - - - | d6 - - - a5 - . . | f#5 - a5 - d#6 - a5 - | g#5 - b5 - e6 - . .', C: '' } },
      { i: 'kaz', lv: -2, pan: 0.1, on: 0.15, s: {
        A: 'a4 . c5 . e5 . c5 . | d5 . b4 . a4 . . . | g#4 . b4 . e5 . b4 . | d5 . b4 . g#4 . . . | a4 . c5 . e5 . g5 . | f5 . d5 . f5 . . . | e5 . a4 . b4 . g#4 . | a4 . e4 . a4 . . .',
        B: '', C: 'a3 . a#3 . b3 . c4 . | c#4 . d4 . d#4 . e4 . | e4 . d#4 . d4 . c#4 . | c4 . b3 . a#3 . g#3 . | a4 . a#4 . b4 . c5 . | c#5 . d5 . d#5 . e5 . | f5 . e5 . f5 . e5 . | g#5 - b5 - e5 - . .' } },
      { i: 'bsn', lv: -3, s: { A: '', C: 'a3 . a#3 . b3 . c4 . | c#4 . d4 . d#4 . e4 . | e4 . d#4 . d4 . c#4 . | c4 . b3 . a#3 . g#3 . | a3 . a#3 . b3 . c4 . | c#4 . d4 . d#4 . e4 . | f4 . e4 . f4 . e4 . | g#4 . b4 . e4 . . .' } },
      { i: 'tub', lv: -4, lo: 45, s: { A: '1 . 5 . 1 . 5 .', B: '1 . . . 5 . . . | 1 . . . 5 . < .', C: '1 . 1 . 1 . 1 .' } },
      { i: 'stb', lv: -10, pan: -0.1, s: { A: '. x . x . x . x', B: '. . x . . . x x', C: '. x . x . x . x' } },
      { i: 'kick', lv: -10, s: { A: 'x...x...x...x...', B: 'x.......x.......', C: 'x...x...x...x...' } },
      { i: 'snare', lv: -11, s: { A: '..x...x...x...x. | % | % | ..x...x...x.xxxx', B: '....x.......x.oo | ....x.......x...', C: '..x...x...x...x. | % | % | ..x...x...x.xxxx | % | % | x.x.x.x.x.x.x.x. | xxxxxxxxx.x.x...' } },
      { i: 'hat', lv: -15, pan: 0.35, on: 0.1, s: { A: '..x...x...x...x.', B: 'x.x.x.x.x.x.x.x.', C: 'x.x.x.x.x.x.x.x.' } },
      { i: 'tamb', lv: -15, pan: -0.35, on: 0.3, s: { A: 'x.xxx.xxx.xxx.xx' } },
      { i: 'tom', lv: -9, on: 0.2, s: { A: '. | . | . | . | . | . | . | 0.0.0.0.1.1.1.11', B: '0.......1....... | 0.......1...0.1.', C: '0...0...0...0... | 1...1...1...1... | 0...0...0...0... | 1...1...1...1... | 0...0...0...0... | 1...1...1...1... | 0.0.0.0.0.0.0.0. | 0000000011111111' } },
      { i: 'whi', lv: -6, pan: -0.35, on: 0.45, s: { A: 'e6 - - - - - - - | . . . . c6 . e6 . | e6 - - - - - - - | . . . . b5 . d6 . | e6 - - - - - g6 - | f6 - - - a6 - f6 . | e6 - - - d6 - - - | c6 . b5 . a5 . . .', B: 'c6 - - - f6 - - - | e6 - - - c6 - . . | d6 - - - f6 - - - | g6 - - - . . e6 . | f6 - - - a6 - - - | a6 - - - f6 - . . | d#6 - f#6 - a6 - f#6 - | e6 - g#6 - b6 - . .', A2: '', C: '' } },
    ] },
  win: { bpm: 148, swing: 0.56, once: 1, form: 'A', bars: 5, ch: { A: 'C F,G7 C G7 C' },
    parts: [
      { i: 'hrn', lv: -1, pan: -0.1, s: { A: 'g4 . c5 e5 . d#5 e5 . | a5 . f5 a5 b5 . g5 b5 | c6 - - e6 - - c6 . | d6 . d6 d6 e6 . f6 . | c6 - - - . . . .' } },
      { i: 'kaz', lv: -5, pan: 0.15, s: { A: 'e4 . g4 c5 . b4 c5 . | f5 . c5 f5 g5 . d5 g5 | e5 - - g5 - - e5 . | b4 . b4 b4 c5 . d5 . | e5 - - - . . . .' } },
      { i: 'whi', lv: -4, pan: -0.3, s: { A: '. | . | . . . . g6 e6 g6 e6 | . . . . . . . . | . . . . g6 . e6 .' } },
      { i: 'mar', lv: -4, pan: 0.3, s: { A: '. | . | . | g4 b4 d5 f5 g5 b5 d6 f6 | c6 . g5 . c5 . . .' } },
      { i: 'tub', lv: -4, lo: 43, s: { A: '1 . 5 . 1 . 5 . | 1 . 1 . 1 . 1 . | 1 . 5 . 1 . 5 . | 1 . 1 1 1 . < . | 1 . . . . . . .' } },
      { i: 'stb', lv: -8, s: { A: '. x . x . x . x | . x . x . x . x | . x . x . x . x | x . x x x . x . | X . . . . . . .' } },
      { i: 'kick', lv: -9, s: { A: 'x...x...x...x... | % | % | x...x.x.x...x... | X...............' } },
      { i: 'snare', lv: -9, s: { A: '....x.......x... | % | ....x.......x.xx | x...x.x.x.xxxxxx | X...............' } },
      { i: 'crash', lv: -13, s: { A: 'x............... | . | x............... | . | X...............' } },
    ] },
  lose: { bpm: 100, swing: 0.6, once: 1, form: 'A', bars: 3, ch: { A: 'Am,E7 Am,F Am' },
    parts: [
      { i: 'kaz', lv: 0, s: { A: 'c6 - a5 . b5 - g#5 . | a#5 - g5 . a5 - - ~e5 | - - . . . . . .' } },
      { i: 'bsn', lv: -2, s: { A: 'e4 - c4 . d4 - b3 . | d4 - a#3 . c4 - - . | . . . . . . . .' } },
      { i: 'tub', lv: -1, s: { A: 'a3 . . . g#3 . . . | g3 . . . f3 . . . | e3 . . . a2 . . .' } },
      { i: 'piz', lv: 0, s: { A: '. | . | . . . . a3 . . .' } },
      { i: 'brush', lv: -12, s: { A: '....x.......x...| % | ................' } },
      { i: 'sPoop', lv: -6, s: { A: '. | . | . . . . . . x .' } },
    ] },
};

// ------------------------------------------------------------------ the bank: every patch rendered once, in the background
const G = globalThis, AC = G.AudioContext || G.webkitAudioContext, OAC = G.OfflineAudioContext || G.webkitOfflineAudioContext;
const ROOM = 0.34, bank = new Map(), todo = [], patch = (n) => SFX[n] || INS[n];
const rest = (ms = 24) => new Promise((r) => (G.requestIdleCallback ? G.requestIdleCallback(r, { timeout: 250 }) : setTimeout(r, ms)));
let impulse = null, baking = false;
function room(c) {                                                       // a small cosy room, mixed in by patches with rv
  if (impulse) return impulse;
  const n = Math.floor(RATE * 0.42), b = c.createBuffer(1, n, RATE), d = b.getChannelData(0), r = rng(5); let lp = 0;
  for (let i = 0; i < n; i++) { const x = i / n; lp += (r() * 2 - 1 - lp) * (0.55 * (1 - x) + 0.1); d[i] = lp * Math.pow(1 - x, 2.6) * Math.min(1, i / 90); }
  for (const [ms, a] of [[11, 0.5], [17, 0.42], [23, 0.34], [31, 0.28], [43, 0.2]]) d[Math.floor((ms / 1000) * RATE)] += a;
  return (impulse = b);
}
// all variants of a patch go one after the other into one buffer: { b, slot: seconds per variant, end: real length of each }
async function bake(name) {
  const P = patch(name), n = P.n || 1, slot = P.loop ? P.d : P.d + (P.rv ? ROOM : 0) + 0.02, c = new OAC(1, Math.ceil(n * slot * RATE), RATE), out = c.createGain(); out.connect(c.destination);
  if (P.rv) { const w = c.createConvolver(), g = c.createGain(); g.gain.value = P.rv; w.buffer = room(c); link(out, w, g, c.destination); }
  for (let i = 0, t = performance.now(); i < n; i++) { make(P, new Kit(c, out, hash(name) + i), i * slot, i); if (performance.now() - t > 5 && i < n - 1) { await rest(); t = performance.now(); } }
  const b = await new Promise((ok, no) => { c.oncomplete = (e) => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); });
  const d = b.getChannelData(0), end = [], cutoff = (i) => Math.min(d.length, Math.floor(i * slot * RATE));
  if (n > 1 && !P.key) {                                                 // variants of one sound are equally loud
    const e = []; for (let i = 0; i < n; i++) { let y = 0, m = 0; for (let j = cutoff(i) + 1, z = cutoff(i + 1); j < z; j++) { const q = d[j] - 0.85 * d[j - 1]; y += (q * q - y) * 0.0004; if (y > m) m = y; } e.push(Math.log(m + 1e-9) / 2); }
    const mid = e.reduce((a, q) => a + q, 0) / n; e.forEach((q, i) => { const g = Math.exp(clamp(mid - q, -0.9, 0.9)); for (let j = cutoff(i), z = cutoff(i + 1); j < z; j++) d[j] *= g; });
  }
  for (let i = 0; i < n; i++) { const a = Math.floor(i * slot * RATE); let z = Math.min(d.length, Math.floor((i + 1) * slot * RATE)) - 1; while (z > a && Math.abs(d[z]) < 0.002) z -= 7; end.push(Math.max(0.03, (z - a) / RATE + 0.004)); }
  return { b, slot, end };
}
function make(P, k, t, i) { if (P.key) { const q = P.key[i]; if (Array.isArray(q)) P.f(k, t, ...q); else P.f(k, t, q); } else P.f(k, t, i); }
function want(names, first) { for (const n of [].concat(names)) { if (bank.has(n) || !patch(n)) continue; const i = todo.indexOf(n); if (i >= 0) { if (!first) continue; todo.splice(i, 1); } if (first) todo.unshift(n); else todo.push(n); } }
async function work() {                                                  // one at a time, with a pause in between, never while the page is hidden
  if (baking || !OAC) return; baking = true;
  try { while (todo.length && !hidden()) { const n = todo.shift(); if (bank.has(n)) continue; let e = null; try { e = await bake(n); } catch { /* this one stays live */ } bank.set(n, e); await rest(); } } catch { /* try again later */ } finally { baking = false; }
}
const hidden = () => typeof document !== 'undefined' && document.hidden;

// ------------------------------------------------------------------ loudness
// HEARD = measured loudness of every patch (dB, tools/audiotest.mjs --levels prints this line). WISH = how loud it should be.
const HEARD = { tap: -14.8, open: -12.7, close: -13.9, select: -13.8, error: -22.5, buy: -13.9, upgrade: -10.5, ready: -6.6, join: -7.7, leave: -10.3, countdown: -13.9, go: -7.8, cash: -10.4, gift: -9.8, emote: -15.3, sEgg: -15.4, sBomb: -18.2, sNeedle: -17.2, sDart: -16.4, sTalon: -16.8, sSnow: -23.7, sIcicle: -16.4, sRoll: -21.5, sFire: -19.8, sFlame: -17.7, sWater: -16.4, sWave: -12.1, sSplinter: -21.8, sSaw: -16.7, sHeart: -8.7, sCoin: -10.8, sPoop: -14.1, sWord: -22.5, sHook: -19.2, sIce: -14.2, peck: -12.5, hit: -23.2, hWet: -15.8, hSpark: -18, hIce: -15.9, hFire: -24.4, crit: -14.1, yolk: -17.9, poop: -13.1, fire: -18.1, water: -15.6, ice: -12.2, zap: -12.4, plain: -19.6, pop: -11.5, popJelly: -14.1, popBig: -12.2, blast: -6.6, spawn: -12.8, spawnBig: -15.3, bite: -23.8, coin: -9.9, coins: -10.3, gulp: -10.6, eaten: -12.6, nest: -18.2, nestBig: -11.2, honk: -9.2, honkBig: -5.1, hen: -16.5, pigeon: -6.9, woodpecker: -14.3, hummingbird: -13.8, owl: -3.2, goose: -10.6, dove: -7.5, penguin: -15.5, firehawk: -7.6, pelican: -15.5, magpie: -11.3, parrot: -12.3, place: -15.7, flap: -22.6, dino: -7.4, fuse: -6.8, mega: -5.8, heal: -8.3, healBig: -7.1, healWorm: -14.9, shield: -11.1, tape: -13.7, nestUp: -9.9, mutate: -12.8, steal: -10.7, boing: -27, boom: -7.9, boomPoop: -11.1, chomp: -14.2, burp: -16.8, jingle: -18.7, roar: -5.2, roarMega: -5.6, quake: -7.4, sic: -4.5, rage: -10.7, burrow: -13.7, mud: -15.5, rooster: -8.6, flyby: -9.8, hug: -5.1, barrage: -10.3, thunder: -14.9, loan: -17.6, overtime: -11, victory: -14.5, defeat: -17.4, methane: -7.4, sewer: -14.8, popsicle: -11.7, gasspark: -13.7, rotten: -10.7, fried: -10.3, steam: -4.7, meltdown: -8.4, plasma: -8.3, frozen: -8.5, conduct: -12.3, poached: -14.1, superconduct: -8.3, froyolk: -11.6, scrambled: -18.1, sting: -9, bigCombo: -7.9, rain: -13.3, plink: -15.3, duo: -9.8, alarm: -10, fallen: -8.4, dig: -10.3, erupt: -9, fizz: -11.8 };
// dB that bring every instrument, and every tune, to the same loudness (same tool)
const LEVEL = { piz: -6.3, tub: -9, bsn: -9.5, mar: -9.4, xyl: -9, uke: -6.7, stb: -6.6, kick: -1.5, brush: -5.2, snare: -10.2, hat: -4.4, shak: -7, snap: 4.1, wood: -3.5, tom: -4.2, tamb: -4.5, clock: -2.3, crash: -14.2, bird: -12, whi: -17.1, oca: -17.5, kaz: -14.8, hrn: -18.1 };
const TUNED = { menu: -1.8, calm: -0.4, battle: -1, final: -2.2, win: 0.9, lose: -0.1 };
const WISH = { 1: -29, 2: -25, 3: -21, 4: -18, 5: -14 };
const SOFT = { hit: -35, hWet: -34, hSpark: -34, hIce: -35, hFire: -34, heal: -31, healWorm: -32, rain: -35, tap: -27, select: -25, plink: -24, coin: -27, jingle: -28, thunder: -25, flap: -28, fizz: -30, sting: -21, victory: -20, defeat: -20, loan: -19, place: -23 };
const trim = (name, P) => (SOFT[name] ?? WISH[P.v] ?? -24) - (HEARD[name] ?? -10);
const MAKEUP = 0.4854;                                                     // takes back the gain that every browser's compressor adds by itself

// ------------------------------------------------------------------ the stage: voices, limits, limiter
const MAXV = 18, SHARE = [0, 7, 11, 15, 17, 18];                          // voices a sound of importance 1..5 may fill up to
const curve = (() => { const n = 2049, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 4 - 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)); } return c; })();
class Stage {
  constructor(c, clock) {
    this.c = c; this.now = clock || (() => c.currentTime); this.v = []; this.last = {}; this.pick = {}; this.heat = 0; this.heatT = 0; this.key = 0; this.live = []; this.purse = 0; this.coinT = -9; this.rung = 0; this.rx = [];
    const g = (v) => { const n = c.createGain(); n.gain.value = v; return n; };
    const clip = c.createWaveShaper(); clip.curve = curve; this.master = g(1.4); link(this.master, g(0.5), clip, c.destination);
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -18; lim.knee.value = 12; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.16;
    this.sfx = g(1); link(this.sfx, lim, g(MAKEUP), this.master); this.music = g(1); this.duck = g(1); link(this.music, this.duck, this.master);
    this.lanes = [-0.42, -0.21, 0, 0.21, 0.42].map((p) => { if (!c.createStereoPanner) return this.sfx; const n = c.createStereoPanner(); n.pan.value = p; n.connect(this.sfx); return n; });
  }
  busy(t) { return Math.max(0, this.heat * Math.exp(-Math.max(0, t - this.heatT) / 0.5) - 4); }
  cut(q, t) { q.end = 0; q.g.gain.setTargetAtTime(0, t, 0.012); try { q.s?.stop(t + 0.09); } catch { /* already over */ } }
  // start a sound. lv = dB on top of its own level, up = extra importance. Returns the time it started or 0.
  say(name, x = 320, lv = 0, rate = 1, wait = 0, up = 0, which = -1) {
    const P = SFX[name]; if (!P) return 0;
    const now = this.now(), t = now + 0.004 + wait, p = clamp(P.v + up, 1, 5), busy = this.busy(now), la = this.last[name];
    if (la !== undefined && Math.abs(t - la) < (P.gap || 0.05) * (p < 2 ? 1 + busy * 0.3 : p < 3 ? 1 + busy * 0.12 : 1)) return 0;                 // not too often
    let same = 0, old = null, weak = null; const v = (this.v = this.v.filter((q) => q.end > now));
    for (const q of v) { if (q.n === name) { same++; if (!old || q.t < old.t) old = q; } if (!weak || q.p < weak.p || (q.p === weak.p && q.t < weak.t)) weak = q; }
    if (same >= (P.max || 2)) { if (now - old.t < 0.4 * (old.end - old.t)) return 0; this.cut(old, now); }                                            // not too many of one kind
    else if (v.length >= SHARE[Math.floor(p)]) { if (!weak || weak.p >= p) return 0; if (v.length >= MAXV || weak.p < p - 1) this.cut(weak, now); }   // not too many at all
    const e = bank.get(name), n = P.n || 1, c = this.c; let i = which >= 0 ? which % n : n < 2 ? 0 : ((this.pick[name] ?? 0) + 1 + Math.floor(Math.random() * (n - 1))) % n; this.pick[name] = i;
    if (!e) { if (e === undefined) { want(name, true); work(); } this.live = this.live.filter((z) => z > now); if (this.live.length >= 5) return 0; this.live.push(now + P.d); }
    const g = c.createGain(); g.gain.value = db(trim(name, P) + lv - (p < 2 ? Math.min(9, busy * 0.8) : p < 3 ? Math.min(6, busy * 0.4) : 0)); g.connect(this.lanes[clamp(Math.round((x / 640) * 4), 0, 4)]);
    let s = null, d = P.d;
    if (e) {
      s = c.createBufferSource(); s.buffer = e.b; const r = rate * Math.pow(2, P.tone ? this.key / 12 : ((Math.random() * 2 - 1) * (P.jit ?? 25)) / 1200); s.playbackRate.value = r; d = e.end[i] / r;
      s.connect(g); s.onended = () => g.disconnect(); s.start(t, i * e.slot, e.end[i]);
    } else { make(P, new Kit(c, g, (Math.random() * 1e9) | 0), t, i); if (G.setTimeout) setTimeout(() => g.disconnect(), (P.d + wait) * 1000 + 500); }
    this.last[name] = t; this.heat = this.heat * Math.exp(-Math.max(0, now - this.heatT) / 0.5) + (p < 3 ? 1 : 0.5); this.heatT = now; this.v.push({ n: name, p, t, end: t + d, g, s });
    if (p >= 5) { const k = this.duck.gain; k.setTargetAtTime(0.5, t, 0.04); k.setTargetAtTime(1, t + Math.min(2.2, d * 0.7), 0.35); }
    return t;
  }
}

// ------------------------------------------------------------------ what each event of the simulation sounds like
// s = stage, e = event, x = where, o = { side, mine }
const SHOT = { egg: 'sEgg', bombegg: 'sBomb', needle: 'sNeedle', dart: 'sDart', talon: 'sTalon', snowball: 'sSnow', icicle: 'sIcicle', snowroll: 'sRoll', roll: 'sRoll', wave: 'sWave', fireball: 'sFire', water: 'sWater', splinter: 'sSplinter', saw: 'sSaw', heart: 'sHeart', coin: 'sCoin', poopball: 'sPoop', plop: 'sPoop', word: 'sWord', hook: 'sHook', peck: 'peck', chomp: 'chomp' };
const HIT = { plain: 'hit', yolk: 'hWet', poop: 'hWet', water: 'hWet', fire: 'hFire', ice: 'hIce', zap: 'hSpark' };
const SIZE = { gummini: 1.5, inchworm: 1.3, wiggler: 1.1, tapeworm: 1.1, boomworm: 0.9, silkworm: 0.9 };
const off = (e, o, d = -6) => (e.by === undefined ? (o.side === 'worms' ? d : 0) : o.mine ? 0 : d);                                              // other people's things are quieter
const ON = {
  place(s, e, x, o) { const v = off(e, o); s.say('place', x, v); s.say(e.type, x, v - 2, 1.03, 0.07); },
  up(s, e, x, o) { const v = off(e, o); if (e.dino) { s.grand = s.now(); s.say('dino', x, v / 2); return; } s.say('upgrade', x, v); s.say(e.type, x, v - 4, 1.06 - 0.06 * (e.tier || 0), 0.22); },   // deeper voice with every tier
  sell(s, e, x, o) { s.say('flap', x); if (o.mine) s.say('cash', x, 0, 1, 0.1); },
  fuse(s, e, x, o) { const v = off(e, o, -3); s.say('fuse', x, v); s.say(e.a, x, v - 4, 1.2, 0.08); s.say(e.b, x, v - 4, 1.2, 0.4); s.say(e.a, x, v, 0.86, 1.25); s.say(e.b, x, v, 0.86, 1.29); },
  mega(s, e, x) { s.grand = s.now(); s.say('mega', x); },
  roar(s, e, x) { const after = s.now() - (s.grand ?? -9) < 0.1; s.say(e.mega ? 'roarMega' : 'roar', x, 0, 1, after ? (e.mega ? 0.5 : 0.6) : 0); },                                                   // the fanfare first
  shot(s, e, x) { s.say(SHOT[e.k], x); },
  snipe(s, e, x) { s.say(e.mark ? 'sTalon' : 'sDart', x, e.mark ? 2 : 0); },
  cone(s, e, x) { s.say('sFlame', x, 0, e.blue ? 1.3 : 1); },
  pulse(s, e, x) { if (e.k === 'freeze') s.say('ice', x, 3, 0.8, 0, 1); else s.say('sIce', x); },
  honk(s, e, x) { s.say(e.r >= 200 ? 'honkBig' : 'honk', x, e.r >= 120 ? 1 : 0); },
  hit(s, e, x) { const n = e.crit ? 'crit' : HIT[e.k]; if (n) s.say(n, x); },
  splash(s, e, x) { if (e.foe || (e.boom && e.r >= 70)) s.say('blast', x); else if (e.boom) s.say(e.k === 'poop' ? 'boomPoop' : 'boom', x); else s.say(HIT[e.k] ? e.k : 'plain', x); },
  pop(s, e, x, o) {
    const r = e.r || 9; if (r > 30) { s.say('popBig', x, 3, 0.7, 0, 1); s.say('fallen', x, 0, 1, 0.3); } else if (r > 20) s.say('popBig', x);
    else if (e.by !== -1) s.say(e.type === 'gummy' || e.type === 'gummini' ? 'popJelly' : 'pop', x, o.mine ? 0 : -3, r < 7 ? 1.45 : clamp(2 - r * 0.1, 0.9, 1.3));
    if (o.mine) s.money(e.cash, x);
  },
  gulp(s, e, x) { s.say('gulp', x); },
  bite(s, e, x, o) { s.say('bite', x, o.side === 'birds' || o.mine ? 0 : -4); if (o.mine) s.money(e.cash, x); },
  eaten(s, e, x, o) {
    const big = e.tier >= 5, me = o.mine; s.say(big ? 'fallen' : 'eaten', x, me ? 2 : 0, big ? 1 : 1.1 - 0.05 * (e.tier || 0), 0, me ? 1 : 0);
    if (o.side === 'worms' && me) { s.say('burp', x, 0, 1, big ? 1.9 : 1.2); s.say('coins', x, 2, 1, 0.5, 1); }
  },
  nestHit(s, e, x, o) { const b = o.side === 'birds'; if (e.d >= 45) s.say('nestBig', x); else s.say('nest', x, 0, 1, 0, b ? 1 : 0); if (b) s.say('alarm', x, 0, 1, 0.12); if (o.mine) s.money(e.cash, x); },
  spawn(s, e, x, o) {
    if (e.type === 'sandworm' || e.type === 'gummini') return; if (e.type === 'giga') { s.say('spawnBig', x); return; }
    s.say('spawn', x, o.mine ? 0 : -3, SIZE[e.type] || 1); if (e.type === 'earworm') s.say('jingle', x, 0, 1, 0.25); if (e.type === 'boomworm') s.say('fizz', x, 0, 1, 0.1);
  },
  barrage(s, e, x, o) { const big = e.n >= 20; s.say('barrage', x, (o.side === 'worms' && !o.mine ? -3 : 0) + (big ? 2 : 0), big ? 0.87 : 1, 0, big ? 1 : 0); },
  react(s, e, x, o) {
    const now = s.now(); s.rx = s.rx.filter((t) => now - t < 1.5); s.rx.push(now); const v = o.mine ? 0 : -4;
    if (SFX[e.k]?.rx) s.say(e.k, x, v, 1, 0, o.mine ? 1 : 0); if (s.rx.length > 5 && s.say('bigCombo', x, v / 2)) s.rx = []; else s.say('sting', x, v - 2, 1, 0.04);
  },
  duo(s, e, x) { if (!s.say('duo', e.tx ?? x)) return; s.say(e.a, x, -6, 1.14, 0.02); s.say(e.b, e.x2 ?? x, -6, 1.14, 0.17); },
  zap(s, e, x) { s.say('zap', e.pts?.[0]?.[0] ?? x, e.pts?.length > 6 ? 2 : 0); },
  heal(s, e, x) { s.say(e.side === 'worms' ? 'healWorm' : e.big ? 'healBig' : 'heal', x); },
  shield(s, e, x) { s.say(e.tape ? 'tape' : 'shield', x); },
  power(s, e, x, o) { if (['rooster', 'flyby', 'hug', 'sic', 'rage', 'burrow', 'mud'].includes(e.k)) s.say(e.k, x, o.mine ? 1 : -2); },
  tunnel(s, e, x, o) { s.say('dig', x, o.mine ? 0 : -1); },                                                                                         // comes with a 'power' event that stays silent
  tunnelOpen(s, e, x, o) { s.say('erupt', x, o.mine ? 0 : -1); },
  rain(s, e) { s.rain(!!e.on); if (e.on) { s.say('thunder', 320); s.say('cash', 320, 0, 1, 0.7); } },                                                 // rain is payday for both sides
  loan(s, e, x, o) { s.say('loan', x, o.mine ? 0 : -4); if (o.mine) s.say('cash', x, 0, 1, 0.95); },
  overtime(s) { s.say('overtime', 320); },
  quake(s, e, x) { s.say('quake', x); },
  wake(s) { s.say('quake', 320, 0, 0.8); s.say('thunder', 320); },
  home(s, e, x) { s.say('burp', x, 0, 1, 1.9); },
  steal(s, e, x, o) { s.say('steal', x, o.mine ? 0 : -3); if (o.mine) s.money(e.cash, x); },
  gift(s, e, x) { s.say('gift', x); },
  emote(s, e, x, o) { s.say('emote', x, o.mine ? 0 : -1, 1, 0, 0, e.k | 0); },
  mutate(s, e, x, o) { s.say('mutate', x, off(e, o), 1, 0, 0, { skin: 0, teeth: 1, slime: 2 }[e.k] ?? 0); },
  nestUp(s) { s.say('nestUp', 320); },
  jump(s, e, x) { s.say('boing', x); },
  income(s, e, x, o) { if (o.mine) s.money(e.cash, x); },
  end(s, e, x, o) { s.rain(false); if (e.why === 'nest') s.say('nestBig', 320); s.say(o.side === e.winner ? 'victory' : 'defeat', 320, -4, 1, 0.25, 1); },
};
Object.assign(Stage.prototype, {
  event(e, o) { const f = Object.hasOwn(ON, e.e) ? ON[e.e] : null; if (f) f(this, e, e.x ?? o?.x ?? 320, o || NOBODY); },
  // own money: little bells that climb while it keeps coming, a handful of coins when it was a lot
  money(cash, x) {
    if (!(cash > 0)) return; this.purse += cash; const now = this.now(), since = now - this.coinT, wait = 0.13 + 0.05 * this.rung + 0.03 * Math.min(10, this.busy(now)); if (since < wait) return;
    this.rung = since > 1.4 ? 0 : Math.min(7, this.rung + 1); this.coinT = now; const big = this.purse >= 120; this.purse = 0;
    if (big && this.rung > 2) { this.say('coins', x, 0, 1, 0.03, 1); this.rung = 0; } else this.say('plink', x, -0.5 * this.rung, Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][this.rung] / 12), 0.03);
  },
  rain(on) {                                                              // a loop under everything, ends by itself if nobody ends it
    const c = this.c, t = this.now(); if (this.wet) { const w = this.wet; this.wet = null; w.g.gain.setTargetAtTime(0, t, 0.5); try { w.s.stop(t + 3); } catch { /* over */ } }
    const e = on && bank.get('rain'); if (!e) { if (on) { want('rain', true); work(); } return; }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = e.b; s.loop = true; s.loopEnd = e.slot; g.gain.value = 0; g.gain.setTargetAtTime(db(trim('rain', SFX.rain)), t, 0.5); g.gain.setTargetAtTime(0, t + 8, 0.6); link(s, g, this.sfx); s.start(t); s.stop(t + 12); s.onended = () => g.disconnect(); this.wet = { s, g };
  },
});
const NOBODY = { side: 'birds', mine: false, x: 320 };

// ------------------------------------------------------------------ the sequencer
// turns the lines of a tune into lists of notes per step (16 steps a bar), once
function arrange(name) {
  const T = TUNES[name]; if (!T || T.need) return T;
  const form = T.form.split(' '), n = T.bars || 8, get = (m, k) => m[k] ?? m[k.replace(/\d+$/, '')]; T.sec = n * 16; T.total = form.length * T.sec;
  const ch = []; for (const k of form) for (const c of get(T.ch, k).trim().split(/\s+/)) { const [a, b = a] = c.split(','); ch.push(a, b); }                      // two per bar
  for (const p of T.parts) {
    const P = patch(p.i), lead = LEADS[p.i], drum = !lead && !P.m, lo = p.lo || 60, base = (c, near) => { const r = chord(c).r; let m = lo + ((r - lo + 144) % 12); if (near) while (m - near > 6) m -= 12; return m; };
    p.ev = [];
    form.forEach((k, si) => {
      const src = get(p.s, k); if (!src) return; const bars = []; for (const b of src.split('|')) bars.push(b.trim() === '%' ? bars[bars.length - 1] : b.trim());
      if (n % bars.length) throw new Error(`${name} ${p.i} ${k}: ${bars.length} bars`);
      let hold = null;
      for (let b = 0; b < n; b++) {
        const bar = bars[b % bars.length], cells = drum ? [...bar.replace(/\s/g, '')] : bar.split(/\s+/), w = 16 / cells.length; if (w !== Math.floor(w)) throw new Error(`${name} ${p.i} ${k} bar ${b + 1}: ${cells.length} cells`);
        cells.forEach((q, j) => {
          const at = si * T.sec + b * 16 + j * w; if (q === '-') { if (hold) hold.l += w; return; } if (q === '.') { hold = null; return; }
          const c = ch[Math.floor(at / 8)], e = { l: w, v: 1 }, m = /^(~?)(.*?)([!,]?)$/.exec(q); e.v = m[3] === '!' ? 2 : m[3] === ',' ? 0 : 1; if (m[1]) e.sl = 1; hold = e;
          if (drum) { e.v = q === 'X' ? 2 : q === 'o' || q === 'u' ? 0 : 1; if (P.ch) e.i = ALLCH.indexOf(c) + (q === 'u' && P.ch > 1 ? ALLCH.length : 0); else if (/\d/.test(q)) e.i = +q; } else if (/^[a-g]/.test(m[2])) e.m = midi(m[2]);
          else { const r = base(c), iv = chord(c).iv, d = m[2]; e.m = d === '1' ? r : d === '3' ? r + iv[1] : d === '5' ? r + iv[2] : d === '7' ? r + (iv[3] || 10) : d === '8' ? r + 12 : base(ch[(Math.floor(at / 16) * 2 + 2) % ch.length], r + 2) - 1; if (p.lo < 50 && e.m > lo + 13) e.m -= 12; }
          if (e.i === -1 || Number.isNaN(e.m)) throw new Error(`${name} ${p.i} ${k}: ${q}`);
          (p.ev[at] ||= []).push(e);
        });
      }
    });
  }
  T.need = [...new Set(T.parts.map((p) => p.i).filter((i) => !LEADS[i]))]; return T;
}
// a wind player. One oscillator for a whole section: cheap, and it can slide.
class Lead {
  constructor(c, L, out, t) {
    const k = (this.k = new Kit(c, out, 9)), mix = k.gain(1); this.L = L; this.f = 0; this.to = -9; this.env = k.gain(0);
    this.o = (L.det || [0]).map((d) => { const o = k.src(L.w, 440, t); o.detune.value = d; o.connect(mix); o.start(t); return o; });
    const v = k.src('sine', L.vib[0], t); this.vib = k.gain(0); v.connect(this.vib); for (const o of this.o) this.vib.connect(o.detune); v.start(t); this.all = [...this.o, v];
    if (L.br) { const h = k.noise('white'); link(h, k.filt(t, ['bandpass', L.bf, 0.8]), k.gain(L.br), mix); h.start(t); this.all.push(h); }
    let n = mix; if (L.drive) { const d = k.c.createWaveShaper(); d.curve = tanh(L.drive); n = link(n, d); }
    if (L.v) { const sum = k.gain(1); for (const [f, g, q] of L.v) link(n, k.filt(t, ['bandpass', f, q]), k.gain(g), sum); link(n, k.gain(L.dry), sum); n = sum; }
    if (L.lp) { this.lp = k.filt(t, ['lowpass', L.lp[1], 0.8]); n = link(n, this.lp); } link(n, this.env, out);
  }
  note(t, f, len, v, slide) {
    const L = this.L, E = this.env.gain, tied = (L.leg || slide) && this.f && t - this.to < 0.03;
    for (const o of this.o) { const F = o.frequency; if (tied) { F.setValueAtTime(this.f, t - L.gl * 0.4); F.exponentialRampToValueAtTime(f, t + L.gl * (slide ? 3 : 0.8)); } else { F.setValueAtTime(f * L.sc, t); F.exponentialRampToValueAtTime(f, t + L.gl); } }
    if (tied) { E.cancelScheduledValues(this.to - L.rel); E.setTargetAtTime(v * 0.6, t - 0.028, 0.012); }
    E.setTargetAtTime(v, t, L.at / 3); E.setTargetAtTime(0, t + len - L.rel * 0.7, L.rel / 3); this.f = f; this.to = t + len;
    this.vib.gain.setTargetAtTime(0, t, 0.01); if (len > 0.34) this.vib.gain.setTargetAtTime(L.vib[1], t + 0.16, 0.1);
    if (this.lp) { const F = this.lp.frequency; F.setTargetAtTime(L.lp[0] * (0.7 + 0.3 * v), t, 0.012); F.setTargetAtTime(L.lp[1], t + 0.06, 0.1); }
  }
  stop(t) { for (const o of this.all) try { o.stop(t); } catch { /* stopped */ } }
}
const VEL = [0.42, 1, 1.4];
class Tune {                                                              // one running tune, from a given step on
  constructor(b, name, t, step) {
    const T = (this.T = arrange(name)), c = b.c, g = (v) => { const n = c.createGain(); n.gain.value = v; return n; };
    this.b = b; this.name = name; this.beat = 60 / T.bpm; this.step = step; this.t0 = t - (step / 4) * this.beat; this.until = T.once ? t + (T.total / 4) * this.beat + 1.6 : Infinity; this.out = g(0); this.out.connect(b.out);
    const d = c.createDelay(1), lp = c.createBiquadFilter(), fb = g(0.3); d.delayTime.value = this.beat * 0.75 > 0.42 ? this.beat / 2 : this.beat * 0.75; lp.frequency.value = 2400; link(d, lp, this.out); link(lp, fb, d);
    this.parts = T.parts.map((p) => {
      const L = LEADS[p.i], q = { p, L, P: patch(p.i), g: g(0), lv: 0, sec: -1, lead: null, prev: null }; let n = q.g; if (p.pan && c.createStereoPanner) { const s = c.createStereoPanner(); s.pan.value = p.pan; n = link(n, s); } n.connect(this.out);
      if (L) link(q.g, g(L.echo), d); else q.v = VEL.map((v) => { const k = g(v); k.connect(q.g); return k; }); return q;
    });
    this.mix(b.I, t, true);
  }
  mix(I, t, now) { for (const q of this.parts) { const v = (q.p.on ? clamp((I - q.p.on) / 0.08 + 0.5, 0, 1) : 1) * db(q.p.lv + (LEVEL[q.p.i] ?? -20 - (HEARD[q.p.i] ?? -12))); if (Math.abs(v - q.lv) < 0.0005) continue; q.lv = v; if (now) q.g.gain.value = v; else q.g.gain.setTargetAtTime(v, t, 0.6); } }
  time(k) { const a = (k & 3) / 4, s = this.T.swing; return this.t0 + ((k >> 2) + (a < 0.5 ? a * 2 * s : s + (a - 0.5) * 2 * (1 - s))) * this.beat; }
  run(now, to) { const T = this.T, last = T.once ? T.total : Infinity; while (this.step < last) { const t = this.time(this.step); if (t >= to || t >= this.until) return; this.cell(this.step++, t, now); } }
  cell(k, t, now) {
    if (t < now) { if (now - t > 0.05) return; t = now; }                 // the phone was busy: leave late notes out instead of bunching them up
    const T = this.T, c = this.b.c, s = k % T.total, sec = Math.floor(k / T.sec);
    for (const q of this.parts) {
      const list = q.p.ev[s]; if (!list || q.lv < 0.0005) continue;
      if (q.L) { if (q.sec !== sec || !q.lead) { q.lead?.stop(t + 0.4); q.lead = new Lead(c, q.L, q.g, Math.max(now, t - 0.03)); q.sec = sec; } for (const e of list) q.lead.note(t, hz(e.m + (T.key || 0)), (e.l / 4) * this.beat * (q.L.leg ? 1 : 0.94), VEL[e.v], e.sl); continue; }
      const e = bank.get(q.p.i), P = q.P; if (!e) continue;
      for (const a of list) {
        let i = a.i, r = 1; if (P.m) { const m = a.m + (T.key || 0); i = 0; for (let j = 1; j < P.m.length; j++) if (Math.abs(P.m[j] - m) < Math.abs(P.m[i] - m)) i = j; r = Math.pow(2, (m - P.m[i]) / 12); } else if (P.ch) r = Math.pow(2, (T.key || 0) / 12); else if (i === undefined) i = Math.floor(Math.random() * (P.n || 1));
        const n = c.createBufferSource(), at = t + Math.random() * 0.007; n.buffer = e.b; n.playbackRate.value = r; n.connect(q.v[a.v]); n.start(at, i * e.slot, e.end[i]);
        if (P.mono) { try { q.prev?.stop(at + 0.012); } catch { /* over */ } q.prev = n; }
      }
    }
  }
  fade(t, d) { this.until = Math.min(this.until, t + d); this.out.gain.setTargetAtTime(0, t, d / 4); }
  drop() { const t = this.b.now(); for (const q of this.parts) q.lead?.stop(t + 0.05); this.out.disconnect(); }
}
class Band {
  constructor(s) { this.s = s; this.c = s.c; this.now = s.now; this.out = s.music; this.I = 0.2; this.cur = null; this.old = []; this.name = null; this.since = 0; this.done = null; }
  play(name) { name = TUNES[name] ? name : null; if (name === this.name) return; this.name = name; this.done = null; this.since = this.now(); }
  mood(v) { if (Math.abs(v - this.I) < 0.01) return; this.I = v; this.cur?.mix(v, this.now()); }
  tick(ahead = 0.7) {
    const now = this.now(); if (this.cur && this.cur.until < now) { this.cur.drop(); this.done = this.cur.name; this.cur = null; }
    if (this.name !== (this.cur ? this.cur.name : this.done)) this.change(now);
    if (this.old.length) this.old = this.old.filter((q) => { if (q.until + 1 < now) { q.drop(); return false; } q.run(now, now + ahead); return true; });
    this.cur?.run(now, now + ahead);
  }
  change(now) {
    const a = this.cur, T = this.name && arrange(this.name); if (T && !T.need.every((n) => bank.has(n))) { want(T.need, true); work(); return; }       // the players are still tuning
    const twins = a && T && a.T.form === T.form && a.T.ch === T.ch; if (twins && this.name === 'calm' && now - this.since < 8) return;                    // calm down slowly
    let t = now + 0.06, step = 0; if (a) { const q = twins || this.name === 'final' ? 16 : 4; let k = Math.max(0, Math.floor((now + 0.08 - a.t0) / a.beat)) * 4; while (a.time(k) < now + 0.08 || k % q) k += 4; t = a.time(k); if (twins) step = k; }
    if (a) { a.fade(t, twins ? 0.5 : 0.8); this.old.push(a); if (T && !T.once && (twins || this.name === 'final')) this.roll(t, a.beat); }
    this.cur = null; this.s.key = T ? T.key || 0 : 0; if (!T) return;
    this.cur = new Tune(this, this.name, t, step); this.cur.out.gain.setTargetAtTime(db(TUNED[this.name] ?? 0), t - 0.004, twins ? 0.12 : 0.004);
  }
  roll(t, beat) { const e = bank.get('tom'); if (!e || t - beat < this.now()) return; for (let j = 0; j < 4; j++) { const n = this.c.createBufferSource(), g = this.c.createGain(); n.buffer = e.b; g.gain.value = db((LEVEL.tom ?? -8) - 13 + j * 1.5); link(n, g, this.out); n.start(t - beat + (j * beat) / 4, (j > 1 ? 1 : 0) * e.slot, e.end[0]); } }
  halt() { for (const q of [this.cur, ...this.old]) q?.drop(); this.cur = null; this.old = []; this.done = null; }
}
for (const k of ['piz', 'tub', 'bsn', 'uke', 'stb']) INS[k].mono = 1;
const ALIAS = { click: 'tap', toggle: 'tap', tick: 'tap', back: 'close', cancel: 'close', pause: 'close', resume: 'open', deny: 'error', no: 'error', ok: 'select', pick: 'select', sell: 'cash', money: 'cash', send: 'spawn', load: 'tap', unload: 'close', release: 'barrage', start: 'go', win: 'victory', lose: 'defeat' };
const WORM = { wiggler: ['spawn', 1.1], inchworm: ['spawn', 1.35], gummy: ['popJelly', 1], gummini: ['popJelly', 1.4], earworm: ['jingle', 1], doc: ['healWorm', 1], hookworm: ['sHook', 1], nightcrawler: ['sTalon', 0.8], silkworm: ['shield', 1], tapeworm: ['tape', 1], boomworm: ['fizz', 1], giga: ['spawnBig', 1], sandworm: ['quake', 1] };
Stage.prototype.ui = function (n) { const own = (o) => Object.hasOwn(o, n), w = own(WORM) ? WORM[n] : [own(SFX) ? n : own(ALIAS) ? ALIAS[n] : '', 1]; this.say(w[0], 320, 0, w[1], 0, 2); };

// ------------------------------------------------------------------ the public part: phones, taps, sleep
const quiet = (f) => (...a) => { try { return f(...a); } catch { /* sound must never break the game */ } };
const clockNow = () => (G.performance ? performance.now() : Date.now()), taper = (v) => Math.pow(v, 1.6);
let ctx = null, stage = null, band = null, timer = 0, track = null, mood = 0.2, asked = -1e9, seen = null, stuck = 0, watching = false;
const settings = { music: 0.6, sfx: 0.9, set(p) { for (const k of ['music', 'sfx']) if (p && Number.isFinite(p[k])) settings[k] = clamp(p[k], 0, 1); quiet(levels)(); quiet(keepTime)(); } };
function levels() { if (!stage) return; const t = ctx.currentTime; stage.sfx.gain.setTargetAtTime(taper(settings.sfx), t, 0.02); stage.music.gain.setTargetAtTime(taper(settings.music), t, 0.04); }
function open() {
  try { if (G.navigator?.audioSession) G.navigator.audioSession.type = 'ambient'; } catch { /* iPhone only: silent switch and other people's music win */ }
  try { ctx = new AC({ latencyHint: 'balanced' }); } catch { ctx = new AC(); }
  stage = new Stage(ctx); stage.sfx.gain.value = taper(settings.sfx); stage.music.gain.value = taper(settings.music); band = new Band(stage); band.I = mood; band.play(track); seen = null; stuck = 0;
  if (settings.music > 0 && TUNES[track]) want(arrange(track).need); want(['tap', 'open', 'close', 'select', 'error', 'buy', 'place', 'upgrade', 'countdown', 'go', 'pop', 'plink', 'bite', 'spawn', 'hit', 'sEgg', 'yolk', 'peck']);
  for (const t of ['calm', 'battle', 'final', 'win', 'lose', 'menu']) want(arrange(t).need); want(Object.keys(SFX));
}
function wake() {
  if (!ctx || ctx.state === 'running') return; asked = clockNow(); const p = ctx.resume(); if (p?.catch) p.catch(() => {});                                      // also leaves 'interrupted' after a phone call
  const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, RATE); s.connect(ctx.destination); s.start(0);                                            // older iPhones want to hear something start inside the tap
}
function check() {                                                       // some iPhones return from a call with a context that never moves again: make a new one
  const at = clockNow(), t = ctx.currentTime, run = ctx.state === 'running', dead = ctx.state === 'closed'; if (!dead) { if (!seen) { seen = { at, t, run }; return; } if (at - seen.at < 700) return; }
  stuck = seen && t === seen.t ? stuck + (run && seen.run ? 2 : 1) : 0; seen = { at, t, run }; if (stuck < 2 && !dead) return;
  const old = ctx; clearInterval(timer); timer = 0; open(); try { old.close()?.catch?.(() => {}); } catch { /* gone */ }
}
function watch() {
  if (watching || typeof document === 'undefined') return; watching = true;
  const sleep = quiet(() => { seen = null; stuck = 0; keepTime(); if (ctx?.state === 'running') ctx.suspend()?.catch?.(() => {}); }), back = quiet(() => { if (!ctx || hidden()) return; seen = null; stuck = 0; wake(); keepTime(); work(); });
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : back())); for (const e of ['pageshow', 'focus']) G.addEventListener?.(e, back);
}
function keepTime() {                                                       // the sequencer only ticks while somebody can hear it
  const on = !!band && settings.music > 0 && !hidden() && !!(band.name || band.cur || band.old.length);
  if (on && !timer) { timer = setInterval(quiet(beat), 120); beat(); } else if (!on && timer) { clearInterval(timer); timer = 0; } if (band && !(settings.music > 0)) band.halt();
}
function beat() { if (ctx.state !== 'running') return; band.tick(); if (!band.name && !band.cur && !band.old.length) keepTime(); }
const awake = () => !!stage && settings.sfx > 0 && !hidden() && (ctx.state === 'running' || clockNow() - asked < 500);
export const audio = {
  unlock: quiet(() => { if (!AC) return; watch(); if (!ctx) open(); else check(); wake(); keepTime(); work(); }),
  event: quiet((ev, o) => { if (ev && awake()) stage.event(ev, o); }),
  ui: quiet((n) => { if (awake()) stage.ui(n); }),
  music: quiet((n) => { track = n && Object.hasOwn(TUNES, n) ? n : null; if (band) { band.play(track); keepTime(); } }),
  intensity: quiet((v) => { if (!Number.isFinite(v)) return; mood = clamp(v, 0, 1); band?.mood(mood); }),
  settings,
};
// for tools/audiotest only
export const lab = {
  SFX, INS, LEADS, TUNES, HEARD, LEVEL, TUNED, SOFT, WISH, bank, bake, arrange, get: () => ({ ctx, stage, band, timer, todo: todo.length }),
  async ready(names) { for (const n of names) if (!bank.has(n)) bank.set(n, await bake(n)); },
  async scene(sec, play, dry) { const c = new OAC(2, Math.ceil(sec * 44100), 44100); let now = 0; const s = new Stage(c, () => now), b = new Band(s); if (!dry) { s.sfx.gain.value = taper(settings.sfx); s.music.gain.value = taper(settings.music); } for (; now < sec; now += 0.05) play(now, s, b); return new Promise((ok) => { c.oncomplete = (e) => ok(e.renderedBuffer); c.startRendering(); }); },
  async lead(i) { const c = new OAC(1, 64000, RATE), l = new Lead(c, LEADS[i], c.destination, 0); [72, 76, 79, 76].forEach((m, j) => l.note(0.1 + j * 0.4, hz(m), 0.38, 1)); l.stop(1.9); return new Promise((ok) => { c.oncomplete = (e) => ok(e.renderedBuffer); c.startRendering(); }); },
};
