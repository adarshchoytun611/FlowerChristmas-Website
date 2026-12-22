import { garden, prepare } from "./bloom.js";
const canvas = document.querySelector("#scene"),
  c = canvas.getContext("2d");
const photo = document.querySelector("#box img"),
  art = new Image();
art.src = "assets/flowers.png";
const tagButton = document.querySelector("#tag");
const { sin, cos, PI } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x)),
  s = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const rotation = document.querySelector("#type");
let frozen = matchMedia("(prefers-reduced-motion: reduce)").matches,
  orbit = 0,
  manual = 0,
  drag = null,
  oldTime = 0;
function sync() {
  const name = frozen ? "Resume rotation" : "Pause rotation";
  rotation.title = name;
  rotation.setAttribute("aria-label", name);
  rotation.setAttribute("aria-pressed", String(frozen));
  rotation
    .querySelector("use")
    .setAttribute("href", "assets/winter.svg#" + (frozen ? "Play" : "Pause"));
}
sync();
rotation.onclick = () => {
  frozen = !frozen;
  sync();
  oldTime = 0;
  schedule();
};
export function characters(image, x, y, w, h, cols, rows) {
  const tile = document.createElement("canvas"),
    ctx = tile.getContext("2d");
  tile.width = cols;
  tile.height = rows;
  ctx.drawImage(image, x, y, w, h, 0, 0, cols, rows);
  const data = ctx.getImageData(0, 0, cols, rows).data;
  tile.width = cols * 7;
  tile.height = rows * 7;
  ctx.font = "bold 9px monospace";
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, tile.width, tile.height);
  ctx.globalAlpha = 0.46;
  ctx.drawImage(image, x, y, w, h, 0, 0, tile.width, tile.height);
  ctx.globalAlpha = 1;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = data.subarray(i, i + 3),
      v = Math.max(r, g, b);
    if (v < 18) continue;
    ctx.fillStyle = "rgb(" + [r * 1.6, g * 1.6, b * 1.6].join(",") + ")";
    ctx.fillText(
      ".:;*+x%#@"[Math.floor(v / 29)],
      ((i / 4) % cols) * 7,
      Math.floor(i / 4 / cols) * 7 + 7,
    );
  }
  return tile;
}
let seed = 172,
  r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const stars = Array.from({ length: 240 }, () => [r(), r(), r(), r()]);
function g(a, f) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha *= a;
  f();
  c.restore();
}
function line(x, y, X, Y, ...cols) {
  let l = c.createLinearGradient(x, y, X, Y);
  cols.forEach((v, i) => l.addColorStop(i / (cols.length - 1), v));
  return l;
}
function light(x, y, w, color, k = 1) {
  let l = c.createRadialGradient(x, y, 0, x, y, w);
  l.addColorStop(0, color);
  l.addColorStop(0.32, color + "88");
  l.addColorStop(1, color + "00");
  c.fillStyle = l;
  c.save();
  c.translate(x, y);
  c.scale(1, k);
  c.translate(-x, -y);
  c.fillRect(x - w, y - w, w * 2, w * 2);
  c.restore();
}
function shape(d, fill, stroke, w = 1) {
  let p = typeof d === "string" ? new Path2D(d) : d;
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = w;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
function heart(x, y, a) {
  light(x, y, a * 7, "#d90852");
  c.fillStyle = "#fff2f6";
  ["0110110", "1001001", "1000001", "0100010", "0010100", "0001000"].forEach(
    (l, i) =>
      [...l].forEach((z, j) => {
        if (+z)
          c.fillRect(x + (j - 3.5) * a, y + (i - 3) * a, a + 0.1, a + 0.1);
      }),
  );
}
function spark(x, y, a, col) {
  g(0.78, () => {
    light(x, y, a * 2, col);
    c.translate(x, y);
    c.scale(a, a);
    shape(
      "M0 -1 Q.06 -.05 .88 0 Q.06 .06 0 1 Q-.06 .06 -.88 0 Q-.06 -.05 0 -1",
      "#fffadd",
    );
  });
}
// The ribbon pulls sideways, frees the lid and falls before the light rises.
// Time-sampled frames from the supplied glass present. Align the base and
// bow with the still image, then let the ribbons and light leave the box.
const opening = new Image();
opening.src = "assets/opening.webp";
// Separate the two ribbon tracks at the corner of the glass box. Project
// the visible faces around that corner as the knot releases.
const fabric = document.createElement("canvas");
fabric.width = 264;
fabric.height = 396;
const strip = fabric.getContext("2d");
const fade = strip.createLinearGradient(0, 0, 264, 0);
for (const [at, a] of [
  [0, 0],
  [0.095, 1],
  [0.905, 1],
  [1, 0],
])
  fade.addColorStop(at, "rgba(0,0,0," + a + ")");
function wrappedFrame(frame, side, yaw) {
  const index = Math.min(59, Math.max(0, Math.floor(frame)));
  const split = 130,
    width = side < 0 ? split : 264 - split;
  const stretch = cos(yaw) + side * sin(yaw);
  c.save();
  c.translate(200 - 99 * sin(yaw), 416 + 9 * (cos(yaw) - 1));
  c.transform(stretch, 0.43 * sin(yaw), 0, 1, 0, 0);
  strip.globalCompositeOperation = "copy";
  strip.drawImage(
    opening,
    (index % 10) * 264,
    Math.floor(index / 10) * 396,
    264,
    396,
    0,
    0,
    264,
    396,
  );
  strip.globalCompositeOperation = "destination-in";
  strip.fillStyle = fade;
  strip.fillRect(0, 0, 264, 396);
  c.drawImage(
    fabric,
    side < 0 ? 0 : split,
    0,
    width,
    396,
    side < 0 ? -width * 1.25 : -0.25,
    -319,
    width * 1.25 + 0.5,
    479.25,
  );
  c.restore();
}
function unwrap(t) {
  const e = (start, d) => s((t - start) / d);
  const release = e(0.03, 0.58);
  const yaw = 0.34 * sin(PI * e(0.12, 2.85)) - 0.17 * sin(PI * e(1.25, 2.5));
  const clock = Math.min(59, t * 16.3);
  const lag = 2.7 * e(1.52, 0.45) * (1 - e(2.37, 0.38));
  g(1 - e(3.22, 0.68), () => {
    g(1 - release, () => c.drawImage(photo, 0, 208, 400, 400));
    g(release, () => {
      const k = 1 + 0.075 * e(0.2, 2.2);
      c.translate(200, 408);
      c.scale(k, k);
      c.translate(-200, -408);
      wrappedFrame(clock, -1, yaw);
      wrappedFrame(clock - lag, 1, yaw);
    });
    for (const [x, y, u, v] of stars.slice(0, 48)) {
      const q = e(2.52 + v * 0.39, 0.88);
      if (q > 0)
        spark(
          200 + (x - 0.5) * q * 330,
          406 + (y - 0.65) * q * 330,
          2.7 * q * u,
          "#ffce99",
        );
    }
  });
  // Hold a single light in the air before planting it at the stem base.
  const lift = e(2.66, 1.02),
    drop = e(3.94, 1.24),
    pulse = 1 + 0.08 * sin(t * 9);
  const y = 408 - 122 * lift + 334 * drop,
    x = 200 + sin(t * 5) * 7 * lift * (1 - drop);
  g(e(2.43, 0.57) * (1 - e(4.98, 0.7)), () => {
    const size = (1 - e(3.15, 0.78)) * e(2.48, 0.72);
    light(x, y, 65 * pulse + size * 251, "#f67949");
    light(x, y, 21 * pulse + size * 128, "#fff8c3");
    spark(x, y, 14 * pulse + size * 33, "#fff1ab");
    for (const [a, b, u] of stars.slice(0, 54)) {
      const angle = PI * 2 * a + t * 1.9,
        radius = (21 + 83 * b) * (1 - drop);
      spark(
        x + cos(angle) * radius,
        y + sin(angle) * radius * 0.45 + 34 * (u - 0.5),
        1.5 * u * (1 - drop),
        "#ffdca4",
      );
    }
  });
}
let start = 0,
  replaying = false,
  active = false,
  last = 0,
  done = false,
  paused = 0,
  scale,
  left,
  top;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function resize() {
  scale = Math.min(innerWidth / 400, innerHeight / 800, 1.2);
  left = (innerWidth - 400 * scale) / 2;
  top = (innerHeight - 800 * scale) / 2;
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  c.imageSmoothingQuality = "high";
  c.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);
}
window.addEventListener("resize", resize);
window.addEventListener("resize", () => {
  if (active) schedule();
});
canvas.onpointerdown = (e) => {
  if (!done) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, start: manual };
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  manual = Math.max(
    -0.86,
    Math.min(
      0.86,
      drag.start + (e.clientX - drag.x) / Math.max(200, scale * 300),
    ),
  );
  schedule();
};
canvas.onlostpointercapture = () => {
  drag = null;
  schedule();
};
let raf = 0;
function schedule() {
  if (active && !raf) raf = requestAnimationFrame(draw);
}
function draw(now) {
  raf = 0;
  if (!active) return;
  if (done && !reduced && now - last < 15) {
    schedule();
    return;
  }
  last = now;
  const clock = (now - start) / 1000;
  const t = reduced ? 11 : (clock - (replaying ? 1.35 : 5.02)) * 1.42;
  c.clearRect(
    -left / scale - 1,
    -top / scale - 1,
    innerWidth / scale + 2,
    innerHeight / scale + 2,
  );
  if (!reduced && !replaying && clock < 5.72) unwrap(clock);
  const still = t < 0 ? 0 : t;
  if (t >= 0 || replaying)
    g(t < 0 ? 1 - s(clock / 0.79) : s(t / 0.34), () => {
      const f = t < 0 ? 11 : still;
      const zoom = s((f - 0.25) / 4.6) * (1 - s((f - 6.3) / 4.3));
      const k =
        (innerWidth < 600 ? 0.83 : 0.894) +
        zoom * (innerWidth < 600 ? 0.43 : 0.68);
      if (!frozen && !drag && oldTime && t > 0)
        orbit += Math.min(0.1, (now - oldTime) / 1000);
      oldTime = now;
      const yaw = Math.max(
        -0.78,
        Math.min(0.78, 0.39 * sin(orbit * 0.65) + manual),
      );
      const pitch = 0.118 * sin(orbit * 0.61);
      c.translate(200, 399 + zoom * (-213 + 395 * s((f - 1.5) / 4.4)));
      c.scale(k, k);
      c.translate(-200, -300);
      garden(c, f, yaw, pitch, () => {
        c.rotate(-0.38 + 0.06 * sin(yaw));
        shape("M-21 13 L-9 0 H9 L21 13 V61 H-21Z", "#fff0db", "#eba366");
        shape("M-3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", "#631025");
        heart(0, 35, 3.15 + sin(f * 3) * 0.27);
        const m = c.getTransform();
        tagButton.style.left =
          ((m.e + 35 * m.c) * innerWidth) / canvas.width + "px";
        tagButton.style.top =
          ((m.f + 35 * m.d) * innerHeight) / canvas.height + "px";
      });
    });
  if (replaying && t < 0.4) {
    const p = s(clock / 1.35);
    for (const [x, y, u, v] of stars)
      g(Math.sin(PI * p) ** 0.55, () => {
        const a = 6 * p + u * 6,
          b = sin(p * PI) * v * 210;
        spark(
          200 + (x - 0.5) * 287 * (1 - p) + b * cos(a),
          155 + y * 462 + p * (463 - y * 462) + b * sin(a),
          2 + u * 3,
          "#ff8eab",
        );
      });
    g(s(clock / 1.8) * (1 - s(t / 0.38)), () => spark(200, 620, 22, "#ffbaaa"));
  }
  if (t >= 10.72 && !done) {
    done = true;
    document.body.dataset.stage = "done";
    document.querySelector("#memory").focus({ preventScroll: true });
  }
  if (!done || (!frozen && !drag)) schedule();
}
export function pauseGarden(stop) {
  if (stop) {
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
  } else if (!active) {
    active = true;
    resize();
    draw(performance.now());
  }
}
export async function begin(replay = false) {
  if (art.complete && !art.naturalWidth)
    art.src = "assets/flowers.png?retry=" + Date.now();
  await Promise.all([art.decode(), opening.decode()]);
  prepare(art);
  orbit = manual = oldTime = 0;
  drag = null;
  replaying = replay;
  done = false;

  resize();
  start = performance.now();
  active = true;
  cancelAnimationFrame(raf);
  draw(start);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) paused = performance.now();
  else if (paused) {
    start += performance.now() - paused;
    paused = 0;
  }
});
