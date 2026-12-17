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
import { akane } from "../entities/character";
import { numberBR } from "./number";
const thunder = (red) => ({
  race: red ? "Forma da Ultimate · 1,56 m" : "Clã Arashi · 1,55 m",
  role: red ? "Espadachim elétrica" : "Feiticeira elétrica",
  bio: red
    ? "Akane assume o controle apenas durante a Ultimate. Sua katana converte a magia de Kimi em ataques de curta distância."
    : "No Santuário do Ápice Galvânico, Kimi contém uma segunda consciência. A tempestade desperta Akane.",
  initial: red
    ? "Corte em arco frontal com repulsão."
    : "Concentra um raio no inimigo mais próximo.",
  ultimate: red
    ? "15 s · +40% de dano, +35% de frequência, +20% de movimento e 25% de resistência."
    : "Recupera 15% da vida máxima e desperta Akane por 15 s. As seis artes mudam sem perder os níveis.",
  skills: Array.from({ length: 6 }, (_, i) => "skill" + i),
  evolutions: Array.from({ length: 6 }, (_, i) => "skill" + (6 + i)),
  talents: ["sigil0", "sigil1", "sigil2"],
  special: "sigil3",
});
const profiles = {
  kimi: thunder(false),
  akane: thunder(true),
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
const skin = (h) => (h === akane ? "akane" : h.id);
const profile = (hero) => profiles[skin(hero)];
const base = (hero) => `./assets/characters/${skin(hero)}/`,
  portraitPath = (hero, masked = false) =>
    base(hero) +
    `portraits/${skin(hero)}-${masked ? "masked-" : ""}portrait.webp`,
  artwork = (hero, variant = "selection-halfbody") =>
    base(hero) + `artwork/${skin(hero)}-${variant}.webp`;
function face(hero, avatar = false) {
  return `<img class="profile-photo${avatar ? " face" : ""}" ${avatar ? 'id="avatar" data-form="miko"' : ""} alt="${hero.name}" src="${portraitPath(hero)}">`;
}
const identity = (hero) =>
  `<div class="identity">${face(hero)}<h3>${hero.name}</h3></div>`;
function source(hero, index, kind, evolved) {
  const art = profile(hero);
  if (!kind && index >= 6 && index < 17)
    return "./assets/shared/icons/" + shared[index - 6] + "-icon.png";
  if (hero.id === "kimi") {
    const file = kind ? "akane" : index >= 17 ? "kimi" : skin(hero);
    const key =
      kind === "ultimate"
        ? "sigil3"
        : kind === "talent"
          ? "sigil" + index
          : index >= 17
            ? "item" + (index - 17)
            : "skill" + (index + (evolved ? 6 : 0));
    return (
      "./assets/characters/" + file + "/icons/" + file + "-" + key + "-icon.png"
    );
  }
  const id =
    kind === "talent"
      ? art.talents[index]
      : kind === "ultimate"
        ? art.special
        : evolved
          ? art.evolutions[index]
          : index >= 17
            ? gear[index - 17]
            : art.skills[index];
  return base(hero) + "icons/" + hero.id + "-" + id + "-icon.png";
}
export function synergy(h, index, g) {
  return h.recipes
    .map((p, i) => {
      if ((index !== p && index !== i) || !h.ids[p] || !h.ids[i]) return "";
      const other = i === index ? p : i,
        done = g?.evolved[i],
        held = g?.l[other],
        blocked =
          (g?.banned.has(i) && g.l[i] < 8) || (g?.banned.has(p) && !g.l[p]);
      const state = done
        ? 4
        : blocked
          ? 1
          : g?.l[i] === 8 && g.l[p]
            ? 3
            : held
              ? 2
              : 0;
      const label =
        h.skills[i] +
        " + " +
        h.skills[p] +
        " → " +
        h.evo[i] +
        " · " +
        ["Combinação", "Banida", "Adquirido", "Disponível no baú", "Concluída"][
          state
        ];
      return `<span class="bond b${state}" title="${label}" aria-label="${label}" style="background-image:url('${source(h, other, null, g?.evolved[other])}')">${["", "×", "•", "✦", "✓"][state]}</span>`;
    })
    .join("");
}
function badge(hero, index, options = {}) {
  const { evolved, locked, level, kind, size, selected, cooldown } = options,
    common = !kind && index >= 6 && index < 17,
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
      (level ? " · Nv. " + numberBR(level) : ""),
    src = source(hero, index, kind, evolved);
  return `<span role="img" class="ico ${kind || (evolved ? "evolution" : common ? "shared" : "offense")}${selected ? " selected" : ""}${locked ? " sealed" : ""}" aria-label="${label}" title="${kind === "talent" ? hero.talents[index].join(" · ") : label}" ${size ? 'style="width:' + size + "px;height:" + size + 'px"' : ""}>${locked ? icon("Lock") : `<img src="${src}" alt="">`}${cooldown == null ? "" : `<i class="cooldown" style="--remaining:${cooldown}%"></i>`}${locked ? "" : evolved && !level ? '<b aria-label="Evoluída">◆</b>' : level ? `<b>${numberBR(level)}</b>` : ""}${!locked && !kind ? '<span class="bonds">' + synergy(hero, index, options.run) + "</span>" : ""}</span>`;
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
 ${hero.id === "kimi" ? `<button class="switch-form" data-act="aspect" aria-pressed="${hero === akane}"><span>Kimi</span><span>Akane</span></button>` : ""}${info.alternate ? `<img class="variant" src="${artwork(hero, info.alternate)}" alt="Forma yokai"><button class="mask-view" data-act="mask" aria-pressed="false">Ver forma yokai</button>` : ""}</div>`;
}
function bio(save, hero, attributes) {
  const details = profile(hero),
    levels = Array(hero.ids.length).fill(0);
  levels[hero.initial] = 1;
  const view = stats(save.bless, levels, hero === akane, hero);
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
