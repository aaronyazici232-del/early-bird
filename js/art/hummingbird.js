// HUMMINGBIRD: the smallest bird in the yard, and the last one to be told. Runs on sugar, never lands.
// A is a flying ace (goggles, waxed moustache, pincushions for bombs), B has swallowed a thunderstorm.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, glow, dark, lite, star, rrect, alpha, INK, TAU } from './kit.js';

const C = {
  body: '#12b583', back: '#0a8577', lite: '#86f7c0', head: '#1ecb90', ruby: '#f0244f', rubyL: '#ff8fa6', belly: '#f3fff0',
  beak: '#ffb72e', air: '#e8fbff', tail: '#0d8683', leather: '#9a5a31', fleece: '#fff0d0', brass: '#ffc93c', glass: '#a5ebff', silk: '#fff9ec',
  candy: '#ff3b62', volt: '#ffe43a', night: '#3b41a6', storm: '#565ed0', cloud: '#8f8cc4', copper: '#ea8a48', flower: '#ff7fb2', mouth: '#8f1d35', tongue: '#ff7f9c',
};

// ---------------------------------------------------------------- shapes
const many = (n, fn) => (g) => { for (let i = 0; i < n; i++) fn(i)(g); };                       // n shapes in one path: one fill, one outline
const fuse = (g, path, c, w = 5) => { line(g, path, w); g.beginPath(); path(g); g.fillStyle = c; g.fill(); };       // overlapping shapes, one common outline
const bez = (P, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * P[0] + b * P[2] + c * P[4] + d * P[6], a * P[1] + b * P[3] + c * P[5] + d * P[7]]; };
const outline = (g, L, R) => { [...L, ...R.reverse()].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); };
// a strip along a cubic curve P; w0, w1 half widths; skew slants its ends (candy stripes)
const strip = (P, w0, w1, t0 = 0, t1 = 1, n = 12, skew = 0) => (g) => {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) for (const s of [1, -1]) {
    const t = t0 + ((t1 - t0) * i) / n + s * skew, [x, y] = bez(P, t), [ax, ay] = bez(P, t - 0.01), [bx, by] = bez(P, t + 0.01), l = Math.hypot(bx - ax, by - ay) || 1, w = (w0 + (w1 - w0) * t) * s;
    (s > 0 ? L : R).push([x - ((by - ay) / l) * w, y + ((bx - ax) / l) * w]);
  }
  outline(g, L, R);
};
const ribbon = (g, P, w0, w1, c1, c2, cuts, o = {}) => shape(g, strip(P, w0, w1), c1, { w: 2.3, rim: 0.08, rimW: 1.4, ...o, clip: (q) => { q.fillStyle = c2; for (const [a, b] of cuts) { q.beginPath(); strip(P, w0 + 2, w1 + 2, a, b, 4, o.skew ?? 0.04)(q); q.fill(); } } });
const stripes = (n) => Array.from({ length: n }, (_, i) => [(i + 0.25) / n, (i + 0.75) / n]);
// storm bands: n arms that leave a disc of radius r0 and thin out towards r1
const swirl = (n, r0, r1, w0, sweep, rot, u0 = 0) => many(n, (i) => (p) => { const L = [], R = []; for (let j = 0; j <= 12; j++) { const u = u0 + ((1 - u0) * j) / 12, q = rot + (i * TAU) / n + u * sweep, r = r0 + (r1 - r0) * u, w = w0 * Math.pow(1 - u, 0.8) + 0.3; L.push([Math.cos(q) * (r + w), Math.sin(q) * (r + w)]); R.push([Math.cos(q) * (r - w), Math.sin(q) * (r - w)]); } outline(p, L, R); });
const spiral = (x, y, r, turns, a0 = 0) => (p) => { for (let i = 0; i <= 30; i++) { const u = i / 30, q = a0 + u * turns * TAU; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r * u, y + Math.sin(q) * r * u); } };
const zig = (...p) => (g) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
const arcing = (g, path, w = 2, c = '#fff6a8') => { line(g, path, w + 3.4); line(g, path, w, c); };      // electricity
const BOLT = poly(0, -10, -5.4, 1.6, -0.9, 1.6, -3.6, 10.6, 5.8, -2.8, 1.3, -2.8, 5.4, -10);
const bolt = (g, x, y, rot, s, c = C.volt, w = 2.2) => at(g, x, y, rot, s, (k) => shape(k, BOLT, c, { w: w / Math.sqrt(s), rim: 0 }));
// clouds: a pile of circles [x, y, r] with one common outline and lighter tops
const cloud = (g, L, c, w = 5, dx = 0, dy = -0.12) => {
  const p = (k) => (q) => { for (const [x, y, r] of L) { const X = x + (k < 1 ? r * dx : 0), Y = y + (k < 1 ? r * dy : 0); q.moveTo(X + r * k, Y); q.arc(X, Y, r * k, 0, TAU); } };
  fuse(g, p(1), c, w); g.beginPath(); p(0.66)(g); g.fillStyle = lite(c, 0.45); g.fill();
};
const drops = (L) => (p) => { for (const [x, y, r] of L) { p.moveTo(x, y - r * 1.9); p.quadraticCurveTo(x + r * 1.3, y - r * 0.2, x + r, y + r * 0.3); p.arc(x, y + r * 0.3, r, 0, Math.PI); p.quadraticCurveTo(x - r * 1.3, y - r * 0.2, x, y - r * 1.9); p.closePath(); } };

// ---------------------------------------------------------------- bird pieces
// one narrow wing along +x, leading edge on the -y side. GHOST is what is left of it at 50 beats a second
const BLADE = (p) => { p.moveTo(-4, -2.8); p.bezierCurveTo(7, -9.8, 24, -9.6, 35.5, 3); p.quadraticCurveTo(30, 6, 25.6, 4.4); p.quadraticCurveTo(21.6, 9.2, 16.4, 7); p.quadraticCurveTo(12, 10.6, 6.4, 8); p.quadraticCurveTo(1, 8.8, -4, 3.6); p.closePath(); };
const GHOST = (p) => { p.moveTo(-4, -2); p.bezierCurveTo(7, -9, 24, -9, 35.5, 1.5); p.bezierCurveTo(24, 8.6, 8, 9, -4, 3); p.closePath(); };
const blade = (g, rot, c, volt, al = 1) => at(g, 0, 0, rot, 1, (k) => {
  if (al < 1) { k.globalAlpha *= al; shape(k, GHOST, c, { w: 1.3, rim: 0 }); return; }
  shape(k, BLADE, c, { w: 2.5, rim: 0.1, rimW: 1.8, clip: (q) => { q.fillStyle = volt ? C.night : C.body; q.beginPath(); q.ellipse(-1, 0, 10.6, 12, 0, 0, TAU); q.fill(); } });
  if (volt) shape(k, poly(7, -4.6, 18.4, -5.6, 16.6, -1.6, 31, 1.4, 15, 5, 16.6, 1, 6, 2.2), C.volt, { w: 1.9, rim: 0 });
  else line(k, (p) => { p.moveTo(12, 2); p.quadraticCurveTo(15, 3, 16.6, 6.2); p.moveTo(18, 0.2); p.quadraticCurveTo(23.4, 0.6, 25.6, 3.8); }, 1.7, '#8fb6d2');
});
const F = 0.92, B = 2.1;                                                                          // the two ends of a wing beat
function wings(g, o, volt) {
  const back = o.t && o.atk < 0.3, both = o.atk > 0.3, c = volt ? '#ffe96a' : C.air, real = volt ? C.storm : C.air, q = (s) => F + (B - F) * (back ? 1 - s : s);
  mirror(g, (k) => at(k, 1, 7.6, 0, 1, (m) => {
    m.beginPath(); m.moveTo(0, 0); m.arc(0, 0, 35.5, F, B); m.closePath(); m.fillStyle = alpha(c, 0.42); m.fill();                         // swept area
    for (const [s, al] of both ? [[0.5, 0.55]] : [[0.68, 0.34], [0.34, 0.62]]) blade(m, q(s), c, volt, al);
    line(m, (p) => { const a = (F + B) / 2; p.arc(0, 0, 37, a - 0.24, a + 0.24); }, 2, '#ffffff');
    if (both) blade(m, B, real, volt); blade(m, back ? B : F, real, volt);
  }));
}
function tail(g, spread, c = C.tail) {
  for (const [i, l] of [[-2, 23], [2, 23], [-1, 20], [1, 20], [0, 17]]) at(g, -10, 0, Math.PI + (i * spread) / 4, 1, (k) => shape(k, (p) => { p.moveTo(0, -2.2); p.lineTo(l * 0.84, -4); p.quadraticCurveTo(l * 1.1, 0, l * 0.84, 4); p.lineTo(0, 2.2); p.closePath(); }, c, { w: 2.2, rim: 0, clip: (q) => { q.fillStyle = '#ffffff'; q.fillRect(l * 0.7, -6, 12, 12); } }));
}
const taper = (x, len, w, tip = 0.8) => (p) => { p.moveTo(x, -w); p.quadraticCurveTo(x + len * 0.4, -w * 0.5, x + len, -tip); p.quadraticCurveTo(x + len + tip * 1.6, 0, x + len, tip); p.quadraticCurveTo(x + len * 0.4, w * 0.5, x, w); p.closePath(); };
const straw = (g, x, y, rot, len, w, c) => at(g, x, y, rot, 1, (k) => shape(k, rrect(0, -w, len, w * 2, 1), '#ffffff', { w: 2.2, rim: 0, clip: (q) => { q.fillStyle = c; const d = w * 3; for (let i = 0; i * d < len; i++) { q.beginPath(); q.moveTo(i * d, -w); q.lineTo(i * d + d * 0.55, -w); q.lineTo(i * d + d * 0.85, w); q.lineTo(i * d + d * 0.3, w); q.fill(); } } }));
// a tomato pincushion: eight needles, one for every direction
function pincushion(g, x, y, r, rot) {
  at(g, x, y, rot, 1, (k) => {
    shape(k, many(8, (i) => at2(0, 0, (i * TAU) / 8, poly(r * 0.7, -r * 0.42, r * 2.05, 0, r * 0.7, r * 0.42))), '#f2f8ff', { w: Math.min(2.2, r * 0.22), rim: 0 });
    shape(k, ell(0, 0, r), C.ruby, { w: 2.3, rim: 0.18, rimW: r * 0.2, hi: [-r * 0.4, -r * 0.48, r * 0.3, r * 0.18, -0.6, 0.75] });
    shape(k, star(0, 0, 5, r * 0.66, r * 0.28, 0.3), '#63d76c', { w: Math.min(2, r * 0.2), rim: 0 });
  });
}
function coil(g, x, y, rot, s = 1) {                                                              // tesla coil along +x
  at(g, x, y, rot, s, (k) => {
    shape(k, rrect(-2, -2.6, 18, 5.2, 1), '#4a4a78', { w: 2, rim: 0 });
    shape(k, many(3, (i) => rrect(0.4 + i * 4.8, -5.8 + i * 0.8, 3.4, 11.6 - i * 1.6, 1.5)), C.copper, { w: 1.9, rim: 0 });
    shape(k, ell(18, 0, 5.2), '#e2f7ff', { w: 2.3, rim: 0.12, rimW: 1.6, hi: [17, -1.6, 2, 1.3, 0, 1] });
  });
}
const goggle = (g, x, y, r, o = {}) => { shape(g, ell(x, y, r + (o.rim || 2.3)), C.brass, { w: 2.2, rim: 0.1, rimW: 1 }); eye(g, x, y, r, { white: C.glass, p: 0.5, w: 1.8, ...o }); };
const scales = (g, pts, r, c, w) => line(g, (p) => { for (const [x, y] of pts) { p.moveTo(x - r, y - r * 0.5); p.quadraticCurveTo(x, y + r * 0.9, x + r, y - r * 0.5); } }, w, c);

export const hummingbird = {
  parts: {
    under(g, o) {
      const T = o.tier, S = o.spec === 1, a = o.atk;
      tail(g, 1.15 + a * 0.8, S ? '#2b62a8' : C.tail);
      wings(g, o, S);
      if (o.spec === 0 && T >= 4) mirror(g, (k) => pincushion(k, -10 - a * 2, 21.5, 7.6, 0.39));
      if (S && T >= 4) { mirror(g, (k) => coil(k, -9, 10, 2.42, 1.06)); arcing(g, o.t || a ? zig(-23, -24, -31, -16, -25, -11, -33, -3, -26, 2, -33, 10, -27, 15, -23, 24) : zig(-23, -24, -27, -15, -33, -10, -26, -2, -33, 3, -25, 11, -31, 16, -23, 24), 2.2); }
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, S = o.spec === 1, a = o.atk, f = (o.t - 0.25) * 10;
      shape(g, loop(13, 0, 9, 9, -1, 12.2, -10, 9, -17, 0, -10, -9, -1, -12.2, 9, -9), C.body, { rimW: 3.4, hi: [-3, 0, 6, 3, 0, 0.3] });
      if (!S || T < 4) line(g, (p) => { for (const [x, y] of [[-9, 4], [-9, -4], [-4, 0], [-4, 7.4], [-4, -7.4]]) { p.moveTo(x + 1.6, y - 2.8); p.quadraticCurveTo(x - 2, y, x + 1.6, y + 2.8); } }, 1.8, C.lite);
      const neck = [5, -12.8, -4.8, -7, -4.8, 7, 5, 12.8];
      if (T === 1 || (T === 2 && o.spec < 0)) {                                                    // T1: candy-striped scarf
        ribbon(g, [-2, 2, -14, 2 + f, -22, 14 - f, -37, 8 + f], 3.8, 5, '#ffffff', C.candy, stripes(6));
        ribbon(g, [-2, -2, -12, -3, -18, -14 - f, -29, -11], 3.4, 4.4, '#ffffff', C.candy, stripes(4));
        ribbon(g, neck, 3.5, 3.5, '#ffffff', C.candy, stripes(5));
      }
      if (A) {                                                                                     // A: the scarf of an ace
        ribbon(g, [-2, 0, -15, 7 + f, -25, -9 - f, -42, 2 + f], 4, 6.2, C.ruby, C.silk, [[0.68, 0.8], [0.9, 1.1]]);
        ribbon(g, neck, 3.5, 3.5, C.silk, C.silk, []);
      }
      if (S && T >= 4) { cloud(g, [[-9, 0, 8], [-1, 1, 6.4], [-17.6, 1.4, 6.6], [-5, -6.4, 6.4], [-14, -5.4, 6.2], [-6, 6.4, 6.2], [-14, 6.4, 5.8]], C.cloud); bolt(g, -9, 0, Math.PI / 2, 1.1); }
      if (S) mirror(g, (k, s) => { const u = (s > 0) === !!o.t; shape(k, star(u ? 27 : 24, u ? 33 : 25, 4, 6, 2.1, u ? 0.4 : 0), C.volt, { w: 1.7, rim: 0 }); if (T < 4) shape(k, star(u ? -21 : -18, u ? 24 : 32, 4, 6.4, 2.2, u ? 0.1 : 0.5), C.volt, { w: 1.7, rim: 0 }); });
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, S = o.spec === 1, a = o.atk, two = T === 2 && o.spec < 0;
      at(g, a * 2, 0, 0, 1, (k) => {
        mirror(k, (m) => shape(m, (p) => { p.moveTo(19, 3); p.quadraticCurveTo(19, 13.8, 9, 17); p.quadraticCurveTo(1, 19, -5, 15); p.quadraticCurveTo(2.6, 13, 3, 5); p.closePath(); }, C.ruby, { w: 2.4, rim: 0.12, rimW: 2, hi: [8, 13.4, 4, 1.4, -0.3, 0.55] }));       // the famous ruby throat, flared
        if (S) shape(k, (p) => { for (let i = 0; i <= 10; i++) { const q = 1.5 + (i / 10) * (TAU - 3), r = i % 2 ? 22 + (i === 5 ? 2 : 0) : 10.6, d = i % 2 ? (o.t ? 0.1 : -0.1) : 0; p[i ? 'lineTo' : 'moveTo'](13 + Math.cos(q + d) * r, Math.sin(q + d) * r); } p.closePath(); }, C.volt, { w: 2.2, rim: 0 });       // static hair
        if (two) mirror(k, (m) => straw(m, 19, 3.3, 0.21, 25.4, 2.5, C.candy));
        else { shape(k, taper(20, 24, 3.7), C.beak, { w: 2.3, rim: 0 }); line(k, (p) => { p.moveTo(24, 0); p.lineTo(33, 0); }, 1.3, '#fff0b8'); }
        if (a > 0.3) shape(k, two ? many(2, (i) => star(41, i ? 8.4 : -8.4, 4, 5.6, 2.1)) : star(40.4, 0, 4, 6.4, 2.3), '#fffbd0', { w: 1.6, rim: 0 });
        shape(k, ell(13, 0, 10.8, 10.4), C.head, { rimW: 3, hi: [8.6, 0, 3, 4.4, 0, 0.4] });
        if (A) {                                                                                   // leather cap, brass goggles
          shape(k, loop(18, 0, 17, 9.4, 11, 12.4, 3, 8.4, 0.4, 0, 3, -8.4, 11, -12.4, 17, -9.4), C.leather, { w: 2.4, rimW: 2.4, hi: [6.4, 0, 2.4, 4.4, 0, 0.3] });
          line(k, (p) => { p.moveTo(2, 0); p.lineTo(16, 0); }, 1.8, dark(C.leather, 0.45)); line(k, (p) => { p.moveTo(10.6, -11.4); p.quadraticCurveTo(14, 0, 10.6, 11.4); }, 2.6, dark(C.leather, 0.55));
          mirror(k, (m) => goggle(m, 18, 7, 5.6, { lx: 0.45, ly: -0.2 }));
        } else mirror(k, (m) => eye(m, 17.2, 7, S ? 6.4 : 6, { lx: 0.45, ly: -0.2, p: S ? 0.34 : T === 1 || two ? 0.7 : 0.58 }));
      });
    },
    over() {},
  },

  dino(g, o) {                                                                                     // tier 5: pterodactyl, still beating its wings like a hummingbird
    const M = !!o.mega, A = o.spec !== 1 && !M, a = o.atk, t = o.t, sw = (t - 0.25) * 8, c = pal(o);
    at(g, 0, 0, 0, M ? 1.36 : 1, (k) => {
      if (M) hurricane(k, t, a);
      const P = a > 0.3 ? [A ? 0.44 : -0.16, 1] : t ? [0.28, 0.84] : [-0.12, 1], Q = a > 0.3 ? [0.1, 0.9] : t ? [-0.12, 1] : [0.28, 0.84];
      const put = (m, [r, s], fn) => at(m, 8, 7, r, 1, (w) => { w.scale(1, s); w.translate(-8, -7); fn(w); });
      mirror(k, (m) => put(m, Q, (w) => { w.globalAlpha *= 0.34; shape(w, SAIL, c.sail, { w: 1.6, rim: 0 }); }));                         // where the wing was a moment ago
      if (M) mirror(k, (m, s) => { const P2 = [-14, 3, -32, 1, -30, 30 + s * sw * 0.5, -48, 31 + s * sw]; line(m, (p) => { p.moveTo(P2[0], P2[1]); p.bezierCurveTo(...P2.slice(2)); }, 6.4); line(m, (p) => { p.moveTo(P2[0], P2[1]); p.bezierCurveTo(...P2.slice(2)); }, 2.8, '#ffc93c'); shape(m, ell(-49, 31 + s * sw, 9, 7.6), '#7a4cf0', { w: 2.4, rim: 0.14, rimW: 2, hi: [-50, 28 + s * sw, 4, 1.8, 0, 0.5] }); shape(m, ell(-49, 31 + s * sw, 3.6, 3), '#ffe15a', { w: 1.8, rim: 0 }); });       // two long tail feathers with a paddle each
      else {
        tube(k, (p) => { p.moveTo(-16, 0); p.quadraticCurveTo(-30, sw * 0.4, -44, sw); }, c.body, 5, { w: 4.4 });
        if (A) at(k, -45, sw, 0, 1, (m) => shape(m, poly(7, 0, -4, -9, -15, 0, -4, 9), '#ffffff', { w: 2.3, rim: 0, clip: chequer(-15.4, -8.8, 4.4, 6, 4) })); else bolt(k, -49, sw, 1.25, 1.2, c.crest, 2.3);
      }
      mirror(k, (m) => { tube(m, (p) => { p.moveTo(-14, 7); p.lineTo(-27, 12); }, c.body, 4.4, { w: 4.2 }); shape(m, many(3, (i) => at2(-27, 12, 2.76 + (i - 1) * 0.6, poly(0, -1.8, 7, 0, 0, 1.8))), '#fff6e0', { w: 1.7, rim: 0 }); });
      mirror(k, (m) => put(m, P, (w) => sail(w, c, !A && !M)));
      if (A) mirror(k, (m) => { const x = -2 + a * 3; shape(m, loop(x - 10, 16.4, x - 17, 20.6, x - 27 - t * 6 - a * 6, 16.4, x - 17, 12.2), '#ff8a1c', { w: 2, rim: 0 }); shape(m, ell(x - 14, 16.4, 4.6, 2), '#fff3a0', { w: 0, rim: 0 }); shape(m, rrect(x - 13, 11.2, 23, 10.4, 5), c.st, { w: 2.3, rim: 0.14, rimW: 1.8, hi: [x + 1, 13.8, 6, 1.3, 0, 0.6], clip: (q) => { q.fillStyle = '#ffffff'; q.fillRect(x + 3, 10, 12, 14); } }); });       // turbo boosters
      shape(k, loop(19, 0, 12, 10, 0, 12.4, -13, 9, -22, 0, -13, -9, 0, -12.4, 12, -10), c.body, { rimW: 3.4, clip: (q) => { q.fillStyle = c.st2; q.fillRect(-30, -5.4, 60, 10.8); q.fillStyle = c.st; q.fillRect(-30, -2.3, 60, 4.6); } });
      if (!A && !M) {                                                                              // a thundercloud worn as a fur collar
        mirror(k, (m, s) => { bolt(m, -13, 19 + (s > 0 === !!t ? 2 : 0), 1.3, 0.8); });
        cloud(k, [[8, 15, 6.4], [0, 16.4, 7], [-7.4, 12.4, 7], [-11.6, 5, 6.8], [-11.6, -5, 6.8], [-7.4, -12.4, 7], [0, -16.4, 7], [8, -15, 6.4]], '#a7a5dc', 5, 0, 0);
      }
      at(k, 15 + a * 2.6, 0, 0, 1.2, (h) => dactylHead(h, c, o));
      if (M && a > 0.3) mirror(k, (m) => { bolt(m, 50, 31, -0.9, 1.5); bolt(m, -33, 50, 0.9, 1.3); });
    });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, S = o.spec === 1;
    if (T >= 5) return o.mega ? eyeOfTheStorm(g, o) : dactylFace(g, o);
    at(g, T === 2 ? 0 : S && T >= 4 ? -3 : -5, S && T >= 4 ? 10 : A ? 3 : 0, 0, S && T >= 4 ? 0.92 : 1, (k) => bust(k, T, A, S));
  },
};
function at2(x, y, r, path) { return (g) => { g.translate(x, y); g.rotate(r); path(g); g.rotate(-r); g.translate(-x, -y); }; }   // a path, moved and turned
const chequer = (x, y, s, nx, ny) => (q) => { q.fillStyle = '#2b2333'; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if ((i + j) % 2) q.fillRect(x + i * s, y + j * s, s, s); };

// ---------------------------------------------------------------- portrait, tiers 0-4
const tip = (rot, len) => [Math.cos(rot) * len, 7 + Math.sin(rot) * len];
const billF = (g, rot, len, c = C.beak) => at(g, 0, 7, rot, 1, (k) => { shape(k, (p) => { p.moveTo(-3, -5); p.quadraticCurveTo(len * 0.35, -3.6, len, -1); p.quadraticCurveTo(len + 1.6, 0, len, 1); p.quadraticCurveTo(len * 0.35, 3.6, -3, 5); p.quadraticCurveTo(-7, 0, -3, -5); p.closePath(); }, c, { w: 2.6, rim: 0, hi: [7, -1.9, 6, 1.1, 0.06, 0.75] }); line(k, (p) => { p.moveTo(-2, 0.8); p.lineTo(len * 0.55, 0.5); }, 1.5, dark(c, 0.4)); });
const lens = (g, x, y, r, o = {}) => { shape(g, ell(x, y, r + 3), C.brass, { w: 2.5, side: 1, sx: 2, sy: 2, rim: 0.2 }); eye(g, x, y, r, { white: C.glass, p: 0.5, w: 2.2, ...o }); line(g, (p) => { p.moveTo(x - r * 0.62, y - r * 0.1); p.lineTo(x - r * 0.1, y - r * 0.66); }, 2.6, alpha('#ffffff', 0.85)); };
function bust(g, T, A, S) {
  const two = T === 2 && !A && !S, wet = S && T >= 4, pins = A && T >= 4;
  if (wet) { flip(g, (k) => coil(k, -43, 55, -Math.PI / 2, 1.75)); arcing(g, zig(-43, 24, -37, 14, -44, 4, -36, -6, -39, -16), 2.6); arcing(g, zig(43, 24, 47, 13, 39, 5, 45, -6, 38, -16), 2.6); }
  flip(g, (k) => at(k, -14, 32, Math.PI, 1.12, (q) => { q.scale(1, -1); for (const [r, al] of [[1.02, 0.35], [0.68, 0.6], [0.3, 1]]) blade(q, r, al < 1 ? (S ? '#ffe96a' : C.air) : S ? C.storm : C.air, S, al); line(q, (p) => p.arc(0, 0, 37.4, 0.5, 0.85), 2, '#ffffff'); }));
  if (pins) { pincushion(g, -32, 33, 11.4, 0.2); pincushion(g, 45.4, 43, 10.6, 0.39); }
  shape(g, loop(-19, 56, -20, 38, -13, 22, 13, 22, 20, 38, 19, 56, 0, 62), C.body, { side: 1, rim: 0.2 });
  shape(g, loop(-11, 62, -13, 47, 0, 39, 13, 47, 11, 62), C.belly, { rim: 0.08 });
  if (!A) {                                                                                        // ruby throat
    shape(g, (p) => { p.moveTo(-18, 4); p.quadraticCurveTo(-23, 20, -32, 29); p.quadraticCurveTo(-23, 33, -16, 30); p.quadraticCurveTo(-9, 39, 0, 39); p.quadraticCurveTo(9, 39, 16, 30); p.quadraticCurveTo(23, 33, 32, 29); p.quadraticCurveTo(23, 20, 18, 4); p.closePath(); }, C.ruby, { side: 1, sx: 3, sy: 4, rim: 0.2 });
    scales(g, [[-14, 23], [-5, 24], [5, 24], [14, 23], [-9, 30], [0, 31], [9, 30]], 3.4, C.rubyL, 2);
  }
  if (T === 1) { ribbon(g, [-15, 24, -26, 32, -14, 44, -25, 60], 5, 7, '#ffffff', C.candy, stripes(4)); ribbon(g, [-23, 11, -13, 28, 13, 28, 23, 11], 5.2, 5.2, '#ffffff', C.candy, stripes(7), { skew: 0.03 }); shape(g, ell(-15, 23, 5.8), C.candy, { w: 2.4, rim: 0.12, rimW: 2 }); }
  if (A) { if (!pins) ribbon(g, [-12, 32, -26, 24, -34, 50, -52, 36], 5, 8, C.ruby, C.silk, [[0.6, 0.72], [0.86, 1.1]], { w: 2.6 }); ribbon(g, [-22, 17, -13, 34, 13, 34, 22, 17], 6, 6, C.silk, C.silk, [], { side: 1, sx: 2, sy: 3 }); shape(g, ell(-13, 31, 5.8), C.silk, { w: 2.4, rim: 0.1, rimW: 2 }); }
  // hair: combed by the wind, unless there is voltage in it
  if (S && !wet) {
    const R = [39, 45, 37, 46, 40, 46, 38, 45, 39], hair = (k, r0) => (p) => { R.forEach((r, i) => { const q = 2.78 + (i / 8) * 3.86, d = i % 2 ? 0.07 : -0.07, v = (a, l) => [Math.cos(a) * l, -4 + Math.sin(a) * l]; if (!i) p.moveTo(...v(q - 0.24, r0)); p.quadraticCurveTo(...v(q - 0.1 + d, r0 + 7), ...v(q + d * 1.6, r * k)); p.quadraticCurveTo(...v(q + 0.12 + d, r0 + 7), ...v(q + 0.24, r0)); }); p.closePath(); };
    shape(g, hair(1, 23), C.volt, { rim: 0 }); g.beginPath(); hair(0.8, 22)(g); g.fillStyle = C.back; g.fill();
  }
  else if (!A && !wet) shape(g, (p) => { p.moveTo(10, -26); p.quadraticCurveTo(4, -40, -10, -47); p.quadraticCurveTo(-8, -41, -9, -37); p.quadraticCurveTo(-16, -43, -25, -42); p.quadraticCurveTo(-20, -36, -19, -33); p.quadraticCurveTo(-26, -35, -32, -32); p.quadraticCurveTo(-24, -27, -20, -18); p.closePath(); }, C.back, { side: 1, sx: 3, sy: 3, rim: 0.18 });
  shape(g, loop(-25, -3, -21, -21, -8, -30, 8, -30, 21, -21, 25, -3, 18, 13, 0, 18, -18, 13), C.head, { side: 1, rim: 0.18, hi: [-11, -22, 7, 4, -0.5, 0.45] });
  if (A) {                                                                                         // flying cap with fleece trim
    const rim = (p) => { p.moveTo(-23, 13); p.quadraticCurveTo(-25, -19, 0, -20); p.quadraticCurveTo(25, -19, 23, 13); };
    line(g, rim, 9.6); line(g, rim, 5, C.fleece);
    shape(g, (p) => { p.moveTo(-23.6, 17); p.quadraticCurveTo(-32, 14, -30.4, -8); p.bezierCurveTo(-29, -47, 29, -47, 30.4, -8); p.quadraticCurveTo(32, 14, 23.6, 17); p.quadraticCurveTo(27, -21.6, 0, -22.4); p.quadraticCurveTo(-27, -21.6, -23.6, 17); p.closePath(); }, C.leather, { side: 1, rim: 0.2, hi: [-12, -30, 7, 3, -0.5, 0.35] });
    line(g, (p) => { p.moveTo(0, -37); p.lineTo(0, -23.4); }, 1.8, dark(C.leather, 0.45));
  }
  // faces
  const E = (l, r) => { eye(g, -11, -4, 11, { p: 0.58, w: 2.2, lidC: C.head, ...l }); eye(g, 11.4, -4, 11, { p: 0.58, w: 2.2, lidC: C.head, ...r }); };
  if (T === 0) { E({ lx: 0.72, ly: 0.56 }, { lx: 0.28, ly: 0.8 }); line(g, (p) => { p.moveTo(-14, 8); p.quadraticCurveTo(-10, 13, -3, 12.4); }, 2.3); billF(g, 0.62, 44); bloom(g, ...tip(0.62, 42), 1); }
  if (T === 1) {                                                                                   // his eyes have become the lollipop
    for (const x of [-11, 11.4]) { shape(g, ell(x, -4, 11), '#ffffff', { w: 2.2, rim: 0 }); line(g, spiral(x, -4, 8.9, 1.8, x > 0 ? 2.4 : 0.4), 2.7, C.candy); }
    const [x, y] = tip(0.62, 42); line(g, (p) => { p.moveTo(x, y); p.lineTo(x + 7, y + 26); }, 6.4); line(g, (p) => { p.moveTo(x, y); p.lineTo(x + 7, y + 26); }, 2.6, '#ffffff');
    shape(g, ell(x + 1, y, 12), '#ffffff', { w: 2.6, rim: 0 }); line(g, spiral(x + 1, y, 10, 1.9, 1), 3.1, C.candy); billF(g, 0.62, 36);
    line(g, (p) => { for (const s of [-1, 1]) { p.moveTo(s * 31, -20); p.quadraticCurveTo(s * 34, -14, s * 33.4, -8); p.moveTo(s * 37, -22); p.quadraticCurveTo(s * 40.4, -14, s * 39.6, -6); } }, 2.2);                     // vibrating
  }
  if (two) {                                                                                       // each eye minds its own drink
    flip(g, (k, s) => cup(k, -36, 36, s > 0 ? C.flower : '#4cc9f5', [-3, 10, -20, 2, -36, 2, -35, 44]));
    flip(g, (k) => shape(k, ell(-14, 11, 9, 7.6), lite(C.head, 0.3), { w: 2.2, rim: 0.1, rimW: 2, hi: [-16, 8.4, 3, 1.8, -0.3, 0.6] }));
    E({ lx: -0.7, ly: 0.66 }, { lx: 0.7, ly: 0.66 }); shape(g, loop(-8, 7, 0, 1, 8, 7, 6, 13, 0, 15, -6, 13), C.beak, { w: 2.4, rim: 0.1, rimW: 2, hi: [-2, 5.4, 3, 1.3, -0.2, 0.7] });
  }
  if (A) { tube(g, (p) => { p.moveTo(-28, pins ? -25 : -6); p.quadraticCurveTo(0, pins ? -35 : -8, 28, pins ? -25 : -6); }, '#4a2c22', 4.6, { w: 4 }); }
  if (A && !pins) {                                                                                // the moustache is his own throat, waxed
    for (const x of [-12.4, 12.4]) lens(g, x, -6, 10.4, { lid: 0.36, lidC: C.head, lx: 0.5, ly: 0.2, p: 0.5 });
    fuse(g, many(2, (i) => strip(i ? [-4, 10.4, 15, 25, 46, 20, 35, -2] : [4, 10.4, -15, 25, -46, 20, -35, -2], 6.8, 0.9, 0, 1, 26)), C.ruby, 5.2); flip(g, (k) => line(k, (p) => { p.moveTo(-7, 11.6); p.quadraticCurveTo(-20, 20.6, -30, 14.6); }, 2.2, C.rubyL));
    billF(g, 0.8, 43); shape(g, star(...tip(0.8, 43), 4, 9, 2.7, 0.3), '#ffffff', { w: 2, rim: 0 });
  }
  if (pins) {                                                                                      // threading a needle, as everybody knows, is done with the tongue
    for (const x of [-11.4, 11.4]) lens(g, x, -28, 7.4, { p: 0.01 });
    shape(g, loop(-20, -3, -11, -9, -2, -3, -4, 3, -11, 4.4, -18, 3), lite(C.head, 0.25), { w: 2.2, rim: 0 }); line(g, zig(-18, 1.6, -11, -4.6, -4, 1.6), 2.8);
    eye(g, 11.4, -4, 11.4, { lx: 0.95, ly: 0.5, p: 0.34, w: 2.2 });
    shape(g, loop(-3, 10.4, -11, 11, -14.4, 17, -9.6, 21.4, -2, 16.4), C.tongue, { w: 2.3, rim: 0 }); line(g, (p) => { p.moveTo(-6, 14); p.lineTo(-10, 17); }, 1.6, '#d9486a');
    shape(g, (p) => { p.moveTo(39, 2); p.quadraticCurveTo(43.4, -9, 48.4, 1); p.lineTo(47.6, 40); p.lineTo(43, 40); p.closePath(); }, '#e9f2fb', { w: 2.5, rim: 0 }); shape(g, ell(43.8, 5.6, 2.2, 6, -0.02), '#6a5a94', { w: 1.7, rim: 0 });
    const th = (p) => { const [x, y] = tip(0.36, 33); p.moveTo(x + 4.4, 2); p.quadraticCurveTo(x - 1, 8, x, y); p.bezierCurveTo(x + 8, 34, 14, 30, 20, 50); }; line(g, th, 5.6); line(g, th, 2.4, C.candy); billF(g, 0.36, 34);
  }
  if (S && !wet) {                                                                                 // he can run a light bulb off his beak
    const [x, y] = tip(0.62, 41); glow(g, x + 5, y + 3, 27, '#fff27a', 1);
    E({ lx: 0.1, ly: 0, p: 0.2 }, { lx: 0.1, ly: 0, p: 0.3 }); line(g, zig(-17, 9, -14, 12, -11, 8.6, -8, 12, -5, 9), 2.2);
    billF(g, 0.62, 39); at(g, x - 1, y - 1, 0.62, 1.12, (k) => { shape(k, rrect(-2, -4, 7, 8, 1.6), '#b4c0d6', { w: 2.1, rim: 0 }); shape(k, loop(4, -4, 10, -9.4, 18, -8, 21.4, 0, 18, 8, 10, 9.4, 4, 4), '#fff27a', { w: 2.4, rim: 0, hi: [12, -4, 4, 2, 0, 1] }); line(k, zig(4, -1.6, 9, -3, 11, 2.4, 14, -2.4, 16, 2), 1.7, '#e88a1c'); });
  }
  if (wet) {                                                                                       // his very own weather
    cloud(g, [[-24, -32, 10], [-12, -43, 12], [5, -45, 13], [20, -39, 11], [30, -31, 8.6], [-34, -27, 7.6], [0, -33, 12], [-15, -29, 9], [15, -29, 9.6]], '#7673b4', 5.4, -0.14, -0.2);
    bolt(g, 21, -24, 0.1, 1.3, C.volt, 2.4);
    shape(g, drops([[-31, -9, 2.6], [-33, 9, 2.6], [31, 2, 2.6], [-25, 20, 2.6]]), '#7fdcff', { w: 1.9, rim: 0 });
    E({ lid: 0.46, lx: 0.05, ly: 0.35 }, { lid: 0.46, lx: 0.05, ly: 0.35 }); line(g, (p) => { p.moveTo(-15, 11.4); p.quadraticCurveTo(-10, 8.6, -4, 10); }, 2.4);
    billF(g, 0.66, 43); shape(g, drops([[tip(0.66, 43)[0] + 1, tip(0.66, 43)[1] + 7, 3.4]]), '#7fdcff', { w: 2, rim: 0 });
  }
}
function cup(k, x, y, c, P) {                                                                      // a glass of nectar with a bendy straw in it
  const p = (q) => { q.moveTo(x - 11.4, y - 14); q.lineTo(x + 11.4, y - 14); q.lineTo(x + 9, y + 18); q.lineTo(x - 9, y + 18); q.closePath(); };
  k.save(); k.beginPath(); p(k); k.clip(); k.fillStyle = '#eefaff'; k.fillRect(x - 14, y - 16, 28, 40); k.fillStyle = c; k.fillRect(x - 14, y - 5, 28, 30); k.restore();
  ribbon(k, P, 3.3, 3.3, '#ffffff', C.candy, stripes(8), { skew: 0.018 });
  k.save(); k.beginPath(); p(k); k.clip(); k.fillStyle = alpha(c, 0.72); k.fillRect(x - 14, y - 5, 28, 30); k.fillStyle = alpha('#ffffff', 0.55); k.fillRect(x - 14, y - 6.4, 28, 2.6); k.fillRect(x - 7.6, y - 1, 3, 20); k.restore(); line(k, p, 2.6);
}
function bloom(g, x, y, s, c = C.flower) { at(g, x, y, 0.2, s, (k) => { fuse(k, many(6, (i) => at2(0, 0, (i * TAU) / 6, ell(8.6, 0, 6.6, 5.4))), c, 4.8); shape(k, ell(0, 0, 5.4), '#ffd23f', { w: 2, rim: 0 }); }); }

// ---------------------------------------------------------------- pterodactyl pieces
const pal = (o) => o.mega ? { body: '#12b583', arm: '#ffb52e', sail: '#f0244f', st: '#ffc93c', st2: '#fff4c2', crest: '#ffc93c', beak: '#ffc93c' }
  : o.spec !== 1 ? { body: '#17a9ad', arm: '#0b7480', sail: '#5fe0d4', st: '#f0244f', st2: '#ffffff', crest: '#f0244f', beak: '#ffb72e' }
    : { body: '#3445b0', arm: '#222c7c', sail: '#4c61de', st: '#ffe43a', st2: '#222c7c', crest: '#ffe43a', beak: '#ffd75a' };
const SAIL = (p) => { p.moveTo(12, 4); p.quadraticCurveTo(13, 18, 21, 27); p.quadraticCurveTo(13, 46, -8, 58); p.quadraticCurveTo(-6, 47, -13, 41); p.quadraticCurveTo(-9, 31, -19, 24); p.quadraticCurveTo(-12, 14, -20, 4); p.closePath(); };
function sail(w, c, volt) {
  shape(w, many(3, (i) => at2(22 + (i === 1 ? 1.4 : 0), 25 + i * 3, (i - 1) * 0.55, poly(-2, -2.4, 7.5, 0, -2, 2.4))), '#fff6e0', { w: 1.9, rim: 0 });
  shape(w, SAIL, c.sail, { w: 2.6, rimW: 3, rim: 0.12, clip: (q) => { if (volt) return; q.fillStyle = c.st2; q.fillRect(-30, 29, 60, 14); q.fillStyle = c.st; q.fillRect(-30, 32.4, 60, 7.2); } });
  line(w, (p) => { p.moveTo(20, 28); p.lineTo(-12, 40); p.moveTo(18, 25); p.lineTo(-17, 24); }, 1.8, alpha(INK, 0.5));
  if (volt) at(w, 3, 34, 0.12, 1.6, (q) => shape(q, BOLT, c.st, { w: 1.7, rim: 0 }));
  tube(w, (p) => { p.moveTo(10, 6); p.quadraticCurveTo(12, 18, 20, 27); }, c.arm, 5, { w: 4.2 }); tube(w, (p) => { p.moveTo(20, 27); p.quadraticCurveTo(13, 44, -7, 56.6); }, c.arm, 3, { w: 4 });
}
function dactylHead(h, c, o) {
  const a = o.atk, M = !!o.mega, A = o.spec !== 1, u = a * 3.4;
  if (a > 0.3) shape(h, poly(8, -7, 33, -3.4 - u, 30, 0, 33, 3.4 + u, 8, 7), C.mouth, { w: 2, rim: 0 });
  mirror(h, (m) => shape(m, many(4, (i) => poly(12.6 + i * 5, 4.4 + u * 0.6 - i * 0.5, 15.4 + i * 5, 9.8 + u - i * 0.9, 18.2 + i * 5, 3.8 + u * 0.6 - i * 0.5)), '#ffffff', { w: 1.7, rim: 0 }));
  shape(h, taper(6, 32.6, 7.2, 1), c.beak, { w: 2.4, rim: 0, hi: [17, -1.6, 8, 1.1, 0.05, 0.7] });
  mirror(h, (m) => shape(m, ell(15, 2.4, 1.3, 0.9), INK, { w: 0, rim: 0 }));
  shape(h, loop(13, 0, 10, 7.6, 2, 10.2, -6, 8, -9.4, 0, -6, -8, 2, -10.2, 10, -7.6), c.body, { rimW: 3 });
  if (A || M) shape(h, (p) => { p.moveTo(8, -3.6); p.quadraticCurveTo(-6, -7.4, -26, 0); p.quadraticCurveTo(-6, 7.4, 8, 3.6); p.quadraticCurveTo(10, 0, 8, -3.6); p.closePath(); }, c.crest, { w: 2.3, rim: 0.12, rimW: 2, hi: [-3, -1, 6, 1.1, 0, 0.6] });
  else shape(h, poly(9, -3, -3, -7, -2.4, -3.6, -14, -7, -12.4, -2.6, -28, 0, -12.4, 2.6, -14, 7, -2.4, 3.6, -3, 7, 9, 3), c.crest, { w: 2.3, rim: 0 });
  if (A && !M) { mirror(h, (m) => line(m, (p) => { p.moveTo(0, 8); p.lineTo(-7.6, 5); }, 3.6, '#3a2630')); mirror(h, (m) => goggle(m, 5.4, 7.6, 5.8, { lx: 0.45, ly: -0.1, p: 0.46, rim: 2 })); }
  else mirror(h, (m) => eye(m, 5.4, 7.6, 6.6, { lx: 0.45, ly: 0, iris: M ? '#ff5d2e' : '#ffe43a', p: 0.4, lid: 0.24, lidRot: -0.7, lidC: dark(c.body, 0.3) }));
}
function hurricane(k, t, a) {                                                                     // seen from above, as on the weather map
  glow(k, 0, 0, 63, '#4a3fc0', 0.9);
  const r = t * 0.07 + a * 0.2, p = (q) => { q.moveTo(36, 0); q.arc(0, 0, 36, 0, TAU); swirl(5, 27, 61, 13, 1.75, r)(q); };
  fuse(k, p, '#e3e6ff', 5.4); k.beginPath(); swirl(5, 25, 53, 6, 1.6, r - 0.1)(k); k.fillStyle = '#a9acf2'; k.fill();
  for (const [q, d, s] of [[0.72, 50, 0.62], [-0.86, 47, 0.55], [2.02, 52, 0.5]]) bloom(k, Math.cos(q + r) * d, Math.sin(q + r) * d, s);              // stolen flowers
}

// ---------------------------------------------------------------- portraits of the pterodactyls
// folded wings worn like a cloak, and the long neck between them
function cloak(g, c, deco) {
  flip(g, (k) => {
    shape(k, (p) => { p.moveTo(-6, 62); p.quadraticCurveTo(-12, 32, -24, 19); p.quadraticCurveTo(-35, 8, -40, -8); p.quadraticCurveTo(-53, 18, -57, 62); p.closePath(); }, c.sail, { side: 1, rim: 0.16, clip: deco });
    line(k, (p) => { p.moveTo(-39, -2); p.quadraticCurveTo(-38, 30, -42, 60); p.moveTo(-38, 2); p.quadraticCurveTo(-30, 30, -27, 60); }, 2, alpha(INK, 0.5));
    shape(k, many(3, (i) => at2(-39 + (i - 1) * 3.4, -9 + Math.abs(i - 1) * 2, -Math.PI / 2 + (i - 1) * 0.5, poly(-3, -3, 9.5, 0, -3, 3))), '#fff6e0', { w: 2, rim: 0 });
    tube(k, (p) => { p.moveTo(-12, 34); p.quadraticCurveTo(-26, 20, -39, -6); p.quadraticCurveTo(-51, 20, -56, 60); }, c.arm, 5.6, { w: 4.8 });
  });
  neckF(g, c);
}
const neckF = (g, c) => shape(g, loop(-16, 62, -14, 36, -10, 14, 10, 14, 14, 36, 16, 62), c.body, { side: 1, rim: 0.2, clip: (q) => { q.fillStyle = c.st2; q.fillRect(-7, 0, 14, 70); q.fillStyle = c.st; q.fillRect(-3.4, 0, 6.8, 70); } });
const skull = (g, c) => shape(g, loop(-25, -6, -20, -21, -4, -28, 14, -23, 22, -7, 14, 10, -4, 15, -20, 9), c.body, { side: 1, rim: 0.2, hi: [-15, -16, 4, 5, 0.6, 0.35] });
// the crest grows out of the beak, runs between the eyes and sweeps back
const crestF = (g, c, band) => shape(g, (p) => { p.moveTo(8, 2); p.quadraticCurveTo(16, -22, -2, -33); p.quadraticCurveTo(-22, -46, -49, -43); p.quadraticCurveTo(-33, -37, -25, -25); p.quadraticCurveTo(-16, -12, -8, 2); p.closePath(); }, c, { side: 1, sx: 3, sy: 3, rim: 0.18, clip: band && ((q) => { q.strokeStyle = band; q.lineWidth = 5; q.beginPath(); q.moveTo(2, 4); q.quadraticCurveTo(4, -22, -10, -30); q.quadraticCurveTo(-26, -40, -52, -42); q.stroke(); }) });
// a row of n teeth along a line; they grow to its left
const teeth = (x0, y0, x1, y1, n, l) => many(n, (i) => { const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, X = (q) => x0 + (x1 - x0) * q, Y = (q) => y0 + (y1 - y0) * q, u = (i + 0.06) / n, v = (i + 0.94) / n, d = l * (1 - u * 0.4); return poly(X(u), Y(u), X((u + v) / 2) + nx * d, Y((u + v) / 2) + ny * d, X(v), Y(v)); });
function dactylFace(g, o) {
  const A = o.spec !== 1, c = pal(o);
  cloak(g, c, A ? (q) => { q.fillStyle = '#ffffff'; q.fillRect(-60, 24, 60, 17); q.fillStyle = c.st; q.fillRect(-60, 28, 60, 9); } : null);
  if (A) {                                                                                         // Zoomerdactyl: too fast for his own tongue
    shape(g, (p) => { p.moveTo(-12, 4); p.lineTo(-14, 16); p.quadraticCurveTo(6, 40, 26, 48); p.quadraticCurveTo(28, 34, 46, 18); p.closePath(); }, C.mouth, { w: 2.6, rim: 0 });
    shape(g, teeth(23, 42, 3, 25, 3, 8.4), '#ffffff', { w: 1.8, rim: 0 });
    shape(g, (p) => { p.moveTo(-15, 8); p.quadraticCurveTo(2, 28, 26, 42); p.quadraticCurveTo(31, 48, 25, 48.6); p.quadraticCurveTo(-4, 42, -18, 15); p.closePath(); }, c.beak, { side: 1, sx: 1, sy: 3, rim: 0.16, w: 2.6 });
    tube(g, (p) => { p.moveTo(17, 12); p.bezierCurveTo(12, 46, -14, 27, -40, 40); }, C.tongue, 11.6, { w: 5 }); line(g, (p) => { p.moveTo(14, 22); p.bezierCurveTo(6, 40, -14, 30, -33, 37); }, 2, '#d9486a');
    shape(g, teeth(44, 20, 10, 9, 5, -9.4), '#ffffff', { w: 1.8, rim: 0 });
    shape(g, (p) => { p.moveTo(-8, -6); p.quadraticCurveTo(16, -12, 31, 2); p.quadraticCurveTo(41, 12, 49, 17); p.quadraticCurveTo(51, 21, 46, 21.4); p.quadraticCurveTo(20, 18, -6, 10); p.closePath(); }, c.beak, { side: 1, sx: 1, sy: 4, rim: 0.16, w: 2.6, hi: [22, 0, 8, 1.8, 0.5, 0.7] });
    skull(g, c); crestF(g, c.crest, '#ffffff'); tube(g, (p) => { p.moveTo(-26, -9); p.quadraticCurveTo(0, -13, 23, -9); }, '#3a2630', 4.4, { w: 3.6 });
    lens(g, -13.4, -8, 10.6, { lx: 0.5, ly: 0.4, p: 0.36 }); lens(g, 11.4, -9, 10.6, { lx: 0.5, ly: 0.4, p: 0.36 });
    return;
  }
  // Thunderdactyl: weather with an attitude, and a fur collar made of it
  cloud(g, [[-34, 22, 9], [-27, 32, 10], [-15, 37, 10.4], [0, 40, 11], [15, 37, 10.4], [27, 32, 10], [34, 22, 9]], '#a7a5dc', 5.4, -0.14, -0.2);
  skull(g, c); shape(g, poly(6, 2, 15, -23, -4, -46, -7.4, -33, -27, -47, -24, -35.6, -49, -38, -25, -19, -7, 2), c.crest, { side: 1, sx: 3, sy: 3, rim: 0.14 }); smirk(g, c, 0.55, 51);
  eye(g, -12.4, -7, 11, { lx: 0.45, ly: 0.15, iris: '#ffe43a', p: 0.4, lid: 0.42, lidRot: 0.16, lidC: c.arm, w: 2.3 }); eye(g, 11, -8.4, 11, { lx: 0.35, ly: 0.15, iris: '#ffe43a', p: 0.4, lid: 0.2, lidRot: -0.3, lidC: c.arm, w: 2.3 });
  bolt(g, 0, 43, 0.1, 1.5, C.volt, 2.4);
}
function smirk(g, c, rot, len) {                                                                   // a long beak, shut, with the teeth on show
  at(g, -1, 4, rot, 1, (k) => {
    shape(k, (p) => { p.moveTo(-6, -10); p.quadraticCurveTo(len * 0.4, -9, len, -1); p.quadraticCurveTo(len + 2.4, 1, len, 2.6); p.quadraticCurveTo(len * 0.35, 11, -8, 10); p.quadraticCurveTo(-13, 0, -6, -10); p.closePath(); }, c.beak, { side: 1, sx: 1, sy: 3, rim: 0.16, w: 2.6, hi: [12, -5.6, 9, 1.5, 0.08, 0.7] });
    line(k, (p) => { p.moveTo(len * 0.9, 1.4); p.quadraticCurveTo(len * 0.3, 5, -6, 2.6); p.quadraticCurveTo(-12, 1, -14, -5); }, 2.4);
    shape(k, teeth(len * 0.16, 3.6, len * 0.8, 2, 4, 6.4), '#ffffff', { w: 1.8, rim: 0 });
  });
}
function eyeOfTheStorm(g, o) {                                                                     // the calm in the middle: everything spins, he takes his tea
  const c = pal(o), lid = { lx: 0.3, ly: 0.3, iris: '#ff5d2e', p: 0.42, lid: 0.5, lidC: '#0a8577', w: 2.3 };
  glow(g, 0, 0, 56, '#4a3fc0', 0.9);
  const ring = (q) => { q.moveTo(41, 0); q.arc(0, 0, 41, 0, TAU); for (let i = 0; i < 13; i++) { const z = (i * TAU) / 13 + 0.1, r = i % 2 ? 9 : 7.4; q.moveTo(Math.cos(z) * 39 + r, Math.sin(z) * 39); q.arc(Math.cos(z) * 39, Math.sin(z) * 39, r, 0, TAU); } };
  line(g, ring, 5.8);
  shape(g, ring, '#e3e6ff', { w: 0, rim: 0, clip: (q) => {
    q.fillStyle = '#7f7ce0'; for (let i = 0; i < 7; i++) { q.beginPath(); for (const d of [0, 0.45]) for (let j = 0; j <= 10; j++) { const v = d ? 1 - j / 10 : j / 10, z = (i * TAU) / 7 + v * 1.25 + d; q.lineTo(Math.cos(z) * (22 + v * 28), Math.sin(z) * (22 + v * 28)); } q.fill(); }
    q.beginPath(); q.arc(0, 0, 29, 0, TAU); q.fillStyle = '#c4f0ff'; q.fill();
  } });
  bolt(g, 43, 2, -0.35, 1.05, C.volt, 2.3);
  flip(g, (k) => { shape(k, (p) => { p.moveTo(-6, 62); p.quadraticCurveTo(-12, 42, -25, 36); p.quadraticCurveTo(-38, 34, -49, 62); p.closePath(); }, c.sail, { side: 1, rim: 0.18 }); tube(k, (p) => { p.moveTo(-11, 44); p.quadraticCurveTo(-27, 30, -47, 54); }, c.arm, 4.6, { w: 4.6 }); });
  flyingWorm(g, 34, -32); pants(g, -36, 12);
  neckF(g, c); skull(g, c); crestF(g, c.crest, '#fff4c2');
  billF(g, 0.66, 33, c.beak);
  eye(g, -13, -7, 11, lid); eye(g, 11.4, -8, 11, lid);
  teacup(g, 23, 34);
  tube(g, (p) => { p.moveTo(41, 36); p.quadraticCurveTo(45, 34, 47, 27.6); }, c.body, 2.6, { w: 4 }); shape(g, loop(34, 36, 37, 32, 42, 33.4, 43.6, 39, 41, 44, 36, 43), c.body, { w: 2.5, side: 1, sx: 2, sy: 2, rim: 0.18 }); line(g, (p) => { p.moveTo(34.6, 36.4); p.lineTo(39, 36.4); p.moveTo(34.6, 40); p.lineTo(39, 40); }, 1.7);                     // little finger out, obviously
}
function flyingWorm(g, x, y) { const P = [-9, 8, 2, 14, 10, 4, 2, -5]; at(g, x, y, 0, 1, (k) => { shape(k, strip(P, 3, 5), '#ff9fb0', { w: 2.3, rim: 0.12, rimW: 1.6 }); shape(k, ell(1, -6, 7), '#ff9fb0', { w: 2.3, rim: 0.1, rimW: 1.6 }); eye(k, -2, -8, 3, { lx: 0, p: 0.4, w: 1.5 }); eye(k, 4.4, -8, 3, { lx: 0, p: 0.4, w: 1.5 }); shape(k, ell(1, -2.6, 2, 2.4), C.mouth, { w: 1.4, rim: 0 }); }); }
function pants(g, x, y) { at(g, x, y, -0.35, 1, (k) => { shape(k, (p) => { p.moveTo(-12, -8); p.lineTo(12, -8); p.lineTo(13, 3); p.quadraticCurveTo(5, 3, 3.4, 10); p.lineTo(-3.4, 10); p.quadraticCurveTo(-5, 3, -13, 3); p.closePath(); }, '#ffffff', { w: 2.4, rim: 0.08, rimW: 1.6, clip: (q) => { q.fillStyle = C.ruby; q.fillRect(-14, -9, 28, 4); for (const [a, b] of [[-7, -0.6], [0, 1.6], [7, -0.6], [0, 7]]) { q.beginPath(); q.arc(a, b, 1.7, 0, TAU); q.fill(); } } }); }); }
function teacup(g, x, y) {
  at(g, x, y, 0, 1, (k) => {
    tube(k, (p) => { p.arc(12, 2, 5.4, -1.3, 1.6); }, '#ffffff', 2.6, { w: 4 });
    shape(k, (p) => { p.moveTo(-13, -8); p.lineTo(13, -8); p.quadraticCurveTo(12, 10, 4, 11); p.lineTo(-4, 11); p.quadraticCurveTo(-12, 10, -13, -8); p.closePath(); }, '#ffffff', { side: 1, sx: 3, sy: 2, rim: 0.14, w: 2.5 }); shape(k, ell(0, -8, 13, 3.4), C.flower, { w: 2.3, rim: 0 }); bloom(k, 0, 2.6, 0.38, C.ruby);
  });
}
