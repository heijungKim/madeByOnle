import { PAGES } from './pages.js?v=95161223';
import { headerState } from './common.js?v=95161223';
import { ITEMS, GONE, PLACES, catOf } from './items.js?v=95161223';
import { ready, shop, seo } from './runtime.js?v=95161223';
import { keyOf, metaOf } from './seo.js?v=95161223';
import { nav } from './nav.js?v=95161223';
import { pageVars } from './vars.js?v=95161223';

const PATHS = { '/': 'index', '/design': 'design', '/cart': 'cart', '/complete': 'complete', '/order': 'order', '/admin': 'admin' };
const EXTRA = ['make', 'product', 'category', 'checkout', 'wish', 'login', 'signup', 'find', 'reset', 'mypage', 'guide', 'faq', 'contact', 'notice', 'about', 'terms', 'privacy'];
for (const p of EXTRA) PATHS['/' + p] = p;
PATHS['/404'] = 'notfound';
const HASH = { notfound: 'notfound', index: 'home', design: 'design', cart: 'cart', complete: 'complete', order: 'order', admin: 'admin', ...Object.fromEntries(EXTRA.map(p => [p, p])) };
const RUN = {
  index: () => import('./home.js?v=95161223'), design: () => import('./editor.js?v=95161223'), cart: () => import('./cart.js?v=95161223'),
  complete: () => import('./complete.js?v=95161223'), order: () => import('./order.js?v=95161223'), admin: () => import('./admin.js?v=95161223'),
  make: () => import('./make.js?v=95161223'), category: () => import('./category.js?v=95161223'), wish: () => import('./wish.js?v=95161223'), mypage: () => import('./mypage.js?v=95161223'), checkout: () => import('./checkout.js?v=95161223'),
  ...Object.fromEntries(['login', 'signup', 'find', 'reset', 'notfound'].map(p => [p, () => import('./auth.js?v=95161223')])),
  product: () => import('./product.js?v=95161223'), contact: () => import('./contact.js?v=95161223'), notice: () => import('./notice.js?v=95161223'),
};
const app = document.getElementById('app');
let current = '', shown = '';

// 화면을 떠날 때 그 화면이 걸어 둔 전역 이벤트를 함께 거둡니다.
let bound = [];
for (const t of [window, document]) {
  const add = t.addEventListener;
  t.addEventListener = function (...a) { if (current) bound.push([t, a]); return add.apply(t, a); };
}
const listen = EventTarget.prototype.addEventListener;

nav.go = async url => {
  const u = new URL(url, 'https://preview.invalid');
  const page = PATHS[u.pathname] ?? 'notfound';
  nav.hash = u.hash;
  if (page === 'admin' && current === 'admin') return window.dispatchEvent(new Event('previewhash'));
  if (['index', 'make'].includes(page) && current === page) return u.hash ? document.querySelector(u.hash)?.scrollIntoView() : scrollTo(0, 0);
  for (const [t, a] of bound) t.removeEventListener(...a);
  bound = [];
  nav.search = u.search; current = page;
  const s = shop();
  const vars = pageVars(s);
  app.className = PAGES[page].cls;
  app.innerHTML = PAGES[page].html.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
  scrollTo(0, 0);
  const g = k => new URLSearchParams(u.search).get(k);
  shown = page === 'product' ? `product-${g('item') ?? g('id') ?? ITEMS[0].id}` : page === 'category' && (g('c') || g('for')) ? `category-${g('c') || g('for')}` : HASH[page];
  if (location.hash !== `#${shown}`) location.hash = shown;
  const key = keyOf(u.pathname, g), m = key && metaOf(key, seo(), s);
  document.title = m ? m.title : PAGES[page].title.replace('{{shop}}', s.name);
  if (m) document.querySelector('meta[name=description]')?.setAttribute('content', m.description);
  headerState();
  for (const b of document.querySelectorAll('.pvbar a')) b.toggleAttribute('aria-current', (b.dataset.v === 'admin') === (page === 'admin'));
  try { await (await RUN[page]?.())?.default(); if (page !== 'admin' && u.hash) setTimeout(() => document.querySelector(u.hash)?.scrollIntoView({ behavior: 'instant' }), 60); }
  catch (e) { console.error(e); app.insertAdjacentHTML('beforeend', '<p class="notice">화면을 불러오지 못했습니다. 새로고침해 주세요.</p>'); }
};

listen.call(document, 'click', e => {
  const a = e.target.closest?.('a[href]'); if (!a) return;
  const h = a.getAttribute('href');
  if (h.startsWith('/api/')) return e.preventDefault();
  if (h.startsWith('/')) { e.preventDefault(); nav.go(h); }
  else if (h.startsWith('#')) { e.preventDefault(); current === 'admin' ? nav.go('/admin' + h) : document.querySelector(h)?.scrollIntoView(); }
});
listen.call(document, 'submit', e => { if (e.target.matches('.find')) { e.preventDefault(); nav.go(`/category?q=${encodeURIComponent(e.target.q.value)}`); } });
function deep() {
  const [, kind, id] = /^#(product|category)-([\w-]+)$/.exec(location.hash) ?? [];
  if (kind === 'product') return ITEMS.some(i => i.id === id) || GONE[id] ? `/product?item=${id}` : `/product?id=${id}`;
  return kind && (catOf(id) ? `/category?c=${catOf(id).id}` : PLACES.some(x => x.id === id) ? `/category?for=${id}` : '/category');
}
const fromHash = () => deep() ?? Object.keys(PATHS).find(p => HASH[PATHS[p]] === location.hash.slice(1) && p !== '/complete') ?? '/';
listen.call(window, 'hashchange', () => { if (location.hash.slice(1) !== shown) nav.go(fromHash()); });

await ready;
nav.go(fromHash());
