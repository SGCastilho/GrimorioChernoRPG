import { selector, dancer, sigil, innate, grimoire } from "./awakening";
import { known } from "../systems/progress";
import { affixes } from "../combat/affix";
import { Save } from "../storage/save";
import { btn, pic, icon, clock, jade, crest } from "./art";
import { enemies } from "../data/enemies";
import { benefits, blessings, cost, achievements } from "../data/meta";
import {
  description,
  evo,
  skills,
  recipes,
  effects,
  max,
} from "../data/skills";
import { stats, hinako } from "../entities/character";
import type { Run } from "../core/run";
const blessingIcons = [
  "Heart",
  "Flame",
  "Shield",
  "Wind",
  "Star",
  "Flower",
  "Magnet",
  "Timer",
];
export function attributes(s: ReturnType<typeof stats>, limit = 11) {
  return (
    '<div class="attrs">' +
    [
      "Vida",
      "Dano",
      "Armadura",
      "Velocidade",
      "Experiência",
      "Crítico",
      "Atração",
      "Recarga",
      "Área",
      "Duração",
      "Regen.",
    ]
      .slice(0, limit)
      .map(
        (n, i) =>
          `<div>${icon(blessingIcons[i] || "Sparkles")}${n}<strong>${[s.max, Math.round(s.damage * 100) + "%", s.armor, Math.round(s.speed), Math.round(s.xp * 100) + "%", Math.round(s.crit * 100) + "%", s.reach, Math.round((s.cd - 1) * 100) + "%", Math.round(s.area * 100) + "%", Math.round(s.duration * 100) + "%", s.regen.toFixed(1)][i]}</strong></div>`,
      )
      .join("") +
    "</div>"
  );
}
export function panel(title: string, content: string, cl = "") {
  return `<div class="veil"><section class="${cl}"><header>${btn("back", "Voltar", "ArrowLeft", "back")}<h2>${title}</h2><span></span></header><div class="scroll">${content}</div></section></div>`;
}
export function hero(s: Save, id = 0) {
  if (id === 1 && known(s, 1)) return dancer(s);
  return panel(
    "Escolha de personagem",
    selector(s, id) +
      `<div class="split"><div class="portrait"><div class="painting" role="img" aria-label="Shimizu Hinako"></div><button class="mask-view" data-act="mask" aria-pressed="false">Ver forma yokai</button></div><article><small>MIKO EXORCISTA &nbsp; / &nbsp; HALF-YŌKAI</small><h3>${hinako.name}</h3><p>Entre os vivos e os espíritos, Hinako protege o santuário com os selos de Inari. A máscara de kitsune concentra seu poder.</p>
 <div class="row">${pic(0)}<div><b>Ofuda de Purificação</b><p>Talismãs perseguem os inimigos próximos.</p></div></div>
 <div class="row"><img class="ico mask-icon" src="./assets/portraits/maskface.png" alt="Máscara de kitsune"><div><b>Manifestação Yokai</b><p>Com a ressonância cheia, use Espaço para ampliar seus poderes por 10 segundos.</p></div></div>
 ${attributes(stats(s.bless, Array(14).fill(0), false), 4)}
 ${btn("map", "Escolher cenário", "ChevronRight", "primary")}</article></div>`,
    "wide",
  );
}
export function map(s: Save) {
  return panel(
    "Escolha de cenário",
    `<div class="landscape"></div><article class="center"><small>JORNADA I &nbsp; ◆ &nbsp; SANTUÁRIO &nbsp; ◆ &nbsp; 20 MIN</small><h3>Santuário da Lua Carmesim</h3><p>Purifique os jardins sob a Lua de Sangue. Derrote a Kitsune que desperta aos vinte minutos.</p><p>Inimigos conhecidos · ${
      enemies
        .filter((_, i) => s.seen[i])
        .map((e) => e[0])
        .join(", ") || "Nenhum"
    } &nbsp; / &nbsp; Recorde · ${clock(s.record)}</p>${btn("difficulty", "Escolher dificuldade", "Torii", "primary")}<p class="help">WASD ou setas para mover &nbsp; · &nbsp; Ataques automáticos &nbsp; · &nbsp; Esc para pausar</p></article>`,
    "map",
  );
}
export function log(page: string, s: Save) {
  let content = "",
    title = "";
  if (page === "shrine") {
    title = "Bênçãos do Santuário";
    content = `<div class="line">${jade(s.jade)} Fragmentos de Jade ${btn("refund", "Reembolsar", "RotateCcw")}</div><div class="grid">${blessings.map((n, i) => `<div class="row">${icon(blessingIcons[i])}<div><b>${n} · ${s.bless[i]}/5</b><p>${benefits[i]}</p></div>${s.bless[i] === 5 ? "MAX" : btn("buy" + i, jade(cost(s.bless[i])), "", s.jade < cost(s.bless[i]) ? "poor" : "")}</div>`).join("")}</div>`;
  } else if (page === "beasts") {
    title = "Bestiário";
    content = enemies
      .map(
        ([n, d], i) =>
          `<div class="row">${creature(i, !s.seen[i])}<div><b>${s.seen[i] ? n : "Espírito desconhecido"}</b><p>${s.seen[i] ? d : "Encontre este yōkai durante a jornada."}</p></div><small>${s.kills[i]} abatidos</small></div>`,
      )
      .join("");
    content +=
      "<h3>Afixos de elite</h3>" +
      affixes
        .map(
          ([n, c, d]) =>
            `<p><strong style="color:#${c.toString(16)}">◆ ${n}</strong> · ${d}</p>`,
        )
        .join("");
  } else if (page === "awards") {
    title = "Conquistas";
    content = `<p>${btn("records", "Recordes", "Trophy")} ${s.runs} jornadas &nbsp; ◆ &nbsp; ${s.wins} vitórias &nbsp; ◆ &nbsp; ${s.kills.reduce((a, b) => a + b, 0)} exorcismos</p><div class="grid">${achievements.map((a, i) => (!known(s, 1) && ((i >= 14 && i <= 18) || i === 22) ? "" : `<div class="row ${s.awards[i] ? "unlocked" : ""}">${icon(s.awards[i] ? "Trophy" : "Lock")}<div><b>${a}</b>${i >= 14 ? "<p>" + ["Encontre o espírito secreto.", "Termine uma jornada com Okami.", "Ative Foxen Spirit.", "Leve as seis artes de Okami ao nível 8.", "Evolua as seis artes na mesma jornada.", "Vença como Caçador de Yokai.", "Vença no Pesadelo.", "Vença na Lua de Sangue.", "Vença na Lua de Sangue com Okami."][i - 14] + "</p>" : ""}</div>${jade(20)}</div>`)).join("")}</div>`;
  } else if (page === "book") {
    title = "Grimório";
    content = skills
      .slice(0, 14)
      .map(
        (a, i) =>
          `<div class="row">${pic(i)}<div><small>${i < 6 ? "Ofensiva" : "Passiva"} · Melhor nível ${s.found[i]}/${max(i)}</small><br><b>${a}</b><p>${description(i, Math.max(1, s.found[i]))}</p>${i < 6 ? `<p class="gold">${s.evos[i] ? evo[i] + " · " + effects[i] : "Evolução selada"}<br>Nv. 8 + ${skills[recipes[i]]} + baú &nbsp; / &nbsp; Dano total ${s.damage[i]}</p>` : ""}</div></div>`,
      )
      .join("");
    content += grimoire(s);
  } else {
    title = "Créditos";
    content = `<article class="center">${crest}<h3>Sankei</h3><small>Blood Moon &nbsp; ◆ &nbsp; 0.2.0</small><p>Universo e personagem da campanha de RPG Sankei.</p><p>Desenvolvimento, direção de arte e áudio procedural com Codex.<br>Ilustrações e sprites originais gerados com OpenAI Image Generation.</p><p>Phaser · Vite · Lucide · Cinzel · Spectral · Alegreya Sans</p><p>Hinako foi adaptada da ficha visual fornecida pelo criador de Sankei. Os encontros desta jornada não estabelecem o cânone da campanha.</p></article>`;
  }
  return panel(title, content);
}
export function creature(i: number, hidden = false) {
  return `<img class="monster ${hidden ? "hidden" : ""}" alt="" src="./assets/${i >= 8 ? "bosses/boss-" + (i - 8) * 3 : "enemies/" + (i < 4 ? "a" : "b") + "-" + (i % 4) * 4}.png">`;
}
export function options(s: Save) {
  const labels = {
    master: "Volume geral",
    music: "Música",
    sound: "Efeitos sonoros",
    quality: "Qualidade gráfica",
    density: "Partículas",
    shake: "Tremor de tela",
    numbers: "Números de dano",
    flash: "Flashes de impacto",
    intensity: "Intensidade das habilidades",
    opacity: "Opacidade dos efeitos",
    fps: "Exibir FPS",
  };
  return panel(
    "Configurações",
    `<div class="grid options">${Object.entries(s.options)
      .map(
        ([k, v]) =>
          `<label>${labels[k as keyof typeof labels]}${k === "quality" ? `<select data-k="quality">${["Baixo", "Médio", "Alto", "Ultra"].map((n, i) => `<option value="${i}" ${i === v ? "selected" : ""}>${n}</option>`).join("")}</select>` : `<input data-k="${k}" type="${typeof v === "boolean" ? "checkbox" : "range"}" min="${k === "opacity" ? 20 : 0}" max="100" value="${v}" ${v === true ? "checked" : ""}>`}</label>`,
      )
      .join(
        "",
      )}${btn("full", "Tela cheia", "Maximize")}</div><div class="line">${btn("export", "Exportar save", "Download")}${btn("import", "Importar save", "Upload")}${btn("reset", "Redefinir progresso", "RotateCcw")}</div><input type="file" accept=".json" hidden>`,
  );
}
function cardIcon(i: number) {
  if (i === 14 || i === 16)
    return `<img class="ico" src="./assets/vfx/f-${i === 14 ? 6 : 1}.png">`;
  return pic(i);
}
export function cards(g: Run) {
  return `<div class="veil"><div class="choices"><small>Nível ${g.xp.level - g.xp.queue + 1} &nbsp; ◆ &nbsp; Escolha uma bênção</small><h2>Despertar Espiritual</h2><div class="cards">${g.picks.map((i, j) => `<button data-act="pick${j}" class="card"><small>${i >= 14 ? "Oferenda" : (i < 6 ? "Ofensiva" : "Passiva") + (g.l[i] ? "" : " · Nova")}</small>${g.fox && i < 6 ? sigil(i) : cardIcon(i)}<b>${g.hero.skills[i]}</b><strong>${i >= 14 ? "Bônus" : "Nv. " + g.l[i] + " → " + (g.l[i] + 1)}</strong><p>${g.hero.describe(i, g.l[i] + 1)}</p>${i < 6 ? `<em>${g.l[i] === 7 && g.l[g.hero.recipes[i]] ? "Evolução no próximo baú" : "Combina com " + skills[g.hero.recipes[i]]}</em>` : ""}<kbd>${j + 1}</kbd></button>`).join("")}</div></div></div>`;
}
export function build(g: Run, detail = false) {
  return (
    g.l
      .map((l, i) =>
        l
          ? `<div class="row">${g.fox && i < 6 ? sigil(i + (g.evolved[i] ? 6 : 0)) : pic(i)}<div><b>${g.evolved[i] ? g.hero.evo[i] : g.hero.skills[i]} · ${l}</b>${detail ? "<p>" + (g.evolved[i] ? g.hero.effects[i] : g.hero.describe(i, l)) + "</p>" : ""}</div>${i < 6 ? "<strong>" + g.damage[i] + "</strong>" : ""}</div>`
          : "",
      )
      .join("") +
    (g.fox
      ? `<div class="row">${sigil(15)}<b>Foxen Spirit</b><strong>${g.damage[6]}</strong></div>${detail ? innate() : ""}`
      : "")
  );
}
export function result(g: Run) {
  return panel(
    g.state === "win" ? "Santuário purificado" : "Jornada interrompida",
    `<div class="center"><small>${g.hero.name} · ${g.tier.name} · ${g.debug ? "Teste sem registro" : g.state === "win" ? "Vitória" : "Derrota"}</small><h3>${clock(g.time)} &nbsp; · &nbsp; Nível ${g.xp.level}</h3><p>${g.kills} abates &nbsp; ◆ &nbsp; ${g.bosses} chefes &nbsp; ◆ &nbsp; ${Math.floor(g.xp.total)} EXP &nbsp; ◆ &nbsp; ${g.damage.reduce((a, b) => a + b, 0)} de dano &nbsp; ◆ &nbsp; ${g.debug ? "Laboratório" : jade(g.jade)}</p>${g.debug ? "" : `<p>Base ${g.base} × ${g.tier.jade} &nbsp; + &nbsp; Vitória ${g.victory} &nbsp; + &nbsp; Conquistas ${g.awards.length * 20} &nbsp; = &nbsp; ${jade(g.jade)}</p>`}
 ${g.state === "win" && !g.debug ? '<p class="gold">◆ Selo de conclusão · ' + g.tier.name + "</p>" : ""}${g.records.length ? "<p>Recordes · " + g.records.join(", ") + "</p>" : ""}${g.awards.length ? '<p class="gold">Conquistas · ' + g.awards.map((i) => achievements[i]).join(" • ") + "</p>" : ""}
 ${btn("start", "Nova partida", "RotateCcw", "primary")} ${btn("home", "Menu principal", "House")}</div><div class="grid">${build(g)}</div>`,
    g.state,
  );
}
