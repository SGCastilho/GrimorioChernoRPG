import { defineConfig, loadEnv } from "vite";
import { cpSync, copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { root, scan, report } from "./tools/audio.mjs";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_HALL_");
  if (
    env.VITE_HALL_PUBLISHABLE_KEY &&
    !env.VITE_HALL_PUBLISHABLE_KEY.startsWith("sb_publishable_")
  )
    throw Error("Use somente uma chave pública do ranking.");
  return {
    base: "./",
    build: { chunkSizeWarningLimit: 1600, copyPublicDir: false },
    server: {
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem}",
          "**/.git/**",
          "**/audio-local/**",
        ],
      },
    },
    plugins: [
      {
        name: "cherno-audio",
        configureServer(server) {
          const local = mode === "private-audio";
          let allowed = new Map();
          server.middlewares.use((req, res, next) => {
            const url = req.url?.split("?")[0] || "";
            if (url === "/assets/audio/audio-manifest.json") {
              const pub = scan(),
                extra = local
                  ? scan("audio-local", true)
                  : { files: {}, issues: [] };
              allowed = new Map(
                Object.values(extra.files)
                  .flat()
                  .map((f: any) => [f.url.slice(1).split("?")[0], f.ext]),
              );
              res.setHeader("Content-Type", "application/json");
              res.setHeader("Cache-Control", "no-store");
              res.end(
                JSON.stringify(
                  report({
                    files: { ...pub.files, ...extra.files },
                    issues: [...pub.issues, ...extra.issues],
                  }),
                ),
              );
              return;
            }
            if (url.startsWith("/__audio/")) {
              if (!local || !allowed.has(url)) {
                res.statusCode = 404;
                res.end();
                return;
              }
              res.setHeader(
                "Content-Type",
                "audio/" +
                  (allowed.get(url) === "mp3" ? "mpeg" : allowed.get(url)),
              );
              res.end(readFileSync("audio-local/" + url.slice(9)));
              return;
            }
            next();
          });
        },
        writeBundle({ dir }) {
          const target = resolve(dir!);
          cpSync("public", target, {
            recursive: true,
            filter: (f) => resolve(f) !== resolve(root),
          });
          const out = resolve(target, "assets/audio");
          mkdirSync(out, { recursive: true });
          const data = report(scan());
          if (data.issues.length)
            throw Error("Confira npm run audio:validate antes de distribuir");
          for (const entry of Object.values(data.files).flat() as any[]) {
            const path = entry.url.split("?")[0].slice(2);
            mkdirSync(dirname(resolve(target, path)), { recursive: true });
            copyFileSync("public/" + path, resolve(target, path));
          }
          copyFileSync(
            root + "/audio-manifest.json",
            out + "/audio-manifest.json",
          );
        },
      },
    ],
  };
});
