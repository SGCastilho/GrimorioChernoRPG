import { list, resolve, hasSynth, groups, choose } from "./catalog";
import { audioRandom } from "./mixer";
const $ = (id) => document.getElementById(id),
  random = audioRandom();
let files = {},
  selected = list[0],
  category = "Todos",
  audio = null,
  previous = "",
  comboTimer = 0;
const tabs = {
  Todos: () => true,
  Músicas: (e) => e.group === "music",
  Interface: (e) => e.group === "ui",
  Combate: (e) => e.group === "hits",
  Inimigos: (e) => e.group === "enemies",
  Eventos: (e) => e.group === "events",
  Ambiente: (e) => e.group === "ambient",
  Personagens: (e) => !!e.hero,
  Habilidades: (e) => e.group === "skills" && !e.evolved,
  Evoluções: (e) => e.evolved,
  Ultimates: (e) => e.group === "ultimates",
  Ausentes: (e) => !files[e.id],
};
const path = (e) => "public/assets/audio/" + e.id + ".ogg";
const state = (e) =>
  files[e.id]
    ? files[e.id][0].local
      ? "Exclusivamente local"
      : "Disponível na build pública"
    : resolve(files, e.id)
      ? "Fallback"
      : hasSynth(e)
        ? "Síntese"
        : "Sem arquivo";
const variants = (e) => files[resolve(files, e.id)] || [];
function draw() {
  $("categories").replaceChildren();
  for (const [name, predicate] of Object.entries(tabs)) {
    const el = document.createElement("button");
    el.textContent = name;
    el.setAttribute("aria-current", name === category);
    el.onclick = () => {
      category = name;
      draw();
    };
    $("categories").append(el);
  }
  const query = $("search").value.toLowerCase();
  const rows = list.filter(
    (e) =>
      tabs[category](e) &&
      (!$("missing").checked || !files[e.id]) &&
      (e.id + " " + e.title).toLowerCase().includes(query),
  );
  $("rows").replaceChildren();
  for (const e of rows) {
    const el = document.createElement("button");
    el.innerHTML = `<span>${state(e)}</span>${e.title} · ${e.event}<small>${e.hero || groups[e.group]} ${e.evolved ? " · EVOLUÇÃO" : ""}</small>`;
    el.onclick = () => select(e);
    el.dataset.id = e.id;
    $("rows").append(el);
  }
  if (rows.length) select(rows.includes(selected) ? selected : rows[0]);
}
function stop() {
  clearTimeout(comboTimer);
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.onerror = null;
    audio = null;
  }
  $("notice").textContent = "";
}
function select(e) {
  stop();
  selected = e;
  document
    .querySelectorAll("#rows button")
    .forEach((btn) =>
      btn.setAttribute("aria-current", btn.dataset.id === e.id),
    );
  const v = variants(e);
  $("detail").innerHTML =
    `<small>${e.hero || groups[e.group]} · ${e.event.toUpperCase()}</small><h2>${e.title}</h2>
 <p>${state(e)} · Prioridade ${e.priority} · ${v.length} variante(s)</p><small>CAMINHO ESPERADO</small><code>${path(e)}</code>
 <small>ARQUIVO ENCONTRADO</small><code id="located"></code><p id="duration"></p>`;
  $("variant").replaceChildren(
    ...v.map((x, i) => new Option(x.variant + " · " + x.ext, i)),
  );
  $("loop").checked = e.event === "loop" || e.group === "music";
  for (const key of ["play", "random", "pause", "stop", "variant"])
    $(key).disabled = !v.length;
  $("combo").disabled = !(e.group === "skills" && combo(e).length === 2);
  info();
}
function info() {
  const file = variants(selected)[+$("variant").value];
  $("located").textContent = file
    ? file.url
        .split("?")[0]
        .replace("./__audio", "audio-local")
        .replace("./assets", "public/assets")
    : "—";
  $("duration").textContent = file
    ? "Lendo duração…"
    : "Inclua um arquivo para testar a prévia.";
  if (file) {
    const meta = new Audio();
    meta.preload = "metadata";
    meta.onloadedmetadata = () => {
      if (file === variants(selected)[+$("variant").value])
        $("duration").textContent =
          meta.duration.toFixed(2) + " s · " + file.ext.toUpperCase();
    };
    meta.onerror = () => {
      if (file === variants(selected)[+$("variant").value])
        $("duration").textContent =
          "Formato incompatível ou arquivo indisponível";
    };
    meta.src = file.url;
  }
}
function settings() {
  if (!audio) return;
  audio.volume = +$("volume").value / 100;
  audio.playbackRate = +$("pitch").value;
  audio.preservesPitch = false;
  audio.loop = $("loop").checked;
}
async function play(file, part = false) {
  stop();
  if (!file) return;
  previous = file.url;
  const el = (audio = new Audio(file.url));
  settings();
  if (part) el.loop = false;
  try {
    await el.play();
    $("notice").textContent = "Reproduzindo · " + file.variant;
    el.onended = () => ($("notice").textContent = "Prévia concluída");
  } catch {
    $("notice").textContent = "Formato incompatível ou reprodução bloqueada";
  }
}
function combo(e) {
  const path = e.id.slice(0, e.id.lastIndexOf("/") + 1);
  return [
    ["cast", "swing", "release"],
    ["hit", "impact"],
  ]
    .map(
      (keys) => keys.flatMap((k) => files[resolve(files, path + k)] || [])[0],
    )
    .filter(Boolean);
}
$("play").onclick = () =>
  audio?.paused && !audio.ended
    ? audio.play()
    : play(variants(selected)[+$("variant").value]);
$("pause").onclick = () => {
  audio?.pause();
  $("notice").textContent = "Pausado";
};
$("stop").onclick = stop;
$("random").onclick = () => {
  const v = variants(selected),
    f = choose(v, previous, random);
  $("variant").value = v.indexOf(f);
  info();
  play(f);
};
$("combo").onclick = () => {
  const [a, b] = combo(selected);
  play(a, true);
  comboTimer = setTimeout(() => play(b, true), 410);
};
$("variant").onchange = () => {
  stop();
  info();
};
$("loop").oninput = settings;
for (const k of ["volume", "pitch"])
  $(k).oninput = () => {
    $(k).nextElementSibling.textContent =
      $(k).value + (k === "volume" ? "%" : "×");
    settings();
  };
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(path(selected));
    $("notice").textContent = "Caminho copiado";
  } catch {
    $("notice").textContent = path(selected);
  }
};
function download(name, text) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(new Blob([text]));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
$("download").onclick = () =>
  download(
    "ausentes.txt",
    list
      .filter((e) => !files[e.id])
      .map(path)
      .join("\n"),
  );
$("export").onclick = () =>
  download(
    "previa.json",
    JSON.stringify(
      {
        id: selected.id,
        volume: +$("volume").value,
        pitch: +$("pitch").value,
        loop: $("loop").checked,
      },
      null,
      2,
    ),
  );
async function refresh() {
  try {
    const r = await fetch("./assets/audio/audio-manifest.json", {
        cache: "no-store",
      }),
      data = await r.json();
    files = data.files;
    const counts = [
      list.length,
      data.own,
      list.filter((e) => !files[e.id] && (resolve(files, e.id) || hasSynth(e)))
        .length,
    ];
    counts.push(
      list.length - counts[1] - counts[2],
      ...["Formato", "Sem evento", "Nome", "Variante"].map(
        (k) => data.issues.filter((x) => x.startsWith(k)).length,
      ),
    );
    $("stats").innerHTML = counts
      .map(
        (n, i) =>
          `<div><strong>${n}</strong>${["Eventos", "Próprios", "Fallback", "Sem som", "Incompatíveis", "Sem vínculo", "Inválidos", "Conflitos"][i]}</div>`,
      )
      .join("");
    $("diagnosis").querySelector("pre").textContent =
      data.issues.join("\n") || "Nenhum arquivo inválido encontrado.";
    draw();
  } catch {
    $("notice").textContent =
      "Catálogo indisponível. Execute npm run audio:scan.";
  }
}
$("search").oninput = $("missing").onchange = draw;
$("refresh").onclick = refresh;
refresh();
