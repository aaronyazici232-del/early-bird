// Woodpecker: black and white, enormous red crest, long steel beak, eyes permanently
// crossed from staring at the tip of it. Attack pose = full speed face-first slam.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, glow, dark, lite, star, rrect, alpha, INK, TAU } from './kit.js';

const C = {
  black: '#383a58', wing: '#41436a', tip: '#33344f', white: '#fdfcff', red: '#ff3344', redD: '#c0182f', beak: '#c6d2e4', beakD: '#8795b0',
  gold: '#ffcb3d', haz: '#ffcf33', steel: '#b4c1d6', steelD: '#66728f', grip: '#3b3f5c', wood: '#d79a55', woodL: '#f7d092', bark: '#8a5530',
  green: '#3fa35a', orange: '#ff8b2b', coffee: '#7a4524', mug: '#fffaf0', khaki: '#cfae66', khakiD: '#8d6f38', foot: '#98a2bb', chip: '#ffdf9e',
};

// ---------------------------------------------------------------- props
const crest = (g, x, s, f = 0, c = C.red) => shape(g, (p) => {                                // swept-back mohawk, f = flare on impact
  const q = (a, b) => [x + a * s, b * s], L = [[12, 0], [5, 5.6], [-3, 8.6], [-15 - f, 12 + f * 5], [-10.5, 6.6], [-21 - f * 2, 7 + f * 5], [-15, 2.6], [-24 - f, 0]];
  p.moveTo(...q(...L[0])); p.quadraticCurveTo(...q(10, 4.4), ...q(...L[1])); p.quadraticCurveTo(...q(1, 7), ...q(...L[2])); for (let i = 3; i < 8; i++) p.lineTo(...q(...L[i]));
  for (let i = 6; i > 1; i--) p.lineTo(...q(L[i][0], -L[i][1])); p.quadraticCurveTo(...q(1, -7), ...q(5, -5.6)); p.quadraticCurveTo(...q(10, -4.4), ...q(12, 0)); p.closePath();
}, c, { rim: 0.16, rimW: 2.4, w: 2.3, hi: [x + 1 * s, -2.4 * s, 6 * s, 1.5 * s, -0.08, 0.55] });
const cog = (x, y, R, r, n, rot) => (g) => { for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU, b = a + (TAU / n) * 0.72; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R, y + Math.sin(a) * R); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r); } g.closePath(); };
function saw(g, x, y, R, rot, hub = C.orange) {                                               // circular saw blade
  shape(g, cog(x, y, R, R * 0.76, 11, rot), '#dfe7f3', { w: 2.3, rim: 0 }); line(g, (p) => p.arc(x, y, R * 0.55, rot, rot + 1.5), 1.8, C.beakD); line(g, (p) => p.arc(x, y, R * 0.55, rot + Math.PI, rot + Math.PI + 1.5), 1.8, C.beakD);
  shape(g, ell(x, y, R * 0.34), hub, { w: 2, rim: 0 }); shape(g, ell(x, y, R * 0.1), INK, { w: 0, rim: 0 });
}
function drill(g, x, len, wid, turn = 0, c = '#d5deec') {                                     // spiral cone along +x, base at x
  shape(g, (p) => { p.moveTo(x, -wid); p.lineTo(x + len * 0.9, -wid * 0.16); p.quadraticCurveTo(x + len * 1.04, 0, x + len * 0.9, wid * 0.16); p.lineTo(x, wid); p.closePath(); }, c, { w: 2.3, rim: 0, clip: (q) => { q.strokeStyle = C.steelD; q.lineWidth = 2.5; for (let i = -1; i < 5; i++) { const a = x + (i + turn) * len * 0.25; q.beginPath(); q.moveTo(a - 2, -wid - 1); q.quadraticCurveTo(a + len * 0.16, 0, a + len * 0.12, wid + 1); q.stroke(); } } });
}
const splinter = (g, x, y, len, rot, c = C.woodL) => at(g, x, y, rot, 1, (k) => shape(k, poly(-len * 0.45, -2.3, len * 0.25, -2, len * 0.55, 0.4, len * 0.2, 2.2, -len * 0.5, 1.8), c, { w: 1.9, rim: 0 }));
const chips = (g, list, s = 1) => { for (const [x, y, r] of list) at(g, x, y, r, s, (k) => shape(k, poly(-3, -1.8, 2.4, -2.4, 3.2, 1.4, -2, 2.2), C.chip, { w: 1.6, rim: 0 })); };

function barWing(g, x, y, rot, s = 1, c = C.wing, tip = C.tip, bar = C.white) {              // dark wing, bright white bars
  at(g, x, y, rot, s, (k) => {
    shape(k, loop(-8, -2, -20, -4.4, -32, -2.4, -35, 1.4, -27, 5, -14, 7), tip, { rim: 0, w: 2.2 });
    shape(k, loop(6, -1, 0, -7, -13, -8, -24, -4, -26.5, 0.8, -18, 6.4, -6, 8, 4, 5.4), c, { rim: 0.12, rimW: 2.6, clip: (q) => { q.strokeStyle = bar; q.lineWidth = 3.3; for (const d of [-4.5, -12, -19.5]) { q.beginPath(); q.moveTo(d + 3, -12); q.quadraticCurveTo(d - 4, 0, d + 3, 12); q.stroke(); } } });
  });
}
function squeezed(g, x, y, r, c) {                                                          // eye shut on impact (+y side of the head)
  shape(g, loop(x - r * 1.05, y + r * 0.2, x - r * 0.4, y - r * 0.62, x + r * 0.5, y - r * 0.6, x + r * 1.05, y + r * 0.25, x + r * 0.2, y + r * 0.72, x - r * 0.5, y + r * 0.7), c, { w: 2, rim: 0 });
  line(g, (p) => { p.moveTo(x - r * 0.72, y + r * 0.4); p.lineTo(x + r * 0.05, y - r * 0.28); p.lineTo(x + r * 0.78, y + r * 0.42); }, 2.3);
}
const mug = (g, x, y, s) => at(g, x, y, 0, s, (k) => {                                        // espresso from above
  shape(k, ell(0, 9.6, 4.4, 4.2), C.mug, { w: 2.2, rim: 0 }); shape(k, ell(0, 10, 1.6, 1.5), INK, { w: 0, rim: 0 });
  shape(k, ell(0, 0, 8.6), C.mug, { w: 2.4, rim: 0.1, rimW: 2 }); shape(k, ell(0, 0, 5.9), C.coffee, { w: 1.6, rim: 0 }); line(k, (p) => { p.arc(0.4, 0, 3, 0.4, 4.6); }, 2, '#f0c48a');
});

export const woodpecker = {
  parts: {
    under(g, o) {
      const a = o.atk;
      mirror(g, (k) => tube(k, (p) => { p.moveTo(4, 9); p.lineTo(14, 16.5); }, C.foot, 3, { w: 3.4 }));
      for (const i of [0, 4, 1, 3, 2]) at(g, -11, 0, Math.PI + (i / 4 - 0.5) * (0.72 + a * 0.75), 1, (k) => shape(k, (p) => { p.moveTo(0, -3); p.lineTo(17, -4.4); p.lineTo(26, 0); p.lineTo(17, 4.4); p.lineTo(0, 3); p.closePath(); }, i === 0 || i === 4 ? C.white : C.tip, { rim: 0, w: 2.2 }));     // stiff pointed tail
    },
    body(g, o) {
      const a = o.atk, T = o.tier, f = -o.t * 0.1 - a * 0.42;
      shape(g, loop(18, 0, 12, 12.4, -2, 15.6, -14, 10.6, -20, 0, -14, -10.6, -2, -15.6, 12, -12.4), C.black, { rimW: 4, clip: (q) => { q.fillStyle = C.white; q.beginPath(); q.ellipse(-4, 0, 17, 5.4, 0, 0, TAU); q.fill(); } });     // white stripe down the back
      mirror(g, (k) => barWing(k, 9, 12.6, 0.08 + f));
      if (T === 2) {                                                                                        // T2: espresso to go
        const st = (p) => { p.moveTo(-12, -14); p.quadraticCurveTo(-9, 0, -12, 14); }; line(g, st, 7.4); line(g, st, 4, C.orange);
        mug(g, -12.6, 0, 1.06); for (const y of [-3.8, 3.8]) { const w = (p) => { p.moveTo(-22, y); p.bezierCurveTo(-26, y - 5, -28, y + 5, -34 - o.t * 4, y); }; line(g, w, 5.4); line(g, w, 2.8, '#ffffff'); }
      }
      if (o.spec === 0) {                                                                                   // A: compressor, then sergeant stripes
        if (T >= 4) mirror(g, (k) => { for (let i = 0; i < 3; i++) { const v = (p) => { p.moveTo(-13 + i * 6.4, 9.6); p.lineTo(-7.4 + i * 6.4, 14.4); p.lineTo(-13 + i * 6.4, 19.2); }; line(k, v, 5.8); line(k, v, 3.2, C.gold); } });
        tube(g, (p) => { p.moveTo(-3, 5); p.bezierCurveTo(6, 12, 10, 9, 14, 5); }, C.grip, 3.4, { w: 3.4 });
        shape(g, rrect(-26, -8.4, 25, 16.8, 7), C.haz, { rimW: 2.6, rim: 0.14, hi: [-13, -4.8, 8, 1.6, 0, 0.7] }); for (const x of [-22.6, -10.4]) shape(g, rrect(x, -9.2, 4, 18.4, 1.6), C.grip, { w: 1.8, rim: 0 }); shape(g, ell(-14.4, 0, 3.8), C.mug, { w: 1.9, rim: 0 }); line(g, (p) => { p.moveTo(-14.4, 0); p.lineTo(-12.6, -2.2 + a * 4.4); }, 1.7, C.red);
      }
      if (o.spec === 1) {                                                                                   // B: a quiver of splinters, then buzz saws
        for (const [r, l] of [[-0.78, 24], [0.78, 24], [-0.4, 28], [0.4, 28], [0, 30]]) at(g, -13, 0, Math.PI + r * (1 + a * 0.35), 1, (k) => shape(k, poly(0, -3, l * 0.72, -3.4, l + a * 1.5, 0.6, l * 0.66, 3.2, 0, 3), r ? C.woodL : '#ffe6b0', { w: 2.1, rim: 0 }));
        shape(g, rrect(-20, -8.4, 22, 16.8, 5), C.bark, { rimW: 3, hi: [-8, -4.6, 7, 1.4, 0, 0.35] }); shape(g, rrect(-20.8, -9.4, 5.6, 18.8, 2), C.green, { w: 2.1, rim: 0 }); shape(g, ell(-8.6, 0, 4), C.green, { w: 2, rim: 0 }); shape(g, ell(-8.6, 0, 1.5), '#f4ffd0', { w: 0, rim: 0 });
        if (T >= 4) mirror(g, (k) => saw(k, -5 - a * 2, 17, 11.4, 0.2 + o.t * 0.6 + a * 0.4));
      }
    },
    head(g, o) {
      const a = o.atk, T = o.tier, A3 = o.spec === 0 && T === 3, A4 = o.spec === 0 && T >= 4, B4 = o.spec === 1 && T >= 4;
      if (a > 0.3) { shape(g, star(35.8, 0, 7, 10, 5.6, 0.22), C.gold, { w: 2, rim: 0 }); shape(g, star(35.8, 0, 7, 6.4, 3.8, 0.22), '#fff8d8', { w: 0, rim: 0 }); }       // bonk
      at(g, -o.t * 1.8 + a * 3.8, 0, 0, 1, (k) => {
        if (A3) {                                                                                           // jackhammer where the beak used to be
          const v = a * 1.6;
          shape(k, (p) => { p.moveTo(31, -4); p.lineTo(37 + v, -4); p.lineTo(41.4 + v, 0); p.lineTo(37 + v, 4); p.lineTo(31, 4); p.closePath(); }, '#dfe7f3', { w: 2.1, rim: 0 });
          mirror(k, (m) => tube(m, (p) => { p.moveTo(26.6, 6); p.lineTo(26.6, 13); }, C.red, 4.6, { w: 4 }));
          shape(k, rrect(22.4, -7.8, 11.4, 15.6, 3), C.haz, { w: 2.3, rim: 0, clip: (q) => { q.fillStyle = C.grip; q.fillRect(28.8, -9, 3, 18); } });
        } else if (A4) { drill(k, 24.6, 16.8, 8, a * 0.5); shape(k, rrect(21.6, -9, 5.4, 18, 2), C.haz, { w: 2.1, rim: 0 }); }
        else {
          shape(k, (p) => { p.moveTo(23, -6); p.lineTo(38, -2.2); p.quadraticCurveTo(42, 0, 38, 2.2); p.lineTo(23, 6); p.closePath(); }, C.beak, { w: 2.2, rim: 0 });
          if (T >= 1) shape(k, (p) => { p.moveTo(31.6, -5); p.lineTo(38, -3); p.quadraticCurveTo(43.4, 0, 38, 3); p.lineTo(31.6, 5); p.closePath(); }, C.gold, { w: 2, rim: 0, hi: [35.4, -1.4, 2.2, 1.1, 0, 0.9] });       // T1: gold-plated tip
          line(k, (p) => { p.moveTo(25, 0); p.lineTo(T >= 1 ? 30.6 : 37, 0); }, 1.4, C.beakD);
        }
        shape(k, ell(15, 0, 11.6, 11), C.black, { rimW: 3.4, clip: (q) => { q.fillStyle = C.white; for (const s of [1, -1]) { q.beginPath(); q.ellipse(8.6, s * 9.8, 10, 4.8, s * 0.12, 0, TAU); q.fill(); } } });      // white cheeks
        if (B4) { tube(k, (p) => p.arc(-1, 0, 16, -0.86, 0.86), C.orange, 4, { w: 3.8 }); mirror(k, (m) => shape(m, rrect(3.6, 9.6, 11.6, 7.4, 3), C.orange, { w: 2.2, rim: 0.12, rimW: 1.6, hi: [9, 11.6, 3, 1, 0, 0.6] })); }                        // ear defenders
        if (o.spec === 1 && T === 3) tube(k, (p) => p.arc(1, 0, 14.6, -0.82, 0.82), C.green, 4.6, { w: 3.8 });   // forest-green headband
        crest(k, A4 ? 8 : 13.6, A4 ? 1.06 : 1, a);
        if (A4) {                                                                                           // drill sergeant hat, crest bursting out behind
          shape(k, ell(12, 0, 12.6, 14), C.khaki, { w: 2.5, rim: 0.14, rimW: 2 }); shape(k, loop(19.4, 0, 15, 6.4, 7, 8, 2.6, 0, 7, -8, 15, -6.4), lite(C.khaki, 0.3), { w: 3, ink: '#4c3b3a', rim: 0 }); line(k, (p) => { p.moveTo(6, 0); p.lineTo(14, 0); p.moveTo(12.6, 4.4); p.lineTo(9.6, 3.6); p.moveTo(12.6, -4.4); p.lineTo(9.6, -3.6); }, 2, C.khakiD); shape(k, star(20, 0, 5, 4.2, 2, 0), C.gold, { w: 1.6, rim: 0 });
        }
        const big = T === 2, ex = A3 ? 18.4 : A4 ? 21 : 19.6, ey = big ? 7.6 : A4 ? 8 : 6.8, R = big ? 7.4 : 5.8;
        if (a > 0.3 && !big) mirror(k, (m) => squeezed(m, ex, ey + 0.2, 6, '#a3a9d6'));
        else mirror(k, (m) => eye(m, ex, ey, R, { lx: 0.7, ly: big ? -0.5 : -0.65, p: big ? 0.24 : 0.46 }));
      });
      if (B4 && a > 0.3) chips(g, [[36, 14, 0.6], [30, -16, 1.6], [40, -11, 2.4]], 1.2);
    },
    over() {},
  },
  dino(g, o) {                                                                                             // tier 5: pachycephalosaurus, thinks with its forehead only
    const A = o.spec !== 1, M = !!o.mega, a = o.atk, sw = (o.t - 0.25) * 10;
    const c = M ? { body: '#4a3f96', dk: '#2b2360' } : A ? { body: '#f0424f', dk: '#a11d38' } : { body: '#4bb262', dk: '#226b3d' };
    at(g, 0, 0, 0, M ? 1.36 : 1, (k) => {
      if (M) glow(k, 0, 0, 62, '#ff5a2a', 0.8);
      const ty = sw * 0.8;
      if (M) guitarNeck(k, ty); else {
        for (const i of [0, 2, 1]) at(k, -44, ty, Math.PI + (i - 1) * 0.5, 1, (m) => shape(m, poly(-3, -3, 10, -4, 17, 0, 10, 4, -3, 3), i === 1 ? C.black : C.white, { w: 2.2, rim: 0 }));                                                                 // stiff woodpecker tail feathers
        if (!A) mirror(k, (m) => { for (const [x, y, r] of [[-23, 8, 0.5], [-32, 6, 0.4]]) at(m, x, y + ty * 0.3, Math.PI - r - 0.75, 1, (q) => shape(q, poly(-3, -3.4, 13, 0, -3, 3.4), C.woodL, { w: 2, rim: 0 })); });                                       // splinters all along the tail
        shape(k, (p) => { p.moveTo(-8, -13); p.quadraticCurveTo(-28, -9, -47, ty - 3.6); p.lineTo(-47, ty + 3.6); p.quadraticCurveTo(-28, 9, -8, 13); p.closePath(); }, c.body, { rimW: 4, clip: (q) => { for (const [x, col] of [[-24, C.white], [-28.6, C.black], [-36, C.white], [-40.6, C.black]]) { q.fillStyle = col; q.fillRect(x, -20, 4.8, 40); } } });
      }
      mirror(k, (m) => { shape(m, loop(4, 11, 8, 20, 1, 27, -11, 23, -13, 11), c.body, { rimW: 4 }); for (let i = 0; i < 3; i++) shape(m, ell(10.4 - i * 1.8, 20 + i * 3, 3.6, 2.2, 0.35), M ? C.gold : '#fff3dc', { w: 1.8, rim: 0 }); });                                      // legs
      if (M) { guitarBody(k, a); }
      else if (A) mirror(k, (m) => { at(m, a * 4, 0, 0, 1, (q) => { at(q, 3, 21, 0, 1, (r) => drill(r, 0, 20, 7, a * 0.5 + o.t)); shape(q, rrect(-14, 14, 18, 14, 4), C.haz, { w: 2.4, rim: 0.12, rimW: 2, hi: [-6, 17, 6, 1.4, 0, 0.7] }); shape(q, rrect(-9, 13.4, 4, 15.2, 1.4), C.grip, { w: 1.8, rim: 0 }); }); });                 // a drill on each hip
      else mirror(k, (m) => saw(m, -5 - a * 3, 21.6, 12.4, 0.2 + o.t * 0.6 + a * 0.4));                                                     // a buzz saw on each hip
      shape(k, loop(17, 0, 11, 12.4, -3, 15.6, -15, 11, -20, 0, -15, -11, -3, -15.6, 11, -12.4), c.body, { rimW: 4.6 });
      if (!M) mirror(k, (m) => barWing(m, 10, 9.6, -0.1 - a * 0.6 - o.t * 0.14, 0.66));                                                       // useless little wings
      dinoHead(k, o, c, A, M, sw);
    });
  },

  // Front view. The beak points at the floor and he cannot stop looking at it: that is the whole bird.
  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return dinoFace(g, o);
    const T1 = T === 1, T2 = T === 2, A3 = A && T === 3, A4 = A && T >= 4, B3 = B && T === 3, B4 = B && T >= 4, lid = '#7f84c2';
    if (A) {                                                                                                // the compressor on his back, needle well into the red
      shape(g, rrect(20, -7, 26, 62, 11), C.haz, { side: 1, rim: 0.18 }); shape(g, rrect(18.4, 15, 29, 7, 2), C.grip, { w: 2.2, rim: 0 });
      if (A3) { shape(g, ell(35.4, 3.6, 8.4), C.mug, { w: 2.4, rim: 0 }); line(g, (p) => p.arc(35.4, 3.6, 5.2, -1.1, 0.7), 3, C.red); line(g, (p) => { p.moveTo(33.6, 5); p.lineTo(39.4, 1.4); }, 2.1); }
    }
    if (B3) at(g, 36, 1, 0.14, 1, (q) => {                                                                  // quiver full of splinters
      for (const [x, r, l, c] of [[-6, -0.34, 30, C.woodL], [6, 0.2, 30, C.woodL], [-3, -0.16, 38, '#ffe6b0'], [4, 0.04, 37, '#ffe6b0'], [0, -0.06, 30, C.woodL]]) at(q, x, 4, r - Math.PI / 2, 1, (k) => shape(k, poly(0, -3.4, l * 0.72, -4, l, 0.6, l * 0.66, 3.6, 0, 3.4), c, { w: 2.3, side: 1, sx: 0, sy: -3, rim: 0.14 }));
      shape(q, rrect(-9.6, 0, 19.2, 56, 4), C.bark, { side: 1, rim: 0.2 }); shape(q, rrect(-12, -2, 24, 8, 3), C.green, { side: 1, sx: 3, sy: 3, rim: 0.18, w: 2.4 });
    });
    shape(g, loop(-34, 54, -32, 28, -15, 13, 15, 13, 32, 28, 34, 54, 0, 59), C.black, { side: 1, rim: 0.3, clip: (q) => { if (A4) return; q.strokeStyle = C.white; q.lineWidth = 4.8; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(s * 13, 12); q.quadraticCurveTo(s * 18.6, 30, s * 15.6, 62); q.stroke(); } } });     // a white stripe down each side of the neck
    flip(g, (k) => shape(k, T2 ? loop(-24, 25, -38, 33, -41, 47, -31, 55, -15, 52, -12, 43, -23, 41) : loop(-25, 25, -39, 33, -41, 53, -27, 58, -21, 41), C.wing, { side: 1, rim: 0.2, clip: (q) => { if (A4) return; q.strokeStyle = C.white; q.lineWidth = 4.6; for (const [x, y] of T2 ? [[-24, 36], [-27, 45]] : [[-18, 39], [-18, 48]]) { q.beginPath(); q.moveTo(-46, y - 1); q.quadraticCurveTo(-34, y + 4, x, y - 1); q.stroke(); } } }));
    if (A4) flip(g, (k) => { for (const y of [33, 40.6, 48.2]) { const v = (p) => { p.moveTo(-39, y + 4.4); p.lineTo(-31.6, y); p.lineTo(-24.6, y + 4.4); }; line(k, v, 7); line(k, v, 3.9, C.gold); } });
    if (A3) tube(g, (p) => { p.moveTo(30, 22); p.bezierCurveTo(33, 42, 20, 47, 8, 29); }, '#8f9cba', 4.2, { w: 4.2 });
    // head, crest, gear
    if (A4) mohawk(g, [[-37, -33], [-24, -33], [-30, -46], [0, -40], [30, -46], [24, -33], [37, -33]]);
    shape(g, loop(-27, -3, -25, -20, -13, -29, 13, -29, 25, -20, 27, -3, 20, 13, 0, 20, -20, 13), C.black, { side: 1, rim: 0.3, clip: (q) => { q.fillStyle = C.white; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 18, 12.6, 15, 9.4, s * -0.42, 0, TAU); q.fill(); } } });
    if (!A4) mohawk(g, T2 ? WIRED : COMBED);
    if (T === 0) plaster(g, 21.6, -18.6, 0.8);                                                                 // occupational hazard
    if (B3) { for (const [r, l] of [[-0.62, 17], [-0.16, 19]]) at(g, -25, -14, Math.PI + r, 1, (k) => shape(k, (p) => { p.moveTo(0, -2.4); p.quadraticCurveTo(l * 0.5, -6, l, -2.6); p.lineTo(l - 2, 3.4); p.quadraticCurveTo(l * 0.5, 1, 0, 2.4); p.closePath(); }, C.green, { w: 2.3, rim: 0 })); const b = (p) => { p.moveTo(-25.4, -13.4); p.quadraticCurveTo(0, -21, 25.4, -13.4); }; line(g, b, 11.4); line(g, b, 6.6, C.green); shape(g, ell(-25.4, -13.6, 3.8, 4.4), C.green, { w: 2.2, rim: 0 }); leaf(g, 9, -15, -1.02, 1.55, '#8fe35a'); }      // fully camouflaged
    if (B4) { tube(g, (p) => p.arc(0, -2, 31, Math.PI * 1.1, Math.PI * 1.9), C.orange, 5.4, { w: 4.6 }); flip(g, (k) => { shape(k, rrect(-27.6, -12, 6, 24, 3), C.grip, { w: 2.2, rim: 0 }); shape(k, rrect(-39, -12.6, 14, 25, 6.4), C.orange, { side: 1, rim: 0.18, hi: [-34, -6, 2, 4.4, 0.2, 0.7] }); }); }
    if (!A4 && !T2) flip(g, (k) => shape(k, ell(-18.8, 10.4, 4.4, 2.7), '#ff9fb0', { w: 0, rim: 0 }));
    // eyes
    if (T === 0) flip(g, (k) => eye(k, -10.8, -6, 10.8, { lx: 0.95, ly: 0.55, p: 0.42 }));
    if (T1) { eye(g, -10.8, -6, 10.6, { lx: 0.75, ly: 0.7, p: 0.46, lid: 0.34, lidRot: -0.14, lidC: lid }); eye(g, 10.8, -6, 10.6, { lx: 0.75, ly: 0.6, p: 0.46, lid: 0.28, lidRot: 0.14, lidC: lid }); }
    if (T2) { shape(g, ell(-12.4, -1.6, 13.4, 13), '#a59bd8', { w: 2, rim: 0 }); shape(g, ell(13, -1, 11.6, 11.6), '#a59bd8', { w: 2, rim: 0 }); eye(g, -12, -7, 13.6, { lx: 0.2, ly: 0, p: 0.15, w: 2.4 }); eye(g, 12.6, -6, 11.8, { lx: -0.3, ly: 0.1, p: 0.18, w: 2.4 }); line(g, (p) => { for (const [x, y, r, d] of [[-12, -7, 12.6, 2.6], [-12, -7, 12.6, 3.5], [-12, -7, 12.6, 1.9], [12.6, -6, 10.8, 0.5], [12.6, -6, 10.8, -0.4], [12.6, -6, 10.8, 1.2]]) { const c = Math.cos(d), s = Math.sin(d); p.moveTo(x + c * r, y + s * r); p.lineTo(x + c * r * 0.72 - s * 1.4, y + s * r * 0.72 + c * 1.4); p.lineTo(x + c * r * 0.5, y + s * r * 0.5); } }, 1.5, '#ff5a6e'); }
    if (A3) { eye(g, -11, -6, 11, { lx: -0.85, ly: -0.7, p: 0.3 }); eye(g, 11, -6, 11, { lx: 0.75, ly: 0.8, p: 0.3 }); }
    if (A4) { eye(g, -11.4, -4, 10, { lx: 0.4, ly: 0.25, p: 0.36, lid: 0.3, lidRot: 0.38, lidC: lid }); eye(g, 11.4, -4, 11.6, { lx: -0.35, ly: 0.2, p: 0.27, lid: 0.18, lidRot: -0.38, lidC: lid }); flip(g, (k) => shape(k, (p) => { p.moveTo(-26, -15); p.quadraticCurveTo(-13, -13, -1, -2.4); p.quadraticCurveTo(-2, -10, -11, -17); p.closePath(); }, C.red, { w: 2.2, rim: 0 })); }
    if (B3) { shut(g, -10.8, -5, 10.4, '#9aa0dc', -1); eye(g, 10.8, -5, 11, { lx: 0.1, ly: 0.2, p: 0.5, lid: 0.16, lidC: lid }); }
    if (B4) flip(g, (k) => shut(k, -10.8, -5, 10.8, '#9aa0dc', 1));
    // whatever he has for a beak
    if (A3) hammerBeak(g);
    else if (A4) drillBeak(g);
    else {
      if (!T2) flip(g, (k) => line(k, (p) => { p.moveTo(-7, 13); p.quadraticCurveTo(-11, 16.6, -14.6, 13.6); }, 2.2));
      if (T2) { espresso(g); g.save(); g.beginPath(); g.rect(-50, -60, 100, 94); g.clip(); bill(g, 0, false); g.restore(); line(g, (p) => p.ellipse(0, 33.4, 6.8, 2.1, 0, 0.2, Math.PI - 0.2), 1.9, '#f0c48a'); flip(g, steam); }
      else bill(g, T1 ? -0.5 : -0.1, T >= 1);
      if (T1) shape(g, star(1, 37, 4, 10, 3.4, 0.15), '#fffbe0', { w: 2.2, rim: 0 });      // ting!
    }
    if (A4) {                                                                                               // the hat outranks him
      shape(g, (p) => { p.moveTo(-20, -18); p.bezierCurveTo(-19.6, -30, -17, -41, -9, -46); p.quadraticCurveTo(0, -50, 9, -46); p.bezierCurveTo(17, -41, 19.6, -30, 20, -18); p.closePath(); }, C.khaki, { side: 1, rim: 0.2, hi: [-12.4, -34, 2.5, 5, 0.25, 0.5] });
      line(g, (p) => { for (const s of [-1, 1]) { p.moveTo(s * 2.6, -45.6); p.bezierCurveTo(s * 8, -41.6, s * 7.4, -37, s * 3.6, -34); } }, 2.3, C.khakiD);
      shape(g, ell(0, -18, 43, 6.6), C.khaki, { side: 1, sx: 0, sy: 4, rim: 0.24 }); line(g, (p) => { p.moveTo(-20, -22); p.quadraticCurveTo(0, -17, 20, -22); }, 7); line(g, (p) => { p.moveTo(-19.8, -22); p.quadraticCurveTo(0, -17, 19.8, -22); }, 2.9, C.gold);
      shape(g, star(0, -25.6, 5, 8, 3.8, -Math.PI / 2), C.gold, { w: 2.2, rim: 0 });
    }
    if (B4) { flip(g, (k) => saw(k, -34, 37, 17, 0.2)); chips(g, [[-13, 30, 0.4], [13, 34, 1.9], [-11, 46, 1.2], [12, 47, 0.1], [-7, -39, 0.5], [13, -40, 1.4]], 1.5); }
  },
};

function guitarNeck(k, ty) {                                                                              // the tail of The Headbanger is a guitar neck
  at(k, -20, 0, Math.PI + ty * 0.03, 1, (m) => {
    shape(m, (p) => { p.moveTo(25, -4); p.lineTo(30, -8); p.lineTo(41, -6); p.lineTo(42, 0); p.lineTo(41, 6); p.lineTo(30, 8); p.lineTo(25, 4); p.closePath(); }, C.red, { w: 2.4, rim: 0 });
    mirror(m, (q) => { for (const x of [30.6, 35.4, 39.4]) shape(q, ell(x, 9.4, 2.2, 2.6), C.gold, { w: 1.7, rim: 0 }); });
    shape(m, rrect(-4, -4.6, 32, 9.2, 1.6), C.bark, { w: 2.4, rim: 0 }); for (const x of [5, 10, 15, 20, 25]) line(m, (p) => { p.moveTo(x, -3.4); p.lineTo(x, 3.4); }, 1.9, C.gold);
  });
}
function guitarBody(k, a) {                                                                               // and the hips are a flying V, amps included
  mirror(k, (m) => {
    shape(m, rrect(-31, 13 + a * 1.5, 18, 20, 3), '#2f2b45', { w: 2.6, rim: 0 }); shape(m, ell(-22, 23 + a * 1.5, 7), C.gold, { w: 2.1, rim: 0 }); shape(m, ell(-22, 23 + a * 1.5, 4.6 + a * 0.8), '#1b1728', { w: 0, rim: 0 }); shape(m, ell(-22, 23 + a * 1.5, 1.8), C.gold, { w: 0, rim: 0 });
    shape(m, (p) => { p.moveTo(-20, 0); p.lineTo(-15, 11); p.lineTo(17, 31); p.lineTo(25, 26); p.lineTo(7, 0); p.closePath(); }, C.red, { rim: 0.16, rimW: 3, w: 2.8, clip: (q) => { q.strokeStyle = C.gold; q.lineWidth = 3; q.beginPath(); q.moveTo(-12, 7); q.lineTo(19, 26); q.stroke(); } });
  });
}
function dinoHead(k, o, c, A, M, sw) {
  const a = o.atk, dx = a * 13, hy = sw * 0.25;                                                             // the dome rams forward over its own beak
  if (a > 0.3) { shape(k, star(46, 0, 9, 15.6, 9.6, 0.1), C.gold, { w: 2.4, rim: 0 }); shape(k, star(47, 0, 9, 11, 7, 0.1), '#fff8d8', { w: 0, rim: 0 }); }
  if (M) mane(k, 21 + dx * 0.8, hy, sw, a); 
  at(k, 0, hy, 0, 1, (h) => {
    shape(h, (p) => { p.moveTo(41, -5.6); p.lineTo(53, -2.4); p.quadraticCurveTo(58, 0, 53, 2.4); p.lineTo(41, 5.6); p.closePath(); }, M ? C.gold : C.beak, { w: 2.3, rim: 0 }); line(h, (p) => { p.moveTo(46, 0); p.lineTo(53, 0); }, 1.5, M ? '#b5761a' : C.beakD);
    shape(h, loop(47, 0, 44, 6, 34, 10.4, 22, 9, 14, 0, 22, -9, 34, -10.4, 44, -6), c.body, { rimW: 3.4 });
    mirror(h, (m) => shape(m, ell(43.4, 3, 1.4, 1.1), INK, { w: 0, rim: 0 }));
    at(h, dx, 0, 0, 1, (d) => {
      if (!M) crest(d, 9, 0.95, a, A ? '#ff8a2b' : C.red);
      const x = 25, R = 13.6, knob = A || M ? 9 : 0;
      for (let i = 0; i < knob; i++) { const t = Math.PI * (0.42 + (i / (knob - 1)) * 1.16); if (M) at(d, x, 0, t, 1, (q) => shape(q, poly(R - 2, -3.4, R + 7.4, 0, R - 2, 3.4), '#e9eefa', { w: 2, rim: 0 })); else shape(d, ell(x + Math.cos(t) * (R + 0.4), Math.sin(t) * (R + 0.4), 3), '#e9eefa', { w: 1.9, rim: 0 }); }
      if (A && !M) { shape(d, ell(x, 0, R), C.steel, { w: 2.8, rim: 0.2, rimW: 3.4, hi: [x + 1, -5.4, 6.4, 2.8, 0, 0.85] }); for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU + 0.5; shape(d, ell(x + Math.cos(t) * 9.4, Math.sin(t) * 9.4, 1.3), C.steelD, { w: 0, rim: 0 }); } line(d, (p) => { p.moveTo(x - 3, 3); p.lineTo(x + 1, 5.4); p.lineTo(x + 3, 3.6); }, 1.8, C.steelD); }
      else if (M) { shape(d, ell(x, 0, R), C.gold, { w: 2.8, rim: 0.18, rimW: 3.4, hi: [x + 1, -5.4, 6.4, 3, 0, 0.9] }); shape(d, poly(x + 6, -1.6, x - 1, 5.4, x - 0.4, 1.4, x - 6, 2, x + 1.4, -5.2, x + 0.6, -1), '#fffbe8', { w: 1.6, rim: 0 }); }
      else { shape(d, lump(x, 0, R + 0.6), C.bark, { w: 2.8, rim: 0 }); shape(d, lump(x, 0, R - 2.6), '#f0c07e', { w: 0, rim: 0 }); for (const r of [8, 4.6]) line(d, (p) => lump(x + 0.6, 0.5, r)(p), 1.7, '#b47a3f'); shape(d, ell(x + 1, 0.6, 1.6), '#b47a3f', { w: 0, rim: 0 }); line(d, (p) => { p.moveTo(x - 4, 5); p.lineTo(x - 8.6, 8.4); }, 1.8, '#8a5530'); }          // the dome is a tree stump, rings and all
      if (a > 0.3) mirror(d, (m) => squeezed(m, 31, 13.4, 5.6, lite(c.body, 0.35)));
      else mirror(d, (m) => { eye(m, 37, 9.6, 6.2, { lx: 0.7, ly: -0.55, p: 0.42, iris: M ? '#ff7a1a' : '#ffd23f' }); shape(m, (p) => { p.moveTo(29.6, 6); p.quadraticCurveTo(36, 1.4, 43.4, 5); p.quadraticCurveTo(37, 5.6, 31, 9.6); p.closePath(); }, c.dk, { w: 2, rim: 0 }); });
    });
  });
}
const lump = (x, y, r, k = 0) => loop(...[1, 0.95, 1.03, 0.94, 1.02, 0.96, 1.04, 0.95, 1.01].flatMap((q, i) => [x + Math.cos((i / 9) * TAU + k) * r * q, y + Math.sin((i / 9) * TAU + k) * r * q]));
function mane(k, x, y, sw, a) {                                                                            // hair metal
  for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {
    const u = (i - 4) / 4, r = Math.PI + u * (1.15 + a * 0.75) + sw * 0.03, L = 37 - Math.abs(u) * 7 + a * 4, bend = u * 7 + sw * 0.9;
    at(k, x, y, r, 1, (m) => shape(m, (p) => { p.moveTo(4, -5.6); p.quadraticCurveTo(L * 0.55, -7 - bend, L, -bend * 1.3); p.quadraticCurveTo(L * 0.55, 6 - bend * 0.5, 4, 5.6); p.closePath(); }, i % 2 ? '#d81c38' : C.red, { w: 2.3, rim: 0 }));
  }
}

// ---------------------------------------------------------------- portrait pieces
const COMBED = [[-35, -24], [-21, -30], [-32, -43], [-13, -38], [-14, -48.4], [0, -39], [10, -48.4], [13, -35], [27, -38]];
const WIRED = [[-40, -16], [-23, -23], [-43, -35], [-21, -32], [-28, -47], [-10, -37], [-6, -48.6], [3, -37], [16, -48.6], [15, -34], [37, -41], [21, -26], [40, -22]];
function mohawk(g, pts = COMBED, c = C.red, b = pts === COMBED ? 0.16 : 0) {                                // the crest from the front: tips and valleys, left to right
  shape(g, (p) => {
    let [x0, y0] = [-16.6, -13]; p.moveTo(x0, y0);
    pts.concat([[16.6, -13]]).forEach(([x, y], i) => { const s = i % 2 ? -b : b; p.quadraticCurveTo((x0 + x) / 2 - (y - y0) * s, (y0 + y) / 2 + (x - x0) * s, x, y); x0 = x; y0 = y; });
    p.quadraticCurveTo(8, -3, 0, -5); p.quadraticCurveTo(-8, -3, -16.6, -13); p.closePath();
  }, c, { side: 1, rim: 0.2, hi: [-12, -30, 3, 7, 0.35, 0.5] });
}
const shady = (k, c, y, x = 0) => { k.fillStyle = c; k.fillRect(x, y, 60, 90); };                           // the facet that faces away from the light
function bill(g, rot, gold) {                                                                              // 41 units of steel
  const L = 41;
  at(g, 0, 6, rot, 1, (k) => {
    shape(k, (p) => { p.moveTo(-9.4, 3); p.quadraticCurveTo(-8.4, -4.6, 0, -4.8); p.quadraticCurveTo(8.4, -4.6, 9.4, 3); p.bezierCurveTo(9, 14, 5, 30, 1.8, L - 1); p.quadraticCurveTo(0, L + 1.8, -1.8, L - 1); p.bezierCurveTo(-5, 30, -9, 14, -9.4, 3); p.closePath(); }, '#dbe4f2', { rim: 0, clip: (q) => shady(q, '#9fafc9', -8) });
    if (gold) shape(k, (p) => { p.moveTo(-7.2, 22); p.quadraticCurveTo(0, 25, 7.2, 22); p.bezierCurveTo(6, 30, 4, 36, 2, L - 0.4); p.quadraticCurveTo(0, L + 2.6, -2, L - 0.4); p.bezierCurveTo(-4, 36, -6, 30, -7.2, 22); p.closePath(); }, '#ffe27a', { w: 2.4, rim: 0, clip: (q) => shady(q, '#f2a81d', 18) });
    flip(k, (m) => shape(m, ell(-4, 2.4, 1.6, 1.1, 0.5), INK, { w: 0, rim: 0 }));
  });
}
function hammerBeak(g) {                                                                                   // the handles pass for a moustache
  at(g, 0, 4, -0.06, 1, (k) => {
    shape(k, poly(-4.8, 26, 4.8, 26, 4.8, 37, 0, 44, -4.8, 37), '#e4ebf6', { w: 2.4, rim: 0, clip: (q) => shady(q, '#9fafc9', 20, 0.6) });
    tube(k, (p) => { p.moveTo(-24, 13); p.quadraticCurveTo(-15, 4, 0, 6); p.quadraticCurveTo(15, 4, 24, 13); }, C.red, 6.4, { w: 4.8, hi: 1 });
    shape(k, rrect(-7.4, 23, 14.8, 6, 2), C.steelD, { w: 2.3, rim: 0 });
    shape(k, rrect(-10.4, -4, 20.8, 28.6, 6), C.haz, { side: 1, sx: 4, sy: 3, rim: 0.2, hi: [-5.4, 3, 1.8, 4.4, 0, 0.75], clip: (q) => { q.fillStyle = C.grip; q.fillRect(-12, 12, 24, 6); } });
    line(k, (p) => { for (const d of [0, 6]) { p.moveTo(-12 - d, 29); p.quadraticCurveTo(-15.6 - d, 34, -12 - d, 39); if (!d) { p.moveTo(12, 33); p.quadraticCurveTo(15, 37, 12, 41); } } }, 2.3, C.gold);
  });
}
function drillBeak(g) {                                                                                    // for getting a point across
  at(g, 1, 9.4, 0.36, 0.94, (k) => {
    shape(k, (p) => { p.moveTo(-10.4, 18); p.bezierCurveTo(-9.4, 27, -5.4, 36, -1.8, 43); p.quadraticCurveTo(0, 46.4, 1.8, 43); p.bezierCurveTo(5.4, 36, 9.4, 27, 10.4, 18); p.closePath(); }, '#f3f7fd', { w: 2.5, rim: 0, clip: (q) => { shady(q, '#bcc8dd', 10, 2); q.strokeStyle = '#6d7b9b'; for (const [y, w] of [[24.6, 3.4], [31.6, 3], [38, 2.5]]) { q.lineWidth = w; q.beginPath(); q.moveTo(-14, y + 3); q.quadraticCurveTo(0, y + 4, 14, y - 5); q.stroke(); } } });
    shape(k, rrect(-12, 14.6, 24, 6, 2.4), C.steelD, { w: 2.4, rim: 0 });
    shape(k, rrect(-10.6, -5.4, 21.2, 21, 6), C.haz, { side: 1, sx: 4, sy: 3, rim: 0.2, w: 2.5, hi: [-5.4, 0.6, 1.8, 3, 0, 0.75], clip: (q) => { q.fillStyle = C.grip; q.fillRect(-14, 6.4, 28, 4.6); } });
    line(k, (p) => { p.moveTo(14, 27); p.quadraticCurveTo(13, 34, 9, 39); p.moveTo(20.6, 27); p.quadraticCurveTo(19, 36, 14, 42.6); }, 2.3, C.gold);
  });
}
function espresso(g) {                                                                                     // the mug he drinks from without lifting his head
  tube(g, (p) => p.arc(17, 42, 6, -1.4, 1.5), C.mug, 4.4, { w: 4.6 });
  shape(g, (p) => { p.moveTo(-16.4, 32); p.lineTo(-14, 54); p.lineTo(14, 54); p.lineTo(16.4, 32); p.closePath(); }, C.mug, { side: 1, rim: 0.16 });
  shape(g, ell(0, 32, 16.6, 5.8), C.mug, { rim: 0 }); shape(g, ell(0, 32.6, 12.8, 3.8), C.coffee, { w: 1.8, rim: 0 });
  shape(g, poly(3, 39, -5, 46, -0.6, 46.4, -3, 53, 5, 45, 0.8, 44.6), C.orange, { w: 1.9, rim: 0 });
}
const steam = (g) => { const p = (q) => { q.moveTo(-32, 22); q.bezierCurveTo(-42, 18, -31, 10, -38, 3); q.bezierCurveTo(-44, -3, -36, -6, -41, -12); }; line(g, p, 5.8); line(g, p, 2.9, '#ffffff'); };
function shut(g, x, y, r, c, up) {                                                                         // a closed eye; up = 1 smiles, -1 squints down a barrel
  shape(g, ell(x, y, r, r * 0.94), c, { w: 2, rim: 0.16, rimW: 2 });
  line(g, (p) => { if (up > 0) { p.moveTo(x - r * 0.66, y + r * 0.34); p.quadraticCurveTo(x, y - r * 0.72, x + r * 0.66, y + r * 0.34); } else { p.moveTo(x - r * 0.8, y - r * 0.1); p.quadraticCurveTo(x, y + r * 0.7, x + r * 0.8, y - r * 0.1); } }, 3);
}
const leaf = (g, x, y, r, s, c) => at(g, x, y, r, s, (k) => { shape(k, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(6, -7.4, 15, -0.6); p.quadraticCurveTo(7, 5.6, 0, 0); p.closePath(); }, c, { w: 2.3 / Math.sqrt(s), rim: 0 }); line(k, (p) => { p.moveTo(2, -0.2); p.lineTo(10, -0.8); }, 1.5, '#3f9a34'); });
const plaster = (g, x, y, r, s = 1) => at(g, x, y, r, s, (k) => { shape(k, rrect(-8, -3, 16, 6, 2.8), '#ffcf9f', { w: 2, rim: 0 }); shape(k, rrect(-2.6, -3, 5.2, 6, 0.6), '#fff0dd', { w: 0, rim: 0 }); });
const both = (pts, b) => (p) => {                                                                          // symmetrical jagged shape from its left half, bottom to top; the spikes curl upwards
  const S = pts.slice(1).map(([x, y], i) => { const [u, v] = pts[i], s = i % 2 ? b : -b; return [(u + x) / 2 - (y - v) * s, (v + y) / 2 + (x - u) * s, x, y]; });
  p.moveTo(...pts[0]); for (const q of S) p.quadraticCurveTo(...q);
  for (let i = S.length - 1; i >= 0; i--) { if (i === S.length - 1) p.lineTo(-S[i][2], S[i][3]); p.quadraticCurveTo(-S[i][0], S[i][1], -pts[i][0], pts[i][1]); } p.closePath();
};

function dinoFace(g, o) {                                                                                  // all forehead, very little behind it
  const M = !!o.mega, A = !M && o.spec !== 1, B = !M && !A;
  const c = M ? { body: '#6555c4', dk: '#2b2360', belly: '#a99bf0' } : A ? { body: '#f0424f', dk: '#a11d38', belly: '#ffcfae' } : { body: '#4bb262', dk: '#226b3d', belly: '#e3f2a6' };
  if (M) {                                                                                                 // wall of sound, wall of hair
    glow(g, 0, -4, 64, '#ff5a2a', 0.9);
    flip(g, (k) => { shape(k, rrect(-53, 2, 27, 54, 3), '#37324f', { w: 2.8, rim: 0 }); for (const [y, r] of [[15, 8.4], [37, 11]]) { shape(k, ell(-39, y, r), C.gold, { w: 2.4, rim: 0 }); shape(k, ell(-39, y, r * 0.64), '#1b1728', { w: 0, rim: 0 }); shape(k, ell(-39, y, r * 0.27), C.gold, { w: 0, rim: 0 }); } });
    shape(g, both([[-20, 30], [-33, 36], [-31, 22], [-46, 24], [-38, 9], [-52, 5], [-41, -6], [-53, -17], [-40, -21], [-47, -37], [-31, -33], [-30, -49], [-17, -39], [-9, -50], [0, -43]], 0.12), C.red, { side: 1, rim: 0.2, w: 2.8 });
    flip(g, (k) => line(k, (p) => { for (const [x, y, u, v] of [[-26, -24, -35, -29], [-30, -12, -44, -15], [-30, 0, -44, 3], [-27, 12, -38, 18]]) { p.moveTo(x, y); p.quadraticCurveTo((x + u) / 2, v, u, v); } }, 2.6, '#a8142c'));
  }
  if (A) { flip(g, (k) => at(k, -37, 32, -Math.PI / 2 - 0.08, 1, (r) => { drill(r, 8, 35, 10, 0.15); shape(r, rrect(-24, -11, 33, 22, 5), C.haz, { w: 2.6, side: 1, sx: 4, sy: -4, rim: 0.18 }); shape(r, rrect(-3, -12, 5.4, 24, 1.8), C.grip, { w: 2, rim: 0 }); })); }
  if (B) flip(g, (k) => saw(k, -35, 31, 18, 0.1));
  if (!M) mohawk(g, [[-40, -17], [-30, -24], [-37, -34], [-25, -35], [-24, -48.4], [-9, -41], [-2, -49.4], [6, -41], [20, -48.4], [24, -36], [36, -37], [31, -25], [41, -20]], A ? '#ff8a2b' : C.red, 0.1);
  shape(g, loop(-29, 54, -27, 34, -13, 22, 13, 22, 27, 34, 29, 54, 0, 59), c.body, { side: 1, rim: 0.22 });
  shape(g, loop(-15, 58, -15, 38, 0, 29, 15, 38, 15, 58), c.belly, { w: 2.3, rim: 0.08, clip: (q) => { q.strokeStyle = alpha(c.dk, 0.35); q.lineWidth = 2; for (const y of [38, 45]) { q.beginPath(); q.moveTo(-18, y); q.quadraticCurveTo(0, y + 5, 18, y); q.stroke(); } } });
  if (!M) flip(g, (k) => shape(k, loop(-21, 32, -31, 35, -35, 46, -28, 52, -19, 44), C.wing, { side: 1, rim: 0.2, clip: (q) => { q.strokeStyle = C.white; q.lineWidth = 3.8; for (const y of [40, 47]) { q.beginPath(); q.moveTo(-40, y); q.quadraticCurveTo(-28, y + 4, -16, y - 1); q.stroke(); } } }));
  if (M) { const b = (p) => { p.moveTo(-21, 39); p.quadraticCurveTo(0, 50, 21, 39); }; line(g, b, 12); line(g, b, 7.4, '#2f2b45'); for (const [x, y] of [[-16, 41.6], [-5.6, 44.4], [5.6, 44.4], [16, 41.6]]) shape(g, ell(x, y, 2.7), C.gold, { w: 1.7, rim: 0 }); }
  // jaw, face
  if (B) shape(g, loop(-16, 12, -14, 25, 0, 30, 14, 25, 16, 12), c.body, { side: 1, rim: 0.22 });
  if (M) shape(g, loop(-23, 4, -20, 26, -10, 36, 10, 36, 20, 26, 23, 4), c.body, { side: 1, rim: 0.22 });
  shape(g, loop(-28, -12, -27, 2, -20, 13, 0, M ? 14 : 22, 20, 13, 27, 2, 28, -12, 0, -24), c.body, { side: 1, rim: 0.22 });
  if (A) {                                                                                                 // most of a smile
    shape(g, (p) => { p.moveTo(-17, 9); p.quadraticCurveTo(0, 15, 18, 7); p.quadraticCurveTo(17, 20, 3, 23); p.quadraticCurveTo(-13, 23, -17, 9); p.closePath(); }, '#7d1f35', { w: 2.4, rim: 0 });
    for (const [x, y, w, h, t] of [[-13.6, 11, 6, 6, '#fffaf0'], [-7.4, 12, 6.2, 6.4, '#fffaf0'], [6.4, 11.4, 6.4, 6, C.gold]]) shape(g, rrect(x, y, w, h, 1.5), t, { w: 1.9, rim: 0 });
  }
  if (B) {                                                                                                 // a forest in, sawdust out
    shape(g, loop(-16, 10, -11, 23, 0, 25, 11, 23, 16, 10, 0, 7), '#7d1f35', { w: 2.3, rim: 0 });
    at(g, 0, 16, -0.07, 1, (k) => { shape(k, rrect(-32, -6.6, 62, 13.2, 5), '#a8683a', { side: 1, sx: 0, sy: 4, rim: 0.24 }); line(k, (p) => { p.moveTo(-26, -2); p.lineTo(-17, -2); p.moveTo(-23, 2.6); p.lineTo(-12, 2.6); p.moveTo(13, -2.4); p.lineTo(21, -2.4); }, 1.9, '#6e4122'); shape(k, ell(29, 0, 5, 7), '#ffe0a6', { w: 2.4, rim: 0 }); line(k, ell(29, 0, 2, 3.2), 1.6, '#b47a3f'); });
    for (const x of [-15, -8.6, 2.6, 9]) shape(g, rrect(x, 8, 6, 7.4, 1.6), '#fffaf0', { w: 1.9, rim: 0 });
  }
  if (M) {                                                                                                 // the high note
    shape(g, (p) => { p.moveTo(-17, 7); p.quadraticCurveTo(0, 1, 17, 7); p.quadraticCurveTo(19, 31, 0, 32.4); p.quadraticCurveTo(-19, 31, -17, 7); p.closePath(); }, '#6a1230', { w: 2.6, rim: 0, clip: (q) => { q.fillStyle = '#ff7f92'; q.beginPath(); q.ellipse(0, 31, 11, 8, 0, 0, TAU); q.fill(); } });
    for (const [x, y] of [[-15, 6], [-8.4, 5], [2.4, 5], [9, 6]]) shape(g, rrect(x, y, 6, 7, 1.6), '#fffaf0', { w: 1.9, rim: 0 });
  }
  // eyes under a brow that has seen some impacts
  const E = { iris: M ? '#ff7a1a' : '#ffd23f', w: 2.3 };
  if (A) { eye(g, -12, -3, 9.4, { ...E, lx: 0.7, ly: 0.1, p: 0.36, lid: 0.16, lidRot: 0.2, lidC: c.dk }); eye(g, 12, -3, 9.4, { ...E, lx: -0.5, ly: -0.5, p: 0.44 }); }
  else if (B) flip(g, (k) => eye(k, -12, -3, 9.6, { ...E, lx: 0.2, ly: -0.4, p: 0.5 }));
  else flip(g, (k) => eye(k, -12, -5, 9.6, { ...E, lx: 0.35, ly: 0.1, p: 0.34, lid: 0.3, lidRot: 0.42, lidC: c.dk }));
  const by = M ? 0 : 3;                                                                                    // a short steel beak (solid gold once he is famous)
  shape(g, (p) => { p.moveTo(-9.4, by + 1); p.quadraticCurveTo(-8, -6 + by, 0, -6.4 + by); p.quadraticCurveTo(8, -6 + by, 9.4, by + 1); p.quadraticCurveTo(6, by + 9, 0, by + 16); p.quadraticCurveTo(-6, by + 9, -9.4, by + 1); p.closePath(); }, M ? '#ffe27a' : '#dbe4f2', { rim: 0, clip: (q) => shady(q, M ? '#f2a81d' : '#9fafc9', -10) });
  flip(g, (k) => shape(k, ell(-3.8, by, 1.5, 1.1, 0.5), INK, { w: 0, rim: 0 }));
  flip(g, (k, s) => { if (A && s < 0) { shape(k, loop(-25, -14, -12, -20, -3, -14.6, -12, -15.4, -24, -9.6), c.dk, { w: 2.2, rim: 0 }); return; } shape(k, B ? loop(-25, -14, -12, -19, -3, -14, -12, -14.6, -24, -9.6) : loop(-26, -14, -13, -15, -2, -5 + (M ? -2 : 0), -12, -9.4, -25, -9), c.dk, { w: 2.2, rim: 0 }); });
  // the dome
  if (A || M) {
    const H = M ? 26 : 29;
    if (M) for (let i = 0; i < 6; i++) { const t = Math.PI * (1.09 + i * 0.164); at(g, Math.cos(t) * 25, -14 + Math.sin(t) * 24.6, t, 1, (k) => shape(k, poly(-2, -5, 10.4, 0, -2, 5), '#f2f5fc', { w: 2.2, rim: 0 })); }
    else flip(g, (k) => { for (const [x, y, r, s] of [[-24, 7, -0.5, 0.8], [-26.4, -2, -0.12, 0.95], [-26.6, -12, 0.2, 1.1]]) at(k, x, y, Math.PI + r, s, (m) => shape(m, (p) => { p.moveTo(-2, -4.4); p.quadraticCurveTo(6, -4, 9.4, 0); p.quadraticCurveTo(6, 4, -2, 4.4); p.closePath(); }, '#e9eefa', { w: 2.2, rim: 0 })); });
    shape(g, (p) => { p.moveTo(-26.6, -14); p.ellipse(0, -14, 26.6, H, 0, Math.PI, TAU); p.quadraticCurveTo(0, -23, -26.6, -14); p.closePath(); }, M ? C.gold : C.steel, { side: 1, rim: 0.2, w: 2.8, hi: [-12, -14 - H * 0.6, 7.4, 3.8, -0.6, 0.85] });
    if (M) shape(g, poly(7, -37, -7, -25.4, -1, -25, -5, -16, 9, -28.4, 2.6, -29), '#fffbe8', { w: 2, rim: 0 });
    else { for (const x of [-20, -10, 0, 10, 20]) shape(g, ell(x, -21.4 + (x * x) / 88, 1.5), C.steelD, { w: 0, rim: 0 }); line(g, (p) => { p.moveTo(1, -42); p.lineTo(5.6, -37); p.lineTo(2.6, -34); p.lineTo(7, -29); }, 2.4, C.steelD); plaster(g, 12.6, -32, 0.7); plaster(g, 12.6, -32, -0.85); }
  } else {                                                                                                 // a stump with opinions
    shape(g, (p) => { p.moveTo(-28, -11); p.quadraticCurveTo(-22, -20, -23.4, -33); p.lineTo(23.4, -33); p.quadraticCurveTo(22, -20, 28, -11); p.quadraticCurveTo(20, -15, 14, -12.6); p.quadraticCurveTo(7, -18, 0, -13.6); p.quadraticCurveTo(-7, -18, -14, -12.6); p.quadraticCurveTo(-20, -15, -28, -11); p.closePath(); }, C.bark, { side: 1, rim: 0.24 });
    line(g, (p) => { for (const [x, y, l] of [[-16, -24, 7], [-7, -22, 5], [3, -23, 5], [11, -25, 8], [18, -22, 5]]) { p.moveTo(x, y); p.lineTo(x * 1.06, y + l); } }, 2, '#5c3720');
    shape(g, ell(0, -33, 24, 8.6), '#f7d092', { rim: 0 }); line(g, (p) => { ell(1, -32.6, 16, 5.2)(p); ell(1.6, -32.4, 8.4, 2.6)(p); }, 1.9, '#b47a3f');
    tube(g, (p) => { p.moveTo(-9, -34); p.quadraticCurveTo(-10, -40, -6, -43); }, '#8a5530', 2.6, { w: 3.8 }); leaf(g, -5, -43, -0.3, 1, '#8fe35a'); leaf(g, -10, -40.4, -2.6, 1, '#8fe35a');
  }
  if (A) for (const [x, y, r, q] of [[-41, -41, 7.4, 0.2], [42, -42, 6, 0.7]]) shape(g, star(x, y, 5, r, r * 0.46, q), C.gold, { w: 2, rim: 0 });             // still hearing birdsong
  if (B) chips(g, [[-22, 33, 0.4], [21, 31, 1.9], [-9, 36, 1.2], [8, 40, 0.1]], 1.5);
  if (M) flip(g, (k) => shape(k, (p) => { p.moveTo(-20, -21); p.quadraticCurveTo(-33, -14, -29, 4); p.quadraticCurveTo(-28, 14, -37, 21); p.quadraticCurveTo(-21, 22, -20.6, 5); p.quadraticCurveTo(-20.6, -6, -14, -14); p.closePath(); }, '#ff4a58', { w: 2.5, rim: 0 }));      // two locks in front, set with half a can of hairspray
}
