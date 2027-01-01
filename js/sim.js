// The whole game world. Pure, deterministic, no DOM: every phone runs this same code and only
// player commands travel between them. State (this.st) is plain JSON. Anything visual or
// audible is announced through this.ev, which is emptied at the start of every tick.
import { geometry, W, H, PATH_W, STEP } from './maps.js';
import { RULES as R, BIRDS, WORMS, WORM_IDS, MUTATIONS, BARRAGE, QUEUE_MAX, POWERS, NEST_UP, HYBRID_UP, FUSE_COST, FUSE_REACH, BESTIE_REACH, BIRD_R, reactionOf, statsOf, nextUpgrade, ELS } from './data.js';
import { sin, cos, dist, d2, clamp, rand } from './dmath.js';

export const TPS = 20, DT = 1 / TPS;
const T = (sec) => Math.round(sec * TPS);
export const PATH = 0, CHASE = 1, CHEW = 2, BACK = 3, NEST = 4, RIDE = 5, FREE = 6;
const YOLK = 0, POOP = 1, FIRE = 2, WATER = 3, ICE = 4, ZAP = 5, EI = { yolk: 0, poop: 1, fire: 2, water: 3, ice: 4, zap: 5 };
const SLOTS = 10, DIRX = [], DIRY = [];
for (let i = 0; i < SLOTS; i++) { DIRX.push(cos(i * 0.6283185307179586)); DIRY.push(sin(i * 0.6283185307179586)); }
const CHEAPEST = Math.min(...WORM_IDS.map((k) => WORMS[k].cost));

// ------------------------------------------------------------------ map helpers
const GEO = {};
export function geo(id) {
  if (GEO[id]) return GEO[id];
  const g = geometry(id); let sum = 0;
  for (const L of g.lanes) {
    L.NX = []; L.NY = []; sum += L.len;
    for (let i = 0; i < L.n; i++) {
      const a = i ? i - 1 : 0, b = i < L.n - 1 ? i + 1 : i, dx = L.X[b] - L.X[a], dy = L.Y[b] - L.Y[a], l = Math.sqrt(dx * dx + dy * dy) || 1;
      L.NX.push(-dy / l); L.NY.push(dx / l);
    }
  }
  const avg = sum / g.lanes.length;
  g.spd = (g.map.spd || 0.5 + (0.5 * avg) / 1576) * (R.mapSpeed[id] || 1);
  return (GEO[id] = g);
}
export function pathDist(g, x, y) {
  let m = 1e9;
  for (const L of g.lanes) for (let i = 0; i < L.n; i++) { const dx = L.X[i] - x, dy = L.Y[i] - y, d = dx * dx + dy * dy; if (d < m) m = d; }
  return Math.sqrt(m);
}

// computer worms that face people are thinner on the easy levels
function softer(ps) { let l = 3; for (const p of ps) if (p.side === 'worms') l = p.bot ? Math.min(l, clamp(p.level | 0, 0, 3)) : 3; for (const p of ps) { if (p.side === 'worms' && !p.bot) return 1; } return ps.some((p) => p.side === 'birds' && !p.bot) ? R.softWorms[l] : 1; }
function fresh(cfg) {
  const len = clamp(+cfg.len || 8, 2, 30), nb = cfg.players.filter((p) => p.side === 'birds').length || 1, nw = cfg.players.filter((p) => p.side === 'worms').length || 1;
  const F = 1 + R.teamScale * (Math.max(nb, nw) - 1), Fb = (nb < nw ? 1 + (F - 1) * R.solo.birds : F) * (1 + R.crew.birds * Math.max(0, nb - nw)), pace = clamp(8 / len, 0.7, 1.7);
  const st = {
    v: 1, map: cfg.map, seed: cfg.seed | 0, rng: (cfg.seed | 0) ^ 0x5bd1e995, tick: 0, nid: 1, len: T(len * 60), F, pace, wp: 1 + (pace - 1) * R.wormPace[pace > 1 ? 1 : 0], gang: (1 + R.gang * (Fb * Math.sqrt(Fb) - 1)) * softer(cfg.players), mix: 1 / (1 + R.mix * (nb - 1)), ot: 0, over: '', why: '', endT: 0,
    nest: { hp: 0, mx: 0, lvl: 0, cd: 0, at: -99, lx: 0, ly: -1 }, land: 0, full: 0, nf: 0, woke: 0, loan: 0, brokeT: 0, rain: 0, rains: 0, nextRain: T(R.rainEvery),
    P: [], B: [], Wm: [], S: [], Z: [], duo: [], strikes: [],
  };
  const g = geo(cfg.map);
  st.nest.hp = st.nest.mx = Math.round(R.nestHp * F * (g.map.nestHp || 1));
  for (const p of cfg.players) {
    const mates = p.side === 'birds' ? nb : nw, more = mates * 2 - nb - nw, share = ((more < 0 ? 1 + (F - 1) * R.solo[p.side] : F) / mates) * (1 + R.crew[p.side] * Math.max(0, more)), lv = clamp(p.level | 0, 0, 3), kind = p.bot && cfg.players.some((q) => q.side !== p.side && !q.bot), hc = p.bot ? (kind ? R.gentle[p.side] : R.handicap)[lv] : 1;
    st.P.push({ side: p.side, name: String(p.name || '').slice(0, 14), color: p.color | 0, bot: p.bot ? 1 : 0, level: p.level | 0, sh: share, hc, cash: Math.round((p.side === 'birds' ? R.startBirds : R.startWorms) * share * hc * (kind ? R.slowStart[lv] : 1)), tum: 0, fed: 0, cd: {}, mut: { skin: 0, teeth: 0, slime: 0 }, rush: 0, q: [], out: [], sicB: 0, sicT: 0, st: { earned: 0, spent: 0, kills: 0, dmg: 0, eaten: 0, sent: 0, combo: 0, heal: 0, big: 0, stolen: 0 } });
  }
  return st;
}

// commands come from other phones: every field that is there must have the right type and a sane size
const num = (v) => typeof v === 'number' && v > -1e5 && v < 1e5;
function wellFormed(c) {
  if (typeof c !== 'object' || typeof c.k !== 'string') return false;
  for (const f of ['n', 'l', 'x', 'y', 'to']) if (c[f] !== undefined && !num(c[f])) return false;
  for (const f of ['t', 'p']) if (c[f] !== undefined && typeof c[f] !== 'string') return false;
  if (c.s !== undefined && c.s !== null && !num(c.s)) return false;
  return c.v === undefined || typeof c.v === 'boolean' || num(c.v);
}

export class Sim {
  constructor(cfg, json) {
    this.ev = [];
    this.st = json ? (typeof json === 'string' ? JSON.parse(json) : json) : fresh(cfg);
    this.g = geo(this.st.map);
    this.birds = new Map(); this.worms = new Map(); this.stats = new Map();
    for (const w of this.st.Wm) this.worms.set(w.id, w);
    this.refresh();
  }
  json() { return JSON.stringify(this.st); }
  hash() {                                             // cheap fingerprint to notice two phones drifting apart
    const s = this.st; let h = (s.rng ^ s.tick) | 0;
    const add = (v) => { h = Math.imul(h ^ ((v * 64) | 0), 16777619); };
    for (const p of s.P) add(p.cash); add(s.nest.hp); add(s.land * 100);
    for (const b of s.B) { add(b.hp); add(b.id); } for (const w of s.Wm) { add(w.x); add(w.y); add(w.hp); } add(s.S.length); add(s.Z.length);
    return h >>> 0;
  }
  get prog() { return Math.min(1, this.st.tick / this.st.len); }
  get left() { return Math.max(0, (this.st.len - this.st.tick) / TPS); }
  emit(o) { this.ev.push(o); }
  pay(pi, amt) { const p = this.st.P[pi]; if (!p || !(amt > 0)) return; p.cash += amt; p.st.earned += amt; }
  payBirds(amt) { const l = this.st.P; let n = 0; for (const p of l) if (p.side === 'birds') n++; for (let i = 0; i < l.length; i++) if (l[i].side === 'birds') this.pay(i, amt / n); }

  // ---------------------------------------------------------------- derived bird stats
  refresh() {
    const st = this.st, B = st.B; this.birds.clear(); this.stats.clear();
    for (const b of B) { this.birds.set(b.id, b); this.stats.set(b.id, statsOf(b)); }
    const hype = new Map();
    for (const b of B) {                               // parrots copy the closest bird that is not a parrot
      const s = this.stats.get(b.id); b.cp = 0;
      if (!s.copy) continue;
      let best = null, bd = s.reach * s.reach;
      for (const o of B) { if (o === b || BIRDS[o.t].copy) continue; const d = d2(b.x, b.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
      if (!best) continue;
      b.cp = best.id;
      const src = statsOf(best);
      for (const q of src.w) { if (q.k === 'heal') continue; const c = {}; for (const k in q) c[k] = q[k]; if (c.dmg) c.dmg *= s.copy; c.cd *= s.echo; if (c.max) c.max = Math.ceil(c.max * 0.6); s.w.push(c); if (q.range > s.range && q.k !== 'gulp') s.range = q.range; }
      if (s.hype > (hype.get(best.id) || 0)) hype.set(best.id, s.hype);
    }
    for (const [id, h] of hype) for (const q of this.stats.get(id).w) if (q.dmg) q.dmg *= 1 + h;
    for (const b of B) {                               // auras: only the strongest of each kind counts
      const s = this.stats.get(b.id); let rate = 0, rng = 0, dm = 0;
      for (const o of B) { const a = this.stats.get(o.id); if (!a.aura || o === b) continue; if (d2(b.x, b.y, o.x, o.y) < a.aura * a.aura) { if (a.buffRate > rate) rate = a.buffRate; if (a.buffRange > rng) rng = a.buffRange; if (a.buffDmg > dm) dm = a.buffDmg; } }
      s.rate = 1 + rate; if (dm) for (const q of s.w) if (q.dmg) q.dmg *= 1 + dm;
      if (rng) { for (const q of s.w) if (q.k === 'proj' || q.k === 'lob' || q.k === 'snipe' || q.k === 'chain') q.range *= 1 + rng; s.range *= 1 + rng; }
      if (b.mx !== s.hp) { const up = s.hp - (b.mx || 0); b.mx = s.hp; b.hp = clamp(b.hp + Math.max(0, up), 1, s.hp); }
      while (b.cds.length < s.w.length) b.cds.push(st.tick + 6 + b.cds.length * 3);
      b.cds.length = s.w.length;
    }
    // besties: closest free pairs of different birds, kept while both live and stand close
    const used = new Set(), keep = [];
    for (const d of st.duo) { const a = this.birds.get(d.a), b = this.birds.get(d.b); if (a && b && !a.t2 && !b.t2) { used.add(d.a); used.add(d.b); keep.push(d); } }
    for (const a of B) {
      if (used.has(a.id) || a.t2) continue;
      let best = null, bd = BESTIE_REACH * BESTIE_REACH;
      for (const b of B) { if (b === a || used.has(b.id) || b.t2 || b.t === a.t) continue; const d = d2(a.x, a.y, b.x, b.y); if (d < bd) { bd = d; best = b; } }
      if (best) { used.add(a.id); used.add(best.id); keep.push({ a: a.id, b: best.id, cd: st.tick + T(4) }); }
    }
    st.duo = keep;
  }

  // ---------------------------------------------------------------- placement
  canPlace(x, y, ignore) {
    if (!(x >= 24 && x <= W - 24 && y >= 24 && y <= H - 24)) return false;
    const n = this.g.map.nest;
    if (dist(x, y, n.x, n.y) < n.r + BIRD_R + 6) return false;
    for (const [bx, by, br] of this.g.map.blocks) if (dist(x, y, bx, by) < br + BIRD_R * 0.7) return false;
    for (const L of this.g.lanes) if (dist(x, y, L.X[0], L.Y[0]) < 34 + BIRD_R) return false;
    for (const b of this.st.B) if (b.id !== ignore && dist(x, y, b.x, b.y) < BIRD_R * 2 - 3) return false;
    return pathDist(this.g, x, y) >= PATH_W / 2 + BIRD_R * 0.72;
  }

  // ---------------------------------------------------------------- commands
  command(pi, c) {
    const st = this.st, p = Number.isInteger(pi) ? st.P[pi] : null; if (!p || !c || st.over || !wellFormed(c)) return false;
    const buy = (n) => { if (p.cash < n) return false; p.cash -= n; p.st.spent += n; return true; };
    if (c.k === 'gift') { const q = st.P[c.to]; if (!q || q === p || q.side !== p.side || !num(c.n)) return false; const n = Math.floor(c.n); if (n < 1 || p.cash < n) return false; p.cash -= n; q.cash += n; this.emit({ e: 'gift', from: pi, to: c.to, amt: n }); return true; }
    if (c.k === 'emote') { if (!num(c.n)) return false; this.emit({ e: 'emote', by: pi, k: clamp(c.n | 0, 0, 11) }); return true; }
    if (c.k === 'pow') return this.power(pi, p, c);
    if (p.side === 'birds') {
      const b = this.birds.get(c.b), mine = b && b.o === pi;
      if (c.k === 'place') {
        const B = BIRDS[c.t]; if (!Object.hasOwn(BIRDS, c.t) || !num(c.x) || !num(c.y)) return false;
        const x = Math.round(c.x), y = Math.round(c.y); if (!this.canPlace(x, y) || !buy(B.cost)) return false;
        const id = st.nid++, a = rand(st) * 6.28;
        st.B.push({ id, o: pi, t: c.t, t2: '', x, y, hp: B.hp, mx: B.hp, sh: 0, tier: 0, spec: -1, spec2: -1, hy: 0, mega: 0, tg: B.tg || 0, cds: [], ring: new Array(SLOTS).fill(0), inv: B.cost, hs: 0, song: 0, ven: 0, hl: 0, bst: 0, at: -99, lx: cos(a), ly: sin(a), px: x, py: y, fx: 1, fy: 0, kills: 0, cp: 0 });
        this.refresh(); this.emit({ e: 'place', b: id, x, y, type: c.t, by: pi }); return true;
      }
      if (c.k === 'up' && mine) {
        const spec = c.s === 1 ? 1 : 0, u = nextUpgrade(b, spec); if (!u) return false;
        if (!b.t2 && b.tier === 4 && st.B.some((o) => o !== b && o.o === pi && o.t === b.t && !o.t2 && !o.mega && o.tier === 5 && o.spec === b.spec)) return false;   // one tier 5 of each kind
        if (!buy(u.c)) return false;
        b.inv += u.c;
        if (b.t2) b.hy++; else { if (b.tier === 2) b.spec = spec; b.tier++; }
        this.refresh(); this.emit({ e: 'up', b: b.id, x: b.x, y: b.y, tier: b.t2 ? 3 : b.tier, spec: b.spec, dino: !b.t2 && b.tier === 5, type: b.t, by: pi });
        if (!b.t2 && b.tier === 5) this.roar(b, 150, 1.6, 60);
        return true;
      }
      if (c.k === 'sell' && mine) { const v = Math.floor(b.inv * R.sell); p.cash += v; this.dropBird(b); this.emit({ e: 'sell', x: b.x, y: b.y, cash: v, by: pi }); this.refresh(); return true; }
      if (c.k === 'tg' && mine && num(c.v)) { b.tg = clamp(c.v | 0, 0, 2); return true; }
      if (c.k === 'fly' && mine && num(c.x) && num(c.y)) { if (!this.stats.get(b.id).fly) return false; b.px = clamp(Math.round(c.x), 20, W - 20); b.py = clamp(Math.round(c.y), 20, H - 20); return true; }
      if (c.k === 'fuse' && mine) {
        const q = this.birds.get(c.c); if (!this.canFuse(b, q) || !buy(FUSE_COST)) return false;
        this.dropBird(q); b.t2 = q.t; b.spec2 = q.spec; b.tier = 3; b.hy = 0; b.inv += q.inv + FUSE_COST; b.cds = []; b.mx = 0; b.hp = 0; b.kills += q.kills;
        this.refresh(); b.hp = b.mx; this.emit({ e: 'fuse', x: b.x, y: b.y, a: b.t, b: b.t2, x2: q.x, y2: q.y, by: pi }); return true;
      }
      if (c.k === 'mega' && mine) {
        const q = this.birds.get(c.c); if (!this.canMega(b, q) || !buy(BIRDS[b.t].mega.c)) return false;
        this.dropBird(q); b.mega = 1; b.inv += q.inv + BIRDS[b.t].mega.c; b.mx = 0; b.hp = 0; b.kills += q.kills; b.cds = [];
        this.refresh(); b.hp = b.mx; this.emit({ e: 'mega', x: b.x, y: b.y, type: b.t, x2: q.x, y2: q.y }); this.roar(b, 2000, 2.6, 260); return true;
      }
      if (c.k === 'nest') {
        const u = NEST_UP[st.nest.lvl]; if (!u || !buy(Math.round(u.c * st.F))) return false; const n = st.nest; n.lvl++;
        const add = n.lvl === 1 ? 0.3 : n.lvl === 4 ? 0.6 : 0.08, up = Math.round(R.nestHp * st.F * add); n.mx += up; n.hp = Math.min(n.mx, n.hp + up); this.emit({ e: 'nestUp', lvl: n.lvl }); return true;
      }
      return false;
    }
    // ---- worms
    if (c.k === 'rush') { p.rush = c.v ? 1 : 0; return true; }
    if (c.k === 'steer') { const w = this.worms.get(c.w); if (!w || w.o !== pi || w.m !== FREE || !num(c.x) || !num(c.y)) return false; w.tx = clamp(c.x, 10, W - 10); w.ty = clamp(c.y, 10, H - 10); w.au = st.tick + T(4); return true; }
    if (c.k === 'mut') { const m = Object.hasOwn(MUTATIONS, c.t) && MUTATIONS[c.t]; if (!m || p.mut[c.t] >= 5 || !buy(Math.round(m.c[p.mut[c.t]] * p.sh))) return false; p.mut[c.t]++; this.emit({ e: 'mutate', by: pi, k: c.t, lvl: p.mut[c.t] }); return true; }
    if (st.ot) return false;
    const ln = clamp(c.l | 0, 0, this.g.lanes.length - 1);
    if (c.k === 'send') {
      const Q = Object.hasOwn(WORMS, c.t) && WORMS[c.t]; if (!Q || Q.hidden) return false;
      if (Q.free && (this.prog < R.wake || st.Wm.some((w) => w.o === pi && w.t === c.t) || p.out.some((o) => o.t === c.t))) return false;                     // one sandworm at a time
      const n = Q.free ? 1 : clamp(c.n | 0, 1, 10); let k = 0;
      while (k < n && p.out.length < 120 && buy(Q.cost)) { p.out.push({ t: c.t, l: ln, f: 0 }); k++; }
      return k > 0;
    }
    if (c.k === 'load') { const Q = Object.hasOwn(WORMS, c.t) && WORMS[c.t]; if (!Q || Q.hidden || Q.free) return false; const n = clamp(c.n | 0, 1, 10); let k = 0; while (k < n && p.q.length < QUEUE_MAX && buy(Q.cost)) { p.q.push(c.t); k++; } return k > 0; }
    if (c.k === 'unload') { if (!p.q.length) return false; if (c.all) { for (const t of p.q) { p.cash += WORMS[t].cost; p.st.spent -= WORMS[t].cost; } p.q = []; } else { const t = p.q.pop(); p.cash += WORMS[t].cost; p.st.spent -= WORMS[t].cost; } return true; }
    if (c.k === 'release') {
      if (!p.q.length) return false;
      const n = p.q.length, f = barrageFlags(p.q); let mask = 0; BARRAGE.forEach((b, i) => { if (f.includes(b.id)) mask |= 1 << i; });
      const rank = p.q.map((t, i) => [t, i]).sort((a, b) => WORMS[b[0]].cost - WORMS[a[0]].cost || a[1] - b[1]);                        // big ones lead
      for (const [t] of rank) p.out.push({ t, l: ln, f: mask, n });
      p.q = []; if (n > p.st.big) p.st.big = n;
      const L = this.g.lanes[ln]; this.emit({ e: 'barrage', n, lane: ln, by: pi, x: L.X[0], y: L.Y[0], f }); return true;
    }
    return false;
  }
  canFuse(a, b) { return !!a && !!b && a !== b && a.o === b.o && a.t !== b.t && !a.t2 && !b.t2 && !a.mega && !b.mega && a.tier >= 3 && b.tier >= 3 && a.tier < 5 && b.tier < 5 && dist(a.x, a.y, b.x, b.y) <= FUSE_REACH; }
  canMega(a, b) { return !!a && !!b && a !== b && a.o === b.o && a.t === b.t && !a.mega && !b.mega && !a.t2 && !b.t2 && a.tier === 5 && b.tier === 5 && a.spec !== b.spec; }
  dropBird(b) {
    const i = this.st.B.indexOf(b); if (i >= 0) this.st.B.splice(i, 1); this.birds.delete(b.id); b.gone = 1;
    for (const w of this.st.Wm) if (w.b === b.id && (w.m === CHASE || w.m === CHEW)) this.leave(w, 0);
  }
  roar(b, r, secs, dmg) { this.emit({ e: 'roar', x: b.x, y: b.y, r, mega: b.mega }); for (const w of this.st.Wm) if (!w.dead && dist(w.x, w.y, b.x, b.y) < r) { this.stun(w, secs); this.hurt(w, dmg, b.o, 1, 'plain', b); } }

  power(pi, p, c) {
    const st = this.st, Q = Object.hasOwn(POWERS[p.side], c.p) && POWERS[p.side][c.p]; if (!Q || (p.cd[c.p] || 0) > st.tick) return false;
    const x = c.x, y = c.y; if ((Q.need === 'point' || Q.need === 'path') && !(x >= 0 && x <= W && y >= 0 && y <= H)) return false;
    let ex = W / 2, ey = H / 2;
    if (c.p === 'sic') { const b = this.birds.get(c.b); if (!b) return false; p.sicB = b.id; p.sicT = st.tick + T(Q.t); ex = b.x; ey = b.y; }
    else if (c.p === 'rage') { for (const w of st.Wm) if (w.o === pi) w.rage = st.tick + T(Q.t); }
    else if (c.p === 'burrow') { for (const w of st.Wm) if (w.o === pi && w.m !== RIDE) w.bur = st.tick + T(Q.t); }
    else if (c.p === 'mud') { st.Z.push({ id: st.nid++, k: 'mud', x, y, r: Q.r, t: st.tick, t1: st.tick + T(Q.t), o: pi }); ex = x; ey = y; }
    else if (c.p === 'tunnel') {                       // a second hole on the path: rumbles for 2 s, then it is open
      let m = 4900, l = -1, i = 0; this.g.lanes.forEach((L, j) => { for (let k = 0; k < L.n; k++) { const d = d2(x, y, L.X[k], L.Y[k]); if (d <= m && (d < m || l < 0)) { m = d; l = j; i = k; } } }); if (l < 0) return false;
      const L = this.g.lanes[l]; i = clamp(i, Math.ceil((L.len * 0.12) / STEP), Math.floor((L.len * 0.6) / STEP)); ex = L.X[i]; ey = L.Y[i]; const op = st.tick + T(2);
      st.Z = st.Z.filter((z) => z.k !== 'tunnel' || z.o !== pi); st.Z.push({ id: st.nid++, k: 'tunnel', l, s: i * STEP, x: ex, y: ey, r: 26, o: pi, t: st.tick, t1: op + T(Q.t), op }); this.emit({ e: 'tunnel', x: ex, y: ey, by: pi, l });
    }
    else if (c.p === 'rooster') { for (const b of st.B) if (b.o === pi) b.hs = st.tick + T(Q.t); }
    else if (c.p === 'flyby') { const d = 26 + 95 * this.prog; for (let i = 0; i < 12; i++) { const a = rand(st) * 6.283, r = Q.r * Math.sqrt(rand(st)); st.strikes.push({ t: st.tick + 8 + i * 2, x: x + cos(a) * r, y: y + sin(a) * r, dmg: d, o: pi }); } ex = x; ey = y; }
    else if (c.p === 'hug') { for (const b of st.B) if (b.o === pi) { const h = b.mx * Q.pct; b.hp = Math.min(b.mx, b.hp + h); p.st.heal += h; this.emit({ e: 'heal', x: b.x, y: b.y, amt: h, side: 'birds' }); } }
    p.cd[c.p] = st.tick + T(Q.cd); this.emit({ e: 'power', k: c.p, x: ex, y: ey, by: pi }); return true;
  }

  // ---------------------------------------------------------------- worms: birth, pain, death
  spawn(pi, t, ln, f, x, y, s) {
    const st = this.st, Q = WORMS[t], p = st.P[pi], L = this.g.lanes[ln], m = p.mut, has = (id) => (f >> BARRAGE.findIndex((b) => b.id === id)) & 1;
    const up = 1 + (Q.late || 0) * this.prog; let hp = Q.hp * up * (1 + 0.2 * m.skin) * (0.85 + 0.75 * this.prog + R.tough * this.prog * this.prog) * st.gang; if (f && has('house')) hp *= 1.25;
    let sp = Q.spd * (1 + 0.08 * m.slime) * (0.95 + rand(st) * 0.1); if (f && has('conga')) sp *= 1.2;
    const w = { id: st.nid++, o: pi, t, l: ln, s: s ?? 0, off: (rand(st) - 0.5) * (PATH_W - Math.min(30, Q.r * 2)) * 0.8, x: x ?? L.X[0], y: y ?? L.Y[0], dx: 0, dy: 0, hp, mx: hp, sh: 0, sp, bi: (1 + 0.16 * m.teeth) * up, m: PATH, b: 0, slot: 0, stay: 0, skip: [], ag: st.tick + 10, bt: 0, ab: st.tick + 20, e: [0, 0, 0, 0, 0, 0], bd: 0, pd: 0, frz: 0, stn: 0, cnf: 0, slo: 0, wk: 0, stp: 0, mk: 0, rev: 0, rage: 0, bur: 0, rx: 0, cp: 0, wait: 0, ride: 0, rid: 0, f: 0 };
    if (f) {
      if (has('silkroad')) w.sh = 14 + w.mx * 0.2;
      if (has('wormageddon')) w.rage = st.tick + T(8);
      if (has('choir') && t === 'earworm') w.f |= 1; if (has('health') && t === 'doc') w.f |= 2; if (has('boombox') && t === 'boomworm') w.f |= 4; if (has('trojan') && t === 'giga') w.f |= 8; if (has('tape') && t === 'tapeworm') w.f |= 16;
    }
    if (Q.free) { w.m = FREE; w.hx = 0; w.hy = 1; w.tx = this.g.map.nest.x; w.ty = this.g.map.nest.y; w.au = 0; w.end = st.tick + T(R.rampage); this.emit({ e: 'quake', x: w.x, y: w.y }); }
    st.Wm.push(w); this.worms.set(w.id, w); p.st.sent++; this.emit({ e: 'spawn', x: w.x, y: w.y, type: t, lane: ln, by: pi }); return w;
  }
  seen(w) { return !w.dead && w.m !== RIDE && w.bur <= this.st.tick && (!WORMS[w.t].sneak || w.rev > this.st.tick || w.m === CHEW || w.m === NEST); }
  rem(w) { return w.m === FREE ? dist(w.x, w.y, this.g.map.nest.x, this.g.map.nest.y) : this.g.lanes[w.l].len - w.s; }
  // best target for a bird: mode 0 first, 1 strong, 2 close
  pick(x, y, r, mode, skip) {
    let best = null, bv = 0;
    for (const w of this.st.Wm) {
      if (w.dead) continue; const Q = WORMS[w.t], rr = r + Q.r, d = d2(x, y, w.x, w.y);
      if (d > rr * rr || !this.seen(w) || (skip && skip.includes(w.id))) continue;
      const v = mode === 1 ? w.hp + w.sh : mode === 2 ? -d : -this.rem(w);
      if (!best || v > bv) { best = w; bv = v; }
    }
    return best;
  }
  stun(w, sec) { const t = this.st.tick + T(sec * (WORMS[w.t].big ? 0.3 : 1)); if (t > w.stn) w.stn = t; }
  freeze(w, sec) { const t = this.st.tick + T(sec * (WORMS[w.t].big ? 0.3 : 1)); if (t > w.frz) w.frz = t; }
  confuse(w, sec) { if (WORMS[w.t].big) return this.stun(w, sec * 0.7); const t = this.st.tick + T(sec); if (t > w.cnf) w.cnf = t; if (w.m === CHEW || w.m === CHASE) this.leave(w, 0); }
  knock(w, d) { if (w.m === FREE) { w.x = clamp(w.x - (w.hx || 0) * d * 0.2, 10, W - 10); w.y = clamp(w.y - (w.hy || 0) * d * 0.2, 10, H - 10); return; } if (WORMS[w.t].big) d *= 0.25; if (w.m === CHEW || w.m === CHASE || w.m === NEST) { if (d < 6) return; this.leave(w, 14); } w.s = Math.max(0, w.s - d); }
  hurt(w, dmg, o, ap, k, bird, crit) {
    const st = this.st, t = st.tick; if (w.dead || w.bur > t || w.m === RIDE) return false;
    const arm = w.stp > t ? 0 : WORMS[w.t].armor * (w.e[POOP] > t ? 0.5 : 1);
    let d = ap ? dmg : Math.max(dmg * 0.25, dmg - arm);
    if (w.frz > t) d *= 1.3; if (w.mk > t) d *= 1.25; if (w.wk > t) d *= 1.3;
    const p = st.P[o]; if (p) p.st.dmg += Math.min(d, w.hp + w.sh);
    if (w.sh > 0) { const a = Math.min(w.sh, d); w.sh -= a; d -= a; if (w.sh <= 0 && w.rid) this.untape(w); }
    w.hp -= d; if (d >= 1) this.emit({ e: 'hit', x: w.x, y: w.y, d, k, w: w.id, crit: crit ? 1 : 0 });
    if (w.hp <= 0) { this.pop(w, o, bird); return true; }
    return false;
  }
  untape(host) { const q = this.worms.get(host.rid); host.rid = 0; if (!q || q.dead) return; q.m = host.m === FREE ? BACK : PATH; q.ride = 0; q.s = host.m === FREE ? this.near(q, host.x, host.y) : host.s; q.x = host.x; q.y = host.y; q.l = host.l; q.ag = this.st.tick + 20; q.ab = this.st.tick + T(8); }
  near(w, x, y) { const L = this.g.lanes[w.l]; let m = 1e9, k = 0; for (let i = 0; i < L.n; i += 3) { const d = d2(x, y, L.X[i], L.Y[i]); if (d < m) { m = d; k = i; } } return k * STEP; }
  free(w) { const b = this.birds.get(w.b); if (b) for (let i = 0; i < SLOTS; i++) if (b.ring[i] === w.id) b.ring[i] = 0; }
  leave(w, wait) { this.free(w); if (w.b) { w.skip.push(w.b); if (w.skip.length > 4) w.skip.shift(); } w.b = 0; w.m = w.m === NEST ? PATH : BACK; w.ag = this.st.tick + 12 + (wait || 0); }
  pop(w, o, bird) {
    const st = this.st, Q = WORMS[w.t]; if (w.dead) return; w.dead = 1; this.free(w);
    if (w.rid) this.untape(w);
    let cash = 0;
    if (o >= 0 || o === -2) {
      cash = Q.cost * R.bounty * (Q.snack || 1); let bonus = 0, who = -1;
      for (const b of st.B) { const s = this.stats.get(b.id); if (s && s.bonus > bonus && dist(b.x, b.y, w.x, w.y) < s.range) { bonus = s.bonus; who = b.o; } }
      if (who >= 0) this.pay(who, cash * bonus);
      if (o >= 0) { this.pay(o, cash); st.P[o].st.kills++; } else this.payBirds(cash);
      if (bird) bird.kills++;
    }
    this.emit({ e: 'pop', x: w.x, y: w.y, type: w.t, cash, by: o, r: Q.r });
    if (Q.split && o !== -3) for (let i = 0; i < Q.split; i++) { const c = this.spawn(w.o, 'gummini', w.l, 0, w.x + (i - 1) * 9, w.y + (i % 2 ? 7 : -5), Math.max(0, (w.m === FREE ? 0 : w.s) - i * 10)); c.m = BACK; }
    if (w.f & 8) for (let i = 0; i < 4; i++) { const c = this.spawn(w.o, 'wiggler', w.l, 0, w.x + (i - 1.5) * 13, w.y + (i % 2 ? 9 : -9), Math.max(0, w.s - i * 8)); c.m = BACK; }
  }

  // ---------------------------------------------------------------- elements and combos
  element(w, el, sec, tier, o, dot) {
    const st = this.st, t = st.tick, i = EI[el]; if (w.dead || w.bur > t || w.m === RIDE) return;
    if (w.rx <= t) for (let j = 0; j < 6; j++) if (j !== i && w.e[j] > t) { const rx = reactionOf(el, ELS[j]); if (rx) { w.e[j] = 0; w.e[i] = 0; this.react(rx, w, tier, o); return; } }
    const until = t + T(sec), on = w.e[i] > t; if (until > w.e[i]) w.e[i] = until;
    if (i === FIRE) w.bd = Math.max(on ? w.bd : 0, dot || 5 + tier * 3); else if (i === POOP) w.pd = Math.max(w.pd * 0.6, dot || 4 + tier * 3);
  }
  react(rx, w, tier, o) {
    const st = this.st, t = st.tick, k = 1 + 0.55 * tier, dmg = rx.dmg * k * st.mix; w.rx = t + T(1.2);
    const x = w.x, y = w.y; this.emit({ e: 'react', k: rx.id, x, y, r: rx.r || 40, by: o }); if (st.P[o]) st.P[o].st.combo++;
    const one = (q, full) => {
      if (rx.weak) q.wk = Math.max(q.wk, t + T(rx.weak)); if (rx.strip) q.stp = Math.max(q.stp, t + T(rx.strip)); if (rx.reveal) q.rev = Math.max(q.rev, t + T(rx.reveal)); if (rx.slow) q.slo = Math.max(q.slo, t + T(rx.slow));
      if (rx.freeze) this.freeze(q, rx.freeze); if (rx.stun) this.stun(q, rx.stun); if (rx.conf) this.confuse(q, rx.conf);
      if (rx.dot) { q.bd = Math.max(q.e[FIRE] > t ? q.bd : 0, rx.dot * k); q.e[FIRE] = t + T(3); }
      if (rx.spread && !full && q.rx <= t) { q.e[EI[rx.spread]] = Math.max(q.e[EI[rx.spread]], t + T(3)); q.pd = Math.max(q.pd, 5 * k); }
      this.hurt(q, dmg * (full ? 1 : 0.8) + (rx.pct && full ? q.mx * rx.pct * st.mix * (WORMS[q.t].big ? 0.4 : 1) : 0), o, 1, rx.id);
    };
    if (rx.r) for (const q of st.Wm.slice()) if (q !== w && !q.dead && d2(x, y, q.x, q.y) < (rx.r + WORMS[q.t].r) * (rx.r + WORMS[q.t].r)) one(q, false);
    if (rx.chain) this.chain(w, rx.chain, dmg, 105, o, tier, null, true);
    one(w, true);
  }
  chain(w, jumps, dmg, reach, o, tier, q, noEl) {
    const pts = [[w.x, w.y]], hit = [w.id]; let cur = w;
    for (let j = 0; j < jumps; j++) {
      let best = null, bd = reach * reach;
      for (const n of this.st.Wm) { if (n.dead || hit.includes(n.id) || !this.seen(n)) continue; const d = d2(cur.x, cur.y, n.x, n.y); if (d < bd) { bd = d; best = n; } }
      if (!best) break; hit.push(best.id); pts.push([best.x, best.y]); cur = best;
      this.hurt(best, dmg, o, 1, 'zap'); if (!best.dead && !noEl) { if (q && q.stun) this.stun(best, q.stun); this.element(best, 'zap', q.ep, tier, o); }
    }
    this.emit({ e: 'zap', pts }); return hit;
  }

  // one hit of a weapon or shot `q` on a worm
  strike(w, q, o, tier, bird) {
    if (w.dead) return; const t = this.st.tick, big = WORMS[w.t].big;
    if (q.strip) w.stp = Math.max(w.stp, t + T(q.strip)); if (q.mark) w.mk = Math.max(w.mk, t + T(q.mark));
    if (q.steal) { const v = this.st.P[w.o], n = Math.min(v.cash, q.steal * (0.6 + 0.8 * this.prog)); if (n > 0.5) { v.cash -= n; this.pay(o, n); this.st.P[o].st.stolen += n; this.emit({ e: 'steal', x: w.x, y: w.y, cash: n, by: o }); } }
    if (this.hurt(w, q.dmg * (big && q.big > 1 ? q.big : 1), o, q.ap, q.el || 'plain', bird, q.big > 1 && big)) return;
    if (q.stun) this.stun(w, q.stun); if (q.freeze) this.freeze(w, q.freeze); if (q.charm) this.confuse(w, q.charm); if (q.conf) this.confuse(w, q.conf); if (q.kb) this.knock(w, q.kb);
    if (q.el) this.element(w, q.el, q.ep || 2, tier, o, q.dot);
  }
  splash(x, y, r, q, o, tier, bird, skip) {
    this.emit({ e: 'splash', x, y, r, k: q.el || 'plain', boom: q.ap || r > 45 ? 1 : 0 });
    for (const w of this.st.Wm.slice()) { if (w.dead || w === skip || w.bur > this.st.tick) continue; const rr = r + WORMS[w.t].r; if (d2(x, y, w.x, w.y) < rr * rr) this.strike(w, q, o, tier, bird); }
  }

  // ---------------------------------------------------------------- the tick
  step(cmds) {
    const st = this.st; this.ev = []; st.tick++;
    if (st.over) { st.endT++; return this.ev; }
    if (cmds) for (const [pi, c] of cmds) this.command(pi, c);
    this.money(); this.births(); for (const w of st.Wm.slice()) if (!w.dead) this.worm(w);
    for (const b of st.B.slice()) if (!b.gone) this.bird(b);
    this.duos(); this.mama(); this.shots(); this.zones();
    let dead = 0; for (const w of st.Wm) if (w.dead) dead++;
    if (dead) { for (const w of st.Wm) if (w.dead) this.worms.delete(w.id); st.Wm = st.Wm.filter((w) => !w.dead); }
    this.referee(); return this.ev;
  }
  money() {
    const st = this.st, t = st.tick, pr = this.prog, P = st.P;
    if (!st.woke && pr >= R.wake && !st.ot) { st.woke = 1; this.emit({ e: 'wake' }); }
    const dg = 1 - 1 / T(R.digest); st.full *= dg; st.nf *= dg; for (const p of P) p.tum *= dg;
    for (const p of P) { const a = (p.side === 'birds' ? R.trickleBirds : st.ot ? 0 : R.trickleWorms) * (1 + R.grow * pr * pr) * p.sh * p.hc * (p.side === 'birds' ? st.pace : st.wp) * DT; p.cash += a; p.st.earned += a; }
    if (st.rain > 0) { st.rain--; if (st.rain === 0) this.emit({ e: 'rain', on: false }); else if (t % 10 === 0) for (const w of st.Wm) if (!w.dead && w.m !== RIDE && w.bur <= t) this.element(w, 'water', 0.8, 0, -1); }
    if (t >= st.nextRain && !st.ot) {
      st.nextRain += T(R.rainEvery); st.rain = T(R.rainFor); st.rains++; this.emit({ e: 'rain', on: true });
      for (let i = 0; i < P.length; i++) { const p = P[i], [a, b] = p.side === 'birds' ? R.seedPay : R.rainPay; let c = (a + (b - a) * pr) * p.sh * p.hc * (p.side === 'birds' ? st.pace : st.wp); if (p.side === 'worms') { const k = Math.min(1, R.rainMin + ((1 - R.rainMin) * p.fed) / (c * R.rainNeed)); p.fed = 0; c *= k; this.emit({ e: 'paid', by: i, c: Math.round(c), k }); } else this.emit({ e: 'paid', by: i, c: Math.round(c), k: 1 }); this.pay(i, Math.round(c)); }
    }
  }
  births() {
    const st = this.st; if (st.tick % 3) return;
    for (let i = 0; i < st.P.length; i++) {
      const p = st.P[i]; if (!p.out.length) continue; const o = p.out.shift(); p.fed += WORMS[o.t].cost; const z = st.Z.find((q) => q.k === 'tunnel' && q.o === i && q.op <= st.tick && st.tick < q.t1);
      if (!z) { this.spawn(i, o.t, o.l, o.f); continue; } const w = this.spawn(i, o.t, z.l, o.f, z.x, z.y, z.s); if (w.m === PATH) w.cp = z.s;     // no crawl money for the way it skipped
    }
  }
  worm(w) {
    const st = this.st, t = st.tick, Q = WORMS[w.t], p = st.P[w.o], L = this.g.lanes[w.l], x0 = w.x, y0 = w.y;
    if (w.m === RIDE) { const h = this.worms.get(w.ride); if (h && !h.dead) { w.x = h.x; w.y = h.y; } return; }
    if ((t + w.id) % 10 === 0) {                       // twice a second: burning, acid, regrowing, crawl money
      if (w.e[FIRE] > t && this.hurt(w, w.bd * 0.5, -2, 1, 'fire')) return;
      if (w.e[POOP] > t && this.hurt(w, w.pd * 0.5, -2, 1, 'poop')) return;
      if (p.mut.skin >= 5) w.hp = Math.min(w.mx, w.hp + w.mx * 0.01);
      if (w.m === PATH && w.s > w.cp) { this.pay(w.o, (Q.cost * R.crawlPay * (w.s - w.cp)) / L.len); w.cp = w.s; }
    }
    if (t >= w.ab) this.ability(w, Q);
    if (w.dead) return;
    w.dx = w.dy = 0;
    if (w.stn > t || w.frz > t) return;
    let sl = 1; if (p.mut.slime < 5) { if (w.e[YOLK] > t) sl *= 0.72; if (w.e[ICE] > t) sl *= 0.66; if (w.slo > t) sl *= 0.42; if (Q.big) sl = 1 - (1 - sl) * 0.45; }
    let v = w.sp * this.g.spd * sl * DT; if (w.rage > t) v *= 1.5;
    if (w.m === FREE) this.drive(w, Q, v);
    else if (w.m === PATH) {
      if (Q.support && !Q.free && w.wait < T(14)) { let near = 0; for (const o of st.Wm) if (o.m === CHEW && !o.dead && !WORMS[o.t].support && d2(o.x, o.y, w.x, w.y) < 8100) { near = 1; break; } if (near) { w.wait++; v = 0; } }
      w.s += w.cnf > t ? -v * 0.7 : v; if (w.s < 0) w.s = 0;
      const nr = this.g.map.nest.r;
      if (w.s >= L.len - nr - Q.r * 0.6) { w.s = L.len - nr - Q.r * 0.6; w.m = NEST; w.bt = t + 6; }
      const f = w.s / STEP, i = Math.min(L.n - 2, f | 0), u = f - i;
      w.x = L.X[i] + (L.X[i + 1] - L.X[i]) * u + L.NX[i] * w.off; w.y = L.Y[i] + (L.Y[i + 1] - L.Y[i]) * u + L.NY[i] * w.off;
      if (t >= w.ag && w.m === PATH && w.cnf <= t) { w.ag = t + 4; this.hunt(w, Q, p); }
    } else if (w.m === CHASE) {
      const b = this.birds.get(w.b); if (!b) { this.leave(w, 0); return; }
      const c = BIRD_R * 0.75 + Q.r + 2, gx = b.x + DIRX[w.slot] * c, gy = b.y + DIRY[w.slot] * c, d = dist(w.x, w.y, gx, gy), vv = v * 1.3;
      if (Q.boom && dist(w.x, w.y, b.x, b.y) < c + 10) { this.boom(w, Q); return; }
      if (d <= vv + 1) { w.x = gx; w.y = gy; w.m = CHEW; w.bt = t + 4; w.stay = T(Q.stay); w.hx = -DIRX[w.slot]; w.hy = -DIRY[w.slot]; } else { w.x += ((gx - w.x) / d) * vv; w.y += ((gy - w.y) / d) * vv; }
    } else if (w.m === CHEW) {
      const b = this.birds.get(w.b); if (!b) { this.leave(w, 0); return; }
      if (--w.stay <= 0 || (p.rush && !this.stats.get(b.id).taunt)) { this.leave(w, 0); return; }
      if (Q.ranged) { w.hx = b.x - w.x; w.hy = b.y - w.y; const d = Math.sqrt(w.hx * w.hx + w.hy * w.hy) || 1; w.hx /= d; w.hy /= d; }
      if (t >= w.bt) {
        w.bt = t + Math.max(2, T(Q.bcd / (w.rage > t ? 1.35 : 1)));
        if (Q.ranged) { st.S.push({ id: st.nid++, k: 'hook', w: w.id, o: w.o, tb: b.id, x: w.x, y: w.y, ox: w.x, oy: w.y, vx: w.hx * 15, vy: w.hy * 15, life: 40, dmg: Q.bite * w.bi }); this.emit({ e: 'shot', k: 'hook', x: w.x, y: w.y }); }
        else { const d = this.bite(b, Q.bite * w.bi * (w.rid ? 1.25 : 1), w); if (Q.drain) w.hp = Math.min(w.mx, w.hp + d * Q.drain); }
      }
    } else if (w.m === BACK) {
      const f = w.s / STEP, i = Math.min(L.n - 2, f | 0), gx = L.X[i] + L.NX[i] * w.off, gy = L.Y[i] + L.NY[i] * w.off, d = dist(w.x, w.y, gx, gy);
      if (d <= v * 1.2 + 1) { w.m = PATH; w.x = gx; w.y = gy; } else { w.x += ((gx - w.x) / d) * v * 1.2; w.y += ((gy - w.y) / d) * v * 1.2; }
    } else if (w.m === NEST && t >= w.bt) {
      w.bt = t + Math.max(2, T(Q.bcd / (w.rage > t ? 1.35 : 1)));
      if (Q.boom) { this.nestBite(Q.nest * w.bi * (w.f & 4 ? 1.4 : 1), w); this.emit({ e: 'splash', x: w.x, y: w.y, r: Q.boomR, k: 'fire', boom: 1 }); this.pop(w, -1); return; }
      if (Q.nest) this.nestBite(Q.nest * w.bi, w);
    }
    if (!w.dead) { w.dx = w.x - x0; w.dy = w.y - y0; }
  }
  // look for a bird worth leaving the path for
  hunt(w, Q, p) {
    if (!Q.aggro) return; const st = this.st, t = st.tick, sic = p.sicT > t && this.birds.get(p.sicB); let best = null, bv = 1e9;
    if (sic && dist(w.x, w.y, sic.x, sic.y) < 250 && !w.skip.includes(sic.id)) { best = sic; if (Q.ranged ? 0 : this.slotFor(w, sic, Q) < 0) best = null; }
    if (!best) for (const b of st.B) {
      const s = this.stats.get(b.id), d = dist(w.x, w.y, b.x, b.y), lure = s.taunt && d < s.taunt + Q.r;
      if (!lure && (p.rush || d > Q.aggro + BIRD_R)) continue;
      if (w.skip.includes(b.id) && !lure) continue; if (w.skip.length && w.skip[w.skip.length - 1] === b.id && lure && (w.lt || 0) > t) continue;
      const v = lure ? d - 500 : d; if (v >= bv) continue;
      if (!Q.ranged && this.slotFor(w, b, Q) < 0) continue; best = b; bv = v;
    }
    if (!best) return;
    w.b = best.id; if (this.stats.get(best.id).taunt) w.lt = t + T(9);
    if (Q.ranged) { w.m = CHEW; w.stay = T(Q.stay); w.bt = t + 8; return; }
    const k = this.slotFor(w, best, Q); w.slot = k; for (let i = 0; i < Q.mouth; i++) best.ring[(k + i - (Q.mouth >> 1) + SLOTS) % SLOTS] = w.id; w.m = CHASE;
  }
  slotFor(w, b, Q) {
    const dx = w.x - b.x, dy = w.y - b.y; let a = 0, m = -1e9; for (let i = 0; i < SLOTS; i++) { const v = DIRX[i] * dx + DIRY[i] * dy; if (v > m) { m = v; a = i; } }
    for (let k = 0; k < SLOTS; k++) { const c = (a + (k % 2 ? (k + 1) >> 1 : -(k >> 1)) + SLOTS) % SLOTS; let ok = true; for (let i = 0; i < Q.mouth && ok; i++) if (b.ring[(c + i - (Q.mouth >> 1) + SLOTS) % SLOTS]) ok = false; if (ok) return c; }
    return -1;
  }
  ability(w, Q) {
    const st = this.st, t = st.tick; w.ab = t + 20;
    if (w.stn > t || w.frz > t) return;
    if (Q.heal) { const k = w.f & 2 ? 2 : 1, tm = 1 + this.prog; let n = 0; for (const o of st.Wm) if (o !== w && !o.dead && o.hp < o.mx && o.m !== RIDE && !WORMS[o.t].heal && d2(o.x, o.y, w.x, w.y) < Q.healR * Q.healR) { const h = Math.min(o.mx - o.hp, (Q.heal * tm + o.mx * Q.healPct * (WORMS[o.t].big ? 0.35 : 1)) * k); o.hp += h; st.P[w.o].st.heal += h; if (n++ < 3) this.emit({ e: 'heal', x: o.x, y: o.y, amt: h, side: 'worms' }); if (n >= 8) break; } }
    if (Q.song) { const r = Q.song * (w.f & 1 ? 1.5 : 1); w.ab = t + 10; for (const b of st.B) if (d2(b.x, b.y, w.x, w.y) < r * r) b.song = t + 14; }
    if (Q.silk) { w.ab = t + T(4); let n = 0; for (const o of st.Wm) if (!o.dead && o.sh <= 0 && o !== w && o.m !== RIDE && o.m !== FREE && d2(o.x, o.y, w.x, w.y) < Q.silkR * Q.silkR) { o.sh = Q.silk * (1 + this.prog) + o.mx * Q.silkPct * (WORMS[o.t].big ? 0.5 : 1); this.emit({ e: 'shield', x: o.x, y: o.y }); if (++n >= 6) break; } }
    if (Q.tape && w.m === PATH) {
      let best = null, bh = 0; for (const o of st.Wm) if (!o.dead && o !== w && !o.rid && o.t !== 'tapeworm' && (WORMS[o.t].big || WORMS[o.t].cost >= 140) && WORMS[o.t].sneak !== 1 && d2(o.x, o.y, w.x, w.y) < 8100 && o.mx > bh) { best = o; bh = o.mx; }
      if (best) { best.rid = w.id; w.ride = best.id; w.m = RIDE; best.sh += w.hp * (w.f & 16 ? 3 : 2); this.emit({ e: 'shield', x: best.x, y: best.y, tape: 1 }); }
    }
  }
  drive(w, Q, v) {
    const st = this.st, t = st.tick, n = this.g.map.nest;
    if (t >= w.end) { w.dead = 1; if (w.rid) this.untape(w); this.emit({ e: 'home', x: w.x, y: w.y, w: w.id, by: w.o }); return; }          // full and happy: she digs herself home
    if (t > w.au) {                                    // nobody steers: hunt birds, then the nest
      if ((t + w.id) % 20 === 0 || !w.tx) { let best = null, bd = 1e9; if (w.cp < 5) for (const b of st.B) { const d = dist(b.x, b.y, w.x, w.y) - b.inv * 0.03; if (d < bd) { bd = d; best = b; } } w.tx = best ? best.x : n.x; w.ty = best ? best.y : n.y; }
    }
    const gx = w.tx - w.x, gy = w.ty - w.y, d = Math.sqrt(gx * gx + gy * gy) || 1;
    if (d > 6) { let hx = w.hx + (gx / d) * 0.2, hy = w.hy + (gy / d) * 0.2; const l = Math.sqrt(hx * hx + hy * hy) || 1; w.hx = hx / l; w.hy = hy / l; w.x = clamp(w.x + w.hx * v, 10, W - 10); w.y = clamp(w.y + w.hy * v, 10, H - 10); }
    if (t >= w.bt) {
      w.bt = t + T(Q.bcd); let k = 0;
      for (const b of st.B.slice()) if (dist(b.x, b.y, w.x, w.y) < Q.r + BIRD_R + 4) { this.bite(b, Q.bite * w.bi * (0.8 + this.prog), w); if (b.gone) w.cp++; if (++k >= 4) break; }
      if (dist(n.x, n.y, w.x, w.y) < n.r + Q.r + 6) this.nestBite(Q.nest * w.bi, w);
    }
  }
  boom(w, Q) {
    const r = Q.boomR * (w.f & 4 ? 1.4 : 1), d = Q.boom * w.bi * (0.8 + 0.9 * this.prog) * (w.f & 4 ? 1.2 : 1);
    this.emit({ e: 'splash', x: w.x, y: w.y, r, k: 'fire', boom: 1, foe: 1 });
    for (const b of this.st.B.slice()) if (dist(b.x, b.y, w.x, w.y) < r + BIRD_R * 0.5) this.bite(b, d, w, 1);
    this.pop(w, -1);
  }
  hungerPay() { return 1 + R.hunger * this.prog; }
  // worms can only digest so fast: a monster wave pays less per bird than several good ones, and birds can come back from it
  belly(p) { return 1 / (1 + p.tum / (R.tum[0] + R.tum[1] * this.prog * this.prog)); }
  dig() { return 1 / (1 + this.st.full / R.landFull); }
  bite(b, dmg, w, noThorn) {
    if (!b || b.gone) return 0; const st = this.st, s = this.stats.get(b.id), p = st.P[w.o]; let d = dmg * (1 - s.armor);
    if (b.sh > 0) { const a = Math.min(b.sh, d); b.sh -= a; d -= a; }
    d = Math.min(d, b.hp); b.hp -= d; const cash = d * R.bitePay * this.hungerPay() * (1 + 0.08 * p.mut.teeth) * st.wp * p.hc * this.belly(p); this.pay(w.o, cash); p.tum += cash / (p.hc * p.sh);
    if (p.mut.teeth >= 5) b.ven = st.tick + T(3);
    this.emit({ e: 'bite', x: b.x, y: b.y, b: b.id, d, cash, by: w.o });
    if (s.thorns && !noThorn && !w.dead) this.hurt(w, s.thorns, b.o, 1, 'plain', b);
    if (b.hp <= 0.01) {
      const tier = b.mega ? 6 : b.t2 ? 4 : b.tier; st.land = Math.min(100, st.land + (R.landPer[tier] * this.dig()) / st.F); st.full += R.landPer[tier] / st.F; p.st.eaten++;
      const back = Math.round(b.inv * R.insurance); st.P[b.o].cash += back; this.dropBird(b);
      this.emit({ e: 'eaten', x: b.x, y: b.y, type: b.t, tier, by: w.o, own: b.o, back }); this.refresh();
    }
    return d;
  }
  dawn() { return Math.max(0, 1 - this.st.tick / T(R.dawnFor)); }          // 1 at the first ray of sun, 0 when everybody had time to find the buttons
  nestBite(d, w) {
    const st = this.st, n = st.nest; d = Math.min(d * (0.85 + 0.5 * this.prog) * (1 - R.dawn * this.dawn()), 1e9); { const raw = d; d = Math.min(raw / (1 + st.nf / (R.nestFull * n.mx)), n.hp); st.nf += raw; } n.hp -= d; const cash = d * R.nestPay * st.wp; this.pay(w.o, cash); this.emit({ e: 'nestHit', d, cash, by: w.o, x: w.x, y: w.y });
    if (n.lvl >= 3 && !w.dead) this.hurt(w, 14 + 26 * this.prog, -2, 1, 'plain');
  }

  // ---------------------------------------------------------------- birds
  bird(b) {
    const st = this.st, t = st.tick, s = this.stats.get(b.id); if (!s) return;
    let ox = b.x, oy = b.y;
    if (s.fly) {                                       // circles its patrol point
      const a = 0.075, c = 1 - (a * a) / 2 + (a * a * a * a) / 24, q = a - (a * a * a) / 6; const fx = b.fx * c - b.fy * q, fy = b.fx * q + b.fy * c, l = Math.sqrt(fx * fx + fy * fy); b.fx = fx / l; b.fy = fy / l;
      const cx = b.cx ?? b.x, cy = b.cy ?? b.y, dx = b.px - cx, dy = b.py - cy, d = Math.sqrt(dx * dx + dy * dy), m = 4.5; b.cx = d <= m ? b.px : cx + (dx / d) * m; b.cy = d <= m ? b.py : cy + (dy / d) * m;
      ox = b.cx + b.fx * s.fly; oy = b.cy + b.fy * s.fly * 0.8;
    }
    if (s.regen) b.hp = Math.min(b.mx, b.hp + s.regen * DT);
    if (s.income && (t + b.id * 7) % 100 === 0) { const n = s.income * st.pace; this.pay(b.o, n); this.emit({ e: 'income', x: b.x, y: b.y, cash: n, by: b.o }); }
    if (s.detect && (t + b.id) % 5 === 0) for (const w of st.Wm) if (WORMS[w.t].sneak && d2(w.x, w.y, ox, oy) < s.range * s.range) w.rev = t + 12;
    const rate = s.rate * (b.hs > t ? 1.5 : 1) * (b.song > t ? 0.7 : 1) * (b.ven > t ? 0.8 : 1);
    for (let i = 0; i < s.w.length; i++) {
      if (b.cds[i] > t) continue; const q = s.w[i];
      if (this.fire(b, s, q, ox, oy)) { b.cds[i] = t + Math.max(1, T(q.cd / rate)); if (q.k !== 'heal') b.at = t; } else b.cds[i] = t + 2;
    }
  }
  fire(b, s, q, ox, oy) {
    const st = this.st, t = st.tick, o = b.o, tier = b.mega ? 6 : b.t2 ? 3 + b.hy : b.tier;
    const face = (w) => { const dx = w.x - ox, dy = w.y - oy, d = Math.sqrt(dx * dx + dy * dy) || 1; b.lx = dx / d; b.ly = dy / d; };
    const fields = (k) => { const z = { id: st.nid++, k, b: b.id, o, tier, dmg: q.dmg }; for (const f of ['el', 'ep', 'kb', 'stun', 'ap', 'charm', 'conf', 'steal', 'dot', 'cloud', 'fire', 'strip', 'big']) if (q[f]) z[f] = q[f]; return z; };
    if (q.k === 'proj') {
      const w = this.pick(ox, oy, q.range, b.tg); if (!w) return false; face(w); const n = q.n || 1, sp = q.speed * DT;
      const lead = dist(ox, oy, w.x, w.y) / sp; let dx = w.x + w.dx * lead - ox, dy = w.y + w.dy * lead - oy; const d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d;
      for (let j = 0; j < n; j++) {
        const a = q.ring ? (j / n) * 6.283185307179586 : ((j - (n - 1) / 2) * (q.spread || 0) * 3.141592653589793) / 180, c = cos(a), z = sin(a), S = fields(q.shot);
        S.x = ox + dx * 14; S.y = oy + dy * 14; S.vx = (dx * c - dy * z) * sp; S.vy = (dx * z + dy * c) * sp; S.life = Math.ceil((q.range * 1.25) / sp); S.pr = q.pierce || 1; if (q.splash) S.sp = q.splash; S.sr = q.sr || 5; if (q.home) S.home = w.id; S.hit = []; st.S.push(S);
      }
      this.emit({ e: 'shot', k: q.shot, x: ox, y: oy, a: 0, b: b.id }); return true;
    }
    if (q.k === 'lob') {
      const w = q.far ? this.pick(ox, oy, 1200, 1) : this.pick(ox, oy, q.range, b.tg); if (!w) return false; face(w); const n = q.n || 1, sp = q.speed * DT, lead = dist(ox, oy, w.x, w.y) / sp;
      for (let j = 0; j < n; j++) {
        const S = fields(q.shot); let tx = w.x + w.dx * lead, ty = w.y + w.dy * lead; if (j) { const a = rand(st) * 6.283, r = (q.spread || 30) * (0.5 + 0.5 * rand(st)); tx += cos(a) * r; ty += sin(a) * r; }
        const dd = dist(ox, oy, tx, ty) || 1; S.x = ox; S.y = oy; S.lob = 1; S.tx = tx; S.ty = ty; S.life = S.l0 = Math.max(3, Math.ceil(dd / sp)); S.vx = (tx - ox) / S.life; S.vy = (ty - oy) / S.life; S.sp = q.splash; st.S.push(S);
      }
      this.emit({ e: 'shot', k: q.shot, x: ox, y: oy, b: b.id }); return true;
    }
    if (q.k === 'melee') {
      const hit = []; for (let j = 0; j < (q.n || 1); j++) { const w = this.pick(ox, oy, q.range, b.tg === 1 ? 1 : 2, hit); if (!w) break; if (!j) face(w); hit.push(w.id); this.strike(w, q, o, tier, b); }
      if (hit.length) this.emit({ e: 'shot', k: 'peck', x: ox, y: oy, b: b.id }); return hit.length > 0;
    }
    if (q.k === 'snipe') {
      let w = this.pick(ox, oy, q.range, b.tg); if (!w) return false; face(w); const pts = [[ox, oy], [w.x, w.y]], hit = [w.id]; this.strike(w, q, o, tier, b);
      for (let j = 0; j < (q.hops || 0); j++) { const n = this.pick(w.x, w.y, 90, 2, hit); if (!n) break; hit.push(n.id); pts.push([n.x, n.y]); this.strike(n, q, o, tier, b); w = n; }
      this.emit({ e: 'snipe', pts, b: b.id, mark: q.mark ? 1 : 0 }); return true;
    }
    if (q.k === 'cone') {
      const w = this.pick(ox, oy, q.range, b.tg); if (!w) return false; face(w); for (const n of st.Wm.slice()) { if (n.dead || n.bur > t) continue; const dx = n.x - ox, dy = n.y - oy, d = Math.sqrt(dx * dx + dy * dy) || 1; if (d < q.range + WORMS[n.t].r && (d < 24 || (dx * b.lx + dy * b.ly) / d > q.arc)) this.strike(n, q, o, tier, b); }
      this.emit({ e: 'cone', x: ox, y: oy, lx: b.lx, ly: b.ly, r: q.range, b: b.id, blue: q.strip ? 1 : 0 }); return true;
    }
    if (q.k === 'pile') {
      let n = 0; for (const z of st.Z) if (z.k === 'pile' && z.b === b.id) n++; if (n >= q.max) return false;
      const spots = this.spots(b, q.range); if (!spots.length) return false; const [x, y] = spots[(rand(st) * spots.length) | 0];
      const z = { id: st.nid++, k: 'pile', b: b.id, o, tier, x: x + (rand(st) - 0.5) * 22, y: y + (rand(st) - 0.5) * 22, r: q.pr || 14, t, t1: t + T(q.life), n: q.uses, n0: q.uses, dmg: q.dmg, el: q.el, ep: q.ep, hit: [] }; if (q.strip) z.strip = q.strip; if (q.boom) z.boom = q.boom;
      const d = dist(ox, oy, z.x, z.y) || 1; b.lx = (z.x - ox) / d; b.ly = (z.y - oy) / d; z.fx = ox; z.fy = oy; st.Z.push(z); this.emit({ e: 'shot', k: 'plop', x: z.x, y: z.y, b: b.id }); return true;
    }
    if (q.k === 'chain') { const w = this.pick(ox, oy, q.range, b.tg); if (!w) return false; face(w); const pts0 = [[ox, oy], [w.x, w.y]]; this.emit({ e: 'zap', pts: pts0 }); this.hurt(w, q.dmg, o, 1, 'zap', b); if (!w.dead) { if (q.stun) this.stun(w, q.stun); this.element(w, 'zap', q.ep, tier, o); } this.chain(w, q.jumps, q.dmg * 0.85, 90, o, tier, q); return true; }
    if (q.k === 'gulp') {
      let done = 0; for (let j = 0; j < (q.n || 1); j++) {
        let best = null; for (const w of st.Wm) if (!w.dead && this.seen(w) && !w.rid && w.hp <= q.lim && d2(ox, oy, w.x, w.y) < (q.range + WORMS[w.t].r) * (q.range + WORMS[w.t].r) && (!best || w.hp > best.hp)) best = w;
        if (best) { face(best); this.emit({ e: 'gulp', x: best.x, y: best.y, b: b.id }); st.P[o].st.dmg += best.hp; this.pop(best, o, b); done = 1; } else { const w = this.pick(ox, oy, q.range, 1); if (w) { face(w); this.hurt(w, q.dmg, o, 1, 'plain', b); this.emit({ e: 'shot', k: 'chomp', x: w.x, y: w.y, b: b.id }); done = 1; } }
      } return !!done;
    }
    if (q.k === 'honk') { const w = this.pick(ox, oy, q.range, 2); if (!w) return false; face(w); this.emit({ e: 'honk', x: ox, y: oy, r: q.range, b: b.id }); for (const n of st.Wm.slice()) if (!n.dead && n.bur <= t && d2(n.x, n.y, ox, oy) < (q.range + WORMS[n.t].r) * (q.range + WORMS[n.t].r)) this.strike(n, q, o, tier, b); return true; }
    if (q.k === 'pulse') { const w = this.pick(ox, oy, q.range, 2); if (!w) return false; this.emit({ e: 'pulse', x: ox, y: oy, r: q.range, b: b.id, k: q.freeze ? 'freeze' : 'ice' }); for (const n of st.Wm.slice()) if (!n.dead && n.bur <= t && d2(n.x, n.y, ox, oy) < (q.range + WORMS[n.t].r) * (q.range + WORMS[n.t].r)) this.strike(n, q, o, tier, b); return true; }
    if (q.k === 'heal') {
      let any = false; for (const n of st.B) if (n !== b && n.hp < n.mx && n.hl <= t && d2(n.x, n.y, b.x, b.y) < q.range * q.range) { const h = Math.min(n.mx - n.hp, q.amt + n.mx * q.pct); n.hp += h; n.hl = t + 17; st.P[o].st.heal += h; any = true; if (h > 1) this.emit({ e: 'heal', x: n.x, y: n.y, amt: h, side: 'birds' }); }
      if (q.burst && b.bst <= t) { let best = null, m = 0.85; for (const n of st.B) if (d2(n.x, n.y, b.x, b.y) < q.range * q.range && n.hp / n.mx < m) { m = n.hp / n.mx; best = n; } if (best) { const h = Math.min(best.mx - best.hp, q.burst); best.hp += h; st.P[o].st.heal += h; if (q.shield) best.sh = Math.max(best.sh, q.shield); b.bst = t + T(q.bcd); this.emit({ e: 'heal', x: best.x, y: best.y, amt: h, side: 'birds', big: 1, fx: b.x, fy: b.y }); any = true; } }
      if (any) b.at = t; return true;
    }
    if (q.k === 'roll') {
      const w = this.pick(ox, oy, q.range, 0); if (!w) return false; let L = -1, s0 = 0, m = 1e9; this.g.lanes.forEach((ln, li) => { for (let i = 0; i < ln.n; i += 2) { const d = d2(b.x, b.y, ln.X[i], ln.Y[i]); if (d < m) { m = d; L = li; s0 = i * STEP; } } }); if (w.m !== FREE && w.l !== L) { const ln = this.g.lanes[w.l]; let mm = 1e9; for (let i = 0; i < ln.n; i += 2) { const d = d2(b.x, b.y, ln.X[i], ln.Y[i]); if (d < mm) { mm = d; s0 = i * STEP; } } L = w.l; }
      face(w); const S = fields(q.shot); S.roll = 1; S.l = L; S.s = Math.min(this.g.lanes[L].len, s0 + 40); S.v = q.speed * DT; S.life = T(q.life); S.sr = q.sr; S.r = q.sr; S.hit = []; if (q.wave) S.wave = 1; S.x = ox; S.y = oy; S.vx = 0; S.vy = 0; st.S.push(S); this.emit({ e: 'shot', k: q.wave ? 'wave' : 'roll', x: ox, y: oy, b: b.id }); return true;
    }
    return false;
  }
  spots(b, r) {                                        // path points inside the range, cached per bird and radius
    const key = b.id + ':' + r; this.sp ??= new Map(); let a = this.sp.get(key); if (a) return a; a = [];
    for (const L of this.g.lanes) for (let i = 8; i < L.n - 10; i += 3) if (d2(L.X[i], L.Y[i], b.x, b.y) < r * r) a.push([L.X[i], L.Y[i]]);
    this.sp.set(key, a); return a;
  }
  duos() {
    const st = this.st, t = st.tick;
    for (const d of st.duo) {
      if (d.cd > t) continue; const a = this.birds.get(d.a), b = this.birds.get(d.b); if (!a || !b) continue; d.cd = t + 6;
      const r = Math.max(110, Math.min(230, Math.max(this.stats.get(a.id).range, this.stats.get(b.id).range))), w = this.pick((a.x + b.x) / 2, (a.y + b.y) / 2, r, 0); if (!w) continue;
      const mul = this.duoHit(a.t, b.t, a.tier + a.mega * 2, b.tier + b.mega * 2, a.o, a, b, w); d.cd = t + T(7.5 * mul);
    }
    for (const h of st.B) if (h.t2 && (h.dc || 0) <= t) { const s = this.stats.get(h.id), w = this.pick(h.x, h.y, Math.min(240, s.range), 0); if (!w) { h.dc = t + 6; continue; } const mul = this.duoHit(h.t, h.t2, 3 + h.hy, 3 + h.hy, h.o, h, h, w); h.dc = t + T(4.5 * mul); }
  }
  duoHit(ta, tb, la, lb, o, a, b, w) {
    const st = this.st, tr = [BIRDS[ta].trait, BIRDS[tb].trait], has = (k) => tr.includes(k), lvl = Math.max(la, lb), r = 60 + 5 * lvl, x = w.x, y = w.y;
    let dmg = (16 + 13 * (la + lb) + 4 * (la + lb) * (la + lb)) * this.st.mix; if (has('crit')) dmg *= 1.5; const times = has('echo') ? 2 : 1;
    this.emit({ e: 'duo', x: a.x, y: a.y, x2: b.x, y2: b.y, tx: x, ty: y, a: ta, b: tb, r });
    for (let k = 0; k < times; k++) for (const n of st.Wm.slice()) {
      if (n.dead || n.bur > st.tick || d2(n.x, n.y, x, y) > (r + WORMS[n.t].r) * (r + WORMS[n.t].r)) continue;
      if (this.hurt(n, has('crit') && n === w ? dmg * 2 : dmg, o, has('pierce') ? 1 : 0, 'duo', a)) continue;
      if (has('honk')) { this.knock(n, 40); this.stun(n, 0.5); } if (has('pierce')) n.stp = Math.max(n.stp, st.tick + T(3));
      for (const e of tr) if (EI[e] !== undefined) this.element(n, e, 3, Math.max(1, lvl), o);
    }
    if (has('cash')) this.pay(o, 10 + 9 * lvl);
    if (has('love')) for (const n of st.B) if (dist(n.x, n.y, a.x, a.y) < 130) { const h = Math.min(n.mx - n.hp, 14 + 9 * lvl + n.mx * 0.03); if (h > 0) { n.hp += h; this.emit({ e: 'heal', x: n.x, y: n.y, amt: h, side: 'birds' }); } }
    return has('echo') ? 0.85 : 1;
  }
  mama() {
    const st = this.st, n = st.nest, m = this.g.map.nest; if (n.cd > st.tick) return; const w = this.pick(m.x, m.y, 100, 0); if (!w) { n.cd = st.tick + 2; return; }
    const d = Math.sqrt(d2(w.x, w.y, m.x, m.y)) || 1; n.lx = (w.x - m.x) / d; n.ly = (w.y - m.y) / d; n.at = st.tick; n.cd = st.tick + T(0.65);
    const dmg = (13 + 24 * this.prog) * (n.lvl >= 2 ? 3 : 1) * (1 + R.mama * this.dawn()); this.emit({ e: 'shot', k: 'peck', x: m.x, y: m.y });
    if (n.lvl >= 4) this.splash(w.x, w.y, 44, { dmg, el: 'yolk', ep: 2, ap: 1 }, -2, 3); else this.hurt(w, dmg, -2, 0, 'plain');
  }

  // ---------------------------------------------------------------- things in flight, things on the ground
  shots() {
    const st = this.st, t = st.tick; if (st.strikes.length) { const now = st.strikes.filter((s) => s.t <= t); if (now.length) { st.strikes = st.strikes.filter((s) => s.t > t); for (const s of now) this.splash(s.x, s.y, 30, { dmg: s.dmg, el: 'poop', ep: 4 }, s.o, 1 + 4 * this.prog); } }
    let dead = false;
    for (const S of st.S) {
      if (S.k === 'hook') {
        const b = this.birds.get(S.tb); if (!b || --S.life <= 0) { S.dead = dead = true; continue; } const dx = b.x - S.x, dy = b.y - S.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 18) { S.dead = dead = true; const w = this.worms.get(S.w); this.bite(b, S.dmg, w && !w.dead ? w : { o: S.o, dead: 1 }, 1); } else { S.vx = (dx / d) * 15; S.vy = (dy / d) * 15; S.x += S.vx; S.y += S.vy; } continue;
      }
      if (S.roll) {
        const L = this.g.lanes[S.l]; S.s -= S.v; if (--S.life <= 0 || S.s <= 10) { S.dead = dead = true; continue; } const i = Math.min(L.n - 2, (S.s / STEP) | 0); S.vx = L.X[i] - S.x; S.vy = L.Y[i] - S.y; S.x = L.X[i]; S.y = L.Y[i];
        for (const w of st.Wm.slice()) if (!w.dead && w.bur <= t && !S.hit.includes(w.id) && d2(w.x, w.y, S.x, S.y) < (S.sr + WORMS[w.t].r) * (S.sr + WORMS[w.t].r)) { S.hit.push(w.id); this.strike(w, S, S.o, S.tier, this.birds.get(S.b)); } continue;
      }
      if (S.home) { const w = this.worms.get(S.home); if (w && !w.dead) { const dx = w.x - S.x, dy = w.y - S.y, d = Math.sqrt(dx * dx + dy * dy) || 1, sp = Math.sqrt(S.vx * S.vx + S.vy * S.vy); let hx = S.vx / sp + (dx / d) * 0.35, hy = S.vy / sp + (dy / d) * 0.35; const l = Math.sqrt(hx * hx + hy * hy) || 1; S.vx = (hx / l) * sp; S.vy = (hy / l) * sp; } }
      S.x += S.vx; S.y += S.vy; S.life--;
      if (S.lob) {
        if (S.life <= 0) {
          S.dead = dead = true; const b = this.birds.get(S.b); this.splash(S.tx, S.ty, S.sp, S, S.o, S.tier, b);
          if (S.fire) st.Z.push({ id: st.nid++, k: 'fire', b: S.b, o: S.o, tier: S.tier, x: S.tx, y: S.ty, r: S.sp * 0.8, t, t1: t + T(S.fire), dmg: S.dot * 0.8, dot: S.dot, el: 'fire', ep: 1.5 });
          if (S.cloud) st.Z.push({ id: st.nid++, k: 'cloud', b: S.b, o: S.o, tier: S.tier, x: S.tx, y: S.ty, r: S.sp, t, t1: t + T(S.cloud), dmg: S.dmg * 0.18, el: 'poop', ep: 2.5 });
        } continue;
      }
      if (S.life <= 0 || S.x < -30 || S.x > W + 30 || S.y < -30 || S.y > H + 30) { S.dead = dead = true; continue; }
      for (const w of st.Wm) {
        if (w.dead || w.m === RIDE || w.bur > t) continue; const rr = S.sr + WORMS[w.t].r; if (d2(w.x, w.y, S.x, S.y) > rr * rr || S.hit.includes(w.id)) continue; if (!this.seen(w)) continue;
        S.hit.push(w.id); const b = this.birds.get(S.b); if (S.sp) this.splash(S.x, S.y, S.sp, S, S.o, S.tier, b); else this.strike(w, S, S.o, S.tier, b); if (--S.pr <= 0) { S.dead = dead = true; } break;
      }
    }
    if (dead) st.S = st.S.filter((S) => !S.dead);
  }
  zones() {
    const st = this.st, t = st.tick; let dead = false;
    for (const z of st.Z) {
      if (t >= z.t1) { z.dead = dead = true; continue; }
      if (z.k === 'tunnel') { if (t === z.op) this.emit({ e: 'tunnelOpen', x: z.x, y: z.y, by: z.o }); continue; }
      if (z.k === 'pile') {
        if (t - z.t < 8) continue; for (const w of st.Wm) { if (w.dead || w.bur > t || w.m === RIDE) continue; const rr = z.r + WORMS[w.t].r * 0.8; if (d2(w.x, w.y, z.x, z.y) > rr * rr || z.hit.includes(w.id)) continue; z.hit.push(w.id); this.strike(w, z, z.o, z.tier, this.birds.get(z.b)); this.emit({ e: 'splash', x: z.x, y: z.y, r: 16, k: 'poop' }); if (--z.n <= 0) { z.dead = dead = true; break; } }
        if (z.dead && z.boom) this.splash(z.x, z.y, 50, { dmg: z.boom, el: 'poop', ep: 3, ap: 1 }, z.o, z.tier, this.birds.get(z.b));
      } else if ((t + z.id) % 10 === 0) {
        if (z.k === 'mud') { for (const w of st.Wm) if (!w.dead && d2(w.x, w.y, z.x, z.y) < z.r * z.r) { const h = Math.min(w.mx - w.hp, w.mx * (WORMS[w.t].big ? 0.012 : 0.035)); if (h > 0) { w.hp += h; st.P[z.o].st.heal += h; } } }
        else for (const w of st.Wm.slice()) if (!w.dead && w.bur <= t && w.m !== RIDE && d2(w.x, w.y, z.x, z.y) < (z.r + WORMS[w.t].r) * (z.r + WORMS[w.t].r)) { this.hurt(w, z.dmg * 0.5, z.o, 1, z.el, this.birds.get(z.b)); if (!w.dead) this.element(w, z.el, z.ep, z.tier, z.o, z.dot); }
      }
    }
    if (dead) st.Z = st.Z.filter((z) => !z.dead);
  }
  referee() {
    const st = this.st, end = (w, why) => { st.over = w; st.why = why; this.emit({ e: 'end', winner: w, why }); };
    if (st.nest.hp <= 0) return end('worms', 'nest'); if (st.land >= 100) return end('worms', 'land');
    const field = st.Wm.length > 0 || st.P.some((p) => p.out.length);
    if (!st.ot && st.tick >= st.len) { st.ot = 1; this.emit({ e: 'overtime' }); for (const p of st.P) p.q = []; }
    if (st.ot) { if (!field || st.tick >= st.len + T(50)) end('birds', 'clock'); return; }
    let rich = field; if (!rich) for (const p of st.P) if (p.side === 'worms' && p.cash + p.q.reduce((a, t) => a + WORMS[t].cost, 0) >= CHEAPEST) rich = true;
    if (rich) { st.brokeT = 0; return; }
    if (++st.brokeT >= T(R.brokeFor)) { st.brokeT = 0; if (st.loan < 1) { st.loan++; for (let i = 0; i < st.P.length; i++) if (st.P[i].side === 'worms') { st.P[i].cash += R.loan * st.P[i].sh * (1 + this.prog); this.emit({ e: 'loan', by: i }); } } else end('birds', 'broke'); }
  }
}
export function barrageFlags(q) { const c = {}; for (const t of q) c[t] = (c[t] || 0) + 1; return BARRAGE.filter((b) => b.test(c, q.length)).map((b) => b.id); }
