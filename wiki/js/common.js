export async function request(url, init) {
  let response;
  try { response = await fetch(url, { cache: 'no-store', ...init }); }
  catch { throw new Error('Falha de conexão. Confira a rede e tente novamente.'); }
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) throw new Error('Sessão expirada. Entre novamente no Grimório Admin.');
  if (!response.ok || !body.ok)
    throw new Error(body.error?.message || 'Não foi possível concluir a operação.');
  return body;
}
export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function link(text, href) {
  const a = el('a', text);
  a.href = href;
  return a;
}
export function action(text, fn) {
  const b = el('button', text);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
export const typeStyle = {
  personagem: ['♙', 'lilás'],
  divindade: ['☀', 'ouro'],
  local: ['⌖', 'verde'],
  organizacao: ['⚑', 'azul'],
  criatura: ['♞', 'cobre'],
  item: ['◇', 'ouro'],
  evento: ['☄', 'azul'],
  conceito: ['✧', 'lilás'],
  raca: ['❖', 'verde'],
  'resumo-de-sessao': ['▤', 'cobre'],
  rota: ['➳', 'azul']
};
export function sigil(slug) {
  const [icon, tone] = Object.hasOwn(typeStyle, slug) ? typeStyle[slug] : ['✦', 'ouro'];
  const mark = el('span', icon, 'sigil ' + tone);
  mark.setAttribute('aria-hidden', 'true');
  return mark;
}
export function renderArticle(host, article) {
  host.replaceChildren(
    el('p', article.type_name || 'Artigo', 'kicker'),
    el('h1', article.title),
    el('p', article.summary, 'standfirst'),
    el('div', contentText(article.content), 'article-body')
  );
}
export function contentText(doc) {
  if (doc?.version === 1 && typeof doc.text === 'string') return doc.text;
  return doc && Object.keys(doc).length ? JSON.stringify(doc, null, 2) : '';
}
