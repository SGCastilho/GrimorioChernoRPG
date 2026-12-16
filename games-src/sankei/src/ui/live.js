import { face, portraitPath, badge } from "./collection";
import { icon, pic, round, clock } from "./art";
import { markup, asset } from "../core/assets";
import { wearingMask } from "../entities/animation";
import { corruption } from "../data/difficulty";
import { enemies } from "../data/enemies";
import { spell } from "../data/spirits";
import { power } from "../data/skills";
import { spell as sageSpell } from "../data/vaelan";
import { symbol } from "./inscriptions";
const node = document.querySelector("#hud"),
  wrap = (id) => document.getElementById(id);
function init(g) {
  node.innerHTML = markup(
    `<div id="vignette"></div><div class="vitals">${face(g.hero, true)}<div><small>${g.hero.name.split(" ").at(-1)} <span id="lv"></span> <span id="protection" title="Escudo restante · Ressurreições disponíveis"></span></small><div class="bar hp"><div id="health"></div><span id="hp"></span></div><div class="bar xp"><div id="xp"></div></div></div></div><div id="timer"></div><div id="rank" style="color:${g.tier.color}"></div><div class="tally">${icon("Skull")}<b id="kills"></b>${pic(15)}<b id="coins"></b>${round("pause", "Pause", "Pausar")}</div><div id="boss"></div><div id="notice"></div><div id="gear"></div><button id="spirit" data-act="form">${badge(g.hero, 0, { kind: "ultimate" })}<div><small id="special"></small><div class="bar res"><div id="res"></div></div></div><kbd>Espaço</kbd></button>${g.arc ? `<div id="learning">${symbol("acumulado")}<div><small id="essence"></small><div class="bar"><div id="study-progress"></div></div></div></div>` : ""}<div id="hint"></div><div id="fps"></div><div id="stick"></div>`,
  );
}
function updateHUD(g, fps) {
  const txt = (idx, i) => {
      const overlay = wrap(idx);
      overlay.textContent !== String(i) && (overlay.textContent = String(i));
    },
    avatar = wrap("avatar"),
    form = wearingMask(g.form) ? "yokai" : "miko";
  (!g.arc &&
    !g.fox &&
    avatar.dataset.form !== form &&
    ((avatar.dataset.form = form),
    (avatar.src = asset(portraitPath(g.hero, form === "yokai"))),
    (avatar.alt =
      form === "yokai" ? "Hinako com a máscara de kitsune" : "Hinako")),
    txt("lv", "Nv. " + g.xp.level),
    txt(
      "protection",
      g.shield || g.revives ? `◇ ${g.shield} · ↻ ${g.revives}` : "",
    ),
    txt("hp", Math.ceil(g.hp) + " / " + g.s.max),
    (wrap("health").style.width = (g.hp / g.s.max) * 100 + "%"),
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
      g.arc
        ? g.form > 0 || g.awakening > 0
          ? "Caligromancia · " + Math.ceil(g.form || 15) + " s"
          : g.res >= 100
            ? "Fome Arcana · Pronta"
            : "Fome Arcana · " + Math.floor(g.res) + "%"
        : g.form > 0
          ? (g.fox ? "Foxen Spirit · " : "Yokai · ") + Math.ceil(g.form) + " s"
          : g.res >= 100
            ? g.fox
              ? "Foxen Spirit"
              : "Manifestar yokai"
            : "Ressonância · " + Math.floor(g.res) + "%",
    ),
    (wrap("res").style.width =
      (g.form > 0 ? (g.form * 100) / g.hero.special.time : g.res) + "%"),
    wrap("spirit").classList.toggle("charged", g.res >= 100));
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
  const gear = wrap("gear"),
    hash = g.l.join("") + g.evolved.join("");
  if (gear.dataset.hash !== hash) {
    gear.dataset.hash = hash;
    const group = (i, end) =>
      g.l
        .slice(i, end)
        .map((level, j) =>
          level
            ? badge(g.hero, j + i, {
                level,
                evolved: g.evolved[j + i],
                cooldown: !i && (g.arc || g.fox || j !== 1) ? 0 : void 0,
              })
            : "",
        )
        .join("");
    gear.innerHTML = markup(
      "<div>" + group(0, 6) + "</div><div>" + group(6, 14) + "</div>",
    );
  }
  if (Math.floor(g.time * 12) !== Number(gear.dataset.tick)) {
    gear.dataset.tick = String(Math.floor(g.time * 12));
    let idx = 0;
    for (let i = 0; i < 6; i++)
      if (g.l[i]) {
        const overlay =
          gear.firstElementChild.children[idx++].querySelector(".cooldown");
        if (!overlay) continue;
        const ratio = g.arc
          ? g.arc.cd[i] / (sageSpell(i, g.l[i]).cd * g.s.cd)
          : g.fox
            ? g.spirits.cd[i] / spell(i, g.l[i], g.evolved[i]).cd
            : g.skills.cd[i] / (power(i, g.l[i]).cd * g.s.cd);
        overlay.style.setProperty(
          "--remaining",
          Math.round(Math.max(0, Math.min(1, ratio)) * 100) + "%",
        );
      }
  }
  (txt(
    "hint",
    g.time < 7 ? "WASD  /  Setas   ·   Mover       Tab   ·   Atributos" : "",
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
                g.shots.list.length +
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
