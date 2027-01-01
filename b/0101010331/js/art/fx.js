// Early Bird effects: shots, ground zones, status overlays, beams and the FX system.
//
// How it stays fast: every reusable picture is drawn once into a shared sprite atlas (a few
// 1024 px pages, filled a few sprites per frame while the match is still quiet), so at run time
// a particle is one setTransform and one drawImage. Particles, stains, stickers and numbers live in
// capped, recycled slots. No shadowBlur, no filters, no gradients per frame.
// Where to change things: SPL = element splashes, RX = combos, ON = one function per event, ACT = big scripted things.
import { shape, ell, loop, poly, rrect, star, heart, tube, line, mirror, flip, at, dark, lite, alpha, rnd, INK, TAU } from './kit.js';
import { REACTIONS, BARRAGE, BIRDS, duoName } from '../data.js';
import { MAPS } from '../maps.js';

const { PI, sin, cos, abs, min, max, floor, random: R, atan2, sqrt } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const FONT = '"Lilita One", sans-serif';
let Q = 2;                                             // quality of the running FX, also used by the draw* helpers

// ================================================================= canvases and atlas
const mk = (w, h) => {                                // a page canvas first: web fonts work in it on every phone
  if (typeof document !== 'undefined' && document.createElement) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return globalThis.__mk(w, h);
};
const PAGE = 1024, RES = 2, pages = [];                // RES = atlas pixels per world unit (a phone shows about 1.9)
function room(w, h) {
  for (const p of pages) {
    for (const s of p.sh) if (h <= s.h && h > s.h * 0.74 && s.x + w <= PAGE) { const x = s.x; s.x += w; return { p, x, y: s.y }; }
    if (p.y + h <= PAGE) { const s = { x: w, y: p.y, h }; p.sh.push(s); p.y += h; return { p, x: 0, y: s.y }; }
  }
  const c = mk(PAGE, PAGE); pages.push({ c, g: c.getContext('2d'), y: 0, sh: [] });
  return room(w, h);
}
// sprite = { c, x, y, w, h: source pixels, dx, dy, ww, hh: where it lies around its origin in world units }
function bake(w, h, draw, ax = 0.5, ay = 0.5, res = RES) {
  const pw = Math.ceil(w * res), ph = Math.ceil(h * res), s = room(pw + 4, ph + 4), g = s.p.g;
  g.save(); g.beginPath(); g.rect(s.x + 1, s.y + 1, pw + 2, ph + 2); g.clip();
  g.translate(s.x + 2 + pw * ax, s.y + 2 + ph * ay); g.scale(res, res); draw(g); g.restore();
  return { c: s.p.c, x: s.x + 2, y: s.y + 2, w: pw, h: ph, dx: (-pw * ax) / res, dy: (-ph * ay) / res, ww: pw / res, hh: ph / res };
}
const DEF = {}, SP = {};
const def = (name, w, h, draw, ax, ay, res) => { DEF[name] = [w, h, draw, ax, ay, res]; };
const spr = (name) => SP[name] || (SP[name] = bake(...DEF[name]));
// draw helpers for a sprite at the current transform
const put = (g, s, x = 0, y = 0, kx = 1, ky = kx) => g.drawImage(s.c, s.x, s.y, s.w, s.h, x + s.dx * kx, y + s.dy * ky, s.ww * kx, s.hh * ky);
const turn = (g, s, x, y, rot, kx = 1, ky = kx) => { g.save(); g.translate(x, y); g.rotate(rot); put(g, s, 0, 0, kx, ky); g.restore(); };

// ================================================================= palette
const E = {                                            // c main, l light, d deep, i ink
  yolk: { c: '#ffc21a', l: '#ffe98a', d: '#e08a00', i: '#6b3200' },
  poop: { c: '#a8ea1c', l: '#e6ff86', d: '#5f9c0c', i: '#22380a' },
  fire: { c: '#ff7a1a', l: '#ffd83d', d: '#d3261a', i: '#57120c' },
  water: { c: '#45b6ff', l: '#c9f1ff', d: '#1f78d6', i: '#123a78' },
  ice: { c: '#b9ecff', l: '#ffffff', d: '#62bde8', i: '#235a8a' },
  zap: { c: '#ffe62e', l: '#ffffff', d: '#8a5cff', i: '#33147a' },
  plain: { c: '#fff1c9', l: '#ffffff', d: '#ffb52e', i: INK },
};
const MUD = '#8a5a33', DIRT = '#a06c3c', DIRTI = '#3f2414';
const BIRD = {                                         // feather, second colour
  hen: ['#d98a3d', '#8a4420'], pigeon: ['#8fa3bd', '#4b5a72'], woodpecker: ['#33303d', '#ffffff'], hummingbird: ['#1fb573', '#d3304f'],
  owl: ['#a8743f', '#f0dcb4'], goose: ['#ffffff', '#cdd5df'], dove: ['#f3c6df', '#ffffff'], penguin: ['#2f3a55', '#ffffff'],
  firehawk: ['#e0402a', '#ffa02e'], pelican: ['#a9d8f0', '#fff1d0'], magpie: ['#2a2b4a', '#ffffff'], parrot: ['#e8323c', '#ffd23f'],
  plain: ['#ffffff', '#d3d8e0'], grey: ['#c3c9d4', '#98a1b1'],                        // when the bird is not known
};
const WORM = {                                         // body, band, light
  wiggler: ['#f2839b', '#d95a7c', '#ffc2c9'], inchworm: ['#9be04a', '#5fae1f', '#dbf79f'], gummy: ['#ff4860', '#ffd83a', '#ffb3bd'], gummini: ['#ffd83a', '#ff4860', '#fff0a8'],
  earworm: ['#a165e6', '#6a33ad', '#d9b8ff'], doc: ['#8fe6c0', '#4fb98f', '#ffffff'], hookworm: ['#2fb3a8', '#c0453f', '#93ebe2'], nightcrawler: ['#4a4fa8', '#23264f', '#8f96ea'],
  silkworm: ['#fff3dc', '#e0c096', '#ffffff'], tapeworm: ['#ffd52e', '#2a1820', '#d7dbe4'], boomworm: ['#e8323c', '#ffffff', '#ffd23f'], giga: ['#8a2f52', '#4b2b4f', '#c65a86'],
  sandworm: ['#e89a4a', '#c4633a', '#f7cf8a'],
};

// ================================================================= shape makers
// round cartoon cloud: circles on a ring, traced only along their outer arcs
const cloud = (x, y, r, n = 7, seed = 3, sq = 1) => (g) => {
  const q = rnd(seed), a0 = q() * TAU, C = [];
  for (let i = 0; i < n; i++) { const a = a0 + ((i + (q() - 0.5) * 0.3) / n) * TAU, k = r * (0.36 + 0.9 / n) * (0.86 + q() * 0.28); C.push([cos(a) * (r - k), sin(a) * (r - k), k]); }
  const meet = ([ax, ay, ar], [bx, by, br]) => { const dx = bx - ax, dy = by - ay, d = sqrt(dx * dx + dy * dy), m = (ar * ar - br * br + d * d) / (2 * d), h = sqrt(max(0, ar * ar - m * m)); return [ax + (dx * m + dy * h) / d, ay + (dy * m - dx * h) / d]; };
  g.save(); g.translate(x, y); g.scale(1, sq);
  for (let i = 0; i < n; i++) { const c = C[i], p = meet(C[(i + n - 1) % n], c), e = meet(c, C[(i + 1) % n]); if (!i) g.moveTo(...p); g.arc(c[0], c[1], c[2], atan2(p[1] - c[1], p[0] - c[0]), atan2(e[1] - c[1], e[0] - c[0])); }
  g.closePath(); g.restore();
};
// uneven comic burst
const spikes = (n, r1, r0, seed = 5) => (g) => {
  const q = rnd(seed);
  for (let i = 0; i < n * 2; i++) { const a = ((i + (q() - 0.5) * 0.5) * PI) / n, d = i % 2 ? r0 * (0.86 + q() * 0.28) : r1 * (0.7 + q() * 0.3); g[i ? 'lineTo' : 'moveTo'](cos(a) * d, sin(a) * d); }
  g.closePath();
};
// splat with round-ended arms of uneven length, sq squashes it for a 3/4 view
const splat = (n, r, seed = 1, arm = 0.6, sq = 1) => (g) => {
  const q = rnd(seed), p = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + (q() - 0.5) * 0.45) / n) * TAU, c = cos(a), s = sin(a), long = q() > 0.38, L = r * (1 + arm * (long ? 0.42 + q() * 0.58 : 0.1)), b = r * sin(PI / n) * (0.44 + q() * 0.2);
    const f = (l, m) => p.push(c * l - s * m, (s * l + c * m) * sq), v = a - PI / n;
    p.push(cos(v) * r * 0.86, sin(v) * r * 0.86 * sq);
    if (long) { f(r * 0.99, -b * 0.62); f(L - b * 0.7, -b * 0.92); f(L + b * 0.3, -b * 0.76); f(L + b * 0.72, 0); f(L + b * 0.3, b * 0.76); f(L - b * 0.7, b * 0.92); f(r * 0.99, b * 0.62); }
    else { f(r * 1.0, -b * 0.95); f(L + b * 0.35, 0); f(r * 1.0, b * 0.95); }
  }
  loop(...p)(g);
};
// calm puddle
const puddle = (n, r, seed = 1, v = 0.14, sq = 1) => (g) => { const q = rnd(seed), p = []; for (let i = 0; i < n; i++) { const a = ((i + (q() - 0.5) * 0.4) / n) * TAU, d = r * (1 - v + q() * 2 * v); p.push(cos(a) * d, sin(a) * d * sq); } loop(...p)(g); };
const spray = (n, r0, r1, s0, s1, seed) => (g) => { const q = rnd(seed); for (let i = 0; i < n; i++) { const a = ((i + q() * 0.8) / n) * TAU, d = r0 + (r1 - r0) * q(), s = s0 + (s1 - s0) * q(); g.moveTo(cos(a) * d + s, sin(a) * d); g.arc(cos(a) * d, sin(a) * d, s, 0, TAU); } };
const tear = (L, r) => (g) => { g.moveTo(-L, 0); g.quadraticCurveTo(-L * 0.2, -r, r * 0.4, -r); g.arc(r * 0.4, 0, r, -PI / 2, PI / 2); g.quadraticCurveTo(-L * 0.2, r, -L, 0); g.closePath(); };
// flame standing on y = 0, tip up, s = sway -1..1
const lick = (h, w, s, x = 0, y = 0) => (g) => {
  const tx = x + s * w * 0.5;
  g.moveTo(tx, y - h);
  g.bezierCurveTo(tx + w * 0.08, y - h * 0.7, x + w * 0.58, y - h * 0.56, x + w * 0.5, y - h * 0.24);
  g.bezierCurveTo(x + w * 0.44, y + h * 0.03, x + w * 0.2, y + h * 0.06, x, y + h * 0.06);
  g.bezierCurveTo(x - w * 0.2, y + h * 0.06, x - w * 0.44, y + h * 0.03, x - w * 0.5, y - h * 0.24);
  g.bezierCurveTo(x - w * 0.55, y - h * 0.52, tx - w * 0.26, y - h * 0.58, tx, y - h);
  g.closePath();
};
const fire1 = (g, h, w, s, x = 0, y = 0, c = E.fire) => { shape(g, lick(h, w, s, x, y), c.c, { w: 2, ink: c.i, rim: 0 }); shape(g, lick(h * 0.62, w * 0.58, s * 0.8, x, y - h * 0.02), c.l, { w: 0, rim: 0 }); shape(g, lick(h * 0.3, w * 0.3, s * 0.4, x, y - h * 0.04), '#fffbe0', { w: 0, rim: 0 }); };
const bolt = (s, x = 0, y = 0) => poly(x + 2.6 * s, y - 10 * s, x - 5.6 * s, y + 1.6 * s, x - 0.8 * s, y + 1.6 * s, x - 3 * s, y + 10 * s, x + 6 * s, y - 2.8 * s, x + 1.2 * s, y - 2.8 * s, x + 6 * s, y - 10 * s);
const flat = (g, path, c) => { g.beginPath(); path(g); g.fillStyle = c; g.fill(); };

// ================================================================= particle sprites
const PUFFS = { white: ['#ffffff', '#5a5168'], steam: ['#f2f8ff', '#7fa3c4'], smoke: ['#8d8494', '#3a3140'], soot: ['#544a5c', '#241b2b'], gas: ['#c3ef4e', '#3f6a10'], dust: ['#e2bf8c', '#7a4f2a'], hot: ['#ff9a2e', '#8a2410'], sun: ['#ffe14a', '#a34a08'], pink: ['#ffc7de', '#a83a6e'], violet: ['#d08bff', '#4b1a8a'], mud: ['#a57246', '#402513'], cream: ['#fff4c4', '#a8742a'], snow: ['#ffffff', '#4f97c9'], sewer: ['#9fb84a', '#34401a'] };
for (const n in PUFFS) def('puff_' + n, 28, 28, (g) => shape(g, cloud(0, 0, 11.4, 7, 7), PUFFS[n][0], { w: 2, ink: PUFFS[n][1], rim: 0.13, rimW: 3, hi: [-2.6, -3.4, 4.2, 2.8, -0.5, 0.5] }));
const BURST = { fire: ['#ff7a1a', '#ffd83d', '#fffbe0', E.fire.i], gold: ['#ffb51f', '#ffe45a', '#ffffff', INK], acid: ['#8fd614', '#e6ff6a', '#ffffff', E.poop.i], water: ['#2f9cf5', '#a9e6ff', '#ffffff', E.water.i], ice: ['#7fd3f7', '#e2f8ff', '#ffffff', E.ice.i], zap: ['#7a4dff', '#ffe62e', '#ffffff', E.zap.i], pink: ['#ff4fa0', '#ffc0dc', '#ffffff', '#6b1040'], white: ['#ffffff', '#fff6d8', '#ffffff', INK], plasma: ['#b03cff', '#ff7ff0', '#ffffff', '#2b0d52'], red: ['#e8323c', '#ffb02e', '#fff3b0', INK], brown: ['#a8743f', '#f0dcb4', '#ffffff', INK], night: ['#4a3fae', '#b9a8ff', '#ffffff', '#15102e'], green: ['#27b85f', '#ffe14a', '#ffffff', '#0f3d1d'] };
for (const n in BURST) def('burst_' + n, 92, 92, (g) => { const [a, b, c, i] = BURST[n]; shape(g, spikes(12, 44, 22, 9), a, { w: 2.8, ink: i, rim: 0 }); shape(g, spikes(12, 33, 16, 9), b, { w: 0, rim: 0 }); shape(g, spikes(12, 20, 10, 9), c, { w: 0, rim: 0 }); });
for (const n of ['gold', 'white', 'red']) def('pow_' + n, 30, 30, (g) => { const [a, b, , i] = BURST[n]; shape(g, spikes(7, 13.6, 6, 4), a, { w: 2.1, ink: i, rim: 0 }); shape(g, spikes(7, 8, 3.6, 4), n === 'white' ? '#ffe45a' : b, { w: 0, rim: 0 }); });
const DROP = { yolk: E.yolk, poop: E.poop, water: E.water, sewer: { c: '#8aa83a', l: '#cfe08a', i: '#2c3a14' }, mud: { c: '#96653a', l: '#cf9d6b', i: '#38200f' }, white: { c: '#ffffff', l: '#ffffff', i: '#7d7488' }, cream: { c: '#fff0b8', l: '#ffffff', i: '#a5702a' }, ice: E.ice, lava: E.fire, plasma: { c: '#ff6fe6', l: '#ffffff', i: '#4b1a8a' } };
for (const n in DROP) { const c = DROP[n]; def('drop_' + n, 20, 12, (g) => shape(g, tear(8.4, 4), c.c, { w: 1.8, ink: c.i, rim: 0, hi: [2.4, -1.4, 1.8, 1.1, 0.2, 0.85] }), 0.52); def('dot_' + n, 11, 11, (g) => shape(g, ell(0, 0, 3.6), c.c, { w: 1.7, ink: c.i, rim: 0, hi: [-0.9, -1, 1.3, 1, 0, 0.8] })); }
for (const n in BIRD) { const [a, b] = BIRD[n]; def('feather_' + n, 26, 14, (g) => { shape(g, loop(-8, 0.6, -4, -3.6, 3, -4.6, 10, -2.4, 5, 2, -2, 3.4), a, { w: 1.9, rim: 0.14, rimW: 1.8, clip: (q) => { q.fillStyle = b; q.beginPath(); q.ellipse(9.5, -2, 5, 6, 0.2, 0, TAU); q.fill(); } }); line(g, (p) => { p.moveTo(-11.4, 2); p.quadraticCurveTo(-3, 0.4, 5.5, -1.8); }, 1.4, a === '#33303d' || a === '#2a2b4a' || a === '#2f3a55' ? '#8f8aa3' : INK); }); }
for (const n in WORM) {
  const [a, b, l] = WORM[n], k = n === 'giga' || n === 'sandworm' ? 1.7 : n === 'gummini' ? 0.8 : 1;
  const strip = n === 'tapeworm' ? (q) => { q.fillStyle = INK; for (let i = -2; i < 3; i++) q.fillRect(i * 2.6 - 0.5, -6, 1.1, i % 2 ? 4 : 6); } : n === 'boomworm' ? (q) => { q.fillStyle = b; q.fillRect(-1.6, -8, 3.2, 16); } : null;
  def(`bit_${n}0`, 17 * k, 17 * k, (g) => at(g, 0, 0, 0, k, (q) => { shape(q, n === 'tapeworm' ? rrect(-6.6, -4, 13.2, 8, 1.4) : ell(0, 0, 5, 6), a, { w: 1.9, rim: 0.16, rimW: 1.8, clip: strip, hi: [-0.8, -2, 1.6, 2, 0, 0.5] }); if (!strip) line(q, (p) => p.arc(-9, 0, 9.6, -0.5, 0.5), 1.5, b); }));
  def(`bit_${n}1`, 17 * k, 14 * k, (g) => at(g, 0, 2, 0, k, (q) => tube(q, (p) => p.arc(0, 1, 4.6, PI * 1.02, PI * 1.98), b === INK ? a : b, 3.6, { w: 3.2, hi: 1 })));
  def(`bit_${n}2`, 10 * k, 10 * k, (g) => at(g, 0, 0, 0, k, (q) => shape(q, ell(0, 0, 3), l, { w: 1.7, rim: 0.12, rimW: 1.2 })));
}
def('coin', 16, 16, (g) => { shape(g, ell(0, 0, 6.4), '#ffc928', { w: 2, ink: '#6b3a00', rim: 0.16, rimW: 1.5 }); line(g, (p) => p.arc(0, 0, 4.7, 0, TAU), 0.9, '#fff0a0'); line(g, (p) => { p.moveTo(1.9, -1.9); p.bezierCurveTo(0.8, -3.4, -2.6, -2.6, -1.9, -0.9); p.bezierCurveTo(-1.4, 0.4, 2, -0.3, 1.9, 1.4); p.bezierCurveTo(1.8, 3.1, -1.2, 3, -2.1, 1.7); p.moveTo(0, -3.9); p.lineTo(0, 3.9); }, 1.4, '#8a4d00'); });
def('bill', 20, 14, (g) => { shape(g, (p) => { p.moveTo(-8, -3.6); p.quadraticCurveTo(-3, -5.8, 1, -3.8); p.quadraticCurveTo(4, -2.6, 8, -4.4); p.lineTo(8, 3.6); p.quadraticCurveTo(4, 5.4, 0, 4); p.quadraticCurveTo(-4, 2.6, -8, 4.4); p.closePath(); }, '#7fdc6c', { w: 1.9, ink: '#17451c', rim: 0.12, rimW: 1.5 }); shape(g, ell(0, 0, 2.7, 2.9), '#d5ffb8', { w: 1.1, ink: '#2f7a35', rim: 0 }); });
def('star', 17, 17, (g) => shape(g, star(0, 0.4, 5, 7, 3.2, -PI / 2), '#ffd93a', { w: 1.9, rim: 0.1, rimW: 1.4, hi: [-1, -1.6, 1.6, 1.2, 0, 0.7] }));
def('glint', 20, 20, (g) => shape(g, star(0, 0, 4, 8.6, 1.9), '#ffffff', { w: 1.6, ink: '#e0a020', rim: 0 }));
def('glint_ice', 20, 20, (g) => shape(g, star(0, 0, 4, 8.6, 1.9), '#ffffff', { w: 1.6, ink: '#4f97c9', rim: 0 }));
def('shell', 15, 14, (g) => { shape(g, poly(-5.4, -1.8, -1.4, -5, 4, -3.6, 5.4, 1, 2, 0.4, 0.8, 4.4, -2, 1.8), '#fff6e2', { w: 1.8, ink: '#6e5548', rim: 0.12, rimW: 1.4 }); });
def('shell_rot', 15, 14, (g) => { shape(g, poly(-5.4, -1.8, -1.4, -5, 4, -3.6, 5.4, 1, 2, 0.4, 0.8, 4.4, -2, 1.8), '#cdd3a0', { w: 1.8, ink: '#3c4420', rim: 0.12, rimW: 1.4 }); });
def('shard', 22, 12, (g) => { shape(g, poly(10, 0, 2, -4, -7, -2, -8.6, 1.4, 1, 4), '#c9f2ff', { w: 1.8, ink: E.ice.i, rim: 0 }); flat(g, poly(9, 0, 1.6, -3, -6, -1.4, 0, 0.2), '#ffffff'); });
def('flake', 18, 18, (g) => { const f = (p) => { for (let i = 0; i < 3; i++) { const a = (i * PI) / 3, c = cos(a), s = sin(a); p.moveTo(-c * 6.6, -s * 6.6); p.lineTo(c * 6.6, s * 6.6); for (const m of [-1, 1]) for (const e of [-0.7, 0.7]) { p.moveTo(m * c * 3.6, m * s * 3.6); p.lineTo(m * (c * 3.6 + cos(a + e) * 2.6), m * (s * 3.6 + sin(a + e) * 2.6)); } } }; line(g, f, 3.6, '#4f97c9'); line(g, f, 1.6, '#ffffff'); });
for (const [n, c, i] of [['y', '#ffe62e', '#5a2a00'], ['c', '#4df0ff', '#1b1a6e'], ['p', '#ff8af2', '#4b1a8a'], ['g', '#d8ff4a', '#24400a']]) def('bolt_' + n, 17, 25, (g) => shape(g, bolt(1.05), c, { w: 2, ink: i, rim: 0, hi: [1.8, -6, 1, 3, 0.45, 0.9] }));
def('ember', 12, 16, (g) => fire1(g, 11, 7.4, 0.3, 0, 4.6), 0.5, 0.5);
def('heart', 17, 17, (g) => shape(g, heart(0, 0.4, 5.6), '#ff5b8f', { w: 1.9, ink: '#7a1238', rim: 0.12, rimW: 1.6, hi: [-2.6, -2.4, 1.7, 1.2, -0.5, 0.85] }));
def('plus', 16, 16, (g) => shape(g, poly(-2, -6, 2, -6, 2, -2, 6, -2, 6, 2, 2, 2, 2, 6, -2, 6, -2, 2, -6, 2, -6, -2, -2, -2), '#5cf08a', { w: 2, ink: '#0f5a2e', rim: 0, hi: [-0.4, -3, 0.9, 1.8, 0, 0.8] }));
def('note', 16, 19, (g) => { const f = (p) => { p.moveTo(-0.4, 5); p.lineTo(-0.4, -7); p.quadraticCurveTo(5.6, -5.6, 4.4, 0); }; line(g, f, 5, INK); shape(g, ell(-2.8, 5.4, 3.8, 2.9, -0.35), '#ffffff', { w: 2, rim: 0 }); line(g, f, 2.1, '#ffffff'); });
def('clod0', 16, 14, (g) => shape(g, loop(-5.6, 0.6, -3.6, -4, 1, -4.6, 5.4, -1.6, 4.6, 3, 0, 4.6, -4, 3.6), DIRT, { w: 1.9, ink: DIRTI, rim: 0.18, rimW: 1.6, hi: [-1, -1.8, 2, 1.2, 0, 0.35] }));
def('clod1', 12, 11, (g) => shape(g, loop(-3.8, 0.4, -1.4, -3.2, 3, -2, 3.6, 1.4, 0, 3.2), '#8a5a33', { w: 1.8, ink: DIRTI, rim: 0.12, rimW: 1.3 }));
def('grass', 14, 12, (g) => shape(g, poly(-5, 4, -4, -4, -1.4, 1, 0.6, -5, 2, 1, 5, -2.6, 4.4, 4), '#6fcf3f', { w: 1.7, ink: '#1f4a12', rim: 0 }));
def('twig', 22, 10, (g) => { tube(g, (p) => { p.moveTo(-8, 1); p.lineTo(8, -1); p.moveTo(1, 0); p.lineTo(4, -3.4); }, '#a8743f', 2, { w: 2.8 }); });
def('rock', 20, 18, (g) => shape(g, poly(-7, 1, -4, -6, 3, -7, 7.6, -1.6, 5, 5.6, -3, 6.4), '#9b8f86', { w: 2.2, rim: 0.2, rimW: 2.4, hi: [-1, -2.6, 3, 1.6, -0.3, 0.45] }));
for (const [n, c, i] of [['w', '#e6f8ff', '#3d86c6'], ['g', '#dcff8a', '#4a7a12'], ['m', '#d9b48e', '#5b3820'], ['v', '#ffd9fb', '#8a3cc0']]) def('bub_' + n, 14, 14, (g) => { g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fillStyle = alpha(c, 0.55); g.fill(); g.lineWidth = 1.8; g.strokeStyle = i; g.stroke(); flat(g, ell(-1.8, -2, 1.7, 1.2, -0.6), '#ffffff'); });
def('fly', 12, 10, (g) => { g.fillStyle = 'rgba(255,255,255,.85)'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 2.4, -1.6, 2.8, 1.6, m * 0.6, 0, TAU); g.fill(); } flat(g, ell(0, 0.6, 1.9, 2.4), '#1c1118'); });
def('chev', 22, 18, (g) => shape(g, poly(0, -6.6, 8.6, 1.6, 8.6, 6.8, 0, -1.2, -8.6, 6.8, -8.6, 1.6), '#ffe14a', { w: 2.1, rim: 0 }));
def('chev_g', 22, 18, (g) => shape(g, poly(0, -6.6, 8.6, 1.6, 8.6, 6.8, 0, -1.2, -8.6, 6.8, -8.6, 1.6), '#6cf08a', { w: 2.1, rim: 0 }));
def('anger', 24, 24, (g) => { const f = (p) => { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, c = cos(a), s = sin(a), m = (x, y) => [x * c - y * s, x * s + y * c]; const A = m(2.4, 8.4), B = m(2.8, 2.8), D = m(8.4, 2.4); p.moveTo(...A); p.quadraticCurveTo(...B, ...D); } }; line(g, f, 6.4, INK); line(g, f, 3.4, '#ff3b30'); });
const PAPER = ['#ff5d7a', '#ffd23f', '#3aa0ff', '#6fe07a', '#c07bff', '#ff9a3d'];
PAPER.forEach((c, i) => { def('paper' + i, 12, 9, (g) => shape(g, i % 2 ? poly(-4, -2.4, 3.4, -2.8, 4, 2, -3.4, 2.8) : rrect(-4, -2, 8, 4, 1.8), c, { w: 1.4, rim: 0 })); });
def('fluff', 18, 16, (g) => { shape(g, cloud(0, 0, 6.6, 5, 11), '#ffe14a', { w: 1.9, ink: '#8a5200', rim: 0.12, rimW: 2, hi: [-1.4, -1.8, 2.4, 1.5, 0, 0.7] }); });     // scrambled egg lump
def('ring_s', 26, 26, (g) => { g.lineWidth = 4.6; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, 9.6, 0, TAU); g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#ffffff'; g.stroke(); });

// ================================================================= shots (nose towards +x)
const streak = (g, len, wid, a = 0.55, x = 0) => {                      // three tapered speed lines
  g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath();
  for (const [y, l, w] of [[0, 1, 1.1], [-1, 0.62, 0.8], [1, 0.72, 0.8]]) { g.moveTo(x, y * wid - w); g.lineTo(x - len * l, y * wid * 0.9); g.lineTo(x, y * wid + w); g.closePath(); }
  g.fill();
};
def('s_streak', 32, 12, (g) => streak(g, 28, 3.7, 0.6, 1), 0.94);
def('s_egg', 24, 18, (g) => shape(g, loop(9, 0, 5, 5.5, -3.4, 5.9, -8, 0, -3.4, -5.9, 5, -5.5), '#fff6e2', { w: 2.1, rim: 0.1, rimW: 2.4, hi: [2, -2.2, 3, 1.5, 0.25, 0.95] }));
for (const f of [0, 1]) def('s_bomb' + f, 34, 22, (g) => { line(g, (p) => { p.moveTo(-6, 0); p.quadraticCurveTo(-10, -3.4, -12.4, -0.6); }, 3.6); line(g, (p) => { p.moveTo(-6, 0); p.quadraticCurveTo(-10, -3.4, -12.4, -0.6); }, 1.6, '#e0bd84'); shape(g, loop(9.6, 0, 5.2, 6.2, -3.6, 6.7, -8.6, 0, -3.6, -6.7, 5.2, -6.2), '#4a4458', { w: 2.2, rim: 0.2, rimW: 2.4, hi: [2.6, -2.7, 3, 1.5, 0.3, 0.6] }); shape(g, (p) => { p.moveTo(-1.6, -6.6); p.quadraticCurveTo(0.6, 0, -1.6, 6.6); p.lineTo(1.6, 6.8); p.quadraticCurveTo(3.8, 0, 1.6, -6.8); p.closePath(); }, '#e8323c', { w: 0, rim: 0 }); at(g, -13, -0.4, f * 0.6, f ? 1.15 : 0.9, (k) => { shape(k, star(0, 0, 6, 5.4, 2.2), '#ff9a1f', { w: 1.2, ink: E.fire.i, rim: 0 }); flat(k, star(0, 0, 6, 3.2, 1.4), '#fff3a0'); }); }, 0.56);
def('s_needle', 40, 10, (g) => { streak(g, 20, 2.4, 0.55, -4); shape(g, poly(13, 0, 4, -1.9, -9, -1.9, -9, 1.9, 4, 1.9), '#e9f3f7', { w: 1.8, rim: 0 }); flat(g, poly(11, 0, 4, -0.9, -8, -0.9, -8, -0.1), '#ffffff'); shape(g, rrect(-12, -2.8, 4.4, 5.6, 1.4), '#1fb573', { w: 1.7, rim: 0 }); }, 0.62);
def('s_dart', 42, 16, (g) => { line(g, (p) => { p.moveTo(-8, 0); p.lineTo(8, 0); }, 4.8); line(g, (p) => { p.moveTo(-8, 0); p.lineTo(8, 0); }, 2.3, '#e0b26a'); mirror(g, (k) => shape(k, loop(-4, 0.6, -8.4, 5.4, -15, 5.6, -12, 0.6), '#e8323c', { w: 1.8, rim: 0.1, rimW: 1.4 })); mirror(g, (k) => line(k, (p) => { p.moveTo(-8.6, 1); p.lineTo(-11.2, 4.4); }, 1.1, '#ffd2a8')); shape(g, poly(15, 0, 6.6, -3.6, 8, 0, 6.6, 3.6), '#dfe6ee', { w: 1.8, rim: 0 }); }, 0.55);
def('s_talon', 30, 28, (g) => { for (const i of [-1, 1, 0]) shape(g, (p) => { const y = i * 6.6, x = i ? -1 : 3; p.moveTo(x - 9, y - 1.4); p.quadraticCurveTo(x - 1, y - 5.6 + i * 1.4, x + 9, y + i * 2.4); p.quadraticCurveTo(x, y + 2.6 + i * 1.8, x - 8, y + 3.2); p.closePath(); }, '#fff0cf', { w: 1.9, rim: 0.12, rimW: 1.3 }); shape(g, loop(-7, -8.6, -4.6, 0, -7, 8.6, -11.4, 5, -11.4, -5), '#ffb02e', { w: 1.9, rim: 0.12, rimW: 1.6 }); });
def('s_snowball', 22, 22, (g) => { shape(g, loop(8, 0, 5.4, 6, -1, 7.8, -6.6, 5, -8, -0.6, -5.6, -6, 0, -8, 5.8, -5.6), '#ffffff', { w: 2.1, ink: '#2f6ea6', rim: 0, clip: (q) => { q.fillStyle = '#c3e9fb'; q.beginPath(); q.ellipse(-5, 3.6, 8, 6, 0.4, 0, TAU); q.fill(); q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(0.4, -1, 5.6, 5, 0, 0, TAU); q.fill(); } }); flat(g, ell(-3.4, 4.2, 1.2), '#8fd0f0'); flat(g, ell(3.4, 3, 0.9), '#a9dcf4'); });
def('s_icicle', 40, 14, (g) => { streak(g, 14, 3.4, 0.4, -7); shape(g, poly(15, 0, 3, -4.6, -8, -4, -11, 0, -8, 4, 3, 4.6), '#8fdcff', { w: 2, ink: E.ice.i, rim: 0 }); flat(g, poly(13, 0, 2.6, -3.4, -7.4, -2.8, -9.4, 0), '#ffffff'); line(g, (p) => { p.moveTo(-3, 2.6); p.lineTo(3, 2.2); }, 1.2, '#ffffff'); }, 0.56);
for (let f = 0; f < 4; f++) def('s_fire' + f, 48, 28, (g) => {
  const w = [0, 2, -1, -2.4][f], v = [2, -1.6, -2.4, 1][f];
  shape(g, (p) => { p.moveTo(9.6, 0); p.bezierCurveTo(9.6, -7.6, 3, -10.4, -3, -9.4); p.quadraticCurveTo(-11, -9.6, -19, -7 + v); p.quadraticCurveTo(-13.6, -5, -13, -3.4); p.quadraticCurveTo(-20, -3, -26, w); p.quadraticCurveTo(-18, 3, -13, 3.6); p.quadraticCurveTo(-14, 5.4, -20, 8 + v); p.quadraticCurveTo(-11, 9.8, -3, 9.4); p.bezierCurveTo(3, 10.4, 9.6, 7.6, 9.6, 0); p.closePath(); }, '#ff6a14', { w: 2.2, ink: E.fire.i, rim: 0 });
  flat(g, (p) => { p.moveTo(7.6, 0); p.bezierCurveTo(7.6, -5.6, 2, -7.6, -2.6, -6.6); p.quadraticCurveTo(-8, -6, -13, -4 + v * 0.6); p.quadraticCurveTo(-10, -2, -18, w * 0.6); p.quadraticCurveTo(-10, 2.4, -13, 5 + v * 0.6); p.quadraticCurveTo(-8, 6.4, -2.6, 6.6); p.bezierCurveTo(2, 7.6, 7.6, 5.6, 7.6, 0); p.closePath(); }, '#ffc42e');
  flat(g, ell(1.4, 0, 4.6, 4.2), '#fff8d0');
}, 0.7);
for (const f of [0, 1]) def('s_water' + f, 40, 18, (g) => { shape(g, tear(13, 6.4 + f * 0.4), '#45b6ff', { w: 2, ink: E.water.i, rim: 0, hi: [3.6, -2.4, 2.8, 1.5, 0.2, 0.95], clip: (q) => { q.fillStyle = '#a9e4ff'; q.beginPath(); q.ellipse(2.6, 0, 4.6, 4.2, 0, 0, TAU); q.fill(); } }); shape(g, ell(-15.4 - f * 1.6, f ? -2 : 2, 2.3), '#7fd0ff', { w: 1.6, ink: E.water.i, rim: 0 }); }, 0.62);
def('s_splinter', 30, 12, (g) => { shape(g, poly(13, -0.6, 4, -3.4, -9, -2.6, -7, -0.4, -10.6, 1.4, -4, 3.2, 6, 2.4), '#c98b48', { w: 1.9, ink: '#43240f', rim: 0 }); line(g, (p) => { p.moveTo(-6, -0.9); p.lineTo(5, -1); p.moveTo(-4, 1.3); p.lineTo(3, 0.9); }, 1, '#f3cf97'); });
def('s_saw', 28, 28, (g) => { shape(g, (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p[i ? 'lineTo' : 'moveTo'](cos(a) * 9, sin(a) * 9); p.lineTo(cos(a + 0.12) * 12.4, sin(a + 0.12) * 12.4); p.lineTo(cos(a + 0.42) * 9.4, sin(a + 0.42) * 9.4); } p.closePath(); }, '#d3dbe6', { w: 2, rim: 0.12, rimW: 2.4 }); line(g, (p) => { p.arc(0, 0, 6.8, -2.5, -1.2); }, 1.8, '#ffffff'); line(g, (p) => { p.arc(0, 0, 6.8, 0.6, 1.9); }, 1.8, '#ffffff'); shape(g, ell(0, 0, 3.4), '#e8323c', { w: 1.7, rim: 0 }); });
def('s_heart', 22, 22, (g) => { shape(g, heart(0, 0.6, 7.2), '#ff4f8b', { w: 2.1, ink: '#7a1238', rim: 0.12, rimW: 2, hi: [-3.4, -3, 2.3, 1.6, -0.5, 0.9] }); });
def('s_poop', 34, 22, (g) => { shape(g, loop(8.6, 0, 5.4, 6.4, -1.6, 7.6, -7, 5, -14, 6.6, -10.6, 1.6, -16.4, -1, -9.6, -3, -8, -6.4, -1, -7.8, 5.6, -6.2), E.poop.c, { w: 2.1, ink: E.poop.i, rim: 0, clip: (q) => { q.fillStyle = '#7cc010'; q.beginPath(); q.ellipse(-4, 5, 11, 4.6, 0.1, 0, TAU); q.fill(); } }); line(g, (p) => { p.moveTo(4.4, 2.6); p.quadraticCurveTo(0.4, 4.6, -2, 1.4); p.quadraticCurveTo(-3, -2.4, 1.2, -2.6); }, 1.5, '#4c8208'); flat(g, ell(2.6, -4, 2.8, 1.4, 0.3), '#f3ffb0'); }, 0.6);
def('s_word', 34, 26, (g) => { shape(g, (p) => { ell(0, -2, 13.6, 8.6)(p); }, '#ffffff', { w: 2, rim: 0 }); shape(g, poly(-6, 4, -10, 11, 0.6, 5.6), '#ffffff', { w: 2, rim: 0 }); flat(g, ell(0, -2, 12.4, 7.4), '#ffffff'); line(g, (p) => { p.moveTo(-9.6, -4.6); p.lineTo(-4.4, -4.6); p.moveTo(-9.8, -1.2); p.lineTo(-4.6, -1.2); p.moveTo(-7.6, -6.4); p.lineTo(-8.4, 0.8); p.moveTo(-5.4, -6.4); p.lineTo(-6.2, 0.8); }, 1.5, '#e8323c'); line(g, (p) => { let a = 0; p.moveTo(1.2, -3); for (let i = 0; i < 16; i++) { a += 0.62; p.lineTo(1.2 + cos(a) * a * 0.42, -3 + sin(a) * a * 0.42); } }, 1.4, '#7a3cff'); line(g, (p) => { p.moveTo(8.4, -7); p.lineTo(8, -0.8); p.moveTo(7.7, 2); p.lineTo(7.7, 2.1); }, 2.4, INK); });
def('s_coin', 20, 20, (g) => at(g, 0, 0, 0, 1.18, (k) => { shape(k, ell(0, 0, 6.6), '#ffc928', { w: 1.9, ink: '#6b3a00', rim: 0.16, rimW: 1.6 }); line(k, (p) => p.arc(0, 0, 4.9, 0, TAU), 0.9, '#fff0a0'); line(k, (p) => { p.moveTo(1.9, -1.9); p.bezierCurveTo(0.8, -3.4, -2.6, -2.6, -1.9, -0.9); p.bezierCurveTo(-1.4, 0.4, 2, -0.3, 1.9, 1.4); p.bezierCurveTo(1.8, 3.1, -1.2, 3, -2.1, 1.7); p.moveTo(0, -3.9); p.lineTo(0, 3.9); }, 1.5, '#8a4d00'); }));
def('s_hook', 38, 28, (g) => { const f = (p) => { p.moveTo(-9, 0); p.lineTo(1, 0); p.bezierCurveTo(9, 0, 13, -4, 12, -8.6); p.bezierCurveTo(11, -12.4, 4.6, -11.6, 4.8, -6.8); }; line(g, f, 7.2); line(g, f, 3.6, '#cfd8e2'); line(g, (p) => { p.moveTo(-6, -0.9); p.lineTo(1, -0.9); p.bezierCurveTo(8, -1, 11.6, -4.4, 11.2, -8); }, 1.1, '#ffffff'); shape(g, poly(1.2, -7.4, 5, -1.6, 8.2, -7.2), '#cfd8e2', { w: 1.8, rim: 0 }); shape(g, rrect(-13, -4.4, 6, 8.8, 2), '#c8923a', { w: 2, rim: 0.12, rimW: 1.6 }); }, 0.46, 0.62);
// rolling snowball, r = 30, eight frames: marks travel over the ball, twigs and a carrot stick out
const ROLL = [[0.2, 0.3, 'twig'], [2.3, -0.5, 'carrot'], [1.3, 0.62, 'coal'], [3.4, 0.35, 'coal'], [4.4, -0.2, 'twig'], [5.4, 0.5, 'dent'], [0.9, -0.72, 'dent'], [2.9, 0.75, 'dent'], [4.9, -0.7, 'coal'], [1.9, 0.05, 'dent'], [3.9, -0.55, 'dent'], [5.8, -0.15, 'leaf']];
for (let f = 0; f < 8; f++) def('s_roll' + f, 72, 72, (g) => {
  shape(g, loop(30, 0, 21, 21, 0, 30, -21, 21, -30, 0, -21, -21, 0, -30, 21, -21), '#ffffff', { w: 2.8, ink: '#2f6ea6', rim: 0, clip: (q) => {
    q.fillStyle = '#cdeaf8'; q.fillRect(-40, -40, 80, 80); flat(q, ell(0, 0, 25.6), '#ffffff'); flat(q, ell(6, 0, 15, 17), '#f1fbff');
    for (const [th, la, k] of ROLL) {
      const a = th + (f / 8) * TAU, z = cos(a), c = cos(la * 1.35); if (z < 0.12) continue;
      const x = sin(a) * c * 28, y = sin(la * 1.35) * 28, sq = max(0.35, z);
      q.save(); q.translate(x, y); q.scale(sq, 1);
      if (k === 'dent') { line(q, (p) => p.arc(0, 0, 4.6, 0.4, 2.6), 2.2, '#a9d4ea'); }
      if (k === 'coal') shape(q, ell(0, 0, 3, 3.2), '#3a3344', { w: 1.6, rim: 0, hi: [-0.8, -1, 1, 0.8, 0, 0.5] });
      if (k === 'carrot') shape(q, poly(-6, -3, 9, 0, -6, 3), '#ff8a1f', { w: 1.8, rim: 0 });
      if (k === 'twig') tube(q, (p) => { p.moveTo(-7, 3); p.lineTo(7, -4); p.moveTo(2, -1.4); p.lineTo(3, -7); }, '#8a5a33', 2.2, { w: 2.8 });
      if (k === 'leaf') shape(q, loop(-6, 0, 0, -3.6, 6, 0, 0, 3.6), '#6fcf3f', { w: 1.7, rim: 0 });
      q.restore();
    }
  } });
});

// tidal wave seen from above: a curling wall of water with foam, drawn for r = 30
for (const f of [0, 1]) def('s_wave' + f, 72, 84, (g) => {
  const j = f ? 1.6 : -1.6, o = { w: 2.6, ink: E.water.i, rim: 0 };
  shape(g, loop(15, 0, 13, -16, 4, -30, -8, -37, -12, -30, -6, -18 + j, -12, -8, -20, 0 + j, -12, 8, -6, 18 - j, -12, 30, -8, 37, 4, 30, 13, 16), '#2f8fe6', o);
  flat(g, loop(12, 0, 10, -15, 2, -27, -4, -29, 1, -16, 2, 0, 1, 16, -4, 29, 2, 27, 10, 15), '#6cc8ff');
  line(g, (p) => { p.moveTo(-7, -12 - j); p.quadraticCurveTo(-2, -6, -8, 0); p.moveTo(-6, 12 + j); p.quadraticCurveTo(-2, 7, -5, 4); }, 2, '#a9e4ff');
  shape(g, (p) => { for (let i = 0; i < 9; i++) { const a = -1.02 + i * 0.255, x = 4 + cos(a) * 14 + (i % 2 ? 1.6 : 0) * (f ? 1 : -1), y = sin(a) * 37.5; p.moveTo(x + 5.4, y); p.arc(x, y, 5.4 - abs(i - 4) * 0.28, 0, TAU); } }, '#ffffff', { w: 2.4, ink: E.water.i, rim: 0 });
  flat(g, (p) => { for (let i = 0; i < 9; i++) { const a = -1.02 + i * 0.255, x = 4 + cos(a) * 14 + (i % 2 ? 1.6 : 0) * (f ? 1 : -1), y = sin(a) * 37.5; p.moveTo(x + 4.6, y); p.arc(x, y, 4.6 - abs(i - 4) * 0.24, 0, TAU); } }, '#ffffff');
}, 0.55);

const angleOf = (g) => { const m = g.getTransform(); return atan2(m.b, m.a); };   // the shot's flight angle, read back from the canvas
const phase = (s) => (s.id || 0) * 1.7;
const SHOT = {
  egg(g, s, t) { if (Q) put(g, spr('s_streak'), -2, 0); turn(g, spr('s_egg'), 0, 0, sin(t * 16 + phase(s)) * 0.5); },
  bombegg(g, s, t) { put(g, spr('s_bomb' + (floor(t * 14) & 1))); },
  needle(g) { put(g, spr('s_needle')); },
  dart(g, s, t) { put(g, spr('s_dart'), 0, 0, 1, 1 + sin(t * 30) * 0.12); },
  talon(g, s, t) { if (Q) put(g, spr('s_streak'), -7, 0, 1, 1.5); put(g, spr('s_talon'), 0, 0, 1 + sin(t * 24) * 0.06); },
  snowball(g, s, t) { if (Q) put(g, spr('s_streak'), -2, 0, 1, 1.3); turn(g, spr('s_snowball'), 0, 0, t * 9 + phase(s)); },
  icicle(g) { put(g, spr('s_icicle')); },
  snowroll(g, s, t) { const k = (s.r || 22) / 30; put(g, spr('s_roll' + (floor(t * (9 / max(0.35, k)) + phase(s)) & 7)), 0, 0, k); },
  fireball(g, s, t) { put(g, spr('s_fire' + (floor(t * 15 + phase(s)) & 3)), 0, 0, (s.r ? s.r / 9.6 : 1) * (1 + sin(t * 31) * 0.05)); },
  water(g, s, t) { if (s.wave || s.r > 14) put(g, spr('s_wave' + (floor(t * 9) & 1)), 0, 0, (s.r || 24) / 30, ((s.r || 24) / 30) * (1 + sin(t * 9) * 0.04)); else put(g, spr('s_water' + (floor(t * 12 + phase(s)) & 1))); },
  splinter(g, s, t) { if (Q) put(g, spr('s_streak'), -4, 0, 0.8, 0.6); put(g, spr('s_splinter'), 0, 0, 1, cos(t * 18 + phase(s)) < 0 ? -1 : 1); },
  saw(g, s, t) { turn(g, spr('s_saw'), 0, 0, t * 22); },
  heart(g, s, t) { const k = 1 + sin(t * 14 + phase(s)) * 0.1; turn(g, spr('s_heart'), 0, 0, -angleOf(g) + sin(t * 6 + phase(s)) * 0.2, k); },
  coin(g, s, t) { const c = cos(t * 13 + phase(s)); if (Q) put(g, spr('s_streak'), -2, 0, 0.8, 1); turn(g, spr('s_coin'), 0, 0, -angleOf(g), max(0.16, abs(c)), 1); },
  poopball(g, s, t) { put(g, spr('s_poop'), 0, 0, 1 + sin(t * 20) * 0.05, 1 - sin(t * 20) * 0.07); },
  word(g, s, t) { turn(g, spr('s_word'), 0, 0, -angleOf(g) + sin(t * 17 + phase(s)) * 0.16, 1 + sin(t * 23) * 0.05); },
  hook(g, s, t) {
    if (s.ox !== undefined) {                                                     // rope back to the pirate, sagging a little
      const a = -angleOf(g), c = cos(a), n = sin(a), x = s.ox * c - s.oy * n, y = s.ox * n + s.oy * c, mx = (x - 12) / 2, my = y / 2 + sin(t * 18) * 4;
      g.lineCap = 'round'; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(mx, my, x, y);
      g.strokeStyle = INK; g.lineWidth = 4.6; g.stroke(); g.strokeStyle = '#e6c48c'; g.lineWidth = 2.3; g.stroke();
    }
    put(g, spr('s_hook'), 0, 0, 1);
  },
};
export function drawShot(g, shot, t) { (SHOT[shot.k] || SHOT.egg)(g, shot, t); }

// ================================================================= ground zones
def('z_pile', 60, 56, (g) => {                                                     // three glorious tiers and a curl
  shape(g, (p) => { p.save(); p.translate(0, 7); splat(9, 17.5, 4, 0.5, 0.5)(p); p.restore(); }, '#86c814', { w: 2.2, ink: E.poop.i, rim: 0.14, rimW: 3 });
  const o = (hi) => ({ w: 2.4, ink: E.poop.i, side: 1, sx: 3.4, sy: 3.2, rim: 0.26, hi });
  shape(g, loop(-19, 4, -17.4, -3, -9, -6, 9, -6, 17.4, -3, 19, 4, 12, 9.6, 0, 11.2, -12, 9.6), E.poop.c, o([-9, -1.6, 5.4, 1.9, -0.25, 0.75]));
  shape(g, loop(-13.6, -5.5, -12, -12, -4, -14.4, 5, -14.4, 12, -11.6, 13.6, -5.5, 7, -1.4, 0, -0.4, -7, -1.4), '#b4f224', o([-6, -9.6, 3.9, 1.6, -0.25, 0.8]));
  shape(g, loop(-8.6, -13.4, -7.4, -19, 0, -21, 6.6, -19, 8.4, -13.4, 3.4, -10.4, -3.4, -10.4), '#bff52e', o([-3.4, -16.6, 2.5, 1.2, -0.25, 0.85]));
  shape(g, (p) => { p.moveTo(-4.8, -18.4); p.quadraticCurveTo(-5.4, -25, 0.6, -29); p.quadraticCurveTo(3.6, -30.8, 7, -28.4); p.quadraticCurveTo(3.6, -27.4, 4, -24.4); p.quadraticCurveTo(5.8, -20.6, 4.8, -18.4); p.quadraticCurveTo(0, -16, -4.8, -18.4); p.closePath(); }, '#caf93e', { w: 2.4, ink: E.poop.i, rim: 0, hi: [-1.2, -23, 1, 2.6, 0.35, 0.8] });
}, 0.5, 0.62);
for (let f = 0; f < 4; f++) def('z_stink' + f, 52, 30, (g) => {                    // wavy stink lines
  for (const [x, y, h, q] of [[-17, 4, 17, 0], [0, -2, 20, 1.6], [17, 4, 17, 3.1]]) {
    const w = (p) => { for (let i = 0; i <= 12; i++) { const a = i / 12; p[i ? 'lineTo' : 'moveTo'](x + sin(a * 6.6 + (f / 4) * TAU + q) * 3 * (0.4 + a), y + h * 0.5 - a * h); } };
    line(g, w, 4.4, alpha(E.poop.i, 0.85)); line(g, w, 2.1, '#dcff6a');
  }
});
def('z_char', 112, 112, (g) => { g.globalAlpha = 0.62; flat(g, splat(15, 42, 6, 0.3), '#3b2219'); g.globalAlpha = 0.6; flat(g, splat(11, 31, 9, 0.3), '#1d0f12'); g.globalAlpha = 0.9; flat(g, spray(16, 10, 40, 0.8, 2, 5), '#ff7a1a'); g.globalAlpha = 1; });
[[-0.7, 27], [-0.1, 31], [0.75, 26], [0.2, 23]].forEach(([s, h], f) => { def('flame' + f, 24, 38, (g) => { fire1(g, h, 15.5, s, 0, 0); if (f === 1 || f === 3) shape(g, lick(6, 4, -s, f === 1 ? -6 : 6.4, f === 1 ? -24 : -22), E.fire.c, { w: 1.5, ink: E.fire.i, rim: 0 }); }, 0.5, 0.9); });
def('z_mud', 116, 116, (g) => {
  shape(g, puddle(11, 47, 3, 0.1), '#8a5730', { w: 2.8, ink: '#3d2210', rim: 0.22, rimW: 5 });
  flat(g, puddle(9, 34, 8, 0.12), '#a87043');
  line(g, (p) => { let a = 0.5; p.moveTo(3 + cos(a) * 3, sin(a) * 2); for (let i = 0; i < 30; i++) { a += 0.34; const d = 3 + i * 0.78; p.lineTo(3 + cos(a) * d, sin(a) * d * 0.8); } }, 2.6, '#7a4a28');
  g.globalAlpha = 0.6; flat(g, ell(-20, -25, 13, 4.2, -0.62), '#ffe9cf'); flat(g, ell(-36, -8, 3.4, 2.2, -1), '#ffe9cf'); flat(g, ell(26, 26, 7, 2.4, -0.7), '#ffe9cf'); g.globalAlpha = 1;
});
const curl = (x, y, r, a0, turnBy = 1) => (p) => { for (let i = 0; i <= 14; i++) { const u = i / 14, a = a0 + u * 5.2 * turnBy, d = r * (1 - u * 0.8); p[i ? 'lineTo' : 'moveTo'](x + cos(a) * d, y + sin(a) * d); } };
for (const v of [0, 1]) def('z_gas' + v, 132, 132, (g) => {                        // two see-through layers that turn against each other
  if (!v) {
    const body = cloud(0, 0, 60, 9, 14);
    g.globalAlpha = 0.5; flat(g, body, '#b9ea2c'); g.globalAlpha = 0.9; g.lineJoin = 'round'; g.beginPath(); body(g); g.lineWidth = 3; g.strokeStyle = '#557f10'; g.stroke();
    g.globalAlpha = 0.5; flat(g, (p) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; p.moveTo(cos(a) * 47 + 5, sin(a) * 47); p.arc(cos(a) * 47, sin(a) * 47, 4.6 + (i % 3) * 1.6, 0, TAU); } }, '#eaff9c');
  } else {
    g.globalAlpha = 0.5; flat(g, cloud(0, 0, 41, 7, 5), '#ecff8f'); g.globalAlpha = 0.9;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, d = i % 2 ? 24 : 27; line(g, curl(cos(a) * d, sin(a) * d, 9.5 - (i % 2) * 2, a + 2, i % 2 ? -1 : 1), 2.6, '#6fa31a'); }
  }
  g.globalAlpha = 1;
});
def('z_slime', 60, 60, (g) => {
  g.globalAlpha = 0.8; shape(g, puddle(9, 23, 5, 0.12), '#bf9bff', { w: 2.2, ink: '#6a3fb0', rim: 0, clip: (q) => flat(q, puddle(9, 18.4, 5, 0.12), '#dcc8ff') }); g.globalAlpha = 1;
  line(g, (p) => p.arc(0, 0, 14.4, -2.8, -1.5), 4, '#ffffff'); line(g, (p) => p.arc(0, 0, 14.4, -1.15, -0.95), 4, '#ffffff'); line(g, (p) => p.arc(0, 0, 15, 0.5, 1.2), 2.2, 'rgba(255,255,255,.75)');
});
def('blob_mud', 20, 14, (g) => shape(g, (p) => { p.moveTo(-6.5, 3); p.quadraticCurveTo(-6, -5, 0, -5); p.quadraticCurveTo(6, -5, 6.5, 3); p.quadraticCurveTo(0, 5.6, -6.5, 3); p.closePath(); }, '#b98253', { w: 1.8, ink: '#3d2210', rim: 0, hi: [-2, -1.8, 2, 1.2, -0.4, 0.8] }));

// a surprise tunnel: seen straight from above like the holes of the map, but freshly dug
const lumps = (g, n, r0, r1, s0, s1, seed) => { const q = rnd(seed); for (let i = 0; i < n; i++) { const a = ((i + q() * 0.5) / n) * TAU, d = r0 + (r1 - r0) * q(), r = s0 + (s1 - s0) * q(); at(g, cos(a) * d, sin(a) * d, 0, 1, (k) => shape(k, puddle(7, r, i + seed, 0.13), ['#a8713d', '#8f5e33', '#bb844b'][i % 3], { w: 2, ink: DIRTI, rim: 0.16, rimW: 2.4, hi: [-r * 0.25, -r * 0.32, r * 0.36, r * 0.18, -0.4, 0.34] })); } };
def('z_soil', 96, 96, (g) => { g.globalAlpha = 0.28; flat(g, puddle(13, 37, 5, 0.1), '#2a1810'); g.globalAlpha = 1; flat(g, spray(17, 35, 44, 1.2, 2.9, 7), '#7a4f2a'); lumps(g, 15, 25.5, 29.5, 5.8, 8.8, 4); });
def('z_heap', 64, 64, (g) => { lumps(g, 9, 13, 17, 6, 8.6, 6); lumps(g, 5, 5, 8, 6.6, 8.8, 9); line(g, (p) => { p.moveTo(-7, 2); p.lineTo(-1, -2); p.lineTo(3, 3); p.lineTo(9, 0); p.moveTo(-1, -2); p.lineTo(-2, -9); }, 1.9, '#3a2113'); });
def('z_pit', 50, 50, (g) => shape(g, ell(0, 0, 21.6), '#84583a', { w: 2, rim: 0, clip: (k) => { flat(k, ell(-1.8, -2.4, 19.2, 18.8), '#4d2f22'); flat(k, ell(-3, -3.8, 15.4, 14.6), '#1f100e'); } }));
def('z_peek', 30, 18, (g) => { for (const m of [-1, 1]) { flat(g, ell(m * 5.4, 0, 4.6, 5.2), '#ffffff'); flat(g, ell(m * 5.4 + 1, 0.6, 2.2, 2.8), '#1c1118'); } });
const LANE = {}; let lanes = 0;
function laneRing(c) { if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) c = '#ff5d7a'; if (!LANE[c]) { if (lanes++ > 12) return LANE[Object.keys(LANE)[0]]; LANE[c] = bake(54, 54, (g) => { g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.8; g.strokeStyle = c; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(0, 0, 22.5, -2.8, -1.7); g.stroke(); }); } return LANE[c]; }

const FLAMES = {};                                                                   // sunflower layout, back to front
const flameSpots = (n) => FLAMES[n] || (FLAMES[n] = Array.from({ length: n }, (_, i) => { const d = 0.86 * sqrt((i + 0.35) / n), a = i * 2.39996 + 0.4; return [cos(a) * d, sin(a) * d, (i * 7) % 4]; }).sort((a, b) => a[1] - b[1]));
const seedOf = (z) => abs((z.x || 0) * 0.731 + (z.y || 0) * 1.377 + (z.id || 0));
const ZONE = {
  pile(g, z, t) {
    const l = clamp(z.left ?? 1, 0, 1), k = ((z.r || 18) / 17) * (0.42 + 0.58 * l), j = sin(t * 5 + seedOf(z)) * 0.035;
    put(g, spr('z_pile'), 0, 0, k * (1 + j), k * (1 - j));
    put(g, spr('z_stink' + (floor(t * 6 + seedOf(z)) & 3)), 0, -37 * k, k * 0.95);
    if (Q) for (let i = 0; i < 2; i++) { const a = t * (3.1 + i) + i * 3 + seedOf(z); put(g, spr('fly'), (cos(a) * 17 + sin(t * 9 + i) * 2) * k, (-13 + sin(a * 1.3) * 11) * k, 0.8); }
  },
  fire(g, z, t) {
    const r = z.r || 36, l = clamp(z.left ?? 1, 0, 1), on = min(1, l * 5), n = clamp(Math.round((r * r) / (Q > 1 ? 110 : Q ? 170 : 300)), 4, 18), S = flameSpots(n), o = seedOf(z);
    turn(g, spr('z_char'), 0, 0, o % 6, r / 48);
    const k = clamp(r / 40, 0.62, 1.05) * (0.35 + 0.65 * on);
    for (let i = 0; i < n; i++) { const [x, y, f] = S[i], b = sin(t * 7 + i * 2.4 + o); put(g, spr('flame' + ((floor(t * 10 + i * 1.3 + o) + f) & 3)), x * r, y * r + 6 * k, (i & 1 ? -1 : 1) * k * (0.88 + 0.12 * b), k * (0.86 + 0.18 * b)); }
  },
  mud(g, z, t) {
    const r = z.r || 40, l = clamp(z.left ?? 1, 0, 1), k = (r / 48) * (0.5 + 0.5 * min(1, l * 4)), o = seedOf(z);
    turn(g, spr('z_mud'), 0, 0, o % 6, k * (1 + sin(t * 2.4 + o) * 0.015));
    for (let i = 0; i < (Q ? 5 : 2); i++) {                                            // bubbles swell and pop, every third one lets out a healing plus
      const c = t * 0.75 + i * 0.37 + o, u = c - floor(c), h = floor(c) * 2.4 + i * 1.9, d = r * 0.62 * (0.35 + 0.65 * abs(sin(h * 3.7))), x = cos(h) * d, y = sin(h) * d;
      if (u < 0.72) put(g, spr('blob_mud'), x, y, k * 1.15 * sqrt(u / 0.72)); else if (u < 0.86) put(g, spr('ring_s'), x, y - 2, k * (0.5 + (u - 0.72) * 3));
      if (i % 3 === 0 && u > 0.6) { const v = (u - 0.6) / 0.4; put(g, spr('plus'), x, y - 6 - v * 20, k * 0.95 * sin(v * PI)); }
    }
  },
  cloud(g, z, t) {
    const r = z.r || 50, l = clamp(z.left ?? 1, 0, 1), k = (r / 60) * (0.55 + 0.45 * min(1, l * 4)), o = seedOf(z);
    turn(g, spr('z_gas0'), 0, 0, t * 0.35 + o, k * (1 + sin(t * 2.2 + o) * 0.035)); turn(g, spr('z_gas1'), 0, 0, -t * 0.6 + o, k * (1 + cos(t * 2.7 + o) * 0.06));
    if (Q) for (let i = 0; i < 3; i++) { const c = t * 0.6 + i * 0.33 + o, u = c - floor(c), h = floor(c) * 2.1 + i * 2.2; put(g, spr('bub_g'), cos(h) * r * 0.55, sin(h) * r * 0.5 - u * 16, sin(u * PI) * 0.95 * min(1, l * 4)); }
  },
  tunnel(g, z, t) {
    const k = (z.r || 26) / 26, o = clamp(z.open ?? 1, 0, 1), l = clamp(z.left ?? 1, 0, 1), s = seedOf(z), a0 = g.globalAlpha, ring = laneRing(z.c);
    if (o < 1) {                                                                        // something is digging: trembling, cracks, a growing heap, hopping clods
      const e = o * (2 - o), j = 0.5 + o * 1.3; turn(g, spr('d_crack'), 0, 0, s % 6, k * (0.12 + 0.42 * e));
      g.globalAlpha = a0 * (0.5 + 0.4 * sin(t * 13)); put(g, ring, 0, 0, k * (0.7 + 0.5 * e)); g.globalAlpha = a0; put(g, spr('z_heap'), sin(t * 61 + s) * j, cos(t * 53 + s) * j, k * (0.3 + 0.65 * e) * (1 + sin(t * 24) * 0.05 * (0.5 + o)));
      for (let i = 0; i < (Q ? 6 : 3); i++) { const a = i * 1.07 + s, d = (19 + (i % 3) * 5) * (0.55 + 0.45 * e), h = abs(sin(t * (7 + i * 0.7) + i * 2)); put(g, spr(i & 1 ? 'clod1' : 'clod0'), cos(a) * d * k, sin(a) * d * k - h * (4 + 12 * o) * k, 0.8 * k * min(1, 0.3 + o * 3)); }
      return;
    }
    const e = l * (2 - l), w = l < 1 ? sin(t * 57) * 1.5 : 0; g.globalAlpha = a0 * min(1, l * 5); put(g, spr('z_soil'), w, 0, k * (0.78 + 0.22 * e)); put(g, spr('z_pit'), w, 0, k * (0.25 + 0.75 * e)); put(g, ring, w, 0, k * (0.25 + 0.75 * e));
    if (l < 1) { put(g, spr('z_heap'), -w, 0, k * (1 - l) * 1.05); for (let i = 0; i < 4; i++) { const a = i * 1.6 + s, d = 27 * (1 - ((t * 1.7 + i * 0.25) % 1)); put(g, spr('clod1'), cos(a) * d * k, sin(a) * d * k, 0.8 * k); } }
    else { const u = (t * 0.42 + s) % 1; if (u < 0.45) { const b = u > 0.2 && u < 0.24 ? 0.12 : min(1, u * 14, (0.45 - u) * 14); put(g, spr('z_peek'), sin(t * 2.3) * 3 - 2, -1, k * 0.86, k * 0.86 * b); } }   // who is down there?
    g.globalAlpha = a0;
  },
  slime(g, z, t) { const l = clamp(z.left ?? 1, 0, 1); turn(g, spr('z_slime'), 0, 0, seedOf(z) % 6, ((z.r || 20) / 21) * (0.4 + 0.6 * min(1, l * 3)) * (1 + sin(t * 3 + seedOf(z)) * 0.02)); },
};
export function drawZone(g, zone, t) { (ZONE[zone.k] || ZONE.slime)(g, zone, t); }

// ================================================================= status overlays (r = 10 worm, scaled)
for (let f = 0; f < 4; f++) def('st_burn' + f, 34, 34, (g) => { const s = [-0.7, 0.3, 0.8, -0.2][f], h = [0, 3, -1, 2][f]; fire1(g, 14 + h, 9, -s, -7, 1); fire1(g, 13 - h, 9, s, 7.4, 1.4); fire1(g, 20 + h * 0.8, 11.5, s, 0.4, 3); }, 0.5, 0.82);
def('st_ice', 40, 38, (g) => {                                                      // block of ice, see-through
  g.globalAlpha = 0.66; flat(g, rrect(-16, -14.6, 32, 29.6, 6), '#aee9ff'); g.globalAlpha = 1;
  g.globalAlpha = 0.8; flat(g, poly(-16, -8, -10, -14.6, 7, -14.6, 1, -8.6), '#ffffff'); g.globalAlpha = 0.5; flat(g, poly(-13.4, -4, -9.4, -4, -9.4, 11, -13.4, 11), '#ffffff'); flat(g, poly(9.6, -14, 16, -9, 16, 9, 10.6, 14.6, 9, 4), '#5fbfe8'); g.globalAlpha = 1;
  g.lineJoin = 'round'; g.beginPath(); rrect(-16, -14.6, 32, 29.6, 6)(g); g.lineWidth = 2.3; g.strokeStyle = '#1f5d92'; g.stroke();
  line(g, (p) => { p.moveTo(3, -4); p.lineTo(6.6, 1.4); p.lineTo(3.6, 5.6); p.moveTo(6.6, 1.4); p.lineTo(10.6, 2.4); }, 1.4, '#ffffff');
});
def('st_yolk', 34, 34, (g) => { shape(g, puddle(8, 11.6, 12, 0.16), '#fffdf6', { w: 1.9, ink: '#8a6a4a', rim: 0.08, rimW: 2 }); shape(g, ell(0.6, -0.4, 5.6, 5.2), '#ffb81a', { w: 1.6, ink: '#b86a00', rim: 0, hi: [-1.4, -2.2, 2, 1.3, -0.4, 0.95] }); });
def('st_silk', 48, 48, (g) => {                                                     // silk bubble with threads
  g.globalAlpha = 0.24; flat(g, ell(0, 0, 18.6), '#fff8e2'); g.globalAlpha = 1;
  g.beginPath(); g.arc(0, 0, 18.6, 0, TAU); g.lineWidth = 5.4; g.strokeStyle = '#8a6a4a'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#fff4d6'; g.stroke();
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; line(g, (p) => { p.moveTo(cos(a) * 21, sin(a) * 21); p.quadraticCurveTo(cos(a + 0.2) * 17, sin(a + 0.2) * 17, cos(a + 0.36) * 16, sin(a + 0.36) * 16); }, 1.5, '#d9b98a'); }
});
def('st_mark', 48, 48, (g) => { const f = (p) => { p.arc(0, 0, 15.4, 0, TAU); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; p.moveTo(cos(a) * 9.6, sin(a) * 9.6); p.lineTo(cos(a) * 21, sin(a) * 21); } }; line(g, f, 6); line(g, f, 3, '#ff3b30'); g.lineWidth = 1; g.strokeStyle = '#ffd0c8'; g.beginPath(); g.arc(0, 0, 15.4, 3.4, 4.8); g.stroke(); });
def('st_frost', 34, 34, (g) => { const c = (p) => { for (let i = 0; i < 3; i++) { const a = -2.5 + i * 0.95; p.moveTo(cos(a) * 9, sin(a) * 9); p.lineTo(cos(a) * 14.6, sin(a) * 14.6); } }; g.globalAlpha = 0.5; flat(g, ell(0, 0, 11.4, 10.6), '#bfeeff'); g.globalAlpha = 1; line(g, (p) => p.arc(0, 0, 11.4, -2.9, -0.9), 3.8, '#3f8fc4'); line(g, (p) => p.arc(0, 0, 11.4, -2.9, -0.9), 1.9, '#ffffff'); for (const [x, y, s] of [[-7.6, -9, 3], [-1.8, -11.8, 3.8], [4.6, -10, 2.8]]) shape(g, ell(x, y, s, s * 0.86), '#ffffff', { w: 1.5, ink: '#3f8fc4', rim: 0 }); });
def('st_acid', 28, 24, (g) => { shape(g, splat(7, 7.4, 9, 0.5), E.poop.c, { w: 1.8, ink: E.poop.i, rim: 0, hi: [-2, -2.4, 2.2, 1.3, -0.4, 0.8] }); });
def('st_drip', 10, 14, (g) => shape(g, (p) => { p.moveTo(0, -5.4); p.quadraticCurveTo(4.4, 0.4, 3.2, 3); p.quadraticCurveTo(0, 6.4, -3.2, 3); p.quadraticCurveTo(-4.4, 0.4, 0, -5.4); p.closePath(); }, '#7fd0ff', { w: 1.7, ink: E.water.i, rim: 0, hi: [-0.9, 1.2, 0.9, 1.4, 0.2, 0.95] }));
def('st_wet', 30, 26, (g) => { g.globalAlpha = 0.4; flat(g, ell(0, 0, 10.8, 10.2), '#5cc0ff'); g.globalAlpha = 1; line(g, (p) => p.arc(0, 0, 9.4, -2.7, -1.5), 2.2, '#ffffff'); line(g, (p) => p.arc(0, 0, 9.4, -1.2, -1), 2.2, '#ffffff'); });

const fr = (v) => v - floor(v);
export function drawStatus(g, w, t) {
  const r = w.r || 10, k = r / 10, o = (w.id || 0) * 0.61, lo = Q === 0, big = min(k, 1.9), a0 = g.globalAlpha;   // big worms get bigger, not huge, icons
  if (w.wet && !w.frozen) {
    put(g, spr('st_wet'), 0, 0, k);
    for (let i = 0; i < (lo ? 1 : 3); i++) { const u = fr(t * 1.3 + i * 0.37 + o); put(g, spr('st_drip'), (i - 1) * r * 0.95 + r * 0.1, -r * 0.5 + u * r * 1.7, big * (u < 0.2 ? u * 5 : u > 0.8 ? (1 - u) * 5 : 1) * 0.95); }
  }
  if (w.chill && !w.frozen) {
    g.globalAlpha = a0 * (w.chill === true ? 1 : clamp(0.45 + w.chill * 0.55, 0, 1)); put(g, spr('st_frost'), 0, 0, k); g.globalAlpha = a0;
    if (!lo) { const u = fr(t * 0.7 + o); put(g, spr('flake'), sin(t * 3 + o) * r * 0.7, -r * 0.9 - u * r, big * 0.62 * sin(u * PI)); }
  }
  if (w.acid) {
    put(g, spr('st_acid'), -r * 0.16, 0, k * (1 + sin(t * 9 + o) * 0.05));
    for (let i = 0; i < (lo ? 1 : 3); i++) { const u = fr(t * 1.1 + i * 0.34 + o); put(g, spr('bub_g'), (i - 1) * r * 0.62 + sin(t * 5 + i) * r * 0.12, -r * 0.2 - u * r * 1.5, big * 0.72 * sin(min(1, u * 1.15) * PI)); }
  }
  if (w.yolk) put(g, spr('st_yolk'), 0, -r * 0.12, k * 0.98, k * (0.96 + sin(t * 6 + o) * 0.03));
  if (w.burn) { const f = floor(t * 11 + o * 9) & 3; put(g, spr('st_burn' + f), 0, -r * 0.05, k * 0.94); }
  if (w.frozen) put(g, spr('st_ice'), 0, 0, k * 0.98);
  if (w.shield) turn(g, spr('st_silk'), 0, 0, t * 1.4 + o, k * (0.92 + sin(t * 4 + o) * 0.03));
  if (w.charm) for (let i = 0; i < (lo ? 1 : 3); i++) { const u = fr(t * 0.85 + i * 0.33 + o); put(g, spr('heart'), sin(t * 4 + i * 2.1) * r * 0.5 + (i - 1) * r * 0.5, -r * 0.6 - u * r * 1.9, big * 0.88 * sin(min(1, u * 1.2) * PI) + 0.01); }
  if (w.stun) for (let i = 0; i < (lo ? 2 : 3); i++) { const a = t * 5.4 + (i * TAU) / 3 + o; put(g, spr('star'), cos(a) * r * 1.15, -r * 1.02 + sin(a) * r * 0.42, big * (0.78 + sin(a) * 0.2)); }
  if (w.marked) turn(g, spr('st_mark'), 0, 0, t * 1.6, k * (0.94 + sin(t * 8) * 0.07));
}

// ================================================================= beams
const DASH = [9, 13], NODASH = [];
const hash = (i, s) => { const v = sin(i * 127.1 + s * 311.7) * 43758.5453; return (v - floor(v)) * 2 - 1; };
function boltPath(g, pts, n, s, forks) {
  let c = 0; g.beginPath(); if (!forks) g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n; i++) {
    const ax = pts[i - 1][0], ay = pts[i - 1][1], bx = pts[i][0], by = pts[i][1], dx = bx - ax, dy = by - ay, d = sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d, m = clamp(floor(d / 12), 2, 12), am = min(11, d * 0.16);
    for (let j = 1; j < m; j++) {
      const u = (j + hash(++c, s) * 0.34) / m, o = ((j & 1 ? 1 : -1) * 0.35 + hash(c + 50, s) * 0.75) * am, x = ax + dx * u - uy * o, y = ay + dy * u + ux * o;
      if (!forks) g.lineTo(x, y);
      else if (j % 3 === 1) { const q = o > 0 ? 1 : -1, f = 7 + 6 * abs(hash(c + 9, s)); g.moveTo(x, y); g.lineTo(x + ux * f * 0.5 - uy * f * q, y + uy * f * 0.5 + ux * f * q); g.lineTo(x + ux * f * 1.6 - uy * f * 1.2 * q, y + uy * f * 1.6 + ux * f * 1.2 * q); g.lineTo(x + ux * f * 1.9 - uy * f * 2.2 * q, y + uy * f * 1.9 + ux * f * 2.2 * q); }
    }
    if (!forks) g.lineTo(bx, by);
  }
}
const zapStroke = (g, w) => { g.strokeStyle = E.zap.i; g.lineWidth = 9.6 * w; g.stroke(); g.strokeStyle = '#8a5cff'; g.lineWidth = 7 * w; g.stroke(); g.strokeStyle = '#ffe62e'; g.lineWidth = 4.8 * w; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.9 * w; g.stroke(); };
export function drawBeam(g, pts, k, life = 1) {
  const n = pts.length; if (n < 2 || !(life > 0)) return;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  if (k === 'water') {                                                               // pressure hose
    const w = 0.35 + 0.65 * min(1, life * 1.6), a = pts[0], b = pts[n - 1];
    g.beginPath(); g.moveTo(a[0], a[1]);
    for (let i = 1; i < n; i++) { const p = pts[i - 1], q = pts[i], dx = q[0] - p[0], dy = q[1] - p[1], s = sin(life * 26 + i) * 0.05; g.quadraticCurveTo((p[0] + q[0]) / 2 - dy * s, (p[1] + q[1]) / 2 + dx * s, q[0], q[1]); }
    g.strokeStyle = E.water.i; g.lineWidth = 15 * w; g.stroke(); g.strokeStyle = '#45b6ff'; g.lineWidth = 11 * w; g.stroke(); g.strokeStyle = '#a9e4ff'; g.lineWidth = 6 * w; g.stroke();
    g.setLineDash(DASH); g.lineDashOffset = life * 160; g.strokeStyle = '#ffffff'; g.lineWidth = 2.6 * w; g.stroke(); g.setLineDash(NODASH);
    turn(g, spr('burst_water'), b[0], b[1], life * 9, 0.34 * w + 0.06);
    if (Q) for (let i = 0; i < 4; i++) { const h = hash(i, floor(life * 12)), d = 9 + 9 * abs(hash(i + 9, floor(life * 12))); put(g, spr('dot_water'), b[0] + cos(h * 3.1) * d, b[1] + sin(h * 3.1) * d, 0.9 * w); }
  } else {                                                                           // lightning, re-rolled about 20 times a second
    const s = floor(life * 9), w = 0.3 + 0.7 * life;
    if (Q) { boltPath(g, pts, n, s, 1); zapStroke(g, w * 0.62); }
    boltPath(g, pts, n, s, 0); zapStroke(g, w);
    for (let i = 1; i < n; i++) turn(g, spr('burst_zap'), pts[i][0], pts[i][1], s * 1.3 + i, 0.32 * w + 0.05);
  }
  g.restore();
}

// ================================================================= ground marks (drawn for a radius of 40)
const gloss = (g, a, ...L) => { g.globalAlpha = a; for (const l of L) flat(g, ell(...l), '#ffffff'); g.globalAlpha = 1; };
def('d_yolk', 128, 128, (g) => { shape(g, (p) => { splat(11, 33, 4, 0.72)(p); spray(5, 52, 58, 1.6, 3.4, 6)(p); }, '#fffdf4', { w: 2.4, ink: '#a08268', rim: 0.07, rimW: 4 }); shape(g, puddle(9, 17, 2, 0.1), '#ffbe1a', { w: 2.2, ink: '#b86a00', rim: 0.12, rimW: 3 }); flat(g, spray(6, 22, 34, 1.4, 3, 9), '#ffbe1a'); gloss(g, 0.9, [-5, -6.6, 5, 2.6, -0.5], [2.4, -9.4, 1.4, 1.1, 0]); });
for (const [n, c, l, i, sd] of [['poop', '#9bdf18', '#c9f54a', E.poop.i, 3], ['sewer', '#7f9a35', '#a9bd58', '#28330f', 8], ['mud', '#8a5730', '#ab7446', '#3d2210', 5], ['cream', '#ffe6ee', '#ffd76a', '#b06a86', 12]])
  def('d_' + n, 128, 128, (g) => { shape(g, (p) => { splat(10, 31, sd, 0.8)(p); spray(6, 51, 59, 1.6, 3.8, sd + 2)(p); }, c, { w: 2.5, ink: i, rim: 0.12, rimW: 4 }); flat(g, puddle(8, 20, sd + 1, 0.16), l); gloss(g, 0.8, [-11, -13, 7, 2.6, -0.6], [-19, -4, 2, 1.6, 0]); });
def('d_water', 116, 116, (g) => { g.globalAlpha = 0.72; shape(g, (p) => { puddle(10, 41, 6, 0.12)(p); spray(4, 49, 54, 1.6, 3.2, 4)(p); }, '#55baf5', { w: 2.2, ink: '#2a78bd', rim: 0, clip: (q) => flat(q, puddle(10, 33, 6, 0.12), '#8ad6ff') }); g.globalAlpha = 1; line(g, (p) => p.arc(0, 0, 25, -2.7, -1.4), 3.4, 'rgba(255,255,255,.9)'); line(g, (p) => p.arc(0, 0, 25, -1.1, -0.9), 3.4, 'rgba(255,255,255,.9)'); line(g, (p) => p.arc(2, 2, 14, 0.3, 1.5), 2, 'rgba(255,255,255,.6)'); });
def('d_ice', 124, 124, (g) => { g.globalAlpha = 0.86; shape(g, spikes(10, 55, 37, 12), '#c4ecfb', { w: 2.4, ink: '#4f9fd0', rim: 0, clip: (q) => { flat(q, spikes(10, 43, 28, 12), '#e4f8ff'); } }); g.globalAlpha = 1; line(g, (p) => { const q = rnd(4); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + q(); p.moveTo(cos(a) * 3, sin(a) * 3); p.lineTo(cos(a + 0.2) * 17, sin(a + 0.2) * 17); p.lineTo(cos(a) * 31, sin(a) * 31); p.moveTo(cos(a + 0.2) * 17, sin(a + 0.2) * 17); p.lineTo(cos(a + 0.6) * 25, sin(a + 0.6) * 25); } }, 1.6, '#86c6e6'); gloss(g, 0.95, [-17, -20, 9, 2.6, -0.7], [19, 16, 6, 1.8, -0.7]); });
const scorch = (rimC, hot) => (g) => { g.globalAlpha = 0.5; flat(g, spikes(17, 56, 36, 7), '#3b2219'); g.globalAlpha = 0.62; flat(g, spikes(14, 42, 26, 3), '#22131a'); g.globalAlpha = 0.9; flat(g, spray(15, 12, 44, 0.9, 2.3, 8), hot); g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeStyle = rimC; g.beginPath(); puddle(12, 27, 5, 0.1)(g); g.stroke(); g.globalAlpha = 1; };
def('d_scorch', 120, 120, scorch('#7a3b1c', '#ff7a1a')); def('d_scorchg', 120, 120, scorch('#6f9a1a', '#c8ff3a')); def('d_scorchv', 120, 120, scorch('#8a3cc0', '#ff7ff0'));
def('d_crater', 120, 120, (g) => { shape(g, (p) => { splat(12, 38, 9, 0.4)(p); spray(6, 50, 56, 1.6, 3.4, 3)(p); }, '#b07c49', { w: 2.4, ink: DIRTI, rim: 0.12, rimW: 4 }); shape(g, puddle(10, 26, 4, 0.1), '#6d4526', { w: 2.2, ink: DIRTI, rim: 0.3, rimW: 5 }); flat(g, puddle(9, 15, 7, 0.12), '#4a2d19'); line(g, (p) => p.arc(0, 0, 32, 0.4, 2.2), 2, '#d9a86e'); });
const cracks = (n, L, w0, seed) => (g) => {                                            // tapered splits that run out from the middle
  const q = rnd(seed);
  const run = (x, y, a, k, w) => {
    const P = [[x, y, a]]; for (let j = 0; j < k; j++) { a += (q() - 0.5) * 1.25; const d = L * (0.7 + q() * 0.6); x += cos(a) * d; y += sin(a) * d; P.push([x, y, a]); if (w > 2.4 && j === 1) run(x, y, a + (q() > 0.5 ? 0.9 : -0.9), 2, w * 0.55); }
    P.forEach(([u, v, b], j) => { const m = w * (1 - j / k); g[j ? 'lineTo' : 'moveTo'](u + sin(b) * m, v - cos(b) * m); });
    for (let j = k - 1; j >= 0; j--) { const [u, v, b] = P[j], m = w * (1 - j / k); g.lineTo(u - sin(b) * m, v + cos(b) * m); }
    g.closePath();
  };
  for (let i = 0; i < n; i++) { const a = ((i + q() * 0.55) / n) * TAU; run(cos(a) * 5, sin(a) * 5, a, 3 + floor(q() * 2.4), w0); }
};
def('d_crack', 176, 176, (g) => { g.lineJoin = 'round'; const f = cracks(9, 14.5, 4.2, 23); g.beginPath(); f(g); g.lineWidth = 5; g.strokeStyle = '#dcae74'; g.stroke(); flat(g, f, '#3a2113'); shape(g, puddle(9, 12, 3, 0.2), '#2a170f', { w: 2, ink: '#3a2113', rim: 0 }); });
def('d_mound', 78, 84, (g) => {                                                       // a bird was eaten here: the worms plant their flag
  const lump = (x, y, r, c, sd) => shape(g, puddle(8, r, sd, 0.1, 0.82), c, { w: 2.4, ink: DIRTI, rim: 0.16, rimW: 3, hi: [-r * 0.28, -r * 0.34, r * 0.34, r * 0.17, -0.4, 0.28] }), put1 = (x, y, r, c, sd) => at(g, x, y, 0, 1, () => lump(x, y, r, c, sd));
  put1(-20, 7, 11, '#8f5e33', 2); put1(20, 8, 11, '#8f5e33', 5); put1(-9, -1, 13, '#a06c3c', 7); put1(10, 0, 12.6, '#9a6737', 9);
  tube(g, (p) => { p.moveTo(1, 2); p.lineTo(4, -44); }, '#e8c48a', 2.6, { w: 3.4 });
  shape(g, (p) => { p.moveTo(4.6, -44); p.quadraticCurveTo(13, -50, 20, -43); p.quadraticCurveTo(26, -38, 32, -42); p.lineTo(30.6, -24); p.quadraticCurveTo(24, -20, 18, -25); p.quadraticCurveTo(11, -30, 3.8, -25.4); p.closePath(); }, '#ff6f95', { w: 2.4, rim: 0.12, rimW: 2.4 });
  line(g, (p) => { p.moveTo(9, -33); p.quadraticCurveTo(12.4, -40, 16, -34.6); p.quadraticCurveTo(19.4, -28.6, 22.6, -33.6); p.lineTo(24.4, -36.4); }, 5.2); line(g, (p) => { p.moveTo(9, -33); p.quadraticCurveTo(12.4, -40, 16, -34.6); p.quadraticCurveTo(19.4, -28.6, 22.6, -33.6); p.lineTo(24.4, -36.4); }, 2.6, '#fff4e0');
  put1(-1, 9, 14, '#ad7743', 4); put1(-13, 14, 7.6, '#8a5a33', 6); put1(15, 14.6, 8, '#a06c3c', 8); put1(29, 15, 4.4, '#8a5a33', 3); put1(-29, 15.6, 4, '#a06c3c', 1);
}, 0.46, 0.7);
def('d_hole', 60, 44, (g) => { shape(g, (p) => { p.ellipse(0, 0, 24, 15, 0, 0, TAU); }, '#a06c3c', { w: 2.6, ink: DIRTI, rim: 0.18, rimW: 3 }); shape(g, (p) => { p.ellipse(0, 0.6, 16.4, 9, 0, 0, TAU); }, '#3a2113', { w: 2, ink: DIRTI, rim: 0 }); });
def('d_zap', 124, 124, (g) => { const q = rnd(31), f = (p) => { for (let i = 0; i < 8; i++) { let a = ((i + q() * 0.5) / 8) * TAU, x = 0, y = 0; p.moveTo(0, 0); for (let j = 0; j < 4; j++) { a += (q() - 0.5) * 1.3; const d = 9 + q() * 5; x += cos(a) * d; y += sin(a) * d; p.lineTo(x, y); if (j === 1 || j === 2) { p.lineTo(x + cos(a + 0.9) * 8, y + sin(a + 0.9) * 8); p.moveTo(x, y); } } } }; g.lineCap = 'round'; g.beginPath(); f(g); g.globalAlpha = 0.6; g.lineWidth = 6; g.strokeStyle = '#4b2a1a'; g.stroke(); g.globalAlpha = 0.95; g.lineWidth = 2; g.strokeStyle = '#ffd23f'; g.stroke(); g.globalAlpha = 1; });
def('d_scram', 120, 120, (g) => { const q = rnd(14); for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 9 * sqrt(i), k = 5.4 + q() * 4.6; shape(g, cloud(cos(a) * d * 1.25, sin(a) * d * 1.1, k + 2.4, 5, i + 2), i % 4 === 3 ? '#fff6d8' : '#ffd84a', { w: 2, ink: '#a5650a', rim: 0.12, rimW: 2.4, hi: [cos(a) * d * 1.25 - 1.6, sin(a) * d * 1.1 - 2.4, 2.6, 1.5, -0.4, 0.7] }); } });

// ================================================================= props: the joke object of every combo and of the big moments
const G = (c, i, o = {}) => [c, { w: 2.6, ink: i || INK, side: 1, sx: 4, sy: 4, rim: 0.22, ...o }];
def('h_methane', 84, 84, (g) => {                                                     // mushroom cloud, gas on top
  shape(g, cloud(0, 31, 24, 9, 5, 0.4), ...G('#ff9a2e', E.fire.i));
  shape(g, (p) => { p.moveTo(-10, 32); p.quadraticCurveTo(-4, 13, -9, -3); p.lineTo(9, -3); p.quadraticCurveTo(4, 13, 10, 32); p.quadraticCurveTo(0, 37, -10, 32); p.closePath(); }, ...G('#ffd83d', E.fire.i));
  shape(g, cloud(0, 1, 25, 10, 3, 0.42), ...G('#ff7a1a', E.fire.i));
  shape(g, cloud(0, -15, 32, 9, 8, 0.76), ...G('#a8ea1c', E.poop.i, { sx: 7, sy: 7, rim: 0.26, hi: [-11, -26, 10, 4.6, -0.4, 0.65] }));
  line(g, curl(9, -14, 8, 1), 2.4, '#5f9c0c'); line(g, curl(-11, -9, 6, 2, -1), 2.2, '#5f9c0c');
});
def('h_sewer', 88, 90, (g) => {                                                       // geyser with a flying manhole cover
  const w = G('#8fae3c', '#26300f'), t = (f) => tube(g, f, '#8fae3c', 9.5, { ink: '#26300f', w: 5 });
  t((p) => { p.moveTo(-4, 4); p.quadraticCurveTo(-13, -18, -29, 7); }); t((p) => { p.moveTo(4, 4); p.quadraticCurveTo(13, -18, 29, 9); });
  shape(g, cloud(0, 35, 27, 10, 4, 0.36), ...w);
  shape(g, (p) => { p.moveTo(-13, 36); p.quadraticCurveTo(-6, 14, -11, -12); p.lineTo(11, -12); p.quadraticCurveTo(6, 14, 13, 36); p.quadraticCurveTo(0, 41, -13, 36); p.closePath(); }, ...w);
  line(g, (p) => { p.moveTo(-3, 28); p.quadraticCurveTo(0, 8, -3, -4); p.moveTo(4, 32); p.quadraticCurveTo(3, 20, 4, 12); }, 2.4, '#d5ea8c');
  at(g, 0, -19, -0.2, 1, (k) => { shape(k, ell(0, 4, 23, 8.6), '#565b6c', { rim: 0 }); shape(k, ell(0, 0, 23, 8.6), '#a3a9ba', { rim: 0.14, rimW: 3 }); line(k, (p) => { for (let i = -2; i <= 2; i++) { p.moveTo(i * 7 - 1.4, -3); p.lineTo(i * 7 + 1.4, 3); } }, 2.6, '#565b6c'); });
  for (const [x, y, r] of [[-34, -8, 3], [35, -10, 3.6], [-22, -34, 2.6], [25, -37, 2.8]]) shape(g, ell(x, y, r), '#b7d45c', { w: 1.9, ink: '#26300f', rim: 0 });
});
def('h_popsicle', 66, 94, (g) => at(g, 0, -2, 0.13, 1, (k) => {                        // do not lick
  shape(k, rrect(-4.8, 14, 9.6, 30, 4.6), ...G('#f0c98d', INK, { sx: 2, sy: 1 }));
  const o = (hi) => G(E.poop.c, E.poop.i, { sx: 4, rim: 0.24, hi });
  shape(k, loop(-21, 12, -20, 3, -10, -1, 10, -1, 20, 3, 21, 12, 12, 20, -12, 20), ...o()); shape(k, loop(-16.6, -3, -14.6, -11, -6, -14.6, 6, -14.6, 14.6, -11, 16.6, -3, 9, 2.6, -9, 2.6), ...o()); shape(k, loop(-11, -16, -8.6, -24, 0, -28, 2, -38, 8, -35, 8.6, -25, 11, -16, 5, -10.4, -5, -10.4), ...o());
  shape(k, (p) => { p.moveTo(1, -37); p.quadraticCurveTo(7.4, -38.6, 9.4, -26); p.quadraticCurveTo(12, -20, 11, -15); p.quadraticCurveTo(9, -10, 6, -14); p.quadraticCurveTo(4, -9, 1, -14); p.quadraticCurveTo(-2, -4, -5, -13); p.quadraticCurveTo(-9, -9, -11, -15); p.quadraticCurveTo(-11, -22, -6, -26); p.quadraticCurveTo(-1, -28, 1, -37); p.closePath(); }, '#d6f5ff', { w: 2.2, ink: E.ice.i, rim: 0, hi: [-4, -20, 2, 4, 0.4, 0.95] });
  for (const [x, y, h] of [[-13, 0, 9], [-3, 2, 6], [11, 1, 10], [-15, 19, 11], [2, 20, 8], [15, 18, 9]]) shape(k, poly(x - 3, y - 2, x + 3, y - 2, x, y + h), '#d6f5ff', { w: 1.8, ink: E.ice.i, rim: 0 });
}));
def('h_gasspark', 84, 78, (g) => {
  shape(g, cloud(0, -7, 36, 8, 6, 0.72), ...G('#c3ef4e', E.poop.i, { sx: 7, sy: 7, hi: [-14, -21, 9, 4, -0.4, 0.7] })); line(g, curl(-15, -3, 8, 2), 2.5, '#6fa31a'); line(g, curl(19, -9, 7, 0.4, -1), 2.5, '#6fa31a');
  shape(g, bolt(2.9, 1, 9), '#ffe62e', { w: 3, ink: '#33147a', rim: 0, hi: [5, -9, 2, 8, 0.45, 0.9] });
});
def('h_rotten', 78, 92, (g) => {                                                      // hatched too late
  const w = (x, h, q) => { const f = (p) => { for (let i = 0; i <= 12; i++) { const a = i / 12; p[i ? 'lineTo' : 'moveTo'](x + sin(a * 6.6 + q) * 3.4, -23 - a * h); } }; line(g, f, 5.4, E.poop.i); line(g, f, 2.6, '#dcff6a'); }; w(-17, 15, 0); w(0, 20, 1.6); w(17, 15, 3);
  shape(g, loop(0, -22, 15, -8, 22, 14, 15, 32, 0, 38, -15, 32, -22, 14, -15, -8), ...G('#cfd4a4', '#3c4420', { sx: 6, sy: 6, rim: 0.28, hi: [-9, 2, 3.6, 6.6, 0.35, 0.6] }));
  for (const [x, y, r] of [[-10, 24, 3], [9, 27, 2.4], [13, 17, 1.8]]) flat(g, ell(x, y, r), '#8d9a4e');
  shape(g, poly(-20.4, 6, -13, 12, -8, 5, -2, 13, 4, 4, 10, 12, 20.4, 5, 17, -4, 9, -1, 4, -8, -2, 0, -8, -6, -13, 1, -18, -3), '#3a4416', { w: 2.2, ink: '#3c4420', rim: 0 });
  shape(g, (p) => { p.moveTo(-15, 7); p.quadraticCurveTo(-7, 0, 0, 5); p.quadraticCurveTo(8, 0, 16, 6); p.quadraticCurveTo(17, 18, 13, 20); p.quadraticCurveTo(9.6, 20, 9, 12); p.quadraticCurveTo(5, 10, 3, 14); p.quadraticCurveTo(3, 30, -1, 30.6); p.quadraticCurveTo(-5, 30, -5, 14); p.quadraticCurveTo(-9, 10, -12, 13); p.quadraticCurveTo(-15, 12, -15, 7); p.closePath(); }, '#b8ee24', { w: 2.2, ink: E.poop.i, rim: 0, hi: [-1.4, 18, 1.2, 5, 0, 0.7] });
});
def('h_fried', 92, 80, (g) => {
  at(g, 18, 14, 0.62, 1, (k) => { shape(k, rrect(2, -5.4, 30, 10.8, 5), ...G('#5a5168', INK, { sx: 2, sy: 3 })); flat(k, ell(26, 0, 2.2), INK); });
  shape(g, ell(-8, -4, 30, 28), ...G('#3f3a4c', INK, { sx: 3, sy: 4, rim: 0.34 })); shape(g, ell(-8, -4, 24.6, 22.8), '#5f576f', { w: 2, rim: 0.2, rimW: 3 });
  shape(g, loop(12, -6, 8, 8, -4, 9, -13, 15, -24, 8, -26, -5, -20, -17, -7, -14, 4, -21), '#fffdf4', { w: 2.2, ink: '#b0885c', side: 1, sx: 3, sy: 3, rim: 0.12 });
  shape(g, ell(-8, -5, 9.4, 8.8), '#ffb81a', { w: 2.1, ink: '#b86a00', side: 1, sx: 2.4, sy: 2.4, rim: 0.18, hi: [-11, -8.6, 3.2, 2, -0.5, 0.95] });
});
def('h_steam', 92, 88, (g) => {                                                       // bathtub with a duck
  for (const x of [-22, 22]) shape(g, loop(x - 4.6, 26, x + 4.6, 26, x + (x > 0 ? 6 : 2), 36, x - (x > 0 ? 2 : 6), 36), ...G('#ffc531', INK, { sx: 1.6, sy: 1.6 }));
  shape(g, cloud(0, -3, 28, 10, 9, 0.44), '#ffffff', { w: 2.4, ink: '#5f93bd', rim: 0 });
  at(g, 9, -13, 0, 1, (k) => { shape(k, loop(-14, 2, -16, -5, -9, -3, 2, -6, 10, -2, 10, 7, 0, 11, -11, 9), ...G('#ffd93a', INK, { sx: 2, sy: 2 })); shape(k, ell(6, -11, 8.6, 8.2), ...G('#ffd93a', INK, { sx: 2, sy: 2, hi: [3, -15, 2.4, 1.5, -0.4, 0.8] })); shape(k, loop(12.4, -11, 19.6, -10, 19, -6.6, 12, -7), '#ff8a1f', { w: 2, rim: 0 }); flat(k, ell(8.6, -12.6, 1.9, 2.4), '#1c1118'); flat(k, ell(9.2, -13.6, 0.8), '#fff'); });
  shape(g, cloud(-14, -2, 11, 7, 4, 0.7), '#ffffff', { w: 2.2, ink: '#5f93bd', rim: 0 }); shape(g, cloud(1, 0, 9, 7, 6, 0.7), '#ffffff', { w: 2.2, ink: '#5f93bd', rim: 0 }); shape(g, cloud(21, 0, 10, 7, 8, 0.7), '#ffffff', { w: 2.2, ink: '#5f93bd', rim: 0 });
  shape(g, (p) => { p.moveTo(-33, 4); p.quadraticCurveTo(-32, 29, -16, 30); p.lineTo(16, 30); p.quadraticCurveTo(32, 29, 33, 4); p.closePath(); }, ...G('#ff9ec4', INK, { sx: 6, sy: 6, rim: 0.2, hi: [-20, 14, 3, 7, 0.2, 0.6] }));
  shape(g, rrect(-38, 0, 76, 8, 4), ...G('#ffd3e4', INK, { sx: 1, sy: 2, rim: 0.12 }));
});
def('h_meltdown', 84, 92, (g) => {                                                    // ice cube on fire
  shape(g, (p) => { p.save(); p.translate(0, 34); puddle(10, 34, 4, 0.1, 0.26)(p); p.restore(); }, '#7fd0ff', { w: 2.4, ink: E.water.i, rim: 0 });
  fire1(g, 32, 21, -0.5, -13, -7); fire1(g, 34, 21, 0.6, 14, -7); fire1(g, 44, 26, 0.1, 0, -5);
  shape(g, loop(-24, -9, 0, -13, 24, -9, 27, 10, 25, 29, 18, 27, 12, 33, 5, 28, -3, 34, -10, 28, -19, 32, -26, 26, -27, 8), ...G('#bdeeff', E.ice.i, { sx: 7, sy: 7, rim: 0.2 }));
  flat(g, loop(-20, -5, 0, -9, 20, -5, 14, 1, -14, 2), '#f2fcff'); flat(g, rrect(-20, 6, 5, 16, 2.4), '#ffffff'); line(g, (p) => { p.moveTo(6, 4); p.lineTo(1, 12); p.lineTo(8, 17); p.lineTo(4, 25); p.moveTo(8, 17); p.lineTo(16, 15); }, 2.2, '#5aa9d6');
});
def('h_plasma', 88, 88, (g) => {
  shape(g, spikes(14, 41, 27, 17), '#8a2be2', { w: 2.8, ink: '#2b0d52', rim: 0 }); shape(g, puddle(12, 26, 3, 0.05), '#ff4fd8', { w: 2, ink: '#5b1a9a', rim: 0 }); flat(g, puddle(11, 18.6, 5, 0.06), '#ffa9f4'); flat(g, puddle(10, 11.4, 6, 0.06), '#ffffff');
  line(g, (p) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; p.moveTo(cos(a) * 12, sin(a) * 12); p.lineTo(cos(a + 0.24) * 19, sin(a + 0.24) * 19); p.lineTo(cos(a - 0.05) * 23, sin(a - 0.05) * 23); p.lineTo(cos(a + 0.2) * 31, sin(a + 0.2) * 31); } }, 2.4, '#ffffff');
});
def('h_frozen', 88, 90, (g) => {                                                      // crystal cluster
  const c = (x, h, w, r) => at(g, x, 30, r, 1, (k) => { shape(k, poly(-w, 6, -w, -h * 0.72, -w * 0.1, -h, w, -h * 0.66, w, 6), '#a9e3fb', { w: 2.6, ink: E.ice.i, rim: 0 }); flat(k, poly(-w + 1.4, 5, -w + 1.4, -h * 0.71, -w * 0.12, -h + 3, -w * 0.12, 5), '#e8faff'); flat(k, poly(w * 0.45, 5, w * 0.45, -h * 0.78, w - 1.4, -h * 0.65, w - 1.4, 5), '#6fc3ea'); });
  c(-24, 32, 6.4, -0.62); c(24, 34, 6.4, 0.6); c(-13, 50, 8, -0.27); c(14, 48, 8, 0.29); c(0, 66, 10.4, 0.02);
  shape(g, cloud(0, 34, 31, 10, 7, 0.34), '#ffffff', { w: 2.5, ink: '#4f97c9', side: 1, sx: 4, sy: 3, rim: 0.12 });
});
def('h_conduct', 88, 96, (g) => {                                                     // lightning strikes the bath water
  shape(g, (p) => { p.save(); p.translate(0, 35); splat(11, 25, 6, 0.6, 0.36)(p); p.restore(); }, '#45b6ff', { w: 2.6, ink: E.water.i, rim: 0 }); flat(g, ell(0, 35, 18, 6), '#c9f1ff');
  shape(g, bolt(3.9, 0, -3), '#ffe62e', { w: 3.2, ink: '#33147a', rim: 0, hi: [6.4, -26, 3, 10, 0.45, 0.95] }); flat(g, poly(-14, 1.4, -1.4, 1.4, -3, 7, -6.6, 7), '#ffb51f');
  for (const m of [-1, 1]) shape(g, loop(m * 21, 31, m * 24, 16, m * 34, 9, m * 31, 20, m * 32, 32), '#6cc8ff', { w: 2.3, ink: E.water.i, rim: 0 });
});
def('h_poached', 90, 86, (g) => {                                                     // pot with an egg in it
  for (const m of [-1, 1]) shape(g, rrect(m > 0 ? 27 : -39, 4, 12, 7, 3.4), ...G('#5a5168', INK, { sx: 1.4, sy: 1.6 }));
  shape(g, (p) => { p.moveTo(-29, -4); p.lineTo(-26, 26); p.quadraticCurveTo(-25, 33, -17, 33); p.lineTo(17, 33); p.quadraticCurveTo(25, 33, 26, 26); p.lineTo(29, -4); p.closePath(); }, ...G('#e8465a', INK, { sx: 7, sy: 5, rim: 0.24, hi: [-18, 12, 3.4, 9, 0.06, 0.55] }));
  shape(g, ell(0, -4, 31, 10.5), '#ffb3bd', { w: 2.6, rim: 0 }); shape(g, ell(0, -3.4, 26, 7.6), '#55baf5', { w: 2, rim: 0 });
  shape(g, loop(-17, -7, -14, -17, -4, -21, 7, -21, 16, -15, 18, -6, 10, -1, -8, -0.6), '#ffffff', { w: 2.3, ink: '#8a7a9a', side: 1, sx: 3, sy: 3, rim: 0.12 }); shape(g, ell(2, -14, 8.6, 6.4), '#ffb81a', { w: 2, ink: '#b86a00', rim: 0.12, rimW: 2, hi: [-0.6, -16.6, 3, 1.6, -0.3, 0.95] });
  for (const [x, y, r] of [[-21, -5, 3.4], [22, -4, 3], [-15, -28, 3.6], [18, -29, 4.4], [4, -34, 2.8]]) { shape(g, ell(x, y, r), '#d9f4ff', { w: 1.8, ink: '#3d86c6', rim: 0, hi: [x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.24, 0, 1] }); }
});
def('h_superconduct', 92, 86, (g) => at(g, 0, 0, -0.42, 1, (k) => {                    // unplugged
  tube(k, (p) => { p.moveTo(-18, 0); p.bezierCurveTo(-32, 0, -28, 17, -39, 13); }, '#5b5f74', 6, { w: 4.6 });
  for (const y of [-8, 8]) shape(k, rrect(12, y - 3, 17, 6, 2), '#dfe8f2', { w: 2.3, rim: 0.12, rimW: 2 });
  shape(k, loop(-20, 0, -17, -10, -5, -16, 10, -17, 14, -12, 14, 12, 10, 17, -5, 16, -17, 10), ...G('#7a6cff', '#160a3a', { rim: 0.2, hi: [-3, -9, 7, 2.6, -0.1, 0.55] }));
  shape(k, (p) => { p.moveTo(13, -14); p.lineTo(4, -18); p.lineTo(-9, -15.6); p.quadraticCurveTo(-8, -6, -5.4, -9); p.quadraticCurveTo(-3, -1, 0.4, -9); p.quadraticCurveTo(4, -4, 6, -8); p.quadraticCurveTo(9, 1, 13.6, -7); p.closePath(); }, '#d6f7ff', { w: 2, ink: E.ice.i, rim: 0 });
  shape(k, bolt(1.1, 36, -13), '#4df0ff', { w: 2.2, ink: '#1b1a6e', rim: 0 }); at(k, 35, 13, 1.2, 1, (q) => shape(q, bolt(0.9), '#4df0ff', { w: 2.2, ink: '#1b1a6e', rim: 0 }));
}));
def('h_froyolk', 76, 94, (g) => {                                                     // frozen yolkgurt
  tube(g, (p) => { p.moveTo(17, 4); p.lineTo(27, -24); }, '#7fd0ff', 5, { w: 4.4 }); shape(g, ell(28.4, -29, 5, 7.4, 0.36), '#7fd0ff', { w: 2.3, rim: 0 });
  shape(g, loop(-24, 5, -22, -5, -11, -8, 11, -8, 22, -5, 24, 5, 13, 11, -13, 11), ...G('#fff3cf', '#a5702a', { sx: 4, rim: 0.12 })); shape(g, loop(-18, -8, -16, -17, -7, -20, 7, -20, 16, -17, 18, -8, 9, -4, -9, -4), ...G('#fff3cf', '#a5702a', { sx: 4, rim: 0.12 })); shape(g, loop(-12, -20, -9, -29, 0, -33, 5, -42, 9, -32, 12, -20, 5, -16, -5, -16), ...G('#fffbe6', '#a5702a', { sx: 3, rim: 0.12 }));
  shape(g, (p) => { p.moveTo(-10, -25); p.quadraticCurveTo(-4, -34, 3, -38); p.quadraticCurveTo(11, -33, 11, -23); p.quadraticCurveTo(10, -17, 7, -22); p.quadraticCurveTo(5, -10, 1, -20); p.quadraticCurveTo(-3, -12, -5, -21); p.quadraticCurveTo(-9, -18, -10, -25); p.closePath(); }, '#ffb81a', { w: 2, ink: '#a85f00', rim: 0, hi: [-2, -29, 2, 3, 0.6, 0.85] });
  for (const [x, y, a, c] of [[-15, -1, 0.5, '#ff5d9a'], [-4, 3, -0.6, '#3aa0ff'], [9, 0, 0.9, '#9b6bff'], [17, -1, -0.3, '#ff5d9a'], [-11, -12, 0.2, '#3ec96b'], [10, -13, -0.8, '#ff5d9a']]) at(g, x, y, a, 1, (k) => shape(k, rrect(-3, -1.3, 6, 2.6, 1.3), c, { w: 0, rim: 0 }));
  shape(g, (p) => { p.moveTo(-26, 5); p.lineTo(-18, 38); p.quadraticCurveTo(0, 44, 18, 38); p.lineTo(26, 5); p.quadraticCurveTo(0, 13, -26, 5); p.closePath(); }, ...G('#ff7fb8', INK, { sx: 6, sy: 3, clip: (q) => { q.fillStyle = '#ffffff'; for (let i = -2; i < 3; i++) { q.beginPath(); q.moveTo(i * 11 - 2.6, 4); q.lineTo(i * 11 + 2.6, 4); q.lineTo(i * 7.6 + 2, 44); q.lineTo(i * 7.6 - 2, 44); q.fill(); } } }));
});
def('h_scrambled', 92, 84, (g) => {                                                   // whisk at full speed
  at(g, 9, -12, 0.62, 1, (k) => { shape(k, rrect(-4.4, -33, 8.8, 24, 4.4), ...G('#e8465a', INK, { sx: 2, sy: 1 })); for (const w of [13, 7.6, 1.6]) { const f = (p) => { p.moveTo(-2.4, -10); p.bezierCurveTo(-w * 1.5, 4, -w, 24, 0, 25); p.bezierCurveTo(w, 24, w * 1.5, 4, 2.4, -10); }; line(k, f, 4.8); line(k, f, 2.2, '#e9eef5'); } });
  const L = [[-23, 18, 12], [21, 19, 12.4], [-12, 26, 11], [11, 27, 11.4], [-1, 17, 14], [-32, 28, 6.6], [32, 28, 6]]; L.forEach(([x, y, r], i) => shape(g, cloud(x, y, r, 6, i + 3, 0.84), ...G(i % 3 === 2 ? '#fff3c4' : '#ffd84a', '#8a5200', { sx: 3, sy: 3, rim: 0.18, hi: [x - r * 0.3, y - r * 0.36, r * 0.3, r * 0.16, -0.4, 0.8] })));
});
def('h_rooster', 124, 124, (g) => {                                                   // the wake-up call
  shape(g, star(0, 0, 18, 58, 46, 0.1), '#ffd83d', { w: 2.8, rim: 0 }); flat(g, ell(0, 0, 42), '#ffef9e');
  shape(g, loop(-30, 50, -34, 24, -24, 2, -10, -14, 8, -12, 12, 4, 18, 28, 18, 52), ...G('#f0793a', INK, { sx: 6, sy: 4 })); for (const [x, y] of [[-22, 28], [-8, 34], [6, 30], [-16, 12], [-2, 16]]) line(g, (p) => { p.moveTo(x - 5, y); p.quadraticCurveTo(x, y + 7, x + 5, y); }, 2.4, '#b04a1c');
  shape(g, loop(-20, -20, -28, -34, -18, -38, -18, -50, -6, -45, 0, -56, 8, -44, 18, -48, 15, -32, 6, -22), ...G('#e8323c', INK, { rim: 0.2, hi: [-9, -40, 3, 5, 0.3, 0.45] }));
  shape(g, loop(-18, -14, -16, -30, 2, -35, 17, -27, 18, -10, 6, 0, -10, -1), ...G('#f79a4c', INK, { hi: [-6, -26, 6, 3, -0.4, 0.5] }));
  shape(g, loop(8, -1, 15, 0, 17, 12, 11, 18, 6, 10), ...G('#e8323c', INK, { sx: 2, sy: 2 }));
  shape(g, poly(14, -22, 41, -31, 17, -13), ...G('#ffc83d', INK, { sx: 1, sy: 2 })); shape(g, poly(14, -10, 37, 3, 11, -2), ...G('#ffb02e', INK, { sx: 1, sy: 2 })); shape(g, poly(15, -14, 28, -12, 15, -7.4), '#a32036', { w: 0, rim: 0 });
  g.beginPath(); g.arc(3, -20, 7, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); line(g, (p) => { p.arc(3.4, -17.4, 4, PI * 1.12, PI * 1.88); }, 2.6);
});
for (const v of [0, 1]) def('h_shell' + v, 72, 56, (g) => { const z = [-28, 0, -19, 9, -11, 0, -3, 9, 5, 0, 13, 9, 21, 0, 28, 6], m = v ? 1 : -1; shape(g, (p) => { p.moveTo(z[0], z[1] * 1 + (v ? -4 : -4)); for (let i = 2; i < z.length; i += 2) p.lineTo(z[i], z[i + 1] - 4); if (v) { p.quadraticCurveTo(26, 25, 0, 25.6); p.quadraticCurveTo(-27, 25, z[0], z[1] - 4); } else { p.quadraticCurveTo(22, -26, 0, -26.6); p.quadraticCurveTo(-23, -26, z[0], z[1] - 4); } p.closePath(); }, ...G('#fff6e2', INK, { sx: 5, sy: 5, rim: 0.18 })); for (const [x, y, r] of v ? [[-13, 14, 4], [7, 17, 3.4], [16, 11, 2.6]] : [[-10, -15, 3.6], [6, -18, 3], [14, -11, 3.6]]) flat(g, ell(x, y, r, r * 0.86), '#7fd98a'); void m; });
def('h_bag', 72, 84, (g) => {                                                         // the Worm Bank pays out
  shape(g, loop(-10, -20, -18, -33, -6, -29, 0, -36, 7, -29, 18, -33, 10, -20), ...G('#c08a4a', INK, { sx: 2, sy: 2 }));
  shape(g, loop(-9, -19, -26, 2, -30, 22, -18, 35, 0, 37, 18, 35, 30, 22, 26, 2, 9, -19), ...G('#d9a25c', INK, { sx: 7, sy: 6, rim: 0.24, hi: [-15, 6, 4, 9, 0.5, 0.4] })); tube(g, (p) => { p.moveTo(-10, -19.6); p.quadraticCurveTo(0, -16, 10, -19.6); }, '#7a4a28', 4, { w: 4 });
  const f = (p) => { p.moveTo(7, 2.6); p.bezierCurveTo(3, -3, -9, -1, -7.4, 6); p.bezierCurveTo(-6, 12, 8, 9, 7.6, 17); p.bezierCurveTo(7, 24, -5, 24, -8.4, 18.6); p.moveTo(0, -5); p.lineTo(0, 27); }; line(g, f, 7.4, '#1f5a28'); line(g, f, 3.8, '#8ff07a');
});
def('h_clock', 84, 88, (g) => {                                                       // alarm clock
  for (const m of [-1, 1]) { shape(g, ell(m * 19, -28, 11, 8.6, m * 0.6), ...G('#ffc531', INK, { sx: 2, sy: 2 })); tube(g, (p) => { p.moveTo(m * 15, 24); p.lineTo(m * 22, 35); }, '#5a5168', 5, { w: 4.4 }); } shape(g, rrect(-3, -38, 6, 10, 2.4), '#5a5168', { rim: 0 });
  shape(g, ell(0, 0, 30), ...G('#e8323c', INK, { sx: 5, sy: 5 })); shape(g, ell(0, 0, 22.6), '#fffdf4', { w: 2.4, rim: 0.08, rimW: 3 }); line(g, (p) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; p.moveTo(cos(a) * 18.6, sin(a) * 18.6); p.lineTo(cos(a) * (i % 3 ? 17 : 14.6), sin(a) * (i % 3 ? 17 : 14.6)); } }, 2.4); line(g, (p) => { p.moveTo(-4, 5); p.lineTo(0, 0); p.lineTo(0, -14); p.moveTo(0, 0); p.lineTo(-6, -9); }, 3.6); flat(g, ell(0, 0, 3), '#e8323c');
});
def('h_heart', 92, 86, (g) => { shape(g, heart(0, 2, 31), ...G('#ff5b8f', '#7a1238', { w: 3, sx: 7, sy: 6, rim: 0.2, hi: [-17, -13, 8, 5, -0.6, 0.75] })); });
for (const f of [0, 1]) def('h_flyer' + f, 88, 74, (g) => {                           // one of the flock, seen from above, flying to +x
  const s = f ? 0.62 : 1; mirror(g, (k) => { shape(k, (p) => { p.moveTo(10, 5); p.quadraticCurveTo(9, 20 * s, 0, 33 * s); p.quadraticCurveTo(-6, 34 * s, -9, 30 * s); p.lineTo(-10, 24 * s); p.lineTo(-15, 23 * s); p.lineTo(-14, 16 * s); p.lineTo(-18, 13 * s); p.quadraticCurveTo(-15, 7, -12, 4); p.closePath(); }, '#8fa3bd', { w: 2.5, rim: 0.14, rimW: 3 }); line(k, (p) => { p.moveTo(-6, 28 * s); p.lineTo(-2, 18 * s); p.moveTo(-12, 20 * s); p.lineTo(-6, 12 * s); }, 2, '#4b5a72'); });
  shape(g, loop(-14, 0, -30, -8, -33, 0, -30, 8), '#5f7089', { w: 2.3, rim: 0 }); shape(g, loop(20, 0, 12, 8.6, -6, 9.4, -20, 0, -6, -9.4, 12, -8.6), '#a9bbd2', { w: 2.5, rim: 0.16, rimW: 3 }); shape(g, poly(30, -3, 38, 0, 30, 3), '#ffb02e', { w: 2, rim: 0 }); shape(g, ell(24, 0, 9, 8), '#7f93ad', { w: 2.4, rim: 0.12, rimW: 2 }); mirror(g, (k) => { flat(k, ell(27, 4.6, 3), '#ffffff'); flat(k, ell(28, 4.6, 1.6), INK); });
});

const WIG = '#f2839b', WIGD = '#d95a7c', crater = (g, y, k = 1) => { shape(g, ell(0, y + 2, 37 * k, 12.6 * k), ...G('#a8713d', DIRTI, { sx: 3, sy: 3 })); shape(g, ell(0, y, 26 * k, 8 * k), '#24130f', { w: 2.2, ink: DIRTI, rim: 0 }); };
const rimLumps = (g, y) => { for (const [x, d, r, i] of [[-27, 3, 6.4, 0], [27, 4, 6, 1], [-16, 8, 7.4, 2], [16, 9, 7.6, 0], [0, 11, 8, 1]]) at(g, x, y + d, 0, 1, (k) => shape(k, puddle(7, r, i + 4, 0.12, 0.86), ['#b27a42', '#96633a', '#a8713d'][i], ...[{ w: 2.2, ink: DIRTI, rim: 0.16, rimW: 2.4, hi: [-r * 0.25, -r * 0.3, r * 0.36, r * 0.17, -0.4, 0.35] }])); };
def('h_surprise', 96, 108, (g) => {                                                   // guess who
  crater(g, 34); tube(g, (p) => { p.moveTo(1, 35); p.quadraticCurveTo(-9, 20, 1, 2); }, WIG, 21, { w: 5.2 }); for (const y of [27, 18]) line(g, (p) => { p.moveTo(-14, y); p.quadraticCurveTo(-4, y + 5, 7, y); }, 2.3, WIGD);
  at(g, 0, -17, -0.2, 1, (k) => { shape(k, poly(-11.5, 2, 0, -27, 11.5, 2), ...G('#ffd23f', INK, { sx: 2, sy: 1, clip: (q) => { q.fillStyle = '#3aa0ff'; for (const y of [-20, -8, 4]) { q.save(); q.translate(0, y); q.rotate(-0.3); q.fillRect(-20, -2.6, 40, 5.2); q.restore(); } } })); shape(k, cloud(0, -28, 5.6, 6, 3), '#ff5d7a', { w: 2.1, rim: 0 }); });
  shape(g, ell(3, -4, 18, 16), ...G(WIG, INK, { sx: 4, sy: 4, hi: [-6, -11, 5, 3, -0.4, 0.55] })); for (const m of [-1, 1]) { shape(g, ell(4 + m * 7, -7, 6.4, 7.4), '#ffffff', { w: 2, rim: 0 }); flat(g, ell(4 + m * 6, -6.4, 2.8, 3.5), '#1c1118'); flat(g, ell(4 + m * 6 + 0.9, -8, 1.1), '#ffffff'); }
  shape(g, (p) => { p.moveTo(-6, 2.6); p.quadraticCurveTo(4, 5.4, 14, 2.6); p.quadraticCurveTo(12, 11, 4, 11); p.quadraticCurveTo(-4, 11, -6, 2.6); p.closePath(); }, '#7d1f35', { w: 2, rim: 0, clip: (q) => flat(q, ell(4, 11, 5.4, 3.6), '#ff7f95') }); rimLumps(g, 34);
  for (const [x, y, a, c] of [[-34, -14, 0.5, 0], [-27, -34, -0.7, 2], [33, -20, 1, 1], [37, 4, -0.4, 3], [24, -39, 0.3, 4], [-38, 8, 0.9, 5]]) at(g, x, y, a, 1, (k) => shape(k, rrect(-4.6, -2.4, 9.2, 4.8, 2), PAPER[c], { w: 1.7, rim: 0 }));
});
def('h_rage', 100, 84, (g) => {                                                       // somebody took it personally
  for (const m of [-1, 1]) { shape(g, cloud(m * 35, -4, 9.4, 6, 4), '#ffffff', { w: 2.3, ink: '#5a5168', rim: 0.1, rimW: 2 }); shape(g, cloud(m * 42, -17, 5.6, 5, 7), '#ffffff', { w: 2, ink: '#5a5168', rim: 0 }); }
  shape(g, ell(0, 3, 30, 28), ...G('#ff5a4a', '#4a0f16', { sx: 6, sy: 6, hi: [-12, -14, 8, 4, -0.5, 0.5] })); flip(g, (k) => { shape(k, ell(10.6, 0, 8.4, 8.6), '#ffffff', { w: 2.2, rim: 0 }); flat(k, ell(7.4, 2, 3.1), INK); shape(k, poly(1, -2.4, 21, -14, 23, -7, 3, 4), '#7a1420', { w: 2, ink: '#4a0f16', rim: 0 }); });
  shape(g, rrect(-14, 13, 28, 11, 4.6), '#ffffff', { w: 2.5, rim: 0 }); line(g, (p) => { for (const x of [-7, 0, 7]) { p.moveTo(x, 13); p.lineTo(x, 24); } p.moveTo(-14, 18.5); p.lineTo(14, 18.5); }, 1.8);
});
def('h_burrow', 96, 88, (g) => {                                                      // and gone
  crater(g, 24, 1.04); const b = (p) => { p.moveTo(-1, 26); p.bezierCurveTo(-6, 6, 15, 2, 7, -18); }; tube(g, b, WIG, 20, { w: 5.2 }); shape(g, ell(6, -19, 8.6, 7.4, -0.3), WIGD, { w: 2.3, rim: 0.12, rimW: 2 }); for (const [x, y, a] of [[-2, 14, 0.5], [3, 3, 0.4], [6, -8, 0]]) at(g, x, y, a, 1, (k) => line(k, (p) => { p.moveTo(-9, -1); p.quadraticCurveTo(0, 3, 9, -1); }, 2.2, WIGD)); rimLumps(g, 24);
  for (const [x, y, r] of [[-28, -8, 5], [-18, -24, 3.6], [30, -12, 5.2], [25, -29, 3.4], [-37, 4, 3], [39, 2, 3]]) shape(g, ell(x, y, r, r * 0.86), '#a06c3c', { w: 2, ink: DIRTI, rim: 0.14, rimW: 1.6 }); line(g, (p) => { p.moveTo(-9, -32); p.quadraticCurveTo(-13, -26, -9, -20); p.moveTo(20, -34); p.quadraticCurveTo(25, -28, 21, -22); }, 2.2, '#ffffff');
});

// ================================================================= light, rings, streaks and the last props
const WIDE = [17, 11, 7, 4.2, 2.4];                                                  // a shock ring gets thinner while it grows: five frames, radius 40
const RINGC = { w: ['#ffffff', '#7f8da6'], gold: ['#ffe14a', '#a34a08'], acid: ['#c9f54a', '#3f6a10'], water: ['#a9e6ff', '#1f6fc0'], fire: ['#ffb02e', '#8a2410'], violet: ['#ff9af4', '#4b1a8a'], pink: ['#ffb9d4', '#a83a6e'], dust: ['#f0d6ac', '#7a4f2a'] };
for (const n in RINGC) WIDE.forEach((w, i) => def(`ring_${n}${i}`, 86, 86, (g) => { const [c, e] = RINGC[n]; g.globalAlpha = 0.95; g.beginPath(); g.arc(0, 0, 40 - w / 2, 0, TAU); g.lineWidth = w + 2.4; g.strokeStyle = e; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.globalAlpha = 1; }, 0.5, 0.5, 1.5));
def('rays', 200, 200, (g) => { const k = g.createRadialGradient(0, 0, 10, 0, 0, 98); k.addColorStop(0, 'rgba(255,250,200,.95)'); k.addColorStop(0.45, 'rgba(255,238,140,.6)'); k.addColorStop(1, 'rgba(255,232,120,0)'); g.fillStyle = k; g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, w = i % 2 ? 0.09 : 0.15, l = i % 2 ? 84 : 98; g.moveTo(0, 0); g.lineTo(cos(a - w) * l, sin(a - w) * l); g.lineTo(cos(a + w) * l, sin(a + w) * l); g.closePath(); } g.fill(); }, 0.5, 0.5, 1);
def('spot', 2400, 2400, (g) => { const k = g.createRadialGradient(0, 0, 70, 0, 0, 430); k.addColorStop(0, 'rgba(22,8,40,0)'); k.addColorStop(0.35, 'rgba(22,8,40,.5)'); k.addColorStop(1, 'rgba(22,8,40,1)'); g.fillStyle = k; g.fillRect(-1300, -1300, 2600, 2600); }, 0.5, 0.5, 0.1);   // everything dark but the star of the show
def('shade', 64, 44, (g) => { g.globalAlpha = 0.26; flat(g, ell(0, 0, 30, 20), '#180e22'); g.globalAlpha = 1; }, 0.5, 0.5, 1);
def('spark', 12, 12, (g) => shape(g, star(0, 0, 4, 5, 1.7), '#fff6b0', { w: 1.3, ink: '#ff7a1a', rim: 0 }));
def('seed', 20, 12, (g) => shape(g, loop(7, 0, 1, 4, -6, 2.4, -6, -2.4, 1, -4), '#3b3340', { w: 1.7, rim: 0, clip: (q) => { q.strokeStyle = '#f5ecd8'; q.lineWidth = 1.5; for (const y of [-2, 0.4, 2.6]) { q.beginPath(); q.moveTo(-7, y * 0.8); q.quadraticCurveTo(0, y * 1.5, 7, 0); q.stroke(); } } }));
def('d_scuff', 64, 56, (g) => {                                                       // tracks and scratches of somebody who did not want to be eaten
  const foot = (x, y, a) => at(g, x, y, a, 1, (k) => line(k, (p) => { p.moveTo(-5, 0); p.lineTo(6.5, 0); p.moveTo(-1, 0); p.lineTo(4, -5.4); p.moveTo(-1, 0); p.lineTo(4, 5.4); }, 3, '#5d3b20'));
  foot(-16, -10, -0.5); foot(9, -18, 0.4); foot(18, 6, 2.4); foot(-4, 13, -2.2); foot(-22, 10, 1.2);
  for (const [x, y, a] of [[2, -3, 0.3], [-10, 2, -0.5]]) at(g, x, y, a, 1, (k) => line(k, (p) => { for (let i = -1; i < 2; i++) { p.moveTo(-8, i * 4); p.quadraticCurveTo(0, i * 4 - 2, 8, i * 4); } }, 2, '#5d3b20'));
});
def('ghost', 62, 64, (g) => {                                                         // gone to a better nest
  flip(g, (k) => shape(k, loop(9, -2, 16, -12, 27, -14, 26, -7, 22, -4, 23, 0, 18, 2, 17, 5, 10, 6), '#ffffff', { w: 2, ink: '#6b7fae', rim: 0.08, rimW: 2 }));
  shape(g, loop(0, -18, 10.5, -9, 14, 5, 9, 15, 0, 18, -9, 15, -14, 5, -10.5, -9), '#f3faff', { w: 2.2, ink: '#6b7fae', side: true, sx: 3, sy: 3, rim: 0.12, hi: [-5, -6, 2.6, 4, 0.4, 0.95] });
  line(g, (p) => { p.arc(-5, 1, 2.6, 0.2, PI - 0.2); p.moveTo(7.4, 1.4); p.arc(5, 1, 2.6, 0.2, PI - 0.2); }, 1.9, '#33406b');
  shape(g, loop(-2.6, 6, 0, 4.6, 2.6, 6, 0, 9.4), '#ffb02e', { w: 1.5, ink: '#8a5200', rim: 0 });
  g.beginPath(); g.ellipse(0, -25, 9.6, 3.6, 0, 0, TAU); g.lineWidth = 5; g.strokeStyle = '#a8742a'; g.stroke(); g.lineWidth = 2.7; g.strokeStyle = '#ffe45a'; g.stroke();
}, 0.5, 0.56);
const TINT = { hen: 'gold', pigeon: 'acid', woodpecker: 'red', hummingbird: 'zap', owl: 'brown', goose: 'white', dove: 'pink', penguin: 'ice', firehawk: 'fire', pelican: 'water', magpie: 'night', parrot: 'green' };
const HALO = { gold: 'gold', acid: 'acid', red: 'fire', zap: 'violet', brown: 'dust', white: 'w', pink: 'pink', ice: 'water', fire: 'fire', water: 'water', night: 'violet', green: 'acid', plasma: 'violet' };   // burst palette -> ring colour
for (const n in BURST) def('trail_' + n, 124, 26, (g) => { const [a, b, c, i] = BURST[n], t = (L, r) => (p) => { p.moveTo(-L, 0); p.quadraticCurveTo(-L * 0.3, -r, 0, -r); p.arc(0, 0, r, -PI / 2, PI / 2); p.quadraticCurveTo(-L * 0.3, r, -L, 0); p.closePath(); }; shape(g, t(108, 9.5), a, { w: 2.6, ink: i, rim: 0 }); flat(g, t(80, 6.4), b); flat(g, t(46, 3.4), c); }, 0.89, 0.5, 2);

// ================================================================= words
// Comic lettering: every letter a little tilted on a gentle arc, two flat tones, fat ink outline with a drop.
function letters(g, lines, size, c1, c2, ink, arc) {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const P = [], n = lines.length;
  lines.forEach((s, r) => {
    const gap = size * 0.03, half = (g.measureText(s).width + s.length * gap) / 2; let x = -half, i = 0;
    for (const ch of s) { const w = g.measureText(ch).width + gap, m = x + w / 2, u = m / (half || 1); P.push([ch, m, (r - (n - 1) / 2) * size * 0.92 + size * 0.36 + (u * u - 0.36) * half * arc, u * arc * 2 + (arc ? (i++ % 2 ? 0.035 : -0.035) : 0)]); x += w; }
  });
  const each = (f) => { for (const [ch, x, y, a] of P) { g.save(); g.translate(x, y); g.rotate(a); f(ch); g.restore(); } };
  g.strokeStyle = ink; g.lineWidth = size * 0.31; each((ch) => g.strokeText(ch, 0, size * 0.1)); each((ch) => g.strokeText(ch, 0, 0));
  const k = g.createLinearGradient(0, -size * 0.72, 0, 0); k.addColorStop(0, c1); k.addColorStop(0.5, c1); k.addColorStop(0.5, c2); k.addColorStop(1, c2);
  g.fillStyle = k; each((ch) => g.fillText(ch, 0, 0));
}
let ruler = null;
const wide = (s, size) => { ruler ||= mk(8, 8).getContext('2d'); ruler.font = `${size}px ${FONT}`; return ruler.measureText(s).width + s.length * size * 0.03; };
const box = (lines, size, arc) => { const w = max(...lines.map((s) => wide(s, size))); return [w + size * 0.62, lines.length * size * 0.92 + size * 0.5 + w * arc * 0.5]; };
const WORD = {                                                                        // id: lines, size, top tone, bottom tone, ink, arc
  surprise: [['SURPRISE!'], 36, '#ffffff', '#ffb3c6', '#4a1420', 0.1], honk: [['HONK!'], 24, '#ffffff', '#ffd9a0', INK, 0.14],
  loan: [['WORM BANK', 'LOAN!'], 30, '#e6ffb0', '#7fdc6c', '#17451c', 0.1], rage: [['RAGE!'], 42, '#ffe45a', '#ff5a3c', '#4a0f16', 0.12],
  sic: [["SIC 'EM!"], 30, '#ffe45a', '#ff7a5c', '#4a0f16', 0.12], burp: [['BURP!'], 36, '#ffe9cf', '#d9a25c', DIRTI, 0.12], dig: [['BURROW!'], 36, '#ffe9cf', '#d9a25c', DIRTI, 0.12], hug: [['GROUP HUG!'], 34, '#ffffff', '#ffa9cb', '#6b1040', 0.12], crow: [['COCK-A-', 'DOODLE-DOO!'], 30, '#ffffff', '#ffe14a', INK, 0.12],
};
const TONE = {                                                                        // combo word colours: top, bottom, ink
  methane: ['#f6ff9c', '#ffae1f', INK], sewer: ['#e6ff86', '#a8c940', '#22300d'], popsicle: ['#ffffff', '#b9f0ff', '#1d4a2a'], gasspark: ['#fff27a', '#c3ef4e', '#2b1060'], rotten: ['#f3f7c4', '#b8ee24', '#2f3a14'], fried: ['#ffffff', '#ffc531', '#4a1f0a'], steam: ['#ffffff', '#ffc0dc', '#4a4270'], meltdown: ['#ffe45a', '#ff8a3d', '#123a78'],
  plasma: ['#ffe2fc', '#ff6fe6', '#2b0d52'], frozen: ['#ffffff', '#9be3ff', '#173f6e'], conduct: ['#ffffff', '#ffe62e', '#33147a'], poached: ['#ffffff', '#ffd76a', '#7a2230'], superconduct: ['#dffbff', '#6fe6ff', '#1b1a6e'], froyolk: ['#fff4c4', '#ff9ec4', '#6b1040'], scrambled: ['#fffbe0', '#ffd23f', '#5a2f00'],
};
for (const k in REACTIONS) { const { id, n } = REACTIONS[k], i = n.indexOf(' '); WORD[id] = [i > 0 ? [n.slice(0, i), n.slice(i + 1)] : [n], i > 0 ? 32 : 36, ...(TONE[id] || TONE.fried), 0.1]; }
const wordSpr = (id) => { const k = 'w_' + id; if (!SP[k]) { const [l, s, a, b, i, arc] = WORD[id], [w, h] = box(l, s, arc); SP[k] = bake(w, h, (g) => letters(g, l, s, a, b, i, arc), 0.5, 0.5, 2); } return SP[k]; };
// names of duos, dinosaurs and hybrids: seven strips on a page of their own, the one unused for longest is overwritten
const STRIP = 146, NAMES = []; let strips = null, turnNo = 0;
function nameSpr(text, c1, c2, ink = INK, size = 42, ra = '', rb = '') {                // ra, rb: on a ribbon, left and right half
  const key = text + '|' + c1 + c2 + size + ra; let o = null;
  for (const q of NAMES) { if (q.key === key) { q.used = ++turnNo; return q.s; } if (!o || q.used < o.used) o = q; }
  strips ||= mk(1024, STRIP * 7).getContext('2d'); if (NAMES.length < 7) NAMES.push((o = { y: NAMES.length * STRIP }));
  const arc = ra ? 0 : 0.07, l = [text], [w, h] = box(l, size, arc), more = ra ? 54 : 0, f = min(1, 505 / (w + more), 69 / h), W2 = min(510, (w + more) * f), g = strips;
  g.save(); g.clearRect(0, o.y, 1024, STRIP); g.beginPath(); g.rect(0, o.y, 1024, STRIP); g.clip(); g.translate(W2, o.y + STRIP / 2); g.scale(2 * f, 2 * f);
  if (ra) {
    const a = w / 2 + 3, k = size * 0.86;                                                 // tails first, folded behind, then the two halves of the band
    for (const [m, c] of [[-1, ra], [1, rb]]) shape(g, poly(m * (a - 9), 7 - k, m * (a + 22), 7 - k, m * (a + 11), 6, m * (a + 22), 5 + k, m * (a - 9), 5 + k), dark(c, 0.28), { w: 2.6, ink, rim: 0 });
    shape(g, rrect(-a, -k, a * 2, k * 2, 5), ra, { w: 2.8, ink, rim: 0, clip: (q) => { q.fillStyle = rb; q.beginPath(); q.moveTo(7, -40); q.lineTo(400, -40); q.lineTo(400, 40); q.lineTo(-7, 40); q.fill(); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(-400, -k, 800, 5); } });
  }
  letters(g, l, size, c1, c2, ink, arc); g.restore();
  o.key = key; o.used = ++turnNo; o.s = { c: g.canvas, x: 0, y: o.y, w: W2 * 2, h: STRIP, dx: -W2 / 2, dy: -STRIP / 4, ww: W2, hh: STRIP / 2 }; return o.s;
}
// digits for the cash numbers
const GL = [..."0123456789+$K"], GW = new Float32Array(GL.length), glyph = (i) => { const k = 'g_' + i; if (!SP[k]) { const w = wide(GL[i], 20); GW[i] = w + 0.9; SP[k] = bake(w + 8, 31, (g) => letters(g, [GL[i]], 20, '#fffbd6', '#ffd21f', INK, 0), 0.5, 0.5, 2.2); } return SP[k]; };
// words drawn before the font had arrived are thrown away once it is there
const FF = typeof document !== 'undefined' && document.fonts;
if (FF && FF.load && FF.check) { const again = () => { for (const k in SP) if (k[1] === '_' && (k[0] === 'w' || k[0] === 'g')) delete SP[k]; NAMES.length = 0; }; try { if (!FF.check(`20px ${FONT}`)) FF.load(`20px ${FONT}`).then(again, () => {}); } catch { /* keeps the fallback font */ } }

// ================================================================= the engine: recycled slots of plain numbers, nothing is created while it runs
const MAXP = 420, CAP = [90, 220, 420], DECALS = [12, 24, 40], LOTS = [0.42, 0.72, 1], ROOM = [0.5, 0.82, 1];   // by quality; ROOM: how full the pool may get for priority 0, 1, 2
const BIT = 0, PUFF = 1, POW = 2, TWINK = 3, FLUT = 4, RING = 5, DRIP = 6, PAPR = 7;                          // how a particle moves and changes size
// recipes for fling(). L layer, m mode, a..b reach as a share of the radius, r0 start there, d drag, g gravity, up jump,
// sp spin, l0..l1 life, k0..k1 size (puffs: start and end size), w random delay, tilt start angle (1 = any)
const CHUNK = { L: 2, m: BIT, a: 0.4, b: 1, r0: 0.1, d: 2.2, g: 470, up: 125, sp: 13, l0: 0.5, l1: 0.85, k0: 0.85, k1: 1.2, w: 0, tilt: 1 };
const SPLAT = { L: 2, m: DRIP, a: 0.6, b: 1.1, r0: 0.15, d: 3.2, g: 250, up: 55, sp: 0, l0: 0.3, l1: 0.5, k0: 0.8, k1: 1.3, w: 0, tilt: 0 };
const CLOUD = { L: 0, m: PUFF, a: 0.35, b: 0.85, r0: 0.1, d: 5, g: -26, up: 0, sp: 1.6, l0: 0.38, l1: 0.62, k0: 0.4, k1: 1.2, w: 0.03, tilt: 1 };
const SMOKE = { L: 0, m: PUFF, a: 0.15, b: 0.7, r0: 0.1, d: 4, g: -70, up: 0, sp: 1.2, l0: 0.6, l1: 1, k0: 0.3, k1: 1.25, w: 0.14, tilt: 1 };
const SPARK = { L: 3, m: TWINK, a: 0.3, b: 1.15, r0: 0.25, d: 4, g: 0, up: 0, sp: 2.5, l0: 0.25, l1: 0.5, k0: 0.6, k1: 1.2, w: 0.1, tilt: 1 };
const FLOAT = { L: 3, m: TWINK, a: 0.1, b: 0.7, r0: 0.5, d: 1, g: 0, up: 52, sp: 0.5, l0: 0.55, l1: 0.95, k0: 0.8, k1: 1.2, w: 0.2, tilt: 0.06 };
const PLUME = { L: 2, m: FLUT, a: 0.3, b: 1, r0: 0.2, d: 3.4, g: 66, up: 50, sp: 0.6, l0: 0.9, l1: 1.5, k0: 0.8, k1: 1.25, w: 0, tilt: 1 };
const PARTY = { L: 3, m: PAPR, a: 0.25, b: 1, r0: 0.05, d: 2.2, g: 170, up: 210, sp: 2, l0: 1, l1: 1.8, k0: 1, k1: 1.5, w: 0.05, tilt: 1 };
const SUCK = { L: 3, m: TWINK, a: -1, b: -0.8, r0: 1, d: 3, g: 0, up: 0, sp: 3, l0: 0.3, l1: 0.5, k0: 0.7, k1: 1.2, w: 0.2, tilt: 1 };
const DUST = { L: 0, m: PUFF, a: 0.5, b: 1, r0: 0.45, d: 6, g: -14, up: 0, sp: 1, l0: 0.3, l1: 0.55, k0: 0.35, k1: 0.85, w: 0, tilt: 1 };

const backOut = (u) => { u -= 1; return 1 + 2.9 * u * u * u + 1.9 * u * u; };                      // overshoots a little, lands on 1
const rise = (t, d = 0.15) => (t <= 0 ? 0 : t >= d ? 1 : backOut(t / d));
const RG = {}, ringOf = (c) => RG[c] || (RG[c] = WIDE.map((_, i) => spr('ring_' + c + i)));
const SETS = {}, set = (names) => SETS[names] || (SETS[names] = names.split(' ').map(spr));           // 'drop_yolk shell' -> list of sprites, made once
const good = (v, d = 0) => (Number.isFinite(v) ? v : d);
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;   // phones set to calm: hardly any shaking and flashing

// everything gets drawn once while the match is still quiet, a few sprites per frame
let todo = null;
function warm() {
  if (!todo) { const first = /^(pow|bit|puff|drop|dot|ring|burst|d_|feather)/, all = Object.keys(DEF); todo = [...Object.keys(WORD).map((n) => () => wordSpr(n)), ...all.filter((n) => !first.test(n)).reverse().map((n) => () => spr(n)), ...GL.map((_, i) => () => glyph(i)), ...all.filter((n) => first.test(n)).reverse().map((n) => () => spr(n))]; }
  const t0 = performance.now(); while (todo.length) { todo.pop()(); if (performance.now() - t0 > 2) return; }
}

export class FX {
  constructor({ W = 640, H = 800, quality = 2 } = {}) {
    this.W = W; this.H = H; const F = () => new Float32Array(MAXP);
    this.X = F(); this.Y = F(); this.VX = F(); this.VY = F(); this.RO = F(); this.VR = F(); this.K0 = F(); this.K1 = F(); this.T = F(); this.LI = F(); this.GR = F(); this.DR = F(); this.FL = F(); this.PH = F();
    this.MO = new Uint8Array(MAXP); this.LA = new Uint8Array(MAXP); this.S = new Array(MAXP).fill(null); this.free = new Int16Array(MAXP); this.per = new Int16Array(4);
    this.dec = Array.from({ length: 40 }, () => ({ s: null, x: 0, y: 0, rot: 0, k: 1, t: 0, life: 0, al: 1 }));                                     // marks on the ground
    this.acts = Array.from({ length: 30 }, () => ({ k: null, x: 0, y: 0, x2: 0, y2: 0, t: 0, life: 0, s: null, w: null, z: 1, rot: 0, id: '', c: '' }));   // big things with their own little script
    this.nums = Array.from({ length: 14 }, () => ({ key: null, x: 0, y: 0, v: 0, n: 0, t: 0, life: 0, pop: 0, d: new Uint8Array(10), len: 0, wid: 0 }));   // rising cash
    this.cues = Array.from({ length: 24 }, () => ({ t: 0, fn: '', a: 0, b: 0, c: 0, d: 0, e: 0, on: 0 }));                                                       // things that happen a moment later
    this.hitT = new Float32Array(64); this.biteT = new Float32Array(64); this.healT = new Float32Array(64); this.shake = { x: 0, y: 0 }; this.light = { a: 0, color: '#ffffff', p: 0, t: 0, d: 1 }; this.flash = null;
    this.quality = quality; this.clear();
  }
  get quality() { return this._q; }
  set quality(q) { Q = this._q = q >= 2 ? 2 : q >= 1 ? 1 : 0; this.cap = CAP[Q]; }
  clear() {
    this.LI.fill(0); this.per.fill(0); this.n = 0; for (let i = 0; i < MAXP; i++) this.free[i] = MAXP - 1 - i;
    for (const l of [this.dec, this.acts, this.nums]) for (const o of l) o.life = 0; for (const c of this.cues) c.on = 0;
    this.time = 0; this.hitT.fill(-9); this.biteT.fill(-9); this.healT.fill(-9); this.pr = 1; this.wait = 0; this.rob = 0; this.hits = 0; this.loud = 0; this.sh = 0; this.light.p = 0; this.lightT = -9; this.flash = null; this.shake.x = this.shake.y = 0;
    this.seen = new Map(); this.who = new Map(); this.holes = []; this.nest = null; this.wet = 0; this.party = 0; this.winner = '';
  }

  // ------------------------------------------------------------- putting things in
  // one particle. Returns its slot, or -1 when the pool is too full for something of this priority
  add(L, m, s, x, y, vx, vy, life, k0, k1) {
    let i; if (this.n >= this.cap * ROOM[this.pr]) { if (this.pr < 2) return -1; for (let j = 0; j < MAXP; j++) { this.rob = (this.rob + 1) % MAXP; if (this.LI[this.rob] > 0 && this.LA[this.rob] !== 3) break; } i = this.rob; if (!(this.LI[i] > 0)) return -1; this.per[this.LA[i]]--; } else i = this.free[MAXP - 1 - this.n++];
    this.X[i] = x; this.Y[i] = y; this.VX[i] = vx; this.VY[i] = vy; this.LI[i] = life; this.T[i] = -this.wait; this.K0[i] = k0; this.K1[i] = k1; this.MO[i] = m; this.LA[i] = L; this.S[i] = s; this.per[L]++;
    this.RO[i] = 0; this.VR[i] = 0; this.GR[i] = 0; this.DR[i] = 0; this.FL[i] = 1e6; this.PH[i] = R() * TAU; return i;
  }
  // n sprites thrown out of (x, y) so that they spread over the radius r
  fling(o, s, n, x, y, r, z = 1) {
    n *= LOTS[Q]; n = floor(n) + (R() < n - floor(n) ? 1 : 0); const list = s.length, a0 = R() * TAU, puff = o.m === PUFF;
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + R() * 0.75) / n) * TAU, c = cos(a), q = sin(a), far = r * (o.a + (o.b - o.a) * R()), k = puff ? o.k1 * (0.75 + 0.5 * R()) : o.k0 + (o.k1 - o.k0) * R();
      const j = this.add(o.L, o.m, list ? s[floor(R() * list)] : s, x + c * r * o.r0, y + q * r * o.r0, c * far * o.d, q * far * o.d * 0.9 - o.up * (0.6 + 0.7 * R()), o.l0 + (o.l1 - o.l0) * R(), o.k0 * z, k * z);
      if (j < 0) return; this.GR[j] = o.g; this.DR[j] = o.d; this.VR[j] = (R() - 0.5) * 2 * o.sp; this.RO[j] = (R() - 0.5) * TAU * o.tilt; if (o.m === BIT || o.m === DRIP) this.FL[j] = y + q * far * 0.75 + 5 + r * 0.06; if (o.w) this.T[j] -= R() * o.w;
    }
  }
  pow(name, x, y, k, life = 0.16) { const i = this.add(1, POW, spr(name), x, y, 0, 0, life, k * 0.35, k); if (i >= 0) this.RO[i] = R() * TAU; }
  ring(c, x, y, r0, r1, life) { if (max(r0, r1) > 190) { const a = this.act('wave', x, y, life); a.z = r1; a.c = RINGC[c][0]; a.id = RINGC[c][1]; } else this.add(0, RING, ringOf(c), x, y, 0, 0, life, r0 / 40, r1 / 40); }
  mark(name, x, y, k, life, rot = R() * TAU, al = 0.62) {                                // never more than a few of one kind: the path has to stay readable
    const s = spr(name), D = this.dec; let o = null, old = null, twin = null, same = 0;
    for (let i = 0; i < 40; i++) {
      const d = D[i]; if (!(d.life > 0)) { if (!o && i < DECALS[Q]) o = d; continue; }
      if (d.s === s) { same++; if (!twin || d.t / d.life > twin.t / twin.life) twin = d; if (d.t >= 0 && d.k > k * 0.6 && (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) < 400 + k * k * 1500) { d.life = max(d.life, min(d.t + life * 0.7, life * 2)); return; } }   // the same stain again: it only stays a bit longer
      if (!old || d.t / d.life > old.t / old.life) old = d;
    }
    if (same >= (rot ? 4 : 7)) o = twin; o ||= old; o.s = s; o.x = x; o.y = y; o.k = k; o.rot = rot; o.life = life; o.t = -this.wait; o.al = al;
  }
  act(k, x, y, life, s = null, w = null, z = 1) {
    let o = null; for (const a of this.acts) { if (!(a.life > 0)) { o = a; break; } if (!o || a.t / a.life > o.t / o.life) o = a; }
    o.k = k; o.x = o.x2 = x; o.y = o.y2 = y; o.life = life; o.t = -this.wait; o.s = s; o.w = w; o.z = z; o.rot = 0; o.id = ''; o.c = ''; return o;
  }
  cue(t, fn, a, b, c, d, e) { for (const q of this.cues) if (!q.on) { q.on = 1; q.t = t; q.fn = fn; q.a = a; q.b = b; q.c = c; q.d = d; q.e = e; return; } this[fn](a, b, c, d, e); }
  kick(v) { this.sh = min(13, max(this.sh, v) + min(this.sh, v) * 0.2); }
  // full-screen light. Never more often than about three times a second
  glare(a, color, d) { const l = this.light; if (still) a *= 0.35; if ((l.p > 0 && l.a > a) || (this.time - this.lightT < 0.3 && a < 0.5)) return; this.lightT = this.time; l.p = a; l.a = a; l.color = color; l.t = 0; l.d = d; }
  // "+$": close or quick ones with the same key run together into one number
  cash(key, x, y, v, win = 0.5, near = 0) {
    v = good(v); if (!(v > 0) || v > 1e7) return; let q = null, old = null;
    for (const c of this.nums) { if (!(c.life > 0)) { old = c; continue; } if (c.key === key && c.t < win && (!near || (abs(c.x - x) < near && abs(c.y - y) < near))) { q = c; break; } if (!old || (old.life > 0 && c.t > old.t)) old = c; }
    if (!q) { q = old; q.key = key; q.x = clamp(x, 34, this.W - 34); q.y = clamp(y, 40, this.H - 12); q.v = 0; q.n = -1; q.t = 0; q.pop = 0; }
    q.v += v; q.life = max(0.85, q.t + 0.6); let n = Math.round(q.v); if (n === q.n) return; q.n = n; q.pop = min(1, q.pop + 0.55);
    let i = 0; q.d[i++] = 10; q.d[i++] = 11; if (n > 99999) { n = floor(n / 1000); q.d[9] = 12; } else q.d[9] = 0; let p = 1; while (p * 10 <= n) p *= 10; for (; p >= 1 && i < 9; p = p / 10) q.d[i++] = floor(n / p) % 10; if (q.d[9]) q.d[i++] = 12; q.len = i;
    q.wid = 0; for (let j = 0; j < i; j++) { glyph(q.d[j]); q.wid += GW[q.d[j]]; }
  }
  // a sticker that jumps out: picture on top, word below. At most two of them, never the same twice in a row
  sticker(id, prop, word, x, y, z = 1, life = 0.92) {
    const last = this.seen.get(id); if (last !== undefined && this.time - last < 0.8) return; let n = 0, old = null;
    for (const a of this.acts) if (a.life > 0 && a.k === 'sticker') { n++; if (!old || a.t > old.t) old = a; if (abs(a.x - x) < 130 && abs(a.y - y) < 90) y = a.y + (y < a.y ? -96 : 96); }
    if (n > 1) { if (z < 1.15 && old.t < old.life * 0.6) return; old.life = 0; }
    if (last !== undefined && this.time - last < 9) z *= 0.78;                                  // old news gets smaller
    const s = prop && spr(prop), w = word && wordSpr(word), hw = (max(s ? 90 : 0, w ? w.ww : 0) * z) / 2 + 4; this.seen.set(id, this.time);
    const a = this.act('sticker', clamp(x, hw, this.W - hw), clamp(y, (s ? 84 : 30) * z, this.H - 62 * z), life, s, w, z); a.rot = (R() < 0.5 ? -1 : 1) * (0.07 + R() * 0.07); a.id = id;
  }
  // a name that slams down over everything. Dinosaurs, megas, hybrids and the sandworm get theirs from the HUD banner
  hero(text, x, y, z = 1, life = 1.7, c1 = '#ffffff', c2 = '#ffe14a') { const s = nameSpr(text.toUpperCase(), c1, c2), hw = min(this.W / 2, (s.ww * z) / 2 + 2); for (const a of this.acts) if (a.k === 'hero') a.life = 0; const a = this.act('hero', clamp(x, hw, this.W - hw), clamp(y, 40, this.H - 40), life, null, s, min(z, (this.W - 8) / s.ww)); a.rot = (R() - 0.5) * 0.1; }
  // the name of a duo on a ribbon in the colours of both birds
  banner(a, b, x, y) {
    const n = duoName(a, b), last = this.seen.get(n); if (this.time - (this.seen.get('duo') ?? -9) < 0.5 || (last !== undefined && this.time - last < 7)) return; for (const q of this.acts) if (q.life > 0 && (q.k === 'banner' || q.k === 'hero') && q.t < q.life * 0.8) return;
    this.seen.set(n, this.time); this.seen.set('duo', this.time); const s = nameSpr(n.toUpperCase(), '#ffffff', '#fff0c0', INK, 26, band(a), band(b)), hw = s.ww / 2 + 2; this.wait = 0.1; this.act('banner', clamp(x, hw, this.W - hw), clamp(y, 34, this.H - 40), 1.15, null, s).rot = (R() - 0.5) * 0.07; this.wait = 0;
  }
  spark(x, y) { this.pr = 0; this.wait = 0; if (!(x > -50 && y > -50)) return; const i = this.add(3, TWINK, spr('spark'), x, y, (R() - 0.5) * 90, -R() * 70, 0.2 + R() * 0.15, 0.6, 0.7 + R() * 0.5); if (i >= 0) { this.GR[i] = 160; this.RO[i] = R() * 3; } }

  // ------------------------------------------------------------- time passes
  update(dt) {
    dt = dt > 0 ? min(dt, 0.1) : 0; if (!todo || todo.length) warm(); this.hits = this.loud = 0;
    if (!dt) { this.flash = null; this.shake.x = this.shake.y = 0; return; }                    // paused: no frozen white screen
    const T = (this.time += dt), { X, Y, VX, VY, RO, VR, T: P, LI, GR, DR, FL, PH, MO } = this;
    for (const q of this.cues) if (q.on && (q.t -= dt) <= 0) { q.on = 0; this.wait = 0; this.pr = 2; this[q.fn](q.a, q.b, q.c, q.d, q.e); }
    for (let i = 0; i < MAXP; i++) {
      const life = LI[i]; if (!(life > 0)) continue; const t = (P[i] += dt); if (t < 0) continue;
      if (t >= life) { LI[i] = 0; this.per[this.LA[i]]--; this.free[MAXP - 1 - --this.n] = i; continue; }
      const d = DR[i], m = MO[i]; if (d) { const f = 1 / (1 + d * dt); VX[i] *= f; VY[i] *= f; }
      VY[i] += GR[i] * dt; X[i] += VX[i] * dt; Y[i] += VY[i] * dt; RO[i] += VR[i] * dt;
      if (m === FLUT || m === PAPR) X[i] += sin(t * 5 + PH[i]) * 26 * dt;
      else if (Y[i] > FL[i] && VY[i] > 0) { Y[i] = FL[i]; if (m === DRIP) P[i] = life; else if (VY[i] > 75) { VY[i] *= -0.42; VX[i] *= 0.6; VR[i] *= 0.5; } else VX[i] = VY[i] = VR[i] = GR[i] = 0; }   // one hop, then it lies still
    }
    for (const o of this.dec) if (o.life > 0 && (o.t += dt) >= o.life) o.life = 0;
    for (const o of this.acts) if (o.life > 0 && (o.t += dt) >= o.life) o.life = 0;
    for (const o of this.nums) if (o.life > 0) { o.pop = max(0, o.pop - dt * 5); if ((o.t += dt) >= o.life) o.life = 0; }
    if (this.wet > 0 && Q) { this.pr = 0; this.wait = 0; for (let n = dt * (Q > 1 ? 26 : 13) + R(); n >= 1; n--) { const x = R() * this.W, y = R() * this.H; this.add(0, RING, ringOf('water'), x, y, 0, 0, 0.34, 0.03, 0.2); this.add(0, DRIP, spr('dot_water'), x, y, (R() - 0.5) * 50, -46, 0.2, 0.4, 0.5); } }
    if (this.party > 0) { this.party -= dt; this.pr = 1; this.wait = 0; for (let n = dt * (30 + Q * 30) + R(); n >= 1; n--) { const s = set(this.winner === 'worms' ? 'clod0 clod1 paper0 paper5 paper4 heart' : 'paper0 paper1 paper2 paper3 paper4 paper5 feather_hen feather_parrot'), i = this.add(3, PAPR, s[floor(R() * s.length)], R() * this.W, -14, (R() - 0.5) * 60, 60 + R() * 60, 2.6 + R() * 1.4, 1, 1.3 + R() * 0.7); if (i >= 0) { this.GR[i] = 150; this.DR[i] = 0.8; this.VR[i] = (R() - 0.5) * 5; this.RO[i] = R() * TAU; } } }
    this.sh *= 1 / (1 + 6.5 * dt); const v = this.sh < 0.12 ? (this.sh = 0) : still ? this.sh * 0.25 : this.sh; this.shake.x = v * (sin(T * 71) * 0.7 + sin(T * 113 + 1) * 0.3); this.shake.y = v * (cos(T * 83) * 0.7 + sin(T * 127) * 0.3);
    const l = this.light; if (l.p > 0 && (l.t += dt) < l.d) { const u = 1 - l.t / l.d; l.a = l.p * u * sqrt(u); this.flash = l; } else { l.p = l.a = 0; this.flash = null; }
  }

  // ------------------------------------------------------------- drawing
  grab(g) { if (g.getTransform) { const m = g.getTransform(); this.bk = m.a; this.ox = m.e; this.oy = m.f; } else { this.bk = g.canvas.width / this.W; this.ox = this.shake.x * this.bk; this.oy = this.shake.y * this.bk; } }
  tf(g, x, y, rot, kx, ky = kx) { const k = this.bk, c = rot ? cos(rot) * k : k, n = rot ? sin(rot) * k : 0; g.setTransform(c * kx, n * kx, -n * ky, c * ky, this.ox + x * k, this.oy + y * k); }
  under(g) {
    let any = false; for (const d of this.dec) if (d.life > 0) any = true; for (const a of this.acts) if (a.life > 0 && ACT[a.k].z === 0) any = true; if (!any) return;
    this.grab(g);
    for (const d of this.dec) { if (!(d.life > 0) || d.t < 0) continue; const f = (d.life - d.t) / min(1.6, d.life * 0.4); g.globalAlpha = d.al * min(1, f); this.tf(g, d.x, d.y, d.rot, d.k * (0.45 + 0.55 * rise(d.t, 0.14))); put(g, d.s); }
    this.play(g, 0); g.globalAlpha = 1; this.tf(g, 0, 0, 0, 1);
  }
  over(g) {
    let any = this.n > 0; for (const a of this.acts) if (a.life > 0 && ACT[a.k].z) any = true; for (const q of this.nums) if (q.life > 0) any = true; if (!any) return;
    this.grab(g); this.play(g, 1); for (let L = 0; L < 4; L++) if (this.per[L] > 0) this.paint(g, L); this.play(g, 2); this.money(g); this.play(g, 3); g.globalAlpha = 1; this.tf(g, 0, 0, 0, 1);
  }
  play(g, z) { for (const a of this.acts) if (a.life > 0 && a.t >= 0) { const A = ACT[a.k]; if (A.z === z) { g.globalAlpha = 1; A.f(this, g, a, a.t, a.t / a.life); } } }
  paint(g, L) {
    const { X, Y, VX, VY, RO, K0, K1, T: P, LI, PH, MO, LA, S, bk, ox, oy } = this; let ga = 1; g.globalAlpha = 1;
    for (let i = 0; i < MAXP; i++) {
      const life = LI[i], t = P[i]; if (LA[i] !== L || !(life > 0) || t < 0) continue;
      const u = t / life; let k = K1[i], kx, ky, rot = RO[i], al = 1, s = S[i];
      switch (MO[i]) {
        case BIT: k *= t < 0.06 ? 0.4 + t * 10 : u > 0.74 ? (1 - u) / 0.26 : 1; kx = ky = k; break;
        case PUFF: { const e = 1 - min(1, u * 1.9), q = u > 0.4 ? (u - 0.4) / 0.6 : 0; k = (K0[i] + (k - K0[i]) * (1 - e * e * e)) * (1 - q * q); al = 1 - q * 0.4; kx = ky = k; break; }
        case POW: { const q = (u - 0.45) / 0.55; k = u < 0.45 ? K0[i] + (k - K0[i]) * backOut(u / 0.45) : k * (1 - q * q); kx = ky = k; break; }
        case TWINK: k *= sin(PI * sqrt(u)); kx = ky = k; break;
        case FLUT: rot += sin(t * 5 + PH[i]) * 0.8; k *= t < 0.08 ? 0.3 + t * 8.7 : u > 0.8 ? (1 - u) / 0.2 : 1; kx = ky = k; break;
        case PAPR: k *= u > 0.85 ? (1 - u) / 0.15 : 1; kx = k; ky = k * (cos(t * 9 + PH[i]) || 0.01); break;
        case RING: k = K0[i] + (k - K0[i]) * (1 - (1 - u) * (1 - u)); s = s[min(4, floor(u * 5))]; al = 1 - u * u * u; kx = ky = k; break;
        default: { const a = VX[i], b = VY[i]; rot = atan2(b, a); if (u > 0.7) k *= (1 - u) / 0.3; kx = k * (0.85 + min(0.9, sqrt(a * a + b * b) * 0.0035)); ky = k; }
      }
      if (al !== ga) g.globalAlpha = ga = al;
      const c = cos(rot) * bk, n = sin(rot) * bk; g.setTransform(c * kx, n * kx, -n * ky, c * ky, ox + X[i] * bk, oy + Y[i] * bk); g.drawImage(s.c, s.x, s.y, s.w, s.h, s.dx, s.dy, s.ww, s.hh);
    }
  }
  money(g) {
    for (const q of this.nums) {
      if (!(q.life > 0) || q.n < 1) continue; const u = q.t / q.life, k = clamp(0.86 + 0.1 * sqrt(sqrt(q.n)), 0.9, 1.7) * rise(q.t, 0.12) * (1 + 0.3 * q.pop); if (k <= 0) continue;
      g.globalAlpha = u > 0.72 ? (1 - u) / 0.28 : 1; this.tf(g, q.x, q.y - 30 * (1 - (1 - u) * (1 - u)), 0, k); let x = -q.wid / 2; for (let i = 0; i < q.len; i++) { const d = q.d[i]; put(g, glyph(d), x + GW[d] / 2); x += GW[d]; }
    }
  }

  // ------------------------------------------------------------- building blocks of the events
  learn(lane, x, y) { if (this.nest) return; for (const id in MAPS) { const L = MAPS[id].lanes[lane]; if (L && L.pts && abs(L.pts[0][0] - x) + abs(L.pts[0][1] - y) < 8) { this.nest = MAPS[id].nest; this.holes = MAPS[id].lanes; return; } } }   // the first worm that crawls out tells which map this is
  forget(x, y) { for (const [id, b] of this.who) if (abs(b.x - x) + abs(b.y - y) < 6) { this.who.delete(id); return; } if (this.who.size > 300) this.who.clear(); }
  boom(x, y, r, q, party) {                                                               // a real explosion: flash, ring, fireball, smoke, junk, burnt ground
    const z = r / 40, few = ++this.loud > 5; this.pr = few ? 1 : 2; this.pow(q.burst, x, y, z, 0.2); this.ring(q.ring, x, y, r * 0.4, r * 1.15, 0.32); if (few) return;
    this.fling(CLOUD, spr(q.puff), 7, x, y, r, z * 1.2); this.wait = 0.07; this.fling(SMOKE, set('puff_smoke puff_soot'), 5, x, y, r * 0.8, z * 1.1); this.wait = 0;
    this.fling(CHUNK, set(q.junk), 7, x, y, r * 1.25, 0.8 + z * 0.25); if (party) { this.fling(PARTY, set('paper0 paper1 paper2 paper5 star'), 12, x, y, r * 1.6, 1.1); this.fling(SPARK, set('spark glint'), 8, x, y, r * 1.5, 1.5); }
    this.mark(q.burnt, x, y, min(1.3, z * 0.72), 3.6, undefined, 0.75); this.kick(min(4, r / 24));
  }
  clash(x, y, r, a, b) {                                                                  // the two birds of a duo arrive together
    const z = r / 40, A = TINT[a] || 'gold', B = TINT[b] || 'white', ta = SPL[BIRDS[a]?.trait], tb = SPL[BIRDS[b]?.trait];
    this.pow('burst_' + A, x, y, z * 1.05, 0.3); this.ring(HALO[A], x, y, r * 0.35, r * 1.2, 0.36); this.wait = 0.06; this.pow('burst_' + B, x, y, z * 0.72, 0.26); this.ring(HALO[B], x, y, r * 0.2, r * 0.95, 0.36); this.wait = 0;
    this.fling(PLUME, quill(a), 4, x, y, r * 1.2, 1.15); this.fling(PLUME, quill(b), 4, x, y, r * 1.2, 1.15);
    for (const q of [ta || SPL.plain, tb || SPL.plain]) { this.fling(SPLAT, set(q.bits), 5, x, y, r * 1.15, 1); this.fling(CLOUD, spr(q.puff), 3, x, y, r * 0.9, z); }
    this.fling(SPARK, set('glint star'), 5, x, y, r * 1.2, 1.1); if (ta) this.mark(ta.mark, x - r * 0.22, y, min(1, z * 0.5), 2.8); if (tb && tb !== ta) this.mark(tb.mark, x + r * 0.24, y + r * 0.1, min(1, z * 0.46), 2.8); this.kick(2.8);
  }
  boss(x, y, r, t) {                                                                      // giga and sandworm go down like a pinata
    const z = r / 26, sand = t === 'sandworm'; this.pr = 2; this.pow(sand ? 'burst_gold' : 'burst_red', x, y, z * 1.25, 0.26); this.ring('w', x, y, r * 0.6, r * 3.3, 0.42); this.ring(sand ? 'dust' : 'pink', x, y, r * 0.3, r * 2.4, 0.52);
    this.fling(CLOUD, spr('puff_dust'), 9, x, y, r * 2, z * 1.3); this.fling(CHUNK, pieces(t), sand ? 20 : 14, x, y, r * 3.6, 1); this.fling(CHUNK, set('coin'), 4, x, y, r * 2.6, 1.1); this.fling(PARTY, PAPERS(), sand ? 26 : 14, x, y, r * 4.4, 1);
    this.mark('d_crack', x, y, z * 0.55, 6, undefined, 0.9); this.kick(sand ? 9 : 4.5); if (sand) { this.fling(CHUNK, set('rock clod0'), 9, x, y, r * 3, 1.5); this.glare(0.4, '#fff3c4', 0.35); this.hero('Sandworm squashed!', x, y - 70, 0.85, 1.6, '#ffffff', '#ffb04a'); }
  }
  // from bird to dinosaur: the light goes out, an egg snaps shut around the bird, shakes, and then ...
  evolve(x, y, type) { this.act('dim', x, y, BANG + 0.95); this.act('egg', x, y, BANG, null, null, 1.85); this.ring('gold', x, y, 150, 40, BANG); this.fling(SUCK, set('glint spark'), 12, x, y, 120, 1.3); this.cue(0.1, 'kick', 1.6); this.cue(0.22, 'kick', 2.6); this.cue(BANG, 'hatch', x, y, type); }
  hatch(x, y, type) {
    const t = TINT[type] || 'gold', H = HALO[t]; this.glare(0.85, '#fffbe6', 0.34); this.kick(10);
    this.pow('burst_' + t, x, y, 2.5, 0.3); this.pow('burst_white', x, y, 1.6, 0.24); this.ring('w', x, y, 30, 185, 0.5); this.ring(H, x, y, 20, 150, 0.56); this.act('rays', x, y, 1.7, null, null, 1.9);
    for (const m of [0, 1]) { const i = this.add(2, BIT, spr('h_shell' + m), x, y + (m ? 14 : -14), m ? 70 : -60, m ? -210 : -400, 1.2, 1.75, 1.75); if (i >= 0) { this.GR[i] = 760; this.VR[i] = m ? 2.6 : -4.4; this.FL[i] = y + (m ? 62 : 48); } }
    this.fling(CHUNK, set('shell'), 12, x, y, 150, 1.7); this.fling(CHUNK, set('rock clod0 clod1'), 10, x, y, 130, 1.3); this.fling(DUST, spr('puff_dust'), 16, x, y, 120, 1.9); this.fling(PLUME, quill(type), 8, x, y, 120, 1.4); this.fling(PARTY, PAPERS(), 18, x, y, 230, 1.1);
    this.wait = 0.1; this.fling(SPARK, set('glint star glint'), 14, x, y, 110, 1.6); this.wait = 0.45; this.fling(SPARK, set('glint'), 10, x, y, 90, 1.5); this.wait = 0;
    this.mark('d_crack', x, y, 1.15, 10, undefined, 0.9);
  }
  // two dinosaurs become one mega dinosaur: everything is sucked in, then the sky falls down
  merge(x, y, x2, y2, type) {
    this.act('dim', x, y, DOOM + 1.9); this.act('rays', x, y, DOOM + 2.5, null, null, 1.4); const t = 'trail_' + (TINT[type] || 'gold'); for (let i = 0; i < 3; i++) { this.wait = i * 0.1; const c = this.act('comet', x2, y2, 0.36, spr(t), null, 2 - i * 0.35); c.x2 = x; c.y2 = y; }
    for (let i = 0; i < 3; i++) { this.wait = i * 0.16; this.ring(i & 1 ? 'violet' : 'gold', x, y, 185, 20, 0.3); this.fling(SUCK, set('glint star bolt_y spark'), 9, x, y, 190, 1.6); } this.wait = 0;
    this.cue(0.16, 'kick', 3); this.cue(0.34, 'kick', 4); this.cue(0.5, 'kick', 6); this.cue(DOOM, 'doom', x, y, type);
  }
  doom(x, y, type) {
    const t = TINT[type] || 'gold', far = max(x, this.W - x) + max(y, this.H - y); this.glare(0.95, '#ffffff', 0.55); this.kick(13); this.pow('burst_' + t, x, y, 5.2, 0.42); this.pow('burst_white', x, y, 3.2, 0.34);
    for (let i = 0; i < 3; i++) { this.wait = i * 0.13; this.ring(['w', HALO[t], 'gold'][i], x, y, 40, far, 0.95); } this.wait = 0; this.act('rays', x, y, 2.3, null, null, 3.6);
    this.fling(DUST, spr('puff_dust'), 20, x, y, 250, 3); this.fling(CHUNK, set('rock clod0 rock'), 18, x, y, 280, 1.9); this.fling(PLUME, quill(type), 10, x, y, 220, 1.7); this.fling(PARTY, PAPERS(), 30, x, y, 380, 1.3); this.fling(SPARK, set('glint star'), 16, x, y, 240, 2);
    this.mark('d_scorch', x, y, 1.9, 12, 0, 0.75); this.mark('d_crack', x, y, 2.1, 14, undefined, 0.9); const q = [0, 2.3, 4.1, 5.3][floor(R() * 4)]; for (let i = 0; i < 4; i++) { const a = q + i * 1.7, d = 170 + R() * 110; this.cue(0.12 + i * 0.14, 'aftershock', clamp(x + cos(a) * d, 40, this.W - 40), clamp(y + sin(a) * d, 40, this.H - 40)); }
  }
  aftershock(x, y) { this.mark('d_crack', x, y, 0.75, 8, undefined, 0.9); this.pow('burst_fire', x, y, 1.1, 0.22); this.fling(CLOUD, set('puff_dust puff_hot'), 6, x, y, 55, 1.5); this.fling(CHUNK, set('rock clod0 clod1'), 6, x, y, 80, 1.2); this.kick(5); }
  splice(x, y, a, b) {                                                                    // mad science: one bird goes in, half of another comes out
    this.pow('burst_plasma', x, y, 1.25, 0.24); this.ring('violet', x, y, 20, 96, 0.4); this.ring('gold', x, y, 12, 66, 0.4); this.fling(CLOUD, set('puff_white puff_violet puff_white'), 10, x, y, 54, 1.5); this.fling(PLUME, quill(a), 5, x, y, 80, 1.25); this.fling(PLUME, quill(b), 5, x, y, 80, 1.25); this.fling(SPARK, set('bolt_p bolt_y star'), 9, x, y, 86, 1.1);
    this.kick(4); this.glare(0.3, '#f3dcff', 0.25);
  }
  rumble(x, y, n) { this.pr = 1; this.fling(CHUNK, set('clod0 clod1 clod1'), 4, x, y, 34, 0.9); this.fling(DUST, spr('puff_dust'), 3, x, y, 34, 0.9); this.kick(1.5); if (n > 1) this.cue(0.42, 'rumble', x, y, n - 1); }

  // ------------------------------------------------------------- one simulation event
  event(ev, o) {
    if (!ev) return;
    try {
      const h = ON[ev.e]; if (!h) return; const x = ev.x, y = ev.y; if (!NOWHERE.has(ev.e) && !(x > -200 && y > -200 && x < this.W + 200 && y < this.H + 200)) return;
      this.wait = 0; this.pr = 1; h(this, ev, x, y, o || ON);
    } catch (err) { if (!this.sorry) { this.sorry = true; console.warn('fx', err); } }                 // effects never stop a match
    this.wait = 0;
  }
}

// ================================================================= what the sprites of one thing are, looked up once
const PIECES = {}, pieces = (t) => PIECES[t] || (PIECES[t] = ['0', '0', '1', '2', '2'].map((i) => spr('bit_' + t + i)));
const QUILL = {}, quill = (t) => { if (typeof t !== 'string' || !Object.hasOwn(BIRD, t)) t = 'plain'; return QUILL[t] || (QUILL[t] = [spr('feather_' + t), spr('feather_' + t), spr(t === 'plain' ? 'feather_grey' : 'feather_plain')]); };
const PAPERS = () => set('paper0 paper1 paper2 paper3 paper4 paper5');
const CHARM = { earworm: 'note', doc: 'heart plus', boomworm: 'star paper1', nightcrawler: 'star', gummy: 'paper0 paper1', gummini: 'paper1', hookworm: 'coin', silkworm: 'puff_cream' };   // one little joke per worm
const BANG = 0.34, DOOM = 0.62;                        // seconds from the tap to the big moment (sound can be timed to these)
const SPL = {                                          // the six elements
  yolk: { mark: 'd_yolk', burnt: 'd_scorch', ring: 'gold', bits: 'drop_yolk drop_white dot_yolk', junk: 'drop_yolk shell shell drop_white', puff: 'puff_cream', burst: 'burst_gold', hit: 'dot_yolk' },
  poop: { mark: 'd_poop', burnt: 'd_scorchg', ring: 'acid', bits: 'drop_poop drop_poop dot_poop', junk: 'drop_poop dot_poop clod1', puff: 'puff_gas', burst: 'burst_acid', hit: 'dot_poop' },
  fire: { mark: 'd_scorch', burnt: 'd_scorch', ring: 'fire', bits: 'drop_lava ember', junk: 'ember clod1 drop_lava', puff: 'puff_hot', burst: 'burst_fire', hit: 'ember' },
  water: { mark: 'd_water', burnt: 'd_water', ring: 'water', bits: 'drop_water drop_water dot_water', junk: 'drop_water dot_water', puff: 'puff_steam', burst: 'burst_water', hit: 'dot_water' },
  ice: { mark: 'd_ice', burnt: 'd_ice', ring: 'water', bits: 'shard flake dot_ice', junk: 'shard shard flake', puff: 'puff_snow', burst: 'burst_ice', hit: 'glint_ice' },
  zap: { mark: 'd_zap', burnt: 'd_scorchv', ring: 'violet', bits: 'bolt_y spark', junk: 'bolt_y bolt_c', puff: 'puff_violet', burst: 'burst_zap', hit: 'bolt_y' },
  plain: { mark: '', burnt: 'd_scorch', ring: 'w', bits: 'dot_white clod1', junk: 'clod0 clod1', puff: 'puff_dust', burst: 'burst_white', hit: 'pow_white' },
};
const el = (k) => (typeof k === 'string' && Object.hasOwn(SPL, k) ? SPL[k] : null);
const RX = {                                           // the combos. b burst, o ring, m stain, c puffs, s splashes, j junk, f floats up, k shake, h smoke
  methane: { b: 'burst_fire', o: 'acid', m: 'd_scorchg', c: 'puff_gas puff_hot', s: 'drop_lava drop_poop', j: 'ember clod1', k: 3.6, h: 1 }, sewer: { b: 'burst_acid', o: 'acid', m: 'd_sewer', c: 'puff_sewer puff_gas', s: 'drop_sewer drop_sewer drop_water', j: 'dot_sewer', f: 'bub_g', k: 1.6 },
  popsicle: { b: 'burst_ice', o: 'water', m: 'd_ice', c: 'puff_snow', s: 'drop_poop drop_ice', j: 'shard shard dot_poop', f: 'flake' }, gasspark: { b: 'burst_zap', o: 'acid', m: 'd_zap', c: 'puff_gas', s: 'drop_poop', j: 'bolt_g bolt_y', k: 1.8 },
  rotten: { b: 'burst_acid', o: 'acid', m: 'd_sewer', c: 'puff_gas puff_sewer', s: 'drop_sewer', j: 'shell_rot', f: 'fly fly bub_g' }, fried: { b: 'burst_fire', o: 'gold', m: 'd_yolk', c: 'puff_hot puff_white', s: 'drop_yolk drop_lava', j: 'ember shell', k: 1.4 },
  steam: { b: 'burst_water', o: 'w', m: 'd_water', c: 'puff_steam puff_white', s: 'drop_water', j: 'dot_water', f: 'bub_w', h: 2, k: 1 }, meltdown: { b: 'burst_fire', o: 'water', m: 'd_water', c: 'puff_steam puff_hot', s: 'drop_water drop_lava', j: 'shard ember', k: 2 },
  plasma: { b: 'burst_plasma', o: 'violet', m: 'd_scorchv', c: 'puff_violet puff_pink', s: 'drop_plasma', j: 'bolt_p dot_plasma', f: 'bub_v', k: 3, g: 1 }, frozen: { b: 'burst_ice', o: 'water', m: 'd_ice', c: 'puff_snow', s: 'drop_ice', j: 'shard', f: 'flake' },
  conduct: { b: 'burst_zap', o: 'gold', m: 'd_zap', c: 'puff_steam', s: 'drop_water', j: 'bolt_y bolt_c', k: 1.8 }, poached: { b: 'burst_gold', o: 'water', m: 'd_cream', c: 'puff_steam puff_cream', s: 'drop_yolk drop_water', j: 'shell dot_yolk', f: 'bub_w' },
  superconduct: { b: 'burst_zap', o: 'water', m: 'd_zap', c: 'puff_snow', s: 'drop_ice', j: 'bolt_c shard bolt_c', f: 'glint_ice', k: 1.6 }, froyolk: { b: 'burst_pink', o: 'pink', m: 'd_cream', c: 'puff_snow puff_pink', s: 'drop_cream drop_yolk', j: 'paper0 paper2 paper4', f: 'flake' },
  scrambled: { b: 'burst_gold', o: 'gold', m: 'd_scram', c: 'puff_sun puff_cream', s: 'drop_yolk', j: 'fluff fluff shell', f: 'star' },
};

// ================================================================= things with a little script. z: 0 on the ground, 1 behind the particles, 2 in front, 3 on top of everything
let bx = 0, by = 0, br = 0;
function wingman(a, t, i) {                            // bird i of the flock: a V that crosses the target after about 0.8 s
  const go = (t / a.life - 0.47) * 1250, row = (i + 1) >> 1, side = i & 1 ? 1 : -1, c = a.z, along = go - row * 46, off = side * row * 40 + sin(t * 5 + i * 2) * 4;
  bx = a.x + c * along * 0.98 + off * 0.18; by = a.y - along * 0.18 * c * c + off * c; br = c > 0 ? -0.18 : PI + 0.18;
}
const flockN = () => [3, 5, 7][Q];
const ACT = {
  rays: { z: 0, f(f, g, a, t) { const e = rise(t, 0.3) * min(1, (a.life - t) / 0.4); if (e <= 0) return; g.globalAlpha = min(1, e); f.tf(g, a.x, a.y, t * 0.6, a.z * e); put(g, spr('rays')); if (Q) { f.tf(g, a.x, a.y, 1 - t * 0.45, a.z * e * 0.8); put(g, spr('rays')); } } },
  shades: { z: 0, f(f, g, a, t) { for (let i = flockN(); i--;) { wingman(a, t, i); f.tf(g, bx + 16, by + 54, br, 0.8); put(g, spr('shade')); } } },
  dim: { z: 1, f(f, g, a, t) { g.globalAlpha = 0.66 * min(1, t / 0.12) * min(1, (a.life - t) / 0.5); f.tf(g, a.x, a.y, 0, 1); put(g, spr('spot')); } },
  wave: { z: 2, f(f, g, a, t, u) { const e = 1 - (1 - u) * (1 - u), w = 34 * (1 - u) + 3; g.globalAlpha = 1 - u * u * u; f.tf(g, a.x, a.y, 0, 1); g.beginPath(); g.arc(0, 0, 30 + a.z * e, 0, TAU); g.lineWidth = w + 5; g.strokeStyle = a.id; g.stroke(); g.lineWidth = w; g.strokeStyle = a.c; g.stroke(); } },
  comet: { z: 2, f(f, g, a, t, u) { const v = min(1, u / 0.78), e = v * (0.3 + 0.7 * v), dx = a.x2 - a.x, dy = a.y2 - a.y, d = sqrt(dx * dx + dy * dy), k = min(1.5, (d * e) / 108) * (u > 0.78 ? (1 - u) / 0.22 : 1); if (k < 0.03) return; f.tf(g, a.x + dx * e, a.y + dy * e, atan2(dy, dx), k * a.z, a.z); put(g, a.s); } },
  egg: { z: 2, f(f, g, a, t, u) { const shut = min(1, t / 0.1), d = (1 - shut * shut) * 80, w = shut < 1 ? 0 : u, r = sin(t * 75) * 0.1 * w, k = a.z * (1 + (shut < 1 ? 0 : 0.1 * u)), q = k * (1 + sin(t * 60) * 0.03 * w); f.tf(g, a.x + sin(t * 95) * 3 * w, a.y - d, r, k, q); put(g, spr('h_shell0')); f.tf(g, a.x + sin(t * 95) * 3 * w, a.y + d * 0.7, r, k, q); put(g, spr('h_shell1')); } },
  ghost: { z: 2, f(f, g, a, t, u) { const k = a.z * rise(t, 0.3); if (k <= 0) return; g.globalAlpha = u > 0.6 ? (1 - u) / 0.4 : 1; f.tf(g, a.x + sin(t * 3.4) * 9, a.y - 18 - t * 42, sin(t * 3.4 + 1) * 0.14, k, k * (1 + sin(t * 9) * 0.03)); put(g, spr('ghost')); } },
  flock: { z: 2, f(f, g, a, t) { for (let i = flockN(); i--;) { wingman(a, t, i); f.tf(g, bx, by, br, 0.86); put(g, spr('h_flyer' + (floor(t * 15 + i * 0.7) & 1))); } } },
  word: { z: 3, f(f, g, a, t) { const k = a.z * rise(t, 0.14); if (k <= 0) return; g.globalAlpha = min(1, (a.life - t) / 0.15); f.tf(g, a.x, a.y - t * 16, a.rot + sin(t * 40) * 0.05 * (1 - t), k); put(g, a.w); } },
  banner: { z: 3, f(f, g, a, t) { const i = rise(t, 0.18), o = min(1, (a.life - t) / 0.14); if (i <= 0) return; f.tf(g, a.x, a.y - t * 8, a.rot, a.z * i * (0.3 + 0.7 * o), a.z * min(1, i) * o); put(g, a.w); } },
  sticker: { z: 3, f(f, g, a, t) {
    const o = min(1, (a.life - t) / 0.18), y = a.y - t * 12, e = 0.75 + 0.25 * o, p = a.z * rise(t, 0.17) * e, q = a.z * rise(t - 0.05, 0.17) * e; g.globalAlpha = o;
    if (a.s && p > 0) { f.tf(g, a.x, y - 24 * a.z, a.rot + sin(t * 14) * 0.08 * (1 - t), p); put(g, a.s); } if (a.w && q > 0) { f.tf(g, a.x, y + (a.s ? 33 * a.z : 0), -a.rot * 0.7, q); put(g, a.w); }
  } },
  hero: { z: 3, f(f, g, a, t) { const i = min(1, t / 0.13), o = min(1, (a.life - t) / 0.25), b = t - 0.13; g.globalAlpha = min(i, o); f.tf(g, a.x, a.y - t * 7, a.rot, a.z * (2.4 - 1.4 * i * i) * (b > 0 && b < 0.5 ? 1 + sin(b * 38) * 0.07 * (1 - b * 2) : 1) * (0.9 + 0.1 * o)); put(g, a.w); } },
};

const kind = (t, d = 'hen') => (typeof t === 'string' && Object.hasOwn(TINT, t) ? t : d);                 // never trust a name
const band = (t) => ({ goose: '#b4c2d4', dove: '#ff7fb2', hummingbird: '#8a5cff' })[t] || BURST[TINT[t]][0];

// ================================================================= events. (f: the effects, e: the event, x, y, o: { mine, side })
const NOWHERE = new Set(['rain', 'loan', 'overtime', 'mutate', 'nestUp', 'end', 'zap']);   // these come without a place of their own
const ON = Object.assign(Object.create(null), {
  // ---- small and constant: always cheap, never in the way
  hit(f, e, x, y) {
    if (e.crit) { f.pr = 1; f.pow('pow_gold', x, y, 1, 0.15); const i = f.add(3, TWINK, spr('star'), x, y - 6, (R() - 0.5) * 50, -75, 0.45, 1, 1.25); if (i >= 0) { f.GR[i] = 120; f.VR[i] = (R() - 0.5) * 8; } return; }
    const w = (e.w | 0) & 63; if (f.hits >= 2 + Q * 3 || f.hitT[w] > f.time) return; f.hitT[w] = f.time + 0.11; f.pr = 0;
    const q = el(e.k); if (!q && e.k !== 'duo') return; f.hits++; const a = R() * TAU, hard = clamp(good(e.d, 8) / 60, 0, 0.5);
    if (!q || q === SPL.plain) { f.pow('pow_white', x + cos(a) * 5, y + sin(a) * 5, 0.42 + hard, 0.1); return; }
    const i = f.add(2, TWINK, spr(q.hit), x + cos(a) * 5, y + sin(a) * 4, cos(a) * 46, sin(a) * 30 - 34, 0.24, 0.5, 0.6 + hard); if (i >= 0) f.RO[i] = q === SPL.fire ? 0 : a;
  },
  spawn(f, e, x, y) {
    f.learn(e.lane, x, y); if (e.type === 'gummini' || e.type === 'sandworm') return; const big = e.type === 'giga';
    if (big) { f.pr = 2; f.fling(CHUNK, set('clod0 rock clod1'), 12, x, y, 74, 1.4); f.fling(DUST, spr('puff_dust'), 10, x, y, 58, 1.5); f.ring('dust', x, y, 16, 80, 0.4); f.mark('d_crack', x, y, 0.55, 5, undefined, 0.9); f.kick(3); return; }
    if (f.hits > 1 || f.time < f.hitT[63]) return; f.hitT[63] = f.time + 0.07; f.pr = 0; f.fling(CHUNK, set('clod0 clod1 clod1'), 2.6, x, y, 34, 0.85); f.fling(DUST, spr('puff_dust'), 1.6, x, y, 26, 0.75);
  },
  jump(f, e, x, y) { f.pr = 0; f.fling(DUST, spr('puff_dust'), 3, x, y, 22, 0.7); },
  shot(f, e, x, y) { if (e.k === 'peck' && e.b === undefined) { if (!f.nest) f.nest = { x, y }; } else if (e.k === 'chomp') { f.pr = 0; f.pow('pow_white', x, y, 0.8, 0.12); } },   // mama robin gives away where the nest is
  zap(f, e) { if (!Array.isArray(e.pts) || !Q) return; f.pr = 0; for (let i = 1; i < e.pts.length && i < 7; i++) { const p = e.pts[i]; if (!p || !(p[0] > -99 && p[1] > -99)) continue; f.fling(SPARK, set('bolt_y spark'), 1.5, p[0], p[1], 20, 0.62); } },
  heal(f, e, x, y) {
    const big = e.big, k = (abs(floor(x / 14)) * 7 + abs(floor(y / 14)) * 13) & 63; if (!big && f.healT[k] > f.time) return; f.healT[k] = f.time + 0.34;
    if (big) { f.pr = 2; if (e.fx > -99 && e.fy > -99) { const c = f.act('comet', e.fx, e.fy, 0.24, spr('trail_pink'), null, 0.9); c.x2 = x; c.y2 = y; } f.wait = 0.14; f.ring('pink', x, y, 12, 46, 0.34); f.fling(FLOAT, set('heart heart plus'), 8, x, y, 34, 1.15); return; }
    f.pr = 0; if (e.side === 'worms') f.fling(FLOAT, spr('plus'), 1.4, x, y, 12, 0.72); else f.fling(FLOAT, set('heart plus'), 2, x, y, 24, 0.85);
  },
  shield(f, e, x, y) { f.pr = 1; if (e.tape) { f.ring('gold', x, y, 44, 24, 0.24); f.fling(SUCK, set('bit_tapeworm1 bit_tapeworm0'), 6, x, y, 46, 1.1); f.fling(DUST, spr('puff_sun'), 3, x, y, 30, 0.8); } else { f.ring('w', x, y, 30, 13, 0.22); f.fling(DUST, spr('puff_cream'), 2.4, x, y, 17, 0.55); } },

  // ---- the juicy ones
  pop(f, e, x, y, o) {
    const t = Object.hasOwn(WORM, e.type) ? e.type : 'wiggler', r = clamp(good(e.r, 9), 4, 60); if (o.mine) f.cash('pop', x, y - r * 1.2 - 18, e.cash, 0.4, 52); if (r > 20) return f.boss(x, y, r, t);
    const z = r / 10, many = ++f.loud > 9; f.pow('pow_white', x, y, 1.2 * z, 0.14); f.fling(CHUNK, pieces(t), many ? 3 : 7.5, x, y, r * 4.2, 0.85 + z * 0.15); if (many) return;
    f.ring('w', x, y, r * 0.7, r * 2.5, 0.2); const c = CHARM[t]; if (c && Q) f.fling(FLOAT, set(c), 2, x, y, r * 1.6, 0.85);
  },
  splash(f, e, x, y) {
    const r = clamp(good(e.r, 30), 8, 200), q = el(e.k) || SPL.plain, z = r / 40; if (e.boom) return f.boom(x, y, r, q, e.k === 'fire' && r > 60);
    if (++f.loud > 14) f.pr = 0; if (r < 22) { f.fling(SPLAT, set(q.bits), 3, x, y, r * 1.5, 0.75); return; }
    f.ring(q.ring, x, y, r * 0.35, r, 0.22); f.fling(SPLAT, set(q.bits), 4 + r / 8, x, y, r, 0.65 + z * 0.35); if (r > 27) f.fling(DUST, spr(q.puff), 2.5, x, y, r * 0.75, z * 0.85); if (q.mark) f.mark(q.mark, x, y, min(1, z * 0.66), 1.9, undefined, 0.58);
  },
  react(f, e, x, y) {
    const q = typeof e.k === 'string' && Object.hasOwn(RX, e.k) ? RX[e.k] : null; if (!q) return; const r = clamp(good(e.r, 40), 32, 150), z = r / 40; f.pr = ++f.loud > 4 ? 1 : 2;
    f.pow(q.b, x, y, z * 0.95, 0.2); f.ring(q.o, x, y, r * 0.3, r * 1.12, 0.34); f.fling(CLOUD, set(q.c), q.h === 2 ? 12 : 7, x, y, r, z * 1.05); f.fling(SPLAT, set(q.s), 8, x, y, r * 1.1, 0.8 + z * 0.2); f.fling(CHUNK, set(q.j), 5.5, x, y, r * 1.1, 0.95 + z * 0.1);
    if (q.f) f.fling(FLOAT, set(q.f), 4, x, y, r, 1); if (q.h) { f.wait = 0.08; f.fling(SMOKE, set(q.h === 2 ? 'puff_steam' : 'puff_smoke puff_soot'), q.h === 2 ? 7 : 5, x, y, r * 0.8, z); f.wait = 0; } f.mark(q.m, x, y, min(1, 0.3 + z * 0.3), 2.8, undefined, 0.55); if (q.k) f.kick(q.k); if (q.g) f.glare(0.2, '#ffd9fb', 0.2);
    f.pr = 2; f.sticker(e.k, 'h_' + e.k, e.k, x, y - 52 - r * 0.5);
  },
  duo(f, e, x, y, o) {
    const A = kind(e.a), B = kind(e.b, 'pigeon'), tx = clamp(good(e.tx, x), -50, 690), ty = clamp(good(e.ty, y), -50, 850), r = clamp(good(e.r, 70), 45, 130); f.pr = 2; const a = f.act('comet', x, y, 0.2, spr('trail_' + TINT[A]), null, 1.2); a.x2 = tx; a.y2 = ty; f.fling(PLUME, quill(A), 2, x, y, 28, 0.9);
    const u = good(e.x2, x), v = good(e.y2, y), b = f.act('comet', u, v, 0.2, spr('trail_' + TINT[B]), null, 1.2); b.x2 = tx; b.y2 = ty; if (u !== x || v !== y) f.fling(PLUME, quill(B), 2, u, v, 28, 0.9);
    f.cue(0.15, 'clash', tx, ty, r, A, B); if (o.side === 'birds') f.banner(A, B, tx, ty - r * 0.9 - 24);
  },
  bite(f, e, x, y, o) {
    if (o.mine) f.cash(e.b ?? 'bite', x, y - 32, e.cash, 0.5); const k = (e.b | 0) & 63, d = good(e.d, 5); if (f.biteT[k] > f.time && d < 40) return; f.biteT[k] = f.time + 0.17;
    const q = quill(f.who.get(e.b)?.type); f.fling(PLUME, q, d > 30 ? 5 : 1.5, x, y, 34, d > 30 ? 1.1 : 0.85); if (d > 30) f.pow('pow_red', x + (R() - 0.5) * 16, y + (R() - 0.5) * 16, 1.2, 0.15); f.mark('d_scuff', x, y + 6, 0.95, 3.2, (R() - 0.5) * 2, 0.6);
  },
  nestHit(f, e, x, y, o) {
    if (o.mine) f.cash('nest', x, y - 30, e.cash, 0.5); const d = good(e.d, 5); if (f.biteT[63] > f.time && d < 60) return; f.biteT[63] = f.time + 0.13;
    const big = d >= 60; f.pr = big ? 2 : 1; f.fling(CHUNK, set('twig twig grass'), big ? 11 : 2.4, x, y, big ? 80 : 36, big ? 1.3 : 0.95); f.fling(DUST, spr('puff_dust'), big ? 6 : 1, x, y, big ? 50 : 20, big ? 1.3 : 0.7); if (big) { f.pow('burst_red', x, y, 0.9, 0.18); f.kick(5); }
  },
  eaten(f, e, x, y, o) {
    const t = clamp(good(e.tier), 0, 6), z = 0.95 + t * 0.13, q = quill(e.type); f.forget(x, y); f.pr = 2;
    f.fling(CLOUD, set('puff_white puff_white puff_smoke'), 7 + t, x, y, 30 + t * 5, z * 1.15); f.fling(PLUME, q, 9 + t * 3, x, y, 52 + t * 12, 1.15 + t * 0.1); f.fling(CHUNK, set('clod0 clod1'), 4 + t, x, y, 48, 1); f.ring('w', x, y, 14, 48 + t * 9, 0.32);
    f.act('ghost', x, y, 1.9, null, null, z * 0.95); f.mark('d_mound', x, y + 6, 0.7 + t * 0.05, 7.5, 0, 1); f.kick(1.4 + t * 0.7); if (t > 4) { f.glare(0.34, '#3a1030', 0.5); f.ring('dust', x, y, 30, 170, 0.6); f.fling(PLUME, q, 10, x, y, 150, 1.6); }
    if (o.mine) f.cash('back', x, y + 42, e.back, 0.1);
  },
  gulp(f, e, x, y) { f.pr = 1; f.ring('water', x, y, 34, 8, 0.2); f.fling(SPLAT, set('drop_water dot_water'), 5, x, y, 30, 0.85); f.fling(FLOAT, set('bub_w'), 2.4, x, y, 14, 0.9); },
  steal(f, e, x, y, o) { f.pr = 1; f.fling(CHUNK, set('coin coin bill'), 2.6, x, y, 30, 0.95); if (o.mine) f.cash('steal', x, y - 16, e.cash, 0.4, 50); },
  income(f, e, x, y, o) { f.pr = 1; f.fling(FLOAT, set('coin glint'), 3, x, y - 8, 20, 1); if (o.mine) f.cash('income', x, y - 26, e.cash, 0.3, 30); },

  // ---- building
  place(f, e, x, y) { if (e.b !== undefined) f.who.set(e.b, { type: e.type, x, y }); f.pr = 2; f.fling(DUST, spr('puff_dust'), 9, x, y + 4, 38, 1.1); f.fling(CHUNK, set('grass clod1'), 4, x, y, 46, 0.95); f.fling(PLUME, quill(e.type), 3, x, y, 40, 0.95); f.ring('dust', x, y + 3, 12, 44, 0.26); f.kick(0.9); },
  sell(f, e, x, y, o) { f.forget(x, y); f.pr = 2; f.fling(CLOUD, spr('puff_white'), 8, x, y, 34, 1.3); f.fling(CHUNK, set('coin coin bill'), 7, x, y, 52, 1.1); f.fling(SPARK, spr('glint'), 4, x, y, 40, 1); if (o.mine) f.cash('sell', x, y - 36, e.cash, 0.2); },
  up(f, e, x, y) {
    const t = clamp(good(e.tier, 1), 0, 6); if (e.b !== undefined) f.who.set(e.b, { type: e.type, x, y }); f.pr = 2; if (e.dino) { f.evolve(x, y, kind(e.type)); return; }
    for (let i = 0; i < 3; i++) { f.wait = i * 0.07; const j = f.add(3, TWINK, spr('chev'), x + (i - 1) * 21, y + 12 - (i === 1 ? 9 : 0), 0, -112, 0.8, 0.8, 1.25 + t * 0.07); if (j >= 0) f.DR[j] = 1.6; } f.wait = 0;
    f.ring('gold', x, y, 14, 42 + t * 5, 0.32); f.fling(SPARK, set('glint star glint'), 5 + t * 2, x, y, 40 + t * 4, 1 + t * 0.07); if (t > 2) { f.pow('burst_gold', x, y, 0.85 + t * 0.1, 0.2); f.fling(PARTY, PAPERS(), 5 + t * 2, x, y, 84, 1); f.kick(1.4); }
  },
  fuse(f, e, x, y) { f.pr = 2; const u = good(e.x2, x), v = good(e.y2, y), a = f.act('comet', u, v, 0.3, spr('trail_' + TINT[kind(e.b)]), null, 1.5); a.x2 = x; a.y2 = y; f.forget(u, v); f.fling(CLOUD, spr('puff_white'), 6, u, v, 34, 1.2); f.ring('violet', x, y, 90, 20, 0.3); f.fling(SUCK, set('bolt_p bolt_y spark'), 9, x, y, 84, 1.1); f.cue(0.27, 'splice', x, y, kind(e.a), kind(e.b, 'penguin')); },
  mega(f, e, x, y) { f.pr = 2; f.forget(good(e.x2, x), good(e.y2, y)); f.merge(x, y, good(e.x2, x), good(e.y2, y), kind(e.type)); },
  roar(f, e, x, y) { const r = clamp(good(e.r, 150), 40, 900); f.pr = 2; if (e.mega) return; f.wait = BANG + 0.05; f.ring('fire', x, y, 34, r * 1.1, 0.5); },          // the mega roar is part of doom()
  nestUp(f, e) { const n = f.nest; if (!n) return; f.pr = 2; for (let i = 0; i < 5; i++) { f.wait = i * 0.06; const j = f.add(3, TWINK, spr('chev'), n.x + (i - 2) * 22, n.y + 16 - (i & 1) * 12, 0, -140, 0.9, 1, 1.45); if (j >= 0) f.DR[j] = 1.5; } f.wait = 0; f.ring('gold', n.x, n.y, 24, 84, 0.4); f.fling(CHUNK, set('twig grass twig'), 9, n.x, n.y, 84, 1.15); f.fling(SPARK, set('glint star'), 9, n.x, n.y, 74, 1.2); f.pow('burst_gold', n.x, n.y, 1.4, 0.2); f.kick(1.8); },
  mutate(f, e, x, y, o) { if (o.side !== 'worms') return; f.pr = 1; for (const h of f.holes) { const [u, v] = h.pts[0]; f.fling(FLOAT, set(['chev_g bub_g', 'chev_g star', 'chev_g bub_v'][['skin', 'teeth', 'slime'].indexOf(e.k)] || 'chev_g'), 6, u, v + 12, 44, 1.1); f.ring('acid', u, v, 20, 50, 0.3); } },

  // ---- powers and weather
  honk(f, e, x, y) { const r = clamp(good(e.r, 84), 30, 260); f.pr = 1; f.ring('w', x, y, r * 0.25, r, 0.28); f.wait = 0.07; f.ring('gold', x, y, r * 0.15, r * 0.82, 0.3); f.wait = 0; f.fling(SPARK, spr('note'), 2, x, y, r * 0.8, 0.8); const l = f.seen.get('honk'); if (l !== undefined && f.time - l < 2.4) return; f.seen.set('honk', f.time); f.act('word', clamp(x, 50, f.W - 50), max(30, y - 38), 0.6, null, wordSpr('honk')).rot = (R() - 0.5) * 0.4; },
  pulse(f, e, x, y) { const r = clamp(good(e.r, 80), 20, 260); f.pr = 1; f.ring('water', x, y, r * 0.2, r, 0.3); f.fling(SPARK, set('flake glint_ice'), e.k === 'freeze' ? 12 : 6, x, y, r, 1); f.fling(DUST, spr('puff_snow'), e.k === 'freeze' ? 8 : 4, x, y, r * 0.9, 1); },
  power(f, e, x, y) {
    const cx = f.W / 2, cy = f.H * 0.4; f.pr = 2;
    switch (e.k) {
      case 'rooster': f.act('rays', cx, cy, 1.3, null, null, 2.6); f.sticker('rooster', 'h_rooster', 'crow', cx, cy, 1.25, 1.25); f.glare(0.3, '#ffe9a0', 0.35); f.ring('gold', cx, cy, 40, 185, 0.5); f.wait = 0.1; f.fling(FLOAT, set('note'), 9, cx, cy, 170, 1.5); f.kick(2.4); break;
      case 'flyby': { const a = f.act('flock', x, y, 1.75), b = f.act('shades', x, y, 1.75); a.z = b.z = x < cx ? 1 : -1; for (let i = 0; i < 9; i++) { f.wait = 0.34 + i * 0.1; const j = f.add(2, DRIP, spr('drop_poop'), x + (R() - 0.5) * 120, y - 84 + (R() - 0.5) * 100, 0, 150, 0.42, 1, 1.3); if (j >= 0) f.GR[j] = 380; } break; }
      case 'hug': f.sticker('hug', 'h_heart', 'hug', cx, cy, 1.25, 1.2); f.glare(0.18, '#ffc0dc', 0.3); f.ring('pink', cx, cy, 40, 185, 0.5); f.fling(FLOAT, set('heart'), 16, cx, cy, 230, 1.5); break;
      case 'sic': f.ring('fire', x, y, 96, 26, 0.3); f.pow('burst_red', x, y, 0.95, 0.2); f.fling(FLOAT, spr('anger'), 2.6, x, y - 12, 34, 1); f.act('word', clamp(x, 66, f.W - 66), max(34, y - 44), 0.85, null, wordSpr('sic')).rot = -0.08; break;
      case 'rage': f.sticker('rage', 'h_rage', 'rage', cx, cy, 1.25, 1.15); f.glare(0.26, '#ff3b30', 0.4); f.kick(3.4); f.fling(FLOAT, spr('anger'), 9, cx, cy, 190, 1.2); break;
      case 'burrow': f.sticker('burrow', 'h_burrow', 'dig', cx, cy, 1.25, 1.1); f.fling(CHUNK, set('clod0 clod1 clod0'), 18, cx, cy, 150, 1.4); f.fling(DUST, spr('puff_dust'), 8, cx, cy, 100, 1.8); f.kick(2.6); break;
      case 'mud': f.ring('dust', x, y, 20, 84, 0.36); f.fling(SPLAT, set('drop_mud drop_mud dot_mud'), 14, x, y, 92, 1.4); f.fling(CLOUD, spr('puff_mud'), 7, x, y, 62, 1.5); f.fling(FLOAT, set('bub_m plus'), 6, x, y, 54, 1.1); f.kick(1.4);
    }
  },
  rain(f, e, x, y, o) {
    f.wet = e.on ? 1 : 0; if (!e.on) return; f.pr = 2; f.glare(0.2, '#d6ecff', 0.3);                                             // payday for both sides: coins for the worms, seeds for the birds
    const s = o.side === 'worms' ? set('coin coin bill') : set('seed seed seed'); for (let i = 0; i < 22 * LOTS[Q]; i++) { f.wait = 0.15 + R() * 0.9; const u = 40 + R() * (f.W - 80), v = 120 + R() * (f.H - 220), j = f.add(3, BIT, s[i % 3], u, v - 330, (R() - 0.5) * 30, 260, 1.15 + R() * 0.3, 1, 1.25); if (j >= 0) { f.GR[j] = 620; f.VR[j] = (R() - 0.5) * 12; f.FL[j] = v; } }
  },
  barrage(f, e, x, y) {
    f.learn(e.lane, x, y); const n = clamp(good(e.n, 5), 1, 60), w = Array.isArray(e.f) ? BARRAGE.filter((b) => e.f.includes(b.id)).pop() : null; f.pr = 2;
    f.fling(CHUNK, set('clod0 clod1 rock'), 7 + n / 4, x, y, 60 + n, 1.25); f.fling(DUST, spr('puff_dust'), 7 + n / 6, x, y, 50 + n * 0.7, 1.4); f.ring('dust', x, y, 18, 70 + n, 0.4); f.kick(1.5 + n / 9);
    if (w) { const all = w.id === 'wormageddon'; if (all) { f.glare(0.3, '#ff3b30', 0.4); f.kick(7); } f.hero(w.n + '!', x, y > 400 ? y - 74 : max(y + 74, 215), all ? 1.2 : 0.72, all ? 1.8 : 1.3, '#ffffff', all ? '#ff6a4a' : '#ffa9b9'); }
  },
  quake(f, e, x, y) {
    f.pr = 2; f.mark('d_crater', x, y, 1.5, 12, undefined, 0.9); f.mark('d_crack', x, y, 1.5, 12, undefined, 0.9); f.ring('dust', x, y, 30, 180, 0.55); f.wait = 0.12; f.ring('dust', x, y, 20, 130, 0.5); f.wait = 0; f.pow('burst_gold', x, y, 2, 0.24);
    f.fling(FOUNTAIN, set('clod0 rock clod0 clod1'), 20, x, y, 130, 1.7); f.fling(DUST, spr('puff_dust'), 18, x, y, 130, 2.4); f.wait = 0.2; f.fling(SMOKE, spr('puff_dust'), 8, x, y, 110, 2.2); f.kick(9); f.cue(0.3, 'kick', 6); f.cue(0.6, 'kick', 4);
  },
  home(f, e, x, y) { f.pr = 2; f.mark('d_crater', x, y, 1.2, 9, undefined, 0.8); f.ring('dust', x, y, 20, 130, 0.5); f.fling(FOUNTAIN, set('clod0 rock clod0 clod1'), 14, x, y, 100, 1.5); f.fling(DUST, spr('puff_dust'), 12, x, y, 100, 2); f.kick(4); f.sticker('home', 'h_burrow', 'burp', x, y - 70, 1.1, 1.2); },
  wake(f) { const x = f.W / 2, y = f.H * 0.62; f.pr = 2; f.glare(0.22, '#ffb36b', 0.6); f.kick(8); f.cue(0.35, 'kick', 6); f.cue(0.8, 'kick', 7); f.fling(DUST, spr('puff_dust'), 14, x, y, 260, 2.2); },
  tunnel(f, e, x, y) { f.pr = 2; f.rumble(x, y, 4); f.pr = 2; f.fling(DUST, spr('puff_dust'), 6, x, y, 44, 1.2); f.ring('dust', x, y, 8, 46, 0.4); for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(); f.mark('d_crack', x + cos(a) * 34, y + sin(a) * 30, 0.24, 2.4); } f.kick(2.4); },
  tunnelOpen(f, e, x, y) {
    f.pr = 2; f.pow('burst_brown', x, y, 1.15, 0.2); f.ring('dust', x, y, 16, 92, 0.42); f.fling(FOUNTAIN, set('clod0 clod1 clod0 rock'), 20, x, y, 112, 1.4); f.fling(DUST, spr('puff_dust'), 11, x, y, 62, 1.6); f.wait = 0.1; f.fling(SMOKE, spr('puff_dust'), 4, x, y, 50, 1.2); f.wait = 0;
    f.mark('d_crack', x, y, 0.62, 6, undefined, 0.9); f.kick(5); f.sticker('tunnel', 'h_surprise', 'surprise', x, y - 92, 1.08, 1.15);
  },

  // ---- the match itself
  loan(f, e, _x, _y, o) { const x = f.W / 2, y = f.H * 0.3; f.pr = 2; if (f.time - (f.seen.get('loan') ?? -9) < 0.8) return; f.sticker('loan', 'h_bag', o.side === 'worms' ? '' : 'loan', x, y, 1.25, 1.7); f.fling(FOUNTAIN, set('coin coin bill'), 14, x, y, 130, 1.4); f.ring('gold', x, y, 20, 120, 0.4); },
  overtime(f) { const x = f.W / 2, y = f.H * 0.4; f.pr = 2; f.act('rays', x, y, 1.9, null, null, 2.4); f.sticker('late', 'h_clock', '', x, y, 1.45, 1.9); f.glare(0.3, '#ff6a4a', 0.4); f.kick(4); for (const t of [0.25, 0.5, 0.75]) f.cue(t, 'kick', 2.6); f.fling(FLOAT, spr('note'), 7, x, y, 150, 1.5); },
  end(f, e) { f.pr = 2; f.winner = e.winner === 'worms' ? 'worms' : 'birds'; f.party = 2.8; f.glare(0.4, f.winner === 'birds' ? '#ffe9a0' : '#ffb3a0', 0.5); f.kick(4); const x = f.W / 2, y = f.H * 0.42; f.fling(PARTY, PAPERS(), 30, x, y, 330, 1.4); f.fling(SPARK, set('star glint'), 14, x, y, 260, 1.8); f.ring('gold', x, y, 40, 185, 0.5); },
});
const FOUNTAIN = { L: 2, m: BIT, a: 0.25, b: 1, r0: 0.08, d: 0.9, g: 760, up: 330, sp: 11, l0: 0.85, l1: 1.25, k0: 0.8, k1: 1.35, w: 0.07, tilt: 1 };
