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
export function sigil(type) {
  const mark = el('span', type.icon||'✦', 'sigil');
  if(type.color) mark.style.color=type.color;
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
  if (article.attributes?.length || article.tags?.length || article.secondary?.length) {
    const sheet=el('aside',undefined,'article-sheet');
    sheet.append(el('h2','Ficha'));
    const list=el('dl');
    for(const f of article.attributes||[]) {
      const value=Array.isArray(f.value)?f.value.join(', '):typeof f.value==='boolean'?(f.value?'Sim':'Não'):String(f.value);
      list.append(el('dt',f.name),el('dd',value));
    }
    if(article.secondary?.length) list.append(el('dt','Também é'),el('dd',article.secondary.map(t=>t.name).join(', ')));
    sheet.append(list,tagBadges(article.tags));
    host.classList.add('with-sheet');host.append(sheet);
  }
}
export function tagBadges(tags=[],limit=tags.length) {
  const box=el('div',undefined,'tag-badges');
  for(const tag of tags.slice(0,limit)) {
    const badge=el('span',tag.name,'badge');
    badge.style.borderColor=tag.color;
    box.append(badge);
  }
  if(tags.length>limit) box.append(el('small','+'+(tags.length-limit)));
  return box;
}
export function tagFilter() {
  const box=el('details',undefined,'tag-filter');
  const title=el('summary','Tags');
  const options=el('div',undefined,'check-list');
  box.append(title,options);
  const selected=new Set();
  return {
    box,value:()=>[...selected].join(','),
    reset(){selected.clear();for(const cb of options.querySelectorAll('input')) cb.checked=false;title.textContent='Tags';},
    draw(tags,refilter) {
      options.replaceChildren();
      for(const tag of tags) {
        const label=el('label',tag.name), cb=el('input');cb.type='checkbox';cb.checked=selected.has(tag.id);
        cb.onchange=()=>{if(cb.checked)selected.add(tag.id);else selected.delete(tag.id);title.textContent=selected.size?'Tags · '+selected.size:'Tags';refilter();};
        label.prepend(cb);options.append(label);
      }
      if(!tags.length) options.append(el('small','Nenhuma tag associada.'));
    }
  };
}
export function contentText(doc) {
  if (doc?.version === 1 && typeof doc.text === 'string') return doc.text;
  return doc && Object.keys(doc).length ? JSON.stringify(doc, null, 2) : '';
}
