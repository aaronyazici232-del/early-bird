// Computer players for both sides. think(sim) is called once per tick and answers with commands.
// A bot sees what a person could see: the board, its own wallet and the clock. It never reads the
// other side's money and never reacts to a sneaky worm that the birds cannot see. Levels differ in
// reaction time, mistakes, how far they plan and how well they save. All chance comes from the seed.
import { BIRDS, BIRD_IDS, WORMS, RULES as R, POWERS, MUTATIONS, NEST_UP, HYBRID_UP, FUSE_COST, BESTIE_REACH, BIRD_R, QUEUE_MAX, reactionOf, statsOf, upgradesOf } from './data.js';
import { W, H, PATH_W, STEP } from './maps.js';
import { dist, d2, clamp } from './dmath.js';
import { pathDist, barrageFlags, TPS, CHEW, CHASE, NEST, FREE, RIDE } from './sim.js';

export const BOT_NAMES = {
  birds: ['Earl E Bird', 'Wingston', 'Eggward', 'Eggatha', 'Flapjack', 'Nestor', 'Beaktoria', 'Squawkward', 'Robin Banks', 'Talonted', 'Fowl Play', 'Winging It', 'Hoo Dunnit', 'Flockstar', 'Cheep Thrill', 'Captain Coop', 'Sir Poopsalot', 'Poultrygeist', 'Beak Freak', 'Feather Brain', 'Nugget', 'Quack Doctor', 'Egg On My Face', 'Seagull Steve', 'Aunt Cluck', 'Plopsicle'],
  worms: ['Worm Regards', 'Slimothy', 'Can O Worms', 'Wiggle Room', 'Bait Breath', 'Hook Dodger', 'Soil Sister', 'Core Blimey', 'Compost Carl', 'Al Dente', 'Wormulus', 'Squirmella', 'Worm Welcome', 'Digby', 'Lord Grub', 'Slime Time', 'Squirm Reaper', 'Legless Larry', 'Which End', 'Butt First', 'Noodle Arms', 'Spineless Stan', 'Mud Pants', 'Half An Apple', 'Sock Puppet', 'Uncle Squish'],
};

// every = ticks between decisions, slip = size of the mistakes, deep = upgrades planned ahead, menu = new
// birds compared at once, calm = seconds it will save for something better, power = alertness with powers
const SKILL = [
  { every: [80, 150], slip: 1, deep: 1, menu: 3, calm: 4, power: 0.12 },
  { every: [28, 50], slip: 0.34, deep: 2, menu: 5, calm: 22, power: 0.5 },
  { every: [14, 26], slip: 0.14, deep: 3, menu: 6, calm: 50, power: 0.85 },
  { every: [8, 13], slip: 0.04, deep: 5, menu: 8, calm: 80, power: 1 },
];
// what the balance lab can turn
export const GENES = {
  birds: { gate: 1, friend: 0.45, risk: 0.5, bestie: 1, combo: 1, tank: 1, heal: 1, cash: 1, slow: 1, same: 0.76, nest: 1, cap: 15, panic: 1, safe: 1, fly: 5.5 },
  worms: { land: 1, nest: 1, worth: 0.25, mut: 1, feed: 0.3, keep: 30, mass: 1, nibble: 0.55, dream: 0.95, storm: 1, mob: 1, crowd: 4, dense: 1.6, fire: 2, bossy: 0.3, bites: 0.5, hooks: 0.74, boom: 0.2, stay: 0.6, trust: { wiggler: 0.44, gummy: 0.49, nightcrawler: 0.75, tapeworm: 0.84, inchworm: 2.5, hookworm: 1.63, giga: 2.5 } },
};
const HAHA = 0, NICE = 1, EWW = 2, HELP = 3, YUM = 4, UHOH = 5, HONK = 6, GG = 7;

// ------------------------------------------------------------------ what every bot knows about a map
const GRID = 20, SKIP = 4, SEG = STEP * SKIP, KNOW = {};        // lanes are read every 16 units
const RB = [66, 78, 90, 104, 118, 133, 150, 170, 192, 218, 250, 290, 340];
const bucket = (r) => { let k = 0; while (k < RB.length - 1 && (RB[k] + RB[k + 1]) / 2 < r) k++; return k; };
function know(sim) {
  const id = sim.st.map; if (KNOW[id]) return KNOW[id];
  const g = sim.g, n = g.map.nest, lanes = g.lanes.map((L) => { const X = [], Y = []; for (let i = 0; i < L.n; i += SKIP) { X.push(L.X[i]); Y.push(L.Y[i]); } const q = Math.max(0, Math.round((L.len - n.r - 6) / STEP)); return { X, Y, n: X.length, len: L.len, gx: L.X[q], gy: L.Y[q] }; });
  const spots = [], need = PATH_W / 2 + BIRD_R * 0.72;
  for (let y = 26; y <= H - 24; y += GRID) for (let x = 30; x <= W - 24; x += GRID) {
    if (dist(x, y, n.x, n.y) < n.r + BIRD_R + 6 || g.map.blocks.some(([bx, by, br]) => dist(x, y, bx, by) < br + BIRD_R * 0.7) || g.lanes.some((L) => dist(x, y, L.X[0], L.Y[0]) < 34 + BIRD_R)) continue;
    let m = 1e9; for (const L of lanes) for (let i = 0; i < L.n; i++) { const d = d2(x, y, L.X[i], L.Y[i]); if (d < m) m = d; }
    m = Math.sqrt(m); if (m < need - 1 || (m < need + 9 && pathDist(g, x, y) < need)) continue; spots.push({ x, y });
  }
  const k = { g, lanes, nl: lanes.length, spots, tab: [], nest: n }; k.expo = spots.map((s) => exposure(k, s.x, s.y)); return (KNOW[id] = k);
}
// path length within r of a point for every lane, then whether the gate of the nest is in reach
function cover(k, x, y, r) {
  const o = new Array(k.nl * 2), q = r * r;
  for (let l = 0; l < k.nl; l++) { const L = k.lanes[l]; let c = 0; for (let i = 0; i < L.n; i++) { const dx = L.X[i] - x, dy = L.Y[i] - y; if (dx * dx + dy * dy < q) c++; } o[l] = c * SEG; o[k.nl + l] = d2(x, y, L.gx, L.gy) < q ? 1 : 0; }
  return o;
}
const exposure = (k, x, y) => { const c = cover(k, x, y, 118); let e = 0; for (let l = 0; l < k.nl; l++) e += c[l]; return Math.min(1.3, e / 210); };
function table(k, b) {                                           // the same for all spots at once, made when first needed
  if (k.tab[b]) return k.tab[b]; const w = k.nl * 2, a = new Float32Array(k.spots.length * w);
  k.spots.forEach((s, i) => { const c = cover(k, s.x, s.y, RB[b]); for (let j = 0; j < w; j++) a[i * w + j] = c[j]; }); return (k.tab[b] = a);
}

// ------------------------------------------------------------------ what a bird is worth
const crowd = (r) => 1 + r * 0.16, TICKLE = { poop: 4, fire: 5 }, landOf = (b) => R.landPer[b.mega ? 6 : b.t2 ? 4 : b.tier];
// damage per second on a lone worm, a loose crowd, a dense column of swarmers and an armored giant; slow = share of time lost
export function power(s) {
  const o = { one: 0, many: 0, dense: 0, boss: 0, slow: 0, els: [], heal: 0, soak: s.hp / (1 - s.armor) + s.regen * 15 + (s.thorns || 0) * 8, mark: 0 };
  for (const q of s.w) {
    const cd = Math.max(0.1, q.cd), n = q.n || 1, D = q.dmg || 0, ar = q.ap || q.strip ? 0 : 5, rate = 1 / cd; let one = 1, many = 1, pack = 0;
    if (q.el && !o.els.includes(q.el)) o.els.push(q.el); if (q.mark) o.mark = 1;
    if (q.k === 'heal') { o.heal += q.amt + 3 + (q.burst ? (q.burst + (q.shield || 0)) / q.bcd : 0); continue; }
    if (q.k === 'gulp') { const v = Math.min(q.lim, 130) * rate * n; o.one += v; o.many += v; o.dense += v; o.boss += D * rate * n; continue; }
    if (q.k === 'proj') { const gap = 1.57 * (q.spread || 0); one = q.ring ? 1 : Math.min(n, 1 + 24 / Math.max(6, gap)); many = (1 + (n - 1) * (q.ring ? 0.35 : 0.75)) * (1 + Math.min(4, (q.pierce || 1) - 1) * 0.32) * (q.splash ? crowd(q.splash) : 1); if (q.splash) pack = (many / crowd(q.splash)) * Math.min(18, (q.splash + 9) / 3); }
    else if (q.k === 'lob') { const sp = q.splash || 20; one = 1 + (n - 1) * Math.min(0.9, sp / ((q.spread || 30) + 1)) * 0.8; many = (1 + (n - 1) * 0.8) * crowd(sp); pack = (1 + (n - 1) * 0.8) * Math.min(20, (sp + 9) / 3); }
    else if (q.k === 'melee') many = Math.min(3, n); else if (q.k === 'snipe') many = 1 + (q.hops || 0) * 0.7;
    else if (q.k === 'cone') { many = 2.5 + q.range / 30; pack = q.range / 6; } else if (q.k === 'pile') { one = 0.7; many = Math.min(5, q.uses * 0.6); pack = Math.min(9, q.uses); }
    else if (q.k === 'chain') many = 1 + Math.min(9, q.jumps) * 0.5; else if (q.k === 'honk' || q.k === 'pulse') { many = crowd(q.range * 0.5); pack = Math.min(20, q.range / 5); } else if (q.k === 'roll') { many = 6; pack = 12; }
    const dot = q.dot || TICKLE[q.el] || 0, zone = (q.fire ? q.dot * 0.8 * Math.min(1, q.fire * 0.5) : 0) + (q.cloud ? D * 0.18 * Math.min(2, q.cloud * 0.6) : 0), boom = q.boom ? q.boom * rate * 0.6 : 0;
    pack = Math.max(many, pack); o.dense += D * pack * rate + dot * Math.min(12, pack) * 0.8 + zone * 8 + boom * 8; o.one += D * one * rate + dot * 0.8 + zone + boom; o.many += D * many * rate + dot * Math.min(4, many) * 0.8 + zone * crowd((q.splash || 20) * 0.8) + boom * 3;
    o.boss += Math.max(D * 0.25, D - ar) * (q.big > 1 ? q.big : 1) * one * rate + dot * 0.8 + zone + boom;
    const hold = (q.stun || 0) + (q.freeze || 0) + (q.charm || 0) * 1.5 + (q.conf ? 1.2 : 0) + (q.kb || 0) / 38;
    o.slow += Math.min(0.5, (hold * rate * Math.min(3, many)) / 4) + (q.el === 'yolk' ? 0.13 : q.el === 'ice' ? 0.2 : 0);
  }
  const f = s.rate || 1; o.one *= f; o.many *= f; o.dense *= f; o.boss *= f; o.slow = Math.min(0.6, o.slow); return o;
}
const FORMS = new Map(), PW = new WeakMap();
function form(t, tier, spec, mega, t2, spec2, hy) {              // any bird that could exist, with its stats
  const key = t + tier + (tier > 2 ? spec : '') + (mega ? 'm' : '') + (t2 ? t2 + spec2 + hy : ''); let f = FORMS.get(key);
  if (!f) { const s = statsOf({ t, tier, spec: tier > 2 ? spec : -1, mega, t2: t2 || '', spec2, hy }); FORMS.set(key, (f = { s, pw: power(s), r: s.range })); } return f;
}
const pwOf = (s) => { let p = PW.get(s); if (!p) PW.set(s, (p = power(s))); return p; };
// how much a pair of elements adds, as damage per second in a fight
const ELS = ['yolk', 'poop', 'fire', 'water', 'ice', 'zap'], MIX = {};
for (const a of ELS) for (const b of ELS) if (a !== b) { const r = reactionOf(a, b); MIX[a + b] = (r.dmg * (r.r ? crowd(r.r) * 0.8 : 1) + (r.chain || 0) * r.dmg * 0.5 + ((r.freeze || 0) + (r.conf || 0) + (r.stun || 0)) * 14 + (r.weak ? 30 : 0) + (r.strip ? 14 : 0) + (r.pct ? 20 : 0) + (r.dot || 0) * 2) * 0.16; }

// ------------------------------------------------------------------ the board at a glance, shared by all bots of a match
const VIEWS = new WeakMap();
function look(sim) { let v = VIEWS.get(sim); if (!v) VIEWS.set(sim, (v = new View(sim))); if (v.tick !== sim.st.tick) v.listen(sim); return v; }
class View {
  constructor(sim) {
    this.k = know(sim); const z = () => new Array(this.k.nl).fill(0); this.tick = -1; this.press = z().fill(1); this.wave = z(); this.bit = 0; this.leak = 0; this.lost = 0; this.sneak = 0; this.boss = 0; this.small = 0; this.back = 0;
    this.info = new Map(); this.birds = []; this.def = null; this.near = []; this.best = new Map(); this.news = []; this.storm = []; this.call = null; this.free = null; this.nw = sim.st.P.filter((p) => p.side === 'worms').length || 1;
  }
  listen(sim) {                                                  // running averages of what just happened, per second
    this.tick = sim.st.tick; this.bit *= 0.992; this.leak *= 0.992; this.lost *= 0.9985; this.sneak *= 0.9992; this.boss *= 0.9992; this.small *= 0.9992; this.back *= 0.995;
    for (const e of sim.ev) {
      if (e.e === 'bite') { this.bit += e.d * 0.16; this.back += e.cash * 0.1; } else if (e.e === 'nestHit') { this.leak += e.d * 0.16; this.back += e.cash * 0.1; } else if (e.e === 'eaten') { this.lost += 1; this.tell('eaten', e.by, e.own, e.tier); }
      else if (e.e === 'spawn') { const Q = WORMS[e.type]; this.press[e.lane] += Q.cost * 0.01; this.wave[e.lane] += Q.cost; if (Q.big) this.boss += Q.cost; else this.small += Q.cost; if (Q.free) this.tell('sand', e.by, -1, 5); }
      else if (e.e === 'pop') { if (e.type === 'giga' || e.type === 'sandworm') this.tell('boss', e.by, -1, 5); } else if (e.e === 'barrage') { if (e.n >= 8) this.call = { t: this.tick, l: e.lane, by: e.by }; if (e.n >= 20) this.tell('barrage', e.by, -1, 3); } else if (e.e === 'tunnelOpen') this.tell('tunnel', e.by, -1, 3); else if (e.e === 'power' && e.k === 'flyby') this.storm[e.by] = this.tick;
    }
    for (let l = 0; l < this.press.length; l++) { this.wave[l] *= 0.99; if (this.tick % 20 === 0) this.press[l] = 1 + (this.press[l] - 1) * 0.985; }
    if (this.tick % 10 === 0) for (const w of sim.st.Wm) if (WORMS[w.t].sneak && (w.m === CHEW || w.m === NEST)) this.sneak += 0.2;
  }
  storms(st) { let n = 0; st.P.forEach((p, i) => { if (p.side === 'birds' && (this.storm[i] === undefined || this.storm[i] + POWERS.birds.flyby.cd * TPS <= st.tick)) n++; }); return n; }   // Poop Storms that may be waiting, judging by when they were last seen
  tell(k, by, own, n) { this.news.push({ k, by, own, n, t: this.tick }); if (this.news.length > 12) this.news.shift(); }
  // per bird: stats, power, lane cover. Worked out again only when the flock changes
  flock(sim) {
    const B = sim.st.B, s0 = B.length ? sim.stats.get(B[0].id) : null; if (this.s0 === s0 && this.nb === B.length) return; this.s0 = s0; this.nb = B.length; this.near = []; this.best.clear(); this.def = this.free = null; const k = this.k, old = this.info; this.info = new Map(); this.birds = [];
    this.D = new Array(k.nl).fill(0); this.total = 0;
    for (const b of B) {
      const s = sim.stats.get(b.id), pw = pwOf(s), o = old.get(b.id), i = { b, s, pw, r: s.range, cc: o ? o.cc : {}, expo: o ? o.expo : exposure(k, b.x, b.y), used: 0, d: pw.one * 0.35 + pw.many * 0.65 }; const w = pw.one * 0.3 + pw.dense * 0.7; i.c = s.fly ? null : this.cov(i, i.r);
      this.info.set(b.id, i); this.birds.push(i); this.total += i.d; for (let l = 0; l < k.nl; l++) this.D[l] += (w * (i.c ? i.c[l] + 110 * i.c[k.nl + l] : 600 / k.nl)) / 100;
    }
    for (const d of sim.st.duo) { const a = this.info.get(d.a), b = this.info.get(d.b); if (a) a.used = 1; if (b) b.used = 1; }
  }
  cov(i, r) { return (i.cc[r] ||= cover(this.k, i.b.x, i.b.y, r)); }
  core() { if (this.birds.length < 2) return null; let x = 0, y = 0, m = 0; for (const i of this.birds) { const w = i.b.inv; x += i.b.x * w; y += i.b.y * w; m += w; } return { x: x / m, y: y / m }; }
  open() { if (this.free) return this.free; const S = this.k.spots, a = new Uint8Array(S.length).fill(1), q = (BIRD_R * 2 - 3) * (BIRD_R * 2 - 3); for (const f of this.birds) for (let i = 0; i < S.length; i++) if (d2(S[i].x, S[i].y, f.b.x, f.b.y) < q) a[i] = 0; return (this.free = a); }
  // worms linger where birds sit: how much chewing happens within reach of every spot
  friends(b) {
    if (this.near[b]) return this.near[b]; const S = this.k.spots, a = new Float32Array(S.length), q = RB[b] * RB[b];
    for (const f of this.birds) { const w = (f.s.taunt ? 2.2 : 1) * f.expo; for (let i = 0; i < S.length; i++) if (d2(S[i].x, S[i].y, f.b.x, f.b.y) < q) a[i] += w; } return (this.near[b] = a);
  }
  // how badly each lane needs help: where the worms come from, and where little stands
  lanes() { const nl = this.k.nl, w = []; let p = 0, D = 0, s = 0; for (let l = 0; l < nl; l++) { p += this.press[l]; D += this.D[l]; } D = D / nl + 40; for (let l = 0; l < nl; l++) { w[l] = (0.4 / nl + (0.6 * this.press[l]) / p) * (D / (this.D[l] + 40)); s += w[l]; } for (let l = 0; l < nl; l++) w[l] /= s; return w; }
  // the worms' map: firepower along every lane and the birds they meet on the way
  defence() {
    if (this.def) return this.def; const k = this.k, B = this.birds, at = (o) => (o.s.fly ? [o.b.px, o.b.py] : [o.b.x, o.b.y]);
    const hot = B.map((i) => { let one = 0, many = 0, boss = 0; for (const o of B) { const [x, y] = at(o), r = o.r + 14; if (d2(x, y, i.b.x, i.b.y) < r * r) { one += o.pw.one; many += o.pw.dense; boss += o.pw.boss; } } return { i, one, many, boss }; });
    return (this.def = k.lanes.map((L) => {
      const n = L.n, F = () => new Float32Array(n + 1), one = F(), many = F(), boss = F(), s1 = F(), sN = F(), sB = F(), det = new Uint8Array(n + 1), meet = [], far = []; let seen = 0;
      for (const o of B) { const [x, y] = at(o), q = (o.r + 7) * (o.r + 7); for (let j = 0; j < n; j++) if (d2(L.X[j], L.Y[j], x, y) < q) { one[j] += o.pw.one; many[j] += o.pw.dense; boss[j] += o.pw.boss; if (o.s.detect) det[j] = 1; } }
      for (const h of hot) { const near = h.i.s.taunt ? (h.i.s.taunt + 9) * (h.i.s.taunt + 9) : 13900, rr = (WORMS.hookworm.aggro + 15) * (WORMS.hookworm.aggro + 15); let a = -1, b = -1, z = -1; for (let j = 0; j < n; j++) { const d = d2(L.X[j], L.Y[j], h.i.b.x, h.i.b.y); if (b < 0 && d < rr) b = j; if (d < near) { if (a < 0) a = j; z = j; } } if (a >= 0) meet.push({ i: h.i, j: a, z, one: h.one, many: h.many, boss: h.boss }); if (b >= 0) far.push({ i: h.i, j: b, z: b, one: one[b], many: many[b], boss: boss[b] }); }
      meet.sort((a, b) => a.j - b.j); far.sort((a, b) => a.j - b.j); for (let j = 0; j < n; j++) { s1[j + 1] = s1[j] + one[j] * SEG; sN[j + 1] = sN[j] + many[j] * SEG; sB[j + 1] = sB[j] + boss[j] * SEG; seen += det[j]; }
      return { n, meet, far, s1, sN, sB, one, many, boss, seen: seen / n };
    }));
  }
}

// ------------------------------------------------------------------ the bot
export class Bot {
  constructor(playerIndex, level, seed) {
    this.i = playerIndex; this.level = clamp(level | 0, 0, 3); this.sk = SKILL[this.level]; this.r = (seed | 0) ^ 0x2545f491; this.next = 0; this.soon = 0; this.g = null; this.ban = null; this.fav = ''; this.side = ''; this.taste = {}; this.mem = {}; this.tired = {}; this.push = null;
    this.say = 400 + ((this.rnd() * 1200) | 0); this.greed = 0.7 + 0.6 * this.rnd(); this.bold = 0.7 + 0.6 * this.rnd(); this.dream = this.rnd();
  }
  rnd() { let t = (this.r = (this.r + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  // dollars per second lately, a little optimistic because incomes grow
  flow(st, p) { const m = this.mem; if (m.t0 === undefined) { m.t0 = st.tick; m.e0 = p.st.earned; m.flow = 8 * p.sh; } const dt = (st.tick - m.t0) / TPS; if (dt >= 10) { m.flow = m.flow * 0.45 + ((p.st.earned - m.e0) / dt) * 0.55; m.t0 = st.tick; m.e0 = p.st.earned; } return m.flow * 1.15; }
  slip() { return Math.max(0.05, 1 + this.sk.slip * (this.rnd() * 2 - 1) * (this.rnd() < 0.5 ? 1 : 1.4)); }
  like(t) { return (this.taste[t] ||= { v: 0.85 + 0.3 * this.rnd(), ab: 0.88 + 0.24 * this.rnd() }); }
  allowed(t) { return !(this.ban && this.ban.has(t)); }
  ready(p, st, k) { return (p.cd[k] || 0) <= st.tick; }
  wake(st, p) {                                                  // first thought: who am I?
    this.side = p.side; const birds = p.side === 'birds', ids = birds ? ['hen', 'pigeon', 'woodpecker', 'hummingbird', 'owl', 'penguin', 'firehawk', 'pelican', 'parrot'] : ['wiggler', 'inchworm', 'gummy', 'hookworm', 'nightcrawler', 'boomworm', 'tapeworm', 'giga'], f = ids[(this.rnd() * ids.length) | 0];
    this.g = { ...GENES[p.side], ...this.g }; if (!this.fav) this.fav = f; for (const t in birds ? BIRDS : WORMS) this.like(t); this.next = st.tick + (birds ? 6 : 30) + ((this.rnd() * [60, 34, 16, 8][this.level]) | 0); this.soon = st.tick + 10;
  }
  think(sim) {
    const st = sim.st, p = st.P[this.i]; if (!p || st.over) return []; const v = look(sim), t = st.tick; if (!this.side) this.wake(st, p); if (t < this.soon && t < this.next) return [];
    const out = [], birds = this.side === 'birds'; this.v = v; v.flock(sim);
    if (t >= this.soon) { this.soon = t + 5 + (3 - this.level) * 7; birds ? this.alert(sim, st, p, v, out) : this.tactics(sim, st, p, v, out); if (!out.length && t >= this.say) this.chat(st, v, out); }
    if (!out.length && t >= this.next) { const [a, b] = this.sk.every; this.next = t + (((a + this.rnd() * (b - a)) * (birds && !this.level ? 1.5 : 1)) | 0); birds ? this.build(sim, st, p, v, out) : this.brew(sim, st, p, v, out); }
    return out;
  }
  emote(st, n, out) { if (st.tick < this.say) return; this.say = st.tick + 1400 + ((this.rnd() * 2600) | 0); out.push({ k: 'emote', n }); }
  chat(st, v, out) {
    const b = this.side === 'birds', me = this.i; if (st.ot) return this.emote(st, GG, out);
    for (const q of v.news) {
      if (st.tick - q.t > 50) continue; let n = -1;
      if (q.k === 'eaten' && q.n >= 2) n = q.own === me ? (st.land > 60 ? HELP : UHOH) : q.by === me ? (this.rnd() < 0.7 ? YUM : HAHA) : -1; else if (q.k === 'sand') n = b ? UHOH : q.by === me ? HAHA : NICE;
      else if (q.k === 'boss') n = b && q.by === me ? NICE : -1; else if (q.k === 'tunnel') n = b ? EWW : q.by === me ? HAHA : -1; else if (q.k === 'barrage' && this.rnd() < 0.2) n = b ? HELP : q.by === me ? HAHA : NICE;
      if (n >= 0) return this.emote(st, n, out);
    }
  }

  // ================================================================ birds
  // value of a bird for every second that worms spend in its reach
  hit(pw, v) { const big = v.boss / (v.boss + v.small + 200); return (pw.one * 0.32 + pw.many * 0.68) * (1 - big) + pw.boss * 1.25 * big; }
  reach(c, lw, nl) { let t = 0; for (let l = 0; l < nl; l++) t += lw[l] * (c[l] + 100 * this.g.gate * c[nl + l]); return t / 100; }
  mix(els, tier, v, x, y, r, self) {                             // element combos with the birds around
    if (!els.length) return 0; let m = 0; const seen = {};
    for (const f of v.birds) { if (f === self || !f.pw.els.length || (!f.s.fly && dist(x, y, f.b.x, f.b.y) > (r + f.r) * 0.72)) continue; for (const a of els) for (const b of f.pw.els) if (a !== b) { const k = a < b ? a + b : b + a; if (!seen[k]) { seen[k] = 1; m += MIX[a + b] * (1 + 0.3 * (tier + f.b.tier)); } } }
    return m * this.g.combo;
  }
  worth(t, f, tier, c, v, lw, x, y, pals, self) {
    const pw = f.pw, time = f.s.fly || !c ? this.g.fly : this.reach(c, lw, v.k.nl) + this.g.friend * pals; let d = this.hit(pw, v);
    if (t === 'parrot') { let best = null, bd = f.s.reach * f.s.reach; for (const o of v.birds) { if (o === self || BIRDS[o.b.t].copy) continue; const q = d2(x, y, o.b.x, o.b.y); if (q < bd) { bd = q; best = o; } } if (best) d += this.hit(best.pw, v) * (f.s.copy / f.s.echo + f.s.hype); }
    const slow = pw.slow * this.g.slow * 0.5 * Math.min(900, v.total), aura = f.s.aura ? (f.s.buffRate + f.s.buffDmg + f.s.buffRange * 0.6) * v.total * 0.55 : 0;
    return (d + slow + aura + pw.mark * 0.16 * v.total) * time + this.mix(pw.els, tier, v, x, y, f.r, self) * Math.min(2.2, time);
  }
  pals(v, x, y, r, self) { let m = 0; for (const f of v.birds) if (f !== self && d2(x, y, f.b.x, f.b.y) < r * r) m += (f.s.taunt ? 2.2 : 1) * f.expo; return m; }
  // the best free place for a new bird, seen with this bot's eye for mistakes
  spot(t, f, sim, v, lw) {
    const k = v.k, b = bucket(f.r), tab = table(k, b), pal = v.friends(b), S = k.spots, free = v.open(), nl = k.nl, w = nl * 2, frail = clamp(170 / f.s.hp, 0.15, 1.2) * this.g.risk, soft = t === 'magpie' || f.s.fly, core = v.core(), sl = this.sk.slip, top = [];
    for (let i = 0; i < S.length; i++) {
      if (!free[i]) continue; const s = S[i], e = k.expo[i]; let time = 0; for (let l = 0; l < nl; l++) time += lw[l] * (tab[i * w + l] + 100 * this.g.gate * tab[i * w + nl + l]); time = time / 100 + this.g.friend * pal[i]; let q;
      if (t === 'goose') q = time * 0.4 + Math.min(1, e) * 1.6 + this.shield(v, s.x, s.y) * 1.4; else if (t === 'dove') q = pal[i] * 1.1 - e * 0.9 + 0.2; else if (soft) q = 1.5 - e * 1.3 + (t === 'magpie' ? time * 0.25 : 0); else q = time * (1 - Math.min(0.75, frail * e * 0.45));
      if (q <= 0) continue; if (core) q *= 1 - Math.min(0.45, dist(s.x, s.y, core.x, core.y) / 1500); q *= 1 + sl * (this.rnd() - 0.5); if (top.length === 12 && q <= top[11][0]) continue; let j = top.length; while (j > 0 && top[j - 1][0] < q) j--; top.splice(j, 0, [q, s]); if (top.length > 12) top.pop();
    }
    let best = null, bv = -1;
    for (const [q, s] of top) { if (q * 1.45 < bv) break; let mate = 0; for (const o of v.birds) if (o.b.t !== t && !o.used && !o.b.t2 && dist(s.x, s.y, o.b.x, o.b.y) < BESTIE_REACH - 2) mate = Math.max(mate, 1 + o.b.tier * 0.5); const u = q * (1 + 0.14 * mate * this.g.bestie); if (u > bv && sim.canPlace(s.x, s.y)) { bv = u; best = { x: s.x, y: s.y, mate }; } }
    return best;
  }
  shield(v, x, y) { let m = 0; for (const f of v.birds) if (!f.s.taunt && d2(x, y, f.b.x, f.b.y) < 16900) m += Math.min(1.6, f.b.inv / 900 + 0.3) * f.expo; return Math.min(4, m); }
  tankGain(v, x, y, soak) { let have = 0, want = 0; for (const f of v.birds) { if (d2(x, y, f.b.x, f.b.y) > 22500) continue; if (f.s.taunt) have += f.pw.soak; else want += f.b.inv * f.expo; } return soak * 0.055 * clamp((want * 0.55 + v.bit * 10 + 250) / (have + 350), 0.12, 2.4) * this.g.tank; }
  healGain(v, x, y, f) { let m = 0, lack = 0, all = 1; for (const i of v.birds) { if (i.b.t === 'dove' || d2(x, y, i.b.x, i.b.y) > f.r * f.r) continue; const other = v.birds.some((q) => q.b.t === 'dove' && (q.b.x !== x || q.b.y !== y) && d2(q.b.x, q.b.y, i.b.x, i.b.y) < q.r * q.r); m += (other ? 0.15 : 1) * i.expo * (i.s.taunt ? 1.6 : 1); lack += i.b.mx - i.b.hp; all += i.b.mx; } return f.pw.heal * Math.min(7, m) * 4 * this.g.heal * (0.3 + Math.min(0.8, (2 * lack) / all) + Math.min(0.8, v.bit / 35)); }
  cashGain(ref, rate, left, stress) { return ref * Math.max(0, rate * left * 0.5) * this.g.cash * (0.6 + 0.4 * this.greed) * (1 - stress) * (1 - stress); }
  // could the weakest lane stop the wave that is to be expected by now? 1 = just about
  safety(sim, st, v) { const pr = sim.prog; let m = 1e9; for (let l = 0; l < v.k.nl; l++) m = Math.min(m, v.D[l]); return (m * 2.5) / (v.k.g.spd * (350 + 500 * pr + 2600 * pr * pr) * (WORMS.wiggler.hp / WORMS.wiggler.cost) * 0.55 * (0.85 + 0.75 * pr + R.tough * pr * pr) * st.gang * st.F * this.g.safe); }
  danger(st, v) { let hp = 0; for (const b of st.B) hp += b.hp; return clamp((v.bit * 9) / (hp + 250) + (v.leak * 14) / (st.nest.hp + 80) + v.lost * 0.1 + Math.max(0, st.land - 65) / 60 + (st.nest.hp / st.nest.mx < 0.35 ? 0.2 : 0), 0, 1); }

  // the main question: what is the best thing to buy, now or after saving for a while?
  build(sim, st, p, v, out) {
    const k = v.k, mine = st.B.filter((b) => b.o === this.i), left = sim.left + (st.ot ? 20 : 8), cash = p.cash, L = this.level, lw = v.lanes(), danger = this.danger(st, v), stress = Math.max(danger, 0.85 * clamp(1.25 - this.safety(sim, st, v), 0, 1)), inc = Math.max(3 * p.sh, this.flow(st, p)), calm = (this.sk.calm * (1 - stress * 0.9) + 3) * (left < 60 ? 0.4 : 1);
    if (L === 0 && this.rnd() < 0.35) return; const goals = []; let ref = 0.02;
    const add = (gain, cost, first, cmd, tag) => { const wait = Math.max(0, cost - cash) / inc; if (gain > 0 && wait < left * 0.8) goals.push({ v: ((gain / cost) * this.slip() * calm) / (calm + wait), first, cmd, tag }); };
    let star = null; if (L && !mine.some((b) => b.tier >= 3 || b.t2)) for (const b of mine) if (b.t !== 'goose' && b.t !== 'dove' && b.t !== 'magpie' && (!star || b.tier > star.tier || (b.tier === star.tier && b.t === this.fav))) star = b;
    // ---- better birds
    const elite = {}; for (const b of st.B) if (b.tier >= 3) elite[b.t] = (elite[b.t] || 0) + 1;
    for (const b of mine) {
      const i = v.info.get(b.id); if (!i) continue; const pals = this.pals(v, b.x, b.y, i.r, i);
      if (b.t2) { if (b.hy < HYBRID_UP.length && L >= 2) { const f = (h) => this.worth(b.t, form(b.t, 3, b.spec, 0, b.t2, b.spec2, h), 3, i.c, v, lw, b.x, b.y, pals, i); add((f(b.hy + 1) - f(b.hy)) * 1.1, HYBRID_UP[b.hy].c, HYBRID_UP[b.hy].c, { k: 'up', b: b.id, s: 0 }, 'hybrid'); } continue; }
      if (b.tier >= 5 || (L === 0 && b.tier >= 3 && this.rnd() < 0.8)) continue;
      const base = form(b.t, b.tier, b.spec, 0), now = this.worth(b.t, base, b.tier, i.c, v, lw, b.x, b.y, pals, i), pet = (b.t === this.fav ? 1.25 : 1) * this.like(b.t).v * (b.hp / b.mx < 0.35 && danger > 0.3 ? 0.5 : 1) * (b === star && mine.length > 2 ? 3.5 : 1) * Math.pow(0.82, Math.max(0, (elite[b.t] || 0) - (b.tier >= 3 ? 1 : 0)));      // variety
      for (const sp of b.spec >= 0 ? [b.spec] : b.tier + this.sk.deep > 2 ? [0, 1] : [0]) {
        let cost = 0, first = 0; const ups = upgradesOf(b.t, sp), side = b.spec >= 0 ? 1 : sp ? 2 - this.like(b.t).ab : this.like(b.t).ab;
        for (let n = 1; n <= this.sk.deep && b.tier + n <= 5; n++) {
          const tier = b.tier + n; if (tier === 5 && mine.some((o) => o !== b && o.t === b.t && o.tier === 5 && o.spec === sp)) break; cost += ups[tier - 1].c; if (n === 1) first = cost; const f = form(b.t, tier, sp, 0); let gain = this.worth(b.t, f, tier, f.s.fly ? null : v.cov(i, f.r), v, lw, b.x, b.y, pals, i) - now;
          if (b.t === 'goose') gain = gain * 0.7 + this.tankGain(v, b.x, b.y, f.pw.soak - base.pw.soak); else if (b.t === 'dove') gain += this.healGain(v, b.x, b.y, f) - this.healGain(v, b.x, b.y, base); else if (b.t === 'magpie') gain += this.cashGain(ref, ((f.s.income - base.s.income) / 5) * st.pace, left, stress);
          add(gain * pet * side * (tier >= 5 ? 1.15 : 1), cost, first, { k: 'up', b: b.id, s: sp }, b.t + tier);
        }
      }
    }
    for (const q of goals) if (q.v > ref) ref = q.v; if (!mine.length) ref = 0.2;
    // ---- more birds
    if (mine.length < this.g.cap + 4) {
      const n = {}; let guns = 0; for (const b of st.B) { n[b.t] = (n[b.t] || 0) + 1; if (b.t !== 'goose' && b.t !== 'dove' && b.t !== 'magpie') guns++; } const full = mine.length > this.g.cap * 0.6 ? Math.max(0.15, 1 - (mine.length - this.g.cap * 0.6) * 0.09) : 1;
      for (const t of this.menu(mine, left)) {
        const B = BIRDS[t]; if (B.cost > cash + inc * 12) continue; const f = form(t, 0, -1, 0); let s = v.best.get(this.i + t); if (!s) { s = this.spot(t, form(t, Math.min(2, this.sk.deep), -1, 0), sim, v, lw); if (s && L >= 2) v.best.set(this.i + t, s); } if (!s) continue;
        const pals = this.pals(v, s.x, s.y, f.r, null); let gain = this.worth(t, f, 0, f.s.fly ? null : cover(k, s.x, s.y, f.r), v, lw, s.x, s.y, pals, null);
        if (t === 'goose') gain = (gain * 0.6 + this.tankGain(v, s.x, s.y, f.pw.soak)) * (guns >= 2 && !n.goose ? 1.4 : 1); else if (t === 'dove') gain = this.healGain(v, s.x, s.y, f); else if (t === 'magpie') gain = this.cashGain(ref, (f.s.income / 5) * st.pace, left, stress) * (guns >= 3 * ((n.magpie || 0) + 1) ? 1 : 0.35);
        if (s.mate) gain += 5 * s.mate * this.g.bestie * (1 + 0.35 * s.mate); if (B.detect && v.sneak > 0.4 && !v.birds.some((i) => i.s.detect)) gain = gain * 1.5 + 30;
        add(gain * Math.pow(this.g.same, Math.max(0, (n[t] || 0) - (t === this.fav ? 1 : 0))) * full * (t === this.fav ? 1.45 : 1) * this.like(t).v, B.cost, B.cost, { k: 'place', t, x: s.x, y: s.y }, t);
      }
    }
    this.special(sim, st, v, mine, lw, add); if (!goals.length) return; goals.sort((a, b) => b.v - a.v); let g = goals[0];
    if (g.first > cash) { const rush = stress * this.g.panic > 0.45 || left < 25 || mine.length < 2; g = rush ? goals.find((q) => q.first <= cash && q.v > goals[0].v * 0.2) : null; } if (!g) return;
    out.push(g.cmd); if (L >= 2 && cash - g.first > 260) this.next = st.tick + 7; if (g.cmd.k === 'mega' || /5$/.test(g.tag)) this.emote(st, g.tag === 'goose5' ? HONK : NICE, out);
  }
  // which new birds to think about this time: a few for the simple, more for the clever
  menu(mine, left) {
    let ids = BIRD_IDS.filter((t) => this.allowed(t)); const guns = mine.filter((b) => b.t !== 'magpie' && b.t !== 'dove').length, out = [];
    if (guns < 2) ids = ids.filter((t) => t !== 'dove' && t !== 'parrot' && (t !== 'magpie' || (guns >= 1 && this.level >= 2))); if (left < 110) ids = ids.filter((t) => t !== 'magpie');
    if (this.allowed(this.fav) && this.rnd() < 0.5) out.push(this.fav); while (out.length < this.sk.menu && ids.length) { const j = (this.rnd() * ids.length) | 0; if (!out.includes(ids[j])) out.push(ids[j]); ids.splice(j, 1); } return out;
  }
  special(sim, st, v, mine, lw, add) {                           // the nest, mega dinosaurs and mad science
    const n = st.nest, u = NEST_UP[n.lvl], sick = 1 - n.hp / n.mx; if (u && (sick > 0.3 + 0.1 * n.lvl || v.leak > 12)) { const c = Math.round(u.c * st.F); add(c * 0.11 * (sick * 1.6 + Math.min(1.2, v.leak / 30)) * this.g.nest, c, c, { k: 'nest' }, 'nest'); } if (this.level < 2) return;
    for (const a of mine) {
      if (a.t2 || a.mega || a.tier < 3) continue; const ia = v.info.get(a.id); if (!ia) continue; const pals = this.pals(v, a.x, a.y, ia.r, ia), M = BIRDS[a.t].mega.c;
      if (a.tier === 5) { const b = a.spec === 0 && mine.find((o) => o.t === a.t && o.tier === 5 && !o.mega && o.spec === 1); if (b) add(this.worth(a.t, form(a.t, 5, 0, 1), 6, ia.c, v, lw, a.x, a.y, pals, ia) * 1.2, M, M, { k: 'mega', b: a.id, c: b.id }, 'mega'); continue; }
      if (a.tier === 3 && sim.prog > 0.3 && a.t !== 'magpie') for (const b of mine) {
        if (b.id <= a.id || b.tier !== 3 || b.t === 'magpie' || !sim.canFuse(a, b)) continue; const ib = v.info.get(b.id); if (!ib) continue; const f1 = form(a.t, 3, a.spec, 0, b.t, b.spec, 1), cur = this.worth(a.t, form(a.t, 3, a.spec, 0), 3, ia.c, v, lw, a.x, a.y, pals, ia) + this.worth(b.t, form(b.t, 3, b.spec, 0), 3, ib.c, v, lw, b.x, b.y, pals, ib);
        add((this.worth(a.t, f1, 4, v.cov(ia, f1.r), v, lw, a.x, a.y, pals, ia) * 1.15 - cur) * (0.7 + 0.6 * this.bold), FUSE_COST + HYBRID_UP[0].c, FUSE_COST, { k: 'fuse', b: a.id, c: b.id }, 'fuse');
      }
    }
  }

  // quick reactions: powers, flying, last second sales
  alert(sim, st, p, v, out) {
    const L = this.level, t = st.tick, mine = v.birds.filter((i) => i.b.o === this.i), pr = sim.prog, foes = []; if (!mine.length) return;
    for (const w of st.Wm) if (sim.seen(w)) foes.push(w); if (!foes.length) return;
    for (const i of mine) if (i.s.fly && (this.mem['f' + i.b.id] || 0) <= t) { const c = this.cluster(foes, i.r * 0.9, v); this.mem['f' + i.b.id] = t + 24 + (3 - L) * 30; if (c && dist(c.x, c.y, i.b.px, i.b.py) > 46) out.push({ k: 'fly', b: i.b.id, x: Math.round(clamp(c.x, 24, W - 24)), y: Math.round(clamp(c.y, 24, H - 24)) }); }
    if (this.rnd() < this.sk.power) {
      if (this.ready(p, st, 'hug')) { let need = 0, all = 0; for (const i of mine) { const m = i.b.mx * 0.3, z = 1 + i.b.inv / 800; need += Math.min(m, i.b.mx - i.b.hp) * z; all += m * z; if (L >= 2 && i.b.inv > 1500 && i.b.hp / i.b.mx < 0.4 && this.chewers(st, i.b) > 1) need += m * z * 3; } if (need > all * (L >= 2 ? 0.52 : 0.35)) { out.push({ k: 'pow', p: 'hug' }); return; } }
      if (this.ready(p, st, 'flyby')) { const q = POWERS.birds.flyby.r * 0.85, c = this.cluster(foes, q, v), d = 2 * (26 + 95 * pr); let m = 0, n = 0; if (c) for (const w of foes) if (d2(w.x, w.y, c.x, c.y) < q * q) { m += Math.min(w.hp + w.sh, d); n++; } if (m > (L >= 2 ? 240 + 700 * pr : 120 + 250 * pr) || n >= 10) { out.push({ k: 'pow', p: 'flyby', x: Math.round(clamp(c.x, 0, W)), y: Math.round(clamp(c.y, 0, H)) }); return; } }
      if (this.ready(p, st, 'rooster')) { let work = 0, guns = 0, all = 0; for (const i of mine) { let m = 0; const r = (i.r + 8) * (i.r + 8), x = i.s.fly ? i.b.px : i.b.x, y = i.s.fly ? i.b.py : i.b.y; for (const w of foes) if (d2(w.x, w.y, x, y) < r) m += w.hp + w.sh; if (m > i.d * 2.5) guns += i.d; work += Math.min(m, i.d * 10); all += i.d; } if (guns > all * (L >= 2 ? 0.55 : 0.3) && work > 120) { out.push({ k: 'pow', p: 'rooster' }); return; } }
    }
    if (L >= 2) for (const i of mine) {                          // sell a good bird just before it is eaten
      const b = i.b; if (b.inv < 700 || b.hp / b.mx > 0.3) continue; let bite = 0; for (const w of st.Wm) { if (w.dead) continue; if (w.b === b.id && w.m === CHEW) bite += ((WORMS[w.t].bite * w.bi) / WORMS[w.t].bcd) * (1 - i.s.armor); else if (w.m === FREE && dist(w.x, w.y, b.x, b.y) < 80) bite += 220; }
      if ((b.hp + b.sh) / (bite + 0.1) < (L === 3 ? 1.6 : 1) && this.rnd() < (L === 3 ? 0.6 : 0.25)) { out.push({ k: 'sell', b: b.id }); return; }
    }
  }
  chewers(st, b) { let n = 0; for (const w of st.Wm) if (w.b === b.id && !w.dead && w.m === CHEW) n++; return n; }
  // thickest bunch of worms, led a little so that bombs land on them
  cluster(foes, r, v) {
    let best = null, bv = 0; const q = r * r, step = Math.max(1, (foes.length / 22) | 0);
    for (let a = 0; a < foes.length; a += step) { const w = foes[a]; let m = 0, x = 0, y = 0, n = 0; for (const o of foes) if (d2(o.x, o.y, w.x, w.y) < q) { m += Math.min(260, o.hp + o.sh) + 12; x += o.x + o.dx * 14; y += o.y + o.dy * 14; n++; } m *= w.m === NEST ? 1.5 : w.m === CHEW ? 1.25 : w.m === FREE ? 1.4 : 1 + 0.35 * (w.s / v.k.lanes[w.l].len); if (m > bv) { bv = m; best = { x: x / n, y: y / n, n }; } }
    return best;
  }

  // ================================================================ worms
  facts(sim, st, p) { const pr = sim.prog, m = p.mut; return { pr, hp: (1 + 0.2 * m.skin) * (0.85 + 0.75 * pr + R.tough * pr * pr) * st.gang, bi: 1 + 0.16 * m.teeth, pay: R.bitePay * (1 + R.hunger * pr) * (1 + 0.08 * m.teeth) * st.wp * p.hc * sim.belly(p), v: this.v.k.g.spd * (1 + 0.08 * m.slime), F: st.F * (1 + st.full / R.landFull), storms: this.v.storms(st), mama: ((13 + 24 * pr) * (st.nest.lvl >= 2 ? 3 : 1)) / 0.65 }; }
  // what a group would earn on a lane (D = its defence) when it starts at distance s0: a rough battle, bird by bird
  foresee(x, D, s0, c, st) {
    let cost = 0, n = 0; for (const t in c) { cost += WORMS[t].cost * c[t]; n += c[t]; } const r = { cost, cash: 0, worth: 0, land: 0, nest: 0 }; if (!n) return r; const kinds = Object.keys(c), many = kinds.some((t) => c[t] >= 8) ? 1.2 : 1;
    const tough = (kinds.length >= 6 ? 1.25 : 1) * (c.silkworm && n >= 9 ? 1.2 : 1) * (c.doc ? 1 + Math.min(0.5, 0.16 * c.doc) * (c.giga ? 0.6 : 1) : 1), rage = n >= 35 ? 1.25 : 1, quiet = c.earworm ? (c.earworm >= 3 ? 0.76 : 0.84) : 1, body = { a: 1, H: 0, N: 0, B: 0, stay: 0, spd: 0, big: 0, sneak: 0, nest: 0 }, hook = { a: 1, H: 0, N: 0, B: 0, stay: WORMS.hookworm.stay, spd: WORMS.hookworm.spd, big: 0, sneak: 0, nest: 0 };
    for (const t in c) {
      const q = WORMS[t], k = c[t], late = 1 + (q.late || 0) * x.pr, h = (q.hp + (q.split ? 42 : 0)) * late * x.hp * tough * k, g = q.ranged ? hook : body; if (q.boom) continue; g.H += h; g.N += k * (q.split ? 1.6 : 1); g.nest += (q.nest / q.bcd) * k * x.bi; if (q.ranged) { g.B += (q.bite / q.bcd) * k * x.bi * this.g.hooks; continue; }
      const b = ((q.bite + (q.split ? 2 : 0)) / q.bcd) * late * k * x.bi * rage * (q.stay < 2 ? 0.35 : 1); g.B += b * this.g.bites; g.stay += Math.max(2, q.stay) * this.g.stay * b * this.g.bites; g.spd += q.spd * h; if (q.big) g.big += h; if (q.sneak) g.sneak += h;
    }
    const all = body.H + hook.H, rain = x.storms && all > 240 + 700 * x.pr ? Math.min(0.6, (x.storms * Math.min(9, n) * 11500 * (26 + 95 * x.pr) * this.g.storm) / (all * POWERS.birds.flyby.r * POWERS.birds.flyby.r)) : 0; body.a = hook.a = 1 - rain;
    if (body.H) { body.spd = (body.spd / body.H) * many; body.stay /= body.B || 1; this.march(x, D, D.meet, s0, body, quiet, st, r); } if (hook.H) this.march(x, D, D.far, s0, hook, quiet, st, r);
    if (c.boomworm) {                                            // how many arrive, and who stands close together there
      const q = WORMS.boomworm, k = c.boomworm, e = D.meet.find((m) => m.z * SEG >= s0), three = k >= 3; if (!e) { r.nest += q.nest * k * 0.6; return this.sober(r, c, cost); } const veil = 1 + Math.min(1.5, body.N / 10), hurt = ((D.s1[e.j] - D.s1[Math.min(e.j, (s0 / SEG) | 0)]) / (q.spd * x.v)) * quiet, live = this.g.boom * k * clamp(1 - (hurt * this.g.fire) / (k * q.hp * x.hp * tough * veil), 0, 1), dmg = q.boom * x.bi * (0.8 + 0.9 * x.pr) * (three ? 1.2 : 1) * live, rr = q.boomR * (three ? 1.4 : 1) + 10;
      for (const i of this.v.birds) if (d2(i.b.x, i.b.y, e.i.b.x, e.i.b.y) < rr * rr) { const d = Math.min(i.b.hp + i.b.sh, dmg * (1 - i.s.armor)); r.cash += d * x.pay; if (d >= i.b.hp * 0.97) { r.worth += i.b.inv; r.land += landOf(i.b) / x.F; } }
    }
    return this.sober(r, c, cost);
  }
  // experience: some worms do better or worse than the rough battle above says
  sober(r, c, cost) { let k = 0; for (const t in c) k += WORMS[t].cost * c[t] * (this.g.trust[t] ?? 1); k /= cost; r.cash *= k; r.worth *= k; r.land *= k; return r; }
  march(x, D, list, s0, g, quiet, st, r) {
    let a = g.a, j = Math.min(D.n, (s0 / SEG) | 0); const v = g.spd * x.v, big = g.big / g.H, hid = (g.sneak / g.H) * (1 - Math.min(1, D.seen * 2.5)), cap = this.g.crowd, fire = (one, many, boss) => { const n = clamp((g.N * a - 1) / cap, 0, 1); return ((one + (many * this.g.dense - one) * n) * (1 - big) + boss * this.g.bossy * big) * quiet * this.g.fire; };
    for (const e of list) {
      if (e.z < j) continue; const i = e.i, k = Math.max(j, e.j); a -= (fire(D.s1[k] - D.s1[j], D.sN[k] - D.sN[j], D.sB[k] - D.sB[j]) * (1 - hid)) / (v * g.H); if (a <= 0.02) return; j = k;
      const hp = i.b.hp + i.b.sh + i.s.regen * 5, B = g.B * a * Math.min(1, 10 / (g.N * a * (big > 0.5 ? 4 : 1) + 0.01)) * (1 - i.s.armor); if (!(B > 0)) continue; const heat = fire(e.one, e.many, e.boss) + (i.s.thorns || 0) * Math.min(8, g.N * a) * 1.2, life = (a * g.H) / (heat + 0.01), t = Math.min(g.stay, hp / B, life), d = Math.min(hp, B * t);
      r.cash += d * x.pay; if (d >= hp * 0.97) { r.worth += i.b.inv; r.land += landOf(i.b) / x.F; } a -= (heat * t) / g.H; if (t >= life || a <= 0.02) return;
    }
    const n = D.n - 1, q = Math.min(n, j); a -= fire(D.s1[n] - D.s1[q], D.sN[n] - D.sN[q], D.sB[n] - D.sB[q]) / (v * g.H); if (a <= 0) return; const heat = fire(D.one[n - 3], D.many[n - 3], D.boss[n - 3]) + x.mama, d = Math.min(st.nest.hp, g.nest * a * (0.85 + 0.5 * x.pr) * Math.min(40, (a * g.H) / heat) * 0.6); r.nest += d; r.cash += d * R.nestPay * st.wp;
  }
  score(r, sim, st) {                                            // everything in dollars: money back, birds destroyed, land, nest
    const pr = sim.prog, g = this.g, use = clamp(sim.left / 70, 0.1, 1), sick = 1 - st.nest.hp / st.nest.mx, land = r.land * (22 + 60 * pr) * (0.7 + st.land / 70) * g.land * (st.land + r.land >= 100 ? 4 : 1), nest = (r.nest / st.nest.mx) * 100 * (18 + 60 * pr) * (0.6 + sick * 1.6) * g.nest * (r.nest >= st.nest.hp * 0.95 ? 3 : 1);
    return r.cash * use + r.worth * g.worth * (0.5 + 0.5 * use) + land + nest - r.cost * (0.25 + 0.75 * use) * (1 + g.feed * 0.25);
  }
  recipes(M) {                                                   // groups worth considering for this much money
    const c = (t) => WORMS[t].cost, n = (t, m, hi) => clamp(Math.floor(m / c(t)), 0, hi), out = [], put = (o) => { const q = {}; let s = 0; for (const t in o) { const k = Math.min(o[t], QUEUE_MAX - s); if (k > 0 && this.allowed(t) && !(this.lean && t === 'wiggler')) { q[t] = k; s += k; } } if (s) out.push(q); };
    put({ wiggler: n('wiggler', M, 60) }); put({ inchworm: n('inchworm', M, 40) }); put({ gummy: n('gummy', M, 45) }); put({ hookworm: n('hookworm', M, 12) }); put({ nightcrawler: n('nightcrawler', M, 14) }); put({ tapeworm: n('tapeworm', M, 12) });
    const b = clamp(Math.floor((M * 0.4) / c('boomworm')), M >= 2 * c('boomworm') ? 1 : 0, 4); if (b) put({ wiggler: n('wiggler', M - b * c('boomworm'), 34), boomworm: b }); const ed = c('earworm') + c('doc'), sed = ed + c('silkworm');
    put({ gummy: n('gummy', M * 0.45, 24), inchworm: n('inchworm', M * 0.12, 8), wiggler: n('wiggler', M * 0.43, 40) });
    if (M >= 300) { put({ nightcrawler: n('nightcrawler', M * 0.5, 9), wiggler: n('wiggler', M * 0.5, 45) }); put({ earworm: 1, doc: 1, gummy: n('gummy', (M - ed) * 0.5, 14), wiggler: n('wiggler', (M - ed) * 0.5, 14) }); put({ hookworm: n('hookworm', M * 0.6, 6), doc: 1, wiggler: n('wiggler', M * 0.4 - c('doc'), 10) }); }
    if (M >= sed + 200) { const k = M > 1900 ? 2 : 1, r = M - sed * k; put({ silkworm: k, doc: k, earworm: k, hookworm: n('hookworm', r * 0.28, 7), gummy: n('gummy', r * 0.32, 16), wiggler: n('wiggler', r * 0.4, 34) }); }
    if (M >= c('giga')) { const r = M - c('giga'), t = c('tapeworm'), d = 2 * c('doc'), e = (r >= t ? t : 0) + (r >= t + d ? d : 0); put({ giga: 1, tapeworm: r >= t ? 1 : 0, doc: r >= t + d ? 2 : 0, wiggler: n('wiggler', r - e, 30) }); }
    if (M >= sed + 3 * c('boomworm') + 150) put({ silkworm: 1, doc: 1, earworm: 1, boomworm: 3, wiggler: n('wiggler', M - sed - 3 * c('boomworm'), 35) }); if (M >= 2.4 * c('giga')) { const g = n('giga', M * 0.55, 5), r = M - g * c('giga') - 2 * c('tapeworm') - 2 * c('doc'); put({ giga: g, tapeworm: 2, doc: 2, gummy: n('gummy', r * 0.5, 16), wiggler: n('wiggler', r * 0.5, 30) }); }
    return out;
  }
  // best group and lane for M dollars, perhaps out of a surprise tunnel behind the strongest birds
  plan(sim, st, p, v, M, dig, only = -1) { this.lean = sim.prog > 0.12 && this.rnd() < [0, 0.15, 0.45, 0.7][this.level];        // clever worms save the small change for bigger friends
   
    const x = this.facts(sim, st, p), D = v.defence(), k = v.k, cash = (r, like) => (this.score(r, sim, st) + r.cost) * like - r.cost; let best = null;
    for (const c of this.recipes(M)) {
      let like = 1, heads = 0; for (const t in c) { heads += c[t]; if (t === this.fav) like *= 1.18; like *= 1 - Math.min(0.25, (this.tired[t] || 0) * 0.06) / Object.keys(c).length; } like *= 1 + this.g.mob * Math.min(0.5, heads / 80);                            // crowds are more fun
      for (let l = 0; l < k.nl; l++) { if (only >= 0 && l !== only) continue; const r = this.foresee(x, D[l], 0, c, st), u = cash(r, like * this.slip() * (1 + Math.min(0.15, v.wave[l] / 6000))); if (!best || u > best.u) best = { c, l, u, r, tun: null }; }
    }
    if (dig && best) for (let l = 0; l < k.nl; l++) for (let f = 0.14; f < 0.6; f += 0.075) { const L = k.lanes[l], r = this.foresee(x, D[l], f * L.len, best.c, st), u = cash(r, this.slip()), j = Math.round((f * L.len) / SEG); if (u > best.u + Math.abs(best.u) * 0.08 + 15) best = { c: best.c, l, u, r, tun: { x: L.X[j], y: L.Y[j] } }; }
    return best;
  }

  // what to send: a real push when there is enough money for one, and small groups that pay for themselves in between
  brew(sim, st, p, v, out) {
    if (this.push) { this.launch(sim, st, p, out); return; } const left = sim.left, L = this.level, pr = sim.prog, cash = p.cash - (left > 20 ? this.g.keep : 0), last = (st.tick - (this.mem.last ?? -2000)) / TPS, end = left < 24; if (st.ot || cash < 25) return;
    if (L === 0) { if (this.rnd() < 0.4 || cash < 60 + this.flow(st, p) * 20 * this.rnd()) return; const C = this.recipes(Math.min(cash, 1300) * (0.25 + 0.4 * this.rnd())), c = C[(this.rnd() * C.length) | 0]; if (c) this.order({ c, l: (this.rnd() * v.k.nl) | 0, tun: null }, out, st); return; }
    const inc = this.flow(st, p); if (st.tick > 400 && !end && this.mutate(sim, p, cash, inc, out)) return; const save = this.giant(sim, st, p, v, cash, inc, out); if (out.length) return;
    // a crowd every few seconds; a smaller one while saving for the sandworm
    const goal = clamp(inc * 9 * this.g.mass * (0.55 + 0.45 * this.bold) * [1, 1, 1.4, 2.2][L], 130 * p.sh, 6000);
    // teamwork: when somebody on this side starts a wave, join in on the same lane
    const call = v.nw > 1 && v.call && v.call.by !== this.i && st.tick - v.call.t < 60 && (this.mem.join || 0) < v.call.t ? v.call : null; if (!end && (save ? last < 10 || cash < goal * 0.5 : cash < goal * (call ? 0.35 : 1) && last < 26)) return;
    const q = this.plan(sim, st, p, v, Math.min(save ? cash * 0.4 : cash, 6000), !end && !save && !call && this.ready(p, st, 'tunnel'), call ? call.l : -1); if (q) { this.mem.last = st.tick; if (call) this.mem.join = st.tick; else if (!save) v.call = { t: st.tick, l: q.l, by: this.i }; this.order(q, out, st); }
  }
  // turn a plan into commands: small groups crawl straight away, big ones are loaded and released together
  order(q, out, st) {
    const list = []; for (const t in this.tired) this.tired[t] *= 0.75; for (const t in q.c) { this.tired[t] = (this.tired[t] || 0) + 1; for (let i = 0; i < q.c[t]; i++) list.push(t); }
    if (!q.tun && list.length <= 30 && !barrageFlags(list).length) { for (const t in q.c) for (let n = q.c[t]; n > 0; n -= 10) out.push({ k: 'send', t, l: q.l, n: Math.min(10, n) }); return; } this.push = { c: { ...q.c }, l: q.l, tun: q.tun, dug: 0 }; this.next = st.tick + 2;
  }
  launch(sim, st, p, out) {
    const q = this.push, t = st.tick; this.next = t + 3; let n = 0; for (const w in q.c) while (q.c[w] > 0 && n < 6) { const k = Math.min(10, q.c[w]); q.c[w] -= k; out.push({ k: 'load', t: w, n: k }); n++; } if (n) return; if (!p.q.length || st.ot) { this.push = null; return; }
    if (q.tun && !q.dug && this.ready(p, st, 'tunnel') && sim.left > 4) { q.dug = 1; out.push({ k: 'pow', p: 'tunnel', x: Math.round(q.tun.x), y: Math.round(q.tun.y) }); this.next = t + 39; return; } out.push({ k: 'release', l: q.l }); this.push = null; this.next = t + 20;
  }
  // the sandworm finale: buy it when it pays, and start saving in time. Returns true while saving
  giant(sim, st, p, v, cash, inc, out) {
    const Q = WORMS.sandworm, left = sim.left; if (!this.allowed('sandworm') || st.Wm.some((w) => w.o === this.i && w.t === 'sandworm') || p.out.length) return false; const T = (Q.cost - cash) / inc; if (T > 0) return this.dream < this.g.dream && left - T > 20 && T < [0, 80, 100, 120][this.level] && sim.prog > R.wake - 0.2 && st.tick > (this.mem.sand || 0);
    if (sim.prog >= R.wake) { this.mem.sand = st.tick + 1300; out.push({ k: 'send', t: 'sandworm', l: (this.rnd() * v.k.nl) | 0, n: 1 }); } return false;
  }
  mutate(sim, p, cash, inc, out) {
    const spend = cash + inc * sim.left; let best = null, bv = 1.5; for (const t in MUTATIONS) { const k = p.mut[t]; if (k >= 5) continue; const c = MUTATIONS[t].c[k] * p.sh; if (c > cash) continue; const g = t === 'skin' ? 0.2 / (1 + 0.2 * k) : t === 'teeth' ? 0.16 / (1 + 0.16 * k) + 0.05 : 0.09 / (1 + 0.08 * k), u = (g * (spend - c) * 0.42 * this.g.mut * this.like(t).v * this.slip()) / c; if (u > bv) { bv = u; best = t; } }
    if (best) out.push({ k: 'mut', t: best }); return !!best;
  }

  // powers and the sandworm's steering wheel
  tactics(sim, st, p, v, out) {
    const pr = sim.prog, mine = []; for (const w of st.Wm) if (w.o === this.i && !w.dead && w.m !== RIDE) mine.push(w); if (!mine.length) return; for (const w of mine) if (w.m === FREE) this.steer(sim, st, p, v, w, out); if (this.level === 0 || this.rnd() > this.sk.power) return;
    const dash = this.level >= 2 && st.nest.hp < st.nest.mx * 0.3 && st.land < 85 && mine.length >= 6 ? 1 : 0; if (dash !== p.rush) out.push({ k: 'rush', v: dash });
    let chew = 0, hurt = 0, hp = 0, cx = 0, cy = 0, val = 0; for (const w of mine) { const big = WORMS[w.t].big ? 6 : 1; if (w.m === CHEW || w.m === CHASE || w.m === FREE) { chew += big; cx += w.x * big; cy += w.y * big; } hp += w.hp; val += WORMS[w.t].cost; if (w.hp < w.mx * 0.7) hurt += big; }
    if (this.ready(p, st, 'sic')) { let best = null, bv = 220; for (const i of v.birds) { const b = i.b; let n = 0, d = 0; for (const w of mine) if (WORMS[w.t].bite && w.m !== FREE && d2(w.x, w.y, b.x, b.y) < 52000) { n++; d += ((WORMS[w.t].bite * w.bi) / WORMS[w.t].bcd) * (1 - i.s.armor); } if (n < 3) continue; const k = Math.min(1, (d * Math.min(1, 10 / n) * 6) / (b.hp + b.sh)), u = (b.inv + 26 * landOf(b)) * k * k * (i.s.taunt ? 0.4 : 1); if (u > bv) { bv = u; best = b; } } if (best) { out.push({ k: 'pow', p: 'sic', b: best.id }); return; } }
    if (this.ready(p, st, 'rage') && chew >= 5 && chew >= mine.length * 0.4) { out.push({ k: 'pow', p: 'rage' }); return; }
    if (this.ready(p, st, 'burrow') && val > 250 + 500 * pr) { const D = v.defence(); let fire = 0; for (const w of mine) { if (w.m === FREE) fire += Math.min(w.hp, this.heat(v, w, 40) * 3); else { const q = D[w.l], j = Math.min(q.n - 1, (w.s / SEG) | 0); fire += Math.min(w.hp, (q.many[j] / Math.max(3, mine.length * 0.5)) * 3); } } if (fire > hp * 0.4) { out.push({ k: 'pow', p: 'burrow' }); return; } }
    if (this.ready(p, st, 'mud') && chew >= 4 && hurt >= 3) out.push({ k: 'pow', p: 'mud', x: Math.round(clamp(cx / chew, 0, W)), y: Math.round(clamp(cy / chew, 0, H)) });
  }
  heat(v, w, m) { let f = 0; for (const i of v.birds) if (d2(i.b.x, i.b.y, w.x, w.y) < (i.r + m) * (i.r + m)) f += i.pw.boss; return f; }
  steer(sim, st, p, v, w, out) {
    const x = this.facts(sim, st, p), Q = WORMS.sandworm, sp = Q.spd * x.v, eat = (Q.bite / Q.bcd) * w.bi * (0.8 + x.pr), n = v.k.nest, life = (w.hp + w.sh) / (this.heat(v, w, 60) * 0.9 + v.total * 0.1 + 20); let best = n, bv = 0;
    for (const i of v.birds) { let val = 0, t = 0, c = 0; for (const o of v.birds) if (c < 4 && d2(o.b.x, o.b.y, i.b.x, i.b.y) < 3600) { c++; const e = (o.b.hp + o.b.sh) / (eat * (1 - o.s.armor)), k = Math.min(1, life / (e + 0.3)); t = Math.max(t, e); val += o.b.hp * x.pay + k * (o.b.inv * 0.35 + (landOf(o.b) / st.F) * 60); } const far = Math.max(0, dist(w.x, w.y, i.b.x, i.b.y) - 55) / sp, u = val / (far + t + 1); if (far < life * 0.9 && u > bv) { bv = u; best = i.b; } }
    const rate = (Q.nest / Q.bcd) * w.bi * (0.85 + 0.5 * x.pr), far = Math.max(0, dist(w.x, w.y, n.x, n.y) - 75) / sp, need = st.nest.hp / rate; if ((need + far < life ? 9000 : 2200 * Math.min(1, (Math.max(0, life - far) * rate) / st.nest.mx)) / (far + need + 2) > bv) best = n;
    if (!w.tx || dist(best.x, best.y, w.tx, w.ty) > 24 || w.au - st.tick < 30) { const e = 80 * this.sk.slip; out.push({ k: 'steer', w: w.id, x: clamp(best.x + (this.rnd() - 0.5) * e, 12, W - 12), y: clamp(best.y + (this.rnd() - 0.5) * e, 12, H - 12) }); }
  }
}
