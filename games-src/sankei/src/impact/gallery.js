import { enemies } from "../data/enemies";
import {
  titles,
  elements,
  texture,
  deathType,
  lifetime,
  presets,
} from "./profiles";
import { displacement } from "./feedback";
import { Music } from "../audio/music";
import { fresh } from "../storage/save";
const el = document.querySelector("#impact"),
  m = new Music(fresh().options);
const menu = (id, names) =>
  `<select id="${id}">${names.map((x, i) => `<option value="${i}">${x}</option>`).join("")}</select>`;
el.innerHTML = `<h2>Combat Impact Gallery</h2><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
${menu("element", titles)}${menu(
  "target",
  enemies.map((e) => e[0]),
)}
${menu("modeFX", ["Acerto", "Crítico", "Desintegração", "Elite derrotada", "Bloqueio", "Imunidade"])}
${menu("bgFX", ["Santuário", "Claro", "Escuro", "Quadriculado"])}
<button id="toggleFX">Pausar</button><button id="stepFX">+1 quadro</button>
<label>Repetir <input type="checkbox" id="repeatFX" checked></label>
<label>Som <input type="checkbox" id="hear"></label>
<a href="./studio.html" style="color:inherit">Audio Studio ↗</a>
</div><p>Velocidade <input type="range" id="rate" min=".1" max="2" step=".1" value=".6"> Intensidade <input type="range" id="force" value="85"> Escala <input type="range" id="scale" min=".4" max="2" step=".1" value="1">
${["Flash", "Tremida", "Recuo"].map((n) => `<label><input type="checkbox" id="${n}" checked>${n}</label>`).join("")}</p>
<canvas width="1120" height="408" style="width:min(100%,1120px);image-rendering:pixelated"></canvas>
<p><input type="range" id="progressFX" max="119" style="width:60%"> <span id="stamp"></span></p>`;
const get = (id) => el.querySelector("#" + id),
  num = (id) => +get(id).value;
const canvas = el.querySelector("canvas"),
  ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
let paused = false,
  t = 0,
  prev = 0;
const sheets = {};
for (const key of ["a", "b", "boss", "impacts"]) {
  const img = new Image();
  img.src =
    "./assets/vfx/" + (key === "impacts" ? "impacts" : "death-" + key) + ".png";
  sheets[key] = img;
}
function tile(key, col, row, x, y, d, opacity = 1) {
  const size = key === "impacts" ? 64 : key === "boss" ? 256 : 96;
  if (!sheets[key].naturalWidth) return;
  ctx.globalAlpha = Math.max(0, Math.min(1, opacity));
  ctx.drawImage(
    sheets[key],
    col * size,
    row * size,
    size,
    size,
    x - d / 2,
    y - d / 2,
    d,
    d,
  );
  ctx.globalAlpha = 1;
}
function update() {
  const k = num("target"),
    mode = num("modeFX"),
    row = num("element"),
    fatal = mode === 2 || mode === 3,
    crit = mode === 1,
    profile = deathType({ k, elite: mode === 3, boss: k >= 8 });
  const duration = fatal ? lifetime[profile] : 0.27,
    span = duration + 0.35;
  const age = t * span,
    scale = num("scale"),
    size = (k >= 8 ? 250 : mode === 3 ? 215 : 164) * scale;
  const grad = ctx.createRadialGradient(300, 183, 12, 300, 220, 470);
  grad.addColorStop(0, "#463147");
  grad.addColorStop(1, "#120f19");
  ctx.fillStyle = [grad, "#efd9bc", "#0b0811", "#35313d"][num("bgFX")];
  ctx.fillRect(0, 0, 1120, 408);
  if (num("bgFX") === 3) {
    ctx.fillStyle = "#262230";
    for (let x = 0; x < 1120; x += 16)
      for (let y = x % 32; y < 408; y += 32) ctx.fillRect(x, y, 16, 16);
  }
  const opt = {
    force: num("force"),
    hitShake: get("Tremida").checked,
    recoil: get("Recuo").checked,
  };
  const [dx, dy] = displacement(age, crit ? 4 : 2.5, 0, opt);
  const f = k >= 8 ? (k - 8) * 3 : (k % 4) * 4;
  const u = Math.min(1, age / duration);
  if (!fatal || u < 1) {
    tile(
      texture(k),
      fatal ? 1 + Math.floor(9 * u) : 1,
      f,
      292 + dx,
      204 + dy,
      size,
      fatal ? Math.min(1, (1 - u) * 4) : 1,
    );
    if (get("Flash").checked && age < 0.08 && mode < 4)
      tile(texture(k), 0, f, 292 + dx, 204 + dy, size, 1 - age / 0.08);
    if (fatal && (k >= 8 || mode === 3))
      tile("impacts", Math.floor(u * 8), k >= 8 ? 6 : 8, 292, 204, size * 1.5);
  }
  const n = Math.floor((age / 0.25) * 8);
  if (n < 8) {
    tile(
      "impacts",
      n,
      mode === 4 ? 8 : mode === 5 ? 4 : row,
      264,
      195,
      (175 * scale * num("force")) / 85,
    );
    if (crit) tile("impacts", n, 11, 264, 195, 229 * scale);
  }
  ctx.fillStyle = "#19121fed";
  ctx.fillRect(550, 0, 570, 408);
  ctx.fillStyle = "#f5d69d";
  ctx.font = "18px Georgia";
  ctx.fillText("QUADROS DE CONTATO", 580, 58);
  for (let j = 0; j < 8; j++) tile("impacts", j, row, 604 + j * 65, 123, 64);
  ctx.fillText("RUPTURA DA SILHUETA", 580, 219);
  for (let j = 0; j < 5; j++)
    tile(texture(k), j * 2 + 1, f, 621 + 104 * j, 305, 104);
  get("progressFX").value = Math.floor(t * 119);
  get("stamp").textContent =
    Math.round(age * 1000) + " ms · " + titles[row] + " · " + enemies[k][0];
  return span;
}
function sound() {
  if (!get("hear").checked) return;
  if (
    !m.mix.play(
      "sfx/combat/hits/" +
        (num("modeFX") === 1 ? "critical" : elements[num("element")]) +
        "/hit",
    )
  )
    m.play(num("modeFX") === 1 ? "moSteel" : "hit");
  if ([2, 3].includes(num("modeFX")))
    m.play(num("target") >= 8 ? "boom" : "kill");
}
function pause(value) {
  paused = value;
  get("toggleFX").textContent = value ? "Reproduzir" : "Pausar";
}
get("toggleFX").onclick = () => {
  if (t >= 1) t = 0;
  pause(!paused);
};
get("stepFX").onclick = () => {
  pause(true);
  t = (t + 1 / 120) % 1;
};
get("progressFX").oninput = () => {
  pause(true);
  t = num("progressFX") / 119;
};
get("hear").onchange = () => {
  m.opt.music = 0;
  m.start();
  sound();
};
el.querySelectorAll("select").forEach(
  (e) =>
    (e.onchange = () => {
      t = 0;
      sound();
    }),
);
let showing = false;
new IntersectionObserver(([e]) => (showing = e.isIntersecting)).observe(el);
function play(now) {
  if (showing) {
    const span = update();
    if (!paused) t += (Math.min(80, now - prev) * num("rate")) / (1000 * span);
    if (t > 1) {
      if (get("repeatFX").checked) {
        t = 0;
        sound();
      } else {
        pause(true);
        t = 1;
      }
    }
  }
  prev = now;
  requestAnimationFrame(play);
}
requestAnimationFrame(play);
