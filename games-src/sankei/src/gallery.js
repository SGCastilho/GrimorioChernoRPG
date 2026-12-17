import { Run } from "./core/run";
import { kimi } from "./entities/character";
import { atlas, paintStorm, poseStorm } from "./effects/storm";
import { names, evo } from "./data/storm";
const $ = (id) => document.getElementById(id);
const section = $("storm");
section.innerHTML = `<h2>Despertar de Akane</h2>
<select id="form"><option>Kimi</option><option>Akane</option></select><select id="spell"></select>
<label><input id="evolved" type="checkbox"> Evolução</label>
<label>Velocidade <select id="speed"><option>1</option><option>0.5</option><option>0.25</option><option>2</option></select></label>
<label><input type="checkbox" id="loop" checked> Repetir</label>
<label><input type="checkbox" id="box"> Colisões</label>
<label>Quadro <input type="range" id="frame" min="0" max="420" value="0"></label>
<output id="moment"></output><br><canvas class="asset" width="820" height="425"></canvas>
<div><select id="sheet"></select><br><img class="asset" style="max-width:90%" alt="Quadros da animação" id="strip"></div>`;
const images = {},
  canvas = section.querySelector("canvas"),
  ctx = canvas.getContext("2d");
for (const s of atlas) {
  const im = new Image();
  im.src = "./assets/" + s.path + ".png";
  images[s.key] = im;
  $("sheet").add(new Option(s.key, im.src));
}
$("sheet").onchange = () => ($("strip").src = $("sheet").value);
for (let i = 0; i < 6; i++) $("spell").add(new Option(names[0][i], i));
for (let r = 0; r < 2; r++)
  for (let i = 0; i < 16; i++) {
    const name = r ? "akane" : "kimi",
      id = i < 12 ? "skill" + i : (r ? "sigil" : "item") + (i - 12);
    $("icons").insertAdjacentHTML(
      "beforeend",
      `<img class="asset" title="${name} · ${id}" src="./assets/characters/${name}/icons/${name}-${id}-icon.png">`,
    );
  }
let g,
  t = 0,
  acc = 0,
  prev = 0,
  impact = 0;
function reset() {
  const r = $("form").selectedIndex,
    i = +$("spell").value,
    e = $("evolved").checked;
  for (let k = 0; k < 6; k++)
    $("spell").options[k].text = names[r][k] + (e ? " · " + evo[k] : "");
  $("sheet").selectedIndex = atlas.findIndex(
    (a) => a.name === (r ? "akane" : "kimi") && a.id === "art" + (i + 6 * +e),
  );
  $("sheet").onchange();
  g = new Run(undefined, true, kimi);
  g.l[0] = 0;
  g.l[i] = 8;
  g.evolved[i] = e;
  g.form = r * 15;
  g.refresh();
  g.storm.cd.fill(100);
  g.x = 323;
  g.y = 238;
  for (let j = 0; j < 13; j++) {
    const enemy = g.director.spawn(g, j % 6, false, j * 0.65, 90 + j * 12);
    enemy.hp = enemy.max = 1e8;
  }
  g.grid.build(g.mobs);
  g.storm.cast(g, i);
  t = 0;
  acc = 0;
  impact = 0;
}
const f = {
  opt: { opacity: 85 },
  img(key, k, x, y, w, z, a, tint, rot, flip, h = w) {
    const im = images[key];
    if (!im?.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(im, 128 * k, 0, 128, 128, -w / 2, -h / 2, w, h);
    ctx.restore();
  },
};
function step() {
  t++;
  g.frame++;
  g.time = t / 60;
  if (t === 70 && g.l[4]) g.storm.block(g, 999);
  const before = g.damage[+$("spell").value];
  g.storm.step(g, 1 / 60);
  if (before !== g.damage[+$("spell").value]) impact = t;
}
function paint() {
  ctx.clearRect(0, 0, 820, 425);
  for (const e of g.mobs) {
    ctx.fillStyle = e.flash ? "#ffb468" : "#80576a";
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
    e.flash = 0;
  }
  const a = poseStorm(g, 0);
  f.img(a.key, a.frame, g.x, g.y - 22, 95, 0, 1, 0, 0, a.flip);
  paintStorm(f, g, () => true);
  if ($("box").checked) {
    const p = g.storm.sheet(g, +$("spell").value);
    ctx.strokeStyle = "#76ffd1";
    for (const o of [
      g,
      ...g.storm.bolts,
      ...g.storm.fx.filter((v) => v.kind === "mark" || v.kind === "quake"),
    ]) {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r || p.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  $("moment").value = "Quadro " + t + " · Último impacto " + (impact || "—");
  $("frame").value = t;
}
for (const k of ["form", "spell", "evolved"]) $(k).onchange = reset;
$("frame").oninput = () => {
  const end = +$("frame").value;
  $("loop").checked = false;
  reset();
  while (t < end) step();
  paint();
};
function play(now) {
  if ($("loop").checked) {
    acc += Math.min(0.1, (now - prev) / 1000) * +$("speed").value;
    while (acc >= 1 / 60) {
      step();
      acc -= 1 / 60;
    }
    if (t >= ($("spell").value < 3 ? 140 : 420)) reset();
  }
  paint();
  prev = now;
  requestAnimationFrame(play);
}
reset();
requestAnimationFrame(play);
