import { numberBR } from "./number";
import { paths, rules, label, itemName } from "../systems/ascension";
import { projection } from "./telemetry";
import { badge } from "./collection";
const pathIcon = (p) =>
  `<img alt="" class="path-icon" src="./assets/shared/icons/asc-${p.id}.png">`;
function frame(body, kind, title, text) {
  return `<div class="veil transcend"><div class="choices ${kind}">
 <div class="aureole" aria-hidden="true">∞</div><h2>${title}</h2>
 <p class="motto">${text}</p>${body}</div></div>`;
}
export function gateway() {
  const cards = paths.map(
    (p, i) =>
      `<button class="card ${p.id}" data-act="pick${i}"><small>${p.subtitle}</small>${pathIcon(p)}<b>${p.name}</b><p>${p.desc}</p><kbd>${i + 1}</kbd></button>`,
  );
  return frame(
    `<div class="cards">${cards.join("")}</div><p class="way-hint">Você pode trocar de caminho no menu de pausa.</p>`,
    "gateway",
    "Ascensão Ilimitada",
    "Você alcançou os limites do seu poder. Mas até mesmo os limites podem ser transcendidos.",
  );
}
export function switcher(g) {
  if (!g.asc.unlocked || g.asc.pending) return "";
  return `<div class="path-switch"><h3>Progressão de Endgame</h3>${paths.map((p, i) => `<button data-act="path${i}" aria-pressed="${p.id === g.asc.mode}">${pathIcon(p)}${p.name}</button>`).join("")}<p>Vale a partir do próximo nível. As melhorias ficam com você.</p></div>`;
}
export function ascCards(g, banning, controls) {
  const cards = g.asc.offers.map(({ i, key }, j) => {
    const r = rules[key],
      lv = g.asc.level(g, i);
    return `<button class="card manual" data-act="pick${j}" ${banning && !g.canBan(j) ? "disabled" : ""}><small class="weight-${r.weight}">${r.weight === 1 ? "Rara" : r.weight === 4 ? "Incomum" : "Comum"} · ${i < 6 ? "Arte" : "Equipamento"}</small>
 ${badge(g.aspect, i, { run: g, evolved: g.evolved[i] })}<b>${itemName(g, i)}</b>
 <strong>Nv. ${lv} → ${lv + 1}</strong>
 <p>${label(key)}</p><span class="estimate">${projection(g, { i, key })}</span><kbd>${j + 1}</kbd></button>`;
  });
  return frame(
    `<div class="cards" style="--count:${cards.length}">${cards.join("")}</div><div class="destiny">${controls}</div>`,
    "asc-manual",
    banning ? "Banimento" : "Ascensão Ilimitada",
    banning
      ? "Escolha o bônus que deseja banir apenas deste item."
      : "Transcenda seus limites.",
  );
}
export function ascLog(g) {
  const a = g.asc;
  if (!a.unlocked) return "";
  return `<article class="asc-log"><small>∞ Histórico de ascensões</small><h3>${paths.find((p) => p.id === a.mode)?.name}</h3>
 <p>${a.total} ascensões · ${a.manual} manuais · ${a.auto} automáticas</p>
 <p>Maior nível · Arte ${a.peak(g)} · Equipamento ${a.peak(g, true)}</p></article>`;
}
export function notice(g) {
  const { i, key, n, rank } = g.asc.notice;
  return `${badge(g.aspect, i, { run: g, evolved: g.evolved[i] })}<div><small>Ascensão${n > 1 ? " ×" + n : ""}</small><b>${itemName(g, i)} · Nv. ${numberBR(rank)}</b><span>${label(key)}</span></div>`;
}
