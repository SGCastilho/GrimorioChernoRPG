import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  watch,
  openSync,
  closeSync,
  readSync,
  lstatSync,
} from "node:fs";
import { join, dirname, relative, resolve as full } from "node:path";
import { pathToFileURL } from "node:url";
import {
  catalog,
  list,
  resolve,
  hasSynth,
  fallbacks,
} from "../src/audio/catalog.js";
export const root = "public/assets/audio";
function write(path, s) {
  if (!existsSync(path) || readFileSync(path, "utf8") !== s)
    writeFileSync(path, s);
}
function valid(path, ext) {
  const fd = openSync(path, "r"),
    buf = Buffer.alloc(128);
  try {
    if (readSync(fd, buf, 0, 128, 0) < 24) return false;
  } finally {
    closeSync(fd);
  }
  const header = buf.toString("latin1");
  return ext === "wav"
    ? header.startsWith("RIFF") && header.slice(8, 12) === "WAVE"
    : ext === "ogg"
      ? header.startsWith("OggS") && /vorbis|OpusHead/.test(header)
      : header.startsWith("ID3") || (buf[0] === 255 && (buf[1] & 224) === 224);
}
export function scan(base = root, local = false) {
  const files = {},
    issues = [];
  if (!existsSync(base)) return { files, issues };
  if (lstatSync(base).isSymbolicLink()) throw Error("Raiz de áudio inválida");
  const weights = join(base, "weights.json");
  let rules = {};
  if (existsSync(weights) && !lstatSync(weights).isSymbolicLink()) {
    try {
      const values = JSON.parse(readFileSync(weights, "utf8"));
      for (const [k, v] of Object.entries(values)) {
        if (typeof v !== "number" || v <= 0 || v > 1000)
          issues.push("Peso inválido · " + k);
        else rules[k] = v;
      }
    } catch {
      issues.push("Formato incompatível · weights.json");
    }
  }
  function visit(dir) {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, item.name),
        name = relative(base, path).replaceAll("\\", "/");
      if (item.isSymbolicLink()) {
        issues.push("Link ignorado · " + name);
        continue;
      }
      if (item.isDirectory()) {
        visit(path);
        continue;
      }
      if (name === "weights.json") continue;
      if (
        ["LEIA-ME.md", "audio-manifest.json", ".gitkeep"].includes(
          name.split("/").at(-1),
        )
      )
        continue;
      const m = /^([a-z0-9/-]+?)(?:-(\d{2,3}))?\.(ogg|wav|mp3)$/.exec(name);
      if (!m) {
        issues.push("Nome ou formato inválido · " + name);
        continue;
      }
      const [, id, n, ext] = m;
      if (!catalog.has(id)) {
        issues.push("Sem evento associado · " + name);
        continue;
      }
      try {
        if (!valid(path, ext)) throw Error();
      } catch {
        issues.push("Formato incompatível · " + name);
        continue;
      }
      const variants = (files[id] ??= []);
      if (variants.some((v) => v.variant === (n || "base"))) {
        issues.push("Variante em conflito · " + name);
        continue;
      }
      const stat = lstatSync(path);
      variants.push({
        url:
          (local ? "./__audio/" : "./assets/audio/") +
          name +
          "?v=" +
          Math.round(stat.mtimeMs),
        ext,
        variant: n || "base",
        local,
        weight: rules[name] ?? 1,
      });
    }
  }
  visit(base);
  return { files, issues };
}
export function report({ files, issues }) {
  const missing = list.filter((e) => !files[e.id]).map((e) => e.id);
  return {
    files,
    issues,
    missing,
    configured: list.length,
    own: Object.keys(files).length,
  };
}
export function generate() {
  for (const e of list) {
    const dir = join(root, dirname(e.id));
    mkdirSync(dir, { recursive: true });
    write(join(dir, ".gitkeep"), "");
  }
  const data = report(scan());
  write(root + "/audio-manifest.json", JSON.stringify(data, null, 2) + "\n");
  const rows = list.map((e) => {
    const match = resolve(data.files, e.id);
    const fallback = fallbacks(e.id).slice(1).join(" → ") || "—";
    return (
      [
        "| " + (e.hero || e.group),
        e.title,
        e.evolved ? "Sim" : "—",
        e.event,
        "`" + root + "/" + e.id + ".ogg`",
        fallback,
        match === e.id
          ? "Próprio"
          : match
            ? "Alternativo"
            : hasSynth(e)
              ? "Síntese"
              : "Sem arquivo",
      ].join(" | ") + " |"
    );
  });
  write(
    "docs/AUDIO_ASSET_CATALOG.md",
    "# Catálogo de áudio de Cherno Survivals\n\nGerado por `npm run audio:scan`. Todos os eventos aceitam .ogg, .mp3 ou .wav e variantes numeradas. A coluna de estado considera somente os arquivos de distribuição.\n\n" +
      data.own +
      " eventos com arquivo próprio de " +
      list.length +
      ".\n\n| Origem | Arte | Evolução | Evento | Caminho sugerido | Alternativas | Estado |\n|---|---|---|---|---|---|---|\n" +
      rows.join("\n") +
      "\n",
  );
  console.log(
    "Eventos",
    data.configured,
    "· com arquivo",
    data.own,
    "· ausentes",
    data.missing.length,
    "· alertas",
    data.issues.length,
  );
  data.issues.forEach((x) => console.warn(x));
  return data;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(full(process.argv[1])).href
) {
  const data = generate();
  if (process.argv.includes("--validate") && data.issues.length)
    process.exitCode = 1;
  if (process.argv.includes("--watch")) {
    let timer;
    watch(root, { recursive: true }, (_, f) => {
      if (f?.endsWith("audio-manifest.json")) return;
      clearTimeout(timer);
      timer = setTimeout(generate, 300);
    });
  }
}
