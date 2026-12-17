import { resultHall } from "../hall/panel";
import { ascGoals } from "../data/meta";
import { gateway, ascCards, ascLog } from "./ascension";
import { label, itemName } from "../systems/ascension";
import { preview, keys, hudModes } from "./telemetry";
import { goals, lore, items } from "../data/wanderer";
import { moFeng } from "../entities/character";
import { grimoire } from "./awakening";
import {
  badge,
  identity,
  ultimate,
  innate,
  lineup,
  illustration,
  bio,
} from "./collection";
import { roster } from "../entities/character";
import { conditions } from "../data/vaelan";
import { codex, summary, symbol } from "./inscriptions";
import { known } from "../systems/progress";
import { affixes } from "../combat/affix";
import { Save } from "../storage/save";
import { btn, pic, icon, clock, jade, crest } from "./art";
import { enemies } from "../data/enemies";
import {
  benefit,
  catalog,
  groups,
  cost,
  achievements,
  turboGoals,
} from "../data/meta";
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
  "Heart",
  "Shield",
  "Sun",
  "Sun",
  "Timer",
  "Star",
  "Wind",
  "Sparkles",
  "Flame",
  "Magnet",
  "Flower",
  "RotateCcw",
  "ChevronRight",
  "Lock",
];
export function attributes(s: ReturnType<typeof stats>, limit = 17) {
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
      "Projéteis extras",
      "Vel. projéteis",
      "Dano crítico",
      "Ultimate",
      "Jade",
      "Sorte",
    ]
      .slice(0, limit)
      .map(
        (n, i) =>
          `<div>${icon(blessingIcons[i] || "Sparkles")}${n}<strong>${[s.max, Math.round(s.damage * 100) + "%", s.armor, Math.round(s.speed), Math.round(s.xp * 100) + "%", Math.round(s.crit * 100) + "%", s.reach, Math.round((s.cd - 1) * 100) + "%", Math.round(s.area * 100) + "%", Math.round(s.duration * 100) + "%", s.regen.toFixed(1), s.mult, Math.round(s.projectile * 100) + "%", Math.round(s.critPower * 100) + "%", Math.round(s.charge * 100) + "%", "+" + s.prosperity + "%", "+" + Math.round(s.luck * 100) + "%"][i]}</strong></div>`,
      )
      .join("") +
    "</div>"
  );
}
export function panel(title: string, content: string, cl = "") {
  return `<div class="veil"><section class="${cl}"><header>${btn("back", "Voltar", "ArrowLeft", "back")}<h2>${title}</h2><span></span></header><div class="scroll">${content}</div></section></div>`;
}
import { stormGoals } from "../data/meta";
import { akane, kimi } from "../entities/character";
import { memories } from "../data/storm";
import { numberBR } from "./number";
export function hero(s: Save, id = 0, red = false) {
  known(s, id) || (id = 0);
  const c = red && roster[id] === kimi ? akane : roster[id];
  return panel(
    "Escolha de personagem",
    `<div class="cast-list"><small>Elenco</small>${lineup(s, id)}</div>${illustration(s, c)}<div class="dossier">${bio(s, c, attributes)}<div class="confirm-char"><button data-act="compare" aria-pressed="false">Atributos</button>${btn("map", "Escolher cenário", "ChevronRight", "primary")}</div></div>`,
    "selection",
  );
}
export function map(s: Save, id = 0) {
  return panel(
    "Escolha de cenário",
    `<div class="landscape"></div><article class="center"><div class="traveler">${identity(roster[id])}</div><small>JORNADA I &nbsp; ◆ &nbsp; SANTUÁRIO &nbsp; ◆ &nbsp; 10 OU 20 MIN</small><h3>Santuário da Lua Carmesim</h3><p>Purifique os jardins sob a Lua de Sangue. Derrote a Kitsune que desperta aos 20 minutos no Normal ou aos 10 no Turbo.</p><p>Inimigos conhecidos · ${
      enemies
        .filter((c, i) => s.seen[i])
        .map((c) => c[0])
        .join(", ") || "Nenhum"
    } &nbsp; / &nbsp; Recorde normal · ${clock(s.record)}</p>${btn("difficulty", "Escolher dificuldade", "Torii", "primary")}<p class="help">WASD ou setas para mover &nbsp; · &nbsp; Ataques automáticos &nbsp; · &nbsp; Esc para pausar</p></article>`,
    "map",
  );
}
export function log(page: string, s: Save, group = 0) {
  let content = "",
    title = "";
  if (page === "shrine") {
    title = "Bênçãos do Santuário";
    content = `<div class="line">${jade(s.jade)} Fragmentos de Jade ${btn("refund", "Reembolsar", "RotateCcw")}</div>
<div class="path-tabs">${groups.map((n, i) => `<button data-act="group${i}" aria-pressed="${group === i}">${n}</button>`).join("")}</div>
<div class="grid altar">${catalog
      .map(({ name, group: k, max, id }, i) => {
        if (k !== group) return "";
        const l = s.bless[i],
          price = cost(l, i);
        const hint = (
          {
            multi: "Disparos, meteoros e orbitais com potência integral.",
            revives: "Retorne com 50% de vida e 3 s de proteção.",
            reroll: "2 usos gratuitos por jornada.",
            skip: "1 uso gratuito · +25% de XP e +10% de vida.",
            ban: "1 uso gratuito · substituição imediata.",
          } as Record<string, string>
        )[id];
        return `<div class="row">${icon(blessingIcons[i])}<div><b>${name}</b> <small>· Nv. ${l}/${max}</small><p>${benefit(i, l)}${l < max ? `<br><span class="gold">→ ${benefit(i, l + 1)}</span>` : ""}</p>${hint ? `<p>${hint}</p>` : ""}</div>${l === max ? "<small>Máximo</small>" : `<button data-act="buy${i}" aria-label="Comprar ${name} por ${price} de jade" ${s.jade < price ? "disabled" : ""}>${jade(price)}</button>`}</div>`;
      })
      .join("")}</div>`;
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
    content = `<p>${btn("records", "Recordes", "Trophy")} ${s.runs} jornadas &nbsp; ◆ &nbsp; ${s.wins} vitórias &nbsp; ◆ &nbsp; ${s.kills.reduce((a, b) => a + b, 0)} exorcismos</p><div class="grid">${achievements.map((a, i) => ((i === 30 && !s.awards[i]) || (!known(s, 1) && ((i >= 14 && i <= 18) || i === 22)) ? "" : `<div class="row ${s.awards[i] ? "unlocked" : ""}">${i >= 23 && s.awards[i] ? symbol("conquista") : icon(s.awards[i] ? "Trophy" : "Lock")}<div><b>${a}</b>${i >= 14 ? "<p>" + ["Encontre o espírito secreto.", "Termine uma jornada com Okami.", "Ative Foxen Spirit.", "Leve as seis artes de Okami ao nível 8.", "Evolua as seis artes na mesma jornada.", "Vença como Caçador de Yokai.", "Vença no Pesadelo.", "Vença na Lua de Sangue.", "Vença na Lua de Sangue com Okami.", ...conditions, ...turboGoals.map((t) => t[1]), ...goals.map((t) => t[1]), ...ascGoals.map((t) => t[1]), ...stormGoals.map((t) => t[1])][i - 14] + "</p>" : ""}</div>${s.pendingAwards.includes(i) ? "<small>Pendente</small>" : s.awards[i] ? "<small>Pago</small>" : ""}${jade(20)}</div>`)).join("")}</div>`;
  } else if (page === "book") {
    title = "Grimório";
    content =
      identity(hinako) +
      "<b>" +
      hinako.title +
      "</b>" +
      ultimate(hinako) +
      skills
        .slice(0, 14)
        .map(
          (a, i) =>
            `<div class="row">${badge(hinako, i)}<div><small>${i < 6 ? "Ofensiva" : "Passiva"} · Melhor nível ${s.found[i]}/${max(i)}</small><br><b>${a}</b><p>${description(i, Math.max(1, s.found[i]))}</p>${i < 6 ? `<p class="gold">${s.evos[i] ? evo[i] + " · " + effects[i] : "Evolução selada"}<br>Nv. 8 + ${skills[recipes[i]]} + baú &nbsp; / &nbsp; Dano total ${s.damage[i]}</p>` : ""}</div>${i < 6 ? badge(hinako, i, { evolved: true, locked: !s.evos[i] }) : ""}</div>`,
        )
        .join("");
    content +=
      grimoire(s) +
      codex(s) +
      identity(moFeng) +
      ultimate(moFeng) +
      innate(moFeng) +
      moFeng.recipes
        .map(
          (p, i) =>
            `<div class="row">${badge(moFeng, i)}<div><b>${moFeng.skills[i]} · Nv. ${s.moFound[i]}/8</b><p>${moFeng.describe(i, Math.max(1, s.moFound[i]))} · Dano total ${s.moDamage[i]}</p><p class="gold">${moFeng.evo[i]} · Nv. 8 + ${items[i]} + baú · ${s.moEvos[i]} evoluções</p>${moFeng.effects[i]}</div>${badge(moFeng, i, { evolved: true })}</div><div class="row">${badge(moFeng, p)}<div><b>${items[i]} · ${s.moFound[p]}/5</b><p>${lore[i]} ${moFeng.describe(p, 1)}</p></div></div>`,
        )
        .join("") +
      `<p>Silêncio do Dragão · Dano total ${s.moDamage[6]}</p>` +
      identity(kimi) +
      ultimate(kimi) +
      innate(kimi) +
      `<p>Akane · Forma exclusiva da Ultimate. As duas consciências compartilham a build. A Ascensão converte raios em cortes e saltos em investidas. A velocidade do raio acelera o preparo da lâmina.</p>
<p>${s.awakenings} despertares · ${s.akaneSeconds} s como Akane · ${s.akaneKills} abates</p>` +
      kimi.recipes
        .map(
          (p, i) =>
            `<article class="storm-book"><h3>${kimi.evo[i]}</h3><p>Nv. 8 + ${kimi.skills[p]} + baú · ${s.kimiEvos[i]} evoluções</p>${[kimi, akane].map((h, r) => `<div class="row">${badge(h, i)}<div><b>${h.name} · ${h.skills[i]}</b><p>${h.describe(i, s.kimiFound[i] || 1)} · Dano total ${s.kimiDamage[i + 7 * r]}</p>${h.effects[i]}</div>${badge(h, i, { evolved: true })}</div>`).join("")}</article>`,
        )
        .join("") +
      [17, 18, 19, 20]
        .map(
          (i) =>
            `<div class="row">${badge(kimi, i)}<div><b>${kimi.skills[i]} · ${s.kimiFound[i]}/5</b><p>${memories[i - 17]} ${kimi.describe(i, 1)}</p></div></div>`,
        )
        .join("");
  } else {
    title = "Créditos";
    content = `<article class="center">${crest}<h3>Cherno Survivals</h3><small>Sankei — Blood Moon · Stability &amp; Clarity · 0.8.1</small><p>Universo e personagem da campanha de RPG Sankei.</p><p>Desenvolvimento, direção de arte e áudio procedural com Codex.<br>Ilustrações e sprites originais gerados com OpenAI Image Generation.</p><p>Phaser · Vite · Lucide · Cinzel · Spectral · Alegreya Sans</p><p>Hinako foi adaptada da ficha visual fornecida pelo criador de Sankei. Os encontros desta jornada não estabelecem o cânone da campanha.</p></article>`;
  }
  return panel(title, content);
}
export function creature(i: number, hidden = false) {
  return `<img class="monster ${hidden ? "hidden" : ""}" alt="" src="./assets/${i >= 8 ? "bosses/boss-" + (i - 8) * 3 : "enemies/" + (i < 4 ? "a" : "b") + "-" + (i % 4) * 4}.png">`;
}
export function options(s: Save) {
  const effects = {
    hitFlash: "Flash no inimigo",
    hitShake: "Tremida individual",
    recoil: "Recuo visual",
    hitFX: "Impactos animados",
    dissolve: "Desintegração",
    force: "Intensidade do impacto",
    cameraForce: "Tremor da câmera",
    fragments: "Partículas de morte",
    fxLimit: "Limite de impactos",
    flash: "Permitir flashes",
    shake: "Ativar tremor de tela",
  };
  const mixer = {
    ui: "Interface",
    skills: "Habilidades",
    hits: "Impactos",
    enemies: "Inimigos",
    ambient: "Ambiente",
    ultimates: "Ultimates",
    events: "Eventos especiais",
    muteBlur: "Silenciar fora de foco",
    master: "Volume geral",
    music: "Música",
    sound: "Efeitos sonoros",
  };
  const labels = {
    ...effects,
    ...mixer,

    quality: "Qualidade gráfica",
    density: "Partículas",

    numbers: "Números de dano",

    intensity: "Intensidade das habilidades",
    opacity: "Opacidade dos efeitos",
    fps: "Exibir FPS",
    hudMode: "HUD · Exibição",
    hudScale: "Escala da HUD",
    hudOpacity: "Opacidade dos painéis",
    hudStats: "Painel de atributos",
    hudCooldown: "Recargas nos ícones",
    hudTips: "Dicas em combate",
    hudKey: "Alternar HUD",
    ascNotices: "Avisos de ascensão automática",
  };
  const controls = (names: string[]) =>
    Object.entries(s.options)
      .filter(([k]) => names.includes(k))
      .map(
        ([k, v]) =>
          `<label>${labels[k as keyof typeof labels]}${["quality", "hudMode", "hudKey"].includes(k) ? `<select data-k="${k}">${(k === "hudMode" ? hudModes : k === "hudKey" ? keys : ["Baixo", "Médio", "Alto", "Ultra"]).map((n, i) => `<option value="${i}" ${i === v ? "selected" : ""}>${n}</option>`).join("")}</select>` : `<input data-k="${k}" type="${typeof v === "boolean" ? "checkbox" : "range"}" min="${k === "hudOpacity" ? 25 : k === "hudScale" ? 75 : k === "opacity" ? 20 : 0}" max="${k === "hudScale" ? 125 : 100}" value="${v}" ${v === true ? "checked" : ""}>${k === "hudScale" || k === "hudOpacity" ? `<span>${v}%</span>` : ""}`}</label>`,
      )
      .join("");
  return panel(
    "Configurações",
    `<div class="mixer-title"><h3>Feedback de Combate</h3>${["Reduzido", "Equilibrado", "Cinematográfico"].map((n, i) => btn("preset" + i, n)).join("")}</div>
  <div class="grid options">${controls(Object.keys(effects))}</div>
  <div class="mixer-title"><h3>Mixer de áudio</h3>${btn("audioDefaults", "Restaurar volumes")}</div>
  <div class="grid options">${controls(Object.keys(mixer))}</div>
  <div class="mixer-title"><h3>Jogo e interface</h3></div>
  <div class="grid options">${controls(Object.keys(labels).filter((k) => !(k in effects) && !(k in mixer)))}${btn("alias", "Apelido do ranking")} ${btn("full", "Tela cheia", "Maximize")}</div><div class="line">${btn("export", "Exportar save", "Download")}${btn("import", "Importar save", "Upload")}${btn("reset", "Redefinir progresso", "RotateCcw")}</div><input type="file" accept=".json" hidden>`,
  );
}
function evolutionHint(g: Run, i: number) {
  const skill = i < 6 ? i : g.hero.recipes.indexOf(i);
  if (skill < 0 || skill >= g.hero.recipes.length) return "";
  const partner = g.hero.recipes[skill];
  const name = g.aspect.evo[skill];
  if (g.evolved[skill]) return `<em>◆ ${name} · Evoluída</em>`;
  if (
    (g.banned.has(skill) && g.l[skill] < 8) ||
    (g.banned.has(partner) && !g.l[partner])
  )
    return `<em>${name} · Requisito banido</em>`;
  const level = g.l[skill] + Number(i === skill);
  const paired = !!g.l[partner] || i === partner;
  if (level >= 8 && paired)
    return `<em class="paired">◆ ${name} · Pronta para o baú</em>`;
  if (i === skill)
    return `<em class="${paired ? "paired" : ""}">Nv. 8 + ${g.aspect.skills[partner]}${paired ? " ✓" : ""} + baú</em>`;
  return `<em class="${g.l[skill] ? "paired" : ""}">${g.aspect.skills[skill]} · ${level}/8 + baú</em>`;
}

export function cards(g: Run, banning = false, target = -1) {
  if (g.asc.pending) return gateway();
  const n = Math.min(3, g.alternatives.length);
  const control = (
    act: string,
    label: string,
    desc: string,
    uses: number,
    ok = true,
  ) =>
    `<button data-act="${act}" ${uses && ok ? "" : "disabled"}><b>${label} · ${uses}</b><span>${desc}</span></button>`;
  const cancel = btn("banCancel", "Cancelar · Esc");
  if (target >= 0 && g.asc.picking) {
    const { i, key } = g.asc.offers[target];
    return `<div class="veil"><section class="narrow center exile">${badge(g.aspect, i, { run: g, evolved: g.evolved[i] })}<h3>Banir ${label(key)}?</h3><p>Somente ${itemName(g, i)} deixará de receber este bônus. As melhorias anteriores serão mantidas.</p>${btn("banConfirm", "Confirmar banimento", "Lock", "primary")} ${cancel}</section></div>`;
  }
  if (target >= 0) {
    const i = g.picks[target],
      lost = g.lostEvolution(target);
    return `<div class="veil"><section class="narrow center exile"><div class="ban-symbol">${badge(g.aspect, i, { run: g })}</div><h3>Banir ${g.aspect.skills[i]}?</h3><p>A carta será substituída agora e não voltará nesta jornada. Os níveis adquiridos serão mantidos.</p>${lost ? `<p class="gold">A evolução <b>${lost}</b> ficará indisponível.</p>` : ""}${btn("banConfirm", "Confirmar banimento", "Lock", "primary")} ${cancel}</section></div>`;
  }
  const controls = banning
    ? cancel
    : control(
        "reroll",
        "Atualizar",
        `Trocar ${n} de 3 cartas`,
        g.uses.reroll,
        n > 0,
      ) +
      control("passLevel", "Pular", "+25% de XP · +10% de vida", g.uses.skip) +
      control(
        "banSelect",
        "Banir",
        "Substituir uma carta",
        g.uses.ban,
        g.picks.some((_, j) => g.canBan(j)),
      );
  if (g.asc.picking) return ascCards(g, banning, controls);
  return `<div class="veil"><div class="choices"><small>Nível ${g.xp.level - g.xp.queue + 1} &nbsp; ◆ &nbsp; ${banning ? "Selecione uma carta para banir" : "Escolha uma bênção"}</small><h2>${banning ? "Banimento" : "Despertar Espiritual"}</h2><div class="cards">${g.picks.map((i, j) => `<button data-act="pick${j}" class="card" ${banning && !g.canBan(j) ? "disabled" : ""}><small>${i >= 14 && i <= 16 ? "Oferenda" : (i < 6 ? "Ofensiva" : "Passiva") + (g.l[i] ? "" : " · Nova")}</small>${badge(g.aspect, i, { run: g })}<b>${g.aspect.skills[i]}</b><strong>${i >= 14 && i <= 16 ? "Bônus" : "Nv. " + g.l[i] + " → " + (g.l[i] + 1)}</strong><p>${g.aspect.describe(i, g.l[i] + 1)}${g.s.mult && (g.storm ? i < 6 : g.arc ? i === 0 : g.fox ? [0, 4].includes(i) : [0, 1, 3].includes(i)) ? `<br><span class="gold">Multiplicidade · +${g.s.mult}</span>` : ""}</p>${evolutionHint(g, i)}<span class="estimate">${preview(g, i)}</span><kbd>${j + 1}</kbd></button>`).join("")}</div><div class="destiny">${controls}</div></div></div>`;
}
export function build(g: Run, detail = false) {
  return (
    ascLog(g) +
    g.l
      .map((l, i) =>
        l
          ? `<div class="row">${badge(g.aspect, i, { run: g, evolved: g.evolved[i], level: g.asc.level(g, i) })}<div><b>${g.evolved[i] ? g.aspect.evo[i] : g.aspect.skills[i]} · ${g.asc.level(g, i)}</b>${g.asc.ranks(i) ? `<p class="asc-summary">∞ ${g.asc.ranks(i)} · ${g.asc.summary(i)}</p>` : ""}${detail ? "<p>" + (g.evolved[i] ? g.aspect.effects[i] : g.aspect.describe(i, l)) + "</p>" : ""}</div>${i < 6 ? (g.storm ? '<strong class="dual-stats">' : "<strong>") + numberBR(g.damage[i]) + (g.storm ? "<small>Kimi " + numberBR(g.storm.damage[i]) + " · Akane " + numberBR(g.storm.damage[7 + i]) + "</small>" : "") + "</strong>" : ""}</div>`
          : "",
      )
      .join("") +
    (g.storm || g.mo || g.fox || g.arc
      ? `<div class="row">${badge(g.aspect, 0, { kind: "ultimate" })}<b>${g.aspect.special.name}</b><strong>${g.damage[6]}</strong></div>`
      : ultimate(g.aspect, detail)) +
    (detail ? innate(g.aspect) : "") +
    summary(g.arc)
  );
}
export function result(g: Run) {
  return panel(
    g.state === "win" ? "Santuário purificado" : "Jornada interrompida",
    `<div class="center">${identity(g.hero)}${g.storm ? `<p>Kimi · ${numberBR(g.storm.damage.slice(0, 7).reduce((a: number, b: number) => a + b, 0))} de dano &nbsp; ◆ &nbsp; Akane · ${numberBR(g.storm.damage.slice(7).reduce((a: number, b: number) => a + b, 0))} de dano<br>${g.forms} despertares · ${clock(g.storm.seconds)} como Akane · ${g.storm.kills} abates</p>` : ""}<small> ${g.tier.name} · ${g.mode} · ${g.debug ? "Teste sem registro" : g.state === "win" ? "Vitória" : "Derrota"}</small><h3>${clock(g.time)} &nbsp; · &nbsp; Nível ${g.xp.level}</h3><p>${g.kills} abates &nbsp; ◆ &nbsp; ${g.bosses} chefes &nbsp; ◆ &nbsp; ${numberBR(Math.floor(g.xp.total))} EXP &nbsp; ◆ &nbsp; ${numberBR(g.damage.reduce((a, b) => a + b, 0))} de dano · ${numberBR(Math.round(g.damage.reduce((a, b) => a + b, 0) / Math.max(g.time, 1)))} DPS &nbsp; ◆ &nbsp; ${g.debug ? "Laboratório" : jade(g.jade)}</p>${g.debug ? "" : `<p>Jornada ${g.jade - g.prizeJade} (base ${g.base} × ${numberBR(g.tier.jade)} + ${g.victory} de vitória, Prosperidade +${g.s.prosperity}% e fator ${g.turbo ? "50" : "100"}%) · Conquistas +${g.prizeJade} = &nbsp; ${jade(g.jade)}</p>`}
 ${g.state === "win" && !g.debug ? '<p class="gold">◆ Selo de conclusão · ' + g.tier.name + "</p>" : ""}${g.records.length ? "<p>Recordes · " + g.records.join(", ") + "</p>" : ""}${g.awards.length ? '<p class="gold">Conquistas · ' + g.awards.map((i) => achievements[i]).join(" • ") + "</p>" : ""}
 ${resultHall(g)} ${btn("start", "Nova partida", "RotateCcw", "primary")} ${btn("home", "Menu principal", "House")}</div><div class="grid">${build(g)}</div>`,
    g.state,
  );
}
