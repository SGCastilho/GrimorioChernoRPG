import { numberBR } from "./number";
import { notice } from "./ascension";
import { face, portraitPath, badge } from "./collection";
import { icon, pic, round, clock } from "./art";
import { markup, asset } from "../core/assets";
import { wearingMask } from "../entities/animation";
import { corruption } from "../data/difficulty";
import { enemies } from "../data/enemies";
import {
  composition,
  effective,
  expanded,
  detail,
  tooltip,
  keys,
} from "./telemetry";
import { max } from "../data/skills";
import { symbol } from "./inscriptions";
const node = document.querySelector("#hud"),
  wrap = (id) => document.getElementById(id);
let activeRun,
  options,
  last = -1,
  statsNodes = [],
  inventory = [],
  shown = "",
  page = "",
  cursor = null;
function init(g, o) {
  activeRun = g;
  options = o;
  last = -1;
  inventory = [];
  shown = "";
  cursor = null;
  node.innerHTML = markup(
    `<div id="vignette"></div><div class="vitals">${face(g.aspect, true)}<div><small><span id="heroName">${g.mo ? "Mo Feng" : g.aspect.name.split(" ").at(-1)}</span> <span id="lv"></span> <span id="protection" title="Escudo restante · Ressurreições disponíveis"></span></small><div class="bar hp"><div id="health"></div><span id="hp"></span></div></div></div><div class="bar xp"><div id="xp"></div></div><div id="sheet"></div><div id="ascNotice" hidden role="status"></div><div id="hoverInfo" hidden></div><div id="focusMeter"></div><div id="timer"></div><div id="rank" style="color:${g.tier.color}"></div><div class="tally">${icon("Skull")}<b id="kills"></b>${pic(15)}<b id="coins"></b>${round("pause", "Pause", "Pausar")}</div><div id="boss"></div><div id="notice"></div><div id="gear"></div><button id="spirit" data-act="form">${badge(g.aspect, 0, { kind: "ultimate" })}<div><small id="special"></small><div class="bar res"><div id="res"></div></div></div><kbd>Espaço</kbd></button>${g.arc ? `<div id="learning">${symbol("acumulado")}<div><small id="essence"></small><div class="bar"><div id="study-progress"></div></div></div></div>` : ""}<div id="hint"></div><div id="fps"></div><div id="stick"></div>`,
  );
  if (g.storm)
    for (const n of ["kimi", "akane"]) {
      const img = new Image();
      img.src = asset(
        "./assets/characters/" +
          n +
          "/artwork/" +
          n +
          "-selection-halfbody.webp",
      );
      const head = new Image();
      head.src = asset(
        "./assets/characters/" + n + "/portraits/" + n + "-portrait.webp",
      );
    }
  const sheet = wrap("sheet");
  sheet.innerHTML =
    "<header>Atributos <kbd></kbd></header>" +
    effective(g)
      .map(
        ([label, , hint]) =>
          `<div data-stat="${label}" data-info="${hint || ""}"><span>${label}</span><strong></strong></div>`,
      )
      .join("");
  statsNodes = [...sheet.querySelectorAll("strong")];
}
document.addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse") return;
  const item = e.target.closest?.("[data-slot],[data-info]");
  cursor = item ? { item, x: e.clientX, y: e.clientY } : null;
  if (cursor && page !== "play" && activeRun) inspect(activeRun);
  if (!cursor && wrap("hoverInfo")) wrap("hoverInfo").hidden = true;
});
function inspect(g) {
  const el = wrap("hoverInfo");
  if (!options.hudTips || !cursor?.item.isConnected) {
    el.hidden = true;
    return;
  }
  const { item, x, y } = cursor;
  const tip = item.dataset.stat
    ? [
        item.dataset.stat,
        composition(g, item.dataset.stat),
        item.dataset.stat === "Movimento" && g.snare > 0
          ? "Teia ativa · 60% da velocidade"
          : item.dataset.info,
      ]
        .filter(Boolean)
        .join("\n")
    : tooltip(g, Number(item.dataset.slot));
  if (!tip) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  if (tip !== shown) el.textContent = shown = tip;
  el.style.left = Math.min(x + 16, innerWidth - el.offsetWidth - 10) + "px";
  el.style.top =
    Math.max(6, Math.min(y + 12, innerHeight - el.offsetHeight - 10)) + "px";
}
function updateHUD(g, fps, force = false) {
  if (
    !force &&
    g.time >= last &&
    g.time - last < 0.075 &&
    node.dataset.asc === String(g.asc.total)
  )
    return;
  node.dataset.asc = String(g.asc.total);
  const msg = g.asc.notice,
    tag = wrap("ascNotice");
  tag.hidden = !msg || !options.ascNotices || g.time - msg.start > 2.6;
  if (!tag.hidden && tag.dataset.id !== g.aspect.name + g.asc.auto) {
    tag.dataset.id = g.aspect.name + g.asc.auto;
    tag.innerHTML = markup(notice(g));
  }
  last = g.time;
  if (force || !page) {
    page = document.querySelector("main").className;
    node.dataset.page = page;
    node.dataset.expanded = String(expanded(options, page));
    node.dataset.tips = String(options.hudTips);
    node.style.setProperty("--scale", options.hudScale / 100);
    document.body.style.setProperty(
      "--hud-scale",
      String(options.hudScale / 100),
    );
    node.style.setProperty("--glass", options.hudOpacity / 100);
    wrap("sheet").querySelector("kbd").textContent = keys[options.hudKey];
    wrap("hoverInfo").hidden = true;
    cursor = null;
  }
  if (node.dataset.expanded === "true")
    effective(g).forEach(([, v], i) => {
      if (statsNodes[i].textContent !== String(v))
        statsNodes[i].textContent = v;
    });

  const txt = (idx, i) => {
      if (typeof i === "number") i = numberBR(i);
      const overlay = wrap(idx);
      overlay.textContent !== String(i) && (overlay.textContent = String(i));
    },
    avatar = wrap("avatar"),
    form = wearingMask(g.form) ? "yokai" : "miko";
  if (g.storm && avatar.alt !== g.aspect.name) {
    avatar.src = asset(portraitPath(g.aspect));
    avatar.alt = g.aspect.name;
    wrap("heroName").textContent = g.aspect.name;
  }
  node.classList.toggle("lowHealth", g.hp > 0 && g.hp <= g.s.max / 4);
  node.dataset.aspect = g.storm ? (g.form ? "akane" : "kimi") : "";
  node.classList.toggle(
    "awakening",
    !!g.storm && g.awakening > 0 && options.flash,
  );
  (!g.storm &&
    !g.mo &&
    !g.arc &&
    !g.fox &&
    avatar.dataset.form !== form &&
    ((avatar.dataset.form = form),
    (avatar.src = asset(portraitPath(g.aspect, form === "yokai"))),
    (avatar.alt =
      form === "yokai" ? "Hinako com a máscara de kitsune" : "Hinako")),
    txt("lv", "Nv. " + numberBR(g.xp.level)),
    txt(
      "protection",
      g.shield || g.revives ? `◇ ${g.shield} · ↻ ${g.revives}` : "",
    ),
    txt(
      "hp",
      numberBR(Math.max(0, Math.ceil(g.hp))) + " / " + numberBR(g.s.max),
    ),
    (wrap("health").style.width = Math.max(0, g.hp / g.s.max) * 100 + "%"),
    (wrap("xp").style.width = (g.xp.current / g.xp.next) * 100 + "%"),
    txt("timer", clock(g.time)),
    txt(
      "rank",
      g.mode +
        " · " +
        g.tier.name +
        (g.corruption ? " • " + corruption[g.corruption] : ""),
    ),
    wrap("spirit").classList.toggle(
      "activeFox",
      g.fox && (!!g.awakening || g.form > 0),
    ),
    (wrap("vignette").style.boxShadow = g.corruption
      ? "inset 0 0 " + (35 + g.corruption * 30) + "px #bb062a7a"
      : ""),
    txt("kills", g.kills),
    txt("coins", g.jade),
    txt(
      "special",
      g.storm
        ? g.form
          ? "Akane · " + Math.ceil(g.form) + " s"
          : g.res >= 100
            ? "Despertar de Akane · Pronto"
            : "Trovão · " + Math.floor(g.res) + "%"
        : g.mo
          ? g.form > 0
            ? "Silêncio · " + Math.ceil(g.form) + " s"
            : g.res >= 100
              ? "Silêncio do Dragão · Pronto"
              : "Ressonância Dracônica · " + Math.floor(g.res) + "%"
          : g.arc
            ? g.form > 0 || g.awakening > 0
              ? "Caligromancia · " + Math.ceil(g.form || 15) + " s"
              : g.res >= 100
                ? "Fome Arcana · Pronta"
                : "Fome Arcana · " + Math.floor(g.res) + "%"
            : g.form > 0
              ? (g.fox ? "Foxen Spirit · " : "Yokai · ") +
                Math.ceil(g.form) +
                " s"
              : g.res >= 100
                ? g.fox
                  ? "Foxen Spirit · Pronto"
                  : "Manifestar yokai · Pronto"
                : "Ressonância · " + Math.floor(g.res) + "%",
    ),
    (wrap("res").style.width =
      (g.form > 0
        ? (g.form * 100) / (g.storm?.duration ?? g.aspect.special.time)
        : g.res) + "%"),
    wrap("spirit").classList.toggle(
      "charged",
      g.res >= 100 && !g.form && !g.awakening,
    ));
  if (g.arc) {
    const a = g.arc;
    txt(
      "essence",
      a.count === 5
        ? "Assimilação máxima · 5/5"
        : "Essências " + a.essence + "/" + a.next + "  ◆  " + a.count + "/5",
    );
    wrap("study-progress").style.width =
      100 * Math.min(1, a.essence / a.next) + "%";
  }
  const boss = g.boss,
    bar = wrap("boss");
  (bar.dataset.enemy !== String(boss?.id) &&
    ((bar.dataset.enemy = String(boss?.id)),
    (bar.innerHTML = boss
      ? "<b>" + enemies[boss.k][0] + '</b><div class="bar hp"><div></div></div>'
      : "")),
    boss &&
      (bar.lastChild.firstChild.style.width = (boss.hp / boss.max) * 100 + "%"),
    txt("notice", g.ttl > 0 ? g.message : ""));
  txt(
    "focusMeter",
    g.storm
      ? g.storm.surge
        ? "Duas Consciências · +20%"
        : g.storm.guard
          ? g.form
            ? "Guarda da Vingança"
            : "Barreira · " + Math.ceil(g.storm.guard.hp)
          : ""
      : g.mo && g.mo.ready
        ? "◆ Disciplina · +15% na próxima magia"
        : "",
  );
  const gear = wrap("gear"),
    hash =
      g.aspect.name +
      [...g.banned].join("/") +
      g.l.join(",") +
      g.evolved.join("") +
      options.hudCooldown +
      g.asc.total;
  if (gear.dataset.hash !== hash) {
    gear.dataset.hash = hash;
    function group(ids, n, heading) {
      const slots = ids
        .filter((i) => g.l[i])
        .map((i) => {
          const cooldown =
            options.hudCooldown &&
            i < 6 &&
            !(g.aspect.id === "hinako" && i === 1)
              ? 0
              : undefined;
          return `<span data-slot="${i}" class="socket ${g.asc.ranks(i) ? "transcended " : ""}${g.l[i] === max(i) ? "mastered" : ""}">${badge(g.aspect, i, { run: g, evolved: g.evolved[i], level: g.asc.level(g, i), cooldown }).replace(/ title="[^"]*"/, "")}</span>`;
        });
      while (slots.length < n)
        slots.push('<span class="socket vacant">◇</span>');
      return `<div><small>${heading}</small><div class="sockets">${slots.join("")}</div></div>`;
    }
    const indices = g.l.map((_, i) => i);
    gear.innerHTML = markup(
      group(indices.slice(0, 6), g.aspect.recipes.length, "Ofensivas") +
        group(indices.slice(6), 6, "Equipamentos"),
    );
    inventory = [...gear.querySelectorAll(".cooldown")].map((el) => [
      el,
      +el.closest("[data-slot]").dataset.slot,
    ]);
  }
  for (const [el, i] of inventory) {
    const { remaining, cd } = detail(g, i);
    el.style.setProperty(
      "--remaining",
      Math.round(Math.max(0, Math.min(1, remaining / cd)) * 100) + "%",
    );
  }
  inspect(g);
  (txt(
    "hint",
    g.time < 7 && !g.boss
      ? "WASD  /  Setas   ·   Mover       Tab   ·   Atributos       " +
          keys[options.hudKey] +
          "   ·   HUD"
      : "",
  ),
    txt(
      "fps",
      fps
        ? Math.round(fps) +
            " FPS" +
            (g.debug
              ? " · " +
                (g.arc?.terrain.active.length ?? 0) +
                " terrenos · " +
                g.mobs.length +
                " yōkai · " +
                (g.shots.list.length + (g.mo?.bolts.length ?? 0)) +
                " projéteis · " +
                g.drops.length +
                " itens · " +
                Math.round(
                  g.damage.reduce((idx, i) => idx + i, 0) / Math.max(1, g.time),
                ) +
                " DPS"
              : "")
        : "",
    ),
    (wrap("vignette").style.opacity = "" + Math.min(1, 0.45 + g.time / 2e3)));
}
export { init, updateHUD };
