const files = (window as Window & { embedded?: Record<string, string> })
  .embedded;
export function asset(path: string) {
  return files?.[path] ?? path;
}
export function markup(html: string) {
  return files
    ? html.replace(/\.\/assets\/[\w./-]+\.(?:png|webp)/g, asset)
    : html;
}
