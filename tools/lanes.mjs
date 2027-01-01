import { createCanvas } from '@napi-rs/canvas'; import fs from 'node:fs'; import { MAPS, geometry, PATH_W } from '../js/maps.js';
const ids = Object.keys(MAPS), k = 0.62, c = createCanvas(ids.length * 640 * k + 60, 800 * k + 20), g = c.getContext('2d'); g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
ids.forEach((id, i) => { const G = geometry(id); g.save(); g.translate(10 + i * (640 * k + 14), 10); g.scale(k, k); g.fillStyle = '#7cc24a'; g.fillRect(0, 0, 640, 800);
  g.lineCap = g.lineJoin = 'round'; for (const L of G.lanes) { g.strokeStyle = '#c99c63'; g.lineWidth = PATH_W; g.beginPath(); for (let j = 0; j < L.n; j++) g.lineTo(L.X[j], L.Y[j]); g.stroke(); }
  G.lanes.forEach((L, q) => { g.strokeStyle = G.map.lanes[q].color; g.lineWidth = 3; g.beginPath(); for (let j = 0; j < L.n; j++) g.lineTo(L.X[j] + q * 3, L.Y[j] + q * 3); g.stroke(); });
  for (const [x, y, r] of G.map.blocks) { g.fillStyle = '#3366aa'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = '#5a3a1a'; g.beginPath(); g.arc(G.map.nest.x, G.map.nest.y, G.map.nest.r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '22px sans-serif'; g.fillText(id + ' ' + G.lanes.map((L) => L.len | 0).join(' / '), 180, 24); g.restore(); });
fs.writeFileSync('out/lanes.png', c.toBuffer('image/png'));
