import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
let w,
  h,
  data,
  s = 87;
const r = (n) => Math.floor(((s = (s * 16807) % 2147483647) / 2147483647) * n);
function init(width = 180, height = 96) {
  w = width;
  h = height;
  data = Buffer.alloc(w * h * 3);
}
function box(x, y, a, b, c) {
  for (
    let j = Math.max(0, Math.round(y));
    j < Math.min(h, Math.round(y + b));
    j++
  )
    for (
      let i = Math.max(0, Math.round(x));
      i < Math.min(w, Math.round(x + a));
      i++
    )
      data.writeUIntBE(parseInt(c, 16), (j * w + i) * 3, 3);
}
function disk(x, y, d, c) {
  for (let i = -d; i <= d; i++) {
    let m = Math.round(Math.sqrt(d * d - i * i));
    box(x - m, y + i, 2 * m + 1, 1, c);
  }
}
function grad(y, end, a, b) {
  for (let i = y; i < end; i++)
    box(
      0,
      i,
      w,
      1,
      [0, 2, 4]
        .map((k) =>
          Math.round(
            (parseInt(a.slice(k, k + 2), 16) * (end - i)) / (end - y) +
              (parseInt(b.slice(k, k + 2), 16) * (i - y)) / (end - y),
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join(""),
    );
}
const save = (name) =>
  sharp(data, { raw: { width: w, height: h, channels: 3 } })
    .png()
    .toFile(`public/${name}.png`);
function pine(x, y, d, c, l = c) {
  box(x, y - d, 1, d, c);
  for (let i = 3; i < d * 0.9; i++) {
    let m = Math.floor(i * 0.21 * (0.5 + ((i % (d / 6)) * 3) / d) + r(2));
    box(x - m, y - d + i, m * 2 + 1, 1, c);
    box(x - m, y - d + i, r(m), 1, l);
  }
}
function birds(x, y, c) {
  for (let [a, b] of [
    [0, 0],
    [9, -5],
    [16, 2],
  ]) {
    box(x + a, y + b, 2, 1, c);
    box(x + a + 2, y + b + 1, 1, 1, c);
    box(x + a + 3, y + b, 2, 1, c);
  }
}
init(480, 126);
grad(0, 85, "9cd8df", "ffe8ac");
disk(313, 49, 19, "fffbd0");
for (let i = 0; i < 30; i++) {
  let x = r(w),
    y = r(58);
  for (let j = 0; j < 8; j++)
    box(x + r(22), y - r(4), r(24), 1 + r(3), "fff5d5");
}
for (let [k, c] of ["afc7b6", "7aacaa", "508f8d", "32746e"].entries()) {
  for (let x = 0; x < w; x++) {
    let y =
      72 +
      k * 7 -
      Math.abs(x - 309) * 0.22 +
      Math.sin(x / 14 + k) * 6 +
      Math.sin(x / 6) * 2 +
      r(2);
    if (k === 0) y -= Math.max(0, 19 - Math.abs(x - 256) * 0.65);
    box(x, y, 1, h, c);
    if (k > 1) pine(x, y + 2, 3 + r(10), c);
  }
}
grad(85, h, "ffefb6", "69b2ae");
for (let i = 0; i < 420; i++)
  box(r(w), 85 + r(41), r(15), 1, ["fff5ca", "9bc7ae", "63aba4"][r(3)]);
for (let i = 0; i < 70; i++)
  box(304 + r(20) - r(10), 85 + r(40), r(14), 1, "fffacb");
birds(270, 26, "304c48");
birds(337, 38, "304c48");
const dark = "203e3c";
let X = 393;
for (let i = 0; i < 44; i++) {
  let d = 9 + Math.floor(i / 9);
  for (let j of [-1, 1]) box(X + j * d - 1, 49 + i, 3, 1, dark);
  box(X - 10 + (i % 15) * 1.45, 49 + i, 2, 1, dark);
  box(X + 10 - (i % 15) * 1.45, 49 + i, 2, 1, dark);
}
box(378, 33, 30, 17, "a4442f");
box(379, 34, 18, 14, "ef8846");
box(393, 11, 1, 16, dark);
box(393, 12, 9, 4, "d35435");
for (let i = 0; i < 9; i++) {
  box(391 - i * 2, 25 + i, 5 + i * 4, 1, dark);
  if (i < 7) box(391 - i * 2, 25 + i, 3 + i * 2, 1, "b84a2c");
}
for (let i = 0; i < 6; i++)
  box(380 + i * 4.5, 35, 3, 6, i < 4 ? "ffea97" : "503b34");
box(373, 49, 41, 3, dark);
box(373, 44, 41, 1, dark);
for (let i = 373; i <= 413; i += 4) box(i, 44, 1, 6, dark);
for (let x = 0; x < w; x++) {
  let y = 134 - Math.abs(x - 307) * 0.42 + Math.sin(x / 12) * 3 + r(3);
  box(x, y, 1, h, "204e45");
  if (r(6) == 0) pine(x, y + 4, 9 + r(29), "20594c", "367458");
}
for (let x of [178, 201, 220, 231, 245, 351, 372, 412, 425, 436, 455, 467, 479])
  pine(x, 129, Math.abs(x - 302) * 0.52 + r(33) - 16, "123f39", "23604a");
for (let i = 0; i < 320; i++) {
  let x = r(w),
    y = 118 + r(14) - Math.abs(x - 300) * 0.1;
  if (Math.abs(x - 300) > 64)
    disk(x, y, r(5), ["153e36", "2e6544", "619046", "93ac47"][r(4)]);
}
for (let i = 0; i < 300; i++) {
  let x = r(w);
  if (Math.abs(x - 300) > 78)
    box(x, 109 + r(17), 2, 2, ["ffbd48", "fff4bc", "ec7440"][r(3)]);
}
for (let x = 0; x < 270; x++)
  for (let y = 0; y < h; y++) {
    let f = Math.max(0, Math.min(1, (x - 135 + y * 0.27) / 128));
    for (let k = 0; k < 3; k++) {
      let j = (y * w + x) * 3 + k;
      data[j] = data[j] * f + [250, 244, 219][k] * (1 - f);
    }
  }
await save("lookout");
init();
grad(0, h, "41bdb1", "fff5a1");
disk(100, 39, 26, "ffffc0");
for (let k = 0; k < 3; k++)
  for (let i = 0; i < 15; i++) {
    let x = r(w);
    pine(
      x,
      91,
      15 + r(35) + Math.abs(x - 94) * 0.47,
      ["79d39c", "3dada0", "196e71"][k],
    );
  }
for (let x of [3, 23, 155, 173]) {
  box(x, 0, 9, 96, "123747");
  for (let i = 0; i < 95; i++) {
    let a = x + r(51) - 25,
      y = r(37) - 12;
    disk(a, y, r(11), "105052");
    disk(a, y - 7, r(8), "143745");
    if (r(5) == 1) box(a, y, 1, r(38), "19534d");
  }
}
for (let x = 0; x < w; x++) {
  let y = 76 + Math.sin(x / 9) * 2 - Math.abs(x - 90) * 0.1 + r(3);
  box(x, y, 1, 40, "10293a");
  box(x, y, 1, r(12), "237359");
  box(x, y, 1, r(6), "70bb47");
  box(x, y, 1, 2, "c8ea57");
}
for (let i = 0; i < 75; i++) box(r(w), r(76), 1 + r(2), 2, "fff594");
box(83, 59, 14, 15, "162736");
box(82, 46, 16, 14, "243c50");
box(83, 44, 14, 13, "fef4cb");
box(93, 45, 4, 12, "b9cace");
box(87, 50, 11, 5, "18263c");
box(90, 51, 2, 3, "fff6be");
box(95, 51, 2, 3, "fff6be");
box(81, 58, 17, 4, "eb4436");
for (let i = 0; i < 24; i++)
  box(81 - i, 58 + Math.sin(i / 4) * 2 - i / 5, 1, 4, "ec4337");
box(101, 58, 2, 16, "fff");
box(98, 62, 8, 2, "fbb14c");
await save("grove");
init();
grad(0, h, "150f39", "663caf");
for (let i = 0; i < 600; i++) {
  let x = r(w);
  box(
    x,
    82 - x * 0.37 + r(27) - r(28),
    r(7),
    1,
    ["8542a7", "5138a6", "a656b5"][r(3)],
  );
}
for (let i = 0; i < 220; i++) {
  let x = r(w),
    y = r(h);
  box(x, y, 1, 1, "ffffff");
  if (i % 22 === 0) {
    box(x - 2, y, 5, 1, "ffd7df");
    box(x, y - 2, 1, 5, "ffeefa");
  }
}
disk(133, 29, 23, "ffb2bb");
disk(134, 30, 22, "db6caa");
disk(139, 34, 19, "773fa8");
for (let x = 91; x < 176; x++)
  box(x, 42 - (x - 91) * 0.31 + Math.pow(x - 133, 2) * 0.003, 1, 3, "ffc098");
for (let i = 0; i < 64; i++) {
  let a = i < 29 ? i * 0.48 : (64 - i) * 0.4;
  box(37 + i, 57 - i * 0.26 - a, 1, a * 2 + 1, i < 24 ? "ff673d" : "202451");
  box(37 + i, 57 - i * 0.26 - a, 1, a, i < 24 ? "ffec7a" : "ffefe9");
}
for (let i = 0; i < 22; i++) {
  box(60 + i, 32 + i * 0.6, 1, 10, "dedbef");
  box(59 + i, 70 - i * 0.88, 1, 4, "ed7286");
}
box(78, 42, 10, 5, "47dfff");
await save("orbit");
init();
grad(0, 68, "ed596c", "ffd772");
disk(91, 39, 25, "ffef98");
for (let i = 0; i < 23; i++) box(r(w), r(54), r(35), 1, "ffbc72");
for (let k = 0; k < 3; k++)
  for (let i = 0; i < 15; i++) {
    let x = r(w),
      y = 56 - Math.abs(x - 90) * 0.48 + r(20) + k * 6;
    for (let j = 0; j < 38; j++) {
      let d = 5 + (j * j) / 63;
      box(x - d, y + j, d * 2, 1, ["ef7951", "be4850", "702c49"][k]);
      box(x - d, y + j, d * 0.5, 1, ["ff9e57", "ec6740", "a63e48"][k]);
    }
  }
grad(63, h, "ffac46", "dc4838");
for (let i = 0; i < 170; i++) box(r(w), 63 + r(34), r(14), 1, "ffce68");
for (let i = 0; i < 34; i++) {
  let x = 90 + Math.sin(i / 9) * 7;
  box(x - 5 - i * 2, 63 + i, 10 + i * 4, 1, "492640");
  box(x, 63 + i, 2 + i / 10, 1, i % 10 < 6 ? "ffb569" : "492640");
}
for (let x of [16, 148, 162]) {
  let y = r(16) + 41;
  box(x, y, 5, 36, "301e39");
  box(x - 6, y + 5, 3, 11, "301e39");
  box(x - 6, y + 14, 17, 3, "301e39");
  box(x + 9, y + 8, 3, 9, "301e39");
}
box(69, 76, 43, 15, "251939");
box(74, 69, 33, 11, "ff4035");
box(77, 70, 27, 6, "372440");
box(68, 77, 45, 9, "cb2445");
box(68, 77, 45, 2, "ff8860");
for (let x of [70, 100]) box(x, 80, 11, 3, "fff78a");
box(86, 83, 9, 4, "ffa45c");
await save("sunset");
