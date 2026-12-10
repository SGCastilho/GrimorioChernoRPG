import {el,link,request,action} from './common.js';

const sidebar = document.getElementById('sidebar');
const nav = document.getElementById('navContent');
const isStudio = location.pathname.endsWith('/gestao.html');
const {GRIMORIO_STATIC_NAV: entries, GRIMORIO_NAV_ICONS: icons} = window;

function icon(markup) {
  const svg = markup.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  return document.importNode(doc.documentElement, true);
}
function navLink(label, href, graphic, current) {
  const item = link('', href);
  item.className = 'nav-item' + (current ? ' active' : '');
  item.append(icon(graphic), el('span', label, 'nav-label'));
  if (current) item.setAttribute('aria-current', 'page');
  return item;
}

const first = el('div', undefined, 'nav-section');
first.append(el('div','Início','nav-title'));
for (const entry of entries) {
  first.append(navLink(entry.label, entry.href || '/#/'+entry.view,
    entry.icon, entry.href === '/wiki' && !isStudio));
}
first.append(navLink('Classes','/#/classes',icons.classes,false));
nav.append(first);
const account = el('div', undefined, 'nav-section');
account.append(el('div','Administração','nav-title'),navLink('Grimório Admin','/admin',icons.admin,false));
nav.append(account);

const updateSession = async () => {
  try {
    const session = await request('/api/admin/session');
    if (session.authenticated) account.append(navLink('Oficina da Wiki','/wiki/gestao.html',icons.wiki,isStudio));
  } catch {
    // A navegação pública continua disponível quando o Admin está indisponível.
  }
};
updateSession();

document.querySelector('#openMenu').addEventListener('click', () => window.toggleSidebar());
sidebar.querySelector('.sidebar-mobile-close').addEventListener('click', () => window.toggleSidebar(false));
