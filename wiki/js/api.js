export async function fetchWorlds(page) {
  const response = await fetch('/api/wiki/public?op=worlds&page=' + page + '&limit=12', {
    credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Wiki indisponível');
  const data = await response.json();
  if (!data.ok || !Array.isArray(data.worlds)) throw new Error('Resposta inválida');
  return data;
}
