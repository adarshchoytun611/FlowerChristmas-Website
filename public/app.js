import { enter, tone, startAudio } from "./winter.js";
import { begin, pauseGarden } from "./scene.js";
const $ = (s) => document.querySelector(s),
  body = document.body;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const animate = (el, keyframes, ms, delay = 0) =>
  el.animate(keyframes, {
    duration: reduced ? 1 : ms,
    delay: reduced ? 0 : delay,
    easing: "cubic-bezier(.32,0,.18,1)",
    fill: "forwards",
  }).finished;
const form = $("form"),
  password = $("#password"),
  error = $("#error"),
  box = $("#box"),
  hint = $("#hint");

const eye = $("#eye"),
  username = form.elements.username;
const touched = new Set();
function validate() {
  const missing = [];
  for (const field of [username, password]) {
    const empty = field.value.trim().length === 0;
    if (empty && touched.has(field)) missing.push(field);
    field.setAttribute("aria-invalid", String(empty && touched.has(field)));
    field.setAttribute("aria-describedby", "error");
    field.closest("label").classList.toggle("complete", !empty);
  }
  error.textContent =
    missing.length === 2
      ? "Enter your username and password."
      : missing.length
        ? "Enter your " + missing[0].name + "."
        : "";
  return missing[0];
}
let timer,
  probe,
  revision = 0;
function cancelCheck() {
  clearTimeout(timer);
  probe?.abort();
  revision++;
}
function feedback(state, message) {
  form.dataset.validation = state;
  error.textContent = message;
}
function typing(e) {
  if (waiting) return;
  cancelCheck();
  form.classList.remove("rejected");
  touched.add(e.target);
  const missing = validate();
  form.dataset.validation = "";
  if (missing || e.isComposing) return;
  if (!username.value.trim() || !password.value.trim()) {
    feedback(
      "typing",
      username.value.trim()
        ? "Now enter your password."
        : "Enter your username.",
    );
    return;
  }
  feedback("typing", "Typing…");
  const current = revision;
  timer = setTimeout(async () => {
    probe = new AbortController();
    feedback("checking", "Checking…");
    try {
      const response = await fetch("/api/gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          checkOnly: true,
        }),
        signal: probe.signal,
      });
      if (current !== revision) return;
      if (response.status === 204)
        feedback("valid", "Ready to unlock, chérie ♡");
      else if (response.status === 401)
        feedback("wrong", "Try again, choupinette.");
      else if (response.status === 429)
        feedback("wrong", "Give it a minute, then try again.");
      else feedback("", "Tap Unlock to try again.");
    } catch {
      if (current === revision) feedback("", "Tap Unlock to try again.");
    }
  }, 640);
}
for (const field of [username, password]) {
  field.addEventListener("input", typing);
  field.addEventListener("compositionend", typing);
  field.addEventListener("blur", () => {
    if (!waiting && !field.value.trim()) typing({ target: field });
  });
}
eye.onpointerdown = (e) => e.preventDefault();
eye.onclick = () => {
  const show = password.type === "password";
  const a = password.selectionStart,
    b = password.selectionEnd;
  password.type = show ? "text" : "password";
  password.setSelectionRange(a, b);
  eye.setAttribute("aria-pressed", String(show));
  eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
  password.animate([{ opacity: 0.52 }, { opacity: 1 }], {
    duration: reduced ? 0 : 180,
  });
};

const dust = $("#dust"),
  ctx = dust.getContext("2d"),
  hearts = [];
const flakes = Array.from({ length: 77 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
]);
function size() {
  const ratio = Math.min(devicePixelRatio, 2);
  dust.width = innerWidth * ratio;
  dust.height = innerHeight * ratio;
  ctx.scale(ratio, ratio);
}
size();
window.addEventListener("resize", size);
function pixel(x, y, w, opacity) {
  ctx.globalAlpha = opacity;
  ctx.fillStyle = "#ffecf5";
  ctx.shadowBlur = 8;
  ctx.shadowColor = "#ff066a";
  ["0110110", "1001001", "1000001", "0100010", "0010100", "0001000"].forEach(
    (row, j) =>
      [...row].forEach((a, i) => {
        if (+a) ctx.fillRect(x + (i - 3) * w, y + j * w, w + 0.15, w + 0.15);
      }),
  );
  ctx.shadowBlur = 0;
}
let previous = -1000;
function atmosphere(ms) {
  requestAnimationFrame(atmosphere);
  if (ms - previous < 32) return;
  previous = ms;
  const t = reduced ? 0 : ms / 1000,
    stage = body.dataset.stage;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (stage !== "login") return;
  ctx.fillStyle = "#fff";
  flakes.forEach(([a, b, d], i) => {
    const x = a * innerWidth + 12 * Math.sin(t * 0.55 + i),
      y = (b * innerHeight + t * (9 + 19 * d)) % innerHeight;
    ctx.globalAlpha =
      (stage === "done" ? 0.22 : 0.52) + 0.18 * Math.cos(i + t * 2);
    ctx.beginPath();
    ctx.arc(x, y, 0.5 + d, 0, Math.PI * 2);
    ctx.fill();
    if (i % 9 === 0) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        let ang = (k * Math.PI) / 3 + t * 0.23;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 5 * Math.cos(ang), y + 5 * Math.sin(ang));
      }
      ctx.stroke();
    }
  });
  if (stage !== "login") return;
  for (let i = 0; i < 4; i++)
    pixel(
      innerWidth * (i % 2 ? 0.83 : 0.13),
      innerHeight * (i < 2 ? 0.14 : 0.85) + 22 * Math.sin(i * 8 + t),
      2 + i * 0.35,
      0.9,
    );
  for (let i = hearts.length - 1; i >= 0; i--) {
    let [x, y, birth] = hearts[i],
      f = (ms - birth) / 1320;
    if (f >= 1) hearts.splice(i, 1);
    else
      pixel(
        x + Math.sin(f * 7) * 11,
        y - 112 * f,
        2 + 1.2 * Math.sin(f * 3),
        1 - f,
      );
  }
}
requestAnimationFrame(atmosphere);
let lastTouch = 0;
function trail(e) {
  if (
    reduced ||
    body.dataset.stage !== "login" ||
    e.target.closest("input,button,label")
  )
    return;
  if (e.type === "pointermove" && (!e.buttons || e.timeStamp - lastTouch < 65))
    return;
  lastTouch = e.timeStamp;
  hearts.push([e.clientX, e.clientY, performance.now()]);
}
window.addEventListener("pointerdown", trail);
window.addEventListener("pointermove", trail);

let waiting = false;
form.onsubmit = async (e) => {
  e.preventDefault();
  if (waiting) return;
  cancelCheck();
  form.dataset.validation = "";
  touched.add(username);
  touched.add(password);
  const invalid = validate();
  if (invalid) {
    invalid.focus();
    return;
  }
  waiting = true;
  form.setAttribute("aria-busy", "true");
  username.readOnly = password.readOnly = true;
  startAudio();
  error.textContent = "";
  let response;
  try {
    response = await fetch("/api/gift", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
  } catch {}
  form.removeAttribute("aria-busy");
  if (!response?.ok) {
    if (response?.status === 401) form.classList.add("rejected");
    error.textContent =
      response?.status === 401
        ? "Try again, choupinette."
        : response?.status === 429
          ? "Give it a minute, then try again."
          : "Please check your connection or server.";
    await animate(
      $(".padlock"),
      [0, -7, 7, -5, 5, 0].map((x) => ({ translate: x + "px" })),
      400,
    );
    username.readOnly = password.readOnly = false;
    waiting = false;
    return;
  }
  tone(660);
  tone(990, 0.18);
  document.activeElement.blur();
  form.classList.remove("rejected");
  form.classList.add("accepted");
  form.inert = true;
  const lock = $(".padlock");
  await animate(lock, [{ scale: 1 }, { scale: 1.18 }], 250);
  await animate(
    $(".shackle"),
    [
      { transform: "translateY(0)" },
      { transform: "translateY(-16px)", offset: 0.36 },
      { transform: "translateY(-16px) rotate(-53deg)", offset: 0.83 },
      { transform: "translateY(-16px) rotate(-46deg)" },
    ],
    840,
  );
  lock.classList.add("opened");
  await animate(
    $(".case"),
    [{ boxShadow: "0 0 36px #ffb0ce" }, { boxShadow: "0 0 20px #ff5689" }],
    540,
  );
  const rect = lock.getBoundingClientRect();
  animate(
    form,
    [{ opacity: 1 }, { opacity: 0, transform: "translateY(36px) scale(.9)" }],
    470,
  );
  animate(
    lock,
    [
      { transform: "none" },
      {
        transform:
          "translateY(" +
          (innerHeight / 2 - rect.top - rect.height / 2) +
          "px) scale(1.65)",
        offset: 0.63,
      },
      {
        transform:
          "translateY(" +
          (innerHeight / 2 - rect.top - rect.height / 2) +
          "px) scale(16)",
        opacity: 0,
      },
    ],
    990,
  );
  const flash = animate(
    $("#portal"),
    [
      { opacity: 0, transform: "scale(.1)" },
      { opacity: 1, transform: "scale(3)", offset: 0.42 },
      { opacity: 0, transform: "scale(5)" },
    ],
    1070,
    610,
  );
  await animate($("#login"), [{ opacity: 1 }, { opacity: 0 }], 310, 690);
  $("#login").hidden = true;
  enter();
  await flash;
  $("#photo").src = "/api/gift";
};

let taps = 0,
  jiggle;
async function openGift() {
  if (body.dataset.stage !== "gift" || taps >= 2) return;
  if (++taps === 1) {
    tone(392);
    tone(523, 0.18);
    hint.textContent = "Go on, open it ♡";
    box.setAttribute("aria-label", "Open your present");
    jiggle = animate(
      box,
      [
        { scale: "1 1", rotate: "0deg", top: "51%" },
        { scale: "1.01 .99", rotate: "-5deg", top: "51%", offset: 0.18 },
        { scale: "1 1", rotate: "7deg", top: "49%", offset: 0.44 },
        { scale: "1 .99", rotate: "-5deg", top: "51%", offset: 0.67 },
        { scale: ".99 1.02", rotate: "1deg", top: "50.4%", offset: 0.84 },
        { scale: "1 1", rotate: "0deg", top: "51%" },
      ],
      820,
    );
    return;
  }
  await jiggle;
  tone(523);
  tone(784, 0.35);
  tone(1047, 2.7);

  body.dataset.stage = "garden";
  $("#garden").hidden = false;
  try {
    await begin();
  } catch {
    body.dataset.stage = "gift";
    taps = 1;
    hint.textContent = "Tap to retry";
    $("#garden").hidden = true;
    return;
  }
  box.hidden = true;
  await animate($("#present"), [{ opacity: 1 }, { opacity: 0 }], 540);
  $("#present").hidden = true;
}
box.onclick = hint.onclick = openGift;
$("#replay").onclick = async () => {
  body.dataset.stage = "garden";
  await begin(true);
};
const modal = $("#polaroid");

const print = $("figure"),
  back = $("#back");
let moving = false,
  closeRequested = false;
function origin() {
  const a = $("#tag").getBoundingClientRect(),
    b = print.getBoundingClientRect();
  return (
    "translate(" +
    (a.left + a.width / 2 - b.left - b.width / 2) +
    "px," +
    (a.top + a.height / 2 - b.top - b.height / 2) +
    "px) scale(.09) perspective(700px) rotateX(45deg) rotate(-23deg)"
  );
}
$("#memory").onclick = $("#tag").onclick = async () => {
  if (moving || modal.open) return;
  moving = true;
  if (!$("#photo").naturalWidth)
    $("#photo").src = "/api/gift?retry=" + Date.now();
  closeRequested = false;
  pauseGarden(true);
  modal.showModal();
  print.getAnimations().forEach((a) => a.cancel());
  const from = origin();
  animate(
    back,
    [
      { opacity: 0, translate: "0 12px" },
      { opacity: 1, translate: "0 0" },
    ],
    410,
    640,
  );
  await animate(
    print,
    [
      { transform: from, opacity: 0 },
      {
        transform: "translate(6%,13%) scale(.72) rotate(8deg)",
        opacity: 1,
        offset: 0.46,
      },
      { transform: "translateY(-2%) scale(1.025) rotate(-6deg)", offset: 0.78 },
      { transform: "rotate(-5deg)", opacity: 1 },
    ],
    1280,
  );
  moving = false;
  if (closeRequested) closePhoto();
};
async function closePhoto() {
  if (moving) {
    closeRequested = true;
    return;
  }
  moving = true;
  animate(back, [{ opacity: 1 }, { opacity: 0 }], 160);
  await animate(
    print,
    [
      { transform: "rotate(-5deg)", opacity: 1 },
      { transform: origin(), opacity: 0 },
    ],
    810,
  );
  modal.close();
  pauseGarden(false);
  moving = false;
}
back.onclick = closePhoto;
modal.oncancel = (e) => {
  e.preventDefault();
  closePhoto();
};
modal.onclick = (e) => {
  if (e.target === modal) closePhoto();
};

$("#photo").onerror = () => {
  $("#photo").alt = "Please reload and unlock your gift again.";
};

let noteTimer,
  noteIndex = 0;
const notes = [
  "Santa knows you're cute ♡",
  "Made with love and questionable coding hours.",
  "You're on my nice list.",
  "No refunds. You're stuck with me ♡",
];
document.querySelectorAll(".mini").forEach(
  (button) =>
    (button.onclick = () => {
      const note = $("#secret");
      note.textContent = notes[noteIndex++ % notes.length];
      animate(
        note,
        [
          { opacity: 0, translate: "0 12px" },
          { opacity: 1, translate: "0 0" },
        ],
        260,
      );
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        note.textContent = "";
      }, 2900);
    }),
);

const bells = [...document.querySelectorAll("#baubles button")];
const wishes = [
  "Me + you, choupinette ♡",
  "A little kiss for my babyyy",
  "Joyeux Noël, ma princesse",
  "You make December my favourite month.",
];
bells.forEach(
  (b, i) =>
    (b.onclick = () => {
      startAudio();
      tone([523, 659, 784, 1046][i]);
      b.classList.add("rung");
      const full = bells.every((item) => item.classList.contains("rung"));
      const toast = $("#secret");
      clearTimeout(noteTimer);
      toast.textContent = full ? "Four little wishes, all for R ♡" : wishes[i];
      if (full) {
        bells.forEach((item, n) => {
          item.classList.remove("rung");
          tone([523, 659, 784, 1046][n], 0.22 + n * 0.16);
        });
      }
      if (!reduced) {
        const r = b.getBoundingClientRect();
        for (let j = 0; j < (full ? 24 : 7); j++) {
          const el = document.createElement("span");
          el.className = "heartPop";
          el.textContent = "♥";
          el.style.left = r.x + r.width / 2 + "px";
          el.style.top = r.y + r.height / 2 + "px";
          $("#login").append(el);
          const angle = j * 2.4,
            dist = (full ? 160 : 70) * (1 + Math.random());
          el.animate(
            [
              { opacity: 0, transform: "scale(.25)" },
              { opacity: 1, offset: 0.23 },
              {
                opacity: 0,
                transform:
                  "translate(" +
                  Math.cos(angle) * dist +
                  "px," +
                  (Math.sin(angle) * dist - 70) +
                  "px) rotate(25deg)",
              },
            ],
            { duration: 1100 + j * 18, easing: "ease-out" },
          ).onfinish = () => el.remove();
        }
      }
      noteTimer = setTimeout(() => (toast.textContent = ""), 2700);
    }),
);
