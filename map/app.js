import { paint, places } from "./art.js?v=2";
import { distance, route, locate } from "./router.js";
const $ = (s) => document.querySelector(s);
const icons = {
  info: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 11v5M12 7.5v.2",
  search: "M3 10a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0M16 16l5 5",
  back: "M20 12H4M11 5l-7 7 7 7",
  close: "M6 6l12 12M6 18L18 6",
  plus: "M4 12H20M12 4V20",
  minus: "M4 12H20",
  fit: "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15",
  gps: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 1V4M12 20V23M1 12H4M20 12H23M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
};
document
  .querySelectorAll("[data-icon]")
  .forEach(
    (el) =>
      (el.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        icons[el.dataset.icon] +
        '"/></svg>'),
  );
$("#info").onclick = () => $("dialog").showModal();
$("dialog button").onclick = () => $("dialog").close();
const canvas = $("canvas"),
  c = canvas.getContext("2d");
const number = $("#number"),
  matches = $("#matches"),
  result = $("#result"),
  choices = $("#choices"),
  other = $("#other"),
  from = $("#from"),
  status = $("#status");
const [data, grid] = await Promise.all(
  ["villas", "grid"].map((file) =>
    fetch("/map/" + file + ".json").then((r) => r.json()),
  ),
).catch((e) => {
  status.textContent = "Map unavailable. Check your connection and reload.";
  throw e;
});
const buildings = [],
  villas = new Map();
for (const [key, [x, y, n]] of Object.entries(data)) {
  const id = +key,
    lot = Math.floor(id / 100),
    building = { p: [x, y], lot, id, n };
  buildings.push(building);
  for (let j = 0; j < n; j++)
    villas.set(String(id + j), { ...building, number: id + j });
}
places.forEach(([title], i) => from.add(new Option(title, i)));
let epoch = 0,
  W,
  H,
  ratio,
  z = 1,
  tx = 0,
  ty = 0,
  dest,
  start,
  trip,
  me,
  watch,
  picking = false,
  frame;
const screen = ([x, y]) => [x * z + tx, y * z + ty];
const world = ([x, y]) => [(x - tx) / z, (y - ty) / z];
function draw() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(render);
}
function dot([x, y], r, color) {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fillStyle = color;
  c.fill();
}
function line(points, color, w) {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function text(s, x, y, font, color, outline = "#fffef9", width = 3) {
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (width) {
    c.lineWidth = width;
    c.strokeStyle = outline;
    c.strokeText(s, x, y);
  }
  c.fillStyle = color;
  c.fillText(s, x, y);
}
const lots = [
  [4, 375, 368],
  [5, 448, 377],
  [59, 371, 452],
  [143, 422, 584],
  [144, 468, 737],
  [16, 462, 854],
  [104, 641, 283],
  [104, 766, 305],
  [117, 880, 346],
  [140, 995, 337],
  [75, 1141, 186],
  [142, 1162, 264],
  [109, 1099, 477],
  [141, 1029, 547],
  [139, 1143, 557],
  [124, 1124, 674],
  [37, 1104, 719],
  [103, 747, 447],
  [22, 708, 476],
  [21, 730, 508],
  [20, 735, 564],
  [19, 746, 630],
  [23, 797, 565],
  [24, 807, 522],
  [25, 841, 489],
  [26, 903, 535],
  [27, 930, 590],
  [28, 866, 600],
  [29, 817, 653],
  [30, 674, 732],
  [31, 735, 703],
  [32, 865, 713],
  [33, 871, 745],
  [34, 805, 783],
  [35, 718, 762],
];
function pin(p, title, color) {
  const [x, y] = screen(p);
  dot([x, y], 8, "white");
  dot([x, y], 5, color);
  c.font = "bold 14px Arial";
  const w = c.measureText(title).width + 24;
  const center = Math.max(
    w / 2 + 6,
    Math.min(x, W - w / 2 - (y > H - 210 ? 70 : 6)),
  );
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(center - w / 2, y - 51, w, 33, 4);
  c.fill();
  c.beginPath();
  c.moveTo(x - 8, y - 20);
  c.lineTo(x, y - 10);
  c.lineTo(x + 8, y - 20);
  c.fill();
  text(title, center, y - 34, "bold 14px Arial", "white", "", 0);
}
function render() {
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.save();
  c.translate(tx, ty);
  c.scale(z, z);
  paint(c, z, buildings, line, dot, dest?.id);
  c.restore();
  function label(title, p, style, color) {
    const [x, y] = screen(p);
    text(title, x, y, style, color, "#f5f8f3", 3);
  }
  if (z > 0.55) {
    label("Mashie golf", [1008, 678], "bold 10px Arial", "#427454");
    label("course", [1008, 690], "bold 10px Arial", "#427454");
    label("R61", [608, 150], "bold 12px Arial", "#705b35");
  }
  if (z < 3) {
    for (const [x, y, t] of [
      [950, 889, "Indian Ocean"],
      [556, 821, "Lagoon"],
    ]) {
      const p = screen([x, y]);
      if (x > 900 && W <= 640 && Math.abs(p[0] - W / 2) < 150) p[0] = W * 0.49;
      text(
        t,
        ...p,
        "italic " + (x > 900 ? 16 : 14) + "px Arial",
        "#366b8a",
        "#b9e0f4",
        2,
      );
    }
  }
  if (z < 4.6)
    for (const [id, x, y] of lots) {
      if (z >= 2.1 && (id < 19 || id > 35)) continue;
      if (z < 0.48 && id >= 19 && id <= 35) continue;
      if (z < 0.7 && id >= 19 && id <= 35 && id % 2) continue;
      label(
        String(id),
        [x, y],
        "bold " + (z < 0.9 ? 11 : 13) + "px Arial",
        "#364851",
      );
    }
  if (z >= 2.1)
    for (const b of buildings) {
      if (b.id === dest?.id || b.id === start?.id) continue;
      const [x, y] = screen(b.p);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      if (z < 4.6 && b.id >= 1900 && b.id < 3600) continue;
      const title =
        b.n > 1 ? b.id + "–" + String(b.id + b.n - 1).slice(-2) : String(b.id);
      text(
        title,
        x,
        y,
        "bold " + (z > 6 ? 13 : 10) + "px Arial",
        "#152e42",
        "#ffffff",
        3,
      );
    }
  places.forEach(([name, x, y, icon], i) => {
    if (
      (z < 0.48 && i > 3) ||
      (z < 0.85 && i >= 4) ||
      (trip && z < 1.8 && i > 3)
    )
      return;
    const [a, b] = screen([x, y]);
    c.save();
    c.translate(a, b);

    dot([0, 0], 15, "#fffefa");
    dot([0, 0], 13, "#304e64");
    c.strokeStyle = "white";
    c.lineWidth = 1.65;
    c.stroke(new Path2D(icon));
    text(name, 0, 25, "bold 12px Arial", "#1e3646", "#ffffff", 4);
    c.restore();
  });
  if (trip) {
    const path = trip.path.map(screen);
    line(path, "white", 10);
    line(path, "#125cc2", 6);
    let next = 55;
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [u, v] = path[i],
        len = distance(path[i - 1], path[i]);
      while (next < len) {
        c.save();
        c.translate(x + ((u - x) * next) / len, y + ((v - y) * next) / len);
        c.rotate(Math.atan2(v - y, u - x));
        line(
          [
            [-3, -2],
            [0, 0],
            [-3, 2],
          ],
          "white",
          1.6,
        );
        c.restore();
        next += 85;
      }
      next -= len;
    }
    c.setLineDash([2, 6]);
    line([screen(start.p), path[0]], "#165abe", 4);
    line([path.at(-1), screen(dest.p)], "#165abe", 4);
    c.setLineDash([]);
  }
  if (start && !start.gps) pin(start.p, "Start", "#233a4c");
  if (me) {
    const p = screen(me);
    dot(p, 20, "#2a79ff40");
    dot(p, 10, "white");
    dot(p, 7, "#125cc2");
  }
  if (dest) pin(dest.p, "Villa " + dest.number, "#132c46");
  const x = 30,
    y = H - 48;
  c.save();
  c.translate(x, y);
  c.rotate(Math.PI / 4);
  text("N", 0, -21, "bold 12px Arial", "#233a4c");
  c.fillStyle = "#233a4c";
  c.fill(new Path2D("M0-14L8 10L0 5L-8 10Z"));
  c.restore();
}
function fit(points, max = 12) {
  const top = mapTop() + 65,
    left = Math.min(72, W * 0.14);
  const width = Math.max(85, W - left - 84),
    height = Math.max(50, H - top - 72);
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys),
    dx = Math.max(...xs) - x,
    dy = Math.max(...ys) - y;
  z = Math.min(max, width / (dx || 1), height / (dy || 1));
  tx = left + width / 2 - (x + dx / 2) * z;
  ty = top + height / 2 - (y + dy / 2) * z;
  draw();
}
function mapTop() {
  return $("main").getBoundingClientRect().bottom;
}
function home() {
  const top = mapTop();
  z = Math.min(W / (W < 650 ? 600 : 1060), (H - top) / 820);
  tx = W / 2 - (W < 650 ? 824 : 780) * z;
  ty = top + (H - top) / 2 - 509 * z;
  draw();
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  ratio = Math.min(devicePixelRatio, 2);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  if (trip) fit([start.p, ...trip.path, dest.p]);
  else if (picking) overview();
  else if (dest) fit([dest.p], 6);
  else home();
}
function zoom(f, p = [W / 2, (H + mapTop()) / 2]) {
  const q = world(p);
  z = Math.min(18, Math.max(Math.min(0.35, (H - mapTop()) / 850), z * f));
  tx = p[0] - q[0] * z;
  ty = p[1] - q[1] * z;
  draw();
}
function overview() {
  const top = mapTop() + 30;
  z = Math.min((W - 40) / 950, (H - top - 60) / 820);
  tx = W / 2 - 775 * z;
  ty = top + (H - top - 60) / 2 - 545 * z;
  draw();
}
$("#home").onclick = overview;
$("#plus").onclick = () => zoom(1.45);
$("#minus").onclick = () => zoom(1 / 1.45);
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.002), [e.clientX, e.clientY]);
};
const pointers = new Map();
let moved, origin;
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  origin = [e.clientX, e.clientY];
  pointers.set(e.pointerId, origin);
  moved = pointers.size > 1;
};
canvas.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId),
    p = [e.clientX, e.clientY];
  if (distance(origin, p) > 4) moved = true;
  if (pointers.size === 2) {
    const q = [...pointers.values()].find((a) => a !== prev);
    zoom(distance(q, p) / Math.max(1, distance(q, prev)), q);
  } else {
    tx += p[0] - prev[0];
    ty += p[1] - prev[1];
    draw();
  }
  pointers.set(e.pointerId, p);
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  moved = true;
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (moved) return;
  number.blur();
  matches.hidden = true;
  const p = world(origin);
  const nearest = buildings.reduce((a, b) =>
    distance(a.p, p) < distance(b.p, p) ? a : b,
  );
  const hit = distance(nearest.p, p) < Math.max(6, 13 / z);
  if (picking) {
    if (p[0] < 255 || p[0] > 1270 || p[1] < 90 || p[1] > 990) {
      status.textContent = "Choose a point inside the estate.";
      return;
    }
    setStart(hit ? nearest : { p });
    return;
  }
  if (!hit) return;
  if (z < 2) {
    fit([p], 6);
    return;
  }
  if (nearest.n === 1) select(villas.get(String(nearest.id)));
  else {
    reset();
    number.value = "";
    history.replaceState(null, "", location.pathname);
    suggest([...villas.values()].filter((v) => v.id === nearest.id));
  }
};
function reset() {
  stopGPS();
  result.hidden = choices.hidden = other.hidden = matches.hidden = true;
  dest = start = trip = me = null;
  picking = false;
  status.textContent = "";
  other.value = "";
  draw();
}
function select(v) {
  reset();
  number.blur();
  number.value = v.number;
  dest = v;
  result.hidden = false;
  $("#name").textContent = "Villa " + v.number;
  $("#lot").textContent =
    "Lot " +
    v.lot +
    " · Unit " +
    (v.number % 100) +
    (v.n > 1 ? " · " + v.id + "–" + (v.id + v.n - 1) : "");
  $("#go").hidden = false;
  fit([v.p], 7);
  history.replaceState(null, "", "?villa=" + v.number);
}
function suggest(list) {
  matches.replaceChildren();
  matches.hidden = false;
  matches.scrollTop = 0;
  for (const v of list) {
    const btn = document.createElement("button");
    btn.innerHTML = "Villa " + v.number + "<small>Lot " + v.lot + "</small>";
    btn.onclick = () => select(v);
    matches.append(btn);
  }
}
function search() {
  reset();
  history.replaceState(null, "", location.pathname);
  const val = number.value.trim().replace(/^0+/, "");
  if (!val) return;
  const list = [...villas.values()].filter((v) =>
    String(v.number).startsWith(val),
  );
  if (!list.length)
    status.textContent =
      "No matching villa. Check the number on the estate map.";
  else suggest(list);
}
number.oninput = () => {
  search();
  if (!number.value) home();
};
number.onfocus = () => number.select();
number.onkeydown = (e) => {
  if (e.key === "ArrowDown" && !matches.hidden) {
    e.preventDefault();
    matches.firstElementChild?.focus();
  }
};
matches.onkeydown = (e) => {
  if (e.key === "Escape") {
    matches.hidden = true;
    number.focus();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const b =
      e.key === "ArrowDown"
        ? e.target.nextElementSibling
        : e.target.previousElementSibling || number;
    b?.focus();
  }
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  const v = villas.get(String(+number.value));
  if (v) select(v);
  else {
    search();
    if (!number.value) number.focus();
    else number.blur();
  }
};
$("#clear").onclick = () => {
  number.value = "";
  search();
  home();
  number.focus();
};
function setStart(point, refit = true) {
  picking = false;
  start = point;
  trip = route(start, dest, grid);
  const length = Math.round(trip.length / 10) * 10;
  status.innerHTML =
    "<b>" +
    (length
      ? "About " +
        (length >= 1000 ? (length / 1000).toFixed(1) + " km" : length + " m")
      : "At destination") +
    "</b> Dotted sections are approximate.";
  if (refit) fit([start.p, ...trip.path, dest.p]);
  else draw();
}
function stopGPS() {
  epoch++;
  if (watch != null) navigator.geolocation.clearWatch(watch);
  watch = null;
}
function gps() {
  stopGPS();
  me = null;
  const current = epoch;
  const fail = (msg) => {
    if (current !== epoch) return;
    stopGPS();
    me = null;
    trip = start = null;
    status.textContent = msg + (dest ? " Select another start." : "");
    draw();
  };
  if (!navigator.geolocation) return fail("GPS unavailable.");
  status.textContent = "Finding your location…";
  watch = navigator.geolocation.watchPosition(
    ({ coords }) => {
      if (current !== epoch) return;
      const p = locate(coords, grid);
      if (!p) return fail("Location outside San Lameer.");
      if (coords.accuracy > 100) return fail("GPS accuracy is too low.");
      const first = !me;
      me = p;
      if (dest) setStart({ p, gps: true }, first);
      else {
        status.textContent =
          "GPS accuracy ±" + Math.round(coords.accuracy) + " m";
        if (first) fit([p], 4);
        else draw();
      }
    },
    () => fail("Location unavailable. Check location permissions."),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
  );
}
function choose() {
  stopGPS();
  me = start = trip = null;
  draw();
  picking = from.value === "tap";
  other.hidden = from.value !== "villa";
  if (picking) {
    status.textContent = "Tap your starting point on the map.";
    overview();
  } else if (from.value === "gps") gps();
  else if (!other.hidden) {
    status.textContent = "";
    other.value = "";
    other.focus();
  } else setStart({ p: places[+from.value].slice(1, 3) });
}
other.oninput = () => {
  const v = villas.get(String(+other.value));
  if (v) {
    other.blur();
    setStart(v);
  } else {
    trip = start = null;
    status.textContent = "Check the starting villa number.";
    draw();
  }
};
from.onchange = choose;
$("#go").onclick = () => {
  choices.hidden = false;
  $("#go").hidden = true;
  from.value = "gps";
  choose();
};
$("#gps").onclick = () => (dest ? $("#go").click() : gps());
status.textContent = "";
window.onresize = resize;
resize();
const initial = villas.get(new URLSearchParams(location.search).get("villa"));
if (initial) select(initial);
