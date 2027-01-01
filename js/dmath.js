// Deterministic math for the simulation. Every phone must compute bit-identical results, and
// Math.sin / cos / atan2 / pow / exp / hypot may differ between Safari and Chrome. The
// simulation therefore uses only + - * /, Math.sqrt, Math.floor, Math.min/max and these.
export function sin(x) {
  x -= Math.floor(x / 6.283185307179586 + 0.5) * 6.283185307179586;
  const y = 1.2732395447351628 * x - 0.4052847345693511 * x * (x < 0 ? -x : x);
  return 0.225 * (y * (y < 0 ? -y : y) - y) + y;
}
export const cos = (x) => sin(x + 1.5707963267948966);
export const dist = (ax, ay, bx, by) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
export const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// random number 0..1 from the seed kept in the match state
export function rand(st) {
  let t = (st.rng = (st.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
