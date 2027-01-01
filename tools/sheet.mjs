// Contact sheets of the art, without a browser.
//   node tools/sheet.mjs bird  js/art/hen.js      out/hen.png
//   node tools/sheet.mjs worm  js/art/wiggler.js  out/wiggler.png
//   node tools/sheet.mjs map   js/art/scenery.js  out/map.png backyard
// Add  --only=<export name>  when a module exports several animals (one sheet each).
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [kind, mod, out, extra] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
try { GlobalFonts.registerFromPath(new URL('../fonts/lilita.ttf', import.meta.url).pathname, 'Lilita One'); } catch {}
const M = await import(pathToFileURL(path.resolve(mod)));
const save = (c, f) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c.toBuffer('image/png')); console.log('wrote', f, c.width + 'x' + c.height); };
const grass = (g, w, h) => { g.fillStyle = '#7cc24a'; g.fillRect(0, 0, w, h); };
const label = (g, s, x, y) => { g.font = '15px "Lilita One", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#16301a'; g.fillText(s, x, y); };
const names = only ? [only] : Object.keys(M).filter((k) => M[k] && (M[k].parts || M[k].seg));

export function drawBird(g, B, o) { if (o.tier >= 5) return B.dino(g, o); for (const p of ['under', 'body', 'head', 'over']) B.parts[p]?.(g, o); }

if (kind === 'bird') for (const n of names) {
  const B = M[n], looks = [[0, -1], [1, -1], [2, -1], [3, 0], [4, 0], [3, 1], [4, 1], [5, 0], [5, 1], [5, 0, 1]];
  const W = 1500, c = createCanvas(W, 1010), g = c.getContext('2d'); grass(g, W, 1010);
  looks.forEach(([tier, spec, mega], i) => {
    const x = 75 + i * 150, o = { tier, spec, mega: !!mega, t: 0, atk: 0 }, k = tier >= 5 ? (mega ? 0.9 : 1.15) : 2.1;
    g.save(); g.translate(x, 100); g.scale(k, k); drawBird(g, B, o); g.restore();                                        // big, idle
    g.save(); g.translate(x, 260); g.scale(k, k); drawBird(g, B, { ...o, t: 0.5, atk: 1 }); g.restore();                  // big, attacking
    label(g, `T${tier}${spec < 0 ? '' : 'AB'[spec]}${mega ? ' MEGA' : ''}`, x, 24);
    g.save(); g.translate(x, 430); g.scale(1.3, 1.3); g.beginPath(); g.rect(-50, -50, 100, 100); g.fillStyle = spec < 0 ? '#bfe6ff' : spec ? '#ffd7a8' : '#d3c8ff'; g.fill(); g.clip(); B.portrait(g, o); g.restore();
    for (let a = 0; a < 3; a++) { g.save(); g.translate(x - 45 + a * 45, 560 + (a % 2) * 20); g.scale(0.62, 0.62); g.rotate([0.5, 2.2, -1.9][a]); drawBird(g, B, o); g.restore(); }   // real phone size
    g.save(); g.translate(x - 30, 650); g.scale(0.44, 0.44); g.beginPath(); g.rect(-50, -50, 100, 100); g.fillStyle = '#fff3d6'; g.fill(); g.clip(); B.portrait(g, o); g.restore();              // real shop size
  });
  label(g, 'top: idle / attacking.  middle: portrait.  bottom: actual phone size', W / 2, 700);
  // straight zoom of the phone-size sprites on path colour so outlines can be judged
  const z = createCanvas(300, 60), zg = z.getContext('2d'); zg.fillStyle = '#c99c63'; zg.fillRect(0, 0, 300, 60);
  looks.slice(0, 7).forEach(([tier, spec], i) => { zg.save(); zg.translate(22 + i * 42, 30); zg.scale(0.62, 0.62); zg.rotate(-0.6 + i * 0.5); drawBird(zg, B, { tier, spec, t: 0, atk: 0 }); zg.restore(); });
  g.imageSmoothingEnabled = false; g.drawImage(z, 0, 710, 1500, 300);
  save(c, names.length > 1 ? out.replace('.png', `_${n}.png`) : out);
}
if (kind === 'worm') for (const n of names) {
  const w = M[n], W = 1100, H = 620, c = createCanvas(W, H), g = c.getContext('2d'); grass(g, W, H);
  g.strokeStyle = '#c99c63'; g.lineWidth = 190; g.beginPath(); g.moveTo(0, 130); g.lineTo(W, 130); g.stroke();
  const worm = (x, y, k, o, wig) => {
    const pos = (d) => ({ x: -d, y: Math.sin(d / 22 + wig) * 5 });
    const N = w.segs;
    g.save(); g.translate(x, y); g.scale(k, k);
    for (let i = N - 1; i >= 0; i--) { const d = (i + 1) * w.gap, p = pos(d), q = pos(d - 2); g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(q.y - p.y, q.x - p.x)); const s = 1 + ((w.taper ?? 0.6) - 1) * (N > 1 ? i / (N - 1) : 0); g.scale(s, s); w.seg(g, i, N, o); g.restore(); }
    g.save(); g.translate(0, pos(0).y); w.head(g, o); g.restore(); g.restore();
  };
  const big = w.r > 20 ? 1.4 : 2.6;
  worm(330, 130, big, { t: 0, bite: 0 }, 0); worm(740, 130, big, { t: 0.5, bite: 1 }, 1.4);
  g.save(); g.translate(960, 130); g.scale(1.7, 1.7); g.beginPath(); g.rect(-50, -50, 100, 100); g.fillStyle = '#6b4632'; g.fill(); g.clip(); w.portrait(g, { t: 0 }); g.restore();
  for (let i = 0; i < 5; i++) worm(150 + i * 170, 290, 0.62, { t: 0, bite: i % 2 }, i);
  g.save(); g.translate(1010, 300); g.scale(0.44, 0.44); g.beginPath(); g.rect(-50, -50, 100, 100); g.fillStyle = '#6b4632'; g.fill(); g.clip(); w.portrait(g, { t: 0 }); g.restore();
  label(g, `${n}: big idle / biting / portrait, then actual phone size, then zoomed phone size`, W / 2, 350);
  const z = createCanvas(275, 65), zg = z.getContext('2d'); zg.fillStyle = '#c99c63'; zg.fillRect(0, 0, 275, 65);
  { const o = { t: 0, bite: 0 }; for (const [x, k] of [[110, 0.62], [230, 0.62]]) { zg.save(); zg.translate(x, 32); zg.scale(k, k); for (let i = w.segs - 1; i >= 0; i--) { zg.save(); zg.translate(-(i + 1) * w.gap, Math.sin(i) * 3); const s = 1 + ((w.taper ?? 0.6) - 1) * (w.segs > 1 ? i / (w.segs - 1) : 0); zg.scale(s, s); w.seg(zg, i, w.segs, o); zg.restore(); } w.head(zg, o); zg.restore(); } }
  g.imageSmoothingEnabled = false; g.drawImage(z, 0, 360, 1100, 260);
  save(c, names.length > 1 ? out.replace('.png', `_${n}.png`) : out);
}
if (kind === 'map') {
  const { MAPS } = await import('../js/maps.js'); const m = MAPS[extra] || Object.values(MAPS)[0];
  const k = 1.5, c = createCanvas(640 * k, 800 * k), g = c.getContext('2d'); g.scale(k, k); M.drawMap(g, m, 640, 800);
  if (M.drawHole) for (const L of m.lanes) { g.save(); g.translate(L.pts[0][0], L.pts[0][1]); M.drawHole(g, { color: L.color, t: 0 }, m); g.restore(); }
  if (M.drawNest) { g.save(); g.translate(m.nest.x, m.nest.y); M.drawNest(g, { hp: 1, t: 0, atk: 0, look: -Math.PI / 2 }, m); g.restore(); }
  save(c, out);
}
