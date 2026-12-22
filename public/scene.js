import { garden } from "./bloom.js";
const canvas = document.querySelector("#scene"),
  c = canvas.getContext("2d");
const photo = document.querySelector("#box img"),
  art = new Image();
art.src = "assets/flowers.png";
const tagButton = document.querySelector("#tag");
const { sin, cos, PI } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x)),
  s = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
let preview;
document.querySelector("#type").onclick = async (e) => {
  const btn = e.currentTarget;
  preview = preview
    ? null
    : characters(art, 0, 0, art.width, art.height, 192, 288);
  btn.setAttribute("aria-pressed", String(!!preview));
  if (reduced) draw(performance.now());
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
function unwrap(t) {
  const e = (a, b) => s((t - a) / b);
  const y = 408;
  const p = e(0.03, 0.47);
  g(1 - e(2.79, 0.51), () => {
    c.drawImage(photo, 0, y - 200, 400, 400);
    g(p, () => {
      c.fillStyle = "#000";
      c.fillRect(0, y - 200, 400, 400);
      const f = Math.min(59, Math.max(0, Math.floor(t * 20)));
      const magnify = 1 + e(0.55, 2.45) * 0.13;
      c.translate(200, y + 10);
      c.scale(magnify, magnify);
      c.drawImage(
        opening,
        (f % 10) * 264,
        Math.floor(f / 10) * 396,
        264,
        396,
        -158,
        -319,
        330,
        479.25,
      );
    });
    if (t > 2.35)
      for (const [x, b, u, v] of stars.slice(0, 60)) {
        const q = e(2.35 + v * 0.33, 0.75);
        if (q > 0)
          spark(
            200 + (x - 0.5) * q * 343,
            405 + (b - 0.6) * q * 420,
            3 * q * u,
            "#ffcfa2",
          );
      }
  });
  g(e(2.49, 0.62) * (1 - e(3.75, 0.65)), () => {
    const w = (1 - e(2.95, 0.95)) * e(2.48, 0.55),
      y = 402 + 220 * e(2.95, 0.95);
    light(200, y, 49 + w * 400, "#fc883a");
    light(200, y, 12 + w * 174, "#fff8c3");
    spark(200, y, 12 + w * 66, "#fff1ab");
    light(200, y, 110 + 220 * w, "#fffada", 0.028);
    for (const [x, b, u] of stars.slice(0, 85))
      spark(
        200 + (x - 0.5) * 483 * w,
        y + (b - 0.5) * 721 * w,
        3 * u,
        "#ffe6a0",
      );
  });
}
let start = 0,
  replaying = false,
  active = false,
  last = 0,
  done = false,
  paused = 0,
  lightPoint,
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
  c.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);
}
window.addEventListener("resize", resize);
window.addEventListener("resize", () => {
  if (active && reduced) draw(performance.now());
});
canvas.onpointermove = (event) => {
  if (done)
    lightPoint = [
      ((event.clientX - left) / scale - 200) / 0.8 + 200,
      ((event.clientY - top) / scale - 400) / 0.8 + 300,
    ];
};
canvas.onpointerleave = canvas.onpointerup = () => (lightPoint = null);
function draw(now) {
  if (!active) return;
  if (done && now - last < 32) {
    requestAnimationFrame(draw);
    return;
  }
  last = now;
  const clock = (now - start) / 1000;
  const t = reduced ? 11 : clock - (replaying ? 2 : 3.63);
  c.clearRect(
    -left / scale - 1,
    -top / scale - 1,
    innerWidth / scale + 2,
    innerHeight / scale + 2,
  );
  if (!replaying && t < 0.9) unwrap(clock);
  const still = t < 0 ? 0 : t;
  if (t >= 0 || replaying)
    g(t < 0 ? 1 - s(clock / 0.79) : s(t / 0.34), () => {
      const f = t < 0 ? 11 : still;
      const zoom = s((f - 0.35) / 5.85) * (1 - s((f - 7.9) / 2.89));
      const k = 0.8 + 0.83 * zoom;
      const tilt = reduced ? 0 : sin((f - 9) * 0.75) * s((f - 9) / 2);
      const dx = 200 + zoom * 19 + tilt * 4,
        dy = 399 + zoom * (-200 + 302 * s((f - 0.4) / 3.8));
      c.translate(dx, dy);
      c.transform(
        k * (1 - 0.029 * tilt * tilt),
        0.012 * tilt,
        -0.018 * tilt,
        k,
        0,
        0,
      );
      c.translate(-200, -300);
      garden(c, preview || art, f, tilt, lightPoint, () => {
        c.translate(237, 456);
        c.rotate(-0.38 + 0.08 * tilt);
        shape("M-21 13 L-9 0 H9 L21 13 V61 H-21Z", "#fff0db", "#eba366");
        shape("M-3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0", "#631025");
        heart(0, 35, 3.15 + sin(f * 3) * 0.27);
        tagButton.style.left = left + scale * (dx + 41) + "px";
        tagButton.style.top = top + scale * (dy + 151) + "px";
      });
    });
  if (replaying && t < 0.4) {
    const p = s(clock / 2);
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
  if (!reduced) requestAnimationFrame(draw);
}
export function pauseGarden(stop) {
  if (stop) active = false;
  else if (!active) {
    active = true;
    resize();
    draw(performance.now());
  }
}
export async function begin(replay = false) {
  if (art.complete && !art.naturalWidth)
    art.src = "assets/flowers.png?retry=" + Date.now();
  await Promise.all([art.decode(), opening.decode()]);
  replaying = replay;
  done = false;
  lightPoint = null;
  resize();
  start = performance.now();
  if (!active || reduced) {
    active = true;
    draw(start);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) paused = performance.now();
  else if (paused) {
    start += performance.now() - paused;
    paused = 0;
  }
});
