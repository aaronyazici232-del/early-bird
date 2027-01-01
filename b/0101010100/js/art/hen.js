// REFERENCE BIRD. Every other bird follows this structure and level of finish.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, eyes, fan, wing, beak, helmet, glow, dark, lite, mix, star, rrect, heart, INK, TAU } from './kit.js';

const C = { body: '#d98a3d', wing: '#b8662a', tip: '#8a4420', tail: '#7b3a1e', head: '#eba052', comb: '#e8323c', beak: '#ffc83d', egg: '#fff3dc' };

const egg = (g, x, y, s, rot = 0, c = C.egg) => at(g, x, y, rot, s, (k) => shape(k, loop(6, 0, 3, 4.6, -3, 4.4, -5.4, 0, -3, -4.4, 3, -4.6), c, { w: 2, rim: 0.12, rimW: 2, hi: [1.5, -1.6, 1.8, 1.1, 0.4, 0.7] }));
const bombEgg = (g, x, y, s, rot = 0) => { egg(g, x, y, s, rot, '#4a4458'); at(g, x, y, rot, s, (k) => { line(k, (p) => { p.moveTo(6, 0); p.quadraticCurveTo(9, -3, 11, -1); }, 1.6, '#c9a26b'); shape(k, star(11.5, -1, 5, 3, 1.4), '#ffd23f', { w: 1, rim: 0 }); }); };

function comb(g, x, s, c = C.comb) {          // three bumps along the top of the head
  shape(g, loop(x + 9 * s, 0, x + 5 * s, 3.4 * s, x + 2 * s, 2.6 * s, x - 1 * s, 4.2 * s, x - 5 * s, 3 * s, x - 9 * s, 3.4 * s, x - 11 * s, 0, x - 9 * s, -3.4 * s, x - 5 * s, -3 * s, x - 1 * s, -4.2 * s, x + 2 * s, -2.6 * s, x + 5 * s, -3.4 * s), c, { rim: 0.16, rimW: 2, w: 2.2, hi: [x + 1 * s, -1 * s, 4 * s, 1.1 * s, 0, 0.5] });
}

export const hen = {
  parts: {
    under(g, o) {
      mirror(g, (k) => tube(k, (p) => { p.moveTo(4, 9); p.lineTo(13, 17); }, C.beak, 3, { w: 3.4 }));       // feet
      fan(g, -13, 5, 19 + o.tier, 11, 1.9, C.tail, dark(C.tail, 0.25));
    },
    body(g, o) {
      const f = o.t * 0.12 + o.atk * 0.35;                                                                // wings lift when she throws
      shape(g, loop(19, 0, 13, 13, -2, 17, -15, 12, -20, 0, -15, -12, -2, -17, 13, -13), C.body, { hi: [-3, 0, 10, 4, 0, 0.26], rimW: 5 });
      mirror(g, (k) => wing(k, 9, 14.5, 27, 17, 0.1 + f, C.wing, C.tip));                                     // folded wings lie ON the back
      if (o.tier >= 1 && o.spec < 0) egg(g, -7, 0, 1.0);                                                       // T1: an egg on her back
      if (o.tier >= 2 && o.spec < 0) { egg(g, -13, 5.5, 0.85, 0.5); egg(g, -13, -5.5, 0.85, -0.5); }              // T2: a clutch
      if (o.spec === 0) {                                                                                         // A: bomber
        line(g, (p) => { p.moveTo(8, -15); p.quadraticCurveTo(-4, 0, -14, 12); }, 6.5); line(g, (p) => { p.moveTo(8, -15); p.quadraticCurveTo(-4, 0, -14, 12); }, 3.4, '#6b5236');
        for (const [x, y] of [[4, -10], [-2, -3], [-8, 4]]) bombEgg(g, x, y, 0.72, 2.3);
        if (o.tier >= 4) at(g, -5 - o.atk * 4, 0, 0, 1, (k) => { shape(k, rrect(-13, -7, 32, 14, 5), '#59637a', { hi: [2, -3, 12, 2, 0, 0.4] }); shape(k, ell(19, 0, 5, 8), '#39404f', { rim: 0 }); shape(k, ell(19.5, 0, 3, 5.2), '#15121a', { w: 0, rim: 0 }); shape(k, rrect(-9, -8.6, 6, 17.2, 2), '#e8a33d', { w: 2, rim: 0.1 }); });
      }
      if (o.spec === 1) {                                                                                         // B: egg gatling
        for (let i = 0; i < 6; i++) egg(g, -15 + i * 1.6, -10 + i * 4, 0.6, 1.2);
        if (o.tier >= 4) mirror(g, (k) => { shape(k, rrect(-6 - o.atk * 3, 11, 27, 8, 3), '#c0453f', { hi: [6, 13.2, 9, 1.5, 0, 0.45] }); for (const y of [13, 17]) shape(k, rrect(18 - o.atk * 3, y - 1.8, 9, 3.6, 1.6), '#444b5c', { w: 1.8, rim: 0 }); });
      }
    },
    head(g, o) {
      at(g, o.atk * 5, 0, 0, 1, (k) => {
        mirror(k, (m) => shape(m, ell(28.5, 6.6, 4.6, 3, 0.7), C.comb, { w: 2, rim: 0.12, rimW: 1.5 }));                        // wattles
        beak(k, 27.5, 13, 6.4, C.beak, o.atk);
        shape(k, ell(18, 0, 12.5, 11.8), C.head, { hi: [15, -4, 5, 3, 0.3, 0.35], rimW: 4 });
        if (o.spec === 0) { helmet(k, 14, 11, '#6d8f4e', { strap: 1 }); comb(k, 11, 0.62); eyes(k, 23.5, 6.2, 5.2, { lx: 0.5 }); mirror(k, (m) => line(m, (p) => p.arc(23.5, 6.2, 6.6, 0, TAU), 2.2, '#c9a043')); }
        else if (o.spec === 1) { comb(k, 13, 0.9); shape(k, loop(28, -11, 30, 0, 28, 11, 20, 12, 22, 0, 20, -12), '#231a2e', { w: 2.2, rim: 0, hi: [26, -6, 1.6, 3, 0.2, 0.6] }); mirror(k, (m) => line(m, (p) => { p.moveTo(24, 3); p.lineTo(27, 8); }, 1.6, '#ff8fb0')); }
        else { comb(k, 13, 0.9); eyes(k, 22, 6.6, 5.6, { lx: 0.4 }); }
      });
    },
    over() {},
  },

  dino(g, o) {                                                                                                     // tier 5: T. rex
    const A = o.spec !== 1, M = o.mega;
    const c = M ? { body: '#ffb327', back: '#d9480f', belly: '#ffe08a', stripe: '#8f1d1d' } : A ? { body: '#d9803a', back: '#9c4a1f', belly: '#f7c483', stripe: '#6e2f17' } : { body: '#c93c40', back: '#7f1d2d', belly: '#f49a86', stripe: '#4d1020' };
    const s = M ? 1.38 : 1, sw = (o.t - 0.5) * 7;
    at(g, 0, 0, 0, s, (k) => {
      if (M) glow(k, 0, 0, 62, '#ff7a1a', 0.5);
      shape(k, (p) => { p.moveTo(-8, -15); p.quadraticCurveTo(-38, -13 + sw * 0.3, -58, sw); p.quadraticCurveTo(-36, 12 + sw * 0.3, -8, 15); p.closePath(); }, c.body, { rimW: 6, clip: (q) => { for (let i = 0; i < 5; i++) { q.fillStyle = c.stripe; q.beginPath(); q.moveTo(-14 - i * 9, -20); q.lineTo(-10 - i * 9, 0); q.lineTo(-19 - i * 9, -20); q.fill(); q.beginPath(); q.moveTo(-14 - i * 9, 20); q.lineTo(-10 - i * 9, 0); q.lineTo(-19 - i * 9, 20); q.fill(); } } });      // tail
      mirror(k, (m) => { shape(m, loop(4, 14, 10, 24, 0, 31, -12, 26, -13, 14), c.body, { rimW: 5 }); for (let i = 0; i < 3; i++) shape(m, ell(12 - i * 1, 24 + i * 3.6, 4, 2.2, 0.3), '#fff3dc', { w: 1.8, rim: 0 }); });                                              // legs + claws
      if (!A || M) mirror(k, (m) => { shape(m, rrect(-14 - o.atk * 4, 15, 34, 10, 4), '#59637a', { hi: [2, 17.6, 12, 1.8, 0, 0.4] }); shape(m, rrect(18 - o.atk * 4, 16, 10, 8, 3), '#353b49', { rim: 0 }); shape(m, ell(28 - o.atk * 4, 20, 2.4, 3.2), '#ffb327', { w: 1.6, rim: 0 }); });
      shape(k, loop(20, 0, 14, 15, -4, 20, -18, 13, -22, 0, -18, -13, -4, -20, 14, -15), c.body, { rimW: 6, hi: [2, 0, 10, 4, 0, 0.12], clip: (q) => { q.fillStyle = c.back; q.beginPath(); q.ellipse(-6, 0, 20, 8, 0, 0, TAU); q.fill(); } });
      for (let i = 0; i < 4; i++) shape(k, poly(-20 + i * 9, -3.6, -26 + i * 9, 0, -20 + i * 9, 3.6, -14 + i * 9, 0), M ? '#fff1b8' : C.comb, { w: 2, rim: 0.1 });          // back plates
      if (A) { bombEgg(k, -11, 11, 1.25, 2.6); bombEgg(k, -11, -11, 1.25, -2.6); }
      mirror(k, (m) => tube(m, (p) => { p.moveTo(15, 13); p.lineTo(24, 17 - o.atk * 3); }, c.body, 4.4, { w: 4 }));                                         // tiny arms
      at(k, 22 + o.atk * 6, 0, 0, 1, (h) => {
        const op = 0.25 + o.atk * 0.75;
        mirror(h, (m) => { shape(m, (p) => { p.moveTo(2, 0); p.lineTo(4, 13); p.quadraticCurveTo(24, 14 + op * 4, 33, 6 + op * 4); p.lineTo(28, 0); p.closePath(); }, '#a32036', { rim: 0 }); for (let i = 0; i < 4; i++) shape(m, poly(13 + i * 5, 9 + op * 3 - i * 0.7, 15.5 + i * 5, 15 + op * 3 - i * 1.4, 18 + i * 5, 8.4 + op * 3 - i * 0.7), '#fff9ea', { w: 1.5, rim: 0 }); });
        shape(h, loop(33, 0, 30, 7, 18, 10.5, 6, 14.5, -8, 12, -12, 0, -8, -12, 6, -14.5, 18, -10.5, 30, -7), c.body, { rimW: 5, hi: [20, 0, 8, 3, 0, 0.22] });
        mirror(h, (m) => { shape(m, ell(27.5, 3.2, 1.5, 1.2), INK, { w: 0, rim: 0 }); eye(m, 9, 8.6, 6, { lx: 0.55, ly: -0.2, iris: M ? '#ff5a1f' : '#ffd23f', p: 0.42 }); shape(m, (p) => { p.moveTo(2, 4.4); p.quadraticCurveTo(10, 1.6, 17, 5.4); p.quadraticCurveTo(10, 6.4, 2, 9.6); p.closePath(); }, c.back, { w: 2, rim: 0 }); });
        comb(h, -1, M ? 1.45 : 1.2, M ? '#ffe15a' : C.comb);
      });
      if (M) for (let i = 0; i < 5; i++) line(k, (p) => { p.moveTo(-16 + i * 7, -14 + (i % 2) * 3); p.lineTo(-13 + i * 7, -8); p.lineTo(-17 + i * 7, -4); }, 2, '#ffef9e');
    });
  },

  // portrait: 100 x 100 box centred on 0,0, front view from the chest up. Used in the shop,
  // the upgrade panel and menus, so it must read at 40 px.
  portrait(g, o) {
    const D = o.tier >= 5;
    if (D) {
      const A = o.spec !== 1, M = o.mega, c = M ? ['#ffb327', '#d9480f', '#ffe9a8'] : A ? ['#d9803a', '#9c4a1f', '#f7c483'] : ['#c93c40', '#7f1d2d', '#f7b09f'];
      if (M) glow(g, 0, 0, 56, '#ff7a1a', 0.6);
      shape(g, loop(-34, 50, -30, 22, 0, 12, 30, 22, 34, 50, 0, 56), c[0], { side: 1, rim: 0.22 });
      shape(g, loop(-15, 52, -13, 28, 0, 22, 13, 28, 15, 52), c[2], { rim: 0.08 });
      flip(g, (k) => shape(k, loop(-29, 30, -37, 36, -33, 44, -25, 40), c[0], { rim: 0.12 }));
      shape(g, loop(-27, 22, -22, 32, 0, 36, 22, 32, 27, 22, 0, 14), '#8f1d35', { rim: 0 });                                          // open jaw
      shape(g, loop(-11, 30, 0, 25, 11, 30, 0, 34), '#f2637e', { w: 0, rim: 0 });
      for (let i = 0; i < 5; i++) shape(g, poly(-18 + i * 7.4, 32.5 - Math.abs(i - 2) * 1.4, -14.5 + i * 7.4, 25.5 - Math.abs(i - 2), -11 + i * 7.4, 32.5 - Math.abs(i - 2) * 1.4), '#fff9ea', { w: 1.8, rim: 0 });
      shape(g, loop(-30, 14, -31, -8, -22, -26, 0, -31, 22, -26, 31, -8, 30, 14, 18, 21, 0, 23, -18, 21), c[0], { side: 1, rim: 0.2, hi: [-10, -18, 10, 5, -0.4, 0.4] });
      for (let i = 0; i < 6; i++) shape(g, poly(-22.5 + i * 8, 18 + (i === 0 || i === 5 ? -1 : 2), -18.5 + i * 8, 28, -14.5 + i * 8, 18 + (i === 0 || i === 5 ? -1 : 2)), '#fff9ea', { w: 1.8, rim: 0 });
      flip(g, (k) => { shape(k, ell(-7, 9, 2.4, 1.8, 0.4), INK, { w: 0, rim: 0 }); eye(k, -15, -5, 9.5, { lx: 0.4, ly: 0.15, iris: M ? '#ff5a1f' : '#ffd23f', p: 0.42 }); shape(k, (p) => { p.moveTo(-28, -15); p.quadraticCurveTo(-14, -16, -3, -5); p.quadraticCurveTo(-12, -8, -26, -8); p.closePath(); }, c[1], { w: 2.2, rim: 0 }); });
      shape(g, loop(-15, -25, -19, -39, -10, -36, -7, -48, 0, -40, 7, -48, 10, -36, 19, -39, 15, -25, 0, -21), M ? '#ffe15a' : C.comb, { side: 1, rim: 0.16, hi: [-5, -36, 3, 6, 0.2, 0.4] });
      return;
    }
    shape(g, loop(-33, 52, -31, 24, -14, 12, 14, 12, 31, 24, 33, 52, 0, 58), C.body, { side: 1, rim: 0.2 });
    flip(g, (k) => { shape(k, loop(-24, 22, -38, 30, -38, 50, -26, 54, -20, 38), C.wing, { side: 1, rim: 0.18 }); line(k, (p) => { p.moveTo(-34, 38); p.quadraticCurveTo(-30, 42, -26, 39); p.moveTo(-34, 46); p.quadraticCurveTo(-30, 49, -26, 46); }, 1.8, C.tip); });
    if (o.spec === 0) { line(g, (p) => { p.moveTo(-26, 20); p.quadraticCurveTo(0, 36, 24, 52); }, 9); line(g, (p) => { p.moveTo(-26, 20); p.quadraticCurveTo(0, 36, 24, 52); }, 5, '#6b5236'); for (const [x, y] of [[-13, 28], [1, 35], [14, 44]]) bombEgg(g, x, y, 1.05, -1.4); }
    if (o.tier === 1 || o.tier === 2) { egg(g, 2, 41, 1.9, -1.57); if (o.tier === 2) { egg(g, -15, 44, 1.5, -1.9); egg(g, 18, 44, 1.5, -1.2); } }
    if (o.spec === 1) for (let i = 0; i < 6; i++) egg(g, -20 + i * 8, 30 + Math.sin(i / 5 * Math.PI) * 9, 1.0, 1.5);
    if (o.tier >= 4 && o.spec === 0) at(g, 27, 8, -1.25, 1, (k) => { shape(k, rrect(-14, -8, 32, 16, 5), '#59637a', { hi: [2, -3, 12, 2, 0, 0.4] }); shape(k, ell(18, 0, 5, 9), '#39404f', { rim: 0 }); });
    if (o.tier >= 4 && o.spec === 1) flip(g, (k) => { shape(k, rrect(-42, 6, 13, 28, 4), '#c0453f', { side: 1, rim: 0.18 }); shape(k, rrect(-40, -4, 4, 11, 2), '#444b5c', { w: 2, rim: 0 }); shape(k, rrect(-35, -4, 4, 11, 2), '#444b5c', { w: 2, rim: 0 }); });
    shape(g, loop(-26, 0, -22, -20, 0, -29, 22, -20, 26, 0, 20, 17, 0, 23, -20, 17), C.head, { side: 1, rim: 0.18, hi: [-11, -17, 8, 4.6, -0.5, 0.45] });
    if (o.spec === 0) shape(g, (p) => { p.moveTo(-28, -9); p.quadraticCurveTo(-27, -36, 0, -37); p.quadraticCurveTo(27, -36, 28, -9); p.quadraticCurveTo(0, -17, -28, -9); p.closePath(); }, '#6d8f4e', { side: 1, rim: 0.2, hi: [-10, -28, 8, 3.6, -0.4, 0.4] });
    shape(g, at0(o.spec === 0 ? [0, -34, 0.6] : [0, -25, 1]), C.comb, { side: 1, rim: 0.16 });
    flip(g, (k) => shape(k, ell(-5.5, 19, 4.6, 6.6, 0.15), C.comb, { rim: 0.14, rimW: 2 }));
    if (o.spec === 1) { shape(g, loop(-25, -12, 0, -9, 25, -12, 23, 3, 10, 5, 0, -3, -10, 5, -23, 3), '#231a2e', { rim: 0, hi: [-13, -7, 5, 2, 0.1, 0.55] }); }
    else flip(g, (k) => eye(k, -11, -3, 9.4, { lx: 0.25, ly: 0.05 }));
    shape(g, (p) => { p.moveTo(-9, 5); p.quadraticCurveTo(0, -1, 9, 5); p.quadraticCurveTo(5, 12, 0, 17); p.quadraticCurveTo(-5, 12, -9, 5); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-2.6, 5.4, 2.6, 1.4, -0.2, 0.7] });
    line(g, (p) => { p.moveTo(-7.4, 7); p.quadraticCurveTo(0, 9.6, 7.4, 7); }, 1.7);
  },
};
const at0 = ([x, y, s]) => loop(x - 13 * s, y + 3 * s, x - 15 * s, y - 9 * s, x - 7 * s, y - 7 * s, x - 5 * s, y - 17 * s, x + 1 * s, y - 9 * s, x + 7 * s, y - 16 * s, x + 9 * s, y - 6 * s, x + 16 * s, y - 7 * s, x + 13 * s, y + 3 * s);
