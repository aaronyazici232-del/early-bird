// PARROT: a rainbow macaw with no volume knob. Repeats whatever the neighbour does, only louder
// and with more attitude.
import { shape, ell, loop, poly, rrect, tube, line, mirror, flip, at, eye, glow, dark, lite, INK, TAU } from './kit.js';

const C = { red: '#f2443c', yellow: '#ffd034', green: '#3cc765', blue: '#2f8bf7', navy: '#2b5bd6', face: '#fff9ee', beak: '#fcedca', tip: '#463c56', tongue: '#ff8299', mouth: '#7d1f35', foot: '#8d8499', cyan: '#6fe6ff', lime: '#aef53a', pink: '#ff56ab', gold: '#ffc62e', deep: '#c67a10', box: '#5a4f80', grey: '#d3d9e6', iris: '#ffdf3d' };

// ---------------------------------------------------------------- noise and nonsense
const waves = (g, x, y, rs, a, half, c = C.cyan, w = 2.8) => { for (const r of rs) tube(g, (p) => p.arc(x, y, r, a - half, a + half), c, w, { w: 3.6 }); };
const cone = (g, x, y, r, c = C.cyan, pump = 0) => { shape(g, ell(x, y, r), C.grey, { w: 2.1, rim: 0 }); shape(g, ell(x, y, r * 0.78), '#2f2845', { w: 0, rim: 0 }); shape(g, ell(x, y, r * (0.52 + pump * 0.12)), c, { w: 0, rim: 0 }); shape(g, ell(x, y, r * 0.22), '#ffffff', { w: 0, rim: 0 }); };
const horn = (g, x, y, rot, s, c = C.cyan) => at(g, x, y, rot, s, (k) => {               // megaphone pointing to +x
  shape(k, poly(-6, -3, 9, -9, 9, 9, -6, 3), '#ffffff', { rim: 0.12, rimW: 2.4 }); shape(k, rrect(-11, -3.8, 6, 7.6, 2), c, { w: 2.2, rim: 0 }); shape(k, ell(9.4, 0, 3.4, 9.2), c, { w: 2.3, rim: 0 }); shape(k, ell(10, 0, 1.6, 5.6), '#2f2845', { w: 0, rim: 0 });
});
const bubble = (g, x, y, w, h, tx, ty) => { const a = Math.atan2(ty - y, tx - x), nx = -Math.sin(a) * 4.6, ny = Math.cos(a) * 4.6; const t = poly(x + nx, y + ny, tx, ty, x - nx, y - ny); shape(g, t, '#ffffff', { rim: 0, w: 2.6 }); shape(g, loop(x - w, y, x - w * 0.8, y - h * 0.8, x, y - h, x + w * 0.8, y - h * 0.8, x + w, y, x + w * 0.8, y + h * 0.8, x, y + h, x - w * 0.8, y + h * 0.8), '#ffffff', { rim: 0, w: 2.6 }); g.save(); g.fillStyle = '#ffffff'; g.beginPath(); t(g); g.fill(); g.restore(); };
const hash = (p, x, y, s) => { p.moveTo(x - s * 0.3, y - s); p.lineTo(x - s * 0.62, y + s); p.moveTo(x + s * 0.62, y - s); p.lineTo(x + s * 0.3, y + s); p.moveTo(x - s, y - s * 0.38); p.lineTo(x + s, y - s * 0.38); p.moveTo(x - s, y + s * 0.38); p.lineTo(x + s, y + s * 0.38); };
const curl = (p, x, y, s) => { p.moveTo(x + s * 0.4, y); p.arc(x, y, s * 0.4, 0, TAU); p.moveTo(x + s * 0.42, y - s * 0.3); p.quadraticCurveTo(x + s * 0.46, y + s * 0.6, x + s, y + s * 0.2); p.arc(x, y, s, 0.15, 0.95 - TAU, true); };
const bang = (g, x, y, s, c) => { shape(g, poly(x - s * 0.36, y - s, x + s * 0.36, y - s, x + s * 0.16, y + s * 0.32, x - s * 0.16, y + s * 0.32), c, { w: 1.2, ink: c, rim: 0 }); shape(g, ell(x, y + s * 0.82, s * 0.26), c, { w: 0, rim: 0 }); };
const scribble = (p, x, y, s) => { p.moveTo(x - s * 2, y + s * 0.5); for (let i = 0; i < 5; i++) p.lineTo(x - s * 1.6 + i * s * 0.62, y + (i % 2 ? 0.7 : -0.8) * s); p.moveTo(x + s * 1.35, y); p.arc(x + s * 1.35, y, s * 0.22, 0, 3); p.arc(x + s * 1.25, y, s * 0.6, 3, 7.4); };
const swear = (g, x, y, s) => { line(g, (p) => hash(p, x - s * 2.1, y, s * 0.86), s * 0.34, '#7b3ff2'); line(g, (p) => curl(p, x + s * 0.1, y, s * 0.9), s * 0.32, INK); bang(g, x + s * 2.2, y, s, '#f0303c'); };
const peel = (g, x, y, s) => at(g, x, y, 0, s, (k) => { for (const a of [2.5, -2.5, 0.75, -0.75]) at(k, 0, 0, a, 1, (q) => shape(q, loop(0, -3.4, 7, -5, 14.6, -1, 13.6, 1.6, 7, 4.6, 0, 3.4), '#ffe34f', { w: 2.1, rim: 0.12, rimW: 2 })); shape(k, ell(0, 0, 3), '#8f5a26', { w: 1.9, rim: 0 }); });
const links = (g, pts, s) => pts.forEach(([x, y, a], i) => shape(g, ell(x, y, s * (i % 2 ? 0.8 : 1.3), s * 0.95, a), i % 2 ? C.deep : C.gold, { w: 2, rim: 0 }));

// ---------------------------------------------------------------- top-down pieces
function tail(g, o) {
  const wag = (o.t - 0.25) * 0.22, sp = 1 + o.atk * 0.6;
  for (const [a, len, c] of [[0.52, 21, C.blue], [-0.52, 21, C.blue], [0.27, 28, C.yellow], [-0.27, 28, C.yellow], [0, 33.6, C.red]])
    at(g, -11, 0, Math.PI + a * sp + wag, 1, (k) => shape(k, loop(0, -3, len * 0.55, -4.8, len, 0, len * 0.55, 4.8, 0, 3), c, { rim: 0.14, rimW: 2.2, w: 2.2, clip: (q) => { if (c === C.red) { q.fillStyle = C.blue; q.fillRect(len * 0.62, -9, 30, 18); } } }));
}
function rainbow(g, x, y, rot, s, n, spread, cols) {                          // a wing on the +y side: shoulder, two stripes, flight feathers
  at(g, x, y, rot, s, (k) => {
    for (let i = n; i >= 0; i--) at(k, -3, 1, -i * spread, 1, (q) => shape(q, ell(-17 - i * 0.4, 0.5 + i * 0.9, 12 - i * 0.6, 4.9), i % 2 ? cols[3] : cols[2], { rim: 0.1, rimW: 1.6, w: 2.1 }));
    shape(k, loop(4.4, -4.6, -9, -9, -21.4, -3, -15.6, 6.2, 0, 7.6), cols[1], { rim: 0.12, rimW: 2.4, clip: (q) => { q.fillStyle = cols[0]; q.beginPath(); q.ellipse(3, 0, 16, 14, 0, 0, TAU); q.fill(); } });
    line(k, (p) => { p.moveTo(-10.4, -8); p.quadraticCurveTo(-14.6, 0, -9.6, 6.6); }, 1.8); shape(k, ell(-4, -2.2, 4.6, 1.8), '#fffdf0', { w: 0, rim: 0 });
  });
}
function macawBeak(g, x, open, s = 1) {                                       // from above a macaw's hook is a fat round nose with a dark tip
  const L = (16.4 - open * 7) * s, W = 8.4 * s;
  if (open > 0.05) { shape(g, loop(x, -W * 0.8, x + 9 * s, -W * 0.86, x + 17 * s, 0, x + 9 * s, W * 0.86, x, W * 0.8), C.tip, { rim: 0, w: 2.2 }); shape(g, ell(x + 9.6 * s, 0, 5.4 * s, 4 * s), C.tongue, { w: 1.9, rim: 0 }); }
  shape(g, loop(x - 2, -W * 0.9, x + L * 0.42, -W, x + L * 0.84, -W * 0.56, x + L, 0, x + L * 0.84, W * 0.56, x + L * 0.42, W, x - 2, W * 0.9), C.beak, { w: 2.4, rim: 0.1, rimW: 2, clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(x + L + 1, 0, 6 * s, W, 0, 0, TAU); q.fill(); }, hi: [x + L * 0.34, -W * 0.34, L * 0.2, W * 0.16, 0.1, 0.9] });
}

export const parrot = {
  parts: {
    under(g, o) { mirror(g, (k) => tube(k, (p) => { p.moveTo(4, 9); p.lineTo(13, 17); }, C.foot, 3, { w: 3.4 })); tail(g, o); },
    body(g, o) {
      const A = o.spec === 0, B = o.spec === 1, T = o.tier;
      shape(g, loop(19, 0, 13, 13, -2, 16.5, -15, 12, -20, 0, -15, -12, -2, -16.5, 13, -13), C.red, { hi: [-3, 0, 10, 3.6, 0, 0.3], rimW: 5 });
      mirror(g, (k) => rainbow(k, 9, 14.5, 0.12 + o.t * 0.12 - o.atk * 1.0, 1, o.atk ? 3 : 2, 0.17 + o.atk * 0.09, [C.yellow, C.green, C.blue, C.navy]));
      if (T === 2) horn(g, 13 + o.atk * 3, 21, 0.06, 1.05);                                                             // T2: borrowed from a football coach
      if (A && T === 3) { shape(g, rrect(-20, -11.6, 23.4, 23.2, 5), C.box, { rim: 0.16, rimW: 2.6 }); cone(g, -8.3, 0, 9.8, C.cyan, o.atk); }
      if (A && T >= 4) {                                                                                               // T4A: the boom box
        shape(g, rrect(-19, -18, 19.4, 36, 5), C.grey, { rim: 0.14, rimW: 2.4 }); mirror(g, (k) => cone(k, -9.3, 10, 7, C.pink, o.atk)); shape(g, rrect(-14.4, -2.6, 10, 5.2, 1.6), C.cyan, { w: 1.9, rim: 0 });
        links(g, [-2.05, -2.45, -2.85, 3.1416, 2.85, 2.45, 2.05].map((a) => [17 + Math.cos(a) * 16.6, Math.sin(a) * 16.6, a + Math.PI / 2]), 3.2);
      }
      if (B && T >= 4) mirror(g, (k) => { for (const a of [1.85, 2.3, 2.75]) at(k, 17 + Math.cos(a) * 14, Math.sin(a) * 14, a, 1, (q) => shape(q, poly(-2, -3, 6.4, 0, -2, 3), C.grey, { w: 1.9, rim: 0 })); });       // spiked collar
    },
    head(g, o) {
      const A = o.spec === 0, B = o.spec === 1, T = o.tier, hot = o.atk > 0.5;
      at(g, o.atk * 5, 0, 0, 1, (k) => {
        macawBeak(k, 26, o.atk);
        shape(k, ell(17.6, 0, 13.2, 12.6), C.red, { hi: [11, 0, 4, 3.4, 0, 0.3], rimW: 4 });
        mirror(k, (m) => shape(m, loop(31, 3.6, 30, 10, 23, 14.2, 14, 13, 12.6, 7, 20, 2.6), C.face, { w: 2.1, rim: 0.08, rimW: 2 }));
        mirror(k, (m) => eye(m, 22.6, 7.4, 5.7, { lx: 0.4, ly: -0.2, iris: C.iris, p: hot ? 0.3 : 0.44 }));
        if ((T === 1 || T === 2) || (A && T === 3)) {                                                                       // the headset
          tube(k, (p) => { p.moveTo(12, -13); p.quadraticCurveTo(9, 0, 12, 13); }, C.box, 3.6, { w: 4 });
          mirror(k, (m) => { shape(m, rrect(6.4, 10.6, 12, 7.4, 3.4), C.box, { w: 2.3, rim: 0 }); shape(m, rrect(8.4, 14.6, 8, 3.2, 1.6), C.cyan, { w: 0, rim: 0 }); });
          tube(k, (p) => { p.moveTo(15, 16); p.quadraticCurveTo(27, 19, 33, 11.6); }, C.box, 1.8, { w: 3 }); shape(k, ell(34, 10.6, 2.7), C.cyan, { w: 2, rim: 0 });
        }
        if (A && T >= 4) at(k, 11.6, 0, 0, 1, (q) => {                                                                       // cap on backwards, obviously
          at(q, 0, 0, 2.5, 1, (z) => shape(z, loop(6, -8, 15, -8.4, 19.6, 0, 15, 8.4, 6, 8), C.yellow, { w: 2.3, rim: 0.12, rimW: 2 }));
          shape(q, ell(0, 0, 10.6, 10.8), '#7a45f0', { rimW: 3, rim: 0.16 }); line(q, (p) => { for (const a of [0, 1.047, 2.094]) { p.moveTo(Math.cos(a) * 9.6, Math.sin(a) * 9.6); p.lineTo(-Math.cos(a) * 9.6, -Math.sin(a) * 9.6); } }, 1.4, '#4a24a8'); shape(q, ell(0, 0, 2.6), C.yellow, { w: 1.9, rim: 0 });
        });
        if (B && T === 3) peel(k, 10.4, 0, 0.95);                                                                            // nobody has told him
        if (B && T >= 4) { shape(k, poly(27, 0, 22, 4, 17, 9, 16, 5, 9, 11, 8.4, 5.4, 0, 11.4, 0.4, 5, -9, 8.4, -7, 3.4, -17, 0, -7, -3.4, -9, -8.4, 0.4, -5, 0, -11.4, 8.4, -5.4, 9, -11, 16, -5, 17, -9, 22, -4), C.lime, { w: 2.4, rim: 0.12, rimW: 1.8 }); shape(k, poly(23, 0, 10, 2.6, -11, 0, 10, -2.6), C.pink, { w: 0, rim: 0 }); }
        if (B) { const s = 1 + o.atk * 0.12; at(k, 17, -31, 0, s, (q) => { bubble(q, 0, 0, 17.4, 10.4, 15, 21); if (T >= 4) swear(q, 0, 0, 5.4); else line(q, (p) => scribble(p, 0, 0, 5.6), 2.2); }); }
      });
    },
    over(g, o) {
      if (o.spec === 0 && o.tier === 3) mirror(g, (k) => waves(k, -8, 0, [29 + o.t * 3 + o.atk * 3, 37 + o.t * 3 + o.atk * 3], Math.PI / 2, 0.42));
      if (o.spec < 0 && o.tier === 2 && o.atk > 0.5) waves(g, 18, 21, [17, 24], 0.06, 0.5, '#ffffff', 2.4);
    },
  },

  // tier 5: parasaurolophus. Nature gave it a one metre trumpet on its head. It has never once put it down.
  dino(g, o) {
    const A = o.spec !== 1, a = o.atk, hot = a > 0.5, sw = (o.t - 0.25) * 10, ty = sw * 0.9, c = A ? RED : SASS, z = A ? 0 : -2;
    if (o.mega) return at(g, 0, 0, 0, 1.36, (k) => chamber(k, o, sw));
    plume(g, -41, ty, 1, c.tail, a);
    shape(g, pipe([-8, 0, -22, 0, -32, -ty * 0.5, -45, ty], (t) => 14 - 10 * t), c.body, { rimW: 3.4, clip: (q) => { q.fillStyle = c.mark; for (const x of [-27, -35.5]) q.fillRect(x, -16, 4, 32); } });
    mirror(g, (k) => { for (const [x, y, r] of [[19.6, 17.4, 0.1], [18.4, 21.6, 0.6], [14, 24.2, 1.1]]) shape(k, ell(x + z, y, 3.9, 2.4, r), C.face, { w: 1.9, rim: 0 }); shape(k, loop(z, 10, 15 + z, 12, 17 + z, 20, 10 + z, 23, z - 3, 20), c.body, { rimW: 3 }); });
    if (A) mirror(g, (k) => at(k, -15.6, 20.4, 0.16, 1, (m) => speaker(m, 0, 0, 10, C.cyan, a)));
    shape(g, pipe([6, 0, 18, 0, 24, 0, 34, 0], () => 10.4), c.body, { rimW: 2.6 });
    shape(g, loop(20, 0, 14, 14, -3, 18, -17, 13, -23, 0, -17, -13, -3, -18, 14, -14), c.body, { rimW: 4.4 });
    mirror(g, (k) => rainbow(k, 11 + z, 14, -0.26 - o.t * 0.16 - a * 0.95, 0.72, a ? 3 : 2, 0.17 + a * 0.09, c.wing));
    at(g, 32 - a * 2, 0, 0, 1, (k) => {
      macawBeak(k, 7.4 + a * 3, a, 1.22);
      shape(k, loop(13, 0, 9, 10, 0, 12.8, -9, 9.4, -12, 0, -9, -9.4, 0, -12.8, 9, -10), c.body, { rimW: 3.4 });
      mirror(k, (m) => { shape(m, loop(13.4, 3, 13, 10.6, 5, 14.4, -4.6, 12.4, -4.6, 6, 4, 2.6), C.face, { w: 2.1, rim: 0.08, rimW: 2 }); eye(m, 5, 8.6, 6.3, { lx: 0.45, ly: A ? -0.1 : 0.4, iris: c.iris, p: hot ? 0.3 : 0.44, lid: A ? 0 : 0.34, lidRot: -1.1, lidC: c.lid }); });
      crest(k, hot ? [9, 0, -8, 0, -24, 0, -46, 0] : [12, 0, -10, -sw * 0.4, -24, -7 - sw, -45, 5 + sw * 1.4], c, a, !A);
    });
    if (hot) mirror(g, (k) => waves(k, 37, 0, [19.6, 25], 0.82, 0.3, '#ffffff', 2.4));
    if (!A) at(g, 29, -36.4, 0, 1 + a * 0.1, (k) => { bubble(k, 0, 0, 16.4, 10, 12, 20); swear(k, 0, 0, 5.1); });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return o.mega ? chamberFace(g) : dinoFace(g, !B);
    if (A && T >= 4) { shape(g, rrect(-48, -3, 96, 40, 7), C.grey, { side: 1, rim: 0.18 }); flip(g, (k) => cone(k, -37, 14, 10.6, C.pink)); }                   // the boom box, still on his back
    shape(g, loop(-34, 54, -32, 29, -16, 15, 16, 15, 32, 29, 34, 54, 0, 60), C.red, { side: 1, rim: 0.2 });
    line(g, (p) => { for (const [x, y] of [[-8, 42], [8, 42], [0, 48]]) { p.moveTo(x - 4, y - 2); p.quadraticCurveTo(x, y + 3, x + 4, y - 2); } }, 2.2, dark(C.red, 0.35));
    flip(g, (k, s) => { if (!(T === 1 && s < 0)) paintWing(k); });
    if (A && T === 3) { shape(g, rrect(-20, 27, 40, 34, 6), C.box, { side: 1, rim: 0.22 }); cone(g, 0, 43, 12.6, C.cyan); flip(g, (k) => waves(k, 0, -6, [38.6, 46.4], Math.PI, 0.44)); }
    if (A && T >= 4) { links(g, [...Array(9)].map((_, i) => { const u = i / 8; return [-24 + u * 48, 23 + Math.sin(u * Math.PI) * 15, Math.cos(u * Math.PI) * 0.8]; }), 3.4); cracker(g, 0, 43, 0.1, 1.05, 0, C.gold, C.deep); }
    if (B && T >= 4) for (const u of [-1, -0.6, -0.2, 0.2, 0.6, 1]) at(g, -5 + Math.sin(u * 1.25) * 21, 13 + Math.cos(u * 1.25) * 21, Math.PI / 2 - u * 1.25, 1, (k) => shape(k, poly(-4, -5, 13.6, 0, -4, 5), '#e6eaf5', { w: 2.3, side: 1, sx: 1.6, sy: 1.6, rim: 0.2 }));
    const [hx, hy, hr, hs] = T === 0 ? [0, 0, -0.07, 1] : T === 1 ? [-4, 1, 0.08, 1] : T === 2 ? [-5, -1, -0.1, 1] : A ? [0, T >= 4 ? 1 : -3, 0, 1] : T >= 4 ? [-5, 2.6, 0, 0.9] : [-7, 6, 0.06, 1];
    at(g, hx, hy, hr, hs, (h) => {
      const E = { iris: C.iris, lidC: '#ff7f6d', w: 2.2 }, ex = 12.6, ey = -9;
      if (T === 0) tuft(h);
      if (B && T >= 4) mohawk(h);
      shape(h, loop(-27, -4, -23, -23, -11, -32, 11, -32, 23, -23, 27, -4, 22, 13, 0, 21, -22, 13), C.red, { side: 1, rim: 0.2, hi: [-11, -26, 7, 3, -0.5, 0.45] });
      cheeks(h);
      if (T === 2) flip(h, (k) => shutEye(k, -13.4, -8, 9.4));
      else if (T === 1) for (const x of [-ex, ex]) eye(h, x, ey, 10.6, { ...E, lx: 0.8, ly: -0.3, p: 0.5 });
      else if (A && T === 3) for (const x of [-ex, ex]) { eye(h, x, ey, 10.8, { ...E, lx: 0, ly: 0, p: 0.22 }); line(h, (p) => p.arc(x, ey, 7.6, 0, TAU), 1.7); }
      else if (A) { eye(h, -ex, ey, 10.6, { ...E, lx: 0.1, ly: 0.35, p: 0.46, lid: 0.42 }); eye(h, ex, ey, 10.6, { ...E, lx: -0.1, ly: 0.35, p: 0.46, lid: 0.42 }); }
      else if (B && T === 3) { eye(h, -ex, ey, 10.6, { ...E, lx: 0.85, ly: 0.1, p: 0.44, lid: 0.4, lidRot: 0.08 }); eye(h, ex, ey, 10.6, { ...E, lx: 0.85, ly: 0, p: 0.44, lid: 0.14, lidRot: -0.12 }); }
      else if (B) { eye(h, -ex, ey, 10.6, { ...E, lx: 0.2, ly: 0.2, p: 0.3, lid: 0.34, lidRot: 0.4 }); eye(h, ex, ey, 10.6, { ...E, lx: -0.2, ly: 0.2, p: 0.3, lid: 0.34, lidRot: -0.4 }); }
      else for (const x of [-ex, ex]) eye(h, x, ey, 10.8, { ...E, lx: 0.12, ly: -0.1, p: 0.48 });
      if (T === 1 || T === 2 || (A && T === 3)) headset(h);
      if (A && T >= 4) cap(h);
      if (B && T === 3) peelHat(h);
      bill(h, 0, -3, T === 0 ? 0.55 : T === 2 ? 1 : B && T >= 4 ? 0.7 : A && T === 3 ? 0.3 : 0, B && T === 3);
    });
    if (T === 0) cracker(g, 30, 31, 0.3, 1.16, 1);
    if (T === 1) earWing(g);
    if (T === 2) horn(g, 24, 28, 0.3, 1.8);
    if (B) { const x = 30.4, y = -35.4; bubble(g, x, y, 18.4, 12.4, 23, T >= 4 ? 3 : -1); if (T >= 4) swear(g, x + 0.3, y, 5.3); else line(g, (p) => { p.moveTo(x - 13.4, y + 2); for (let i = 1; i < 7; i++) p.lineTo(x - 13.4 + i * 2.5, y + (i % 2 ? -4.4 : 4.2)); for (let i = 0; i < 15; i++) { const q = 2.6 + i * 0.6, r = 6 - i * 0.37; p[i ? 'lineTo' : 'moveTo'](x + 8.2 + Math.cos(q) * r, y + Math.sin(q) * r); } }, 2.3); }
  },
};

// ---------------------------------------------------------------- tier 5 pieces
const RED = { body: C.red, mark: C.yellow, tail: [C.blue, C.yellow, C.red], wing: [C.yellow, C.green, C.blue, C.navy], crest: C.blue, band: C.yellow, bell: C.yellow, iris: C.iris, lid: '#ff7f6d', belly: C.yellow };
const SASS = { body: '#9be62e', mark: '#ff56ab', tail: ['#ff56ab', '#ffe34f', '#ff3f9f'], wing: ['#e4ff6b', '#35c46a', '#58c92f', '#35a548'], crest: '#ff3f9f', band: '#ffe34f', bell: '#ffe34f', spike: '#ff3f9f', iris: '#ffdf3d', lid: '#ff56ab', belly: '#ffb3dc' };
const bez = (P, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * P[0] + b * P[2] + c * P[4] + d * P[6], a * P[1] + b * P[3] + c * P[5] + d * P[7]]; };
const pipe = (P, W, t0 = 0, t1 = 1, n = 16) => (g) => {                         // a tube along a cubic curve whose half width is W(t)
  const L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n, [x, y] = bez(P, t), [ax, ay] = bez(P, t - 0.01), [bx, by] = bez(P, t + 0.01), l = Math.hypot(bx - ax, by - ay) || 1, w = W(t), nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }
  [...L, ...R].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
};
const plume = (g, x, y, s, cols, a) => { for (const [r, len, i] of [[0.66, 14, 0], [-0.66, 14, 0], [0.34, 17.6, 1], [-0.34, 17.6, 1], [0, 20, 2]]) at(g, x, y, Math.PI + r * (1 + a * 0.4), s, (k) => shape(k, loop(0, -3, len * 0.55, -4.6, len, 0, len * 0.55, 4.6, 0, 3), cols[i], { rim: 0.12, rimW: 2, w: 2.2 })); };
const speaker = (g, x, y, r, c, pump) => { shape(g, rrect(x - r - 2, y - r - 1.8, r * 2 + 4, r * 2 + 3.6, 4.4), C.grey, { rim: 0.14, rimW: 2 }); cone(g, x, y, r, c, pump); };
function crest(g, P, c, a, punk) {                                              // grows from the forehead, runs down the back, ends in a bell
  const W = (t) => 4.5 * Math.sqrt(Math.min(1, t * 9)) + 6.6 * Math.max(0, (t - 0.66) / 0.34) ** 2, [x, y] = bez(P, 1), [u, v] = bez(P, 0.97), r = Math.atan2(y - v, x - u);
  if (punk) for (const [t, s] of [[0.68, 1.16], [0.48, 1.06], [0.28, 0.86]]) { const [x0, y0] = bez(P, t), [x1, y1] = bez(P, t + 0.02), q = Math.atan2(y1 - y0, x1 - x0); at(g, x0, y0, q, s, (k) => mirror(k, (m) => shape(m, poly(-9, 2, 9, 14.4, 7, 2), c.spike, { w: 2.2, rim: 0 }))); }
  shape(g, pipe(P, W), c.crest, { rim: 0.14, rimW: 2, w: 2.5, clip: (q) => { q.fillStyle = c.band; for (const t of [0.22, 0.43, 0.64]) { q.beginPath(); pipe(P, () => 14, t, t + 0.08, 3)(q); q.fill(); } } });
  shape(g, ell(x, y, 4.4, 12.2, r), c.bell, { w: 2.4, rim: 0 }); shape(g, ell(x + Math.cos(r), y + Math.sin(r), 2.4, 8.2, r), '#2f2845', { w: 0, rim: 0 });
  if (a > 0.5) waves(g, x - 2, y, [9], r, 0.9, '#ffffff', 2.2);
}
function trumpet(g, L, w0, w1, c, band, pump) {                                 // one of the choir. it has eyes now. nobody asked
  shape(g, (p) => { p.moveTo(0, -w0); p.lineTo(L * 0.5, -w0 * 1.2); p.quadraticCurveTo(L * 0.82, -w0 * 1.5, L, -w1); p.lineTo(L, w1); p.quadraticCurveTo(L * 0.82, w0 * 1.5, L * 0.5, w0 * 1.2); p.lineTo(0, w0); p.closePath(); }, c, { rim: 0.14, rimW: 2, w: 2.4, clip: (q) => { q.fillStyle = band; q.fillRect(L * 0.4, -20, 3.6, 40); q.fillRect(L * 0.54, -20, 3.6, 40); } });
  shape(g, ell(L, 0, 4 + pump, w1), lite(c, 0.45), { w: 2.4, rim: 0 }); shape(g, ell(L + 0.8, 0, 2.2 + pump * 0.6, w1 * 0.66), '#2f2845', { w: 0, rim: 0 });
  mirror(g, (m) => eye(m, L - 6.6, 3.5, 3.5, { lx: 0.6, ly: 0, p: 0.5, w: 1.7 }));
}
function chamber(k, o, sw) {                                                    // mega: one bird, five horns, no off switch
  const a = o.atk, hot = a > 0.5, ty = sw * 0.8;
  glow(k, 0, 0, 62, '#fff06a', 0.85);
  mirror(k, (m) => waves(m, 0, 0, [51 + o.t * 3 + a * 1.5, 58 + o.t * 3 + a * 1.5], Math.PI / 2 + 0.16, 0.42));
  plume(k, -38, ty, 1.12, [C.blue, C.yellow, C.lime], a);
  shape(k, pipe([-8, 0, -20, 0, -30, -ty * 0.5, -42, ty], (t) => 14 - 9 * t), C.red, { rimW: 3.4 });
  mirror(k, (m) => speaker(m, -22, 28, 9.6, C.pink, a));
  mirror(k, (m) => rainbow(m, 13, 14, -0.95 - o.t * 0.16 - a * 0.4, 1, 2, 0.26, [C.yellow, C.green, C.blue, C.navy]));
  shape(k, loop(20, 0, 14, 14, -3, 18, -17, 13, -23, 0, -17, -13, -3, -18, 14, -14), C.red, { rimW: 4.6 });
  for (const [r, L, c, b] of [[1.02, 37, '#ff9a2b', C.navy], [-1.02, 37, C.lime, C.pink], [0.51, 47, C.yellow, C.red], [-0.51, 47, C.cyan, C.navy], [0, 52, C.pink, C.yellow]]) at(k, 29, 0, Math.PI + r * (1 + a * 0.08) + sw * 0.012, 1, (m) => trumpet(m, L + a * 1.5, 4.2, 11, c, b, a));
  at(k, 30, 0, 0, 1.1, (h) => {
    macawBeak(h, 7.2 + a * 1.4, 0.45 + a * 0.55, 1.16);
    shape(h, loop(13, 0, 9, 10, 0, 12.8, -9, 9.4, -12, 0, -9, -9.4, 0, -12.8, 9, -10), C.red, { rimW: 3.4 });
    mirror(h, (m) => { shape(m, loop(13.4, 3, 13, 10.6, 5, 14.4, -4.6, 12.4, -4.6, 6, 4, 2.6), C.face, { w: 2, rim: 0.08, rimW: 2 }); eye(m, 5, 8.6, 6.6, { lx: 0.45, ly: -0.1, iris: C.iris, p: 0.3 }); });
    at(h, -a * 3, 0, 0, 1, (m) => shape(m, poly(13, 0, 8, 3, 2, 6, 2, 3, -5, 7, -5, 3.4, -14, 7, -11, 0, -14, -7, -5, -3.4, -5, -7, 2, -3, 2, -6, 8, -3), C.lime, { w: 2.2, rim: 0 }));
  });
  if (hot) mirror(k, (m) => waves(m, 36, 0, [20.4, 25.4], 0.86, 0.3, '#ffffff', 2.4));
}

// ---------------------------------------------------------------- portrait pieces
const paintWing = (k, c = [C.yellow, C.green, C.blue]) => { shape(k, loop(-22, 23, -36, 28, -42, 43, -39, 58, -26, 58, -20, 38), c[2], { side: 1, rim: 0.18, clip: (q) => { for (const [y, col] of [[49, c[1]], [41, c[0]]]) { q.fillStyle = col; q.beginPath(); q.moveTo(-50, 0); q.lineTo(-10, 0); q.lineTo(-10, y - 4); q.quadraticCurveTo(-28, y + 5, -50, y - 4); q.fill(); } } }); line(k, (p) => { p.moveTo(-40.6, 39.4); p.quadraticCurveTo(-31, 43.6, -21, 40); }, 1.9); };
const cheeks = (h) => flip(h, (k) => { shape(k, loop(-2.6, -6, -6, -19, -15, -23, -24.4, -13, -25, 2, -18, 12.6, -8, 15), C.face, { side: 1, sx: 2, sy: 3, rim: 0.1, w: 2.2 }); line(k, (p) => { p.moveTo(-23.4, 3.4); p.quadraticCurveTo(-20.6, 5.6, -17, 4.6); p.moveTo(-22.4, 7.8); p.quadraticCurveTo(-20, 9.4, -17.6, 8.8); }, 1.7, C.red); });
const shutEye = (k, x, y, r) => line(k, (p) => { p.moveTo(x - r * 0.9, y - r * 0.6); p.lineTo(x + r * 0.7, y + r * 0.1); p.lineTo(x - r * 0.8, y + r * 0.8); }, 3.6);
const tuft = (h) => { for (const [a, l, c] of [[-0.62, 15, C.blue], [0.62, 15, C.green], [0, 19, C.yellow]]) at(h, a * 9, -28, a - Math.PI / 2, 1, (k) => shape(k, loop(0, -3.6, l * 0.55, -4.6, l, 0, l * 0.55, 4.6, 0, 3.6), c, { rim: 0.1, rimW: 2, w: 2.3 })); };
function bill(g, x, y, open, blep) {                                            // a macaw beak from the front: the nutcracker
  at(g, x, y, 0, 1, (k) => {
    const d = open * 10;
    if (open) { shape(k, loop(-13, 11, 13, 11, 14, 20 + d * 0.8, 8, 28 + d, 0, 30 + d, -8, 28 + d, -14, 20 + d * 0.8), C.mouth, { rim: 0, w: 2.5 }); shape(k, ell(0, 23 + d * 0.9, 7, 5), C.tongue, { w: 2, rim: 0 }); shape(k, (p) => { p.moveTo(-12.6, 23 + d * 0.9); p.quadraticCurveTo(0, 30 + d, 12.6, 23 + d * 0.9); p.quadraticCurveTo(8, 32 + d, 0, 32.4 + d); p.quadraticCurveTo(-8, 32 + d, -12.6, 23 + d * 0.9); p.closePath(); }, C.tip, { w: 2.3, rim: 0 }); }
    else { line(k, (p) => { p.moveTo(-9, 16.6); p.quadraticCurveTo(-14, 17, -15.4, 13); p.moveTo(9, 16.6); p.quadraticCurveTo(14, 17, 15.4, 13); }, 2.2); shape(k, loop(-8.6, 17, 8.6, 17, 7, 25, 0, 28, -7, 25), C.tip, { w: 2.3, rim: 0 }); }
    if (blep) shape(k, loop(3, 18, 2.6, 29, 7.6, 34, 12, 29, 9.6, 17), C.tongue, { w: 2.1, rim: 0 });
    shape(k, (p) => { p.moveTo(-12.4, 11); p.bezierCurveTo(-14, 2, -7, -1.6, 0, -1.6); p.bezierCurveTo(7, -1.6, 14, 2, 12.4, 11); p.bezierCurveTo(11, 18.6, 4, 17, 0, 26); p.bezierCurveTo(-4, 17, -11, 18.6, -12.4, 11); p.closePath(); }, C.beak, { side: 1, sx: 3.4, sy: 3, rim: 0.16, w: 2.5, hi: [-5, 4.4, 3.4, 2, -0.5, 0.9], clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(0, 26, 8, 8, 0, 0, TAU); q.fill(); } });
    flip(k, (m) => shape(m, ell(-3.6, 2.6, 1.4, 1, 0.4), INK, { w: 0, rim: 0 }));
  });
}
const headset = (h) => { tube(h, (p) => { p.moveTo(-28, -10); p.bezierCurveTo(-27, -46, 27, -46, 28, -10); }, C.box, 5); flip(h, (k) => { shape(k, rrect(-35, -17, 12, 22, 5), C.box, { side: 1, rim: 0.2 }); shape(k, rrect(-35, -13, 5, 14, 2.4), C.cyan, { w: 2, rim: 0 }); }); tube(h, (p) => { p.moveTo(-29, 5); p.quadraticCurveTo(-30, 17, -20, 19); }, C.box, 2.4, { w: 3.6 }); shape(h, ell(-18.6, 19, 3.8), C.cyan, { w: 2, rim: 0 }); };
const cracker = (g, x, y, r, s, bite, c = '#f3c377', d = '#b97a35') => at(g, x, y, r, s, (k) => {
  shape(k, bite ? (p) => { p.moveTo(-1, -9); p.lineTo(7, -9); p.quadraticCurveTo(9, -9, 9, -7); p.lineTo(9, 7); p.quadraticCurveTo(9, 9, 7, 9); p.lineTo(-7, 9); p.quadraticCurveTo(-9, 9, -9, 7); p.lineTo(-9, 1); p.quadraticCurveTo(-3.6, 2, -4.4, -2.6); p.quadraticCurveTo(0.4, -3.4, -1, -9); p.closePath(); } : rrect(-9, -9, 18, 18, 3), c, { side: 1, sx: 2, sy: 2, rim: 0.18, w: 2.4 });
  for (const a of [-4.6, 0.4, 5.2]) for (const b of [-4.6, 0.4, 5.2]) if (!bite || a + b > -3) shape(k, ell(a, b, 1.15), d, { w: 0, rim: 0 });
});
const earWing = (g) => {                                                         // T1: say that again?
  for (const [x, y, r, c] of [[46, 6, -1.0, C.navy], [41, 2, -1.4, C.blue], [35.6, 3, -1.85, C.navy]]) at(g, x, y, r, 1, (k) => shape(k, loop(-4, -4, 9, -5.4, 18, 0, 9, 5.4, -4, 4), c, { w: 2.4, rim: 0.12, rimW: 2 }));
  shape(g, loop(21, 34, 29, 22, 31, 8, 40, 1, 49, 8, 50, 28, 42, 48, 30, 60, 20, 50), C.blue, { side: 1, rim: 0.18, clip: (q) => { for (const [y, c] of [[22, C.green], [33, C.yellow]]) { q.fillStyle = c; q.beginPath(); q.moveTo(10, y + 2); q.quadraticCurveTo(36, y - 6, 60, y + 3); q.lineTo(60, 70); q.lineTo(10, 70); q.fill(); } } });
  line(g, (p) => { p.moveTo(25, 31.4); p.quadraticCurveTo(37, 28, 48.6, 32); }, 1.9);
};
const cap = (h) => at(h, 0, 0, 0.06, 1, (k) => {                                 // backwards, and a bit sideways, because rules are for pigeons
  shape(k, (p) => { p.moveTo(18, -31); p.quadraticCurveTo(36, -32, 44.6, -25.4); p.quadraticCurveTo(48.2, -20, 43, -17.2); p.quadraticCurveTo(33, -20, 18, -16.6); p.closePath(); }, C.yellow, { side: 1, sx: -1, sy: 5, rim: 0.26 });
  shape(k, (p) => { p.moveTo(-27, -15); p.bezierCurveTo(-32, -51, 32, -51, 27, -15); p.quadraticCurveTo(0, -25, -27, -15); p.closePath(); }, '#7a45f0', { side: 1, rim: 0.2, hi: [-14, -35, 7, 3, -0.5, 0.4] }); line(k, (p) => { p.moveTo(-13, -23); p.quadraticCurveTo(-13, -36, -1, -42); p.moveTo(11, -23); p.quadraticCurveTo(11, -36, 1, -42); }, 1.7, '#4a24a8'); shape(k, ell(0, -42, 4, 2.6), C.yellow, { w: 2.1, rim: 0 });
  shape(k, (p) => { p.moveTo(-14, -19); p.quadraticCurveTo(-2, -36, 10, -20); p.quadraticCurveTo(-2, -23, -14, -19); p.closePath(); }, C.red, { w: 2.3, rim: 0 }); tube(k, (p) => { p.moveTo(-15, -18.2); p.quadraticCurveTo(-2, -22.4, 11, -19.4); }, C.yellow, 3, { w: 3.6 });
});
const peelHat = (h) => {
  const Y = '#ffdc3a', tip = (x, y) => (q) => { q.fillStyle = '#8f5a26'; q.beginPath(); q.arc(x, y, 7, 0, TAU); q.fill(); };
  for (const s of [-1, 1]) shape(h, (p) => { p.moveTo(0, -42); p.bezierCurveTo(s * 20, -44, s * 34, -26, s * 41, -7); p.bezierCurveTo(s * 30, -8, s * 22, -14, s * 17, -22); p.quadraticCurveTo(s * 8, -28, 0, -28); p.closePath(); }, Y, { side: 1, rim: 0.16, clip: tip(s * 42, -5) });
  shape(h, (p) => { p.moveTo(-9, -40); p.quadraticCurveTo(0, -44, 9, -40); p.bezierCurveTo(13, -28, 8, -18, 2, -9); p.bezierCurveTo(-6, -16, -13, -28, -9, -40); p.closePath(); }, lite(Y, 0.25), { side: 1, rim: 0.14, clip: tip(2, -8) });
  line(h, (p) => { p.moveTo(1, -36); p.quadraticCurveTo(3, -26, 2, -17); }, 1.7, '#d19a12'); tube(h, (p) => { p.moveTo(0, -42); p.quadraticCurveTo(0, -48, 4, -50); }, '#8f5a26', 4.4, { w: 4 });
};
const mohawk = (h) => { const f = (k) => { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10 - 0.5) * 2.5, r = i % 2 ? 31 * k - Math.abs(i - 5) * 1.2 : 20 * k; p.push(Math.cos(a) * r, -21 + Math.sin(a) * r); } return poly(...p); }; shape(h, f(1.12), C.lime, { side: 1, rim: 0.16 }); shape(h, f(0.76), C.pink, { w: 0, rim: 0 }); };

function dinoFace(g, A) {
  const c = A ? RED : SASS;
  if (A) flip(g, (k) => speaker(k, -36, 34, 11.4, C.cyan, 0));
  shape(g, loop(-32, 56, -28, 36, -14, 22, 14, 22, 28, 36, 32, 56, 0, 62), c.body, { side: 1, rim: 0.2 });
  shape(g, loop(-15, 58, -14, 40, 0, 34, 14, 40, 15, 58), c.belly, { rim: 0.08 });
  if (A) waves(g, 22, -33, [18, 25.6], 0.85, 0.5, C.cyan, 2.8);
  at(g, 0, 1, 0, A ? 0.99 : 0.97, (k) => { k.scale(A ? 1 : -1, 1); crestUp(k, c, !A); });
  at(g, A ? -2 : -3, 9, 0, 1, (h) => {
    dinoSkull(h, c.body);
    const e = { iris: c.iris, w: 2.3, lidC: c.lid };
    if (A) for (const x of [-12.4, 12.4]) eye(h, x, -10, 11, { ...e, lx: 0, ly: -0.15, p: 0.42 });
    else { eye(h, -12.4, -10, 11, { ...e, lx: 0.85, ly: 0.2, p: 0.44, lid: 0.44, lidRot: 0.06 }); eye(h, 12.4, -10, 11, { ...e, lx: 0.85, ly: 0.2, p: 0.44, lid: 0.28, lidRot: -0.1 }); flip(h, (k) => line(k, (p) => { p.moveTo(-21, -15); p.lineTo(-27.6, -17.6); p.moveTo(-18.6, -18.6); p.lineTo(-24, -24); }, 2.7)); }
    wideBill(h, A ? 1 : 0, c);
  });
  if (!A) {                                                                      // talk to the hand
    at(g, 36.4, 31, 0.08, 1.04, (k) => {
      shape(k, loop(-11, 32, -7.4, 15, -8.8, 4, -6.6, -4, 0, -6, 6.6, -4, 8.8, 4, 7.4, 15, 10, 32), c.body, { side: 1, sx: 3, sy: 0, rim: 0.2 });
      for (const [r, l] of [[-1.2, 15], [-0.42, 20], [0.42, 19], [0, 22.4]]) at(k, 0, 1, r, 1, (m) => shape(m, rrect(-3.7, -l, 7.4, l, 3.7), c.body, { w: 2.3, rim: 0, clip: (q) => { q.fillStyle = c.crest; q.fillRect(-5, -l, 10, 5.4); } }));
      shape(k, ell(0, 3.4, 7.2, 7), c.body, { w: 0, rim: 0 }); line(k, (p) => { p.moveTo(-3.4, 8); p.quadraticCurveTo(-3, 2.6, 2.6, 1.4); }, 1.8, dark(c.body, 0.4));
    });
  }
}
const dinoSkull = (h, c, j = 0) => { shape(h, loop(-20, -19, -11, -27, 11, -27, 20, -19, 25, -5, 30, 8, 27, 23 + j, 13, 30 + j, -13, 30 + j, -27, 23 + j, -30, 8, -25, -5), c, { side: 1, rim: 0.2, hi: [-9, -22, 6, 2.8, -0.4, 0.45] }); flip(h, (k) => { shape(k, loop(-2.6, -7, -6, -18, -14, -22, -23, -13, -26.6, 2, -24, 13, -14, 17, -6, 12), C.face, { side: 1, sx: 2, sy: 3, rim: 0.1, w: 2.3 }); line(k, (p) => { p.moveTo(-24, 5.6); p.quadraticCurveTo(-21, 7.6, -18, 6.8); }, 1.8, C.red); }); };
const hookBill = (h) => {                                                        // three sizes up from the one on T0, same nutcracker
  shape(h, (p) => { p.moveTo(-17.4, 8); p.bezierCurveTo(-20, -2, -10, -5.6, 0, -5.6); p.bezierCurveTo(10, -5.6, 20, -2, 17.4, 8); p.bezierCurveTo(15.6, 17, 6, 13.6, 0, 26); p.bezierCurveTo(-6, 13.6, -15.6, 17, -17.4, 8); p.closePath(); }, C.beak, { side: 1, sx: 4, sy: 3, rim: 0.16, w: 2.7, hi: [-8, 1, 4.6, 2, -0.35, 0.9], clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(0, 26, 11, 11, 0, 0, TAU); q.fill(); } });
  flip(h, (m) => shape(m, ell(-4.4, -0.6, 1.8, 1.3, 0.3), INK, { w: 0, rim: 0 }));
};
function wideBill(h, open, c) {
  if (open) { shape(h, loop(-18, 9, 18, 9, 20.6, 22, 13, 35, 0, 38.4, -13, 35, -20.6, 22), C.mouth, { rim: 0, w: 2.6 }); shape(h, ell(0, 30, 10.4, 6), C.tongue, { w: 2.1, rim: 0 }); shape(h, (p) => { p.moveTo(-17.6, 29); p.quadraticCurveTo(0, 39.6, 17.6, 29); p.quadraticCurveTo(12, 40.6, 0, 41); p.quadraticCurveTo(-12, 40.6, -17.6, 29); p.closePath(); }, C.tip, { w: 2.4, rim: 0 }); }
  else { shape(h, loop(-14.6, 15, 14.6, 15, 14, 23, 6, 28.4, 0, 27, -6, 28.4, -14, 23), c.crest, { side: 1, sx: 2, sy: 2, rim: 0.18, w: 2.5, hi: [-7.4, 24, 3, 1.3, 0.5, 0.7] }); line(h, (p) => { p.moveTo(14.6, 15.6); p.quadraticCurveTo(21, 15, 23, 10); }, 2.4); }
  hookBill(h);
}
function crestUp(k, c, punk) {
  const P = [-2, -6, -18, -42, 8, -53.6, 23, -31.6], W = (t) => 7 + 6.4 * Math.max(0, (t - 0.7) / 0.3) ** 2, [x, y] = bez(P, 1), [u, v] = bez(P, 0.97), r = Math.atan2(y - v, x - u);
  if (punk) for (const [t, s] of [[0.17, 1], [0.29, 1.1], [0.41, 1.04]]) { const [x0, y0] = bez(P, t), [x1, y1] = bez(P, t + 0.02), q = Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2; at(k, x0, y0, q, 1, (m) => shape(m, poly(3, -6.4 * s, 3 + 14.4 * s, 1.5, 3, 6.4 * s), c.spike, { w: 2.5, rim: 0 })); }
  shape(k, pipe(P, W, 0, 1, 28), c.crest, { side: 1, rim: 0.18, w: 2.8, clip: (q) => { q.fillStyle = c.band; for (const t of [0.3, 0.5, 0.7]) { q.beginPath(); pipe(P, () => 16, t, t + 0.07, 3)(q); q.fill(); } } });
  shape(k, ell(x, y, 6, 14, r), c.bell, { w: 2.8, rim: 0 }); shape(k, ell(x + 0.6, y + 0.8, 3.6, 9.6, r), '#2f2845', { w: 0, rim: 0 });
}
function chamberFace(g) {                                                       // says it louder. and louder. and louder
  glow(g, 0, 0, 60, '#fff06a', 0.95);
  const B = [[-37, 7, C.lime], [37, 7, '#ff9a2b'], [-29, -23.6, C.cyan], [29, -23.6, C.yellow], [0, -33.6, C.pink]];
  for (const [x, y, c] of B) tube(g, (p) => { p.moveTo(0, 0); p.lineTo(x, y); }, c, 9);
  for (const [x, y, c] of B) { shape(g, ell(x, y, 12.4), c, { side: 1, sx: 3, sy: 3, rim: 0.16 }); shape(g, ell(x, y + 3.2, 7.6, 6.6), '#2f2845', { w: 1.8, rim: 0 }); shape(g, ell(x, y + 6.6, 4.6, 2.6), C.tongue, { w: 0, rim: 0 }); for (const s of [-4.8, 4.8]) eye(g, x + s, y - 9.8, 4.6, { lx: 0, ly: 0.3, p: 0.5, w: 1.7 }); }
  shape(g, loop(-30, 56, -26, 38, -14, 26, 14, 26, 26, 38, 30, 56, 0, 62), C.red, { side: 1, rim: 0.2 });
  at(g, 0, 4, 0, 1, (h) => {
    dinoSkull(h, C.red, 13);
    shape(h, loop(-19, 9, 19, 9, 23, 24, 15, 39, 0, 42.6, -15, 39, -23, 24), C.mouth, { w: 2.7, rim: 0.3, rimW: 4 });
    at(h, 0, 31.6, 0, 0.42, (k) => { shape(k, loop(-25, 26, -23, 2, -21, -18, -10, -29, 10, -29, 21, -18, 23, 2, 25, 26), C.red, { w: 5, rim: 0 }); for (const x of [-10.6, 10.6]) eye(k, x, -8, 10, { lx: 0, ly: 0, p: 0.5, w: 4 }); shape(k, ell(0, 14, 9, 9), C.mouth, { w: 4.4, rim: 0 }); shape(k, loop(-9, 7, 0, -1, 9, 7, 0, 15), C.beak, { w: 4.4, rim: 0 }); });
    for (const x of [-12.4, 12.4]) eye(h, x, -10, 11.4, { iris: C.iris, lx: 0, ly: 0, p: 0.28, w: 2.3 });
    at(h, 0, 0, 0, 1, (k) => { k.scale(1, 0.8); hookBill(k); });
  });
}
