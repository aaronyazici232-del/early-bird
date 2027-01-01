// node tools/iconsheet.mjs out/iconsheet.png
import { createCanvas } from '@napi-rs/canvas'; import fs from 'node:fs'; import { ICONS, drawIcon } from '../js/ui/icons.js';
const n = 10, c = createCanvas(n * 118, Math.ceil(ICONS.length / n) * 150), g = c.getContext('2d'); g.fillStyle = '#ff9f7d'; g.fillRect(0, 0, c.width, c.height);
ICONS.forEach((k, i) => { const x = (i % n) * 118 + 50, y = ((i / n) | 0) * 150 + 56; g.save(); g.translate(x, y); drawIcon(g, k); g.restore(); g.save(); g.translate(x + 50, y + 62); g.scale(0.3, 0.3); drawIcon(g, k); g.restore(); g.fillStyle = '#2a1820'; g.font = '13px sans-serif'; g.textAlign = 'center'; g.fillText(k, x - 8, y + 68); });
fs.writeFileSync(process.argv[2] || 'out/iconsheet.png', c.toBuffer('image/png'));
