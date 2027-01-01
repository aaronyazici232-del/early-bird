// Worms, set B: silkworm, tapeworm, boomworm, giga and the sandworm (the ultimate).
// Same structure as wiggler.js: segments are slices facing +x, the head covers the first one.
import { shape, ell, loop, poly, rrect, star, tube, line, mirror, flip, at, eye, glow, dark, lite, alpha, rnd, INK, TAU } from './kit.js';

const UP = -Math.PI / 2, MOUTH = '#7d1f35', TOOTH = '#fff9ea', TONGUE = '#f2637e';

// ---------------------------------------------------------------- shared helpers
// cloud edge: n round bumps on an ellipse, for fluff
const puff = (x, y, rx, ry, n, d = 0.1, rot = 0) => (g) => {
  const K = 2 * (1 + d) - Math.cos(Math.PI / n), pt = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  g.moveTo(...pt(rot, 1));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(...pt(rot + ((i + 0.5) / n) * TAU, K), ...pt(rot + ((i + 1) / n) * TAU, 1));
  g.closePath();
};
// one fat eyelash: a wedge leaving (x,y) at angle a, length l, bending by c
const lash = (x, y, a, l, c = 0.5, w = 1.5) => (g) => {
  const dx = Math.cos(a), dy = Math.sin(a), ex = x + Math.cos(a + c) * l, ey = y + Math.sin(a + c) * l, mx = x + dx * l * 0.6, my = y + dy * l * 0.6;
  g.moveTo(x - dy * w, y + dx * w); g.quadraticCurveTo(mx - dy * w, my + dx * w, ex, ey); g.quadraticCurveTo(mx + dy * w, my - dx * w, x + dy * w, y - dx * w); g.closePath();
};
const curl = (x, y, r, a = 0, dir = 1) => (g) => { for (let i = 0; i <= 14; i++) { const t = i / 14, q = a + dir * t * 8, d = r * (1 - t * 0.8); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * d, y + Math.sin(q) * d); } };
// one ink outline around several shapes together: soft characters then need no ink lines inside
const halo = (g, paths, w) => { g.save(); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = INK; g.lineWidth = w; for (const p of paths) { g.beginPath(); p(g); g.stroke(); g.fill(); } g.restore(); };
// wide eye with a pinprick pupil of radius pr at px,py
const mad = (g, x, y, r, px, py, pr, w = 2) => { eye(g, x, y, r, { p: 0, w }); shape(g, ell(x + px, y + py, pr), '#1c1118', { w: 0, rim: 0 }); };
// eye of a top-down head whose lid closes from the forehead side. fwd/out = where it looks
const topEye = (g, x, y, r, o = {}) => at(g, x, y, UP, 1, (k) => eye(k, 0, 0, r, { ...o, lx: -(o.out ?? 0), ly: o.fwd ?? 0.45 }));
// open mouth from above: lower jaw in skin colour c reaching to x1, dark inside, tongue
function maw(g, x0, x1, hw, c, w = 2.4, lip = 3) {
  const L = x1 - x0, j = (d) => loop(x1 - d, 0, x0 + L * 0.74 - d * 0.7, hw * 0.74 - d * 0.7, x0, hw - d, x0, -hw + d, x0 + L * 0.74 - d * 0.7, -hw * 0.74 + d * 0.7);
  shape(g, j(0), c, { w, rim: 0.14, rimW: 2 });
  shape(g, j(lip), MOUTH, { w: w * 0.7, rim: 0, clip: (k) => { k.fillStyle = TONGUE; k.beginPath(); k.ellipse(x0 + L * 0.42, 0, L * 0.34, hw * 0.42, 0, 0, TAU); k.fill(); } });
}

// ---------------------------------------------------------------- silkworm: a powdered-wig diva
const S = { fur: '#fff0d8', puff: '#fffdf7', mark: '#e3b9b6', rib: '#7b6bf0', ribD: '#4f3fc0', lid: '#c5b4fb', soft: '#b7a2ef', cheek: '#ff97ad', lip: '#e8476f' };

// satin bow: knot at 0,0, loops to +-y, tails to -x. f = flutter
function bow(g, s, f = 0) {
  at(g, 0, 0, 0, s, (q) => {
    mirror(q, (k) => shape(k, poly(0, 0, -13 - f, 6, -11.5 - f, 10, -15 - f, 12.5, -3, 6), S.ribD, { w: 2.1, rim: 0 }));
    mirror(q, (k) => { shape(k, loop(0, 1, 5, 8, 4.5, 15.5, -1, 18, -6, 13.5, -5, 5), S.rib, { w: 2.3, rim: 0.12, rimW: 2, hi: [2.6, 12, 1.5, 3.4, 0.1, 0.5] }); shape(k, loop(-1, 5, 0.6, 9, -1.4, 12.6, -3, 8.6), S.ribD, { w: 0, rim: 0 }); });
    shape(q, rrect(-4.6, -4, 9, 8, 3), lite(S.rib, 0.22), { w: 2.1, rim: 0.1, rimW: 1.5 });
  });
}

export const silkworm = {
  r: 11, segs: 7, gap: 9.4, taper: 0.62,
  seg(g, i, n, o) {
    const f = o.t ? 1.4 : 0;
    if (i === n - 1) {                                                                        // tail: a cocoon with a loose thread
      line(g, (p) => { p.moveTo(-14, 0); p.bezierCurveTo(-19, -7 - f, -20, 7 + f, -25, 1); }, 4.8); line(g, (p) => { p.moveTo(-14, 0); p.bezierCurveTo(-19, -7 - f, -20, 7 + f, -25, 1); }, 2.2, S.puff);
      shape(g, loop(9, 0, 5, 9.6, -5, 10.6, -13, 6, -16, 0, -13, -6, -5, -10.6, 5, -9.6), S.puff, { w: 2.8, rim: 0.1, rimW: 3, clip: (k) => { k.strokeStyle = S.lid; k.lineWidth = 1.8; k.beginPath(); for (let j = -3; j < 4; j++) { k.moveTo(j * 6 - 6, -13); k.lineTo(j * 6 + 4, 13); k.moveTo(j * 6 - 6, 13); k.lineTo(j * 6 + 4, -13); } k.stroke(); } });
      return;
    }
    shape(g, puff(0, 0, 9.8, 10.8, 9, 0.12, i * 0.5), i % 2 ? S.fur : S.puff, { w: 2.4, rim: 0.1, rimW: 3 });
    line(g, (p) => { for (const y of [-5.5, 0, 5.5]) { p.moveTo(-5.4, y - 1.8); p.quadraticCurveTo(-8.4, y, -5.4, y + 1.8); } }, 1.5, S.mark);
    if (i === 0) at(g, -6, 0, 0, 0.92, (k) => bow(k, 1, f));
  },
  head(g, o) {
    const b = o.bite || 0, x = 5.8 - b * 1.6, f = 16 - b * 4.4;                                  // f = front of the face
    const wig = puff(-5.4, 0, 8.4, 10.6, 9, 0.13, 0.35), face = loop(f, 0, f - 3.2, 8, 4.4, 11.4, -3, 9.6, -5, 0, -3, -9.6, 4.4, -11.4, f - 3.2, -8);
    if (b > 0.1) maw(g, 5, 16 + b * 5, 8.8, S.fur, 2.3, 2.4);
    mirror(g, (k) => line(k, (p) => { for (const [a, l, c] of [[0.8, 7.4, 0.25], [1.45, 7.8, 0.45], [2.1, 7.2, 0.6]]) { const u = x + Math.cos(a) * 5, v = 5.8 + Math.sin(a) * 5; p.moveTo(u, v); p.quadraticCurveTo(u + Math.cos(a) * l * 0.6, v + Math.sin(a) * l * 0.6, u + Math.cos(a + c) * l, v + Math.sin(a + c) * l); } }, 1.9));
    mirror(g, (k) => shape(k, ell(f + 0.6, 2, 2.7, 2.5, 0.3), S.lip, { w: 2, rim: 0 })); shape(g, ell(f + 0.4, 0, 1.6, 2.4), S.lip, { w: 0, rim: 0 });
    halo(g, [wig, face], 4.6);
    shape(g, face, S.fur, { w: 0, rim: 0.1, rimW: 2 });
    for (const [cx, r] of [[-5.4, 1], [-6, 0.62], [-6.4, 0.28]]) shape(g, puff(cx, 0, 8.4 * r, 10.6 * r, r > 0.5 ? 9 : 6, 0.13, 0.35), S.puff, { w: 1.5, ink: S.soft, rim: 0 });
    mirror(g, (k) => topEye(k, x, 5.7, 5.2, { lid: o.t ? 0.36 : 0.14, lidC: S.lid, fwd: 0.5, p: 0.52, w: 1.8 }));
  },
  portrait(g, o) {
    const rolls = [[-39, 13, 9, 8], [-31, 20, 10, 10], [-20, 27, 13, 12]].map(([y, rx, ry, n]) => [puff(0, y, rx, ry, n, 0.08, 0.26), y, rx, ry]);
    const curls = [[26.5, -4, 8], [27.5, 10, 7]], face = loop(-25, 0, -21, -14, 0, -19, 21, -14, 25, 0, 17, 18, 0, 24.5, -17, 18);
    shape(g, puff(0, 49, 41, 19, 13, 0.1, 0.1), S.puff, { side: 1, rim: 0.12, w: 2.8 });                                     // feather boa
    at(g, 0, 3, -0.05, 1, (q) => {
      halo(q, [...rolls.map((r) => r[0]), face, ...curls.flatMap(([x, y, r]) => [ell(x, y, r), ell(-x, y, r)])], 5);
      for (const [path, y, rx, ry] of rolls) { shape(q, path, S.puff, { side: 1, sx: 4, sy: 4, rim: 0.09, w: 1.8, ink: S.soft }); line(q, (p) => { for (const d of [0.72, 0.36]) { p.moveTo(-rx * 0.62, y - ry * (d - 0.36)); p.quadraticCurveTo(0, y - ry * d, rx * 0.62, y - ry * (d - 0.36)); } }, 1.6, S.lid); }   // powdered wig
      for (const [x, y, r] of curls) flip(q, (k) => { shape(k, ell(-x, y, r), S.puff, { w: 1.8, ink: S.soft, rim: 0 }); line(k, curl(-x, y, r * 0.62, 2.4), 1.8, S.lid); });
      shape(q, face, S.fur, { side: 1, rim: 0.1, w: 1.6, ink: S.mark });
      flip(q, (k) => { shape(k, ell(-16, 12, 5, 3.2), S.cheek, { w: 0, rim: 0 }); shape(k, (p) => { for (const [a, l] of [[3.3, 12], [3.75, 13], [4.2, 12]]) lash(-11 + Math.cos(a) * 9, Math.sin(a) * 9, a, l, 0.35, 2)(p); }, INK, { w: 1, rim: 0 }); eye(k, -11, 0, 10.4, { lx: 0.25, ly: 0.35, iris: S.rib, p: 0.5, lid: o.t ? 0.44 : 0.34, lidRot: -0.16, lidC: S.lid }); });
      shape(q, loop(-7, 14.4, -3.2, 11.4, 0, 12.8, 3.2, 11.4, 7, 14.4, 0, 20.4), S.lip, { w: 2, rim: 0, hi: [-2.4, 17.4, 1.8, 0.9, 0.3, 0.6] }); line(q, (p) => { p.moveTo(-5.4, 14.6); p.quadraticCurveTo(0, 16.4, 5.8, 14.2); }, 1.5);
      shape(q, ell(12, 18, 1.5), INK, { w: 0, rim: 0 });
    });
    at(g, 0, 37, UP, 1.05, (k) => bow(k, 1.15, o.t * 2));
  },
};

// ---------------------------------------------------------------- tapeworm: measures twice, bites once
const T = { tape: '#ffd321', edge: '#e79a12', steel: '#c4d0df', box: '#4a5272', red: '#ea4335' };

export const tapeworm = {
  r: 9, segs: 9, gap: 8, taper: 0.88,
  seg(g, i, n, o) {
    if (i === n - 1) {                                                                        // tail: the case the tape runs out of
      shape(g, rrect(-24, -12.4, 23, 24.8, 7), T.box, { w: 2.7, rim: 0.2, rimW: 2.6 });
      shape(g, rrect(-19, -7, 12.6, 14, 2.4), T.tape, { w: 1.9, rim: 0 }); line(g, (p) => { for (const y of [-3.4, 0, 3.4]) { p.moveTo(-17, y); p.lineTo(y ? -13.4 : -10.6, y); } }, 1.7);
      return;
    }
    const side = (p, k) => { p.moveTo(6, 7.8 * k); p.quadraticCurveTo(-1, 9.6 * k, -9.4, 7.8 * k); };
    shape(g, (p) => { p.moveTo(6, -7.8); p.quadraticCurveTo(-1, -9.6, -9.4, -7.8); p.lineTo(-9.4, 7.8); p.quadraticCurveTo(-1, 9.6, 6, 7.8); p.closePath(); }, T.tape, { w: 0, rim: 0, clip: (k) => { k.fillStyle = T.edge; k.fillRect(-12, -9.6, 24, 3); k.fillRect(-12, 6.6, 24, 3); k.fillStyle = alpha('#fffdf0', 0.4); k.fillRect(-12, -2, 24, 4); } });
    line(g, (p) => { side(p, 1); side(p, -1); }, 2.5);
    mirror(g, (k) => line(k, (p) => { p.moveTo(-8.2, 8); p.lineTo(-8.2, 2.6); p.moveTo(-4.2, 8); p.lineTo(-4.2, 5); }, 1.9));
    if (i % 4 === 2) shape(g, poly(-9.4, 0, -6, 3, -2.6, 0, -6, -3), T.red, { w: 1.2, rim: 0 });
  },
  head(g, o) {
    const b = o.bite || 0, x = 12 - b * 2.6 + (o.t ? 0.8 : 0);
    if (b > 0.1) maw(g, 4, 16 + b * 6.5, 9.4, T.tape, 2.3, 2.4);
    shape(g, loop(11 - b * 4, 5, 6, 10.2, -5, 11, -11, 8, -11, -8, -5, -11, 6, -10.2, 11 - b * 4, -5), T.tape, { rim: 0.14, rimW: 3, hi: [-6, 0, 3, 3, 0, 0.4] });
    mirror(g, (k) => line(k, (p) => { p.moveTo(-7.4, 9); p.lineTo(-7.4, 4); }, 1.9));
    shape(g, rrect(x - 4.4, -9, 8, 18, 2.6), T.steel, { w: 2.3, rim: 0.12, rimW: 1.6, hi: [x, 0, 1.2, 5, 0, 0.8] });
    mirror(g, (k) => { shape(k, ell(x - 0.4, 4.8, 1.4), INK, { w: 0, rim: 0 }); topEye(k, 0.4 - b * 2, 5.9, 5.4, { fwd: 0.45 }); });
  },
  portrait(g, o) {
    const tick = (k, x, y0, y1, n, d) => line(k, (p) => { for (let j = 0; j < n; j++) { const y = y0 + ((y1 - y0) * j) / (n - 1); p.moveTo(x, y); p.lineTo(x + (j % 2 ? 3.6 : 7) * d, y); } }, 2.4);
    shape(g, rrect(-42, 34, 84, 24, 10), T.tape, { side: 1, rim: 0.2 }); line(g, (p) => { for (let j = 0; j < 9; j++) { p.moveTo(-32 + j * 8, 36); p.lineTo(-32 + j * 8, j % 2 ? 41 : 46); } }, 2.4);
    at(g, 26, -24, 0.5, 1, (k) => { shape(k, rrect(-4.4, -20, 8.8, 30, 1), T.red, { side: 1, sx: 3, sy: 0, rim: 0.2, w: 2.4 }); shape(k, poly(-4.4, -20, 0, -29, 4.4, -20), '#f4cf9a', { w: 2.4, rim: 0 }); shape(k, poly(-1.6, -25.4, 0, -29, 1.6, -25.4), INK, { w: 1, rim: 0 }); });
    shape(g, loop(-31, 34, -32, 0, -28, -31, -14, -40, 14, -40, 28, -31, 32, 0, 31, 34, 0, 40), T.tape, { side: 1, rim: 0.18, hi: [-10, -32, 11, 3.6, -0.15, 0.6] });
    tick(g, -30, -26, 28, 9, 1); tick(g, 30, -26, 28, 9, -1);
    shape(g, (p) => { p.moveTo(-16, 18); p.quadraticCurveTo(0, 24, 17, 15); p.quadraticCurveTo(16, 32, 0, 32); p.quadraticCurveTo(-12, 31, -16, 18); p.closePath(); }, MOUTH, { w: 2.4, rim: 0 });
    shape(g, loop(3, 23, 13, 20, 17, 29, 13, 38, 5, 35), TONGUE, { w: 2.2, rim: 0.12, rimW: 2 }); line(g, (p) => { p.moveTo(9.4, 24); p.lineTo(11.6, 32); }, 1.6, '#b83a58');
    shape(g, rrect(-16, 4, 32, 13, 4), T.steel, { side: 1, sx: 3, sy: 3, rim: 0.2, w: 2.6, hi: [-6, 7, 7, 1.8, 0, 0.9] }); flip(g, (k) => shape(k, ell(-7.4, 11.4, 2.6, 2.6), INK, { w: 0, rim: 0 }));
    eye(g, -10, -10, 12, { lx: 0.3, ly: 0.35 });
    line(g, (p) => { p.moveTo(18, -16.5); p.quadraticCurveTo(12, -12.4, 5.4, -9.6); p.quadraticCurveTo(12, -7, 18, -3.4); }, 3.8);
    line(g, (p) => { p.moveTo(-19, -27); p.quadraticCurveTo(-11, -32, -2, -27); p.moveTo(4, -20); p.quadraticCurveTo(11, -21, 19, -25); }, 3.4);
  },
};

// ---------------------------------------------------------------- boomworm: a firework with a grin
const B = { red: '#ee3a34', white: '#fff4e2', gold: '#ffc42e', blue: '#3757cf', rope: '#e0cfa9', fire: '#d9480f' };

function spark(g, x, y, s, t) {
  glow(g, x, y, s * 1.9, '#ffb52e', 0.8);
  shape(g, star(x, y, 8, s * 1.2, s * 0.6, t ? 0.4 : 0), '#ff9a1f', { w: 1.9, ink: B.fire, rim: 0 });
  shape(g, star(x, y, 6, s * 0.86, s * 0.42, t ? 0 : 0.5), '#fff6b8', { w: 0, rim: 0 });
}
// clenched teeth from above: a crescent along the front edge, x = foremost point, h = half width, d = depth
function grin(g, x, h, d, n) {
  const back = x - h * 0.72, out = (p) => p.quadraticCurveTo(x + h * 0.08, h * 0.92, x, 0), top = (p) => p.quadraticCurveTo(x + h * 0.08, -h * 0.92, back, -h);
  shape(g, (p) => { p.moveTo(back, h); out(p); top(p); p.quadraticCurveTo(x - d * 0.9, -h * 0.5, x - d, 0); p.quadraticCurveTo(x - d * 0.9, h * 0.5, back, h); p.closePath(); }, TOOTH, { w: 2.1, rim: 0, clip: (k) => { k.strokeStyle = INK; k.lineWidth = 1.3; k.beginPath(); for (let i = 1; i < n; i++) { const y = -h + (2 * h * i) / n; k.moveTo(x - d * 1.4, y * 0.7); k.lineTo(x + 3, y * 1.16); } k.stroke(); } });
}

export const boomworm = {
  r: 11, segs: 6, gap: 9.6, taper: 0.8,
  seg(g, i, n, o) {
    if (i === n - 1) {                                                                        // tail: nozzle, fuse, spark
      const f = o.t ? 1.5 : -1;
      tube(g, (p) => { p.moveTo(-3, 0); p.bezierCurveTo(-10, -5 + f, -13, 6 + f, -18, 1 + f); }, B.rope, 3, { w: 3.6 });
      shape(g, loop(9, 0, 7, 9.5, -2, 10.5, -7, 7, -8, 0, -7, -7, -2, -10.5, 7, -9.5), B.gold, { w: 2.7, rim: 0.2, rimW: 3 });
      spark(g, -20, 1 + f, 8.4, o.t);
      return;
    }
    if (i === n - 2) mirror(g, (k) => shape(k, (p) => { p.moveTo(3, 8); p.quadraticCurveTo(-2, 19, -13, 20); p.lineTo(-10, 8); p.closePath(); }, B.blue, { w: 2.5, rim: 0.16, rimW: 2 }));     // rocket fins
    shape(g, loop(9, 0, 7, 10.4, -4, 11.4, -9.6, 9.4, -10.8, 0, -9.6, -9.4, -4, -11.4, 7, -10.4), i % 2 ? B.white : B.red, { w: 2.5, rim: i % 2 ? 0.12 : 0.2, rimW: 3, hi: [-6, 0, 2, 5, 0, 0.28] });
  },
  head(g, o) {
    const b = o.bite || 0, k = b * 4;
    if (b > 0.1) { maw(g, 3, 18 + b * 5, 12.4, B.red, 2.4, 2); if (b > 0.5) grin(g, 16 + b * 5, 8.6, 4.4, 5); }
    shape(g, loop(18.4 - k, 0, 15.4 - k, 8.6, 6, 13, -7, 11.6, -12, 0, -7, -11.6, 6, -13, 15.4 - k, -8.6), B.red, { rimW: 3.2, hi: [-7, 0, 2.2, 4.8, 0, 0.32] });
    grin(g, 18.2 - k, 11.4, 7.4, 6);
    mirror(g, (q, s) => mad(q, 2 - b, 6.2, 5.9, 1.8, s > 0 ? 1 : -0.6, s > 0 ? 2.3 : 1.6));
  },
  portrait(g, o) {
    const f = o.t ? 1.5 : 0;
    tube(g, (p) => { p.moveTo(10, 54); p.bezierCurveTo(48, 50, 28, 24, 36, 4 + f); }, B.rope, 5, { w: 5 }); spark(g, 36, -6 + f, 12, o.t);
    at(g, -7, 0, 0, 1, (q) => {
      flip(q, (k) => shape(k, (p) => { p.moveTo(-24, 28); p.quadraticCurveTo(-39, 33, -41, 56); p.lineTo(-22, 56); p.closePath(); }, B.blue, { side: 1, rim: 0.2 }));
      shape(q, (p) => { p.moveTo(-28, 56); p.lineTo(-28, -14); p.bezierCurveTo(-28, -32, -12, -42, 0, -50); p.bezierCurveTo(12, -42, 28, -32, 28, -14); p.lineTo(28, 56); p.closePath(); }, B.red, { side: 1, rim: 0.22, hi: [-13, -20, 5, 2.4, -0.6, 0.5], clip: (k) => { k.fillStyle = B.white; k.fillRect(-40, 40, 80, 9); k.strokeStyle = B.white; k.lineWidth = 8; k.beginPath(); k.moveTo(-40, -32); k.quadraticCurveTo(0, -24, 40, -32); k.stroke(); } });
      shape(q, (p) => { p.moveTo(-24.5, 8); p.quadraticCurveTo(0, 19, 24.5, 8); p.quadraticCurveTo(22, 36, 0, 36); p.quadraticCurveTo(-22, 36, -24.5, 8); p.closePath(); }, TOOTH, { w: 2.6, rim: 0.1, rimW: 2 });
      line(q, (p) => { p.moveTo(-21.6, 19); p.quadraticCurveTo(0, 30, 21.6, 19); for (const x of [-16, -8.4, 0, 8.4, 16]) { p.moveTo(x, 13.4 - Math.abs(x) * 0.18); p.lineTo(x * 0.86, 35 - Math.abs(x) * 0.3); } }, 2);
      mad(q, -11.4, -3, 12.2, 1.6, 1, 3.6, 2.4); mad(q, 13.2, -2, 9.8, 2.6, -0.6, 2.2, 2.4);
      line(q, (p) => { p.moveTo(-23, -14); p.quadraticCurveTo(-13, -20, -3, -13.4); p.moveTo(6, -12); p.quadraticCurveTo(14, -18, 23.6, -15.6); }, 3.4);
    });
  },
};

// ---------------------------------------------------------------- giga: the boss
const G = { body: '#8b2a55', flex: '#b53c6c', plate: '#4c5070', plateL: '#838cb2', bone: '#f8e6c4', scar: '#ffc2c9', eye: '#ffdc3d' };

const plate = (g) => {
  shape(g, loop(8, 0, 6, 11, -8, 14, -20, 9.6, -28, 0, -20, -9.6, -8, -14, 6, -11), G.plate, { w: 3, rim: 0.24, rimW: 3 });
  shape(g, loop(4, 0, 0, 5, -12, 5.4, -22, 0, -12, -5.4, 0, -5), G.plateL, { w: 0, rim: 0 });
};
const horn = (g, x, y, s, rot = Math.PI) => at(g, x, y, rot, s, (k) => shape(k, (p) => { p.moveTo(0, -5.4); p.quadraticCurveTo(9, -4, 16, 0); p.quadraticCurveTo(9, 4, 0, 5.4); p.quadraticCurveTo(-3, 0, 0, -5.4); p.closePath(); }, G.bone, { w: 2.6, rim: 0.14, rimW: 2 }));
const scar = (g, x, y, rot, l, w = 2.4) => at(g, x, y, rot, 1, (k) => line(k, (p) => { p.moveTo(-l, 0); p.lineTo(l, 0); for (let i = -1; i < 2; i++) { p.moveTo(i * l * 0.55 - 1, -3.6); p.lineTo(i * l * 0.55 + 1, 3.6); } }, w, G.scar));
const patch = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => { for (const a of [0.8, -0.8]) at(k, 0, 0, a, 1, (q) => shape(q, rrect(-8, -2.9, 16, 5.8, 2.9), '#f3c48f', { w: 1.8, rim: 0 })); });

export const giga = {
  r: 26, segs: 9, gap: 20, taper: 0.56,
  seg(g, i, n, o) {
    const f = o.t ? 1.2 : 0;
    if (i === n - 1) {
      mirror(g, (k) => horn(k, -14, 15, 1.35, 2.3)); horn(g, -24, 0, 1.75);
      shape(g, loop(16, 0, 12, 20, -6, 22, -22, 13, -29, 0, -22, -13, -6, -22, 12, -20), G.flex, { w: 4, rim: 0.24, rimW: 6 });
      return;
    }
    mirror(g, (k) => shape(k, ell(-3, 18.5 + f, 14.6, 12.4, 0.1), G.flex, { w: 3, rim: 0.2, rimW: 4, hi: [-6, 22.5 + f, 5.6, 3, 0.1, 0.45] }));
    if (i === 2) mirror(g, (k, s) => s > 0 && scar(k, -8, 22, 0.35, 8));
    if (i === 4) patch(g, -9, -21, 0, 0.95);
    if (i === 6) scar(g, -8, 22, -0.3, 8, 2.8);
    plate(g); horn(g, -11, 0, 1);
  },
  head(g, o) {
    const b = o.bite || 0, k = b * 5;
    if (b > 0.1) maw(g, 6, 40 + b * 8, 28, G.flex, 3.2, 5);
    else shape(g, loop(41, 0, 38, 15, 24, 25, 10, 0, 24, -25, 38, -15), G.flex, { w: 3.2, rim: 0.2, rimW: 3 });
    shape(g, loop(35 - k, 0, 32 - k, 15, 18, 29, -6, 32, -24, 23, -30, 0, -24, -23, -6, -32, 18, -29, 32 - k, -15), G.body, { w: 3.2, rim: 0.2, rimW: 6, clip: (q) => { q.fillStyle = G.flex; q.beginPath(); q.ellipse(36 - k, 0, 19, 24, 0, 0, TAU); q.fill(); } });
    mirror(g, (q) => { at(q, 29 + b * 5, 18, 0.2, 1, (m) => horn(m, 0, 0, 1.15, 0)); shape(q, ell(30 - k, 4.6, 2, 2.7), INK, { w: 0, rim: 0 }); topEye(q, 17 - b * 2, 14, 8.8, { white: G.eye, p: 0.42, fwd: 0.5, out: -0.2, w: 2.8 }); });
    shape(g, loop(9, 0, 5, 13, -8, 21, -24, 15, -33, 0, -24, -15, -8, -21, 5, -13), G.plate, { w: 3, rim: 0.24, rimW: 4 });
    shape(g, loop(1, 0, -3, 7, -14, 8, -27, 0, -14, -8, -3, -7), G.plateL, { w: 0, rim: 0 });
    mirror(g, (q) => shape(q, (p) => { p.moveTo(22 - b * 2, 0); p.lineTo(20 - b * 2, 6); p.quadraticCurveTo(12, 15, 7, 27); p.lineTo(-2, 25); p.quadraticCurveTo(1, 10, 9, 0); p.closePath(); }, G.plate, { w: 3, rim: 0.12, rimW: 2, hi: [6, 14, 2, 7, 0.45, 0.4] }));
    horn(g, -10, 0, 1.25);
  },
  portrait(g, o) {
    const f = o.t ? 1 : 0;
    shape(g, loop(-40, 60, -36, 22, 0, 14, 36, 22, 40, 60), G.body, { side: 1, rim: 0.2, w: 3 });
    flip(g, (k) => shape(k, ell(-38, 40 - f, 19, 17), G.flex, { side: 1, rim: 0.22, w: 3, hi: [-44, 31, 6, 3.4, -0.5, 0.5] }));
    shape(g, loop(-34, 8, -31, -14, -21, -35, 0, -40, 21, -35, 31, -14, 34, 8, 26, 28, 0, 32, -26, 28), G.body, { side: 1, rim: 0.22, w: 3 });
    shape(g, loop(-36, 14, -35, 31, -19, 45, 19, 45, 35, 31, 36, 14, 17, 22, -17, 22), G.flex, { side: 1, rim: 0.2, w: 3 });
    line(g, (p) => { p.moveTo(0, 38); p.lineTo(0, 43); }, 2.6);
    for (const x of [-7, 0, 7]) shape(g, rrect(x - 3.4, 15.5, 6.8, 7.6, 1.6), x > 0 ? '#ffc42e' : TOOTH, { w: 2, rim: 0 });
    flip(g, (k) => { at(k, -20, 21, -0.1, 1.25, (m) => horn(m, 0, 0, 1.15, UP)); shape(k, ell(-4.6, 8, 2.2, 2.8), INK, { w: 0, rim: 0 }); eye(k, -14, -6, 9.6, { white: G.eye, p: 0.4, lx: 0.3, ly: 0.2, w: 2.6 }); });
    shape(g, loop(-24, -22, -18, -37, 0, -44, 18, -37, 24, -22, 0, -20), G.plate, { side: 1, rim: 0.2, w: 3 });
    flip(g, (k) => shape(k, (p) => { p.moveTo(0, -6); p.lineTo(-9, -7); p.lineTo(-31, -17); p.quadraticCurveTo(-32, -29, -21, -28); p.lineTo(0, -18); p.closePath(); }, G.plate, { w: 3, rim: 0.12, rimW: 2, hi: [-19, -21, 6, 1.8, 0.42, 0.4] }));
    horn(g, 0, -30, 1.25, UP);
    scar(g, 25, 6, 1.1, 7); patch(g, -24, 34, 0.2, 1);
  },
};

// ---------------------------------------------------------------- sandworm: the ultimate
const D = { sand: '#f79a35', light: '#ffbf66', terra: '#d95f2c', cream: '#ffdb9c', rust: '#a93f27', rock: '#8d7a80', rockL: '#c6b7b6', rockD: '#5c4c56', brass: '#f2bb38', glass: '#7fdcff', strap: '#7b4a2b', cactus: '#2fa866', cactusL: '#86e6a2', bloom: '#ff5fa8' };

// faceted boulder: outer polygon, light top, creases. The seed picks the shape
function rock(g, x, y, rx, ry, seed, w = 3.2) {
  const f = rnd(seed + 3), n = 6, P = [], Q = []; f();
  for (let i = 0; i < n; i++) { const a = ((i + 0.2 + f() * 0.55) / n) * TAU, d = 0.88 + f() * 0.24; P.push(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d); Q.push(x + Math.cos(a) * rx * d * 0.54, y + Math.sin(a) * ry * d * 0.54); }
  shape(g, poly(...P), D.rock, { w, rim: 0 });
  line(g, (p) => { for (let i = 0; i < n; i++) { p.moveTo(P[i * 2], P[i * 2 + 1]); p.lineTo(Q[i * 2], Q[i * 2 + 1]); } }, w * 0.55, D.rockD);
  shape(g, poly(...Q), D.rockL, { w: w * 0.5, ink: D.rockD, rim: 0 });
}
function bloom(g, x, y, r) {
  const petal = (d, k) => (p) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - 1.57, px = x + Math.cos(a) * r * d, py = y + Math.sin(a) * r * d; p.moveTo(px + r * k, py); p.arc(px, py, r * k, 0, TAU); } };
  shape(g, petal(0.6, 0.5), D.bloom, { w: 3.4, rim: 0 }); shape(g, petal(0.56, 0.46), D.bloom, { w: 0, rim: 0 }); shape(g, ell(x, y, r * 0.36), '#ffe15a', { w: 1.4, rim: 0 });
}
// the passenger: stands on 0,0, grows towards -y, arms up as on a rollercoaster
function cactus(g, s, sway = 0) {
  at(g, 0, 0, sway, s, (k) => {
    tube(k, (p) => { p.moveTo(0, -12); p.lineTo(-13, -12); p.quadraticCurveTo(-18, -12, -18, -17); p.lineTo(-18, -26); }, D.cactus, 7.6, { w: 4.8 });
    tube(k, (p) => { p.moveTo(0, -9); p.lineTo(13, -9); p.quadraticCurveTo(18, -9, 18, -14); p.lineTo(18, -31); }, D.cactus, 7.6, { w: 4.8 });
    shape(k, rrect(-9, -39, 18, 43, 9), D.cactus, { w: 2.6, rim: 0.12, rimW: 2, clip: (q) => { q.fillStyle = alpha(D.cactusL, 0.75); q.fillRect(-6.4, -40, 2, 60); q.fillRect(4.4, -40, 2, 60); } });
    flip(k, (q) => { eye(q, -3.6, -25, 3.6, { lx: 0.2, ly: -0.2, p: 0.55, w: 1.5 }); });
    shape(k, (p) => { p.moveTo(-4.4, -19); p.lineTo(4.4, -19); p.quadraticCurveTo(3.6, -12.6, 0, -12.6); p.quadraticCurveTo(-3.6, -12.6, -4.4, -19); p.closePath(); }, MOUTH, { w: 1.5, rim: 0 });
    bloom(k, 0, -40, 9.6);
  });
}
// strata: the slice's own outline moved forward in steps, each step another layer of stone
const strata = (list, rx, ry) => (k) => { for (const [dx, c] of list) { k.fillStyle = c; k.beginPath(); k.ellipse(dx, 0, rx, ry, 0, 0, TAU); k.fill(); } };

export const sandworm = {
  r: 40, segs: 11, gap: 30, taper: 0.5,
  seg(g, i, n, o) {
    if (i === n - 1) {
      shape(g, loop(24, 0, 16, 34, -10, 35, -38, 16, -58, 0, -38, -16, -10, -35, 16, -34), D.rust, { w: 5, rim: 0.2, rimW: 7, clip: strata([[14, D.cream], [22, D.sand], [44, D.terra]], 44, 60) });
      rock(g, -16, 0, 17, 15, 9, 4);
      return;
    }
    const L = i % 2 ? [[9, D.cream], [13.4, D.terra], [22, D.rust], [25, D.terra]] : [[8, D.cream], [12.6, D.sand], [22, D.light], [25.4, D.sand]];
    shape(g, ell(0, 0, 38, 40), i % 2 ? D.sand : D.rust, { w: 3.6, rim: 0.18, rimW: 6, clip: strata(L, 38, 42) });
    if (i === 3) { shape(g, ell(-20, 0, 15, 18), D.cream, { w: 2.8, rim: 0.12, rimW: 3 }); at(g, -15, 0, UP, 1, (k) => cactus(k, 1.2, o.t ? 0.1 : -0.06)); return; }
    if (i === 6) { mirror(g, (k, s) => rock(k, -19, 15, 12, 11, i + (s > 0 ? 0 : 9))); return; }
    rock(g, -20, 0, 15, 19, i * 3 + 1, 3.4);
    if (i % 4 === 1) mirror(g, (k) => rock(k, -10, 35, 10, 8, i + 40, 3));
  },
  head(g, o) {
    const b = o.bite || 0, k = b * 8;
    if (b > 0.1) maw(g, 8, 64 + b * 23, 43, D.sand, 3.8, 8);
    mirror(g, (q) => shape(q, rrect(40 - k, 1.2, 42, 23, 6.5), TOOTH, { w: 3.8, rim: 0.12, rimW: 3.6 }));
    shape(g, loop(57 - k, 0, 53 - k, 22, 36, 40, 6, 49, -22, 43, -39, 24, -44, 0, -39, -24, -22, -43, 6, -49, 36, -40, 53 - k, -22), D.sand, { w: 3.8, rim: 0.18, rimW: 7, clip: (q) => {
      q.fillStyle = D.rust; q.fillRect(-60, -60, 28, 120); q.fillStyle = D.cream; q.fillRect(-32, -60, 5, 120); q.fillStyle = D.terra; q.fillRect(-27, -60, 14, 120);
      q.fillStyle = D.light; q.beginPath(); q.ellipse(62 - k, 0, 24, 40, 0, 0, TAU); q.fill();
      tube(q, (p) => { p.moveTo(2, -56); p.quadraticCurveTo(-10, 0, 2, 56); }, D.strap, 9, { w: 6 });
    } });
    rock(g, -31, 0, 13, 17, 5, 3.4); mirror(g, (q) => rock(q, -23, 31, 10, 10, 6, 3));
    line(g, (p) => { p.moveTo(-4, -6); p.lineTo(-4, 6); }, 9); line(g, (p) => { p.moveTo(-4, -6); p.lineTo(-4, 6); }, 4, D.brass);
    mirror(g, (q, s) => {
      shape(q, ell(-4, 17.5, 15.6), D.brass, { w: 3.4, rim: 0.14, rimW: 2.4 });
      shape(q, ell(-4, 17.5, 10.8), D.glass, { w: 2.6, rim: 0.12, rimW: 2, clip: (m) => { m.strokeStyle = '#ffffffd0'; m.lineWidth = 4.4; m.beginPath(); m.moveTo(-14 + o.t * 6, 28); m.lineTo(4 + o.t * 6, 8); m.stroke(); } });
      topEye(q, 26 - b * 2, 18, 13.8, { p: 0.46, fwd: 0.45, out: s > 0 ? 0.35 : -0.3, w: 3.4 });
      shape(q, ell(49 - k, 7, 2.8, 3.8), INK, { w: 0, rim: 0 });
    });
  },
  portrait(g, o) {
    at(g, 32.5, 8, 0.12, 1, (k) => cactus(k, 0.76, o.t ? 0.1 : 0));
    shape(g, loop(-52, 62, -48, 36, -24, 22, 12, 22, 38, 36, 46, 62), D.terra, { side: 1, rim: 0.2, w: 3, clip: (k) => { k.fillStyle = D.cream; k.fillRect(-60, 43, 120, 4); k.fillStyle = D.sand; k.fillRect(-60, 47, 120, 12); } });
    at(g, -9, 5, 0, 1, (q) => {
      rock(q, -21, -37, 10, 9, 7, 2.6); rock(q, 21, -37, 10, 9, 9, 2.6); rock(q, 0, -41, 13, 13, 3, 2.6);
      shape(q, loop(-40, 6, -38, -16, -22, -35, 0, -38, 22, -35, 38, -16, 40, 6, 31, 28, 0, 35, -31, 28), D.sand, { side: 1, rim: 0.2, w: 3, clip: (k) => {
        const band = (y, h, c) => { k.fillStyle = c; k.beginPath(); k.moveTo(-50, y); k.quadraticCurveTo(0, y + 10, 50, y); k.lineTo(50, y + h); k.quadraticCurveTo(0, y + h + 10, -50, y + h); k.fill(); };
        band(-50, 32, D.terra); band(-18, 4, D.cream); band(12, 4, D.cream); band(16, 40, D.terra);
        k.fillStyle = D.light; k.beginPath(); k.ellipse(0, 16, 24, 13, 0, 0, TAU); k.fill();
        tube(k, (p) => { p.moveTo(-44, -16); p.quadraticCurveTo(0, -34, 44, -16); }, D.strap, 6, { w: 4.6 });
      } });
      shape(q, (p) => { p.moveTo(-29, 15); p.quadraticCurveTo(0, 25, 29, 15); p.quadraticCurveTo(25, 34, 0, 34); p.quadraticCurveTo(-25, 34, -29, 15); p.closePath(); }, MOUTH, { w: 2.8, rim: 0 });
      flip(q, (k) => { shape(k, rrect(-14.8, 18, 14, 24, 3.6), TOOTH, { w: 2.8, rim: 0.1, rimW: 2.4 }); shape(k, ell(-4.6, 10.6, 1.9, 2.5), INK, { w: 0, rim: 0 }); });
      line(q, (p) => { p.moveTo(-6, -27); p.lineTo(6, -27); }, 8); line(q, (p) => { p.moveTo(-6, -27); p.lineTo(6, -27); }, 3.6, D.brass);
      flip(q, (k) => { shape(k, ell(-15, -27, 14.4), D.brass, { w: 2.8, rim: 0.14, rimW: 2 }); shape(k, ell(-15, -27, 9.8), D.glass, { w: 2.2, rim: 0, clip: (m) => { m.strokeStyle = '#ffffffd0'; m.lineWidth = 3.6; m.beginPath(); m.moveTo(-24, -20); m.lineTo(-10, -36); m.stroke(); } }); });
      eye(q, -15, -4, 13.4, { lx: 0.1, ly: 0.2, p: 0.46 }); eye(q, 15, -3, 12.4, { lx: 0.45, ly: 0.05, p: 0.46 });
    });
  },
};
