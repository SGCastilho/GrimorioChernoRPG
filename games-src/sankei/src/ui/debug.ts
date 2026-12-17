import { titles } from "../impact/profiles";
import { rules, categories, weighted } from "../systems/ascension";
import { lore, potion } from "../data/vaelan";
import { chill } from "../combat/arcana";
import { enemies } from "../data/enemies";
import { tiers } from "../data/difficulty";
import { affixes } from "../combat/affix";
import { Run } from "../core/run";
import { Field } from "../scenes/field";
import { btn } from "./art";
export function dev(
  g: Run,
  field: Field,
  setSpeed: (s: number) => void,
  change: (k: string, v: number) => void,
) {
  const { skills, recipes } = g.hero;
  const aside = document.querySelector("aside")!;
  const list = (arr: string[]) =>
    arr.map((n, i) => '<option value="' + i + '">' + n + "</option>").join("");
  aside.innerHTML = `<b>Laboratório • F2</b><br><select id="mob">${list(enemies.map((e) => e[0]))}</select><select id="skill">${skills.map((name, i) => (g.hero.ids[i] ? `<option value="${i}">${name}</option>` : "")).join("")}</select><br><input type="number" value="300" min="0" max="1400"><select id="speed">${[1, 2, 5, 10, 30].map((n) => "<option>" + n + "</option>")}</select> × <br>${["+50 XP", "Nível", "Habilidade", "+100 Jade", "Imortal", "Invocar", "Elite", "Tempo (s)", "Evoluir", "Ultimate", "Colisões", "Baú", "Galeria", "Derrota", "500", "1000", "Máximo", "Evoluir todas", "Desbloquear", "Bloquear", "Revelação", "Trocar personagem", "Trocar dificuldade", "Afixo", "Corrupção", "Dano ×2", "Kyūbi", "Caudas", "Vaelan", potion, ...(g.arc ? ["+3 essências", "Assimilar", "Aprender", "Cinco escolhas", "Repetições", "Terrenos", "Congelar", "Ressonância", "Conjurar"] : [])].map((x, i) => btn("dev" + i, x)).join("")} ${btn("dev50", "Mo Feng")} ${btn("dev80", "Kimi")} ${btn("dev81", "+ Ressurreição")} ${btn("dev82", "Dano alto")}<a href="./gallery.html#storm" target="_blank">Animações</a>
${g.storm ? `<br><input id="seconds" min="1" max="90" type="number" value="15"> s ${["Despertar", "Voltar a Kimi", "Carregar", "Manifestar", "Versão evoluída", "Equipar quatro"].map((s, j) => btn("dev" + (83 + j), s)).join("")}` : ""} <select id="rankDev">${list(tiers.map((t) => t.name))}</select><select id="affix">${list(affixes.map((a) => a[0]))}</select>${g.arc ? `<select id="lore">${list(lore.map((l) => l[1]))}</select>` : ""}<div id="gallery"></div>`;
  aside.querySelector<HTMLSelectElement>("#rankDev")!.value = String(g.tier.id);
  aside
    .querySelector("#speed")!
    .addEventListener("change", (e) =>
      setSpeed(Number((e.target as HTMLSelectElement).value)),
    );
  const impact = document.createElement("details");
  impact.innerHTML = `<summary>Impactos e áudio</summary><select id="impactType"><option value="-1">Automático</option>${list(titles)}</select>
  ${["Acertar", "Crítico", "Eliminar alvo", "Eliminar grupo", "Gerar elite", "Gerar chefe", "Formar horda", "Métricas", "Hit flash", "Tremida", "Recuo"].map((s, i) => btn("dev" + (110 + i), s)).join("")}
  <div id="meters"></div><a target="_blank" href="./studio.html">Audio Studio</a> · <a target="_blank" href="./gallery.html#impact">Impactos</a>
  <p>Ranking desabilitado no laboratório. Use npm run test:hall e test:legends para simular erros e duplicatas.</p>`;
  aside.append(impact);
  impact.querySelector("select")!.onchange = () =>
    (g.feedback.alternate = Number(impact.querySelector("select")!.value));
  const lab = document.createElement("details");
  lab.innerHTML = `<summary>∞ Ascensão</summary><div>${["Completar build", "Abrir caminhos", "Eternidade", "Manual", "Destino", "+1", "+10", "+50", "+100", "+500", "Aplicar bônus", "Rara", "Banir bônus", "Evoluir arte", "Indicadores"].map((name, j) => btn("dev" + (60 + j), name)).join("")}</div><select id="modifier"></select><div id="metrics"></div>`;
  aside.append(lab);
  const modifier = lab.querySelector("select")!,
    skill = aside.querySelector<HTMLSelectElement>("#skill")!;
  function inspect() {
    const i = +skill.value,
      a = g.asc;
    const allowed = a.pool(g);
    const id = modifier.value;
    modifier.innerHTML = categories(g, i)
      .map(
        (k: string) =>
          `<option value="${k}">${rules[k].name} · ${a.count(i, k)}/${rules[k].cap === Infinity ? "∞" : rules[k].cap}${allowed.some((c) => c.i === i && c.key === k) ? "" : " · indisponível"}</option>`,
      )
      .join("");
    if ([...modifier.options].some((o) => o.value === id)) modifier.value = id;
    lab.querySelector("#metrics")!.textContent =
      `${Math.round(g.damage.reduce((x, y) => x + y, 0) / Math.max(1, g.time))} DPS · ${a.mode} · ${a.total} ascensões · ${Math.round(field.game.loop.actualFps)} FPS · ${g.mobs.length} inimigos · ${(g.storm?.bolts.length ?? 0) + g.shots.list.length + (g.mo?.bolts.length ?? 0) + (g.arc?.bolts.length ?? 0)} projéteis · ${(g.storm?.fx.length ?? 0) + g.fx.list.length + (g.mo?.bursts.length ?? 0) + (g.arc?.marks.length ?? 0)} efeitos · ${g.arc?.terrain.active.length ?? 0} terrenos. ${a.summary(i)}`;
  }
  lab.ontoggle = inspect;
  skill.onchange = inspect;
  function complete() {
    g.banned.clear();
    g.l.fill(0);
    g.l.fill(8, 0, recipes.length);
    const items = new Set(recipes);
    for (let j = 6; items.size < 6 && j < 14; j++) items.add(j);
    for (const j of items) g.l[j] = 5;
    g.refresh();
  }
  aside.onclick = (e) => {
    const k = (e.target as HTMLElement).closest("button")?.dataset.act;
    if (!k) return;
    const v = Number(k.slice(3)),
      i = Number(aside.querySelector<HTMLSelectElement>("#skill")!.value),
      m = Number(aside.querySelector<HTMLSelectElement>("#mob")!.value);
    const a = g.arc;
    if (v === 50) return change("hero", 3);
    if (v === 28) return change("hero", 2);
    if (g.state !== "play") return;
    if (v >= 110 && g.debug) {
      if (v === 114 || v === 115) {
        g.director.spawn(
          g,
          v === 114 ? m % 8 : Math.max(m, 8),
          v === 114,
          0,
          160,
        );
        return;
      }
      if (v === 116) {
        for (let j = 0; j < 100; j++)
          g.director.spawn(g, j % 8, false, j * 2.4, 100 + j * 2);
        return;
      }
      if (v === 117) {
        const mix = (window as any).music.mix,
          f = g.feedback;
        impact.querySelector("#meters")!.textContent =
          `${field.game.loop.actualFps.toFixed(1)} FPS · ${f.active.length} efeitos · ${f.particles}/${field.opt.fragments * 2} partículas · ${mix.voices.size} vozes · ${mix.buffers.size} buffers · ${f.reused} reutilizações`;
        return;
      }
      if (v >= 118) {
        const k = (["hitFlash", "hitShake", "recoil"] as const)[v - 118];
        field.opt[k] = !field.opt[k];
        return;
      }
      const targets =
        v === 113
          ? g.mobs.slice()
          : [g.nearest(g) ?? g.director.spawn(g, m, false, 0, 165)];
      const crit = g.s.crit;
      try {
        g.s.crit = v === 111 ? 1 : 0;
        for (const target of targets)
          g.hit(target, v >= 112 ? target.hp * 3 + 100 : 6, i < 6 ? i : 0);
      } finally {
        g.s.crit = crit;
      }
      return;
    }
    if (v >= 80 && g.debug) {
      if (v === 80) return change("hero", 4);
      if (v === 81) g.revives++;
      if (v === 82) g.fx.add(g, "number", 24, 1, 0xffdc73, "1.681.928");
      if (!g.storm) return;
      const m = g.storm;
      if (v === 83 && !g.form) {
        m.duration = Math.max(
          1,
          Math.min(
            90,
            +aside.querySelector<HTMLInputElement>("#seconds")!.value || 15,
          ),
        );
        g.res = 100;
        g.transform();
      }
      if (v === 84 && g.form) m.swap(g, false);
      if (v === 85 && !g.form) g.res = 100;
      if ((v === 86 || v === 87) && i < 6) {
        g.l[i] = 8;
        g.evolved[i] = v === 87;
        g.refresh();
        m.cast(g, i);
      }
      if (v === 88) {
        g.l.fill(0, 6);
        g.l.fill(5, 17);
        g.refresh();
      }
      return;
    }
    if (v >= 60 && g.debug) {
      if (v === 60 || v === 61) {
        complete();
        if (v === 61) {
          g.asc.mode = "normal";
          g.xp.add(g.xp.next - g.xp.current);
          g.next();
          aside.hidden = true;
        }
      } else if (v === 74) inspect();
      else {
        if (!g.asc.unlocked) {
          complete();
          g.asc.mode = "auto";
        }
        if (v <= 64) g.asc.select(g, v - 62);
        else if (v <= 69) {
          const n = [1, 10, 50, 100, 500][v - 65];
          for (let j = 0; j < n; j++) {
            const c = weighted(g.asc.pool(g));
            if (!c) break;
            g.asc.add(g, c, true);
          }
        } else if (
          v === 73 &&
          i < recipes.length &&
          g.l[i] === 8 &&
          g.l[recipes[i]]
        )
          g.evolved[i] = true;
        else {
          const c = g.asc
            .pool(g)
            .find((c) =>
              v === 71
                ? rules[c.key].weight === 1
                : c.i === i && c.key === modifier.value,
            );
          if (c) {
            if (v === 72) g.asc.banned.add(c.id);
            else g.asc.add(g, c, false);
          }
        }
      }
      inspect();
      return;
    }
    if (v === 29) return g.drop({ x: g.x + 104, y: g.y }, 8);
    if (a && v >= 30) {
      const choice = Number(
        aside.querySelector<HTMLSelectElement>("#lore")!.value,
      );
      if (v === 30) a.absorb(g, 3);
      if (v === 31 && a.count < 5) a.absorb(g, Math.max(0, a.next - a.essence));
      if (v === 32 || v === 33) {
        const end = Math.min(5, v === 33 ? 5 : a.count + 1);
        while (a.count < end) {
          a.essence = a.next;
          a.stacks[choice]++;
          a.count++;
        }
        g.refresh();
      }
      if (v === 34) a.forceEcho = !a.forceEcho;
      if (v === 35)
        for (const k of [3, 4]) {
          g.l[k] ||= 1;
          a.cast(g, k, g.nearest(g));
        }
      if (v === 36 || v === 37)
        for (const e of g.mobs) {
          if (v === 36) chill(e, g.time, 6, 0.5, 3);
          else {
            a.damage(g, e, 0, 1);
            a.damage(g, e, 1, 1);
          }
        }
      if (v === 38 && i < 6) {
        g.l[i] ||= 1;
        a.cast(g, i, g.nearest(g));
      }
      return;
    }
    switch (v) {
      case 0:
        g.xp.add(50);
        break;
      case 1:
        g.xp.add(g.xp.next - g.xp.current);
        break;
      case 2:
        if (g.l[i] < (i < 6 ? 8 : 5)) g.grantId(g.hero.ids[i]);
        break;
      case 3:
        g.jade += 100;
        break;
      case 4:
        g.god = !g.god;
        break;
      case 5:
      case 6:
        g.director.spawn(g, m, v === 6, 0, 225);
        break;
      case 7:
        g.time = Math.min(
          1400,
          Math.max(0, Number(aside.querySelector("input")!.value)),
        );
        g.director.boss = [300, 600, 1200].filter((t) => t < g.time).length;
        g.director.event = g.time + 60;
        g.director.elite = Math.max(240, g.time + 30);
        break;
      case 8:
        if (i < 6) {
          g.l[i] = 8;
          if (!g.l[recipes[i]] && g.l.slice(6).filter(Boolean).length >= 6) {
            const j = g.l.findIndex(
              (l, k) => k >= 6 && l && !recipes.includes(k),
            );
            if (j >= 0) g.l[j] = 0;
          }
          g.l[recipes[i]] = Math.max(1, g.l[recipes[i]]);
          g.refresh();
          g.chest();
        }
        break;
      case 9:
        g.res = 100;
        g.transform();
        break;
      case 10:
        field.hitboxes = !field.hitboxes;
        break;
      case 11:
        g.chest();
        break;
      case 12: {
        const el = aside.querySelector("#gallery")!;
        el.innerHTML = el.innerHTML
          ? ""
          : [
              "awakening/idle",
              "awakening/walk",
              "awakening/attack",
              "awakening/casting",
              "awakening/hurt",
              "awakening/fall",
              "awakening/rise",
              "awakening/spirit",
              "characters/miko",
              "characters/miko-yokai",
              "characters/cast-yokai",
              "characters/manifest",
              "characters/directions",
              "characters/cast",
              "enemies/a",
              "enemies/b",
              "bosses/boss",
              "icons/i",
              "vfx/f",
              "portraits/hinako",
              "portraits/masked",
              "portraits/face",
              "portraits/maskface",
              "environments/p",
              "environments/land",
              "environments/garden",
            ]
              .map(
                (x) =>
                  `<p>${x}</p><img width="300" src="assets/${x}.${/land|garden/.test(x) ? "webp" : "png"}">`,
              )
              .join("");
        if (el.innerHTML) {
          const samples = [
            "Repouso",
            "Corrida",
            "Conjuração",
            "Dano",
            "Derrota",
            "Costas",
            "Frente",
            "Frente yokai",
            "Perfil",
            "Yokai",
          ]
            .map((title, j) => {
              const [file, row] = [
                ["miko", 0],
                ["miko", 2],
                ["cast", 0],
                ["cast", 2],
                ["cast", 3],
                ["directions", 0],
                ["directions", 1],
                ["directions", 2],
                ["directions", 3],
                ["miko-yokai", 0],
              ][j];
              return `<figure><div style="background-image:url(assets/characters/${file}.png);background-position-y:-${Number(row) * 124}px"></div>${title}</figure>`;
            })
            .join("");
          el.insertAdjacentHTML("afterbegin", samples);
        }
        break;
      }
      case 13:
        g.god = false;
        g.inv = 0;
        g.hurt(10000);
        break;
      case 16:
        g.l.fill(8, 0, recipes.length);
        g.refresh();
        break;
      case 17:
        g.l.fill(8, 0, recipes.length);
        g.evolved.fill(true);
        for (let i = 6; i < g.l.length; i++) g.l[i] = +recipes.includes(i);
        g.refresh();
        break;
      case 18:
      case 19:
      case 20:
        change(["unlock", "lock", "preview"][v - 18], 1);
        break;
      case 21:
        change("hero", +!g.fox);
        break;
      case 22:
        change(
          "tier",
          +aside.querySelector<HTMLSelectElement>("#rankDev")!.value,
        );
        break;
      case 23:
        g.director.spawn(
          g,
          m % 8,
          true,
          0,
          235,
          +aside.querySelector<HTMLSelectElement>("#affix")!.value,
        );
        break;
      case 24:
        if (g.tier.id === 4) {
          g.time = (g.corruption % 4) * 300 + 0.1;
          g.director.boss = Math.min(2, Math.floor(g.time / 300));
        } else change("tier", 4);
        break;
      case 25:
        g.s.damage *= 2;
        break;
      case 26:
      case 27:
        if (g.fox) {
          g.form = 0;
          g.awakening = 0;
          g.res = 100;
          g.transform();
          if (v === 27) g.awakening = 0.01;
        } else change("hero", 1);
        break;
      default:
        for (let n = 0; n < (v === 14 ? 500 : 1000); n++)
          g.director.spawn(g, n % 8, false, n * 2.4, 150 + Math.random() * 360);
    }
  };
}
