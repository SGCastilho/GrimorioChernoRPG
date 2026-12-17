import { roster } from "../entities/character";
import { tiers } from "../data/difficulty";
import { badge, face } from "../ui/collection";
import { lore } from "../data/vaelan";
import { known } from "../systems/progress";
import { label } from "../systems/ascension";
import { clock } from "../ui/art";
import {
  record,
  score,
  submit,
  rpc,
  summary,
  nickname,
  configured,
} from "./client";
import "./style.css";

const esc = (v) =>
  String(v).replace(/[<>"&']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const num = (v) => BigInt(v).toLocaleString("pt-BR");
const titles = {
  score: "Pontuação",
  kills: "Eliminações",
  damage: "Dano total",
  dps: "DPS",
  level: "Nível",
  ascensions: "Ascensões",
  skill: "Maior habilidade",
};
const groups = { free: "Livre", competitive: "Competitivo" };
const msg = (e) =>
  ({
    nickname:
      "Use de 3 a 24 letras, números, espaços, pontos, hífens ou sublinhados. Evite termos ofensivos.",
    blocked: "Envios suspensos pela moderação.",
    rate_limit: "Muitas tentativas. Aguarde um minuto.",
    expired: "Sessão expirada. O resultado local foi preservado.",
    duplicate: "Esta sessão já foi encerrada.",
  })[e.message] ||
  (!configured
    ? "Ranking ainda não configurado. Suas jornadas continuam disponíveis localmente."
    : e.message === "offline" || e instanceof TypeError
      ? "Conexão indisponível. Verifique a rede e tente novamente."
      : "Não foi possível validar os dados desta jornada.");
const popup = () => {
  document.querySelector(".hall")?.close();
  const d = document.createElement("dialog");
  d.className = "hall";
  document.body.append(d);
  d.addEventListener("close", () => d.remove(), { once: true });
  d.showModal();
  return d;
};
const head = (title, subtitle) =>
  `<header><button class="exit">← Voltar</button><div><h2>${title}</h2><p>${subtitle}</p></div><span></span></header>`;
const opts = (name, values, current) =>
  `<select aria-label="${name}" data-filter="${name}">${Object.entries(values)
    .map(
      ([v, t]) =>
        `<option value="${v}" ${String(current) === v ? "selected" : ""}>${t}</option>`,
    )
    .join("")}</select>`;
const heroOf = (r) => roster.find((h) => h.id === r.hero);
const hidden = (r, save) =>
  !heroOf(r) || !known(save, roster.indexOf(heroOf(r)));
const identify = (r, save) =>
  hidden(r, save)
    ? "<i>?</i> Sobrevivente secreto"
    : face(heroOf(r)) + heroOf(r).name;
function inspect(d, r, save, back) {
  const h = heroOf(r),
    b = r.summary.build,
    levels = [],
    evolved = [];
  if (h)
    h.ids.forEach((key, i) => {
      levels[i] = b.items[key]?.base || 0;
      evolved[i] = !!b.items[key]?.evolved;
    });
  const item = ([key, o]) => {
    const i = h.ids.indexOf(key);
    if (i === -1) return `<article>${esc(key)} · Nv. ${num(o.base)}</article>`;
    const mods = Object.entries(o.mods);
    return `<article>${badge(h, i, { evolved: o.evolved, run: { l: levels, evolved, banned: new Set() } })}<div><b>${o.evolved ? h.evo[i] : h.skills[i]}</b> · Nv. ${o.base}${mods.length ? " + " + num(mods.reduce((v, [, n]) => v + n, 0)) : ""}<p>${mods
      .map(([k, n]) => {
        try {
          return esc(label(k, n));
        } catch {
          return esc(k) + " " + num(n);
        }
      })
      .join(" · ")}</p></div></article>`;
  };
  d.innerHTML =
    head(
      esc(r.nickname),
      `${groups[r.category]} · ${tiers[r.tier].name} · ${r.mode === "turbo" ? "Turbo" : "Normal"} · ${r.victory ? "Vitória" : "Derrota"}`,
    ) +
    `<div class="hall-detail"><h3>${identify(r, save)} · ${clock(r.summary.ms / 1000)}</h3>
 <div class="hall-stats">${Object.entries({
   ...titles,
   equipment: "Maior equipamento",
 })
   .map(([k, v]) => `<span>${v}<b>${num(r[k])}</b></span>`)
   .join("")}</div>
 <p>${num(r.summary.revivals)} ressurreições · ${num(r.summary.jade)} de jade · ${num(b.forms)} transformações · ${r.ascended ? "Com Ascensão" : "Convencional"} · v${esc(r.version)}</p>
 ${
   hidden(r, save)
     ? "Desbloqueie esta personagem para consultar as artes."
     : `<div class="hall-items">${Object.entries(b.items)
         .sort(([a], [b]) => h.ids.indexOf(a) - h.ids.indexOf(b))
         .map(item)
         .join("")}</div>
 ${b.knowledge
   .map((x, i) => (x ? lore[i][1] + " × " + x : ""))
   .filter(Boolean)
   .join(" · ")}
 ${r.hero === "kimi" ? num(b.redKills) + " eliminações durante Akane" : ""}`
 }</div>`;
  d.querySelector(".exit").onclick = back;
}
export function openBoard(save, category = "free") {
  const d = popup(),
    q = { category, sort: "score", period: "all", page: 0 };
  let request = 0;
  function draw() {
    const seq = ++request;
    d.innerHTML =
      head(
        "Salão dos Sobreviventes",
        "Que seus feitos jamais sejam esquecidos.",
      ) +
      `<div class="hall-filter">${[
        ["sort", titles],
        ["category", groups],
        [
          "hero",
          {
            "": "Personagens",
            ...Object.fromEntries(
              roster
                .filter((_, i) => known(save, i))
                .map((h) => [h.id, h.name]),
            ),
          },
        ],
        [
          "tier",
          Object.fromEntries([
            ["", "Dificuldade"],
            ...tiers.map((t) => [t.id, t.name]),
          ]),
        ],
        ["map", { "": "Cenários", santuario: "Santuário da Lua Carmesim" }],
        ["mode", { "": "Modos", normal: "Normal", turbo: "Turbo" }],
        [
          "ascended",
          { "": "Progressão", true: "Com Ascensão", false: "Convencional" },
        ],
        ["victory", { "": "Resultados", true: "Vitória", false: "Derrota" }],
        ["period", { all: "Geral", month: "Este mês", week: "Esta semana" }],
      ]
        .map(([k, v]) => opts(k, v, q[k] ?? ""))
        .join("")}<button id="reloadHall">Atualizar</button></div>
 <div class="hall-content" aria-live="polite">Buscando resultados…</div><div class="hall-foot">Sankei · Temporada 1 · Validação básica</div>`;
    const box = d.querySelector(".hall-content"),
      foot = d.querySelector(".hall-foot");
    d.querySelector(".exit").onclick = () => d.close();
    d.querySelector("#reloadHall").onclick = draw;
    for (const el of d.querySelectorAll("select"))
      el.onchange = () => {
        if (el.value) q[el.dataset.filter] = el.value;
        else delete q[el.dataset.filter];
        q.page = 0;
        draw();
      };
    rpc("board", { ...q })
      .then(({ rows, best, total }) => {
        if (seq !== request || !d.open) return;
        const by = q.sort,
          header = `<div class="standing legend"><span>Pos.</span><span>Sobrevivente</span><span>${titles[by]}</span><span>Abates</span><span>Tempo</span><span>Nível</span><span>Asc.</span><span>Resultado</span></div>`;
        box.innerHTML = rows.length
          ? header +
            rows
              .map(
                (r) =>
                  `<button class="standing ${r.mine ? "mine" : ""}" data-pos="${r.pos}"><b>${num(r.pos)}º</b><span>${hidden(r, save) ? "<i>?</i>" : face(heroOf(r))}<span>${esc(r.nickname)}<small>${hidden(r, save) ? "Secreto" : heroOf(r).name} · ${tiers[r.tier].name} · ${r.mode === "turbo" ? "Turbo" : "Normal"}</small></span></span><b>${num(r[by])}${by === "score" ? "" : `<small>${num(r.score)} pts</small>`}</b><span>${num(r.kills)}</span><span>${clock(r.summary.ms / 1000)}</span><span>${num(r.level)}</span><span>${num(r.ascensions)}</span><span>${r.victory ? "Vitória" : "Derrota"}</span></button>`,
              )
              .join("")
          : "Nenhum resultado nesta seleção.";
        box
          .querySelectorAll("button")
          .forEach(
            (el, i) => (el.onclick = () => inspect(d, rows[i], save, draw)),
          );
        foot.innerHTML = `<span>Sankei · Temporada 1 · Validação básica</span><button id="personal" ${best ? "" : "disabled"}>Meu recorde · ${best ? num(best.pos) + "º · " + num(best[by]) : "—"}</button><button id="prior" ${q.page ? "" : "disabled"}>Anterior</button> ${q.page + 1} / ${Math.max(1, Math.ceil(total / 10))} <button id="more" ${q.page * 10 + 10 >= total ? "disabled" : ""}>Próxima</button>`;
        foot.querySelector("#personal").onclick = () =>
          inspect(d, best, save, draw);
        foot.querySelector("#prior").onclick = () => {
          q.page--;
          draw();
        };
        foot.querySelector("#more").onclick = () => {
          q.page++;
          draw();
        };
      })
      .catch((e) => (box.textContent = msg(e)));
  }
  draw();
}
export function resultHall(g) {
  const state = record(g);
  const points = score(state?.summary ?? summary(g));
  return `<div id="hall-result"><b>${num(points)} pontos</b> · ${state ? "Recorde local anterior " + num(state.previous) + (points > state.previous ? " · Novo recorde!" : "") : "Teste local"}<div id="receipt"></div><button data-act="board">Consultar ranking</button> <button data-act="alias">Alterar apelido</button></div>`;
}
export function receipt(g) {
  const box = document.querySelector("#receipt"),
    state = record(g);
  if (!box || !state) return;
  box.textContent = "Verificando sessão…";
  state.ready.then(() => {
    const r = state.receipt;
    box.innerHTML =
      groups[state.config.category] +
      " · " +
      (r
        ? `${r.status === "visible" ? num(r.position) + "º lugar geral · Registrado" : r.status === "review" ? "Em revisão" : "Indisponível"} · ${new Date(r.date).toLocaleDateString("pt-BR")}`
        : state.local
          ? "Jornada local · sem sessão online válida"
          : '<button data-act="register" class="primary">Registrar no Ranking</button>');
  });
}
export async function openName(g, success) {
  const d = popup();
  d.classList.add("enroll");
  d.innerHTML =
    head(
      g ? "Registre sua lenda" : "Nome do sobrevivente",
      "Seu nome será lembrado entre os sobreviventes.",
    ) +
    `<form><label>Nome do sobrevivente<input maxlength="24" autocomplete="nickname" required></label><p>Use de 3 a 24 caracteres. O apelido e a jornada enviada serão públicos. Limpar os dados deste navegador pode encerrar o acesso à sua identidade anônima. Ela não é transferida entre dispositivos.</p><p role="alert"></p><button class="primary" disabled>${g ? "Registrar resultado" : "Salvar apelido"}</button> <button type="button">Agora não</button></form>`;
  const input = d.querySelector("input"),
    send = d.querySelector(".primary"),
    err = d.querySelector("[role=alert]");
  d.querySelector(".exit").onclick = d.querySelector("[type=button]").onclick =
    () => d.close();
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const name = nickname(input.value);
    if (!name) {
      err.textContent = msg(Error("nickname"));
      return;
    }
    if (send.disabled) return;
    send.disabled = true;
    err.textContent = "Enviando…";
    try {
      await rpc("rename", { name });
      if (g) {
        await submit(g);
        receipt(g);
      }
      d.close();
      success();
    } catch (e) {
      err.textContent = msg(e);
    } finally {
      send.disabled = false;
    }
  };
  try {
    const p = await rpc("profile");
    input.value = p.nickname || "";
    input.focus();
    send.disabled = false;
  } catch (e) {
    err.textContent = msg(e);
  }
}
