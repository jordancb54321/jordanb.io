import { roads } from "./roads.js";
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function transform(p, grid, reverse = false) {
  for (const row of grid) {
    const [a, b, c] = row.map((v) => v.slice(reverse ? 2 : 0));
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const u =
      ((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / det;
    const v =
      ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / det;
    if (u >= -1e-7 && v >= -1e-7 && u + v <= 1.000001)
      return (reverse ? [0, 1] : [2, 3]).map(
        (i) => row[0][i] * (1 - u - v) + row[1][i] * u + row[2][i] * v,
      );
  }
}
export function locate({ latitude, longitude }, grid) {
  const x = (longitude - 30.29) * 95500,
    y = (latitude + 30.945) * 111000;
  const p = transform([0.707 * (x + y), 300 + 0.707 * (x - y)], grid);
  return p && p[0] > 255 && p[0] < 1270 && p[1] > 90 && p[1] < 990 ? p : null;
}
const edges = [];
for (const road of roads)
  road.points
    .slice(1)
    .forEach((b, i) => edges.push({ a: road.points[i], b, lots: road.lots }));
function snap(p, lot) {
  let min = Infinity,
    hit;
  for (const edge of edges) {
    const { a, b, lots } = edge;
    if (lot && !lots.includes(String(lot))) continue;
    const x = b[0] - a[0],
      y = b[1] - a[1];
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)),
    );
    const q = [a[0] + x * t, a[1] + y * t],
      d = distance(p, q);
    if (d < min) {
      min = d;
      hit = { q, edge };
    }
  }
  return hit;
}
export function route(start, end, grid) {
  const from = snap(start.p, start.lot),
    to = snap(end.p, end.lot);
  const graph = new Map();
  function link(a, b) {
    if (!graph.has(String(a))) graph.set(String(a), []);
    graph.get(String(a)).push(b);
  }
  for (const edge of edges) {
    const points = [
      edge.a,
      ...[from, to]
        .filter((h) => h.edge === edge)
        .map((h) => h.q)
        .sort((a, b) => distance(edge.a, a) - distance(edge.a, b)),
      edge.b,
    ];
    points.slice(1).forEach((b, i) => {
      link(points[i], b);
      link(b, points[i]);
    });
  }
  const cost = { [from.q]: 0 },
    prev = {},
    todo = [from.q];
  while (todo.length) {
    todo.sort((a, b) => cost[b] - cost[a]);
    const p = todo.pop();
    if (String(p) === String(to.q)) break;
    for (const q of graph.get(String(p))) {
      const d = cost[p] + distance(p, q);
      if (d < (cost[q] ?? Infinity)) {
        cost[q] = d;
        prev[q] = p;
        todo.push(q);
      }
    }
  }
  if (cost[to.q] === undefined) throw Error("No connected route");
  const path = [];
  for (let q = to.q; q; q = prev[q]) path.unshift(q);
  const metres = [start.p, ...path, end.p].map(
    (p) => transform(p, grid, true) || p.map((v) => v * 1.55),
  );
  const length = metres
    .slice(1)
    .reduce((d, q, i) => d + distance(metres[i], q), 0);
  return { path, length };
}
