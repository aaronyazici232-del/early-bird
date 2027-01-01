// Small drawn icons in the same ink-outline style as the characters. No emoji, no icon fonts.
//   icon('rooster', 30) -> <canvas class="icon">   drawIcon(g, name) draws into a 100x100 box centred on 0,0
import { shape, ell, loop, poly, rrect, star, heart, tube, line, at, flip, eye, alpha, lite, INK, TAU } from '../art/kit.js';
const { PI, cos, sin } = Math, GOLD = '#ffcf33', RED = '#f2404f', PINK = '#ff7f9f', CREAM = '#fff6df', DIRT = '#8a5a3f', HOLE = '#2b161a';
const coin = (g, x, y, r) => { shape(g, ell(x, y, r), GOLD, { w: 5, rim: 0.16, rimW: r * 0.2, hi: [x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.18, -0.5, 0.8] }); dollar(g, x, y, r * 0.62); };
const dollar = (g, x, y, s, c = '#8a5200') => line(g, (p) => { p.moveTo(x + s * 0.55, y - s * 0.5); p.bezierCurveTo(x + s * 0.2, y - s, x - s * 0.75, y - s * 0.75, x - s * 0.5, y - s * 0.25); p.bezierCurveTo(x - s * 0.3, y + s * 0.15, x + s * 0.7, y - s * 0.1, x + s * 0.55, y + s * 0.45); p.bezierCurveTo(x + s * 0.3, y + s * 0.95, x - s * 0.4, y + s * 0.8, x - s * 0.6, y + s * 0.45); p.moveTo(x, y - s * 1.15); p.lineTo(x, y + s * 1.15); }, s * 0.3, c);
const wormlet = (g, x, y, a, c, L = 26) => at(g, x, y, a, 1, (k) => { tube(k, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(-7, -L * 0.5, 0, -L); }, c, 15, { w: 9, hi: 1 }); for (const s of [-1, 1]) eye(k, s * 4.6, -L - 2, 4.8, { lx: s * 0.3, w: 1.8 }); });
const chev = (g, x, c) => shape(g, poly(x - 16, -30, x + 2, -30, x + 24, 0, x + 2, 30, x - 16, 30, x + 5, 0), c, { w: 5, rim: 0.14, rimW: 4 });
const bubble = (c) => (g) => shape(g, (p) => { p.moveTo(-40, -6); p.bezierCurveTo(-40, -46, 40, -46, 40, -6); p.bezierCurveTo(40, 22, 14, 27, -4, 26); p.quadraticCurveTo(-14, 38, -30, 40); p.quadraticCurveTo(-20, 30, -21, 21); p.bezierCurveTo(-34, 15, -40, 6, -40, -6); p.closePath(); }, c, { w: 5.5, rim: 0.1, rimW: 5 });
const arrow = (g, a, c, k = 1) => at(g, 0, 0, a, k, (q) => shape(q, poly(38, 0, 6, -32, 6, -13, -34, -13, -34, 13, 6, 13, 6, 32), c, { w: 5.5, rim: 0.14, rimW: 5 }));
const speaker = (g) => shape(g, (p) => { p.moveTo(-38, -13); p.lineTo(-22, -13); p.lineTo(0, -32); p.lineTo(0, 32); p.lineTo(-22, 13); p.lineTo(-38, 13); p.closePath(); }, CREAM, { w: 5.5, rim: 0.14 });
const head = (g, x, y, s, c, b) => at(g, x, y, 0, s, (k) => { shape(k, loop(-24, 40, -26, 22, 0, 12, 26, 22, 24, 40), c, { w: 5, rim: 0.14 }); shape(k, ell(0, -6, 20), c, { w: 5, rim: 0.1 }); for (const q of [-1, 1]) eye(k, q * 7.5, -9, 6.4, { lx: 0, w: 2.4 }); if (b) shape(k, poly(-6, -2, 6, -2, 0, 7), '#ffb02e', { w: 3, rim: 0 }); else line(k, (p) => p.arc(0, -1, 6, 0.3, PI - 0.3), 3.4); });

const I = {
  // ---- powers
  rooster(g) {
    for (const r of [13, 24]) line(g, (p) => p.arc(18, 2, r, -0.8, 0.5), 5.5, '#ffdf5a');
    shape(g, loop(-30, 46, -32, 14, -24, -12, -4, -22, 10, -12, 8, 10, 10, 30, 12, 46), '#f79a4c', { w: 5, side: 1, sx: 7, sy: 5 });
    shape(g, loop(-26, -14, -36, -28, -24, -30, -24, -44, -10, -37, -2, -47, 4, -34, 12, -30, 4, -18, -10, -14), RED, { w: 5, rim: 0.18 });
    shape(g, poly(6, -16, 30, -32, 12, -7), '#ffc83d', { w: 4.4, rim: 0 }); shape(g, poly(6, -4, 27, 9, 5, 5), '#ffb02e', { w: 4.4, rim: 0 });
    shape(g, loop(0, 8, 9, 10, 9, 22, 1, 25, -3, 16), RED, { w: 4, rim: 0.14 }); line(g, (p) => p.arc(-7, -7, 6.5, PI * 1.1, PI * 1.9), 4.4);
  },
  flyby(g) {
    flip(g, (k) => shape(k, loop(12, 4, 24, -26, 46, -34, 44, -18, 48, -8, 40, 0, 40, 10, 24, 14), '#ffffff', { w: 4.6, rim: 0.12, rimW: 5 }));
    shape(g, loop(-27, 32, -24, 18, -10, 13, 10, 13, 24, 18, 27, 32, 12, 40, -12, 40), '#86c814', { w: 5, rim: 0.18 }); shape(g, loop(-18, 15, -16, 1, -4, -4, 8, -4, 17, 2, 18, 15, 6, 21, -6, 21), '#a5e01f', { w: 4.6, rim: 0.14 });
    shape(g, loop(-10, -2, -8, -14, 3, -28, 10, -23, 6, -16, 10, -6, 4, 2, -5, 3), '#bff52e', { w: 4.4, rim: 0.1 }); for (const s of [-1, 1]) eye(g, s * 8, 20, 6.4, { lx: 0.1, ly: 0.5, w: 2.4 });
  },
  hug(g) { shape(g, heart(0, 2, 38), '#ff5f8f', { w: 5.5, rim: 0.16, rimW: 7, hi: [-19, -15, 9, 6, -0.6, 0.8] }); for (const s of [-1, 1]) line(g, (p) => p.arc(s * 12, 0, 5.5, PI * 1.1, PI * 1.9), 4.6); line(g, (p) => p.arc(0, 6, 9, 0.25, PI - 0.25), 4.6); },
  sic(g) { shape(g, ell(0, 0, 40), RED, { w: 5.5, rim: 0.14 }); shape(g, ell(0, 0, 28), '#ffffff', { w: 0, rim: 0 }); shape(g, ell(0, 0, 17), RED, { w: 0, rim: 0 }); shape(g, ell(0, 0, 6.5), '#ffffff', { w: 0, rim: 0 }); flip(g, (k) => shape(k, poly(40, -40, 46, -12, 20, -30), CREAM, { w: 4, rim: 0 })); at(g, 0, 0, PI, 1, (q) => flip(q, (k) => shape(k, poly(40, -40, 46, -12, 20, -30), CREAM, { w: 4, rim: 0 }))); },
  rage(g) {
    shape(g, star(0, 0, 11, 47, 34, 0.1), '#ffb020', { w: 4.6, rim: 0 }); shape(g, ell(0, 2, 30, 29), '#ff3f3f', { w: 5, rim: 0.16, hi: [-11, -11, 8, 5, -0.5, 0.5] });
    for (const s of [-1, 1]) eye(g, s * 10, 0, 7.4, { lx: -s * 0.4, ly: 0.2, w: 2.6 }); line(g, (p) => { p.moveTo(-21, -12); p.lineTo(-4, -4); p.moveTo(21, -12); p.lineTo(4, -4); }, 6.4); shape(g, rrect(-12, 12, 24, 9, 3), '#ffffff', { w: 3.6, rim: 0 }); line(g, (p) => { for (const x of [-4, 4]) { p.moveTo(x, 12); p.lineTo(x, 21); } }, 2.6);
  },
  burrow(g) {
    shape(g, loop(-46, 34, -38, 14, -18, 4, 18, 4, 38, 14, 46, 34, 20, 42, -20, 42), DIRT, { w: 5, rim: 0.16 }); shape(g, ell(0, 14, 24, 9.5), HOLE, { w: 4.4, rim: 0 });
    tube(g, (p) => { p.moveTo(0, 15); p.quadraticCurveTo(-3, -6, 8, -20); }, PINK, 16, { w: 9, hi: 1 }); line(g, (p) => { p.moveTo(-5, 0); p.lineTo(8, 2); p.moveTo(-4, -9); p.lineTo(9, -6); }, 3, '#c43f63'); arrow2(g, -28, -24); arrow2(g, 32, -24);
  },
  mud(g) { shape(g, loop(-44, 20, -36, 2, -14, -4, 12, -6, 36, 0, 45, 18, 30, 34, 4, 39, -26, 35), '#8a5730', { w: 5, rim: 0.18 }); shape(g, loop(-28, 17, -14, 7, 12, 6, 28, 14, 14, 25, -12, 26), '#b57c49', { w: 0, rim: 0 }); shape(g, heart(0, -20, 17), '#ff5f8f', { w: 4.6, rim: 0.12, hi: [-8, -28, 4, 3, -0.5, 0.8] }); shape(g, ell(-30, -14, 6), '#a06c3c', { w: 3.6, rim: 0 }); shape(g, ell(31, -18, 7), '#a06c3c', { w: 3.6, rim: 0 }); },
  tunnel(g) {
    shape(g, star(0, 8, 12, 47, 35, 0.2), '#b98252', { w: 5, rim: 0.14 }); shape(g, ell(0, 10, 29, 26), HOLE, { w: 4.6, rim: 0 }); shape(g, loop(-15, 28, -16, 0, -12, -20, 0, -27, 12, -20, 16, 0, 15, 28, 0, 35), PINK, { w: 5, side: 1, hi: [-6, -15, 4, 6, 0, 0.5] });
    for (const s of [-1, 1]) eye(g, s * 7, -10, 7, { lx: s * 0.1, w: 2.5 }); shape(g, ell(0, 5, 5.5, 6.5), '#7d1f35', { w: 3, rim: 0 }); shape(g, (p) => { rrect(26, -46, 9, 22, 3)(p); ell(30.5, -16, 5)(p); }, '#ffdf3d', { w: 4, rim: 0 });
  },
  rush(g) { chev(g, -24, '#ffe27a'); chev(g, 0, GOLD); chev(g, 24, '#ff9a3d'); },
  dna(g) { const a = (f) => (p) => { for (let i = 0; i <= 20; i++) { const u = i / 20, y = -42 + u * 84, x = sin(u * PI * 2 + f) * 21; p[i ? 'lineTo' : 'moveTo'](x, y); } }; for (let i = 1; i < 8; i++) { const u = i / 8, y = -42 + u * 84, x = sin(u * PI * 2) * 19; if (Math.abs(x) > 5) tube(g, (p) => { p.moveTo(-x, y); p.lineTo(x, y); }, i & 1 ? GOLD : '#8affc1', 5, { w: 5 }); } tube(g, a(PI), '#3fd6c6', 9, { w: 8 }); tube(g, a(0), PINK, 9, { w: 8, hi: 1 }); },
  can(g) {                                                       // the can o' worms
    wormlet(g, -17, 0, -0.35, '#c6e84a', 24); wormlet(g, 17, 0, 0.35, '#b887ff', 22); wormlet(g, 0, 2, 0, PINK, 32);
    shape(g, (p) => { p.moveTo(-31, -2); p.lineTo(-27, 38); p.quadraticCurveTo(0, 48, 27, 38); p.lineTo(31, -2); p.quadraticCurveTo(0, 9, -31, -2); p.closePath(); }, '#aeb7c6', { w: 5, side: 1, sx: 8, sy: 3, rim: 0.22, clip: (q) => { q.fillStyle = RED; q.beginPath(); q.moveTo(-34, 11); q.quadraticCurveTo(0, 22, 34, 11); q.lineTo(32, 29); q.quadraticCurveTo(0, 40, -32, 29); q.fill(); } });
  },
  // ---- in a match
  nest(g) { shape(g, loop(-18, 6, -22, -14, -12, -30, 0, -20, 4, -2, -4, 10), '#8fd8ff', { w: 4.6, rim: 0.12 }); shape(g, loop(18, 6, 22, -14, 12, -30, 0, -20, -2, -2, 4, 10), '#bdeaff', { w: 4.6, rim: 0.12 }); shape(g, loop(-44, 2, 0, 9, 44, 2, 34, 31, 0, 41, -34, 31), '#a8713f', { w: 5, rim: 0.18 }); line(g, (p) => { p.moveTo(-32, 13); p.lineTo(-6, 21); p.moveTo(-20, 28); p.lineTo(6, 32); p.moveTo(4, 18); p.lineTo(32, 13); p.moveTo(12, 30); p.lineTo(28, 24); }, 4, '#6b4020'); },
  shout(g) { bubble('#ffffff')(g); shape(g, (p) => { poly(-5.5, -30, 5.5, -30, 3.5, -4, -3.5, -4)(p); ell(0, 8, 5.4)(p); }, RED, { w: 0, rim: 0 }); for (const s of [-1, 1]) shape(g, ell(s * 19, -9, 5), INK, { w: 0, rim: 0 }); },
  coin(g) { coin(g, 0, 0, 40); },
  gift(g) { coin(g, -12, 8, 31); at(g, 24, -20, 0, 0.56, (k) => arrow(k, -0.7, '#7be05a')); },
  sell(g) { at(g, 2, 0, 0.5, 1, (k) => { shape(k, (p) => { p.moveTo(-42, 0); p.lineTo(-22, -25); p.lineTo(36, -25); p.lineTo(36, 25); p.lineTo(-22, 25); p.closePath(); }, '#7be05a', { w: 5, rim: 0.16 }); shape(k, ell(-25, 0, 5.5), CREAM, { w: 4, rim: 0 }); dollar(k, 10, 0, 15, '#1f5a28'); }); },
  target(g) { line(g, (p) => p.arc(0, 0, 27, 0, TAU), 15); line(g, (p) => { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; p.moveTo(cos(a) * 16, sin(a) * 16); p.lineTo(cos(a) * 42, sin(a) * 42); } }, 15); line(g, (p) => p.arc(0, 0, 27, 0, TAU), 6.5, '#ff6b6b'); line(g, (p) => { for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; p.moveTo(cos(a) * 16, sin(a) * 16); p.lineTo(cos(a) * 42, sin(a) * 42); } }, 6.5, '#ff6b6b'); shape(g, ell(0, 0, 5), RED, { w: 3, rim: 0 }); },
  fuse(g) { shape(g, ell(-18, 6, 25), '#4fb7ff', { w: 5, rim: 0.14 }); shape(g, ell(18, 6, 25), '#ff8f4a', { w: 5, rim: 0.14 }); shape(g, star(0, 4, 8, 24, 11, 0.2), '#fff27a', { w: 4.4, rim: 0 }); shape(g, heart(0, -30, 10), '#ff5f8f', { w: 4, rim: 0 }); },
  mega(g) { shape(g, poly(-41, 26, -45, -20, -22, 0, 0, -38, 22, 0, 45, -20, 41, 26), GOLD, { w: 5.5, rim: 0.16, rimW: 6 }); shape(g, rrect(-42, 24, 84, 14, 5), '#ffb020', { w: 5, rim: 0.1 }); for (const [x, y, c] of [[0, 8, RED], [-24, 13, '#4fb7ff'], [24, 13, '#69d36e']]) shape(g, ell(x, y, 6.5), c, { w: 3.6, rim: 0 }); },
  move(g) { for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; shape(g, ell(cos(a) * 24, sin(a) * 24, 17, 13, a), '#ff7fb2', { w: 4.6, rim: 0.12 }); } shape(g, ell(0, 0, 15), GOLD, { w: 4.6, rim: 0.12 }); },
  team(g) { head(g, 19, -2, 0.8, PINK, 0); head(g, -14, 2, 1, '#ffc27a', 1); },
  rain(g) { line(g, (p) => { for (const [x, y] of [[-22, 22], [0, 28], [22, 22]]) { p.moveTo(x, y); p.lineTo(x - 6, y + 17); } }, 7.5, '#4fb7ff'); shape(g, loop(-40, 8, -38, -12, -22, -18, -12, -36, 12, -36, 22, -20, 40, -12, 40, 8, 20, 15, -20, 15), '#eef6ff', { w: 5, rim: 0.14 }); },
  clock(g) { shape(g, ell(0, 2, 39), '#ffffff', { w: 6, rim: 0.08 }); line(g, (p) => { p.moveTo(0, 2); p.lineTo(0, -20); p.moveTo(0, 2); p.lineTo(15, 11); }, 7); },
  skull(g) { shape(g, loop(-34, -4, -24, -36, 0, -42, 24, -36, 34, -4, 24, 14, 20, 32, -20, 32, -24, 14), '#ffffff', { w: 5, rim: 0.12 }); for (const s of [-1, 1]) shape(g, ell(s * 13, -4, 9, 10), INK, { w: 0, rim: 0 }); line(g, (p) => { for (const x of [-9, 0, 9]) { p.moveTo(x, 20); p.lineTo(x, 31); } }, 4); },
  // ---- plain controls
  pause(g) { for (const x of [-26, 8]) shape(g, rrect(x, -30, 18, 60, 6), '#ffffff', { w: 5.5, rim: 0.1 }); },
  play(g) { shape(g, loop(-26, -32, 34, 0, -26, 32, -27, 0), '#ffffff', { w: 5.5, rim: 0.12 }); },
  fast(g) { shape(g, poly(-38, -28, 0, 0, -38, 28), '#ffffff', { w: 5.5, rim: 0.12 }); shape(g, poly(0, -28, 40, 0, 0, 28), '#ffffff', { w: 5.5, rim: 0.12 }); },
  close(g) { line(g, (p) => { p.moveTo(-25, -25); p.lineTo(25, 25); p.moveTo(25, -25); p.lineTo(-25, 25); }, 26); line(g, (p) => { p.moveTo(-25, -25); p.lineTo(25, 25); p.moveTo(25, -25); p.lineTo(-25, 25); }, 15, '#ffffff'); },
  back(g) { arrow(g, PI, '#ffffff'); }, next(g) { arrow(g, 0, '#ffffff'); },
  check(g) { const p = (q) => { q.moveTo(-30, 2); q.lineTo(-8, 25); q.lineTo(33, -24); }; line(g, p, 27); line(g, p, 15, '#8affa0'); },
  plus(g) { const p = (q) => { q.moveTo(-28, 0); q.lineTo(28, 0); q.moveTo(0, -28); q.lineTo(0, 28); }; line(g, p, 26); line(g, p, 15, '#ffffff'); },
  minus(g) { const p = (q) => { q.moveTo(-28, 0); q.lineTo(28, 0); }; line(g, p, 26); line(g, p, 15, '#ffffff'); },
  share(g) { shape(g, rrect(-30, -6, 60, 46, 9), '#ffffff', { w: 5.5, rim: 0.1 }); at(g, 0, -14, -PI / 2, 0.82, (k) => arrow(k, 0, '#4fb7ff')); },
  copy(g) { shape(g, rrect(-34, -38, 46, 56, 8), '#d9ecff', { w: 5.5, rim: 0.1 }); shape(g, rrect(-13, -18, 46, 56, 8), '#ffffff', { w: 5.5, rim: 0.1 }); line(g, (p) => { for (const y of [-2, 10, 22]) { p.moveTo(-1, y); p.lineTo(21, y); } }, 4.6); },
  gear(g) { shape(g, (p) => { for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, r = i % 4 < 2 ? 42 : 31; p[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } p.closePath(); }, '#cfd6e2', { w: 5.5, rim: 0.14 }); shape(g, ell(0, 0, 13), '#5a5168', { w: 5, rim: 0 }); },
  sound(g) { speaker(g); line(g, (p) => { p.arc(4, 0, 17, -0.8, 0.8); p.moveTo(4 + 31 * cos(0.8), -31 * sin(0.8)); p.arc(4, 0, 31, -0.8, 0.8); }, 6); },
  mute(g) { speaker(g); line(g, (p) => { p.moveTo(14, -14); p.lineTo(38, 14); p.moveTo(38, -14); p.lineTo(14, 14); }, 8, RED); },
  music(g) { const s = (p) => { p.moveTo(-17, 26); p.lineTo(-17, -25); p.lineTo(25, -34); p.lineTo(25, 16); }; line(g, s, 13); shape(g, ell(-26, 27, 13, 10, -0.3), '#b887ff', { w: 5, rim: 0.12 }); shape(g, ell(16, 18, 13, 10, -0.3), '#b887ff', { w: 5, rim: 0.12 }); line(g, s, 5, '#b887ff'); },
  home(g) { shape(g, poly(-26, -2, 26, -2, 26, 38, -26, 38), '#ffe2b0', { w: 5.5, rim: 0.12 }); shape(g, poly(-44, 2, 0, -40, 44, 2, 30, 8, 0, -20, -30, 8), RED, { w: 5.5, rim: 0.12 }); shape(g, rrect(-8, 12, 16, 26, 7), '#8a5a3f', { w: 4.6, rim: 0 }); },
  trophy(g) { for (const s of [-1, 1]) line(g, (p) => p.arc(s * 25, -19, 13, 0, TAU), 13); for (const s of [-1, 1]) line(g, (p) => p.arc(s * 25, -19, 13, 0, TAU), 5.5, '#ffb020'); shape(g, loop(-26, -38, 26, -38, 24, -8, 8, 9, 7, 20, -7, 20, -8, 9, -24, -8), GOLD, { w: 5.5, rim: 0.16, hi: [-12, -22, 5, 11, 0.2, 0.7] }); shape(g, rrect(-22, 24, 44, 14, 5), '#8a5a3f', { w: 5, rim: 0.1 }); shape(g, star(0, -16, 5, 11, 5, -PI / 2), '#fffbe0', { w: 0, rim: 0 }); },
  book(g) { shape(g, loop(0, -24, -22, -33, -44, -27, -43, 27, -22, 22, 0, 31), '#ffffff', { w: 5.5, rim: 0.1 }); shape(g, loop(0, -24, 22, -33, 44, -27, 43, 27, 22, 22, 0, 31), '#ffe9c2', { w: 5.5, rim: 0.1 }); line(g, (p) => { for (const y of [-12, 1]) { p.moveTo(-33, y - 1); p.lineTo(-12, y + 2); p.moveTo(33, y - 1); p.lineTo(12, y + 2); } }, 4.4, '#b58b5a'); },
  help(g) { shape(g, ell(0, 0, 41), '#4fb7ff', { w: 5.5, rim: 0.14 }); line(g, (p) => { p.moveTo(-13, -12); p.bezierCurveTo(-12, -32, 15, -31, 14, -11); p.bezierCurveTo(13, 0, 0, 0, 0, 12); }, 9, '#ffffff'); shape(g, ell(0, 25, 5.4), '#ffffff', { w: 0, rim: 0 }); },
  crown(g) { I.mega(g); }, wifi(g) { shape(g, ell(0, 26, 8), '#ffffff', { w: 5, rim: 0 }); for (const r of [24, 42]) { line(g, (p) => p.arc(0, 30, r, -PI * 0.76, -PI * 0.24), 14); line(g, (p) => p.arc(0, 30, r, -PI * 0.76, -PI * 0.24), 7, '#ffffff'); } },
  robot(g) { line(g, (p) => { p.moveTo(0, -24); p.lineTo(0, -38); }, 6); shape(g, ell(0, -40, 6.5), RED, { w: 4, rim: 0 }); shape(g, rrect(-34, -24, 68, 56, 14), '#cfd6e2', { w: 5.5, rim: 0.14 }); for (const s of [-1, 1]) eye(g, s * 14, -2, 9.5, { lx: 0, w: 3 }); line(g, (p) => { p.moveTo(-14, 19); p.lineTo(14, 19); }, 5.5); },
  swap(g) { at(g, 0, -17, 0, 0.72, (k) => arrow(k, 0, '#ffc27a')); at(g, 0, 19, 0, 0.72, (k) => arrow(k, PI, PINK)); },
  lock(g) { line(g, (p) => { p.moveTo(-17, 0); p.lineTo(-17, -16); p.arc(0, -16, 17, PI, 0); p.lineTo(17, 0); }, 15); line(g, (p) => { p.moveTo(-17, 0); p.lineTo(-17, -16); p.arc(0, -16, 17, PI, 0); p.lineTo(17, 0); }, 6, '#cfd6e2'); shape(g, rrect(-29, -4, 58, 44, 9), GOLD, { w: 5.5, rim: 0.14 }); shape(g, ell(0, 17, 6.5), INK, { w: 0, rim: 0 }); },
  turn(g) { shape(g, rrect(-22, -38, 44, 76, 9), '#ffffff', { w: 5.5, rim: 0.1 }); shape(g, rrect(-14, -28, 28, 50, 3), '#8fd3ff', { w: 0, rim: 0 }); for (const s of [0, PI]) at(g, 0, 0, s, 1, (k) => { line(k, (p) => p.arc(0, 0, 42, -0.5, 0.45), 6.5); shape(k, poly(28, 22, 47, 22, 34, 38), INK, { w: 2, rim: 0 }); }); },
};
function arrow2(g, x, y) { shape(g, poly(x - 5, y - 15, x + 5, y - 15, x + 5, y - 1, x + 12, y - 1, x, y + 13, x - 12, y - 1, x - 5, y - 1), '#ffffff', { w: 4, rim: 0 }); }

export const ICONS = Object.keys(I);
export function drawIcon(g, name) { I[name]?.(g); }
const cache = new Map();
export function icon(name, size = 28) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), px = Math.round(size * dpr), key = name + px; let src = cache.get(key);
  if (!src) { src = document.createElement('canvas'); src.width = src.height = px; const g = src.getContext('2d'); g.scale(px / 100, px / 100); g.translate(50, 50); try { drawIcon(g, name); } catch (e) { console.warn('icon', name, e); } cache.set(key, src); }
  const c = document.createElement('canvas'); c.width = c.height = px; c.style.width = c.style.height = size + 'px'; c.className = 'icon'; c.setAttribute('aria-hidden', 'true'); c.getContext('2d').drawImage(src, 0, 0); return c;
}
