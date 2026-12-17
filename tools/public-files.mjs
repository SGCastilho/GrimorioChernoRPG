// Arquivos estáticos do site e recursos distribuíveis do módulo Foundry.
export const publicDirectories = ['admin', 'assets', 'css', 'data', 'foundry', 'js', 'wiki', 'games/sankei'];
export const publicRootFiles = ['index.html', 'manifest.json'];

export function isPublicFile(relative) {
  if (/[\\:\x00-\x1f]/.test(relative) || relative.split('/').some(part =>
    !part || part.startsWith('.') || /[. ]$/.test(part))) return false;
  if (publicRootFiles.includes(relative)) return true;
  return /^(?:admin\/index\.html|wiki\/(?:index\.html|gestao\.html|atlas\.svg|css\/[\w-]+\.css|js\/[\w-]+\.js))$/.test(relative)
    || /^games\/sankei\/assets\/audio\/(?:audio-manifest\.json|[a-z0-9-]+(?:\/[a-z0-9-]+)+\.(?:ogg|mp3|wav))$/.test(relative)
    || /^games\/sankei\/(?:index\.html|assets\/[\w./-]+\.(?:js|css|png|webp|jpe?g|svg|woff2?)|licenses\/[\w-]+\.txt)$/i.test(relative)
    || /^(?:js|data)\/.+\.js$/.test(relative)
    || /^css\/.+\.css$/.test(relative)
    || /^assets\/.+\.(?:png|jpe?g|webp|gif|svg|woff2?)$/i.test(relative)
    || /^foundry\/grimorio-importer\/(?:module\.json|README\.md|scripts\/.+\.js|templates\/.+\.hbs|lang\/.+\.json|styles\/.+\.css|packs\/.+\.(?:ldb|log|db|json))$/.test(relative);
}
