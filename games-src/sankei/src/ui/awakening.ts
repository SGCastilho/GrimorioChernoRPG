import { tiers, recordKey } from "../data/difficulty";
import { roster, okami, stats } from "../entities/character";
import { foxen } from "../data/spirits";
import { known } from "../systems/progress";
import type { Save } from "../storage/save";
import { btn, clock, petals, icon } from "./art";
import { panel, attributes } from "./templates";
const art = (file: string, cl = "") =>
  `<img class="${cl}" src="./assets/awakening/${file}" alt="">`;
import { badge, artwork, identity, innate } from "./collection";
const seal = (i: number) => art("seals-" + i + ".png", "seal");
export function secret(i: number) {
  return panel(
    "Segredo do santuário",
    `<div class="center secret"><div class="unknown">${seal(5)}<img alt="" src="${artwork(roster[i], "secret-silhouette")}"><b>?</b></div><h3>???</h3><small>Personagem desconhecida</small><p>Existem espíritos que respondem apenas àqueles que conhecem o segredo.</p><input type="password" id="code" placeholder="Código secreto" aria-label="Código secreto" autocomplete="off" autocapitalize="off" spellcheck="false"><p id="silence" role="alert"></p>${btn("reveal", "Revelar segredo", "Sparkles", "primary")}</div>`,
    "narrow",
  );
}
export function ritual(s: Save, i: number) {
  const c = roster[i],
    r = c.secret!;
  return `<div class="${r.animation} ${s.options.flash ? "" : "quiet"}" style="--light:${s.options.intensity / 100}"><div class="ritual">${seal(5)}<img class="shade" alt="" src="${artwork(c, "secret-silhouette")}"><img class="vision" alt="" src="${artwork(c)}"></div>${petals(Math.floor(s.options.density * 0.55))}${Array.from({ length: Math.floor(s.options.density * 0.14) }, (_, j) => `<i style="left:${j % 2 ? 88 : 8}%;animation-delay:${j * 0.12}s"></i>`).join("")}<div class="announcement"><small>PERSONAGEM DESBLOQUEADA</small><h2>${c.name.toUpperCase()}</h2><b>${c.title}</b></div>${btn("skip", "Pular", "ChevronRight")}</div>`;
}
export function difficulty(
  s: Save,
  id: number,
  index: number,
  details = false,
  turbo = false,
  competitive = false,
) {
  const q = tiers[index];
  if (details)
    return panel(
      q.name,
      `<article class="center">${seal(index)}<h3>${q.trait}</h3><p>${["Padrões básicos e leques menores.", "Padrões completos. Cuidado com os círculos carmesins.", "Os chefes combinam marcas no solo com seus golpes.", "Chefes encadeiam investidas e mudam de fase.", "Presságio, Ascensão, Eclipse e Lua Carmesim. A cada " + (turbo ? "dois minutos e meio" : "cinco minutos") + " a corrupção avança. Chefes chamam reforços."][index]}</p></article><div class="attrs">${Object.entries(
        {
          "Vida inimiga": q.hp,
          "Dano inimigo": q.damage,
          Velocidade: q.speed,
          "Fluxo da horda": q.spawn,
          Elites: q.elite,
          Crescimento: q.growth,
          "Vida dos chefes": q.bossHP,
          "Dano dos chefes": q.bossDamage,
          "Cadência dos chefes": q.frequency,
          Cura: q.heal,
          Jade: q.jade * (turbo ? 0.5 : 1),
          "Tempo de aviso": q.warning,
        },
      )
        .map(
          ([name, v]) =>
            `<div>${name}<strong>${v.toLocaleString("pt-BR")}×</strong></div>`,
        )
        .join(
          "",
        )}</div><p>Até ${q.cap} criaturas comuns · até ${q.affixes} afixo(s) por elite · eventos a cada ${q.event / (turbo ? 2 : 1)} s após o primeiro cerco.</p>`,
      "modifiers",
    );
  return panel(
    "Escolha de dificuldade",
    `<div class="center"><small>${roster[id].name} &nbsp; ◆ &nbsp; SANTUÁRIO DA LUA CARMESIM</small></div><div class="hall-setting"><button aria-pressed="${competitive}" data-act="competition">${competitive ? "Competitivo · sem bênçãos" : "Livre · bênçãos permitidas"}</button> Alterar categoria antes da jornada · Validação básica</div><div class="path-tabs modes">${["Normal", "Turbo"].map((m, i) => `<button data-act="mode${i}" aria-pressed="${turbo === !!i}">${icon(i ? "Wind" : "Timer")}<b>${m}</b> · Chefe aos ${i ? 10 : 20} min · ${i ? 50 : 100}% de jade</button>`).join("")}</div><div class="tiers">${tiers
      .map((d, k) => {
        const r = s.records[recordKey(roster[id].id, k, undefined, turbo)];
        return `<button data-act="tier${k}" class="rank" style="--hue:${d.color}" aria-pressed="${index === k}"><small>${d.subtitle}</small>${seal(k)}<b>${d.name}</b><em>${d.quote}</em><span>${d.trait}</span><strong>${(d.jade * (turbo ? 0.5 : 1)).toLocaleString("pt-BR", { minimumFractionDigits: 2 }).replace(".", ",")}× Jade</strong><span>${r?.wins ? "✦ Concluído" : "Recorde"} · ${r ? clock(r.time) : "—"}</span><small>${index === k ? "◆ Selecionada" : k === 1 ? "Recomendada" : "◇"}</small></button>`;
      })
      .join(
        "",
      )}</div><div class="center"><p style="color:${q.color}">${q.name} &nbsp; · &nbsp; Vida ${q.hp.toLocaleString("pt-BR")}× &nbsp; / &nbsp; Dano ${q.damage.toLocaleString("pt-BR")}× &nbsp; / &nbsp; Hordas ${q.spawn.toLocaleString("pt-BR")}×</p>${btn("details", "Modificadores", "ScrollText")} ${btn("start", "Iniciar partida", "Torii", "primary")}</div>`,
    "trials",
  );
}
export function records(
  s: Save,
  f: { hero: number; tier: number; turbo: boolean },
) {
  const selectors = (
    kind: string,
    items: string[],
    active: number,
    start = 0,
  ) =>
    '<div class="path-tabs">' +
    items
      .map((n, i) =>
        n
          ? '<button data-act="filter:' +
            kind +
            ":" +
            (i + start) +
            '" aria-pressed="' +
            (active === i + start) +
            '">' +
            n +
            "</button>"
          : "",
      )
      .join("") +
    "</div>";
  return panel(
    "Recordes",
    `<small>SANTUÁRIO DA LUA CARMESIM</small><p>∞ ${s.totalAscensions} ascensões · Melhor jornada ${s.bestAscensions} · Maior nível de item ${s.highestItem}</p>` +
      selectors("mode", ["Normal", "Turbo"], +f.turbo) +
      selectors(
        "hero",
        ["Todos", ...roster.map((h, i) => (known(s, i) ? h.name : ""))],
        f.hero,
        -1,
      ) +
      selectors("tier", ["Todas", ...tiers.map((t) => t.name)], f.tier, -1) +
      roster
        .map((c, i) =>
          !known(s, i) || (f.hero >= 0 && f.hero !== i)
            ? ""
            : `${identity(c)}${tiers
                .map((d) => {
                  if (f.tier >= 0 && d.id !== f.tier) return "";
                  const r =
                    s.records[recordKey(c.id, d.id, undefined, f.turbo)];
                  return `<div class="row">${seal(d.id)}<div><b style="color:${d.color}">${d.name} ${r?.wins ? "◆ Concluída" : ""}</b><p>${r ? `Partidas ${r.runs} · Vitórias ${r.wins} · Derrotas ${r.losses} · Melhor pontuação ${r.score}${r.scoreWithAscension ? " ∞" : ""}${r.ascendedRuns ? "<br>Com ascensão · " + r.ascendedRuns + " jornadas · máximo " + r.bestAscensions : ""}<br>${clock(r.time)} · Nv. ${r.level} · ${r.kills} abates · ${r.damage} de dano${r.first ? " · 1ª vitória em " + new Date(r.first).toLocaleDateString("pt-BR") : ""}` : "Sem registro"}</p></div></div>`;
                })
                .join("")}`,
        )
        .join("") +
      (!f.turbo && f.hero < 0 && f.tier < 0 && (s.legacy.runs || s.legacy.time)
        ? `<h3>Versão anterior</h3><p>${s.legacy.runs} partidas · ${s.legacy.wins} vitórias · ${clock(s.legacy.time)} · Nv. ${s.legacy.level} · ${s.legacy.kills} abates</p>`
        : ""),
  );
}
export function grimoire(s: Save) {
  if (!known(s, 1)) return "";
  return `${identity(okami)}<b>${okami.title}</b><p>Kitsune que combina fogo e vento com um leque espiritual. O nível 4 desperta o azul, o nível 8 acende o rosa e cada evolução mistura as três cores.</p>${attributes(stats(s.bless, [1, ...Array(13).fill(0)], false, okami))}<p>Sorte +10% · Velocidade dos projéteis +15% · Recarga base −10%</p>${innate(okami)}<div class="row">${badge(okami, 0, { kind: "ultimate" })}<div><b>Foxen Spirit</b><p>${foxen} Dano total ${s.foxDamage[6]}</p></div></div>${okami.evo.map((e, i) => `<div class="row">${badge(okami, i)}<div><b>${okami.skills[i]} • ${s.foxFound[i]}/8</b><p>${okami.describe(i, s.foxFound[i] || 1)} Dano total ${s.foxDamage[i]}</p><p class="gold">Nv. 8 + ${okami.skills[okami.recipes[i]]} + baú → ${e} (${s.foxEvos[i]})</p>${okami.effects[i]}</div>${badge(okami, i, { evolved: true })}</div>`).join("")}${btn("records", "Ver recordes", "Trophy")}`;
}
