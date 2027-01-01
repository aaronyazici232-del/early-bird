// THE NEST and Mama Robin, the early bird herself. She was up before all of you, she still has
// her curlers in, and nobody touches the eggs.
import { shape, ell, loop, poly, rrect, star, heart, tube, line, mirror, flip, at, eye, fan, wing, beak, rnd, dark, lite, INK, TAU } from './kit.js';

const C = { back: '#a8784f', wing: '#8d5f3d', tip: '#6b4429', red: '#f4602f', beak: '#ffc93a', curl: '#ff8cc3', curlD: '#d9559b', egg: '#62cdf4', dot: '#2a76a0', straw: '#f0c25f', hole: '#4b2b1c', base: '#7c4c2a', paint: '#35c8ff', stone: '#d5cfc4', leaf: '#4f9a3f', flag: '#ff4d5e', plaster: '#f7cfa0' };
const TWIG = ['#c98a4b', '#a96c3b', '#dda863', '#90572f', '#bd7c42'];

// ---------------------------------------------------------------- bits
function egg(g, x, y, s, rot, crack = 0) {
  at(g, x, y, rot, s, (k) => {
    shape(k, loop(9, 0, 4.6, 6.4, -4, 6.4, -7.8, 0, -4, -6.4, 4.6, -6.4), C.egg, { w: 2.2, rim: 0.13, rimW: 2.2, hi: [1, -2.6, 3, 1.5, 0.2, 0.75] });
    for (const [a, b] of [[-3.4, 2.8], [2.6, 3], [-3.6, -2.2], [5, -1.2], [0, 0.4]]) shape(k, ell(a, b, 1.1, 0.85), C.dot, { w: 0, rim: 0 });
    if (crack) line(k, (p) => { p.moveTo(8, -1); p.lineTo(4.4, 1.6); p.lineTo(4, -2); p.lineTo(0, 0.6); p.lineTo(-0.6, -2.6); if (crack > 1) p.lineTo(-4.4, 0.4); }, 1.7);
  });
}
const plaster = (g, x, y, rot, s = 1) => at(g, x, y, rot, s, (k) => { shape(k, rrect(-9.5, -4.2, 19, 8.4, 4), C.plaster, { w: 2.2, rim: 0.1, rimW: 1.6 }); shape(k, rrect(-3.6, -4.2, 7.2, 8.4, 0.5), '#ffe9cf', { w: 1.2, rim: 0 }); for (const a of [-7, 7]) shape(k, ell(a, 0, 0.8), dark(C.plaster, 0.4), { w: 0, rim: 0 }); });
const puff = (g, x, y, s, c = '#b9b4bf') => at(g, x, y, 0, s, (k) => { shape(k, loop(-8, 2, -9, -4, -3, -8, 3, -7, 9, -4, 8, 3, 2, 6, -4, 6), c, { w: 2.4, rim: 0.12, rimW: 2, hi: [-2, -3, 3.4, 2, -0.3, 0.55] }); });
const curler = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => { shape(k, rrect(-3, -6.4, 6, 12.8, 2.8), C.curl, { w: 2.1, rim: 0 }); line(k, (p) => { for (const y0 of [-2.6, 1, 4.2]) { p.moveTo(-1.4, y0); p.lineTo(1.4, y0 - 1); } }, 1.3, C.curlD); });

// Mama from above, facing +x
function mama(g, { t = 0, atk = 0, lvl = 0, d = 0 }) {
  const br = t ? 0.6 : 0;
  fan(g, -10, 3, 17, 9, 0.8, C.tip, C.wing);
  shape(g, loop(15, 0, 10, 12.8 + br, -1, 15.4 + br, -11, 11, -15, 0, -11, -11, -1, -15.4 - br, 10, -12.8 - br), C.red, { rimW: 3 });                  // the famous red breast, puffed up
  shape(g, loop(8, 0, 4, 9.6, -6, 12, -14, 8, -17, 0, -14, -8, -6, -12, 4, -9.6), C.back, { rimW: 3.4, hi: [-6, 0, 6, 3, 0, 0.28] });
  mirror(g, (k) => wing(k, 3, 11.6 + br, 21, 13.6, 0.08 - atk * 1.0 + t * 0.12, C.wing, C.tip));
  at(g, atk * 8, 0, 0, 1, (k) => {
    beak(k, 22.6, 12, 6.2, C.beak, atk);
    shape(k, ell(14, 0, 12, 11.4), C.red, { rimW: 3 });
    shape(k, loop(17, 0, 13.4, 4.4, 9.6, 10.4, 3.4, 8, 1.4, 0, 3.4, -8, 9.6, -10.4, 13.4, -4.4), C.back, { w: 2.1, rimW: 2, rim: 0.14 });                 // brown cap
    if (lvl >= 2) mirror(k, (m) => line(m, (p) => { p.moveTo(13.6, 11.4); p.lineTo(17.4, 8.8); p.moveTo(17.8, 12); p.lineTo(20.8, 9.6); }, 2.6, C.paint));
    mirror(k, (m) => eye(m, 18.8, 6, 5.3, { lx: 0.5, ly: d >= 3 ? 0.3 : -0.2, p: d >= 3 ? 0.36 : 0.54, lid: lvl >= 2 && !atk ? 0.26 : 0, lidRot: -Math.PI / 2 + 0.75, lidC: dark(C.red, 0.3) }));
    curler(k, 10.6, 0, 0, 0.92); curler(k, 4.4, 0, 0, 1);
  });
}

// ---------------------------------------------------------------- the nest itself
export function nest(g, { hp = 1, lvl = 0, t = 0, atk = 0, look = -Math.PI / 2 } = {}) {
  const d = hp > 0.75 ? 0 : hp > 0.5 ? 1 : hp > 0.25 ? 2 : 3, R = lvl >= 1 ? 39 : 35, r = rnd(7);
  g.save(); g.globalAlpha = 0.24; g.fillStyle = '#1d0f2b'; g.beginPath(); g.ellipse(2, 5, R + 6, R + 5, 0, 0, TAU); g.fill(); g.restore();
  if (d >= 1) for (const [a, l] of [[0.4, 13], [2.35, 14], [3.6, 12], [5.5, 14], [4.4, 10]]) tube(g, (p) => { p.moveTo(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6)); p.lineTo(Math.cos(a + 0.16) * (R + l), Math.sin(a + 0.16) * (R + l)); }, TWIG[(l | 0) % 5], 3, { w: 3.6 });      // loose ends
  if (lvl >= 3) {                                                                                                       // thorn ring
    for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16 + 0.1; at(g, Math.cos(a) * (R + 2), Math.sin(a) * (R + 2), a + (i % 2 ? 0.35 : -0.35), 1, (k) => shape(k, poly(-1, -3.4, 10, 0, -1, 3.4), '#e9f0c4', { w: 2.1, rim: 0 })); }
    tube(g, (p) => { for (let i = 0; i <= 48; i++) { const a = (i * TAU) / 48, q = R + 1.6 + Math.sin(i * 1.5) * 1.8; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } }, C.leaf, 4.2, { w: 4 });
  }
  shape(g, ell(0, 0, R, R - 0.6), C.base, { rim: 0.2, rimW: 4 });
  const n = lvl >= 1 ? 26 : 19;
  for (let i = 0; i < n; i++) {                                                                                         // woven twigs
    const a = (i * TAU * 0.382) + r() * 0.25, m = R - 3 - (i % 3) * 4 - r() * 1.5, h = 0.3 + r() * 0.14, q = (r() - 0.5) * 7;
    tube(g, (p) => { p.moveTo(Math.cos(a - h) * (m + q), Math.sin(a - h) * (m + q)); p.quadraticCurveTo(Math.cos(a) * (m + 2.6), Math.sin(a) * (m + 2.6), Math.cos(a + h) * (m - q), Math.sin(a + h) * (m - q)); }, TWIG[i % 5], 3.6 + (i % 2) * 0.8, { w: 3.2 });
  }
  shape(g, ell(0, 0, 24.6, 24), C.hole, { rim: 0 });
  line(g, (p) => { for (let i = 0; i < 26; i++) { const a = (i * TAU) / 26; p.moveTo(Math.cos(a) * 23.6, Math.sin(a) * 23.6); p.lineTo(Math.cos(a + 0.3) * 18, Math.sin(a + 0.3) * 18); } }, 2.4, C.straw);
  for (let i = 0; i < 5; i++) { const a = 0.5 + (i * TAU) / 5; egg(g, Math.cos(a) * 17.6, Math.sin(a) * 17.6, 1, a + 0.4, d >= 2 && i % 2 ? 2 : d >= 1 && i === 1 ? 1 : 0); }
  if (lvl >= 4) {                                                                                                       // a proper little fortress
    for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10 + 0.31; at(g, Math.cos(a) * (R - 3), Math.sin(a) * (R - 3), a, 1, (k) => { shape(k, rrect(-5.4, -5.6, 10.8, 11.2, 2), C.stone, { w: 2.3, rim: 0.14, rimW: 2 }); shape(k, rrect(-3, -3.2, 6, 6.4, 1), lite(C.stone, 0.6), { w: 0, rim: 0 }); }); }
    for (const s of [-1, 1]) { const x = s * 29, y = -25, f = t ? 2 : 0; tube(g, (p) => { p.moveTo(x, y); p.lineTo(x, y - 24); }, '#f3e3c0', 2.4, { w: 3.4 }); shape(g, (p) => { p.moveTo(x, y - 24); p.quadraticCurveTo(x + s * 6, y - 27 - f, x + s * 15, y - 21 + f); p.quadraticCurveTo(x + s * 7, y - 16 + f, x, y - 13); p.closePath(); }, C.flag, { w: 2.2, rim: 0.12, rimW: 1.6 }); }
  }
  if (d >= 2) {                                                                                                         // cracks and first aid
    line(g, (p) => { p.moveTo(-38, 8); p.lineTo(-31, 12); p.lineTo(-33, 17); p.lineTo(-25, 18); p.moveTo(15, -37); p.lineTo(16, -30); p.lineTo(11, -29); p.lineTo(13, -23); }, 3.4);
    plaster(g, 25, 23, -0.75); if (d >= 3) { plaster(g, -27, -21, -0.6); plaster(g, -27, -21, 0.95); }
  }
  g.save(); g.rotate(look); mama(g, { t, atk, lvl, d }); g.restore();
  if (d >= 3) { const f = t ? -5 : 0; puff(g, -31, -30 + f, 0.95); puff(g, -22, -42 + f, 0.6); puff(g, 33, -12 + f, 0.85); puff(g, 40, -24 + f, 0.5); }
}

// ---------------------------------------------------------------- portraits
export function robinPortrait(g, { mood = 'happy' } = {}) {
  const angry = mood === 'angry', cheer = mood === 'cheer', worried = mood === 'worried';
  if (cheer) for (const [x, y, c, a] of [[-42, -38, '#ffd23f', 0.4], [40, -42, '#5fe0ff', 1.1], [-30, -46, '#ff6fb0', 0.9], [28, -30, '#8be04e', 0.2], [44, -14, '#ffd23f', 0.7], [-45, -12, '#8be04e', 1.3]]) at(g, x, y, a, 1, (k) => shape(k, rrect(-3, -4.4, 6, 8.8, 1), c, { w: 1.9, rim: 0 }));
  if (cheer) flip(g, (k) => shape(k, loop(-22, 34, -34, 18, -47, -6, -40, -10, -30, -4, -18, 14, -14, 28), C.wing, { side: 1, rim: 0.18 }));
  shape(g, loop(-34, 54, -32, 26, -14, 12, 14, 12, 32, 26, 34, 54, 0, 60), C.back, { side: 1, rim: 0.2 });
  shape(g, loop(-24, 58, -25, 34, -12, 16, 12, 16, 25, 34, 24, 58), C.red, { side: 1, rim: 0.16 });
  if (!cheer) flip(g, (k) => shape(k, loop(-25, 22, -39, 30, -39, 50, -27, 55, -21, 38), C.wing, { side: 1, rim: 0.18 }));
  shape(g, loop(-28, 0, -24, -20, 0, -30, 24, -20, 28, 0, 22, 17, 0, 23, -22, 17), C.back, { side: 1, rim: 0.18, hi: [-12, -21, 7, 3.4, -0.5, 0.45] });
  shape(g, loop(-25, 4, -22, -10, -11, -15.4, 0, -11, 11, -15.4, 22, -10, 25, 4, 19, 17, 0, 23, -19, 17), C.red, { side: 1, rim: 0.14 });
  const cur = (x, y, rot, s) => at(g, x, y, rot, s, (k) => { shape(k, rrect(-12, -6, 24, 12, 5.4), C.curl, { side: 1, sx: 2, sy: 3, rim: 0.14, hi: [-3, -2.6, 6, 1.4, 0, 0.6] }); shape(k, ell(-11, 0, 2.6, 4.4), C.curlD, { w: 1.9, rim: 0 }); });
  cur(-19, -29, -0.62, 0.92); cur(19, -29, 0.62, 0.92); cur(0, -36, 0, 1);
  if (angry) flip(g, (k) => line(k, (p) => { p.moveTo(-23, 8); p.lineTo(-13, 11); p.moveTo(-21, 14); p.lineTo(-12.4, 16); }, 3.6, C.paint));
  else flip(g, (k) => shape(k, ell(-18, 10, 4.4, 2.8), '#ff9a6a', { w: 0, rim: 0 }));
  if (cheer) flip(g, (k) => line(k, (p) => p.arc(-11.6, -0.6, 7, Math.PI * 1.08, Math.PI * 1.92), 3.6));
  else flip(g, (k, s) => {
    eye(k, -11.6, -3.4, 10, { lx: worried ? 0.1 : 0.22, ly: worried ? 0.3 : 0, p: worried ? 0.36 : 0.56, lid: angry ? 0.3 : 0, lidRot: 0.42, lidC: C.back });
    line(k, (p) => { p.moveTo(-20.4, -8.6); p.lineTo(-25, -12); p.moveTo(-17.6, -11.6); p.lineTo(-20.6, -16); }, 2.2);
    if (worried) line(k, (p) => { p.moveTo(-19, -15.4); p.quadraticCurveTo(-11, -20.4, -5, -19.6); }, 3);
  });
  if (cheer || angry) { shape(g, loop(-9, 6, 0, 3, 9, 6, 6, 18, 0, 22, -6, 18), '#7d1f35', { w: 2.3, rim: 0 }); shape(g, ell(0, 17, 4.4, 3.4), '#ff8299', { w: 0, rim: 0 }); shape(g, (p) => { p.moveTo(-9.6, 6.4); p.quadraticCurveTo(0, -5, 9.6, 6.4); p.quadraticCurveTo(0, 11, -9.6, 6.4); p.closePath(); }, C.beak, { side: 1, sx: 2, sy: 3, rim: 0.14, hi: [-2.4, 1.6, 3, 1.4, -0.3, 0.7] }); }
  else { shape(g, (p) => { p.moveTo(-9, 6); p.quadraticCurveTo(0, -1.4, 9, 6); p.quadraticCurveTo(5, 13, 0, 17.4); p.quadraticCurveTo(-5, 13, -9, 6); p.closePath(); }, C.beak, { side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-2.4, 4.6, 2.8, 1.4, -0.2, 0.7] }); line(g, (p) => { if (worried) { p.moveTo(-7, 9.4); p.quadraticCurveTo(-3.6, 6.6, 0, 9); p.quadraticCurveTo(3.6, 11, 7, 8.4); } else { p.moveTo(-7.6, 7.4); p.quadraticCurveTo(0, 12, 7.6, 7.4); } }, 1.8); }
  if (worried) { egg(g, 0, 42, 1.7, -Math.PI / 2); flip(g, (k) => shape(k, loop(-34, 40, -24, 32, -9, 38, -8, 45, -20, 48, -32, 52), C.wing, { side: 1, rim: 0.18 })); }
}

// ---------------------------------------------------------------- HUD icons, bold enough for 22 px
export function eggIcon(g) {
  shape(g, loop(0, -42, 21, -22, 32, 10, 22, 35, 0, 43, -22, 35, -32, 10, -21, -22), C.egg, { w: 8, side: 1, sx: 8, sy: 8, rim: 0.18, hi: [-10, -14, 6, 11, 0.5, 0.8] });
  for (const [x, y, r] of [[9, -10, 4.4], [-13, 14, 5], [12, 17, 5.4], [-2, 28, 3.8]]) shape(g, ell(x, y, r, r * 0.85), C.dot, { w: 0, rim: 0 });
}
export function nestIcon(g) {
  for (const [x, y, a] of [[-19, -6, -0.35], [19, -6, 0.35], [0, -13, 0]]) at(g, x, y, a, 1, (k) => shape(k, loop(0, -23, 12, -10, 16, 6, 0, 20, -16, 6, -12, -10), C.egg, { w: 6.5, rim: 0, hi: [-5, -6, 3, 6, 0.4, 0.8] }));
  shape(g, loop(-45, 2, -38, 28, -20, 42, 20, 42, 38, 28, 45, 2, 24, 8, 0, 10, -24, 8), '#b97a42', { w: 7, side: 1, sx: 0, sy: 9, rim: 0.2 });
  line(g, (p) => { p.moveTo(-32, 14); p.lineTo(-8, 26); p.moveTo(-4, 16); p.lineTo(20, 28); p.moveTo(12, 14); p.lineTo(34, 20); p.moveTo(-20, 33); p.lineTo(4, 37); }, 5, '#6e4122');
}
