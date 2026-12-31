// Early Bird style kit. Every piece of art is drawn with these helpers so that the
// whole game reads as one cartoon: thick dark outline, flat saturated fill, a darker
// rim inside the outline, one soft highlight, big friendly eyes.
//
// Board sprites are TOP-DOWN and face +x (right). They get rotated to any angle, so
// their shading is symmetrical: a rim, never a one-sided shadow. Portraits are never
// rotated and may use one-sided light (from the top left).

export const TAU = Math.PI * 2;
export const INK = '#2a1820';

// ---------------------------------------------------------------- colour helpers
const hx = (h) => {
  if (h[0] === '#') h = h.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const mix = (a, b, t) => {
  const A = hx(a), B = hx(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
};
export const dark = (c, t = 0.25) => mix(c, '#1d0f2b', t);
export const lite = (c, t = 0.3) => mix(c, '#fffbe8', t);
export const alpha = (c, a) => { const [r, g, b] = hx(c); return `rgba(${r},${g},${b},${a})`; };

// ---------------------------------------------------------------- shapes
// shape(g, path, fill, opts): the workhorse. `path` receives g and adds to the path.
// opts: w outline width (0 = none), ink, rim (0..1 darkness of the inner rim), rimW,
//       hi: [x, y, rx, ry, rot, strength] soft highlight, side: true = one-sided
//       portrait shading instead of the rim, clip: fn drawn clipped inside the shape
export function shape(g, path, fill, o = {}) {
  const { w = 2.6, ink = INK, rim = 0.2, rimW = 5, hi = null, side = false, clip = null } = o;
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); path(g);
  g.fillStyle = fill; g.fill();
  if (rim || hi || clip || side) {
    g.save();
    g.beginPath(); path(g); g.clip();
    if (clip) clip(g);
    if (side) {
      g.save();
      g.translate(-(o.sx ?? 5), -(o.sy ?? 6));
      g.beginPath(); g.rect(-400, -400, 800, 800); path(g);
      g.fillStyle = alpha('#1d0f2b', rim || 0.2); g.fill('evenodd');
      g.restore();
    } else if (rim) {
      g.beginPath(); path(g);
      g.strokeStyle = alpha('#1d0f2b', rim); g.lineWidth = rimW * 2; g.stroke();
    }
    if (hi) {
      const [x, y, rx, ry, rot = 0, s = 0.45] = hi;
      g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
      g.fillStyle = alpha('#fffdf0', s); g.fill();
    }
    g.restore();
  }
  if (w) { g.beginPath(); path(g); g.lineWidth = w; g.strokeStyle = ink; g.stroke(); }
  g.restore();
}

export const ell = (x, y, rx, ry = rx, rot = 0) => (g) => { g.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, TAU); };
export const poly = (...p) => (g) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
// smooth closed curve through points (Catmull-Rom); the easiest way to draw organic shapes
export const loop = (...p) => (g) => {
  const n = p.length / 2, P = (i) => { i = ((i % n) + n) % n; return [p[i * 2], p[i * 2 + 1]]; };
  g.moveTo(...P(0));
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P(i - 1), [bx, by] = P(i), [cx, cy] = P(i + 1), [dx, dy] = P(i + 2);
    g.bezierCurveTo(bx + (cx - ax) / 6, by + (cy - ay) / 6, cx - (dx - bx) / 6, cy - (dy - by) / 6, cx, cy);
  }
  g.closePath();
};
export const rrect = (x, y, w, h, r) => (g) => { r = Math.min(r, w / 2, h / 2); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
export const star = (x, y, n, R, r, rot = 0) => (g) => { for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, d = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); };
export const heart = (x, y, s) => (g) => { g.moveTo(x, y + s * 0.95); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.15, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.8, y - s * 1.15, x + s * 1.5, y - s * 0.1, x, y + s * 0.95); g.closePath(); };

// a stroke with an ink outline around it: legs, straps, stripes, hoses
export function tube(g, path, color, w = 5, o = {}) {
  g.save(); g.lineCap = o.cap || 'round'; g.lineJoin = 'round';
  g.beginPath(); path(g); g.strokeStyle = o.ink || INK; g.lineWidth = w + (o.w ?? 4.6); g.stroke();
  g.beginPath(); path(g); g.strokeStyle = color; g.lineWidth = w; g.stroke();
  if (o.hi) { g.beginPath(); path(g); g.strokeStyle = alpha('#fffdf0', 0.35); g.lineWidth = w * 0.3; g.stroke(); }
  g.restore();
}
// plain ink line for wrinkles, feather marks, mouths
export function line(g, path, w = 1.8, color = INK) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); path(g); g.strokeStyle = color; g.lineWidth = w; g.stroke(); g.restore(); }
export function mirror(g, fn) { fn(g, 1); g.save(); g.scale(1, -1); fn(g, -1); g.restore(); }   // both sides of a top-down animal
export function flip(g, fn) { fn(g, 1); g.save(); g.scale(-1, 1); fn(g, -1); g.restore(); }      // both sides of a portrait
export function at(g, x, y, rot, s, fn) { g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (s !== 1) g.scale(s, s); fn(g); g.restore(); }

// ---------------------------------------------------------------- faces
// eye(g, x, y, r, {lx, ly pupil offset -1..1, p pupil size 0..1, lid 0..1 closes from the
// top edge, lidRot tilt (angry/sad), lidC colour, iris colour, dead})
export function eye(g, x, y, r, o = {}) {
  const { lx = 0.35, ly = 0, p = 0.56, lid = 0, lidRot = 0, lidC = '#888888', iris = null, white = '#ffffff', w = 2 } = o;
  g.save(); g.translate(x, y);
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = white; g.fill();
  g.save(); g.clip();
  const px = lx * r * 0.45, py = ly * r * 0.45;
  if (iris) { g.beginPath(); g.arc(px, py, r * Math.min(0.86, p + 0.2), 0, TAU); g.fillStyle = iris; g.fill(); }
  g.beginPath(); g.arc(px, py, r * p, 0, TAU); g.fillStyle = '#1c1118'; g.fill();
  g.beginPath(); g.arc(px + r * 0.2, py - r * 0.24, r * p * 0.38, 0, TAU); g.fillStyle = '#fff'; g.fill();
  if (lid > 0) { g.rotate(lidRot); g.fillStyle = lidC; g.fillRect(-r * 1.5, -r * 1.6, r * 3, r * (0.6 + 2 * lid)); g.fillStyle = INK; g.fillRect(-r * 1.5, -r * 1.6 + r * (0.6 + 2 * lid) - 1, r * 3, 1.8); }
  g.restore();
  g.beginPath(); g.arc(0, 0, r, 0, TAU); g.lineWidth = w; g.strokeStyle = INK; g.stroke();
  g.restore();
}
// two eyes of a TOP-DOWN head: they sit left and right of the +x axis and look forward
export function eyes(g, x, gap, r, o = {}) { mirror(g, (c, s) => eye(c, x, gap, r, { ...o, ly: (o.ly ?? -0.25), lidRot: 0 })); }

// ---------------------------------------------------------------- feathers
// tail fan behind a top-down bird: n feathers of length len from (x,0) pointing to -x
export function fan(g, x, n, len, wid, spread, c1, c2 = c1, o = {}) {
  const order = []; for (let i = 0; i < n; i++) order.push(i);
  order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
  for (const i of order) {
    const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * spread;
    at(g, x, 0, Math.PI + a, 1, (c) => shape(c, loop(0, -wid * 0.35, len * 0.6, -wid * 0.5, len, 0, len * 0.6, wid * 0.5, 0, wid * 0.35), i % 2 ? c2 : c1, { rim: 0.14, rimW: 3, w: o.w ?? 2.2 }));
  }
}
// one wing of a top-down bird on the +y side. root (x,y), length towards the tail, feather tips
export function wing(g, x, y, len, wid, rot, c1, c2, o = {}) {
  at(g, x, y, rot, 1, (c) => {
    const n = o.n ?? 3;
    for (let i = n - 1; i >= 0; i--) {
      const k = i / Math.max(1, n - 1);
      shape(c, ell(-len * (0.52 + 0.22 * k), wid * (0.05 + 0.28 * k), len * (0.4 - 0.08 * k), wid * 0.34, -0.18 * k), i % 2 ? dark(c2, 0.1) : c2, { rim: 0.12, rimW: 2.5, w: 2.1 });
    }
    shape(c, loop(4, -wid * 0.25, -len * 0.35, -wid * 0.52, -len * 0.78, -wid * 0.12, -len * 0.5, wid * 0.36, 0, wid * 0.42), c1, { rim: 0.16, rimW: 3.5, hi: [-len * 0.25, -wid * 0.12, len * 0.2, wid * 0.13, 0, 0.28] });
  });
}
// simple triangular beak pointing to +x with a mouth line. open 0..1
export function beak(g, x, len, wid, c = '#ffb02e', open = 0, o = {}) {
  if (open > 0) shape(g, poly(x, -wid * 0.6, x + len * 0.8, 0, x, wid * 0.6), '#7d1f35', { rim: 0, w: 2 });
  mirror(g, (k) => shape(k, (p) => { p.moveTo(x, 0); p.lineTo(x, wid); p.quadraticCurveTo(x + len * 0.55, wid * (0.75 + open * 0.5), x + len, open * wid * 0.8); p.lineTo(x + len * 0.3, 0); p.closePath(); }, c, { rim: 0.12, rimW: 2, w: 2.1 }));
  shape(g, (p) => { p.moveTo(x, -wid * 0.55); p.quadraticCurveTo(x + len * 0.6, -wid * 0.4, x + len * (1 - open * 0.3), 0); p.quadraticCurveTo(x + len * 0.6, wid * 0.4, x, wid * 0.55); p.closePath(); }, o.top || lite(c, 0.22), { rim: 0, w: 1.8 });
}

// ---------------------------------------------------------------- gear used by many birds
export function helmet(g, x, r, c = '#5d7a46', o = {}) { shape(g, ell(x, 0, r, r * 0.96), c, { hi: [x + r * 0.2, -r * 0.3, r * 0.34, r * 0.2, 0.4, 0.35], rimW: 4 }); if (o.strap) line(g, (p) => { p.moveTo(x - r * 0.6, -r * 0.75); p.quadraticCurveTo(x + r * 0.2, 0, x - r * 0.6, r * 0.75); }, 2.2, dark(c, 0.45)); }
export function band(g, x, y0, y1, c, w = 5) { tube(g, (p) => { p.moveTo(x, y0); p.quadraticCurveTo(x + 5, (y0 + y1) / 2, x, y1); }, c, w, { w: 4 }); }
export function glow(g, x, y, r, c, a = 0.55) { const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, alpha(c, a)); k.addColorStop(1, alpha(c, 0)); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); }

// deterministic little random for decoration (never Math.random in art: sprites are cached)
export function rnd(seed) { let s = (seed * 2654435761) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
