import { lore, potion, elements, categories } from "../data/vaelan";
import { vaelan } from "../entities/character";
import { badge, identity, innate, ultimate } from "./collection";
import { btn } from "./art";
export const symbol = (name, alt = "") =>
  `<img class="glyph" src="./assets/characters/vaelan/icons/vaelan-${name}-icon.png" alt="${alt}">`;
export function assimilation(a) {
  return `<div class="veil manuscript"><article role="dialog" aria-labelledby="study">
 ${symbol("acumulado")}<small>Conhecimento ${a.count + 1} de 5 &nbsp; ◆ &nbsp; ${a.essence} essências</small>
 <h2 id="study">Assimilação Arcana</h2><p>O Pincel jamais sacia sua fome por conhecimento.</p>
 <div class="folios">${a.choices
   .map((i, j) => {
     const [id, title, el, gain, text] = lore[i];
     return `<button data-act="learn${j}"><small>◆ &nbsp; ${el} &nbsp; ◆</small>
  ${symbol(id)}<b>Conhecimento ${title}</b><strong>${gain}</strong><span>${text}</span>
  <em>Acúmulos &nbsp; ${a.stacks[i]} → ${a.stacks[i] + 1}</em><kbd>${j + 1}</kbd></button>`;
   })
   .join("")}</div></article></div>`;
}
export function summary(a) {
  if (!a) return "";
  return `<div class="sage-summary"><b>Assimilação Arcana · ${a.count}/5</b>
 <p>${a.essence} essências · ${a.resonant} inimigos ressonantes · ${a.echoes} conjurações adicionais (${a.extraDamage} de dano)</p>
 ${lore.map(([id, name, , gain], i) => (a.stacks[i] ? `<div class="row">${symbol(id)}<span>${name} × ${a.stacks[i]} · ${gain} por acúmulo</span></div>` : "")).join("")}</div>`;
}
export function codex(s) {
  return `${identity(vaelan)}<b>${vaelan.title} · Academia de Yuno</b>
 <p>Tigre antropomórfico · 2,40 m · Mago elemental e caligromante da Academia de Yuno. O Pincel Carbonizado registra no Grimório Arcano as essências dos inimigos. Aos 8, 20, 36, 56 e 80 pontos, escolha um conhecimento válido até o fim da jornada.</p>
 ${innate(vaelan)}${ultimate(vaelan)}
 <p>A ruptura causa 300 de dano base, repele e dissipa guardas. +30% de dano, +35% de área e −20% de recarga. Dano da ruptura · ${s.sageDamage[6]}.</p>
 <p>${s.resonance} inimigos ressonantes · ${s.echoes} conjurações adicionais · ${s.echoDamage} de dano adicional</p>
 <h3>Magias e terrenos</h3><p>A lava acompanha Vaelan e aumenta seu dano, sua resistência e sua velocidade de ataque. Os selos permanecem no chão, prendem e tornam os alvos vulneráveis. Aproxime os inimigos dos fios e combine elementos antes de rasurar as proteções.</p>
 ${vaelan.evo.map((ev, i) => `<div class="row">${badge(vaelan, i)}<div><small>${elements[i]} · ${categories[i]} · ${s.sageFound[i]}/8</small><br><b>${vaelan.skills[i]}</b><p>${vaelan.describe(i, s.sageFound[i] || 1)} · Dano total ${s.sageDamage[i]}</p><p class="gold">Nv. 8 + ${vaelan.skills[vaelan.recipes[i]]} + baú → ${ev} · ${s.sageEvos[i]}</p>${vaelan.effects[i]}</div>${badge(vaelan, i, { evolved: true, locked: !s.sageEvos[i] })}</div>`).join("")}
 <h3>Conhecimentos</h3><div class="grid">${lore.map(([id, title, , gain], i) => `<div class="row">${symbol(id)}<div><b>${title} · ${s.knowledge[i]}</b><p>${gain}</p></div></div>`).join("")}</div>
 <h3>Consumíveis raros</h3><div class="row">${s.potions ? symbol("pocao") : "◆"}<div><b>${s.potions ? potion : "Poção desconhecida"}</b>
 <p>${s.potions ? `Nem todo conhecimento arcano possui uma origem que merece ser investigada. Recupera 50% da vida máxima, remove a teia e protege por 2 s. Coletas · ${s.potions}` : "Derrote elites para encontrar este consumível."}</p></div></div>${btn("records", "Ver recordes", "Trophy")}`;
}
