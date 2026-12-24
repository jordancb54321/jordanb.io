import { route, locate, distance, transform } from "./router.js";
import { readFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(readFileSync(new URL(name + ".json", import.meta.url)));
const grid = read("grid");
let count = 0;
for (const [id, [x, y, n]] of Object.entries(read("villas"))) {
  const p = [x, y],
    lot = Math.floor(+id / 100);
  const { length, path } = route({ p: [461, 191] }, { p, lot }, grid);
  if (!isFinite(length) || distance(path.at(-1), p) > 52) throw Error(id);
  if (distance(path.at(-1), p) > 36)
    console.log("Long approach", id, path.at(-1), p);
  const m = transform(p, grid, true);
  if (!m || distance(p, transform(m, grid)) > 0.1)
    throw Error("Grid issue", id);
  count += n;
}
if (count !== 622) throw Error("Unexpected villa count");
console.log(
  count,
  locate({ latitude: -30.9455279, longitude: 30.2976962 }, grid),
);
