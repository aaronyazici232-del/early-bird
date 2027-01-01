// GOOSE. Two metres of neck and zero chill. The tank of the family: worms chew, she gets angrier.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, fan, wing, glow, dark, lite, alpha, star, rrect, INK, TAU } from './kit.js';

const C = { body: '#ffffff', wing: '#ecf1f9', tip: '#c9d5e6', beak: '#ff8b1f', mouth: '#b3203a', tongue: '#ff6f91', red: '#ff5a48', vest: '#2f2d40', steel: '#b4c3d6', iron: '#71809b', gold: '#ffc93c', brass: '#ffb92e', worm: '#ff9fb0', tooth: '#fff9ea' };

const UP = -Math.PI / 2;
const many = (n, fn) => (g) => { for (let i = 0; i < n; i++) fn(i)(g); };        // n shapes in one path: one fill, one outline
const teye = (g, x, y, r, o = {}) => at(g, x, y, UP, 1, (k) => eye(k, 0, 0, r, o));   // eye of a top-down head: "up" is the back of the skull
const fluff = (x, y, rx, ry, n, d = 1.3, rot = 0) => (g) => {                      // cloud outline: n bumps around an ellipse
  const P = (a, k) => [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  g.moveTo(...P(rot, 1)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...P(rot + ((i + 0.5) / n) * TAU, d), ...P(rot + ((i + 1) / n) * TAU, 1)); g.closePath();
};
const web = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => {                      // big flat slappy foot
  shape(k, (p) => { p.moveTo(-5, -2); p.lineTo(8, -8); p.quadraticCurveTo(7.5, -4, 13, 0); p.quadraticCurveTo(7.5, 4, 8, 8); p.lineTo(-5, 2); p.closePath(); }, C.beak, { w: 2.2, rim: 0.12, rimW: 1.5 });
});
const puff = (g, x, y, s) => shape(g, fluff(x, y, 5.4 * s, 5 * s, 6, 1.42), '#ffffff', { w: 2, rim: 0.12, rimW: 1.6 });
function noWorms(g, r) {                                                           // the only house rule
  shape(g, ell(0, 0, r), '#ffffff', { w: 2.2, rim: 0 });
  const w = (p) => { p.moveTo(-r * 0.5, r * 0.3); p.bezierCurveTo(-r * 0.3, -r * 0.7, -r * 0.05, r * 0.9, r * 0.12, 0); p.quadraticCurveTo(r * 0.2, -r * 0.45, r * 0.5, -r * 0.35); };
  line(g, w, r * 0.32, '#f2839b');
  line(g, (p) => { p.arc(0, 0, r * 0.8, 0, TAU); p.moveTo(-r * 0.55, -r * 0.55); p.lineTo(r * 0.55, r * 0.55); }, r * 0.26, '#f0323f');
}
function megaphone(g, x, y, rot, s) {                                              // points to +x
  at(g, x, y, rot, s, (k) => {
    shape(k, rrect(-9, -3, 7, 6, 2), '#454258', { w: 2.1, rim: 0 });
    shape(k, poly(-3, -4.6, 20, -10.6, 20, 10.6, -3, 4.6), '#ffffff', { w: 2.4, rim: 0.12, rimW: 2, clip: (q) => { q.fillStyle = '#f0323f'; q.fillRect(-4, -12, 9, 24); q.fillRect(12, -14, 4.4, 28); }, hi: [6, -3.6, 9, 1.6, -0.24, 0.5] });
    shape(k, ell(20.5, 0, 4, 12.4), '#f0323f', { w: 2.4, rim: 0 }); shape(k, ell(21.4, 0, 2, 9), '#5b1526', { w: 0, rim: 0 });
  });
}
function horn(g, x, y, rot, s, c = C.brass, can = '#f0323f') {                      // air horn: gas can + brass trumpet, points to +x
  at(g, x, y, rot, s, (k) => {
    if (can) { shape(k, rrect(-21, -5.8, 18, 11.6, 4), can, { w: 2.3, rim: 0.16, rimW: 2, hi: [-12, -2.6, 6, 1.4, 0, 0.55] }); shape(k, rrect(-15, -5.8, 5, 11.6, 0.6), '#ffffff', { w: 1.8, rim: 0 }); }
    shape(k, (p) => { p.moveTo(-5, -3); p.quadraticCurveTo(12, -3, 21, -12); p.lineTo(21, 12); p.quadraticCurveTo(12, 3, -5, 3); p.closePath(); }, c, { w: 2.4, rim: 0.16, rimW: 2.4, hi: [6, -1.4, 9, 1, -0.05, 0.7] });
    shape(k, ell(21, 0, 4.2, 13), lite(c, 0.35), { w: 2.4, rim: 0 }); shape(k, ell(22, 0, 2.1, 9.6), '#7a2414', { w: 0, rim: 0 });
  });
}

// the neck flows out of the body: inked along both sides, soft at the base so it sits on any bird
function neck(g, x0, x1, b, c = C.body) {
  const side = (p, d, back) => { if (back) { p.lineTo(x1, d * 5.6); p.bezierCurveTo(x1 - 9, d * 5.4 + b, x0 + 8, d * 5.6 + b, x0, d * 9); } else { p.moveTo(x0, d * 9); p.bezierCurveTo(x0 + 8, d * 5.6 + b, x1 - 9, d * 5.4 + b, x1, d * 5.6); } };
  shape(g, (p) => { side(p, -1); side(p, 1, true); p.quadraticCurveTo(x0 - 5, 0, x0, -9); p.closePath(); }, c, { w: 0, rim: 0.14, rimW: 2.4 });
  line(g, (p) => { side(p, -1); side(p, 1); }, 2.6);
}
// face and scowl of the top-down head, origin = head centre, f = face colour. a = 1 is a full HONK
function face(g, a, f, o = {}) {
  if (a > 0.05) {                                                                  // lower bill, red mouth, tongue
    shape(g, loop(4, -8.6, 12, -8.4, 17, 0, 12, 8.4, 4, 8.6), dark(C.beak, 0.14), { w: 2.3, rim: 0 });
    shape(g, loop(3, -6.4, 11.4, -6, 14.8, 0, 11.4, 6, 3, 6.4), C.mouth, { w: 0, rim: 0 });
    shape(g, ell(11.4, 0, 3, 3.2), C.tongue, { w: 0, rim: 0 });
  }
  shape(g, ell(0, 0, 10.8, 10.6), f, { rimW: 3, rim: 0.14 });
  const L = 12 - a * 7;                                                             // the upper bill folds back when she screams
  shape(g, (p) => { p.moveTo(4.6, -6.6); p.bezierCurveTo(5 + L * 0.5, -7.6, 5 + L, -5.6, 5 + L, 0); p.bezierCurveTo(5 + L, 5.6, 5 + L * 0.5, 7.6, 4.6, 6.6); p.quadraticCurveTo(7.4, 0, 4.6, -6.6); p.closePath(); }, C.beak, { w: 2.3, rim: 0.14, rimW: 2, hi: [6.6 + L * 0.5, 0, L * 0.28, 2, 0, 0.4] });
  if (a < 0.5) shape(g, many(2, (i) => ell(11.6, i ? 2.6 : -2.6, 1.6, 0.9)), INK, { w: 0, rim: 0 });
  mirror(g, (m) => {
    teye(m, 2.4, 7, 6.7, { p: 0.48 - a * 0.14, lx: 0.1, ly: 0.7, lid: o.noBrow ? 0 : 0.26, lidRot: 0.5, lidC: f });
    if (!o.noBrow) line(m, (p) => { p.moveTo(5.6, 1); p.lineTo(-3.8, 9.8); }, 3.8);      // the famous eyebrows
  });
}
function plate(g, x, rx, ry, c = C.steel) { shape(g, ell(x, 0, rx, ry), c, { rim: 0.24, rimW: 2.6, w: 2.4, hi: [x - rx * 0.62, 0, 1.6, ry * 0.5, 0, 0.55] }); }

export const goose = {
  parts: {
    under(g, o) {
      const a = o.atk;
      mirror(g, (k) => web(k, 8 + a * 5, 17, 0.42 - a * 0.2, 1.08));
      fan(g, -20, 3, 15, 13, 0.95, C.body, C.wing);
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, S = o.spec === 1, a = o.atk, f = 0.08 - o.t * 0.12 - a * 0.7, wy = 15.5 + a * 2;
      if (T === 0) shape(g, loop(13, 0, 8, 12, -6, 18.5, -19, 14.5, -26, 0, -19, -14.5, -6, -18.5, 8, -12), C.body, { rimW: 5, rim: 0.14 });
      else shape(g, fluff(-6, 0, T < 3 ? 21.5 : 20, T < 3 ? 22 : 19, 10, 1.28, 0.31), C.body, { rimW: 5, rim: 0.14 });
      if (T === 1 || T === 2) line(g, (p) => { for (const [x, y] of [[-20, 0], [-13, 7], [-13, -7]]) { p.moveTo(x, y - 3); p.quadraticCurveTo(x - 3.4, y, x, y + 3); } }, 1.8, C.tip);
      mirror(g, (k) => wing(k, 5, (T === 1 || T === 2 ? 17 : 0) || wy, T === 1 || T === 2 ? 25 : 31, T === 1 || T === 2 ? 16 : 19, f, C.wing, C.tip));
      if (A && T === 3) {                                                             // security vest over the shoulders
        shape(g, loop(12, 0, 9, 11, 2, 17.5, -6, 12, -18, 13, -23, 0, -18, -13, -6, -12, 2, -17.5, 9, -11), C.vest, { rimW: 3, rim: 0.35 });
        at(g, -10, 0, -UP, 1, (k) => noWorms(k, 8.4));
      }
      if (A && T >= 4) {                                                              // full plate, polished daily
        plate(g, -19, 9, 11); plate(g, -12, 11, 15); plate(g, -4, 12, 17); plate(g, 4, 10, 14.5);
        mirror(g, (k) => { shape(k, loop(13, 13, 8, 23, -4, 25, -12, 18, -6, 10, 6, 8), C.steel, { rim: 0.22, rimW: 2.6, w: 2.5, hi: [1, 14.5, 7, 2.2, -0.1, 0.6] }); line(k, (p) => { p.moveTo(9, 21.4); p.quadraticCurveTo(-2, 23.6, -9, 18.4); }, 2.4, C.gold); });
      }
      if (S && T === 3) megaphone(g, 20 - a * 4, 20, -0.06, 1);
      if (S && T >= 4) mirror(g, (k) => horn(k, 18 - a * 5, 21, 0.06, 1.02));
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, S = o.spec === 1, a = o.atk, hx = 24.4 + a * 2, b = (1 - a) * (o.t ? -2 : 2.4), f = T === 2 ? C.red : C.body;
      if (T === 2) for (const d of [1, -1]) { puff(g, hx - 8, d * 15, 0.95); puff(g, hx - 15, d * 23, 1.35); }                          // steam
      neck(g, 1, hx - 3, b);
      if (A && T === 3) {
        shape(g, many(2, (i) => (i ? poly(4, 2, 13, 5, 6, 13) : poly(4, -2, 13, -5, 6, -13))), '#ffffff', { w: 2, rim: 0 });               // shirt collar
        const coil = (p) => { p.moveTo(hx - 4, -10); p.bezierCurveTo(hx - 6, -17, hx - 10, -7, hx - 12, -13); p.bezierCurveTo(hx - 14, -18, hx - 18, -8, hx - 21, -13); };
        line(g, coil, 4.4); line(g, coil, 2, '#6fe0ff');
      }
      if (A && T >= 4) for (let i = 0; i < 4; i++) shape(g, ell(5 + i * (hx - 13) / 4, b * [0.3, 0.8, 0.8, 0.4][i], 4.6, [9.6, 8.2, 7.6, 7.4][i]), C.steel, { rim: 0.2, rimW: 2, w: 2.3, hi: [5 + i * (hx - 13) / 4, 0, 1.2, 3.6, 0, 0.6] });
      at(g, hx, 0, 0, 1.08, (k) => {
        face(k, a, f, { noBrow: A && T >= 4 });
        if (A && T >= 4) {                                                            // helmet: the visor has eyebrows too
          shape(k, loop(7.6, 0, 2, 3, -3, 11.6, -9, 10.6, -13, 0, -9, -10.6, -3, -11.6, 2, -3), C.steel, { rim: 0.2, rimW: 2.4, w: 2.6, hi: [-6, -4, 2.6, 2.4, 0.4, 0.7] });
          line(k, (p) => { p.moveTo(-4, 11); p.quadraticCurveTo(-0.4, 3, 6.4, 0); p.quadraticCurveTo(-0.4, -3, -4, -11); }, 2.2, C.gold);
          shape(k, loop(2, 0, -4, 3.6, -13, 5, -22, 2.4, -19, 0, -22, -2.4, -13, -5, -4, -3.6), '#f0323f', { rim: 0.16, rimW: 2, w: 2.3, hi: [-8, 0, 6, 1.2, 0, 0.45] });
        }
        if (S && T >= 4) {                                                            // ear defenders: she is loud, not stupid
          line(k, (p) => { p.moveTo(-5, -11); p.quadraticCurveTo(-9, 0, -5, 11); }, 5.6); line(k, (p) => { p.moveTo(-5, -11); p.quadraticCurveTo(-9, 0, -5, 11); }, 2.8, '#3f7bff');
          mirror(k, (m) => shape(m, rrect(-9, 8.6, 9.4, 6.4, 3), '#3f7bff', { w: 2.2, rim: 0.14, rimW: 1.6, hi: [-5, 10.4, 2.4, 1, 0, 0.6] }));
        }
      });
    },
    over() {},
  },
  dino(g, o) {                                                                                                  // tier 5: ankylosaurus, a tank with feathers and a grudge
    const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M, a = o.atk, sw = (o.t - 0.5) * 7;
    const c = M ? { shell: '#ffc02e', knob: '#ffe88a', spike: '#ff5a3d', face: C.red } : A ? { shell: '#8d9db5', knob: '#dbe5ef', spike: '#cfdae6', face: C.body } : { shell: '#ff9433', knob: C.brass, spike: '#fff1d6', face: C.body };
    const q0 = [-16, 0, -26, sw * 0.2, -34, sw * 0.8, M ? -44 : -42, sw], q1 = [-16, 0, -46, -6, -58, 26, -33, 42], sg = B ? 0 : a, q = q0.map((v, i) => v + (q1[i] - v) * sg);        // idle tail, tail clubbing round the side
    const bz = (t) => [0, 1].map((i) => (1 - t) * (1 - t) * (1 - t) * q[i] + 3 * (1 - t) * (1 - t) * t * q[2 + i] + 3 * (1 - t) * t * t * q[4 + i] + t * t * t * q[6 + i]);
    at(g, 0, 0, 0, M ? 1.38 : 1, (k) => {
      if (M) { glow(k, 0, 0, 62, '#ff7a1f', 0.65); for (const [r, w] of [[60, 2], [52, 3]]) line(k, (p) => { p.arc(0, 0, r, -0.75, 0.75); p.moveTo(-r, 0); p.arc(0, 0, r, Math.PI - 0.5, Math.PI + 0.5); }, w, alpha('#fff3b0', 0.85)); }
      const tail = (p) => { p.moveTo(q[0], q[1]); p.bezierCurveTo(q[2], q[3], q[4], q[5], q[6], q[7]); };
      tube(k, tail, C.body, 10, { w: 5 });
      for (const t of [0.42, 0.66, 0.9]) { const [x, y] = bz(t), [u, v] = bz(t + 0.05); at(k, x, y, Math.atan2(v - y, u - x), 1, (m) => shape(m, rrect(-2.4, -6.6, 4.8, 13.2, 2), c.shell, { w: 2, rim: 0.14, rimW: 1.4 })); }
      at(k, q[6], q[7], Math.atan2(q[7] - q[5], q[6] - q[4]), 1, (m) => {
        if (B) { shape(m, rrect(-3, -4.4, 8, 8.8, 2), C.brass, { w: 2.2, rim: 0.12, rimW: 1.6 }); shape(m, ell(11 - a * 2, 0, 8.6 - a * 2, 9.4 + a * 2.6), '#f0323f', { rimW: 3, hi: [9, -4, 4, 2.4, 0.3, 0.7] }); }          // B: the rubber bulb of a clown horn. Squeeze it
        else { shape(m, star(6, 0, 9, M ? 17 : 14.6, 9.6, 0.2), c.spike, { w: 2.2, rim: 0.12, rimW: 2 }); shape(m, ell(6, 0, M ? 11 : 10, M ? 11 : 10), M ? c.shell : '#6d7d97', { rimW: 3, hi: [3.6, -4, 3.6, 2.2, 0.3, 0.75] }); }
      });
      mirror(k, (m) => { web(m, 15 + a * 3, 21, 0.4, 1.22); web(m, -13, 21.5, 1.05, 1.12); });
      shape(k, many(10, (i) => { const n = i % 5, d = i < 5 ? 1 : -1, t = 0.62 + n * 0.5, x = -4 + Math.cos(t) * 23, y = Math.sin(t) * 21.4 * d, L = M ? 13 : A ? 10 : 7, e = Math.atan2(Math.sin(t) * d, Math.cos(t) - 0.35), ex = Math.cos(e), ey = Math.sin(e); return poly(x - ey * 5, y + ex * 5, x + ex * L, y + ey * L, x + ey * 5, y - ex * 5); }), c.spike, { w: 2.3, rim: 0.12, rimW: 2 });                  // side spikes
      shape(k, fluff(-4, 0, 22.4, 20.6, 13, 1.17), C.body, { rimW: 4, rim: 0.14 });
      shape(k, loop(15, 0, 9, 12.6, -5, 17.4, -19, 13, -25, 0, -19, -13, -5, -17.4, 9, -12.6), c.shell, { rimW: 4, hi: [-4, 0, 16, 3, 0, 0.18] });
      if (!A) mirror(k, (m) => { if (M) horn(m, -10 - a * 3, 25, 1.0, 0.86, C.brass, null); horn(m, (M ? 16 : 13) - a * 5, M ? 24 : 22, 0.1, M ? 1.3 : 1.1, C.brass, null); });
      const K = [[-18, 0, 5], [-7, 0, 5.6], [-14, 10.4, 4.4], [-14, -10.4, 4.4], [-2.6, 12, 4.8], [-2.6, -12, 4.8], [4.6, 0, 5]];
      shape(k, many(7, (i) => ell(K[i][0], K[i][1], K[i][2])), c.knob, { w: 2.2, rim: 0.12, rimW: 1.6 });                     // A: iron studs. B and mega: every stud is one more horn
      if (A) shape(k, many(7, (i) => ell(K[i][0] + 0.8, K[i][1], K[i][2] * 0.4)), '#ffffff', { w: 0, rim: 0 });
      else shape(k, many(7, (i) => ell(K[i][0], K[i][1], K[i][2] * 0.5)), M ? '#ff4a26' : '#7a2414', { w: 1.6, rim: 0 });
      const hx = (M ? 35 : 34) + a * 1.4;
      if (M) for (const d of [1, -1]) { puff(k, hx - 8, d * 17, 1.05); puff(k, hx - 15, d * 25, 1.3); }
      neck(k, 9, hx - 5, (1 - a) * (o.t ? -1 : 1.2));
      shape(k, many(2, (i) => ell(14 + i * 6, 0, 3.8, 9.4 - i * 1)), c.shell, { w: 2.2, rim: 0.16, rimW: 1.6 });                // collar
      at(k, hx, 0, 0, M ? 1.42 : 1.34, (h) => {
        shape(h, many(2, (i) => { const d = i ? 1 : -1; return poly(-1, d * 8.6, -13, d * 15.6, -8.6, d * 4.6); }), c.spike, { w: 2, rim: 0.12, rimW: 1.6 });          // head horns
        face(h, a, c.face);
        shape(h, loop(-3.6, 0, -6.4, 4.4, -10.4, 5, -11.4, 0, -10.4, -5, -6.4, -4.4), c.shell, { w: 2, rim: 0.12, rimW: 1.4, hi: [-7.6, 0, 1.4, 2.2, 0, 0.5] });          // brow plate
        if (M) shape(h, poly(-2, 0, -5, 3.4, -6, 8.6, -9.4, 4.6, -14.6, 5.4, -11.6, 0, -14.6, -5.4, -9.4, -4.6, -6, -8.6, -5, -3.4), '#ffe45c', { w: 2, rim: 0.12, rimW: 1.4 });                                                                    // crown: queen of the pond
      });
    });
  },

  // Front view. Three things make her: the neck, the eyebrows, and a bill that has never once smiled.
  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return tankFace(g, o);
    const fluffy = T === 1, hot = T === 2, bouncer = A && T === 3, knight = A && T >= 4, loud = B && T === 3, twin = B && T >= 4;
    const ticks = (L) => line(g, (p) => { for (const [x, y] of L) { p.moveTo(x - 4, y - 1.6); p.quadraticCurveTo(x, y + 3.4, x + 4, y - 1.6); } }, 2.2, C.tip);
    if (hot) flip(g, (k) => { puff(k, -27.6, -5, 1.3); puff(k, -40.4, -14, 2.2); });                                                                     // steam, both ears
    // body and neck in one piece, like a very angry bottle
    if (fluffy) {
      shape(g, fluff(0, 54, 42, 21, 13, 1.24, 0.1), C.body, { side: 1, rim: 0.14 });
      flip(g, (k) => shape(k, loop(-31, 44, -41, 41, -48, 49, -44, 58, -32, 56), C.wing, { side: 1, rim: 0.14 }));
      shape(g, fluff(0, 16, 28, 20, 11, 1.26, 0.28), C.body, { side: 1, rim: 0.14 });
      sleeper(g, -1, 16.4, 1.3); shape(g, fluff(0, 32, 17, 6.4, 7, 1.36, 0.2), C.body, { side: 1, sx: 3, sy: 4, rim: 0.12 });                                       // tucked in
      ticks([[-20, 17], [20, 20], [-20, 49], [20, 49], [0, 47]]);
    } else {
      shape(g, bouncer ? loop(-50, 64, -45, 43, -25, 32, -12.6, 18, -11.6, 2, -12, -18, 12, -18, 11.6, 2, 12.6, 18, 25, 32, 45, 43, 50, 64) : loop(-38, 62, -35, 46, -20, 35, -12.4, 20, -11.6, 2, -12, -18, 12, -18, 11.6, 2, 12.4, 20, 20, 35, 35, 46, 38, 62), C.body, { side: 1, rim: 0.14, clip: (q) => { q.fillStyle = alpha('#1d0f2b', 0.16); q.beginPath(); q.ellipse(2, -1, 17, 9, 0, 0, TAU); q.fill(); } });
      if (!A) ticks([[-9, 40], [9, 40], [0, 46]]);
      if (!A && !twin) flip(g, (k, s) => { if (loud && s < 0) return; shape(k, loop(-22, 41, -35, 39, -46, 48, -45, 63, -27, 63), C.wing, { side: 1, rim: 0.14 }); line(k, (p) => { p.moveTo(-40, 48.6); p.quadraticCurveTo(-35, 52.6, -29, 49); }, 2, C.tip); });
    }
    if (bouncer) {
      shape(g, (p) => { p.moveTo(-37, 64); p.bezierCurveTo(-41, 46, -32, 34, -14, 27); p.quadraticCurveTo(-9, 46, 0, 62); p.quadraticCurveTo(9, 46, 14, 27); p.bezierCurveTo(32, 34, 41, 46, 37, 64); p.closePath(); }, C.vest, { side: 1, rim: 0.35 });
      shape(g, poly(-3.4, 31, 3.4, 31, 5.4, 62, -5.4, 62), '#3a3550', { w: 2.3, rim: 0 }); shape(g, poly(-4.8, 27, 4.8, 27, 3, 34, -3, 34), '#3a3550', { w: 2.3, rim: 0 });      // shirt, tie, no mercy
      flip(g, (k) => shape(k, poly(-1.8, 28, -13.6, 21, -18, 30, -8.4, 38.6), '#ffffff', { w: 2.3, rim: 0 }));
      at(g, -22.4, 41, -0.12, 1, (k) => noWorms(k, 8.4));
    }
    if (knight) {
      for (const [y, w] of [[31, 18], [23, 16], [15, 15], [7, 14.4]]) shape(g, rrect(-w, y - 5, w * 2, 10, 5), C.steel, { side: 1, sx: 4, sy: 3, rim: 0.22, hi: [-w * 0.5, y - 1, w * 0.3, 1.4, 0, 0.7] });
      shape(g, loop(-26, 62, -24, 43, 0, 35, 24, 43, 26, 62), C.steel, { side: 1, rim: 0.22 }); line(g, (p) => { p.moveTo(0, 38); p.lineTo(0, 54); }, 2.4, C.gold);
      flip(g, (k) => { shape(k, loop(-16, 46, -23, 34, -37, 31, -48, 41, -50, 57, -34, 55), C.steel, { side: 1, rim: 0.2, hi: [-36, 38, 7, 2.6, -0.3, 0.75] }); line(k, (p) => { p.moveTo(-47, 50); p.quadraticCurveTo(-32, 50, -20, 42); }, 2.8, C.gold); });
      toothache(g, -38, 25, 1);
    }
    at(g, 0, hot ? -7 : knight ? -12 : twin ? -17 : -20, 0, hot ? 0.93 : 1, (k) => {
      const f = hot ? C.red : C.body;
      if (knight) shape(k, (p) => { p.moveTo(-5, -24); p.bezierCurveTo(4, -42, 32, -42, 43, -24); p.bezierCurveTo(51, -10, 48, 6, 41, 13); p.bezierCurveTo(40, 2, 36, -4, 31, -4); p.bezierCurveTo(32, -10, 24, -15, 16, -14); p.closePath(); }, '#f0323f', { side: 1, rim: 0.18, hi: [17, -31, 10, 2.6, 0.2, 0.45] });
      if (twin) line(k, HOOP, 8.6);
      if (fluffy) shape(k, fluff(0, -4, 24.6, 20, 13, 1.17, 0.12), f, { side: 1, rim: 0.14 });
      else shape(k, SKULL, f, { side: 1, rim: 0.14, hi: hot ? [-12, -18, 6, 2.6, -0.5, 0.45] : null });
      if (hot) {
        honk(k, 17, 17.4); glare(k, { p: 0.24, lx: 0.1, ly: 0.2, lid: 0.2, lidRot: 0.42, lidC: C.red }, null, { r: 9.4, brow: null });
        at(k, 0, -30, 0, 0.84, (q) => brows(q)); line(k, (p) => { for (const d of [-1, 1]) { p.moveTo(d * 9, -28.6); p.lineTo(d * 10.6, -32.4); p.moveTo(d * 16, -25); p.lineTo(d * 18.4, -29); } }, 2.2);                    // she honked so hard that they took off
      } else if (fluffy) { billShut(k); glare(k, { lx: 1.15, ly: 1, p: 0.42 }, null, { r: 9.4, y: -4.4, d: 3.4 }); }      // she has noticed
      else if (bouncer) { billShut(k); glare(k, { lx: 0.3, ly: 0.75, p: 0.38 }, { lx: -0.1, ly: 0.75, p: 0.38 }, { flat: [0.3, 0.13], d: 0.6 }); }      // dead calm. You are not on the list
      else if (knight) {
        billShut(k); glare(k, { lx: 0.25 });
        flip(k, (m) => shape(m, loop(-24, -8, -28.6, 2, -26, 13, -17, 20, -13.6, 15, -20, 8, -20, -2), C.steel, { side: 1, sx: 2, sy: 3, rim: 0.2 }));
        shape(k, (p) => { p.moveTo(-28, -6); p.bezierCurveTo(-29, -36, 29, -36, 28, -6); p.quadraticCurveTo(12, -11, 0, 0); p.quadraticCurveTo(-12, -11, -28, -6); p.closePath(); }, C.steel, { side: 1, rim: 0.2, hi: [-12, -19, 7, 3, -0.4, 0.8] });
        line(k, (p) => { p.moveTo(-24.6, -9); p.quadraticCurveTo(-12, -13.4, 0, -3.6); p.quadraticCurveTo(12, -13.4, 24.6, -9); }, 2.8, C.gold);                    // even the helmet is frowning
      } else if (loud) { honk(k, 17, 17); glare(k, { lx: 0.5, p: 0.32 }, { lx: 0.2, p: 0.32 }, { d: 1 }); }
      else if (twin) {
        grin(k); glare(k, { ly: 0.1, p: 0.36, lid: 0.3, lidRot: 0.36 });
        line(k, HOOP, 4.6, '#3f7bff'); flip(k, (m) => shape(m, rrect(-33, -11, 11, 21, 5), '#3f7bff', { side: 1, sx: 3, sy: 3, rim: 0.18, hi: [-29, -5, 1.6, 4, 0, 0.6] }));       // ear defenders. She is loud, not stupid
      } else { billShut(k); glare(k); }
      if (bouncer) { const coil = (p) => { p.moveTo(23, 3); p.bezierCurveTo(31, 8, 12, 11, 18, 16); p.bezierCurveTo(25, 21, 11, 24, 16, 29); p.bezierCurveTo(21, 34, 14, 37, 17, 43); p.lineTo(18, 50); }; line(k, coil, 5.6); line(k, coil, 2.6, '#6fe0ff'); shape(k, ell(23.6, -1, 4, 5), '#454258', { w: 2.2, rim: 0 }); }
    });
    if (loud) {
      shape(g, loop(22, 40, 27, 27, 38, 30, 47, 42, 48, 64, 24, 64), C.wing, { side: 1, rim: 0.14 });
      megaphone(g, 17, 3, 0.62, 1.5);
      shape(g, many(3, (i) => ell(17.4 + i * 4.6, 23.6 + i * 3.4, 5.2, 3.4, -0.85)), C.wing, { w: 2.2, rim: 0 });                                          // feathery fingers
      line(g, (p) => { for (const a of [2.7, 3.1, 3.5]) { p.moveTo(Math.cos(a) * 33, -20 + Math.sin(a) * 28); p.lineTo(Math.cos(a) * 42, -20 + Math.sin(a) * 36); } }, 2.6);
    }
    if (twin) flip(g, (k) => {                                                                                                                                 // two air horns, aimed at you
      shape(k, rrect(-41, 18, 15, 36, 5), '#f0323f', { side: 1, sx: 4, sy: 3, rim: 0.18 }); shape(k, rrect(-41, 27, 15, 7, 1), '#ffffff', { w: 2, rim: 0 });
      bell(k, -33.4, 7, 15.4);
      shape(k, loop(-48, 62, -50, 46, -44, 38, -30, 38, -22, 42, -20, 50, -24, 62), C.wing, { side: 1, rim: 0.14 }); line(k, (p) => { for (const x of [-39, -30]) { p.moveTo(x, 39); p.lineTo(x + 1, 46); } }, 2.2);
    });
  },
};

// ---------------------------------------------------------------- front view pieces, origin between the eyes
const SKULL = loop(-25, -3, -21, -18, 0, -26, 21, -18, 25, -3, 18, 11, 0, 16, -18, 11);
const HOOP = (p) => { p.moveTo(-27, 0); p.bezierCurveTo(-28, -36, 28, -36, 27, 0); };
// the famous eyebrows, in one piece. d lifts them, flat = [left, right] how level they are
function brows(g, c = INK, d = 0, flat = [0, 0]) {
  if (flat[0]) shape(g, ell(0, -5 - d, 5, 3.4), c, { w: 2, rim: 0 });
  flip(g, (k, s) => at(k, 0, -d, -flat[s < 0 ? 1 : 0], 1, (q) => shape(q, (p) => { p.moveTo(0.6, -1.4); p.quadraticCurveTo(-11, -9, -23, -12); p.quadraticCurveTo(-26, -16, -23, -20); p.quadraticCurveTo(-10, -16, 0.6, -8); p.closePath(); }, c, { w: 2, rim: 0 })));
  if (c !== INK) shape(g, poly(-2, -7 - d, 2, -7 - d, 2, -4.4 - d, 0, -3 - d, -2, -4.4 - d), c, { w: 0, rim: 0 });
}
// two furious little eyes. L, R: eye options, r radius, x gap
function glare(g, L = {}, R = null, o = {}) {
  const { r = 8.2, x = 11.4, y = -3.4, d = 0, flat, brow = INK } = o;
  eye(g, -x, y, r, { p: 0.4, lx: 0.35, ly: 0.25, lidC: C.body, ...L }); eye(g, x, y, r, { p: 0.4, lx: -0.35, ly: 0.25, lidC: C.body, ...(R || { ...L, lx: -(L.lx ?? 0.35), lidRot: -(L.lidRot || 0) }) });
  if (brow) brows(g, brow, d, flat);
}
const nostrils = (g, y = 1, s = 1) => flip(g, (k) => shape(k, ell(-3.6 * s, y, 1.3 * s, 2 * s, 0.35), '#7a2c12', { w: 0, rim: 0 }));
const upperBill = (p) => { p.moveTo(-19, 14.6); p.bezierCurveTo(-23, 8, -13, 6, -9.4, 1.4); p.quadraticCurveTo(-6, -5, 0, -5); p.quadraticCurveTo(6, -5, 9.4, 1.4); p.bezierCurveTo(13, 6, 23, 8, 19, 14.6); p.quadraticCurveTo(10, 9.4, 0, 9.4); p.quadraticCurveTo(-10, 9.4, -19, 14.6); p.closePath(); };
// a closed bill, frowning so hard that the corners hang down. under = bulldog version, lower teeth first
function billShut(g, s = 1, under = false) {
  at(g, 0, 0, 0, s, (k) => {
    shape(k, under ? loop(-14, 10, 0, 6, 14, 10, 10.4, 18, 0, 20.4, -10.4, 18) : loop(-12, 10, 0, 6, 12, 10, 8.4, 17, 0, 19, -8.4, 17), dark(C.beak, 0.16), { rim: 0, w: 2.4 });
    shape(k, upperBill, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-6, 1.6, 3, 1.8, -0.7, 0.7] });
    if (under) shape(k, many(2, (i) => { const x = i ? 8.4 : -8.4; return poly(x - 3, 12.6, x + (i ? 0.8 : -0.8), 3.4, x + 3, 12.6); }), C.tooth, { w: 1.9, rim: 0 });
    nostrils(k);
  });
}
// HONK. w = half width, h = how far the lower bill drops. Yes, those are teeth on the tongue
function honk(g, w, h, throat) {
  const u = (x, y, d) => (p) => { p.moveTo(-x, y); p.bezierCurveTo(-x * 1.15, y + d * 0.75, -x * 0.66, y + d, 0, y + d); p.bezierCurveTo(x * 0.66, y + d, x * 1.15, y + d * 0.75, x, y); p.quadraticCurveTo(0, y - 9, -x, y); p.closePath(); };
  shape(g, u(w, 8, h + 2), dark(C.beak, 0.16), { rim: 0, w: 2.6 });
  shape(g, u(w - 3.6, 7.6, h - 2.4), '#7d1231', { rim: 0, w: 2, clip: (q) => {
    if (throat) throat(q);
    q.beginPath(); loop(-w * 0.52, 8 + h, -w * 0.5, 9 + h * 0.5, 0, 7 + h * 0.4, w * 0.5, 9 + h * 0.5, w * 0.52, 8 + h, 0, 10 + h)(q); q.fillStyle = C.tongue; q.fill(); q.strokeStyle = INK; q.lineWidth = 1.8; q.stroke();
  } });
  shape(g, many(5, (i) => { const d = i - 2, x = d * w * 0.2, y = 9.4 + h * 0.46 + d * d * 0.5; return poly(x - 1.9, y + 1, x, y - 4, x + 1.9, y + 1); }), C.tooth, { w: 1.3, rim: 0 });
  shape(g, (p) => { p.moveTo(-w - 1.6, 11); p.bezierCurveTo(-w - 4, 3, -12, 2, -8.4, -2); p.quadraticCurveTo(-5, -7, 0, -7); p.quadraticCurveTo(5, -7, 8.4, -2); p.bezierCurveTo(12, 2, w + 4, 3, w + 1.6, 11); p.quadraticCurveTo(w * 0.5, 2.6, 0, 2.6); p.quadraticCurveTo(-w * 0.5, 2.6, -w - 1.6, 11); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-5.6, -1.6, 2.8, 1.5, -0.6, 0.7] });
  nostrils(g, -2.6, 0.8);
}
// the only smile she has, and it is the wrong one
function grin(g) {
  shape(g, loop(-15, 9, 0, 8, 15, 9, 9, 19, 0, 21.6, -9, 19), dark(C.beak, 0.16), { rim: 0, w: 2.4 });
  shape(g, (p) => { p.moveTo(-19, 4); p.quadraticCurveTo(0, 11, 19, 4); p.quadraticCurveTo(13, 18, 0, 18); p.quadraticCurveTo(-13, 18, -19, 4); p.closePath(); }, C.tooth, { w: 2.2, rim: 0 });
  line(g, (p) => { p.moveTo(-15, 9.6); for (let i = 1; i < 9; i++) p.lineTo(-15 + i * 3.75, (i % 2 ? 16.4 : 11.6) - Math.abs(i - 4) * 0.6); }, 1.6);
  shape(g, (p) => { p.moveTo(-21.4, 2); p.bezierCurveTo(-16, 6, -12, 5, -9.4, 1.4); p.quadraticCurveTo(-6, -5, 0, -5); p.quadraticCurveTo(6, -5, 9.4, 1.4); p.bezierCurveTo(12, 5, 16, 6, 21.4, 2); p.quadraticCurveTo(13, 11, 0, 11); p.quadraticCurveTo(-13, 11, -21.4, 2); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-6, 1.6, 3, 1.8, -0.7, 0.7] });
  nostrils(g);
}
// a worm, fast asleep in the warmest bed of the whole garden
function sleeper(g, x, y, s) {
  at(g, x, y, 0, s, (k) => {
    shape(k, ell(0, 0, 8, 7.6), C.worm, { side: 1, sx: 2, sy: 2, rim: 0.14, w: 2.3 });
    shape(k, many(2, (i) => ell(i ? 4.6 : -4.6, 2.6, 1.9, 1.3)), '#ff6f8f', { w: 0, rim: 0 });
    line(k, (p) => { for (const d of [-3.2, 3.2]) { p.moveTo(d - 1.9, -0.4); p.quadraticCurveTo(d, 1.9, d + 1.9, -0.4); } p.moveTo(-1.4, 3.4); p.quadraticCurveTo(0, 5, 1.4, 3.4); }, 1.6);
    shape(k, (p) => { p.moveTo(-7.6, -2.6); p.bezierCurveTo(-7, -12, 4, -13, 13, -7); p.quadraticCurveTo(7.4, -7, 7.4, -3); p.quadraticCurveTo(0, -6, -7.6, -2.6); p.closePath(); }, '#3f7bff', { w: 2.2, rim: 0, hi: [-2, -8, 3, 1.1, -0.3, 0.5] }); shape(k, ell(13.6, -5.6, 2.9), '#ffffff', { w: 1.9, rim: 0 });
  });
}
// an air horn pointing straight at you
function bell(g, x, y, r, c = C.brass) { shape(g, ell(x, y, r), c, { rimW: r * 0.16, rim: 0.2, hi: [x - r * 0.52, y - r * 0.62, r * 0.3, r * 0.14, -0.8, 0.95] }); shape(g, ell(x, y, r * 0.64), '#7a2414', { w: 2.2, rim: 0.35, rimW: r * 0.16 }); shape(g, ell(x, y, r * 0.22), '#33101a', { w: 0, rim: 0 }); }
// a worm who has just bitten into two centimetres of steel
function toothache(g, x, y, s) {
  at(g, x, y, 0, s, (k) => {
    tube(k, (p) => { p.moveTo(-16, 12); p.bezierCurveTo(-16, -10, -6, -12, 0, -2); }, C.worm, 6.4, { w: 4.2 });
    shape(k, ell(0, 0, 6.6, 6), C.worm, { w: 2.1, rim: 0 }); shape(k, ell(0.6, 3, 3.6, 2.2), '#8f1d35', { w: 1.4, rim: 0 });
    line(k, (p) => { for (const d of [-2.6, 3]) { p.moveTo(d - 1.3, -3.2); p.lineTo(d + 1.3, -0.6); p.moveTo(d + 1.3, -3.2); p.lineTo(d - 1.3, -0.6); } }, 1.4);
    for (const [a, b, r] of [[10, -5, 0.5], [12, 2, 1.2]]) at(k, a, b, r, 1, (q) => shape(q, rrect(-1.9, -2.2, 3.8, 4.4, 1), '#ffffff', { w: 1.5, rim: 0 }));
  });
}

// tier 5 from the front: a wall of armour with a goose in the middle of it
function tankFace(g, o) {
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M;
  const c = M ? { shell: '#ffc02e', knob: '#ffe88a', spike: '#ff5a3d', face: C.red } : A ? { shell: '#8d9db5', knob: '#dbe5ef', spike: '#cfdae6', face: C.body } : { shell: '#ff9433', knob: C.brass, spike: '#fff1d6', face: C.body };
  if (M) { glow(g, 0, 0, 62, '#ff7a1f', 0.9); for (const q of [0.7, -0.7, 1.5, -1.5]) { const a = UP + q; horn(g, Math.cos(a) * 17, 5 + Math.sin(a) * 17, a, 1.22, C.brass, null); } }
  else {
    tube(g, (p) => { p.moveTo(34, 12); p.quadraticCurveTo(47, -8, 37, -26); }, C.body, 9, { w: 5 });                                                                // tail up, ready to swing or to squeeze
    if (A) { shape(g, star(35, -33, 9, 16, 10.4, 0.2), c.spike, { w: 2.4, rim: 0.12, rimW: 2 }); shape(g, ell(35, -33, 10.6), '#6d7d97', { side: 1, sx: 3, sy: 3, rim: 0.24, hi: [31.6, -37, 3.6, 2.2, -0.5, 0.75] }); }
    else { shape(g, rrect(31, -26, 10, 8, 2), C.brass, { w: 2.3, rim: 0.1 }); shape(g, ell(35.4, -35, 12, 12.6), '#f0323f', { side: 1, rim: 0.18, hi: [31, -40, 3.6, 2.4, -0.5, 0.8] }); }
    shape(g, many(9, (i) => { const a = Math.PI + 0.1 + (i * (Math.PI - 0.2)) / 8, x = Math.cos(a) * 39, y = 22 + Math.sin(a) * 47, L = B ? 8 : 10, e = Math.atan2(Math.sin(a) * 1.1, Math.cos(a)), ex = Math.cos(e), ey = Math.sin(e); return poly(x - ey * 6, y + ex * 6, x + ex * L, y + ey * L, x + ey * 6, y - ex * 6); }), c.spike, { w: 2.4, rim: 0.12, rimW: 2 });
  }
  shape(g, (p) => { p.moveTo(-42, 62); p.bezierCurveTo(-44, -44, 44, -44, 42, 62); p.closePath(); }, c.shell, { side: 1, rim: 0.2 });
  if (A) flip(g, (k) => { for (const [x, y, r] of [[-33, 20, 5], [-35, 36, 5.4]]) shape(k, ell(x, y, r), c.knob, { w: 2.2, rim: 0, hi: [x - 1.4, y - 1.6, 1.6, 1.2, 0, 0.9] }); });
  else flip(g, (k) => bell(k, -36, M ? 30 : 23, M ? 12 : 12.6));
  shape(g, loop(-22, 62, -24, 42, -16, 26, 16, 26, 24, 42, 22, 62), C.body, { side: 1, rim: 0.14 });
  flip(g, (k) => { shape(k, loop(-43, 64, -42, 48, -35, 41.6, -27, 40, -19, 42, -13, 49, -13, 64), C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16 }); line(k, (p) => { p.moveTo(-32.6, 47); p.lineTo(-33.4, 54); p.moveTo(-22.6, 47); p.lineTo(-22, 54); }, 2.3); });      // flat feet, planted
  const cy = A ? 0 : -3; tube(g, (p) => { p.moveTo(-17, 24 + cy); p.quadraticCurveTo(0, 40 + cy, 17, 24 + cy); }, c.shell, 8, { w: 4.8 }); for (const [x, y] of [[-12, 28], [0, 32], [12, 28]]) shape(g, ell(x, y + cy, 3), c.knob, { w: 1.8, rim: 0 });       // studded collar
  at(g, 0, M ? 6 : 0, 0, M ? 0.92 : 1, (k) => {
    if (!M) flip(k, (m) => { shape(m, poly(-16, -18, -37, -33, -29, -7), c.spike, { side: 1, sx: 2, sy: 3, rim: 0.14, w: 2.5 }); if (A) shape(m, poly(-27, 0, -42, 10, -24, 13), c.spike, { side: 1, sx: 2, sy: 3, rim: 0.14, w: 2.5 }); });
    shape(k, loop(-31, -1, -27, -17, -12, -25, 12, -25, 27, -17, 31, -1, 24, 14, 0, 20, -24, 14), c.face, { side: 1, rim: 0.14 });
    if (B) { flip(k, (m) => shape(m, ell(-21, 8, 14, 12.4), C.body, { side: 1, rim: 0.14, hi: [-26, 2, 4, 2, -0.6, 0.9], clip: (q) => { q.fillStyle = '#ffb3a8'; q.beginPath(); q.ellipse(-23, 10, 9, 7.4, 0, 0, TAU); q.fill(); } })); }
    if (M) honk(k, 20, 24, (q) => bell(q, 0, 15, 8)); else billShut(k, A ? 1.24 : 0.92, A);
    glare(k, { p: M ? 0.28 : 0.4 }, null, { x: 13.4, y: -5, r: 8.6, d: 1.6, brow: M ? '#ffe45c' : INK });
    shape(k, (p) => { p.moveTo(-28, -18); p.bezierCurveTo(-20, -30, 20, -30, 28, -18); p.quadraticCurveTo(12, -19, 0, -10.6); p.quadraticCurveTo(-12, -19, -28, -18); p.closePath(); }, c.shell, { side: 1, sx: 3, sy: 3, rim: 0.2, hi: [-10, -23, 6, 1.8, -0.2, 0.55] });
    if (M) { shape(k, poly(-17, -21, -21, -43, -9, -34, 0, -48, 9, -34, 21, -43, 17, -21), '#ffe45c', { side: 1, sx: 3, sy: 3, rim: 0.16 }); shape(k, ell(0, -27.6, 3.6), '#f0323f', { w: 1.9, rim: 0 }); }
  });
}
