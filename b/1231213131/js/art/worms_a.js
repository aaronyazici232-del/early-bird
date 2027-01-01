// Worms, part A: inchworm, gummy, gummini, earworm, doc, hookworm, nightcrawler.
// Same structure and finish as wiggler.js. The renderer paints tail first and head last, so
// only the rear half (x < 0) of a segment stays visible. Anything longer than one segment
// (coat, music player, knot) sits on the front segment and reaches back over the next ones.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, eyes, star, rrect, heart, alpha, dark, lite, INK, TAU } from './kit.js';

const WHITE = '#fffaf0', MAW = '#8c1c36', TONGUE = '#ff86a0', STEEL = '#c9d5e4', BLACK = '#231a2e';

// ---------------------------------------------------------------- shared worm parts
// one plain body slice, the same recipe as the wiggler
const slice = (g, r, c, band, w = 2.4) => {
  shape(g, ell(0, 0, r * 0.92, r), c, { w, rim: 0.18, rimW: 2.6, hi: [0, 0, r * 0.29, r * 0.55, 0, 0.22] });
  if (band) line(g, (p) => p.arc(-r * 1.44, 0, r * 1.22, -0.62, 0.62), 1.7, band);
};
// outline of a top-down head; biting (b) pulls the upper lip back over the open mouth
const skull = (r, b = 0) => loop(r * (1.52 - b * 0.52), 0, r * 0.95, r * 0.9, -r * 0.33, r * 1.13, -r * 1.1, r * 0.67, -r * 1.22, 0, -r * 1.1, -r * 0.67, -r * 0.33, -r * 1.13, r * 0.95, -r * 0.9);
// open mouth: jaw, inside, tongue, two buck teeth. Painted before the head so the lip overlaps it
const maw = (g, r, b, c, tongue = TONGUE) => {
  if (b < 0.1) return;
  const lip = r * (1.52 - b * 0.52), f = r * (1.54 + b * 0.5), w = r * (0.62 + b * 0.22), q = f - r * 0.25;
  shape(g, loop(f, 0, f - r * 0.3, w * 0.94, r * 0.4, w * 1.1, r * 0.4, -w * 1.1, f - r * 0.3, -w * 0.94), c, { w: 2.3, rim: 0 });
  shape(g, loop(q, 0, q - r * 0.2, w * 0.74, r * 0.4, w * 0.8, r * 0.4, -w * 0.8, q - r * 0.2, -w * 0.74), MAW, { w: 0, rim: 0 });
  shape(g, ell(q - r * 0.26, 0, r * 0.26, r * 0.4), tongue, { w: 0, rim: 0 });
  const t = Math.min(r * 0.46 * b, q - lip - 0.6);
  mirror(g, (k) => shape(k, rrect(lip - 2, r * 0.05, 2 + t, r * 0.34, r * 0.1), WHITE, { w: 1.4, rim: 0 }));
};
const smile = (g, r, b, c) => { if (b < 0.1) line(g, (p) => p.arc(r * 0.46, 0, r * 0.74, -0.5, 0.5), 1.6, c); };

// ---------------------------------------------------------------- inchworm
const I = { body: '#c6f531', band: '#8fce1f', deep: '#4f7d10', red: '#ff3a40' };
const shoe = (g, x, y, k = Math.sign(y)) => at(g, x, y, 0, 1, (c) => {        // running shoe from above, toe towards +x
  shape(c, loop(8.6, k * 0.4, 6.4, k * 3.8, 1, k * 4, -4, k * 3, -6.6, 0, -4, k * -3, 1, k * -3, 6.4, k * -3), WHITE, { w: 2.1, rim: 0 });
  shape(c, loop(4, k * 0.4, 2.4, k * 3, -3.4, k * 2.3, -5.4, 0, -3.4, k * -2.3, 2.4, k * -2.2), I.red, { w: 0, rim: 0 });
  line(c, (p) => { p.moveTo(2.4, -1.2); p.lineTo(2.4, 1.6); p.moveTo(0, -1.2); p.lineTo(0, 1.6); }, 1.1, WHITE);
  shape(c, ell(-3.2, 0, 1.6, 1.5), I.deep, { w: 0, rim: 0 });
});
export const inchworm = {
  r: 7.5, segs: 8, gap: 7.4, taper: 0.74,
  seg(g, i, n, o) {
    const r = 7.5, step = o.t ? -1 : 1, up = Math.sin(Math.PI * Math.min(1, Math.max(0, (i - 0.6) / (n - 2.2))));
    if (i === 0 || i === 3) for (const y of [-1, 1]) {                       // two pairs of legs, running
      const x = 1 + y * step * (i ? -3 : 3);
      tube(g, (p) => { p.moveTo(0, y * 3); p.lineTo(x - 3, y * 11); }, I.body, 3.2, { w: 3.6 });
      shoe(g, x, y * 11.6);
    }
    if (i >= n - 2) mirror(g, (k) => shape(k, ell(-1.5, r * 0.8, 2.9, 2.7), I.band, { w: 2, rim: 0 }));
    at(g, 0, 0, 0, 0.74 + up * (o.t ? 0.4 : 0.22), (k) => { shape(k, ell(0, 0, r * 0.95, r), I.body, { w: 2.4, rim: 0.12, rimW: 2, hi: [-2.4, 0, 2, 4, 0, 0.4] }); });   // the middle arches up
  },
  head(g, o) {
    const b = o.bite || 0, r = 7.7;
    maw(g, r, b, I.body);
    shape(g, skull(r, b), I.body, { rim: 0.12, rimW: 2.6 });
    smile(g, r, b, '#6da314');
    shape(g, (p) => { p.moveTo(-1.2, -10.2); p.quadraticCurveTo(1.8, 0, -1.2, 10.2); p.lineTo(-7, 9.2); p.quadraticCurveTo(-4.2, 0, -7, -9.2); p.closePath(); }, I.red, { w: 2.2, rim: 0 });
    line(g, (p) => { p.moveTo(-4.1, -8.8); p.quadraticCurveTo(-1.2, 0, -4.1, 8.8); }, 2, WHITE);
    eyes(g, 3.7, 5, 5, { lx: 0.45, p: 0.5 });
  },
  portrait(g, o) {
    const kick = (o.t || 0) * 6;
    const sneaker = (k, x, y, rot) => at(k, x, y, rot, 1, (s) => {
      shape(s, loop(-11, 5, -12, -8, -4, -9, 2, -3, 12, 0, 14, 6, 0, 8), I.red, { side: 1, sx: 3, sy: 3, rim: 0.16 });
      shape(s, rrect(-13, 4.4, 28, 6, 3), WHITE, { w: 2.2, rim: 0 });
      line(s, (p) => { p.moveTo(-2, -4.5); p.lineTo(-5, 0); p.moveTo(3, -1.8); p.lineTo(0, 2); }, 2.2, WHITE);
    });
    tube(g, (p) => { p.moveTo(10, 40); p.quadraticCurveTo(21, 44, 27, 35 - kick); }, I.body, 7);
    tube(g, (p) => { p.moveTo(-10, 42); p.quadraticCurveTo(-20, 44, -27, 40 + kick); }, I.body, 7);
    shape(g, loop(-15, 56, -16, 34, -10, 18, 10, 18, 16, 34, 15, 56), I.body, { side: 1 });
    line(g, (p) => { p.moveTo(-14, 36); p.quadraticCurveTo(0, 43, 14, 36); p.moveTo(-14, 46); p.quadraticCurveTo(0, 53, 14, 46); }, 2, I.band);
    sneaker(g, 30.5, 30 - kick, -0.5); at(g, -32, 36 + kick, 0, 1, (k) => { k.scale(-1, 1); sneaker(k, 0, 0, -0.12); });
    shape(g, loop(-25, 4, -25, -20, -11, -40, 11, -40, 25, -20, 25, 4, 17, 22, 0, 28, -17, 22), I.body, { side: 1, hi: [-9, -34, 8, 3.4, -0.4, 0.6] });
    shape(g, (p) => { p.moveTo(-27, -31); p.quadraticCurveTo(0, -23, 27, -31); p.lineTo(28, -18); p.quadraticCurveTo(0, -9, -28, -18); p.closePath(); }, I.red, { side: 1, rim: 0.16 });
    line(g, (p) => { p.moveTo(-26.5, -24.5); p.quadraticCurveTo(0, -16, 26.5, -24.5); }, 3.4, WHITE);
    shape(g, (p) => { p.moveTo(-14, 9); p.quadraticCurveTo(0, 13, 14, 9); p.quadraticCurveTo(13, 24, 0, 24.5); p.quadraticCurveTo(-13, 24, -14, 9); p.closePath(); }, MAW, { rim: 0, w: 2.4, clip: (k) => { k.fillStyle = WHITE; k.fillRect(-14, 6, 28, 8.4); } });
    shape(g, loop(1, 18, 8, 15.6, 14, 20, 19, 28, 14.5, 33, 8, 29), TONGUE, { rim: 0.12, rimW: 2, w: 2.2 });
    line(g, (p) => { p.moveTo(7, 20); p.quadraticCurveTo(12, 23, 14, 28); }, 1.6, '#d9486c');
    flip(g, (k) => eye(k, -11.8, -4, 11, { lx: 0.12, ly: 0.05, p: 0.42, lid: 0.1, lidRot: 0.3, lidC: I.body }));
    for (const [x, y, s] of [[-37, -24, 1.1], [38, -20, 1.25], [36, 3, 0.9]]) at(g, x, y, x < 0 ? -0.7 : 0.7, s, (k) => shape(k, (p) => { p.moveTo(0, -6); p.quadraticCurveTo(6.4, 1.6, 0, 5); p.quadraticCurveTo(-6.4, 1.6, 0, -6); p.closePath(); }, '#9fe4ff', { w: 2, rim: 0 }));
  },
};

// ---------------------------------------------------------------- gummy + gummini
const JELLY = { red: ['#f31d3d', '#ff9a92'], mix: ['#ff7d10', '#ffd27c'], yel: ['#ffc20a', '#fffac0'] };
const jelly = (g, r, [edge, core], x = 0, y = 0) => { const k = g.createRadialGradient(x, y, r * 0.1, x, y, r); k.addColorStop(0, core); k.addColorStop(0.72, edge); k.addColorStop(1, dark(edge, 0.14)); return k; };
const sugar = (g, s, ...p) => { g.fillStyle = WHITE; for (let i = 0; i < p.length; i += 2) at(g, p[i], p[i + 1], i * 0.7 + 0.3, 1, (k) => k.fillRect(-s / 2, -s / 2, s, s)); };
const SUGAR = [[-5, -6, -6.4, 2.6], [-3.4, 6.8, -6.4, -2.8], [-5.2, 5.4, -4.2, -6.4]];
const BITE = (p) => { p.quadraticCurveTo(-2.2, 4.4, -6.2, 4.6); p.quadraticCurveTo(-4.6, -0.6, -9.6, -1.4); };
const bitten = (p) => { p.ellipse(0, 0, 9.8, 10, 0, -Math.PI + 0.14, 1.94); BITE(p); p.closePath(); };      // tail tip with a corner missing
export const gummy = {
  r: 10, segs: 6, gap: 9.4, taper: 0.8,
  seg(g, i, n, o) {                                                             // glassy slice: light gathers at the back, wet shine in front
    const c = i < n / 2 - 1 ? JELLY.red : i < n / 2 ? JELLY.mix : JELLY.yel, j = o.t ? (i % 2 ? 1.07 : 0.94) : 1, tip = i === n - 1;
    g.save(); g.scale(2 - j, j);                                                  // jelly wobbles
    shape(g, tip ? bitten : ell(0, 0, 9, 10), jelly(g, 9.5, c, -4.2), { w: 2.4, rim: 0, clip: tip ? (k) => line(k, (p) => { p.moveTo(-3.5, 9.3); BITE(p); }, 5.4, WHITE) : null });
    shape(g, ell(tip ? -2 : -3, tip ? -3.4 : 0, 1.1, tip ? 2.6 : 3.6), '#ffffff', { w: 0, rim: 0 });
    sugar(g, 2, ...(tip ? [-5.4, -5.6] : SUGAR[i % 3]));
    g.restore();
  },
  head(g, o) {
    const b = o.bite || 0, r = 10;
    maw(g, r, b, JELLY.red[0]);
    shape(g, skull(r, b), jelly(g, r * 1.4, JELLY.red, -4), { rim: 0 });
    smile(g, r, b, '#6b0f22');
    shape(g, ell(-5.4, 0, 1.5, 4.6), '#ffffff', { w: 0, rim: 0 });
    sugar(g, 2, -8.4, -5, -3.6, -8, -9, 4.4, -3.4, 8.2);
    eye(g, 4.2, -6, 5.9, { lx: 0.35, ly: -0.3 }); eye(g, 4.4, 5.8, 5, { lx: 0.4, ly: 0.3 });   // pleasantly confused
  },
  portrait(g, o) {
    shape(g, loop(-27, 62, -29, 46, -22, 36, 22, 36, 29, 46, 27, 62), jelly(g, 34, JELLY.yel, 0, 50), { rim: 0, w: 2.6 });
    shape(g, loop(-22, 31, -17, 22, 17, 22, 22, 31, 17, 38, -17, 38), jelly(g, 25, JELLY.mix, 0, 32), { rim: 0, w: 2.6 });
    shape(g, ell(-21, 43, 2.2, 4.4, 0.6), '#ffffff', { w: 0, rim: 0 }); sugar(g, 2.6, -9, 45, 19, 44, 8, 47, 12, 33);
    const chomp = (p) => { p.quadraticCurveTo(-3, -29, 6, -28); p.quadraticCurveTo(6, -19, 16, -20); p.quadraticCurveTo(17, -11, 28, -13); };
    shape(g, (p) => { p.moveTo(-28, 4); p.bezierCurveTo(-30, -16, -23, -40, -1, -40); chomp(p); p.bezierCurveTo(30, -4, 29, 15, 18, 23); p.bezierCurveTo(10, 29, -12, 29, -20, 23); p.bezierCurveTo(-26, 18, -28, 11, -28, 4); p.closePath(); }, jelly(g, 42, JELLY.red, 2, 8), { rim: 0, clip: (k) => { line(k, (p) => { p.moveTo(-1, -40); chomp(p); }, 9.5, '#ffb8ad'); line(k, (p) => p.arc(-2, 0, 24, 0.35, 1.5), 3.4, alpha('#ffc9bd', 0.55)); } });
    shape(g, ell(-15, -26, 9, 4.2, -0.75), '#ffffff', { w: 0, rim: 0 }); shape(g, ell(-24, -12, 2, 3.2, 0.2), '#ffffff', { w: 0, rim: 0 });
    sugar(g, 2.6, -5, -33, -23, 14, 24, 5, -9, 23, 15, 21);
    line(g, (p) => { p.moveTo(-15, 11); p.quadraticCurveTo(0, 23, 15, 10); }, 2.8);
    shape(g, loop(2, 17.6, 8, 14.6, 12, 9, 17, 4.6, 21.6, 7.6, 19.6, 15, 12, 20.4), '#ffb3c6', { rim: 0.1, rimW: 1.6, w: 2.3 });
    line(g, (p) => { p.moveTo(9, 16.6); p.quadraticCurveTo(14.4, 13.4, 17, 8.8); }, 1.5, '#e8668a');
    eye(g, -11, -4, 11.8, { lx: 0.55, ly: -0.55 }); eye(g, 12.4, -2, 8.8, { lx: 0.4, ly: -0.65 });
  },
};
export const gummini = {
  r: 6, segs: 3, gap: 6, taper: 0.75,
  seg(g, i, n, o) { const j = o.t ? (i % 2 ? 0.93 : 1.07) : 1; shape(g, ell(0, 0, 5.5 * (2 - j), 6 * j), jelly(g, 6, JELLY.mix, -2), { w: 2, rim: 0 }); sugar(g, 1.5, -2.6, i % 2 ? 2.6 : -2.6); },
  head(g, o) {
    const b = o.bite || 0, r = 7;
    maw(g, r, b, JELLY.mix[0]);
    shape(g, skull(r, b), jelly(g, r * 1.4, JELLY.mix, -3), { rim: 0, w: 2.1 });
    shape(g, ell(-4.4, 0, 1, 3), '#ffffff', { w: 0, rim: 0 });
    if (b < 0.1) { const x = o.t ? 9.6 : 8.8; shape(g, ell(x, 0, 2, 4), '#4fc0ff', { w: 1.6, rim: 0 }); shape(g, ell(x + 2.6, 0, 1.8, 2.4), WHITE, { w: 1.6, rim: 0 }); }     // still on the dummy
    eyes(g, 3, 4.1, 4, { lx: 0.35, w: 1.7, p: 0.6 });
  },
  portrait(g, o) {
    shape(g, loop(-22, 62, -24, 48, -18, 40, 18, 40, 24, 48, 22, 62), jelly(g, 28, JELLY.mix, 0, 50), { rim: 0 });
    shape(g, loop(-19, 35, -14, 27, 14, 27, 19, 35, 14, 42, -14, 42), jelly(g, 22, JELLY.mix, 0, 35), { rim: 0 });
    shape(g, loop(-30, 6, -30, -17, -15, -37, 15, -37, 30, -17, 30, 6, 21, 25, 0, 31, -21, 25), jelly(g, 46, JELLY.mix, 0, 6), { rim: 0, clip: (k) => line(k, (p) => p.arc(-1, 0, 25, 0.35, 1.3), 3.4, alpha('#ffe9b8', 0.55)) });
    shape(g, ell(-17, -24, 8.4, 4, -0.75), '#ffffff', { w: 0, rim: 0 });
    sugar(g, 2.6, 6, -30, 18, -23, 26, 7, -25, 13, -7, 47, 12, 48);
    flip(g, (k) => eye(k, -13, -3, 12.4, { lx: 0.12, ly: -0.05, p: 0.66 }));
    tube(g, (p) => p.ellipse(0, 25, 7, 7.5, 0, 0, TAU), WHITE, 3.4, { w: 4 });
    shape(g, loop(-13, 14, -6, 10.6, 0, 12.4, 6, 10.6, 13, 14, 10, 22, 0, 24, -10, 22), '#4fc0ff', { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-6, 14, 3, 1.6, -0.3, 0.7] });
    shape(g, ell(0, 18.4, 4, 3.2), WHITE, { w: 2, rim: 0 });
  },
};

// ---------------------------------------------------------------- earworm
const E = { body: '#b36bff', band: '#8a42e0', phone: '#ffd02e', pad: '#4a2c6e' };
const note = (g, x, y, s, rot = 0, c = WHITE, w = 0) => at(g, x, y, rot, s, (k) => {
  const p = (q) => { q.moveTo(1.2, 3.4); q.lineTo(1.2, -6); q.lineTo(3, -6); q.quadraticCurveTo(4, -3.4, 6.4, -2.6); q.quadraticCurveTo(6.6, -0.4, 5.4, 1); q.quadraticCurveTo(5, -1.2, 3, -1.6); q.lineTo(3, 4); q.ellipse(-0.4, 4, 3.4, 2.7, -0.3, 0, TAU); };
  if (w) line(k, p, w); k.beginPath(); p(k); k.fillStyle = c; k.fill();
});
export const earworm = {
  r: 10, segs: 7, gap: 9, taper: 0.62,
  seg(g, i, n, o) {
    slice(g, 10, E.body, i > 2 && i % 2 === 0 ? null : E.band);
    if (i < 2) { const c = (p) => { p.moveTo(9, 4); p.quadraticCurveTo(5, 1, 0.5, 4); p.quadraticCurveTo(-4, 7, -8.5, 4); }; line(g, c, 4, BLACK); line(g, c, 1.8, E.phone); }
    if (i === 2) {                                                                 // music player with a dancing equaliser
      shape(g, rrect(-13.4, -7.4, 12.2, 14.8, 2.8), '#ff5fa8', { w: 2.2, rim: 0, clip: (k) => { k.fillStyle = E.pad; k.fillRect(-11.6, -5.2, 8.6, 10.4); } });
      [[-3.4, 4, 7], [0, 7.4, 3.6], [3.4, 5.4, 6.4]].forEach(([y, a, b], q) => { g.fillStyle = q === 1 ? '#6ff5dc' : '#ffe14d'; g.fillRect(-11, y - 1.2, o.t ? b : a, 2.4); });
    }
    if (i === 4 || i === n - 1) note(g, i === 4 ? -7 : -4, -0.4, i === 4 ? 1.25 : 1.05, o.t ? 0.28 : -0.02, WHITE);
  },
  head(g, o) {
    const b = o.bite || 0, r = 10;
    maw(g, r, b, E.body);
    shape(g, skull(r, b), E.body, { rim: 0.16, rimW: 3 });
    smile(g, r, b, dark(E.band, 0.5));
    tube(g, (p) => { p.moveTo(-1.6, -12); p.quadraticCurveTo(-6.4, 0, -1.6, 12); }, E.phone, 4.2, { w: 4 });
    mirror(g, (k) => at(k, -0.8, 12.4, 0, o.t ? 1.1 : 1, (c) => { shape(c, rrect(-5.4, -2.6, 10.8, 5, 2.4), E.pad, { w: 2, rim: 0 }); shape(c, rrect(-6.6, 0.4, 13.2, 6.8, 3.4), E.phone, { w: 2.2, rim: 0 }); line(c, (p) => { p.moveTo(-2.6, 4); p.lineTo(2.6, 4); }, 1.5, '#d98a12'); }));
    eyes(g, 4.8, 5.9, 5.4, { lx: 0.4 });
  },
  portrait(g, o) {
    shape(g, loop(-26, 56, -26, 38, -15, 24, 15, 24, 26, 38, 26, 56), E.body, { side: 1 });
    line(g, (p) => { p.moveTo(-24.6, 40); p.quadraticCurveTo(0, 49, 24.6, 40); }, 2, E.band);
    shape(g, loop(-27, 6, -26, -20, -11, -37, 11, -37, 26, -20, 27, 6, 18, 25, 0, 31, -18, 25), E.body, { side: 1, hi: [-10, -20, 7, 4, -0.5, 0.45] });
    tube(g, (p) => { p.moveTo(-31, -6); p.bezierCurveTo(-32, -49, 32, -49, 31, -6); }, E.phone, 6.5, { hi: 1 });
    tube(g, (p) => { p.moveTo(-36, 10); p.bezierCurveTo(-42, 32, -22, 30, -29, 56); }, E.phone, 2.2, { w: 3.6 });
    flip(g, (k) => { shape(k, rrect(-33, -15, 9, 25, 4.5), E.pad, { rim: 0 }); shape(k, rrect(-42, -17, 13, 29, 6), E.phone, { side: 1, rim: 0.18 }); });
    shape(g, (p) => { p.moveTo(-15, 8); p.quadraticCurveTo(0, 2, 15, 8); p.quadraticCurveTo(15, 26, 0, 26.5); p.quadraticCurveTo(-15, 26, -15, 8); p.closePath(); }, MAW, { rim: 0, w: 2.5, clip: (k) => { k.fillStyle = TONGUE; k.beginPath(); k.ellipse(0, 26, 10, 7, 0, 0, TAU); k.fill(); k.fillStyle = WHITE; k.fillRect(-6, 2, 5.6, 7); k.fillRect(0.4, 2, 5.6, 7); } });
    flip(g, (k) => line(k, (p) => p.arc(-12, -3, 7.5, Math.PI * 1.08, Math.PI * 1.92), 3.6));
    note(g, -39, -33, 1.45, -0.25 + (o.t || 0) * 0.6, WHITE, 4.6); note(g, 35, -35, 1.5, 0.2 - (o.t || 0) * 0.6, WHITE, 4.6);
  },
};

// ---------------------------------------------------------------- doc
const D = { body: '#98f5cd', band: '#45c79a', coat: '#fbfdff', fold: '#9fb4cc', heart: '#ff3d6c', strap: '#4c8fe6', glass: '#8cc4f2' };
export const doc = {
  r: 10, segs: 7, gap: 9, taper: 0.62,
  seg(g, i, n, o) {
    if (i > 2) return slice(g, 10, D.body, D.band);
    shape(g, i === 2 ? loop(8, 0, 4, 10.6, -5, 11, -13.4, 8.4, -14, 2.6, -8, 0, -14, -2.6, -13.4, -8.4, -5, -11, 4, -10.6) : ell(0, 0, 9.4, 11), D.coat, { w: 2.4, rim: 0.1, rimW: 2.4 });
    if (i === 0) mirror(g, (k) => line(k, (p) => { p.moveTo(-8.6, 0.6); p.lineTo(-3, 6.4); }, 2, D.fold));
    if (i === 1) at(g, -6.4, 0, Math.PI / 2, o.t ? 1.14 : 1, (k) => shape(k, heart(0, 0, 5.8), D.heart, { w: 2, rim: 0 }));
  },
  head(g, o) {
    const b = o.bite || 0, r = 10;
    maw(g, r, b, D.body);
    const band = (p) => { p.moveTo(-4.4, -14); p.quadraticCurveTo(-7, 0, -4.4, 14); };
    shape(g, skull(r, b), D.body, { rim: 0.16, rimW: 3, clip: (k) => { line(k, band, 5.8); line(k, band, 3, D.strap); } });
    smile(g, r, b, dark(D.band, 0.25));
    eyes(g, 4.9, 5.9, 5.4, { lx: 0.4 });
    shape(g, ell(-5, 0, 5, 5), D.glass, { w: 2.2, rim: 0, clip: (k) => { const m = o.t ? 1.6 : 0; line(k, (p) => { p.moveTo(-9.6 + m, 3.4 + m); p.lineTo(-1.2 + m, -5 + m); }, 3, '#ffffff'); } });
  },
  portrait(g, o) {
    shape(g, loop(-35, 58, -34, 37, -18, 25, 18, 25, 34, 37, 35, 58), D.coat, { side: 1, rim: 0.12 });
    shape(g, poly(-13, 24, 13, 24, 0, 54), D.body, { rim: 0.14 });
    flip(g, (k) => shape(k, poly(-14, 22, -23, 30, -15, 36, -18, 40, 0, 56, -4, 45), D.coat, { rim: 0, w: 2.2 }));
    tube(g, (p) => { p.moveTo(-18, 27); p.quadraticCurveTo(-26, 32, -24, 41); }, '#4a5a78', 3, { w: 3.6 }); shape(g, ell(-24, 43, 5, 5), STEEL, { w: 2.2, rim: 0 });
    shape(g, heart(23, 41, 7.4), D.heart, { w: 2.2, rim: 0, hi: [20, 38.4, 2.2, 1.6, -0.5, 0.8] });
    shape(g, loop(-27, 6, -26, -20, -11, -36, 11, -36, 26, -20, 27, 6, 18, 23, 0, 28, -18, 23), D.body, { side: 1, hi: [-17, -23, 5, 3, -0.8, 0.5] });
    line(g, (p) => { p.moveTo(-26, -20); p.quadraticCurveTo(0, -30, 26, -20); }, 8); line(g, (p) => { p.moveTo(-26, -20); p.quadraticCurveTo(0, -30, 26, -20); }, 4, D.strap);
    shape(g, (p) => { p.moveTo(-15, 9); p.quadraticCurveTo(0, 13, 15, 9); p.quadraticCurveTo(12, 23, 0, 23); p.quadraticCurveTo(-12, 23, -15, 9); p.closePath(); }, WHITE, { rim: 0, w: 2.5 });
    line(g, (p) => { p.moveTo(-5, 11.6); p.lineTo(-4.6, 21.6); p.moveTo(5, 11.6); p.lineTo(4.6, 21.6); }, 1.5);
    flip(g, (k) => { eye(k, -11.5, -4, 10.5, { lx: 0.15, ly: 0.05, lid: 0.12, lidRot: -0.16, lidC: D.body }); shape(k, ell(-21, 9, 3.6, 2.6), '#ff8fa8', { w: 0, rim: 0 }); });
    shape(g, ell(0, -31, 12, 12), D.glass, { side: 1, sx: 3, sy: 3, rim: 0.14, clip: (k) => { line(k, (p) => { p.moveTo(-12, -25); p.lineTo(4, -42); }, 5, '#ffffff'); line(k, (p) => { p.moveTo(-4, -20); p.lineTo(11, -36); }, 2.4, '#ffffff'); } }); shape(g, ell(0, -31, 2.6, 2.6), INK, { w: 0, rim: 0 });
  },
};

// ---------------------------------------------------------------- hookworm
const H = { body: '#23c9bb', band: '#0f918c', cloth: '#ee2d3a', belt: '#7a4a26', gold: '#ffcf3a', cuff: '#5f6980' };
const HOOK = (p) => { p.moveTo(0, -3.1); p.lineTo(7, -3.1); p.bezierCurveTo(27, -3.6, 27, 22.6, 8, 22); p.quadraticCurveTo(1.6, 21.4, -1, 12.4); p.quadraticCurveTo(3.4, 16.4, 8, 15.4); p.bezierCurveTo(17.4, 13.6, 16, 3.2, 7, 3.1); p.lineTo(0, 3.1); p.closePath(); };
export const hookworm = {
  r: 10, segs: 7, gap: 9, taper: 0.7,
  seg(g, i, n, o) {
    if (i === n - 1) {                                                             // the tail tip is the hook
      at(g, -13, 0, Math.PI + (o.t ? 0.12 : -0.04), 1.05, (k) => { k.scale(1, -1); shape(k, HOOK, STEEL, { w: 2.8, rim: 0 }); line(k, (p) => { p.moveTo(3, -0.6); p.lineTo(7, -0.6); p.bezierCurveTo(21, -0.6, 22, 17, 9, 19); }, 1.8, '#ffffff'); });
      shape(g, rrect(-15, -8, 8, 16, 2.6), H.cuff, { w: 2.6, rim: 0 });
    }
    slice(g, 10, H.body, H.band);
    if (i === 2) { shape(g, rrect(-8.4, -11.4, 6, 22.8, 2.6), H.belt, { w: 2.2, rim: 0 }); shape(g, rrect(-9.4, -4.2, 8, 8.4, 2), H.gold, { w: 2, rim: 0 }); }
  },
  head(g, o) {
    const b = o.bite || 0, r = 10, f = o.t ? 0.22 : 0;
    mirror(g, (k) => at(k, -11, 1, -0.32 + f, 1, (c) => shape(c, loop(0, -2, -8, -3.6, -15, -1, -12, 2, -14, 5, -6, 3.4), H.cloth, { w: 2.1, rim: 0.12, rimW: 2 })));
    maw(g, r, b, H.body);
    shape(g, skull(r, b), H.body, { rim: 0.16, rimW: 3 });
    smile(g, r, b, dark(H.band, 0.25));
    shape(g, loop(0.4, 0, -0.8, 10.8, -5, 12, -11.6, 7, -13, 0, -11.6, -7, -5, -12, -0.8, -10.8), H.cloth, { w: 2.4, rim: 0.14, rimW: 2.4 });
    for (const [x, y] of [[-4, -7.4], [-4.4, 0], [-4, 7.4], [-9, -3.8], [-9, 3.8]]) shape(g, ell(x, y, 1.6, 1.6), WHITE, { w: 0, rim: 0 });
    line(g, (p) => { p.moveTo(5, 10); p.quadraticCurveTo(7, 0, 0.6, -10.4); }, 2, BLACK);
    eye(g, 5, -5.8, 5.8, { lx: 0.4, ly: 0.2 });
    shape(g, loop(9.8, 5.2, 7.2, 9.6, 2.8, 9.4, 1.4, 5.2, 4, 1.8, 8, 1.8), BLACK, { w: 1.6, rim: 0, hi: [5.2, 4.6, 2, 1, 0.3, 0.4] });
  },
  portrait(g, o) {
    shape(g, loop(-30, 56, -30, 38, -19, 24, 11, 24, 22, 38, 22, 56), WHITE, { side: 1, rim: 0.14, clip: (k) => { k.fillStyle = '#29427a'; for (const y of [35, 47]) k.fillRect(-40, y, 80, 6); } });
    shape(g, loop(-31, 6, -30, -20, -15, -36, 7, -36, 22, -20, 23, 6, 14, 23, -4, 28, -22, 23), H.body, { side: 1 });
    shape(g, (p) => { p.moveTo(-33, -12); p.quadraticCurveTo(-33, -41, -4, -41); p.quadraticCurveTo(25, -41, 25, -12); p.quadraticCurveTo(-4, -23, -33, -12); p.closePath(); }, H.cloth, { side: 1, rim: 0.18 });
    for (const [x, y] of [[-21, -24], [-10, -33], [0, -23], [11, -30], [18, -20]]) shape(g, ell(x, y, 2.6, 2.6), WHITE, { w: 0, rim: 0 });
    line(g, (p) => { p.moveTo(-30, -12); p.lineTo(22, 4); }, 3, BLACK);
    eye(g, -15.5, -4, 11, { lx: 0.3, ly: 0.05 });
    shape(g, loop(-2, -7, 8, -12, 18, -6, 17, 4, 8, 10, -1, 3), BLACK, { w: 2.4, rim: 0, hi: [5, -4, 4, 2, -0.3, 0.35] });
    shape(g, (p) => { p.moveTo(-19, 10); p.quadraticCurveTo(-4, 15, 10, 8); p.quadraticCurveTo(8, 23, -5, 23); p.quadraticCurveTo(-16, 22, -19, 10); p.closePath(); }, MAW, { rim: 0, w: 2.4 });
    shape(g, rrect(-13, 12, 6.4, 5.8, 1.4), WHITE, { w: 1.6, rim: 0 }); shape(g, rrect(-2, 11.8, 6.4, 5.8, 1.4), H.gold, { w: 1.6, rim: 0 });
    tube(g, (p) => p.arc(-31, 11, 4.4, -0.6, 4.4), H.gold, 2.6, { w: 3.6 });
    tube(g, (p) => { p.moveTo(18, 62); p.quadraticCurveTo(40, 60, 40, 40); }, H.body, 13);
    at(g, 40, 33, -Math.PI / 2 - (o.t || 0) * 0.3, 1.14, (k) => { k.scale(1, -1); shape(k, HOOK, STEEL, { w: 2.3, rim: 0 }); line(k, (p) => { p.moveTo(2, -0.6); p.lineTo(7, -0.6); p.bezierCurveTo(21, -0.6, 22, 17, 9, 19); }, 1.7, '#ffffff'); });
    shape(g, rrect(31.5, 31, 17, 9, 3), H.cuff, { side: 1, sx: 3, sy: 3, rim: 0.18 });
  },
};

// ---------------------------------------------------------------- nightcrawler
const N = { body: '#443fb6', band: '#2a2680', cloth: '#282463', skin: '#b3a8ff', star: '#e4e8ff', sash: '#ff4d6d' };
export const nightcrawler = {
  r: 10, segs: 8, gap: 9, taper: 0.52,
  seg(g, i, n, o) {
    slice(g, 10, N.body, N.band);
    for (const [x, y, s] of [[[-6, -4, 1.1]], [[-5.4, 4, 1.2]], [[-6, -1, 0.9], [-4, 6.6, 0.8]]][i % 3]) shape(g, star(x, y, 4, (o.t ? 2.2 : 3) * s, 1.1 * s), N.star, { w: 0, rim: 0 });
  },
  head(g, o) {
    const b = o.bite || 0, r = 10, f = o.t ? 0.25 : 0;
    mirror(g, (k) => at(k, -11, 0.6, -0.34 + f, 1, (c) => shape(c, loop(0, -1.6, -9, -3, -17, 0, -9, 3), N.sash, { w: 2, rim: 0 })));
    maw(g, r, b, N.cloth);
    shape(g, skull(r, b), N.cloth, { rim: 0, clip: (k) => { k.fillStyle = N.skin; k.beginPath(); k.ellipse(4.2, 0, 6, 15, 0, 0, TAU); k.fill(); } });
    tube(g, (p) => { p.moveTo(-6, -10); p.quadraticCurveTo(-9, 0, -6, 10); }, N.sash, 2.6, { w: 3.6 });
    mirror(g, (k) => eye(k, 4.8, 5.4, 5, { lx: 0.45, ly: -0.2, p: 0.5, lid: 0.12, lidRot: -Math.PI / 2 - 0.45, lidC: N.cloth }));
  },
  portrait(g, o) {
    shape(g, ell(0, -4, 43, 43), '#ffeea0', { side: 1, rim: 0.08, w: 2.6 });
    for (const [x, y, s] of [[-33, -16, 5], [34, -22, 4], [35, 8, 6]]) shape(g, ell(x, y, s, s), '#f0d777', { w: 0, rim: 0 });
    shape(g, loop(-26, 56, -26, 38, -15, 24, 15, 24, 26, 38, 26, 56), N.body, { side: 1 });
    for (const [x, y, s] of [[-13, 42, 1.1], [10, 46, 1.2], [18, 36, 0.8]]) shape(g, star(x, y, 4, 5 * s, 1.9 * s), N.star, { w: 0, rim: 0 });
    for (const k of [-1, 1]) at(g, 22, -20, k * 0.4 - 0.5, 1, (c) => shape(c, loop(0, -2.6, 12, -5, 22, 0, 12, 5, 0, 2.6), N.sash, { w: 2.3, rim: 0.1 }));
    shape(g, loop(-27, 6, -26, -20, -11, -36, 11, -36, 26, -20, 27, 6, 18, 23, 0, 28, -18, 23), N.cloth, { side: 1, hi: [-10, -28, 8, 3.6, -0.4, 0.25] });
    shape(g, (p) => { p.moveTo(-27, -24); p.quadraticCurveTo(0, -17, 27, -24); p.lineTo(28, -16); p.quadraticCurveTo(0, -9, -28, -16); p.closePath(); }, N.sash, { rim: 0 });
    shape(g, loop(-26, -4, -20, -15, 0, -12, 20, -15, 26, -4, 20, 9, 0, 8, -20, 9), N.skin, { rim: 0.12, w: 2.2 });
    for (const k of [-1, 1]) eye(g, k * 11.5, -3.4, 10.6, { lx: o.t ? -0.85 : 0.85, ly: 0.1, p: 0.5, lid: 0.12, lidRot: k * -0.22, lidC: N.cloth });      // is anybody looking?
  },
};
