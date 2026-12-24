import { roads } from "./roads.js";
export const places = [
  ["Main gate", 461, 191, "M-8 7V-6H8V7M-4 7V0a4 4 0 0 1 8 0V7M-9-7H9"],
  ["Country club", 755, 188, "M-4 8V-9L7-5-4 0M-8 8H1"],
  [
    "Resort hotel",
    638,
    625,
    "M-9-6V7M-9 4H9V7M-9 0H9V4M-1-1V-5H6Q9-5 9-1M-5-4h1",
  ],
  [
    "Beach entrance",
    1038,
    770,
    "M-9-2Q-5-13 5-7Q10-4 8 3ZM0 1L-3 9M-4-1Q0-11 3-7L3 0",
  ],
  [
    "Tennis courts",
    595,
    542,
    "M-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M-6-5Q2 0-6 5M6-5Q-2 0 6 5",
  ],
  ["Villa sales", 659, 412, "M-9 0L0-8L9 0M-6-2V7H6V-2M-1 7V2H1V7"],
  [
    "Viewing deck",
    452,
    953,
    "M-9 0Q0-12 9 0Q0 12-9 0M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  ],
];
let seed = 312;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const trees = [];
for (let i = 0; i < 1450; i++) {
  const x = rand() * 2100 - 300,
    y = rand() * 1360 - 300;
  for (let j = 0; j < 14; j++)
    trees.push([x + rand() * 70, y + rand() * 48, 2 + rand() * 8, rand()]);
}
const water = "#90d5dc";
export function paint(c, z, buildings, line, dot) {
  function fill(path, color) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  function stroke(path, color, w) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke(new Path2D(path));
  }
  fill("M-5000 -5000H5000V5000H-5000Z", "#c1deb4");
  const view = c.getTransform(),
    left = -view.e / view.a - 14,
    top = -view.f / view.a - 14,
    right = left + c.canvas.width / view.a + 28,
    bottom = top + c.canvas.height / view.a + 28;
  for (const [x, y, r, f] of trees) {
    if ((x - 780) ** 2 / 460 ** 2 + (y - 534) ** 2 / 290 ** 2 < 1) continue;
    if (x < left || y < top || x > right || y > bottom) continue;
    dot([x, y], r, f > 0.6 ? "#8ac28a61" : "#71b2834a");
  }
  const coast =
    "M-5000 2150L200 1350Q420 1150 534 973L596 888Q621 846 689 840Q747 829 817 847Q893 871 1003 837L1750 535L5000 -500V5000H-5000Z";
  stroke(coast, "#f6e4b9", 106);
  stroke(coast, "#ffefce", 74);
  fill(coast, water);
  stroke(coast, "#d1f1e560", 18);
  stroke(coast, "#e7fffb9c", 3);
  fill(
    "M300 325L430 367L536 381L574 451L629 492L663 438L685 408L704 300L820 287L963 242L1072 193L1066 178L1230 152L1260 246L1233 362L1258 454L1231 488L1250 517L1208 651L1179 697L1059 756L970 745L839 810L661 804L634 737L706 654L642 652L535 600L491 697L360 701L311 502Z",
    "#e0edc9",
  );
  fill(
    "M956 401L1075 370L1112 409L1205 407L1222 443L1090 482L1039 508L1016 598L1073 624L1035 748L955 738L917 682L962 550Z",
    "#c3e3a8",
  );
  const fairways = [
    "M299 199Q349 134 423 191",
    "M379 260Q448 326 510 330T608 394",
    "M507 177Q645 230 658 321",
    "M835 171Q950 147 1132 106",
    "M899 221Q992 163 1117 149",
    "M711 229L820 267",
    "M759 351Q835 341 895 444",
    "M923 345Q971 533 958 648",
    "M1068 245Q1101 354 1183 415",
    "M965 421L1182 445",
    "M1001 704L1045 632",
  ];
  for (const path of fairways) {
    stroke(path, "#dcebc5", 43);
    stroke(path, "#a8d38c", 30);
    stroke(path, "#c0e29c", 17);
    const a = path.match(/M(\d+) (\d+)/);
    dot([+a[1], +a[2]], 9, "#8cc67e");
    dot([+a[1] + 1, +a[2] - 1], 1.8, "#477d51");
  }
  fill(
    "M154 141Q209 115 260 151T274 216Q258 184 226 166Z M547 197Q567 165 595 193T643 217Q682 222 677 289L670 338Q666 374 694 406L726 390L695 369Q676 355 692 297Q718 214 672 204L595 176Z M680 399Q699 419 731 422Q777 424 799 437C939 448 950 568 944 614Q947 665 919 683L774 709L747 691L899 670Q942 621 917 556T798 445L722 419Z M986 481Q1005 449 1037 456T997 495Z M1090 263Q1118 234 1135 283Q1127 309 1090 263Z M1068 746Q1092 704 1130 728Q1125 748 1068 746Z M979 685Q985 627 1005 642T979 685Z",
    water,
  );
  fill(
    "M556 478Q582 450 618 476Q674 517 656 559Q643 598 598 627Q532 685 587 703Q632 724 691 670Q729 656 772 692L775 701Q701 647 655 742Q650 798 589 817Q523 835 579 868C609 896 745 828 798 905Q779 949 670 890Q582 948 506 868Q482 852 444 880Q384 948 346 906Q346 884 386 882Q427 888 469 854Q511 820 539 785Q597 762 563 714Q512 672 600 610Q655 565 638 523Q610 470 556 478Z",
    water,
  );
  stroke(
    "M779 695Q794 660 779 606L760 559L755 531L709 540M755 531L775 521",
    water,
    7,
  );
  const highway =
    "M-1000 60L60 77C180 94 223 32 333 57S555 180 739 149S1141 97 1280 -50L2100 -500";
  stroke(highway, "#c6b998", 17);
  stroke(highway, "#fff1c4", 14);
  stroke(highway, "#e3c781", 1);
  for (const [colour, w] of [
    ["#b6c1aa", 10],
    ["#fffefa", 8],
  ])
    for (const r of roads) line(r.points, colour, w);
  for (const [x, y, a] of [
    [570, 552, -0.06],
    [615, 519, -0.68],
    [590, 558, -0.06],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = "#66ae91";
    c.fillRect(-9, -12, 18, 24);
    c.strokeStyle = "#fafafa";
    c.lineWidth = 0.65;
    c.strokeRect(-7, -10, 14, 20);
    line(
      [
        [-9, 0],
        [9, 0],
      ],
      "white",
      0.65,
    );
    c.restore();
  }
  for (const {
    p: [x, y],
    n,
    id,
  } of buildings) {
    const size =
      (id >= 1900 && id < 3600) || (id >= 10301 && id <= 10433) ? 7.4 : 12;
    const w = Math.min(19, size + Math.sqrt(n - 1) * 3),
      h = size * 0.8;
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(x * 0.032 + y * 0.018) * 0.52);
    c.fillStyle = "#b9a58c";
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h + 1.5, 1.6);
    c.fill();
    c.fillStyle = "#fff1d6";
    c.beginPath();
    c.roundRect(-w / 2 + 0.45, -h / 2 + 0.45, w - 0.9, h - 0.5, 1.3);
    c.fill();
    c.fillStyle = "#e7cfaa";
    c.fillRect(-w / 2 + 1.4, 0, w - 2.8, h * 0.34);
    c.restore();
  }
}
