import { presets } from "./impact/profiles";
import { slug } from "./audio/catalog";
import { begin, complete, record } from "./hall/client";
import { openName, openBoard, receipt } from "./hall/panel";
import { recordKey } from "./data/difficulty";
let competitive = false;
import { switcher } from "./ui/ascension";
import { badge, innate, identity } from "./ui/collection";
import { assimilation } from "./ui/inscriptions";
import { roster } from "./entities/character";
import { tiers } from "./data/difficulty";
import { reveal, known } from "./systems/progress";
import { difficulty, secret, ritual, records } from "./ui/awakening";
import { markup } from "./core/assets";
import { startEngine } from "./core/config";
import { Run } from "./core/run";
import { Field } from "./scenes/field";
import { fresh, parse, read, write } from "./storage/save";
import { buy, refund, settle } from "./systems/progress";
import { Music } from "./audio/music";
import { btn, logo, menu, petals, round, jade } from "./ui/art";
import { keys as hudKeys, hudModes } from "./ui/telemetry";
import { init, updateHUD } from "./ui/hud";
import {
  attributes,
  build,
  cards,
  hero,
  log,
  map,
  options,
  panel,
  result,
} from "./ui/templates";
const main = document.querySelector("main")!,
  aside = document.querySelector("aside")!,
  out = document.querySelector("output")!;
const field = new Field(),
  save = read(),
  music = new Music(save.options),
  dev = import.meta.env.DEV && location.search.includes("laboratorio=1");
let turbo = false,
  group = 0,
  filter = { turbo: false, hero: -1, tier: -1 },
  banning = false,
  target = -1;
import { numberBR } from "./ui/number";
let previewRed = false;
let fighter = 0,
  locked = 1,
  rank = save.difficulty,
  ritualTimer = 0,
  previous = "awards";
let page = "home",
  g: Run | undefined,
  selected = 0,
  mult = 1,
  pending = "",
  raw = "",
  timer = 0,
  elapsed = 0,
  ending = 0,
  ax = 0,
  ay = 0;
const keys = new Set<string>();
function toast(msg: string) {
  out.textContent = msg;
  clearTimeout(timer);
  timer = window.setTimeout(() => (out.textContent = ""), 3000);
}
function persist() {
  music.opt = field.opt = save.options;
  music.mix.sync();
  g?.feedback.configure(save.options);
  if (!dev && !write(save))
    toast("Armazenamento indisponível. Exporte o progresso.");
}
function show(p: string) {
  if (p === "records" && page !== p) {
    previous = page;
    filter.turbo = turbo;
  }
  if (p !== "level") {
    banning = false;
    target = -1;
  }
  clearTimeout(ritualTimer);
  if (p === "play" || p === "home" || p === "end" || !g) {
    const ctx =
      p === "play"
        ? g?.boss
          ? "bosses"
          : "stages/sankei"
        : p === "end"
          ? g?.state === "win"
            ? "victory"
            : "defeat"
          : p === "shrine"
            ? "sanctuary"
            : ["hero", "map", "difficulty", "details"].includes(p)
              ? "character-selection"
              : "main-menu";
    music.mix.scene(ctx, p !== "play");
  } else music.mix.scene(music.mix.context, true);
  page = p;
  main.className = p;
  document.body.classList.toggle(
    "quiet-asc",
    !save.options.flash || !save.options.intensity,
  );
  if (p !== "play" && out.textContent?.startsWith("HUD ·"))
    out.textContent = "";
  let html = "";
  if (g && p === "end") aside.hidden = true;
  if (p === "home") {
    music.mix.reset();
    music.run = undefined;
    g = field.g = undefined;
    document.body.classList.remove("playing");
    music.track = 0;
    aside.innerHTML = "";
    aside.hidden = true;
    html = `${petals(Math.floor(save.options.density * 0.42))}<div class="tools">${round("mute", music.muted ? "VolumeX" : "Volume2", "Alternar áudio")}${round("full", document.fullscreenElement ? "Minimize" : "Maximize", "Tela cheia")}</div>
 <div class="title">${logo}<nav>${menu.map(([a, t, n], i) => btn(a, t, n, i === selected ? "active" : "")).join("")}</nav></div>
 <footer><span>v0.8.1 · Stability &amp; Clarity</span><span><kbd>↑</kbd><kbd>↓</kbd> Navegar &nbsp;&nbsp; <kbd>Enter</kbd> Selecionar</span></footer>`;
  } else if (p === "hero") html = hero(save, fighter, previewRed);
  else if (p === "records") html = records(save, filter);
  else if (p === "secret") html = secret(locked);
  else if (p === "ritual") {
    html = ritual(save, locked);
    music.play("unlock");
    ritualTimer = window.setTimeout(() => show("hero"), 4700);
  } else if (p === "difficulty" || p === "details")
    html = difficulty(save, fighter, rank, p === "details", turbo, competitive);
  else if (p === "map") html = map(save, fighter);
  else if (p === "settings") html = options(save);
  else if (p === "pause")
    html = panel(
      "Jornada pausada",
      `<div class="center"><small>${g!.aspect.name} · ${g!.tier.name} · ${g!.mode}</small></div><div class="stack">` +
        [
          ["play", "Continuar", "Play"],
          ["stats", "Ver atributos", "Star"],
          ["skills", "Ver habilidades", "BookOpen"],
          ["book", "Grimório", "ScrollText"],
          ["settings", "Configurações", "Settings"],
          ["restart", "Reiniciar partida", "RotateCcw"],
          ["leave", "Retornar ao menu", "House"],
        ]
          .map(([a, t, n]) => btn(a, t, n))
          .join("") +
        "</div>" +
        switcher(g!),
      "narrow",
    );
  else if (p === "confirm")
    html = panel(
      "Confirmar",
      `<div class="center"><p>${pending === "reset" ? "Apagar todo o progresso salvo?" : pending === "import" ? "Substituir o progresso atual pelo arquivo?" : pending === "refund" ? "Devolver todas as bênçãos e recuperar o jade?" : "Você perderá todo o jade desta jornada. As conquistas serão mantidas e seus prêmios serão pagos na próxima vitória ou derrota. Continuar?"} </p>${btn("yes", "Confirmar", "Check", "primary")} ${btn("back", "Cancelar")}</div>`,
      "narrow",
    );
  else if (p === "stats")
    html = panel(
      "Atributos",
      identity(g!.aspect) +
        attributes(g!.s) +
        (g!.fox
          ? `<p>Spirit Conduit · +${Math.round(g!.s.conduit * 100)}%</p>` +
            innate(g!.aspect)
          : innate(g!.aspect)) +
        build(g!),
    );
  else if (p === "skills") html = panel("Habilidades", build(g!, true));
  else if (p === "assimilate") html = assimilation(g!.arc);
  else if (p === "level") html = cards(g!, banning, target);
  else if (p === "revive" && g) {
    keys.clear();
    ax = ay = 0;
    html = `<div class="veil rebirth">${petals(15)}<article role="dialog" aria-modal="true"><small>Jornada pausada · Ressurreição</small><h2>Sua jornada ainda não terminou</h2>${identity(g.aspect)}<p>O destino lhe concede outra oportunidade de retornar ao mundo dos vivos.</p><div class="grace">Vida restaurada · ${numberBR(g.s.max / 2)} &nbsp; ◆ &nbsp; Proteção · 3 s<br>Ressurreições disponíveis · ${g.revives}</div>${btn("revive", "RESSURGIR", "Sparkles", "primary")}<p><kbd>Espaço</kbd> para ressurgir</p></article></div>`;
  } else if (p === "chest") {
    const i = g!.reward,
      ev = g!.evolved[i];
    html = `<div class="veil"><div class="center treasure"><small>Baú do santuário</small><h2>${ev ? "Evolução espiritual" : "Dádiva espiritual"}</h2>${badge(g!.aspect, i, { run: g, evolved: ev })}<h3>${ev ? g!.aspect.evo[i] : g!.aspect.skills[i]}</h3>${jade(g!.bonus)}<br>${btn("take", "Receber", "Sparkles", "primary")}<p>Pressione 1 ou Espaço para continuar.</p></div></div>`;
  } else if (p === "end") html = result(g!);
  else if (p !== "play") html = log(p, save, group);
  main.innerHTML = markup(html);
  if (p === "end" && g) receipt(g);
  // Only format visible integers. Leave dates, fractional values, IDs and controls intact.
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.parentElement?.closest("input,option,textarea,script,style"))
      continue;
    const value = n.nodeValue ?? "";
    if (/\d{4}/.test(value))
      n.nodeValue = value.replace(
        /(?<![\d.,/:])\d{4,}(?![\d/:]|[.,]\d)/g,
        (x) => numberBR(Number(x)),
      );
  }
  if (g && document.getElementById("gear")) updateHUD(g, 0, true);
  if (p === "hero") {
    const chosen = main.querySelector<HTMLElement>(
      ".lineup [aria-pressed=true]",
    );
    chosen?.scrollIntoView({ block: "nearest", inline: "nearest" });
    chosen?.focus({ preventScroll: true });
  }
  if (p === "secret") main.querySelector<HTMLInputElement>("#code")?.focus();
  if (p === "settings") {
    main
      .querySelector("input[type=file]")!
      .addEventListener("change", async (e) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (!f) return;
        try {
          raw = await f.text();
          parse(raw);
          ask("import");
        } catch {
          toast("Arquivo inválido. Progresso preservado.");
        }
      });
  }
}
function ask(a: string) {
  pending = a;
  show("confirm");
}
function end(reason: "end" | "leave" | "restart" = "end") {
  if (!g) return;
  g.arc?.clear();
  g.mo?.clear();
  const previous =
    save.records[recordKey(g.hero.id, g.tier.id, undefined, g.turbo)]?.score ??
    0;
  settle(save, g, reason);
  music.mix.reset();
  if (reason === "end") {
    complete(g, previous);
    if (g.awards.length) music.play("achievement");
    if (g.state === "loss")
      music.mix.play(
        "characters/" +
          slug(g.aspect === g.hero ? g.hero.id : "akane") +
          "/death/death",
      );
  }
  if (!g.debug) persist();
}
async function start() {
  if (!field.ready) {
    toast("Cherno Survivals · Carregando o santuário…");
    await new Promise<void>((resolve) => {
      const id = setInterval(() => {
        if (field.ready) {
          clearInterval(id);
          resolve();
        }
      }, 60);
    });
    if (page !== "difficulty" && page !== "end" && page !== "confirm") return;
  }
  out.textContent = "";
  mult = 1;
  ending = elapsed = ax = ay = 0;
  keys.clear();
  if (!known(save, fighter)) return show("hero");
  save.difficulty = rank;
  persist();
  g?.arc?.clear();
  g?.mo?.clear();
  g = field.g = new Run(
    competitive ? save.bless.map(() => 0) : save.bless.slice(),
    dev,
    roster[fighter],
    tiers[rank],
    turbo,
  );
  g.feedback.configure(save.options);
  begin(g, competitive);
  music.mix.reset();
  music.run = g;
  const owner = g;
  g.signal = (event) => music.mix.cue(owner, event);
  g.emit = music.play;
  field.opt = save.options;
  field.last = "0,0";
  init(g, save.options);
  document.body.classList.add("playing");
  show("play");
  updateHUD(g, 0);
  if (dev) {
    const current = g;
    Object.assign(window, { run: g, field, music });
    const { dev: setup } = await import("./ui/debug");
    if (g !== current) return;
    setup(
      g,
      field,
      (s) => (mult = s),
      (command, value) => {
        if (command === "tier") rank = value;
        else if (command === "hero") {
          fighter = value;
          save.unlocked[value] = 1;
        } else {
          save.unlocked[1] = +(command !== "lock");
          fighter = save.unlocked[1];
          g = field.g = undefined;
          aside.hidden = true;
          document.body.classList.remove("playing");
          show(command === "preview" ? "ritual" : "hero");
          return;
        }
        void start();
      },
    );
    aside.hidden = false;
  }
}
function back() {
  if (page === "revive") return;
  if (page === "level" && banning) {
    banning = false;
    target = -1;
    show(page);
  } else if (page === "confirm")
    show(
      pending === "refund"
        ? "shrine"
        : ["reset", "import"].includes(pending)
          ? "settings"
          : "pause",
    );
  else if (page === "assimilate" || page === "level" || page === "chest")
    return;
  else if (page === "play") show("pause");
  else if (page === "pause") show("play");
  else if (page === "difficulty") show("map");
  else if (page === "details") show("difficulty");
  else if (page === "records") show(previous);
  else if (["secret", "ritual"].includes(page)) show("hero");
  else if (page === "map") show("hero");
  else if (g && page !== "end") show("pause");
  else show("home");
}
function act(a: string) {
  if (page === "play" && g?.state !== "play") return;
  music.start();
  music.play(
    a === "back"
      ? "cancel"
      : ["take", "revive", "start", "yes"].includes(a)
        ? "confirm"
        : "ok",
  );
  if (a.startsWith("preset") && page === "settings") {
    const idx = Number(a.slice(6));
    Object.assign(save.options, presets[idx], {
      shake: idx !== 0,
      flash: idx !== 0,
    });
    persist();
    return show(page);
  }
  if (a === "audioDefaults" && page === "settings") {
    const defaults = fresh().options;
    for (const k of [
      "master",
      "music",
      "sound",
      "skills",
      "ui",
      "ambient",
      "events",
      "hits",
      "enemies",
      "ultimates",
      "muteBlur",
    ] as const)
      Object.assign(save.options, { [k]: defaults[k] });
    persist();
    return show(page);
  }
  if (g?.state === "revive" && page !== "revive") return;
  if (page === "revive") {
    if (a === "revive" && g?.revive()) show(g.state);
    return;
  }
  if (a === "aspect" && page === "hero") {
    previewRed = !previewRed;
    show("hero");
    return;
  }
  if (a === "board") return openBoard(save, record(g)?.config.category);
  if (a === "register" || a === "alias")
    return void openName(a === "register" ? g : undefined, () => {
      music.play("ranking");
      toast(a === "alias" ? "Apelido atualizado" : "Envio confirmado");
    });
  if (a === "competition" && page === "difficulty") {
    competitive = !competitive;
    return show(page);
  }
  if (a === "mute") {
    music.muted = !music.muted;
    music.mix.sync();
    show("home");
  } else if (a === "full") {
    if (!document.fullscreenEnabled)
      return toast("Tela cheia indisponível neste navegador.");
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => toast("Tela cheia indisponível neste navegador."));
  } else if (a === "back") back();
  else if (page === "hero" && a.startsWith("fighter")) {
    const index = Number(a.slice(7));
    if (!known(save, index)) {
      locked = index;
      show("secret");
    } else {
      previewRed = false;
      fighter = index;
      show("hero");
    }
  } else if (a === "reveal" && page === "secret") {
    const input = main.querySelector<HTMLInputElement>("#code")!;
    if (!reveal(save, locked, input.value)) {
      main.querySelector("#silence")!.textContent =
        "Os espíritos permanecem em silêncio.";
      input.select();
      return;
    }
    fighter = locked;
    persist();
    show("ritual");
  } else if (a === "skip" && page === "ritual") show("hero");
  else if (page === "difficulty" && a.startsWith("tier")) {
    rank = +a.slice(4);
    save.difficulty = rank;
    persist();
    music.play("tier" + rank);
    const scroll = main.querySelector(".scroll")!.scrollTop;
    show("difficulty");
    main.querySelector(".scroll")!.scrollTop = scroll;
    main
      .querySelector<HTMLButtonElement>('[data-act="' + a + '"]')
      ?.focus({ preventScroll: true });
  } else if (a === "compare" && page === "hero") {
    const bio = main.querySelector(".bio")!,
      b = main.querySelector("[data-act=compare]")!,
      on = bio.classList.toggle("expanded");
    b.textContent = on ? "Habilidades" : "Atributos";
    b.setAttribute("aria-pressed", String(on));
    bio.scrollTop = 0;
  } else if (a === "mask" && page === "hero") {
    const preview = main.querySelector(".portrait")!;
    const button = preview.querySelector("button")!;
    const on = preview.classList.toggle("masked");
    button.setAttribute("aria-pressed", String(on));
    button.textContent = on ? "Ver forma normal" : "Ver forma yokai";
    preview
      .querySelector(".painting")!
      .setAttribute(
        "aria-label",
        on ? "Hinako com a máscara de kitsune" : "Shimizu Hinako",
      );
  } else if (a === "start") void start();
  else if (a === "form" && page === "play") g?.transform();
  else if (page === "assimilate" && a.startsWith("learn")) {
    g!.arc!.learn(g!, Number(a.slice(5)));
    show(g!.state);
  } else if (page === "pause" && g && /^path[012]$/.test(a)) {
    if (g.asc.select(g, +a.slice(-1))) show("pause");
  } else if (page === "level" && g) {
    if (a === "banSelect") banning = true;
    else if (a === "banCancel") {
      banning = false;
      target = -1;
    } else if (a === "banConfirm" && banning && target >= 0) {
      g.ban(target);
      banning = false;
      target = -1;
    } else if (a.startsWith("pick")) {
      const slot = Number(a.slice(4));
      if (!banning) g.choose(slot);
      else if (target < 0 && g.canBan(slot)) target = slot;
    } else if (!banning && a === "reroll") g.reroll();
    else if (!banning && a === "passLevel") g.skip();
    show(g.state);
  } else if (page === "shrine" && a.startsWith("group")) {
    group = Number(a.slice(5));
    show(page);
  } else if (page === "difficulty" && a.startsWith("mode")) {
    turbo = a === "mode1";
    show(page);
  } else if (page === "records" && a.startsWith("filter")) {
    const [, kind, n] = a.split(":");
    if (kind === "mode") filter.turbo = !!Number(n);
    if (kind === "hero" || kind === "tier") filter[kind] = Number(n);
    show(page);
  } else if (a === "take" && page === "chest") {
    g!.next();
    show(g!.state);
  } else if (a.startsWith("buy")) {
    if (buy(save, Number(a.slice(3)))) {
      persist();
      show("shrine");
    } else toast("Jade insuficiente");
  } else if (["refund", "leave", "restart", "reset"].includes(a)) {
    if (g && a === "reset")
      return toast("Encerre a jornada antes de apagar o progresso.");
    ask(a);
  } else if (a === "yes") {
    if (pending === "refund") {
      refund(save);
      persist();
      show("shrine");
    } else if (["import", "reset"].includes(pending)) {
      Object.assign(save, pending === "reset" ? fresh() : parse(raw));
      fighter = 0;
      turbo = false;
      filter = { turbo: false, hero: -1, tier: -1 };
      rank = save.difficulty;
      persist();
      show("settings");
      toast("Progresso atualizado.");
    } else {
      end(pending === "restart" ? "restart" : "leave");
      if (pending === "restart") void start();
      else show("home");
    }
  } else if (a === "export") {
    const el = document.createElement("a");
    el.download = "sankei.json";
    el.href =
      "data:application/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(save));
    el.click();
  } else if (a === "import") {
    if (g) return toast("Encerre a jornada antes de importar.");
    main.querySelector<HTMLInputElement>("input[type=file]")!.click();
  } else show(a);
}
function select(i: number) {
  selected = (i + menu.length) % menu.length;
  main
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("active", j === selected));
}
document.addEventListener("pointerdown", () => music.start(), { once: true });
let lastDecision = { time: -Infinity, x: 0, y: 0 };
document.addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b && !b.disabled && !aside.contains(b) && b.dataset.act) {
    if (
      e.detail &&
      ["level", "assimilate", "chest", "revive", "confirm"].includes(page)
    ) {
      // Trocar o HTML entre dois cliques pode reiniciar o contador nativo.
      const time = performance.now(),
        x = e.clientX,
        y = e.clientY;
      if (
        e.detail > 1 ||
        (time - lastDecision.time < 300 &&
          Math.hypot(lastDecision.x - x, lastDecision.y - y) < 8)
      )
        return;
      lastDecision = { time, x, y };
    }
    act(b.dataset.act);
  }
});
document.addEventListener("pointerover", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (b && !b.contains((e as PointerEvent).relatedTarget as Node)) {
    music.play("tap");
    if (b.closest("nav")) select([...b.parentNode!.children].indexOf(b));
  }
});
main.oninput = (e) => {
  const el = e.target as HTMLInputElement,
    k = el.dataset.k;
  if (!k) return;
  Object.assign(save.options, {
    [k]: el.type === "checkbox" ? el.checked : +el.value,
  });
  if (k === "hudScale" || k === "hudOpacity")
    el.nextElementSibling!.textContent = el.value + "%";
  if (k === "quality") {
    save.options.density = [14, 38, 70, 100][+el.value];
    save.options.intensity = [30, 55, 75, 100][+el.value];
    show("settings");
  }
  persist();
};
window.addEventListener("keydown", (e) => {
  if (document.querySelector(".hall[open]")) return;
  if (page === "revive" || page === "chest") {
    if (["Space", "Enter", "Digit1", "Numpad1"].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat && (page === "chest" || e.code === "Space"))
        act(page === "revive" ? "revive" : "take");
    }
    return;
  }
  if (page === "secret" && (e.key === "Enter" || e.key === "Escape")) {
    e.preventDefault();
    if (!e.repeat) act(e.key === "Enter" ? "reveal" : "back");
    return;
  }
  if (page === "ritual" && ["Enter", "Escape", "Space"].includes(e.code)) {
    e.preventDefault();
    act("skip");
    return;
  }
  if (
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement
  )
    return;
  if (
    e.code === "Tab" &&
    g &&
    g.state === "play" &&
    (page === "play" || page === "stats")
  ) {
    e.preventDefault();
    if (e.repeat) return;
    if (page === "stats") show("play");
    else if (page === "play") show("stats");
    return;
  }
  if (
    e.repeat &&
    (["Enter", "Space"].includes(e.code) ||
      (page === "level" && ["1", "2", "3"].includes(e.key)))
  ) {
    e.preventDefault();
    return;
  }
  if (
    g &&
    ["play", "stats", "level", "skills"].includes(page) &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    e.code === "Key" + hudKeys[save.options.hudKey]
  ) {
    if (!e.repeat) {
      save.options.hudMode = (save.options.hudMode + 1) % 3;
      persist();
      updateHUD(g, 0, true);
      if (page === "play") toast("HUD · " + hudModes[save.options.hudMode]);
    }
    return;
  }
  keys.add(e.code);
  if (e.repeat) return;
  music.start();
  if (page === "play" && g?.state !== "play") return;
  if (e.code === "Escape") back();
  else if (e.code === "F2" && dev) aside.hidden = !aside.hidden;
  else if (
    page === "hero" &&
    (e.target as Element)?.closest?.(".lineup") &&
    ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"].includes(
      e.key,
    )
  ) {
    e.preventDefault();
    const list = [
        ...main.querySelectorAll<HTMLButtonElement>(".lineup button"),
      ],
      i = list.indexOf(e.target as HTMLButtonElement);
    list[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? list.length - 1
          : (i +
              list.length +
              (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1)) %
            list.length
    ].focus();
  } else if (page === "assimilate" && ["1", "2", "3"].includes(e.key))
    act("learn" + (+e.key - 1));
  else if (page === "home") {
    if (["ArrowUp", "ArrowDown", "KeyW", "KeyS"].includes(e.code)) {
      e.preventDefault();
      select(selected + (["ArrowUp", "KeyW"].includes(e.code) ? -1 : 1));
      music.play("tap");
    }
    if (e.code === "Enter" && !(e.target instanceof HTMLButtonElement))
      act(menu[selected][0]);
  } else if (page === "play" && e.code === "Space") {
    e.preventDefault();
    g?.transform();
  } else if (page === "level" && ["1", "2", "3"].includes(e.key))
    act("pick" + (+e.key - 1));
});
window.onkeyup = (e) => keys.delete(e.code);
window.onblur = () => {
  keys.clear();
  ax = ay = 0;
  if (page === "play" && g?.state === "play") show("pause");
};
document.onfullscreenchange = () => {
  if (page === "home") show(page);
};
let origin: number[] = [];
const pad = document.querySelector("#stage") as HTMLElement;
pad.onpointerdown = (e) => {
  if (page === "play") {
    pad.setPointerCapture(e.pointerId);
    origin = [e.clientX, e.clientY];
  }
};
pad.onpointermove = (e) => {
  if (origin.length) {
    ax = e.clientX - origin[0];
    ay = e.clientY - origin[1];
  }
};
pad.onpointerup = pad.onpointercancel = () => {
  origin = [];
  ax = ay = 0;
};
const down = (k: string, a: string) =>
  Number(keys.has("Key" + k) || keys.has("Arrow" + a));
field.tick = (ms) => {
  if (!g || page !== "play") return;
  elapsed += Math.min(100, ms) * mult;
  const x = ax || ay ? ax : down("D", "Right") - down("A", "Left"),
    y = ax || ay ? ay : down("S", "Down") - down("W", "Up");
  while (elapsed >= 1000 / 60 && g.state === "play") {
    g.step(1 / 60, x, y);
    elapsed -= 1000 / 60;
  }
  if (!g.finished) {
    music.mix.scene(g.boss ? "bosses" : "stages/sankei", g.state !== "play");
    if (g.state === "play") music.mix.stage(g);
  }
  music.track =
    g.state === "win"
      ? 5
      : g.state === "loss"
        ? 6
        : g.boss
          ? g.boss.k === 10
            ? 4
            : 3
          : g.progress > 420 || g.form > 0 || g.corruption >= 2
            ? 2
            : 1;
  updateHUD(g, save.options.fps || dev ? field.game.loop.actualFps : 0);
  if (g.state !== "play") {
    elapsed = 0;
    if (g.state === "win" || g.state === "loss") {
      ending += ms;
      if (ending >= (g.state === "win" && save.options.dissolve ? 1440 : 800)) {
        end();
        show("end");
      }
    } else show(g.state);
  }
};
show("home");
startEngine(field);
