import { fetchWorlds, wikiPublic } from './api.js';
const $=id=>document.getElementById(id);
const choices=$('choices'), notice=$('notice'), paging=$('paging'), retry=$('retry'), title=$('catalog-title'), description=$('description');
const initial=new URLSearchParams(location.search); let selected=null, currentPage=1, entityPage=1, serial=0, list=false, debounce;
const url=(world,entity)=>'/wiki?'+new URLSearchParams(entity?{world,entity}:{world});
const make=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
function selectWorld(button,world) {
  for(const item of choices.children)item.setAttribute('aria-pressed',String(item===button));
  selected=world; title.textContent=world.name;description.textContent=world.description;
  $('search').value='';$('type-filter').replaceChildren(new Option('Todos',''));$('explorer').hidden=false; $('article').hidden=true;
  history.replaceState(null,'',url(world.slug)); loadEntities(1);
}
function worldButton(world){const b=make('button','',world.name);b.type='button';b.setAttribute('aria-pressed','false');b.onclick=()=>selectWorld(b,world);return b;}
async function load(page){
  choices.replaceChildren();selected=null;serial++;$('explorer').hidden=true;title.textContent='Em preparação';description.textContent='Selecione um mundo.';notice.textContent='Carregando mundos…';paging.hidden=retry.hidden=true;
  try{const data=await fetchWorlds(page);currentPage=page;notice.textContent=data.worlds.length?'':'Nenhum mundo publicado nesta página.';choices.replaceChildren(...data.worlds.map(worldButton));
    const index=data.worlds.findIndex(w=>w.slug===initial.get('world'));
    if(choices.firstChild)selectWorld(choices.children[Math.max(0,index)],data.worlds[Math.max(0,index)]);
    // Links de mundos fora da primeira página ainda podem consultar o catálogo pelo slug.
    if(index<0&&page===1&&initial.has('world')){selected={slug:initial.get('world'),name:initial.get('world'),description:''};title.textContent=selected.name;description.textContent='';$('explorer').hidden=false;history.replaceState(null,'',url(selected.slug));loadEntities(1);}
    initial.delete('world');paging.hidden=page===1&&!data.hasMore;$('page').textContent='Página '+page;$('prev').disabled=page===1;$('next').disabled=!data.hasMore;
  }catch{notice.textContent='A Wiki está indisponível no momento. O compêndio continua acessível.';retry.hidden=false;}
}
async function loadEntities(page){if(!selected)return;const token=++serial; const world=selected.slug;const grid=$('entity-grid');grid.replaceChildren();$('entity-notice').textContent='Carregando entidades…';$('entity-paging').hidden=true;
  try{const filter=$('type-filter').value;const data=await wikiPublic('catalog',{world,q:$('search').value,...(filter?{type:filter}:{}),page,limit:12});if(token!==serial)return;
    entityPage=page; $('type-filter').replaceChildren(new Option('Todos',''),...data.types.map(t=>new Option(t.name,t.slug)));$('type-filter').value=filter;
    $('entity-notice').textContent=data.entities.length?'':'Nenhuma entidade encontrada.';
    for(const e of data.entities){const card=make('a','entity-card');card.href=url(world,e.slug);card.append(make('span','entity-emblem',e.typeName.slice(0,1)),make('span','kicker',e.typeName),make('h3','',e.title),make('p','',e.summary));grid.append(card);}
    $('entity-paging').hidden=page===1&&!data.hasMore;$('entity-page').textContent='Página '+page;$('entity-prev').disabled=page===1;$('entity-next').disabled=!data.hasMore;
  }catch(error){if(token===serial)$('entity-notice').textContent=error.message;}}
async function detail(world,entity){document.querySelector('.worlds').hidden=true;document.querySelector('.catalog').hidden=true;$('explorer').hidden=true;$('article').hidden=false;$('article-title').textContent='Carregando…';$('article-back').href=url(world);try{const {entity:e}=await wikiPublic('entity',{world,entity});$('article-type').textContent=e.typeName;$('article-title').textContent=e.title;$('article-summary').textContent=e.summary;$('article-body').textContent=e.body;document.title=e.title+' · Grimório';}catch(error){$('article-title').textContent='Entidade indisponível';$('article-body').textContent=error.message;}}
$('prev').onclick=()=>load(currentPage-1);$('next').onclick=()=>load(currentPage+1);retry.onclick=()=>load(currentPage);$('entity-prev').onclick=()=>loadEntities(entityPage-1);$('entity-next').onclick=()=>loadEntities(entityPage+1);$('search').oninput=()=>{clearTimeout(debounce);debounce=setTimeout(()=>loadEntities(1),250);};$('type-filter').onchange=()=>loadEntities(1);$('view-toggle').onclick=()=>{list=!list;$('entity-grid').classList.toggle('list-view',list);$('view-toggle').textContent=list?'Exibir cards':'Exibir lista';};
if(initial.has('world')&&initial.has('entity'))detail(initial.get('world'),initial.get('entity'));else load(1);
