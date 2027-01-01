// SCENERY A: The Backyard and Sunburn Dunes. Static boards, painted once per match.
//   ground(g, geo, W, H)    the whole background in world units (640 x 800)
//   hole(g, { color, t })   one worm hole centred on 0,0, about 30 in radius, ring in the lane colour
// House rule: INK outlines belong to the characters. Scenery is outlined in a darker shade of its
// own colour, stays mid-value and a little dusty, so birds and worms always sit clearly on top.
import { shape, ell, loop, poly, rrect, star, line, tube, at, mix, alpha, glow, rnd, INK, TAU } from './kit.js';
import { PATH_W } from '../maps.js';

const R2 = PATH_W / 2, PAD = 50;                                    // half a path; clean round patch under the nest
const { sin, cos, hypot, atan2, max, min, sqrt, ceil, PI } = Math;

// ================================================================ SHARED BRUSHES
// Reads the lanes once. far(x, y): distance to the nearest lane centre, from a coarse grid so it is
// cheap enough to ask for every blade of grass. edge: outline of all lanes joined, [x, y, nx, ny].
function survey(geo) {
  const C = 8, cw = 84, ch = 104, F = new Float32Array(cw * ch).fill(14400), N = geo.map.nest, edge = [];
  for (const L of geo.lanes) for (let j = 0; j < L.n; j += 2) {
    const ci = (L.X[j] / C + 1) | 0, cj = (L.Y[j] / C + 1) | 0;
    for (let q = max(0, cj - 14); q < min(ch, cj + 15); q++) for (let p = max(0, ci - 14); p < min(cw, ci + 15); p++) {
      const dx = (p - 1) * C - L.X[j], dy = (q - 1) * C - L.Y[j], d = dx * dx + dy * dy, k = q * cw + p;
      if (d < F[k]) F[k] = d;
    }
  }
  for (let k = 0; k < F.length; k++) F[k] = sqrt(F[k]);
  const far = (x, y) => {
    const u = max(0, min(cw - 1.01, x / C + 1)), v = max(0, min(ch - 1.01, y / C + 1)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * cw + i;
    return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + cw] * (1 - a) + F[k + cw + 1] * a) * b;
  };
  const nest = (x, y) => hypot(x - N.x, y - N.y);
  for (const L of geo.lanes) for (let j = 2; j < L.n - 2; j++) {
    const tx = L.X[j + 1] - L.X[j - 1], ty = L.Y[j + 1] - L.Y[j - 1], m = hypot(tx, ty) || 1;
    for (const s of [1, -1]) {
      const nx = (-ty / m) * s, ny = (tx / m) * s, x = L.X[j] + nx * R2, y = L.Y[j] + ny * R2;
      if (far(x, y) > R2 - 2 && nest(x, y) > PAD - 1) edge.push([x, y, nx, ny]);
    }
  }
  for (let a = 0; a < TAU; a += 4 / PAD) { const nx = cos(a), ny = sin(a), x = N.x + nx * PAD, y = N.y + ny * PAD; if (far(x, y) > R2 - 1) edge.push([x, y, nx, ny]); }
  const ways = geo.lanes.map((L) => { const p = []; for (let j = 0; j < L.n - 1; j += 2) p.push([L.X[j], L.Y[j]]); p.push([L.X[L.n - 1], L.Y[L.n - 1]]); return p; });
  return { far, edge, nest, ways, N, free: (x, y, d = 4) => far(x, y) > R2 + d && nest(x, y) > PAD + d };
}
// All lanes and the nest patch in ONE stroke: the canvas paints the union, so crossings join cleanly.
function road(g, S, w, c, dx = 0, dy = 0) {
  g.save(); g.translate(dx, dy); g.lineJoin = g.lineCap = 'round'; g.beginPath();
  for (const P of S.ways) { const n = P.length - 1; g.moveTo(...P[0]); for (let i = 1; i < n; i++) g.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); g.lineTo(...P[n]); }
  for (const r of [PAD - R2, 10]) { g.moveTo(S.N.x + r, S.N.y); g.arc(S.N.x, S.N.y, r, 0, TAU); }
  g.lineWidth = w; g.strokeStyle = c; g.stroke(); g.restore();
}
const batch = (g, c, list, fn) => { g.beginPath(); for (const p of list) Array.isArray(p) ? fn(g, ...p) : fn(g, p); g.fillStyle = c; g.fill(); };      // many small shapes, one fill
const paint = (g, c, path) => { g.beginPath(); path(g); g.fillStyle = c; g.fill(); };
const soft = (g, path, fill, ink, o = {}) => shape(g, path, fill, { ink, w: 1.3, rim: 0.1, rimW: 2, ...o });               // a prop: thin outline in its own colour
const pen = (g, path, w, c, ink, o = 1.9) => { line(g, path, w + o, ink); line(g, path, w, c); };                          // a thin rod with a thin outline
const shade = (g, path, dx, dy, a = 0.2, c = '#2f4a2c') => { g.save(); g.translate(dx, dy); paint(g, alpha(c, a), path); g.restore(); };
const blade = (g, x, y, a, h, w) => { const s = sin(a), c = cos(a); g.moveTo(x - c * w, y - s * w); g.quadraticCurveTo(x + s * h * 0.3, y - h * 0.62, x + s * h, y - c * h); g.quadraticCurveTo(x + s * h * 0.3 + c * w * 1.4, y - h * 0.5, x + c * w, y + s * w); };
const spike = (g, x, y, a, h, w) => { const s = sin(a), c = cos(a); g.moveTo(x - c * w, y - s * w); g.lineTo(x + s * h, y - c * h); g.lineTo(x + c * w, y + s * w); };                    // the cheap blade, for thousands
const tuft = (g, x, y, h, lean = 0) => { spike(g, x - h * 0.18, y, lean - 0.6, h * 0.8, h * 0.13); spike(g, x, y, lean, h, h * 0.14); spike(g, x + h * 0.18, y, lean + 0.55, h * 0.78, h * 0.13); };
const lens = (g, x, y, l, w, a) => { const u = cos(a) * l, v = sin(a) * l, p = -sin(a) * w * 2, q = cos(a) * w * 2; g.moveTo(x - u, y - v); g.quadraticCurveTo(x + p, y + q, x + u, y + v); g.quadraticCurveTo(x - p, y - q, x - u, y - v); };
const blob = (R, x, y, rx, ry, n = 9, j = 0.16) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 - j + R() * j * 2; p.push(x + cos(a) * rx * k, y + sin(a) * ry * k); } return loop(...p); };
// a cut stone: straight sides, softened corners
const facet = (R, rx, ry, n = 6, q = 3, j = 0.1) => {
  const a0 = R() * TAU, p = []; for (let i = 0; i < n; i++) { const a = a0 + ((i + (R() - 0.5) * 0.5) / n) * TAU, k = 1 - j + R() * j * 2; p.push([cos(a) * rx * k, sin(a) * ry * k]); }
  const m = (i) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2];
  return (g) => { g.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) g.arcTo(...p[i], ...m(i), q); g.closePath(); };
};
// a tapered brush stroke through points
function wisp(g, P, w, dx = 0, dy = 0) {
  const n = P.length - 1, q = (i, s) => { const a = P[i - 1], b = P[i + 1], m = hypot(b[0] - a[0], b[1] - a[1]) || 1, k = s * w * sin((i / n) * PI); g.lineTo(P[i][0] + dx - ((b[1] - a[1]) / m) * k, P[i][1] + dy + ((b[0] - a[0]) / m) * k); };
  g.moveTo(P[0][0] + dx, P[0][1] + dy); for (let i = 1; i < n; i++) q(i, 1); g.lineTo(P[n][0] + dx, P[n][1] + dy); for (let i = n - 1; i > 0; i--) q(i, -1);
}
const cells = (R, step, W, H, fn) => { for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) fn(x + (R() - 0.5) * step, y + (R() - 0.5) * step); };   // jittered grid: even but never regular

// The path itself: soft rim first, then the fill at exactly PATH_W, then trodden tones inside it.
function trail(g, geo, S, R, c) {
  road(g, S, PATH_W + 17, alpha(c.rim, 0.1)); road(g, S, PATH_W + 11, alpha(c.rim, 0.16)); road(g, S, PATH_W + 4.5, c.rim);
  road(g, S, PATH_W, c.edge); road(g, S, PATH_W - 5, c.mid, 0.9, 1.5); road(g, S, PATH_W - 18, c.top, 0.9, 1.4);
  const dabs = [[], [], []], peb = [], ruts = [];
  for (const [x, y, nx, ny] of S.edge) {
    for (let i = 0; i < 3; i++) if (R() < [0.34, 0.28, 0.26][i]) { const d = [2 + R() * 5, 9 + R() * 5, 5.5 + R() * 4][i]; dabs[i].push([x - nx * d, y - ny * d, 3.4 + R() * 5, 1.1 + R() * 1.5, atan2(nx, -ny) + (R() - 0.5) * 0.3]); }
    if (R() < 0.15) { const d = R() * 7 - 1.5, r = 1.1 + R() * R() * 2.4; peb.push([x - nx * d, y - ny * d, r, r * 0.78, R() * 3]); }
  }
  dabs.forEach((l, i) => batch(g, [c.edge, c.mid, c.top][i], l, lens));
  geo.lanes.forEach((L, q) => {                                                                  // wavy ruts of everyone who crawled here before
    for (let s = 14 + q * 5; s < L.n - 30; s += 31) { const P = []; for (let j = s; j < s + 24; j++) { const tx = L.X[j + 1] - L.X[j - 1], ty = L.Y[j + 1] - L.Y[j - 1], m = hypot(tx, ty) || 1, f = sin(j * 0.52 + q * 2) * 4.6 + sin(j * 0.071 + q) * 5; P.push([L.X[j] - (ty / m) * f, L.Y[j] + (tx / m) * f]); } ruts.push(P); }
  });
  g.beginPath(); for (const P of ruts) wisp(g, P, 0.9, 1, 1.7); g.fillStyle = alpha(c.lit, 0.7); g.fill();
  g.beginPath(); for (const P of ruts) wisp(g, P, 1.6); g.fillStyle = alpha(c.rim, 0.24); g.fill();
  batch(g, alpha(c.rim, 0.55), peb, (k, x, y, a, b, r) => ell(x + 0.7, y + 1, a + 0.3, b + 0.3, r)(k));
  c.stones.forEach((col, i) => batch(g, col, peb.filter((_, j) => j % c.stones.length === i), (k, ...e) => ell(...e)(k)));
}
// Low sun from the top left, a little dusk in the far corners.
function sunlight(g, W, H, warm, cool) {
  let k = g.createLinearGradient(0, 0, W * 0.75, H * 0.62); k.addColorStop(0, alpha(warm, 0.24)); k.addColorStop(1, alpha(warm, 0)); g.fillStyle = k; g.fillRect(0, 0, W, H);
  k = g.createRadialGradient(W * 0.46, H * 0.44, 300, W * 0.46, H * 0.44, 590); k.addColorStop(0, alpha(cool, 0)); k.addColorStop(1, alpha(cool, 0.26)); g.fillStyle = k; g.fillRect(0, 0, W, H);
}
// Worm holes share one build: a heap of dug-up ground, a bold ring in the lane colour, a deep pit.
function heap(g, R, c, n) { const p = blob(R, 0, 0, 32, 30.5, n, 0.05); shade(g, p, 2, 3.4, 0.26, c.shade); shape(g, p, c.a, { ink: c.ink, w: 1.8, rim: 0.12, rimW: 3 }); const l = []; for (let i = 0; i < 16; i++) { const a = R() * TAU, d = 25 + R() * 5; l.push([cos(a) * d, sin(a) * d, 1.6 + R() * 2.2]); } batch(g, c.b, l, (k, x, y, r) => ell(x, y, r * 1.2, r * 0.9)(k)); }
const pit = (g, r, c) => shape(g, ell(0, 0, r), c[0], { ink: INK, w: 2.2, rim: 0, clip: (k) => { paint(k, c[1], ell(-2, -2.6, r * 0.9, r * 0.88)); paint(k, c[2], ell(-3.2, -4, r * 0.72, r * 0.68)); } });

// Our garden gnome is on holiday, on every map. Head only; the maps decide what the rest is up to.
function gnomeHead(g, skin, ink, nose) {
  soft(g, ell(0, -8, 6.6, 5.6), skin, ink, { w: 1.1, rim: 0 });
  soft(g, loop(-6.4, -8, -7, -2, -3, 4.4, 0, 6.4, 3, 4.4, 7, -2, 6.4, -8, 0, -5.6), '#f1eadb', '#8f8272', { w: 1.1 });
  soft(g, (p) => { p.moveTo(-8.6, -10); p.quadraticCurveTo(-5, -22, 4.4, -29); p.quadraticCurveTo(7.6, -20, 8.6, -10); p.quadraticCurveTo(0, -14, -8.6, -10); p.closePath(); }, '#96597f', '#52304c', { w: 1.3 });
  line(g, (p) => { p.moveTo(-7.6, -12.2); p.quadraticCurveTo(0, -15.6, 7.9, -12.2); }, 2, '#e0b45c');
  for (const s of [-1, 1]) paint(g, '#33303f', rrect(s * 3.4 - 2.9, -10.4, 5.8, 4.3, 1.6)); line(g, (p) => { p.moveTo(-5.4, -9.4); p.lineTo(5.4, -9.4); }, 1, '#33303f');
  soft(g, ell(0, -5.6, 2, 1.7), nose, ink, { w: 0.9, rim: 0 });
}

// ================================================================ THE BACKYARD
const LAWN = { hi: '#a9c873', lo: '#6f9a48', mid: '#769f4c', deep: '#5d8741', dark: '#4f7639' };
const TILT = 0.4, SW = 46;                                                                    // mown stripes: angle and width
const stripe = (x, y) => Math.floor(((x - 320) * cos(TILT) + (y - 400) * sin(TILT)) / SW) & 1;

function lawn(g, S, R, W, H) {
  const k = g.createLinearGradient(0, 0, W * 0.8, H); k.addColorStop(0, '#97bb62'); k.addColorStop(1, '#82a955');
  g.fillStyle = k; g.fillRect(0, 0, W, H);
  g.save(); g.translate(320, 400); g.rotate(TILT); g.beginPath(); for (let i = -11; i < 12; i++) if (i & 1) g.rect(i * SW, -640, SW, 1280); g.fillStyle = alpha('#5c8a3a', 0.22); g.fill(); g.restore();
  for (let i = 0; i < 7; i++) glow(g, R() * W, R() * H, 80 + R() * 80, i % 2 ? '#c3d67c' : '#54823c', 0.2);
  const hi = [], lo = [];
  cells(R, 13, W, H, (x, y) => { if (!S.free(x, y, 2) || R() < 0.16) return; const s = stripe(x, y); (R() < (s ? 0.35 : 0.65) ? hi : lo).push([x, y, 4 + R() * 3.4, s ? 0.4 : -0.4]); });
  batch(g, alpha(LAWN.lo, 0.62), lo, tuft); batch(g, alpha(LAWN.hi, 0.62), hi, tuft);
}
// long grass the mower never reaches: a wavy frame of blades around the board
function verge(g, R, W, H, inset, rad, c, len) {
  const P = [], cor = [[W - inset - rad, inset + rad, -TAU / 4], [W - inset - rad, H - inset - rad, 0], [inset + rad, H - inset - rad, TAU / 4], [inset + rad, inset + rad, TAU / 2]];
  const add = (x, y, nx, ny) => { const f = (R() - 0.5) * inset * 0.5; P.push([x + nx * f, y + ny * f, nx, ny]); };
  cor.forEach(([cx, cy, a0], i) => {
    for (let a = 0; a < TAU / 4; a += 11 / rad) add(cx + cos(a0 + a) * rad, cy + sin(a0 + a) * rad, -cos(a0 + a), -sin(a0 + a));
    const [nx, ny] = cor[(i + 1) % 4], a1 = a0 + TAU / 4, ex = cx + cos(a1) * rad, ey = cy + sin(a1) * rad, fx = nx + cos(a1) * rad, fy = ny + sin(a1) * rad, d = hypot(fx - ex, fy - ey);
    for (let t = 0; t < d; t += 11) add(ex + ((fx - ex) * t) / d, ey + ((fy - ey) * t) / d, -cos(a1), -sin(a1));
  });
  g.beginPath(); g.rect(-9, -9, W + 18, H + 18); loop(...P.flatMap(([x, y]) => [x, y]))(g); g.fillStyle = c; g.fill('evenodd');
  g.beginPath(); for (const [x, y, nx, ny] of P) for (let i = 0; i < 3; i++) spike(g, x - nx * 3 + (R() - 0.5) * 11 * ny, y - ny * 3 + (R() - 0.5) * 11 * nx, atan2(nx, -ny) + (R() - 0.5) * 1.1, len * (0.7 + R() * 0.7), 1.7); g.fill();
}
// The lawn leans over the path: clumps of turf hang across the rim, soil crumbs lie outside it.
function turf(g, S, R) {
  const T = [[], [], []], crumbs = [];
  for (const [x, y, nx, ny] of S.edge) {
    if (R() < 0.18) { const l = T[(R() * 3) | 0], n = 3 + ((R() * 3) | 0), q = 4.6 + R() * 3; for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2; l.push([x + nx * 4.6 - ny * o * 2.7, y + ny * 4.6 + nx * o * 2.7, atan2(-nx, ny) - o * 0.28 + (R() - 0.5) * 0.5, q * (1.15 - Math.abs(o) * 0.16) * (0.85 + R() * 0.3), 2]); } }
    if (R() < 0.07) crumbs.push([x + nx * (3 + R() * 7), y + ny * (3 + R() * 7), 0.8 + R() * 1.3]);
  }
  batch(g, alpha('#c6a570', 0.85), crumbs, (k, x, y, r) => ell(x, y, r * 1.2, r * 0.9)(k));
  T.forEach((l, i) => batch(g, ['#7aa350', '#89b05a', '#97bd63'][i], l, blade));
}
// Small things that come in crowds, each kind painted in two or three fills.
function daisies(g, list) {
  batch(g, alpha(LAWN.dark, 0.35), list, (k, x, y, r) => ell(x + 0.8, y + 1.4, r * 1.05, r * 0.95)(k));
  batch(g, '#f4eedd', list, (k, x, y, r) => { for (let i = 0; i < 6; i++) { const a = x + (i / 6) * TAU; ell(x + cos(a) * r * 0.6, y + sin(a) * r * 0.6, r * 0.44)(k); } });
  batch(g, '#e3b84c', list, (k, x, y, r) => ell(x, y, r * 0.4)(k));
}
function clover(g, R, list) {
  const L = [], puff = [], leaf = (k, u, v, r, a) => { for (let i = 0; i < 3; i++) { const b = a + (i / 3) * TAU; ell(u + cos(b) * r, v + sin(b) * r, r * 0.94, r * 0.86, b)(k); } };
  for (const [x, y, rx, ry, n] of list) {
    const m = L.length; for (let i = 0; i < n * 5 && L.length < m + n; i++) { const a = R() * TAU, d = sqrt(R()), u = x + cos(a) * rx * d, v = y + sin(a) * ry * d; if (L.every((p) => hypot(p[0] - u, p[1] - v) > 6.4)) L.push([u, v, 1.9 + R() * 0.8, R() * 2]); }
    for (let i = 0; i < n / 8; i++) { const a = R() * TAU, d = sqrt(R()) * 0.9; puff.push([x + cos(a) * rx * d, y + sin(a) * ry * d]); }
  }
  batch(g, alpha(LAWN.dark, 0.36), L, (k, u, v, r, a) => leaf(k, u + 0.8, v + 1.3, r, a));
  batch(g, '#6c9b53', L.filter((_, i) => i % 3 === 0), leaf); batch(g, '#7bab5e', L.filter((_, i) => i % 3), leaf);
  g.beginPath(); for (const [u, v, r, a] of L) for (let i = 0; i < 3; i++) { const b = a + (i / 3) * TAU; g.moveTo(u + cos(b - 0.42) * r * 1.2, v + sin(b - 0.42) * r * 1.2); g.lineTo(u + cos(b) * r * 1.5, v + sin(b) * r * 1.5); g.lineTo(u + cos(b + 0.42) * r * 1.2, v + sin(b + 0.42) * r * 1.2); } g.lineWidth = 0.6; g.strokeStyle = alpha('#c4dea2', 0.75); g.stroke();
  batch(g, '#d9b9b4', puff, (k, u, v) => ell(u, v + 0.6, 2.7, 2.3)(k)); batch(g, '#efe3d6', puff, (k, u, v) => { for (const [i, j] of [[-1.3, -0.4], [0, -1.3], [1.3, -0.4], [0, 0.3]]) ell(u + i, v + j, 1)(k); });
}
function posy(g, R, x, y, c, n = 6) {                                  // a clump of garden flowers at the foot of the fence
  const b = [], f = []; for (let i = 0; i < 13; i++) b.push([x + (R() - 0.5) * 15, y + 3 + R() * 4, (R() - 0.5) * 1.5, 7 + R() * 6, 1.5]);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R(); f.push([x + cos(a) * (4 + R() * 6), y - 3 + sin(a) * (3 + R() * 3), 1.9 + R() * 0.7]); }
  batch(g, LAWN.dark, b.slice(0, 7), blade); batch(g, LAWN.lo, b.slice(7), blade);
  batch(g, mix(c, '#4a3a4a', 0.4), f, (k, u, v, r) => ell(u + 0.4, v + 0.9, r * 1.2)(k)); batch(g, c, f, (k, u, v, r) => { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + u; ell(u + cos(a) * r * 0.66, v + sin(a) * r * 0.66, r * 0.55)(k); } }); batch(g, mix(c, '#fff3cf', 0.65), f, (k, u, v, r) => ell(u, v, r * 0.42)(k));
}
// Pickets fold outwards on every side, as if the garden were an open box seen from above.
// Local frame: along +x, tips to -y, foot on y = 0. sun = where the shadow of a tip lands.
function fence(g, R, len, H, gaps, sun) {
  const P = [], open = (u) => gaps.some(([a, b]) => u > a && u < b);
  for (let u = 7; u < len; u += 15.6) if (!open(u)) P.push([u + (R() - 0.5) * 1.2, H * (0.94 + R() * 0.12), (R() - 0.5) * 1.6]);
  if (sun) batch(g, alpha(LAWN.dark, 0.34), P, (k, u, h) => poly(u - 5, 0, u + 5, 0, u + 5 + sun[0] * 0.75, sun[1] * 0.75, u + sun[0], sun[1], u - 5 + sun[0] * 0.75, sun[1] * 0.75)(k));
  g.fillStyle = '#b9a987'; let from = 0;
  for (const [a, b] of [...gaps, [len, len]]) { for (const y of [0.34, 0.68]) g.fillRect(from, -H * y - 1.5, a - from, 3); from = b; }
  const pk = (k, u, h, l) => poly(u - 5.2, 1, u - 5.2 + l, -h + 4.6, u + l, -h, u + 5.2 + l, -h + 4.6, u + 5.2, 1)(k);
  batch(g, '#e3d8bf', P, pk); batch(g, '#cdbf9f', P, (k, u, h, l) => poly(u + 1.8, 1, u + 1.8 + l, -h + 1.8, u + 5.2 + l, -h + 4.6, u + 5.2, 1)(k));
  g.beginPath(); for (const p of P) pk(g, ...p); g.lineWidth = 1.1; g.strokeStyle = '#8f8060'; g.stroke();
  const foot = []; for (let u = 0; u < len; u += 5) if (!open(u)) foot.push([u + R() * 4, 2 + R() * 2, (R() - 0.5) * 0.9, 5 + R() * 4, 1.4]);
  batch(g, LAWN.deep, foot, spike);
}
function gate(g) {                                                    // little arched garden gate in the top fence, foot on y = 0
  shade(g, poly(-24, 0, 24, 0, 33, 11, -15, 11), 0, 0, 0.3, LAWN.dark);
  for (const y of [-4.4, -9.6]) line(g, (p) => { p.moveTo(-24, y); p.lineTo(24, y); }, 3, '#8c6b44');
  for (let i = -3; i <= 3; i++) { const h = 15.6 - i * i * 0.55, x = i * 6.9; soft(g, (p) => { p.moveTo(x - 2.7, 1); p.lineTo(x - 2.7, -h + 2.4); p.quadraticCurveTo(x, -h - 2, x + 2.7, -h + 2.4); p.lineTo(x + 2.7, 1); p.closePath(); }, '#cfa873', '#80603a', { w: 1, rim: 0 }); }
  line(g, (p) => { p.moveTo(18, -7); p.lineTo(22, -7); }, 2.4, '#5b5a55');
  for (const s of [-1, 1]) { soft(g, rrect(s * 28.5 - 4.4, -17, 8.8, 19, 1.5), '#e3d8bf', '#8f8060'); g.fillStyle = '#cdbf9f'; g.fillRect(s * 28.5 + 1, -14, 2.8, 15); soft(g, ell(s * 28.5, -17, 5.6, 3.6), '#ede4d0', '#8f8060'); }
}
function slab(g, R, x, y, rx, ry) {                                   // stepping stone: a flat broken slab half swallowed by the lawn, never a neat circle
  const p = facet(rnd(3 + ((x * 7 + y * 3) | 0)), rx, ry, 6, 4, 0.09);
  at(g, x, y, (R() - 0.5) * 0.5, 1, (k) => {
    shade(k, p, 0.8, 2.4, 1, '#73845a'); shape(k, p, '#b1b699', { ink: '#8a936e', w: 1, rim: 0 });
    const a = R() * TAU; line(k, (q) => { q.moveTo(cos(a) * rx * 0.86, sin(a) * ry * 0.86); q.lineTo(cos(a + 0.5) * rx * 0.3, sin(a + 0.5) * ry * 0.3); q.lineTo(cos(a + 2.4) * rx * 0.42, sin(a + 2.4) * ry * 0.42); q.moveTo(cos(a + 0.5) * rx * 0.3, sin(a + 0.5) * ry * 0.3); q.lineTo(cos(a - 1.7) * rx * 0.8, sin(a - 1.7) * ry * 0.8); }, 0.8, alpha('#7a8463', 0.8));
    const f = []; for (let i = 0; i < 9; i++) f.push([(R() - 0.5) * rx * 1.3, (R() - 0.5) * ry * 1.2, 0.7 + R() * 1.2]); batch(k, alpha('#c9ccb4', 0.8), f.slice(0, 5), (q, u, v, r) => ell(u, v, r * 1.5, r)(q)); batch(k, alpha('#8fa069', 0.7), f.slice(5), (q, u, v, r) => ell(u, v, r * 1.4, r)(q));
  });
  const t = []; for (let i = 0; i < 9; i++) { const b = R() * TAU; t.push([x + cos(b) * rx, y + sin(b) * ry + 2.6, 4 + R() * 3, (R() - 0.5) * 0.7]); }
  batch(g, LAWN.lo, t.slice(0, 5), tuft); batch(g, '#8fb75f', t.slice(5), tuft);
}
function pool(g, R, x, y) {                                            // the gnome is off duty: air bed, shades and swimming trunks
  at(g, x, y, 0, 1, (k) => {
    paint(k, alpha(LAWN.dark, 0.3), blob(rnd(5), 2, 3, 63, 62, 14, 0.05));                                                      // wet, trampled grass
    shade(k, ell(0, 0, 55), 6, 8, 0.32, LAWN.dark);
    shape(k, ell(0, 0, 55), '#d27f6d', { ink: '#85463f', w: 1.8, rim: 0.16, rimW: 3.4, clip: (q) => { q.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; q.moveTo(0, 0); q.arc(0, 0, 60, a, a + TAU / 18); q.closePath(); } q.fillStyle = '#ead9bb'; q.fill(); } });
    line(k, (p) => { p.arc(0, 0, 49.5, 3.3, 4.9); p.moveTo(49.5 * cos(5.1), 49.5 * sin(5.1)); p.arc(0, 0, 49.5, 5.1, 5.3); }, 3.2, 'rgba(255,253,240,.5)');
    const w = k.createLinearGradient(-30, -36, 30, 38); w.addColorStop(0, '#5fa9b8'); w.addColorStop(1, '#8ccfce');
    shape(k, ell(0, 0, 42.5), w, { ink: '#3f7684', w: 2.2, rim: 0, clip: (q) => {
      q.fillStyle = alpha('#2d6c80', 0.4); q.beginPath(); q.arc(0, 0, 44, 0, TAU); q.arc(4.5, 6, 41, 0, TAU, true); q.fill('evenodd');
      q.beginPath(); for (let i = 0; i < 17; i++) { const a = R() * TAU, d = 8 + R() * 29, u = cos(a) * d, v = sin(a) * d, l = 4 + R() * 7; q.moveTo(u - l, v); q.quadraticCurveTo(u - l / 2, v - 3, u, v); q.quadraticCurveTo(u + l / 2, v + 3, u + l, v); } q.strokeStyle = 'rgba(236,252,244,.4)'; q.lineWidth = 1.5; q.stroke();
    } });
    at(k, -9, 1, -0.16, 1, (q) => {
      const skin = '#e2ad88', ink = '#6b3f38', bed = rrect(-14, -23, 28, 50, 7);
      shade(q, bed, 3.5, 5, 0.32, '#1f5568'); soft(q, bed, '#e0b45c', '#8a6532', { w: 1.6, clip: (c) => { c.fillStyle = '#eedfb9'; for (let i = 0; i < 4; i++) c.fillRect(-15, -11 + i * 11, 30, 5); } }); soft(q, rrect(-12.5, -21.5, 25, 9, 4), '#eedfb9', '#8a6532', { w: 1 });
      for (const s of [-1, 1]) { pen(q, (p) => { p.moveTo(s * 3.4, 13); p.lineTo(s * 4.4, 19); }, 3, skin, ink); soft(q, ell(s * 5, 21, 2.6, 3, s * 0.4), skin, ink, { w: 1, rim: 0 }); pen(q, (p) => { p.moveTo(s * 6, 0); p.quadraticCurveTo(s * 13, -3, s * 6, -9); }, 2.8, skin, ink); }
      soft(q, loop(0, -3, 6.6, 0, 7.6, 7, 6, 13, 0, 14, -6, 13, -7.6, 7, -6.6, 0), skin, ink, { w: 1.2 });
      soft(q, (p) => { p.moveTo(-7.4, 8); p.quadraticCurveTo(0, 10.4, 7.4, 8); p.lineTo(6.8, 15.4); p.lineTo(1, 15); p.lineTo(0, 13); p.lineTo(-1, 15); p.lineTo(-6.8, 15.4); p.closePath(); }, '#4d8f8c', '#2f5a5c', { w: 1.1 }); batch(q, '#dfe9d3', [[-4, 11.6], [0, 11.4], [4, 11.6]], (c, u, v) => ell(u, v, 0.9)(c));
      gnomeHead(q, skin, ink, '#d98573');
    });
    at(k, 22, 11, 0.25, 1, (b) => {                                                                                         // toy sailing boat
      shade(b, loop(-10, 0, 0, -5, 11, 0, 0, 5), 2, 3, 0.3, '#1f5568'); soft(b, loop(-10, 0, -8, -4, 2, -5, 12, 0, 2, 5, -8, 4), '#c56a58', '#743a34', { w: 1.3 });
      soft(b, poly(-1, -1, -2, -15, 9, -2), '#efe6d2', '#8f8272', { w: 1.1 }); line(b, (p) => { p.moveTo(-2, 1); p.lineTo(-2.4, -16); }, 1.4, '#7a5a3c');
    });
    batch(k, 'rgba(240,253,247,.8)', [[-27, 24, 2.4], [18, -26, 1.9], [27, -14, 1.3], [4, 34, 1.6]], (q, u, v, r) => star(u, v, 4, r * 1.9, r * 0.55, 0.3)(q));
  });
}
function hose(g) {                                                    // tap, a tidy coil, and a nozzle that somebody left dripping
  const c = '#5f927c', ink = '#3f6552', t = (p) => tube(g, p, c, 3.5, { ink, w: 2, hi: 1 });
  paint(g, alpha(LAWN.dark, 0.3), blob(rnd(9), 108, 226, 15, 7, 8, 0.2)); shade(g, ell(42, 230, 27), 2, 3, 0.2);
  t((p) => { p.moveTo(20, 187); p.bezierCurveTo(34, 184, 66, 198, 67, 226); });
  t((p) => p.ellipse(42, 229, 25, 24, 0, -0.1, TAU - 0.6)); t((p) => p.ellipse(41, 230, 19.5, 18.5, 0, 0.4, TAU + 0.1)); t((p) => p.ellipse(42.5, 229, 14, 13, 0, 1.4, TAU + 1));
  t((p) => { p.moveTo(56, 242); p.bezierCurveTo(70, 252, 74, 224, 90, 226); });
  soft(g, poly(88, 222.6, 98, 221.4, 98, 230.4, 88, 229.4), '#c8a24e', '#7c5f28', { w: 1.2 }); soft(g, rrect(97, 220, 4, 11.4, 1.4), '#ad8740', '#7c5f28', { w: 1.1 });
  batch(g, '#a5d5d3', [[106, 226, 2], [111, 223.6, 1.4], [112, 229, 1.7], [117, 226, 1.1]], (k, x, y, r) => ell(x, y, r * 1.2, r)(k));
  soft(g, rrect(9, 172, 9, 27, 2), '#a5855c', '#6b5236'); pen(g, (p) => { p.moveTo(14, 180); p.lineTo(20, 180); p.lineTo(20, 186); }, 3, '#c8a24e', '#7c5f28'); line(g, (p) => { p.moveTo(11, 175.6); p.lineTo(18, 175.6); }, 3, '#b9574c');
}
function rake(g, R) {                                                  // the rake in the grass, tines up. Everybody knows how this ends
  const cut = []; for (let i = 0; i < 110; i++) { const a = R() * TAU, d = sqrt(R()); cut.push([607 + cos(a) * 25 * d, 258 + sin(a) * 14 * d, (R() - 0.5) * 3, 5 + R() * 4, 0.9]); }
  shade(g, ell(608, 259, 26, 15), 2, 4, 0.24, LAWN.dark); paint(g, '#9dba66', blob(R, 607, 257, 26, 14, 12, 0.12));
  batch(g, '#7ea250', cut.filter((_, i) => i % 3 === 0), spike); batch(g, '#c0d387', cut.filter((_, i) => i % 3), spike);
  at(g, 566, 229, -0.62, 1, (k) => {
    shade(k, rrect(0, -2, 90, 4, 2), 2, 3, 0.26, LAWN.dark);
    line(k, (p) => { for (let i = -4; i <= 4; i++) { p.moveTo(-1, i * 3.6); p.quadraticCurveTo(-8, i * 3.9, -9, i * 3.9 + 1); } }, 1.7, '#67706a');
    soft(k, rrect(-3, -17, 5, 34, 2), '#98a29a', '#5b645e', { w: 1.1 }); soft(k, rrect(0, -2.3, 92, 4.6, 2.2), '#bd9661', '#79593a', { w: 1.2 });
  });
}
function racket(g) {                                                  // badminton after breakfast
  at(g, 47, 507, -0.5, 1, (k) => {
    shade(k, ell(20, 0, 19, 14.5), 2, 3, 0.2, LAWN.dark);
    k.save(); k.beginPath(); ell(20, 0, 18, 13.5)(k); k.clip(); k.strokeStyle = 'rgba(243,238,220,.75)'; k.lineWidth = 0.8; k.beginPath(); for (let i = -4; i < 5; i++) { k.moveTo(20 + i * 4, -15); k.lineTo(20 + i * 4, 15); k.moveTo(0, i * 4); k.lineTo(40, i * 4); } k.stroke(); k.restore();
    pen(k, ell(20, 0, 18.5, 14), 2.2, '#cf8a6b', '#7c4a3f', 1.8); pen(k, (p) => { p.moveTo(1, 0); p.lineTo(-16, 0); }, 1.6, '#b7ad97', '#5d5548', 2); soft(k, rrect(-36, -3, 21, 6, 2.4), '#5e7f8c', '#38505c', { w: 1.1 });
  });
  at(g, 100, 489, 0.5, 1, (k) => { shade(k, poly(0, -5, 12, -7, 12, 7, 0, 5), 1, 2, 0.24, LAWN.dark); soft(k, poly(0, -3.4, 12, -7, 11, 0, 12, 7, 0, 3.4), '#efe9da', '#9a917c', { w: 1.1, rim: 0 }); line(k, (p) => { p.moveTo(1, -1.4); p.lineTo(11, -3.4); p.moveTo(1, 1.4); p.lineTo(11, 3.4); p.moveTo(6, -5); p.lineTo(6, 5); }, 0.8, '#b3a98f'); soft(k, ell(-1.6, 0, 3.4), '#c56a58', '#743a34', { w: 1.1 }); });
}
function lolly(g) {                                                   // a dropped ice lolly, and the ants who cannot believe their luck
  paint(g, alpha('#d98a78', 0.55), blob(rnd(4), 591, 498, 15, 10, 9, 0.2));
  at(g, 592, 494, 0.7, 1, (k) => { shade(k, rrect(-8, -11, 16, 24, 7), 2, 3, 0.2, LAWN.dark); soft(k, rrect(-2.2, 9, 4.4, 14, 2), '#d9bd8a', '#8f7147', { w: 1 }); soft(k, rrect(-8, -13, 16, 24, 7), '#d97f6f', '#8b433f', { w: 1.3, clip: (q) => { q.fillStyle = '#e6bd6b'; q.fillRect(-9, -2, 18, 6); q.fillStyle = '#e8dcc0'; q.fillRect(-9, 4, 18, 8); } }); line(k, (p) => { p.moveTo(-4, -7); p.lineTo(-4, -3); }, 1.8, 'rgba(255,253,240,.6)'); });
  const ants = []; for (let i = 0; i < 11; i++) { const t = i / 10; ants.push([605 + t * 24, 505 + sin(t * 5) * 7 + t * 17]); }
  batch(g, '#4d3b31', ants, (k, x, y) => { ell(x, y, 1.1, 0.8)(k); ell(x + 1.7, y + 0.5, 0.8)(k); }); batch(g, '#e6bd6b', ants.filter((_, i) => i % 3 === 0), (k, x, y) => ell(x + 0.4, y - 1.4, 1)(k));
}
function paper(g) {                                                   // the morning paper, thrown over the gate
  at(g, 405, 58, 0.24, 1, (k) => {
    shade(k, rrect(-17, -13, 34, 27, 1), 2, 3.4, 0.28, LAWN.dark);
    soft(k, poly(-17, -11, 18, -14, 18, 12, -16, 14), '#cfc7b1', '#8d846e', { w: 1, rim: 0 }); soft(k, poly(-18, -13, 16, -13, 17, 12, -18, 12), '#e6dfcb', '#8d846e', { w: 1, rim: 0.05 });
    line(k, (p) => { p.moveTo(-14, -8.6); p.lineTo(12, -8.6); }, 3, '#6f6a5e'); k.fillStyle = '#a9b09a'; k.fillRect(-14, -4.6, 13, 9.6); paint(k, '#6b5a48', ell(-7.5, 1.6, 4.2, 2.2));
    line(k, (p) => { for (let i = 0; i < 5; i++) { p.moveTo(2, -4 + i * 2.7); p.lineTo(13 - (i % 3) * 2, -4 + i * 2.7); } p.moveTo(-14, 8.4); p.lineTo(-2, 8.4); }, 0.9, '#a29a86');
  });
}
function picnic(g) {
  at(g, 39, 764, 0.35, 1, (k) => {
    const red = '#5d2f2f', sh = (p) => shade(k, p, 2, 3, 0.2, red);
    shade(k, rrect(-58, -52, 116, 104, 3), 3, 5, 0.3, LAWN.dark);
    shape(k, rrect(-58, -52, 116, 104, 3), '#e6d8bd', { ink: '#8e5a4e', w: 1.3, rim: 0.08, rimW: 2.4, clip: (q) => { q.fillStyle = alpha('#c0584f', 0.44); for (let i = 0; i < 6; i++) { q.fillRect(-58 + i * 21, -60, 10.5, 120); q.fillRect(-60, -52 + i * 21, 120, 10.5); } } });
    sh(ell(-8, -17, 20)); soft(k, ell(-8, -17, 20), '#dfe3dc', '#7f8a86', { w: 1.2 }); soft(k, ell(-8, -17, 14.5), '#eef0e8', '#b4bcb6', { w: 0.8, rim: 0 });                                                      // plate, toast, egg
    at(k, -11, -16, -0.3, 1, (t) => { soft(t, loop(-9, 8, -9.4, -4, -8, -9, 0, -8, 8, -9, 9.4, -4, 9, 8, 0, 9), '#cf9a5a', '#80552c', { w: 1.2 }); soft(t, blob(rnd(3), 0, 0, 6.8, 6, 8, 0.14), '#f3ecda', '#c9bfa5', { w: 0.7, rim: 0 }); soft(t, ell(0.6, 0, 3.2), '#e5ac3f', '#b57f2b', { w: 0.7, rim: 0, hi: [-0.4, -1, 1, 0.7, 0, 0.7] }); });
    sh(ell(31, -29, 9.5)); pen(k, (p) => p.arc(40, -31, 4.6, -1.8, 1.8), 1.8, '#7fa3a8', '#3e5b66', 2.2); soft(k, ell(31, -29, 9.5), '#7fa3a8', '#3e5b66', { w: 1.2 }); soft(k, ell(31, -29, 6.8), '#6d4a35', '#3e5b66', { w: 0.8, rim: 0 }); line(k, (p) => p.arc(31, -29, 4.4, 2.9, 4.6), 1.3, 'rgba(255,240,214,.5)');   // cocoa
    sh(rrect(16, -2, 17, 17, 4)); soft(k, rrect(16, -3, 17, 17, 5), '#b5475a', '#6b2836', { w: 1.2 }); soft(k, rrect(17.6, -6, 14, 8, 2), '#e6d8bd', '#8a7a5c', { w: 1 });                                                   // jam
    pen(k, (p) => { p.moveTo(-34, -32); p.lineTo(-37, -4); }, 1.5, '#cfd6d0', '#6f7a76', 1.5);
    for (const [x, y, r] of [[2, 17, 0.4], [-9, 21, -0.5]]) at(k, x, y, r, 1, (t) => { shade(t, ell(0, 0, 4.6), 1, 2, 0.2, red); soft(t, loop(0, 6, -5, -1, -3, -4, 0, -3.4, 3, -4, 5, -1), '#c4504c', '#742a2c', { w: 1 }); batch(t, '#7fa050', [[-2, -4], [0, -5], [2, -4]], (q, u, v) => ell(u, v, 1.4, 1.8)(q)); });   // strawberries
  });
}
function veg(g, R) {                                                  // vegetable bed tucked into the bottom right corner, rows run along the diagonal
  const frill = (r, n, a) => (k, x, y, q) => { ell(x, y, q * r * 0.82)(k); for (let i = 0; i < n; i++) { const b = a + x + (i / n) * TAU; ell(x + cos(b) * q * r * 0.72, y + sin(b) * q * r * 0.72, q * r * 0.33)(k); } };
  const lettuce = (k, L, c) => {                                      // loose ruffled leaves round a pale heart
    const ink = mix(c[0], '#2f3f26', 0.42);
    batch(k, alpha('#3a2718', 0.32), L, (q, x, y, r) => ell(x + 1.2, y + 2.8, r * 1.04)(q)); batch(k, ink, L, frill(1.12, 9, 0)); batch(k, c[0], L, frill(1, 9, 0));
    k.beginPath(); for (const [x, y, r] of L) for (let i = 0; i < 9; i++) { const b = x + (i / 9) * TAU; k.moveTo(x + cos(b) * r * 0.5, y + sin(b) * r * 0.5); k.lineTo(x + cos(b) * r * 0.9, y + sin(b) * r * 0.9); } k.lineWidth = 0.8; k.strokeStyle = alpha(c[2], 0.75); k.stroke();
    batch(k, mix(c[0], ink, 0.5), L, frill(0.7, 7, 0.5)); batch(k, c[1], L, frill(0.62, 7, 0.5)); batch(k, mix(c[1], ink, 0.35), L, frill(0.4, 5, 0.2)); batch(k, c[2], L, frill(0.34, 5, 0.2));
  };
  at(g, 640, 800, -TAU / 8, 1, (k) => {
    shade(k, rrect(-130, -110, 260, 20, 2), 0, -4, 0.2, LAWN.dark);
    k.fillStyle = '#86684a'; k.fillRect(-130, -104, 260, 110);
    for (let i = 0; i < 5; i++) { k.fillStyle = '#74573d'; k.fillRect(-130, -80 + i * 24, 260, 6); k.fillStyle = '#957556'; k.fillRect(-130, -98 + i * 24, 260, 5); }
    const cl = [], row = (n, d, x, y, r) => { const l = []; for (let i = -n; i <= n; i++) l.push([i * d + x, y, r]); return l; };
    for (let i = 0; i < 80; i++) cl.push([(R() - 0.5) * 220, -100 + R() * 100, 0.8 + R() * 1.4]); batch(k, '#a28262', cl.slice(0, 40), (q, x, y, r) => ell(x, y, r, r * 0.8)(q)); batch(k, '#69503a', cl.slice(40), (q, x, y, r) => ell(x, y, r, r * 0.8)(q));
    soft(k, rrect(-140, -110, 280, 8, 1), '#b3946a', '#6f5636', { w: 1.2 }); line(k, (p) => { for (const x of [-72, 6, 76]) { p.moveTo(x, -109); p.lineTo(x, -103); } p.moveTo(-60, -106); p.lineTo(-20, -106.6); p.moveTo(20, -105.6); p.lineTo(58, -106); }, 0.9, '#8a6d47');
    lettuce(k, [...row(3, 25, 3, -90, 10.4), [1, -17, 9.5]], ['#80a656', '#9dbf6b', '#c4d997']); lettuce(k, row(1, 25, -2, -42, 10.2), ['#74927b', '#90ae92', '#b7ccae']);
    batch(k, '#86684a', [[-31, -94, 4], [-28, -98.6, 3.4], [-32, -89, 2.6]], (q, x, y, r) => ell(x, y, r)(q));                     // somebody had breakfast already
    const C = row(3, 19, 6, -65, 0).filter((_, i) => i !== 4), b = []; for (const [x, y] of C) for (let i = 0; i < 9; i++) b.push([x, y, -1.3 + i * 0.32 + (R() - 0.5) * 0.2, 11 + R() * 3, 1.4]);
    batch(k, '#7d4d22', C, (q, x, y) => ell(x, y + 1, 4.6, 4)(q)); batch(k, '#d08a45', C, (q, x, y) => ell(x, y + 1, 3.8, 3.2)(q)); batch(k, '#5f8443', b, blade); batch(k, '#8bad5c', b, (q, u, v, a, h, w) => blade(q, u, v - 0.5, a + 0.12, h * 0.75, w * 0.7));
    soft(k, ell(25, -65, 4.6, 3.8), '#4b3426', '#5f4630', { w: 1.4, rim: 0 }); batch(k, '#a28262', [[31, -62, 1.6], [19, -61, 1.4], [28, -59.4, 1.1]], (q, x, y, r) => ell(x, y, r)(q));          // and one carrot short
  });
}
function washing(g) {                                                 // shadows of the washing line: shirt, socks, shorts, towel and the gnome's spare hats
  const c = alpha('#35593a', 0.17), hang = (x, y, s, fn) => { g.save(); g.transform(s, 0, 0.32 * s, 0.94 * s, x, y); fn(g); g.closePath(); g.restore(); };
  g.beginPath();
  hang(172, 571, 1.12, (p) => { p.moveTo(0, 0); p.lineTo(8, -2); p.quadraticCurveTo(15, 6, 22, -2); p.lineTo(30, 0); p.quadraticCurveTo(38, 4, 43, 12); p.lineTo(35, 21); p.lineTo(29.5, 16); p.lineTo(30, 44); p.quadraticCurveTo(15, 47, 0, 44); p.lineTo(0.5, 16); p.lineTo(-5, 21); p.lineTo(-13, 12); p.quadraticCurveTo(-8, 4, 0, 0); });
  for (const x of [250, 270]) hang(x, 584, 1.12, (p) => { p.moveTo(0, 0); p.lineTo(10, 0); p.lineTo(10, 17); p.quadraticCurveTo(11, 22, 18, 25); p.quadraticCurveTo(22, 29, 18, 33); p.quadraticCurveTo(5, 35, 0, 26); });
  hang(311, 588, 1.12, (p) => { p.moveTo(0, 0); p.lineTo(32, 0); p.lineTo(37, 29); p.lineTo(21, 31); p.lineTo(16, 13); p.lineTo(11, 31); p.lineTo(-5, 29); });
  for (const [x, y, s] of [[366, 588, 1.1], [392, 586, 0.8]]) hang(x, y, s, (p) => { p.moveTo(-2, 0); p.lineTo(18, 0); p.lineTo(17, 5); p.quadraticCurveTo(14, 20, 18, 34); p.quadraticCurveTo(3, 24, -1, 5); });
  hang(424, 583, 1.1, (p) => { p.moveTo(0, 0); p.lineTo(40, -6); p.lineTo(43, 30); p.quadraticCurveTo(22, 40, 3, 36); });
  g.fillStyle = c; g.fill(); line(g, (p) => { p.moveTo(134, 556); p.quadraticCurveTo(320, 612, 516, 560); }, 1.3, alpha('#35593a', 0.22));
}

export const backyard = {
  ground(g, geo, W, H) {
    const S = survey(geo), R = rnd(7);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.lineCap = g.lineJoin = 'round';
    lawn(g, S, R, W, H);
    verge(g, R, W, H, 24, 60, LAWN.mid, 10); verge(g, R, W, H, 13, 40, LAWN.deep, 10);
    clover(g, R, [[185, 108, 25, 14, 20], [470, 152, 21, 12, 16], [176, 392, 21, 15, 18], [456, 312, 19, 12, 14], [452, 660, 24, 12, 18], [212, 668, 20, 10, 13], [606, 336, 14, 21, 16], [37, 392, 13, 21, 16], [35, 604, 14, 19, 16], [606, 598, 13, 15, 12]]);
    washing(g);
    trail(g, geo, S, R, { rim: '#6e6a38', edge: '#c6a570', mid: '#d5b985', top: '#dec697', lit: '#efdcb4', stones: ['#b9a98a', '#d9cdb2', '#a39073'] });
    turf(g, S, R);
    g.save(); g.translate(0, 21); fence(g, R, W, 19, [[50, 126], [285, 355], [514, 590]], [9, 12]); g.restore();
    g.save(); g.translate(12, H); g.rotate(-TAU / 4); fence(g, R, H, 13, [], [-9, 8]); g.restore();
    g.save(); g.translate(W - 12, 0); g.rotate(TAU / 4); fence(g, R, H, 13, []); g.restore();
    for (const x of [6, W - 6]) { soft(g, rrect(x - 8, -1, 16, 17, 3), '#e3d8bf', '#8f8060'); soft(g, rrect(x - 5, 1.6, 10, 10, 2), '#efe6d3', '#b9ab8a', { w: 0.9, rim: 0 }); }
    for (const [x, y, r] of [[136, 38, 1.75], [146, 24, 0.5], [500, 40, -1.35]]) at(g, x, y, r, 1, (k) => { const q = poly(-4.8, 9, -4.8, -6, 0, -10.5, 4.8, -6, 4.8, 9); shade(k, q, 1.6, 2.4, 0.3, LAWN.dark); soft(k, q, '#d9cdb1', '#8f8060', { w: 1.1 }); });      // pickets the worms knocked out
    at(g, 320, 21, 0, 1, gate);
    for (const [x, y, a, b] of [[321, 43, 16, 11], [308, 74, 15, 11.5], [327, 105, 16, 11], [311, 137, 15, 11.5], [328, 170, 16, 11], [313, 270, 15, 11]]) slab(g, R, x, y, a, b);
    for (const [x, y, c, n] of [[166, 31, '#c98fa8', 6], [214, 29, '#d9b45c', 5], [452, 30, '#a795c4', 6], [478, 32, '#c98fa8', 5], [25, 306, '#a795c4', 6], [24, 440, '#c98fa8', 6], [616, 432, '#d9b45c', 6], [617, 292, '#c98fa8', 5], [616, 150, '#a795c4', 6], [24, 146, '#d9b45c', 5], [24, 560, '#d9b45c', 5], [616, 548, '#a795c4', 5]]) posy(g, R, x, y, c, n);
    paper(g); hose(g); rake(g, R); racket(g); lolly(g); picnic(g); veg(g, R); pool(g, R, ...geo.map.blocks[0]);
    const D = []; for (const [x, y, s, n] of [[150, 66, 24, 6], [240, 52, 20, 5], [470, 60, 24, 6], [40, 112, 14, 4], [600, 122, 16, 5], [32, 340, 12, 4], [604, 386, 14, 4], [170, 298, 16, 4], [486, 420, 18, 5], [150, 612, 14, 4], [500, 556, 18, 4], [282, 676, 20, 4], [38, 652, 16, 4], [240, 782, 24, 4], [430, 784, 22, 4], [128, 222, 10, 3], [512, 222, 10, 3], [130, 498, 9, 2], [510, 498, 9, 3]]) for (let i = 0; i < n; i++) { const u = x + (R() - 0.5) * 2 * s, v = y + (R() - 0.5) * 1.4 * s; if (S.free(u, v, 7)) D.push([u, v, 2.5 + R() * 1.1]); }
    daisies(g, D);
    sunlight(g, W, H, '#ffeca4', '#2c483a');
    g.restore();
  },
  hole(g, o) {
    const R = rnd(21), f = o.t ? 1 : 0, t = [];
    heap(g, R, { a: '#b18a58', b: '#c9a472', ink: '#6b5134', shade: LAWN.dark }, 13); pit(g, 21, ['#8a5e3e', '#4e3026', '#251519']);
    line(g, (p) => p.arc(0, 0, 24, 0, TAU), 8.8, INK); line(g, (p) => p.arc(0, 0, 24, 0, TAU), 5.4, o.color);                                              // a hula hoop marks the lane
    g.save(); g.lineCap = 'butt'; g.lineWidth = 5.4; g.strokeStyle = mix(o.color, '#fffbe8', 0.7); g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + f * (TAU / 12); g.moveTo(cos(a) * 24, sin(a) * 24); g.arc(0, 0, 24, a, a + 0.27); } g.stroke(); g.restore();
    line(g, (p) => p.arc(0, 0, 25, 3.5, 4.5), 1.6, 'rgba(255,253,240,.7)');
    for (const [a, r, d] of [[0.5, 3.6, 25], [2.2, 3, 26], [3.7, 3.4, 27], [5.2, 2.6, 26]]) shape(g, blob(R, cos(a) * d, sin(a) * d - f * r * 0.5, r * 1.25, r, 7, 0.14), '#b18a58', { ink: '#6b5134', w: 1.3, rim: 0.1, rimW: 1.4 });
    for (const a of [0.9, 1.5, 2.6, 4.1, 5.7]) t.push([cos(a) * 31, sin(a) * 30 + 2, 6 + R() * 2, (R() - 0.5) * 0.6 + (f ? 0.18 : 0)]); batch(g, LAWN.lo, t, tuft);
  },
};

// ================================================================ SUNBURN DUNES
const SAND = { base: '#d3a16c', lit: '#efca95', hi: '#e2b681', lo: '#b98151', dusk: '#8f4f45', bone: '#eadaba', boneInk: '#9a7650' };
const WIND = -0.55;                                                  // ripples run along u, dunes lean over to +v: a frame turned by WIND round the middle
const swell = (u, v) => 8 * sin(u * 0.017 + v * 0.011) + 3.4 * sin(u * 0.047 - v * 0.02 + 1);
// long shadow of something standing in the sun: its outline swept away from the light
const cast = (g, path, len, a = 0.24) => { g.beginPath(); for (let d = 0; d <= len; d += 2.5) { g.save(); g.translate(d * 0.92, d * 0.42); path(g); g.restore(); } g.fillStyle = alpha(SAND.dusk, a); g.fill(); };
const lay = (g, path, a = 0.24) => { g.save(); g.transform(1, 0, -1.2, -0.5, 0, 0); paint(g, alpha(SAND.dusk, a), path); g.restore(); };        // the same for tall upright things: tipped over onto the sand
const solid = (g, path, fill, ink, w = 1.3) => { g.beginPath(); path(g); g.lineJoin = 'round'; g.lineWidth = w * 2; g.strokeStyle = ink; g.stroke(); g.fillStyle = fill; g.fill(); };                 // outline round a union of parts

function crest(g, u0, u1, v, h, bend) {                              // one dune: lit slope, sharp crest, slip face in shade
  const n = ceil((u1 - u0) / 15), P = []; for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; P.push([u, v + swell(u, v) + bend * sin((i / n) * PI), sin((i / n) * PI)]); }
  const band = (k, c) => { g.beginPath(); P.forEach(([u, y], i) => g[i ? 'lineTo' : 'moveTo'](u, y)); for (let i = n; i >= 0; i--) g.lineTo(P[i][0], P[i][1] + k * h * P[i][2]); g.fillStyle = c; g.fill(); };
  band(-0.9, alpha(SAND.lit, 0.2)); band(-0.42, alpha(SAND.lit, 0.26)); band(1, alpha(SAND.dusk, 0.09)); band(0.6, alpha(SAND.dusk, 0.09)); band(0.27, alpha(SAND.dusk, 0.1));
  g.beginPath(); wisp(g, P, 1.3); g.fillStyle = alpha('#fbe3b6', 0.8); g.fill();
}
function sands(g, S, R, W, H) {
  const k = g.createLinearGradient(0, 0, W * 0.8, H); k.addColorStop(0, '#dcae78'); k.addColorStop(1, '#c99461'); g.fillStyle = k; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) glow(g, R() * W, R() * H, 90 + R() * 80, i % 2 ? '#f2d29c' : '#b06a4a', 0.2);
  g.save(); g.translate(W / 2, H / 2); g.rotate(WIND);
  for (const c of [[-330, 90, -330, 50, -20], [40, 420, -262, 46, 14], [-420, -40, -196, 48, 10], [-60, 330, -128, 44, -16], [-330, 40, -52, 44, 12], [40, 460, 10, 48, -14], [-470, -70, 92, 50, -12], [-40, 330, 150, 48, 16], [-420, 60, 236, 50, 14], [30, 330, 292, 50, -12], [-260, 160, 372, 46, 10]]) crest(g, ...c);
  const rip = []; for (let v = -540; v < 540; v += 10.5) for (let u = -520 + R() * 90; u < 520;) {
    const l = 40 + R() * 84, m = u + l / 2, x = W / 2 + m * cos(WIND) - v * sin(WIND), y = H / 2 + m * sin(WIND) + v * cos(WIND);
    if (x > -20 && x < W + 20 && y > -20 && y < H + 20 && S.free(x, y, -6) && sin(m * 0.009 + v * 0.014) + sin(m * 0.015 - v * 0.011 + 2) > -0.5) { const n = ceil(l / 12), P = []; for (let i = 0; i <= n; i++) { const q = u + (l * i) / n; P.push([q, v + swell(q, v)]); } rip.push(P); }
    u += l + 10 + R() * 44;
  }
  g.beginPath(); for (const P of rip) wisp(g, P, 1.1, 0, -1.8); g.fillStyle = alpha(SAND.lit, 0.62); g.fill();
  g.beginPath(); for (const P of rip) wisp(g, P, 1.3); g.fillStyle = alpha(SAND.lo, 0.5); g.fill();
  g.restore();
}
function drifts(g, S, R) {                                            // sand blown over the rim of the path
  const D = [[], []]; for (const [x, y, nx, ny] of S.edge) if (R() < 0.05) D[R() < 0.5 ? 0 : 1].push([x + nx * 3.4, y + ny * 3.4, 9 + R() * 13, 2.6 + R() * 1.6, atan2(nx, -ny)]);
  D.forEach((l, i) => batch(g, ['#d8a973', '#cf9d69'][i], l, lens)); batch(g, alpha(SAND.lit, 0.8), D[0].concat(D[1]), (k, x, y, l, w, a) => lens(k, x - 0.6, y - 1.2, l * 0.8, 0.7, a));
}
function rock(g, R, x, y, rx, ry, h) {                                // layered sandstone: one outline stacked upwards, every layer its own stripe
  const p = facet(R, rx, ry, 7, 5, 0.12), C = ['#9a6148', '#b57a55', '#a56b4d', '#c48a60'];
  at(g, x, y, 0, 1, (k) => {
    cast(k, p, h * 2.6);
    for (const w of [1, 0]) for (let d = 0; d <= h; d += 2) { k.save(); k.translate(0, -d); k.beginPath(); p(k); if (w) { k.lineWidth = 2.6; k.strokeStyle = '#7a4a3a'; k.stroke(); } else { k.fillStyle = C[(d / 4) & 3]; k.fill(); } k.restore(); }
    k.translate(0, -h); shape(k, p, '#cc9466', { ink: '#8d5a43', w: 1, rim: 0, clip: (q) => { paint(q, '#d9a877', blob(R, -rx * 0.2, -ry * 0.24, rx * 0.72, ry * 0.62, 7, 0.14)); line(q, (c) => { c.moveTo(rx * 0.2, -ry); c.lineTo(rx * 0.34, -ry * 0.1); c.lineTo(rx * 0.1, ry * 0.4); c.moveTo(rx * 0.34, -ry * 0.1); c.lineTo(rx * 0.9, ry * 0.1); }, 1, alpha('#8d5a43', 0.7)); } });
  });
}
function cactus(g, R, x, y, s, m = 1) {                                // saguaro. m = -1 swaps the arms
  const p = (k) => { for (const [a, b, w, h, r] of [[-6, -42, 12, 44, 6], [m > 0 ? -15 : 0, -20, 15, 7.4, 3.6], [m > 0 ? -15.4 : 8, -32, 7.4, 19, 3.7], [m > 0 ? 0 : -14, -25, 14, 7.4, 3.6], [m > 0 ? 7 : -14.4, -38, 7.4, 20, 3.7]]) rrect(a, b, w, h, r)(k); };
  at(g, x, y, 0, s, (k) => {
    lay(k, p); solid(k, p, '#7f9d69', '#4c6546', 1.3);
    k.save(); k.beginPath(); p(k); k.clip(); k.fillStyle = alpha('#4c6546', 0.3); k.fillRect(2, -44, 5, 48); k.fillRect(m > 0 ? 11 : 12, -40, 5, 26); k.fillRect(m > 0 ? -11 : -10, -40, 4, 26);
    line(k, (q) => { q.moveTo(-3, -36); q.lineTo(-3, 0); q.moveTo(m * -12.6, -28); q.lineTo(m * -12.6, -17); q.moveTo(m * 9.6, -34); q.lineTo(m * 9.6, -23); }, 1.3, '#a9c08c'); k.restore();
    const t = []; for (let i = 0; i < 9; i++) t.push([(i % 3) * 4 - 4 + R(), -36 + i * 4 + R() * 2]); line(k, (q) => { for (const [u, v] of t) { q.moveTo(u, v); q.lineTo(u + 1.7, v - 1.5); } }, 0.8, '#dfe3bd');
    for (const [u, v, r] of [[0.6, -42.4, 3.3], [m * -11.6, -32.4, 2.4]]) { batch(k, '#b0566c', [0, 1, 2, 3, 4], (q, i) => ell(u + cos(i * 1.257) * r * 0.62 + 0.3, v + sin(i * 1.257) * r * 0.5 + 0.7, r * 0.6)(q)); k.beginPath(); for (let i = 0; i < 5; i++) ell(u + cos(i * 1.257) * r * 0.62, v + sin(i * 1.257) * r * 0.5, r * 0.5)(k); k.fillStyle = '#dd8d97'; k.fill(); paint(k, '#f0cf84', ell(u, v, r * 0.34)); }
    paint(k, '#d6a670', loop(-13, 4, -7, -2.6, 0, -1.4, 7, -3, 14, 3, 6, 6, -6, 6.4)); paint(k, alpha(SAND.lit, 0.8), loop(-11, 2.6, -6, -2, 0, -0.8, 7, -2.4, 11, 0.6, 4, 0.8, -4, 1));
  });
}
function prickly(g, x, y, s) {                                        // prickly pear, all ears
  const P = [[0, -8, 7, 9.6, 0], [-8, -20, 6, 8, -0.5], [7.6, -20, 6.2, 8.4, 0.45], [-3, -30, 4.6, 6.2, 0.1], [14.6, -30, 4.4, 6, 0.6]], p = (k) => { for (const e of P) ell(...e)(k); };
  at(g, x, y, 0, s, (k) => {
    lay(k, p); for (const e of P) soft(k, ell(...e), '#89a56c', '#4f6a47', { w: 1.2, rim: 0.12 }); const d = []; for (const [u, v, a, b] of P) for (const [i, j] of [[-0.4, -0.4], [0.35, -0.2], [-0.2, 0.3], [0.3, 0.45]]) d.push([u + i * a, v + j * b]);
    batch(k, '#dbe2b4', d, (q, u, v) => ell(u, v, 0.8)(q)); for (const [u, v] of [[-12, -27], [-4, -36.5], [18, -35], [11, -28]]) soft(k, ell(u, v, 2.2, 2.8), '#cf7284', '#80394c', { w: 0.9, rim: 0 }); paint(k, '#d6a670', loop(-9, 3, 0, -2, 9, 2, 4, 5, -5, 5));
  });
}
function palm(g, R, x, y, r, a0) {                                     // seen from straight above, a green star with coconuts
  const F = []; for (let i = 0; i < 8; i++) F.push([a0 + (i / 8) * TAU + (R() - 0.5) * 0.3, r * (0.86 + R() * 0.24)]);
  const frond = (k, a, l) => { const pt = (t, s) => { const b = a + t * t * 0.34, e = s * l * 0.19 * sin(PI * min(1, t * 0.86 + 0.12)); k.lineTo(cos(b) * l * t - sin(b) * e, sin(b) * l * t + cos(b) * e); }; k.moveTo(0, 0); for (let i = 1; i < 15; i++) pt(i / 15, i % 2 ? 1 : 0.5); pt(1, 0); for (let i = 14; i > 0; i--) pt(i / 15, i % 2 ? -1 : -0.5); k.closePath(); };
  at(g, x, y, 0, 1, (k) => {
    k.save(); k.translate(r * 0.72, r * 0.36); batch(k, alpha(SAND.dusk, 0.26), F, frond); k.restore();
    for (const j of [1, 0]) { const L = F.filter((_, i) => i % 2 === j); g.beginPath(); for (const f of L) frond(k, ...f); k.lineWidth = 2; k.lineJoin = 'round'; k.strokeStyle = '#4d6a43'; k.stroke(); k.fillStyle = j ? '#6f9355' : '#89ab62'; k.fill(); }
    line(k, (q) => { for (const [a, l] of F) { q.moveTo(cos(a) * 4, sin(a) * 4); q.quadraticCurveTo(cos(a + 0.05) * l * 0.5, sin(a + 0.05) * l * 0.5, cos(a + 0.3) * l * 0.9, sin(a + 0.3) * l * 0.9); } }, 0.9, '#b9ce8b');
    for (const [u, v] of [[-2.6, 1.4], [2.4, 2], [0.2, -2.8]]) soft(k, ell(u, v, 2.9), '#93643f', '#553420', { w: 1, rim: 0, hi: [u - 0.8, v - 0.9, 0.9, 0.7, 0, 0.5] });
  });
}
function scrub(g, R, list) {                                          // tufts of dry grass that hang on anyway
  const a = [], b = [], s = []; for (const [x, y, r] of list) { s.push([x + r * 0.5, y + r * 0.24, r * 0.95, r * 0.3, 0.42]); for (let i = 0; i < 9; i++) (i % 2 ? a : b).push([x + (i - 4) * r * 0.11, y + R() * 1.5, (i - 4) * 0.23 + (R() - 0.5) * 0.24, r * (0.75 + R() * 0.45), r * 0.075]); }
  batch(g, alpha(SAND.dusk, 0.2), s, (k, ...e) => ell(...e)(k)); batch(g, '#9c8148', a, blade); batch(g, '#c4a765', b, blade);
}
function oasis(g, R) {
  const W = loop(560, 40, 572, 20, 598, 16, 626, 22, 638, 44, 626, 64, 600, 70, 574, 62);
  paint(g, alpha('#8a5a3e', 0.3), blob(rnd(6), 600, 45, 58, 43, 13, 0.07)); paint(g, '#a3a560', blob(rnd(8), 600, 44, 49, 35, 14, 0.06));
  const k = g.createLinearGradient(566, 14, 628, 70); k.addColorStop(0, '#559a9c'); k.addColorStop(1, '#83c6b9');
  shape(g, W, k, { ink: '#3f7271', w: 1.8, rim: 0, clip: (q) => { q.beginPath(); q.rect(540, 0, 100, 90); q.save(); q.translate(4, 6); W(q); q.restore(); q.fillStyle = alpha('#2c6470', 0.34); q.fill('evenodd'); line(q, (p) => { for (const [x, y, l] of [[590, 34, 9], [614, 40, 8], [600, 56, 10], [582, 48, 6], [622, 54, 6]]) { p.moveTo(x - l, y); p.quadraticCurveTo(x - l / 2, y - 3, x, y); p.quadraticCurveTo(x + l / 2, y + 3, x + l, y); } }, 1.5, 'rgba(236,252,244,.45)'); } });
  for (const [x, y, r, a] of [[584, 57, 5.4, 0.4], [594, 61, 4, 2], [622, 30, 5, 3.6]]) { shade(g, ell(x, y, r, r * 0.8), 1, 2, 0.3, '#1f5568'); soft(g, (p) => { p.moveTo(x, y); p.ellipse(x, y, r, r * 0.8, 0, a, a + 5.5); p.closePath(); }, '#86a862', '#4f6f46', { w: 1, rim: 0 }); }
  batch(g, '#e6a9ad', [0, 1, 2, 3, 4], (q, i) => ell(584 + cos(i * 1.257) * 1.9, 55.4 + sin(i * 1.257) * 1.6, 1.5)(q)); paint(g, '#f2dc9c', ell(584, 55.4, 1.1));
  const t = [[], []]; for (let i = 0; i < 54; i++) { const a = R() * TAU; if (sin(a) > -0.2 || R() < 0.5) t[i & 1].push([600 + cos(a) * (43 + R() * 6), 44 + sin(a) * (30 + R() * 5) + 3, (R() - 0.5) * 0.9, 7 + R() * 6, 1.5]); }
  batch(g, '#6f8a4a', t[0], blade); batch(g, '#93a95c', t[1], blade);
  palm(g, R, 532, 22, 30, 0.2); palm(g, R, 640, 92, 27, 1.1);
}
function sunbather(g, R) {                                             // the gnome again. He was told to put sun cream on
  at(g, 612, 152, 0.08, 1, (k) => {
    const m = loop(-14, 4, -12, -9, 0, -13, 12, -9, 14, 4, 11, 20, 0, 25, -11, 20), burnt = '#dc7a66', ink = '#7a3a38';
    cast(k, m, 9, 0.22); for (const s of [-1, 1]) soft(k, ell(s * 4.6, 25, 3, 4, s * 0.25), burnt, ink, { w: 1.1, rim: 0 });
    soft(k, m, '#dcae79', '#a46f49', { w: 1.2, rim: 0.12, hi: [-3, 4, 7, 9, 0.1, 0.22] }); line(k, (p) => { p.moveTo(-6, 10); p.quadraticCurveTo(-2, 12, 1, 10); p.moveTo(3, 15); p.quadraticCurveTo(6, 16.6, 8, 14.6); p.moveTo(-7, 17); p.quadraticCurveTo(-4, 19, -2, 17.6); }, 1, alpha('#a46f49', 0.7));
    at(k, 0, -6, 0, 1, (h) => gnomeHead(h, burnt, ink, '#c94f4a'));
  });
  at(g, 592, 118, -0.5, 1, (k) => { const p = rrect(-4.6, -8, 9.2, 17, 2.4); cast(k, p, 6, 0.2); soft(k, rrect(-2.4, -12, 4.8, 5, 1.2), '#e8dcc0', '#8f7a56', { w: 1, rim: 0 }); soft(k, p, '#dba64e', '#8a5f2a', { w: 1.2 }); paint(k, '#f3e6c4', ell(0, 1.4, 3.1)); batch(k, '#d9784f', [0], (q) => star(0, 1.4, 8, 2.9, 1.5)(q)); });
}
function signpost(g) {                                                // half swallowed by the last storm
  at(g, 38, 172, -0.11, 1, (k) => {
    const A = poly(-13, -62, 27, -63, 37, -55.5, 27, -48, -13, -48), B = poly(13, -44, -17, -44, -27, -37.5, -17, -31, 14, -31, 10, -35.6, 16, -39), pole = rrect(-3.2, -68, 6.4, 70, 1.6), ink = '#6d4a30';
    lay(k, (p) => { A(p); poly(16, -39, 10, -35.6, 14, -31, -17, -31, -27, -37.5, -17, -44, 13, -44)(p); pole(p); }, 0.26);
    soft(k, pole, '#a07850', ink); soft(k, B, '#b0875a', ink); soft(k, A, '#c29b6b', ink); line(k, (p) => { p.moveTo(-9, -58.6); p.lineTo(4, -58.8); p.moveTo(-9, -51.4); p.lineTo(12, -51.6); p.moveTo(-14, -34); p.lineTo(4, -34); p.moveTo(-20, -40.6); p.lineTo(-10, -40.6); }, 0.9, '#94703f');
    soft(k, ell(19, -55.6, 5, 3.9, 0.1), '#f1e6cb', '#7d6240', { w: 1, rim: 0 }); batch(k, '#ecd9a8', [0], (q) => star(-7, -37.6, 8, 4.6, 2.5)(q)); for (const [x, y] of [[0, -60], [0, -50.6], [0, -41.6]]) paint(k, '#5b4a3c', ell(x, y, 1));
    paint(k, '#d7a873', loop(-22, 6, -13, -4, -4, -9, 6, -7, 15, -1, 26, 6, 8, 9, -8, 9)); paint(k, alpha(SAND.lit, 0.85), loop(-19, 4.6, -12, -3.2, -4, -8, 5, -6, 10, -2, 0, -2.6, -8, 0));
  });
}
function dig(g, R) {                                                  // somebody found a fossil, somebody went for lunch
  at(g, 588, 660, -0.1, 1, (k) => {
    const b = (path, w) => pen(k, path, w, SAND.bone, SAND.boneInk, 1.6);
    shape(k, rrect(-44, -31, 88, 62, 5), '#bd8759', { ink: '#8d5c40', w: 1.2, rim: 0, clip: (q) => { q.fillStyle = alpha(SAND.dusk, 0.3); q.beginPath(); q.rect(-50, -40, 100, 80); rrect(-39, -24, 88, 60, 5)(q); q.fill('evenodd'); const l = []; for (let i = 0; i < 34; i++) l.push([(R() - 0.5) * 84, (R() - 0.5) * 56, 3 + R() * 6, 0.6 + R() * 0.5, (R() - 0.5) * 0.5]); batch(q, alpha('#d9a877', 0.6), l, lens); } });
    for (let i = 0; i < 8; i++) { const t = i / 7, x = 13 + t * 24, y = 2 - t * t * 24, r = 3.1 - t * 1.7; soft(k, ell(x, y, r, r * 0.86, -t), SAND.bone, SAND.boneInk, { w: 0.9, rim: 0 }); }                                            // tail
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const l = 13 + sin((i + 0.6) * 0.62) * 5; b((p) => { p.moveTo(-9 + i * 5.2, 4 - i * 0.3); p.quadraticCurveTo(-3 + i * 5.4, 4 + s * l * 0.62, -9 + i * 5.6, 4 + s * l); }, 1.7); }              // ribs
    b((p) => { p.moveTo(18, 6); p.lineTo(26, 14); p.lineTo(20, 23); p.lineTo(26, 25); }, 2.3); b((p) => { p.moveTo(-13, 9); p.lineTo(-17, 14); p.lineTo(-21, 13); }, 1.4); b((p) => { p.moveTo(-20, 0); p.quadraticCurveTo(-13, 5, 14, 3); }, 3);
    b((p) => { p.moveTo(-19, 4); p.lineTo(-36, 9); }, 2.8);                                                                                                                                                                    // jaw
    soft(k, loop(-41, -3, -39, -10, -30, -13, -24, -18, -15, -14, -14, -4, -20, 1, -31, 0, -39, 1), SAND.bone, SAND.boneInk, { w: 1.1 }); batch(k, SAND.bone, [[-38, 1], [-34, 0.8], [-30, 0.6], [-26, 0.8]], (q, x, y) => poly(x - 1.5, y - 1, x + 1.5, y - 1, x, y + 3.4)(q)); paint(k, '#7d5138', ell(-23, -9.4, 3.3, 3.5)); paint(k, '#7d5138', ell(-37, -6, 1.4, 1.1)); paint(k, '#a37a52', ell(-30.6, -5.4, 2.4, 1.6, 0.2));
    line(k, (p) => { p.moveTo(-47, -34); p.lineTo(47, -34); p.lineTo(47, 34); p.lineTo(-47, 34); p.closePath(); }, 0.9, '#efe3c6'); for (const [x, y] of [[-47, -34], [47, -34], [47, 34], [-47, 34]]) soft(k, rrect(x - 1.9, y - 5, 3.8, 8, 1), '#a07850', '#6d4a30', { w: 1, rim: 0 });
  });
  at(g, 508, 690, 0.5, 1, (k) => { shade(k, rrect(-14, -2, 26, 5, 2), 2, 2, 0.24, SAND.dusk); soft(k, poly(0, -4, 13, 0, 0, 4), '#a9aca0', '#666a62', { w: 1, rim: 0 }); soft(k, rrect(-13, -2.2, 12, 4.4, 2), '#b0674f', '#6b372c', { w: 1, rim: 0 }); });                                                               // trowel
}
function tumbleweed(g, R, x, y, r) {
  cast(g, ell(x, y + r * 0.3, r * 0.9, r * 0.7), r * 1.1, 0.24); const T = [[], []];
  for (let i = 0; i < 34; i++) { const a = R() * TAU, b = 1.2 + R() * 2.6; T[i & 1].push([x + (R() - 0.5) * r * 0.5, y + (R() - 0.5) * r * 0.5, r * (0.4 + R() * 0.5), r * (0.3 + R() * 0.45), R() * 3, a, a + b]); }
  T.forEach((l, i) => line(g, (p) => { for (const [u, v, a, b, q, s, e] of l) { p.moveTo(u + a * cos(q) * cos(s) - b * sin(q) * sin(s), v + a * sin(q) * cos(s) + b * cos(q) * sin(s)); p.ellipse(u, v, a, b, q, s, e); } }, 1.2, ['#7f5b3a', '#b38b58'][i]));
}
function clay(g, R, x, y, rx, ry) {                                   // a dried-up puddle: curling plates of clay
  const P = []; for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) { const u = (i + (j & 1) * 0.5) * 12.5 + (R() - 0.5) * 3, v = j * 10.5 + (R() - 0.5) * 3, d = hypot(u / rx, v / ry); if (d < 1) P.push([x + u, y + v, 1.04 - d * 0.42, R]); }
  for (const [c, dx, dy] of [[alpha(SAND.dusk, 0.24), 0.8, 1.6], [alpha('#e3bc8a', 0.75), 0, 0]]) { const Q = rnd(12); g.beginPath(); for (const [u, v, s] of P) { g.save(); g.translate(u + dx, v + dy); g.scale(s, s); facet(Q, 6.2, 5.2, 6, 1.6, 0.12)(g); g.restore(); } g.fillStyle = c; g.fill(); }
}
function prints(g, list) {                                            // bare feet on hot sand: far apart and in a hurry
  const P = []; list.forEach(([x, y], i) => { const n = list[i + 1] || [2 * x - list[i - 1][0], 2 * y - list[i - 1][1]], a = atan2(n[1] - y, n[0] - x), s = i & 1 ? 1 : -1; P.push([x - sin(a) * 4 * s, y + cos(a) * 4 * s, a, s]); });
  const foot = (k, x, y, a, s) => { ell(x, y, 3.1, 1.7, a)(k); ell(x - cos(a) * 3.6, y - sin(a) * 3.6, 1.5, 1.3, a)(k); for (let i = 0; i < 4; i++) { const u = 4 - i * 0.35, v = (i - 1.2) * 1.05 * s; ell(x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v, i ? 0.6 : 0.8)(k); } };
  batch(g, alpha(SAND.lit, 0.75), P, (k, x, y, a, s) => foot(k, x + 0.7, y + 1, a, s)); batch(g, alpha('#9a5f42', 0.5), P, foot);
}

export const dunes = {
  ground(g, geo, W, H) {
    const S = survey(geo), R = rnd(19);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.lineCap = g.lineJoin = 'round';
    sands(g, S, R, W, H);
    clay(g, R, 112, 412, 27, 46);
    prints(g, [[508, 196], [520, 216], [527, 240], [536, 262], [534, 288], [522, 306], [508, 296], [512, 276], [530, 284], [540, 306], [538, 332], [530, 356], [534, 382], [528, 408], [518, 432], [512, 458], [500, 480]]);
    trail(g, geo, S, R, { rim: '#94593b', edge: '#dcb884', mid: '#e8cf9f', top: '#eed9ae', lit: '#faebcb', stones: ['#b98a63', '#dcc09a', '#a0694a'] });
    drifts(g, S, R);
    scrub(g, R, [[150, 14, 10], [396, 20, 9], [462, 24, 8], [96, 116, 9], [20, 292, 10], [620, 250, 9], [622, 470, 10], [612, 548, 9], [12, 640, 10], [250, 786, 9], [430, 788, 9], [470, 786, 7], [630, 786, 9], [232, 350, 9], [262, 596, 8], [404, 236, 8], [398, 470, 9], [132, 300, 8], [98, 548, 9], [548, 470, 8], [470, 712, 8], [330, 108, 7]]);
    oasis(g, R); sunbather(g, R); signpost(g); dig(g, R);
    rock(g, R, 34, 752, 34, 21, 18); rock(g, R, 78, 780, 19, 12, 10); rock(g, R, 14, 706, 13, 9, 6); rock(g, R, 100, 756, 7, 5, 4);
    cactus(g, R, 24, 262, 0.92, 1); cactus(g, R, 622, 578, 0.9, -1); prickly(g, 74, 742, 0.9); prickly(g, 236, 20, 0.62);
    tumbleweed(g, R, 318, 17, 11);
    sunlight(g, W, H, '#ffe6a0', '#7a2f3a');
    g.restore();
  },
  hole(g, o) {
    const R = rnd(33), f = o.t ? 1 : 0;
    heap(g, R, { a: '#d9ac76', b: '#ecca98', ink: '#94603f', shade: SAND.dusk }, 14); pit(g, 21, ['#b57c52', '#6b3f30', '#2b161a']);
    line(g, (p) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + f * 0.7; p.moveTo(cos(a) * 19, sin(a) * 19); p.quadraticCurveTo(cos(a + 0.7) * 17, sin(a + 0.7) * 17, cos(a + 1.3) * 11, sin(a + 1.3) * 11); } }, 1.8, alpha('#e2b681', 0.6));                 // sand keeps trickling in
    line(g, (p) => p.arc(0, 0, 24, 0, TAU), 9.4, INK); line(g, (p) => p.arc(0, 0, 24, 0, TAU), 6, o.color);                                                 // a ring of painted stones marks the lane
    line(g, (p) => { for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2; p.moveTo(cos(a) * 20.6, sin(a) * 20.6); p.lineTo(cos(a) * 27.4, sin(a) * 27.4); } }, 2, INK);
    g.beginPath(); for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.36; if ((i + f) % 2) continue; g.moveTo(cos(a) * 25, sin(a) * 25); g.arc(0, 0, 25, a, a + 0.24); } g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,253,240,.62)'; g.stroke();
    for (const [a, r, d] of [[0.7, 3.8, 26], [2.5, 3.2, 27], [4.4, 3.4, 28]]) { const p = blob(R, cos(a) * d, sin(a) * d - f * 0.8, r * 1.5, r, 7, 0.1); shape(g, p, '#d9ac76', { ink: '#94603f', w: 1.2, rim: 0 }); }
  },
};
