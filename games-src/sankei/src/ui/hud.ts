import { sigil } from "./awakening";
import { corruption } from "../data/difficulty";
import { wearingMask } from "../entities/animation";
import { asset, markup } from "../core/assets";
import type { Run } from "../core/run";
import { enemies } from "../data/enemies";
import { clock, icon, pic, round } from "./art";
const node = document.querySelector("#hud") as HTMLElement;
const wrap = (id: string) => document.getElementById(id)!;
export function init(g: Run) {
  node.innerHTML = markup(
    `<div id="vignette"></div><div class="vitals"><img id="avatar" alt="${g.hero.name}" data-form="miko" class="face" src="./assets/${g.fox ? "awakening/avatar" : "portraits/face"}.png"><div><small>${g.fox ? "Okami" : "Hinako"} <span id="lv"></span></small><div class="bar hp"><div id="health"></div><span id="hp"></span></div><div class="bar xp"><div id="xp"></div></div></div></div><div id="timer"></div><div id="rank" style="color:${g.tier.color}"></div><div class="tally">${icon("Skull")}<b id="kills"></b>${pic(15)}<b id="coins"></b>${round("pause", "Pause", "Pausar")}</div><div id="boss"></div><div id="notice"></div><div id="gear"></div><button id="spirit" data-act="form">${g.fox ? sigil(15) : '<img src="./assets/vfx/f-1.png">'}<div><small id="special"></small><div class="bar res"><div id="res"></div></div></div><kbd>Espaço</kbd></button><div id="hint"></div><div id="fps"></div><div id="stick"></div>`,
  );
}
export function updateHUD(g: Run, fps: number) {
  const txt = (id: string, v: string | number) => {
    const n = wrap(id);
    if (n.textContent !== String(v)) n.textContent = String(v);
  };
  const avatar = wrap("avatar") as HTMLImageElement;
  const form = wearingMask(g.form) ? "yokai" : "miko";
  if (!g.fox && avatar.dataset.form !== form) {
    avatar.dataset.form = form;
    avatar.src = asset(
      "./assets/portraits/" + (form === "yokai" ? "maskface" : "face") + ".png",
    );
    avatar.alt =
      form === "yokai" ? "Hinako com a máscara de kitsune" : "Hinako";
  }
  txt("lv", "Nv. " + g.xp.level);
  txt("hp", Math.ceil(g.hp) + " / " + g.s.max);
  wrap("health").style.width = (g.hp / g.s.max) * 100 + "%";
  wrap("xp").style.width = (g.xp.current / g.xp.next) * 100 + "%";
  txt("timer", clock(g.time));
  txt(
    "rank",
    g.tier.name + (g.corruption ? " • " + corruption[g.corruption] : ""),
  );
  wrap("spirit").classList.toggle(
    "activeFox",
    g.fox && (!!g.awakening || g.form > 0),
  );
  wrap("vignette").style.boxShadow = g.corruption
    ? "inset 0 0 " + (35 + g.corruption * 30) + "px #bb062a7a"
    : "";
  txt("kills", g.kills);
  txt("coins", g.jade);
  txt(
    "special",
    g.form > 0
      ? (g.fox ? "Foxen Spirit · " : "Yokai · ") + Math.ceil(g.form) + " s"
      : g.res >= 100
        ? g.fox
          ? "Foxen Spirit"
          : "Manifestar yokai"
        : "Ressonância · " + Math.floor(g.res) + "%",
  );
  wrap("res").style.width =
    (g.form > 0 ? (g.form * 100) / g.hero.special.time : g.res) + "%";
  wrap("spirit").classList.toggle("charged", g.res >= 100);
  const b = g.boss;
  const boss = wrap("boss");
  if (boss.dataset.enemy !== String(b?.id)) {
    boss.dataset.enemy = String(b?.id);
    boss.innerHTML = b
      ? "<b>" + enemies[b.k][0] + '</b><div class="bar hp"><div></div></div>'
      : "";
  }
  if (b)
    (boss.lastChild!.firstChild as HTMLElement).style.width =
      (b.hp / b.max) * 100 + "%";
  txt("notice", g.ttl > 0 ? g.message : "");
  const gear = wrap("gear"),
    hash = g.l.join("") + g.evolved.join("");
  if (gear.dataset.hash !== hash) {
    gear.dataset.hash = hash;
    const slots = (a: number, b: number) =>
      g.l
        .slice(a, b)
        .map((l, i) =>
          l
            ? `<span>${g.fox && !a ? sigil(i + (g.evolved[i] ? 6 : 0)) : pic(i + a)}<b>${g.evolved[i + a] ? "◆" : l}</b></span>`
            : "",
        )
        .join("");
    gear.innerHTML = markup(
      "<div>" + slots(0, 6) + "</div><div>" + slots(6, 14) + "</div>",
    );
  }
  txt(
    "hint",
    g.time < 7 ? "WASD  /  Setas   ·   Mover       Tab   ·   Atributos" : "",
  );
  txt(
    "fps",
    fps
      ? Math.round(fps) +
          " FPS" +
          (g.debug
            ? " · " +
              g.mobs.length +
              " yōkai · " +
              g.shots.list.length +
              " projéteis · " +
              g.drops.length +
              " itens · " +
              Math.round(
                g.damage.reduce((a, b) => a + b, 0) / Math.max(1, g.time),
              ) +
              " DPS"
            : "")
      : "",
  );
  wrap("vignette").style.opacity = "" + Math.min(1, 0.45 + g.time / 2000);
}
