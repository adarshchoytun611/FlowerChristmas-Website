// Botanical drawing in a 400 × 600 coordinate system. Local time in seconds.
const { PI, sin, cos, abs } = Math;
const smooth = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const blooms = [
  [67, 278, 42, 3.0, "rose", -0.32],
  [181, 333, 43, 3.2, "rose", 0.05],
  [89, 182, 47, 3.4, "rose", -0.7],
  [268, 302, 43, 3.6, "rose", 0.8],
  [205, 88, 43, 3.8, "rose", 0.22],
  [297, 224, 39, 4.12, "orchid", 0.32],
  [333, 275, 36, 4.34, "orchid", 0.3],
  [346, 331, 31, 4.56, "orchid", 0.15],
  [314, 362, 30, 4.83, "orchid", -0.1],
  [286, 396, 25, 5.06, "orchid", 0.23],
  [109, 102, 99, 5.24, "lily", -0.72],
  [310, 136, 89, 5.87, "lily", 0.91],
  [177, 237, 107, 6.58, "lily", 0.13],
];
// Each outline follows one bloom in the supplied artwork. The reveal is
// calculated once in polar coordinates, so petal tips open at different times.
const outlines = [
  "M103 255 Q78 210 43 249 Q12 291 62 317 L113 301 L122 283Z",
  "M140 324 Q177 282 222 308 L226 347 Q206 383 154 359Z",
  "M35 203 Q29 157 72 145 Q119 132 144 186 L123 216 Q56 264 35 203",
  "M220 292 Q256 244 300 281 L305 317 Q263 359 220 320Z",
  "M158 77 Q185 48 221 69 Q265 71 231 129 Q184 157 158 106Z",
  "M249 216 Q296 170 329 208 Q356 245 299 268 L264 249Z",
  "M299 267 Q323 226 362 260 Q394 295 343 313 Q304 316 299 267",
  "M312 328 Q345 293 371 321 Q389 354 354 365 Q319 368 312 328",
  "M275 351 Q304 312 337 351 Q352 383 315 395 Q276 394 275 351",
  "M260 396 Q279 359 306 392 Q318 419 266 417Z",
  "M18 131 Q9 100 61 79 L45 32 L90 36 Q162 -15 189 33 L153 49 Q205 34 207 76 Q163 38 141 112 L135 154 Q76 98 54 161 L40 154 L54 108Z",
  "M232 125 Q233 91 266 99 Q297 42 258 72 Q268 44 311 69 L332 96 L363 71 L372 122 Q414 178 363 195 Q382 142 328 163 Q291 226 243 220 L273 148 L282 117Z",
  "M76 227 Q62 192 109 192 Q125 189 142 181 Q135 160 151 111 Q203 122 204 178 Q231 138 261 164 L244 193 Q288 207 283 261 Q268 224 220 250 Q229 294 207 310 L172 265 Q125 273 114 302 Q89 290 113 224 Q84 206 77 230",
];
// Each point carries its own printable character, colour, depth, and opening time.
// The reference is sampled once. No photographic layer is displayed underneath.
const depth = [4, 55, -9, 32, -53, 4, 13, 25, 28, 32, -6, -13, 77];
const step = 1.73,
  W = 1440,
  H = 1840,
  unit = 3;
const clamp = (v) => Math.max(0, Math.min(1, v));
function sheet(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d", { willReadFrequently: true });
}
function alphabet() {
  const chars = ".:;*+ox%#@MW/|_-",
    g = sheet(10, 12);
  g.font = "bold 10px monospace";
  g.fillStyle = "white";
  return [...chars].map((ch) => {
    g.clearRect(0, 0, 10, 12);
    g.fillText(ch, 1, 9);
    const rgba = g.getImageData(0, 0, 10, 12).data,
      mask = [];
    for (let i = 0; i < 120; i++)
      if (rgba[4 * i + 3] > 69)
        mask.push((i % 10) - 4 + (Math.floor(i / 10) - 6) * W);
    return Int32Array.from(mask);
  });
}
let render;
export function prepare(art) {
  if (render) return;
  const ctx = sheet(800, 1200);
  ctx.scale(2, 2);
  outlines.forEach((d, i) => {
    ctx.fillStyle = "rgb(" + (i + 1) + ",0,0)";
    ctx.fill(new Path2D(d));
  });
  const labels = ctx.getImageData(0, 0, 800, 1200).data;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, 400, 600);
  ctx.drawImage(art, 0, 0, 400, 600);
  const rgba = ctx.getImageData(0, 0, 800, 1200).data;
  const ink = sheet(W, H),
    buffer = ink.createImageData(W, H),
    pixels = new Uint32Array(buffer.data.buffer),
    glyph = alphabet();
  const list = [];
  let seed = 31;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function point(x, y, z, r, g, b, ch, time, id = -1) {
    list.push([
      x - 200,
      y - 300,
      z,
      Math.min(255, r) | 0,
      Math.min(255, g) | 0,
      Math.min(255, b) | 0,
      ch,
      time,
      id,
    ]);
  }
  function value(i) {
    return Math.max(rgba[i], rgba[i + 1], rgba[i + 2]);
  }
  for (let y = 3; y < 597; y += step)
    for (let x = 3; x < 397; x += step) {
      const i = 4 * (Math.floor(2 * x) + 800 * Math.floor(y * 2)),
        r = rgba[i],
        g = rgba[i + 1],
        b = rgba[i + 2],
        v = value(i);
      if (v < 23) continue;
      const id = labels[i] - 1,
        flower = blooms[id],
        j = rand();
      let z = 10 * cos(x * 0.09) + 6 * sin(y * 0.04),
        time = (600 - y) * 0.006 + rand() * 0.2;
      if (flower) {
        const [cx, cy, radius, delay, kind, angle] = flower;
        const d = Math.hypot(x - cx, y - cy) / radius,
          theta = Math.atan2(y - cy, x - cx) - angle;
        const fold =
          kind === "rose"
            ? sin(theta * 5 + 11 * d)
            : cos((kind === "lily" ? 6 : 5) * theta + 0.8 * d);
        z =
          depth[id] +
          radius * (0.34 * (1 - d * d) + 0.09 * fold * d) +
          v * 0.045;
        time =
          delay +
          Math.min(1.25, d * (0.93 + 0.13 * fold)) *
            (kind === "lily" ? 1.95 : 1.1);
      } else if (r > g * 1.6 && y > 376) {
        z = 34 + 9 * sin(x / 19);
        time = 8.25 + Math.abs(y - 410) * 0.009;
      } else if (y < 400) {
        z = -35 + 25 * sin(x * 0.029);
        time += 0.45;
      }
      const edge = Math.min(
        value(i - 12),
        value(i + 12),
        value(i + 9600),
        value(i - 9600),
      );
      const bright = clamp((v - edge - 32) / 95),
        rim = flower ? bright * 0.53 : bright * 0.18;
      const ch = Math.min(11, Math.floor(1 + Math.sqrt(v / 255) * 9 + j * 2));
      const gain = 1.3 + 53 / (v + 27);
      point(
        x,
        y,
        z,
        r * gain + rim * 88,
        g * gain + rim * 142,
        b * gain + rim * 183,
        ch,
        time,
        id,
      );
      // White filaments made from small runs of / | _ and - glyphs.
      if (flower && bright > 0.18 && v > 105 && j < 0.59) {
        const a = rand() * 2 * PI,
          len = 2 + Math.floor(rand() * 6);
        for (let l = 1; l <= len; l++) {
          const q = (1 - l / (len + 1)) * 0.86 + 0.14;
          point(
            x + l * cos(a) * 1.55,
            y + l * sin(a) * 1.55,
            z + 1,
            206 * q,
            206 * q,
            255 * q,
            12 + Math.floor(rand() * 4),
            time + 0.08,
            id,
          );
        }
        if (rand() < 0.22) {
          const length = 8 + Math.floor(rand() * 45),
            dir = rand() < 0.5 ? -1 : 1;
          for (let l = 0; l < length; l++) {
            const q = (1 - l / length) * 0.74;
            point(
              x + l * dir * 1.9,
              y + l * 0.045,
              z - 5,
              157 * q,
              150 * q,
              210 * q,
              15,
              time + 0.16,
              id,
            );
          }
        }
      }
    }
  // A rear layer of cupped roses holds the silhouette together as the lilies turn.
  const extra = [
    [125, 284, 43, 9, 3.6],
    [209, 276, 53, -20, 3.1],
    [244, 171, 48, -33, 4.5],
    [116, 170, 45, -38, 4.9],
    [176, 126, 40, -26, 4.3],
    [89, 345, 32, 5, 4.8],
    [241, 359, 30, -11, 5.1],
    [53, 219, 29, 8, 5.6],
    [282, 248, 35, -9, 4.8],
    [332, 179, 29, -20, 5.8],
  ];
  extra.forEach(([cx, cy, r, z, start], n) => {
    const id = blooms.length;
    blooms.push([cx, cy, r, start, "rose", 0]);
    depth.push(z);
    const blush = n === 5 || n === 6 || n === 9 || n === 7;
    for (let layer = 0; layer < 5; layer++) {
      const petals = 3 + layer,
        radius = r * (0.22 + 0.195 * layer);
      for (let petal = 0; petal < petals; petal++) {
        const dir = (petal * 2 * PI) / petals + layer * 2.4 + n;
        for (let i = -12; i <= 12; i++) {
          const u = i / 12,
            a = dir + (u * 3.9) / petals;
          const lip = 1 - 0.18 * u * u + 0.065 * sin(4 * u + petal);
          for (let j = 0; j <= 8; j++) {
            const v = j / 8,
              d = radius * lip * (0.53 + 0.47 * v);
            const curl = sin(PI * v) * 0.14 + 0.35 * v - 0.13 * u * u;
            const xx = cx + cos(a) * d + sin(n) * v * 3,
              yy = cy + sin(a) * d * (0.82 + 0.12 * sin(n)) + u * cos(n) * 4;
            const zz = z + r * (0.42 - layer * 0.095 + curl) + 0.18 * (yy - cy);
            const b =
              (0.2 + 0.77 * v * v) *
              (0.7 + 0.5 * rand()) *
              (0.86 + 0.16 * sin(a - 2)) *
              (1 - 0.28 * u * u);
            point(
              xx,
              yy,
              zz,
              327 * b,
              blush ? 104 * b : 19 * b,
              blush ? 155 * b : 68 * b,
              5 + Math.floor(v * 6),
              start + 0.17 * layer + 0.34 * v,
              id,
            );
          }
        }
      }
    }
  });
  // Curved leaves fold around the stems, with a thin highlighted central vein.
  for (const [tx, ty, z] of [
    [18, 312, -12],
    [27, 161, -44],
    [69, 392, -18],
    [359, 327, -52],
    [352, 217, -30],
    [295, 65, -69],
    [215, 39, -80],
    [163, 70, -61],
    [302, 374, -64],
    [138, 373, -9],
    [222, 393, -13],
  ]) {
    const dx = tx - 181,
      dy = ty - 413,
      len = Math.hypot(dx, dy);
    for (let j = 0; j < 95; j++) {
      const u = j / 95,
        f = 0.15 + 0.85 * u,
        arc = sin(u * PI);
      for (let k = -10; k <= 10; k++) {
        const w = k / 10,
          shift = arc * (w * 20 + dx * 0.13),
          light =
            (k === 0 ? 0.95 : 0.22 + 0.41 * (1 - abs(w)) + 0.13 * sin(w * 4)) *
            (0.6 + 0.4 * u);
        point(
          181 + dx * f - (shift * dy) / len,
          413 + dy * f + (shift * dx) / len,
          z - 12 * abs(w) + arc * 16,
          128 * light,
          162 * light,
          72 * light,
          7,
          1.4 + u * 2.4,
        );
      }
    }
  }
  // Tiny ivory sprays open between the larger flowers.
  for (const [cx, cy, z] of [
    [64, 326, 27],
    [210, 379, 25],
    [119, 120, 12],
    [260, 97, -15],
    [279, 299, 52],
    [50, 188, 24],
    [346, 211, 18],
  ]) {
    for (let n = 0; n < 15; n++) {
      const a = rand() * PI * 2,
        d = rand() * 29,
        x = cx + d * cos(a),
        y = cy + d * sin(a),
        start = 5.2 + rand() * 2.6;
      for (let j = 0; j < 22; j++)
        point(
          cx + ((x - cx) * j) / 22,
          cy + 23 + ((y - cy - 23) * j) / 22,
          z - 6,
          95,
          94,
          39,
          13,
          start - 0.6 + j * 0.024,
        );
      for (let k = 0; k < 10; k++) {
        const f = k * 2.4,
          q = 0.6 + 0.4 * cos(f);
        point(
          x + cos(f) * 1.7,
          y + sin(f) * 1.9,
          z + rand() * 2,
          255 * q,
          234 * q,
          202 * q,
          9,
          start,
        );
      }
    }
  }
  // Curved internal stems connect the individual blossoms during growth.
  blooms.forEach(([cx, cy, r, start], id) => {
    for (let n = 0; n < 210; n++) {
      const f = n / 210;
      point(
        181 + (cx - 181) * f * f,
        413 + (cy - 413) * f,
        depth[id] * f - 34,
        72,
        104,
        46,
        13,
        1.12 + f * (start - 1.12),
      );
    }
  });
  list.sort((a, b) => a[2] - b[2]);
  const points = new Float32Array(list.length * 9);
  list.forEach((pt, i) => points.set(pt, 9 * i));
  render = (c, t, yaw, pitch) => {
    const sway = blooms.map(
      (b, i) => 1.35 * sin(t * 0.92 + i * 1.71) * smooth((t - b[3]) / 1.6),
    );
    const ca = cos(yaw),
      sa = sin(yaw),
      cb = cos(pitch),
      sb = sin(pitch);
    pixels.fill(0);
    for (let i = 0; i < points.length; i += 9) {
      const age = t - points[i + 7];
      if (age < 0) continue;
      let x = points[i],
        y = points[i + 1],
        z = points[i + 2];
      const id = points[i + 8];
      if (id >= 0) {
        x += sway[id];
        y += sway[id] * 0.53;
      }
      if (id >= 0 && age < 1.55) {
        const f = 1 - smooth(age / 1.55),
          flower = blooms[id];
        x += (flower[0] - 200 - x) * f * 0.74;
        y += (flower[1] - 300 - y) * f * 0.68 - 6 * f;
        z += f * flower[2] * 0.4;
      }
      const side = ca * x + sa * z,
        front = z * ca - x * sa;
      const factor = (unit * 1250) / (1250 - front * cb - y * sb);
      const u = Math.round(W / 2 + side * factor),
        v = Math.round(H / 2 + (y * cb - front * sb) * factor);
      if (u < 6 || v < 7 || u >= W - 6 || v >= H - 7) continue;
      const light = Math.min(1, 0.91 + front * 0.0019) * Math.min(1, age * 3.5);
      const rgb =
        0xff000000 |
        ((points[i + 5] * light) << 16) |
        ((points[i + 4] * light) << 8) |
        (points[i + 3] * light);
      const mask = glyph[points[i + 6]],
        index = v * W + u;
      for (let j = 0; j < mask.length; j++) pixels[index + mask[j]] = rgb;
    }
    ink.putImageData(buffer, 0, 0);
    c.drawImage(
      ink.canvas,
      200 - W / (2 * unit),
      300 - H / (2 * unit),
      W / unit,
      H / unit,
    );
  };
}
export function garden(c, t, yaw, pitch, tag) {
  render(c, t, yaw, pitch);
  if (t < 9.6) return;
  c.save();
  c.globalAlpha *= smooth((t - 9.6) / 0.95);
  const a = 200 - 19 * cos(yaw) + 34 * sin(yaw),
    b = 410 - 34 * sin(pitch);
  c.translate(a, b);
  c.rotate(-0.68);
  c.font = "bold 14px Hand";
  c.textAlign = "center";
  c.lineWidth = 3;
  c.strokeStyle = "#380311";
  c.fillStyle = "#ffe5ac";
  c.strokeText("A loves R", -50, 7);
  c.fillText("A loves R", -50, 7);
  c.rotate(0.68);
  c.strokeStyle = "#efb16f";
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(46, 3, 56, 46);
  c.stroke();
  c.translate(56, 46);
  tag();
  c.restore();
}
