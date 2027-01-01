// PELICAN: a small sky-blue bird attached to a very large beak. Nobody knows what is in there, least of all the pelican.
// A swallows worms whole (bib, cutlery, a pouch without a bottom), B has one answer to everything and the answer is water.
import { shape, ell, loop, poly, tube, line, mirror, flip, at, eye, glow, dark, lite, star, rrect, alpha, INK, TAU } from './kit.js';

const C = {
  body: '#b7e6fc', wing: '#74c6f5', tip: '#3f9fe8', cream: '#fff2cf', creamD: '#f0cf8e', bag: '#ffb02a', bagD: '#f58114', bagL: '#ffd873', bill: '#ffe67e', billD: '#f0b93a', hook: '#ff6536', foot: '#ff8548',
  maw: '#8a1f3b', tongue: '#ff7d97', water: '#45b6ff', waterL: '#b9ebff', waterD: '#1f7fdc', steel: '#e9f0fa', steelD: '#8c9bbb', red: '#f0414a', brass: '#ffcb3d', hose: '#5ccb45', worm: '#f2839b', band: '#d95a7c', mask: '#ff5d3a', cloth: '#fffaf0', sea: '#123a78',
};

// ---------------------------------------------------------------- outlines from one half
const half = (...p) => { const q = [...p]; for (let i = p.length - 2; i >= 0; i -= 2) if (p[i + 1]) q.push(p[i], -p[i + 1]); return loop(...q); };      // top-down: give the +y side, nose to tail
const face = (...p) => { const q = [...p]; for (let i = p.length - 2; i >= 0; i -= 2) if (p[i]) q.push(-p[i], p[i + 1]); return loop(...q); };         // portrait: give the right side, top to bottom
const rimmed = (path, c, w, more) => (q) => { if (more) more(q); q.beginPath(); path(q); q.strokeStyle = c; q.lineWidth = w * 2; q.stroke(); };          // tinted inner rim: yellow wants orange, not grey
const shaded = (path, c, sx, sy, more) => (q) => { if (more) more(q); q.save(); q.translate(-sx, -sy); q.beginPath(); q.rect(-400, -400, 800, 800); path(q); q.fillStyle = c; q.fill('evenodd'); q.restore(); };   // one-sided tinted shadow for portraits

// ---------------------------------------------------------------- props
const drop = (g, x, y, s, rot = 0) => at(g, x, y, rot, s, (k) => shape(k, (p) => { p.moveTo(0, -7); p.quadraticCurveTo(5.8, 0, 4.2, 3.6); p.quadraticCurveTo(0, 8, -4.2, 3.6); p.quadraticCurveTo(-5.8, 0, 0, -7); p.closePath(); }, '#6cc8ff', { w: 2.2 / s, rim: 0, hi: [-1.2, 2, 1.4, 2, 0.2, 0.95] }));
function wormTail(g, path, w = 6) {                                                           // the last thing anybody saw of it
  tube(g, path, C.worm, w, { w: 4.2 });
  g.save(); g.setLineDash([1.8, w * 0.62]); g.beginPath(); path(g); g.strokeStyle = C.band; g.lineWidth = w; g.stroke(); g.restore();
}
const fork = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => {
  tube(k, (p) => { p.moveTo(-4, 0); p.lineTo(23, 0); p.moveTo(23, -6.4); p.lineTo(12, -6.4); p.quadraticCurveTo(5.4, -6, 5, 0); p.quadraticCurveTo(5.4, 6, 12, 6.4); p.lineTo(23, 6.4); }, C.steel, 3.4, { w: 4.2 });
  shape(k, rrect(-22, -3.6, 20, 7.2, 3.4), C.red, { w: 2.3, rim: 0, hi: [-12, -1, 7, 1, 0, 0.5] });
});
const knife = (g, x, y, rot, s) => at(g, x, y, rot, s, (k) => {
  shape(k, (p) => { p.moveTo(-3, -4); p.lineTo(16, -5.4); p.quadraticCurveTo(25, -4.6, 25.4, 5); p.lineTo(-3, 4); p.closePath(); }, C.steel, { w: 2.4, rim: 0, clip: (q) => { q.fillStyle = '#b9c5dc'; q.beginPath(); q.moveTo(-3, 0.6); q.lineTo(27, 1.6); q.lineTo(27, 8); q.lineTo(-3, 8); q.fill(); } });
  shape(k, rrect(-22, -3.6, 20, 7.2, 3.4), C.red, { w: 2.3, rim: 0, hi: [-12, -1, 7, 1, 0, 0.5] });
});
const check = (x, y, w, h, n) => (q) => { q.fillStyle = C.red; for (let i = 0; i < w / n; i++) for (let j = 0; j < h / n; j++) if ((i + j) % 2) q.fillRect(x + i * n, y + j * n, n, n); };
function board(g, x, y, rot, s) {                                                               // surfboard, seen from above
  at(g, x, y, rot, s, (k) => {
    shape(k, half(38, 0, 28, 7.4, 6, 10.6, -18, 9.6, -33, 5.6, -36, 0), '#ff5d6c', { rim: 0, hi: [14, -5.4, 13, 1.5, 0.06, 0.7], clip: (q) => { q.fillStyle = C.cloth; q.fillRect(-20, -14, 34, 28); q.fillStyle = C.brass; q.fillRect(-15, -14, 6, 28); q.fillRect(3, -14, 6, 28); } });
    line(k, (p) => { p.moveTo(-34, 0); p.lineTo(36, 0); }, 1.6);
  });
}
const foam = (pts, r) => (p) => { for (const [x, y, k = 1] of pts) { p.moveTo(x + r * k, y); p.arc(x, y, r * k, 0, TAU); } };
function fluff(g, pts, r, w = 2.3, c = '#ffffff', sh = '#a9dcf7') {                            // soap bubbles, sea foam, down: one outline around all of them
  const P = foam(pts, r); line(g, P, w * 2); g.beginPath(); P(g); g.fillStyle = c; g.fill();
  g.save(); g.clip(); g.beginPath(); for (const [x, y, k = 1] of pts) { const q = r * k - 0.5; g.moveTo(x + q * 0.878, y + q * 0.479); g.arc(x, y, q, 0.5, 2.6); } g.strokeStyle = sh; g.lineWidth = r * 0.42; g.stroke(); g.restore();
}
function floaty(g, x, y, s, rot = 0) {                                                          // a worm that did not plan to go swimming
  at(g, x, y, rot, s, (k) => {
    shape(k, ell(0, 0, 13), C.cloth, { rim: 0, clip: (q) => { q.fillStyle = C.red; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, 15, i * 1.571 + 0.35, i * 1.571 + 1.15); q.fill(); } } });
    shape(k, ell(0, 0, 7.4), C.worm, { w: 2.2, rim: 0 });
    for (const d of [-3.4, 3.4]) eye(k, 2, d, 3.5, { lx: 0.3, p: 0.36, w: 1.5 });
    shape(k, ell(-3.6, 0, 1.6, 2), C.maw, { w: 0, rim: 0 });
  });
}

const webFoot = (g, x, y, r, s) => at(g, x, y, r, s, (f) => shape(f, loop(-4, 0, 4, -4.8, 11, -5.8, 10, -1.6, 13.5, 0, 10, 1.8, 11, 5.8, 4, 4.8), C.foot, { rim: 0.12, rimW: 2, w: 2.3 }));

// ---------------------------------------------------------------- the beak from above
const bagTop = (x, L, W) => half(x, 0, x + L * 0.05, W * 0.66, x + L * 0.3, W, x + L * 0.6, W * 0.94, x + L * 0.86, W * 0.52, x + L, 0);
// x root, L length, W half width, open 0..1, wet: water between bag and bill, patch: it has been repaired before
function beakTop(g, x, L, W, o = {}) {
  const { open = 0, wet = 0, t = 0, deep = 0 } = o, P = bagTop(x, L, W), up = open > 0.3;
  shape(g, P, C.bag, { w: 2.7, rim: 0, clip: rimmed(P, C.bagD, 3.6) });
  if (up || wet || deep) {
    const Q = up ? bagTop(x + 2, L - 6, W - 5) : bagTop(x + 2, L - 4, W * (deep ? 0.5 : 0.56));
    shape(g, Q, wet ? C.water : C.maw, { w: 2.1, rim: 0, clip: (q) => {
      if (wet) { q.strokeStyle = C.waterL; q.lineWidth = 3.4; const w = up ? W * 0.6 : W * 0.43; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(x + 6, s * (w - t * 4)); q.quadraticCurveTo(x + L * 0.34, s * (w * 1.24 - t * 5), x + L * 0.52, s * (w * 0.86 + t * 3)); q.quadraticCurveTo(x + L * 0.68, s * (w * 0.5 - t * 2), x + L * 0.82, s * w * 0.5); q.stroke(); } }
      else if (up) { q.fillStyle = C.tongue; q.beginPath(); half(x, 0, x + 3, W * 0.4, x + L * 0.52, W * 0.46, x + L * 0.76, 0)(q); q.fill(); }
    } });
  }
  if (!up) mirror(g, (k, s) => {
    if (deep && s < 0) for (const [dx, y] of [[0.44, 0.27], [0.6, 0.25]]) { shape(k, ell(x + L * dx, W * y, 2.7), '#ffffff', { w: 0, rim: 0 }); shape(k, ell(x + L * dx + 0.4, W * y - 0.5, 1.3), INK, { w: 0, rim: 0 }); }        // somebody is still in there
    if (!wet) line(k, (p) => { p.moveTo(x + L * 0.26, W * (deep ? 0.6 : 0.52)); p.quadraticCurveTo(x + L * 0.56, W * (deep ? 0.66 : 0.6), x + L * 0.84, W * (deep ? 0.3 : 0.2)); }, 2.1, C.bagD);
    if (deep && s > 0) at(k, x + L * 0.46, W * 0.72, 0.35, 1, (m) => { shape(m, rrect(-5.4, -5, 10.8, 10, 1.6), '#ffe3a8', { w: 2, rim: 0 }); line(m, (p) => { p.moveTo(-8, 0); p.lineTo(-4, 0); p.moveTo(4, 0); p.lineTo(8, 0); p.moveTo(0, 7.6); p.lineTo(0, 3.6); }, 1.8); });
    else shape(k, ell(x + L * 0.4, W * 0.8, L * 0.15, W * 0.075, 0), '#fff8da', { w: 0, rim: 0 });
  });
  const l = up ? 19 : L + 1, w = up ? 6.6 : 5, B = (p) => { p.moveTo(x, -w - 1.4); p.lineTo(x + l * 0.74, -w * 0.72); p.quadraticCurveTo(x + l, -w * 1.15, x + l, 0); p.quadraticCurveTo(x + l, w * 1.15, x + l * 0.74, w * 0.72); p.lineTo(x, w + 1.4); p.closePath(); };
  shape(g, B, C.bill, { w: 2.3, rim: 0, clip: (q) => { q.fillStyle = C.hook; q.beginPath(); q.arc(x + l + 1, 0, 7.4, 0, TAU); q.fill(); q.fillStyle = alpha('#ffffff', 0.6); q.fillRect(x, -1.2, l * 0.7, 2.4); } });
}

export const pelican = {
  parts: {
    under(g, o) {
      mirror(g, (k) => webFoot(k, -3, 15.5, 1.02, 1.1));
      for (const i of [0, 3, 1, 2]) at(g, -15, 0, Math.PI + (i - 1.5) * 0.34, 1, (k) => shape(k, (p) => { p.moveTo(0, -3.6); p.lineTo(13, -5); p.quadraticCurveTo(18, 0, 13, 5); p.lineTo(0, 3.6); p.closePath(); }, C.cream, { w: 2.2, rim: 0, clip: (q) => { q.fillStyle = C.wing; q.fillRect(9.6, -8, 12, 16); } }));
    },
    body(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk;
      if (A && T < 4) shape(g, half(43.5, 0, 43, 20, 38, 29, 16, 29.5, 6, 20, 4, 0), C.cloth, { rim: 0, clip: check(2, -33, 44, 66, 6) });                          // the bib doubles as a tablecloth
      if (A && T < 4) { fork(g, 12 + a * 6, 33, -a * 0.2, 0.98); knife(g, 12 + a * 6, -33, a * 0.2, 0.98); }
      shape(g, half(15, 0, 9, 12, -5, 15.6, -17, 10.6, -21, 0), C.body, { rimW: 4.4, hi: [-11, 0, 6, 3.4, 0, 0.4] });
      mirror(g, (k) => at(k, 3, 12.5, 0.06 - o.t * 0.12 - a * 0.62, 1, (w) => {
        for (const [x, y, l, r, c] of [[-23, 1, 11.5, -0.14, C.tip], [-19, 4.4, 10.5, -0.1, C.cream], [-13.5, 6.4, 9.5, -0.04, C.cream]]) shape(w, ell(x, y, l, 4.6, r), c, { w: 2.1, rim: 0.08, rimW: 1.8 });
        shape(w, loop(5, -1, 0, -7, -11, -7.6, -21, -2.4, -18, 4, -7, 7.6, 3, 5), C.wing, { rim: 0.12, rimW: 2.6, hi: [-7, -2.6, 6, 2.2, 0.05, 0.5] });
      }));
      if (A) mirror(g, (k) => shape(k, loop(-6, 0, -11, 1.2, -18, 0.8, -19.4, 8.4, -11, 9.6, -6, 4), C.red, { w: 2.3, rim: 0.12, rimW: 2, hi: [-14.6, 4, 2.2, 1.3, 0.2, 0.55] }));
      if (T === 2) { const h = (p) => { p.moveTo(8, -6); p.bezierCurveTo(-4, -15, -26, -12, -23, 1); p.bezierCurveTo(-20, 12, -3, 10, -5, 0); p.bezierCurveTo(-7, -6, -15, -5, -14, 0); }; tube(g, h, C.hose, 5, { w: 4.2, hi: 1 }); }
      if (B && T === 3) { tube(g, (p) => { p.moveTo(6, -11); p.quadraticCurveTo(-4, -14, -13, -9); }, C.cream, 5, { w: 4 }); shape(g, ell(-14, 0, 10.6), C.cream, { rim: 0 }); line(g, (p) => p.arc(-14, 0, 7.2, 0, TAU), 1.8, '#b98d52'); shape(g, ell(-14, 0, 4.4), C.red, { w: 2.1, rim: 0, hi: [-15, -1.4, 1.4, 1, 0, 0.7] }); }
      if (B && T >= 4) board(g, -11, 0, -0.95, 1);
    },
    head(g, o) {
      const T = o.tier, A = o.spec === 0, B = o.spec === 1, a = o.atk, big = A && T >= 4, wet = (!A && a > 0.3) || T === 1 || B, hose = T === 2 || (B && T === 3);
      at(g, o.t * 1.4 + a * 1.2 - (big ? 4 : 0), 0, 0, 1, (k) => {
        const x = 9, L = hose ? 32 - a * 5 : big ? 40 : 36, W = (big ? 30 : 22.5) + a * 2, n = x + L;
        if (big) wormTail(k, (p) => { p.moveTo(n - 10, -14); p.bezierCurveTo(n + 4, -20, n - 10, -30 - o.t * 5, n - 3, -41 + o.t * 5); }, 7.4);
        beakTop(k, x, L, W, { open: a, wet, t: o.t, deep: big });
        if (!A && !hose && a > 0.3) shape(k, loop(n + 5, 0, n + 3, 7, n - 3, 10, n - 6, 0, n - 3, -10, n + 3, -7), C.water, { w: 2.1, rim: 0, clip: (q) => { q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(n - 1.6, 0, 3, 6, 0, 0, TAU); q.fill(); } });
        if (B && T >= 4 && a > 0.3) fluff(k, [[n + 2, 0], [n - 1, 9], [n - 1, -9], [n - 7, 17, 0.9], [n - 7, -17, 0.9]], 5.6);
        if (T === 1 && !a) { drop(k, 39, -24 - o.t * 4, 1, 0.9); drop(k, 42, 21 + o.t * 4, 0.9, 2); drop(k, 20, 30 - o.t * 4, 0.8, 2.7); }
        if (hose) { shape(k, rrect(n - 6, -6, 7, 12, 2), T === 2 ? C.steelD : C.brass, { w: 2.2, rim: 0 }); shape(k, poly(n, -4, n + 7, -6.6, n + 7, 6.6, n, 4), C.red, { w: 2.2, rim: 0 }); if (a > 0.3) shape(k, loop(n + 6, -5, n + 10.6, -9, n + 13.4, -4.4, n + 13, 0, n + 13.4, 4.4, n + 10.6, 9, n + 6, 5), C.water, { w: 2.1, rim: 0, clip: (q) => { q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(n + 9, 0, 2.2, 4.6, 0, 0, TAU); q.fill(); } }); }
        if (!(B && T === 3)) fluff(k, [[0, 7.4], [0, -7.4], [-4.6, 0, 1.06]], 5.2, 2.2, C.cream, C.creamD);
        shape(k, ell(8, 0, 11, 11.2), C.body, { hi: [3.6, -4, 4, 2.4, 0.3, 0.5], rimW: 3.6 });
        if (B && T === 3) { shape(k, half(17, 0, 14, 9.4, 6, 13.6, -6, 11, -11.5, 0), C.red, { rimW: 3, hi: [1, -6.4, 6, 2, 0.1, 0.5] }); tube(k, (p) => { p.moveTo(-7, 0); p.lineTo(8, 0); }, C.brass, 3.2, { w: 3.6 }); shape(k, poly(19, 0, 14, -5.4, 8, -4, 8, 4, 14, 5.4), C.brass, { w: 2, rim: 0 }); }
        if (B && T >= 4) { tube(k, (p) => { p.moveTo(10, 15); p.quadraticCurveTo(2, 23, -12, 22); }, C.mask, 5.4, { w: 4.2 }); tube(k, (p) => { p.moveTo(-7.4, 22.2); p.lineTo(-11, 22.2); }, C.brass, 5.4, { w: 4.2, cap: 'butt' }); shape(k, half(21, 0, 19.6, 13, 11, 16.6, 4, 12, 3.6, 0), C.mask, { rim: 0 }); }
        mirror(k, (m) => eye(m, 11.4, 8.2, 6.8, { lx: 0.5, ly: -0.45, p: 0.5, white: B && T >= 4 ? '#c9f6ff' : '#ffffff' }));
      });
    },
    over() {},
  },

  dino(g, o) { dinoTop(g, o); },
  portrait(g, o) { o.tier >= 5 ? dinoFace(g, o) : mug(g, o); },
};

// ---------------------------------------------------------------- tier 5 from above: spinosaurus, sail up, mouth down
// The sail leans over to one side so that its whole face shows; from straight above it would only be a line.
function sailTop(g, x0, x1, y, H, c, t) {
  const n = 6, cx = (x0 + x1) / 2, rx = ((x1 - x0) / 2) * 1.12, h = H * (1 - t * 0.14);
  const tip = (i, k = 1) => { const q = Math.PI * (0.96 - (0.92 * i) / n); return [cx + Math.cos(q) * rx * k, y - Math.sin(q) * h * k]; };
  const P = (p) => { p.moveTo(x0 + 3, y + 2); p.lineTo(...tip(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...tip(i - 0.5, 0.84), ...tip(i)); p.lineTo(x1 - 3, y + 2); p.closePath(); };
  shape(g, P, c.sail, { rim: 0, w: 2.7, clip: (q) => { q.fillStyle = c.sailL; q.beginPath(); q.ellipse(cx, y, rx * 0.74, h * 0.66, 0, 0, TAU); q.fill(); } });
  line(g, (p) => { for (let i = 0; i <= n; i++) { p.moveTo(x0 + (x1 - x0) * (0.16 + (0.68 * i) / n), y); p.lineTo(...tip(i, 0.88)); } }, 3, c.rib);
  shape(g, loop(x0 - 9, y - 1, cx - 8, y + 6.6, cx + 14, y + 6.4, x1 + 9, y - 3, cx, y + 0.4), c.body, { w: 2.3, rim: 0 });
}
const DINO = {
  A: { body: '#7ecbf7', dk: '#4ba3e6', sail: '#ff7a1f', sailL: '#ffb44a', rib: '#fff2cf', iris: '#ffd23f', bag: C.bag, bagD: C.bagD },
  B: { body: '#149aa6', dk: '#0b6273', sail: '#ff5f5a', sailL: '#ff9d87', rib: '#ffe9df', iris: '#ffd23f', bag: C.bag, bagD: C.bagD },
  M: { body: '#4fe0d2', dk: '#17a5b4', sail: '#ff4f6b', sailL: '#ffb52e', rib: '#fff4c8', iris: '#ff8a1c', bag: '#ffc928', bagD: '#ff9616' },
};
function dinoTop(g, o) {
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M, a = o.atk, sw = (o.t - 0.25) * 12, c = M ? DINO.M : A ? DINO.A : DINO.B, up = a > 0.3;
  at(g, M ? 2 : 0, 0, 0, M ? 1.34 : 1, (k) => {
    if (M) { glow(k, 0, 0, 62, '#6ff0ff', 0.75); waveTop(k, o); }
    const tl = (p) => { p.moveTo(-10, -13); p.quadraticCurveTo(-36, -11 + sw * 0.3, -60, sw); p.quadraticCurveTo(-36, 11 + sw * 0.3, -10, 13); p.closePath(); };
    shape(k, tl, c.body, { rim: 0, clip: rimmed(tl, c.dk, 3, (q) => { q.fillStyle = c.dk; for (let i = 0; i < 3; i++) q.fillRect(-45 - i * 5.6, -16, 2.8, 32); }) });
    mirror(k, (m) => { webFoot(m, 0, 20, 0.5, 1.12); const th = loop(2, 10, 6, 18, -3, 24, -14, 20, -16, 10); shape(m, th, c.body, { rim: 0, clip: rimmed(th, c.dk, 3) }); });
    if (A) { shape(k, half(57, 0, 56.5, 21, 51, 29, 28, 29, 16, 20, 14, 0), C.cloth, { rim: 0, clip: check(10, -33, 50, 66, 6.6) }); fork(k, 27 + a * 6, 33, -a * 0.2, 1); knife(k, 27 + a * 6, -33, a * 0.2, 1); }
    const bd = half(18, 0, 11, 13, -6, 17, -20, 12, -25, 0);
    shape(k, bd, c.body, { rim: 0, clip: rimmed(bd, c.dk, 4) });
    sailTop(k, -39, 13, 4, (M ? 38 : 34) * (1 + a * 0.08), c, o.t);
    if (B) fluff(k, [[8, 15], [0, 17, 0.84], [13, 20, 0.8], [5, 22, 0.66], [13, -14], [17, -21, 0.66]], 6.6);
    at(k, 21 + a * 2.4, 0, 0, 1, (h) => {
      const L = 37, W = 23.5 + a * 2, P = bagTop(0, L, W), wet = B || M;
      if (A) wormTail(h, (p) => { p.moveTo(L - 9, -12); p.bezierCurveTo(L + 2, -18, L - 9, -27 - o.t * 5, L, -33 + o.t * 4); }, 6.4);
      shape(h, P, c.bag, { w: 2.7, rim: 0, clip: rimmed(P, c.bagD, 3.6) });
      if (wet || up) { const Q = bagTop(2, L - 6, up ? W - 5 : W * 0.66); shape(h, Q, wet ? C.water : C.maw, { w: 2.1, rim: 0, clip: (q) => { q.strokeStyle = wet ? C.waterL : C.tongue; q.lineWidth = wet ? 3.2 : 7; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(8, s * (W * 0.5 - o.t * 4)); q.quadraticCurveTo(L * 0.42, s * W * 0.66, L * 0.74, s * 5); q.stroke(); } } }); }
      mirror(h, (m) => shape(m, ell(L * 0.4, W * 0.83, L * 0.14, W * 0.065), '#fff8da', { w: 0, rim: 0 }));
      mirror(h, (m) => { for (let i = 0; i < 4; i++) shape(m, poly(12 + i * 5.4, 5, 14.8 + i * 5.4, 12 - i * 0.5, 17.6 + i * 5.4, 5), '#fffdf2', { w: 1.6, rim: 0 }); });
      const sl = up ? 30 : L + 2, sn = half(sl, 0, sl - 2, 5.8, sl - 9, 5.4, 14, 6.4, 7, 11, -3, 11.6, -10, 0);
      shape(h, sn, c.body, { rim: 0, hi: [16, 0, 8, 1.5, 0, 0.5], clip: rimmed(sn, c.dk, 2.4) });
      if (A) shape(h, half(5, 0, -1, 4.4, -9, 3.4, -13, 0), c.sail, { w: 2.1, rim: 0 });
      if (B) { fluff(h, Array.from({ length: 9 }, (_, i) => { const q = 0.9 + (i * (TAU - 1.8)) / 8; return [-3 + Math.cos(q) * 12.4, Math.sin(q) * 13]; }), 4.4, 2.3, '#ff9fb4'); shape(h, ell(-3, 0, 11.6, 12), '#fff6f2', { w: 2.1, rim: 0, clip: (q) => { q.fillStyle = '#ff6f8e'; for (const [x, y] of [[-3, 0], [-10, 6], [-10, -6], [4, 7.4], [4, -7.4], [-3, 11.4], [-3, -11.4]]) { q.beginPath(); q.arc(x, y, 2.7, 0, TAU); q.fill(); } } }); duckTop(h, sl - 11, 0, 1.12); }
      if (M) shape(h, star(-4.4, 0, 5, 12, 6, 0.3), '#ff6f61', { w: 2.3, rim: 0.12, rimW: 2 });
      mirror(h, (m) => { if (!B) shape(m, ell(sl - 4, 2.5, 1.5, 1.1), INK, { w: 0, rim: 0 }); eye(m, 7, 9.2, 7.2, { lx: 0.5, ly: -0.3, iris: c.iris, p: 0.42, lid: B ? 0.3 : 0.16, lidRot: 0.5, lidC: c.body }); });
    });
    if (M) { floaty(k, -20, 40 + o.t * 2, 0.96, 0.5); floaty(k, -36, -45 - o.t * 2, 0.86, -0.4); }
  });
}
const duckTop = (g, x, y, s) => at(g, x, y, 0, s, (k) => { shape(k, half(5, 0, 2, 6, -5, 5.4, -10, 0), '#ffe23d', { w: 2.2, rim: 0.12, rimW: 1.6 }); shape(k, poly(6, -2.8, 12.4, 0, 6, 2.8), C.hook, { w: 1.9, rim: 0 }); shape(k, ell(4, 0, 4.6), '#ffe23d', { w: 2.1, rim: 0 }); mirror(k, (m) => shape(m, ell(5.4, 2.2, 1.1), INK, { w: 0, rim: 0 })); });
function waveTop(g, o) {                                                                       // it does not surf the wave, it brings the wave
  const E = (u) => { const v = 1 - u; return [30 * v * v * v + 90 * v * v * u + 30 * v * u * u - 48 * u * u * u, 114 * v * v * u + 180 * v * u * u + 58 * u * u * u]; };
  const P = (p) => { p.moveTo(30, 0); p.bezierCurveTo(30, 38, 10, 60, -48, 58); p.bezierCurveTo(-36, 48, -38, 38, -48, 29); p.bezierCurveTo(-36, 20, -38, 8, -44, 0); p.bezierCurveTo(-38, -8, -36, -20, -48, -29); p.bezierCurveTo(-38, -38, -36, -48, -48, -58); p.bezierCurveTo(10, -60, 30, -38, 30, 0); p.closePath(); };
  shape(g, P, C.water, { rim: 0, w: 2.7, clip: (q) => { for (const [col, w, d] of [[C.waterD, 11, 25], [C.waterL, 3.4, 12]]) { q.strokeStyle = col; q.lineWidth = w; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(30 - d, 0); q.bezierCurveTo(30 - d, s * (38 - d * 0.4), 10 - d * 0.8, s * (60 - d), -52, s * (58 - d)); q.stroke(); } } } });
  const F = []; let [px, py] = E(0), run = 0;                                                       // walk the front edge and drop a blob every few units
  for (const s of [-1, 1]) { [px, py] = E(0); run = 0; for (let i = 0; i <= 90; i++) { const [x, y] = E(i / 90); run += Math.hypot(x - px, y - py); px = x; py = y; if (run > 7.6) { run = 0; F.push([x + (F.length % 2 ? 1.2 : -1.2) * (o.t ? 1 : -1), s * y, F.length % 2 ? 1 : 0.82]); } } }
  fluff(g, F, 6, 2.5);
}

// ---------------------------------------------------------------- portraits
const lip = (p, d, back) => { if (back) { p.quadraticCurveTo(14, d, 0, d); p.quadraticCurveTo(-14, d, -28, -7); } else { p.moveTo(-28, -7); p.quadraticCurveTo(-14, d, 0, d); p.quadraticCurveTo(14, d, 28, -7); } };
const sack = (W, yb, d) => (p) => { lip(p, d); p.bezierCurveTo(W, 8, W, yb, 0, yb); p.bezierCurveTo(-W, yb, -W, 8, -28, -7); p.closePath(); };
const gape = (d) => (p) => { lip(p, 3); lip(p, d, 1); p.closePath(); };
function bag(g, W, yb, d, folds = 1, c = C) {
  const P = sack(W, yb, d);
  shape(g, P, c.bag, { rim: 0, w: 2.8, clip: shaded(P, c.bagD, 6, 7, (q) => { q.save(); q.translate(0, 2.6); q.beginPath(); lip(q, d); q.strokeStyle = C.bagL; q.lineWidth = 4.4; q.stroke(); q.restore(); }), hi: [-W * 0.56, (yb + d) * 0.46, W * 0.11, (yb - d) * 0.2, 0.25, 0.6] });
  if (folds) line(g, (p) => { p.moveTo(15, yb - 11); p.quadraticCurveTo(21, yb - 16, 24, yb - 23); p.moveTo(9, yb - 5.4); p.quadraticCurveTo(12, yb - 6.4, 15, yb - 8); }, 2, c.bagD);
}
function bill(g, y0, y1, w) {                                                                 // long flat upper beak with a nail on the end
  const h = y1 - y0, P = face(0, y0, w * 0.86, y0 + 3, w * 0.8, y0 + h * 0.42, w, y0 + h * 0.76, w * 0.62, y1, 0, y1 + 1.6);
  shape(g, P, C.bill, { w: 2.6, rim: 0, clip: shaded(P, C.billD, 3.4, 3) });
  flip(g, (k) => line(k, (p) => { p.moveTo(-w * 0.34, y0 + h * 0.28); p.lineTo(-w * 0.26, y0 + h * 0.4); }, 2));
  shape(g, loop(-w * 0.58, y1 - 4.4, 0, y1 - 7.4, w * 0.58, y1 - 4.4, w * 0.3, y1 + 2.4, 0, y1 + 6.4, -w * 0.3, y1 + 2.4), C.hook, { w: 2.3, rim: 0, hi: [-w * 0.16, y1 - 2.4, w * 0.18, 1.2, -0.2, 0.7] });
}
const plume = (g, x, y, r, s = 1, c = C.cream) => at(g, x, y, r, s, (k) => { const P = (p) => { p.moveTo(-4.4, 3); p.quadraticCurveTo(-6.4, -9, 4.4, -17); p.quadraticCurveTo(7.4, -7, 4.4, 3); p.closePath(); }; shape(k, P, c, { w: 2.5, rim: 0, clip: shaded(P, C.creamD, 2.4, 0) }); });
const brow = (g, x0, y0, x1, y1, b = -2) => line(g, (p) => { p.moveTo(x0, y0); p.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + b, x1, y1); }, 3.2);

function mug(g, o) {
  const T = o.tier, A = o.spec === 0, B = o.spec === 1, big = A && T >= 4, mask = B && T >= 4, fire = B && T === 3, aim = T === 2, hungry = A && T === 3;
  const d = hungry || mask ? 15 : 5, yb = big ? 56 : hungry ? 37 : 44, W = big ? 50 : aim ? 41 : 39;
  if (mask) board(g, -36, 2, -1.66, 1.25);
  shape(g, face(0, 15, 18, 18, 33, 32, 37, 56, 0, 62), C.body, { side: 1, rim: 0.18 });
  flip(g, (k) => { shape(k, loop(-25, 24, -39, 32, -42, 54, -28, 58, -21, 40), C.wing, { side: 1, rim: 0.16 }); line(k, (p) => { p.moveTo(-38, 41); p.quadraticCurveTo(-33, 45, -28, 42); p.moveTo(-39, 49); p.quadraticCurveTo(-33, 53, -28, 50); }, 2, C.tip); });
  if (!hungry) shape(g, face(0, 30, 17, 34, 22, 54, 0, 62), C.cream, { w: 0, rim: 0 });
  if (hungry) shape(g, face(0, 20, 27, 20, 33, 49, 0, 56), C.cloth, { rim: 0, clip: check(-36, 15, 72, 45, 7.2) });
  if (!fire) { plume(g, -6, -33, -0.6, 0.86); plume(g, 7, -33.6, 0.9, 0.9); plume(g, 1, -35, 0.12, 0.92); }
  shape(g, face(0, -38, 16, -34, 24, -18, 18, 2, 0, 8), C.body, { side: 1, rim: 0.18, hi: [-11, -32, 5, 2.6, -0.5, 0.7] });
  // ---- eyes: every tier has its own opinion
  const E = T === 1 ? { lx: 0.25, ly: 0.95, p: 0.34 } : big ? { lx: -0.6, ly: -0.9, p: 0.44 } : hungry ? { lx: 0.1, ly: 0.35, p: 0.66 } : fire ? { lx: 0.1, ly: 0.2, p: 0.5 } : { lx: 0.72, ly: 0.72, p: 0.5, cross: 1 };                  // T0 is cross-eyed with pride: look at the size of that beak
  if (mask) {
    tube(g, (p) => { p.moveTo(29, -10); p.quadraticCurveTo(43, -10, 41, -27); p.lineTo(39.4, -37); }, C.mask, 6, { w: 4.6 }); tube(g, (p) => { p.moveTo(40.8, -28); p.lineTo(39.8, -34); }, C.brass, 6, { w: 4.6, cap: 'butt' });
    shape(g, rrect(-30, -35, 60, 30, 13), C.mask, { side: 1, sx: 3, sy: 3, rim: 0.2 }); shape(g, rrect(-26, -31.4, 52, 23, 9.4), '#b4f1ff', { w: 2.3, rim: 0 });
    eye(g, -12.8, -20, 10.2, { lx: 0.95, ly: 0.4, p: 0.48, white: '#f2fdff' }); eye(g, 12.8, -20, 10.2, { lx: 0.1, ly: -0.5, p: 0.48, white: '#f2fdff' });
  } else if (aim) {
    shape(g, ell(-12, -19, 11.4), lite(C.body, 0.35), { w: 2.2, rim: 0 }); line(g, (p) => { p.moveTo(-20, -23); p.lineTo(-9, -17.6); p.lineTo(-20, -13.4); }, 3.2);
    eye(g, 12, -19, 11.4, { lx: -0.4, ly: 0.35, p: 0.5, lid: 0.34, lidRot: -0.2, lidC: C.body }); brow(g, 3, -27, 22, -34, -1);
  } else { eye(g, -12, -19, 11.4, { ...E, lid: fire ? 0.4 : 0, lidRot: 0.26, lidC: C.body }); eye(g, 12, -19, 11.4, { ...E, lx: E.cross ? -E.lx : E.lx, lid: fire ? 0.4 : 0, lidRot: -0.26, lidC: C.body }); }
  if (T === 1) { brow(g, -22, -31, -9, -35, 1); brow(g, 22, -31, 9, -35, 1); }
  if (big) { brow(g, -21, -35, -8, -37, -3); brow(g, 8, -37, 21, -35, -3); }
  if (hungry) { brow(g, -21, -34, -8, -34.5, -3); brow(g, 8, -34.5, 21, -34, -3); }
  // ---- the beak
  if (big) wormTail(g, (p) => { p.moveTo(20, 0); p.bezierCurveTo(33, -4, 42, -4, 39, -15); p.bezierCurveTo(37, -24, 46, -26, 43, -36); }, 9);
  bag(g, W, yb, d);
  if (d > 9) shape(g, gape(d), C.maw, { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = C.tongue; q.beginPath(); q.ellipse(0, d + 2, 19, 7, 0, 0, TAU); q.fill(); } });
  if (T === 1) {                                                                                // full means full
    const S = (p) => { p.moveTo(-28, -8); p.quadraticCurveTo(-14, 1, 0, 1); p.quadraticCurveTo(14, 1, 28, -8); p.quadraticCurveTo(33, -3, 34, 6); p.lineTo(34, 13); p.arc(30, 13, 4, 0, Math.PI); p.quadraticCurveTo(25, 6, 20, 9); p.quadraticCurveTo(0, 19, -19, 10); p.quadraticCurveTo(-24, 8, -24.6, 14); p.lineTo(-24.6, 27); p.arc(-29.4, 27, 4.8, 0, Math.PI); p.lineTo(-34.2, 6); p.quadraticCurveTo(-33, -3, -28, -8); p.closePath(); };
    shape(g, S, C.water, { w: 2.6, rim: 0, clip: (q) => { q.lineCap = 'round'; q.strokeStyle = C.waterL; q.lineWidth = 5; q.beginPath(); q.moveTo(-28, -6); q.quadraticCurveTo(-14, 3.4, 0, 3.4); q.quadraticCurveTo(14, 3.4, 28, -6); q.stroke(); q.lineWidth = 2.4; q.beginPath(); q.moveTo(-30.4, 8); q.lineTo(-30.4, 24); q.moveTo(29, 4); q.lineTo(29.6, 11); q.stroke(); } });
    drop(g, -42, -10, 1.15, 0.5); drop(g, 41, -14, 1.25, -0.5); drop(g, 44, 8, 0.8, -0.3); drop(g, -41, 40, 0.9);
  }
  if (hungry) { shape(g, loop(7, 10, 6, 20, 10, 27, 17, 25, 19, 17, 17, 7), C.tongue, { w: 2.5, rim: 0 }); line(g, (p) => { p.moveTo(12.6, 13); p.lineTo(13, 21); }, 2, '#d9506f'); }
  if (aim) { tube(g, (p) => { p.moveTo(2, 28); p.bezierCurveTo(4, 50, 24, 50, 33, 42); p.bezierCurveTo(40, 36, 42, 30, 54, 32); }, C.hose, 6.4, { hi: 1 }); shape(g, ell(0, 21, 13), C.red, { rim: 0, w: 2.6, hi: [-6, 14, 3, 1.6, -0.6, 0.7] }); shape(g, ell(0, 21, 8.8), C.steel, { w: 2.2, rim: 0 }); shape(g, ell(0, 21, 5), INK, { w: 0, rim: 0 }); }
  bill(g, mask ? -12 : -15, aim ? 8 : mask || hungry ? 20 : 22, 9.6);
  if (aim) drop(g, 1, 35, 1.1);
  // ---- gear in front
  if (big) { at(g, 21, 30, 0.2, 1, (k) => { shape(k, rrect(-7, -6.4, 14, 13, 2), '#ffe3a8', { w: 2.3, rim: 0 }); line(k, (p) => { p.moveTo(-10, 0); p.lineTo(-5, 0); p.moveTo(5, 0); p.lineTo(10, 0); p.moveTo(0, -9.6); p.lineTo(0, -4.6); p.moveTo(0, 4.6); p.lineTo(0, 9.6); }, 2.1); }); }
  if (fire) {
    const S = (p) => { p.moveTo(-26, -23); p.bezierCurveTo(-27, -56, 27, -56, 26, -23); p.quadraticCurveTo(0, -32, -26, -23); p.closePath(); }; shape(g, S, C.red, { side: 1, rim: 0.2, hi: [-15, -37, 4, 7, 0.5, 0.5] });
    shape(g, (p) => { p.moveTo(-37, -17); p.quadraticCurveTo(-30, -28, 0, -30); p.quadraticCurveTo(30, -28, 37, -17); p.quadraticCurveTo(18, -22, 0, -22.6); p.quadraticCurveTo(-18, -22, -37, -17); p.closePath(); }, C.red, { side: 1, sx: 2, sy: 3, rim: 0.22 });
    shape(g, loop(0, -51, 10, -47, 9, -35, 0, -27, -9, -35, -10, -47), C.brass, { w: 2.5, side: 1, sx: 3, sy: 3, rim: 0.16 }); drop(g, 0, -39, 0.9);
    tube(g, (p) => { p.moveTo(50, 50); p.quadraticCurveTo(36, 46, 38, 26); }, C.cream, 7, { hi: 1 }); shape(g, rrect(32.4, 12, 11.4, 15, 2.4), C.brass, { side: 1, sx: 3, sy: 2, rim: 0.2 }); shape(g, poly(33.6, 12, 31, 2, 45.4, 2, 42.6, 12), C.red, { side: 1, sx: 3, sy: 2, rim: 0.18 }); shape(g, loop(35, 3, 34, -7, 26.6, -13, 32.4, -15, 32, -23, 38, -17.6, 45, -24, 44, -14, 48.6, -10, 42.6, -6, 42, 3), C.water, { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = C.waterL; q.beginPath(); q.ellipse(38.4, -6, 2.6, 8, 0, 0, TAU); q.fill(); } });
  }
  if (hungry) { at(g, -41, 22, -Math.PI / 2, 1.16, (k) => fork(k, 0, 0, 0, 1)); at(g, 41, 22, -Math.PI / 2, 1.16, (k) => knife(k, 0, 0, 0, 1)); flip(g, (k) => shape(k, loop(-47, 38, -38, 34, -32, 40, -34, 50, -47, 50), C.wing, { side: 1, rim: 0.16 })); }
  if (mask) { at(g, 14.6, -12.4, -0.08, 1.12, (k) => { shape(k, poly(4.6, 0, 11, -4.6, 11, 4.6), C.hook, { w: 1.9, rim: 0 }); shape(k, ell(-0.6, 0, 7, 4.8), C.bag, { w: 2.1, rim: 0, hi: [-1, -2, 3, 1, 0, 0.6] }); shape(k, ell(-3.6, -0.8, 1.4), INK, { w: 0, rim: 0 }); }); line(g, (p) => { p.moveTo(-22, -20); p.lineTo(-16, -28); }, 3, alpha('#ffffff', 0.9)); shape(g, loop(36, -36, 33.6, -41, 28, -41, 32, -46, 38, -42.4, 44, -48, 47.4, -41.6, 42.6, -40.6, 42, -36), C.water, { w: 2.3, rim: 0, hi: [38.6, -39, 1.6, 2.6, 0, 0.8] }); }
}
function dinoFace(g, o) {
  const M = !!o.mega, A = o.spec !== 1 && !M, B = !A && !M, c = M ? DINO.M : A ? DINO.A : DINO.B, n = 8, R = M ? 56 : 54;
  if (M) glow(g, 0, -6, 62, '#6ff0ff', 0.9);
  const pt = (i, r) => { const q = Math.PI * (0.06 - (1.12 * i) / n); return [Math.cos(q) * r, 8 + Math.sin(q) * r]; };
  const F = (p) => { p.moveTo(0, 20); p.lineTo(...pt(0, R - 2)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...pt(i - 0.5, R - 12), ...pt(i, R)); p.closePath(); };
  shape(g, F, c.sail, { rim: 0, w: 2.8, clip: (q) => { q.fillStyle = c.sailL; q.beginPath(); q.arc(0, 8, 38, 0, TAU); q.fill(); } });
  line(g, (p) => { for (let i = 0; i <= n; i++) { p.moveTo(0, 8); p.lineTo(...pt(i, R - 6)); } }, 3.4, c.rib);
  shape(g, face(0, 15, 18, 18, 33, 32, 37, 56, 0, 62), c.body, { side: 1, rim: 0.18 });
  if (A) shape(g, face(0, 20, 27, 20, 33, 49, 0, 56), C.cloth, { rim: 0, clip: check(-36, 15, 72, 45, 7.2) });
  shape(g, face(0, -31, 18, -28, 28, -14, 22, 4, 0, 10), c.body, { side: 1, rim: 0.18, hi: [-10, -25, 6, 2.6, -0.3, 0.5] });
  const d = M ? 25 : 7, yb = A ? 38 : 45;
  if (A) wormTail(g, (p) => { p.moveTo(18, 2); p.bezierCurveTo(30, 0, 38, 10, 40, 0); p.bezierCurveTo(42, -10, 34, -12, 40, -22); }, 8);
  bag(g, 41, yb, d, 1, c);
  if (M) {
    shape(g, gape(d), C.maw, { w: 2.5, rim: 0, clip: (q) => { q.fillStyle = C.tongue; q.beginPath(); q.ellipse(0, d + 2, 19, 8, 0, 0, TAU); q.fill(); } });
  }
  if (B) fluff(g, [[-27.4, 0], [-23.4, 8], [-17, 14], [-9.6, 18], [0, 19, 1.1], [9.6, 18], [17, 14], [23.4, 8], [27.4, 0], [-12, 25, 0.8], [-4, 28, 0.9], [5, 27.6, 0.8]], 6.4, 2.5);      // bubble beard
  flip(g, (k, s) => {
    for (const [x, y] of B ? [[-20, 0.4], [-12.6, 2.6]] : [[-23, -0.4], [-16.4, 2.4], [-9.8, 3.4]]) shape(k, poly(x - 3.4, y - 1, x, y + 9, x + 3.4, y), '#fffdf2', { w: 1.8, rim: 0 });
    eye(k, -14, B ? -11.6 : -13, M && s < 0 ? 11.6 : B ? 11 : 10.4, { lx: B ? 0.75 : 0.35, ly: B ? 0.45 : A ? 0.3 : 0.2, iris: c.iris, p: M ? 0.32 : 0.4, lid: B ? 0.3 : M && s < 0 ? 0.1 : 0.28, lidRot: B ? 0 : 0.3, lidC: B ? lite(c.body, 0.3) : c.body });
  });
  const sn = face(0, -15, 8.4, -12, 7.6, 5, 11.4, 17, 0, 27);
  shape(g, sn, c.body, { side: 1, sx: 4, sy: 4, rim: 0.16, w: 2.6 });
  flip(g, (k) => shape(k, ell(-4.2, B ? 18.4 : 13, 2, 1.5, 0.4), INK, { w: 0, rim: 0 }));
  for (const x of [-5.6, 5.6]) shape(g, poly(x - 2.8, 21.4, x, 29, x + 2.8, 21.4), '#fffdf2', { w: 1.8, rim: 0 });
  if (A) { at(g, -41, 24, -Math.PI / 2, 1.16, (k) => fork(k, 0, 0, 0, 1)); shape(g, loop(-48, 38, -38, 34, -31, 40, -33, 50, -47, 50), c.body, { side: 1, rim: 0.16 }); }
  if (B) {                                                                                       // dead serious about bath time
    at(g, 0, 1.6, 0, 1, (k) => { const Y = '#ffe23d'; shape(k, face(0, 3, 8, 3.6, 11.6, 9, 7, 14.6, 0, 15.6), Y, { w: 2.3, side: 1, sx: 2, sy: 2.4, rim: 0.14 }); shape(k, ell(0, -2, 7.4, 7), Y, { w: 2.3, side: 1, sx: 2, sy: 2, rim: 0.12, hi: [-2.6, -5.4, 2, 1.2, -0.4, 0.8] }); flip(k, (m) => shape(m, ell(-3.1, -3.4, 1.4, 1.7), INK, { w: 0, rim: 0 })); shape(k, ell(0, 0.6, 3.8, 2.3), C.hook, { w: 1.8, rim: 0 }); });
    g.save(); g.translate(0, -3); shape(g, (p) => { p.moveTo(-27, -19); p.bezierCurveTo(-36, -50, 36, -50, 27, -19); p.quadraticCurveTo(0, -30, -27, -19); p.closePath(); }, '#fff6f2', { side: 1, rim: 0.14, clip: (q) => { q.fillStyle = '#ff6f8e'; for (const [x, y] of [[-20, -32], [-8, -38], [6, -34.6], [19, -33], [-15, -42], [12, -43]]) { q.beginPath(); q.arc(x, y, 3.4, 0, TAU); q.fill(); } } });
    fluff(g, [[-27, -19], [-20, -23], [-12, -25.4], [-4, -26.6], [4, -26.6], [12, -25.4], [20, -23], [27, -19]], 4.6, 2.3, '#ffb3c3', '#ff8ba3'); g.restore();
  }
  if (M) {                                                                                       // and then the sea stood up
    shape(g, star(-17, -29, 5, 12, 6, 0.1), '#ff6f61', { w: 2.4, side: 1, sx: 2, sy: 2, rim: 0.16 }); for (const [x, y] of [[-17, -29], [-12.6, -28], [-20, -25.4], [-18.6, -33]]) shape(g, ell(x, y, 1.1), '#ffe0c8', { w: 0, rim: 0 });
    at(g, 35, 24, -1.35, 1, (k) => floaty(k, 0, 0, 1.02));
    const S = (p) => { p.moveTo(-56, 26); p.bezierCurveTo(-46, 20, -38, 28, -30, 34); p.bezierCurveTo(-18, 42, 10, 44, 24, 37); p.bezierCurveTo(34, 31, 46, 31, 56, 27); p.lineTo(56, 62); p.lineTo(-56, 62); p.closePath(); };
    shape(g, S, C.water, { rim: 0, w: 2.7, clip: (q) => { q.strokeStyle = C.waterD; q.lineWidth = 6; q.beginPath(); q.moveTo(-56, 44); q.bezierCurveTo(-30, 50, 20, 56, 56, 43); q.stroke(); } });
    fluff(g, [[-50, 25], [-43, 25.6, 0.9], [-36, 30], [-29, 35, 0.86], [-21.6, 38], [-14, 40.6, 0.84], [-6, 41.4], [2, 41.8, 0.86], [10, 41], [18, 39, 0.9], [25, 36.4], [32.6, 33.6, 0.84], [40, 32], [47, 30, 0.9]], 5.2, 2.5);
  }
}
