// Draws the board. Reads the simulation, never changes it. Everything here is visual only.
import { ART, WORM_ART, SCENERY, nest as drawNest, FX, drawShot, drawZone, drawStatus, drawBeam } from './art/index.js';
import { W, H, PATH_W, lanePoint } from './maps.js';
import { BIRDS, WORMS, COLORS, BIRD_R, POWERS } from './data.js';
import { geo, pathDist, PATH, CHASE, CHEW, BACK, NEST, RIDE, FREE } from './sim.js';
import { INK, alpha, shape, ell, heart, TAU, lite } from './art/kit.js';

const SPR = 0.86, WSPR = 1.12;                                   // art units -> world units
const mk = (w, h) => { const c = typeof OffscreenCanvas !== 'undefined' && !Renderer.dom ? new OffscreenCanvas(Math.ceil(w), Math.ceil(h)) : Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) }); return c; };
const drawBird = (g, t, o) => { const B = ART[t]; if (o.tier >= 5) return B.dino(g, o); for (const p of ['under', 'body', 'head', 'over']) B.parts[p]?.(g, o); };
const drawHybrid = (g, a, b, o) => {                              // body of one bird, head of the other
  const A = ART[a].parts, B = ART[b].parts, oa = { ...o, tier: 3, spec: o.spec }, ob = { ...o, tier: 3, spec: o.spec2 };
  A.under(g, oa); A.body(g, oa); g.save(); g.globalAlpha = 0.95; B.head(g, ob); g.restore(); A.over?.(g, oa); B.over?.(g, ob);
};

export class Renderer {
  static dom = false;
  constructor(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d', { alpha: false }); this.k = 1; this.cache = new Map(); this.w = new Map(); this.b = new Map();
    this.fx = new FX({ W, H, quality: 2 }); this.quality = 2; this.time = 0; this.beams = []; this.emotes = []; this.rainA = 0; this.nestAng = -1.57; this.cones = new Map();
  }
  // ------------------------------------------------------------- size and sprites
  resize(cssW, cssH, dpr) {
    const cap = [1.5, 2, 3][this.quality], d = Math.min(dpr || 1, cap), pw = Math.round(cssW * d), ph = Math.round(cssH * d);
    this.css = cssW / W; if (this.c.width === pw && this.c.height === ph) return;
    this.c.width = pw; this.c.height = ph; this.c.style.width = cssW + 'px'; this.c.style.height = cssH + 'px'; this.k = pw / W; this.cache.clear(); this.ground = null;
  }
  setQuality(q) { if (q === this.quality) return; this.quality = q; this.fx.quality = q; if (this.last) this.resize(...this.last); }
  setMap(id) { this.map = id; this.geo = geo(id); this.ground = null; this.w.clear(); this.b.clear(); this.fx.clear(); this.beams = []; this.emotes = []; this.ok = null; }
  toWorld(cx, cy) { const r = this.c.getBoundingClientRect(); return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H]; }
  toScreen(x, y) { const r = this.c.getBoundingClientRect(); return [r.left + (x / W) * r.width, r.top + (y / H) * r.height]; }
  sprite(key, half, draw) {
    let s = this.cache.get(key); if (s) return s;
    const px = Math.ceil(half * 2 * this.k), c = mk(px, px), g = c.getContext('2d'); g.translate(px / 2, px / 2); g.scale(this.k, this.k);
    try { draw(g); } catch (e) { console.warn('sprite', key, e); g.fillStyle = '#f0f'; g.fillRect(-9, -9, 18, 18); }
    s = { c, half }; this.cache.set(key, s); return s;
  }
  put(s, x, y, a = 0, sx = 1, sy = sx) {
    const g = this.g, k = this.k; if (a || sx !== 1 || sy !== 1) { const c = Math.cos(a), n = Math.sin(a); g.setTransform(c * sx, n * sx, -n * sy, c * sy, x * k + this.ox, y * k + this.oy); g.drawImage(s.c, -s.c.width / 2, -s.c.height / 2); } else { g.setTransform(1, 0, 0, 1, this.ox, this.oy); g.drawImage(s.c, x * k - s.c.width / 2, y * k - s.c.height / 2); }
  }
  world() { this.g.setTransform(this.k, 0, 0, this.k, this.ox, this.oy); }
  birdSprite(b, frame) {
    const o = { tier: b.tier, spec: b.spec, spec2: b.spec2, mega: !!b.mega, t: frame === 1 ? 0.5 : 0, atk: frame === 2 ? 1 : 0 };
    const key = `b|${b.t}|${b.t2}|${b.tier}|${b.spec}|${b.spec2}|${b.mega}|${frame}`, half = (b.mega ? 96 : b.tier >= 5 ? 72 : 52) * SPR;
    return this.sprite(key, half, (g) => { g.scale(SPR, SPR); b.t2 ? drawHybrid(g, b.t, b.t2, o) : drawBird(g, b.t, o); });
  }
  segSprite(t, i, bite) {
    const A = WORM_ART[t], big = A.r > 20; if (i < 0) return this.sprite(`h|${t}|${bite}`, (A.r * 2.4 + 6) * WSPR, (g) => { g.scale(WSPR, WSPR); A.head(g, { t: 0, bite }); });
    const n = A.segs, tp = 1 + ((A.taper ?? 0.6) - 1) * (n > 1 ? i / (n - 1) : 0);
    return this.sprite(`s|${t}|${i}`, (A.r * (big ? 1.9 : 2.2) + 5) * WSPR, (g) => { g.scale(WSPR * tp, WSPR * tp); A.seg(g, i, n, { t: 0 }); });
  }
  shadow(r) { return this.sprite('sh|' + r, r + 2, (g) => { g.scale(1, 1); g.beginPath(); g.ellipse(0, 0, r, r, 0, 0, TAU); g.fillStyle = 'rgba(24,14,34,.24)'; g.fill(); }); }

  // ------------------------------------------------------------- one frame
  // view: { me, side, sel, ghost:{t,x,y,ok}, lane, showLanes, aim:{r,x,y,color}, steer, tips }
  frame(sim, a, dt, view) {
    const st = sim.st, g = this.g, k = this.k; this.time += dt; this.fx.update(dt); const sh = this.fx.shake; this.ox = sh.x * k; this.oy = sh.y * k;
    if (!this.ground) this.paintGround();
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.ground, this.ox, this.oy); this.world(); this.fx.under(g);
    if (view.showLanes) this.lanes(view, sim);
    if (view.ghost) this.spots(sim, view);
    for (const z of st.Z) { this.world(); g.translate(z.x, z.y); const left = z.k === 'pile' ? z.n / z.n0 : Math.min(1, (z.t1 - st.tick) / 20); const age = (st.tick - z.t + a) / 8; if (z.k === 'pile' && age < 1 && z.fx !== undefined) { const u = Math.max(0, age), hx = (z.fx - z.x) * (1 - u), hy = (z.fy - z.y) * (1 - u) - Math.sin(u * Math.PI) * 26; g.translate(hx, hy); g.rotate(u * 7); drawShot(g, { k: 'poopball' }, this.time); continue; } drawZone(g, z.k === 'tunnel' ? { k: z.k, r: z.r, left, open: Math.max(0, Math.min(1, (st.tick - z.t + a) / Math.max(1, z.op - z.t))), c: this.geo.map.lanes[z.l]?.color } : { k: z.k, r: z.r, left }, this.time); }
    this.holesAndNest(sim, a);
    this.crowd = st.Wm.length; const ws = st.Wm.length > 1 ? st.Wm.slice().sort((p, q) => WORMS[p.t].r - WORMS[q.t].r || p.y - q.y) : st.Wm; const live = new Set();
    for (const w of ws) { live.add(w.id); this.worm(w, sim, a, dt, view); } if (this.w.size > live.size) for (const id of this.w.keys()) if (!live.has(id)) this.w.delete(id);
    this.links(sim, view);
    const sel = view.sel && sim.birds.get(view.sel); if (sel) this.range(sel, sim, view);
    const bl = new Set(); for (const b of st.B) { bl.add(b.id); this.bird(b, sim, a, dt, view); } if (this.b.size > bl.size) for (const id of this.b.keys()) if (!bl.has(id)) this.b.delete(id);
    for (const S of st.S) { const lob = S.lob ? Math.sin((1 - (S.life - a) / S.l0) * Math.PI) * Math.min(46, S.l0 * 3) : 0, x = S.x - (S.roll ? 0 : S.vx * (1 - a)), y = S.y - (S.roll ? 0 : S.vy * (1 - a)); if (lob) this.put(this.shadow(5), x, y, 0, 1 - lob / 110); this.world(); g.translate(x, y - lob); g.rotate(Math.atan2(S.vy, S.vx)); drawShot(g, S.k === 'hook' ? { k: 'hook', ox: S.ox - S.x, oy: S.oy - S.y, a: Math.atan2(S.vy, S.vx) } : S, this.time); }
    this.world(); for (const b of this.beams) { b.life -= dt * b.sp; if (b.life > 0) { if (b.k === 'tracer') { g.globalAlpha = b.life; g.strokeStyle = b.mark ? '#fff27a' : '#fff'; g.lineWidth = 3.2 * b.life; g.beginPath(); b.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); g.globalAlpha = 1; } else if (b.k === 'cone') this.cone(b); else if (b.k === 'ring') { g.globalAlpha = b.life * 0.8; g.strokeStyle = b.c; g.lineWidth = 7 * b.life + 1; g.beginPath(); g.arc(b.x, b.y, b.r * (1 - b.life * b.life), 0, TAU); g.stroke(); g.globalAlpha = 1; } else drawBeam(g, b.pts, b.k, b.life); } } this.beams = this.beams.filter((b) => b.life > 0);
    this.world(); this.fx.over(g); this.weather(sim, dt); this.overlay(sim, view); this.bubbles(sim, dt);
    const f = this.fx.flash; if (f) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = f.a; g.fillStyle = f.color; g.fillRect(0, 0, this.c.width, this.c.height); g.globalAlpha = 1; }
  }
  paintGround() {
    const c = mk(this.c.width, this.c.height), g = c.getContext('2d', { alpha: false }); g.scale(this.k, this.k);
    const S = SCENERY[this.map]; try { S.ground(g, this.geo, W, H); } catch (e) { console.warn('ground', e); g.fillStyle = '#7cc24a'; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = 'round'; g.lineWidth = PATH_W; g.strokeStyle = '#c99c63'; for (const L of this.geo.lanes) { g.beginPath(); for (let i = 0; i < L.n; i++) g.lineTo(L.X[i], L.Y[i]); g.stroke(); } }
    this.ground = c;
  }
  holesAndNest(sim, a) {
    const m = this.geo.map, S = SCENERY[this.map], st = sim.st, n = st.nest, fr = (this.time * 1.6) % 2 < 1 ? 0 : 1;
    m.lanes.forEach((L, i) => { const s = this.sprite(`hole|${this.map}|${i}|${fr}`, 48, (g) => { if (S.hole) S.hole(g, { color: L.color, t: fr * 0.5 }); else { shape(g, ell(0, 0, 26, 22), '#3b2417', { w: 4, ink: L.color }); } }); this.put(s, L.pts[0][0], L.pts[0][1]); });
    const hp = n.hp / n.mx, step = hp > 0.75 ? 1 : hp > 0.5 ? 0.7 : hp > 0.25 ? 0.4 : 0.1, atk = st.tick - n.at < 4 ? 1 : 0; const ta = Math.atan2(n.ly, n.lx); let d = ta - this.nestAng; d = Math.atan2(Math.sin(d), Math.cos(d)); this.nestAng += d * 0.25; const q = Math.round((this.nestAng / TAU) * 32);
    const s = this.sprite(`nest|${step}|${n.lvl}|${fr}|${atk}|${((q % 32) + 32) % 32}`, 64, (g) => drawNest(g, { hp: step, lvl: n.lvl, t: fr * 0.5, atk, look: (q / 32) * TAU })), hurt = st.tick - (this.nestHurt || -99) < 5; this.put(s, m.nest.x + (hurt ? Math.sin(this.time * 90) * 2 : 0), m.nest.y);
    this.bar(m.nest.x, m.nest.y + 50, 74, hp, hp > 0.5 ? '#6fdc4f' : hp > 0.25 ? '#ffc531' : '#ff4d4d', 7);
  }
  lanes(view, sim) {
    const g = this.g; this.world(); g.lineCap = 'round';
    this.geo.lanes.forEach((L, i) => { const on = i === view.lane, col = this.geo.map.lanes[i].color; if (!on) return; g.strokeStyle = alpha(col, 0.9); g.lineWidth = 4; g.setLineDash([2, 17]); g.lineDashOffset = -this.time * 46; g.beginPath(); for (let j = 0; j < L.n; j += 3) g[j ? 'lineTo' : 'moveTo'](L.X[j], L.Y[j]); g.stroke(); g.setLineDash([]); const [x, y] = this.geo.map.lanes[i].pts[0], r = 34 + Math.sin(this.time * 5) * 3; g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); });
  }

  // ------------------------------------------------------------- worms
  worm(w, sim, a, dt, view) {
    const g = this.g, st = sim.st, t = st.tick, A = WORM_ART[w.t], Q = WORMS[w.t]; if (w.m === RIDE) return;
    let R = this.w.get(w.id); const x = w.x - w.dx * (1 - a), y = w.y - w.dy * (1 - a), len = A.segs * A.gap * WSPR, sp = Math.max(1.6, len / 46);
    if (!R) { R = { b: new Float32Array(128), h: 0, n: 0, x, y, a: 0, hp: w.hp, hit: 0, ph: w.id * 1.7, em: 0 }; const L = this.geo.lanes[w.l], hx = w.m === FREE ? 0 : L.X[1] - L.X[0], hy = w.m === FREE ? 1 : L.Y[1] - L.Y[0], l = Math.hypot(hx, hy) || 1; R.a = Math.atan2(hy, hx); for (let i = 0; i < 60; i++) { R.b[i * 2] = x - (hx / l) * sp * (59 - i) * 0.25; R.b[i * 2 + 1] = y - (hy / l) * sp * (59 - i) * 0.25; } R.h = 59; R.n = 60; this.w.set(w.id, R); }
    let ddx = x - R.b[R.h * 2], ddy = y - R.b[R.h * 2 + 1], dd = Math.hypot(ddx, ddy), guard = 0;
    while (dd >= sp && guard++ < 40) { const u = sp / dd, nx = R.b[R.h * 2] + ddx * u, ny = R.b[R.h * 2 + 1] + ddy * u; R.h = (R.h + 1) % 64; R.b[R.h * 2] = nx; R.b[R.h * 2 + 1] = ny; ddx = x - nx; ddy = y - ny; dd = Math.hypot(ddx, ddy); }
    const mv = Math.hypot(x - R.x, y - R.y); let ta = R.a; if (w.m === CHEW || w.m === FREE) { if (w.hx || w.hy) ta = Math.atan2(w.hy, w.hx); } else if (mv > 0.05) ta = Math.atan2(y - R.y, x - R.x); else if (w.m === NEST) ta = Math.atan2(this.geo.map.nest.y - y, this.geo.map.nest.x - x); if (w.cnf > t && w.m === PATH) ta += Math.sin(this.time * 9 + w.id) * 0.9;
    let da = ta - R.a; da = Math.atan2(Math.sin(da), Math.cos(da)); R.a += da * Math.min(1, dt * 14); R.x = x; R.y = y; R.ph += dt * (4 + mv * 5);
    const bur = w.bur > t, sneak = Q.sneak && !(w.m === CHEW || w.m === NEST || w.rev > t); let al = 1; if (bur) al = 0; else if (sneak) al = view.side === 'worms' ? 0.62 : 0.16;
    if (bur) { this.world(); g.translate(x, y); g.fillStyle = 'rgba(92,58,34,.9)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(Math.sin(R.ph + i * 2) * 5, Math.cos(R.ph * 0.8 + i * 2) * 4, Q.r * (0.85 - i * 0.18), Q.r * (0.6 - i * 0.12), 0, 0, TAU); g.fill(); } return; }
    g.globalAlpha = al; const frozen = w.frz > t, wig = frozen ? 0 : A.r * (w.m === CHEW ? 0.34 : 0.2), bite = (w.m === CHEW || w.m === NEST || (w.m === FREE && t - (w.bt - 10) < 4 && w.bt > t)) && Math.sin(R.ph * 2.2) > 0 ? 1 : 0;
    const tape = w.rid ? WORM_ART.tapeworm : null; if (w.sh > 0 && al === 1) { this.world(); g.globalAlpha = 0.5; } g.globalAlpha = al;
    const thin = !Q.big && this.crowd > [60, 110, 150][this.quality], fat = thin ? 1.14 : 1;             // in a huge crowd every second ring and the small signs are left out, so that older phones keep up
    const N = A.segs; for (let i = N - 1; i >= 0; i--) {
      if (thin && i % 2 && i < N - 1) continue;
      const d = ((i + 1) * A.gap * WSPR - dd) / sp, j = Math.max(0, Math.floor(d)), u = d < 0 ? 0 : d - j, p = ((R.h - Math.min(62, j) + 128) % 64) * 2, q = ((R.h - Math.min(63, j + 1) + 128) % 64) * 2; let px, py, qx = R.b[q], qy = R.b[q + 1];
      if (d < 0) { const v = ((i + 1) * A.gap * WSPR) / (dd || 1); px = x + (R.b[R.h * 2] - x) * v; py = y + (R.b[R.h * 2 + 1] - y) * v; } else { px = R.b[p] + (qx - R.b[p]) * u; py = R.b[p + 1] + (qy - R.b[p + 1]) * u; }
      let ax = (i ? R.sx : x) - px, ay = (i ? R.sy : y) - py; const fx = R.b[p] - qx, fy = R.b[p + 1] - qy, an = Math.atan2(fy || ay, fx || ax), o = Math.sin(R.ph - i * 0.85) * wig * Math.min(1, (i + 1) / 3); px += -Math.sin(an) * o; py += Math.cos(an) * o; this.put(this.segSprite(w.t, i), px, py, an, fat + Math.sin(R.ph * 1.3 - i * 1.1) * 0.05);
      if (tape && i % 2 === 1 && i < N - 1) this.put(this.sprite('tape|' + w.t, A.r * 1.6, (c) => { shape(c, ell(0, 0, A.r * 0.34, A.r * 1.08), '#ffd83d', { w: 2.4, rim: 0.12 }); for (let z = -3; z <= 3; z++) { c.fillStyle = INK; c.fillRect(-A.r * 0.18, z * A.r * 0.28 - 0.8, A.r * 0.36, 1.6); } }), px, py, an);
      if (i === N - 1 && w.t === 'boomworm' && this.quality > 0 && Math.random() < 0.3) this.fx.spark?.(px, py);
    }
    this.put(this.segSprite(w.t, -1, bite), x, y, R.a); g.globalAlpha = 1;
    if (sneak && view.side !== 'worms') return;
    const E = w.e, any = E[0] > t || E[1] > t || E[2] > t || E[3] > t || E[4] > t || frozen || w.stn > t || w.sh > 0 || w.cnf > t || w.mk > t; if (any && (!thin || frozen || w.sh > 0)) { this.world(); g.translate(x, y); drawStatus(g, { r: Q.r * WSPR, yolk: E[0] > t, acid: E[1] > t, burn: E[2] > t, wet: E[3] > t && st.rain === 0, chill: E[4] > t, frozen, stun: w.stn > t && !frozen, shield: w.sh > 0, charm: w.cnf > t, marked: w.mk > t }, this.time + w.id); }
    if (w.rage > t && !thin) { this.world(); g.strokeStyle = 'rgba(255,60,40,.75)'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, Q.r * 1.5 + Math.sin(this.time * 18 + w.id) * 2, 0, TAU); g.stroke(); }
    if (w.hp < w.mx - 0.5 || Q.big) this.bar(x, y - Q.r * 1.3 - 9, Q.big ? Q.r * 2.2 : 20, w.hp / w.mx, '#ff5d7a', Q.big ? 6 : 3.4, w.sh > 0 ? Math.min(1, w.sh / w.mx) : 0);
  }
  bar(x, y, w, f, c, h, sh) { const g = this.g; this.world(); g.fillStyle = 'rgba(30,16,28,.85)'; g.fillRect(x - w / 2 - 1.6, y - h / 2 - 1.6, w + 3.2, h + 3.2); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = c; g.fillRect(x - w / 2, y - h / 2, w * Math.max(0, Math.min(1, f)), h); if (sh) { g.fillStyle = '#eaf6ff'; g.fillRect(x - w / 2, y - h / 2, w * sh, h * 0.45); } }

  // ------------------------------------------------------------- birds
  bird(b, sim, a, dt, view) {
    const g = this.g, st = sim.st, t = st.tick, s = sim.stats.get(b.id); if (!s) return; let R = this.b.get(b.id); if (!R) this.b.set(b.id, (R = { a: Math.atan2(b.ly, b.lx), born: this.time, hurt: 0, tier: b.tier, up: 0, px: b.x, py: b.y, cx: b.x, cy: b.y }));
    if (R.tier !== b.tier || R.t2 !== b.t2 || R.mega !== b.mega) { R.up = 0.45; R.tier = b.tier; R.t2 = b.t2; R.mega = b.mega; } R.up = Math.max(0, R.up - dt);
    let x = b.x, y = b.y; const since = t - b.at + a, atk = since < 3.2; let ta = Math.atan2(b.ly, b.lx);
    if (s.fly) { const fx = (b.cx ?? b.x) + b.fx * s.fly, fy = (b.cy ?? b.y) + b.fy * s.fly * 0.8; if (R.ft !== t) { R.px = R.nx ?? fx; R.py = R.ny ?? fy; R.nx = fx; R.ny = fy; R.ft = t; } x = R.px + (fx - R.px) * a; y = R.py + (fy - R.py) * a; if (since > 14) ta = Math.atan2(b.fx * 0.8, -b.fy); this.feeder(b, view); }
    let da = ta - R.a; da = Math.atan2(Math.sin(da), Math.cos(da)); R.a += da * Math.min(1, dt * 16);
    const many = st.P.filter((p) => p.side === 'birds').length > 1, mega = b.mega, dino = b.tier >= 5 && !b.t2, r = mega ? 40 : dino ? 31 : 21;
    if (many || view.sel === b.id) { this.world(); g.beginPath(); g.ellipse(b.x, b.y + 2, 24, 23, 0, 0, TAU); g.fillStyle = alpha(COLORS[st.P[b.o].color % 8], view.sel === b.id ? 0.75 : 0.42); g.fill(); }
    this.put(this.shadow(r), x + 3, y + (s.fly ? 20 : 5), 0, s.fly ? 0.62 : 1);
    if (b.hs > t || b.song > t || s.aura) { this.world(); if (b.hs > t) { g.strokeStyle = 'rgba(255,214,60,.85)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 6 + Math.sin(this.time * 14) * 2, 0, TAU); g.stroke(); } if (b.song > t) this.note(x, y - r - 6, b.id); }
    const pop = Math.min(1, (this.time - R.born) * 5), grow = R.up > 0 ? 1 + Math.sin((R.up / 0.45) * Math.PI) * 0.28 : 1, br = 1 + Math.sin(this.time * 3 + b.id) * 0.018, rec = atk ? (1 - since / 3.2) : 0, sc = (pop < 1 ? 0.4 + 0.6 * pop + Math.sin(pop * Math.PI) * 0.3 : 1) * grow * br;
    const fr = atk ? 2 : s.fly ? (Math.floor(this.time * 24) % 2) : Math.floor(this.time * 1.4 + b.id * 0.37) % 2, hurt = R.hurt > 0 ? Math.sin(this.time * 80) * 1.6 : 0; R.hurt = Math.max(0, R.hurt - dt);
    this.put(this.birdSprite(b, fr), x - Math.cos(R.a) * rec * 2 + hurt, y - Math.sin(R.a) * rec * 2, R.a, sc * (1 + rec * 0.07), sc * (1 - rec * 0.05));
    if (b.sh > 0) { this.world(); g.strokeStyle = 'rgba(190,235,255,.9)'; g.fillStyle = 'rgba(190,235,255,.2)'; g.lineWidth = 2.6; g.beginPath(); g.arc(b.x, b.y, r + 5, 0, TAU); g.fill(); g.stroke(); }
    if (b.hp < b.mx - 0.5) this.bar(b.x, b.y + r + 5, 34, b.hp / b.mx, b.hp / b.mx > 0.5 ? '#6fdc4f' : b.hp / b.mx > 0.25 ? '#ffc531' : '#ff4d4d', 4, b.sh ? Math.min(1, b.sh / b.mx) : 0);
    if (view.sic === b.id) { this.world(); g.strokeStyle = '#ff3b57'; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, 30 + Math.sin(this.time * 9) * 4, 0, TAU); g.stroke(); }
  }
  feeder(b, view) { const s = this.sprite('feeder', 26, (g) => { for (let i = 0; i < 6; i++) { g.save(); g.rotate((i * TAU) / 6); shape(g, ell(9.5, 0, 6.5, 4.8), '#ff7fb2', { w: 2, rim: 0.14, rimW: 2 }); g.restore(); } shape(g, ell(0, 0, 6.5), '#ffd23f', { w: 2, rim: 0.12, rimW: 2, hi: [-1.5, -2, 2, 1.3, 0, 0.7] }); }); this.put(s, b.x, b.y); }
  note(x, y, i) { const g = this.g; g.fillStyle = '#b05cff'; g.strokeStyle = INK; g.lineWidth = 1.6; const u = (this.time * 0.8 + i * 0.3) % 1; g.globalAlpha = 1 - u; g.save(); g.translate(x + Math.sin(u * 7) * 5, y - u * 14); g.beginPath(); g.ellipse(0, 0, 3.6, 2.8, -0.4, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(3.2, -1); g.lineTo(3.2, -10); g.lineTo(7, -8); g.stroke(); g.restore(); g.globalAlpha = 1; }
  range(b, sim, view) { const s = sim.stats.get(b.id), g = this.g, x = s.fly ? b.cx ?? b.x : b.x, y = s.fly ? b.cy ?? b.y : b.y; this.world(); if (s.range < 700) this.ring(x, y, s.range, '#ffffff', 0.14); if (s.taunt) this.ring(b.x, b.y, s.taunt, '#ff8a3d', 0.08); if (s.aura) this.ring(b.x, b.y, s.aura, '#ff7fb2', 0.06); if (b.cp) { const c = sim.birds.get(b.cp); if (c) { g.setLineDash([3, 6]); g.strokeStyle = '#7dffb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(c.x, c.y); g.stroke(); g.setLineDash([]); } } }
  ring(x, y, r, c, f) { const g = this.g; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = alpha(c, f); g.fill(); g.strokeStyle = alpha(c, 0.75); g.lineWidth = 2; g.stroke(); }
  links(sim, view) { const g = this.g; this.world(); for (const d of sim.st.duo) { const a = sim.birds.get(d.a), b = sim.birds.get(d.b); if (!a || !b) continue; const on = view.sel === a.id || view.sel === b.id, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; g.strokeStyle = on ? '#ff5f9e' : 'rgba(255,95,158,.55)'; g.lineWidth = on ? 4 : 2.6; g.setLineDash([5, 5]); g.lineDashOffset = -this.time * 12; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]); const u = 1 + Math.sin(this.time * 4 + a.id) * 0.12; shape(g, heart(mx, my, 6 * u), '#ff5f9e', { w: 2, rim: 0 }); } }
  cone(b) { const g = this.g, an = Math.atan2(b.ly, b.lx), n = this.quality ? 5 : 3; g.save(); g.translate(b.x, b.y); g.rotate(an); const f = b.life; for (let i = n; i >= 1; i--) { const u = i / n, d = b.r * u * (1.06 - f * 0.12), w = 6 + b.r * 0.34 * u; g.globalAlpha = (0.85 - u * 0.4) * Math.min(1, f * 1.6); g.fillStyle = b.blue ? ['#e8fbff', '#8fe4ff', '#3fb4ff', '#2f6dff', '#4a3cff'][i - 1] : ['#fff6b8', '#ffd84a', '#ff9a2e', '#ff5a26', '#e2332a'][i - 1]; g.beginPath(); g.ellipse(d * 0.72 + 10, Math.sin(this.time * 40 + i * 2) * 3 * u, d * 0.36 + 5, w * (0.8 + 0.2 * Math.sin(this.time * 31 + i)), 0, 0, TAU); g.fill(); } g.restore(); g.globalAlpha = 1; }

  // ------------------------------------------------------------- overlays
  spots(sim, view) {                                             // while placing: tint the ground where a bird may not go
    const g = this.g; if (!this.ok || this.ok.k !== this.k || this.ok.map !== this.map) { const c = mk(160, 200), q = c.getContext('2d'); q.fillStyle = 'rgba(190,20,40,.34)'; for (let y = 0; y < 200; y++) for (let x = 0; x < 160; x++) { const wx = x * 4 + 2, wy = y * 4 + 2; let bad = wx < 24 || wx > W - 24 || wy < 24 || wy > H - 24 || pathDist(this.geo, wx, wy) < PATH_W / 2 + BIRD_R * 0.72; for (const [bx, by, br] of this.geo.map.blocks) if (Math.hypot(wx - bx, wy - by) < br + BIRD_R * 0.7) bad = true; const n = this.geo.map.nest; if (Math.hypot(wx - n.x, wy - n.y) < n.r + BIRD_R + 6) bad = true; if (bad) q.fillRect(x, y, 1, 1); } this.ok = { c, k: this.k, map: this.map }; }
    g.setTransform(1, 0, 0, 1, this.ox, this.oy); g.imageSmoothingEnabled = true; g.drawImage(this.ok.c, 0, 0, this.c.width, this.c.height); this.world(); for (const b of sim.st.B) { g.beginPath(); g.arc(b.x, b.y, BIRD_R * 2 - 4, 0, TAU); g.fillStyle = 'rgba(190,20,40,.26)'; g.fill(); }
  }
  overlay(sim, view) {
    const g = this.g; this.world(); const G = view.ghost;
    if (G) { const B = BIRDS[G.t]; this.ring(G.x, G.y, Math.min(700, B.range), G.ok ? '#ffffff' : '#ff3b57', G.ok ? 0.2 : 0.16); if (B.taunt) this.ring(G.x, G.y, B.taunt, '#ff8a3d', 0.08); for (const b of sim.st.B) if (b.t !== G.t && !b.t2 && Math.hypot(b.x - G.x, b.y - G.y) < 80 && !sim.st.duo.some((d) => d.a === b.id || d.b === b.id)) { shape(g, heart((b.x + G.x) / 2, (b.y + G.y) / 2, 8), '#ff5f9e', { w: 2.2, rim: 0 }); break; } g.globalAlpha = G.ok ? 1 : 0.6; this.put(this.birdSprite({ t: G.t, t2: '', tier: 0, spec: -1, spec2: -1, mega: 0 }, 0), G.x, G.y, -1.57, 1.08); g.globalAlpha = 1; this.world(); }
    if (view.aim) { const q = view.aim; this.ring(q.x, q.y, q.r, q.color || '#ffd23f', 0.2); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(q.x - 9, q.y); g.lineTo(q.x + 9, q.y); g.moveTo(q.x, q.y - 9); g.lineTo(q.x, q.y + 9); g.stroke(); }
    if (view.steer) { const w = sim.worms.get(view.steer.w); if (w) { g.setLineDash([6, 8]); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.moveTo(w.x, w.y); g.lineTo(view.steer.x, view.steer.y); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(view.steer.x, view.steer.y, 16 + Math.sin(this.time * 8) * 3, 0, TAU); g.stroke(); } }
    if (view.tips) for (const b of sim.st.B) { if (view.tips === 'birds') { g.strokeStyle = '#ff3b57'; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, 27 + Math.sin(this.time * 7 + b.id) * 2, 0, TAU); g.stroke(); } }
    if (view.pairs) for (const id of view.pairs) { const b = sim.birds.get(id); if (b) { g.strokeStyle = '#8affc1'; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, 28 + Math.sin(this.time * 7) * 3, 0, TAU); g.stroke(); } }
  }
  weather(sim, dt) {
    const g = this.g, st = sim.st, on = st.rain > 0 && !st.over ? 1 : 0; this.rainA += (on - this.rainA) * Math.min(1, dt * 2.5); g.setTransform(1, 0, 0, 1, 0, 0); const cw = this.c.width, ch = this.c.height, dawn = Math.max(0, 1 - sim.prog * 2.2);
    if (dawn > 0.02) { g.globalAlpha = 0.2 * dawn; g.fillStyle = '#ff8f6b'; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
    if (st.ot) { g.globalAlpha = 0.1 + 0.05 * Math.sin(this.time * 6); g.fillStyle = '#ff2f2f'; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; }
    if (this.rainA > 0.02) { g.globalAlpha = this.rainA * 0.2; g.fillStyle = '#27476e'; g.fillRect(0, 0, cw, ch); g.globalAlpha = this.rainA * 0.6; g.strokeStyle = '#d7efff'; g.lineWidth = 1.4 * this.k; g.beginPath(); const n = [26, 50, 80][this.quality]; for (let i = 0; i < n; i++) { const s = (i * 97.13) % 1, x = ((i * 137.5 + this.time * 60) % (W + 60)) * this.k, y = (((i * 91.7 + this.time * (900 + (i % 7) * 60)) % (H + 80)) - 40) * this.k; g.moveTo(x, y); g.lineTo(x - 5 * this.k, y + 20 * this.k); } g.stroke(); g.globalAlpha = 1; }
  }
  emote(by, k, sim) { this.emotes = this.emotes.filter((e) => e.by !== by); this.emotes.push({ by, k, t: 2.6 }); }
  bubbles(sim, dt) { if (!this.emotes.length || !this.drawEmote) return; const g = this.g, m = this.geo.map; for (const e of this.emotes) { e.t -= dt; const p = sim.st.P[e.by]; if (!p) continue; const same = sim.st.P.map((q, i) => (q.side === p.side ? i : -1)).filter((i) => i >= 0), j = same.indexOf(e.by), up = m.nest.y > 500; const bx = p.side === 'birds' ? m.nest.x + (j - (same.length - 1) / 2) * 92 : 70 + ((W - 140) * (j + 0.5)) / same.length, by = p.side === 'birds' ? m.nest.y - 92 : 104; this.world(); g.translate(bx, by); const u = Math.min(1, (2.6 - e.t) * 6) * Math.min(1, e.t * 5); g.scale(u, u); this.drawEmote(g, e.k, p); } this.emotes = this.emotes.filter((e) => e.t > 0); }

  // ------------------------------------------------------------- simulation events
  event(ev, sim, view) {
    const me = view.me, own = (i) => i === me; let mine = false;
    switch (ev.e) {
      case 'snipe': this.beams.push({ k: 'tracer', pts: ev.pts, life: 1, sp: 6, mark: ev.mark }); return;
      case 'zap': this.beams.push({ k: 'zap', pts: ev.pts, life: 1, sp: 4.5 }); this.fx.event(ev, { mine, side: view.side }); return;
      case 'cone': this.beams.push({ k: 'cone', x: ev.x, y: ev.y, lx: ev.lx, ly: ev.ly, r: ev.r, blue: ev.blue, life: 1, sp: 4 }); return;
      case 'pulse': this.beams.push({ k: 'ring', x: ev.x, y: ev.y, r: ev.r, c: ev.k === 'freeze' ? '#eafcff' : '#9fe6ff', life: 1, sp: ev.k === 'freeze' ? 1.8 : 3 }); break;
      case 'emote': this.emote(ev.by, ev.k, sim); return;
      case 'bite': { const R = this.b.get(ev.b); if (R) R.hurt = 0.12; mine = own(ev.by); break; }
      case 'nestHit': this.nestHurt = sim.st.tick; mine = own(ev.by); break;
      case 'pop': case 'steal': case 'income': case 'sell': mine = own(ev.by) || (ev.by === -2 && view.side === 'birds'); break;
      case 'eaten': mine = own(ev.own); break;
    }
    this.fx.event(ev, { mine, side: view.side });
  }
}
