// Solid shapes, cube nets and stacks of unit cubes. y points down and z points at the viewer.
const ring = (n, r, y) => Array.from({ length: n }, (_, i) => {
  const a = ((i + 0.5) / n) * 2 * Math.PI;
  return [r * Math.cos(a), y, r * Math.sin(a)];
});
const range = (n) => Array.from({ length: n }, (_, i) => i);

function prism(n, r, h) {
  return {
    points: [...ring(n, r, -h / 2), ...ring(n, r, h / 2)],
    faces: [range(n), range(n).map((i) => i + n), ...range(n).map((i) => [i, (i + 1) % n, ((i + 1) % n) + n, i + n])],
  };
}
function pyramid(n, r, h) {
  return {
    points: [...ring(n, r, h / 2), [0, -h / 2, 0]],
    faces: [range(n), ...range(n).map((i) => [i, (i + 1) % n, n])],
  };
}
function cuboid(a, b, c) {
  const p = prism(4, 1, b);
  return { ...p, points: p.points.map(([x, y, z]) => [(Math.sign(x) * a) / 2, y, (Math.sign(z) * c) / 2]) };
}

export const SOLIDS = {
  cuboid: { zh: '长方体', en: 'Cuboid', ...cuboid(150, 90, 100) },
  cube: { zh: '正方体', en: 'Cube', ...cuboid(110, 110, 110) },
  triprism: { zh: '三棱柱', en: 'Triangular prism', ...prism(3, 75, 130) },
  pyramid: { zh: '四棱锥', en: 'Square pyramid', ...pyramid(4, 95, 130) },
  hexprism: { zh: '六棱柱', en: 'Hexagonal prism', ...prism(6, 70, 130) },
  cylinder: { zh: '圆柱', en: 'Cylinder', round: true, ...prism(48, 65, 130) },
  cone: { zh: '圆锥', en: 'Cone', round: true, ...pyramid(48, 75, 140) },
};

export function edgesOf(solid) {
  const edges = new Map();
  solid.faces.forEach((f, k) => f.forEach((p, i) => {
    const q = f[(i + 1) % f.length];
    const key = p < q ? `${p}-${q}` : `${q}-${p}`;
    if (!edges.has(key)) edges.set(key, { ends: [p, q], faces: [] });
    edges.get(key).faces.push(k);
  }));
  return [...edges.values()];
}

export function turn([x, y, z], yaw, pitch) {
  const u = x * Math.cos(yaw) + z * Math.sin(yaw);
  const w = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return [u, y * Math.cos(pitch) - w * Math.sin(pitch), y * Math.sin(pitch) + w * Math.cos(pitch)];
}

// How far a face of a convex solid centred on the origin points at the viewer (positive: visible).
export function facing(points) {
  const [a, b] = points;
  const c = points[2];
  const u = b.map((v, i) => v - a[i]);
  const w = c.map((v, i) => v - a[i]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const mid = [0, 1, 2].map((i) => points.reduce((s, p) => s + p[i], 0) / points.length);
  const out = n.reduce((s, v, i) => s + v * mid[i], 0) < 0 ? -1 : 1;
  return (out * n[2]) / Math.hypot(...n);
}

export const parseNet = (s) => s.split(',').map((c) => c.split('-').map(Number));

// The squares of a net after every crease has been folded by t (0 flat, 1 a right angle).
export function foldNet(cells, t) {
  const at = new Map(cells.map(([r, c], i) => [`${r}-${c}`, i]));
  const near = ([r, c]) => [[r, c + 1], [r, c - 1], [r + 1, c], [r - 1, c]].map(([a, b]) => at.get(`${a}-${b}`));
  const root = cells.reduce((best, cell, i) => (near(cell).filter((k) => k !== undefined).length > near(cells[best]).filter((k) => k !== undefined).length ? i : best), 0);
  const mix = (p, a, q, b) => p.map((v, i) => v * a + q[i] * b);
  const cos = Math.cos((t * Math.PI) / 2);
  const sin = Math.sin((t * Math.PI) / 2);
  const placed = [];
  placed[root] = { o: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] };
  const queue = [root];
  while (queue.length) {
    const i = queue.shift();
    const { o, u, v, n } = placed[i];
    near(cells[i]).forEach((k, side) => {
      if (k === undefined || placed[k]) return;
      if (side === 0) placed[k] = { o: mix(o, 1, u, 1), u: mix(u, cos, n, sin), v, n: mix(n, cos, u, -sin) };
      if (side === 1) { const w = mix(u, cos, n, -sin); placed[k] = { o: mix(o, 1, w, -1), u: w, v, n: mix(n, cos, u, sin) }; }
      if (side === 2) placed[k] = { o: mix(o, 1, v, 1), u, v: mix(v, cos, n, sin), n: mix(n, cos, v, -sin) };
      if (side === 3) { const w = mix(v, cos, n, -sin); placed[k] = { o: mix(o, 1, w, -1), u, v: w, n: mix(n, cos, v, sin) }; }
      queue.push(k);
    });
  }
  return placed.map(({ o, u, v }) => [o, mix(o, 1, u, 1), mix(mix(o, 1, u, 1), 1, v, 1), mix(o, 1, v, 1)]);
}

const middle = (sq) => [0, 1, 2].map((i) => sq.reduce((s, p) => s + p[i], 0) / 4);
export const netWorks = (cells) => new Set(foldNet(cells, 1).map((sq) => middle(sq).map((v) => Math.round(v * 2)).join())).size === 6;

// Which square ends up opposite square i once a working net is folded.
export function oppositeOf(cells, i) {
  const mids = foldNet(cells, 1).map(middle);
  return mids.findIndex((m, k) => k !== i && Math.abs(Math.hypot(...m.map((v, j) => v - mids[i][j])) - 1) < 0.01);
}

// heights "2,1;1,1": how many cubes stand on each place, back row first.
export const parseHeights = (s) => s.split(';').map((r) => r.split(',').map(Number));
export const cubeCount = (rows) => rows.flat().reduce((s, n) => s + n, 0);
