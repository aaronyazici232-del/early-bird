// The face of the game: one hen, one worm, and only one of them is enjoying the moment.
//   icon(g, s)     the app icon, full bleed in a square of side s. Android crops icons to a circle, so
//                  everything that matters stays within 40 units of the middle of the 100 x 100 box.
//   duo(g, bust)   just the two of them around 0,0, for title screens and link previews. The shoulders run
//                  on past the box so that an icon bleeds to its edges; bust = true folds the wings in
//   sunrise(g, ..) the sky behind them
import { shape, ell, loop, line, flip, at, eye, alpha, TAU } from './kit.js';

const H = { body: '#d98a3d', wing: '#b8662a', tip: '#8a4420', head: '#eba052', lid: '#c97a35', comb: '#e8323c', beak: '#ffc83d' };   // the hen from hen.js
const W = { body: '#ff8ba5', band: '#d95a7c', saddle: '#ee6485', cheek: '#ff4f7e' };                                 // the wiggler from wiggler.js

// ---------------------------------------------------------------- the worm is one long tapered tube along a smooth curve
function spine(pts, n = 9) {                                                                   // Catmull-Rom samples: [x, y, nx, ny]
  const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], out = [];
  const pos = (i, t) => [0, 1].map((k) => { const [a, b, c, d] = [P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k]]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) out.push(pos(i, j / n));
  out.push(P(pts.length - 1));
  return out.map(([x, y], i) => { const [ax, ay] = out[Math.max(0, i - 1)], [bx, by] = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1; return [x, y, -(by - ay) / l, (bx - ax) / l]; });
}
const hose = (S, w) => (g) => {                                                                // outline of the tube, round at both ends
  const r = (i) => w(i / (S.length - 1)), cap = (i, a) => { const [x, y, nx, ny] = S[i], b = Math.atan2(ny, nx) + a; g.arc(x, y, r(i), b, b + Math.PI); };
  g.moveTo(S[0][0] - S[0][2] * r(0), S[0][1] - S[0][3] * r(0));
  for (let i = 1; i < S.length; i++) g.lineTo(S[i][0] - S[i][2] * r(i), S[i][1] - S[i][3] * r(i));
  cap(S.length - 1, Math.PI);
  for (let i = S.length - 2; i >= 0; i--) g.lineTo(S[i][0] + S[i][2] * r(i), S[i][1] + S[i][3] * r(i));
  cap(0, 0); g.closePath();
};

const SPINE = spine([[-28.6, 8], [-31, 19], [-23.6, 28.4], [-11.6, 25.2], [0, 19.4], [10, 23.4], [16, 33], [25, 37], [31, 28]]);
const GIRTH = (t) => 4 + 2.6 * Math.min(1, t * 2.2);

function wormBody(g) {
  shape(g, hose(SPINE, GIRTH), W.body, { w: 3, side: 1, sx: 1.6, sy: 2.6, rim: 0.2, clip: (q) => {
    const n = SPINE.length - 1, ring = (i) => { const [x, y, nx, ny] = SPINE[i]; q.moveTo(x - nx * 8, y - ny * 8); q.quadraticCurveTo(x + ny * 3, y - nx * 3, x + nx * 8, y + ny * 8); };
    q.strokeStyle = W.saddle; q.lineWidth = 17; q.beginPath(); for (let i = Math.round(n * 0.62); i <= n * 0.76; i++) q.lineTo(SPINE[i][0], SPINE[i][1]); q.stroke();     // the saddle
    q.strokeStyle = W.band; q.lineWidth = 1.7; q.beginPath(); for (let i = 5; i < n; i += 6) ring(i); q.stroke();
  } });
}
function wormHead(g) {                                                                         // best day of his life
  at(g, 31.4, 20.6, 0.12, 1, (k) => {
    shape(k, loop(-16.4, 1.4, -15, -10, -7, -17.4, 7, -17.4, 15, -10, 16.4, 1.4, 11.6, 13, 0, 16.6, -11.6, 13), W.body, { w: 3, side: 1, sx: 3.4, sy: 4.4, rim: 0.2, hi: [-6.6, -13, 4.6, 2.1, -0.35, 0.65] });
    flip(k, (m) => shape(m, ell(-12, 5.4, 3.2, 2.1), W.cheek, { w: 0, rim: 0 }));
    shape(k, (p) => { p.moveTo(-9.4, 5); p.quadraticCurveTo(0, 8.4, 9.4, 5); p.quadraticCurveTo(7.4, 13.8, 0, 13.8); p.quadraticCurveTo(-7.4, 13.8, -9.4, 5); p.closePath(); }, '#7d1f35', { w: 2.3, rim: 0, clip: (q) => { q.fillStyle = '#fff9ea'; q.fillRect(-4.6, 3, 9.2, 7); } });
    flip(k, (m, d) => eye(m, -7, -4, 7.6, { lx: d > 0 ? -0.6 : 0.6, ly: -0.5, p: 0.54, w: 2.3 }));
    flip(k, (m) => line(m, (p) => { p.moveTo(-13.4, -11.6); p.quadraticCurveTo(-8.6, -15.6, -3.6, -13.6); }, 2.2));
  });
}

// ---------------------------------------------------------------- the hen
export function duo(g, bust) {
  g.save(); g.rotate(-0.05);
  shape(g, bust ? loop(-40, 100, -38, 40, -22, 17, 22, 17, 38, 40, 40, 100, 0, 106) : loop(-70, 104, -46, 46, -24, 17, 24, 17, 46, 46, 70, 104, 0, 110), H.body, { w: 3, side: 1, rim: 0.18 });
  line(g, (p) => { for (const [x, y] of [[-9, 47], [9, 47], [0, 55], [-10, 63], [10, 63]]) { p.moveTo(x - 4, y - 2); p.quadraticCurveTo(x, y + 3, x + 4, y - 2); } }, 2.4, H.wing);
  flip(g, (m) => {
    shape(m, bust ? loop(-25, 22, -43, 31, -50, 54, -44, 84, -28, 82, -23, 50) : loop(-25, 22, -49, 32, -70, 62, -76, 100, -40, 100, -25, 52), H.wing, { w: 3, side: 1, rim: 0.18 });
    line(m, (p) => { const x = bust ? 6 : 0; p.moveTo(x - 52, 46); p.quadraticCurveTo(x - 45, 52, x - 37, 47); }, 2.4, H.tip);
  });
  shape(g, loop(-29, 0, -26, -19, -13, -29, 0, -31, 13, -29, 26, -19, 29, 0, 22, 18, 0, 25, -22, 18), H.head, { w: 3, side: 1, rim: 0.18, hi: [-15, -20, 7, 3.6, -0.6, 0.5] });
  shape(g, loop(-16, -23, -21, -34, -10, -32.6, -6.4, -43.4, 1, -34.6, 9, -42.6, 12, -32, 21, -33, 16, -23, 0, -19), H.comb, { w: 3, side: 1, rim: 0.18, hi: [-9, -31, 2.2, 4.4, 0.3, 0.45] });
  eye(g, -12, -4, 11.6, { lx: 0.95, ly: 0.8, p: 0.5, lid: 0.3, lidRot: 0.05, lidC: H.lid, w: 2.6 });
  eye(g, 12, -4, 11.6, { lx: 0.85, ly: 0.95, p: 0.5, lid: 0.12, lidRot: 0.1, lidC: H.lid, w: 2.6 });
  flip(g, (m) => shape(m, ell(-5.4, 29, 5, 7, 0.16), H.comb, { w: 2.6, rim: 0.14, rimW: 2 }));
  wormBody(g);
  shape(g, (p) => { p.moveTo(-11.4, 9); p.quadraticCurveTo(0, -1.6, 11.4, 9); p.quadraticCurveTo(6.8, 17, 0, 23.4); p.quadraticCurveTo(-6.8, 17, -11.4, 9); p.closePath(); }, H.beak, { w: 2.8, side: 1, sx: 3, sy: 3, rim: 0.16, hi: [-3.4, 8.4, 3.2, 1.8, -0.3, 0.75] });
  wormHead(g);
  g.restore();
}

// ---------------------------------------------------------------- the sky
export function sunrise(g, x, y, R, rays = 16) {
  const k = g.createRadialGradient(x, y, 0, x, y, R);
  k.addColorStop(0, '#fff3b4'); k.addColorStop(0.34, '#ffd95c'); k.addColorStop(0.62, '#ffa65a'); k.addColorStop(1, '#ff6a5c');
  g.fillStyle = k; g.fillRect(x - R * 2, y - R * 2, R * 4, R * 4);
  g.fillStyle = alpha('#fff6c8', 0.3); g.beginPath();
  for (let i = 0; i < rays; i++) { const a = (i / rays) * TAU, b = (TAU / rays) * 0.25; g.moveTo(x, y); g.lineTo(x + Math.cos(a - b) * R * 2, y + Math.sin(a - b) * R * 2); g.lineTo(x + Math.cos(a + b) * R * 2, y + Math.sin(a + b) * R * 2); g.closePath(); }
  g.fill();
}

export function icon(g, s) {
  g.save(); g.beginPath(); g.rect(0, 0, s, s); g.clip(); g.scale(s / 100, s / 100); g.translate(50, 50);
  sunrise(g, -6, -6, 66);
  at(g, -6.6, -1.4, 0, 0.85, (k) => duo(k));
  g.restore();
}
