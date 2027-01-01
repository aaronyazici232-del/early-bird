// Map geometry. Shared by the simulation (so: only + - * / and Math.sqrt) and by the art.
// World is 640 x 800 units, portrait. Worms crawl from the first point of a lane to the
// nest, which is the last point. PATH_W is the full width of the trodden path.
export const W = 640, H = 800, PATH_W = 42;

export const MAPS = {
  backyard: {
    id: 'backyard', name: 'The Backyard', blurb: 'Two hoses cross twice. Best first map.',
    nest: { x: 320, y: 736, r: 40 },
    lanes: [
      { id: 0, color: '#ff5d7a', name: 'Left hole', pts: [[88, 34], [88, 140], [190, 212], [320, 222], [450, 232], [550, 310], [540, 430], [430, 492], [320, 498], [205, 506], [98, 566], [104, 676], [200, 734], [320, 736]] },
      { id: 1, color: '#3aa0ff', name: 'Right hole', pts: [[552, 34], [552, 140], [450, 212], [320, 222], [190, 232], [90, 310], [100, 430], [210, 492], [320, 498], [435, 506], [542, 566], [536, 676], [440, 734], [320, 736]] },
    ],
    blocks: [[320, 360, 58]],                      // sandpit / paddling pool in the middle
  },
  dunes: {
    id: 'dunes', name: 'Sunburn Dunes', blurb: 'The nest sits in the middle. Worms spiral in from both ends.',
    nest: { x: 320, y: 404, r: 40 },
    lanes: [
      { id: 0, color: '#ff5d7a', name: 'North hole', pts: [[72, 44], [230, 62], [420, 66], [545, 150], [588, 300], [584, 470], [520, 610], [380, 676], [240, 640], [168, 520], [170, 400], [220, 300], [320, 270], [320, 404]] },
      { id: 1, color: '#3aa0ff', name: 'South hole', pts: [[568, 758], [410, 748], [220, 742], [95, 656], [52, 500], [56, 330], [120, 196], [260, 146], [400, 170], [474, 290], [470, 410], [420, 510], [320, 538], [320, 404]] },
    ],
    blocks: [],
  },
  plaza: {
    id: 'plaza', name: 'Pigeon Plaza', blurb: 'Straight streets and sharp corners around the fountain.',
    nest: { x: 320, y: 738, r: 40 }, sharp: true,
    lanes: [
      { id: 0, color: '#ff5d7a', name: 'West manhole', pts: [[96, 40], [96, 186], [252, 186], [252, 96], [420, 96], [420, 214], [548, 214], [548, 400], [452, 400], [452, 520], [548, 520], [548, 640], [320, 640], [320, 738]] },
      { id: 1, color: '#3aa0ff', name: 'East manhole', pts: [[552, 40], [552, 120], [500, 120], [500, 300], [176, 300], [176, 400], [92, 400], [92, 520], [188, 520], [188, 640], [320, 640], [320, 738]] },
    ],
    blocks: [[320, 420, 62]],
  },
  valley: {
    id: 'valley', name: 'Dino Valley', blurb: 'Three holes. The middle one is short and risky.',
    nest: { x: 320, y: 742, r: 40 },
    lanes: [
      { id: 0, color: '#ff5d7a', name: 'Fern hole', pts: [[70, 60], [84, 170], [190, 196], [214, 300], [96, 344], [72, 450], [180, 498], [206, 596], [110, 650], [180, 728], [320, 742]] },
      { id: 1, color: '#ffc531', name: 'Lava hole', pts: [[320, 40], [320, 130], [388, 210], [318, 300], [252, 392], [330, 470], [380, 556], [320, 640], [320, 742]] },
      { id: 2, color: '#3aa0ff', name: 'Swamp hole', pts: [[570, 60], [556, 170], [474, 226], [470, 330], [566, 384], [560, 490], [470, 534], [476, 626], [550, 680], [460, 734], [320, 742]] },
    ],
    blocks: [],
  },
};

// ---- lane curves -> evenly spaced samples every STEP units
export const STEP = 4;
function dense(m, pts) {
  const out = [];
  if (m.sharp) {                                   // streets: straight runs with rounded corners
    const R = 26, n = pts.length;
    out.push([pts[0][0], pts[0][1]]);
    for (let i = 1; i < n - 1; i++) {
      const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
      const a = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy)), b = Math.sqrt((nx - cx) * (nx - cx) + (ny - cy) * (ny - cy));
      const ra = Math.min(R, a / 2), rb = Math.min(R, b / 2);
      const ax = cx + ((px - cx) / a) * ra, ay = cy + ((py - cy) / a) * ra, bx = cx + ((nx - cx) / b) * rb, by = cy + ((ny - cy) / b) * rb;
      for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; out.push([u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by]); }
    }
    out.push([pts[n - 1][0], pts[n - 1][1]]);
    return out;
  }
  const n = pts.length, P = (i) => pts[i < 0 ? 0 : i > n - 1 ? n - 1 : i];
  for (let i = 0; i < n - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
const cache = {};
// geometry(mapId) -> { lanes: [{ X: Float64Array, Y: Float64Array, n, len }], ... }
export function geometry(id) {
  if (cache[id]) return cache[id];
  const m = MAPS[id];
  const lanes = m.lanes.map((L) => {
    const d = dense(m, L.pts), X = [d[0][0]], Y = [d[0][1]];
    let need = STEP;
    for (let i = 1; i < d.length; i++) {
      let [ax, ay] = d[i - 1]; const [bx, by] = d[i];
      let seg = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));
      while (seg >= need) { const t = need / seg; ax += (bx - ax) * t; ay += (by - ay) * t; X.push(ax); Y.push(ay); seg -= need; need = STEP; }
      need -= seg;
    }
    return { X, Y, n: X.length, len: (X.length - 1) * STEP };
  });
  return (cache[id] = { map: m, lanes });
}
// point on a lane at distance s -> [x, y]
export function lanePoint(L, s) {
  if (s <= 0) return [L.X[0], L.Y[0]];
  if (s >= L.len) return [L.X[L.n - 1], L.Y[L.n - 1]];
  const f = s / STEP, i = f | 0, t = f - i;
  return [L.X[i] + (L.X[i + 1] - L.X[i]) * t, L.Y[i] + (L.Y[i + 1] - L.Y[i]) * t];
}
