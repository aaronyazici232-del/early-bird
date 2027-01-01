// PENGUIN: a chubby midnight-blue tuxedo, golden ear patches and an icy-blue scarf that grandma knitted.
// A freezes things (ice crown, cryo tank), B launches icicles (earmuffs, crossbow, a snowman for a backpack).
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, eyes, beak, glow, dark, lite, star, rrect, alpha, INK, TAU } from './kit.js';

const C = { coat: '#3d4672', back: '#2f365c', white: '#ffffff', gold: '#ffc23a', beak: '#ff9a2b', scarf: '#86e6ff', knit: '#2f9fe8', warm: '#ff5d63', cream: '#fff1d2', ice: '#8fe3ff', iceD: '#4ab6f2', wood: '#a8683a', steel: '#8d99b5' };

// ---------------------------------------------------------------- props
const snow = (g, x, y, r, w = 2.4) => shape(g, loop(x + r, y, x + r * 0.62, y + r * 0.8, x - r * 0.1, y + r * 0.98, x - r * 0.82, y + r * 0.6, x - r * 1.02, y - r * 0.08, x - r * 0.6, y - r * 0.82, x + r * 0.12, y - r, x + r * 0.76, y - r * 0.64), '#ffffff', { w, rim: 0, clip: (q) => { q.beginPath(); q.arc(x, y, r, 0, TAU); q.strokeStyle = '#a8daf4'; q.lineWidth = r * 0.52; q.stroke(); } });
// a crystal that starts at (x,y) and points along rot: pale core, blue edges, so it reads from every side
const shard = (g, x, y, len, wid, rot, c = C.ice, w = 2.2) => at(g, x, y, rot, 1, (k) => shape(k, poly(0, -wid * 0.36, len * 0.58, -wid * 0.5, len, 0, len * 0.58, wid * 0.5, 0, wid * 0.36), c, { w, rim: 0, clip: (q) => { q.fillStyle = '#ffffff'; q.beginPath(); q.moveTo(0, -wid * 0.12); q.lineTo(len * 0.56, -wid * 0.24); q.lineTo(len * 0.9, 0); q.lineTo(len * 0.56, wid * 0.08); q.lineTo(0, wid * 0.06); q.fill(); } }));
const flakePath = (x, y, r) => (p) => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = Math.cos(a), s = Math.sin(a); p.moveTo(x, y); p.lineTo(x + c * r, y + s * r); for (const d of [-1, 1]) { p.moveTo(x + c * r * 0.56, y + s * r * 0.56); p.lineTo(x + Math.cos(a + d * 0.42) * r * 0.95, y + Math.sin(a + d * 0.42) * r * 0.95); } } };
// striped knitwear along any path
function knit(g, path, w, a = C.scarf, b = C.knit, dash = [4.4, 5]) {
  tube(g, path, a, w, { w: 4.6 });
  g.save(); g.lineCap = 'butt'; g.setLineDash(dash); g.beginPath(); path(g); g.strokeStyle = b; g.lineWidth = w; g.stroke(); g.restore();
}
const rimmed = (path, c, w, more) => (q) => { q.beginPath(); path(q); q.strokeStyle = c; q.lineWidth = w * 2; q.stroke(); if (more) more(q); };                     // a tinted inner rim (white needs blue, not grey)
const flipper = (g, x, y, rot, s = 1, c = C.coat) => at(g, x, y, rot, s, (k) => shape(k, loop(4, 0, 0, 4.8, -9, 6, -18, 4.6, -25, 0.4, -19, -2.6, -9, -4.6, 1, -4.4), c, { rim: 0, hi: [-8, -0.6, 7, 1.5, 0, 0.3], clip: (q) => { q.beginPath(); q.moveTo(-2, 5.4); q.quadraticCurveTo(-13, 6, -24, 1); q.strokeStyle = '#ffffff'; q.lineWidth = 3.4; q.stroke(); } }));
function crossbow(g, x, y, rot, s, loaded, big = 0) {
  at(g, x, y, rot, s, (k) => {
    line(k, (p) => { p.moveTo(1, -17); p.lineTo(loaded ? -11 : 3, 0); p.lineTo(1, 17); }, 1.8, '#fff6df');
    tube(k, (p) => { p.moveTo(1, -17); p.quadraticCurveTo(15, -11, 15, 0); p.quadraticCurveTo(15, 11, 1, 17); }, '#ffc23a', 4.2, { w: 4.2 });
    shape(k, rrect(-17, -4, 34, 8, 3), C.wood, { rimW: 2, hi: [0, 0, 11, 1.2, 0, 0.35] });
    if (loaded) shard(k, -11, 0, 38 + big, 8.4 + big * 0.3, 0);
  });
}
function cryo(g, x, s) {
  at(g, x, 0, 0, s, (k) => {
    shape(k, rrect(-15, -9.6, 30, 19.2, 8), '#38d3fb', { rim: 0.12, rimW: 3 });
    line(k, flakePath(0, 0, 6.6), 2.2, '#ffffff');
    mirror(k, (m) => line(m, (p) => { p.moveTo(-7, 7); p.lineTo(7, 7); }, 2, '#c9f8ff'));
    shape(k, rrect(-18, -10.6, 8.4, 21.2, 4), C.steel, { rimW: 2.4 });
    shape(k, rrect(9.6, -10.6, 8.4, 21.2, 4), C.steel, { rimW: 2.4 });
  });
}
// the fan of the cryolophosaurus: a scalloped comb standing across the forehead
function fanCrest(g, x, R, c1, c2) {
  const pt = (q, k) => [x - Math.cos(q) * R * k, Math.sin(q) * R * k], tips = [-1.34, -0.69, 0, 0.69, 1.34], P = [];
  tips.forEach((q, i) => { for (const [d, k] of [[-0.17, 0.95], [0, 1.02], [0.17, 0.95]]) P.push(...pt(q + d, k)); if (i < 4) P.push(...pt((q + tips[i + 1]) / 2, 0.79)); });
  shape(g, loop(...P, ...pt(1.3, 0.42), ...pt(0, 0.3), ...pt(-1.3, 0.42)), c1, { rim: 0.14, rimW: 2.4, w: 2.6 });
  line(g, (p) => { for (const q of tips) { p.moveTo(...pt(q, 0.46)); p.lineTo(...pt(q, 0.86)); } }, 3, c2);
}
const muffs = (k, x = 13) => { tube(k, (p) => { p.moveTo(x, -12); p.quadraticCurveTo(x + 2.5, 0, x, 12); }, C.cream, 3.2, { w: 4 }); mirror(k, (m) => shape(m, loop(x + 6, 13, x + 3.4, 17.4, x - 1.6, 18.2, x - 6, 15.4, x - 5.6, 10.6, x - 1, 8.4, x + 4, 9.2), C.warm, { rimW: 2.4, hi: [x, 12.4, 3, 1.8, 0, 0.45] })); };

export const penguin = {
  parts: {
    under(g, o) {
      const cold = o.tier === 2 && o.spec < 0;
      shape(g, poly(-18, -6.5, -30, 0, -18, 6.5), C.back, { rim: 0.1, rimW: 2 });                                                    // stubby tail
      mirror(g, (k) => at(k, 8.5, 18, 0.72, 1, (f) => {                                                                                  // big webbed feet
        if (cold) shape(f, rrect(-3, -7.4, 17.5, 14.8, 3), '#bdeeff', { rim: 0, clip: rimmed(rrect(-3, -7.4, 17.5, 14.8, 3), '#7fd0f5', 2) });        // T2: cold feet, frozen solid
        shape(f, loop(-4, 0, 4, -4.8, 11, -5.8, 10, -1.6, 13, 0, 10, 1.8, 11, 5.8, 4, 4.8), cold ? '#4f9fd8' : C.beak, { rim: cold ? 0 : 0.12, rimW: 2, w: cold ? 0 : 2.4 });
        if (cold) line(f, (p) => { p.moveTo(3, -4.4); p.lineTo(9.6, -4.4); }, 2.2, '#ffffff');
      }));
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk, sw = (o.t - 0.25) * 8;
      const belly = loop(18, 0, 14, 13, 4, 20, -10, 19.6, -20, 11.5, -23.5, 0, -20, -11.5, -10, -19.6, 4, -20, 14, -13);
      shape(g, belly, C.white, { rim: 0, clip: rimmed(belly, '#c4d8f0', 3, (q) => { q.fillStyle = C.back; q.beginPath(); q.ellipse(-12, 0, 17.5, 11.6, 0, 0, TAU); q.fill(); }) });
      if (o.spec < 0 && T > 0) snow(g, -11, 2.6, 7.4);                                                                                    // T1: a snowball, packed with love
      if (A) line(g, flakePath(-10, 0, 9.4), 2.7, '#dff8ff');                                                                             // A: a snowflake on the back
      if (A && T >= 4) cryo(g, -11 - a * 2, 1);
      if (B && T >= 4) {                                                                                                                  // T4B: half a snowman as a backpack
        mirror(g, (k) => tube(k, (p) => { p.moveTo(-13, 14); p.lineTo(-19, 25 + o.t * 3); p.moveTo(-17, 20); p.lineTo(-11, 24.5); }, C.wood, 2.4, { w: 3.6 }));
        snow(g, -13 - a * 3, 0, 16.4, 2.6);
        for (const y of [5, -5]) shape(g, ell(-18 - a * 3, y, 2.5), '#3a3440', { w: 1, rim: 0 });
        shape(g, ell(-12.4 - a * 3, 0, 2.7), C.beak, { w: 1.6, rim: 0, hi: [-13, -0.8, 1.1, 0.8, 0, 0.8] });
        line(g, (p) => { p.moveTo(-8.4 - a * 3, -6.4); p.quadraticCurveTo(-4 - a * 3, 0, -8.4 - a * 3, 6.4); }, 2, '#3a3440');
      }
      mirror(g, (k, s) => flipper(k, 7, 17.4, -0.24 - o.t * 0.24 - a * (B ? 0.5 : s > 0 ? 2.0 : 0.9)));                                 // flippers flick out, the right one throws
      if (T < 4) {                                                                                                                          // loose end of the scarf
        const end = (p) => { p.moveTo(4, -7); p.quadraticCurveTo(-8, -14 - sw * 0.4, -20 - a * 3, -8 - sw); };
        line(g, (p) => { for (const d of [-2.4, 0, 2.4]) { p.moveTo(-20 - a * 3, -8 - sw + d); p.lineTo(-25.5 - a * 3, -6 - sw + d * 1.6); } }, 2.2, INK);
        knit(g, end, 6.4);
      }
      knit(g, (p) => { p.moveTo(13, -15); p.quadraticCurveTo(-5, 0, 13, 15); }, 8);
      if (B) crossbow(g, 1 - a * 5, 20.5, 0, 0.95, a < 0.4);
      if (A && T >= 4) { tube(g, (p) => { p.moveTo(-16, 11); p.quadraticCurveTo(-12, 23, 6, 20); }, '#3f7fd0', 3.6, { w: 4 }); shape(g, rrect(4, 15.4, 17, 9, 3), C.steel, { rimW: 2 }); shape(g, poly(20, 15.2, 28, 12.6, 28, 27.2, 20, 24.6), '#38d3fb', { rim: 0.1, rimW: 2 }); }
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, skull = ell(18, 0, 13.4, 12.8);
      at(g, o.atk * 3.8, 0, 0, 1, (k) => {
        beak(k, 29, 12, 7, '#ff8a1c', o.atk, { top: C.beak });
        shape(k, skull, C.coat, { rim: 0, clip: rimmed(skull, dark(C.coat, 0.3), 4, (q) => {
          for (const s of [-1, 1]) { q.fillStyle = C.gold; q.beginPath(); q.ellipse(12.4, s * 10.6, 6.2, 4.6, s * -0.3, 0, TAU); q.fill(); q.fillStyle = C.white; q.beginPath(); q.ellipse(26, s * 6.4, 8.6, 8, 0, 0, TAU); q.fill(); }
        }) });
        if (T === 2 && o.spec < 0) {                                                                                                        // T2: woolly hat
          shape(k, loop(19.5, 0, 17, 11, 11, 15.4, 4, 11, 1.6, 0, 4, -11, 11, -15.4, 17, -11), C.warm, { rimW: 3, hi: [11, -5.6, 5, 2.4, 0.2, 0.35] });
          tube(k, (p) => { p.moveTo(12.6, -14.4); p.quadraticCurveTo(20.5, 0, 12.6, 14.4); }, C.cream, 4.6, { w: 4 });
          snow(k, 2, 0, 5.8);
        }
        if (A) for (const [r, l] of T >= 4 ? [[1.36, 16], [-1.36, 16], [0.7, 21], [-0.7, 21], [0, 24]] : [[0.86, 16], [-0.86, 16], [0, 20]]) shard(k, 16 - Math.cos(r) * 2, -Math.sin(r) * 3, l, 11, Math.PI + r);       // A: ice crown
        if (B) muffs(k);
        eyes(k, 22, 7, 6.2, { lx: 0.42, p: 0.52 });
      });
    },
    over() {},
  },
  // tier 5: cryolophosaurus. The ice crown has become a real fan crest, the flippers and webbed feet stayed.
  dino(g, o) {
    const M = !!o.mega, A = o.spec !== 1, a = o.atk, sw = (o.t - 0.5) * 9;
    const c = M ? { body: '#2f3a9c', back: '#46d9ff', cap: '#232a6e', face: '#7be9ff', crest: '#ffd23f', rib: '#fff6c2', beak: '#ffc22e', tip: '#f08a12', iris: '#ff9d1e', rim: '#1d2264' }
      : A ? { body: '#f3faff', back: '#37a4ea', cap: '#2f365c', face: '#ffffff', crest: '#8fe3ff', rib: '#ffffff', beak: C.beak, tip: '#ea6f14', iris: '#48c4ff', rim: '#b3d6f2' }
        : { body: '#345bd0', back: '#6f9bff', cap: '#22398f', face: '#ffffff', crest: '#ffffff', rib: '#9fd4f5', beak: C.beak, tip: '#ea6f14', iris: '#48c4ff', rim: '#27459f' };
    at(g, M ? -1 : -2, 0, 0, M ? 1.36 : 1, (k) => {
      if (M) {                                                                                                                             // the ground freezes and crystals burst out of it
        glow(k, 0, 0, 62, '#2fd4ff', 0.8);
        shape(k, poly(57, 8, 47, 30, 28, 36, 22, 53, 2, 47, -18, 56, -30, 41, -52, 35, -48, 12, -61, -4, -50, -22, -40, -43, -20, -45, -4, -57, 14, -47, 32, -49, 40, -29, 56, -18), alpha('#86e4ff', 0.82), { rim: 0, w: 2.4, ink: '#ffffff', clip: (q) => { q.strokeStyle = '#e9fcff'; q.lineWidth = 2; q.beginPath(); for (const [x, y, u, v] of [[50, 24, 30, 14], [16, 50, 12, 28], [-42, 34, -28, 20], [-54, -8, -40, -4], [-34, -42, -26, -26], [20, -47, 18, -28], [50, -22, 36, -14]]) { q.moveTo(x, y); q.lineTo((x + u) / 2 + 3, (y + v) / 2 - 2); q.lineTo(u, v); } q.stroke(); } });
        mirror(k, (m) => { for (const [x, y, l, w, r] of [[-8, 10, 42, 15, 2.42], [-2, 12, 50, 18, 1.95]]) shard(m, x, y, l + o.t * 3, w, r, '#46d9ff', 2.6); crossbow(m, 21 - a * 6, 27, 0.1, 1, a < 0.4, 4); });
      }
      const tail = (p) => { p.moveTo(-8, -15); p.quadraticCurveTo(-34, -14 + sw * 0.3, -57, sw); p.quadraticCurveTo(-34, 13 + sw * 0.3, -8, 15); p.closePath(); };
      shape(k, tail, c.body, { rim: 0, clip: rimmed(tail, c.rim, 4, (q) => { q.fillStyle = c.back; q.beginPath(); q.moveTo(-6, -8); q.quadraticCurveTo(-34, -7 + sw * 0.3, -57, sw); q.quadraticCurveTo(-34, 6 + sw * 0.3, -6, 8); q.fill(); }) });
      mirror(k, (m) => {                                                                                                                   // legs with penguin feet
        const th = loop(5, 13, 10, 23, 1, 30, -12, 26, -13, 13);
        at(m, 6, 26, 0.35, 1.18, (f) => { shape(f, loop(-4, 0, 4, -4.8, 11, -5.8, 10, -1.6, 13.5, 0, 10, 1.8, 11, 5.8, 4, 4.8), c.beak, { rim: 0.12, rimW: 2 }); });
        shape(m, th, c.body, { rim: 0, clip: rimmed(th, c.rim, 4) });
      });
      const bod = loop(20, 0, 15, 15.5, -4, 20.5, -18, 14, -23, 0, -18, -14, -4, -20.5, 15, -15.5);
      shape(k, bod, c.body, { rim: 0, clip: rimmed(bod, c.rim, 5, (q) => { q.fillStyle = c.back; q.beginPath(); q.ellipse(-4, 0, 25, 12.5, 0, 0, TAU); q.fill(); }) });
      if (A) {                                                                                                                             // A: ice spikes down the spine
        if (!M) { mirror(k, (m) => { for (const [x, y, l, r] of [[6, 11, 22, 2.05], [-10, 9, 21, 2.45]]) shard(m, x, y, l, 11.5, r, C.ice, 2.4); }); shard(k, -3, 0, 25, 14, Math.PI, C.ice, 2.4); }
        for (const [x, l, w] of [[-37, 15, 8.5], [-20, 20, 11]]) shard(k, x + 3, sw * (x < -30 ? 0.4 : 0.15), l, w, Math.PI, C.ice, 2.4);
        if (!M) shard(k, 13, 0, 22, 14, Math.PI, C.ice, 2.4);
      }
      mirror(k, (m, s) => flipper(m, 13, 16, -0.75 - o.t * 0.2 - a * (s > 0 ? 1.7 : 1.2), 0.95, c.cap));                                      // flipper arms
      knit(k, (p) => { p.moveTo(21, -17); p.quadraticCurveTo(7, 0, 21, 17); }, 7.4, M ? '#ffe27a' : C.scarf, M ? '#ff8f1c' : C.knit);
      if (!A || M) {                                                                                                                       // B: the snowman now rides the thing
        const by = a * -2;
        mirror(k, (m) => { const rein = (p) => { p.moveTo(-2, 15); p.quadraticCurveTo(12, 21, 28, 12); }; line(m, rein, 5); line(m, rein, 2.4, C.warm); tube(m, (p) => { p.moveTo(-16, 9); p.lineTo(-2, 15 + o.t * 2); }, C.wood, 3, { w: 3.8 }); });
        snow(k, -22 + by, 0, 13.6, 2.6);
        snow(k, -8 + by, 0, 11.4, 2.6);
        shape(k, poly(-3 + by, -3.2, 12 + by, 0, -3 + by, 3.2), C.beak, { w: 2, rim: 0 });
        mirror(k, (m) => shape(m, ell(-4 + by, 6.2, 2.5), '#2a2430', { w: 0.8, rim: 0 }));
        if (M) shape(k, poly(-10, -8.4, -18, -11, -16, -5.4, -25, -5, -20, 0, -25, 5, -16, 5.4, -18, 11, -10, 8.4), '#ffd23f', { w: 2.2, rim: 0.1 });
      }
      at(k, 25 + a * 4.2, 0, 0, 1, (h) => {
        const op = 0.2 + a * 0.8;
        mirror(h, (m) => {                                                                                                                 // jaw and teeth
          shape(m, (p) => { p.moveTo(4, 0); p.lineTo(8, 11); p.quadraticCurveTo(21, 12.5 + op * 5, 31, 5 + op * 5); p.lineTo(27, 0); p.closePath(); }, '#a32036', { rim: 0 });
          for (let i = 0; i < 3; i++) shape(m, poly(15 + i * 5.6, 8 + op * 3 - i * 1.3, 18.4 + i * 5.4, 15 + op * 3.4 - i * 2, 21.4 + i * 5.2, 7.2 + op * 3 - i * 1.3), '#fffdf2', { w: 1.6, rim: 0 });
        });
        shape(h, loop(33.5, 0, 30, 6, 21, 9, 12, 11, 8, 0, 12, -11, 21, -9, 30, -6), c.beak, { rimW: 3, rim: 0.12, hi: [22, 0, 8, 2.4, 0, 0.45], clip: (q) => { q.fillStyle = c.tip; q.beginPath(); q.ellipse(34, 0, 6.4, 8, 0, 0, TAU); q.fill(); } });
        const sk = loop(17, 0, 15, 10, 8, 15.4, -3, 14.6, -10, 0, -3, -14.6, 8, -15.4, 15, -10);
        shape(h, sk, c.cap, { rim: 0, clip: rimmed(sk, dark(c.cap, 0.3), 4, (q) => { q.fillStyle = c.face; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(14, s * 11, 11, 8.6, 0, 0, TAU); q.fill(); } }) });
        fanCrest(h, 8, M ? 25 : 21, c.crest, c.rib);
        mirror(h, (m) => { shape(m, ell(27.4, 3, 1.6, 1.2), INK, { w: 0, rim: 0 }); eye(m, 9.4, 8.6, 7.4, { lx: 0.5, ly: -0.1, iris: c.iris, p: 0.4, lid: 0.26, lidRot: 0.5, lidC: c.cap }); });
      });
    });
  },

  portrait(g, o) {
    const T = o.tier, A = o.spec === 0, B = o.spec === 1;
    if (T >= 5) return dinoFace(g, o);
    const T2 = T === 2 && !A && !B, T4B = B && T >= 4;
    if (T4B) {                                                                                                                             // the backpack looks more worried than the penguin
      flip(g, (k) => tube(k, (p) => { p.moveTo(-17, -22); p.lineTo(-38, -36); p.moveTo(-30, -31); p.lineTo(-31, -41); }, C.wood, 3, { w: 4 }));
      snow(g, 0, -24.5, 23, 2.8);
      flip(g, (k) => { shape(k, ell(-8, -32, 3.5, 4.2), '#2a2430', { w: 1, rim: 0 }); line(k, (p) => { p.moveTo(-14, -38); p.quadraticCurveTo(-9, -42, -4, -41); }, 2.4); });
      shape(g, poly(-3.4, -27, 15, -22.6, -2.6, -20.6), C.beak, { w: 2.2, rim: 0 });
    }
    if (A && T >= 4) flip(g, (k) => { shape(k, rrect(-45, -8, 17, 46, 8), '#38d3fb', { side: 1, rim: 0.16, hi: [-41, 8, 2.4, 11, 0, 0.75] }); shape(k, rrect(-47, -14, 21, 11, 4), C.steel, { side: 1, rim: 0.18 }); tube(k, (p) => { p.moveTo(-36, -14); p.quadraticCurveTo(-36, -24, -24, -22); }, '#3f7fd0', 4, { w: 4 }); });
    shape(g, loop(-34, 53, -32, 27, -16, 13, 16, 13, 32, 27, 34, 53, 0, 58), C.coat, { side: 1, rim: 0.2 });
    shape(g, loop(-22, 55, -21, 32, -9, 20, 9, 20, 21, 32, 22, 55, 0, 60), C.white, { w: 0, side: 1, rim: 0.1 });
    flip(g, (k, sd) => { if (T === 1 && sd < 0) return; shape(k, loop(-25, 23, -36, 31, -42, 46, -38, 55, -27, 52, -22, 38), C.back, { side: 1, rim: 0.16, hi: [-35, 38, 1.8, 7, 0.3, 0.3] }); });
    at(g, 0, T4B ? 13 : 0, 0, T4B ? 0.88 : 1, (q) => {
      const sc = (p) => { p.moveTo(-23, 19); p.quadraticCurveTo(0, 35, 23, 19); };
      knit(q, (p) => { p.moveTo(13, 28); p.quadraticCurveTo(19, 38, 15, 47); }, 9.5);
      knit(q, sc, 11, C.scarf, C.knit, [6, 6.4]);
      if (A) { shape(q, ell(0, 30, 7.4), C.back, { w: 2.2, rim: 0 }); line(q, flakePath(0, 30, 5.4), 1.8, '#e6fbff'); }                          // snowflake brooch
      const skull = loop(-28, -3, -24, -22, 0, -32, 24, -22, 28, -3, 21, 15, 0, 22, -21, 15);
      if (B) shape(q, (p) => { p.arc(0, -4, 34, Math.PI * 1.1, Math.PI * 1.9); p.arc(0, -4, 28.4, Math.PI * 1.9, Math.PI * 1.1, true); p.closePath(); }, C.cream, { rim: 0.1, rimW: 1.6 });
      if (A) for (const [x, r, l, w] of T >= 4 ? [[-20, -0.72, 27, 13], [20, 0.72, 27, 13], [-11, -0.34, 28, 14], [11, 0.34, 28, 14], [0, 0, 29, 15]] : [[-15, -0.5, 24, 13], [15, 0.5, 24, 13], [0, 0, 28, 15]]) shard(q, x * 0.8, -19, l, w, r - Math.PI / 2, C.ice, 2.6);
      if (!A && !B && T < 2) shape(q, loop(-6, -29, -8, -38, -2, -35, 1, -44, 4, -35, 10, -37, 7, -28, 0, -26), C.coat, { rim: 0 });               // tuft
      shape(q, skull, C.coat, { side: 1, rim: 0.2, hi: [-12, -23, 8, 3.4, -0.5, 0.3], clip: (k) => {
        for (const s of [-1, 1]) { k.fillStyle = C.gold; k.beginPath(); k.ellipse(s * 27, 5, 8, 14, s * -0.2, 0, TAU); k.fill(); }
        k.fillStyle = C.white; k.beginPath(); loop(0, -9, -8, -17, -18, -15, -23, -4, -20, 9, -10, 18, 0, 24, 10, 18, 20, 9, 23, -4, 18, -15, 8, -17)(k); k.fill();
      } });
      flip(q, (k) => shape(k, ell(-17.4, 9.6, 5, 3), T2 || A ? '#8fdcff' : '#ff9fb0', { w: 0, rim: 0 }));
      const E = { p: 0.52 };
      if (T === 1) { eye(q, -10.4, -4, 9.8, { ...E, lx: 0.75, ly: 0.1, lid: 0.3, lidRot: 0.14, lidC: C.coat }); eye(q, 10.4, -4, 9.8, { ...E, lx: 0.75, ly: 0.1, lid: 0.3, lidRot: -0.14, lidC: C.coat }); }
      else if (A) { eye(q, -10.4, -4, 9.8, { lx: 0.2, ly: 0.25, p: 0.42, iris: T >= 4 ? '#35d2ff' : null, lid: 0.42, lidRot: 0.06, lidC: C.coat }); eye(q, 10.4, -4, 9.8, { lx: -0.2, ly: 0.25, p: 0.42, iris: T >= 4 ? '#35d2ff' : null, lid: 0.42, lidRot: -0.06, lidC: C.coat }); }
      else if (B && T === 3) { eye(q, -10.6, -4, 10.4, { ...E, lx: 0.35, ly: 0 }); line(q, (p) => { p.moveTo(2.6, -5.6); p.quadraticCurveTo(10.4, 3.6, 18.4, -5.6); }, 3); line(q, (p) => { p.moveTo(4, -17.4); p.quadraticCurveTo(11, -15, 18.6, -18.4); }, 3.2); }
      else if (T4B) { flip(q, (k) => eye(k, -10.6, -4.4, 10.6, { lx: 0.1, ly: -0.75, p: 0.34 })); }
      else flip(q, (k) => eye(k, -10.4, -4, T2 ? 10.6 : 9.8, T2 ? { lx: 0.25, ly: 0.1, p: 0.34 } : { ...E, lx: 0.3, ly: 0.08 }));
      const bk = (p) => { p.moveTo(-11, 6); p.quadraticCurveTo(0, -3.4, 11, 6); p.quadraticCurveTo(6, 13.6, 0, 15.4); p.quadraticCurveTo(-6, 13.6, -11, 6); p.closePath(); };
      if (B && T === 3) shape(q, loop(4, 10, 11, 9.4, 13.6, 14, 9.6, 18, 5.4, 14.6), '#ff7f92', { w: 2.2, rim: 0 });                                  // tongue out: concentration
      if (T2 || T4B) {                                                                                                                       // chattering beak
        shape(q, loop(-9.4, 8, 0, 6, 9.4, 8, 6, 16.6, 0, 18.4, -6, 16.6), C.beak, { side: 1, sx: 2, sy: 3, rim: 0.2 });
        shape(q, rrect(-8, 5.6, 16, 6.4, 2.4), '#fffdf2', { w: 2, rim: 0 }); line(q, (p) => { p.moveTo(-7.4, 9); for (let i = 1; i < 7; i++) p.lineTo(-7.4 + i * 2.46, i % 2 ? 7.6 : 10); }, 1.5);
        shape(q, (p) => { p.moveTo(-10.6, 6.4); p.quadraticCurveTo(0, -5, 10.6, 6.4); p.quadraticCurveTo(0, 4, -10.6, 6.4); p.closePath(); }, C.beak, { rim: 0, w: 2.3, hi: [-2.6, 1.6, 3, 1.2, -0.2, 0.7] });
      } else {
        shape(q, bk, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-3, 4.4, 3.2, 1.5, -0.2, 0.7] });
        line(q, T === 1 ? (p) => { p.moveTo(-8.6, 8.4); p.quadraticCurveTo(2, 11.4, 9.6, 5); } : A ? (p) => { p.moveTo(-8.6, 9.6); p.quadraticCurveTo(0, 6.8, 8.6, 9.6); } : (p) => { p.moveTo(-9, 7.4); p.quadraticCurveTo(0, 11.4, 9, 7.4); }, 1.9);
      }
      if (A && T >= 4) for (const [x, l] of [[-12, 11], [12, 11], [-6.4, 16], [6.4, 16], [0, 20]]) shard(q, x, 15.4 - Math.abs(x) * 0.2, l, 7.4, Math.PI / 2, '#b8f0ff', 2.2);           // icicle beard
      if (T2) {                                                                                                                              // woolly hat and a proper snot icicle
        shard(q, 5, 3, 21, 6.8, Math.PI / 2, '#a6e86a', 2.2);
        flip(q, (k) => { shape(k, loop(-21, -16, -31, -12, -33, 4, -28, 12, -22.6, 4), C.warm, { side: 1, rim: 0.18 }); snow(k, -28.4, 14, 4.2, 2.2); line(k, (p) => { p.moveTo(-38, -8); p.lineTo(-41, -4); p.lineTo(-38, 0); p.lineTo(-41, 4); }, 2.4, '#5b8fc9'); });
        shape(q, loop(-29, -13, -25, -31, 0, -41, 25, -31, 29, -13, 0, -19), C.warm, { side: 1, rim: 0.2, hi: [-12, -31, 7, 3, -0.5, 0.4] });
        line(q, (p) => { p.moveTo(-23, -26); for (let i = 1; i < 9; i++) p.lineTo(-23 + i * 5.75, (i % 2 ? -32 : -26) - (4 - Math.abs(i - 4)) * 0.8); }, 3, C.cream);
        shape(q, (p) => { p.moveTo(-31, -20); p.quadraticCurveTo(0, -29, 31, -20); p.quadraticCurveTo(33, -13, 29.5, -10.4); p.quadraticCurveTo(0, -19, -29.5, -10.4); p.quadraticCurveTo(-33, -13, -31, -20); p.closePath(); }, C.cream, { side: 1, rim: 0.12 });
        snow(q, 0, -42, 7.6, 2.6);
      }
      if (B) flip(q, (k) => { shape(k, loop(-22, -4, -26, -15, -35, -15, -39, -3, -35, 9, -26, 9), C.warm, { side: 1, rim: 0.18, hi: [-32, -8, 2.6, 4, 0.2, 0.45] }); if (T4B) shape(k, loop(-25, -24, -28.6, -19, -25, -16.6, -21.6, -19), '#8fe3ff', { w: 2, rim: 0 }); });     // earmuffs, sweat
    });
    if (T === 1) { shape(g, loop(24, 28, 33, 19, 44, 22, 46, 34, 40, 50, 28, 54), C.back, { side: 1, rim: 0.16 }); snow(g, 36, 12, 12.6, 2.8); line(g, (p) => { p.moveTo(28, 22); p.quadraticCurveTo(34, 26.6, 42, 23); }, 2.4); }
    if (B && T === 3) at(g, 31, 26, -1.36, 0.92, (k) => crossbow(k, 0, 0, 0, 1, 1, 4));
  },
};
// a very surprised worm, frozen solid, in a box of w x h centred on 0,0
function iceWorm(g, w, h, r = 4, c = '#a5ecff', hx = 0.08, hy = -0.14) {
  const X = w * hx, Y = h * hy, m = Math.min(w, h);
  shape(g, rrect(-w / 2, -h / 2, w, h, r), c, { rim: 0, clip: (q) => {
    q.lineCap = 'round'; q.lineJoin = 'round';
    for (const [col, k] of [['#8f3f63', 0.38], ['#f2839b', 0.27]]) { q.beginPath(); q.moveTo(-w * 0.34, h * 0.3); q.quadraticCurveTo(-w * 0.12, h * 0.44, X - w * 0.06, h * 0.22); q.lineTo(X, Y); q.strokeStyle = col; q.lineWidth = m * k; q.stroke(); }
  } });
  shape(g, ell(X, Y, m * 0.29, m * 0.31), '#f2839b', { w: 1.6, rim: 0, ink: '#8f3f63' });
  for (const d of [-1, 1]) eye(g, X + d * m * 0.13, Y - m * 0.06, m * 0.125, { lx: 0, p: 0.3, w: 1.2 });
  shape(g, ell(X, Y + m * 0.15, m * 0.065, m * 0.06), '#7d1f35', { w: 0, rim: 0 });
  shape(g, rrect(-w / 2, -h / 2, w, h, r), alpha('#d8f8ff', 0.25), { rim: 0, w: 0, clip: (q) => { q.fillStyle = alpha('#ffffff', 0.75); q.beginPath(); q.moveTo(-w * 0.5, -h * 0.1); q.lineTo(-w * 0.2, -h * 0.5); q.lineTo(-w * 0.06, -h * 0.5); q.lineTo(-w * 0.5, h * 0.12); q.fill(); } });
}
function dinoFace(g, o) {
  const M = !!o.mega, A = o.spec !== 1;
  const c = M ? { body: '#2f3a9c', belly: '#7be9ff', cap: '#232a6e', face: '#7be9ff', crest: '#ffd23f', rib: '#fff6c2', beak: '#ffc22e', tip: '#f08a12', iris: '#ff9d1e' }
    : A ? { body: '#f3faff', belly: '#bfe6fb', cap: '#2f365c', face: '#ffffff', crest: '#7fdcff', rib: '#ffffff', beak: C.beak, tip: '#ea6f14', iris: '#48c4ff' }
      : { body: '#345bd0', belly: '#dff1ff', cap: '#22398f', face: '#ffffff', crest: '#ffffff', rib: '#9fd4f5', beak: C.beak, tip: '#ea6f14', iris: '#48c4ff' };
  if (M) { glow(g, 0, -2, 62, '#2fd4ff', 0.9); flip(g, (k) => { for (const [r, l, w] of [[0.24, 47, 17], [-0.3, 48, 18], [-0.86, 53, 18]]) shard(k, 0, 4, l, w, r, '#46d9ff', 2.8); }); }
  shape(g, loop(-36, 53, -32, 27, -14, 15, 14, 15, 32, 27, 36, 53, 0, 58), c.body, { side: 1, rim: 0.18 });
  shape(g, loop(-17, 55, -15, 36, 0, 30, 15, 36, 17, 55), c.belly, { rim: 0.08 });
  flip(g, (k) => shape(k, loop(-28, 28, -40, 30, -47, 42, -44, 49, -34, 44, -26, 41), c.cap, { side: 1, rim: 0.16 }));
  knit(g, (p) => { p.moveTo(-28, 22); p.quadraticCurveTo(0, 45, 28, 22); }, 10.5, M ? '#ffe27a' : C.scarf, M ? '#ff8f1c' : C.knit, [6, 6.4]);
  shape(g, loop(-19.6, 13, -17.6, 27, -7, 34.5, 7, 34.5, 17.6, 27, 19.6, 13, 0, 8), c.beak, { side: 1, rim: 0.2 });                                    // lower jaw
  shape(g, loop(-16.6, 12, -14.2, 24.5, -5.4, 29.5, 5.4, 29.5, 14.2, 24.5, 16.6, 12, 0, 8), '#8f1d35', { rim: 0, w: 2.2 });
  if (!M) { shape(g, loop(-9, 27, 0, 21, 9, 27, 0, 30.4), '#f2637e', { w: 0, rim: 0 }); for (const x of [-11, -4, 4, 11]) shape(g, poly(x - 3, 30 - Math.abs(x) * 0.28, x, 23 - Math.abs(x) * 0.2, x + 3, 30 - Math.abs(x) * 0.28), '#fffdf2', { w: 1.6, rim: 0 }); }
  const skull = loop(-31, 1, -30, -15, -17, -27, 0, -30, 17, -27, 30, -15, 31, 1, 21, 12, 0, 13, -21, 12);
  shape(g, skull, c.cap, { side: 1, rim: 0.2, clip: (q) => { q.fillStyle = c.face; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 19, 1, 15, 14, s * 0.3, 0, TAU); q.fill(); } q.fillStyle = C.gold; for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 31.5, 2, 5.5, 11, s * 0.1, 0, TAU); q.fill(); } } });
  at(g, 0, -12.6, Math.PI / 2, 1, (k) => fanCrest(k, 0, 35, c.crest, c.rib));
  if (M) at(g, 0, 31.5, -0.05, 1, (k) => iceWorm(k, 37, 27, 4, '#a5ecff', 0.2, 0));                                                                                     // worm on the rocks
  for (const x of [-13.4, -7.4, 7.4, 13.4]) shape(g, poly(x - 3.4, 15, x, M ? 23 : 25.5, x + 3.4, 15), '#fffdf2', { w: 1.8, rim: 0 });
  shape(g, loop(0, -9, 8, -6, 14, 4, 19.4, 12.6, 14.6, 17.8, 6.4, 17.6, 0, 23.6, -6.4, 17.6, -14.6, 17.8, -19.4, 12.6, -14, 4, -8, -6), c.beak, { side: 1, sx: 4, sy: 4, rim: 0.18, hi: [-7, 2, 5, 2.4, -0.7, 0.6], clip: (q) => { q.fillStyle = c.tip; q.beginPath(); q.ellipse(0, 23, 8.4, 8, 0, 0, TAU); q.fill(); } });
  flip(g, (k) => { shape(k, ell(-6, 5.4, 2.2, 1.6, 0.5), INK, { w: 0, rim: 0 }); eye(k, -15, -7.6, 10.2, { lx: 0.35, ly: 0.2, iris: c.iris, p: 0.4, lid: 0.3, lidRot: 0.34, lidC: c.cap }); shape(k, (p) => { p.moveTo(-28.6, -19.6); p.quadraticCurveTo(-15, -18, -3.4, -7.4); p.quadraticCurveTo(-13, -11.6, -27, -12.6); p.closePath(); }, M ? '#ffd23f' : c.cap, { w: 2.2, rim: 0 }); });
  if (A && !M) {                                                                                                                             // A: a worm-flavoured ice lolly
    shape(g, rrect(33.6, 34, 5.4, 16, 2), '#e9c48c', { w: 2.2, rim: 0.1 });
    at(g, 36.4, 22, 0.08, 1, (k) => iceWorm(k, 19, 27, 8, '#8fe3ff'));
  }
  if (!A && !M) {                                                                                                                            // B: the snowman has been promoted to parrot
    snow(g, 35, 24, 11.6, 2.6); tube(g, (p) => { p.moveTo(42, 20); p.lineTo(48, 13); }, C.wood, 2.4, { w: 3.6 });
    snow(g, 34, 7, 9, 2.6); for (const x of [30.4, 36.4]) shape(g, ell(x, 4.4, 1.7), '#2a2430', { w: 0.6, rim: 0 });
    shape(g, poly(32.4, 6.4, 22.6, 9, 32.8, 10), C.beak, { w: 1.8, rim: 0 }); for (const y of [20, 26]) shape(g, ell(33, y, 1.6), '#2a2430', { w: 0, rim: 0 });
  }
}
