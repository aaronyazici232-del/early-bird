// Balance lab: computer players against computer players, as many matches as you like, no browser.
//
//   node tools/lab.mjs                                  the full report (maps x lengths x teams x levels)
//   node tools/lab.mjs --n 20 --lens 8 --teams 1v1      a smaller question, more games per cell
//   node tools/lab.mjs --levels 3 --vs 2                level 3 on one side against level 2 on the other
//   node tools/lab.mjs --ban owl,giga                   nobody may buy these (is it a must-have?)
//   node tools/lab.mjs --favb hen --favw hookworm       everybody loves these
//   --root dir   use dir/js/{sim,data,ai}.js instead of this project    --jobs 2   worker threads
//   --patch "G.RULES.bounty = 0.6; G.WORMS.giga.cost = 800"    try other numbers without touching data.js
//   --seed 1     first seed    --json file   also write the raw results    --brief   only the top lines
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export async function load(root, patch) {
  const at = (f) => import(pathToFileURL(path.join(root || path.join(here, '..'), 'js', f)).href);
  const [S, D, A, M] = await Promise.all([at('sim.js'), at('data.js'), at('ai.js'), at('maps.js')]), G = { ...S, ...D, ...A, MAPS: M.MAPS }; G.REACTIONS_BY = Object.fromEntries(Object.values(G.REACTIONS).map((r) => [r.id, r]));
  if (patch) new Function('G', patch)(G); return G;
}

// ------------------------------------------------------------------ a simulation that keeps books
export function labSim(G) {
  const stage = (b) => (b.mega ? 'mega' : b.t2 ? 'hybrid' : 't' + b.tier);
  return class LabSim extends G.Sim {
    constructor(cfg, json) { super(cfg, json); this.bb = {}; this.ww = {}; this.combo = {}; this.src = new WeakMap(); this.from = null; this.who = null; }
    bk(b) { const k = b.t2 ? 'hybrid' : b.t; return (this.bb[k] ||= { built: 0, spent: 0, time: 0, dmg: 0, soak: 0, heal: 0, cash: 0, eaten: 0, lost: 0, st: {} }); }
    wk(t) { return (this.ww[t] ||= { n: 0, spent: 0, bite: 0, nest: 0, cash: 0, ate: 0, worth: 0 }); }
    give(b, d) { if (b) { const k = this.bk(b), s = (k.st[stage(b)] ||= { time: 0, dmg: 0 }); k.dmg += d; s.dmg += d; } else this.combo.storm = (this.combo.storm || 0) + d; }
    fire(b, s, q, ox, oy) { const f = this.from; this.from = b; const r = super.fire(b, s, q, ox, oy); this.from = f; return r; }
    strike(w, q, o, tier, bird) { const f = this.from; this.from = bird || null; super.strike(w, q, o, tier, bird); this.from = f; }
    element(w, el, sec, tier, o, dot) { if ((el === 'fire' || el === 'poop') && this.from) { let s = this.src.get(w); if (!s) this.src.set(w, (s = {})); s[el] = this.from; } super.element(w, el, sec, tier, o, dot); }
    hurt(w, dmg, o, ap, k, bird, crit) {
      const a = w.hp + w.sh, r = super.hurt(w, dmg, o, ap, k, bird, crit), d = Math.max(0, a - Math.max(0, w.hp) - Math.max(0, w.sh)); if (!(d > 0)) return r;
      if (k === 'duo') this.combo.duo = (this.combo.duo || 0) + d; else if (G.REACTIONS_BY[k]) this.combo[k] = (this.combo[k] || 0) + d;
      else if (bird) this.give(bird, d); else if (o === -2 && (k === 'fire' || k === 'poop') && this.src.get(w)?.[k]) this.give(this.src.get(w)[k], d); else if (o === -2) this.combo.mama = (this.combo.mama || 0) + d; else this.give(this.from, d);
      return r;
    }
    pay(pi, amt) { super.pay(pi, amt); if (this.who && amt > 0 && this.st.P[pi]?.side === 'worms') this.wk(this.who).cash += amt; }
    worm(w) { this.who = w.t; super.worm(w); this.who = null; }
    bite(b, dmg, w, nt) { const keep = this.who; this.who = w.t || 'hookworm'; const inv = b.inv, d = super.bite(b, dmg, w, nt), k = this.wk(this.who); k.bite += d; this.bk(b).soak += d; if (b.gone && b.hp <= 0.01) { k.ate++; k.worth += inv; const q = this.bk(b); q.eaten++; q.lost += inv; } this.who = keep; return d; }
    nestBite(d, w) { const n = this.st.nest.hp; super.nestBite(d, w); this.wk(w.t).nest += n - this.st.nest.hp; }
    pop(w, o, bird) { if (bird && !w.dead && w.hp > 0 && o >= 0) this.give(bird, w.hp); super.pop(w, o, bird); }
    births() { this.birth = true; super.births(); this.birth = false; }
    spawn(...a) { const w = super.spawn(...a), q = G.WORMS[a[1]]; if (this.birth) { const k = this.wk(a[1]); k.n++; k.spent += q.cost; } return w; }
    books() {                                          // every 20 ticks: who owns how much for how long
      for (const b of this.st.B) { const k = this.bk(b), s = (k.st[stage(b)] ||= { time: 0, dmg: 0 }); k.time += b.inv / 60; s.time += b.inv / 60; if (this.stats.get(b.id).income) k.cash += (this.stats.get(b.id).income / 5) * this.st.pace; }
    }
  };
}

export function play(G, LabSim, job) {
  const { map, len, seed, players } = job, sim = new LabSim({ map, len, seed, players }), st = sim.st;
  const bots = players.map((p, i) => { const b = new G.Bot(i, p.level, seed * 31 + i * 77); if (job.ban) b.ban = new Set(job.ban); if (p.fav) b.fav = p.fav; if (p.genes) b.g = { ...p.genes }; return b; });
  const out = { map, len, seed, team: job.team, level: job.level, first: {}, curve: [], half: null, used: {}, favs: bots.map((b) => b.fav || '') }, T = G.TPS; let q = [], think = 0, n = 0, mark = 0, heads = 0, since = 0, most = 0;
  const note = (k) => { if (out.first[k] === undefined) out.first[k] = st.tick / T; out.used[k] = (out.used[k] || 0) + 1; };
  const t0 = performance.now();
  while (!st.over && n++ < 60000) {
    const ev = sim.step(q); q = [];
    for (const e of ev) {
      if (e.e === 'up') { if (e.tier >= 3 && !e.dino) note('t3'); if (e.tier === 4) note('t4'); if (e.dino) note('dino'); } else if (e.e === 'mega') note('mega'); else if (e.e === 'fuse') note('hybrid'); else if (e.e === 'spawn') { note('worm'); if (e.type === 'giga' || e.type === 'sandworm') { note(e.type); if (e.type === 'sandworm') out.lastSand = st.tick / T; } }
      else if (e.e === 'place') note('bird'); else if (e.e === 'bite') note('bite'); else if (e.e === 'eaten') note('eaten'); else if (e.e === 'pop') note('pop'); else if (e.e === 'power') note('p:' + e.k); else if (e.e === 'barrage') { note('barrage'); for (const f of e.f || []) note('b:' + f); } else if (e.e === 'loan') note('loan'); else if (e.e === 'nestUp') note('nestUp'); else if (e.e === 'sell') note('sell'); else if (e.e === 'mutate') note('mutate'); else if (e.e === 'emote') note('emote'); else if (e.e === 'gift') note('gift');
    }
    if (st.tick % 20 === 0) sim.books();
    heads += st.Wm.length; since++; if (st.Wm.length > most) most = st.Wm.length;
    while (mark <= 8 && st.tick >= (st.len * mark) / 8) { const S = (s, f) => st.P.reduce((a, p) => a + (p.side === s ? f(p) : 0), 0); out.curve.push([S('birds', (p) => p.st.earned), S('worms', (p) => p.st.earned), S('birds', (p) => p.cash), S('worms', (p) => p.cash), st.B.reduce((a, b) => a + b.inv, 0), st.land, st.nest.hp / st.nest.mx, since ? heads / since : 0, st.B.length]); heads = since = 0; if (mark === 4) out.half = Math.max(st.land / 100, 1 - st.nest.hp / st.nest.mx); mark++; }
    const a = performance.now(); for (let i = 0; i < bots.length; i++) { const c = bots[i].think(sim); if (c) for (const x of c) q.push([i, x]); } think += performance.now() - a;
  }
  const ms = performance.now() - t0; Object.assign(out, { win: st.over, why: st.why, time: st.tick / T, frac: st.tick / st.len, land: st.land, nest: st.nest.hp / st.nest.mx, ms, think: think / n, step: (ms - think) / n, ticks: n, spent: [0, 1].map((k) => st.P.reduce((a, p) => a + ((p.side === 'worms') === !!k ? p.st.spent : 0), 0)), bb: sim.bb, ww: sim.ww, combo: sim.combo, most, megaEnd: st.B.some((b) => b.mega) || (out.lastSand || 0) > st.tick / T - 60, dinos: st.B.filter((b) => b.tier === 5 && !b.t2).length });
  for (const b of Object.values(sim.bb)) b.heal = 0; return out;
}

// ------------------------------------------------------------------ small text tables
const pct = (a, n) => (n ? ((100 * a) / n).toFixed(0) + '%' : '-'), med = (a) => { if (!a.length) return NaN; a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; }, avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const clock = (s) => (s === s && s !== undefined ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '-');
const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);
function group(rs, f) { const m = new Map(); for (const r of rs) { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; }

export function report(G, rs, brief) {
  const L = [], P = (...a) => L.push(a.join('')), bw = (r) => r.filter((x) => x.win === 'birds').length; const n = rs.length;
  P(`${n} matches. Birds win ${pct(bw(rs), n)} (+-${((98 * Math.sqrt(0.25 / n))).toFixed(0)}), ${(avg(rs.map((r) => r.ms)) / 1000).toFixed(2)} s each, step ${(1000 * avg(rs.map((r) => r.step))).toFixed(0)} us, think ${(1000 * avg(rs.map((r) => r.think))).toFixed(0)} us per tick for all bots`);
  const line = (name, f) => { const g = group(rs, f); P(pad(name, 8), [...g].map(([k, r]) => `${k} ${pct(bw(r), r.length)} (${r.length})`).join('   ')); };
  line('map', (r) => r.map); line('length', (r) => r.len + ' min'); line('team', (r) => r.team); line('level', (r) => r.level);
  P(pad('ends', 8), [...group(rs, (r) => r.win + ' ' + r.why)].sort((a, b) => b[1].length - a[1].length).map(([k, r]) => `${k} ${pct(r.length, n)}`).join('   '));
  const late = rs.filter((r) => r.frac >= 0.6).length; P(pad('clock', 8), `${pct(late, n)} reach 60% of the clock, median end at ${(100 * med(rs.map((r) => r.frac))).toFixed(0)}%, worms win at ${(100 * med(rs.filter((r) => r.win === 'worms').map((r) => r.frac))).toFixed(0)}%`);
  const h = rs.filter((r) => r.half !== null).sort((a, b) => a.half - b.half), c = Math.floor(h.length / 3); if (c > 2) P(pad('half', 8), `at half time: birds win ${pct(bw(h.slice(0, c)), c)} of the third that looks best for them, ${pct(bw(h.slice(c, 2 * c)), c)} of the middle, ${pct(bw(h.slice(2 * c)), h.length - 2 * c)} of the third that looks best for worms`);
  const F = (k) => { const a = rs.map((r) => r.first[k]).filter((x) => x !== undefined); return `${k} ${clock(med(a))} (${pct(a.length, n)})`; }; P(pad('first', 8), ['bird', 'worm', 'bite', 'pop', 'eaten', 't3', 't4', 'dino', 'hybrid', 'mega', 'giga', 'sandworm', 'loan'].map(F).join('  '));
  P(pad('finale', 8), `mega or sandworm in the last minute: ${pct(rs.filter((r) => r.megaEnd).length, n)}`);
  if (brief) return L.join('\n');
  P(''); P('money    share of clock   birds earned / worms earned / birds cash / worms cash / nestside value / land / nest / worms / birds on the board');
  for (let k = 0; k <= 8; k++) { const a = rs.map((r) => r.curve[k]).filter(Boolean); if (a.length) P('  ', lpad(Math.round(k * 12.5) + '%', 5), lpad('(' + pct(a.length, n) + ')', 7), [0, 1, 2, 3, 4, 5].map((i) => lpad(avg(a.map((x) => x[i])).toFixed(0), 8)).join(''), lpad(avg(a.map((x) => x[6])).toFixed(2), 7), lpad(avg(a.map((x) => x[7])).toFixed(0), 5), lpad(avg(a.map((x) => x[8])).toFixed(0), 5)); }
  const sum = (key) => { const o = {}; for (const r of rs) for (const k in r[key]) { const q = (o[k] ||= {}); for (const f in r[key][k]) if (typeof r[key][k][f] === 'number') q[f] = (q[f] || 0) + r[key][k][f]; } return o; };
  const B = sum('bb'), tt = Object.values(B).reduce((a, b) => a + b.time, 0), hitters = G.BIRD_IDS.filter((k) => B[k] && !['goose', 'dove', 'magpie'].includes(k)), md = med(hitters.map((k) => B[k].dmg / B[k].time));
  P(''); P('birds      share of money  damage per $ and minute  (x median)   soaked per $min   income per $min   eaten   by tier: damage per $ and minute');
  const ST = {}; for (const r of rs) for (const k in r.bb) for (const s in r.bb[k].st) { const q = ((ST[k] ||= {})[s] ||= { time: 0, dmg: 0 }); q.time += r.bb[k].st[s].time; q.dmg += r.bb[k].st[s].dmg; }
  for (const k of [...G.BIRD_IDS, 'hybrid']) { const b = B[k]; if (!b) continue; const v = b.dmg / b.time; P('  ', pad(k, 12), lpad(pct(b.time, tt), 5), lpad(v.toFixed(2), 14), lpad((v / md).toFixed(2), 12), lpad((b.soak / b.time).toFixed(2), 16), lpad((b.cash / b.time).toFixed(2), 16), lpad(b.eaten, 12), '    ', ['t0', 't1', 't2', 't3', 't4', 't5', 'hybrid', 'mega'].filter((s) => ST[k][s] && ST[k][s].time > 20).map((s) => s + ' ' + (ST[k][s].dmg / ST[k][s].time).toFixed(1)).join('  ')); }
  const W = sum('ww'), wt = Object.values(W).reduce((a, b) => a + (b.spent || 0), 0), ids = G.WORM_IDS.filter((k) => W[k]?.spent), mw = med(ids.filter((k) => !G.WORMS[k].support).map((k) => W[k].cash / W[k].spent)); if (W.gummini && W.gummy) for (const f of ['bite', 'nest', 'cash', 'ate', 'worth']) W.gummy[f] = (W.gummy[f] || 0) + (W.gummini[f] || 0);
  P(''); P('worms      share of money   sent   money back per $  (x median)   bitten HP per $   nest HP per $   value eaten per $');
  for (const k of ids) { const w = W[k], f = (v) => ((v || 0) / w.spent); P('  ', pad(k, 12), lpad(pct(w.spent, wt), 5), lpad((w.n / n).toFixed(1), 9), lpad(f(w.cash).toFixed(2), 14), lpad((f(w.cash) / mw).toFixed(2), 14), lpad(f(w.bite).toFixed(2), 16), lpad(f(w.nest).toFixed(2), 16), lpad(f(w.worth).toFixed(2), 16)); }
  const C = {}; for (const r of rs) for (const k in r.combo) C[k] = (C[k] || 0) + r.combo[k]; const all = Object.values(C).reduce((a, b) => a + b, 0) + Object.values(B).reduce((a, b) => a + b.dmg, 0);
  P(''); P('damage   ', 'weapons ' + pct(Object.values(B).reduce((a, b) => a + b.dmg, 0), all), '   ', Object.entries(C).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + ((100 * v) / all).toFixed(1) + '%').join('  '));
  const U = {}; for (const r of rs) for (const k in r.used) U[k] = (U[k] || 0) + r.used[k]; P('per game ', Object.entries(U).filter(([k]) => !['worm', 'pop', 'bite'].includes(k)).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / n).toFixed(1)).join('  '));
  return L.join('\n');
}

// ------------------------------------------------------------------ jobs
export function jobsOf(G, o) {
  const jobs = []; let seed = o.seed; const split = (t) => t.split('v').map(Number);
  for (let k = 0; k < o.n; k++) for (const map of o.maps) for (const len of o.lens) for (const team of o.teams) for (const level of o.levels) {
    const [nb, nw] = split(team), players = [], lw = o.vs === undefined ? level : o.vs; for (let i = 0; i < nb; i++) players.push({ side: 'birds', bot: true, level, fav: o.favb, genes: o.gb }); for (let i = 0; i < nw; i++) players.push({ side: 'worms', bot: true, level: lw, fav: o.favw, genes: o.gw });
    jobs.push({ map, len, team, level: o.vs === undefined ? 'L' + level : `L${level}vL${lw}`, seed: seed++, players, ban: o.ban });
  }
  return jobs;
}
export async function run(o) {                            // plays all jobs on o.jobs threads and returns the results in order
  const G = await load(o.root, o.patch), jobs = o.list || jobsOf(G, o); if (o.jobs < 2 || jobs.length < 4) { const S = labSim(G); return { G, rs: jobs.map((j) => play(G, S, j)) }; }
  const rs = new Array(jobs.length); let next = 0;
  await Promise.all(Array.from({ length: o.jobs }, () => new Promise((ok, bad) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { root: o.root, patch: o.patch } }), feed = () => { if (next >= jobs.length) { w.postMessage(null); return; } const a = next, b = Math.min(jobs.length, next + 4); next = b; w.postMessage({ a, list: jobs.slice(a, b) }); }; w.on('message', (m) => { m.rs.forEach((r, i) => (rs[m.a + i] = r)); feed(); }); w.on('error', bad); w.on('exit', ok); feed(); })));
  return { G, rs };
}

// ------------------------------------------------------------------ command line
if (!isMainThread) {
  const G = await load(workerData.root, workerData.patch), S = labSim(G);
  parentPort.on('message', (m) => { if (!m) { parentPort.close(); return; } parentPort.postMessage({ a: m.a, rs: m.list.map((j) => play(G, S, j)) }); });
} else if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const arg = {}; for (let i = 2; i < process.argv.length; i++) if (process.argv[i].startsWith('--')) { const k = process.argv[i].slice(2), v = process.argv[i + 1]; arg[k] = v === undefined || v.startsWith('--') ? true : (i++, v); }
  const list = (v, d) => (v ? String(v).split(',') : d), json = (v) => (v ? JSON.parse(v) : undefined);
  const o = { root: arg.root ? path.resolve(arg.root) : undefined, n: +arg.n || 2, seed: +arg.seed || 1, jobs: +arg.jobs || 2, maps: list(arg.maps, ['backyard', 'dunes', 'plaza', 'valley']), lens: list(arg.lens, ['5', '8', '12']).map(Number), teams: list(arg.teams, ['1v1', '2v2', '4v4', '1v3', '3v1']), levels: list(arg.levels, ['0', '1', '2', '3']).map(Number), vs: arg.vs === undefined ? undefined : +arg.vs, patch: arg.patch, ban: arg.ban ? list(arg.ban) : undefined, favb: arg.favb, favw: arg.favw, gb: json(arg.gb), gw: json(arg.gw) };
  const t = performance.now(), { G, rs } = await run(o); console.log(report(G, rs, arg.brief)); console.log(`(${((performance.now() - t) / 1000).toFixed(0)} s)`); if (arg.json) fs.writeFileSync(arg.json, JSON.stringify(rs));
}
