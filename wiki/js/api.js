export async function wikiPublic(op, params = {}) {
  const response = await fetch('/api/wiki/public?' + new URLSearchParams({op,...params}), {
    credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error?.message || 'Wiki indisponível');
  return data;
}
export const fetchWorlds = page => wikiPublic('worlds',{page,limit:12});
