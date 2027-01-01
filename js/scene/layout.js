// Where every bird stands in each formation. Pure functions: numbers in, numbers out.
import { clamp, hash } from './util.js';

export const YARD = 3.3;        // birds stay inside this radius
export const SQUARE = { side: 4.1, x: 0.08, z: 0.4 };
export const ROW_ORDER = [0, 1, 2]; // black, blue, splash from left to right

export const baseScale = (n) => clamp(1.55 - 0.0055 * n, 1.05, 1.38);

const jit = (id, k, amp) => ((hash(id + ':' + k) % 1000) / 1000 - 0.5) * 2 * amp;

// Three blocks side by side, rows of five with a wider gap after every five; a large block may be ten wide.
// The whole picture is centred on the yard and sized to stay inside it.
export function rows(birds, s) {
  const groups = ROW_ORDER.map((g) => birds.filter((b) => b.g === g).sort((a, b) => (a.sex === b.sex ? hash(a.id) - hash(b.id) : a.sex < b.sex ? -1 : 1)));
  const dx = 0.38 * s, five = 0.15 * s, between = 1.25 * s, R = 3.18, forward = 0.45;
  const widthOf = (c) => (c - 1) * dx + Math.floor((c - 1) / 5) * five;
  const plan = (cols) => {
    const depths = groups.map((g, i) => Math.ceil(g.length / cols[i]));
    const deep = Math.max(1, ...depths);
    const dz = (deep > 6 ? 0.54 : 0.7) * s;
    const zAt = (r) => r * dz + Math.floor(r / 5) * five * 1.4;
    const widths = groups.map((g, i) => widthOf(Math.max(1, Math.min(g.length, cols[i]))));
    const total = widths.reduce((a, b) => a + b, 0) + 2 * between;
    let x = -total / 2;
    const spots = [], centers = [];
    let fit = 1;
    groups.forEach((list, gi) => {
      centers.push({ g: ROW_ORDER[gi], x: x + widths[gi] / 2, w: widths[gi], n: list.length });
      list.forEach((b, i) => {
        const c = i % cols[gi], r = Math.floor(i / cols[gi]);
        const p = { id: b.id, x: x + c * dx + Math.floor(c / 5) * five, z: zAt(deep - 1) / 2 - zAt(r) };
        // largest k with (k x)^2 + (k z + forward)^2 <= R^2
        const a = Math.max(0.01, p.x * p.x + p.z * p.z), h = p.z * forward;
        fit = Math.min(fit, (Math.sqrt(h * h + a * (R * R - forward * forward)) - h) / a);
        spots.push(p);
      });
      x += widths[gi] + between;
    });
    // tall thin blocks are harder to count than wide ones
    const score = fit * (1 - 0.045 * Math.max(0, deep - 5));
    return { spots, centers, fit, score, front: zAt(deep - 1) / 2, wide: cols.filter((c) => c > 5).length };
  };
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const cols = groups.map((g, i) => (mask & (1 << i) && g.length > 10 ? 10 : 5));
    const p = plan(cols);
    if (!best || p.score > best.score + 0.01 || (p.score > best.score - 0.01 && p.wide < best.wide)) best = p;
  }
  const { fit } = best;
  const out = new Map(best.spots.map((p) => [p.id, { x: p.x * fit, z: p.z * fit + forward, h: 0.62 }]));
  return { places: out, scale: s * clamp(fit * 1.12, 0.66, 1), groups: best.centers, front: best.front * fit + forward };
}

// Tiles of the unit square. Columns: allele from the hen (dam), rows: allele from the rooster (sire).
// Bl (1) is left and at the back, bl+ (0) right and at the front.
export function tiles(p, side = SQUARE.side) {
  const h = side / 2, cut = clamp(p, 0, 1) * side;
  const col = { 1: [-h, -h + cut], 0: [-h + cut, h] };
  const row = { 1: [-h, -h + cut], 0: [-h + cut, h] };
  const out = [];
  for (const dam of [1, 0]) for (const sire of [1, 0]) {
    const [x0, x1] = col[dam], [z0, z1] = row[sire];
    out.push({ dam, sire, g: dam + sire, x: SQUARE.x + (x0 + x1) / 2, z: SQUARE.z + (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
  }
  return out;
}

// birds evenly inside their tile; a tile too small for its birds lets them spill outward, away from the square
export function square(birds, p, size) {
  const out = new Map();
  const cells = tiles(p).map((t) => ({ t, list: birds.filter((b) => b.a[0] === t.dam && b.a[1] === t.sire).sort((a, b) => hash(a.id) - hash(b.id)) }));
  // smaller birds when some tile is crowded, the same size everywhere
  let crowd = 1;
  for (const { t, list } of cells) {
    if (list.length > 3 && t.w * t.d > 0.5) crowd = Math.min(crowd, Math.sqrt((t.w * t.d) / (list.length * 0.22 * size * size)));
  }
  const s = size * clamp(crowd, 0.72, 0.94);
  for (const { t, list } of cells) {
    const n = list.length;
    if (!n) continue;
    const need = n * 0.1 * s * s, side = 0.34 * s;
    let w = Math.max(t.w, side), d = Math.max(t.d, side);
    if (w * d < need) {
      if (w <= d) w = Math.max(w, Math.min(Math.sqrt(need), need / d));
      d = Math.max(d, need / w);
      w = Math.max(w, need / d);
    }
    const x = t.x + (t.dam ? -1 : 1) * (w - t.w) / 2;
    const z = t.z + (t.sire ? -1 : 1) * (d - t.d) / 2;
    let cols = clamp(Math.round(Math.sqrt((n * w) / d)), 1, n);
    const rowsN = Math.ceil(n / cols);
    cols = Math.ceil(n / rowsN);
    const m = 0.14;
    // seen from above and in front, a bird reaches back over its feet: leave more room along the far edge
    const far = Math.min(0.3 * s, d * 0.3), front = Math.min(0.08, d * 0.1);
    const iw = Math.max(0.02, w - m), id = Math.max(0.02, d - far - front);
    const cw = iw / cols, cd = id / rowsN;
    list.forEach((b, i) => {
      const r = Math.floor(i / cols);
      const inRow = r === rowsN - 1 ? n - cols * (rowsN - 1) : cols;
      const c = i - r * cols;
      // every other row is shifted a little so that birds do not hide each other
      const bx = x - iw / 2 + ((c + 0.5 + (r % 2 ? 0.14 : -0.14) * (inRow > 1 && rowsN > 1)) / inRow) * iw;
      const bz = z - d / 2 + far + (r + 0.5) * cd;
      out.set(b.id, { x: bx + jit(b.id, 'x', cw * 0.07), z: bz + jit(b.id, 'z', cd * 0.07), h: 0.95 + jit(b.id, 'h', 0.3) });
    });
  }
  return { places: out, scale: s };
}

export function penSpots(count) {
  const cols = 4, rowsN = Math.ceil(count / cols);
  const dx = 1.52, dz = 1.5;
  return Array.from({ length: count }, (_, i) => ({
    x: ((i % cols) - (cols - 1) / 2) * dx,
    z: (Math.floor(i / cols) - (rowsN - 1) / 2) * dz + 0.15,
  }));
}

// families: [[rooster, hen], ...]
export function pens(families) {
  const spots = penSpots(families.length);
  const out = new Map();
  families.forEach((pair, i) => {
    const c = spots[i];
    pair.forEach((b) => {
      const male = b.sex === 'm';
      out.set(b.id, { x: c.x + (male ? -0.25 : 0.25), z: c.z + (male ? -0.08 : 0.12), h: male ? 0.75 : -0.35 });
    });
  });
  return { places: out, scale: 1, spots };
}

// a loose scatter over the yard, well spaced
export function scatter(birds, s, random) {
  const out = new Map(), pts = [];
  for (const b of birds) {
    let best = null, bd = -1;
    for (let k = 0; k < 12; k++) {
      const r = Math.sqrt(random()) * (YARD - 0.2), a = random() * Math.PI * 2;
      const q = { x: Math.cos(a) * r, z: Math.sin(a) * r };
      let d = 9;
      for (const o of pts) d = Math.min(d, Math.hypot(o.x - q.x, o.z - q.z));
      if (d > bd) { bd = d; best = q; }
      if (d > 0.5 * s) break;
    }
    pts.push(best);
    out.set(b.id, { x: best.x, z: best.z, h: (random() - 0.5) * 5 });
  }
  return { places: out, scale: s };
}

// A living histogram: one column per class of the trait (data.bin, 0 .. data.nbins - 1), the lowest class left.
// Birds in a column stand one behind the other, from the front edge back. Birds without a value (data.bin < 0,
// a rooster for an egg trait) wait in a row at the back. The picture is sized to stay inside the yard.
export function line(birds, s) {
  const nb = Math.max(1, birds[0]?.data.nbins || 1);
  const cols = Array.from({ length: nb }, () => []), spare = [];
  for (const b of birds) {
    const k = b.data.bin;
    if (k === undefined || k === null || k < 0) spare.push(b); else cols[Math.min(nb - 1, k)].push(b);
  }
  const order = (a, b) => (a.sex === b.sex ? hash(a.id) - hash(b.id) : a.sex < b.sex ? -1 : 1);
  cols.forEach((c) => c.sort(order));
  spare.sort(order);
  const deep = Math.max(1, ...cols.map((c) => c.length));
  const dx = Math.min(0.56 * s, 6.2 / nb), dz = 0.4 * s;
  const front = 1.75, back = spare.length ? 0.55 * s : 0;
  const spots = [];
  cols.forEach((c, k) => c.forEach((b, r) => spots.push({ id: b.id, x: (k - (nb - 1) / 2) * dx, z: front - r * dz })));
  const backZ = front - (deep - 1) * dz - back - 0.2;
  const sw = Math.min(0.5 * s, 5.6 / Math.max(1, spare.length));
  spare.forEach((b, i) => spots.push({ id: b.id, x: (i - (spare.length - 1) / 2) * sw, z: backZ }));
  // shrink towards the middle until every bird is inside the yard
  const R = 3.05;
  let fit = 1;
  for (const p of spots) { const d = Math.hypot(p.x, p.z - 0.1); if (d > R) fit = Math.min(fit, R / d); }
  const places = new Map(spots.map((p) => [p.id, { x: p.x * fit, z: (p.z - 0.1) * fit + 0.1, h: 0.45 + jit(p.id, 'lh', 0.25) }]));
  return { places, scale: s * clamp(fit * 1.05, 0.62, 0.95) };
}
