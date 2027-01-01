// REFERENCE WORM. Every other worm follows this structure and level of finish.
// Worms are drawn as a head sprite followed by body segments that the renderer lays
// along the trail the head has crawled, so each segment is a round-ish slice facing +x.
import { shape, ell, loop, poly, line, mirror, flip, at, eye, eyes, dark, lite, INK, TAU, rrect } from './kit.js';

const C = { body: '#f2839b', band: '#d95a7c', belly: '#ffc2c9', saddle: '#e8627f' };

export const wiggler = {
  r: 9,            // body radius in world units (head is a little bigger)
  segs: 7,         // body segments behind the head
  gap: 8,          // distance between segments
  taper: 0.55,     // size of the last segment relative to the first
  seg(g, i, n, o) {                                                       // i = 0 right behind the head, n-1 = tail tip
    const saddle = i === 1 || i === 2, r = 9;                              // the renderer applies the taper
    shape(g, ell(0, 0, r * 0.92, r), saddle ? C.saddle : C.body, { w: 2.4, rim: 0.2, rimW: 3, hi: [0, 0, 2.6, 5, 0, 0.22] });
    if (!saddle) line(g, (p) => p.arc(-13, 0, 11, -0.62, 0.62), 1.7, C.band);
  },
  head(g, o) {                                                            // o.bite 0..1 opens the mouth
    const b = o.bite || 0;
    if (b > 0.1) shape(g, loop(13 + b * 3, 0, 9, 6 + b * 2, 4, 4, 4, -4, 9, -6 - b * 2), '#7d1f35', { rim: 0, w: 2 });
    shape(g, loop(12 - b * 3, 0, 8, 8.6, -3, 10.4, -10, 6, -11, 0, -10, -6, -3, -10.4, 8, -8.6), C.body, { rimW: 3.6, hi: [-3, 0, 4, 5, 0, 0.24] });
    if (b > 0.1) mirror(g, (k) => shape(k, poly(9 - b * 2, 1, 14 - b * 2, 2.4, 9 - b * 2, 4.4), '#fff9ea', { w: 1.4, rim: 0 }));
    else line(g, (p) => p.arc(6.4, 0, 4.4, -0.9, 0.9), 1.8, dark(C.band, 0.4));
    eyes(g, 3.5, 5.6, 5, { lx: 0.4 });
  },
  portrait(g, o) {                                                        // same 100 x 100 box as the birds
    shape(g, loop(-26, 54, -27, 30, -16, 14, 4, 12, 20, 24, 24, 54), C.body, { side: 1, rim: 0.2 });
    shape(g, (p) => { p.moveTo(-27.5, 36); p.quadraticCurveTo(-2, 45, 23.5, 36); p.lineTo(24, 49); p.quadraticCurveTo(-2, 58, -27, 49); p.closePath(); }, C.saddle, { side: 1, rim: 0.16 });
    shape(g, loop(-27, 6, -26, -20, -10, -36, 12, -35, 27, -18, 28, 6, 18, 22, 0, 27, -18, 22), C.body, { side: 1, rim: 0.2, hi: [-9, -25, 10, 5, -0.4, 0.5] });
    line(g, (p) => { p.moveTo(-14, -31); p.quadraticCurveTo(0, -25, 15, -31); }, 2, C.band);
    shape(g, (p) => { p.moveTo(-11, 11); p.quadraticCurveTo(0, 15, 11, 11); p.quadraticCurveTo(8, 21, 0, 21); p.quadraticCurveTo(-8, 21, -11, 11); p.closePath(); }, '#7d1f35', { rim: 0, w: 2.2 });
    shape(g, rrect(-4.6, 11.6, 9.2, 4.6, 1.4), '#fff9ea', { w: 1.6, rim: 0 });
    line(g, (p) => { p.moveTo(0, 12.4); p.lineTo(0, 15.6); }, 1.4);
    flip(g, (k) => { eye(k, -11.5, -6, 10.5, { lx: 0.2, ly: 0.1 }); shape(k, ell(-20, 9, 4.6, 2.8), '#ff5f86', { w: 0, rim: 0 }); });
  },
};
