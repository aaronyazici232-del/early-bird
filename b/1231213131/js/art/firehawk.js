// FIREHAWK: a crimson bird of prey who is permanently on fire and very proud of it.
// A is a flamethrower (tank, nozzle, then everything burns blue), B juggles fireballs (then eats his own chilies).
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, glow, dark, star, rrect, heart, alpha, INK, TAU } from './kit.js';

const C = { body: '#dd2530', wing: '#b9172e', deep: '#7d1029', head: '#f4502a', face: '#ffb43a', beak: '#ffc92f', tip: '#4c2333', claw: '#ffc92f', coal: '#40323f', steel: '#66738f', iron: '#39404f' };
// a flame has an outer, an inner and a core colour; crests burn hotter (paler) than feathers so the head stands out
const HOT = ['#ff6a1a', '#ffb027', '#ffe35a'], CREST = ['#ffb21c', '#ffe24a', '#fffce0'], BLUE = ['#1f5dff', '#2fa9ff', '#7fe6ff'], BCREST = ['#22b4ff', '#8cefff', '#ffffff'];

// ---------------------------------------------------------------- flames
// one tongue of fire from (0,0) along +x; bend curls the tip sideways
const tongue = (len, wid, bend, k = 1, off = 0) => (p) => {
  const L = off + (len - off) * k, w = wid * k, b = bend * k;
  p.moveTo(off - w * 0.3, 0);
  p.bezierCurveTo(off - w * 0.3, -w * 0.66, L * 0.42, -w * 0.72, L * 0.62, -w * 0.2 + b * 0.35);
  p.quadraticCurveTo(L * 0.8, b * 0.55, L, b);
  p.quadraticCurveTo(L * 0.86, w * 0.52 + b * 0.5, L * 0.5, w * 0.54);
  p.bezierCurveTo(L * 0.25, w * 0.66, off - w * 0.3, w * 0.6, off - w * 0.3, 0);
  p.closePath();
};
const fire = (g, x, y, rot, len, wid, bend, F = HOT, w = 2.3) => at(g, x, y, rot, 1, (k) => shape(k, tongue(len, wid, bend), F[0], { w, rim: 0, clip: (q) => { q.beginPath(); tongue(len, wid, bend, 0.72, wid * 0.06)(q); q.fillStyle = F[1]; q.fill(); q.beginPath(); tongue(len, wid, bend, 0.4, wid * 0.06)(q); q.fillStyle = F[2]; q.fill(); } }));
const ball = (g, x, y, r, rot, t = 0, F = HOT) => { for (const d of [-0.55, 0.55, 0]) fire(g, x, y, rot + d, r * (d ? 1.9 : 2.5) + t * 3, r * 1.5, d * r + (t - 0.25) * 6, F, 2.2); shape(g, ell(x, y, r), F[1], { w: 2.3, rim: 0, clip: (q) => { q.beginPath(); q.arc(x, y, r, 0, TAU); q.strokeStyle = F[0]; q.lineWidth = r * 0.7; q.stroke(); q.beginPath(); q.arc(x, y, r * 0.4, 0, TAU); q.fillStyle = F[2]; q.fill(); } }); };
const coal = (g, x, y, r, rot) => at(g, x, y, rot, 1, (k) => shape(k, poly(r, -r * 0.2, r * 0.5, r * 0.85, -r * 0.45, r * 0.9, -r, r * 0.1, -r * 0.6, -r * 0.85, r * 0.45, -r * 0.9), C.coal, { w: 2.1, rim: 0, clip: (q) => { q.fillStyle = '#ff6a1a'; q.beginPath(); star(0, 0, 4, r * 0.86, r * 0.34, 0.4)(q); q.fill(); q.fillStyle = '#ffe35a'; q.beginPath(); star(0, 0, 4, r * 0.5, r * 0.22, 0.4)(q); q.fill(); } }));
// a chili pepper pointing along rot
const chili = (g, x, y, rot, s, c) => at(g, x, y, rot, s, (k) => { const stem = (p) => { p.moveTo(-1, 0); p.quadraticCurveTo(-4, -1.4, -5.6, 0.8); }; line(k, stem, 3.6); line(k, stem, 1.6, '#3f9a35'); shape(k, (p) => { p.moveTo(0, -3.2); p.quadraticCurveTo(10, -4.4, 16, 3.6); p.quadraticCurveTo(7, 4.2, 0, 3.2); p.quadraticCurveTo(-2.4, 0, 0, -3.2); p.closePath(); }, c, { w: 2, rim: 0, hi: [5, -1.2, 3.4, 0.9, 0.2, 0.6] }); shape(k, ell(0.4, 0, 2.2, 3.4), '#5cc24a', { w: 1.6, rim: 0 }); });
// a lump of falling star: craters, glowing seams
const rock = (g, x, y, r, rot, c = '#8d6250', w = 2.4) => at(g, x, y, rot, 1, (k) => shape(k, poly(r, r * 0.1, r * 0.62, r * 0.78, -r * 0.2, r * 1.0, -r * 0.88, r * 0.52, -r * 0.98, -r * 0.32, -r * 0.4, -r * 0.94, r * 0.42, -r * 0.9, r * 0.92, -r * 0.42), c, { w, rim: 0.2, rimW: r * 0.24, clip: (q) => {
  q.lineCap = 'round'; q.lineJoin = 'round';
  for (const [col, lw] of [['#ff6a1a', 0.3], ['#ffe35a', 0.13]]) { q.beginPath(); q.moveTo(-r * 0.9, -r * 0.1); q.lineTo(-r * 0.3, r * 0.12); q.lineTo(r * 0.05, -r * 0.3); q.lineTo(r * 0.55, -r * 0.12); q.lineTo(r, -r * 0.4); q.moveTo(-r * 0.3, r * 0.12); q.lineTo(-r * 0.1, r * 0.7); q.strokeStyle = col; q.lineWidth = r * lw; q.stroke(); }
  q.fillStyle = dark(c, 0.4); for (const [u, v, d] of [[0.42, 0.36, 0.22], [-0.42, -0.5, 0.17], [-0.56, 0.44, 0.13]]) { q.beginPath(); q.arc(u * r, v * r, d * r, 0, TAU); q.fill(); }
} }));
// glowing cracks: orange under yellow
const lava = (g, path, w = 4) => { line(g, path, w, '#ff6a1a'); line(g, path, w * 0.42, '#ffe35a'); };

// a wing: crimson shoulder, three tongues of fire for flight feathers (+y side)
function wing(g, rot, t, F, s = 1, c = C.wing) {
  at(g, 10, 12.5, rot, s, (k) => {
    const f = (t - 0.25) * 7;
    fire(k, -11, 1, Math.PI + 0.1, 19 + t * 3, 10, 2 + f, F);
    fire(k, -10, 8, Math.PI - 0.2, 24 - t * 3, 10, -4 + f, F);
    fire(k, -12, 4.4, Math.PI - 0.04, 28 + t * 2, 11.5, -3 - f, F);
    shape(k, loop(6, -3, -4, -6.6, -15, -4, -20.5, 3, -14, 9.6, -3, 9.4, 5.4, 4.4), c, { rim: 0.16, rimW: 3, hi: [-6, 0, 6, 2.2, 0, 0.26] });
  });
}
// the hooked beak: yellow with a dark tip. Open, the two halves spread and there is fire in his throat
function hook(k, x, open, F, s = 1) {
  at(k, x, 0, 0, s, (q) => {
    if (open > 0.1) fire(q, 1, 0, 0, 11 + open * 2, 9.4, 0, F, 2);
    const half = (p) => { const u = open * 5.4; p.moveTo(-1, open * 2.4); p.lineTo(-1, 6.6 + u * 0.4); p.quadraticCurveTo(8.5, 6.8 + u, 13, u); p.quadraticCurveTo(8, u * 0.9, -1, open * 2.4); p.closePath(); };
    const tip = (g) => { g.fillStyle = C.tip; g.beginPath(); g.ellipse(13.6, open * 5.4, 5.2, 6, 0, 0, TAU); g.fill(); };
    if (open > 0.1) mirror(q, (m) => shape(m, half, C.beak, { rim: 0, w: 2.2, clip: tip }));
    else shape(q, (p) => { p.moveTo(-1, -6.8); p.quadraticCurveTo(9, -6.8, 13.4, 0); p.quadraticCurveTo(9, 6.8, -1, 6.8); p.closePath(); }, C.beak, { rim: 0, w: 2.4, hi: [3, 0, 3.4, 1.4, 0, 0.75], clip: tip });
    mirror(q, (m) => shape(m, ell(2.6, 3.7 + open * 2, 1, 0.8), INK, { w: 0, rim: 0 }));
  });
}
const talon = (g, x, y, rot) => at(g, x, y, rot, 1, (k) => { for (const a of [-0.55, 0.55, 0]) tube(k, (p) => { p.moveTo(0, 0); p.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); }, C.claw, 3, { w: 3.6 }); });

// flamethrower nozzle on the +y side; b is how hard it is blowing
function nozzle(g, y, F, t, b) {
  fire(g, 27, y, 0, 9 + t * 4 + b * 7, 7 + b * 5, 0, F, 2);
  shape(g, rrect(-2, y - 3.4, 23, 6.8, 3), C.iron, { rim: 0, hi: [8, y, 8, 1, 0, 0.4] });
  shape(g, poly(19, y - 3.6, 28, y - 5.6, 28, y + 5.6, 19, y + 3.6), C.claw, { rimW: 2, rim: 0.14 });
}

export const firehawk = {
  parts: {
    under(g, o) {
      const F = o.spec === 0 && o.tier >= 4 ? BLUE : HOT, f = (o.t - 0.25) * 8, a = o.atk, B = o.spec === 1;
      mirror(g, (k) => talon(k, B ? 11 + a * 7 : 9, B ? 17 : 15, B ? 0.5 : 0.7));
      if (B) mirror(g, (k, s) => ball(k, 22 + a * 9, 24 - a * 1.5, 7.2, Math.PI - 0.62 + a * 0.3, s > 0 ? o.t : 0.5 - o.t, CREST));                                      // B: a fireball in each fist
      mirror(g, (k) => fire(k, -13, 3, Math.PI - 0.36, 22 + o.t * 3, 11, -4 - f, F));                                                   // tail on fire
      fire(g, -13, 0, Math.PI, 27 - o.t * 3, 13, f, F);
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk, F = A && T >= 4 ? BLUE : HOT;
      shape(g, loop(18, 0, 13.5, 11.6, 1, 16, -12, 12, -19.5, 0, -12, -12, 1, -16, 13.5, -11.6), C.body, { rimW: 4.5 });
      mirror(g, (k) => wing(k, 0.04 - o.t * 0.14 - a * 0.88, o.t, F, 1 - a * 0.1));
      if (A) {                                                                                                                             // A: twin fuel tanks with a hazard band
        const r = a * -2, big = T >= 4;
        mirror(g, (k) => shape(k, rrect(-22 + r, 0.2, 27, 11.4, 5.4), big ? '#31508f' : C.steel, { rimW: 2.4, clip: (q) => { q.fillStyle = big ? '#7fe6ff' : '#ffd02e'; q.fillRect(-15.5 + r, 0, 10, 13); q.strokeStyle = INK; q.lineWidth = 2.6; q.beginPath(); q.moveTo(-14.6 + r, 9); q.lineTo(-7.6 + r, 3); q.stroke(); }, hi: [1 + r, 5.8, 1.8, 3, 0, 0.45] }));
        const N = (k) => { tube(k, (p) => { p.moveTo(-17 + r, 11); p.quadraticCurveTo(-13, 20, 0, 19); }, C.iron, 3, { w: 3.6 }); nozzle(k, 19, big ? BCREST : CREST, o.t, a); };
        if (big) mirror(g, N); else N(g);
      }
      if (o.spec < 0 && T >= 1) {                                                                                                          // T1: glowing coal necklace
        const cord = (p) => { p.moveTo(15, 16.4); p.quadraticCurveTo(-12, 0, 15, -16.4); };
        line(g, cord, 5.4);
        for (const [x, y, r] of [[13.4, 17, 1], [13.4, -17, 2], [4.4, 11.6, 3], [4.4, -11.6, 4.4], [-0.6, 0, 0]]) coal(g, x, y, 6.6, r);
      }
      if (B && T >= 4) mirror(g, (k) => { for (const [q, c] of [[1.42, '#ffd534'], [0.88, '#57cf45'], [0.32, '#ff6238']]) chili(k, 15 - Math.cos(q) * 13, Math.sin(q) * 13, Math.PI - q - 0.1, 1.12, c); });                 // T4B: a garland of chilies
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, F = A && T >= 4 ? BCREST : CREST, f = (o.t - 0.25) * 8, long = T === 2 && o.spec < 0, L = long ? 40 : A && T >= 4 ? 25 : B && T >= 4 ? 15 : 21;
      at(g, o.atk * 2.6, 0, 0, 1, (k) => {
        hook(k, 29, o.atk, F);
        shape(k, loop(31.4, 0, 28.5, 9, 20, 13, 10, 11, 5.4, 0, 10, -11, 20, -13, 28.5, -9), C.head, { rimW: 4 });
        if (long) mirror(k, (m) => fire(m, 11, 6, Math.PI - 0.38, 25 + o.t * 4, 10, -4 - f * 0.7, F));
        mirror(k, (m) => fire(m, 13, 3.4, Math.PI - (long ? 0.16 : 0.5), long ? 32 : L * 0.64 + o.t * 2, long ? 11 : 8.4, -3 - f * 0.6, F));
        fire(k, 17.6, 0, Math.PI, L - o.t * 3, long ? 13 : 10.5, f * 0.6, F);                                                                // T2: the crest gets out of hand
        if (B && T >= 4) {                                                                                                                  // T4B: bandana
          for (const d of [-0.42, 0.16]) at(k, 10, 11.6, Math.PI - 0.5 + d, 1, (q) => shape(q, loop(0, 0, 5, -2.8, 13, -3 - o.t * 2, 12.4, 1.6 - o.t * 2, 5, 2.8), '#ffffff', { w: 2.1, rim: 0.1, rimW: 1.6 }));
          shape(k, (p) => { p.moveTo(18.5, -13); p.quadraticCurveTo(22.6, 0, 18.5, 13); p.quadraticCurveTo(13, 14, 9, 11.6); p.quadraticCurveTo(12.4, 0, 9, -11.6); p.quadraticCurveTo(13, -14, 18.5, -13); p.closePath(); }, '#ffffff', { w: 2.3, rim: 0.1, rimW: 2 });
          line(k, (p) => { for (const y of [-8, -2.7, 2.7, 8]) { p.moveTo(15.6 - Math.abs(y) * 0.14, y); p.lineTo(15.7 - Math.abs(y) * 0.14, y); } }, 3.8, C.body);
        }
        mirror(k, (m) => eye(m, 22.6, 7.2, 6.5, { lx: 0.4, ly: 0.05, p: 0.5, lid: 0.2, lidRot: -0.72, lidC: C.deep }));
      });
    },
    over() {},
  },
  // tier 5: a feathered raptor. The feathers are fire, the sickle claws are real, the temper is his own.
  dino(g, o) {
    const M = !!o.mega, A = o.spec !== 1, a = o.atk, t = o.t, sw = (t - 0.5) * 8, f = (t - 0.25) * 8;
    const c = M ? { body: '#3a1626', back: '#240d1a', head: '#ffb01c', arm: '#e8391f', leg: '#5a1c2c' } : A ? { body: '#d3222e', back: '#2b131d', head: '#ee3b27', arm: '#7d1029', leg: '#a5152c' } : { body: '#57516a', back: '#3a3549', head: '#ff7d24', arm: '#3a3549', leg: '#4a445b' };
    const F = M ? ['#ff8412', '#ffd42a', '#fffbd6'] : HOT, K = M ? ['#ffd42a', '#fff3a0', '#ffffff'] : CREST;
    at(g, M ? 0 : -1, 0, 0, M ? 1.34 : 1, (k) => {
      if (M) {                                                                                                                             // a ring of fire and a second pair of wings
        glow(k, 0, 0, 64, '#ff8a12', 0.85);
        mirror(k, (m) => { for (const [x, y, r, l, w] of [[-8, 10, 2.5, 50, 17], [-4, 10, 2.16, 53, 19], [3, 10, 1.82, 51, 18], [9, 10, 1.46, 46, 16]]) fire(m, x, y, r - a * 0.12, l + (t - 0.25) * 6, w, 6 + f * 0.6, F, 2.6); });
      }
      mirror(k, (m) => fire(m, -36, 2 + sw * 0.6, Math.PI - 0.42, 20 + t * 3, 10, -4 - f * 0.5, F));                                        // burning tail fan
      fire(k, -36, sw * 0.7, Math.PI, 25 - t * 3, 12, f * 0.7, F);
      const tail = (p) => { p.moveTo(-6, -11.5); p.quadraticCurveTo(-24, -7 + sw * 0.3, -44, sw * 0.8 - 2.6); p.quadraticCurveTo(-47, sw * 0.9, -44, sw * 0.8 + 2.6); p.quadraticCurveTo(-24, 7 + sw * 0.3, -6, 11.5); p.closePath(); };
      shape(k, tail, c.body, { rimW: 3, clip: (q) => { q.fillStyle = c.back; for (let i = 0; i < 4; i++) q.fillRect(-20 - i * 7.4, -14, 3.6, 28); } });
      mirror(k, (m) => {                                                                                                                   // legs with the big curved claw
        for (const [q, l] of [[0.1, 12], [0.6, 12]]) tube(m, (p) => { p.moveTo(6, 22); p.lineTo(6 + Math.cos(q) * l, 22 + Math.sin(q) * l); }, C.claw, 3.6, { w: 3.8 });
        shape(m, (p) => { p.moveTo(9, 15.4); p.quadraticCurveTo(24, 12.4, 25.6, 24); p.quadraticCurveTo(19, 18.6, 9.6, 21); p.closePath(); }, '#fffbe6', { w: 2.2, rim: 0.08, rimW: 1.4 });
        shape(m, loop(6, 9, 12, 18, 6, 25, -7, 24.6, -13, 14, -8, 7), c.leg, { rimW: 4 });
      });
      if (M) mirror(k, (m, s) => ball(m, 27 + a * 8, 33 - a * 3, 8, Math.PI - 0.7, s > 0 ? t : 0.5 - t, K));                                  // mega: fireballs AND flamethrowers
      shape(k, loop(20, 0, 14, 11.4, -2, 15.4, -15, 10.4, -21, 0, -15, -10.4, -2, -15.4, 14, -11.4), c.body, { rimW: 4, clip: (q) => { q.fillStyle = c.back; q.beginPath(); q.ellipse(-2, 0, 23, A ? 9.6 : 8.4, 0, 0, TAU); q.fill(); } });
      if (A) {                                                                                                                             // A: he is cracking open with heat
        const z = (p) => { p.moveTo(15, 0); p.lineTo(8, 2.6); p.lineTo(3, -2.6); p.lineTo(-4, 2.4); p.lineTo(-10, -2); p.lineTo(-19, 0.6); p.moveTo(3, -2.6); p.lineTo(-1, -9); p.moveTo(-4, 2.4); p.lineTo(-7, 9); p.moveTo(8, 2.6); p.lineTo(7, 9); p.moveTo(-10, -2); p.lineTo(-14, -7); };
        lava(k, z, M ? 5.4 : 4.6);
        lava(k, (p) => { p.moveTo(-24, sw * 0.3); p.lineTo(-42, sw * 0.75); }, 3.4);
      }
      mirror(k, (m) => {                                                                                                                   // arms: wings of flame with little hooks
        at(m, 0, 0, 0, 1, (w) => { wing(w, -0.62 - t * 0.16 - a * 0.75, t, F, M ? 1.12 : 1.14, c.arm); });
        for (const d of [-0.5, 0, 0.5]) tube(m, (p) => { p.moveTo(14, 13.6); p.lineTo(14 + Math.cos(0.75 + d) * 7.6, 13.6 + Math.sin(0.75 + d) * 7.6); }, '#fffbe6', 2, { w: 3.2 });
      });
      if (M) mirror(k, (m) => at(m, 3 - a * 3, 2.4, 0, 1, (q) => nozzle(q, 19, K, t, a)));
      if (!A || M) {                                                                                                                       // B: his private meteor collection
        const R = M ? [[-10, 0, 15.5, 0.3]] : [[-8, 18.6, 6.8, 1], [-8, -18.6, 6.8, 2.6], [-6, 0, 11, 0.4]];
        for (const [x, y, r, q] of R) { for (const d of [-0.42, 0.42, 0]) fire(k, x - r * 0.3, y, Math.PI + d, r * (d ? 1.6 : 2.05) + t * 3, r * 1.05, d * r * 0.8 + f * 0.4, K, 2.2); rock(k, x, y, r, q, M ? '#8d6250' : '#c96a33'); }
      }
      at(k, 23 + a * 5, 0, 0, 1, (h) => {
        const op = 0.15 + a * 0.85;
        mirror(h, (m) => {                                                                                                                 // jaw and teeth
          shape(m, (p) => { p.moveTo(4, 0); p.lineTo(7, 8); p.quadraticCurveTo(20, 9 + op * 5, 30, 3 + op * 5.6); p.lineTo(26, 0); p.closePath(); }, '#a32036', { rim: 0 });
          for (let i = 0; i < 3; i++) shape(m, poly(13 + i * 5.2, 6 + op * 3 - i * 0.9, 16 + i * 5, 12 + op * 3.6 - i * 1.4, 18.8 + i * 4.8, 5.2 + op * 3 - i * 0.9), '#fffdf2', { w: 1.6, rim: 0 });
        });
        if (a > 0.3) fire(h, 14, 0, 0, 22, 8, 0, K, 2);
        shape(h, (p) => { p.moveTo(8, -8.4); p.quadraticCurveTo(24, -7.4, 33.4, 0); p.quadraticCurveTo(24, 7.4, 8, 8.4); p.closePath(); }, C.beak, { w: 2.4, rim: 0.12, rimW: 2, hi: [19, 0, 6, 1.8, 0, 0.6], clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(33, 0, 6.6, 7, 0, 0, TAU); q.fill(); } });
        shape(h, loop(16, 0, 13.4, 8.4, 5, 12.6, -4, 11, -9.4, 0, -4, -11, 5, -12.6, 13.4, -8.4), c.head, { rimW: 4 });
        mirror(h, (m) => fire(m, 0, 4.4, Math.PI - 0.52, 19 + t * 3, 10, -4 - f * 0.5, K));
        fire(h, 7, 0, Math.PI, 31 - t * 3, 12.6, f * 0.6, K);
        mirror(h, (m) => { shape(m, ell(24, 2.8, 1.3, 1), INK, { w: 0, rim: 0 }); eye(m, 7.6, 7.4, 6.9, { lx: 0.45, ly: 0.05, iris: M ? '#ff4f1a' : '#ffd23f', p: 0.4, lid: 0.26, lidRot: -0.72, lidC: M ? '#c4551a' : A ? C.deep : '#a8420f' }); });
      });
    });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return raptorFace(g, o);
    const blue = A && T >= 4, T2 = T === 2 && !A && !B, T4B = B && T >= 4, F = blue ? BLUE : HOT, K = blue ? BCREST : CREST, up = -Math.PI / 2;
    if (A) flip(g, (k, sd) => { if (T < 4 && sd < 0) return; shape(k, rrect(-46, 0, 18, 44, 8), T >= 4 ? '#31508f' : C.steel, { side: 1, rim: 0.2, hi: [-41, 12, 2.2, 8, 0, 0.5], clip: (q) => { q.fillStyle = T >= 4 ? '#7fe6ff' : '#ffd02e'; q.fillRect(-47, 14, 20, 11); q.strokeStyle = INK; q.lineWidth = 3; q.beginPath(); q.moveTo(-45, 25); q.lineTo(-37, 14); q.moveTo(-36, 25); q.lineTo(-28, 14); q.stroke(); } }); shape(k, rrect(-41, -5, 8, 7, 2), C.iron, { w: 2.2, rim: 0 }); });
    flip(g, (k) => { for (const [x, y, r, l, w] of [[-31, 38, -0.62, 30, 14], [-26, 32, -0.3, 27, 13]]) fire(k, x, y, up + r, l, w, -3, F, 2.6); });                                   // burning shoulders
    shape(g, loop(-33, 53, -31, 27, -14, 13, 14, 13, 31, 27, 33, 53, 0, 58), C.body, { side: 1, rim: 0.2 });
    flip(g, (k) => { shape(k, loop(-24, 23, -36, 31, -40, 47, -35, 55, -26, 52, -21, 38), C.wing, { side: 1, rim: 0.18 }); line(k, (p) => { p.moveTo(-34, 39); p.quadraticCurveTo(-30, 43, -26, 40); p.moveTo(-35, 47); p.quadraticCurveTo(-30, 50.6, -26, 47.6); }, 2, C.deep); });
    if (!A && !T4B) line(g, (p) => { for (const [x, y] of [[-8, 34], [8, 34], [0, 41], [-8, 48], [8, 48]]) { p.moveTo(x - 4, y - 2); p.quadraticCurveTo(x, y + 3, x + 4, y - 2); } }, 2.2, C.deep);
    if (T === 1 || T2) { line(g, (p) => { p.moveTo(-25, 20); p.quadraticCurveTo(0, 50, 25, 20); }, 4.6); for (const [x, y, r] of [[-24, 22, 1], [24, 22, 2.2], [-14.5, 31, 3], [14.5, 31, 4.6], [0, 35, 0.4]]) coal(g, x, y, 7.4, r); }
    if (T4B) for (const [x, y, r, c] of [[-23, 20, 1.95, '#57cf45'], [23, 20, 1.2, '#57cf45'], [-13, 26, 1.8, '#ffd534'], [13, 26, 1.34, '#ffd534'], [0, 27, 1.57, '#ff6238']]) at(g, x, y, r, 1.3, (k) => { if (x > 0) k.scale(1, -1); chili(k, 0, 0, 0, 1, c); });
    // the head, crest first
    const H = T2 ? [[-15, -0.62, 24, 12], [15, 0.62, 24, 12], [-9, -0.26, 31, 14], [9, 0.26, 31, 14], [0, 0, 32, 15]] : T4B ? [[-6, -0.3, 13, 9], [6, 0.3, 13, 9], [0, 0, 15, 10]] : blue ? [[-13, -0.6, 25, 12], [13, 0.6, 25, 12], [0, 0, 31, 15]] : [[-9, -0.55, 18, 10], [9, 0.55, 18, 10], [0, 0.05, 25, 12.5]];
    for (const [x, r, l, w] of H) fire(g, x, T2 ? -20 : -24, up + r, l, w, r ? r * 9 : 3, K, 2.6);
    shape(g, loop(-27, -1, -26, -17, -14, -27, 0, -29, 14, -27, 26, -17, 27, -1, 19, 14, 0, 21, -19, 14), C.head, { side: 1, rim: 0.2, hi: [-12, -21, 7, 3.4, -0.4, 0.35], clip: (q) => { q.fillStyle = C.face; for (const d of [-1, 1]) { q.beginPath(); q.ellipse(d * 12, 6, 13, 9, d * -0.5, 0, TAU); q.fill(); } if (T4B) { q.fillStyle = alpha('#d3122a', 0.45); q.fillRect(-40, -6, 80, 40); } } });
    if (T2) line(g, (p) => { for (const [x, y] of [[-20, 5], [-16, 9], [18, 7]]) { p.moveTo(x, y); p.lineTo(x + 0.1, y); } }, 6, alpha('#2a1820', 0.55));                       // soot
    // eyes
    const lid = { lid: 0.24, lidC: C.deep }, eyesAt = (lx, ly, p, r = 9.6, extra = {}, extraR = extra) => { eye(g, -11.4, -3.4, r, { lx, ly, p, ...lid, lidRot: 0.32, ...extra }); eye(g, 11.4, -3.4, r, { lx, ly, p, ...lid, lidRot: -0.32, ...extraR }); };
    if (T === 1) eyesAt(0.7, 0.6, 0.5);
    else if (T2) eyesAt(0, -0.8, 0.42, 10, { lid: 0 });
    else if (A && T === 3) eyesAt(0, 0.05, 0.26, 10.4, { lid: 0.1 });
    else if (blue) eyesAt(0, 0.2, 0.42, 9.6, { lid: 0.36, lidRot: 0.18, iris: '#38c6ff' }, { lid: 0.36, lidRot: -0.18, iris: '#38c6ff' });
    else if (B && T === 3) eyesAt(0.8, -0.1, 0.48);
    else if (T4B) { flip(g, (k) => { eye(k, -11.4, -3, 10.2, { lx: 0.3, ly: 0.1, p: 0.3 }); shape(k, (p) => { p.moveTo(-20, 3); p.quadraticCurveTo(-26, 12, -21.5, 17); p.quadraticCurveTo(-16, 13, -14, 6); p.closePath(); }, '#7fdcff', { w: 2, rim: 0 }); }); }          // tears of pain
    else eyesAt(0.15, 0.08, 0.5);
    // eyebrows, on fire like everything else. At T2 one of them has burnt off
    if (!T4B) flip(g, (k, sd) => { if (T2 && sd < 0) { line(k, (p) => { p.moveTo(-8, -17); p.quadraticCurveTo(-13, -21, -11, -25); p.quadraticCurveTo(-9, -28, -13, -32); }, 2.4, alpha('#5a4a55', 0.9)); return; } at(k, -3.6, T2 ? -14 : -8, Math.PI + (T2 ? 0.2 : 0.5), 1, (q) => { q.scale(1, -1); fire(q, 0, 0, 0, blue ? 29 : 26, 8.4, -2, K, 2.2); }); });
    // beak
    const grin = A && T === 3;
    if (T === 1) shape(g, loop(3, 13, 9, 11.6, 12, 16, 8, 20.4, 3, 17.4), '#ff7f92', { w: 2.2, rim: 0 });                                                  // licking his beak
    if (grin) { shape(g, (p) => { p.moveTo(-13, 6); p.quadraticCurveTo(0, 12, 13, 6); p.quadraticCurveTo(11, 23, 0, 25); p.quadraticCurveTo(-11, 23, -13, 6); p.closePath(); }, '#8f1d35', { w: 2.4, rim: 0 }); shape(g, ell(0, 20.6, 5, 3), '#ff7f92', { w: 0, rim: 0 }); }
    if (T4B) { fire(g, 0, 11, Math.PI / 2, 27 + o.t * 3, 15, 3, HOT, 2.6); }                                                                                    // that was one chili too many
    shape(g, (p) => { p.moveTo(-9.6, 4); p.quadraticCurveTo(0, -6.4, 9.6, 4); p.quadraticCurveTo(8, 12, 2.6, T4B || grin ? 13 : 16); p.quadraticCurveTo(0.6, T4B || grin ? 18 : 21, -1, T4B || grin ? 14 : 17); p.quadraticCurveTo(-8, 12, -9.6, 4); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-3, 2.4, 2.8, 1.7, -0.3, 0.75], clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(1, T4B || grin ? 18 : 21, 7, 6, 0, 0, TAU); q.fill(); } });
    flip(g, (k) => shape(k, ell(-4, 3.6, 1.2, 0.9), INK, { w: 0, rim: 0 }));
    if (!grin && !T4B) line(g, (p) => { p.moveTo(-9.4, 6.4); p.quadraticCurveTo(-12, 8, -14, 6.4); p.moveTo(9.4, 6.4); p.quadraticCurveTo(14, 7.4, 17, 2.6); }, 2.2);                                          // smirk
    if (T === 1) { line(g, (p) => { p.moveTo(43, 54); p.lineTo(33, 12); }, 5); line(g, (p) => { p.moveTo(43, 54); p.lineTo(33, 12); }, 2.2, '#c98f52'); mallow(g, 32.4, 9.4, 0.24, 1); }          // toasting a marshmallow on his own necklace
    if (T4B) {                                                                                                                             // bandana
      shape(g, (p) => { p.moveTo(-28, -13); p.quadraticCurveTo(-27, -31, 0, -31.6); p.quadraticCurveTo(27, -31, 28, -13); p.quadraticCurveTo(0, -22, -28, -13); p.closePath(); }, '#ffffff', { side: 1, rim: 0.12 });
      line(g, (p) => { for (const [x, y] of [[-20, -20], [-10, -25.4], [0, -27], [10, -25.4], [20, -20]]) { p.moveTo(x, y); p.lineTo(x + 0.1, y); } }, 4.6, C.body);
      for (const r of [0.1, 0.72]) at(g, 26, -17, r, 1, (k) => shape(k, loop(0, 0, 7, -3.4, 18, -3, 16.4, 3, 7, 3.4), '#ffffff', { w: 2.4, rim: 0.1, rimW: 2 }));
      flip(g, (k) => shape(k, loop(-26, -9, -29.4, -3.4, -25.6, -0.6, -22.6, -3.6), '#7fdcff', { w: 2, rim: 0 }));
    }
    if (B && T === 3) {                                                                                                                    // spinning it on one claw, naturally
      for (const x of [27, 40]) line(g, (p) => { p.moveTo(33.4, 38); p.lineTo(x, 27); }, 7.4); line(g, (p) => { p.moveTo(33.4, 50); p.lineTo(33.4, 18); }, 8.4);
      for (const x of [27, 40]) line(g, (p) => { p.moveTo(33.4, 38); p.lineTo(x, 27); }, 3.8, C.claw); line(g, (p) => { p.moveTo(33.4, 50); p.lineTo(33.4, 18); }, 4.8, C.claw);
      ball(g, 33.4, 5, 11.4, up, o.t, ['#ff7a1c', '#ffd02e', '#fffce0']);
      line(g, (p) => { p.arc(33.4, 5, 15.6, 0.4, 1.25); p.moveTo(33.4 + 15.6 * Math.cos(1.9), 5 + 15.6 * Math.sin(1.9)); p.arc(33.4, 5, 15.6, 1.9, 2.75); }, 2.2);
    }
    if (A) {                                                                                                                               // nozzle, and safety first: oven mitts
      at(g, 33, 27, -1.3, 1, (k) => { fire(k, 17, 0, 0, blue ? 27 : 21, blue ? 13 : 10, 3, K, 2.4); shape(k, rrect(-16, -4.4, 27, 8.8, 3), C.iron, { rim: 0, hi: [-2, -1.6, 8, 1, 0, 0.4] }); shape(k, poly(9, -4.6, 18, -7, 18, 7, 9, 4.6), C.claw, { rimW: 2, rim: 0.14 }); });
      if (blue) { shape(g, loop(22, 38, 27, 28, 38, 28, 43, 37, 41, 55, 25, 55), '#ff86b5', { side: 1, rim: 0.16 }); shape(g, loop(25, 40, 18, 34, 20, 29.4, 27, 33), '#ff86b5', { rim: 0.1, rimW: 2 }); shape(g, heart(33.4, 41, 4.6), '#ffffff', { w: 0, rim: 0 }); }
      else shape(g, loop(22, 39, 27, 30, 38, 30, 43, 39, 41, 55, 25, 55), C.wing, { side: 1, rim: 0.18 });
    }
  },
};
// a toasted marshmallow
const mallow = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => { shape(k, rrect(-7.4, -9, 14.8, 16, 4.6), '#fff6e4', { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = '#d99a56'; q.fillRect(-9, 1.6, 18, 9); q.fillStyle = '#a8683a'; q.fillRect(-9, 4.8, 18, 6); } }); line(k, (p) => { p.moveTo(-3, -13.4); p.quadraticCurveTo(-6, -16.6, -2.6, -19.4); p.moveTo(3.4, -13); p.quadraticCurveTo(0.6, -16, 4, -19); }, 2, alpha('#ffffff', 0.9)); });
// ---------------------------------------------------------------- tier 5 from the front: same bird, more teeth
// a raised fist with three hooked claws
const paw = (g, x, y, rot, c, s = 1) => at(g, x, y, rot, s, (k) => {
  for (const d of [-0.62, 0.62, 0]) at(k, d * 9, -6 + Math.abs(d) * 3, d * 0.8, 1, (q) => shape(q, (p) => { p.moveTo(-3.6, 2); p.quadraticCurveTo(-4, -6, 1.4, -12); p.quadraticCurveTo(4, -5, 3.6, 2); p.closePath(); }, '#fffbe6', { w: 2, rim: 0 }));
  shape(k, loop(-9, 1, -6.4, -6.4, 6.4, -6.4, 9, 1, 10, 18, -10, 18), c, { side: 1, sx: 4, sy: 3, rim: 0.18 });
});
function raptorFace(g, o) {
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M, up = -Math.PI / 2;
  const c = M ? { body: '#3a1626', back: '#240d1a', head: '#ffb01c', arm: '#e8391f', lid: '#d9481c', iris: '#ff4f1a' } : A ? { body: '#d3222e', back: '#2b131d', head: '#ee3b27', arm: '#7d1029', lid: C.deep, iris: '#ffd23f' } : { body: '#57516a', back: '#3a3549', head: '#ff7d24', arm: '#3a3549', lid: '#a8420f', iris: '#ffd23f' };
  const F = M ? ['#ff8412', '#ffd42a', '#fffbd6'] : HOT, K = M ? ['#ffd42a', '#fff3a0', '#ffffff'] : CREST;
  if (M) { glow(g, 0, 0, 64, '#ff8a12', 0.9); for (const i of [5.2, -5.2, 4.2, -4.2, 3.2, -3.2, 2.2, -2.2, 1.2, -1.2]) fire(g, Math.sin(i * 0.43) * 12, 12 - Math.cos(i * 0.43) * 10, up + i * 0.43, 47, 19, i * 1.2, F, 2.6); }   // the sun, but angrier
  else flip(g, (k) => { for (const [x, y, r, l, w] of [[-33, 38, -0.66, 30, 15], [-27, 32, -0.3, 30, 14]]) fire(k, x, y, up + r, l, w, -3, F, 2.6); });
  if (M) shape(g, star(2, -24, 11, 36, 23, 0.1), '#ffffff', { w: 2.4, rim: 0 });        // fresh impact
  shape(g, loop(-35, 54, -32, 27, -14, 13, 14, 13, 32, 27, 35, 54, 0, 60), c.body, { side: 1, rim: 0.2 });
  if (!B) { shape(g, loop(-18, 60, -18, 38, 0, 27, 18, 38, 18, 60), c.back, { w: 2.2, rim: 0 }); lava(g, (p) => { p.moveTo(-1, 30); p.lineTo(4, 37); p.lineTo(-3, 43); p.lineTo(1, 53); p.moveTo(4, 37); p.lineTo(13, 41); p.moveTo(-3, 43); p.lineTo(-13, 47); }, 5); }
  if (B) flip(g, (k, s) => { fire(k, -35, 21, up - 0.3, 25, 15, -3, K, 2.4); rock(k, -35.6, 28, 12.4, s > 0 ? 0.4 : 2.2, '#c96a33'); });
  at(g, 0, M ? 12 : B ? -7 : -1, 0, M ? 0.95 : B ? 0.94 : 1, (k) => {
    if (!M) for (const [x, r, l, w] of [[-17, -0.72, 26, 12], [17, 0.72, 26, 12], [-9, -0.34, 31, 14], [9, 0.34, 31, 14], [0, 0.04, 32, 15]]) fire(k, x, -19, up + r, l, w, r * 9 || 3, K, 2.6);
    if (A) {                                                                                                                                 // A: open jaw with the furnace on
      shape(k, loop(-22, 9, -19, 25, 0, 33, 19, 25, 22, 9, 0, 6), c.head, { side: 1, rim: 0.25 });
      shape(k, loop(-18.4, 9, -15.4, 22, 0, 28.4, 15.4, 22, 18.4, 9, 0, 6), '#a8201c', { w: 2.2, rim: 0, clip: (q) => { for (const [col, rx, ry] of [['#ff7a1c', 17, 12], ['#ffc22e', 12.6, 9], ['#fff3a0', 8, 6]]) { q.fillStyle = col; q.beginPath(); q.ellipse(0, 30, rx, ry, 0, 0, TAU); q.fill(); } } });
    }
    if (M) {                                                                                                                                 // mega: teeth clenched. He knew it
      shape(k, loop(-21, 8, -19, 21, -10, 26, 10, 26, 19, 21, 21, 8, 0, 6), c.head, { side: 1, rim: 0.25 });
      shape(k, loop(-18, 12, -16.4, 19.6, -8, 22.6, 8, 22.6, 16.4, 19.6, 18, 12, 0, 8), '#fffdf2', { w: 2.3, rim: 0 }); line(k, (p) => { p.moveTo(-17, 16.4); p.quadraticCurveTo(0, 20.6, 17, 16.4); for (const x of [-11.6, -5.8, 0, 5.8, 11.6]) { p.moveTo(x, 10); p.lineTo(x, 22); } }, 1.7);
    }
    shape(k, loop(-29, -6, -25, -23, -12, -30, 12, -30, 25, -23, 29, -6, 24, 8, 18, 14, 0, 17, -18, 14, -24, 8), c.head, { side: 1, rim: 0.2, clip: (q) => {
      q.fillStyle = C.face; for (const d of [-1, 1]) { q.beginPath(); q.ellipse(d * 14, 8, 11, 7, d * -0.5, 0, TAU); q.fill(); }
      q.fillStyle = c.back; q.beginPath(); q.moveTo(-34, -40); q.lineTo(34, -40); q.lineTo(34, 4); q.lineTo(26, -2); q.lineTo(27, -14); q.lineTo(16, -14); q.lineTo(7, -19); q.lineTo(0, -8); q.lineTo(-7, -19); q.lineTo(-16, -14); q.lineTo(-27, -14); q.lineTo(-26, -2); q.lineTo(-34, 4); q.fill();
    } });
    if (A) lava(k, (p) => { p.moveTo(0, -30); p.lineTo(3, -25); p.lineTo(-2, -20); p.lineTo(1, -13); p.moveTo(3, -25); p.lineTo(12, -23); p.moveTo(-2, -20); p.lineTo(-11, -23.6); p.moveTo(-27, -3); p.lineTo(-21.6, 2); p.lineTo(-22, 7.6); p.moveTo(27, -3); p.lineTo(21.6, 2); p.lineTo(22, 7.6); }, 4.6);
    if (!M) for (const [x, y, h] of [[-20, 10.6, 7], [20, 10.6, 7], [-14.4, 14, 9], [14.4, 14, 9], [-8, 15.6, 8], [8, 15.6, 8]]) shape(k, poly(x - 3.1, y, x, y + h, x + 3.1, y), '#fffdf2', { w: 1.8, rim: 0 });
    const E = M ? { lx: 0.15, ly: -1, p: 0.34, lid: 0.12 } : A ? { lx: 0.8, ly: 0.1, p: 0.42, lid: 0.22 } : { lx: 0, ly: 1, p: 0.54, lid: 0.2 }, tilt = M ? 0 : B ? 0.06 : 0.34;
    eye(k, -13, M ? -5 : -6, 10.4, { iris: c.iris, lidC: c.lid, lidRot: tilt, w: 2.4, ...E }); eye(k, 13, M ? -5 : -6, 10.4, { iris: c.iris, lidC: c.lid, lidRot: -tilt, w: 2.4, ...E });
    flip(k, (m, s) => at(m, M ? -2 : -3.4, M ? -14 : B ? -14 : -10, Math.PI + (M ? -0.02 : B ? 0.16 : 0.46), 1, (q) => { q.scale(1, -1); fire(q, 0, 0, 0, 28, 9, -2, K, 2.2); }));
    shape(k, (p) => { p.moveTo(-12.6, 5); p.quadraticCurveTo(0, -12, 12.6, 5); p.quadraticCurveTo(10.4, 15, 3.4, 17); p.quadraticCurveTo(0.6, 25, -1.6, 17.6); p.quadraticCurveTo(-10.4, 15, -12.6, 5); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-4, 1.4, 3.4, 2, -0.5, 0.75], clip: (q) => { q.fillStyle = C.tip; q.beginPath(); q.ellipse(1, 24, 9, 8, 0, 0, TAU); q.fill(); } });
    flip(k, (m) => shape(m, ell(-5, 3.4, 1.7, 1.3, 0.4), INK, { w: 0, rim: 0 }));
  });
  if (A) {                                                                                                                                   // he still likes his marshmallows well done
    paw(g, -37, 43, 0.06, c.arm);
    line(g, (p) => { p.moveTo(39, 56); p.lineTo(35, 20); }, 5.4); line(g, (p) => { p.moveTo(39, 56); p.lineTo(35, 20); }, 2.4, '#c98f52'); paw(g, 39, 47, -0.1, c.arm);
    fire(g, 34.4, 6, up, 27, 17, 3, K, 2.5);
    shape(g, loop(25.4, 6, 28, 1, 35, 0, 42, 1, 44.4, 6, 43.6, 17, 41, 19, 39.4, 25, 36.4, 19.4, 28, 19, 26, 16), '#33232a', { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = '#fff6e4'; q.beginPath(); q.moveTo(22, 15); q.quadraticCurveTo(29, 11.6, 34, 15); q.quadraticCurveTo(40, 11, 48, 14); q.lineTo(48, 30); q.lineTo(22, 30); q.fill(); } });
    line(g, (p) => { p.moveTo(29.6, 6.4); p.lineTo(33, 9); p.lineTo(36, 5.6); p.moveTo(38.6, 9.4); p.lineTo(41.4, 7); }, 2, '#ff7a1c');
  }
  if (B) {                                                                                                                                   // his pet rock. It fell for him
    shape(g, poly(15.4, 30, 13, 41, 3, 48.6, -8, 47, -15, 39, -15.6, 29, -8.4, 20.4, 3, 18.6, 11.6, 22), '#de8446', { side: 1, sx: 4, sy: 4, rim: 0.22, w: 2.6, clip: (q) => { q.fillStyle = '#a9562a'; for (const [x, y, r] of [[-9, 24, 2.6], [9.6, 24, 3.2], [-11, 42, 2.4]]) { q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); } } });
    eye(g, -5.6, 31.6, 6.2, { lx: 0.2, ly: -0.7, p: 0.5 }); eye(g, 6.4, 32.4, 5, { lx: 0, ly: -0.7, p: 0.5 }); line(g, (p) => { p.moveTo(-4, 40); p.quadraticCurveTo(0.6, 44.6, 5.2, 40); }, 2.2);
    flip(g, (k) => paw(k, -22.5, 51, 0.3, c.arm, 0.96));
  }
  if (M) {                                                                                                                                   // BONK
    rock(g, 2, -26.4, 19.6, 0.3, '#9a6a55', 2.8);
    flip(g, (k, s) => { ball(k, -37, 30, 9, up, 0, K); paw(k, -38, 48, 0.05, c.arm); });
  }
}
