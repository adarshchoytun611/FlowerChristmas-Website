import { characters, pauseGarden } from "./scene.js";
const $ = (s) => document.querySelector(s),
  room = $("#room"),
  lodge = $("#lodge"),
  pan = $("#pan"),
  dark = $("#dark"),
  clue = $("#clue"),
  under = $("#under"),
  letter = $("#letter"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (t) => new Promise((r) => setTimeout(r, reduced ? 0 : t));
function move(el, frames, duration) {
  return el.animate(frames, {
    duration: reduced ? 1 : duration,
    easing: "cubic-bezier(.33,0,.16,1)",
  }).finished;
}
// Independent gain buses keep the score in front of quiet discovery sounds.
let audio, fx;
const music = $("#music"),
  effects = $("#effects"),
  on = (b) => b.getAttribute("aria-pressed") === "true";
const player = new Audio("assets/just-the-two-of-us.mp3");
player.preload = "metadata";
player.loop = true;
player.volume = 0.44;
const filePicker = $("#localSong");
music.title = "Just the Two of Us · Double-click to try a local track";
music.ondblclick = () => filePicker.click();
filePicker.onchange = () => {
  const f = filePicker.files[0];
  if (!f) return;
  if (player.src.startsWith("blob:")) URL.revokeObjectURL(player.src);
  player.src = URL.createObjectURL(f);
  music.setAttribute("aria-pressed", "true");
  startAudio();
  mix();
};
player.onplaying = () => {
  music.title =
    "Music · " + (filePicker.files[0]?.name || "Just the Two of Us");
};
player.onerror = () => {
  music.title = "Cannot play this recording. Double-click to choose another.";
};
function mix() {
  if (player.src && (audio || !window.AudioContext)) {
    if (on(music) && !document.hidden) player.play().catch(() => {});
    else player.pause();
  }
  if (!audio) return;
  fx.gain.setTargetAtTime(
    on(effects) ? (on(music) ? 0.16 : 0.48) : 0,
    audio.currentTime,
    0.06,
  );
}
function bell(hz, delay, bus, vol, duration) {
  if (!audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay;
  o.frequency.value = hz;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.035);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + duration + 0.05);
}
export function tone(hz, d = 0) {
  bell(hz, d, fx, 0.28, 0.75);
}
export function startAudio() {
  if (!window.AudioContext) {
    mix();
    return;
  }
  if (audio) {
    mix();
    audio.resume().catch(() => {});
    return;
  }
  audio = new AudioContext();

  fx = audio.createGain();

  fx.connect(audio.destination);
  mix();
}
for (const b of [music, effects])
  b.onclick = () => {
    b.setAttribute("aria-pressed", String(!on(b)));
    startAudio();
    mix();
    if (b === effects) tone(783);
  };
document.addEventListener("visibilitychange", () => {
  mix();
  if (audio)
    (document.hidden ? audio.suspend() : audio.resume()).catch(() => {});
});
function miaw(delay, hz) {
  if (!audio) return;
  const t = audio.currentTime + delay,
    o = audio.createOscillator(),
    g = audio.createGain(),
    filter = audio.createBiquadFilter();
  o.type = "sawtooth";
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1700, t);
  filter.frequency.linearRampToValueAtTime(680, t + 0.52);
  o.frequency.setValueAtTime(hz * 0.73, t);
  o.frequency.linearRampToValueAtTime(hz * 1.13, t + 0.12);
  o.frequency.exponentialRampToValueAtTime(hz * 0.61, t + 0.52);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.32, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
  o.connect(filter).connect(g).connect(fx);
  o.start(t);
  o.stop(t + 0.6);
}
const lock = $(".padlock");
function react() {
  if (document.querySelector("form").inert) return;
  move(
    lock,
    [0, -8, 6, -3, 0].map((deg) => ({ rotate: deg + "deg" })),
    520,
  );
}
lock.onpointerenter = react;
lock.onclick = () => {
  react();
  $("[name=username]").focus();
};
lock.onkeydown = (e) => {
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    lock.click();
  }
};
const notes = [
  [13, 76, -18, "Me loves youuuuu"],
  [29, 32, 12, "Jtmmmmm ma princesse"],
  [44, 74, -8, "hihihihi choupinette"],
  [63, 59, 21, "Joyeux noel bebeeeeeee"],
  [90, 49, -15, "i hope you like what i prepared for you my loveee"],
];
let seconds = 0,
  found = 0,
  lit = false,
  visiting = false,
  busy = false,
  caption,
  elapsed;
function say(s) {
  clearTimeout(caption);
  clue.textContent = s;
}
function hint() {
  say(
    visiting
      ? "Back to the flowers ♡"
      : lit
        ? "Open your gift."
        : seconds >= 30
          ? "Follow the glimmers, chérie."
          : found
            ? "Find the other one, chérie."
            : "Look for us to switch on the light.",
  );
}
function whisper(s) {
  say(s);
  caption = setTimeout(hint, 2700);
}
for (const [x, y, angle, message] of notes) {
  const b = document.createElement("button");
  b.className = "envelope";
  b.setAttribute(
    "aria-label",
    "Read note " + (lodge.querySelectorAll(".envelope").length + 1),
  );
  b.style.cssText = "left:" + x + "%;top:" + y + "%;rotate:" + angle + "deg";
  lodge.append(b);
  b.onclick = () => {
    if (busy) return;
    b.classList.add("read");
    $("#count span").textContent =
      lodge.querySelectorAll(".read").length + " / 5";
    $("#letter p").textContent = message;
    letter.showModal();
    tone(659);
    const a = b.getBoundingClientRect(),
      c = letter.getBoundingClientRect();
    const origin =
      "translate(" +
      (a.x + a.width / 2 - c.x - c.width / 2) +
      "px," +
      (a.y + a.height / 2 - c.y - c.height / 2) +
      "px) rotate(" +
      angle +
      "deg) scale(.12)";
    move(
      letter,
      [
        { transform: origin, opacity: 0.3 },
        { transform: "none", opacity: 1 },
      ],
      650,
    );
    let closing = false;
    async function close(e) {
      e.preventDefault();
      if (closing) return;
      closing = true;
      await move(
        letter,
        [{ transform: "none" }, { transform: origin, opacity: 0 }],
        410,
      );
      letter.close();
    }
    letter.oncancel = close;
    letter.onclick = (e) => {
      if (e.target === letter || e.target.closest("button")) close(e);
    };
  };
}
$("#kiss").onclick = () => {
  tone(880);
  whisper("You owe me a kiss, my babyyy ♡");
};
const bands = [...lodge.querySelectorAll(".band")];
async function collect(b) {
  if (b.disabled || busy) return;
  b.disabled = true;
  found++;
  tone(784);
  tone(1175, 0.14);
  b.textContent = "✓";
  if (found === 1) {
    whisper(
      b === bands[0]
        ? "You found me! Now find yours ♡"
        : "You found yours! Now find me ♡",
    );
    return;
  }
  busy = true;
  clearInterval(elapsed);
  say("There we are, chérie ♡");
  await wait(820);
  lit = true;
  room.classList.add("lit");
  for (const [i, n] of [392, 494, 587, 784, 988].entries()) tone(n, i * 0.27);
  await wait(2900);
  under.disabled = false;
  busy = false;
  hint();
  under.scrollIntoView({
    behavior: reduced ? "instant" : "smooth",
    inline: "center",
    block: "nearest",
  });
}
bands.forEach((b) => (b.onclick = () => collect(b)));
function aim(x, y) {
  dark.style.setProperty("--x", x + "px");
  dark.style.setProperty("--y", y + "px");
}
pan.onpointerdown = pan.onpointermove = (e) => aim(e.clientX, e.clientY);
pan.addEventListener(
  "touchmove",
  (e) => aim(e.touches[0].clientX, e.touches[0].clientY),
  { passive: true },
);
lodge.onfocusin = (e) => {
  const a = e.target.getBoundingClientRect();
  aim(a.x + a.width / 2, a.y + a.height / 2);
};
for (const [id, d] of [
  ["west", -1],
  ["east", 1],
])
  $("#" + id).onclick = () =>
    pan.scrollBy({
      left: d * innerWidth * 0.68,
      behavior: reduced ? "instant" : "smooth",
    });
for (let i = 0; i < 65; i++) {
  const f = document.createElement("i");
  f.style.cssText =
    "left:" +
    Math.random() * 100 +
    "%;animation-duration:" +
    (4 + Math.random() * 6) +
    "s;animation-delay:-" +
    Math.random() * 12 +
    "s;opacity:" +
    Math.random();
  $("#snow").append(f);
}
for (const [x, y] of [
  [79, 23],
  [85, 37],
  [91, 55],
  [78, 59],
  [86, 16],
  [75, 44],
  [81, 50],
  [19, 38],
  [9, 36],
  [26, 5],
  [36, 7],
  [60, 5],
  [70, 6],
  [82, 8],
]) {
  const f = document.createElement("i");
  f.style.cssText =
    "left:" +
    x +
    "%;top:" +
    y +
    "%;animation-delay:-" +
    Math.random() * 3 +
    "s";
  $("#twinkle").append(f);
}
export function enter() {
  document.body.dataset.stage = "room";
  room.hidden = false;
  $("#logout").hidden = false;
  pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
  hint();
  if (lit) return;
  elapsed = setInterval(() => {
    if (letter.open || $("#confirmLogout").open || document.hidden || busy)
      return;
    seconds++;
    if (seconds === 30 || seconds === 45) {
      const target = bands.find((b) => !b.disabled);
      target?.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
        inline: "center",
        block: "nearest",
      });
      setTimeout(() => {
        if (!target || target.disabled || lit || letter.open) return;
        const a = target.getBoundingClientRect();
        aim(a.x + a.width / 2, a.y + a.height / 2);
      }, 650);
      room.classList.add("guide");
      hint();
    }
    if (seconds >= 55) bands.forEach(collect);
  }, 1000);
}
const home = $("#home"),
  garden = $("#garden"),
  kitten = $("#kitten");
home.onclick = () => {
  visiting = true;
  pauseGarden(true);
  garden.hidden = true;
  enter();
  clue.hidden = true;
  $("#returnFlowers").hidden = false;
  $("#returnFlowers").focus({ preventScroll: true });
  home.classList.add("return");
  room.append(home);
  home.setAttribute("aria-label", "Back to the flowers");
  home.title = "Back to the flowers";
  home.onclick = returnToGarden;
};
const visit = home.onclick;
function returnToGarden() {
  visiting = false;
  $("#returnFlowers").hidden = true;
  clue.hidden = false;
  room.hidden = true;
  garden.hidden = false;
  document.body.dataset.stage = "done";
  $(".controls").insertBefore(home, $("#type"));
  home.classList.remove("return");
  home.setAttribute("aria-label", "Back to the chalet");
  home.title = "Back to the chalet";
  home.onclick = visit;
  pauseGarden(false);
  home.focus({ preventScroll: true });
}
$("#returnFlowers").onclick = returnToGarden;
under.onclick = async () => {
  if (visiting) {
    returnToGarden();
    return;
  }
  if (busy || !lit) return;
  busy = true;
  const a = under.getBoundingClientRect(),
    present = $("#present"),
    box = $("#box");
  present.hidden = false;
  room.classList.add("zoom");
  document.body.dataset.stage = "approach";
  const dest = box.getBoundingClientRect();
  const dx = a.left + a.width / 2 - dest.left - dest.width / 2,
    dy = a.top + a.height / 2 - dest.top - dest.height / 2;
  tone(440);
  const opts = {
    duration: reduced ? 1 : 2150,
    easing: "cubic-bezier(.48,.04,.16,1)",
    fill: "both",
  };
  // Keep a full-viewport plate stationary behind the close-up. The gift
  // travels from its actual position, including any horizontal touch pan.
  const flight = box.animate(
    [
      {
        translate: dx + "px " + dy + "px",
        scale: String(a.width / dest.width),
      },
      { translate: "0px 0px", scale: "1" },
    ],
    opts,
  );
  const dolly = pan.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.48)" }],
    opts,
  );
  pan.style.transformOrigin =
    a.x + a.width / 2 + "px " + (a.y + a.height / 2) + "px";
  const layer = $("#afterglow");
  const focus = layer.animate(
    [
      { opacity: 0, transform: "scale(1)" },
      { opacity: 1, offset: 0.8, transform: "scale(1.06)" },
      { opacity: 1, transform: "scale(1.08)" },
    ],
    opts,
  );
  await flight.finished;
  room.hidden = true;
  document.body.dataset.stage = "gift";
  flight.cancel();
  focus.cancel();
  dolly.cancel();
  room.classList.remove("zoom");
  busy = false;
  $("#box").focus({ preventScroll: true });
};
const cat = new Image();
cat.src = "assets/kitten.webp";
let catFrames;
function renderCat() {
  if (catFrames) return catFrames;
  const w = cat.width / 2,
    h = cat.height / 2;
  return (catFrames = [0, 1, 2, 3].map((i) =>
    characters(cat, (i % 2) * w, Math.floor(i / 2) * h, w, h, 78, 78),
  ));
}
cat
  .decode()
  .then(() => {
    if (window.requestIdleCallback) window.requestIdleCallback(renderCat);
  })
  .catch(() => {});
$("#surprise").onclick = async (e) => {
  const button = e.currentTarget;
  if (button.disabled) return;
  button.disabled = true;
  startAudio();
  try {
    await cat.decode();
    const frames = renderCat();
    kitten.hidden = false;
    kitten.width = kitten.height = 546;
    const ctx = kitten.getContext("2d");
    const start = performance.now();
    const petal = $("#petal");
    petal.hidden = reduced;
    let spoke = false;
    await new Promise((resolve) => {
      function walk(now) {
        let t = Math.max(0, now - start) / 1000 + (reduced ? 3 : 0);
        if (
          document.body.dataset.stage !== "done" ||
          document.querySelector("dialog[open]") ||
          t > 8
        ) {
          resolve();
          return;
        }
        const size = kitten.offsetWidth,
          end = innerWidth * 0.72 - size * 0.45;
        const smooth = (x) => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        };
        const p = reduced ? 1 : smooth((t - 0.18) / 3.05);
        const jump = reduced
          ? 0
          : Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 2.42) / 0.85)));
        const x = -size + (end + size) * p;
        const bounce = p < 1 ? -Math.abs(Math.sin(t * 13)) * size * 0.032 : 0;
        const offset = bounce - jump * size * 0.25;
        kitten.style.transform = "translate(" + x + "px," + offset + "px)";
        if (!reduced) {
          const fall = Math.min(1, t / 2.86),
            catching = smooth((t - 2.24) / 0.62);
          const flutter =
            Math.sin(t * 3.8) * Math.min(innerWidth * 0.12, 120) * (1 - fall);
          const px =
            (innerWidth * (0.49 + 0.28 * fall) + flutter) * (1 - catching) +
            (x + size * 0.8) * catching;
          const py =
            (innerHeight * (0.33 + 0.33 * fall) + 18 * Math.sin(t * 4)) *
              (1 - catching) +
            (innerHeight * 0.83 - size * 0.44 + offset) * catching;
          petal.style.transform =
            "translate(" +
            px +
            "px," +
            py +
            "px) rotate(" +
            t * 157 +
            "deg) scale(" +
            (1 - smooth((t - 2.87) / 0.38)) +
            ")";
          petal.style.opacity = Math.min(1, t * 4);
        }
        kitten.style.opacity = Math.min(1, t * 2, 8 - t);
        ctx.drawImage(
          frames[
            p < 1
              ? Math.floor(t * 5) % 2
              : (t > 3.55 && t < 4) || (t > 5 && t < 5.36)
                ? 3
                : 2
          ],
          0,
          0,
        );
        if (t > 3.48 && !spoke) {
          const speech = $("#greeting");
          speech.hidden = false;
          speech.style.left =
            Math.min(
              innerWidth - speech.offsetWidth / 2 - 12,
              end + size * 0.55,
            ) + "px";
          speech.style.bottom =
            Math.min(innerHeight * 0.8, innerHeight * 0.17 + size * 0.97) +
            "px";
          miaw(0, 720);
          miaw(0.72, 610);
          spoke = true;
        }
        if (t > 4) {
          ctx.fillStyle = "#ff477b";
          ctx.font = "bold 58px serif";
          ctx.fillText("♥", 445, 105 - 15 * (t - 4));
        }
        requestAnimationFrame(walk);
      }
      requestAnimationFrame(walk);
    });
  } finally {
    $("#petal").hidden = true;
    $("#greeting").hidden = true;
    kitten.hidden = true;
    button.disabled = false;
  }
};

// Track the reflection independently on each curved surface.
for (const el of document.querySelectorAll(
  "form,label,.primary,.padlock,.mini,.controls button,.pill,#sound button,#eye,#lodge button,#returnFlowers",
)) {
  el.addEventListener("pointermove", (e) => {
    if (reduced || el.closest("form")?.inert) return;
    const r = el.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--shineX", x * 100 + "%");
    el.style.setProperty("--shineY", y * 100 + "%");
    el.style.setProperty("--rx", (0.5 - y) * 6 + "deg");
    el.style.setProperty("--ry", (x - 0.5) * 7 + "deg");
  });
}
// The hearth is confined to the firebox. Its intensity stays steady as the
// individual flame tips curl up above the logs.
async function hearth() {
  const canvas = $("#fire"),
    img = new Image();
  img.src = "assets/lodge.webp";
  await img.decode();
  const w = (canvas.width = 120),
    h = (canvas.height = 116),
    c = canvas.getContext("2d");
  c.drawImage(img, 240, 472, w, h, 0, 0, w, h);
  const base = c.getImageData(0, 0, w, h).data,
    out = c.createImageData(w, h);
  const { sin, cos, min, max } = Math;
  let previous = 0,
    frame = 0;
  function paint(now) {
    if (room.hidden) {
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(paint);
    if (now - previous < 32) return;
    previous = now;
    const t = now * 0.001;
    for (let y = 0; y < h; y++) {
      const height = (110 - y) / 110,
        drift = sin(t * 2.8 + y * 0.061) * 7 + sin(y * 0.15 + t * 4.3) * 3;
      for (let x = 0; x < w; x++) {
        const k = 4 * (y * w + x),
          edge = min(1, x / 12, (w - 1 - x) / 12, y / 9, (h - 1 - y) / 8);
        const intensity = max(0, min(1, (base[k] - base[k + 2] - 54) / 110));
        const amount = edge * intensity * height;
        const dx = drift + 4 * sin(t * 4 + y * 0.1 + x * 0.16);
        const dy =
          9 * sin(x * 0.21 + t * 3.5 + y * 0.06) +
          5 * cos(x * 0.34 - t * 2.7 + y * 0.11);
        const u = min(w - 1.01, max(0, x + dx * amount)),
          v = min(h - 1.01, max(0, y + dy * amount));
        const i = (Math.floor(v) * w + Math.floor(u)) * 4,
          fx = u % 1,
          fy = v % 1;
        const heat = 1 + 0.038 * amount * sin(0.16 * x + y * 0.1 + t * 5);
        for (let j = 0; j < 3; j++) {
          const n = i + j,
            m = n + w * 4;
          out.data[k + j] =
            heat *
            ((base[n] * (1 - fx) + base[n + 4] * fx) * (1 - fy) +
              (base[m] * (1 - fx) + base[m + 4] * fx) * fy);
        }
        out.data[k + 3] = 255 * edge;
      }
    }
    c.putImageData(out, 0, 0);
  }
  const watch = () => {
    if (!room.hidden && !frame) frame = requestAnimationFrame(paint);
  };
  new MutationObserver(watch).observe(room, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  watch();
}
if (!reduced) hearth().catch(() => ($("#fire").hidden = true));

const logout = $("#confirmLogout");
$("#logout").onclick = () => {
  logout.querySelector("small").textContent = "";
  logout.showModal();
};
$("#stay").onclick = () => logout.close();
logout.onclick = (e) => {
  if (e.target === logout && !$("#leave").disabled) logout.close();
};
logout.oncancel = (e) => {
  if ($("#leave").disabled) e.preventDefault();
};
$("#leave").onclick = async () => {
  const leave = $("#leave"),
    stay = $("#stay");
  leave.disabled = stay.disabled = true;
  try {
    const res = await fetch("/api/gift", {
      method: "DELETE",
      cache: "no-store",
    });
    if (res.status !== 204) throw Error();
    player.pause();
    $("#photo").removeAttribute("src");
    $("#credentials").reset();
    location.replace(location.pathname);
  } catch {
    leave.disabled = stay.disabled = false;
    logout.querySelector("small").textContent =
      "Couldn’t log out. Please try again.";
  }
};

// A fresh idle interval starts after each scene change, dialog or kitten visit.
let idleTimer;
function wake() {
  clearTimeout(idleTimer);
  document.body.classList.remove("cinema");
  if (
    document.body.dataset.stage !== "done" ||
    !kitten.hidden ||
    document.querySelector("dialog[open]")
  )
    return;
  idleTimer = setTimeout(() => {
    if (
      !document.hidden &&
      !document.querySelector(":active:is(button,canvas)")
    )
      document.body.classList.add("cinema");
  }, 4500);
}
for (const event of [
  "pointermove",
  "pointerdown",
  "pointerup",
  "keydown",
  "focusin",
  "wheel",
  "visibilitychange",
])
  document.addEventListener(event, wake, { passive: true, capture: true });
const stateWatcher = new MutationObserver(wake);
stateWatcher.observe(document.body, {
  attributes: true,
  attributeFilter: ["data-stage"],
});
stateWatcher.observe(kitten, { attributes: true, attributeFilter: ["hidden"] });
document
  .querySelectorAll("dialog")
  .forEach((d) =>
    stateWatcher.observe(d, { attributes: true, attributeFilter: ["open"] }),
  );
