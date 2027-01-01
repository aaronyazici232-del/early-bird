// The title picture, drawn for an upright phone: sky side left, soil side right, the two stars in the middle.
// hero(g, w, h): fills w x h with the scene. Needs the font Lilita One to be loaded.
import { shape, ell, loop, tube, line, at, rnd, alpha, INK, TAU } from './kit.js';
import { duo, sunrise } from './logo.js';
import { ART, WORM_ART } from './index.js';
const bust = (g, a, x, y, k, rot, o = {}) => at(g, x, y, rot, k, (q) => { if (o.left) q.scale(-1, 1); a.portrait(q, { tier: 0, spec: -1, mega: false, t: 0, atk: 0, ...o }); });
function puffs(g, list) { const p = (dx = 0, dy = 0) => (q) => { for (const [x, y, r] of list) { q.moveTo(x + dx + r, y + dy); q.arc(x + dx, y + dy, r, 0, TAU); } }; line(g, p(), 11); g.beginPath(); p()(g); g.fillStyle = '#ffc9a6'; g.fill(); g.save(); g.beginPath(); p()(g); g.clip(); g.beginPath(); p(-4, -10)(g); g.fillStyle = '#fff6e2'; g.fill(); g.restore(); hull(g, list); }
// fills the middle of a cloud, so that no gap shows between the puffs on tall screens
function hull(g, list) { const a = list.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } return h; }; g.beginPath(); for (const [x, y] of [...half(a), ...half(a.reverse())]) g.lineTo(x, y); g.closePath(); g.fillStyle = '#fff6e2'; g.fill(); }
function lip(g, x, y, r) { shape(g, loop(x - r * 1.3, y + r * 0.1, x - r, y - r * 0.06, x - r * 0.5, y + r * 0.2, x, y + r * 0.1, x + r * 0.45, y + r * 0.22, x + r, y - r * 0.04, x + r * 1.3, y + r * 0.14, x + r * 1.2, y + r * 0.7, x, y + r * 0.85, x - r * 1.2, y + r * 0.7), '#a56f4b', { w: 6, side: 1, sx: 0, sy: 9, rim: 0.24 }); }
function nest(g, x, y, s) {
  at(g, x, y, 0, s, (k) => {
    for (const [u, v, a, l] of [[-186, 2, -2.72, 44], [188, 0, -0.36, 48], [-166, 32, 2.84, 42], [170, 30, 0.3, 40]]) tube(k, (p) => { p.moveTo(u, v); p.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); }, '#a56d3a', 9, { w: 10 });
    shape(k, (p) => { p.moveTo(-204, -8); p.quadraticCurveTo(0, 40, 204, -8); p.bezierCurveTo(200, 52, 112, 80, 0, 80); p.bezierCurveTo(-112, 80, -200, 52, -204, -8); p.closePath(); }, '#a9713d', { w: 11, side: 1, sx: 0, sy: 16, rim: 0.24, clip: (q) => { const R = rnd(5); q.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = -200 + ((i * 7) % 26) * 16 + R() * 12, v = 22 + R() * 56, l = 34 + R() * 34, d = (R() - 0.5) * 30; for (const [w, c] of [[15, '#4a2c1c'], [8.6, ['#c9935a', '#dba868', '#8f5c30', '#e2b679'][i % 4]]]) { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); q.moveTo(u - l, v - d); q.quadraticCurveTo(u, v + 9, u + l, v + d); q.stroke(); } } } });
    const r = (p) => { p.moveTo(-204, -8); p.quadraticCurveTo(0, 40, 204, -8); }; line(k, r, 30); line(k, r, 17, '#dba868'); line(k, (p) => { for (let i = -5; i <= 5; i++) { const u = i * 36, v = 16 - (u * u) / 1730; p.moveTo(u - 10, v - 8); p.lineTo(u + 9, v + 8); } }, 5, '#8f5c30');
  });
}
export function letters(g, text, cx, y, size) {
  g.save(); g.font = `${size}px "Lilita One", sans-serif`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const sway = (i, k) => [0, -0.9, 0.6, -0.5, 0.8][i % 5] * k; let x = 0;
  const L = [...text].map((ch, i) => { const l = { ch, x, y: y + sway(i, size * 0.03), r: sway(i + 2, 0.04), w: g.measureText(ch).width }; x += l.w + size * 0.012; return l; }); const each = (fn) => { for (const l of L) { g.save(); g.translate(cx - x / 2 + l.x + l.w / 2, l.y); g.rotate(l.r); fn(l.ch, -l.w / 2); g.restore(); } };
  g.strokeStyle = INK; g.lineWidth = size * 0.18; each((c, a) => g.strokeText(c, a, size * 0.055)); each((c, a) => g.strokeText(c, a, 0)); const f = g.createLinearGradient(0, -size * 0.7, 0, 0); f.addColorStop(0, '#fffdf2'); f.addColorStop(0.45, '#ffe98a'); f.addColorStop(1, '#ffb92e'); g.fillStyle = f; each((c, a) => g.fillText(c, a, 0)); g.restore();
}
export function hero(g, w, h) {
  const k = Math.max(Math.min(w / 600, h / 500), 0.1), H = h / k, ox = (w / k - 600) / 2, cy = H * 0.66; g.save(); g.scale(k, k); g.translate(ox, 0); sunrise(g, 300, cy - 40, 420 + ox, 18);          // wide screens get more sky and soil at the sides
  // soil side
  const top = (p) => { p.moveTo(388, H + 40); p.bezierCurveTo(392, H * 0.82, 400, H * 0.66, 470, H * 0.6); p.bezierCurveTo(520, H * 0.56, 570, H * 0.56, 640, H * 0.55); if (ox > 1) p.bezierCurveTo(640 + ox * 0.3, H * 0.54, 640 + ox * 0.6, H * 0.6, 660 + ox, H * 0.56); };
  shape(g, (p) => { top(p); p.lineTo(640 + (ox > 1 ? ox + 20 : 0), H + 40); p.closePath(); }, '#744833', { w: 9, rim: 0, clip: (q) => { q.strokeStyle = alpha('#3b221b', 0.28); q.lineWidth = 11; for (const y of [0.72, 0.84, 0.95]) { q.beginPath(); q.moveTo(380, H * y + 20); q.bezierCurveTo(450, H * y - 12, 540, H * y + 18, 620, H * y - 10); if (ox > 1) q.bezierCurveTo(660 + ox * 0.3, H * y - 30, 640 + ox * 0.6, H * y + 20, 660 + ox, H * y - 6); q.stroke(); } q.beginPath(); top(q); q.strokeStyle = '#5da43a'; q.lineWidth = 38; q.stroke(); q.beginPath(); top(q); q.strokeStyle = '#8fd04f'; q.lineWidth = 24; q.stroke(); } });
  bust(g, WORM_ART.hookworm, 542, H * 0.72, 1.35, -0.06, { left: 1 }); lip(g, 542, H * 0.72 + 62, 52);
  // sky side
  for (let x = -ox - 10, i = 0; x < -20; x += 62, i++) puffs(g, [[x, H * (0.79 + (i % 3) * 0.03), 46], [x + 28, H * (0.9 + (i % 2) * 0.03), 62]]);
  puffs(g, [[-6, H * 0.74, 44], [54, H * 0.72, 36], [112, H * 0.75, 38], [158, H * 0.79, 30]]); bust(g, ART.pigeon, 66, H * 0.61, 1.35, 0.08);
  puffs(g, [[-10, H * 0.84, 48], [56, H * 0.81, 40], [122, H * 0.85, 42], [176, H * 0.9, 34], [30, H * 0.95, 60], [120, H * 0.97, 60], [78, H * 0.88, 40]]);
  // home
  const ny = H * 0.87; shape(g, ell(300, ny, 128, 22), '#5b3627', { w: 8, rim: 0 }); g.save(); g.beginPath(); g.rect(0, -50, 600, ny + 58); g.clip(); at(g, 300, ny - 148, 0, 3.05, (q) => duo(q, true)); g.restore(); nest(g, 300, ny + 4, 0.72);
  letters(g, 'EARLY BIRD', 300, Math.max(88, H * 0.24), 105); g.restore();
}
