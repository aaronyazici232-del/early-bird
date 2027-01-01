// DOVE. Pink-lilac, soft as a pillow, and she does not take no for an answer: you WILL be loved.
// Everything about her is a heart: her back, her tail, her quiff, her drawn bow. Healing is a hug.
// A = nurse, guardian angel, mother dinosaur (mint, white, halo gold).
// B = cheerleader, heart archer, hugging dinosaur (magenta and gold).
import { shape, ell, loop, poly, rrect, star, heart, tube, line, mirror, flip, at, eye, glow, dark, lite, alpha, INK, TAU } from './kit.js';

const C = {
  body: '#f9a9ea', rim: '#cf7fe0', wing: '#ffd3f5', tip: '#bd86f5', ring: '#8a50e0', face: '#ffe6f9', heart: '#ff3573', blush: '#ff7fb0', beak: '#ffb13d', iris: '#a45cf2',
  wool: '#ffd352', wool2: '#ff8a3a', pot: '#2fb7c9', soup: '#ffc531', carrot: '#ff6f27', mint: '#3fd3b4', steel: '#cdd9e8', gold: '#ffc93c', vest: '#e2339a', purple: '#8a3fd1',
  mouth: '#8f1d46', tongue: '#ff7d9c', leaf: '#5fc24a', stem: '#8a5a2c', straw: '#eebb5e', sea: '#3fa9ff', land: '#6bd35c', worm: '#f2839b', wormD: '#d95a7c',
};
const RAINBOW = ['#ff6f91', '#ffb04d', '#ffe863', '#7fe08a', '#67c9ff', '#b48cff'];

const UP = -Math.PI / 2, FWD = Math.PI / 2;                                         // a heart turned FWD has its lobes at the beak, turned UP its tip
const soft = (path, c, w, more) => (q) => { if (more) more(q); q.beginPath(); path(q); q.strokeStyle = c; q.lineWidth = w * 2; q.stroke(); };
const puffy = (g, path, c, rim, w, o = {}) => shape(g, path, c, { ...o, rim: 0, clip: soft(path, rim, w, o.clip) });      // tinted inner rim: pink wants lilac, not grey
const hrt = (g, x, y, s, rot = 0, c = C.heart, o = {}) => at(g, x, y, rot, 1, (k) => shape(k, heart(0, -s * 0.16, s), c, { w: 2.2, rim: 0.16, rimW: s * 0.2, hi: [-s * 0.42, -s * 0.44, s * 0.24, s * 0.16, -0.6, 0.85], ...o }));
const grad = (g, x0, y0, x1, y1, ...cs) => { const s = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => s.addColorStop(i / (cs.length - 1), c)); return s; };
const blob = (q, c, ...ps) => { q.fillStyle = c; for (const p of ps) { q.beginPath(); p(q); q.fill(); } };                 // plain fills, for use inside a clip
const fluff = (x, y, r, n = 8, d = 1.34) => (g) => { const P = (i, k) => [x + Math.cos((i / n) * TAU) * r * k, y + Math.sin((i / n) * TAU) * r * k]; g.moveTo(...P(0, 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...P(i + 0.5, d), ...P(i + 1, 1)); g.closePath(); };
function knit(g, path, w, dash = [5, 5.4]) { tube(g, path, C.wool, w, { w: 4.8 }); g.save(); g.lineCap = 'butt'; g.setLineDash(dash); g.beginPath(); path(g); g.strokeStyle = C.wool2; g.lineWidth = w; g.stroke(); g.restore(); }
function pom(g, x, y, r, rot = 0) {                                                 // pom-pom: a fluffy ball of paper strips
  at(g, x, y, rot, 1, (k) => {
    shape(k, fluff(0, 0, r * 0.94, 11, 1.26), C.gold, { w: 2.5, rim: 0.12, rimW: r * 0.14 });
    line(k, (p) => { for (let i = 0; i < 11; i++) { const q = (i * TAU) / 11, c = Math.cos, n = Math.sin; p.moveTo(c(q) * r * 0.9, n(q) * r * 0.9); p.quadraticCurveTo(c(q + 0.16) * r * 0.7, n(q + 0.16) * r * 0.7, c(q + 0.1) * r * 0.5, n(q + 0.1) * r * 0.5); } }, r * 0.17, '#ff4fa3');
    line(k, (p) => { for (let i = 0; i < 6; i++) { const q = 0.4 + (i * TAU) / 6; p.moveTo(Math.cos(q) * r * 0.14, Math.sin(q) * r * 0.14); p.lineTo(Math.cos(q + 0.2) * r * 0.44, Math.sin(q + 0.2) * r * 0.44); } }, r * 0.16, '#fff6cf');
  });
}
const globe = (g, x, y, rx, ry) => shape(g, ell(x, y, rx, ry), C.sea, { rim: 0.14, rimW: rx * 0.24, clip: (q) => blob(q, C.land, ...[[-0.62, -0.78, 0.06, -0.86, 0.14, -0.34, -0.34, 0, -0.8, -0.26], [0.52, -0.2, 0.96, 0.08, 0.78, 0.7, 0.34, 0.62, 0.2, 0.16], [-0.72, 0.42, -0.26, 0.42, -0.26, 0.9, -0.72, 0.9]].map((v) => loop(...v.map((n, i) => (i % 2 ? y + n * ry : x + n * rx))))) });
const sprig = (g, x, y, rot, s, n = 3) => at(g, x, y, rot, s, (k) => {              // half an olive branch growing towards +x
  tube(k, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(n * 3.4, 1.6, n * 6.4, 0); }, C.stem, 2, { w: 3.4 });
  for (let i = 0; i < n; i++) for (const d of [-1, 1]) at(k, 3 + i * 6, 0.6, d * 0.95, 1, (m) => shape(m, ell(5.4, 0, 5.2, 2.7), d > 0 ? C.leaf : lite(C.leaf, 0.22), { w: 1.9, rim: 0 }));
  shape(k, ell(n * 6.4 + 4, 0, 5, 2.7), C.leaf, { w: 1.9, rim: 0 });
});

// ---------------------------------------------------------------- top-down pieces
function heartTail(g, x, y, rot, s, open = 0, c1 = C.tip, c2 = C.wing) {            // a fantail that is, from above, a heart
  at(g, x, y, Math.PI + rot, s, (k) => {
    const w = 1 + open, p = (q) => { q.moveTo(-3, -3.4); q.bezierCurveTo(4, -10 * w, 11, -17 * w, 20, -16 * w); q.bezierCurveTo(30, -14 * w, 31, -3 * w, 22, 0); q.bezierCurveTo(31, 3 * w, 30, 14 * w, 20, 16 * w); q.bezierCurveTo(11, 17 * w, 4, 10 * w, -3, 3.4); q.closePath(); };
    puffy(k, p, c1, c2, 3);
    line(k, (q) => { for (const d of [-1, 1]) { q.moveTo(5, d * 2.4); q.lineTo(21, d * 5.4 * w); q.moveTo(5, d * 4); q.lineTo(16.5, d * 10.6 * w); } }, 1.8, dark(c1, 0.36));
  });
}
function petalWing(g, x, y, rot, a) {                                               // local -x points out along the wing, -y is the trailing edge
  at(g, x, y, rot, 1 - a * 0.07, (k) => {
    const open = a > 0.1;
    for (let i = open ? 3 : 1; i >= 0; i--) at(k, -4, 0.8, open ? i * 0.25 * a - 0.08 : 0.02 - i * 0.16, 1, (q) => shape(q, ell(-16.5 + i * 0.9, 0, 12.4 - i * 0.7, 4.8), i % 2 ? lite(C.tip, 0.3) : C.tip, { rim: 0.1, rimW: 1.6, w: 2.1 }));
    const p = loop(5, 1, 1, -5.2, -9, -6.4, -18, -3.2, -17.5, 3.6, -8, 7.2, 2, 6.2);
    puffy(k, p, C.wing, '#f2a5ee', 1.8);
  });
}
function angelWing(g, x, y, rot, s) {                                               // made of light, mostly
  at(g, x, y, rot, s, (k) => {
    shape(k, (p) => { p.moveTo(6, 3); p.quadraticCurveTo(-14, 13, -36, 5); p.quadraticCurveTo(-42, 0, -33, -4); p.quadraticCurveTo(-36, -12, -25, -10.5); p.quadraticCurveTo(-25, -18, -15, -14.5); p.quadraticCurveTo(-12, -20, -4, -13); p.quadraticCurveTo(5, -12, 6, 3); p.closePath(); }, grad(k, 0, 0, -36, 0, '#ffffff', '#fff4c4', '#ffd558'), { rim: 0.06, rimW: 2, w: 2.5 });
    shape(k, (p) => { p.moveTo(5, 2.4); p.quadraticCurveTo(-9, 8.4, -24, 3); p.quadraticCurveTo(-27, -1, -19, -3); p.quadraticCurveTo(-19, -9, -10, -7); p.quadraticCurveTo(-6, -11, 0, -6); p.quadraticCurveTo(5, -4, 5, 2.4); p.closePath(); }, '#ffffff', { w: 2, ink: '#d9a636', rim: 0 });
  });
}
const halo = (g, x, rx, ry) => { const p = ell(x, 0, rx, ry); line(g, p, 7.2); line(g, p, 4, C.gold); line(g, (q) => q.ellipse(x, 0, rx, ry, 0, 2.5, 4.4), 1.5, '#fffbe0'); };
function cap(g, x, s) {                                                             // nurse cap from above. The badge is a heart, always a heart
  shape(g, loop(x + 9 * s, -10.6 * s, x + 11 * s, 0, x + 9 * s, 10.6 * s, x + 2 * s, 12.6 * s, x - 7.4 * s, 8 * s, x - 11 * s, 0, x - 7.4 * s, -8 * s, x + 2 * s, -12.6 * s), '#ffffff', { rim: 0.1, rimW: 2, clip: (q) => { q.beginPath(); q.arc(x - 8 * s, 0, 17.6 * s, -1, 1); q.strokeStyle = C.mint; q.lineWidth = 3.6 * s; q.stroke(); } });
  hrt(g, x - 1.4 * s, 0, 6 * s, FWD, C.heart, { w: 1.9 });
}
function ribbon(g, x, s, c) {                                                       // cheer bow on the back of the head
  mirror(g, (k) => shape(k, loop(x - 1 * s, 0, x - 6 * s, 7 * s, x - 5 * s, 15 * s, x + 2 * s, 16 * s, x + 5.4 * s, 9 * s, x + 3 * s, 2 * s), c, { w: 2.3, rim: 0.14, rimW: 2, hi: [x + 0.6 * s, 10 * s, 1.5 * s, 3 * s, 0, 0.6] }));
  shape(g, rrect(x - 3 * s, -3.6 * s, 6.4 * s, 7.2 * s, 2.4 * s), lite(c, 0.35), { w: 2, rim: 0 });
}
function pot(g, x, a) {                                                             // full to the brim, made with love
  mirror(g, (k) => { for (const [w, c] of [[6.4, INK], [2.8, C.pot]]) line(k, (p) => p.arc(x, 13.4, 4.4, 0, Math.PI), w, c); });
  shape(g, ell(x, 0, 13.4), C.pot, { rimW: 2.6, rim: 0.18 });
  shape(g, ell(x, 0, 10.2), C.soup, { w: 2, rim: 0.12, rimW: 2 });
  for (const [u, v] of [[5, 5.4], [-6.6, 4], [3.4, -6.6]]) shape(g, ell(x + u, v, 1.6), C.leaf, { w: 0, rim: 0 });
  hrt(g, x - 0.4, 0, 5.4, FWD, C.carrot, { w: 1.8 });
  tube(g, (p) => { p.moveTo(x - 6, -5); p.lineTo(x - 15 + a * 3, -18); }, C.steel, 2.8, { w: 3.8 });
}
function loveBow(g, a) {                                                            // drawn, bow and string make one big heart around her
  const ty = 28 + a * 2, tx = 2 + a * 6, s = (p) => { p.moveTo(tx, -ty); p.lineTo(a > 0.4 ? tx : -26, 0); p.lineTo(tx, ty); };
  line(g, s, 4.6); line(g, s, 2.2, '#fff6df');
  mirror(g, (k) => {
    shape(k, (p) => { p.moveTo(12, -1); p.lineTo(18.6, -1); p.bezierCurveTo(27, 1, 40, 8, 34, 21.6); p.bezierCurveTo(29, 32, 15, 34, tx - 3, ty + 3.4); p.quadraticCurveTo(tx - 6, ty, tx, ty - 2); p.bezierCurveTo(14, 27.4, 23, 26.6, 26.6, 18.4); p.bezierCurveTo(30, 10.6, 21, 7, 12, 4); p.closePath(); }, C.gold, { rim: 0.14, rimW: 1.6, w: 2.4 });
    line(k, (p) => { p.moveTo(23, 4.4); p.bezierCurveTo(33, 9, 34, 15, 31, 20.6); }, 1.6, '#fff3b8');
  });
}
const kind = (g, x, y, r, o = {}) => { eye(g, x, y, r, { p: 0.6, ...o }); shape(g, ell(x + r * 0.02, y + r * 0.3, r * 0.13), '#ffffff', { w: 0, rim: 0 }); };
const tlash = (g, x, y, r) => line(g, (p) => { for (const q of [1.45, 2.15]) { p.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); p.quadraticCurveTo(x + Math.cos(q) * (r + 3), y + Math.sin(q) * (r + 3), x + Math.cos(q + 0.16) * (r + 4), y + Math.sin(q + 0.16) * (r + 4)); } }, 2.2);
const bliss = (g, x, y, r, c) => { shape(g, ell(x, y, r, r * 0.96), c, { w: 2, rim: 0 }); line(g, (p) => p.arc(x + r * 0.42, y, r * 0.74, Math.PI * 0.6, Math.PI * 1.4), 2.5); };            // eyes shut with joy
const smitten = (g, x, y, r, rot, c = C.heart) => { shape(g, ell(x, y, r), '#ffffff', { w: 2, rim: 0 }); at(g, x, y, rot, 1, (k) => shape(k, heart(0, -r * 0.14, r * 0.74), c, { w: 0, rim: 0, hi: [-r * 0.3, -r * 0.36, r * 0.17, r * 0.13, 0, 0.9] })); };

export const dove = {
  parts: {
    under(g, o) {
      if (o.spec === 0 && o.tier >= 4) glow(g, -2, 0, 50, '#fff3a6', 0.95);
      heartTail(g, -12, 0, (o.t - 0.25) * 0.16, 1, o.atk * 0.16);
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk, f = 0.1 - o.t * 0.14 - a * 1.85;      // both wings swing open to the front: come here, you
      const p = loop(19, 0, 13, 13.6, -2, 18, -15, 12.6, -20.5, 0, -15, -12.6, -2, -18, 13, -13.6);
      puffy(g, p, B ? C.vest : C.body, B ? dark(C.vest, 0.3) : C.rim, 4);
      if (A && T >= 4) mirror(g, (k) => angelWing(k, 5, 12, -0.95 - o.t * 0.14 - a * 0.75, 0.95 - a * 0.06));
      else mirror(g, (k) => petalWing(k, 9, 15.4, f, a));
      if (T < 2) hrt(g, -8.4, 0, 8.8, FWD);
      if (T === 1 || T === 2) {                                                                               // T1: a scarf with two long ends. Resistance is itchy
        if (T === 1) mirror(g, (k) => { knit(k, (q) => { q.moveTo(6, 10.4); q.quadraticCurveTo(-4, 15.6, -15, 13.4 + o.t * 3); }, 6.4); shape(k, fluff(-18.4, 13.4 + o.t * 3, 4.6), '#fff8e6', { w: 2.2, rim: 0.1, rimW: 1.4 }); });
        knit(g, (q) => { q.moveTo(13, -14.5); q.quadraticCurveTo(-4, 0, 13, 14.5); }, 8);
      }
      if (T === 2) pot(g, -10, a);
      if (A && T === 3) {                                                                                     // first-aid box
        shape(g, rrect(-24, -12, 24, 24, 5), C.mint, { rim: 0.16, rimW: 2.6, hi: [-12, -9.6, 7, 1.2, 0, 0.6] });
        line(g, (q) => { q.moveTo(-3.6, -7); q.lineTo(-3.6, 7); }, 2, dark(C.mint, 0.35)); hrt(g, -13, 0, 8.2, FWD, '#ffffff', { w: 2.1, rim: 0.05, hi: null });
      }
      if (A && T >= 4) { hrt(g, -10.5, 0, 10.4, FWD, C.gold, { w: 2.6, hi: null }); hrt(g, -10.5, 0, 6.6, FWD, C.heart, { w: 1.8 }); }      // the shield she hands out
      if (B && T === 3) { hrt(g, -9.5, 0, 9, FWD, C.gold); mirror(g, (k, s) => pom(k, 12 + a * 12, 25 + a * 3, 9.6 + a * 1.4, o.t * 0.5 + s * 0.1)); }
      if (B && T >= 4) {
        loveBow(g, a);
        if (a < 0.4) { for (const [w, c] of [[4.6, INK], [2, '#fff6df']]) line(g, (q) => { q.moveTo(10, 0); q.lineTo(40, 0); }, w, c); hrt(g, 39.6, 0, 7, UP); }
        hrt(g, -5.4, 0, 9.4, FWD);
        shape(g, loop(-13, -6.6, -13, 6.6, -20, 6.2, -27, 4, -28.6, 0, -27, -4, -20, -6.2), C.purple, { rimW: 2.4, hi: [-19, -2.6, 4.6, 1.4, 0, 0.45] }); shape(g, rrect(-16.4, -7.8, 5, 15.6, 2), C.gold, { w: 2, rim: 0 });
      }
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk;
      at(g, a * 4 - (B && T >= 4 ? 2 : 0), 0, 0, 1, (k) => {
        if (T === 0) for (const [w, c] of [[6.6, INK], [3.2, C.ring]]) line(k, (p) => p.arc(18, 0, 15.2, 2.1, TAU - 2.1), w, c);                                    // the dove's collar
        mirror(k, (m) => shape(m, ell(29.6, 8.2, 4.8, 4.2, 0.5), C.blush, { w: 2.1, rim: 0 }));                                                                    // always blushing
        if (a > 0.5 && B) { shape(k, loop(29, -5.4, 36, -4.6, 40, 0, 36, 4.6, 29, 5.4), C.beak, { w: 2.2, rim: 0.1, rimW: 1.4 }); shape(k, ell(33.4, 0, 3.8, 2.8), C.mouth, { w: 0, rim: 0 }); }
        shape(k, (p) => { const e = a > 0.5 && B ? 33 : 39.6; p.moveTo(27, -5.8); p.quadraticCurveTo(e - 4, -5.4, e, 0); p.quadraticCurveTo(e - 4, 5.4, 27, 5.8); p.closePath(); }, C.beak, { w: 2.2, rim: 0 });
        puffy(k, ell(18.4, 0, 12.8, 12.2), lite(C.body, 0.16), C.rim, 2.6);
        if (A) { cap(k, 8.6, 0.96); if (T >= 4) halo(k, 8.4, 12.8, 14); }
        else if (B && T === 3) ribbon(k, 9, 1, C.heart);
        else if (B) tube(k, (p) => { p.moveTo(12.4, -11.4); p.quadraticCurveTo(15.6, 0, 12.4, 11.4); }, C.heart, 4.4, { w: 4 });
        else hrt(k, 10.6, 0, 5.6, FWD, lite(C.tip, 0.1), { w: 1.9 });                                                                                                // the quiff
        mirror(k, (m) => { tlash(m, 22.8, 7, 6.2); if (a > 0.5 && !(B && T === 3)) bliss(m, 22.8, 7, 6.3, lite(C.body, 0.3)); else kind(m, 22.8, 7, 6.3, { lx: 0.4, ly: -0.2 }); });
        if (a > 0.5 && B && T >= 4) kind(k, 22.8, 7, 6.3, { lx: 0.5, ly: -0.2 });                                                                                   // an archer shuts only one
      });
    },
    over() {},
  },

  // tier 5: maiasaura, "the good mother lizard". She took that personally
  dino(g, o) {
    const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M, a = o.atk, sw = (o.t - 0.5) * 7;
    const c = M ? { body: '#c79bff', rim: '#9a66ea', back: '#f3e6ff', claw: C.gold } : A ? { body: '#ff9ccb', rim: '#e266a6', back: '#fff0d2', claw: '#fff6e2' } : { body: '#e5399f', rim: '#a9207c', back: '#ff7dca', claw: C.gold };
    at(g, 0, 0, 0, M ? 1.38 : 1.01, (k) => {
      if (M) { glow(k, 0, 0, 62, '#ffe9fb', 0.95); line(k, ell(0, 0, 50), 21, '#ffffff'); RAINBOW.forEach((q, i) => line(k, ell(0, 0, 58 - i * 3.2), 3.5, q)); k.translate(-2.4, 0); }
      heartTail(k, M ? -36.5 : -38, sw, sw * 0.03, M ? 0.7 : 0.74, 0, A ? C.tip : C.gold, A ? C.wing : '#fff3b8');
      const tail = (p) => { p.moveTo(-8, -15); p.quadraticCurveTo(-30, -12 + sw * 0.3, -42, sw - 4); p.lineTo(-42, sw + 4); p.quadraticCurveTo(-30, 12 + sw * 0.3, -8, 15); p.closePath(); };
      puffy(k, tail, c.body, c.rim, 4, { clip: (q) => blob(q, c.back, poly(-8, -6, -42, sw, -8, 6)) });
      mirror(k, (m) => { const th = loop(0, 12, 3, 22, -6, 28, -18, 25, -18, 12); puffy(m, th, c.body, c.rim, 3.6); for (let i = 0; i < 3; i++) shape(m, ell(1 - i * 4.4, 26 + i * 1.4, 3.2, 2.3, 0.5), c.claw, { w: 1.8, rim: 0 }); });
      if (A) mirror(k, (m) => { const leg = loop(8, 12, 19, 17, 20, 24, 13, 25.4, 4, 18); puffy(m, leg, c.body, c.rim, 2.6); for (let i = 0; i < 3; i++) shape(m, ell(20 - i * 3.6, 21 + i * 2.2, 2.8, 2, 0.5), c.claw, { w: 1.7, rim: 0 }); });
      if (!B) mirror(k, (m) => angelWing(m, M ? 6 : 8, 13, (M ? -0.92 : -1.05) - o.t * 0.16 - a * 0.62, M ? 1.02 : 0.8));
      if (!A) mirror(k, (m) => {                                                                              // always mid-hug
        const hy = 24 - a * 11;
        tube(m, (p) => { p.moveTo(8, 13); p.quadraticCurveTo(20, 34 - a * 5, 37, hy + 1); }, c.body, 8.6, { w: 4.8 });
        for (let i = -1; i < 2; i++) at(m, 39, hy, i * 0.62 - 0.35, 1, (f) => shape(f, ell(6.4, 0, 3.6, 2.5), c.claw, { w: 1.9, rim: 0 }));
        puffy(m, ell(39, hy, 6.2), c.body, c.rim, 1.8);
      });
      const bod = loop(20, 0, 14, 14, -4, 19.5, -18, 14, -24, 0, -18, -14, -4, -19.5, 14, -14);
      puffy(k, bod, c.body, c.rim, 5, { clip: (q) => blob(q, c.back, ell(-4, 0, 22, 10)) });
      if (!B) hrt(k, -30, sw * 0.4, 5.2, FWD, A ? '#fff6e2' : C.gold, { w: 2 });
      if (B) for (const [x, s] of [[-31, 5], [-19.5, 7], [-4, 9.8]]) hrt(k, x, x < -24 ? sw * 0.4 : 0, s, FWD, C.gold, { w: 2.3 });
      else {                                                                                                   // the nest: A carries an egg in it, the mega carries everybody
        const tw = (r0, r1, d, n) => (p) => { for (let i = 0; i < n; i++) { const q = 0.4 + (i * TAU) / n; p.moveTo(-6 + Math.cos(q) * r0, Math.sin(q) * r0); p.lineTo(-6 + Math.cos(q + d) * r1, Math.sin(q + d) * r1); } };
        line(k, tw(14, 20, 0.3, 8), 5.2); line(k, tw(14, 20, 0.3, 8), 2.4, C.straw);
        shape(k, ell(-6, 0, 16.6), C.straw, { rim: 0.12, rimW: 2 }); line(k, tw(15, 11.6, 0.42, 11), 1.8, '#b5762f'); shape(k, ell(-6, 0, 11.4, 10.6), '#8f5526', { w: 0, rim: 0 });
        if (A) { shape(k, (p) => { p.moveTo(8.8, 0); p.bezierCurveTo(8.8, 6.4, 1, 10.2, -6.4, 10.2); p.bezierCurveTo(-14, 10.2, -18.6, 5.6, -18.6, 0); p.bezierCurveTo(-18.6, -5.6, -14, -10.2, -6.4, -10.2); p.bezierCurveTo(1, -10.2, 8.8, -6.4, 8.8, 0); p.closePath(); }, '#fff8e8', { rim: 0.12, rimW: 2.4, hi: [1, -4, 4, 1.8, 0.2, 0.9] }); hrt(k, -5.6, 0, 6.4, FWD, C.heart, { w: 1.7 }); }
        else { globe(k, -6, 0, 12.4, 12.4); shape(k, ell(-1, -6, 3.8, 1.9, 0.3), alpha('#ffffff', 0.8), { w: 0, rim: 0 }); }
      }
      at(k, 21 + a * (M ? 1.6 : 3.4), 0, 0, M ? 1.05 : 1, (h) => {
        const e = a > 0.5 ? 4 : 0;
        if (e) { shape(h, loop(37, 0, 34, 9, 24, 9.4, 15, 0, 24, -9.4, 34, -9), C.beak, { rim: 0.16, rimW: 2 }); shape(h, loop(34.4, 0, 32, 6.4, 24, 6.6, 20, 0, 24, -6.6, 32, -6.4), C.mouth, { w: 0, rim: 0 }); }
        shape(h, loop(36 - e, 0, 34 - e, 8, 27 - e, 10.6, 20, 8, 15, 8, 15, -8, 20, -8, 27 - e, -10.6, 34 - e, -8), C.beak, { rim: 0.12, rimW: 2.4, hi: [29 - e, 0, 3, 4, 0, 0.4] });
        mirror(h, (m) => shape(m, ell(29 - e, 3.2, 1.7, 1.2, 0.3), INK, { w: 0, rim: 0 }));
        if (M) mirror(h, (m) => sprig(m, 26, 9, 1.32, 1, 3));
        puffy(h, loop(21, 0, 18, 8, 11, 13, -1, 12, -9, 0, -1, -12, 11, -13, 18, -8), c.body, c.rim, 3);
        if (A) cap(h, 0.4, 0.78);
        if (B) ribbon(h, -3, 0.9, C.gold);
        if (M) { hrt(h, -0.4, 0, 6.2, FWD, C.heart, { w: 1.8 }); halo(h, -1, 12.8, 14); }
        mirror(h, (m) => { tlash(m, 12, 8.6, 6.8); if (B) smitten(m, 12, 8.6, 7, FWD); else if (a > 0.5) bliss(m, 12, 8.6, 6.9, lite(c.body, 0.35)); else kind(m, 12, 8.6, 6.9, { lx: 0.45, ly: -0.2 }); });
      });
    });
  },

  // front view. Sweet, sweeter, run
  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return dinoFace(g, o);
    if (T === 0) {                                                                                              // aww, look at YOU
      bust(g, C.body, 0); collar(g); hrt(g, 0, 45, 9.6);
      at(g, 0, 1, -0.07, 1, (k) => { quiff(k); head(k); brows(k, 0); flip(k, (m) => see(m, -12, -4, 10.4)); smile(k); });
      flip(g, (k) => arm(k, [-35, 58, -48, 38, -31, 21], 11.5, -0.72));
    }
    if (T === 1) {                                                                                              // one scarf, eleven metres, still on the needles
      bust(g);
      quiff(g); head(g); flip(g, (k) => doze(k, -12.4, -6, 10)); smile(g);
      for (const [x0, y0, x1, y1] of [[42, 30, 35, -12], [26, 26, 46, -4]]) { tube(g, (p) => { p.moveTo(x0, y0); p.lineTo(x1, y1); }, '#d99a5b', 2.8, { w: 3.6 }); shape(g, ell(x1, y1, 3.6), C.heart, { w: 2.1, rim: 0 }); }
      knit(g, (p) => { p.moveTo(-34, 40); p.quadraticCurveTo(0, 62, 34, 40); }, 16, [7, 7.4]);
      knit(g, (p) => { p.moveTo(-32, 26); p.quadraticCurveTo(0, 50, 32, 26); }, 14, [7, 7.4]);
      knit(g, (p) => { p.moveTo(-27, 13); p.quadraticCurveTo(0, 36, 27, 13); }, 13, [7, 7.4]);
    }
    if (T === 2) {                                                                                              // open wide. Say aaah. SAY IT
      bust(g, C.body, 2); knit(g, (p) => { p.moveTo(-21, 17); p.quadraticCurveTo(0, 36, 21, 17); }, 10, [6, 6.4]); quiff(g); head(g); brows(g, 1); flip(g, (k) => see(k, -12, -5, 10.8, { p: 0.54, lx: 0.1, ly: 0.2 })); aaah(g, 1);
      for (const [x, y] of [[-40, 24], [-31, 20]]) { const w = (p) => { p.moveTo(x, y); p.bezierCurveTo(x - 6, y - 6, x + 6, y - 11, x, y - 18); }; line(g, w, 3.4, alpha('#ffffff', 0.9)); }
      shape(g, loop(-36, 36, -35, 50, -27, 62, 8, 62, 16, 50, 17, 36), C.pot, { side: 1, rim: 0.2 }); hrt(g, -9.5, 52, 6.6, 0, '#ffffff', { rim: 0.06 });
      shape(g, ell(-9.5, 36, 28, 7.6), lite(C.pot, 0.35), { rim: 0 }); shape(g, ell(-9.5, 36.4, 23.4, 5.2), C.soup, { w: 2, rim: 0 }); for (const [x, y] of [[-24, 36], [-12, 38.4], [1, 35.4]]) shape(g, ell(x, y, 3.8, 2.1), C.carrot, { w: 1.6, rim: 0 });
      spoon(g); arm(g, [36, 60, 48, 52, 42, 41], 11, -1.5);
    }
    if (A && T === 3) {                                                                                         // this will not hurt a bit
      bust(g, C.body, 2);
      for (const [w, c] of [[7, INK], [3.4, C.mint]]) line(g, (p) => { p.moveTo(-17, 14); p.quadraticCurveTo(-20, 34, -9, 41); p.moveTo(17, 14); p.quadraticCurveTo(20, 34, -9, 41); }, w, c);
      shape(g, ell(-10, 44, 6.6), C.steel, { rim: 0.16, rimW: 2 }); shape(g, ell(-10, 44, 3), '#ffffff', { w: 0, rim: 0 });
      head(g); eye(g, -12, -5, 10.4, { p: 0.54, iris: C.iris, lx: 0.5, ly: 0.1, lid: 0.3, lidRot: -0.08, lidC: lite(C.body, 0.1) }); eye(g, 12, -5, 10.4, { p: 0.54, iris: C.iris, lx: 0.5, ly: 0.1, lid: 0.16, lidRot: 0.06, lidC: lite(C.body, 0.1) }); flip(g, (k) => plash(k, -12, -5, 10.4));
      smile(g); capFront(g, 0, 0, 1);
      syringe(g, 36, 20, 0.1, 0.92); arm(g, [36, 60, 50, 50, 39, 35], 10.5, -2.6);
    }
    if (A && T >= 4) {                                                                                          // praying, or checking that you are
      glow(g, 0, -8, 66, '#fff2a0', 1);
      flip(g, (k) => { shape(k, (p) => { p.moveTo(-8, 40); p.bezierCurveTo(-20, 10, -28, -24, -43, -37); p.quadraticCurveTo(-54, -42, -52, -24); p.quadraticCurveTo(-60, -14, -51, -4); p.quadraticCurveTo(-58, 8, -47, 15); p.quadraticCurveTo(-52, 27, -40, 31); p.quadraticCurveTo(-42, 44, -28, 44); p.closePath(); }, grad(k, -10, 20, -52, -30, '#ffffff', '#fff6cf', '#ffd862'), { rim: 0.06, rimW: 2 }); line(k, (p) => { p.moveTo(-49, -22); p.quadraticCurveTo(-41, -18, -35, -10); p.moveTo(-48, -3); p.quadraticCurveTo(-40, 0, -33, 6); p.moveTo(-45, 15); p.quadraticCurveTo(-38, 17, -31, 20); }, 2.2, '#d9a636'); });
      bust(g, C.body, 0); shape(g, loop(-26, 56, -22, 32, 0, 24, 22, 32, 26, 56), '#ffffff', { side: 1, rim: 0.1 });
      at(g, 0, 5, 0, 1, (k) => { head(k); doze(k, -12, -5, 10); brows(k, 3); see(k, 12, -4, 10, { lx: 0.95, ly: -0.1 }, 1); smile(k); capFront(k, 0, 3, 0.8); });
      haloFront(g, 0, -40.6, 18.6, 4.8);
      flip(g, (k) => arm(k, [-34, 60, -24, 56, -5, 46], 10.5, -1.5));
    }
    if (B && T === 3) {                                                                                         // gimme an H! gimme a U! gimme a G!
      bust(g, C.vest, 0); hrt(g, 0, 45, 10.4, 0, C.gold);
      head(g); brows(g, 1); flip(g, (k) => see(k, -12, -5, 10.8, { p: 0.54, lx: 0.1, ly: -0.1 })); aaah(g, 1.16); bowFront(g, 0, -33, 1, C.heart);
      flip(g, (k) => { arm(k, [-30, 60, -42, 56, -38, 40], 10.5, -1.6); pom(k, -37, 25, 15.4, 0.1); });
    }
    if (B && T >= 4) {                                                                                          // you cannot outrun a hug
      bust(g, C.vest, 0);
      shape(g, loop(25, -15, 38, -25, 45, -18, 36, -11, 44, -2, 35, 1, 25, -8), C.heart, { w: 2.4, rim: 0.12, rimW: 2 }); quiff(g);
      head(g, 0); flip(g, (k) => line(k, (p) => { p.moveTo(-25, 5.4); p.lineTo(-15.5, 8.4); p.moveTo(-23.6, 10.8); p.lineTo(-15, 13.4); }, 3.4, C.heart));
      line(g, (p) => { p.moveTo(-20.4, -8); p.quadraticCurveTo(-11, -3.6, -4, -1.6); p.quadraticCurveTo(-12, -0.6, -19.4, 3.4); }, 3.2); smitten(g, 12, -3.6, 11, 0); see(g, 12, -3.6, 11, {}, 2);
      shape(g, (p) => { p.moveTo(-28.4, -10); p.quadraticCurveTo(0, -21, 28.4, -10); p.lineTo(27, -18.6); p.quadraticCurveTo(0, -29, -27, -18.6); p.closePath(); }, C.heart, { side: 1, sx: 3, sy: 3, rim: 0.16, w: 2.6 }); hrt(g, 0, -19.6, 4.6, 0, '#ffffff', { w: 0, rim: 0, hi: null });
      smile(g, 1);
      for (const [w, c] of [[5, INK], [2.4, '#fff6df']]) line(g, (p) => { p.moveTo(-45, 35); p.lineTo(0, 62); p.lineTo(45, 35); }, w, c);
      flip(g, (k) => { shape(k, (p) => { p.moveTo(2, 31); p.bezierCurveTo(-8, 15, -31, 10, -42, 28); p.quadraticCurveTo(-46, 33, -48.6, 23); p.quadraticCurveTo(-54, 40, -42, 38.6); p.bezierCurveTo(-33, 37, -30, 22, -18, 25.6); p.quadraticCurveTo(-8, 29, 2, 42); p.closePath(); }, C.gold, { side: 1, sx: 2, sy: 3, rim: 0.2, hi: [-24, 19, 7, 1.6, 0, 0.75] }); for (const [x, y] of [[-20.6, 27], [-15, 29.6]]) shape(k, ell(x, y, 3, 5.6, 0.35), C.tip, { w: 2.1, rim: 0 }); });
      hrt(g, 0, 37, 14, 0, C.heart, { w: 2.8 });
    }
  },
};

// ---------------------------------------------------------------- portrait pieces
const HEAD = loop(-30, -3, -25.5, -22, 0, -32, 25.5, -22, 30, -3, 22, 15.5, 0, 22.5, -22, 15.5);
const MASK = (q) => { q.moveTo(0, 21); q.bezierCurveTo(-10, 17, -28, 10, -27, -5); q.bezierCurveTo(-25.6, -23, -7, -25, 0, -13); q.bezierCurveTo(7, -25, 25.6, -23, 27, -5); q.bezierCurveTo(28, 10, 10, 17, 0, 21); q.closePath(); };
function bust(g, c = C.body, arms = 1) {
  shape(g, loop(-33, 54, -31, 27, -14, 13, 14, 13, 31, 27, 33, 54, 0, 60), c, { side: 1, rim: 0.18 });
  if (arms) flip(g, (k, s) => (arms === 2 && s < 0 ? 0 : shape(k, loop(-23, 23, -37, 31, -39, 51, -27, 57, -20, 39), C.wing, { side: 1, rim: 0.14, clip: (q) => blob(q, C.tip, ell(-30, 58, 12, 9)) })));
}
const collar = (g) => { for (const [w, c] of [[9, INK], [4.6, C.ring]]) line(g, (p) => { p.moveTo(-18, 18); p.quadraticCurveTo(0, 33, 18, 18); }, w, c); };
const haloFront = (g, x, y, rx, ry) => { const h = ell(x, y, rx, ry); line(g, h, 8); line(g, h, 4.4, C.gold); line(g, (q) => q.ellipse(x, y, rx, ry, 0, 2.6, 4.4), 1.6, '#fffbe0'); };
function quiff(g) { hrt(g, 0, -34, 8.6, 0, C.tip, { w: 2.5 }); }
function head(g, blush = 1) {
  shape(g, HEAD, C.body, { side: 1, rim: 0.18, hi: [-13, -25, 7, 3, -0.5, 0.5], clip: (q) => blob(q, C.face, MASK) });
  if (blush) flip(g, (k) => shape(k, ell(-20, 8.6, 5.2, 3.2), C.blush, { w: 0, rim: 0 }));
}
const plash = (k, x, y, r) => line(k, (p) => { for (const q of [3.3, 3.72, 4.14]) { const c = Math.cos(q), s = Math.sin(q); p.moveTo(x + c * r, y + s * r); p.quadraticCurveTo(x + c * (r + 3), y + s * (r + 3) + 0.6, x + c * (r + 5), y + s * (r + 5) - 1.4); } }, 2.4);
function see(k, x, y, r, o = {}, right) { if (right) { k.save(); k.scale(-1, 1); plash(k, -x, y, r); k.restore(); } else plash(k, x, y, r); if (right !== 2) kind(k, x, y, r, { lx: 0.25, ly: 0.1, p: 0.58, iris: C.iris, ...o }); }
function doze(k, x, y, r) { line(k, (p) => p.arc(x, y - r * 0.3, r * 0.86, Math.PI * 0.1, Math.PI * 0.9), 3.2); line(k, (p) => { for (const q of [1.75, 2.25, 2.72]) { p.moveTo(x + Math.cos(q) * r * 0.86, y - r * 0.3 + Math.sin(q) * r * 0.86); p.lineTo(x + Math.cos(q) * r * 1.34, y - r * 0.3 + Math.sin(q) * r * 1.34); } }, 2.3); }
function brows(g, k) {                                                              // 0 tender, 1 thrilled, 2 one up, 3 only the peeking eye
  const b = (x0, y0, x1, y1, x2, y2) => line(g, (p) => { p.moveTo(x0, y0); p.quadraticCurveTo(x1, y1, x2, y2); }, 2.8, '#9a4fc4');
  if (k === 0) { b(-19, -17.4, -12, -21.4, -6, -20.4); b(19, -17.4, 12, -21.4, 6, -20.4); }
  if (k === 1) { b(-20, -19.4, -12, -25, -5, -21.6); b(20, -19.4, 12, -25, 5, -21.6); }
  if (k === 2) { b(-21, -16.6, -12, -19.4, -5, -16); b(21, -20, 13, -26.6, 5, -21); }
  if (k === 3) b(20, -18, 12, -23, 5, -18.6);
}
function smile(g, smirk) {
  line(g, (p) => { p.moveTo(smirk ? -9 : -10.6, smirk ? 10.4 : 6.8); p.quadraticCurveTo(-6, smirk ? 13.6 : 12.4, 0, smirk ? 13.4 : 12.4); p.quadraticCurveTo(7, smirk ? 13.4 : 12.4, smirk ? 15 : 10.6, smirk ? 8.4 : 6.8); }, 2.3);
  shape(g, (p) => { p.moveTo(-7.4, 5.6); p.quadraticCurveTo(0, -2, 7.4, 5.6); p.quadraticCurveTo(4.6, 11.4, 0, 15); p.quadraticCurveTo(-4.6, 11.4, -7.4, 5.6); p.closePath(); }, C.beak, { side: 1, sx: 2.4, sy: 2.6, rim: 0.16, hi: [-2, 4.6, 2.3, 1.3, -0.2, 0.75] });
}
function aaah(g, s) {
  at(g, 0, 8, 0, s, (k) => {
    shape(k, loop(-8, -2, -7, 8, 0, 12.6, 7, 8, 8, -2), C.beak, { side: 1, sx: 2, sy: 3, rim: 0.2 });
    shape(k, loop(-6, -2, -5, 6, 0, 9, 5, 6, 6, -2), C.mouth, { w: 0, rim: 0, clip: (q) => blob(q, C.tongue, ell(0, 8, 4.6, 4)) });
    shape(k, (p) => { p.moveTo(-9.4, -0.6); p.quadraticCurveTo(-5, -10, 0, -10.4); p.quadraticCurveTo(5, -10, 9.4, -0.6); p.quadraticCurveTo(4, -2.4, 0, 2.4); p.quadraticCurveTo(-4, -2.4, -9.4, -0.6); p.closePath(); }, C.beak, { rim: 0, hi: [-2.6, -6, 2.6, 1.4, -0.4, 0.75] });
  });
}
function arm(g, P, w, fa) {                                                         // wing used as a hand: three lilac feather fingers
  for (const d of [-0.62, 0.62, 0]) at(g, P[4], P[5], fa + d, 1, (k) => shape(k, ell(w * 0.62, 0, w * 0.56, w * 0.3), C.tip, { w: 2.2, rim: 0.1, rimW: 1.4 }));
  tube(g, (p) => { p.moveTo(P[0], P[1]); p.quadraticCurveTo(P[2], P[3], P[4], P[5]); }, C.wing, w, { w: 5 });
}
function capFront(g, x, y, s) {
  at(g, x, y, 0, s, (k) => {
    const p = (q) => { q.moveTo(-22, -20); q.quadraticCurveTo(-31, -31, -26, -41); q.quadraticCurveTo(0, -52, 26, -41); q.quadraticCurveTo(31, -31, 22, -20); q.quadraticCurveTo(0, -29, -22, -20); q.closePath(); };
    shape(k, p, '#ffffff', { side: 1, rim: 0.14, clip: (q) => { q.beginPath(); q.moveTo(-25, -24.6); q.quadraticCurveTo(0, -33.6, 25, -24.6); q.strokeStyle = C.mint; q.lineWidth = 3.6; q.stroke(); } });
    hrt(k, 0, -38, 7.6, 0, C.heart, { w: 2.1 });
  });
}
function bowFront(g, x, y, s, c) {
  at(g, x, y, 0, s, (k) => {
    flip(k, (m) => { shape(m, loop(-2, 0, -9, -10, -21, -13, -25, -3, -20, 7, -9, 6), c, { side: 1, sx: 3, sy: 4, rim: 0.18, hi: [-16, -7, 4, 2, -0.5, 0.6] }); line(m, (p) => { p.moveTo(-6, -1); p.lineTo(-14, -2.4); }, 2.2); });
    shape(k, rrect(-5.4, -6.4, 10.8, 12.4, 4), lite(c, 0.35), { rim: 0 });
  });
}
function spoon(g) {
  tube(g, (p) => { p.moveTo(35, 22); p.quadraticCurveTo(42, 28, 43, 42); }, C.steel, 3.6, { w: 4 });
  shape(g, ell(28, 17, 12.4, 8.4, -0.12), C.steel, { rim: 0.12, rimW: 2 }); shape(g, ell(28, 16, 9.6, 5.8, -0.12), C.soup, { w: 1.9, rim: 0 }); hrt(g, 27.4, 15.4, 4, 0, C.carrot, { w: 1.5 });
  shape(g, (p) => { p.moveTo(22, 27); p.quadraticCurveTo(25.4, 32, 22, 33.6); p.quadraticCurveTo(18.6, 32, 22, 27); p.closePath(); }, C.soup, { w: 1.9, rim: 0 });
}
function syringe(g, x, y, rot, s) {                                                 // full of love. The needle is mostly for show
  at(g, x, y, rot, s, (k) => {
    for (const [w, c] of [[4.8, INK], [1.9, '#e6eef7']]) line(k, (p) => { p.moveTo(0, -16); p.lineTo(0, -28); }, w, c);
    shape(k, rrect(-4, -20, 8, 6, 1.6), C.steel, { w: 2, rim: 0 }); tube(k, (p) => { p.moveTo(0, 12); p.lineTo(0, 24); }, C.steel, 3, { w: 3.8 }); shape(k, rrect(-8.6, 23, 17.2, 5, 2.2), C.mint, { w: 2.1, rim: 0 });
    shape(k, rrect(-8, -15, 16, 28, 3.4), '#ecfcff', { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = '#ff5f9e'; q.fillRect(-9, -6, 18, 20); q.fillStyle = alpha('#ffffff', 0.55); q.fillRect(-5.4, -14, 2.8, 27); } });
    line(k, (p) => { for (const q of [-9, -3, 3]) { p.moveTo(7, q); p.lineTo(2.6, q); } }, 1.7); shape(k, rrect(-10, 10.4, 20, 4.4, 2), '#ffffff', { w: 2, rim: 0 });
    hrt(k, 0, -34, 5, 0, '#ff5f9e', { w: 1.9 });
  });
}

// ---------------------------------------------------------------- dinosaur portraits
function dinoFace(g, o) {
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M;
  const c = M ? { body: '#c79bff', lid: '#9a66ea', claw: C.gold, belly: '#f3e6ff' } : A ? { body: '#ff9ccb', lid: '#e266a6', claw: '#ff4f8e', ridge: '#fff6e2', belly: '#fff0d2' } : { body: '#e5399f', lid: '#a9207c', claw: C.gold, belly: '#ff7dca' };
  const paw = (k, x, y, rot) => at(k, x, y, rot, 1, (m) => { for (let i = -1; i < 2; i++) at(m, 0, 0, i * 0.5, 1, (q) => shape(q, ell(8, 0, 4.4, 2.8), c.claw, { w: 2, rim: 0 })); shape(m, ell(0, 0, 7.4, 7), c.body, { rim: 0.14, rimW: 2 }); });
  const face = (k, eyes) => {                                                                                                                // wide flat bill, soft ridges, big heart
    flip(k, (m) => { for (const [x, y, r] of [[-22, -24, -2.5], [-29, -12, -2.9], [-29, 2, -3.3]]) at(m, x, y, r, 1, (q) => shape(q, loop(-3, -6, 10.5, 0, -3, 6), c.ridge || c.claw, { w: 2.5, rim: 0.12, rimW: 1.8 })); });
    shape(k, loop(-20, 12, -17, 25, -7, 30, 7, 30, 17, 25, 20, 12, 0, 8), C.beak, { side: 1, rim: 0.22 });
    shape(k, loop(-16.6, 12, -14, 22, -5, 26, 5, 26, 14, 22, 16.6, 12, 0, 8), C.mouth, { w: 2, rim: 0, clip: (q) => blob(q, C.tongue, ell(0, 25, 9, 5.4)) });
    shape(k, loop(-29, -5, -26, -23, -12, -32, 12, -32, 26, -23, 29, -5, 24, 9, 0, 15, -24, 9), c.body, { side: 1, rim: 0.18, hi: [-14, -26, 7, 3, -0.5, 0.5] });
    eyes(k);
    shape(k, loop(-25, 9.6, -19.6, 1, -8.6, -2.6, 0, -1, 8.6, -2.6, 19.6, 1, 25, 9.6, 21, 17.4, 9, 19.6, 0, 18, -9, 19.6, -21, 17.4), C.beak, { side: 1, sx: 4, sy: 4, rim: 0.16, hi: [-11, 2.4, 5, 2, -0.3, 0.7] });
    flip(k, (m) => { shape(m, ell(-6, 5.4, 2.2, 1.5, 0.4), INK, { w: 0, rim: 0 }); shape(m, ell(-25, 1.6, 4.6, 3), B ? '#ff8fd0' : '#ff5f9e', { w: 0, rim: 0 }); });
  };
  if (M) { glow(g, 0, 0, 70, '#ffffff', 0.9); RAINBOW.forEach((q, i) => line(g, (p) => p.arc(0, 8, 56 - i * 4, Math.PI - 0.2, TAU + 0.2), 4.4, q)); }
  shape(g, loop(-36, 54, -33, 27, -14, 14, 14, 14, 33, 27, 36, 54, 0, 60), c.body, { side: 1, rim: 0.18 });
  shape(g, loop(-18, 58, -19, 36, 0, 26, 19, 36, 18, 58), c.belly, { rim: 0.08 });
  if (A) {                                                                                                    // nobody hurts her babies. The baby agrees
    const glare = (q, x, y, r, w) => eye(q, x, y, r, { p: 0.5, iris: w ? null : C.iris, lx: 0.45, ly: 0.25, lid: 0.28, lidRot: 0.38, lidC: c.lid, w: w || 2 });
    at(g, -9, -4, -0.05, 0.9, (k) => { face(k, (m) => flip(m, (q) => { plash(q, -13.4, -11, 10.4); glare(q, -13.4, -11, 10.4); })); capFront(k, 0, -4, 0.92); });
    at(g, 26, 25, 0.06, 1, (k) => {
      shape(k, loop(-16, -2, -12.4, -14, 0, -18, 12.4, -14, 16, -2, 11, 9, 0, 12, -11, 9), '#ffb4da', { side: 1, sx: 3, sy: 3, rim: 0.16 });
      flip(k, (m) => glare(m, -7, -4.6, 6.2, 1.9));
      shape(k, loop(-11, 5, -5, 0.6, 0, 1.4, 5, 0.6, 11, 5, 8, 9.6, 0, 10, -8, 9.6), C.beak, { side: 1, sx: 2, sy: 2, rim: 0.16, w: 2.3 });
      shape(k, (p) => { p.moveTo(-14.4, -10); p.quadraticCurveTo(-12, -25, 0, -25.6); p.quadraticCurveTo(12, -25, 14.4, -10); p.lineTo(8.4, -15); p.lineTo(2.8, -10); p.lineTo(-2.8, -15.4); p.lineTo(-8.4, -10.4); p.closePath(); }, '#fff8e8', { side: 1, sx: 2, sy: 2, rim: 0.14, w: 2.5 });
      shape(k, (p) => { p.moveTo(-18, 9.4); p.lineTo(-12, 6); p.lineTo(-6, 12.6); p.lineTo(0, 8.4); p.lineTo(6, 12.6); p.lineTo(12, 6); p.lineTo(18, 9.4); p.quadraticCurveTo(20, 34, 0, 36); p.quadraticCurveTo(-20, 34, -18, 9.4); p.closePath(); }, '#fff8e8', { side: 1, sx: 3, sy: 3, rim: 0.14 }); hrt(k, 0, 20, 5);
    });
    tube(g, (p) => { p.moveTo(-36, 58); p.quadraticCurveTo(-16, 60, 6, 47); }, c.body, 12, { w: 5 }); paw(g, 9, 45, -0.35);
  }
  if (B) {                                                                                                    // free hugs. Refunds are also hugs
    shape(g, loop(15, 62, 14, 34, 20, 20, 37, 20, 43, 34, 42, 62), C.worm, { side: 1, rim: 0.2 });
    at(g, -9, -1, -0.1, 0.9, (k) => { face(k, (m) => flip(m, (q) => { plash(q, -13.4, -11, 11); smitten(q, -13.4, -11, 11.4, 0); })); bowFront(k, 0, -35, 0.92, C.gold); });
    shape(g, loop(12.6, 8, 16, -7, 28, -13, 40, -7, 44, 8, 38, 19, 28, 22, 17.6, 18.6), C.worm, { side: 1, rim: 0.2, hi: [22, -8, 4, 2, -0.4, 0.5] });
    eye(g, 21, 0, 7.4, { p: 0.28, lx: -0.1, ly: -0.5 }); eye(g, 35.4, -1, 8.2, { p: 0.28, lx: 0.3, ly: -0.6 });
    line(g, (p) => { p.moveTo(21, 13.6); p.quadraticCurveTo(24, 9.6, 27.4, 13); p.quadraticCurveTo(31, 16.4, 35, 11.6); }, 2.6);
    tube(g, (p) => { p.moveTo(-38, 50); p.quadraticCurveTo(0, 54, 34, 38); }, c.body, 13, { w: 5 }); paw(g, 37, 35, -0.7);
  }
  if (M) {                                                                                                    // peace through overwhelming cuddles
    at(g, 0, -7, 0, 0.9, (k) => face(k, (m) => flip(m, (q) => doze(q, -13.4, -10, 10.4))));
    sprig(g, 15, 9, -0.62, 1.16, 4); haloFront(g, 0, -41, 17, 4.4);
    globe(g, 0, 37, 25, 17.6);
    at(g, 15.4, 26.4, 0.62, 1, (k) => { shape(k, rrect(-6.4, -2.9, 12.8, 5.8, 2.6), '#ffdcae', { w: 1.9, rim: 0 }); shape(k, rrect(-2.2, -2.9, 4.4, 5.8, 0.4), '#f2b277', { w: 0, rim: 0 }); });
    flip(g, (k) => eye(k, -7.6, 32, 6.4, { p: 0.28, lx: -0.3, ly: -0.5 })); line(g, (p) => { p.moveTo(-5, 43.6); p.quadraticCurveTo(-2, 40.6, 0.6, 43.4); p.quadraticCurveTo(3, 46, 6, 42.6); }, 2.3);
    flip(g, (k) => { tube(k, (p) => { p.moveTo(-38, 60); p.quadraticCurveTo(-36, 46, -24, 45); }, c.body, 12, { w: 5 }); paw(k, -20, 45, 0.1); });
  }
}
