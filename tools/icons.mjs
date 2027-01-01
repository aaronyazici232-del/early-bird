// App icons and the picture that shows up when somebody shares the link.
//   node tools/icons.mjs            writes icons/icon-180.png -192 -512, favicon-48.png and share.png
//   node tools/icons.mjs share      only the ones whose name contains "share"
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import { icon, duo, sunrise } from '../js/art/logo.js';
import { shape, ell, loop, tube, line, at, rnd, alpha, INK, TAU } from '../js/art/kit.js';
import { pigeon } from '../js/art/pigeon.js'; import { penguin } from '../js/art/penguin.js'; import { woodpecker } from '../js/art/woodpecker.js';
import { hookworm, inchworm } from '../js/art/worms_a.js'; import { boomworm } from '../js/art/worms_b.js';

const root = new URL('../', import.meta.url), only = process.argv[2] || '';
if (!GlobalFonts.registerFromPath(fileURLToPath(new URL('fonts/lilita.woff2', root)), 'Lilita One')) throw new Error('cannot read fonts/lilita.woff2');
fs.mkdirSync(new URL('icons/', root), { recursive: true });
function save(name, w, h, draw) {
  if (!name.includes(only)) return;
  const c = createCanvas(w, h); draw(c.getContext('2d')); fs.writeFileSync(new URL('icons/' + name, root), c.toBuffer('image/png')); console.log('wrote icons/' + name, w + 'x' + h);
}
// zoom: only 192 and 512 get cropped to a circle (Android), so the others may come closer
const app = (s, zoom = 1) => (g) => { g.translate(s / 2, s / 2); g.scale(zoom, zoom); g.translate(-s / 2, -s / 2); icon(g, s); };

// ---------------------------------------------------------------- share.png, 1200 x 630
// Sky side on the left, soil side on the right, the path between them leads to the nest.
const W = 1200, H = 630, sway = (i, k) => [0, -0.9, 0.6, -0.5, 0.8][i % 5] * k;
const who = (g, a, x, y, k, rot, o = {}) => at(g, x, y, rot, k, (q) => { if (o.left) q.scale(-1, 1); a.portrait(q, { tier: 0, spec: -1, mega: false, t: 0, atk: 0, ...o }); });      // left: mirrored
function puffs(g, list) {                                                                      // a bank of cloud from [x, y, r] circles, lit from above
  const p = (dx = 0, dy = 0) => (q) => { for (const [x, y, r] of list) { q.moveTo(x + dx + r, y + dy); q.arc(x + dx, y + dy, r, 0, TAU); } };
  line(g, p(), 15); g.beginPath(); p()(g); g.fillStyle = '#ffc9a6'; g.fill();
  g.save(); g.beginPath(); p()(g); g.clip(); g.beginPath(); p(-5, -13)(g); g.fillStyle = '#fff6e2'; g.fill(); g.restore();
}
function lip(g, x, y, r) {                                                                     // earth thrown up around a worm hole, hides the cut edge of a bust
  shape(g, loop(x - r * 1.3, y + r * 0.1, x - r, y - r * 0.06, x - r * 0.5, y + r * 0.2, x, y + r * 0.1, x + r * 0.45, y + r * 0.22, x + r, y - r * 0.04, x + r * 1.3, y + r * 0.14, x + r * 1.2, y + r * 0.7, x, y + r * 0.85, x - r * 1.2, y + r * 0.7), '#a56f4b', { w: 7.5, side: 1, sx: 0, sy: 12, rim: 0.24 });
  for (const [u, v, q] of [[-0.8, 0.28, 0.07], [-0.2, 0.42, 0.055], [0.62, 0.36, 0.08]]) { g.beginPath(); g.ellipse(x + u * r, y + v * r, q * r * 1.2, q * r, 0, 0, TAU); g.fillStyle = alpha('#3b221b', 0.45); g.fill(); }
}
function hill(g) {                                                                             // grass on top, history underneath
  const top = (p) => { p.moveTo(884, 690); p.bezierCurveTo(858, 560, 838, 440, 888, 340); p.bezierCurveTo(930, 256, 1060, 214, 1240, 212); };
  const soil = g.createLinearGradient(0, 220, 0, H); soil.addColorStop(0, '#9a6646'); soil.addColorStop(0.5, '#744833'); soil.addColorStop(1, '#4d2d21');
  shape(g, (p) => { top(p); p.lineTo(1240, 690); p.closePath(); }, soil, { w: 10, rim: 0, clip: (q) => {
    q.strokeStyle = alpha('#3b221b', 0.28); q.lineWidth = 13; for (const y of [330, 440, 560]) { q.beginPath(); q.moveTo(840, y + 40); q.bezierCurveTo(960, y - 14, 1080, y + 30, 1220, y - 18); q.stroke(); }
    q.save(); q.beginPath(); top(q); q.strokeStyle = '#5da43a'; q.lineWidth = 50; q.stroke(); q.beginPath(); top(q); q.strokeStyle = '#8fd04f'; q.lineWidth = 32; q.stroke(); q.restore();
  } });
  for (const [x, y, r, a] of [[1172, 470, 17, 0.4], [930, 560, 15, 1.3], [1176, 268, 11, 2]]) shape(g, loop(...[1, 0.8, 1.05, 0.86, 0.98].flatMap((k, i) => [x + Math.cos(a + i * 1.257) * r * k, y + Math.sin(a + i * 1.257) * r * k * 0.8])), '#c9a07c', { w: 5, rim: 0.16, rimW: 4 });
}
const egg = (g, x, y, r) => at(g, x, y, r, 1, (k) => { shape(k, loop(0, -46, 24, -22, 30, 8, 18, 32, 0, 37, -18, 32, -30, 8, -24, -22), '#fff3dc', { w: 9, side: 1, sx: 6, sy: 7, rim: 0.16, hi: [-10, -18, 5, 9, 0.4, 0.8] }); for (const [u, v, q] of [[9, -14, 3.4], [-3, 2, 3], [14, 4, 2.6]]) { k.beginPath(); k.arc(u, v, q, 0, TAU); k.fillStyle = '#d9a97a'; k.fill(); } });
function nestFront(g, x, y) {
  at(g, x, y, 0, 1, (k) => {
    for (const [u, v, a, l] of [[-186, 2, -2.72, 44], [188, 0, -0.36, 48], [-166, 32, 2.84, 42], [170, 30, 0.3, 40]]) tube(k, (p) => { p.moveTo(u, v); p.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); }, '#a56d3a', 9, { w: 10 });
    shape(k, (p) => { p.moveTo(-204, -8); p.quadraticCurveTo(0, 40, 204, -8); p.bezierCurveTo(200, 52, 112, 80, 0, 80); p.bezierCurveTo(-112, 80, -200, 52, -204, -8); p.closePath(); }, '#a9713d', { w: 11, side: 1, sx: 0, sy: 16, rim: 0.24, clip: (q) => {
      const R = rnd(5); q.lineCap = 'round';
      for (let i = 0; i < 26; i++) { const u = -200 + ((i * 7) % 26) * 16 + R() * 12, v = 22 + R() * 56, l = 34 + R() * 34, d = (R() - 0.5) * 30, c = ['#c9935a', '#dba868', '#8f5c30', '#e2b679'][i % 4]; for (const [w, col] of [[15, '#4a2c1c'], [8.6, c]]) { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.moveTo(u - l, v - d); q.quadraticCurveTo(u, v + 9, u + l, v + d); q.stroke(); } }
    } });
    const r = (p) => { p.moveTo(-204, -8); p.quadraticCurveTo(0, 40, 204, -8); }; line(k, r, 30); line(k, r, 17, '#dba868');
    line(k, (p) => { for (let i = -5; i <= 5; i++) { const u = i * 36, v = 16 - (u * u) / 1730; p.moveTo(u - 10, v - 8); p.lineTo(u + 9, v + 8); } }, 5, '#8f5c30');
  });
}
function title(g, text, x, y, size) {                                                          // chunky letters that do not quite stand still
  g.save(); g.font = `${size}px "Lilita One"`; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  const L = [...text].map((ch, i) => { const l = { ch, x, y: y + sway(i, 5), r: sway(i + 2, 0.035), w: g.measureText(ch).width }; x += l.w + size * 0.012; return l; });
  const each = (fn) => { for (const l of L) { g.save(); g.translate(l.x + l.w / 2, l.y); g.rotate(l.r); fn(l.ch, -l.w / 2); g.restore(); } };
  g.strokeStyle = INK; g.lineWidth = size * 0.17; each((c, a) => g.strokeText(c, a, size * 0.055)); each((c, a) => g.strokeText(c, a, 0));
  const f = g.createLinearGradient(0, -size * 0.7, 0, 0); f.addColorStop(0, '#fffdf2'); f.addColorStop(0.45, '#ffe98a'); f.addColorStop(1, '#ffb92e'); g.fillStyle = f; each((c, a) => g.fillText(c, a, 0));
  g.restore();
}
function share(g) {
  const cx = 638;
  sunrise(g, cx, 290, 700, 22);
  // the path, with the tracks of everybody who tried it before
  shape(g, (p) => { p.moveTo(300, 690); p.bezierCurveTo(352, 580, 450, 480, 556, 330); p.lineTo(730, 330); p.bezierCurveTo(810, 470, 910, 570, 960, 690); p.closePath(); }, '#eec07c', { w: 10, rim: 0.2, rimW: 15 });
  line(g, (p) => { for (const [x0, y0, x1, y1] of [[430, 636, 500, 452], [846, 636, 786, 452]]) { p.moveTo(x0, y0); for (let i = 1; i <= 24; i++) { const t = i / 24; p.lineTo(x0 + (x1 - x0) * t + Math.sin(i * 1.05) * 9 * (1 - t * 0.5), y0 + (y1 - y0) * t); } } p.moveTo(520, 610); for (let i = 1; i <= 40; i++) p.lineTo(520 + i * 6, 608 + Math.sin(i * 0.9) * 7); }, 9, alpha('#b47a46', 0.65));
  // soil side
  hill(g);
  who(g, inchworm, 984, 338, 1.9, -0.09, { left: 1 }); who(g, boomworm, 1124, 332, 1.95, -0.05, { left: 1 }); lip(g, 984, 420, 62); lip(g, 1124, 418, 66);
  who(g, hookworm, 1066, 494, 2.45, -0.06, { left: 1 }); lip(g, 1066, 606, 92);
  // sky side
  puffs(g, [[18, 388, 52], [108, 376, 40], [196, 384, 46], [278, 376, 42], [330, 404, 36]]);
  who(g, pigeon, 84, 322, 1.95, 0.08); who(g, penguin, 262, 320, 1.95, 0.08, { tier: 1 });
  puffs(g, [[4, 446, 54], [84, 430, 46], [166, 448, 50], [240, 432, 44], [312, 444, 42], [60, 540, 100], [170, 540, 110], [290, 530, 74]]);
  who(g, woodpecker, 170, 488, 2.5, 0.06, { tier: 1 });
  puffs(g, [[10, 640, 66], [92, 650, 44], [172, 660, 42], [250, 652, 46], [322, 644, 50]]);
  // home
  g.beginPath(); g.ellipse(cx, 566, 176, 22, 0, 0, TAU); g.fillStyle = alpha('#3b221b', 0.35); g.fill();
  shape(g, ell(cx, 486, 198, 32), '#5b3627', { w: 11, rim: 0 });
  g.save(); g.beginPath(); g.rect(0, 0, W, 520); g.clip(); at(g, cx, 288, 0, 4.25, (k) => duo(k, true)); g.restore();
  egg(g, cx - 136, 486, -0.3); egg(g, cx - 92, 498, 0.16);
  nestFront(g, cx, 492);
  title(g, 'EARLY', 38, 156, 176); title(g, 'BIRD', 760, 156, 176);
}

save('icon-180.png', 180, 180, app(180, 1.1));
save('icon-192.png', 192, 192, app(192));
save('icon-512.png', 512, 512, app(512));
save('favicon-48.png', 48, 48, app(48, 1.22));
save('share.png', W, H, share);
