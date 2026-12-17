import { bonus } from "../data/meta";
import { roster, stats } from "../entities/character";
import { icon, petals } from "./art";
import { known } from "../systems/progress";
import { ids, evoIds } from "../data/vaelan";
const hinakoArt = {
    race: "Meio-yōkai",
    role: "Exorcista",
    bio: "Entre os vivos e os espíritos, Hinako protege o santuário com os selos de Inari. A máscara de kitsune concentra seu poder.",
    initial: "Talismãs perseguem os inimigos próximos.",
    ultimate:
      "A máscara amplifica dano, alcance e velocidade e reduz a recarga por 10 s.",
    alternate: "masked",
    skills: [
      "ofuda",
      "kitsunebi",
      "barreira",
      "sakura",
      "exorcismo",
      "julgamento",
    ],
    evolutions: [
      "mandamento-celestial",
      "cortejo",
      "santuario",
      "mil-petalas",
      "requiem",
      "decreto",
    ],
    talents: [],
    special: "manifestacao-yokai",
  },
  okamiArt = {
    race: "Kitsune",
    role: "Feiticeira espiritual",
    bio: "Um gesto do leque desperta o vento. Outro espalha as chamas entre os yōkai.",
    initial: "Dispara fogo espiritual em linha reta.",
    ultimate:
      "A Kyūbi explode e repele os inimigos. Por 12 s, +50% de frequência, +25% de velocidade e +15% de dano.",
    alternate: "",
    skills: [
      "spirit-flame",
      "spirit-wind",
      "spirit-flash",
      "spirit-blast",
      "spirit-meteor",
      "spirit-blow",
    ],
    evolutions: [
      "ninefold-flame",
      "celestial-gale",
      "spirit-nova",
      "eternal-sanctuary",
      "starfall",
      "divine-tempest",
    ],
    talents: ["spirit-conduit", "graceful-steps", "nine-tailed-blessing"],
    special: "foxen-spirit",
  },
  shared = [
    "magatama",
    "rosario",
    "leque",
    "sino",
    "manto",
    "sandalias",
    "perola",
    "amuleto",
    "cura",
    "jade",
    "fervor",
    "bau",
  ];
import { arts, ascended, gear } from "../data/wanderer";
const profiles = {
  mo_feng: {
    race: "Drackal · 1,91 m",
    role: "Espadachim Arcano",
    bio: "墨风 · Exilado do clã Fengzhao, o errante busca redenção. De olhos fechados, percebe cada presença pelo movimento da energia.",
    initial: "Corta em arco e repele os inimigos próximos.",
    ultimate:
      "Um dragão espectral acompanha o corte circular. Por 12 s, +35% de frequência, +20% de movimento e dano e +1 de Multiplicidade.",
    alternate: "",
    skills: arts,
    evolutions: ascended,
    talents: ["percepcao", "disciplina", "memoria"],
    special: "silencio",
  },
  hinako: hinakoArt,
  okami: okamiArt,
  shared,
  vaelan: {
    race: "Tigre antropomórfico",
    role: "Mago e caligromante",
    bio: "Com o Pincel Carbonizado, Vaelan assimila segredos dos inimigos e reescreve a magia ao seu redor.",
    initial: "Atravessa inimigos em linha reta e queima por 3 s.",
    ultimate:
      "Ruptura de tinta e ouro. Por 15 s, há 35% de chance de repetir a conjuração completa com metade do dano.",
    alternate: "",
    skills: ids,
    evolutions: evoIds,
    talents: ["acumulado", "ressonancia", "vinculo"],
    special: "proibida",
  },
};
const profile = (hero) => profiles[hero.id];
const base = (hero) => `./assets/characters/${hero.id}/`,
  portraitPath = (hero, masked = false) =>
    base(hero) + `portraits/${hero.id}-${masked ? "masked-" : ""}portrait.webp`,
  artwork = (hero, variant = "selection-halfbody") =>
    base(hero) + `artwork/${hero.id}-${variant}.webp`;
function face(hero, avatar = false) {
  return `<img class="profile-photo${avatar ? " face" : ""}" ${avatar ? 'id="avatar" data-form="miko"' : ""} alt="${hero.name}" src="${portraitPath(hero)}">`;
}
const identity = (hero) =>
  `<div class="identity">${face(hero)}<h3>${hero.name}</h3></div>`;
function badge(hero, index, options = {}) {
  const { evolved, locked, level, kind, size, selected, cooldown } = options,
    art = profile(hero),
    common = !kind && index >= 6 && (index < 17 || hero.id !== "mo_feng"),
    id =
      kind === "talent"
        ? art.talents[index]
        : kind === "ultimate"
          ? art.special
          : common
            ? profiles.shared[index - 6]
            : evolved
              ? art.evolutions[index]
              : index >= 17
                ? gear[index - 17]
                : art.skills[index],
    label =
      (locked
        ? "Evolução selada"
        : kind === "talent"
          ? hero.talents[index][0]
          : kind === "ultimate"
            ? hero.special.name
            : evolved
              ? hero.evo[index]
              : (hero.skills[index] ?? "Baú")) +
      (level ? " · Nv. " + level : ""),
    src =
      (common
        ? "./assets/shared/icons/"
        : base(hero) + "icons/" + hero.id + "-") +
      id +
      "-icon.png";
  return `<span role="img" class="ico ${kind || (evolved ? "evolution" : common ? "shared" : "offense")}${selected ? " selected" : ""}${locked ? " sealed" : ""}" aria-label="${label}" title="${kind === "talent" ? hero.talents[index].join(" · ") : label}" ${size ? 'style="width:' + size + "px;height:" + size + 'px"' : ""}>${locked ? icon("Lock") : `<img src="${src}" alt="">`}${cooldown == null ? "" : `<i class="cooldown" style="--remaining:${cooldown}%"></i>`}${locked ? "" : evolved && !level ? '<b aria-label="Evoluída">◆</b>' : level ? `<b>${level}</b>` : ""}</span>`;
}
function ultimate(hero, detail = true) {
  return `<div class="power">${badge(hero, 0, { kind: "ultimate" })}<div><small>Ultimate &nbsp; · &nbsp; Espaço</small><b>${hero.special.name}</b>${detail ? `<p>${profile(hero).ultimate}</p>` : ""}</div></div>`;
}
function innate(hero) {
  return hero.talents.length
    ? `<small class="rule">Talentos inatos</small><div class="innate">${hero.talents.map(([name, description], i) => `<div>${badge(hero, i, { kind: "talent" })}<div><b>${name}</b><br>${description}</div></div>`).join("")}</div>`
    : "";
}
function slot(character, index, locked, selected) {
  const label = locked ? "Personagem desconhecida" : character.title,
    view = locked
      ? `<div class="mystery"><img alt="" src="${artwork(character, "secret-silhouette")}"><strong>?</strong></div>`
      : face(character);
  return `<button data-act="fighter${index}" aria-pressed="${selected}" title="${label}" aria-label="${locked ? label : character.name + " · " + label}">${view}<span>${locked ? "???" : character.name}</span><i>${icon(locked ? "Lock" : selected ? "Check" : "Sparkles")}</i></button>`;
}
function lineup(save, active) {
  return `<div class="lineup" aria-label="Personagens">${roster.map((character, index) => slot(character, index, !known(save, index), index === active)).join("")}</div>`;
}
function illustration(save, hero) {
  const info = profile(hero);
  return `<div class="portrait ${hero.secret?.art ?? ""}"><div class="halo"></div>${petals(Math.floor(save.options.density / 4))}
 <img class="painting" src="${artwork(hero)}" alt="${hero.name}">
 ${info.alternate ? `<img class="variant" src="${artwork(hero, info.alternate)}" alt="Forma yokai"><button class="mask-view" data-act="mask" aria-pressed="false">Ver forma yokai</button>` : ""}</div>`;
}
function bio(save, hero, attributes) {
  const details = profile(hero),
    levels = Array(hero.ids.length).fill(0);
  levels[hero.initial] = 1;
  const view = stats(save.bless, levels, false, hero);
  return `<article tabindex="0" class="bio" aria-label="Ficha de personagem"><small>${details.race} &nbsp; ◆ &nbsp; ${details.role}</small><h3>${hero.name}</h3><b class="epithet">${hero.title}</b><p>${details.bio}</p>
 <div class="summary"><div class="power">${badge(hero, hero.initial)}<div><small>Habilidade inicial</small><b>${hero.skills[hero.initial]}</b><p>${details.initial}</p></div></div>
 ${ultimate(hero)}${hero.talents.length ? innate(hero) : `<small class="rule">Atributos básicos</small>${attributes(view, 6)}`}</div><div class="extended"><small class="rule">Atributos</small>${attributes(view)}
 <p>Escudo inicial · ${bonus(save.bless, "shield")} &nbsp; ◆ &nbsp; Ressurreições · ${bonus(save.bless, "revives")}</p></div></article>`;
}
export {
  artwork,
  face,
  identity,
  portraitPath,
  badge,
  ultimate,
  innate,
  lineup,
  illustration,
  bio,
};
