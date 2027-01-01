// MAGPIE: the shifty one. Glossy black and white with a blue-violet sheen, a ridiculously long
// tail, and a deep personal need to own everything that glitters.
import { shape, ell, loop, poly, rrect, star, tube, line, mirror, flip, at, eye, beak, glow, dark, lite, INK, TAU } from './kit.js';

const C = { coat: '#413c74', quill: '#4a4590', blue: '#4f8bfa', violet: '#7f47e0', lid: '#7a70e6', white: '#f8f5ff', beak: '#a19dc6', foot: '#8f8bb4', gold: '#ffc62e', deep: '#c67a10', pale: '#fff2ae', pink: '#ff92b6', mask: '#b06bff', stripe: '#3a3568', sack: '#d9aa68', steel: '#b9c3d8', hat: '#8a4be8' };

// ---------------------------------------------------------------- loot
const grad = (g, x0, y0, x1, y1, a, b) => { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, a); s.addColorStop(1, b); return s; };
const coin = (g, x, y, r = 5, w = 2) => { shape(g, ell(x, y, r), C.gold, { w, rim: 0 }); line(g, (p) => p.arc(x, y, r * 0.56, 0, TAU), r * 0.24, C.deep); shape(g, ell(x - r * 0.3, y - r * 0.36, r * 0.28, r * 0.18, -0.6), '#fffde8', { w: 0, rim: 0 }); };
const bar = (g, x, y, rot = 0, s = 1) => at(g, x, y, rot, s, (k) => { shape(k, rrect(-8.6, -4.8, 17.2, 9.6, 1.8), C.gold, { w: 2.1, rim: 0 }); shape(k, rrect(-6, -2.4, 12, 4.8, 1), C.pale, { w: 0, rim: 0 }); });
const gem = (g, x, y, s, c, w = 2) => { shape(g, poly(x - s, y - s * 0.3, x - s * 0.5, y - s * 0.95, x + s * 0.5, y - s * 0.95, x + s, y - s * 0.3, x, y + s), c, { w, rim: 0 }); shape(g, poly(x - s * 0.5, y - s * 0.3, x + s * 0.45, y - s * 0.3, x, y + s * 0.55), lite(c, 0.6), { w: 0, rim: 0 }); };
const chain = (g, x, y, R, a0, a1, n, s) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; shape(g, ell(x + Math.cos(a) * R, y + Math.sin(a) * R, s * (i % 2 ? 0.8 : 1.3), s * 0.9, a + Math.PI / 2), i % 2 ? C.deep : C.gold, { w: 1.9, rim: 0 }); } };
const glint = (g, x, y, r) => shape(g, star(x, y, 4, r, r * 0.24), '#ffffff', { w: 0, rim: 0 });
const skyEgg = (g, x, y, s, rot) => at(g, x, y, rot, s, (k) => { shape(k, loop(9, 0, 4.5, 6.6, -4, 6.4, -8, 0, -4, -6.4, 4.5, -6.6), '#6fd3f2', { w: 2.2, rim: 0.12, rimW: 2.4, hi: [2, -2.6, 2.8, 1.5, 0.3, 0.75] }); for (const [a, b] of [[-3, 2.6], [3, 2.8], [-4, -2], [0.4, 0.8]]) shape(k, ell(a, b, 1.1, 0.8), '#2b6f94', { w: 0, rim: 0 }); });
const goldEgg = (g, x, y, s, rot) => at(g, x, y, rot, s, (k) => shape(k, loop(9, 0, 4.5, 6.6, -4, 6.4, -8, 0, -4, -6.4, 4.5, -6.6), C.gold, { w: 2.2, rim: 0.16, rimW: 2.4, hi: [2, -2.4, 3.4, 1.7, 0.3, 0.8] }));

// ---------------------------------------------------------------- top-down pieces
function tail(g, o) {                                                        // graduated like a real magpie's: the middle feather is longest
  const wag = (o.t - 0.25) * 0.24, sp = 1 + o.atk * 0.5;
  for (const [a, len] of [[0.52, 20], [-0.52, 20], [0.26, 27], [-0.26, 27], [0, 33.4]])
    at(g, -11, 0, Math.PI + a * sp + wag, 1, (k) => shape(k, loop(0, -3, len * 0.55, -5.2, len * 0.93, -3.6, len, 0, len * 0.93, 3.6, len * 0.55, 5.2, 0, 3), grad(k, 4, 0, len, 0, '#35b0be', '#6a3fd6'), { rim: 0.14, rimW: 2.2, w: 2.2 }));
}
function magWing(g, o, shirt) {                                              // folded it lies ON the back; open it flashes white, like the real thing
  at(g, 9, 14.5, 0.12 + o.t * 0.12 - o.atk * 1.0, 1, (k) => {
    for (let i = o.atk ? 3 : 2; i >= 0; i--) at(k, -3, 1, -i * (0.17 + o.atk * 0.09), 1, (q) => shape(q, ell(-15 - i * 0.5, 0.5 + i * 0.9, 11.8 - i * 0.6, 4.6), o.atk && i ? C.white : C.quill, { rim: 0.12, rimW: 1.6, w: i > 1 || o.atk ? 2.1 : 1.3 }));
    const p = loop(4, -4.4, -9.5, -8.8, -21, -2.4, -14, 6, 0, 7.2);
    if (shirt) shape(k, p, C.white, { rim: 0.14, rimW: 2.6, clip: (q) => { q.fillStyle = C.stripe; for (let i = 0; i < 3; i++) q.fillRect(-19 + i * 8.6, -12, 4.4, 24); } });
    else shape(k, p, grad(k, 4, 0, -20, 0, C.blue, C.violet), { rim: 0.14, rimW: 2.6, hi: [-6, -1.4, 5.6, 2.2, 0, 0.42] });
  });
}
const claw = (g, x, y, s) => at(g, x, y, 0.5, s, (k) => tube(k, (p) => { p.moveTo(-9, 0); p.lineTo(5, 0); p.moveTo(-1, 0); p.lineTo(4, -5); p.moveTo(-1, 0); p.lineTo(4, 5); }, C.foot, 2.8, { w: 3.6 }));
const piggy = (g, x, s, pop) => at(g, x, 0, 0, s, (k) => {
  const curl = (p) => { p.moveTo(-10, 0); p.quadraticCurveTo(-15, 4, -15, -1); p.quadraticCurveTo(-14, -4, -12.5, -1); };
  line(k, curl, 4.8); line(k, curl, 1.9, C.pink);
  mirror(k, (m) => shape(m, ell(4, 8.8, 3, 2.6), '#f4709c', { w: 2, rim: 0 }));
  shape(k, ell(0, 0, 11.6, 9.8), C.pink, { rimW: 3.2, rim: 0.14, hi: [-2, -5, 5, 1.8, 0, 0.55] });
  shape(k, ell(10.6, 0, 3.2, 4.8), '#ffc9da', { w: 2, rim: 0 }); mirror(k, (m) => { shape(m, ell(11.2, 1.8, 0.9, 1.1), INK, { w: 0, rim: 0 }); shape(m, poly(3, 5.6, 9.6, 5, 7, 11.4), '#f4709c', { w: 2, rim: 0 }); });
  line(k, (p) => { p.moveTo(-5.5, 0); p.lineTo(3, 0); }, 3.4);
  if (pop < 0.5) shape(k, ell(-1.2, 0, 3.8, 2.2), C.gold, { w: 1.8, rim: 0 }); else coin(k, -13, -9, 4.6);                                   // spits a coin when she earns
});
const topHat = (g, x) => { shape(g, ell(x, 0, 10.8, 11), C.hat, { rimW: 2.6, rim: 0.16 }); shape(g, ell(x - 2.4, 0, 8, 8.2), C.gold, { w: 2.2, rim: 0 }); shape(g, ell(x - 4, 0, 6.6, 6.8), lite(C.hat, 0.16), { w: 2, rim: 0.12, rimW: 2, hi: [x - 5, -2.2, 2.6, 1.5, -0.3, 0.55] }); };
const hook = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => {                 // grappling hook: an anchor with ambition
  for (const a of [-1, 1]) tube(k, (p) => { p.moveTo(11, 0); p.quadraticCurveTo(11.5, a * 9, 2, a * 9.6); }, C.steel, 3.2, { w: 3.8 });
  for (const a of [-1, 1]) shape(k, poly(3.4, a * 6.4, 3.8, a * 13, -3.4, a * 9.4), C.steel, { w: 1.8, rim: 0 });
  tube(k, (p) => { p.moveTo(-6, 0); p.lineTo(11, 0); }, C.steel, 3.6, { w: 3.8, hi: 1 }); line(k, (p) => p.arc(-8, 0, 2.6, 0, TAU), 4.4); line(k, (p) => p.arc(-8, 0, 2.6, 0, TAU), 1.8, C.steel);
});
const rays = (g, n, R, w, turn) => { const s = g.createRadialGradient(0, 0, R * 0.25, 0, 0, R); s.addColorStop(0, 'rgba(255,246,170,0.75)'); s.addColorStop(1, 'rgba(255,246,170,0)'); shape(g, (p) => { for (let i = 0; i < n; i++) { const a = (i * TAU) / n + turn; p.moveTo(0, 0); p.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); p.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); p.closePath(); } }, s, { w: 0, rim: 0 }); };
const feather = (g, x, y, a, len, wid, fill, w = 2.1) => at(g, x, y, a, 1, (k) => shape(k, loop(0, -wid * 0.3, len * 0.6, -wid * 0.5, len, 0, len * 0.6, wid * 0.5, 0, wid * 0.3), fill(k, len), { w, rim: 0.12, rimW: 2 }));

export const magpie = {
  parts: {
    under(g, o) {
      mirror(g, (k) => { if (o.spec < 0 && o.tier === 2) { claw(k, 16, 18, 1); coin(k, 18, 19, 5.6); } else tube(k, (p) => { p.moveTo(4, 9); p.lineTo(13, 17); }, C.foot, 3, { w: 3.4 }); });   // T2: coins stuck to both claws
      tail(g, o);
    },
    body(g, o) {
      const B = o.spec === 1;
      shape(g, loop(19, 0, 13, 13, -2, 16.5, -15, 12, -20, 0, -15, -12, -2, -16.5, 13, -13), B ? C.white : C.coat, { rimW: 4, rim: 0.16, clip: (q) => { if (B) { q.fillStyle = C.stripe; for (let i = 0; i < 5; i++) q.fillRect(-18 + i * 8.6, -20, 4.4, 40); } else { q.fillStyle = grad(q, 8, 0, -18, 0, '#5d7df0', '#6a3fd6'); q.globalAlpha = 0.6; q.beginPath(); q.ellipse(-6, 0, 13, 4.2, 0, 0, TAU); q.fill(); q.globalAlpha = 1; } } });
      mirror(g, (k) => magWing(k, o, B));
      if (!B) mirror(g, (k) => shape(k, loop(11, 5, 1, 3.4, -10, 5.4, -15.5, 10.5, -7, 12.4, 5, 11.6), C.white, { w: 2.2, rim: 0.1, rimW: 2 }));   // white shoulders
      if (o.tier >= 1 && o.spec < 0) { chain(g, 16, 0, 16.4, 1.85, TAU - 1.85, 8, 3.1); coin(g, -7, 0, 7, 2.4); }          // T1: a chain he definitely paid for
      if (o.tier >= 2 && o.spec < 0) for (const [x, y] of [[-15, 10.5], [-5, 18], [-10, -16.5]]) coin(g, x, y, 5.2);         // T2: officer, they just stick to me
      if (o.spec === 0 && o.tier === 3) piggy(g, -9, 1.12, o.atk);
      if (o.spec === 0 && o.tier >= 4) {                                                                               // T4A: a nest made of actual gold
        const tw = (p) => { for (let i = 0; i < 7; i++) { const a = 0.75 + i * 0.77; p.moveTo(-10 + Math.cos(a) * 13, Math.sin(a) * 13); p.lineTo(-10 + Math.cos(a + 0.28) * 20, Math.sin(a + 0.28) * 20); } };
        line(g, tw, 5.4); line(g, tw, 2.4, C.gold);
        shape(g, ell(-10, 0, 16.4, 16), C.gold, { rim: 0 }); line(g, (p) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; p.moveTo(-10 + Math.cos(a) * 15, Math.sin(a) * 14.6); p.lineTo(-10 + Math.cos(a + 0.5) * 12, Math.sin(a + 0.5) * 11.8); } }, 1.8, C.deep);
        shape(g, ell(-10, 0, 11.6, 11.2), '#7a3f12', { w: 2, rim: 0 });
        bar(g, -10, 5, 0, 0.98); bar(g, -10, -5, 0, 0.98); bar(g, -10 + o.atk * 3, 0, 0.5, 1.02);
      }
      if (B && o.tier >= 4) {                                                                                          // T4B: somebody else's belongings
        at(g, -9, 1.5, -1.42, 1, (k) => {
          for (const [x, y] of [[21, 5], [22.5, -3.5]]) coin(k, x, y, 4.4);
          shape(k, loop(12, -3.4, 20, -8.6, 18.6, 0, 20, 8.6, 12, 3.4), lite(C.sack, 0.3), { w: 2.2, rim: 0 });
          shape(k, loop(13, 0, 8, 7, 1, 13.4, -9, 14.4, -16.5, 8.4, -18, 0, -16.5, -8.4, -9, -14.4, 1, -13.4, 8, -7), C.sack, { rimW: 4, rim: 0.18, hi: [1, 7.4, 4.6, 2.2, -0.5, 0.5] });
          tube(k, (p) => { p.moveTo(12.4, -4.6); p.lineTo(12.4, 4.6); }, '#c8402f', 3, { w: 3.4 });
        });
        coin(g, -10, 5.4, 7.4, 2.2);
      }
    },
    head(g, o) {
      const B = o.spec === 1, hot = o.atk > 0.5;
      at(g, o.atk * 5, 0, 0, 1, (k) => {
        beak(k, 26.5, 14.2, 7.6, C.beak, o.atk, { top: '#d3d0ee' });
        if (o.spec < 0 && !hot) { line(k, (p) => p.arc(41, 0, 3.3, 0, TAU), 4.8); line(k, (p) => p.arc(41, 0, 3.3, 0, TAU), 2.3, C.gold); }              // a ring he "found"
        if (B) mirror(k, (m) => shape(m, loop(9, 0.6, 2, 2.4, -5, 8 + o.t * 4, -0.6, 10 + o.t * 4, 9, 5.4), C.mask, { w: 2.1, rim: 0.1, rimW: 1.6 }));       // knot tails of the mask
        shape(k, ell(18, 0, 13, 12.3), C.coat, { rimW: 3.6, rim: 0.16, clip: (q) => { q.fillStyle = grad(q, 18, 0, 6, 0, '#5d86f5', '#7a45d8'); q.globalAlpha = 0.75; q.beginPath(); q.ellipse(12, 0, 4.4, 6.4, 0, 0, TAU); q.fill(); q.globalAlpha = 1; }, hi: [13.6, -2.4, 1.6, 2.4, 0.5, 0.6] });
        if (B) shape(k, loop(30, -9, 31.4, 0, 30, 9, 22, 12.6, 14.4, 11.4, 16.4, 0, 14.4, -11.4, 22, -12.6), C.mask, { w: 2.2, rim: 0.1, rimW: 1.8 });
        for (const s of [1, -1]) eye(k, 23, s * 6.7, 6.1, { lx: 0.62, ly: hot ? -s * 0.2 : (o.t ? -0.55 : 0.55), p: hot ? 0.42 : 0.52, iris: hot ? C.gold : null, lid: hot ? 0 : 0.24, lidRot: -Math.PI / 2 + s * 0.62, lidC: B ? dark(C.mask, 0.3) : C.lid });   // he keeps checking who is watching
        if (o.spec === 0) {
          topHat(k, 11);
          if (o.tier >= 4) { line(k, (p) => { p.moveTo(19, 13); p.quadraticCurveTo(12, 21, 3, 17); }, 4.4); line(k, (p) => { p.moveTo(19, 13); p.quadraticCurveTo(12, 21, 3, 17); }, 1.9, C.gold); line(k, (p) => p.arc(23, 6.7, 7.4, 0, TAU), 5); line(k, (p) => p.arc(23, 6.7, 7.4, 0, TAU), 2.7, C.gold); }
        }
      });
    },
    over(g, o) { if (o.spec === 1 && o.tier >= 4) { const x = 4 + o.atk * 17; tube(g, (p) => { p.moveTo(x - 9, 26); p.quadraticCurveTo(-14 + o.atk * 6, 29, -11, 14); }, '#f0dcb0', 2.4, { w: 3.6 }); hook(g, x + 2, 26, -0.06, 1); } },
  },

  dino(g, o) {                                                                                                         // tier 5: oviraptor, the original egg thief
    const A = o.spec !== 1, M = o.mega, T = o.atk, c = pal(o), s = M ? 1.38 : 1, sw = (o.t - 0.25) * 8;
    at(g, 0, 0, 0, s, (k) => {
      if (M) { glow(k, 0, 0, 62, '#ffd23f', 0.8); rays(k, 10, 62, 0.12, 0.31 + o.t * 0.3); }
      for (const [a, len] of [[0.95, 17], [-0.95, 17], [0.48, 21], [-0.48, 21], [0, 23.5]]) feather(k, -36.5, sw * 0.8, Math.PI + a * (1 + T * 0.2), len, 12, (q, l) => grad(q, 2, 0, l, 0, M ? '#ff9d1f' : '#4f63e8', M ? '#fff2ae' : c.trim));
      shape(k, (p) => { p.moveTo(-8, -13); p.quadraticCurveTo(-26, -11 + sw * 0.3, -41, sw - 5); p.lineTo(-41, sw + 5); p.quadraticCurveTo(-26, 11 + sw * 0.3, -8, 13); p.closePath(); }, c.body, { rimW: 4, clip: (q) => { q.fillStyle = c.trim; for (let i = 0; i < 3; i++) q.fillRect(-24 - i * 6.6, -14, 3.2, 28); } });
      mirror(k, (m) => {                                                                                                   // long strutting legs
        shape(m, loop(-4, 10, -6, 20, -14, 27, -22, 23, -22, 12), c.body, { rimW: 4 });
        for (let i = 0; i < 3; i++) shape(m, ell(-10 - i * 3.6, 28.6 - i * 1.4 + (i === 1 ? 1.6 : 0), 5, 2.4, 0.9 + i * 0.25), c.trim, { w: 1.9, rim: 0 });
      });
      mirror(k, (m) => at(m, 12, 10, 0.12 - T * 0.8, 1, (q) => {                                                           // feathered arms that end in grabby hands
        for (let i = 3; i >= 0; i--) feather(q, 1 + i * 0.4, 3 + i * 3.8, Math.PI - 0.1 - i * (0.12 + T * 0.08), 19.5 - Math.abs(i - 1.5), 9.6, (z, l) => (i % 2 ? (M ? '#fff0a8' : C.white) : M ? grad(z, 0, 0, l, 0, '#ff9d1f', C.gold) : grad(z, 0, 0, l, 0, C.blue, C.violet)));
        for (let i = -1; i < 2; i++) shape(q, ell(8.6 - Math.abs(i) * 1.4, 17 + i * 4, 5.2, 2.4, i * 0.42), c.trim, { w: 1.9, rim: 0 });
        shape(q, loop(5, -4, 6.6, 7, 6.6, 17, 1.6, 20.4, -3.4, 15, -4.6, 5, -4, -4), c.body, { rimW: 3 });
      }));
      shape(k, loop(20, 0, 14, 12.4, -3, 17, -17, 12, -22, 0, -17, -12, -3, -17, 14, -12.4), c.body, { rimW: 5 });
      mirror(k, (m) => shape(m, loop(13, 5.6, 3, 5, -9, 8, -14, 12.4, -5, 14, 7, 12), C.white, { w: 2.2, rim: 0.1, rimW: 2 }));
      if (M) {                                                                                                             // an open treasure chest, seat belt on
        for (const [x, z, col] of [[-37, 3.6, '#38d6ff'], [-48, 4.6, '#ff3f6e']]) at(k, x, sw * 0.6, Math.PI / 2, 1, (q) => gem(q, 0, 0, z, col, 1.9));
        shape(k, rrect(-32, -13.4, 11, 26.8, 4), '#b5642c', { rim: 0.14, rimW: 2 }); mirror(k, (m) => shape(m, rrect(-32.6, 6, 12, 4.4, 1.4), C.gold, { w: 1.9, rim: 0 }));
        shape(k, rrect(-22, -14.6, 22.4, 29.2, 4), '#8a4420', { rim: 0 });
        for (const [x, y] of [[-17, -9], [-17, 8.6], [-5, 9], [-5, -8.8], [-17.6, 0], [-5, 1], [-11, 8], [-11, -7]]) coin(k, x, y, 5.6, 1.9);
        gem(k, -10.8, 0.6, 6.8, '#ff3f6e'); gem(k, -5, -7, 4.8, '#38d6ff', 1.9); gem(k, -16.6, 6.4, 4.6, '#4be08a', 1.9);
        line(k, (p) => rrect(-22, -14.6, 22.4, 29.2, 4)(p), 6.6); line(k, (p) => rrect(-22, -14.6, 22.4, 29.2, 4)(p), 3, C.gold);
      } else { tube(k, (p) => { p.moveTo(-5, -15); p.quadraticCurveTo(-1, 0, -5, 15); }, A ? '#a3552a' : '#3a3568', 3.4, { w: 3.6 }); (A ? goldEgg : skyEgg)(k, -4, 0, 1.2, Math.PI); }                 // A brought his own. B is holding Mama's.
      at(k, 25 + T * 5, 0, 0, 1, (h) => {
        shape(h, loop(8, 7.6, -5, 7, -15, 8.6, -15, -8.6, -5, -7, 8, -7.6), c.body, { rimW: 3 });
        beak(h, 19, 15, 9.6, c.trim, 0.1 + T * 0.9);
        shape(h, loop(24, 0, 21, 8.8, 11, 13, -2, 11.4, -7, 0, -2, -11.4, 11, -13, 21, -8.8), c.body, { rimW: 4 });
        if (!A && !M) shape(h, loop(23.4, -7, 24.6, 0, 23.4, 7, 14, 13, 5, 12.4, 7.6, 0, 5, -12.4, 14, -13), '#352f63', { w: 2.2, rim: 0 });
        for (const e of [1, -1]) eye(h, 14, e * 8.2, 6.6, { lx: 0.55, ly: T > 0.5 ? -e * 0.2 : (o.t ? -0.5 : 0.5), iris: c.iris, p: 0.42, lid: T > 0.5 ? 0 : 0.24, lidRot: -Math.PI / 2 + e * 0.62, lidC: C.lid });
        if (M) {                                                                                                           // it is good to be the king
          shape(h, poly(7, -11, 7, 11, -11, 17, -4, 6.6, -17, 0, -4, -6.6, -11, -17), C.gold, { rim: 0.12, rimW: 2, w: 2.4 });
          for (const [x, y] of [[-11, 17], [-17, 0], [-11, -17]]) shape(h, ell(x, y, 2.9), '#ff3f6e', { w: 2, rim: 0 });
          shape(h, rrect(1.6, -12, 7.6, 24, 2.8), '#ffe88f', { w: 2.2, rim: 0 }); for (const y of [-6.8, 0, 6.8]) shape(h, ell(5.4, y, 2.1, 2.5), y ? '#38d6ff' : '#ff3f6e', { w: 1.6, rim: 0 });
        } else {
          shape(h, (p) => { p.moveTo(18, 0); p.quadraticCurveTo(12, 6.6, 2, 8); p.quadraticCurveTo(-6, 9, -14, 13.4); p.quadraticCurveTo(-11, 7, -8.6, 4.4); p.quadraticCurveTo(-15, 3.4, -22, 0); p.quadraticCurveTo(-15, -3.4, -8.6, -4.4); p.quadraticCurveTo(-11, -7, -14, -13.4); p.quadraticCurveTo(-6, -9, 2, -8); p.quadraticCurveTo(12, -6.6, 18, 0); p.closePath(); }, c.trim, { w: 2.4, rim: 0.14, rimW: 2, hi: [6, -3.2, 5, 1.6, 0.2, 0.75] });
          line(h, (p) => { p.moveTo(-15, 0); p.lineTo(8, 0); p.moveTo(-8, 8.4); p.lineTo(1, 4.6); p.moveTo(-8, -8.4); p.lineTo(1, -4.6); }, 1.8, dark(c.trim, 0.4));
        }
      });
      if (M) for (const [x, y, r] of [[-44, -30, 7], [30, 34, 6], [34, -33, 7.5], [-34, 36, 5.5]]) glint(k, x, y, r * (o.t ? 0.6 : 1));
    });
  },

  // front view. The smirk is load bearing.
  portrait(g, o) {
    if (o.tier >= 5) return dinoBust(g, o);
    const A = o.spec === 0, B = o.spec === 1, T = o.tier;
    if (B && T >= 4) {                                                                                                  // loot bag over the shoulder
      gem(g, -39, -39, 7.4, '#38d6ff', 2.3); coin(g, -30, -28, 7, 2.3); coin(g, -47, -28, 7, 2.3);
      shape(g, loop(-16, 34, -19, 2, -25, -17, -54, -18, -62, 8, -58, 36), C.sack, { side: 1, rim: 0.18 });
      shape(g, loop(-22, -20, -30, -25, -39, -21, -48, -25, -58, -21, -54, -13, -39, -15, -26, -12), lite(C.sack, 0.35), { rim: 0.1 });
      shape(g, rrect(-48, 1, 15, 14, 2), '#c8402f', { w: 2.2, rim: 0 }); line(g, (p) => { p.moveTo(-44, 5); p.lineTo(-37, 11); p.moveTo(-37, 5); p.lineTo(-44, 11); }, 2, C.pale);
    }
    shape(g, loop(-33, 52, -31, 24, -14, 12, 14, 12, 31, 24, 33, 52, 0, 58), B ? C.white : C.coat, { side: 1, rim: 0.2, clip: B ? (q) => { q.fillStyle = C.stripe; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-40, 24 + i * 10); q.quadraticCurveTo(0, 32 + i * 10, 40, 24 + i * 10); q.lineTo(40, 29 + i * 10); q.quadraticCurveTo(0, 37 + i * 10, -40, 29 + i * 10); q.fill(); } } : null });
    if (!B) shape(g, loop(-18, 57, -19, 40, 0, 31, 19, 40, 18, 57), C.white, { side: 1, rim: 0.12 });
    flip(g, (k, s) => { if (B && T === 3 && s < 0) return; shape(k, loop(-24, 21, -38, 29, -39, 50, -27, 55, -20, 38), B ? C.white : grad(k, -30, 26, -30, 54, C.blue, C.violet), { side: 1, rim: 0.18, clip: (q) => { if (B) { q.fillStyle = C.stripe; for (let i = 0; i < 4; i++) q.fillRect(-44, 27 + i * 9, 30, 4.6); } else { q.fillStyle = C.white; q.beginPath(); q.ellipse(-29, 26, 12, 6, -0.4, 0, TAU); q.fill(); } } }); });
    if (B && T === 3) {                                                                                                 // psst. wanna buy a watch?
      shape(g, loop(20, 20, 38, 15, 50, 24, 49, 58, 24, 58), '#8a4be8', { side: 1, rim: 0.2 });
      line(g, (p) => { p.moveTo(30, 23); p.lineTo(30, 32); p.moveTo(42, 23); p.lineTo(42, 30); }, 1.6, C.pale);
      shape(g, ell(30, 37, 5.6), C.gold, { w: 2.2, rim: 0 }); shape(g, ell(30, 37, 3.4), '#ffffff', { w: 0, rim: 0 }); line(g, (p) => { p.moveTo(30, 34.6); p.lineTo(30, 37); p.lineTo(32, 38); }, 1.2);
      shape(g, ell(42, 32.4, 3.2, 4), C.steel, { w: 2, rim: 0 }); tube(g, (p) => { p.moveTo(42, 37); p.lineTo(42, 46); }, C.steel, 1.8, { w: 3 });
    }
    if (T === 1) { for (let i = 0; i < 9; i++) { const u = i / 8, x = -24 + u * 48, y = 23 + Math.sin(u * Math.PI) * 15; shape(g, ell(x, y, i % 2 ? 2.6 : 4, 3, Math.cos(u * Math.PI) * 0.8), i % 2 ? C.deep : C.gold, { w: 2, rim: 0 }); } coin(g, 0, 43, 8.4, 2.4); glint(g, -4, 38, 5); }
    if (T === 2) { for (const [x, y, r] of [[-7, 45, 5.6], [8, 38, 5.6], [-33, 34, 5.2]]) coin(g, x, y, r, 2.2); }
    if (A && T === 3) {                                                                                                 // the bank. it did not agree to this
      const P = C.pink, d = '#f4709c';
      at(g, 23, 37, 0, 1, (k) => { flip(k, (m) => shape(m, poly(-14, -8, -13, -17.5, -4, -12.5), d, { w: 2.2, rim: 0 })); shape(k, ell(0, 2, 16.4, 14.6), P, { side: 1, rim: 0.16, hi: [-7, -6, 4, 2.2, -0.5, 0.6] }); flip(k, (m) => eye(m, -6.6, -2.6, 4, { lx: 0, ly: -0.3, p: 0.36, w: 1.8 })); shape(k, ell(0, 5.4, 6, 4.6), '#ffc9da', { w: 2, rim: 0 }); flip(k, (m) => shape(m, ell(-2.2, 5.4, 1, 1.5), INK, { w: 0, rim: 0 })); line(k, (p) => p.arc(0, 14, 3, Math.PI * 1.15, Math.PI * 1.85), 1.7); shape(k, ell(0, -12.4, 5.4, 4), C.gold, { w: 2, rim: 0 }); });
      shape(g, loop(6, 56, 8, 48, 22, 46, 38, 44, 42, 56), grad(g, 8, 46, 40, 56, C.blue, C.violet), { side: 1, rim: 0.14 });
    }
    if (A && T >= 4) {                                                                                                  // sits in it like a bathtub
      const br = (x, y) => { shape(g, poly(x - 9, y + 6, x - 6.4, y - 6, x + 6.4, y - 6, x + 9, y + 6), C.gold, { w: 2.3, rim: 0 }); shape(g, poly(x - 6.2, y - 3.6, x + 4.6, y - 3.6, x + 5, y - 1.2, x - 6.8, y - 1.2), '#fff6c4', { w: 0, rim: 0 }); };
      for (const [x, y] of [[-23, 35], [23, 35], [-14, 24.5]]) br(x, y);
      shape(g, loop(-44, 44, -36, 38, 0, 42, 36, 38, 44, 44, 40, 58, 0, 62, -40, 58), C.gold, { side: 1, rim: 0.18 });
      for (const [x, y, u, v] of [[-47, 47, -22, 40], [47, 48, 24, 39], [-30, 52, -4, 43], [32, 53, 6, 45], [-13, 41, 14, 50]]) tube(g, (p) => { p.moveTo(x, y); p.lineTo(u, v); }, '#ffdc6b', 3, { w: 3.6 });
    }
    // ---- head
    if (B) shape(g, loop(21, -7, 34, -17, 41, -12, 32, -4, 42, 3, 34, 8, 22, 0), C.mask, { w: 2.3, rim: 0.12, rimW: 2 });
    if (!A) shape(g, (p) => { p.moveTo(-9, -25); p.quadraticCurveTo(-4, -41, 13, -43); p.quadraticCurveTo(7, -37, 9, -34); p.quadraticCurveTo(15, -38, 23, -35); p.quadraticCurveTo(16, -31, 14, -23); p.closePath(); }, C.coat, { side: 1, rim: 0.16 });     // slicked back
    shape(g, loop(-26, 0, -22, -20, 0, -29, 22, -20, 26, 0, 20, 17, 0, 23, -20, 17), C.coat, { side: 1, rim: 0.2, clip: (q) => { q.fillStyle = grad(q, -24, -20, 16, -20, C.blue, C.violet); q.globalAlpha = 0.8; q.beginPath(); q.ellipse(-5, -22, 19, 8, -0.22, 0, TAU); q.fill(); q.globalAlpha = 1; }, hi: [-12, -20.5, 6, 2.8, -0.5, 0.7] });
    if (B) shape(g, loop(-26.4, -12, -12, -14.4, 0, -10.6, 12, -14.4, 26.4, -12, 26, 4, 12, 8.4, 0, 3, -12, 8.4, -26, 4), C.mask, { side: 1, rim: 0.14, w: 2.4 });
    const look = T === 2 ? { lx: 0, ly: -0.85 } : { lx: 0.62, ly: 0.12 }, lc = B ? dark(C.mask, 0.3) : C.lid;
    if (T === 2) flip(g, (k) => eye(k, -11, -3, 10, { lx: 0.75, ly: -0.8, p: 0.44 }));
    else {
      eye(g, -11, -3, 10, { ...look, p: 0.5, lid: A && T >= 4 ? 0.36 : 0.32, lidRot: 0.24, lidC: lc });
      if (B && T >= 4) { shape(g, ell(11, -3, 10), lite(C.mask, 0.12), { w: 2, rim: 0 }); line(g, (p) => p.arc(12, 1.6, 7.4, Math.PI * 1.1, Math.PI * 1.9), 3.4); }                                                  // wink
      else eye(g, 11, -3, 10, { ...look, p: 0.5, lid: 0.12, lidRot: -0.18, lidC: lc });
    }
    if (T === 2) coin(g, 0, -21, 7.4, 2.4);
    if (A) {
      shape(g, (p) => { p.moveTo(-18, -20); p.lineTo(-20, -52); p.lineTo(20, -52); p.lineTo(18, -20); p.closePath(); }, C.hat, { side: 1, rim: 0.2, hi: [-12, -38, 2.6, 8, 0.06, 0.4] });
      shape(g, (p) => { p.moveTo(-18.4, -29); p.quadraticCurveTo(0, -24, 18.4, -29); p.lineTo(18, -20); p.quadraticCurveTo(0, -15, -18, -20); p.closePath(); }, C.gold, { w: 2.2, rim: 0.1 });
      shape(g, loop(-31, -21, -18, -21.6, 0, -17.6, 18, -21.6, 31, -21, 20, -14, 0, -11.6, -20, -14), lite(C.hat, 0.12), { side: 1, sx: 1, sy: 3, rim: 0.18 });
      if (T >= 4) { line(g, (p) => { p.moveTo(20, 4); p.quadraticCurveTo(34, 16, 28, 34); }, 4.6); line(g, (p) => { p.moveTo(20, 4); p.quadraticCurveTo(34, 16, 28, 34); }, 2, C.gold); line(g, (p) => p.arc(11, -3, 11.6, 0, TAU), 6); line(g, (p) => p.arc(11, -3, 11.6, 0, TAU), 3.2, C.gold); }
    }
    if (B && T === 3) { line(g, (p) => { p.moveTo(17, -30); p.quadraticCurveTo(28, -32, 31, -26); }, 1.5); at(g, 34, -21, 0.35, 1, (k) => { shape(k, poly(-5.4, -4, 0, -8.6, 5.4, -4, 5.4, 9, -5.4, 9), '#ffffff', { w: 2, rim: 0 }); line(k, (p) => { p.moveTo(-2.6, 0); p.lineTo(2.6, 0); p.moveTo(-2.6, 4); p.lineTo(2.6, 4); }, 1.8, '#e8465a'); }); }   // the price tag is still on
    if (o.spec < 0 && T === 0) { line(g, (p) => p.arc(1, 23.4, 6, 0, TAU), 6); line(g, (p) => p.arc(1, 23.4, 6, 0, TAU), 3.2, C.gold); gem(g, 1, 33.4, 6, '#5fe0ff', 2.2); }      // engaged? no. ring found? also no
    smirk(g, C.beak);
    if (B && T >= 4) { tube(g, (p) => { p.moveTo(33, 28); p.quadraticCurveTo(44, 38, 36, 54); }, '#f0dcb0', 3, { w: 4 }); hook(g, 33, 24, -Math.PI / 2 + 0.25, 1.15); }
  },
};

// crow beak with a lopsided smirk and one gold tooth
function smirk(g, c) {
  shape(g, (p) => { p.moveTo(-10.6, 5); p.quadraticCurveTo(-5, -3.4, 0, -3.8); p.quadraticCurveTo(5, -3.4, 10.6, 4); p.quadraticCurveTo(8, 14, 0.6, 20.6); p.quadraticCurveTo(-7.4, 14, -10.6, 5); p.closePath(); }, c, { side: 1, sx: 3, sy: 3, rim: 0.18, hi: [-3, 1.6, 3.4, 1.7, -0.5, 0.75] });
  line(g, (p) => { p.moveTo(-8.6, 8.6); p.quadraticCurveTo(1, 13.4, 10.8, 5); p.quadraticCurveTo(13.6, 2.4, 14.6, 4); }, 2);
  shape(g, poly(3.2, 10.6, 7, 8.6, 7.2, 12.2, 4.4, 13.6), C.gold, { w: 1.3, rim: 0 });
}

const pal = (o) => (o.mega ? { body: '#5b46ad', trim: C.gold, iris: '#ff3f6e' } : o.spec !== 1 ? { body: C.coat, trim: C.gold, iris: C.gold } : { body: '#8650dc', trim: '#e3e9f7', iris: '#5dffae' });

function dinoBust(g, o) {
  const A = o.spec !== 1, M = o.mega, c = pal(o);
  if (M) { glow(g, 0, 0, 62, '#ffd23f', 0.95); rays(g, 12, 74, 0.1, 0.13); }
  shape(g, loop(-36, 54, -33, 26, -13, 12, 13, 12, 33, 26, 36, 54, 0, 60), M ? '#c4243f' : c.body, { side: 1, rim: 0.2 });
  if (M) {                                                                                                              // royal robe, probably borrowed
    shape(g, loop(-34, 26, -16, 14, 0, 22, 16, 14, 34, 26, 30, 38, 12, 36, 0, 42, -12, 36, -30, 38), C.white, { side: 1, rim: 0.12 }); for (const [x, y] of [[-25, 28], [-17, 33], [25, 28], [17, 33]]) shape(g, loop(x, y - 2.8, x + 1.8, y + 2.4, x - 1.8, y + 2.4), INK, { w: 0, rim: 0 });
    coin(g, 0, 41, 9.6, 2.4); gem(g, 0, 41.6, 6, '#ff3f6e', 2);
  } else shape(g, loop(-17, 58, -18, 40, 0, 30, 18, 40, 17, 58), C.white, { side: 1, rim: 0.12 });
  if (!M) shape(g, (p) => { p.moveTo(-17, -20); p.quadraticCurveTo(-17, -45, 11, -49); p.quadraticCurveTo(3, -42, 6, -38.6); p.quadraticCurveTo(15, -46, 28, -44.6); p.quadraticCurveTo(18, -37, 19.4, -33); p.quadraticCurveTo(26, -36, 36, -32); p.quadraticCurveTo(26, -28, 21, -16); p.closePath(); }, c.trim, { side: 1, rim: 0.18, hi: [-8, -34, 2.8, 7, 0.55, 0.75] });       // same quiff, now in solid gold
  flip(g, (k) => shape(k, loop(-19, -6, -33, -13, -31, -4, -39, -1, -33, 5, -36, 13, -20, 14), C.white, { rim: 0.12, rimW: 3 }));      // fluffy magpie cheeks
  shape(g, loop(-27, 0, -24, -18, -11, -28, 11, -28, 24, -18, 27, 0, 20, 17, 0, 23, -20, 17), c.body, { side: 1, rim: 0.2, clip: (q) => { q.fillStyle = grad(q, -24, -20, 16, -20, C.blue, A && !M ? C.violet : '#c98bff'); q.globalAlpha = 0.7; q.beginPath(); q.ellipse(-5, -22, 20, 7, -0.2, 0, TAU); q.fill(); q.globalAlpha = 1; }, hi: [-13, -20, 5.6, 2.6, -0.5, 0.7] });
  if (!A && !M) shape(g, loop(-27, -12, -12, -15, 0, -10.6, 12, -15, 27, -12, 26.4, 5, 12, 9, 0, 3, -12, 9, -26.4, 5), '#352f63', { side: 1, rim: 0.1, w: 2.4 });
  const lc = A || M ? C.lid : '#5a4fa8';
  const ex = M ? 12 : 14.6;
  eye(g, -ex, -3, 10.6, { lx: 0.5, ly: 0.1, p: 0.42, iris: c.iris, lid: 0.3, lidRot: 0.22, lidC: lc });
  eye(g, ex, -3, 10.6, { lx: 0.5, ly: 0.1, p: 0.42, iris: c.iris, lid: M ? 0.24 : 0.1, lidRot: -0.2, lidC: lc });
  if (!M) { shape(g, loop(0, 2, -7.4, -4, -8.4, -14, 0, -21.4, 8.4, -14, 7.4, -4), c.trim, { side: 1, sx: 3, sy: 3, rim: 0.18, hi: [-3, -14, 2.4, 3.4, 0.4, 0.75] }); line(g, (p) => { p.moveTo(-5, -9); p.quadraticCurveTo(0, -6, 5, -9); }, 2.2, dark(c.trim, 0.42)); }                          // the bony bump every oviraptor is proud of
  shape(g, (p) => { p.moveTo(-15, 6); p.quadraticCurveTo(-8, -5, 0, -5.6); p.quadraticCurveTo(8, -5, 15, 5); p.quadraticCurveTo(17, 14, 9, 19); p.quadraticCurveTo(3.4, 21, 0.6, 27.5); p.quadraticCurveTo(-3, 21, -9, 19); p.quadraticCurveTo(-17, 14, -15, 6); p.closePath(); }, c.trim, { side: 1, sx: 3.4, sy: 3.4, rim: 0.18, hi: [-5, 0.6, 4, 2, -0.4, 0.8] });   // deep parrot-like beak
  flip(g, (k) => shape(k, ell(-3.6, 4.4, 1.2, 1.8, 0.4), INK, { w: 0, rim: 0 }));
  line(g, (p) => { p.moveTo(-12.6, 11.4); p.quadraticCurveTo(1, 16.6, 14, 8); p.quadraticCurveTo(17.6, 5, 19, 7.4); }, 2.2);
  shape(g, poly(4.6, 13.4, 9, 11.4, 9.2, 15.4, 6, 17), '#38d6ff', { w: 1.4, rim: 0 });                                     // upgraded to a diamond tooth
  const grab = (k) => { shape(k, loop(-37, 58, -39, 38, -31, 29, -20, 34, -14, 43, -17, 53, -26, 58), c.body, { side: 1, rim: 0.18 }); for (let i = 0; i < 3; i++) shape(k, loop(-18.6 + i * 0.6, 35 + i * 6, -10, 33.6 + i * 6.2, -4.6, 38 + i * 6, -10, 38.4 + i * 6, -17.6, 40 + i * 6), c.trim, { w: 2, rim: 0.1, rimW: 1.4 }); };
  if (M) {
    shape(g, (p) => { p.moveTo(-23, -19); p.lineTo(-28, -43); p.lineTo(-14, -33); p.lineTo(0, -49); p.lineTo(14, -33); p.lineTo(28, -43); p.lineTo(23, -19); p.quadraticCurveTo(0, -12, -23, -19); p.closePath(); }, C.gold, { side: 1, rim: 0.16, hi: [-15, -27, 2.4, 5, 0, 0.7] });
    gem(g, 0, -24, 5.6, '#ff3f6e'); gem(g, -14, -25, 4.2, '#38d6ff'); gem(g, 14, -25, 4.2, '#4be08a'); for (const [x, y] of [[-28, -43], [0, -47], [28, -43]]) shape(g, ell(x, y, 3), '#fffde8', { w: 2, rim: 0 });
    for (const [x, y] of [[-34, 50], [-19, 48], [19, 48], [34, 50], [-27, 43], [27, 43]]) coin(g, x, y, 7.4, 2.2);
    glint(g, -37, -30, 8); glint(g, 39, -22, 6.5); glint(g, 37, 8, 5);
  } else if (A) { goldEgg(g, 0, 43, 1.85, -Math.PI / 2); flip(g, grab); }                                                  // MINE
  else {                                                                                                                // that egg is Mama's. shhh
    skyEgg(g, -9, 46, 1.85, -Math.PI / 2 - 0.2); at(g, -2, 1, 0, 1, grab);
    shape(g, loop(40, 60, 39, 42, 31, 31, 19, 30, 9, 33, 6, 42, 14, 49, 25, 50, 26, 60), c.body, { side: 1, rim: 0.18 });
    shape(g, loop(1, 38, -2.6, 24, -2.6, 10, 2, 6.6, 6.6, 10, 7, 23, 12, 34), c.body, { side: 1, sx: 2, sy: 2, rim: 0.18 }); shape(g, loop(-3, 11, -2, 2, 2, -4.4, 6, 2, 7, 11, 2, 13.6), c.trim, { w: 2.2, rim: 0.12, rimW: 1.6 });
    line(g, (p) => { p.moveTo(-0.4, 22); p.quadraticCurveTo(2.4, 23.4, 5, 21.6); p.moveTo(10, 44); p.quadraticCurveTo(15, 43, 16, 38); p.moveTo(16, 47); p.quadraticCurveTo(21, 46, 22, 41); }, 2);
  }
}
