// The whole game world under test, no browser.   node --test test/sim.test.mjs
// Deterministic, restorable, safe against hostile phones, and every bird, worm and power works.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { Sim, geo, TPS, PATH, FREE, RIDE } from '../js/sim.js';
import { BIRDS, BIRD_IDS, WORMS, WORM_IDS, POWERS, MUTATIONS, NEST_UP, RULES, upgradesOf, FUSE_REACH } from '../js/data.js';
import { Bot, BOT_NAMES } from '../js/ai.js'; import { MAPS } from '../js/maps.js';

const IDS = Object.keys(MAPS), cfg = (map, seed, o = {}) => ({ map, seed, len: o.len || 5, players: o.players || [{ name: 'B', side: 'birds', bot: 1, level: o.level ?? 2 }, { name: 'W', side: 'worms', bot: 1, level: o.level ?? 2 }] });
const team = (b, w, level) => [...Array(b)].map(() => ({ side: 'birds', bot: 1, level })).concat([...Array(w)].map(() => ({ side: 'worms', bot: 1, level })));
function finite(o, at = 'st') { if (typeof o === 'number') { if (!Number.isFinite(o)) throw new Error(`${at} is ${o}`); } else if (o && typeof o === 'object') for (const k in o) finite(o[k], `${at}.${k}`); }
const brains = (c) => c.players.map((p, i) => new Bot(i, p.level ?? 1, c.seed * 31 + i * 77));
// plays a match; each(sim, commands of this tick) is called before every step
function match(c, each, stop = 1e9) { const sim = new Sim(c), bots = brains(c); let q = []; while (!sim.st.over && sim.st.tick < stop) { if (each) each(sim, q); sim.step(q); q = []; bots.forEach((b, i) => { for (const x of b.think(sim)) q.push([i, x]); }); } return sim; }
const rich = (map = 'backyard', players = [{ side: 'birds' }, { side: 'worms' }]) => { const s = new Sim({ map, seed: 4, len: 8, players }); for (const p of s.st.P) p.cash = 9e5; return s; };
function spots(sim, n, near) { const out = []; for (let y = 30; y < 780 && out.length < n; y += 14) for (let x = 30; x < 620 && out.length < n; x += 14) if (sim.canPlace(x, y) && out.every(([a, b]) => Math.hypot(a - x, b - y) > 41) && (!near || Math.hypot(near[0] - x, near[1] - y) < FUSE_REACH - 2)) out.push([x, y]); return out; }
const put = (sim, t, at) => { const [x, y] = at || spots(sim, 1)[0]; assert.ok(sim.command(0, { k: 'place', t, x, y }), 'place ' + t); return sim.st.B.at(-1); };
const grow = (sim, b, tier, s) => { while (b.tier < tier) assert.ok(sim.command(0, { k: 'up', b: b.id, s }), `${b.t} to tier ${b.tier + 1}`); return b; };
const run = (sim, n) => { const ev = []; for (let i = 0; i < n && !sim.st.over; i++) { for (const p of sim.st.P) p.cash = Math.max(p.cash, 5e5); ev.push(...sim.step(null)); } return ev; };

test('bots play whole matches on every map: no exception, no NaN, somebody wins', () => {
  let time = 0, worst = 0, ticks = 0, think = 0, calls = 0; const cases = [...IDS.flatMap((m, i) => [cfg(m, 10 + i, { level: 3 }), cfg(m, 20 + i, { level: i, len: 8 })]), cfg('backyard', 31, { players: team(4, 4, 2) }), cfg('dunes', 32, { players: team(1, 3, 1) }), cfg('valley', 33, { players: team(3, 1, 3) })];
  for (const c of cases) {
    const sim = new Sim(c), bots = brains(c); let q = []; while (!sim.st.over) { assert.ok(sim.st.tick < 60 * 20 * 14, 'match never ends'); const a = performance.now(); sim.step(q); const d = performance.now() - a; time += d; ticks++; if (d > worst) worst = d; q = []; if (sim.st.tick % 150 === 0) finite(sim.st); const z = performance.now(); bots.forEach((b, i) => { const l = b.think(sim); assert.ok(Array.isArray(l) && l.length <= 12); for (const x of l) q.push([i, x]); }); think += performance.now() - z; calls += bots.length; }
    finite(sim.st); assert.ok(['birds', 'worms'].includes(sim.st.over)); assert.equal(sim.step([[0, { k: 'nest' }]]).length, 0);
  }
  console.log(`   ${cases.length} matches, step average ${(time / ticks * 1000).toFixed(0)} us, worst ${worst.toFixed(1)} ms; think average ${(think / calls * 1000).toFixed(1)} us per bot and tick`); assert.ok(time / ticks < 2); assert.ok(think / calls < 0.3);
});

test('the same commands give the same world, also when it is restored in the middle', () => {
  for (const [i, map] of IDS.entries()) {
    const log = [], c = cfg(map, 50 + i, { level: 3, players: i === 2 ? team(2, 2, 3) : undefined }); const a = match(c, (s, q) => log.push(q)); const b = new Sim(c); let r = null; const mid = (log.length / 2) | 0;
    log.forEach((q, t) => { b.step(JSON.parse(JSON.stringify(q))); if (r) { r.step(q); if (t % 40 === 0) { assert.equal(r.hash(), b.hash(), `${map} restored sim drifts at tick ${t}`); } } if (t === mid) { r = new Sim(null, b.json()); assert.equal(r.json(), b.json()); } });
    assert.equal(b.json(), a.json()); assert.equal(b.hash(), a.hash()); assert.equal(r.json(), a.json());
  }
});

test('bots are deterministic, never cheat with Math.random, and have short funny names', () => {
  const play = () => { const l = []; match(cfg('plaza', 7, { level: 2 }), (s, q) => l.push(JSON.stringify(q)), 2500); return l.join('\n'); }; assert.equal(play(), play());
  for (const s of ['birds', 'worms']) { assert.ok(BOT_NAMES[s].length >= 16); assert.equal(new Set(BOT_NAMES[s]).size, BOT_NAMES[s].length); for (const n of BOT_NAMES[s]) assert.ok(n.length <= 14, n); }
  const src = (f) => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(src('ai.js'), /Math\.random|Date\.now|new Date/); assert.doesNotMatch(src('sim.js') + src('data.js'), /Math\.(random|sin|cos|tan|atan2?|pow|exp|log\w*|hypot|cbrt)|Date\b|\*\*/);
});

test('hostile commands are refused and change nothing', () => {
  const sim = rich('backyard', [{ side: 'birds' }, { side: 'worms' }, { side: 'birds' }, { side: 'worms' }]), at = spots(sim, 3), hen = put(sim, 'hen', at[0]), owl = put(sim, 'owl', at[1]); sim.command(1, { k: 'send', t: 'wiggler', n: 3 }); run(sim, 30); const w = sim.st.Wm[0], bad = [NaN, Infinity, -Infinity, 1e9, -1e9, 1e300, '5', null, [], [1], {}, true], names = ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'length', '', 'HEN', 5, null, ['hen'], ['wiggler'], {}, NaN];
  const list = [null, undefined, 0, 7, 'pow', [], {}, { k: null }, { k: 5 }, { k: ['place'] }, { k: 'constructor' }, { k: '__proto__' }, { k: 'cheat' }];
  for (const t of names) list.push({ k: 'place', t, x: at[2][0], y: at[2][1] }, { k: 'send', t, n: 1 }, { k: 'load', t, n: 1 }, { k: 'mut', t }, { k: 'pow', p: t, x: 320, y: 222, b: hen.id });
  for (const v of bad) list.push({ k: 'place', t: 'hen', x: v, y: at[2][1] }, { k: 'place', t: 'hen', x: at[2][0], y: v }, { k: 'send', t: 'wiggler', n: v }, { k: 'send', t: 'wiggler', n: 1, l: v }, { k: 'load', t: 'wiggler', n: v }, { k: 'pow', p: 'mud', x: v, y: 100 }, { k: 'pow', p: 'flyby', x: 100, y: v }, { k: 'pow', p: 'tunnel', x: v, y: 222 }, { k: 'gift', to: 2, n: v }, { k: 'gift', to: 3, n: v }, { k: 'gift', to: v, n: 5 }, { k: 'emote', n: v }, { k: 'up', b: v }, { k: 'sell', b: v }, { k: 'fly', b: owl.id, x: v, y: 9 }, { k: 'fuse', b: hen.id, c: v }, { k: 'mega', b: hen.id, c: v }, { k: 'steer', w: v, x: 1, y: 1 }, { k: 'steer', w: w.id, x: 5, y: 5 }, { k: 'pow', p: 'sic', b: v });
  for (const v of bad.filter((x) => x !== null)) if (typeof v !== 'boolean') list.push({ k: 'up', b: hen.id, s: v }, { k: 'tg', b: hen.id, v }, { k: 'rush', v });
  list.push({ k: 'place', t: 'hen', x: hen.x, y: hen.y }, { k: 'place', t: 'hen', x: 320, y: 222 }, { k: 'place', t: 'hen', x: -50, y: 10 }, { k: 'send', t: 'gummini', n: 1 }, { k: 'load', t: 'sandworm', n: 1 }, { k: 'release' }, { k: 'unload' }, { k: 'unload', all: 1 }, { k: 'gift', to: 0, n: -5 }, { k: 'gift', to: 1, n: 0.5 }, { k: 'pow', p: 'tunnel', x: 320, y: 360 }, { k: 'fuse', b: hen.id, c: owl.id }, { k: 'mega', b: hen.id, c: owl.id });
  const before = sim.json(); for (const c of list) for (const pi of [0, 1, 2, 3]) { if (c?.k === 'rush' && c.v === undefined) continue; if (c?.k === 'gift' && c.n === 5 && c.to === pi) continue; const ok = sim.command(pi, c); assert.equal(ok, false, `player ${pi} got away with ${JSON.stringify(c)}`); assert.equal(sim.json(), before, `state changed by ${JSON.stringify(c)}`); }
  for (const pi of [-1, 99, 1.5, '0', '1', null, undefined, NaN, 'constructor', '__proto__', 'length', [0], {}]) for (const c of [{ k: 'send', t: 'wiggler', n: 1 }, { k: 'rush', v: 1 }, { k: 'emote', n: 1 }, { k: 'place', t: 'hen', x: at[2][0], y: at[2][1] }]) { assert.equal(sim.command(pi, c), false); assert.equal(sim.json(), before); }
  assert.equal(sim.command(2, { k: 'sell', b: hen.id }), false, 'sold a bird of somebody else'); assert.equal(sim.command(3, { k: 'steer', w: w.id, x: 1, y: 1 }), false); assert.equal(Object.keys(Object.prototype).length + Object.keys(Array.prototype).length, 0); assert.equal(Array.rush, undefined); finite(sim.st);
});

test('every bird can be placed, upgraded both ways, become a dinosaur and a mega', () => {
  for (const t of BIRD_IDS) {
    const sim = rich('dunes'), at = spots(sim, 3, undefined), a = grow(sim, put(sim, t, at[0]), 5, 0), b = grow(sim, put(sim, t, at[1]), 5, 1), c = grow(sim, put(sim, t, at[2]), 4, 0); assert.equal(a.spec, 0); assert.equal(b.spec, 1); assert.equal(sim.command(0, { k: 'up', b: c.id, s: 0 }), false, 'a second tier 5 of the same kind');
    for (const w of ['wiggler', 'gummy', 'giga']) sim.command(1, { k: 'send', t: w, n: 5, l: 0 }); run(sim, 500); finite(sim.st); const [x, y] = [a, b].map((q) => sim.birds.get(q.id)); if (!x || !y) continue; assert.ok(sim.command(0, { k: 'mega', b: a.id, c: b.id }), 'mega ' + t); assert.equal(a.mega, 1); sim.command(1, { k: 'send', t: 'giga', n: 3 }); run(sim, 300); finite(sim.st); assert.ok(sim.command(0, { k: 'sell', b: c.id }) || !sim.birds.get(c.id));
  }
});

test('all 66 pairs can be fused and the hybrids level up', () => {
  for (let i = 0; i < BIRD_IDS.length; i++) for (let j = i + 1; j < BIRD_IDS.length; j++) {
    const sim = rich('valley'), p = spots(sim, 1)[0], q = spots(sim, 2, p).find((o) => o[0] !== p[0] || o[1] !== p[1]), a = grow(sim, put(sim, BIRD_IDS[i], p), 3, i % 2), b = grow(sim, put(sim, BIRD_IDS[j], q), 3, j % 2); assert.ok(sim.command(0, { k: 'fuse', b: a.id, c: b.id }), BIRD_IDS[i] + '+' + BIRD_IDS[j]); assert.equal(a.t2, BIRD_IDS[j]); assert.equal(sim.st.B.length, 1); for (let u = 0; u < 3; u++) assert.ok(sim.command(0, { k: 'up', b: a.id })); assert.equal(sim.command(0, { k: 'up', b: a.id }), false); sim.command(1, { k: 'send', t: 'gummy', n: 6, l: 1 }); run(sim, 160); finite(sim.st);
  }
});

test('every worm does its job', () => {
  const field = (...birds) => { const s = rich(); const L = s.g.lanes[0], near = []; for (let i = 90; i < 260 && near.length < birds.length; i += 4) for (const d of [40, -40, 46, -46]) { const x = Math.round(L.X[i] + L.NX[i] * d), y = Math.round(L.Y[i] + L.NY[i] * d); if (near.length < birds.length && s.canPlace(x, y) && near.every(([a, b]) => Math.hypot(a - x, b - y) > 42)) near.push([x, y]); } birds.forEach((t, i) => put(s, t, near[i])); for (const b of s.st.B) b.hp = b.mx = 5e4; return s; };
  for (const t of WORM_IDS) { const sim = field('goose', 'dove', 'hen'); if (WORMS[t].free) { assert.ok(!sim.command(1, { k: 'send', t, n: 1, l: 0 }), 'she sleeps'); sim.st.tick = Math.ceil(sim.st.len * RULES.wake); } assert.ok(sim.command(1, { k: 'send', t, n: 8, l: 0 }), t); const ev = []; for (let i = 0; i < 900; i++) { for (const w of sim.st.Wm) w.hp = w.mx; ev.push(...run(sim, 1)); }      // nobody dies early: this tests the worm, not the balance
    assert.ok(ev.some((e) => e.e === 'spawn' && e.type === t), t + ' never hatched'); finite(sim.st); if (WORMS[t].bite && !WORMS[t].support) assert.ok(ev.some((e) => e.e === 'bite' || e.e === 'nestHit'), t + ' never bit'); if (t === 'boomworm') assert.ok(ev.some((e) => e.e === 'splash' && e.foe)); if (t === 'hookworm') assert.ok(ev.some((e) => e.e === 'shot' && e.k === 'hook')); if (WORMS[t].split) { const w = sim.st.Wm.find((o) => o.t === t); sim.ev = []; if (w) sim.hurt(w, 1e6, 0, 1, 'plain'); assert.ok(ev.concat(sim.ev).some((e) => e.e === 'spawn' && e.type === 'gummini'), 'no little ones'); } }
  const sim = field('hen', 'hen'); for (const [t, n] of [['giga', 1], ['tapeworm', 1], ['doc', 2], ['silkworm', 1], ['earworm', 3], ['wiggler', 8]]) assert.ok(sim.command(1, { k: 'load', t, n })); assert.ok(sim.command(1, { k: 'unload' })); assert.ok(sim.command(1, { k: 'load', t: 'wiggler', n: 1 })); assert.ok(sim.command(1, { k: 'release', l: 0 })); const bonus = sim.ev.find((e) => e.e === 'barrage').f; let rode = false, song = false; const ev = []; for (let i = 0; i < 700; i++) { ev.push(...run(sim, 1)); rode ||= sim.st.Wm.some((w) => w.m === RIDE); song ||= sim.st.B.some((b) => b.song > sim.st.tick); } assert.ok(rode, 'tapeworm never rode'); assert.ok(song, 'no song'); assert.ok(ev.some((e) => e.e === 'shield')); assert.ok(ev.some((e) => e.e === 'heal' && e.side === 'worms')); assert.ok(bonus.length >= 4, bonus.join());
  const d = rich(); d.st.tick = Math.ceil(d.st.len * RULES.wake); d.command(1, { k: 'send', t: 'sandworm' }); assert.equal(d.command(1, { k: 'send', t: 'sandworm' }), false); run(d, 5); const w = d.st.Wm.find((o) => o.m === FREE); assert.ok(w); const x0 = w.x; for (let i = 0; i < 6; i++) { assert.ok(d.command(1, { k: 'steer', w: w.id, x: 600, y: 60 })); run(d, 20); } assert.ok(w.x > x0 + 60, 'the sandworm does not follow the finger');
});

test('all powers, mutations, nest upgrades, gifts and the Surprise Tunnel', () => {
  const sim = rich('plaza', [{ side: 'birds' }, { side: 'worms' }, { side: 'birds' }]), b = put(sim, 'hen'); sim.command(1, { k: 'send', t: 'wiggler', n: 5 }); run(sim, 20); const L = sim.g.lanes[1], mid = (L.n * 0.3) | 0;
  for (const [pi, side] of [[0, 'birds'], [1, 'worms']]) for (const p in POWERS[side]) { const c = { k: 'pow', p, x: Math.round(L.X[mid]), y: Math.round(L.Y[mid]), b: b.id }; assert.equal(sim.command(1 - pi, c), false, p + ' on the wrong side'); assert.ok(sim.command(pi, c), p); assert.equal(sim.command(pi, c), false, p + ' has no cooldown'); run(sim, 10); } run(sim, 200); finite(sim.st);
  for (const t in MUTATIONS) { for (let i = 0; i < 5; i++) assert.ok(sim.command(1, { k: 'mut', t })); assert.equal(sim.command(1, { k: 'mut', t }), false); } for (let i = 0; i < NEST_UP.length; i++) assert.ok(sim.command(0, { k: 'nest' })); assert.equal(sim.command(0, { k: 'nest' }), false); const cash = sim.st.P[2].cash; assert.ok(sim.command(0, { k: 'gift', to: 2, n: 100 })); assert.equal(sim.st.P[2].cash, cash + 100); assert.ok(sim.command(0, { k: 'emote', n: 7 }));
  const t = rich(), G = geo('backyard').lanes[0], far = (G.n * 0.92) | 0; assert.equal(t.command(1, { k: 'pow', p: 'tunnel', x: 320, y: 360 }), false); assert.equal(t.st.P[1].cd.tunnel, undefined, 'a refused tap must not cost the cooldown'); assert.ok(t.command(1, { k: 'pow', p: 'tunnel', x: Math.round(G.X[far]), y: Math.round(G.Y[far]) })); const z = t.st.Z[0]; assert.ok(z.s >= 0.12 * t.g.lanes[z.l].len && z.s <= 0.6 * t.g.lanes[z.l].len); assert.equal(z.op - z.t, 2 * TPS); assert.equal(z.t1 - z.op, POWERS.worms.tunnel.t * TPS);
  for (let i = 0; i < 3; i++) t.command(1, { k: 'send', t: 'wiggler', n: 10, l: 1 - z.l }); t.command(1, { k: 'send', t: 'sandworm' }); const ev = []; for (let i = 0; i < 230; i++) { const open = t.st.tick + 1 >= z.op && t.st.tick + 1 < z.t1; for (const e of run(t, 1)) { ev.push(e); if (e.e === 'spawn' && e.type === 'wiggler') assert.equal(Math.hypot(e.x - z.x, e.y - z.y) < 1, open, `tick ${t.st.tick}`); } } assert.equal(ev.filter((e) => e.e === 'tunnelOpen').length, 1); assert.ok(t.st.Wm.some((w) => w.m === PATH && w.cp >= z.s), 'free crawl money'); assert.equal(t.st.Z.length, 0, 'the tunnel never closes'); finite(t.st);
});

test('the numbers make sense', () => {
  for (const t of BIRD_IDS) for (const sp of [0, 1]) { const u = upgradesOf(t, sp); assert.equal(u.length, 5); for (const q of u) assert.ok(q.c > 0 && q.c % 10 === 0, `${t} ${q.n} costs ${q.c}`); } for (const t in WORMS) assert.ok(WORMS[t].cost > 0 && WORMS[t].hp > 0); assert.ok(RULES.landPer.length === 7 && RULES.sell < 1 && BIRDS.hen);
});

test('nobody wins with one trick: hoarded money, one burst, an endless sandworm', () => {
  const pay = (send) => { const s = rich(); s.st.P[1].cash = 1e4; const ev = []; let got = 0; for (let i = 0; i < 1300; i++) { if (send && i % 40 === 0) s.command(1, { k: 'send', t: 'gummy', n: 3, l: 0 }); for (const e of run(s, 1)) if (e.e === 'paid' && e.by === 1) got = e.k; } return got; };
  assert.ok(pay(false) <= RULES.rainMin + 0.01, 'rain pays hoarders'); assert.ok(pay(true) > 0.9, 'rain does not pay for worms sent');
  const s = rich(); s.st.tick = Math.ceil(s.st.len * RULES.wake); s.st.P[1].cash = 1e5; assert.ok(s.command(1, { k: 'send', t: 'sandworm', n: 1, l: 0 })); let home = 0; for (let i = 0; i < 20 * (RULES.rampage + 3) && !home; i++) { for (const w of s.st.Wm) w.hp = w.mx; for (const e of run(s, 1)) if (e.e === 'home') home = i; } assert.ok(home > 20 * (RULES.rampage - 2), 'she never went home');
  const d = rich(), one = d.dig(); d.st.full = 60; assert.ok(d.dig() < one * 0.4, 'no full tummies');
});
