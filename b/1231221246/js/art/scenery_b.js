// Painted boards, part B: Pigeon Plaza (an old square in morning light) and Dino Valley.
//   ground(g, geo, W, H)   the whole static background, drawn once in world units
//   hole(g, { color, t })  a worm hole centred on 0,0, about 30 units in radius
// House rules: the ground is mid-value, dusty and drawn WITHOUT ink, so that the inked
// animals pop. The path is one stroke through all lanes, so crossings can never show a seam.
import { ell, loop, poly, rrect, star, heart, shape, line, tube, at, glow, mix, dark, lite, alpha, rnd, TAU, INK } from './kit.js';
import { MAPS, PATH_W } from '../maps.js';

// ================================================================ brushes
const HALF = PATH_W / 2, hyp = (a, b) => Math.sqrt(a * a + b * b);
const fill = (g, c, fn) => { g.beginPath(); fn(g); g.fillStyle = c; g.fill(); };
const pen = (g, c, w, fn) => line(g, fn, w, c);
// flat ground art: a tonal outline instead of ink
const flat = (g, path, c, o = {}) => shape(g, path, c, { w: 1.3, ink: dark(c, 0.34), rim: 0.1, rimW: 1.6, ...o });
const trace = (geo) => (g) => { for (const L of geo.lanes) for (let i = 0; i < L.n; i++) g[i ? 'lineTo' : 'moveTo'](L.X[i], L.Y[i]); if (geo.map.id === 'plaza') { g.moveTo(290, 640); g.lineTo(350, 640); } };   // (the plaza gets a full T where its two streets meet)
const lanes = (g, geo, w, c) => line(g, trace(geo), w, c);
// distance from a point to the middle of the nearest path (samples in clumps, so it is quick)
const pathDist = (list) => {
  const C = [];
  for (const L of list) for (let i = 0; i < L.n; i += 12) { const e = Math.min(L.n, i + 12), m = (i + e - 1) >> 1; let r = 0; for (let k = i; k < e; k++) r = Math.max(r, hyp(L.X[k] - L.X[m], L.Y[k] - L.Y[m])); C.push([L.X[m], L.Y[m], r, L, i, e]); }
  return (x, y) => { let b = 1e9; for (const [cx, cy, r, L, i, e] of C) { if (hyp(cx - x, cy - y) - r >= b) continue; for (let k = i; k < e; k++) { const d = hyp(L.X[k] - x, L.Y[k] - y); if (d < b) b = d; } } return b; };
};
// a polygon with softly cut corners (t = how much of each side the cut takes)
const cut = (g, p, t = 0.24) => {
  const n = p.length;
  for (let i = 0; i < n; i += 2) {
    const h = (i + n - 2) % n, j = (i + 2) % n, x = p[i], y = p[i + 1];
    g[i ? 'lineTo' : 'moveTo'](x + (p[h] - x) * t, y + (p[h + 1] - y) * t);
    g.quadraticCurveTo(x, y, x + (p[j] - x) * t, y + (p[j + 1] - y) * t);
  }
  g.closePath();
};
// stones are collected per tone and painted with one fill per tone
const bag = (tones) => { const B = tones.map(() => []); return { add(k, p, t) { B[k].push(p, t); }, paint(g) { B.forEach((L, k) => fill(g, tones[k], (q) => { for (let i = 0; i < L.length; i += 2) cut(q, L[i], L[i + 1]); })); } }; };
// a stone in a ring round (cx, cy)
const arcStone = (cx, cy, r0, r1, a0, a1, gap = 0.6) => {
  const p = []; for (const [r, a, s] of [[r0 + gap, a0, 1], [r1 - gap, a0, 1], [r1 - gap, a1, -1], [r0 + gap, a1, -1]]) { const b = a + (s * gap) / Math.max(r, 2); p.push(cx + Math.cos(b) * r, cy + Math.sin(b) * r); }
  return p;
};

// ================================================================ PIGEON PLAZA
const SUN = [0.93, 0.37], SHADE = '#3a2c5c';                      // where the long morning shadows point, and their colour
// the shadow of something standing on the square: its outline swept along the sun
const cast = (g, path, len, a = 0.16) => { const n = Math.max(1, Math.ceil(len / 3)); g.beginPath(); for (let i = 0; i <= n; i++) { g.save(); g.translate((SUN[0] * len * i) / n, (SUN[1] * len * i) / n); path(g); g.restore(); } g.fillStyle = alpha(SHADE, a); g.fill(); };
const Z = {
  joint: '#9a8179', tones: ['#bfa397', '#c8ab98', '#b59b9b', '#cdb193', '#ab96a0', '#d7bfa6', '#e0ccb3', '#bb8f82', '#c49a8a'],
  road: '#c7b190', sett: ['#eee0c1', '#e7d7b6', '#f3e7cb', '#e0cfac', '#ebdbbb', '#d7c5a2'],
  leaf: '#7d9a6c', leaf2: '#68875f', leaf3: '#9ab485', soil: '#7f6c66', coral: '#d98d80', butter: '#e6c981', lilac: '#a998c9', milk: '#eee3d2',
  wood: '#a5866a', iron: '#5f5a68',
};

// setts in four long courses that bend with the street, like a real old lane
function street(g, geo) {
  const R = rnd(77), B = bag(Z.sett);
  geo.lanes.forEach((L, li) => {
    const nx = [], ny = [], n = L.n;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), x = L.X[b] - L.X[a], y = L.Y[b] - L.Y[a], d = hyp(x, y) || 1; nx.push(-y / d); ny.push(x / d); }
    const P = (u, d) => { const i = Math.min(n - 2, u | 0), t = u - i; return [L.X[i] + (L.X[i + 1] - L.X[i]) * t + (nx[i] + (nx[i + 1] - nx[i]) * t) * d, L.Y[i] + (L.Y[i + 1] - L.Y[i]) * t + (ny[i] + (ny[i + 1] - ny[i]) * t) * d]; };
    const taken = li ? pathDist(geo.lanes.slice(0, li)) : () => 1e9;
    for (let c = 0; c < 4; c++) {
      const d = (c - 1.5) * (PATH_W / 4), hw = PATH_W / 8 - 0.55;
      const S = [0]; for (let i = 1; i < n; i++) { const [ax, ay] = P(i - 1, d), [bx, by] = P(i, d); S.push(S[i - 1] + hyp(bx - ax, by - ay)); }
      const find = (s) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return a + (s - S[a]) / Math.max(1e-6, S[b] - S[a]); };
      let i = 0;                                                  // runs of this course that no earlier lane has paved
      while (i < n) {
        while (i < n && taken(...P(i, d)) < HALF) i++;
        let j = i; while (j < n && taken(...P(j, d)) >= HALF) j++;
        if (j - i > 1) {
          const s0 = S[i], s1 = S[j - 1], m = Math.max(1, Math.round((s1 - s0) / 9.6)), step = (s1 - s0) / m;
          for (let k = 0; k <= m; k++) {
            const a = Math.max(s0, s0 + (k - (c & 1 ? 0.5 : 0) + (R() - 0.5) * 0.2) * step), b = Math.min(s1, s0 + (k + (c & 1 ? 0.5 : 1)) * step);
            if (b - a < 2) continue;
            const u = find(a + 0.55), v = find(b - 0.55);
            B.add(R() < 0.05 ? 5 : (R() * 5) | 0, [...P(u, d - hw), ...P(u, d + hw), ...P(v, d + hw), ...P(v, d - hw)], 0.22);
          }
        }
        i = j + 1;
      }
    }
  });
  lanes(g, geo, PATH_W, Z.road);
  B.paint(g);
  for (const [x, y] of [[320, 640], [500, 214]]) at(g, x, y, 0, 1, (c) => {                 // a laid diamond where the streets meet
    fill(c, Z.road, (p) => p.rect(-HALF, -HALF, PATH_W, PATH_W));
    fill(c, '#dfceac', (p) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cut(p, a * b > 0 ? [a * 20.4, b * 20.4, a * 20.4, b * 1.6, a * 1.6, b * 20.4] : [a * 20.4, b * 20.4, a * 1.6, b * 20.4, a * 20.4, b * 1.6], 0.1); });
    fill(c, '#f1e5c9', (p) => { cut(p, [0, -19.4, 9.2, -10.2, 0, -1, -9.2, -10.2], 0.12); cut(p, [0, 1, 9.2, 10.2, 0, 19.4, -9.2, 10.2], 0.12); });
    fill(c, '#e8d9b9', (p) => { cut(p, [1, 0, 10.2, -9.2, 19.4, 0, 10.2, 9.2], 0.12); cut(p, [-19.4, 0, -10.2, -9.2, -1, 0, -10.2, 9.2], 0.12); });
  });
  lanes(g, geo, 20, 'rgba(255,240,205,.16)');                    // polished by a hundred years of crawling
}

function cobbles(g, geo, W, H, far) {
  const R = rnd(5), [fx, fy] = geo.map.blocks[0], N = geo.map.nest, S = 48, any = () => (R() * 4) | 0;
  const ring = (B, cx, cy, r0, r1, n, tone, test, off = 0) => {
    const rm = (r0 + r1) / 2;
    for (let q = 0; q < n; q++) {
      const a = ((q + off) / n) * TAU, m = a + Math.PI / n, x = cx + Math.cos(m) * rm, y = cy + Math.sin(m) * rm;
      if (x > -6 && y > -6 && x < W + 6 && y < H + 6 && (!test || test(x, y)) && far(x, y) > HALF - 4) B.add(typeof tone === 'function' ? tone(q) : tone, arcStone(cx, cy, r0, r1, a, a + TAU / n), 0.2);
    }
  };
  g.fillStyle = Z.joint; g.fillRect(0, 0, W, H);
  // the open square: fans of small cobbles laid from the top down, each with a cooler hem
  for (let j = 0; j * 24 < H + S; j++) for (let i = 0; i <= 7; i++) {
    const cx = i * 2 * S + (j & 1) * S - 16, cy = j * 24;
    if (cx < -S || cx > W + S || hyp(cx - fx, cy - fy) < 140) continue;
    const B = bag(Z.tones), warm = R() < 0.14, seen = (x, y) => hyp(x - cx - S, y - cy - 24) > S - 5 && hyp(x - cx + S, y - cy - 24) > S - 5 && hyp(x - cx, y - cy - S) > S - 5 && hyp(x - fx, y - fy) > 184 && hyp(x - N.x, y - N.y) > 56;
    for (let k = 0; k < 4; k++) ring(B, cx, cy, S - 12 - k * 12, S - k * 12, Math.max(6, Math.round(((S - 6 - k * 12) * TAU) / 12)), k ? (warm ? () => 1 + 2 * (R() < 0.7) : any) : () => (R() < 0.8 ? 4 : 2), seen, k & 1 ? 0.5 : 0);
    fill(g, Z.joint, ell(cx, cy, S)); B.paint(g);
  }
  // the rose round the fountain: sixteen rays that step down one stone per ring
  const B = bag(Z.tones), open = (x, y) => hyp(x - N.x, y - N.y) > 58;
  ring(B, fx, fy, 62, 74, 32, 5, open);
  for (let k = 0; k < 5; k++) ring(B, fx, fy, 74 + k * 10.4, 84.4 + k * 10.4, 64, (q) => { const m = q % 4; return (k === 0 || (k === 1 && m !== 3) || (k === 2 && (m === 1 || m === 2)) || (k === 3 && m === 1)) ? 5 : R() < 0.8 ? 7 : 8; }, open, k & 1 ? 0.5 : 0);
  ring(B, fx, fy, 126, 136, 48, 6, open);
  for (let k = 0; k < 4; k++) ring(B, fx, fy, 136 + k * 10.5, 146.5 + k * 10.5, 88, any, open, k & 1 ? 0.5 : 0);
  ring(B, fx, fy, 178, 189, 64, 6, open);
  fill(g, Z.joint, ell(fx, fy, 189.6)); B.paint(g);
  // the calm round patch for the nest
  const C = bag(Z.tones);
  for (let k = 0; k < 4; k++) ring(C, N.x, N.y, 8 + k * 10.5, 18.5 + k * 10.5, 5 + k * 5, 3);
  ring(C, N.x, N.y, 50, 61, 24, 6);
  fill(g, Z.joint, ell(N.x, N.y, 61.6)); C.paint(g);
}

// skyline of the houses outside the board, as [position, height] -> the shadow they throw
const thrown = (P, top) => P.map(([p, h]) => (top ? [p + h * SUN[0], h * SUN[1]] : [h * SUN[0], p + h * SUN[1]]));

const lobes = (r, d, n, rot = 0) => (g) => { const m = n * 8; for (let i = 0; i <= m; i++) { const a = rot + (i / m) * TAU, k = r + d * Math.abs(Math.sin((i / m) * Math.PI * n)); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } g.closePath(); };

function fountain(g, x, y) {
  const R = rnd(31), wet = lobes(40, 6, 8);
  at(g, x, y, 0, 1, (c) => {
    cast(c, ell(0, 0, 61), 17, 0.17);
    flat(c, ell(0, 0, 61.5), '#d6c4b2', { w: 1.8, rim: 0.12, rimW: 3 });
    pen(c, alpha('#6d6272', 0.4), 1, (p) => { for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; p.moveTo(Math.cos(a) * 54, Math.sin(a) * 54); p.lineTo(Math.cos(a) * 61, Math.sin(a) * 61); } });
    pen(c, alpha('#fff6e0', 0.55), 1.4, (p) => p.arc(0, 0, 59, 2.6, 5.2));
    cast(c, lobes(47, 7, 8), 6, 0.2);
    flat(c, lobes(47, 7, 8), '#e4d5c2', { w: 1.8, rim: 0.08, rimW: 2 });
    pen(c, alpha('#6d6272', 0.35), 1, (p) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.moveTo(Math.cos(a) * 41, Math.sin(a) * 41); p.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); } });
    flat(c, wet, '#79b1b8', { w: 1.8, rim: 0.12, rimW: 3, clip: (p) => {
      fill(p, alpha('#234a63', 0.24), (q) => { wet(q); at(q, SUN[0] * 7, SUN[1] * 7, 0, 1, (s) => { const m = 64; for (let i = m; i >= 0; i--) { const a = (i / m) * TAU, k = 40 + 6 * Math.abs(Math.sin((i / m) * Math.PI * 8)); s[i === m ? 'moveTo' : 'lineTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); }); });     // the wall shades the water
      for (const [r, a] of [[36, 0.3], [29, 0.36], [22, 0.42]]) pen(p, alpha('#e9fbf6', a), 1.3, (q) => { for (let i = 0; i < 5; i++) { const s = R() * TAU; q.moveTo(Math.cos(s) * r, Math.sin(s) * r); q.arc(0, 0, r, s, s + 0.5 + R() * 0.7); } });
      fill(p, '#d8bf72', (q) => { for (let i = 0; i < 11; i++) { const a = 0.4 + R() * 3, r = 25 + R() * 14; q.moveTo(Math.cos(a) * r + 1.2, Math.sin(a) * r); q.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1.3, 1.1, 0, 0, TAU); } });                                               // wishes
    } });
    pen(c, alpha('#f4fffb', 0.75), 1.5, (p) => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, u = Math.cos(a), v = Math.sin(a); p.moveTo(u * 11, v * 11); p.lineTo(u * 25, v * 25); } });
    pen(c, alpha('#f4fffb', 0.6), 1.1, (p) => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU, u = Math.cos(a) * 28, v = Math.sin(a) * 28; p.moveTo(u + 3.6, v); p.arc(u, v, 3.6, 0, TAU); } });
    cast(c, lobes(12, 4, 4, 0.4), 7, 0.22);
    flat(c, lobes(12, 4, 4, 0.4), '#e8dac8', { w: 1.6, rimW: 2 });
    flat(c, ell(0, 0, 8.4), '#93bdbf', { w: 1.4 });
    fill(c, alpha('#ffffff', 0.85), star(0, 0, 7, 5.4, 2.2, 0.3));
    at(c, 30, -21, 0.7, 1, (b) => {                                                                            // a paper boat on its first voyage
      pen(b, alpha('#e9fbf6', 0.5), 1.2, (p) => { p.moveTo(-9, -4); p.lineTo(-18, -7); p.moveTo(-9, 4); p.lineTo(-18, 7); });
      flat(b, poly(11, 0, 0, 5.4, -9, 4, -9, -4, 0, -5.4), '#eee6d8', { w: 1.1, rim: 0 }); flat(b, poly(6, 0, -5, 2.6, -5, -2.6), '#fbf6ea', { w: 1, rim: 0 }); pen(b, '#b9ada6', 0.8, (p) => { p.moveTo(-9, 0); p.lineTo(11, 0); });
    });
  });
}

// ---- small things on the square
const bench = (g, x, y, rot) => {
  const box = (p) => at(p, x, y, rot, 1, rrect(-20, -7.5, 40, 15, 2));
  cast(g, box, 13);
  at(g, x, y, rot, 1, (c) => {
    for (const s of [-15.5, 15.5]) flat(c, rrect(s - 1.8, -8.5, 3.6, 17, 1.4), Z.iron, { w: 1, rim: 0 });
    for (let i = 0; i < 3; i++) flat(c, rrect(-20, -3.6 + i * 4, 40, 3.1, 1), i & 1 ? Z.wood : lite(Z.wood, 0.1), { w: 0.9, rim: 0 });
    flat(c, rrect(-20, -8.4, 40, 3.8, 1.2), dark(Z.wood, 0.14), { w: 1, rim: 0 });
  });
};
// anything standing on the square, given as a side view (x = along `ax`, y = height): only its shadow
const thrownBy = (g, x, y, ax, c, w, fn) => { g.save(); g.transform(ax[0], ax[1], SUN[0], SUN[1], x, y); g.lineCap = g.lineJoin = 'round'; g.beginPath(); fn(g); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.restore(); };
const lamp = (g, x, y, h = 76) => {
  g.save(); g.transform(-SUN[1], SUN[0], SUN[0], SUN[1], x, y);                                                   // seen square on, so the shadow is not sheared
  fill(g, alpha(SHADE, 0.22), poly(-1.6, 0, -1.6, h - 9, -7, h - 9, -7, h - 6.6, -1.6, h - 6.6, -1.6, h, -4.4, h, -7, h + 13, -8.6, h + 13, -2.4, h + 19, -1.6, h + 23, 1.6, h + 23, 2.4, h + 19, 8.6, h + 13, 7, h + 13, 4.4, h, 1.6, h, 1.6, h - 6.6, 7, h - 6.6, 7, h - 9, 1.6, h - 9, 1.6, 0));
  g.restore();
  const hex = (r) => (p) => { for (let i = 0; i < 6; i++) p[i ? 'lineTo' : 'moveTo'](x + Math.cos(i * 1.0472 + 0.38) * r, y + Math.sin(i * 1.0472 + 0.38) * r); p.closePath(); };
  fill(g, dark(Z.iron, 0.18), hex(8.6)); fill(g, '#e0cf9f', hex(6.6));
  pen(g, dark(Z.iron, 0.18), 1.1, (p) => { for (let i = 0; i < 6; i++) { p.moveTo(x, y); p.lineTo(x + Math.cos(i * 1.0472 + 0.38) * 7, y + Math.sin(i * 1.0472 + 0.38) * 7); } });
  fill(g, dark(Z.iron, 0.05), hex(2.8));
};
const bloom = (g, x, y, r, a) => { for (let i = 0; i < 4; i++) { const u = x + Math.cos(a + i * 1.571) * r * 0.6, v = y + Math.sin(a + i * 1.571) * r * 0.6; g.moveTo(u + r * 0.58, v); g.arc(u, v, r * 0.58, 0, TAU); } };
// flowers planted in rings round (cx, cy): rows = [[r0, r1, colour or null for a clipped hedge], ...]
function rosette(g, cx, cy, rows, a0, a1, seed) {
  const R = rnd(seed), big = rows[0][1];
  fill(g, alpha(SHADE, 0.14), (p) => p.arc(cx + 5, cy + 4, big + 7, 0, TAU));
  { const n = Math.round((TAU * (big + 3)) / 15), B = bag(['#dccab4', '#cfbba7']); for (let i = 0; i < n; i++) B.add(i & 1, arcStone(cx, cy, big, big + 7, (i / n) * TAU, ((i + 1) / n) * TAU, 0.5), 0.2); fill(g, Z.joint, (p) => p.arc(cx, cy, big + 7.4, 0, TAU)); B.paint(g); }
  for (const [r0, r1, c] of rows) {
    fill(g, c ? Z.leaf2 : Z.leaf, (p) => p.arc(cx, cy, r1, 0, TAU));
    const rm = (r0 + r1) / 2, span = a1 - a0;
    if (!c) {                                                                                                     // box hedge
      pen(g, alpha('#2f3f3a', 0.35), 1.2, (p) => { p.arc(cx, cy, r1, 0, TAU); p.moveTo(cx + r0, cy); p.arc(cx, cy, r0, 0, TAU); });
      const n = Math.round((span * rm * (r1 - r0)) / 16);
      pen(g, alpha(Z.leaf3, 0.9), 1.5, (p) => { for (let i = 0; i < n; i++) { const a = a0 + R() * span, r = r0 + 2 + R() * (r1 - r0 - 4), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; p.moveTo(x - 1.4, y + 0.6); p.quadraticCurveTo(x, y - 1.4, x + 1.4, y + 0.4); } });
      pen(g, alpha('#4d6350', 0.7), 1.3, (p) => { for (let i = 0; i < n * 0.7; i++) { const a = a0 + R() * span, r = r0 + 2 + R() * (r1 - r0 - 4), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; p.moveTo(x - 1.2, y); p.lineTo(x + 1.2, y + 0.6); } });
    } else {
      pen(g, alpha(Z.leaf3, 0.55), 1.4, (p) => { const n = (span * rm * (r1 - r0)) / 20; for (let i = 0; i < n; i++) { const a = a0 + R() * span, r = r0 + R() * (r1 - r0), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; p.moveTo(x, y); p.lineTo(x + (R() - 0.5) * 4, y + (R() - 0.5) * 4); } });
      const F = [];
      for (let r = r0 + 3; r < r1 - 1; r += 6.4) { const n = Math.round((span * r) / 7); for (let i = 0; i <= n; i++) { const a = a0 + ((i + ((r * 7) & 1) * 0.5) / n) * span; F.push([cx + Math.cos(a) * r + (R() - 0.5) * 1.6, cy + Math.sin(a) * r + (R() - 0.5) * 1.6, 2.5 + R() * 0.8, R() * 2]); } }
      fill(g, dark(c, 0.3), (p) => F.forEach(([x, y, r, a]) => bloom(p, x + 0.5, y + 0.7, r, a)));
      fill(g, c, (p) => F.forEach(([x, y, r, a], i) => i % 3 && bloom(p, x, y, r, a)));
      fill(g, lite(c, 0.3), (p) => F.forEach(([x, y, r, a], i) => i % 3 || bloom(p, x, y, r, a)));
      fill(g, dark(c, 0.36), (p) => F.forEach(([x, y]) => { p.moveTo(x + 0.8, y); p.arc(x, y, 0.8, 0, TAU); }));
    }
  }
}
const edging = (g, path) => { pen(g, alpha(SHADE, 0.13), 13, (p) => at(p, 3, 2, 0, 1, path)); pen(g, Z.joint, 8.6, path); g.save(); g.lineCap = 'butt'; g.setLineDash([13.4, 1.3]); g.beginPath(); path(g); g.strokeStyle = '#d8c5b0'; g.lineWidth = 6.6; g.stroke(); g.restore(); };
function bed(g, x, y, w, h) {                                                                                // a long bed with a carpet of diamonds
  const R = rnd(12), box = rrect(x, y, w, h, 16), K = [Z.coral, Z.milk, Z.lilac], F = [[], [], []], M = [];
  edging(g, box); fill(g, Z.leaf2, box);
  for (let j = 0; j * 5.9 < h - 14; j++) for (let i = 0; i * 7 < w - 8; i++) {
    const u = x + 8 + i * 7 + (j & 1) * 3.5, v = y + 8 + j * 5.9, d = Math.abs(((v - y) / h) * 3 % 1 - 0.5) * 2 + Math.abs(u - x - w / 2) / (w / 2) * 0.9;
    (d < 0.62 ? F[0] : d < 1.02 ? F[1] : d < 1.42 ? F[2] : M).push([u + (R() - 0.5) * 1.6, v + (R() - 0.5) * 1.6, 2.6 + R() * 0.7, R() * 2]);
  }
  pen(g, alpha(Z.leaf3, 0.8), 1.5, (p) => M.concat(F[1], F[2]).forEach(([u, v, r, a]) => { p.moveTo(u - 2, v + 1); p.quadraticCurveTo(u, v - 2.4, u + 2, v + 0.4 + a * 0.4); }));
  F.forEach((L, k) => { fill(g, dark(K[k], 0.3), (p) => L.forEach(([u, v, r, a]) => bloom(p, u + 0.5, v + 0.7, r, a))); fill(g, K[k], (p) => L.forEach(([u, v, r, a]) => bloom(p, u, v, r, a))); fill(g, dark(K[k], 0.36), (p) => L.forEach(([u, v]) => { p.moveTo(u + 0.8, v); p.arc(u, v, 0.8, 0, TAU); })); });
}
// light falling through a plane tree that stands just off the corner
function dapple(g, x, y, r, n, seed, a) { const R = rnd(seed); fill(g, alpha(SHADE, a), (p) => { for (let i = 0; i < n; i++) { const q = 1.5 + R() * 1.75, d = Math.pow(R(), 0.8), s = 4.5 + (1 - d) * 13 * R() + R() * 3.4; ell(x + Math.cos(q) * d * r, y + Math.sin(q) * d * r * 0.95, s, s * (0.5 + R() * 0.25), R() * 3)(p); } }); }
const leafy = (g, L) => { for (const [x, y, a, s, c] of L) { at(g, x + 1, y + 0.9, a, s, (k) => fill(k, alpha(SHADE, 0.2), loop(-5, 0, -1, -2.8, 5.4, 0, -1, 2.8))); at(g, x, y, a, s, (k) => { fill(k, c, loop(-5, 0, -1, -2.8, 5.4, 0, -1, 2.8)); pen(k, dark(c, 0.3), 0.7, (p) => { p.moveTo(-7, 0); p.lineTo(3.4, 0); }); }); } };
function puddle(g, x, y, s, rot) {                                                                          // last night's rain, holding a piece of sky
  const edge = loop(-31, -3, -21, -12, -5, -9, 6, -15, 22, -13, 32, -3, 24, 7, 10, 8, 1, 14, -14, 11, -27, 8);
  at(g, x, y, rot, s, (c) => {
    fill(c, alpha('#4b3a5a', 0.17), (p) => { at(p, 0, 0, 0, 1.17, edge); ell(-39, 6, 6, 4)(p); ell(38, 10, 5, 3.4)(p); ell(-6, 19, 5.4, 3.2)(p); });      // damp stone
    fill(c, alpha('#c4d8e2', 0.8), (p) => { ell(-39, 6, 3.4, 2)(p); ell(38, 10, 2.8, 1.6)(p); ell(-6, 19, 3, 1.4)(p); });
    fill(c, alpha('#7d7fa4', 0.66), edge);
    c.save(); c.beginPath(); edge(c); c.clip(); c.rotate(-rot);
    fill(c, alpha('#d3e6ea', 0.78), (p) => { p.moveTo(-60, -40); p.lineTo(60, -40); for (const [a, b] of [[60, 3], [27, 3], [27, -3], [23, -3], [23, 3], [16, 3], [8, -7], [0, 3], [-9, 3], [-9, -1], [-13, -1], [-13, 3], [-60, 3]]) p.lineTo(a, b); p.closePath(); });      // the sky, and dark roofs below it
    c.restore();
    pen(c, alpha('#f7fcfa', 0.5), 1.1, (p) => { p.moveTo(-22, 5); p.quadraticCurveTo(-16, 8, -9, 7.4); p.moveTo(8, 4.6); p.quadraticCurveTo(15, 4.6, 20, 2); });
  });
}
const CH = ['#f4efe6', '#e9c3cf', '#c3dbe6', '#ecdca6', '#c7dcb4'];
const chalk = (g, k, fn, w = 1.7) => { g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = alpha(CH[k], 0.5); g.lineWidth = w + 0.7; g.beginPath(); fn(g); g.stroke(); g.setLineDash([2.6, 1.1]); g.strokeStyle = alpha(CH[k], 0.7); g.lineWidth = w - 0.3; g.beginPath(); fn(g); g.stroke(); g.restore(); };
// numbers as strokes on a 0..6 x 0..10 grid (no fonts on the board)
const DIGIT = { 1: [[1, 2, 3, 0, 3, 10]], 2: [[0, 2, 3, 0, 6, 2, 5, 5, 0, 10, 6, 10]], 3: [[0, 1, 4, 0, 6, 2, 3, 5, 6, 7, 4, 10, 0, 9]], 4: [[4, 10, 4, 0, 0, 7, 6, 7]], 5: [[6, 0, 1, 0, 0, 5, 4, 4, 6, 7, 4, 10, 0, 9]], 6: [[5, 0, 1, 4, 0, 8, 3, 10, 6, 8, 4, 5, 0, 7]], 7: [[0, 0, 6, 0, 2, 10]], 8: [[3, 5, 0, 2, 3, 0, 6, 2, 3, 5, 0, 8, 3, 10, 6, 8, 3, 5]] };
const digit = (g, n, x, y, s) => { for (const p of DIGIT[n]) for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](x + (p[i] - 3) * s, y + (p[i + 1] - 5) * s); };
function hopscotch(g, x, y, rot) {
  at(g, x, y, rot, 1, (c) => {
    const q = 17, cells = [[0, 0], [0, 1], [-0.5, 2], [0.5, 2], [0, 3], [-0.5, 4], [0.5, 4]];
    chalk(c, 0, (p) => { for (const [a, b] of cells) p.rect((a - 0.5) * q, -b * q - q, q, q); p.moveTo(-q, -5 * q); p.arc(0, -5 * q, q, Math.PI, TAU); });
    cells.forEach(([a, b], i) => chalk(c, 1 + (i % 4), (p) => digit(p, i + 1, a * q, -b * q - q / 2, 0.8), 1.5));
    chalk(c, 3, star(0, -5.45 * q, 5, 5.4, 2.4, -1.57), 1.3);
  });
}
function doodles(g, x, y, rot) {                                                                              // the whole family, by the youngest
  at(g, x, y, rot, 1, (c) => {
    chalk(c, 0, (p) => { p.rect(-54, -8, 30, 28); p.moveTo(-58, -8); p.lineTo(-39, -26); p.lineTo(-20, -8); p.rect(-44, 6, 9, 14); p.rect(-50, -3, 7, 7); });
    chalk(c, 2, (p) => { p.moveTo(-31, -19); p.lineTo(-31, -28); p.lineTo(-27, -28); p.lineTo(-27, -15); p.moveTo(-27, -32); p.bezierCurveTo(-22, -36, -32, -39, -26, -43); });
    chalk(c, 3, (p) => { p.moveTo(47, -30); p.arc(38, -30, 9, 0, TAU); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; p.moveTo(38 + Math.cos(a) * 12.5, -30 + Math.sin(a) * 12.5); p.lineTo(38 + Math.cos(a) * 17.5, -30 + Math.sin(a) * 17.5); } });
    const kid = (k, u, h) => chalk(c, k, (p) => { const t = 20 - h; p.moveTo(u + 3.6, t); p.arc(u, t, 3.6, 0, TAU); p.moveTo(u, t + 3.6); p.lineTo(u, 20 - h * 0.36); p.lineTo(u - 3.4, 20); p.moveTo(u, 20 - h * 0.36); p.lineTo(u + 3.4, 20); p.moveTo(u - 7, 20 - h * 0.5); p.lineTo(u, t + 7); p.lineTo(u + 7, 20 - h * 0.5); }, 1.5);
    kid(2, -10, 30); kid(1, 6, 27); kid(4, 20, 19); kid(3, 33, 15);
    chalk(c, 1, heart(-2, -24, 6), 1.5);
    chalk(c, 4, (p) => { p.moveTo(-62, 20); p.lineTo(48, 20); for (const u of [-58, 42, 46]) { p.moveTo(u, 20); p.lineTo(u + 1, 15); } }, 1.4);
  });
}
const crumbs = (g, x, y, n, s, seed) => { const R = rnd(seed), L = []; for (let i = 0; i < n; i++) { const a = R() * TAU, d = s * Math.sqrt(R()); L.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, 0.8 + R() * 1.3, R() * 3]); } fill(g, alpha(SHADE, 0.2), (p) => L.forEach(([u, v, r]) => { p.moveTo(u + r + 0.8, v + 0.6); p.arc(u + 0.8, v + 0.6, r, 0, TAU); })); fill(g, '#d9c092', (p) => L.forEach(([u, v, r, a]) => { for (let k = 0; k < 5; k++) p[k ? 'lineTo' : 'moveTo'](u + Math.cos(a + k * 1.257) * r, v + Math.sin(a + k * 1.257) * r * 0.9); p.closePath(); })); };
const parasol = (g, x, y, r, c, rot, seed) => {
  const oct = (p) => at(p, x, y, rot, 1, (q) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = a + TAU / 8; if (!i) q.moveTo(r, 0); q.quadraticCurveTo(Math.cos((a + b) / 2) * r * 0.86, Math.sin((a + b) / 2) * r * 0.86, Math.cos(b) * r, Math.sin(b) * r); } q.closePath(); });
  cast(g, oct, 20, 0.2);
  flat(g, oct, '#d8ccb9', { w: 1.5, rim: 0.1, rimW: 2, ink: '#7b6a6c', clip: (p) => at(p, x, y, rot, 1, (q) => {
    fill(q, c, (s) => { for (let i = 0; i < 8; i += 2) { const a = (i / 8) * TAU, b = a + TAU / 8; s.moveTo(0, 0); s.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); s.lineTo(Math.cos(b) * r * 1.1, Math.sin(b) * r * 1.1); s.closePath(); } });
    fill(q, alpha('#fff3d2', 0.2), (s) => { const a = -rot + 3.5; s.moveTo(0, 0); s.arc(0, 0, r * 1.1, a - 0.9, a + 0.9); s.closePath(); });
    fill(q, alpha(SHADE, 0.14), (s) => { const a = -rot + 0.5; s.moveTo(0, 0); s.arc(0, 0, r * 1.1, a - 0.9, a + 0.9); s.closePath(); });
    pen(q, alpha('#5c4a52', 0.35), 0.9, (s) => { for (let i = 0; i < 8; i++) { s.moveTo(0, 0); s.lineTo(Math.cos((i / 8) * TAU) * r, Math.sin((i / 8) * TAU) * r); } });
  }) });
  flat(g, ell(x, y, 2.4), '#8d7a70', { w: 0.9, rim: 0 });
};
const tuft = (g, x, y, r, s) => { for (const [a, l] of [[-2.3, 0.8], [-1.6, 1], [-0.85, 0.75]]) { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + r) * s * 0.4, y + Math.sin(a + r) * s * 0.7, x + Math.cos(a + r) * s * l, y + Math.sin(a + r) * s * l); } };
function drain(g, x, y, rot) { at(g, x, y, rot, 1, (c) => { flat(c, rrect(-10, -4.4, 20, 8.8, 1.4), '#7b7480', { w: 1, rim: 0 }); pen(c, '#4b4554', 1.7, (p) => { for (let i = 0; i < 5; i++) { p.moveTo(-6.6 + i * 3.3, -2); p.lineTo(-6.6 + i * 3.3, 2); } }); }); }
function newspaper(g, x, y, rot) {
  at(g, x + 1.2, y + 1, rot, 1, (c) => fill(c, alpha(SHADE, 0.2), poly(-12, -9, 12, -9, 12, 9, -12, 9)));
  at(g, x, y, rot, 1, (c) => {
    flat(c, poly(-12, -9, 12, -9, 12, 9, -12, 9), '#d8d2c6', { w: 0.9, rim: 0 });
    pen(c, '#a39da0', 0.9, (p) => { p.moveTo(0, -9); p.lineTo(0, 9); for (let i = 0; i < 4; i++) { p.moveTo(-9.5, 0 + i * 2.2); p.lineTo(-2.5, 0 + i * 2.2); p.moveTo(2.5, -6 + i * 2.2); p.lineTo(9.5, -6 + i * 2.2); } });
    pen(c, '#6d6672', 1.8, (p) => { p.moveTo(-9.5, -6); p.lineTo(-2.5, -6); }); fill(c, '#a7a2a8', (p) => { p.rect(-9.5, -4.2, 7, 3); p.rect(2.5, 3, 7, 4); });
  });
}
function icecream(g, x, y, rot) {                                                                            // oh no
  at(g, x, y, rot, 1, (c) => {
    fill(c, alpha('#cfa6a8', 0.75), loop(-9, -3, -4, -8, 4, -7, 9, -9, 13, -3, 9, 3, 12, 8, 4, 8, -2, 10, -8, 6, -13, 5));
    flat(c, poly(2, -6, 22, 1, 2, 7), '#c79f6c', { w: 1, rim: 0 }); pen(c, '#a37f52', 0.8, (p) => { for (let i = 0; i < 4; i++) { p.moveTo(4 + i * 4, -5 + i * 1.4); p.lineTo(7 + i * 4, 5.4 - i * 1.2); p.moveTo(7 + i * 4, -4.4 + i * 1.4); p.lineTo(4 + i * 4, 6 - i * 1.2); } });
    flat(c, loop(-6, 0, -3, -6, 3, -6, 6, 0, 3, 6, -3, 6), '#dcb4b2', { w: 1, rim: 0 }); fill(c, alpha('#fff4ea', 0.6), ell(-2, -2, 2, 1.3, 0.5));
  });
}
function bicycle(g, x, y) {                                                                                  // almost all of it is shadow
  at(g, x, y, 0, 1.3, (c) => {
    thrownBy(c, 0, 0, [0, 1], alpha(SHADE, 0.4), 1.9, (p) => { for (const u of [-15, 15]) { p.moveTo(u + 9.4, 9.4); p.arc(u, 9.4, 9.4, 0, TAU); p.moveTo(u, 1); p.lineTo(u, 17.8); p.moveTo(u - 8.4, 9.4); p.lineTo(u + 8.4, 9.4); } });
    thrownBy(c, 0, 0, [0, 1], alpha(SHADE, 0.4), 2.6, (p) => { p.moveTo(-15, 9.4); p.lineTo(-5, 23); p.lineTo(9, 23); p.lineTo(-1, 9); p.lineTo(-15, 9.4); p.moveTo(-1, 9); p.lineTo(-6.4, 28); p.moveTo(-11, 28.6); p.lineTo(-2, 28.6); p.moveTo(15, 9.4); p.lineTo(8, 30); p.lineTo(3, 31); });
    pen(c, '#5d5764', 2.2, (p) => { p.moveTo(0, -25); p.lineTo(0, -6); p.moveTo(0, 6); p.lineTo(0, 25); });
    pen(c, '#a8655e', 2.4, (p) => { p.moveTo(0, -15); p.lineTo(0, 12); });
    pen(c, '#5d5764', 1.6, (p) => { p.moveTo(-7.4, 4); p.quadraticCurveTo(0, 10, 7.4, 4); });
    flat(c, loop(0, -13, -2.8, -8.6, 0, -2, 2.8, -8.6), '#7a5f50', { w: 0.8, rim: 0 });
    flat(c, rrect(-5, 9, 10, 8.4, 2), '#c7a372', { w: 0.9, rim: 0 }); fill(c, Z.coral, (p) => { bloom(p, -2, 12.4, 2.2, 0.3); bloom(p, 2.4, 14.4, 2.2, 1); }); fill(c, Z.butter, (p) => bloom(p, 2, 10.8, 1.8, 0.2));
  });
}
function sprout(g, x, y) {                                                                                   // one stone short, one garden richer
  fill(g, '#75635c', loop(x - 8, y - 1, x - 5, y - 6, x + 3, y - 7, x + 8, y - 2, x + 6, y + 5, x - 2, y + 6.4));
  fill(g, '#665650', loop(x - 5, y, x - 1, y - 4, x + 5, y - 1, x + 2, y + 4));
  pen(g, '#7d9a62', 1.6, (p) => { p.moveTo(x, y + 1); p.lineTo(x + 1, y - 4); });
  fill(g, '#8fae72', (p) => { ell(x - 3, y - 5, 3.6, 2, 0.5)(p); ell(x + 5, y - 6, 3.6, 2, -0.6)(p); });
  flat(g, poly(x + 9, y - 6, x + 17, y - 8, x + 18, y - 3, x + 10, y - 1), '#d6c6a6', { w: 0.9, rim: 0 }); pen(g, '#8d6f52', 1.4, (p) => { p.moveTo(x + 13.6, y - 2); p.lineTo(x + 14.6, y + 4); });
  fill(g, Z.coral, heart(x + 13.6, y - 4.6, 1.8));
}
const paws = (g, P) => { const L = []; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], d = hyp(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax); for (let s = 0; s < d; s += 9) L.push([ax + ((bx - ax) * s) / d, ay + ((by - ay) * s) / d, a]); } L.forEach(([x, y, a], i) => { const o = i & 1 ? 2.6 : -2.6, u = x - Math.sin(a) * o, v = y + Math.cos(a) * o; fill(g, alpha('#4b4560', 0.4 * (1 - (i / L.length) * 0.8)), (p) => { ell(u, v, 1.7, 1.9, a)(p); for (const q of [-0.8, 0, 0.8]) ell(u + Math.cos(a + q) * 2.9, v + Math.sin(a + q) * 2.9, 0.9)(p); }); }); };
function cafe(g) {
  const floor = (p) => { p.moveTo(-10, 664); p.lineTo(92, 664); p.quadraticCurveTo(146, 668, 148, 722); p.lineTo(148, 812); p.lineTo(-10, 812); p.closePath(); };
  fill(g, alpha(SHADE, 0.16), (p) => at(p, 4, 3, 0, 1, floor));
  shape(g, floor, '#c99f8a', { w: 1.6, ink: '#7f7078', rim: 0, clip: (p) => {
    fill(p, '#dcbfa2', (q) => { for (let i = -4; i < 18; i++) for (let j = 0; j < 18; j++) if ((i + j) & 1) { const x = (i - j) * 9 + 70, y = 640 + (i + j) * 9; if (x > -20 && x < 160) { q.moveTo(x, y - 9); q.lineTo(x + 9, y); q.lineTo(x, y + 9); q.lineTo(x - 9, y); q.closePath(); } } });
    pen(p, '#8f7678', 9, floor); pen(p, '#dccab4', 6, floor);
  } });
  for (const [x, y, w, h] of [[8, 659, 62, 11], [142.5, 738, 11, 56]]) {
    fill(g, alpha(SHADE, 0.16), rrect(x + 4, y + 2.4, w, h, 3)); flat(g, rrect(x, y, w, h, 3), '#b07c62', { w: 1.1, rim: 0 }); flat(g, rrect(x + 1.8, y + 1.8, w - 3.6, h - 3.6, 2.4), Z.leaf, { w: 0.9, rim: 0.12 });
    const R = rnd(x + 3), F = []; for (let i = 5; i < Math.max(w, h) - 3; i += 6.2) F.push(w > h ? [x + i, y + h / 2 + (R() - 0.5) * 3, 2.5, R() * 2] : [x + w / 2 + (R() - 0.5) * 3, y + i, 2.5, R() * 2]);
    F.forEach((f, i) => fill(g, [Z.milk, Z.coral, Z.butter][i % 3], (p) => bloom(p, ...f)));
  }
  const table = (x, y) => { cast(g, ell(x, y, 10), 9, 0.18); flat(g, ell(x, y, 10), '#ddd3c6', { w: 1.2, ink: '#86777a' }); };
  const chair = (x, y, r) => { cast(g, (p) => at(p, x, y, r, 1, rrect(-5, -5, 10, 10, 3)), 7, 0.16); at(g, x, y, r, 1, (c) => { flat(c, rrect(-5, -5, 9, 10, 3), '#b78f6c', { w: 1 }); pen(c, '#7a5c4a', 2.2, (p) => { p.moveTo(-5, -5.4); p.quadraticCurveTo(-7.6, 0, -5, 5.4); }); }); };
  chair(78, 690, 0.35); chair(108, 704, 3.4); table(93, 697);
  flat(g, ell(90, 694, 3.2), '#f3ede2', { w: 0.9, rim: 0 }); fill(g, '#8a6148', ell(90, 694, 1.9));                        // coffee
  flat(g, ell(97, 700, 4), '#f3ede2', { w: 0.9, rim: 0 }); pen(g, '#c99a5c', 2.6, (p) => p.arc(97, 701, 2.2, 3.5, 6));       // croissant
  parasol(g, 33, 704, 28, '#b9827a', 0.2); parasol(g, 98, 762, 29, '#93a58c', 0.5); parasol(g, 22, 780, 26, '#b9827a', 0.05);
}

export const plaza = {
  ground(g, geo, W, H) {
    const far = pathDist(geo.lanes);
    g.save();
    cobbles(g, geo, W, H, far);
    lanes(g, geo, PATH_W + 16, alpha('#43375a', 0.12));
    lanes(g, geo, PATH_W + 11, alpha('#43375a', 0.2));
    lanes(g, geo, PATH_W + 7, '#786c7a');
    street(g, geo);
    puddle(g, 112, 350, 0.95, -0.2); puddle(g, 566, 458, 0.9, 0.12); puddle(g, 222, 244, 0.5, 0.1);
    paws(g, [[92, 362], [64, 374], [42, 404], [36, 470], [42, 540], [36, 600], [48, 658]]);
    hopscotch(g, 337, 262, 0.04);
    doodles(g, 446, 730, -0.06);
    for (const [x, y, a] of [[150, 217, 0], [404, 270, 0], [582, 422, 1.571], [156, 572, 1.571]]) drain(g, x, y, a);
    fountain(g, geo.map.blocks[0][0], geo.map.blocks[0][1]);
    rosette(g, 336, -8, [[38, 50, null], [24, 38, Z.coral], [11, 24, Z.butter], [0, 11, Z.lilac]], 0, Math.PI, 3);
    rosette(g, 650, 810, [[86, 98, null], [68, 86, Z.lilac], [58, 68, null], [34, 58, Z.coral], [0, 34, Z.butter]], Math.PI, 4.72, 4);
    bed(g, 606, 250, 60, 122);
    cafe(g);
    bicycle(g, 594, 644); sprout(g, 606, 134); icecream(g, 552, 706, 0.5); newspaper(g, 206, 44, 0.35);
    bench(g, 176, 15, 0); bench(g, 625, 462, 1.571); bench(g, 480, 787, 3.1416); bench(g, 15, 470, -1.571);
    lamp(g, 18, 566); lamp(g, 598, 196, 60); lamp(g, 600, 560, 60); lamp(g, 372, 784, 62); lamp(g, 240, 26, 62);
    crumbs(g, 180, 40, 20, 24, 8); crumbs(g, 128, 640, 12, 18, 9);
    // the houses outside the board: gables, the clock tower, and a flat roof with a chimney and a cat
    const L = thrown([[-90, 46], [-90, 40], [-46, 76], [-2, 40], [-2, 46], [4, 46], [4, 64], [72, 64], [72, 44], [78, 40], [114, 70], [122, 63], [122, 78], [134, 78], [134, 53], [150, 40], [150, 46], [168, 46], [168, 108], [162, 108], [162, 117], [168, 117], [197, 172], [226, 117], [232, 117], [232, 108], [226, 108], [226, 62], [328, 62], [328, 0], [354, 0], [354, 44], [350, 40], [392, 68], [434, 40], [430, 44], [430, 20], [520, 20], [520, 0]]);
    const Q = rnd(63), moss = []; for (let i = 0; i < 900 && moss.length < 46; i++) { const x = Q() * W, y = Q() * H, d = far(x, y); if (d > 26 && d < 34 && hyp(x - 320, y - 420) > 68 && hyp(x - 320, y - 738) > 60) moss.push([x, y, (Q() - 0.5) * 0.8, 4.5 + Q() * 3]); }
    pen(g, alpha('#5f7558', 0.75), 1.2, (p) => moss.forEach(([x, y, r, k]) => tuft(p, x, y, r, k))); pen(g, alpha('#90a67c', 0.8), 1.1, (p) => moss.forEach(([x, y, r, k], i) => i % 2 && tuft(p, x + 2, y + 0.8, r + 0.3, k * 0.8)));
    { const T = ['#b89a66', '#ad806f', '#949b69'], L = []; for (let i = 0; i < 300 && L.length < 17; i++) { const x = 440 + Q() * 200, y = Q() * 235; if (far(x, y) > 28 && hyp(x - 552, y - 40) > 40) L.push([x, y, Q() * TAU, 0.75 + Q() * 0.35, T[L.length % 3]]); } leafy(g, L); }
    dapple(g, 646, -6, 176, 150, 21, 0.15);
    g.fillStyle = 'rgba(255,214,150,.13)'; g.fillRect(0, 0, W, H);
    fill(g, alpha(SHADE, 0.28), (p) => {
      p.moveTo(-10, 520); for (let i = L.length - 1; i >= 0; i--) p.lineTo(L[i][0], L[i][1]); p.lineTo(-10, -100); p.closePath();
      p.save(); p.transform(SUN[1] * 1.25, -SUN[0] * 1.25, SUN[0] * 1.25, SUN[1] * 1.25, 55, 303);
      p.moveTo(-9, -9); p.lineTo(-9, 4); p.quadraticCurveTo(-9, 13, -4.6, 16); p.quadraticCurveTo(-7, 18, -7, 22); p.lineTo(-7.6, 32); p.lineTo(-2.6, 27.6); p.lineTo(2.6, 27.6); p.lineTo(7.6, 32); p.lineTo(7, 22); p.quadraticCurveTo(7, 18, 4.6, 16); p.quadraticCurveTo(8, 13, 9, 7); p.quadraticCurveTo(17, 7, 17, 15); p.lineTo(20, 15); p.quadraticCurveTo(20, 3, 9, 3); p.lineTo(9, -9); p.closePath();
      p.restore();
    });
    { const v = g.createRadialGradient(350, 440, 250, 350, 440, 560); v.addColorStop(0, alpha(SHADE, 0)); v.addColorStop(1, alpha('#5a3360', 0.13)); g.fillStyle = v; g.fillRect(0, 0, W, H); }
    g.restore();
  },
  hole(g, o) {
    const lid = (o.t ? 0.12 : 0);
    fill(g, alpha(SHADE, 0.25), (p) => p.ellipse(3, 3, 33, 32, 0, 0, TAU));
    shape(g, ell(0, 0, 30), '#8b8390', { w: 2.2, rim: 0.16, rimW: 2 });                                        // cast iron frame
    pen(g, alpha(INK, 0.35), 1.3, (p) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; p.moveTo(Math.cos(a) * 27.6, Math.sin(a) * 27.6); p.lineTo(Math.cos(a) * 29, Math.sin(a) * 29); } });
    shape(g, ell(0, 0, 26.6), o.color, { w: 2, rim: 0 });                                                      // the lane colour
    pen(g, alpha('#fffdf0', 0.6), 1.8, (p) => { p.arc(0, 0, 23.6, 3.4, 4.5); p.moveTo(Math.cos(4.75) * 23.6, Math.sin(4.75) * 23.6); p.arc(0, 0, 23.6, 4.75, 4.95); });
    shape(g, ell(0, 0, 20), '#3a2b45', { w: 2.4, rim: 0, clip: (p) => {
      pen(p, '#544263', 1.6, (q) => { for (const [r, n, f] of [[18.4, 14, 0], [15, 12, 0.5], [11.8, 9, 0]]) { q.moveTo(r, 0); q.arc(0, 0, r, 0, TAU); for (let i = 0; i < n; i++) { const a = ((i + f) / n) * TAU; q.moveTo(Math.cos(a) * r, Math.sin(a) * r); q.lineTo(Math.cos(a) * (r + 3.4), Math.sin(a) * (r + 3.4)); } } });      // a brick shaft going down
      const d = p.createRadialGradient(0, 2, 4, 0, 2, 20); d.addColorStop(0, '#120a18'); d.addColorStop(0.55, alpha('#120a18', 0.92)); d.addColorStop(1, alpha('#120a18', 0)); p.fillStyle = d; p.fillRect(-21, -21, 42, 42);
      for (let i = 0; i < 3; i++) pen(p, ['#a79db0', '#7b7088', '#51465f'][i], 2.2 - i * 0.3, (q) => { q.moveTo(-6 + i * 0.8, -15.5 + i * 5); q.lineTo(6 - i * 0.8, -15.5 + i * 5); });
    } });
    at(g, 21, -20, lid, 1, (c) => {                                                                              // the lid, pushed aside
      fill(c, alpha(INK, 0.35), ell(-1.6, 3, 14.6));
      shape(c, ell(0, 0, 14), '#6f6878', { w: 2.2, rim: 0.16, rimW: 2, hi: [-4, -6, 5, 2.6, -0.6, 0.35] });
      pen(c, '#4a4356', 1.6, (p) => { p.moveTo(9.6, 0); p.arc(0, 0, 9.6, 0, TAU); for (const k of [-4.6, 0, 4.6]) { p.moveTo(-6.6, k); p.lineTo(6.6, k); } });
    });
  },
};

// ================================================================ DINO VALLEY
// Golden hour, a very long time ago. The sun stands low at the top left, so every shadow reaches to the lower right.
const { sin, cos, min, max, sqrt, atan2, PI } = Math, LOW = [0.84, 0.54], YARD = 50;
const V = {
  hi: '#bcc47a', lo: '#5b7f56', dark: '#2b4c48', dusk: '#27365a',
  rim: '#5b573b', edge: '#cfb686', mid: '#e0cc9e', top: '#ecdeb7', lit: '#f8eed0',
  bone: '#ddd3b3', boneInk: '#83775a', slab: '#a6a68a', slabInk: '#70745f',
  fern: ['#3a6349', '#588853', '#86ad62', '#cbd28a'], cycad: ['#345e55', '#548977', '#88b494', '#d6dda9'],
  rock: '#84717a', rockHi: '#c0a494', rockLo: '#4b3f4c', lava: '#e5823f', glow: '#f7bd60',
  mud: '#85784f', water: '#5f8d7e', water2: '#9dbd97', pad: '#86a65f', petal: '#e6b2b2', gold: '#dcb85c',
};
const many = (g, c, list, fn) => fill(g, c, (p) => { for (const q of list) fn(p, ...q); });                            // a crowd of small shapes, one fill
const shady = (g, path, d, a = 0.24) => fill(g, alpha(V.dusk, a), (p) => at(p, LOW[0] * d, LOW[1] * d, 0, 1, path));    // the soft shadow of something low
const within = (g, path, fn) => { g.save(); g.beginPath(); path(g); g.clip(); fn(g); g.restore(); };
// pressed into the ground: a dark wall on the sunny side, then the floor, moved along the light
const pressed = (g, path, d, wall, floor) => { fill(g, wall, path); within(g, path, (c) => fill(c, floor, (p) => at(p, LOW[0] * d, LOW[1] * d, 0, 1, path))); };
const leaf = (g, x, y, a, l, w) => { const u = cos(a), v = sin(a); g.moveTo(x, y); g.quadraticCurveTo(x + u * l * 0.45 - v * w, y + v * l * 0.45 + u * w, x + u * l, y + v * l); g.quadraticCurveTo(x + u * l * 0.45 + v * w, y + v * l * 0.45 - u * w, x, y); };
const puff = (g, x, y, rx, ry, n, a0 = 0, d = 0.16) => { const e = 1 / cos(PI / n) + d; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * TAU, m = a - PI / n, u = x + cos(a) * rx, v = y + sin(a) * ry; if (i) g.quadraticCurveTo(x + cos(m) * rx * e, y + sin(m) * ry * e, u, v); else g.moveTo(u, v); } };     // a cushion with a scalloped hem
const rough = (R, x, y, rx, ry, n = 10, j = 0.14) => { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, k = 1 - j + R() * j * 2; p.push(x + cos(a) * rx * k, y + sin(a) * ry * k); } return loop(...p); };
const chunk = (R, x, y, rx, ry, n = 7, t = 0.26) => { const p = [], a0 = R() * 6; for (let i = 0; i < n; i++) { const a = a0 + ((i + (R() - 0.5) * 0.5) / n) * TAU, k = 0.92 + R() * 0.16; p.push(x + cos(a) * rx * k, y + sin(a) * ry * k); } return (g) => cut(g, p, t); };
// soft random hills (0..1) to sow things by, so that they grow in colonies
const hills = (seed, step) => { const R = rnd(seed), w = Math.ceil(700 / step) + 3, T = Array.from({ length: w * (Math.ceil(860 / step) + 3) }, R), e = (t) => t * t * (3 - 2 * t); return (x, y) => { const u = x / step + 1, v = y / step + 1, i = u | 0, j = v | 0, a = e(u - i), b = e(v - j), q = j * w + i; return (T[q] * (1 - a) + T[q + 1] * a) * (1 - b) + (T[q + w] * (1 - a) + T[q + w + 1] * a) * b; }; };

// distance to the nearest lane from a coarse grid (quick enough to ask for every sprig of moss), and the rim of the joined path
function scout(geo) {
  const C = 8, cw = 84, ch = 104, F = new Float32Array(cw * ch).fill(2e4), N = geo.map.nest, rim = [];
  for (const L of geo.lanes) for (let k = 0; k < L.n; k += 2) {
    const ci = (L.X[k] / C + 1) | 0, cj = (L.Y[k] / C + 1) | 0;
    for (let j = max(0, cj - 14); j < min(ch, cj + 15); j++) for (let i = max(0, ci - 14); i < min(cw, ci + 15); i++) { const dx = (i - 1) * C - L.X[k], dy = (j - 1) * C - L.Y[k], q = j * cw + i; F[q] = min(F[q], dx * dx + dy * dy); }
  }
  for (let q = 0; q < F.length; q++) F[q] = sqrt(F[q]);
  const far = (x, y) => { const u = max(0, min(cw - 1.01, x / C + 1)), v = max(0, min(ch - 1.01, y / C + 1)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * cw + i; return (F[q] * (1 - a) + F[q + 1] * a) * (1 - b) + (F[q + cw] * (1 - a) + F[q + cw + 1] * a) * b; };
  const nest = (x, y) => hyp(x - N.x, y - N.y);
  geo.lanes.forEach((L, li) => { for (let k = 3; k < L.n - 3; k++) {
    const tx = L.X[k + 1] - L.X[k - 1], ty = L.Y[k + 1] - L.Y[k - 1], m = hyp(tx, ty) || 1;
    for (const s of [1, -1]) { const nx = (-ty / m) * s, ny = (tx / m) * s, x = L.X[k] + nx * HALF, y = L.Y[k] + ny * HALF; if (far(x, y) > HALF - 2 && nest(x, y) > YARD - 1) rim.push([x, y, nx, ny, li, k * 4]); }
  } });
  for (let a = 0; a < TAU; a += 4 / YARD) { const nx = cos(a), ny = sin(a), x = N.x + nx * YARD, y = N.y + ny * YARD; if (far(x, y) > HALF - 1) rim.push([x, y, nx, ny, -1, 999]); }
  return { far, nest, rim, free: (x, y, d = 4) => far(x, y) > HALF + d && nest(x, y) > YARD + d };
}

// ---- the ground: colonies of moss, dot by dot (small dots at the edge of a colony, large ones in the middle), sown with star moss
function mossy(g, S, R, W, H) {
  const k = g.createLinearGradient(0, 0, W * 0.8, H); k.addColorStop(0, '#93a262'); k.addColorStop(1, '#668a62'); g.fillStyle = k; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) glow(g, R() * W, R() * H, 90 + R() * 80, i % 2 ? '#c4bd6c' : '#477358', 0.24);
  const a = hills(3, 84), b = hills(8, 31), c = hills(5, 70), L = [[], [], []], A = [], B = [];
  for (let y = 4; y < H + 4; y += 8.6) for (let x = 4; x < W + 4; x += 8.6) {
    const u = x + (R() - 0.5) * 7, v = y + (R() - 0.5) * 7; if (!S.free(u, v, -4)) continue;
    const n = a(u, v) * 0.66 + b(u, v) * 0.34, m = c(u, v) * 0.6 + b(v * 0.8, u * 0.8) * 0.4, put = (l, t) => { const r = min(7.4, 1.6 + t * 46); L[l].push([u, v, r]); };
    if (n > 0.52) put(0, n - 0.52); if (n > 0.63) put(1, n - 0.63); if (m > 0.58 && n < 0.5) put(2, m - 0.58);
    if (S.free(u, v, 3) && R() < 0.3) (n > 0.5 ? A : B).push([u, v, 1.9 + R() * 1.7, R() * 2]);
  }
  const dots = (c, l, d) => many(g, c, L[l], (p, x, y, r) => { p.moveTo(x + d + r, y + d); p.arc(x + d, y + d, r, 0, TAU); });
  dots(alpha('#4e7a55', 0.3), 2, 0); dots(alpha('#a9b66c', 0.42), 0, 0); dots(alpha('#bcc275', 0.36), 1, 0);
  const stars = (L, c, w) => pen(g, c, w, (p) => { for (const [x, y, r, q] of L) for (let i = 0; i < 5; i++) { const e = q + i * 1.257; p.moveTo(x, y); p.lineTo(x + cos(e) * r, y + sin(e) * r); } });
  stars(B, alpha('#4b7653', 0.45), 1.1); stars(A, alpha('#d6d58c', 0.46), 1.1);
}

// ---- the trodden path: one stroke through all lanes and the yard round the nest
const track = (g, geo, w, c, dx = 0, dy = 0) => { const N = geo.map.nest, r = YARD - HALF; g.save(); g.translate(dx, dy); line(g, (p) => { trace(geo)(p); for (const q of [r, 10]) { p.moveTo(N.x + q, N.y); p.arc(N.x, N.y, q, 0, TAU); } }, w, c); g.restore(); };
function clay(g, geo, S, R) {
  track(g, geo, PATH_W + 17, alpha(V.dark, 0.12)); track(g, geo, PATH_W + 11, alpha(V.dark, 0.18)); track(g, geo, PATH_W + 5, V.rim);
  track(g, geo, PATH_W, V.edge); track(g, geo, PATH_W - 5, V.mid, 0.9, 1.5); track(g, geo, PATH_W - 18, V.top, 0.9, 1.4);
  geo.lanes.forEach((L, i) => { const k = g.createRadialGradient(L.X[0], L.Y[0], 30, L.X[0], L.Y[0], 150), c = ['#8d9a55', '#7d5f66', '#7c7146'][i], a = [0.3, 0.42, 0.42][i]; k.addColorStop(0, alpha(c, a)); k.addColorStop(1, alpha(c, 0)); line(g, (p) => { for (let j = 0; j < 48; j++) p[j ? 'lineTo' : 'moveTo'](L.X[j], L.Y[j]); }, PATH_W, k); });     // green, ashen or muddy near its hole
  const dab = [[], [], []], peb = [], ruts = [];
  for (const [x, y, nx, ny] of S.rim) {
    for (let i = 0; i < 3; i++) if (R() < [0.32, 0.28, 0.24][i]) { const d = [2 + R() * 5, 9 + R() * 5, 5.5 + R() * 4][i], l = 7 + R() * 9, a = atan2(nx, -ny) + (R() - 0.5) * 0.3; dab[i].push([x - nx * d - cos(a) * l / 2, y - ny * d - sin(a) * l / 2, a, l, 1.2 + R() * 1.6]); }
    if (R() < 0.13) { const d = R() * 7 - 1.5, r = 1.1 + R() * R() * 2.3; peb.push([x - nx * d, y - ny * d, r, r * 0.78, R() * 3]); }
  }
  dab.forEach((L, i) => many(g, alpha([V.edge, V.mid, V.top][i], 0.8), L, leaf));
  geo.lanes.forEach((L, q) => { for (let s = 16 + q * 5; s < L.n - 26; s += 33) { const P = []; for (let j = s; j < s + 23; j++) { const tx = L.X[j + 1] - L.X[j - 1], ty = L.Y[j + 1] - L.Y[j - 1], m = hyp(tx, ty) || 1, f = sin(j * 0.52 + q * 2) * 4.4 + sin(j * 0.071 + q) * 5; P.push([L.X[j] - (ty / m) * f, L.Y[j] + (tx / m) * f]); } ruts.push(P); } });
  const rut = (c, w, dx, dy) => pen(g, c, w, (p) => { for (const P of ruts) P.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x + dx, y + dy)); });
  rut(alpha(V.lit, 0.7), 2.4, 0.9, 1); rut(alpha(V.rim, 0.2), 2, 0, 0);
  many(g, alpha(V.rim, 0.5), peb, (p, x, y, a, b, r) => ell(x + 0.7, y + 1, a + 0.3, b + 0.3, r)(p));
  ['#b6aa88', '#d8cdb0', '#9f9478'].forEach((c, i) => many(g, c, peb.filter((_, j) => j % 3 === i), (p, ...e) => ell(...e)(p)));
}
// moss leans over the rim here and there. Near the holes each lane grows its own trimmings: fern tips, cinders, mud
function trimmings(g, S, R) {
  const M = [[], []], F = [], C = [], B = [];
  for (const [x, y, nx, ny, li, s] of S.rim) {
    const q = R(), r = 2.6 + R() * 2.8, near = s > 40 && s < 250 && q < 0.2 * (1 - s / 300);
    if (near && li === 0) { const a = atan2(ny, nx); for (let i = -2; i < 3; i++) F.push([x - nx, y - ny, a + i * 0.42 + (R() - 0.5) * 0.3, 11 - Math.abs(i) * 2 + R() * 3, 2]); }
    else if (near && li === 1) C.push([x + nx * (2 + R() * 5), y + ny * (2 + R() * 5), 2 + R() * 2.6, R() * 9]);
    else if (near && li === 2) { const a = atan2(ny, nx); for (let i = -2; i < 3; i++) B.push([x - nx + ny * i * 1.5, y - ny - nx * i * 1.5, a + i * 0.16 + (R() - 0.5) * 0.3, 10 - Math.abs(i) * 1.6 + R() * 5, 1]); }
    else if (q > 0.925) M[R() < 0.5 ? 0 : 1].push([x + nx * (r * 0.8 + 0.8), y + ny * (r * 0.8 + 0.8), r * 1.25, r, 6, R() * 6]);
  }
  M.forEach((l, i) => { many(g, alpha(V.dark, 0.24), l, (p, x, y, ...q) => puff(p, x + 1, y + 1.6, ...q)); many(g, ['#7f9b5f', '#8ea566'][i], l, puff); many(g, alpha(V.hi, 0.4), l, (p, x, y, a, b, n, r) => puff(p, x - a * 0.15, y - b * 0.2, a * 0.65, b * 0.6, n, r)); });
  many(g, alpha(V.dusk, 0.25), F, (p, x, y, a, l, w) => leaf(p, x + 1.4, y + 1.4, a, l, w)); many(g, V.fern[1], F.filter((_, i) => i % 2), leaf); many(g, V.fern[2], F.filter((_, i) => i % 2 === 0), leaf);
  many(g, alpha(V.dusk, 0.22), B, (p, x, y, a, l, w) => leaf(p, x + 1.4, y + 1.4, a, l, w)); many(g, '#4f8271', B.filter((_, i) => i % 2), leaf); many(g, '#86ad83', B.filter((_, i) => i % 2 === 0), leaf);
  many(g, alpha(V.dusk, 0.3), C, (p, x, y, r, a) => star(x + 1, y + 1.2, 3, r, r * 0.8, a)(p)); many(g, '#6c5c66', C, (p, x, y, r, a) => star(x, y, 3, r, r * 0.8, a)(p)); many(g, '#a08a8c', C, (p, x, y, r, a) => star(x - 0.5, y - 0.6, 3, r * 0.55, r * 0.42, a)(p));
}

// ---- plants
// a giant fern from above: a shuttlecock of arching fronds, each side of a rib lit or shaded as it faces the sun
function fern(g, x, y, r, a0, a1, n, seed, T = V.fern) {
  const R = rnd(seed), F = []; for (let i = 0; i < n; i++) F.push([a0 + ((a1 - a0) * (i + 0.5)) / n + (R() - 0.5) * 0.2, r * (0.84 + R() * 0.28), (R() - 0.5) * 0.9]);
  const P = ([a, l, b], t) => { const q = a + b * t * t; return [x + cos(q) * l * t, y + sin(q) * l * t]; }, wide = (t) => r * 0.25 * sin(PI * (0.17 + 0.81 * t));
  const walk = (f, fn) => { const m = max(5, Math.round(f[1] / 5)); for (let i = 0; i <= m; i++) { const t = 0.14 + (0.86 * i) / m, [u, v] = P(f, t), [p, q] = P(f, t + 0.03); fn(u, v, atan2(q - v, p - u), t, wide(t)); } };
  const body = (p, f) => { const A = [], B = []; walk(f, (u, v, a, t, w) => { A.push([u - sin(a) * w * 0.8 + cos(a) * w * 0.5, v + cos(a) * w * 0.8 + sin(a) * w * 0.5]); B.push([u + sin(a) * w * 0.8 + cos(a) * w * 0.5, v - cos(a) * w * 0.8 + sin(a) * w * 0.5]); }); p.moveTo(x, y); for (const q of A) p.lineTo(...q); for (const q of B.reverse()) p.lineTo(...q); p.closePath(); };
  fill(g, alpha(V.dusk, 0.24), (p) => at(p, LOW[0] * r * 0.15, LOW[1] * r * 0.15, 0, 1, (q) => F.forEach((f) => body(q, f))));
  for (const j of [1, 0]) {
    const G = F.filter((_, i) => i % 2 === j), lit = [], dim = [];
    fill(g, T[0], (p) => G.forEach((f) => body(p, f)));
    for (const f of G) walk(f, (u, v, a, t, w) => { for (const s of [-1, 1]) (s * (sin(a) * LOW[0] - cos(a) * LOW[1]) > 0 ? lit : dim).push([u, v, a + s * (1.2 - 0.45 * t), w * 1.06, 1.6 + w * 0.06]); });
    many(g, j ? mix(T[1], T[0], 0.35) : T[1], dim, leaf); many(g, j ? mix(T[2], T[1], 0.5) : T[2], lit, leaf);
    pen(g, T[3], 1.1, (p) => G.forEach((f) => { p.moveTo(x, y); for (let i = 1; i < 8; i++) p.lineTo(...P(f, i / 8)); }));
  }
}
// a cycad: stiff comb leaves round a scaly golden cone
function cycad(g, x, y, r, n, seed, T = V.cycad) {
  const R = rnd(seed), F = []; for (let i = 0; i < n; i++) F.push([((i + (R() - 0.5) * 0.3) / n) * TAU, r * (0.88 + R() * 0.2)]);
  const blade = (p, [a, l]) => leaf(p, x, y, a, l, r * 0.2), comb = (L, k, s) => (p) => { for (const [a, l] of L) { if (s && sin(a) * LOW[0] * k - cos(a) * LOW[1] * k < 0) continue; for (let t = 0.24; t < 0.97; t += 3.6 / r) { const u = x + cos(a) * l * t, v = y + sin(a) * l * t, w = r * 0.24 * sin(PI * (0.1 + 0.86 * t)), b = a + k * 0.75; p.moveTo(u, v); p.lineTo(u + cos(b) * w, v + sin(b) * w); } } };
  fill(g, alpha(V.dusk, 0.26), (p) => at(p, LOW[0] * r * 0.16, LOW[1] * r * 0.16, 0, 1, (q) => F.forEach((f) => blade(q, f))));
  for (const j of [1, 0]) {
    const L = F.filter((_, i) => i % 2 === j); fill(g, T[0], (p) => L.forEach((f) => blade(p, f)));
    pen(g, T[0], 2.8, (p) => { comb(L, 1)(p); comb(L, -1)(p); }); pen(g, j ? mix(T[1], T[0], 0.3) : T[1], 1.5, (p) => { comb(L, 1)(p); comb(L, -1)(p); }); pen(g, j ? mix(T[2], T[1], 0.5) : T[2], 1.5, (p) => { comb(L, 1, 1)(p); comb(L, -1, 1)(p); });
    pen(g, T[3], 1, (p) => L.forEach(([a, l]) => { p.moveTo(x + cos(a) * r * 0.15, y + sin(a) * r * 0.15); p.lineTo(x + cos(a) * l * 0.95, y + sin(a) * l * 0.95); }));
  }
  const c = r * 0.19, S = []; for (let i = 34; i > 0; i--) { const d = c * sqrt(i / 34), a = i * 2.39996; S.push([x + cos(a) * d, y + sin(a) * d]); }
  fill(g, '#6f5537', (p) => p.arc(x, y, c * 1.2, 0, TAU)); for (const [u, v] of S) { fill(g, '#8a6539', ell(u + 0.5, v + 0.6, r * 0.052)); fill(g, '#d6a95a', ell(u, v, r * 0.042)); }
}
function curl(g, x, y, s, m = 1) {                                                                            // a young frond, still rolled up
  const p = (c) => { c.moveTo(0, 0); c.quadraticCurveTo(-m * 3, -9, 0, -15); for (let i = 0; i < 20; i++) { const a = PI - i * 0.5, r = 5.6 - i * 0.24; c.lineTo(m * (5.6 + cos(a) * r), -17 - sin(a) * r); } };
  at(g, x + LOW[0] * 2.6, y + LOW[1] * 2.6, 0, s, (c) => pen(c, alpha(V.dusk, 0.24), 4.8, p));
  at(g, x, y, 0, s, (c) => { pen(c, V.fern[0], 5.2, p); pen(c, '#9dbb69', 3, p); });
}
function ginkgo(g, L) {                                                                                       // golden fans from a tree that is still around today
  const fan = (p, x, y, a, r) => at(p, x, y, a, r, (q) => { q.moveTo(-0.5, 0); q.quadraticCurveTo(0, -0.3, 0.42, -0.98); q.quadraticCurveTo(0.96, -0.72, 0.98, -0.14); q.lineTo(0.66, 0); q.lineTo(0.98, 0.14); q.quadraticCurveTo(0.96, 0.72, 0.42, 0.98); q.quadraticCurveTo(0, 0.3, -0.5, 0); q.closePath(); });
  many(g, alpha(V.dusk, 0.24), L, (p, x, y, a, r) => fan(p, x + 1.1, y + 1.2, a, r)); many(g, V.gold, L.filter((_, i) => i % 3), fan); many(g, '#c89c4c', L.filter((_, i) => i % 3 === 0), fan);
  pen(g, '#b08a45', 0.8, (p) => { for (const [x, y, a, r] of L) { p.moveTo(x - cos(a) * r * 1.5, y - sin(a) * r * 1.5); p.lineTo(x + cos(a) * r * 0.3, y + sin(a) * r * 0.3); } });
}

// ---- who was here
const CLAW = (g) => { ell(-21, 0, 17, 13.5)(g); ell(-3, 0, 17, 15.5)(g); ell(15, 0, 24, 10.6)(g); leaf(g, 38, 0, 0, 15, 4); for (const k of [-1, 1]) { ell(5, k * 19, 22, 9.8, k * 0.62)(g); leaf(g, 21.6, k * 31, k * 0.62, 14, 3.8); } };
function stomp(g, x, y, a, s, wet) {                                                                          // one footprint of somebody very large
  const P = (p) => at(p, x, y, a, s, CLAW);
  fill(g, alpha('#d0d28c', 0.5), (p) => at(p, 2, 2.6, 0, 1, P)); pressed(g, P, 6, '#4c6a4e', wet ? '#86ac9a' : '#71855a');
  if (wet) within(g, P, (c) => { fill(c, alpha('#d9ead2', 0.55), (p) => at(p, x, y, a, s, (q) => { ell(6, 4, 17, 4.6)(q); ell(-20, 4, 8, 5)(q); })); pen(c, alpha('#f4fbe9', 0.6), 1.2, (p) => { p.moveTo(x + 15, y + 9); p.ellipse(x + 8, y + 9, 7, 4.4, 0, 0, TAU); }); });
}
function patter(g, P, s) {                                                                                     // and of somebody very small, in a hurry
  const L = []; for (let i = 1, o = 1, k = 0; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], d = hyp(bx - ax, by - ay), a = atan2(by - ay, bx - ax); for (; k < d; k += 13, o = -o) L.push([ax + ((bx - ax) * k) / d - sin(a) * o * 3, ay + ((by - ay) * k) / d + cos(a) * o * 3, a]); k -= d; }
  fill(g, alpha('#47503c', 0.42), (p) => L.forEach(([x, y, a]) => at(p, x, y, a, s, CLAW)));
}
// a flat stone in the moss
function slab(g, seed, x, y, rx, ry, c = V.slab, rot = 0) { const p = (q) => at(q, x, y, rot, 1, chunk(rnd(seed), 0, 0, rx, ry, 8)); shady(g, p, 3.4, 0.28); shape(g, p, c, { w: 1.3, ink: V.slabInk, rim: 0.08, rimW: 1.6, clip: (q) => fill(q, alpha('#fff3cf', 0.16), rough(rnd(seed + 9), x - rx * 0.2, y - ry * 0.2, rx * 0.72, ry * 0.66)) }); }
const carve = (g, x, y, rot, s, fn) => { at(g, x + 0.9, y + 1, rot, s, (c) => pen(c, alpha('#f5eed2', 0.6), 1.5 / s, fn)); at(g, x, y, rot, s, (c) => pen(c, alpha('#5f5f48', 0.85), 1.4 / s, fn)); };       // a line cut in stone, lit from the top left
function ammonite(g, x, y, r, rot) {
  const d = (t) => r * Math.pow(0.52, t / TAU);
  fill(g, alpha('#8a8768', 0.3), ell(x, y, r * 0.98));
  carve(g, x, y, rot, 1, (p) => { for (let t = 0; t < 19; t += 0.25) p[t ? 'lineTo' : 'moveTo'](cos(t) * d(t), sin(t) * d(t)); for (let t = 0.1; t < 12; t += 0.36) { const a = d(t) * 0.97, b = d(t + TAU) * 1.08, m = (a + b) / 2; p.moveTo(cos(t) * a, sin(t) * a); p.quadraticCurveTo(cos(t + 0.13) * m, sin(t + 0.13) * m, cos(t) * b, sin(t) * b); } });
}
function trilobite(g, x, y, s, rot) {
  const head = (p) => { p.moveTo(-15, 0); p.bezierCurveTo(-16, -19, 16, -19, 15, 0); p.quadraticCurveTo(15.4, 6, 17, 10); p.quadraticCurveTo(12, 5, 11, 0); p.quadraticCurveTo(0, 4, -11, 0); p.quadraticCurveTo(-12, 5, -17, 10); p.quadraticCurveTo(-15.4, 6, -15, 0); p.closePath(); };
  const body = loop(-12.4, 2, 0, 3, 12.4, 2, 11, 12, 6, 21, 0, 24, -6, 21, -11, 12), ink = '#63624c';
  at(g, x, y - 3, rot, s, (c) => {
    at(c, 1, 1.2, 0, 1, (q) => { fill(q, alpha('#f5eed2', 0.5), head); fill(q, alpha('#f5eed2', 0.5), body); });
    flat(c, body, '#8f8e72', { w: 1.3, ink, rim: 0, clip: (q) => { pen(q, ink, 1.1, (p) => { for (let i = 0; i < 7; i++) { const v = 4.6 + i * 2.9; p.moveTo(-13, v + 2.6); p.quadraticCurveTo(-5, v - 1.4, 0, v); p.quadraticCurveTo(5, v - 1.4, 13, v + 2.6); } }); pen(q, ink, 1.2, (p) => { p.moveTo(-4.4, 1); p.quadraticCurveTo(-4, 14, -1, 24); p.moveTo(4.4, 1); p.quadraticCurveTo(4, 14, 1, 24); }); } });
    flat(c, head, '#9a997c', { w: 1.3, ink, rim: 0 }); flat(c, loop(-4.6, 0, -5, -8, 0, -11.6, 5, -8, 4.6, 0, 0, 1.6), '#a9a88b', { w: 1, ink, rim: 0 }); for (const k of [-1, 1]) flat(c, ell(k * 8.6, -5.4, 2.6, 2, k * 0.5), '#6f6e56', { w: 1, ink, rim: 0 });
  });
}
// our garden gnome was on holiday here as well. That was some time ago
function fossil(g, x, y, rot) {
  slab(g, 71, x, y, 29, 44, '#aaa78a', rot);
  at(g, x, y, rot, 1.06, (c) => {
    const ink = '#5f5a45', b = V.bone, rod = (w, fn) => { pen(c, ink, w + 1.9, fn); pen(c, b, w, fn); };
    fill(c, alpha('#6f6b52', 0.35), loop(-13, -6, -8, -24, 3, -38, 11, -24, 14, -5, 17, -14, 13, 6, 9, 22, 8, 36, 0, 37, -8, 36, -9, 22, -13, 6, -17, -14));                            // the hollow he left
    for (const k of [-1, 1]) { rod(2.2, (p) => { p.moveTo(k * 5, 2); p.lineTo(k * 15, -4); p.lineTo(k * 7.6, -12); }); rod(2.4, (p) => { p.moveTo(k * 3, 19); p.lineTo(k * 4.6, 31); }); flat(c, loop(k * 2.6, 31, k * 4, 36, k * 9, 36, k * 7.4, 31.6), b, { w: 1, ink, rim: 0 }); }
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) rod(1.5, (p) => { const w = 7.6 - i * 0.7, v = 3 + i * 3.3; p.moveTo(0, v); p.quadraticCurveTo(k * w, v - 1.4, k * w, v + 2.4); });
    rod(2, (p) => { p.moveTo(0, 2); p.lineTo(0, 17); }); flat(c, loop(-5.6, 16, 0, 18, 5.6, 16, 4, 21, 0, 20, -4, 21), b, { w: 1, ink, rim: 0 });
    flat(c, ell(0, -9, 7, 6.2), b, { w: 1.1, ink, rim: 0 });
    flat(c, loop(-6.6, -8, -6.6, -2, -3, 4.6, 0, 6.6, 3, 4.6, 6.6, -2, 6.6, -8, 0, -5.4), '#e7e0c6', { w: 1.1, ink, rim: 0 }); pen(c, alpha(ink, 0.5), 0.8, (p) => { for (const u of [-3, 0, 3]) { p.moveTo(u, -3); p.lineTo(u * 0.6, 3.4); } });
    flat(c, (p) => { p.moveTo(-9, -11); p.quadraticCurveTo(-5, -24, 5, -32); p.quadraticCurveTo(8, -22, 9, -11); p.quadraticCurveTo(0, -15, -9, -11); p.closePath(); }, '#a08c97', { w: 1.2, ink: '#5c4b5a', rim: 0.1 });
    for (const s of [-1, 1]) fill(c, '#3b3744', rrect(s * 3.6 - 3.1, -11, 6.2, 4.7, 1.6)); pen(c, '#3b3744', 1.1, (p) => { p.moveTo(-7, -10); p.lineTo(7, -10); }); pen(c, '#f6f0da', 0.9, (p) => { p.moveTo(-5.4, -9.6); p.lineTo(-4.2, -7.8); p.moveTo(1.8, -9.6); p.lineTo(3, -7.8); });
  });
}
function skull(g, x, y, a, s) {                                                                                // three horns, no worries
  const tusk = (k) => (p) => { p.moveTo(-5, k * 7.6); p.bezierCurveTo(-2, k * 20, 14, k * 26, 38, k * 20); p.bezierCurveTo(22, k * 18, 11, k * 15, 8.4, k * 6.4); p.closePath(); };
  const frill = (p) => { const n = 11, e = (q, r) => [-9 + cos(q) * 29 * r, sin(q) * 31 * r]; p.moveTo(2, -14); for (let i = 0; i < n; i++) { const q = -1.62 - (i / n) * 3.04, w = 3.04 / n; if (!i) p.lineTo(...e(q, 1)); p.quadraticCurveTo(...e(q - w * 0.5, 1.2), ...e(q - w, 1)); } p.lineTo(2, 14); p.closePath(); };
  const head = loop(-14, -10, -3, -12.6, 8, -10.4, 19, -7.6, 31, -5.4, 41, -2, 43, 1, 38, 4, 29, 6, 19, 7.6, 8, 10.4, -3, 12.6, -14, 10, -17, 0), pale = mix(V.bone, '#fff8e0', 0.5), o = { w: 1.5, ink: V.boneInk, rim: 0.1, rimW: 2 };
  shady(g, (p) => at(p, x, y, a, s, (q) => { frill(q); head(q); tusk(1)(q); tusk(-1)(q); }), 5, 0.3);
  at(g, x, y, a, s, (c) => {
    shape(c, frill, mix(V.bone, '#a08c62', 0.26), { ...o, clip: (q) => { pen(q, alpha(V.boneInk, 0.4), 1.2, (p) => { for (let i = -4; i < 5; i++) { const b = PI + i * 0.29; p.moveTo(-9 + cos(b) * 15, sin(b) * 17); p.lineTo(-9 + cos(b) * 27, sin(b) * 29); } }); fill(q, alpha('#fff8e0', 0.28), (p) => { ell(-22, -13, 8, 6, 0.6)(p); ell(-22, 13, 8, 6, -0.6)(p); }); } });
    shape(c, head, V.bone, { ...o, hi: [22, -2.6, 13, 1.8, 0.06, 0.5] });
    for (const k of [-1, 1]) { fill(c, '#4f4a36', ell(11, k * 8, 4.4, 2.7, -k * 0.2)); fill(c, '#6d674c', ell(33, k * 2.7, 2.4, 1.1, k * 0.1)); shape(c, tusk(k), pale, { ...o, rim: 0.1 }); }
    shape(c, loop(21, -3, 26, -2.4, 34, 0, 26, 2.4, 21, 3, 19, 0), pale, { ...o, w: 1.3, rim: 0 }); pen(c, alpha(V.boneInk, 0.5), 1, (p) => { p.moveTo(-15, 0); p.lineTo(2, 0); });
  });
}
// a cushion of moss that has grown over something
function mound(g, x, y, rx, ry, seed) {
  const R = rnd(seed), L = [], T = []; for (let i = 0; i < 26; i++) { const a = R() * TAU, d = sqrt(R()) * 0.86; L.push([x + cos(a) * rx * d, y + sin(a) * ry * d, 3.4 + R() * 3]); if (i % 3 === 0) T.push([x + cos(a) * rx * d, y + sin(a) * ry * d, R() * 3]); }
  const dot = (dx, dy, k) => (p, u, v, r) => { p.moveTo(u + dx + r * k, v + dy); p.arc(u + dx, v + dy, r * k, 0, TAU); }, body = (dx, dy, k) => (p) => { ell(x + dx, y + dy, rx * 0.8 * k, ry * 0.8 * k)(p); L.forEach((q) => dot(dx, dy, k)(p, ...q)); };
  fill(g, alpha(V.dusk, 0.26), body(2.2, 2.6, 1)); fill(g, '#668a58', body(0, 0, 1)); fill(g, '#86a262', body(-1.3, -1.5, 0.8)); many(g, alpha(V.hi, 0.6), L.slice(0, 11), dot(-2, -2.4, 0.5));
  pen(g, alpha('#dcd993', 0.6), 1, (p) => { for (const [u, v, a] of T) for (let i = 0; i < 5; i++) { p.moveTo(u, v); p.lineTo(u + cos(a + i * 1.257) * 2.4, v + sin(a + i * 1.257) * 2.4); } });
}
function bones(g) {                                                                                            // the rest of him, half swallowed by the moss
  const P = []; for (let i = 0; i < 6; i++) P.push([621 + i * 1.6, 758 + i * 10.5]);
  const ribs = []; for (let i = 0; i < 5; i++) for (const k of [-1, 1]) ribs.push([...P[i], k * (25 + sin(i * 0.8) * 9)]);
  const rib = (dx, dy) => (p) => { for (const [x, y, l] of ribs) { p.moveTo(x + dx, y + dy); p.bezierCurveTo(x + l * 0.5 + dx, y - 6 + dy, x + l + dx, y - 1 + dy, x + l * 1.06 + dx, y + 12 + dy); } };
  pen(g, alpha(V.dusk, 0.26), 4.4, rib(3.4, 2.6)); pen(g, V.boneInk, 5.8, rib(0, 0)); pen(g, V.bone, 3.4, rib(0, 0)); pen(g, alpha('#fffbe8', 0.5), 1, rib(-0.6, -0.8));
  for (const [x, y] of P) flat(g, rrect(x - 5, y - 4.2, 10, 8.2, 3), V.bone, { w: 1.3, ink: V.boneInk, rim: 0.1 });
  mound(g, 586, 786, 17, 11, 51); mound(g, 640, 774, 10, 13, 52); mound(g, 614, 803, 22, 9, 53);
  skull(g, 611, 720, -1.97, 0.92);
}
function egg(g, x, y) {
  const R = rnd(8), ring = []; for (let i = 0; i < 34; i++) { const a = R() * TAU, d = 24 + R() * 9; ring.push([x + cos(a) * d, y + sin(a) * d * 0.92, a + 1.57 + (R() - 0.5) * 0.9, 15 + R() * 9, 3.6]); }
  shady(g, ell(x, y, 37, 33), 6, 0.26); fill(g, '#5f6140', rough(R, x, y, 35, 31, 11, 0.06)); ['#857d4c', '#a89b5b', '#6f8a52'].forEach((c, i) => many(g, c, ring.filter((_, j) => j % 3 === i), leaf));
  const o = ell(0, 0, 28, 21.5), zig = [[2, -26], [7, -15], [-1, -9], [7, -2], [-1, 4], [8, 10], [1, 16], [5, 26]];
  at(g, x, y, -0.3, 1, (c) => {
    at(c, 3.4, 5, 0, 1, (q) => fill(q, alpha('#33301f', 0.4), o));
    shape(c, o, '#e8dcbd', { w: 1.8, ink: '#8b7d5d', rim: 0.12, rimW: 3, clip: (q) => {
      many(q, '#8faaa0', [[-17, -7, 3.6], [-9, 8, 3], [-7, -10, 2.4], [-22, 5, 2], [-5, 0, 1.7], [-14, 15, 2.2], [-15, 2, 1.6]], (p, u, v, r) => ell(u, v, r * 1.2, r)(p)); fill(q, alpha('#fffaf0', 0.6), ell(-11, -11, 9, 3.4, -0.4));
      fill(q, '#43382f', (p) => { p.moveTo(40, -30); for (const z of zig) p.lineTo(...z); p.lineTo(40, 30); p.closePath(); }); fill(q, '#8a7859', (p) => { p.moveTo(40, -8); p.quadraticCurveTo(14, 4, 8, 28); p.lineTo(40, 30); p.closePath(); });
      pen(q, '#fff8e2', 1.6, (p) => zig.forEach((z, i) => p[i ? 'lineTo' : 'moveTo'](...z)));
    } });
  });
  at(g, x + 42, y + 15, 0.9, 1.15, (c) => { const cap = (p) => { p.moveTo(-10, -4); p.lineTo(-6, 1); p.lineTo(-2, -4); p.lineTo(2, 1); p.lineTo(6, -4); p.lineTo(10, 0); p.quadraticCurveTo(9, 12, 0, 13); p.quadraticCurveTo(-9, 12, -10, -4); p.closePath(); }; at(c, 2, 2.6, 0, 1, (q) => fill(q, alpha(V.dusk, 0.25), cap)); flat(c, cap, '#dccfae', { ink: '#8b7d5d' }); fill(c, '#8faaa0', (p) => { ell(1, 7, 2.6, 2)(p); ell(-5, 3, 1.4, 1.1)(p); }); });
}
// somebody is standing just outside the picture, with the sun behind her
function visitor(g) {
  fill(g, alpha(V.dusk, 0.19), (p) => {
    p.moveTo(382, -20); p.bezierCurveTo(384, 30, 396, 74, 430, 98); p.bezierCurveTo(440, 105, 452, 106, 460, 108); p.bezierCurveTo(470, 115, 484, 116, 498, 113); p.quadraticCurveTo(508, 110, 506, 102); p.quadraticCurveTo(503, 95, 492, 92); p.quadraticCurveTo(486, 80, 474, 80); p.quadraticCurveTo(466, 80, 460, 86); p.bezierCurveTo(440, 82, 424, 50, 426, -20); p.closePath();
    for (const [a, l] of [[0.5, 17], [1.1, 20], [1.7, 15]]) leaf(p, 501, 110, a, l, 5);
  });
}

// ---- three very different front doors
// cells round scattered points, each one clipped against its neighbours: columns of basalt
const cells = (P, reach) => P.map(([x, y, gap], i) => {
  let c = []; for (let q = 0; q < 8; q++) c.push([x + cos(q * 0.7854 + 0.4) * reach, y + sin(q * 0.7854 + 0.4) * reach]);
  P.forEach(([u, v], j) => { const dx = u - x, dy = v - y, d = hyp(dx, dy); if (i === j || d > reach * 2) return; const k = d / 2 - gap, f = (a) => ((a[0] - x) * dx + (a[1] - y) * dy) / d - k, o = []; c.forEach((a, q) => { const b = c[(q + 1) % c.length], fa = f(a), fb = f(b); if (fa <= 0) o.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); c = o; });
  return c.flat();
});
function basalt(g, x, y) {
  const R = rnd(14), P = [], e = (u, v) => hyp(u / 74, (v - 14) / 74);
  for (let j = -5; j < 9; j++) for (let i = -5; i < 6; i++) { const u = (i + (j & 1) * 0.5) * 19 + (R() - 0.5) * 9, v = j * 16.5 + (R() - 0.5) * 8, d = e(u, v); if (d < 0.86 + R() * 0.3) P.push([x + u, y + v, max(0.7, 2.9 - d * 2.4)]); }
  glow(g, x, y + 10, 118, '#3b2b3e', 0.5);
  const k = g.createRadialGradient(x, y, 26, x, y, 88), C = cells(P, 13.4), hot = (i) => i % 7 === 3 && e(P[i][0] - x, P[i][1] - y) < 0.8, tone = (i) => (i * 7) % 3, T = ['#62525f', '#584956', '#6e5d68']; k.addColorStop(0, '#ffd880'); k.addColorStop(0.45, '#f08c42'); k.addColorStop(0.78, '#94493f'); k.addColorStop(1, '#40344a');
  const shrink = (t, dx, dy) => C.map((q, i) => { const [u, v] = P[i]; return [q.map((w, z) => (z & 1 ? v + (w - v) * t + dy : u + (w - u) * t + dx)), i]; }), lay = (L, c, f) => T.forEach((h, n) => many(g, c(h), L.filter(([, i]) => tone(i) === n && !hot(i)), (p, q) => cut(p, q, f)));
  fill(g, k, (p) => P.forEach(([u, v]) => { p.moveTo(u + 14, v); p.arc(u, v, 14, 0, TAU); }));
  lay(shrink(1, 0, 0), (h) => mix(h, '#2f2230', 0.5), 0.2); lay(shrink(0.96, -0.7, -0.9), (h) => mix(h, '#f3c9a2', 0.42), 0.22); lay(shrink(0.84, 0, 0), (h) => h, 0.26);
  const W = shrink(0.8, 0, 0).filter(([, i]) => hot(i)); many(g, '#f19a4a', shrink(0.96, 0, 0).filter(([, i]) => hot(i)), (p, q) => cut(p, q, 0.24)); many(g, '#ffd27a', W, (p, q) => cut(p, q, 0.34)); many(g, '#fff0c0', W.map(([, i]) => P[i]), (p, u, v) => { ell(u - 2, v - 2, 2.4, 1.8)(p); ell(u + 2.6, v + 2, 1.2)(p); }); W.forEach(([, i]) => glow(g, P[i][0], P[i][1], 26, '#ff9a4a', 0.35));
  P.forEach(([u, v], i) => { if (e(u - x, v - y) > 0.84 && i % 2 && !hot(i)) mound(g, u + (u > x ? 5 : -5), v + 5, 7, 5, i); });
}
function bog(g, R) {
  const shore = loop(498, -24, 514, 4, 540, 16, 572, 15, 600, 24, 611, 48, 611, 88, 604, 126, 596, 162, 589, 194, 570, 218, 556, 246, 556, 278, 568, 306, 592, 326, 618, 338, 680, 350, 700, 100, 680, -40);
  pen(g, alpha(V.dark, 0.13), 30, shore); pen(g, mix(V.mud, '#8aa063', 0.3), 19, shore); pen(g, V.mud, 13, shore); pen(g, mix(V.mud, V.dark, 0.35), 5, shore);
  const k = g.createLinearGradient(540, 0, 660, 330); k.addColorStop(0, V.water2); k.addColorStop(1, V.water);
  shape(g, shore, k, { w: 1.6, ink: '#47685c', rim: 0 }); within(g, shore, (c) => { c.beginPath(); c.rect(400, -100, 400, 600); at(c, 6, 5, 0, 1, shore); c.fillStyle = alpha('#24484c', 0.3); c.fill('evenodd'); });
  const weed = []; for (let i = 0; i < 260; i++) { const x = 548 + R() * 92, y = R() * 346, r = 1 + R() * 2.4; if (sin(x * 0.06 + 1) + sin(y * 0.045) + R() * 0.7 > 1.25) weed.push([x, y, r]); } within(g, shore, (c) => many(c, alpha('#a9bd6c', 0.55), weed, (p, x, y, r) => ell(x, y, r * 1.2, r)(p)));                 // duckweed
  pen(g, 'rgba(240,250,225,.34)', 1.4, (p) => { for (const [x, y, l] of [[628, 20, 7], [622, 104, 7], [616, 186, 8], [590, 246, 9], [620, 312, 9], [604, 205, 6]]) { p.moveTo(x - l, y); p.quadraticCurveTo(x - l / 2, y - 3, x, y); p.quadraticCurveTo(x + l / 2, y + 3, x + l, y); } });
  const pad = (x, y, r, a, c = V.pad) => { shady(g, ell(x, y, r, r * 0.86), 2.4, 0.3); flat(g, (p) => { p.moveTo(x, y); p.ellipse(x, y, r, r * 0.86, 0, a, a + 5.7); p.closePath(); }, c, { w: 1.1, ink: '#4f6e46' }); pen(g, alpha('#cfdb9b', 0.5), 0.8, (p) => { for (let i = 1; i < 6; i++) { const q = a + i * 0.95; p.moveTo(x, y); p.lineTo(x + cos(q) * r * 0.8, y + sin(q) * r * 0.68); } }); };
  const lotus = (x, y, r) => { const P = [0, 1, 2, 3, 4, 5, 6].map((i) => i * 0.898); many(g, mix(V.petal, '#8a4f62', 0.35), P.map((a) => [x, y + 0.8, a, r, r * 0.34]), leaf); many(g, V.petal, P.map((a) => [x, y, a + 0.2, r * 0.94, r * 0.3]), leaf); fill(g, '#f3dd9c', ell(x, y, r * 0.3)); };
  for (const q of [[626, 64, 12, 0.5], [619, 140, 9, 2], [632, 158, 8, 4], [607, 226, 13, 0.9, '#93b068'], [631, 240, 9, 3.2], [584, 236, 7.5, 5], [594, 306, 9, 2.4], [632, 322, 12, 1]]) pad(...q); lotus(627, 62, 8.4); lotus(608, 224, 9);
  [[530, 258, 12, 10], [556, 268, 12, 10], [582, 268, 12.5, 10.4], [609, 275, 14, 11.6], [637, 270, 12, 10.4]].forEach(([x, y, a, b], i) => slab(g, 60 + i, x, y, a, b, i === 3 ? '#8f9f7c' : V.slab));
  for (const k of [-1, 1]) { flat(g, ell(609 + k * 5.6, 266.4, 4.6), '#ece2b2', { w: 1.2, ink: '#56634c', rim: 0 }); fill(g, '#3a3a33', ell(610.6 + k * 5.6, 267, 2.1)); } pen(g, '#56634c', 1.2, (p) => { p.moveTo(603, 279); p.quadraticCurveTo(609, 282.4, 615, 279); });
  const B = [[618, 100, 4], [625, 94, 2.6], [628, 102, 2], [574, 250, 3], [580, 246, 2], [622, 298, 3.8], [614, 292, 2.4], [612, 180, 3.2], [606, 175, 2], [592, 12, 3.2], [600, 8, 2.2], [556, 8, 2.6]];
  many(g, 'rgba(235,248,220,.42)', B, (p, x, y, r) => ell(x, y, r)(p)); pen(g, alpha('#3f665c', 0.7), 1, (p) => B.forEach(([x, y, r]) => ell(x, y, r)(p))); many(g, 'rgba(255,255,244,.9)', B, (p, x, y, r) => ell(x - r * 0.35, y - r * 0.35, r * 0.3)(p));
  for (const [x, y, n, s] of [[512, 34, 3, 0.8], [554, 226, 5, 1.05], [560, 314, 4, 0.95], [604, 350, 5, 1.1]]) horsetail(g, x, y, n, s, x);
}
function horsetail(g, x, y, n, s, seed) {                                                                      // reeds of the day: jointed stalks with a brown tip
  const R = rnd(seed), L = []; for (let i = 0; i < n; i++) L.push([(i - (n - 1) / 2) * 4.6, R() * 3, 20 + R() * 11, (i - (n - 1) / 2) * 1.6 + R() * 2]);
  g.save(); g.transform(s, 0, -1.1 * s * 0.9, -0.5 * s, x, y); pen(g, alpha(V.dusk, 0.22), 3, (p) => L.forEach(([u, v, h, l]) => { p.moveTo(u, v); p.lineTo(u + l, v - h); })); g.restore();
  at(g, x, y, 0, s, (c) => { const all = (p) => L.forEach(([u, v, h, l]) => { p.moveTo(u, v); p.lineTo(u + l, v - h); }); pen(c, V.cycad[0], 4, all); pen(c, '#7fa36c', 2.4, all); pen(c, V.cycad[0], 0.9, (p) => L.forEach(([u, v, h, l]) => { for (let q = 0.2; q < 0.9; q += 0.2) { p.moveTo(u + l * q - 1.4, v - h * q); p.lineTo(u + l * q + 1.4, v - h * q); } })); for (const [u, v, h, l] of L) flat(c, ell(u + l, v - h - 1.4, 2, 3.6), '#b08550', { w: 0.9, ink: '#5f4a33', rim: 0 }); });
}
function volcano(g, x, y) {
  const R = rnd(29), n = 22, bend = Array.from({ length: n }, (_, i) => ((i + (R() - 0.5) * 0.7) / n) * TAU), ring = (r0, j, s, t) => bend.map((b, i) => { const a = b + (R() - 0.5) * t, r = r0 + (i & 1 ? s : 0) + R() * j; return [cos(a) * r * 1.03, sin(a) * r * 0.95]; });
  const A = ring(33, 3, 2, 0.06), B = ring(47, 5, 6, 0.2), E = ring(59, 9, 8, 0.16), foot = (p) => cut(p, E.flat(), 0.34);
  const mouth = (p) => { p.moveTo(-26, 31); p.bezierCurveTo(-32, 6, -14, -3, 1, -3); p.bezierCurveTo(17, -3, 34, 6, 29, 31); p.bezierCurveTo(27, 36, 20, 35, 18, 30); p.bezierCurveTo(14, 20, 8, 17, 1, 17); p.bezierCurveTo(-6, 17, -12, 20, -15, 30); p.bezierCurveTo(-17, 35, -24, 36, -26, 31); p.closePath(); };
  const stream = (p) => { p.moveTo(23, 27); p.bezierCurveTo(28, 46, 54, 36, 78, 40); p.bezierCurveTo(108, 45, 132, 32, 160, 40); p.bezierCurveTo(178, 45, 188, 54, 198, 68); };
  const Q = []; for (let i = 0; i < 26; i++) { const a = -1.2 + R() * 2.6, d = 68 + R() * 15; Q.push([cos(a) * d, sin(a) * d * 0.9, 1.4 + R() * 2.4, R() * 6]); }
  at(g, x, y, 0, 1, (c) => {
    glow(c, 4, 4, 106, '#3b2b3e', 0.45); pen(c, alpha('#3b2b3e', 0.16), 32, stream); pen(c, alpha('#3b2b3e', 0.2), 25, stream);
    many(c, alpha(V.dusk, 0.3), Q, (p, u, v, r, a) => star(u + 1, v + 1.2, 3, r, r * 0.8, a)(p)); many(c, '#75636d', Q, (p, u, v, r, a) => star(u, v, 3, r, r * 0.8, a)(p)); many(c, '#a89090', Q, (p, u, v, r, a) => star(u - 0.5, v - 0.6, 3, r * 0.55, r * 0.42, a)(p));
    shady(c, foot, 9, 0.3); fill(c, V.rockLo, foot);
    const side = (P, Z, d) => P.forEach(([u, v], i) => { const j = (i + 1) % n, m = atan2(v + P[j][1], u + P[j][0]), k = i & 1 ? 1 : -1, b = -((cos(m) * 0.66 + cos(m + k * 1.57) * 0.56) * LOW[0] + (sin(m) * 0.66 + sin(m + k * 1.57) * 0.56) * LOW[1]); fill(c, mix(b > 0 ? mix(V.rock, V.rockHi, b * 0.95) : mix(V.rock, V.rockLo, -b * 0.8), '#4f3340', d), poly(u, v, P[j][0], P[j][1], Z[j][0], Z[j][1], Z[i][0], Z[i][1])); });
    side(B, E.map(([u, v]) => [u * 0.985, v * 0.985]), 0); side(A, B, 0.18); fill(c, '#77636d', (p) => cut(p, A.flat(), 0.3)); fill(c, alpha('#d9bba3', 0.3), ell(-6, -14, 26, 17, -0.2));
    for (const [u, v, p, q, r, s] of [[34, -4, 44, -6, 55, -14], [-34, 14, -42, 18, -46, 28], [8, 40, 6, 48, 10, 55]]) { const f = (z) => { z.moveTo(u, v); z.lineTo(p, q); z.lineTo(r, s); }; pen(c, '#40303e', 3.6, f); pen(c, '#ee9149', 1.7, f); }                       // cracks: it has been a long day
    glow(c, 2, 14, 48, '#ff9a4a', 0.5);
    shape(c, mouth, '#40262f', { w: 8, ink: '#bd9f8c', rim: 0 }); shape(c, mouth, '#40262f', { w: 2.4, ink: V.rockLo, rim: 0, clip: (p) => { fill(p, V.lava, (q) => at(q, 1.4, 5.6, 0, 1, mouth)); fill(p, V.glow, (q) => at(q, 2, 9.6, 0, 1, mouth)); many(p, '#ffe9b0', [[-10, 11, 3.4, 1.7], [5, 9.4, 4.6, 1.5], [-21, 24, 1.6, 3.4], [20, 17, 1.7, 2.6]], (q, u, v, a, b) => ell(u, v, a, b)(q)); } });
    pen(c, '#40303e', 20, (p) => { p.moveTo(40, 38.6); p.bezierCurveTo(50, 37.4, 62, 37.6, 78, 40); p.bezierCurveTo(108, 45, 132, 32, 160, 40); p.bezierCurveTo(178, 45, 188, 54, 198, 68); }); pen(c, '#40303e', 15, (p) => { p.moveTo(25, 30); p.quadraticCurveTo(29, 38.6, 42, 38.6); });
    pen(c, '#b9573a', 14, (p) => { p.moveTo(40, 38.6); p.bezierCurveTo(50, 37.4, 62, 37.6, 78, 40); p.bezierCurveTo(108, 45, 132, 32, 160, 40); p.bezierCurveTo(178, 45, 188, 54, 198, 68); }); pen(c, V.lava, 10.5, stream); pen(c, V.glow, 5, stream);
    pen(c, '#ffe9b0', 1.8, (p) => { for (const [u, v] of [[62, 37], [102, 40], [144, 35.6], [174, 44]]) { p.moveTo(u, v); p.lineTo(u + 9, v + 0.8); } }); many(c, '#7a4038', [[84, 42.4, 3.4, 1.7], [122, 40.6, 2.8, 1.5], [160, 42, 3.6, 1.6], [50, 40, 2.4, 1.3]], (p, u, v, a, b) => ell(u, v, a, b)(p));
    for (const k of [-1, 1]) at(c, 1 + k * 15.5, -19, 0, 1.12, (e) => {
      shape(e, ell(0, 0, 8.6, 7.8), '#f1e6c2', { w: 1.9, ink: V.rockLo, rim: 0, clip: (p) => { fill(p, '#3a2c36', ell(2.6, 1.2, 3.9)); fill(p, '#fff8e0', ell(3.9, -0.3, 1.3)); } });
      pen(e, alpha(V.rockLo, 0.6), 1.2, (p) => { p.moveTo(-6, 10.4); p.quadraticCurveTo(0, 12.6, 6, 10.4); });
      shape(e, k < 0 ? poly(-15, -15, 12, -3.4, 10.4, 3.4, -13, -6) : poly(15, -15, -12, -3.4, -10.4, 3.4, 13, -6), '#6a5964', { w: 1.9, ink: V.rockLo, rim: 0, clip: (p) => fill(p, alpha('#e5c9ae', 0.4), k < 0 ? poly(-16, -20, 14, -7, 13, -2, -15, -11.6) : poly(16, -20, -14, -7, -13, -2, 15, -11.6)) });
    });
  });
  const fume = [[x + 4, y - 72, 12], [x + 20, y - 90, 9], [x + 11, y - 108, 6.4]], cloud = (d, k) => (p, u, v, r) => { for (const [a, b, q] of [[-0.55, 0.12, 0.62], [0.5, 0.2, 0.6], [0, -0.28, 0.7], [0.06, 0.34, 0.56]]) { p.moveTo(u + a * r + d + q * r * k, v + b * r + d); p.arc(u + a * r + d, v + b * r + d, q * r * k, 0, TAU); } };      // fuming
  many(g, alpha(V.dusk, 0.15), fume, cloud(6, 1)); many(g, '#a99c9c', fume, cloud(0, 1.14)); many(g, '#d9cdbd', fume, cloud(0, 1)); many(g, '#f1e9d9', fume, cloud(-1.2, 0.68));
}

// ---- the evening sun: a few broad beams between trees outside the picture, and dusk in the far corners
function sundown(g, W, H) {
  let k = g.createLinearGradient(0, 0, W * 0.8, H * 0.66); k.addColorStop(0, alpha('#ffd277', 0.36)); k.addColorStop(1, alpha('#ffd277', 0)); g.fillStyle = k; g.fillRect(0, 0, W, H);
  for (const [x, y, l, w, a] of [[150, 40, 330, 34, 0.3], [70, 250, 420, 46, 0.3], [360, 60, 300, 30, 0.2], [60, 520, 300, 34, 0.18]]) { g.save(); g.translate(x, y); g.rotate(0.571); g.scale(1, w / l); glow(g, l * 0.45, 0, l, '#ffe196', a); g.restore(); }
  k = g.createRadialGradient(W * 0.42, H * 0.4, 280, W * 0.42, H * 0.4, 600); k.addColorStop(0, alpha('#2f2f63', 0)); k.addColorStop(1, alpha('#2f2f63', 0.32)); g.fillStyle = k; g.fillRect(0, 0, W, H);
}

export const valley = {
  ground(g, geo, W, H) {
    const S = scout(geo), R = rnd(11);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.lineCap = g.lineJoin = 'round';
    mossy(g, S, R, W, H);
    [[566, 590, -2.1], [495, 444, -2.2], [402, 306, -2.45], [291, 226, -2.3], [199, 102, -2.15]].forEach(([x, y, a], i) => stomp(g, x, y, a, 0.82, i === 1));
    slab(g, 31, 163, 407, 29, 26); ammonite(g, 163, 407, 19, 0.6); slab(g, 37, 411, 662, 25, 29); trilobite(g, 411, 662, 0.96, 0.25);
    bog(g, R); basalt(g, 320, 40);
    clay(g, geo, S, R); trimmings(g, S, R);
    patter(g, [[84, 270], [140, 262], [214, 252], [262, 240], [288, 214], [262, 160], [214, 110], [170, 40], [152, -10]], 0.13);
    { const Q = rnd(77), L = []; for (const [x, y, s, n] of [[172, 60, 46, 8], [262, 150, 30, 4], [150, 250, 40, 4], [250, 330, 20, 2], [420, 420, 60, 6], [290, 540, 34, 5], [90, 545, 44, 4], [235, 672, 34, 4], [452, 150, 34, 4], [520, 590, 30, 3], [545, 775, 40, 3], [30, 440, 14, 2]]) for (let i = 0; i < n * 3 && n; i++) { const u = x + (Q() - 0.5) * 2 * s, v = y + (Q() - 0.5) * 1.5 * s; if (i < n && S.free(u, v, 6)) L.push([u, v, Q() * TAU, 3.4 + Q() * 1.3]); } ginkgo(g, L); }
    fern(g, -8, -8, 88, -0.25, 1.85, 9, 3); fern(g, 138, -18, 68, 0.15, 2.95, 9, 5); fern(g, -18, 136, 62, -1.3, 1.3, 8, 7);
    fern(g, -12, 204, 50, -0.9, 1.2, 6, 14); fern(g, -12, 322, 52, -1.2, 0.9, 6, 15); fern(g, -12, 488, 50, -1.2, 1.1, 7, 16); fern(g, -12, 622, 46, -1.3, 1, 6, 18);
    cycad(g, 2, 402, 42, 15, 4); cycad(g, 630, 556, 50, 17, 6); cycad(g, 448, 814, 50, 17, 8); fern(g, 654, 424, 54, 1.9, 4.4, 8, 9); fern(g, 522, 818, 56, 3.5, 5.9, 8, 12); fern(g, 656, 632, 46, 2.3, 4, 6, 19);
    egg(g, 36, 262); fossil(g, 40, 553, -0.16);
    bones(g); volcano(g, 42, 746); visitor(g);
    for (const [x, y, s, m] of [[114, 92, 1, 1], [127, 106, 0.75, -1], [30, 104, 0.9, -1]]) curl(g, x, y, s, m);
    sundown(g, W, H);
    g.restore();
  },
  hole(g, o) {
    const R = rnd(21), f = o.t ? 1 : 0, k = max(0, MAPS.valley.lanes.findIndex((L) => L.color === o.color)), p = rough(R, 0, 0, 32, 30.5, 13, 0.05), heap = [['#9c8b5f', '#5b5436'], ['#6c5b66', '#40323f'], ['#8d8158', '#544e34']][k];
    shady(g, p, 4, 0.3); shape(g, p, heap[0], { ink: heap[1], w: 1.8, rim: 0.12, rimW: 3 });
    shape(g, ell(0, 0, 21), '#7d6344', { ink: INK, w: 2.2, rim: 0, clip: (c) => { fill(c, '#452f2a', ell(-1.6, -2, 18.6)); fill(c, '#22151a', ell(-2.6, -3.2, 14.6)); } });
    const T = []; for (let i = 0; i < 13; i++) T.push([((i + f * 0.5) / 13) * TAU, 7.6]);                                // not every hole is pleased to see you
    const fang = (c, w, e) => many(g, c, T, (q, a, l) => { const u = cos(a), v = sin(a); q.moveTo(u * 23 - v * w, v * 23 + u * w); q.lineTo(u * (23 - l - e), v * (23 - l - e)); q.lineTo(u * 23 + v * w, v * 23 - u * w); });
    fang(INK, 5.4, 3); fang('#f4ecd4', 3.9, 0);
    line(g, (q) => q.arc(0, 0, 24.4, 0, TAU), 9.4, INK); line(g, (q) => q.arc(0, 0, 24.4, 0, TAU), 6, o.color); line(g, (q) => q.arc(0, 0, 25.4, 3.4, 4.6), 1.7, 'rgba(255,253,240,.7)');
  },
};
