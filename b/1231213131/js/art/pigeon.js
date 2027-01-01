// Pigeon: plump, blue-grey, shimmering neck, two googly orange eyes that never agree.
// Weapon: whatever it ate last. Attack pose = the big strain (one eye shut, one eye bulging).
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, glow, dark, lite, star, rrect, alpha, INK, TAU } from './kit.js';

const C = {
  body: '#8ea6d6', wing: '#bccbea', bar: '#39426a', tip: '#5e70a4', tail: '#7f94c6', head: '#6d86bd',
  green: '#1fc58d', purple: '#a75ce8', beak: '#ff9f78', cere: '#fffaf0', foot: '#ff7f8c', eye: '#ff8a1c',
  goo: '#a9e82c', gooD: '#5f9f16', puff: '#d8f58c', brick: '#dd5a41', steel: '#a4b0c8', steelD: '#66728f',
  haz: '#ffcf33', navy: '#2f57c4', bag: '#a8683a', paper: '#fffaf0',
};

// ---------------------------------------------------------------- props
const lump = (x, y, r, k = 0) => loop(...[1, 0.95, 1.03, 0.94, 1.02, 0.96, 1.04, 0.95, 1.01].flatMap((q, i) => [x + Math.cos((i / 9) * TAU + k) * r * q, y + Math.sin((i / 9) * TAU + k) * r * q]));
function pile(g, x, y, r, c = C.goo) {                                                        // soft-serve seen from above
  shape(g, lump(x, y, r), c, { w: 2.2, rim: 0.16, rimW: r * 0.22 });
  if (r > 4) shape(g, lump(x + r * 0.1, y - r * 0.06, r * 0.62, 1), lite(c, 0.25), { w: 1.5, rim: 0, ink: dark(c, 0.45) });
  shape(g, ell(x + r * 0.2, y - r * 0.12, r * 0.27), lite(c, 0.75), { w: r > 4 ? 1.3 : 0, rim: 0, ink: dark(c, 0.45) });
}
function swirl(g, x, y, s, c = C.goo) {                                                       // the same thing from the side, for portraits
  at(g, x, y, 0, s, (k) => {
    shape(k, loop(-15, 3, -13, -4, 0, -7, 13, -4, 15, 3, 9, 8, -9, 8), c, { side: 1, sx: 3, sy: 2, rim: 0.16, w: 2.6 });
    shape(k, loop(-10.5, -5, -9, -11, 0, -13, 9, -11, 10.5, -5, 6, -1.6, -6, -1.6), c, { side: 1, sx: 3, sy: 2, rim: 0.16, w: 2.6, hi: [-4, -9, 3, 1.4, -0.2, 0.7] });
    shape(k, (p) => { p.moveTo(-6.6, -11); p.quadraticCurveTo(-7, -17, 0, -17.6); p.quadraticCurveTo(4.6, -19, 2.4, -24); p.quadraticCurveTo(10, -19, 6.6, -11); p.quadraticCurveTo(0, -8, -6.6, -11); p.closePath(); }, c, { side: 1, sx: 3, sy: 2, rim: 0.16, w: 2.6 });
  });
}
function cloud(g, x, y, s, c = C.puff) {                                                      // cartoon puff, no hard edge direction
  at(g, x, y, 0, s, (k) => {
    const p = (q) => { for (const [a, b, r] of [[0, 0, 6.4], [6.6, 1.2, 4.7], [-6.4, 1.8, 5], [2.4, -4.6, 4.8], [-3.6, -3.8, 4.4], [1.6, 4.4, 4.6]]) { q.moveTo(a + r, b); q.arc(a, b, r, 0, TAU); } };
    line(k, p, 4.6 / s); k.beginPath(); p(k); k.fillStyle = c; k.fill();
    k.beginPath(); k.arc(1, -2, 4.6, 0, TAU); k.fillStyle = alpha('#fffdf0', 0.55); k.fill();
  });
}
const stink = (g, x, y, len, c = '#a4ee25', w = 2.8) => { const p = (q) => { q.moveTo(x, y); q.bezierCurveTo(x - len * 0.2, y - 6, x - len * 0.3, y - 5, x - len * 0.5, y); q.bezierCurveTo(x - len * 0.7, y + 5, x - len * 0.8, y + 5, x - len, y); }; line(g, p, w + 3); line(g, p, w, c); };
const hazard = (x, y, w, h, n = 3) => (q) => { q.fillStyle = '#2b2333'; for (let i = 0; i < n; i++) { const a = x + (i + 0.35) * (w / n), b = (w / n) * 0.46; q.beginPath(); q.moveTo(a, y); q.lineTo(a + b, y); q.lineTo(a + b - h * 0.35, y + h); q.lineTo(a - h * 0.35, y + h); q.fill(); } };
const envelope = (g, x, y, s, rot) => at(g, x, y, rot, s, (k) => {
  shape(k, rrect(-10, -7, 20, 14, 1.8), C.paper, { w: 2.2, rim: 0, clip: (q) => { for (let i = 0; i < 5; i++) for (const y0 of [-7, 4]) { q.fillStyle = (i + (y0 > 0)) % 2 ? '#3f74e0' : '#ef4056'; q.fillRect(-9.6 + i * 4.3, y0, 2.8, 3); } } });
  line(k, (p) => { p.moveTo(-8, -3); p.lineTo(0, 2); p.lineTo(8, -3); }, 1.7, '#6d5f78');
  shape(k, ell(0, 1.6, 2.8), '#ef4056', { w: 1.5, rim: 0 });
});

// ---------------------------------------------------------------- top-down pieces
// tapered limb along a cubic curve P (8 numbers), used for bendy necks and tails
const bez = (P, t) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * P[0] + b * P[2] + c * P[4] + d * P[6], a * P[1] + b * P[3] + c * P[5] + d * P[7]]; };
const limb = (P, w0, w1, t0 = 0, t1 = 1, n = 12) => (g) => {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n, [x, y] = bez(P, t), [ax, ay] = bez(P, t - 0.01), [bx, by] = bez(P, t + 0.01), l = Math.hypot(bx - ax, by - ay) || 1, w = w0 + (w1 - w0) * t, nx = (-(by - ay) / l) * w, ny = ((bx - ax) / l) * w; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }
  [...L, ...R].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
};
function shimmer(g, P, w0, w1, cols, base) {                                                  // iridescent rings around a dinosaur neck
  shape(g, limb(P, w0, w1), base, { rimW: 2.6, rim: 0.16, clip: (q) => { const n = cols.length; cols.forEach((c, i) => { q.fillStyle = c; q.beginPath(); limb(P, w0 + 2, w1 + 2, 0.2 + (i * 0.62) / n, 0.2 + ((i + 1) * 0.62) / n, 4)(q); q.fill(); }); } });
}
function tail(g, x, len, spread) {
  for (const i of [0, 4, 1, 3, 2]) at(g, x, 0, Math.PI + (i / 4 - 0.5) * spread, 1, (k) => shape(k, (p) => { p.moveTo(0, -3); p.lineTo(len * 0.88, -5.6); p.quadraticCurveTo(len * 1.08, 0, len * 0.88, 5.6); p.lineTo(0, 3); p.closePath(); }, C.tail, { rim: 0.1, rimW: 2.2, w: 2.2, clip: (q) => { q.fillStyle = C.bar; q.fillRect(len * 0.66, -9, len * 0.2, 18); } }));
}
function barWing(g, x, y, rot, s = 1, c = C.wing, tip = C.tip, bar = C.bar) {              // long wing with the two dark pigeon bars
  at(g, x, y, rot, s, (k) => {
    shape(k, loop(-8, -2, -20, -4.6, -32, -2.4, -35, 1.6, -27, 5.6, -14, 8), tip, { rim: 0.12, rimW: 2.5, w: 2.2 });
    shape(k, loop(6, -1, 0, -7.6, -13, -8.6, -24, -4.4, -26.5, 0.8, -18, 7, -6, 9, 4, 6), c, { rim: 0.13, rimW: 3, hi: [-1, -2, 4.6, 3, 0.2, 0.55], clip: (q) => { q.strokeStyle = bar; q.lineWidth = 3.8; for (const d of [-10.5, -18.5]) { q.beginPath(); q.moveTo(d + 3, -12); q.quadraticCurveTo(d - 4, 0, d + 3, 12); q.stroke(); } } });
  });
}
function squeezed(g, x, y, r, c) {                                                          // an eye shut so hard it folds (+y side of the head)
  shape(g, loop(x - r * 1.05, y + r * 0.2, x - r * 0.4, y - r * 0.62, x + r * 0.5, y - r * 0.6, x + r * 1.05, y + r * 0.25, x + r * 0.2, y + r * 0.72, x - r * 0.5, y + r * 0.7), lite(c, 0.3), { w: 2, rim: 0 });
  line(g, (p) => { p.moveTo(x - r * 0.72, y + r * 0.4); p.lineTo(x + r * 0.05, y - r * 0.28); p.lineTo(x + r * 0.78, y + r * 0.42); }, 2.3);
}

export const pigeon = {
  parts: {
    under(g, o) {
      mirror(g, (k) => tube(k, (p) => { p.moveTo(4, 10); p.lineTo(14.5, 18.5); }, C.foot, 3.2, { w: 3.4 }));    // feet
      if (o.atk > 0.3 && o.spec !== 0) { mirror(g, (k) => line(k, (p) => { p.moveTo(-31, 11); p.lineTo(-38, 15); }, 2.6, C.gooD)); pile(g, -33.5 - o.atk * 3, 0, 7.6); }   // plop
      tail(g, -11, 25 - o.atk * 7, 0.95 + o.atk * 0.8);                                                     // tail flicks up and spreads
      if (o.tier === 2) for (const [x, y, l] of [[-25, -12, 15], [-25, 12, 15]]) stink(g, x, y + o.t * 4 - 1, l);
    },
    body(g, o) {
      const a = o.atk, f = -o.t * 0.1 - a * 0.5;                                                            // wings flare out while it pushes
      shape(g, loop(19, 0, 13, 13.5, -2, 17.5, -14, 12, -20, 0, -14, -12, -2, -17.5, 13, -13.5), C.body, { hi: [-10, 0, 7, 4, 0, 0.3], rimW: 5 });
      mirror(g, (k) => barWing(k, 9, 13.5, 0.1 + f));
      if (o.tier === 1) {                                                                                   // T1: sack of bran flakes
        at(g, -8.5, 0, 0.55, 1, (k) => {
          shape(k, loop(8, 0, 5, 7.4, -3, 8.6, -9.5, 5, -10, -5, -3, -8.6, 5, -7.4), '#e2aa63', { w: 2.4, hi: [-3, -4, 3.6, 1.8, 0.2, 0.5], rimW: 3 });
          shape(k, loop(7, -2.6, 13.5, -5.6, 12, 0, 13.5, 5.6, 7, 2.6), '#e2aa63', { w: 2.2, rim: 0 }); line(k, (p) => { p.moveTo(7.6, -3.6); p.lineTo(7.6, 3.6); }, 3.4); line(k, (p) => { p.moveTo(7.6, -3.2); p.lineTo(7.6, 3.2); }, 2, '#ff4a55');
        });
        for (const [x, y, r] of [[-20, 8, 0.6], [-13.5, 12.4, -0.3], [-18, -9.5, 0.9]]) shape(g, ell(x, y, 3.7, 2.6, r), '#ffc14d', { w: 1.9, rim: 0 });
      }
      if (o.tier === 2) at(g, -9, 0, -0.95, 1, (k) => {                                                     // T2: half a burrito, filling included
        shape(k, lump(11, 0, 7.6, 0.3), '#6fce1f', { w: 2.2, rim: 0 }); for (const [x, y, c] of [[14, -3.4, '#ff4a40'], [15.4, 2.4, '#ff4a40'], [11.6, 5, '#8a4f28']]) shape(k, ell(x, y, 2.4), c, { w: 1.3, rim: 0 });
        shape(k, rrect(-15, -7.4, 25, 14.8, 6), '#ffe2a0', { hi: [-1, -3.8, 8, 1.6, 0, 0.7], rimW: 3, clip: (q) => { q.fillStyle = '#d6914a'; for (const [x, y] of [[-1, 2], [5, -1], [4, 5]]) { q.beginPath(); q.ellipse(x, y, 2.7, 1.8, 0.5, 0, TAU); q.fill(); } } });
        shape(k, rrect(-16.5, -8.2, 11.5, 16.4, 4), '#cfdaec', { w: 2.2, rim: 0.12, rimW: 2, hi: [-11.5, -3.4, 3, 1.6, 0, 0.9] });
      });
      if (o.spec === 0) {                                                                                   // A: the factory
        tube(g, (p) => { p.moveTo(-12, 0); p.lineTo(-31, 0); }, C.steel, 7, { hi: 1 });
        if (a > 0.3) pile(g, -38.4, 0, 6.4); else shape(g, lump(-37, 0, 4.8), C.goo, { w: 2, rim: 0 });
        shape(g, rrect(-36.5, -7, 6.5, 14, 2), C.steelD, { w: 2.2, rim: 0 });
        if (o.tier >= 4) mirror(g, (k) => { shape(k, rrect(-20, 10.5, 27, 13, 4), C.haz, { rim: 0.12, rimW: 2.5, hi: [-6, 13.4, 10, 1.3, 0, 0.6], clip: hazard(-20, 10, 27, 14, 3) }); shape(k, lump(8, 17, 4.6), C.goo, { w: 2, rim: 0 }); });     // T4: leaking barrels
        shape(g, rrect(-22, -10.6, 23, 21.2, 3), C.brick, { rimW: 3, clip: (q) => { q.fillStyle = dark(C.brick, 0.32); for (const y of [-5, 0.6, 6]) q.fillRect(-23, y, 26, 1.7); for (const [x, y] of [[-9, -11], [-16, -4], [-4, -4], [-9, 1], [-16, 7], [-4, 7]]) q.fillRect(x, y, 1.7, 5); } });
        shape(g, ell(-13, 0, 6.8), '#fff3dc', { w: 2.4, rim: 0 }); shape(g, ell(-13, 0, 4.1), '#2b2333', { w: 0, rim: 0 }); shape(g, ell(-13, 0, 2.8), C.goo, { w: 0, rim: 0 });
        cloud(g, -20 - o.t * 4 - a * 4, -9 - a * 5 - o.t * 2, 0.62 + a * 0.4); if (a > 0.3) cloud(g, -24, 13, 0.8);
      }
      if (o.spec === 1) {                                                                                   // B: air mail
        if (o.tier < 4) {
          const st = (p) => { p.moveTo(10, -15); p.quadraticCurveTo(-4, -8, -16, 13); }; line(g, st, 7.4); line(g, st, 4, '#6b3f22');
          shape(g, rrect(-21, -8, 21, 19, 4), C.bag, { rimW: 3 }); envelope(g, -10 - a * 3, -4 - a * 3, 1, -0.32);
          shape(g, (p) => { p.moveTo(-21, 4); p.lineTo(0, 4); p.lineTo(-1, 11.4); p.quadraticCurveTo(-10.5, 14, -20, 11.4); p.closePath(); }, dark(C.bag, 0.1), { w: 2.2, rim: 0 }); shape(g, rrect(-13, 2, 5.4, 5.6, 1.2), C.haz, { w: 1.7, rim: 0 });
        } else {
          mirror(g, (k) => tube(k, (p) => { p.moveTo(-2, 5); p.quadraticCurveTo(8, 14, 15, 9); }, '#4c5474', 3.6, { w: 3.6 }));
          shape(g, rrect(-24, -9, 25, 18, 8), C.goo, { hi: [-10, -4.8, 9, 1.8, 0, 0.8], rimW: 3.6 }); shape(g, rrect(-15.5, -9.8, 7.4, 19.6, 2), C.haz, { w: 2.1, rim: 0, clip: (q) => { q.fillStyle = '#2b2333'; for (let i = 0; i < 3; i++) { q.beginPath(); q.moveTo(-16, -8.4 + i * 6.6); q.lineTo(-8, -10.4 + i * 6.6); q.lineTo(-8, -7.2 + i * 6.6); q.lineTo(-16, -5.2 + i * 6.6); q.fill(); } } });
          shape(g, rrect(-28.5, -4, 5, 8, 2), C.steel, { w: 2, rim: 0 });
          cloud(g, -28 - a * 4, -9 - o.t * 3 - a * 5, 0.72 + a * 0.35); cloud(g, -29.4 - a, 10 + o.t * 3 + a * 4, 0.9 + a * 0.22);
        }
      }
    },
    head(g, o) {
      const a = o.atk, mask = o.spec === 1 && o.tier >= 4;
      at(g, o.t * 3 + a * 4, 0, 0, 1, (k) => {                                                            // a pigeon bobs even while thinking
        shape(k, loop(20, 0, 16, 10.6, 9, 12.4, 2 - a * 3, 9, -0.5 - a * 5, 0, 2 - a * 3, -9, 9, -12.4, 16, -10.6), C.green, { rimW: 2.6, rim: 0.14, clip: (q) => { q.strokeStyle = C.purple; q.lineWidth = 4.4; for (const d of [0, 9]) { q.beginPath(); q.arc(20, 0, 14 + d, 0, TAU); q.stroke(); } } });     // the shimmering neck
        if (!mask) {
          shape(k, (p) => { p.moveTo(27.4, -6.6); p.quadraticCurveTo(36, -6, 39.6, 0); p.quadraticCurveTo(36, 6, 27.4, 6.6); p.closePath(); }, C.beak, { w: 2.1, rim: 0 });
          if (a > 0.3) shape(k, loop(38.4, 0, 35.6, 2.8, 31, 1.8, 31, -1.8, 35.6, -2.8), '#8a2540', { w: 1.3, rim: 0 });
          else line(k, (p) => { p.moveTo(33, 0); p.lineTo(38, 0); }, 1.3, '#a8513f');
        }
        shape(k, ell(19.5, 0, 11.8, 11.4), C.head, { hi: [14, -4, 4, 2.4, 0.3, 0.35], rimW: 4 });
        if (o.tier === 2) mirror(k, (m) => shape(m, ell(13.6, 9.4, 5.2, 3.8, 0.2), C.goo, { w: 1.9, rim: 0 }));    // queasy cheeks
        if (o.spec === 0 && o.tier >= 4) {                                                                    // hard hat
          shape(k, ell(15, 0, 13, 12.6), dark(C.haz, 0.12), { rim: 0 }); shape(k, ell(13.6, 0, 9.4, 9), C.haz, { w: 1.8, hi: [11, -4.6, 4, 1.8, 0.2, 0.75], rimW: 2 }); shape(k, rrect(4.4, -2.4, 18, 4.8, 2.3), lite(C.haz, 0.6), { w: 1.7, rim: 0 });
        }
        if (o.spec === 1) {                                                                                   // postal cap
          shape(k, ell(13.5, 0, 11.6, 12), C.navy, { hi: [7.6, -5, 3.4, 2, 0.3, 0.4], rimW: 3 }); line(k, (p) => p.arc(9, 0, 13.4, -0.92, 0.92), 3.4, '#ef4056');
          shape(k, poly(20, 0, 6.6, -7.2, 9.6, 0, 6.6, 7.2), C.paper, { w: 1.9, rim: 0 }); line(k, (p) => { p.moveTo(9.6, 0); p.lineTo(18.4, 0); }, 1.7, '#8d7f98');
        }
        if (mask) {                                                                                           // gas mask, still delivering
          shape(k, loop(34, 0, 32, 8, 25, 13, 20.5, 10, 23, 0, 20.5, -10, 25, -13, 32, -8), '#4a5272', { w: 2.4, rim: 0 });
          shape(k, rrect(30, -6.4, 9, 12.8, 3), C.steel, { w: 2.2, rim: 0.1, rimW: 2 }); for (const y of [-2.8, 0.1, 3]) line(k, (p) => { p.moveTo(34, y); p.lineTo(36.8, y); }, 1.6, '#3b4260');
        } else mirror(k, (m) => shape(m, ell(28.6, 2.7, 3.3, 2.8, 0.3), C.cere, { w: 1.7, rim: 0 }));          // white nose bumps
        const ex = 24, W = mask ? '#e4ff8a' : '#ffffff';
        if (a > 0.3) { squeezed(k, ex, 7.6, 6, mask ? C.goo : C.head); eye(k, ex + 0.6, -7.6, 7, { lx: 0.35, ly: 0.1, iris: C.eye, p: 0.24, white: W }); }
        else { eye(k, ex, 7.4, 6.2, { lx: 0.75, ly: 0.5, iris: C.eye, p: 0.4, white: W }); eye(k, ex - 0.4, -7.2, 5.4, { lx: -0.2, ly: -0.75, iris: C.eye, p: 0.42, white: W }); }
        if (mask) mirror(k, (m) => line(m, (p) => p.arc(ex, 7.4, 7.4, 0, TAU), 2.4, '#2f3657'));
      });
    },
    over() {},
  },
  dino(g, o) {                                                                                             // tier 5: a very long, very dim sauropod
    const A = o.spec !== 1, M = !!o.mega, a = o.atk, sw = (o.t - 0.25) * 12;
    const c = M ? { body: '#7350e0', dk: '#40269a', spot: '#c6ff3a' } : A ? { body: '#7391d4', dk: '#46609f', spot: C.goo } : { body: '#a566e6', dk: '#6c37ad', spot: '#ffec3d' };
    at(g, 0, 0, 0, M ? 1.36 : 1, (k) => {
      if (M) glow(k, 0, 0, 62, '#f6ff4a', 0.9);
      const T = [-10, 0, -26, 4, -34, -10 - sw * 0.6, -49, sw * 0.9 - 2];                                  // bendy tail, pigeon feathers on the end
      if (!M) for (const i of [0, 2, 1]) at(k, -46, sw * 0.9 - 2, Math.PI + (i - 1) * 0.55, 1, (t) => shape(t, (p) => { p.moveTo(-4, -3); p.lineTo(10.5, -4.8); p.quadraticCurveTo(15, 0, 10.5, 4.8); p.lineTo(-4, 3); p.closePath(); }, C.tail, { w: 2.2, rim: 0, clip: (q) => { q.fillStyle = C.bar; q.fillRect(6, -8, 4, 16); } }));
      shape(k, limb(T, 15, 3.4), c.body, { rimW: 4, clip: (q) => { if (A && !M) return; q.fillStyle = c.spot; q.beginPath(); limb(T, 6, 1.8)(q); q.fill(); } });
      mirror(k, (m) => { for (const x of [11, -12]) { shape(m, loop(x - 6, 10, x - 6, 18, x, 22.5, x + 6, 19, x + 6, 10), c.body, { rimW: 3 }); for (let i = 0; i < 3; i++) shape(m, ell(x + 5.4 - i * 4, 19.2 + i * 1.4, 2.4, 1.9, 0.5), M ? C.haz : '#fff3dc', { w: 1.7, rim: 0 }); } });      // stumpy legs, neat toenails
      shape(k, loop(19, 0, 12, 13, -1, 17, -14, 14.5, -21, 0, -14, -14.5, -1, -17, 12, -13), c.body, { rimW: 4.6, clip: (q) => { if (A && !M) return; q.fillStyle = c.spot; q.fillRect(-26, -6, 50, 12); } });     // B wears a skunk stripe
      if (!M) mirror(k, (m) => barWing(m, 9, 13.5, -0.5 - a * 0.5 - o.t * 0.14, 0.56, lite(c.body, 0.5), c.dk));                                   // far too small to fly
      if (M) return mega(k, o, c, sw);
      const N = a > 0.3 ? [9, 0, 22, 0, 32, 0, 41.4, 0] : [9, 0, 24, -15 + sw, 26, 15 + sw, 40, 3 - sw * 0.6];                                // S-bend at rest, bolt straight when it pushes
      shimmer(k, N, 10.5, 5.4, A ? [C.green, C.purple, C.green, C.purple] : [C.green, '#ff7ad9', C.green, '#ff7ad9'], c.body);
      if (A) at(k, -a * 3, 0, 0, 1, (m) => {                                                                                                // the dump bed
        shape(m, rrect(-24, -12.6, 30, 25.2, 3.5), C.haz, { rim: 0.12, rimW: 1.6 }); mirror(m, (q) => { for (const x of [-20, -10, 0]) shape(q, rrect(x - 1.8, 9.2, 3.6, 6, 1.2), '#e39a1c', { w: 1.8, rim: 0 }); });
        shape(m, rrect(-20.4, -9, 22.8, 18, 2), '#4a3a2a', { w: 2, rim: 0 });
        pile(m, -16.4, 4.4, 5.6); pile(m, -2, -4.2, 5.6); pile(m, -9, 0.4, 10); if (a > 0.3) { pile(m, -31, 8, 5.4); pile(m, -29, -9, 4.4); }
      });
      else {                                                                                                                               // stink vents
        shape(k, ell(-3, 0, 8.6), c.dk, { w: 2.3, rim: 0 }); shape(k, ell(-3, 0, 5.4), '#241433', { w: 0, rim: 0 }); cloud(k, -4 - o.t * 3, -1, 0.62 + a * 0.35, '#fff17a');
        cloud(k, -22 - a * 5, -14 - a * 3 - o.t * 3, 0.95 + a * 0.35, '#fff17a'); cloud(k, -26 - a * 5, 13 + a * 4 + o.t * 3, 0.8 + a * 0.45, '#fff17a');
      }
      dinoHead(k, N[6] + 2, N[7], a, c, A ? 'hat' : 'cap');
    });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return dinoFace(g, o);
    const mask = B && T >= 4;
    if (A) {                                                                                                // factory on the back, puffing away
      shape(g, (p) => { p.moveTo(27, 10); p.lineTo(29, -36); p.lineTo(42, -36); p.lineTo(45, 10); p.closePath(); }, C.brick, { side: 1, rim: 0.2 }); shape(g, rrect(25.6, -40, 20, 8, 2), '#fff3dc', { rim: 0 });
      shape(g, poly(12, 60, 12, 6, 24, -6, 24, 6, 37, -6, 37, 6, 52, -8, 52, 60), C.brick, { side: 1, rim: 0.2 }); line(g, (p) => { p.moveTo(31, -20); p.lineTo(37, -20); p.moveTo(36, -26); p.lineTo(42, -26); }, 1.9, dark(C.brick, 0.4));
      cloud(g, 37, -43, 1.2);
    }
    shape(g, loop(-37, 56, -35, 32, -18, 17, 18, 17, 35, 32, 37, 56, 0, 62), C.body, { side: 1, rim: 0.2 });
    flip(g, (k) => { shape(k, loop(-25, 26, -40, 34, -41, 54, -27, 58, -21, 42), C.wing, { side: 1, rim: 0.16, clip: (q) => { q.strokeStyle = C.bar; q.lineWidth = 4; for (const y of [40, 48]) { q.beginPath(); q.moveTo(-44, y - 2); q.quadraticCurveTo(-32, y + 5, -20, y - 1); q.stroke(); } } }); });
    if (B && !mask) { const st = (p) => { p.moveTo(-26, 16); p.quadraticCurveTo(0, 48, 30, 58); }; line(g, st, 9.4); line(g, st, 5.4, '#7d4a29'); }
    shape(g, loop(-19, 6, -24, 24, -15, 34, 0, 38, 15, 34, 24, 24, 19, 6), C.green, { side: 1, rim: 0.18, clip: (q) => { q.strokeStyle = C.purple; q.lineWidth = 6; for (const r of [31, 42]) { q.beginPath(); q.arc(0, -6, r, 0.2, 2.94); q.stroke(); } } });     // shimmer neck
    if (T === 1) {
      shape(g, loop(-15, 56, -17, 39, -13, 33, 13, 33, 17, 39, 15, 56), '#e2aa63', { side: 1, rim: 0.2 }); for (const [x, y, r] of [[-9, 32, 0.4], [9, 31, -0.5], [0, 28.6, 0.1]]) shape(g, ell(x, y, 6.6, 4.4, r), '#ffc14d', { w: 2, rim: 0.12, rimW: 1.6 });
      shape(g, rrect(-17, 34, 34, 7, 3), '#f3c88b', { w: 2.2, rim: 0 });
    }
    if (T === 2) at(g, 5, 42, -0.3, 0.92, (k) => { shape(k, lump(-16, 0, 9.4, 0.4), '#6fce1f', { w: 2.2, rim: 0 }); for (const [x, y, q] of [[-20, -4, '#ff4a40'], [-21, 4, '#ff4a40'], [-16, 7, '#8a4f28']]) shape(k, ell(x, y, 3), q, { w: 1.5, rim: 0 }); shape(k, rrect(-13, -9.6, 34, 19.2, 8), '#ffe2a0', { side: 1, sx: 3, sy: 4, rim: 0.18, clip: (q) => { q.fillStyle = '#d6914a'; for (const [x, y] of [[-5, -3], [4, 4], [-3, 6]]) { q.beginPath(); q.ellipse(x, y, 3.4, 2.2, 0.5, 0, TAU); q.fill(); } } }); shape(k, rrect(8, -10.8, 17, 21.6, 5), '#cfdaec', { w: 2.4, side: 1, sx: 3, sy: 4, rim: 0.18 }); });
    if (T === 2) { stinkUp(g, -40, 10, 26); stinkUp(g, 40, 4, 26); }
    if (A && T >= 4) flip(g, (k) => { shape(k, rrect(-47, 22, 24, 34, 5), C.haz, { side: 1, rim: 0.16, clip: hazard(-48, 30, 28, 12, 3) }); shape(k, (p) => { p.moveTo(-47, 27); p.lineTo(-47, 23); p.quadraticCurveTo(-35, 17, -23, 23); p.lineTo(-23, 30); p.quadraticCurveTo(-26, 34, -28, 28); p.quadraticCurveTo(-32, 27, -34, 34); p.quadraticCurveTo(-38, 40, -40, 28); p.closePath(); }, C.goo, { w: 2.4, rim: 0 }); });
    if (mask) flip(g, (k) => tube(k, (p) => { p.moveTo(-9, 14); p.bezierCurveTo(-26, 26, -30, 34, -24, 54); }, '#5b6588', 5.4));
    if (A && T < 4) { shape(g, ell(0, 44, 10), C.steelD, { rim: 0 }); shape(g, ell(0, 44, 7), '#fffdf4', { w: 1.6, rim: 0 }); line(g, (p) => p.arc(0, 44, 4.9, -0.9, 0.75), 3, '#ff4a40'); line(g, (p) => { p.moveTo(0, 44); p.lineTo(4.6, 41); }, 2.2); }     // pressure: rising
    // head: round, simple, nobody home
    tube(g, (p) => { p.moveTo(3, -31); p.quadraticCurveTo(5, -38, 11, -38.5); p.moveTo(-1, -31); p.quadraticCurveTo(-3, -40, 4, -45); }, lite(C.head, 0.2), 2.6, { w: 4.4 });
    shape(g, loop(-26, -4, -21, -26, 0, -35, 21, -26, 26, -4, 18, 12, 0, 17, -18, 12), C.head, { side: 1, rim: 0.18, hi: [-11, -23, 7, 4, -0.5, 0.4] });
    if (T === 2) flip(g, (k) => shape(k, loop(-29, 3, -22, -4, -13, 2, -14, 11, -22, 14, -28, 10), C.goo, { w: 2.2, rim: 0.12, rimW: 2, hi: [-23, 2, 3, 1.6, -0.4, 0.7] }));
    if (B) {
      shape(g, (p) => { p.moveTo(-27, -15); p.bezierCurveTo(-36, -36, -20, -45, 0, -45); p.bezierCurveTo(20, -45, 36, -36, 27, -15); p.quadraticCurveTo(0, -25, -27, -15); p.closePath(); }, C.navy, { side: 1, rim: 0.2, hi: [-14, -37, 9, 3, -0.2, 0.35] });
      shape(g, (p) => { p.moveTo(-27, -15); p.quadraticCurveTo(0, -25, 27, -15); p.lineTo(27, -21); p.quadraticCurveTo(0, -31, -27, -21); p.closePath(); }, '#ef4056', { w: 2.2, rim: 0 });
      shape(g, poly(0, -44, 8, -28, 0, -32, -8, -28), C.paper, { w: 2, rim: 0 });
      if (!mask) shape(g, (p) => { p.moveTo(-26, -14); p.quadraticCurveTo(0, -25, 26, -14); p.quadraticCurveTo(20, -8, 0, -13.6); p.quadraticCurveTo(-20, -8, -26, -14); p.closePath(); }, '#1f2746', { w: 2.2, rim: 0, hi: [-10, -16, 7, 1.4, -0.15, 0.45] });
    }
    const W = mask ? '#e4ff8a' : '#ffffff';
    if (mask) { shape(g, loop(-27, -6, -14, -20, 14, -20, 27, -6, 22, 14, 0, 22, -22, 14), '#4a5272', { side: 1, rim: 0.2 }); flip(g, (k) => { shape(k, ell(-12, -5, 13.4), '#39415f', { w: 2.4, rim: 0 }); }); }
    if (T === 2) { eye(g, -11.5, -8, 11, { lx: 0.5, ly: 0.7, iris: C.eye, p: 0.2 }); eye(g, 11.5, -9, 9.6, { lx: -0.4, ly: 0.7, iris: C.eye, p: 0.2 }); flip(g, (k) => line(k, (p) => { p.moveTo(-22, -21); p.quadraticCurveTo(-14, -25, -7, -23.6); }, 2.8)); }
    else { eye(g, -12, B ? -4 : -7, 11.4, { lx: -0.55, ly: 0.65, iris: C.eye, p: 0.4, white: W }); eye(g, 12, B ? -5 : -9, 9.6, { lx: 0.55, ly: -0.7, iris: C.eye, p: 0.42, white: W }); }
    if (mask) { shape(g, rrect(-9.6, 7, 19.2, 17, 5), C.steel, { side: 1, sx: 3, sy: 3, rim: 0.2 }); for (const y of [12, 16, 20]) line(g, (p) => { p.moveTo(-5, y); p.lineTo(5, y); }, 2, '#3b4260'); cloud(g, -36, 42, 1.25); cloud(g, 37, 45, 1.05); return; }
    if (B) at(g, 0, 26, -0.12, 1.75, (k) => envelope(k, 0, 0, 1, 0));
    shape(g, loop(-5.6, 10, -3, 19, 0, 21, 3, 19, 5.6, 10), '#e8795f', { w: 2, rim: 0 }); if (!B && T !== 2) shape(g, loop(1, 13, 0, 22, 4, 26, 7.6, 22, 6, 13), '#ff6b8f', { w: 1.9, rim: 0 });   // tongue forgot to go back in
    shape(g, (p) => { p.moveTo(-8.6, 6); p.quadraticCurveTo(0, -1, 8.6, 6); p.quadraticCurveTo(6, 12, 0, 18); p.quadraticCurveTo(-6, 12, -8.6, 6); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16 });
    flip(g, (k) => shape(k, ell(-4, 3.4, 5.4, 4, -0.25), C.cere, { w: 2, rim: 0 }));
    if (T === 1) for (const [x, y, r] of [[-11, 13, 0.5], [9, 14, -0.4], [15, 5, 0.9]]) shape(g, ell(x, y, 3.4, 2.4, r), '#ffc14d', { w: 1.6, rim: 0 });
    if (A && T >= 4) { shape(g, (p) => { p.moveTo(-25, -18); p.bezierCurveTo(-27, -46, 27, -46, 25, -18); p.closePath(); }, C.haz, { side: 1, rim: 0.16, hi: [-12, -33, 6, 3, -0.6, 0.7] }); shape(g, rrect(-5, -43, 10, 24, 4.6), lite(C.haz, 0.55), { w: 2, rim: 0 }); shape(g, (p) => { p.moveTo(-31, -17); p.quadraticCurveTo(0, -26, 31, -17); p.quadraticCurveTo(0, -12, -31, -17); p.closePath(); }, C.haz, { rim: 0.1, rimW: 1.6 }); }
  },
};
const stinkUp = (g, x, y, len) => at(g, x, y, Math.PI / 2, 1, (k) => stink(k, 0, 0, len, '#8fdc1c', 3.4));

function mega(k, o, c, sw) {                                                                               // The Poopocalypse: two heads, one throne
  const a = o.atk;
  mirror(k, (m) => { const x = a * 6; tube(m, (p) => { p.moveTo(-24 + x, 25); p.lineTo(8 + x, 25); }, '#ffcf6b', 4.6, { w: 4 }); shape(m, (p) => { p.moveTo(6 + x, 21.6); p.quadraticCurveTo(10 + x, 16, 20 + x, 15.6); p.lineTo(20 + x, 34.4); p.quadraticCurveTo(10 + x, 34, 6 + x, 28.4); p.closePath(); }, '#ff3f55', { rim: 0.16, rimW: 2.4, hi: [12 + x, 21.6, 5, 1.8, -0.2, 0.6] }); shape(m, ell(20.4 + x, 25, 2.6, 9.4), '#a81f3c', { w: 2.2, rim: 0 }); });      // plunger lances
  for (const q of [1, -1]) { const d = q > 0 ? sw : -sw, x1 = 40 + (a > 0.3 ? (q > 0 ? 3 : -3) : 0), y1 = q * 17 + d * 0.5, N = [9, q * 4, 24, q * 2, 24, q * 20 + d, x1, y1]; shimmer(k, N, 8.4, 5.2, [C.green, C.haz, C.purple, C.haz], q > 0 ? '#7391d4' : '#b06cf0'); }
  shape(k, rrect(-28, -13, 10, 26, 3.4), C.haz, { rim: 0.16, rimW: 2.4, hi: [-23, -6, 2, 5, 0, 0.6] }); shape(k, ell(-23, 0, 2.7), '#ffffff', { w: 1.7, rim: 0 });                                                              // golden throne
  shape(k, loop(-19, -9, -7, -13.4, 6, -10.6, 13, 0, 6, 10.6, -7, 13.4, -19, 9), lite(C.haz, 0.3), { rim: 0.14, rimW: 2, w: 2.6, hi: [2, -9.4, 5, 1.4, 0.5, 0.8] });
  shape(k, loop(-13, -6, -5, -8.6, 4, -6.4, 8, 0, 4, 6.4, -5, 8.6, -13, 6), '#2f5310', { w: 2.2, rim: 0 }); pile(k, -3, 0, 6.6 + a * 2.4, '#b8f52e');
  if (a > 0.3) for (const [x, y, r] of [[-14, -17, 3.6], [-6, 18, 4], [10, -13, 3]]) pile(k, x, y, r, '#b8f52e');
  at(k, -51, sw * 0.9 - 2, 0, 1, (m) => { shape(m, (p) => { p.moveTo(0, 6.6); p.quadraticCurveTo(-9, 9 + sw, -10.6, 18 + sw); p.lineTo(-3, 17 + sw * 1.4); p.quadraticCurveTo(-3, 10, 4, 5); p.closePath(); }, '#ffffff', { w: 2.2, rim: 0 }); shape(m, ell(0, 0, 7.4), '#ffffff', { w: 2.4, rim: 0.12, rimW: 2 }); shape(m, ell(0, 0, 2.9), '#b98a5a', { w: 1.8, rim: 0 }); });      // the last roll
  for (const q of [-1, 1]) { const d = q > 0 ? sw : -sw, x1 = 40 + (a > 0.3 ? (q > 0 ? 3 : -3) : 0); dinoHead(k, x1, q * 17 + d * 0.5, a > 0.3 ? (q > 0 ? 1 : 0) : 0, { body: q > 0 ? '#7391d4' : '#b06cf0' }, q > 0 ? 'plunger' : 'crown'); }
}
function dinoHead(g, x, y, a, c, gear) {
  at(g, x, y, 0, 1, (k) => {
    shape(k, (p) => { p.moveTo(10, -4.4); p.quadraticCurveTo(16, -4, 18, 0); p.quadraticCurveTo(16, 4, 10, 4.4); p.closePath(); }, C.beak, { w: 2.1, rim: 0 });
    shape(k, loop(14, 0, 11, 6.2, 3, 9, -6, 8, -9.4, 0, -6, -8, 3, -9, 11, -6.2), c.body, { rimW: 3.2 });
    if (gear !== 'cap') mirror(k, (m) => shape(m, ell(11.4, 2.6, 3.3, 2.6, 0.3), C.cere, { w: 1.7, rim: 0 }));
    if (gear === 'hat') { shape(k, ell(-4.6, 0, 8.2, 7.8), C.haz, { w: 2.2, rimW: 2, hi: [-7, -3.4, 3, 1.4, 0.3, 0.7] }); shape(k, rrect(-11.4, -1.9, 12, 3.8, 1.8), lite(C.haz, 0.6), { w: 1.6, rim: 0 }); }
    if (gear === 'cap') { shape(k, ell(-4.6, 0, 8, 8), C.navy, { w: 2.2, rimW: 2 }); shape(k, poly(1.6, 0, -8, -5, -6, 0, -8, 5), C.paper, { w: 1.6, rim: 0 }); shape(k, rrect(10, -9.6, 5, 19.2, 1.6), '#ffc678', { w: 2.1, rim: 0 }); shape(k, ell(12.5, 0, 3, 2), '#a4b0c8', { w: 1.6, rim: 0 }); }     // clothes peg: it cannot stand itself either
    if (gear === 'plunger') { shape(k, ell(-5, 0, 7.6), '#ff3f55', { w: 2.2, rimW: 2, hi: [-6, -3.6, 3, 1.3, 0.2, 0.6] }); shape(k, ell(-5, 0, 2.7), '#ffcf6b', { w: 1.8, rim: 0 }); }
    if (gear === 'crown') { shape(k, star(-5, 0, 7, 8.8, 5.6), C.haz, { w: 2.1, rim: 0 }); shape(k, ell(-5, 0, 3.4), '#ff3f55', { w: 1.6, rim: 0 }); }
    if (a > 0.3) { squeezed(k, 3.4, 7, 5.6, c.body); eye(k, 4, -7, 6.4, { lx: 0.35, ly: 0.1, iris: C.eye, p: 0.24 }); }
    else { eye(k, 3.6, 6.6, 5.8, { lx: 0.75, ly: 0.5, iris: C.eye, p: 0.4 }); eye(k, 3.2, -6.6, 5.2, { lx: -0.2, ly: -0.75, iris: C.eye, p: 0.42 }); }
  });
}
function dinoFace(g, o) {                                                                                  // front view of the sauropods and the two-headed mega
  const M = !!o.mega, A = o.spec !== 1;
  const head = (k, c, gear) => {
    shape(k, loop(-15, -32, 0, -36, 15, -32, 22, -16, 30, 4, 25, 18, 0, 25, -25, 18, -30, 4, -22, -16), c, { side: 1, rim: 0.2, hi: [-9, -28, 6, 3, -0.4, 0.4] });
    shape(k, (p) => { p.moveTo(-21, 9); p.quadraticCurveTo(0, 16, 21, 9); p.quadraticCurveTo(17, 23, 0, 23); p.quadraticCurveTo(-17, 23, -21, 9); p.closePath(); }, '#7d1f35', { w: 2.4, rim: 0 });
    shape(k, loop(4, 18, 3, 28, 8, 34, 14, 29, 13, 17), '#ff6b8f', { w: 2.2, rim: 0 }); line(k, (p) => { p.moveTo(8.4, 20); p.lineTo(8.4, 28); }, 1.7, '#c93c62');
    shape(k, rrect(-10, 11.6, 9, 7.6, 1.6), '#fffaf0', { w: 1.9, rim: 0 }); shape(k, rrect(-1, 12, 8, 6.6, 1.6), '#fffaf0', { w: 1.9, rim: 0 });
    shape(k, (p) => { p.moveTo(-8, 3); p.quadraticCurveTo(0, -3, 8, 3); p.quadraticCurveTo(5, 9, 0, 14); p.quadraticCurveTo(-5, 9, -8, 3); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16 });
    flip(k, (m) => shape(m, ell(-6, 1.6, 7.4, 5, -0.25), C.cere, { w: 2.2, rim: 0 }));
    eye(k, -12, -13, 12, { lx: gear === 'cap' ? 0.6 : -0.55, ly: 0.6, iris: C.eye, p: 0.38, w: 2.4 }); eye(k, 12, -15, 9.8, { lx: gear === 'cap' ? -0.4 : 0.55, ly: gear === 'cap' ? 0.6 : -0.7, iris: C.eye, p: 0.4, w: 2.4 });
  };
  const neck = (k, c, b1, b2) => shape(k, loop(-17, 62, -15, 30, 0, 18, 15, 30, 17, 62), c, { side: 1, rim: 0.18, clip: (q) => { for (let i = 0; i < 4; i++) { q.fillStyle = i % 2 ? b2 : b1; q.beginPath(); q.moveTo(-24, 25 + i * 8); q.quadraticCurveTo(0, 33 + i * 8, 24, 25 + i * 8); q.lineTo(24, 33 + i * 8); q.quadraticCurveTo(0, 41 + i * 8, -24, 33 + i * 8); q.fill(); } } });
  if (M) {
    glow(g, 0, 0, 58, '#d8ff3a', 0.9);
    shape(g, (p) => { p.ellipse(0, -2, 46, 47, 0, 0, TAU); }, C.haz, { side: 1, sx: 4, sy: 4, rim: 0.2, w: 3, hi: [-30, -28, 5, 12, 0.7, 0.75] }); shape(g, ell(0, -2, 34, 36), '#3a6112', { w: 2.6, rim: 0.25, rimW: 5 }); flip(g, (k) => { shape(k, rrect(-17, -51, 11, 12, 3), lite(C.haz, 0.45), { w: 2.4, rim: 0 }); shape(k, ell(-11.5, -44, 2.4), '#ffffff', { w: 1.6, rim: 0 }); });                                  // framed by the golden seat
    at(g, 20, -4, 0.12, 0.72, (k) => { neck(k, '#b06cf0', C.haz, C.green); head(k, '#b06cf0', 'cap'); shape(k, (p) => { p.moveTo(-15, -30); p.lineTo(-19, -50); p.lineTo(-8, -42); p.lineTo(0, -54); p.lineTo(8, -42); p.lineTo(19, -50); p.lineTo(15, -30); p.quadraticCurveTo(0, -36, -15, -30); p.closePath(); }, C.haz, { side: 1, sx: 3, sy: 3, rim: 0.2, w: 3 }); });
    at(g, -13, 13, -0.06, 0.92, (k) => { neck(k, '#7391d4', C.haz, C.purple); head(k, '#7391d4', 'plunger'); tube(k, (p) => { p.moveTo(-3, -42); p.lineTo(-7, -66); }, '#ffcf6b', 5); shape(k, (p) => { p.moveTo(-19, -29); p.bezierCurveTo(-20, -46, 14, -48, 17, -31); p.quadraticCurveTo(0, -38, -19, -29); p.closePath(); }, '#ff3f55', { side: 1, sx: 3, sy: 4, rim: 0.18, w: 2.8, hi: [-9, -39, 5, 2, -0.3, 0.6] }); });
    return;
  }
  const c = A ? '#7391d4' : '#a566e6';
  if (A) { swirl(g, -33, 20, 1.15); swirl(g, 33, 18, 1.35); shape(g, rrect(-48, 24, 96, 40, 4), C.haz, { side: 1, rim: 0.16, clip: hazard(-50, 24, 104, 9, 6) }); }
  else { cloud(g, -35, 4, 1.9, '#fff17a'); cloud(g, 36, -6, 1.7, '#fff17a'); }
  shape(g, loop(-44, 64, -40, 44, 0, 34, 40, 44, 44, 64), c, { side: 1, rim: 0.2 });
  neck(g, c, C.green, A ? C.purple : '#ff7ad9');
  at(g, 0, 2, 0, 1, (k) => {
    head(k, c, A ? 'hat' : 'cap');
    if (A) at(k, 2, -33, 0.12, 0.72, (m) => { shape(m, (p) => { p.moveTo(-22, 3); p.bezierCurveTo(-24, -25, 24, -25, 22, 3); p.closePath(); }, C.haz, { side: 1, rim: 0.16, w: 3, hi: [-11, -10, 5, 3, -0.6, 0.7] }); shape(m, rrect(-5, -22, 10, 22, 4.6), lite(C.haz, 0.55), { w: 2.4, rim: 0 }); shape(m, (p) => { p.moveTo(-29, 4); p.quadraticCurveTo(0, -5, 29, 4); p.quadraticCurveTo(0, 9, -29, 4); p.closePath(); }, C.haz, { w: 3, rim: 0 }); });
    else {
      at(k, 0, -34, -0.08, 0.7, (m) => { shape(m, (p) => { p.moveTo(-24, 6); p.bezierCurveTo(-34, -14, -20, -22, 0, -22); p.bezierCurveTo(20, -22, 34, -14, 24, 6); p.quadraticCurveTo(0, -4, -24, 6); p.closePath(); }, C.navy, { side: 1, rim: 0.2, w: 3 }); shape(m, (p) => { p.moveTo(-24, 6); p.quadraticCurveTo(0, -4, 24, 6); p.lineTo(24, 0); p.quadraticCurveTo(0, -10, -24, 0); p.closePath(); }, '#ef4056', { w: 2.6, rim: 0 }); });
      for (const [x, y, r] of [[-22, 6, 3], [23, 8, 2.6], [-25, 12, 1.8]]) shape(k, ell(x, y, r), '#ffec3d', { w: 1.6, rim: 0 });
      flip(k, (m) => shape(m, (p) => { p.moveTo(-0.8, -8); p.lineTo(-8.6, -7); p.lineTo(-9.4, 13); p.lineTo(-3.4, 14); p.closePath(); }, '#ffcb80', { w: 2.2, rim: 0 })); shape(k, rrect(-9.6, -2.6, 19.2, 5.6, 2.4), '#dfe6f2', { w: 2.1, rim: 0 }); line(k, (p) => { p.moveTo(-3, -2); p.lineTo(-3, 2.4); p.moveTo(3, -2); p.lineTo(3, 2.4); }, 1.6);                                                       // clothes peg: it cannot stand itself either
    }
  });
}
