// OWL. A barrel of brown and cream fluff with headlight eyes. Has not blinked since Tuesday.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, fan, beak, glow, dark, lite, alpha, star, rrect, INK, TAU } from './kit.js';

const C = { body: '#96694a', wing: '#704a36', tip: '#553628', tail: '#5d3d30', head: '#a87a55', face: '#fdebca', cream: '#f4d9a8', beak: '#ff8b2b', foot: '#ffb63d', claw: '#eef3f8', eye: '#ffdc2f', iris: '#ffb01a', khaki: '#e2c78d', band: '#8a4f2b', wood: '#b06a33', steel: '#56617a', board: '#2f7d5b', cap: '#2f3560', gold: '#ffc93c', red: '#ec3f4b' };

const UP = -Math.PI / 2;                       // in a top-down head "up" is the back of the skull, so lids and pupils are turned
const teye = (g, x, y, r, o = {}) => at(g, x, y, UP, 1, (k) => eye(k, 0, 0, r, { white: C.eye, iris: C.iris, p: 0.5, lx: 0.1, ly: 0.55, lidC: C.head, ...o }));

const many = (n, fn) => (g) => { for (let i = 0; i < n; i++) fn(i)(g); };        // n shapes in one path: one fill, one outline
const spike = (x, w, l, b = 1.6) => (g) => { g.moveTo(x, -w); g.quadraticCurveTo(x + l * 0.75, -w * 1.25, x + l, b); g.quadraticCurveTo(x + l * 0.45, w * 0.5, x, w); g.closePath(); };
function foot(g, x, y, rot, s, big) {          // bird-of-prey foot; big = the sharp talons of tier 2
  at(g, x, y, rot, s, (k) => {
    for (const a of [-0.62, 0.62, 0]) at(k, 0, 0, a, 1, (t) => {
      const l = a ? 7 : 9;
      if (big) shape(t, spike(l - 1, 2.7, 11), C.claw, { w: 2, rim: 0 });
      tube(t, (p) => { p.moveTo(0, 0); p.lineTo(l, 0); }, C.foot, 3.4, { w: 4 });
    });
  });
}
function owlWing(g, x, y, rot, s = 1, w = C.wing, t = C.tip, b = C.cream) {   // like the kit wing, but barred with cream
  at(g, x, y, rot, s, (c) => {
    for (const [d, e, r] of [[-20.5, 5.8, -0.18], [-17.6, 3, -0.1], [-14.6, 0.6, 0]]) shape(c, ell(d, e, 10.2, 5.8, r), t, { rim: 0.14, rimW: 2.5, w: 2.1, clip: (q) => { q.fillStyle = b; q.fillRect(d - 7.4, -20, 3.2, 40); } });
    shape(c, loop(4, -4.3, -10, -9, -22, -2, -14, 6.2, 0, 7.2), w, { rim: 0.16, rimW: 3.2 });
    line(c, (p) => { for (const q of [-4, -10, -16]) { p.moveTo(q + 1, -5); p.quadraticCurveTo(q - 3, 0, q + 0.5, 4.4); } }, 2.6, b);
  });
}
function tufts(g, x, s = 1, c = C.wing, c2 = C.cream) {      // the "horns": the owl's silhouette
  mirror(g, (k) => at(k, x, 11, 0, s, (m) => {
    shape(m, (p) => { p.moveTo(7, 0); p.quadraticCurveTo(5, 11, -6, 18); p.quadraticCurveTo(-8, 8, -8, 0); p.closePath(); }, c, { rim: 0.14, rimW: 2, w: 2.3 });
    shape(m, (p) => { p.moveTo(2.4, 1); p.quadraticCurveTo(1, 8, -4, 12.5); p.quadraticCurveTo(-5, 6, -4.4, 1); p.closePath(); }, c2, { rim: 0, w: 0 });
  }));
}
const lens = (g, x, y, r, c = '#5cf06a', f = '#2f4a3b') => { shape(g, ell(x, y, r + 2.2), f, { w: 2, rim: 0 }); shape(g, ell(x, y, r), c, { w: 1.4, rim: 0.12, rimW: 1.6, hi: [x - r * 0.1, y - r * 0.4, r * 0.4, r * 0.26, 0.4, 0.85] }); };
function capTop(g, x, s, c = C.cap, t = C.gold) {            // mortarboard from above: a diamond with a tassel
  shape(g, ell(x - 1 * s, 0, 11 * s, 12.5 * s), dark(c, 0.4), { rim: 0 });
  shape(g, poly(x - 14 * s, 0, x, -15 * s, x + 14 * s, 0, x, 15 * s), c, { rim: 0 });
  line(g, poly(x - 10.4 * s, 0, x, -11.2 * s, x + 10.4 * s, 0, x, 11.2 * s), 1.5, lite(c, 0.4));
  tube(g, (p) => { p.moveTo(x, 0); p.quadraticCurveTo(x - 9 * s, 5 * s, x - 9 * s, 14 * s); }, t, 2.4 * s, { w: 3 });
  shape(g, loop(x - 11.8 * s, 13 * s, x - 6 * s, 13 * s, x - 4.6 * s, 21.5 * s, x - 9 * s, 22.6 * s, x - 13.4 * s, 21.5 * s), t, { w: 2, rim: 0.12, rimW: 1.5 });
  shape(g, ell(x, 0, 2.9 * s), t, { w: 1.8, rim: 0 });
}
function chalk(g, w = 1.7) {                                  // the whole lecture: this is a worm, this is a crosshair
  line(g, (p) => { p.moveTo(-9, 6); p.bezierCurveTo(-7, -3, -4, 9, -1.5, 3); p.bezierCurveTo(0, -1, 1, -3, 3, -3); }, w * 1.9, '#ff9fb0');
  line(g, (p) => { p.moveTo(8.4, -3); p.arc(3, -3, 5.4, 0, TAU); p.moveTo(3, -10.4); p.lineTo(3, -7); p.moveTo(3, 1); p.lineTo(3, 4.4); p.moveTo(-4.4, -3); p.lineTo(-1, -3); p.moveTo(7, -3); p.lineTo(10.4, -3); }, w, '#fffdf0');
}
const dart = (g, x, y, s, rot = 0) => at(g, x, y, rot, s, (k) => { line(k, (p) => { p.moveTo(0, 0); p.lineTo(9, 0); }, 4); line(k, (p) => { p.moveTo(0, 0); p.lineTo(8.6, 0); }, 1.8, '#e8eef5'); shape(k, loop(4, 0, -1, 4.6, -7, 5.4, -4.5, 0, -7, -5.4, -1, -4.6), C.red, { w: 2, rim: 0.1, rimW: 1.5 }); });
function rifle(g, x, y, s = 1, st = C.steel) {               // long feather-dart rifle, muzzle towards +x
  at(g, x, y, 0, s, (k) => {
    dart(k, 36, 0, 1);
    shape(k, rrect(-3, -3.1, 36, 6.2, 1.8), st, { w: 2.3, rim: 0.12, rimW: 1.5, hi: [16, -1.2, 16, 0.9, 0, 0.55] });
    shape(k, rrect(27, -4.1, 5, 8.2, 1.5), dark(st, 0.3), { w: 2, rim: 0 });
    shape(k, loop(5, -3.8, 6, 3.6, -8, 4.8, -20, 7.6, -23, 0, -20, -5.6, -8, -3.8), C.wood, { w: 2.4, rim: 0.16, rimW: 2, hi: [-8, -1.5, 8, 1.2, -0.05, 0.45] });
    shape(k, rrect(0, -8.6, 17, 6, 2.4), '#2d3344', { w: 2, rim: 0 }); shape(k, ell(17.6, -5.6, 2, 3.5), '#7fe3ff', { w: 1.7, rim: 0 });
  });
}
function lamp(g, a) {                                         // reading lamp clamped to the back, leaning over the shoulder
  tube(g, (p) => { p.moveTo(-14, -9); p.lineTo(-9, -27); p.lineTo(5, -28); }, '#d5dde7', 3.2, { w: 3.6 });
  shape(g, ell(-9, -27, 2.8), C.gold, { w: 1.8, rim: 0 });
  shape(g, ell(17.5, -27.5, 4.6, 7), '#fffbd8', { w: 2, rim: 0 });
  shape(g, loop(2, -31, 10, -35.5, 18, -37.5, 17, -27.5, 18, -17.5, 10, -19.5, 2, -24, 0, -27.5), '#ec3f4b', { w: 2.4, rim: 0.18, rimW: 2.4, hi: [9, -32, 4, 1.8, -0.2, 0.6] });
}

export const owl = {
  parts: {
    under(g, o) {
      if (o.spec === 1) {                                                                                      // the reading lamp lights up whatever is for dinner
        const k = g.createLinearGradient(16, 0, 46, 0); k.addColorStop(0, alpha('#fff2a0', 0.95)); k.addColorStop(1, alpha('#fff2a0', 0));
        g.fillStyle = k; g.beginPath(); g.moveTo(17, -34); g.lineTo(46, -46); g.lineTo(46, -2); g.lineTo(17, -21); g.closePath(); g.fill();
      }
      const big = o.tier === 2;
      mirror(g, (k) => foot(k, (big ? 14 : 10) + o.atk * 5, big ? 19 : 17, 0.25 - o.atk * 0.3, big ? 1.05 : 0.8, big));
      fan(g, -13, 5, 17, 12, 1.35, C.tail, C.wing);
      line(g, (p) => p.arc(-13, 0, 12.2, Math.PI - 0.62, Math.PI + 0.62), 2.6, C.cream);
    },
    body(g, o) {
      const f = 0.1 - o.t * 0.12 - o.atk * 0.62, wy = 15.5 + o.atk * 2;                                          // wings snap open when she strikes
      shape(g, loop(17, 0, 11, 13.5, -3, 17, -15, 13, -20.5, 0, -15, -13, -3, -17, 11, -13.5), C.body, { rimW: 5 });
      for (const x of [-15, -9, -3]) line(g, (p) => { p.moveTo(x + 3, -5.5); p.lineTo(x - 1.5, 0); p.lineTo(x + 3, 5.5); }, 2.6, C.cream);
      mirror(g, (k) => owlWing(k, 8, wy, f));
      if (o.tier >= 4 && o.spec === 0) rifle(g, -1 - o.atk * 7, 23);
      if (o.tier >= 4 && o.spec === 1) at(g, -13, 0, 0, 1, (k) => { shape(k, rrect(-13, -16, 25, 32, 3), C.wood, { rim: 0.16, rimW: 2 }); shape(k, rrect(-9.6, -12.6, 18.2, 25.2, 1.5), C.board, { w: 1.8, rim: 0.16, rimW: 2 }); at(k, 1, 0, UP, 1.05, (c) => chalk(c, 1.9)); });
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, S = o.spec === 1;
      at(g, o.atk * 4, 0, 0, 1, (k) => {
        if (!A) tufts(k, 12);
        shape(k, loop(32, 0, 28, 12, 18, 16.5, 7, 13.5, 3, 0, 7, -13.5, 18, -16.5, 28, -12), C.head, { rimW: 4, hi: [9, 0, 3, 7, 0, 0.25] });
        if (A) { shape(k, ell(10, 0, 13, 18), C.khaki, { rim: 0.16, rimW: 3 }); tufts(k, 10, 0.95); shape(k, ell(9, 0, 9.6, 11.5), C.band, { rim: 0 }); shape(k, ell(8.4, 0, 7.6, 9.4), lite(C.khaki, 0.2), { w: 0, rim: 0.12, rimW: 2, hi: [9, -3, 3, 3, 0, 0.5] }); }
        if (T === 1 || T === 2) { tube(k, (p) => { p.moveTo(12, -15.5); p.quadraticCurveTo(6, 0, 12, 15.5); }, '#2f4a3b', 4, { w: 3.6 }); mirror(k, (m) => { glow(m, 9.6, 6.6, 11, '#8dff7a', 0.6); lens(m, 9.6, 6.6, 5.2); }); }
        if (T >= 4 && S) capTop(k, 8, 1.08);
        mirror(k, (m) => shape(m, ell(24.5, 8, 10.2, 10), C.face, { rim: 0.1, rimW: 2, w: 2.2 }));
        teye(k, 25.4, -8.1, 7.5, A && T >= 4 && o.atk > 0.5 ? { lid: 0.62 } : {});
        if (!A) teye(k, 25.4, 8.1, 7.5);
        if (S) { mirror(k, (m) => { line(m, (p) => p.arc(25.4, 8.6, 8.8, 0, TAU), 5); }); mirror(k, (m) => { line(m, (p) => p.arc(25.4, 8.6, 8.8, 0, TAU), 2.6, C.red); }); }
        beak(k, 28.6, 12.5, 5.2, C.beak, o.atk);
        if (A) { shape(k, ell(26, 10.4, 11, 10.8), '#39415a', { w: 2.4, rim: 0 }); teye(k, 26, 10.4, 8.4, { p: 0.56, iris: '#ff9d14' }); line(k, (p) => p.arc(26, 10.4, 6.4, 3.3, 4.3), 2, '#ffffff'); }
      });
    },
    over(g, o) { if (o.spec === 1) lamp(g, o.atk); },
  },
  dino(g, o) {                                                                                                  // tier 5: velociraptor, twice the claws, same stare
    const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M;
    const c = M ? { body: '#4b3aa8', wing: '#ffc93c', tip: '#ff9a1f', bar: '#fff3b8', stripe: '#ffd23f', face: '#fff3cf', brow: '#3a2b86', claw: '#ffe15a' }
      : A ? { body: '#c8823f', wing: C.wing, tip: C.tip, bar: C.cream, stripe: '#43241a', face: C.face, brow: C.wing, claw: C.claw }
        : { body: '#3650b4', wing: '#27316f', tip: '#1f2860', bar: C.gold, stripe: C.gold, face: '#dfe8ff', brow: '#27316f', claw: C.claw };
    const sw = (o.t - 0.5) * 7, a = o.atk, tx = M ? -46 : -39;
    const bars = (x0, n, h, tip) => (q) => { q.fillStyle = c.stripe; q.beginPath(); for (let i = 0; i < n; i++) for (const d of [1, -1]) { q.moveTo(x0 - i * 8.4, d * h); q.lineTo(x0 - 5.6 - i * 8.4, d * h); q.lineTo(x0 - 5 - i * 8.4, d * tip); } q.fill(); };
    at(g, 0, 0, 0, M ? 1.38 : 1.1, (k) => {
      if (M) {
        glow(k, 0, 0, 62, '#ffd23f', 0.6);
        const b = k.createLinearGradient(24, 0, 62, 0); b.addColorStop(0, alpha('#fffbd0', 1)); b.addColorStop(1, alpha('#fff3a0', 0.1));
        k.fillStyle = b; k.beginPath(); for (const d of [1, -1]) { k.moveTo(24, d * 4); k.lineTo(62, d * 6); k.lineTo(62, d * 44); k.lineTo(24, d * 16); } k.fill();                    // search-light eyes: hoo is next?
      }
      if (B) glow(k, tx - 7, sw, 10, '#ffe45c', 0.95); else at(k, tx + 3, sw, sw * 0.02, 1, (m) => fan(m, 0, 3, 19, 13, 1.1, c.wing, c.tip));      // feathered tail tip
      shape(k, (p) => { p.moveTo(-10, -8.5); p.quadraticCurveTo(tx * 0.62, -6 + sw * 0.3, tx, -2.6 + sw); p.quadraticCurveTo(tx - 2, sw, tx, 2.6 + sw); p.quadraticCurveTo(tx * 0.62, 6 + sw * 0.3, -10, 8.5); p.closePath(); }, c.body, { rimW: 3.4, clip: bars(-17, 4, 14, 0.6) });
      if (B) at(k, tx + 1, sw, 0, 1, (m) => { shape(m, rrect(-4, -3.8, 7, 7.6, 1.6), '#b9c4d3', { w: 2.1, rim: 0 }); shape(m, loop(-3, -3.6, -8, -7, -13.6, -4.8, -15.6, 0, -13.6, 4.8, -8, 7, -3, 3.6), '#ffe45c', { w: 2.3, rim: 0.1, rimW: 2, hi: [-9.2, -2.7, 3, 1.5, 0.3, 0.95] }); });          // B is so bright that its tail lights up
      mirror(k, (m) => {                                                                                                       // running legs with the famous sickle claw
        at(m, (M ? 6 : 7) + a * 6, 25, 0.1 - a * 0.35, 1.12, (f) => { shape(f, (p) => { p.moveTo(3, -4.4); p.quadraticCurveTo(17, -9, 21, 3.6); p.quadraticCurveTo(13, -1, 3, 1.6); p.closePath(); spike(6, 2.6, 9)(p); }, c.claw, { w: 2.1, rim: 0 }); tube(f, (p) => { p.moveTo(-9, -5); p.lineTo(0, 0); p.lineTo(7, 0.6); }, C.foot, 4, { w: 4 }); });
        shape(m, loop(5, 7, 7, 15, -1, 21.5, -12, 18, -14, 7), c.body, { rimW: 4, clip: bars(5, 2, 34, 11) });
      });
      shape(k, loop(18, 0, 11, 10, -3, 13.4, -16, 10, -22, 0, -16, -10, -3, -13.4, 11, -10), c.body, { rimW: 4, clip: bars(8, 4, 18, 3) });
      if (A) rifle(k, 2 - a * 7, 20.5, 1);
      if (M) mirror(k, (m) => rifle(m, 12 - a * 8, 24, 1.02, '#e3a92c'));
      mirror(k, (m) => owlWing(m, M ? 11 : 6, 11, M ? -0.6 - a * 0.4 : -0.3 - o.t * 0.12 - a * 0.7, M ? 1.28 : 0.98, c.wing, c.tip, c.bar));
      if (B) shape(k, star(-13, 0, 5, 6.6, 3, Math.PI), C.gold, { w: 2, rim: 0.1, rimW: 1.5 });
      if (M) at(k, -11, 0, 0, 1, (m) => {                                                                                      // the hit list: two done, one to go
        shape(m, rrect(-13, -15.5, 25, 31, 3), '#ff4d5e', { rim: 0.16, rimW: 2 }); shape(m, rrect(-10, -12.5, 19, 25, 1.5), '#fff6d8', { w: 1.8, rim: 0 });
        line(m, (p) => { for (const y of [-8.2, 0, 8.2]) { p.moveTo(-6.4, y); p.quadraticCurveTo(-3.4, y - 4, -0.5, y); p.quadraticCurveTo(2.4, y + 4, 5.4, y); } }, 2.6, '#e8627f');
        line(m, (p) => { for (const y of [-8.2, 0]) { p.moveTo(-7.4, y + 2.6); p.lineTo(6.4, y - 2.6); } }, 2); line(m, ell(-0.5, 8.2, 8, 3.8), 1.7, '#2f7d5b');
      });
      at(k, M ? 16 + a * 3 : 9 + a * 4, 0, 0, 1, (h) => {
        const op = 0.12 + a * 0.88;
        if (!A) tufts(h, -4, 1.05, c.wing, c.bar);
        mirror(h, (m) => { shape(m, (p) => { p.moveTo(4, 0); p.lineTo(9, 10); p.quadraticCurveTo(26, 8 + op * 7, 38, 2 + op * 6); p.lineTo(34, 0); p.closePath(); }, '#a32036', { rim: 0, w: 2.3 }); shape(m, many(4, (i) => poly(15.4 + i * 4.8, 6.6 + op * 4 - i * 0.9, 17.6 + i * 4.8, 11.6 + op * 4.4 - i * 1.2, 20 + i * 4.8, 6 + op * 4 - i * 0.9)), '#fff9ea', { w: 1.5, rim: 0 }); });
        shape(h, loop(39, 0, 35, 4.4, 24, 6.4, 15, 9.6, 7, 14.4, -4, 13.4, -10, 0, -4, -13.4, 7, -14.4, 15, -9.6, 24, -6.4, 35, -4.4), c.body, { rimW: 3.4, clip: bars(28, 1, 12, 2.4) });
        shape(h, (p) => { p.moveTo(30, -5.8); p.quadraticCurveTo(39, -5.6, 42, 0); p.quadraticCurveTo(39, 5.6, 30, 5.8); p.quadraticCurveTo(32.6, 0, 30, -5.8); p.closePath(); }, C.beak, { w: 2.2, rim: 0.12, rimW: 2, hi: [36, -1.4, 3.4, 1.1, 0.1, 0.6] });         // the owl's beak, now a snout cap
        if (A) { shape(h, ell(-5, 0, 11.5, 16), C.khaki, { rim: 0.16, rimW: 3 }); tufts(h, -5, 0.95); shape(h, ell(-6.4, 0, 8.6, 10.2), C.band, { rim: 0 }); shape(h, ell(-7, 0, 6.8, 8.2), lite(C.khaki, 0.2), { w: 0, rim: 0.1, rimW: 2 }); }
        else capTop(h, -6, M ? 1.04 : 0.95, M ? '#e8324a' : '#4f6be6', C.gold);
        mirror(h, (m) => shape(m, ell(8, 7.8, 9.2, 9), c.face, { rim: 0.1, rimW: 2, w: 2.2 }));
        const E = M ? { white: '#fffbe0', iris: '#ffe14a', p: 0.36 } : { p: 0.46 };
        teye(h, 9, -8, 7, E); if (!A) teye(h, 9, 8, 7, E);
        if (!A) { mirror(h, (m) => line(m, (p) => p.arc(9, 8.4, 8.2, 0, TAU), 4.8)); mirror(h, (m) => line(m, (p) => p.arc(9, 8.4, 8.2, 0, TAU), 2.5, M ? '#ff4d3d' : C.gold)); }
        const brow = (m) => shape(m, (p) => { p.moveTo(18, 1.4); p.quadraticCurveTo(8, 2.6, 1, 11.5); p.quadraticCurveTo(-0.4, 5.4, 5, 1.4); p.closePath(); }, c.brow, { w: 1.9, rim: 0 });                                     // hunter's brow
        mirror(h, brow);
        if (A) { shape(h, ell(9.6, 10.2, 10.6, 10.4), '#39415a', { w: 2.4, rim: 0 }); teye(h, 9.6, 10.2, 8.1, { p: 0.5, iris: '#ff9d14' }); line(h, (p) => p.arc(9.6, 10.2, 6, 3.3, 4.3), 2, '#ffffff'); }
      });
    });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, S = o.spec === 1;
    if (T >= 5) return dinoFace(g, o);
    if (T >= 4 && A) at(g, 33, 8, UP + 0.12, 1.32, (k) => rifle(k, 0, 0));
    if (T === 3 && S) { shape(g, poly(-34, -44, -14, 52, 60, 40, -20, -52), alpha('#fff2a0', 0.55), { w: 0, rim: 0 }); }
    shape(g, loop(-34, 54, -34, 28, -18, 12, 18, 12, 34, 28, 34, 54, 0, 60), C.body, { side: 1, rim: 0.2 });
    shape(g, loop(-19, 58, -21, 33, 0, 20, 21, 33, 19, 58), C.face, { rim: 0.08 });
    line(g, (p) => { for (const [x, y] of [[-9, 31], [9, 31], [0, 37], [-10, 43], [10, 43]]) { p.moveTo(x - 4, y - 2); p.lineTo(x, y + 2); p.lineTo(x + 4, y - 2); } }, 2.8, C.head);
    flip(g, (k) => { shape(k, loop(-24, 22, -39, 30, -40, 50, -28, 56, -21, 38), C.wing, { side: 1, rim: 0.18 }); line(k, (p) => { p.moveTo(-36, 35); p.quadraticCurveTo(-31, 39, -26, 36); p.moveTo(-36, 43); p.quadraticCurveTo(-31, 47, -26, 44); }, 2.8, C.cream); });
    at(g, T ? 0 : -1, T ? 0 : 1, T ? 0 : -0.13, 1, (h) => {                                                             // T0 does the slow owl head tilt
      const horns = (k) => flip(k, (m) => { shape(m, (p) => { p.moveTo(-32, -10); p.quadraticCurveTo(-37, -30, -35, -47); p.quadraticCurveTo(-20, -42, -10, -27); p.closePath(); }, C.wing, { side: 1, rim: 0.16 }); shape(m, (p) => { p.moveTo(-28, -20); p.quadraticCurveTo(-31, -31, -30, -39); p.quadraticCurveTo(-22, -36, -17, -28); p.closePath(); }, C.cream, { w: 0, rim: 0 }); });
      if (!A) horns(h);
      shape(h, loop(-33, -4, -29, -24, -14, -31, 14, -31, 29, -24, 33, -4, 25, 15, 0, 21, -25, 15), C.head, { side: 1, rim: 0.18, hi: [-15, -24, 8, 3.6, -0.4, 0.4] });
      if (T === 1 || T === 2) { tube(h, (p) => { p.moveTo(-31, -21); p.quadraticCurveTo(0, -35, 31, -21); }, '#2f4a3b', 6, { w: 4.6 }); flip(h, (m) => { glow(m, -10, -29, 18, '#8dff7a', 0.7); lens(m, -10, -29, 7.6); }); }
      if (A) {
        shape(h, (p) => { p.moveTo(-24, -18); p.bezierCurveTo(-24, -58, 24, -58, 24, -18); p.closePath(); }, lite(C.khaki, 0.15), { side: 1, rim: 0.18, hi: [-9, -38, 6, 4, -0.5, 0.6] });
        shape(h, (p) => { p.moveTo(-24.4, -22); p.quadraticCurveTo(0, -33, 24.4, -22); p.lineTo(24.4, -30); p.quadraticCurveTo(0, -41, -24.4, -30); p.closePath(); }, C.band, { w: 2.2, rim: 0 });
        shape(h, loop(-42, -14, -26, -23, 0, -27, 26, -23, 42, -14, 26, -14, 0, -17, -26, -14), C.khaki, { side: 1, sx: 0, sy: 3, rim: 0.2 });
        at(h, 0, 2, 0, 1, horns);
      }
      if (S && T >= 4) {
        shape(h, loop(-23, -22, -22, -32, 0, -37, 22, -32, 23, -22, 0, -26), dark(C.cap, 0.3), { rim: 0 });
        shape(h, poly(-36, -36, 0, -49, 36, -36, 0, -24), C.cap, { rim: 0 }); line(h, poly(-26, -36, 0, -45.4, 26, -36, 0, -27.6), 1.6, lite(C.cap, 0.4));
        tube(h, (p) => { p.moveTo(0, -37); p.quadraticCurveTo(22, -36, 27, -30); p.lineTo(28, -20); }, C.gold, 2.6, { w: 3.4 }); shape(h, loop(24.6, -21, 31.4, -21, 33, -8, 28, -6, 23, -8), C.gold, { w: 2.2, rim: 0.14, rimW: 2 }); shape(h, ell(0, -37, 3.4, 2.4), C.gold, { w: 2, rim: 0 });
      }
      flip(h, (k) => shape(k, ell(-14, -4, 17.4, 17.4), C.face, { rim: 0.1, rimW: 3, w: 2.4 }));
      const E = { white: C.eye, iris: C.iris, lidC: C.head, w: 2.4 };
      const L = T === 0 ? { p: 0.52 } : T === 1 ? { p: 0.66 } : T === 2 ? { p: 0.5, lid: 0.34, lidRot: 0.12, lx: 0.9 } : S && T === 3 ? { p: 0.5, ly: 0.7 } : S ? { p: 0.5, lid: 0.36, lx: -0.5 } : T >= 4 ? { lid: 0.72, lidRot: 0.18, p: 0.5, ly: 0.5 } : { p: 0.42 };
      const big = S ? 14.4 : 13;
      if (A) eye(h, -14, -4, 13, { ...E, ...L }); else if (T === 2 || (S && T >= 4)) for (const x of [-14, 14]) eye(h, x, -4, big, { ...E, ...L }); else flip(h, (k) => eye(k, -14, -4, big, { lx: 0.25, ...E, ...L }));
      if (S) { flip(h, (k) => line(k, (p) => p.arc(-14.6, -4, 16, 0, TAU), 7)); flip(h, (k) => line(k, (p) => p.arc(-14.6, -4, 16, 0, TAU), 3.6, C.red)); }
      shape(h, (p) => { p.moveTo(-7.4, 4); p.quadraticCurveTo(0, -4, 7.4, 4); p.quadraticCurveTo(6, 13, 0, 20); p.quadraticCurveTo(-6, 13, -7.4, 4); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-2, 5, 2.4, 1.6, -0.3, 0.7] });
      if (A) {
        shape(h, rrect(30, -9, 9, 10, 2), '#2d3344', { w: 2.2, rim: 0 });
        shape(h, ell(16, -4, 18.6, 18.6), '#39415a', { rim: 0.12, rimW: 2 }); eye(h, 16, -4, 15, { ...E, p: 0.6, iris: '#ff9d14', lx: -0.1, ly: 0.05, w: 2.4 });
        line(h, (p) => p.arc(16, -4, 11.6, 3.4, 4.4), 3, '#ffffff');
      }
      if (A && T >= 4) { line(h, (p) => { p.moveTo(4, 12); p.quadraticCurveTo(-14, 14, -30, 24); }, 4.4); line(h, (p) => { p.moveTo(4, 12); p.quadraticCurveTo(-14, 14, -30, 24); }, 2, '#f2d36b'); shape(h, loop(-28, 23, -34, 21, -40, 27, -33, 29), '#f2d36b', { w: 2, rim: 0 }); }
    });
    if (T === 3 && S) {
      at(g, -36, -40, 0.75, 1, (k) => { shape(k, ell(11, 0, 5, 10), '#fffbd8', { w: 2, rim: 0 }); shape(k, loop(-10, -4, 2, -11, 11, -14, 9, 0, 11, 14, 2, 11, -10, 4), '#2fa36b', { side: 1, rim: 0.18, hi: [0, -6, 4, 2, -0.4, 0.6] }); });
      at(g, 0, 41, 0, 1, (k) => {                                                                                  // light reading
        shape(k, (p) => { p.moveTo(0, -13); p.quadraticCurveTo(-14, -18, -27, -13); p.lineTo(-27, 14); p.lineTo(27, 14); p.lineTo(27, -13); p.quadraticCurveTo(14, -18, 0, -13); p.closePath(); }, '#fff6dc', { rim: 0, w: 2.4 });
        shape(k, (p) => { p.moveTo(0, -9); p.quadraticCurveTo(-14, -14, -28, -9.4); p.lineTo(-28, 14); p.lineTo(28, 14); p.lineTo(28, -9.4); p.quadraticCurveTo(14, -14, 0, -9); p.closePath(); }, '#3b64c9', { side: 1, rim: 0.18 });
        line(k, (p) => { p.moveTo(0, -8); p.lineTo(0, 14); }, 2.2);
        line(k, (p) => { p.moveTo(7, 6); p.bezierCurveTo(10, -8, 14, 12, 17, 0); p.quadraticCurveTo(18, -5, 22, -5); }, 7); line(k, (p) => { p.moveTo(7, 6); p.bezierCurveTo(10, -8, 14, 12, 17, 0); p.quadraticCurveTo(18, -5, 22, -5); }, 3.8, '#ff9fb0');
      });
    }
    if (T === 2) at(g, 27, 27, -1.42, 1.5, (k) => { tube(k, (p) => { p.moveTo(-26, -1); p.lineTo(0, 0); }, C.foot, 5, { w: 4 }); foot(k, 0, 0, 0, 1, true); shape(k, star(17, -13, 4, 5.4, 1.6), '#ffffff', { w: 1.6, rim: 0 }); });          // fresh manicure
    if (T >= 4 && S) at(g, -8, 38, -0.05, 1, (k) => { shape(k, rrect(-28, -16, 54, 36, 4), C.wood, { side: 1, rim: 0.18 }); shape(k, rrect(-23.4, -11.6, 44.8, 30, 2), C.board, { w: 2, rim: 0.16, rimW: 3 }); at(k, 0, 2, 0, 1.16, (c) => chalk(c, 1.8)); });
    if (T >= 4 && S) { tube(g, (p) => { p.moveTo(30, 44); p.lineTo(43, -6); }, C.wood, 3, { w: 4 }); shape(g, ell(43.4, -8, 3, 4, 0.25), '#fffdf0', { w: 2, rim: 0 }); shape(g, loop(24, 44, 30, 34, 38, 36, 38, 46, 30, 50), C.wing, { side: 1, rim: 0.16 }); }
  },
};

function dinoFace(g, o) {                                                                                         // grinning raptor, claws up
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M;
  const c = M ? { body: '#4b3aa8', wing: '#ffc93c', bar: '#fff3b8', stripe: '#ffd23f', belly: '#ffe9a8', face: '#fff3cf', brow: '#33257a' }
    : A ? { body: '#c8823f', wing: C.wing, bar: C.cream, stripe: '#43241a', belly: '#fbe0ae', face: C.face, brow: '#5a3828' }
      : { body: '#3650b4', wing: '#27316f', bar: C.gold, stripe: C.gold, belly: '#b9cbff', face: '#dfe8ff', brow: '#222a63' };
  if (M) { glow(g, 0, -2, 56, '#ffd23f', 0.8); flip(g, (k) => at(k, -39, 4, UP - 0.12, 1.2, (m) => rifle(m, 0, 0, 1, '#e3a92c'))); }
  if (B) { glow(g, 38, -34, 22, '#ffe45c', 0.9); tube(g, (p) => { p.moveTo(22, 52); p.bezierCurveTo(52, 40, 44, 0, 39, -20); }, c.body, 6); at(g, 38, -24, UP - 0.1, 1.1, (m) => { shape(m, rrect(-3, -4, 7, 8, 1.6), '#b9c4d3', { w: 2.1, rim: 0 }); shape(m, loop(3, -3.6, 8, -7, 14, -4.8, 16, 0, 14, 4.8, 8, 7, 3, 3.6), '#ffe45c', { w: 2.4, rim: 0.1, rimW: 2, hi: [10, -2.6, 3, 1.5, 0.3, 0.95] }); }); }
  shape(g, loop(-30, 54, -29, 26, -14, 12, 14, 12, 29, 26, 30, 54, 0, 60), c.body, { side: 1, rim: 0.2, clip: (q) => { q.fillStyle = c.stripe; for (const d of [1, -1]) for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(d * 32, 25 + i * 9); q.lineTo(d * 32, 30 + i * 9); q.lineTo(d * 17, 30 + i * 9); q.fill(); } } });
  shape(g, loop(-13, 56, -14, 34, 0, 26, 14, 34, 13, 56), c.belly, { rim: 0.08 });
  const horns = (k) => flip(k, (m) => { shape(m, (p) => { p.moveTo(-30, -10); p.quadraticCurveTo(-37, -30, -36, -47); p.quadraticCurveTo(-20, -42, -10, -27); p.closePath(); }, c.wing, { side: 1, rim: 0.16 }); shape(m, (p) => { p.moveTo(-28, -20); p.quadraticCurveTo(-31, -31, -30.6, -39); p.quadraticCurveTo(-22, -36, -17, -28); p.closePath(); }, c.bar, { w: 0, rim: 0 }); });
  if (!A) horns(g);
  shape(g, loop(-21, 14, -17, 27, 0, 31, 17, 27, 21, 14, 0, 10), '#8f1d35', { rim: 0 });                          // jaw, tongue
  shape(g, loop(-9, 26, 0, 21, 9, 26, 0, 29.4), '#f2637e', { w: 0, rim: 0 });
  shape(g, loop(-32, -6, -28, -25, -13, -32, 13, -32, 28, -25, 32, -6, 25, 9, 20, 17, 0, 21, -20, 17, -25, 9), c.body, { side: 1, rim: 0.2, hi: [-14, -26, 7, 3, -0.4, 0.4], clip: (q) => { q.fillStyle = c.stripe; for (const d of [1, -1]) { q.beginPath(); q.moveTo(d * 34, 2); q.lineTo(d * 34, 8); q.lineTo(d * 18, 12); q.fill(); } q.beginPath(); q.moveTo(-5, -36); q.lineTo(5, -36); q.lineTo(0, -20); q.fill(); } });
  shape(g, many(6, (i) => { const x = -17.5 + i * 7, y = 18.4 - Math.abs(i - 2.5) * 0.7; return poly(x - 3.4, y, x, y + 8.6, x + 3.4, y); }), '#fff9ea', { w: 1.8, rim: 0 });
  if (A) { shape(g, (p) => { p.moveTo(-22, -20); p.bezierCurveTo(-22, -56, 22, -56, 22, -20); p.closePath(); }, lite(C.khaki, 0.15), { side: 1, rim: 0.18, hi: [-8, -38, 6, 4, -0.5, 0.6] }); shape(g, (p) => { p.moveTo(-22.6, -23); p.quadraticCurveTo(0, -33, 22.6, -23); p.lineTo(22, -31); p.quadraticCurveTo(0, -41, -22, -31); p.closePath(); }, C.band, { w: 2.2, rim: 0 }); shape(g, loop(-41, -16, -26, -24, 0, -28, 26, -24, 41, -16, 26, -16, 0, -19, -26, -16), C.khaki, { side: 1, sx: 0, sy: 3, rim: 0.2 }); horns(g); }
  else {
    const cp = M ? '#e8324a' : '#4f6be6';
    shape(g, loop(-23, -23, -22, -33, 0, -38, 22, -33, 23, -23, 0, -27), dark(cp, 0.3), { rim: 0 }); shape(g, poly(-35, -37, 0, -49, 35, -37, 0, -25), cp, { rim: 0 }); line(g, poly(-25, -37, 0, -45.4, 25, -37, 0, -28.6), 1.6, lite(cp, 0.45));
    tube(g, (p) => { p.moveTo(0, -38); p.quadraticCurveTo(-22, -37, -27, -31); p.lineTo(-28, -22); }, C.gold, 2.6, { w: 3.4 }); shape(g, loop(-24.6, -23, -31.4, -23, -33, -10, -28, -8, -23, -10), C.gold, { w: 2.2, rim: 0.14, rimW: 2 }); shape(g, ell(0, -38, 3.4, 2.4), C.gold, { w: 2, rim: 0 });
  }
  flip(g, (k) => shape(k, ell(-14, -7, 15.4, 15), c.face, { rim: 0.1, rimW: 3, w: 2.4 }));
  const E = M ? { white: '#fffbe0', iris: '#ffe14a', p: 0.34 } : { white: C.eye, iris: C.iris, p: 0.42 };
  flip(g, (k) => eye(k, -13.6, -7, 11.8, { lx: 0.35, ly: 0.15, w: 2.4, ...E }));
  if (!A) { flip(g, (k) => line(k, (p) => p.arc(-14, -7, 13.6, 0, TAU), 6.6)); flip(g, (k) => line(k, (p) => p.arc(-14, -7, 13.6, 0, TAU), 3.4, M ? '#ff4d3d' : C.gold)); }
  flip(g, (k) => shape(k, (p) => { p.moveTo(-30, -19); p.quadraticCurveTo(-14, -21, -2, -8); p.quadraticCurveTo(-13, -12, -28, -11.4); p.closePath(); }, c.brow, { w: 2.2, rim: 0 }));
  if (A) { shape(g, rrect(31, -12, 8, 10, 2), '#2d3344', { w: 2.2, rim: 0 }); shape(g, ell(17, -7, 18, 18), '#39415a', { rim: 0.12, rimW: 2 }); eye(g, 17, -7, 14.4, { ...E, p: 0.54, iris: '#ff9d14', lx: -0.15, ly: 0.1, w: 2.4 }); line(g, (p) => p.arc(17, -7, 11, 3.4, 4.4), 2.8, '#ffffff'); }
  shape(g, (p) => { p.moveTo(-9, 5); p.quadraticCurveTo(0, -5, 9, 5); p.quadraticCurveTo(8, 14, 0, 21); p.quadraticCurveTo(-8, 14, -9, 5); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-2.6, 5, 2.8, 1.8, -0.3, 0.7] });
  if (M) at(g, 0, 40, 0, 1, (m) => {                                                                                // the hit list, golden edition
    shape(m, rrect(-20, -11, 40, 28, 3), '#ff4d5e', { rim: 0.16, rimW: 2 }); shape(m, rrect(-16.6, -7.8, 33.2, 26, 1.5), '#fff6d8', { w: 1.8, rim: 0 });
    line(m, (p) => { for (const y of [-2.6, 5.2]) { p.moveTo(-10, y); p.quadraticCurveTo(-5, y - 5, 0, y); p.quadraticCurveTo(5, y + 5, 10, y); } }, 3, '#e8627f');
    line(m, (p) => { p.moveTo(-13, 0); p.lineTo(13, -5.2); }, 2.4); line(m, ell(0, 5.2, 14, 4.4), 2, '#2f7d5b');
  });
  flip(g, (k) => { shape(k, loop(-23, 34, -36, 31, -40, 40, -30, 46, -22, 44), c.wing, { rim: 0.14 }); for (const [x, y, r] of [[-41, 33, 0.5], [-34, 29.6, 0.9], [-27, 30, 1.25]]) at(k, x, y, UP + 0.5 - r * 0.5, 1, (m) => shape(m, spike(-2, 2.6, 11), M ? '#ffe15a' : C.claw, { w: 1.9, rim: 0 })); });
}
