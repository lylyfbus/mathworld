// Shapes centred on (0, 0) with y pointing down, and folding lines through the centre.
// A line is given by its angle in degrees: 0 is level, 90 is upright.
const mirrored = (half) => [...half, ...half.filter(([x]) => x !== 0).map(([x, y]) => [-x, y]).reverse()];
// Rounds the corners by cutting each one off; a symmetric shape stays symmetric.
const smooth = (pts, times = 3) => {
  for (; times > 0; times--) {
    pts = pts.flatMap(([x, y], i) => {
      const [u, v] = pts[(i + 1) % pts.length];
      return [[x * 0.75 + u * 0.25, y * 0.75 + v * 0.25], [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75]];
    });
  }
  return pts;
};
const regular = (n, r = 95) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI - Math.PI / 2;
  return [r * Math.cos(a), r * Math.sin(a)];
});

export const SHAPES = {
  butterfly: smooth(mirrored([[0, -30], [10, -52], [34, -100], [92, -108], [118, -66], [96, -14], [44, 0], [92, 18], [96, 72], [54, 100], [18, 62], [7, 34], [6, 62], [0, 64]])),
  heart: mirrored(Array.from({ length: 31 }, (_, i) => {
    const t = (i / 30) * Math.PI;
    const x = i === 0 || i === 30 ? 0 : 16 * Math.sin(t) ** 3;
    return [x * 5.4, -5.4 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - 14];
  })),
  parallelogram: [[-60, -50], [100, -50], [60, 50], [-100, 50]],
  rectangle: [[-90, -60], [90, -60], [90, 60], [-90, 60]],
  square: [[-75, -75], [75, -75], [75, 75], [-75, 75]],
  triangle: regular(3),
  pentagon: regular(5),
  hexagon: regular(6),
};

export function reflect([x, y], angle) {
  const a = (angle * Math.PI) / 90;
  return [x * Math.cos(a) + y * Math.sin(a), x * Math.sin(a) - y * Math.cos(a)];
}

// Folding along the line makes both halves match when every corner lands on a corner.
export const isAxis = (points, angle) =>
  points.every((p) => {
    const [x, y] = reflect(p, angle);
    return points.some(([u, v]) => Math.hypot(u - x, v - y) < 0.01);
  });
