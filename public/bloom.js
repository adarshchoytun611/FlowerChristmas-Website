// Botanical drawing in a 400 × 600 coordinate system. Local time in seconds.
const { PI, sin, cos, abs } = Math;
const smooth = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const blooms = [
  [67, 278, 42, 3.0, 'rose', -0.32],
  [181, 333, 43, 3.2, 'rose', 0.05],
  [89, 182, 47, 3.4, 'rose', -0.7],
  [268, 302, 43, 3.6, 'rose', 0.8],
  [205, 88, 43, 3.8, 'rose', 0.22],
  [297, 224, 39, 4.12, 'orchid', 0.32],
  [333, 275, 36, 4.34, 'orchid', 0.3],
  [346, 331, 31, 4.56, 'orchid', 0.15],
  [314, 362, 30, 4.83, 'orchid', -0.1],
  [286, 396, 25, 5.06, 'orchid', 0.23],
  [109, 102, 99, 5.24, 'lily', -0.72],
  [310, 136, 89, 5.87, 'lily', 0.91],
  [177, 237, 107, 6.58, 'lily', 0.13],
];
// Each outline follows one bloom in the supplied artwork. The reveal is
// calculated once in polar coordinates, so petal tips open at different times.
const outlines = [
  'M103 255 Q78 210 43 249 Q12 291 62 317 L113 301 L122 283Z',
  'M140 324 Q177 282 222 308 L226 347 Q206 383 154 359Z',
  'M35 203 Q29 157 72 145 Q119 132 144 186 L123 216 Q56 264 35 203',
  'M220 292 Q256 244 300 281 L305 317 Q263 359 220 320Z',
  'M158 77 Q185 48 221 69 Q265 71 231 129 Q184 157 158 106Z',
  'M249 216 Q296 170 329 208 Q356 245 299 268 L264 249Z',
  'M299 267 Q323 226 362 260 Q394 295 343 313 Q304 316 299 267',
  'M312 328 Q345 293 371 321 Q389 354 354 365 Q319 368 312 328',
  'M275 351 Q304 312 337 351 Q352 383 315 395 Q276 394 275 351',
  'M260 396 Q279 359 306 392 Q318 419 266 417Z',
  'M18 131 Q9 100 61 79 L45 32 L90 36 Q162 -15 189 33 L153 49 Q205 34 207 76 Q163 38 141 112 L135 154 Q76 98 54 161 L40 154 L54 108Z',
  'M232 125 Q233 91 266 99 Q297 42 258 72 Q268 44 311 69 L332 96 L363 71 L372 122 Q414 178 363 195 Q382 142 328 163 Q291 226 243 220 L273 148 L282 117Z',
  'M76 227 Q62 192 109 192 Q125 189 142 181 Q135 160 151 111 Q203 122 204 178 Q231 138 261 164 L244 193 Q288 207 283 261 Q268 224 220 250 Q229 294 207 310 L172 265 Q125 273 114 302 Q89 290 113 224 Q84 206 77 230',
];
let mask, buffer, alpha, times;
function prepare(art) {
  mask = document.createElement('canvas');
  mask.width = 800;
  mask.height = 1200;
  const m = mask.getContext('2d', { willReadFrequently: true });
  m.scale(2, 2);
  outlines.forEach((d, i) => {
    m.fillStyle = 'rgb(' + (i + 1) + ',0,0)';
    m.fill(new Path2D(d));
  });
  buffer = m.getImageData(0, 0, 800, 1200);
  alpha = buffer.data;
  m.drawImage(art, 0, 0, 400, 600);
  const colors = m.getImageData(0, 0, 800, 1200).data;
  times = new Float32Array(800 * 1200);
  for (let i = 0; i < times.length; i++) {
    const x = (i % 800) * 0.5,
      y = Math.floor(i / 800) * 0.5;
    let flower = blooms[alpha[4 * i] - 1];
    const red = colors[i * 4],
      green = colors[i * 4 + 1],
      blue = colors[i * 4 + 2];
    const pink = red > green * 1.3 && blue > green * 0.79;
    if (!flower && y < 380 && (pink || blue > green * 1.2)) {
      let best = 1.48;
      for (const candidate of blooms) {
        const [cx, cy, r, , kind] = candidate;
        if (kind === 'rose' && green > 62) continue;
        const dist = Math.hypot(x - cx, y - cy) / r;
        if (dist < best) {
          best = dist;
          flower = candidate;
        }
      }
    }
    if (!flower && y < 380 && red > 142 && blue > green * 0.82) times[i] = 8.64;
    else if (flower) {
      const [cx, cy, r, start, kind, angle] = flower;
      const d = Math.hypot(x - cx, y - cy) / r;
      const a = Math.atan2(y - cy, x - cx) - angle;
      const wave =
        kind === 'rose'
          ? sin(5 * a + 10 * d) * 0.08
          : 0.16 * cos((kind === 'lily' ? 6 : 5) * a + d * 0.82) + 0.085 * sin(3 * a);
      times[i] = start + Math.min(1.26, d * (0.88 + wave)) * (kind === 'lily' ? 1.92 : 1.17);
    } else if (y > 379) {
      const ribbon = pink || (y < 435 && red > green * 1.5);
      times[i] = ribbon
        ? 8.77 + Math.min(1.05, Math.hypot(x - 184, y - 411) / 170)
        : 0.2 + (595 - y) / 180;
    } else {
      const foliage = Math.min(1, Math.hypot(x - 184, y - 401) / 385);
      times[i] = 1.95 + foliage * 3.45;
    }
  }
  // Feather neighbouring timings at the edges of each outline.
  for (const stride of [1, 800, 1, 800]) {
    const src = times.slice();
    for (let i = 2 * stride; i < times.length - 2 * stride; i++)
      times[i] =
        (src[i - 2 * stride] +
          2 * src[i - stride] +
          4 * src[i] +
          2 * src[i + stride] +
          src[i + 2 * stride]) *
        0.1;
  }
}
const layer = document.createElement('canvas');
layer.width = 800;
layer.height = 1200;
const paint = layer.getContext('2d');
function expose(art, t) {
  const m = mask.getContext('2d');
  for (let i = 0, j = 3; i < times.length; i++, j += 4) {
    const q = (t - times[i]) * 1.95;
    alpha[j] = q <= 0 ? 0 : q >= 1 ? 255 : 255 * q * q * (3 - 2 * q);
  }
  m.putImageData(buffer, 0, 0);
  paint.globalCompositeOperation = 'copy';
  paint.drawImage(art, 0, 0, 800, 1200);
  paint.globalCompositeOperation = 'destination-in';
  paint.drawImage(mask, 0, 0);
  return layer;
}

export function garden(c, art, time, tilt, highlight, tag) {
  const ease = (start, d) => smooth((time - start) / d);
  const finish = ease(8.42, 1.78);
  const group = (alpha, fn) => {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    fn();
    c.restore();
  };
  function path(str, fill, stroke, width = 0.6) {
    const p = new Path2D(str);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  }
  function grad(x, y, X, Y, ...colors) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }

  if (!mask) prepare(art);
  group(1 - ease(8.6, 1.2), () => {
    blooms.forEach(([x, y, r, when, kind], i) => {
      const p = ease(0.64 + i * 0.054, Math.min(2.22, when - 1));
      if (!p) return;
      let d = 'M184 411';
      for (let j = 1; j <= 32; j++) {
        const f = (p * j) / 32;
        let X = 184 + (x - 184) * f ** 1.4,
          Y = 411 + (y - 411) * f;
        if (kind === 'orchid') {
          const h = f * (0.57 + (i - 5) * 0.1075);
          X =
            184 +
            155 * Math.sin(2.48 * h) * Math.sin(1.63 * h) +
            f ** 4 *
              (x -
                184 -
                155 *
                  Math.sin(2.48 * (0.57 + (i - 5) * 0.1075)) *
                  Math.sin(1.63 * (0.57 + (i - 5) * 0.1075)));
          Y = 411 - 191 * sin(PI * h) + (y - 411 + 191 * sin(PI * (0.57 + (i - 5) * 0.1075))) * f ** 4;
        }
        d += ' L' + X + ' ' + Y;
      }
      path(d, null, grad(184, 411, x, y, '#3b280e', '#516428', '#28401a', '#749139'), 2.5);
      path(d, null, '#e8ff9745', 0.48);
    });
  });
  group(ease(0.85, 0.58) * (1 - ease(9.1, 0.6)), () => {
    for (let i = -4; i <= 4; i++)
      path(
        'M' + (184 + 3 * i) + ' 448 Q184 412 ' + (184 + i * 7) + ' 369',
        null,
        grad(184, 448, 184, 369, '#39310d', '#657329', '#1c300b'),
        3,
      );
  });
  // Soft leaves behind the opening heads cover the spaces between overlapping petals.
  group(ease(2, 1.6) * (1 - ease(7.7, 1.3)), () => {
    for (const [x, y, r, when, kind, angle] of blooms) {
      group(ease(when - 1.06, 0.9) * (1 - ease(when + 0.36, 1.1)), () => {
        c.translate(x, y);
        c.rotate(angle * 0.6);
        const size = r / 90;
        c.scale(size, size);
        for (const side of [-1, 1])
          group(0.82, () => {
            c.scale(side, 1);
            path(
              'M0 38 Q-19 7 17 -50 Q33 8 0 38',
              grad(-5, 12, 23, 18, '#18200a', '#666b2b', '#223609', '#101406'),
              '#68782e',
              0.55,
            );
            path('M0 38 Q2 1 17 -50', null, '#a6a04b', 0.76);
          });
      });
    }
  });
  if (time < 10.42) c.drawImage(expose(art, time), 0, 0, 400, 600);
  else c.drawImage(art, 0, 0, 400, 600);
  group(finish, () => {
    if (highlight) {
      const [x, y] = highlight;
      c.globalCompositeOperation = 'screen';
      const light = c.createRadialGradient(x, y, 0, x, y, 79);
      light.addColorStop(0, '#ffdbc558');
      light.addColorStop(1, '#ff839a00');
      c.fillStyle = light;
      c.fillRect(x - 80, y - 80, 160, 160);
    }
  });
  group(ease(9.75, 0.8), () => {
    path(
      'M184 411 Q142 434 105 466 L102 490 Q154 465 184 411',
      grad(138, 441, 151, 461, '#560019', '#b9153b', '#500011'),
      '#c75365',
      0.55,
    );
    group(1, () => {
      c.translate(140, 456);
      c.rotate(-0.69);
      c.fillStyle = '#ffe599';
      c.font = '15px Hand';
      c.textAlign = 'center';
      c.fillText('A loves R', 0, 0);
    });
    path('M186 411Q222 417 238 459', null, '#f7c46c', 1.8);
    tag(tilt);
  });
}
