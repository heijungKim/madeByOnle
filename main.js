import { PAGES } from './pages.js?v=b6cb1aed';
import { headerState } from './common.js?v=b6cb1aed';
import { ITEMS, CATS } from './items.js?v=b6cb1aed';
import { ready, shop } from './runtime.js?v=b6cb1aed';
import { nav } from './nav.js?v=b6cb1aed';
import { pageVars } from './vars.js?v=b6cb1aed';

const PATHS = { '/': 'index', '/design': 'design', '/cart': 'cart', '/complete': 'complete', '/order': 'order', '/admin': 'admin' };
const EXTRA = ['make', 'product', 'category', 'checkout', 'wish', 'login', 'signup', 'find', 'reset', 'mypage', 'guide', 'faq', 'contact', 'notice', 'about', 'terms', 'privacy'];
for (const p of EXTRA) PATHS['/' + p] = p;
PATHS['/404'] = 'notfound';
const HASH = { notfound: 'notfound', index: 'home', design: 'design', cart: 'cart', complete: 'complete', order: 'order', admin: 'admin', ...Object.fromEntries(EXTRA.map(p => [p, p])) };
const RUN = {
  index: () => import('./home.js?v=b6cb1aed'), design: () => import('./editor.js?v=b6cb1aed'), cart: () => import('./cart.js?v=b6cb1aed'),
  complete: () => import('./complete.js?v=b6cb1aed'), order: () => import('./order.js?v=b6cb1aed'), admin: () => import('./admin.js?v=b6cb1aed'),
  make: () => import('./make.js?v=b6cb1aed'), category: () => import('./category.js?v=b6cb1aed'), wish: () => import('./wish.js?v=b6cb1aed'), mypage: () => import('./mypage.js?v=b6cb1aed'), checkout: () => import('./checkout.js?v=b6cb1aed'),
  ...Object.fromEntries(['login', 'signup', 'find', 'reset', 'notfound'].map(p => [p, () => import('./auth.js?v=b6cb1aed')])),
  product: () => import('./product.js?v=b6cb1aed'), contact: () => import('./contact.js?v=b6cb1aed'), notice: () => import('./notice.js?v=b6cb1aed'),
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
  if (kind === 'product') return ITEMS.some(i => i.id === id) ? `/product?item=${id}` : `/product?id=${id}`;
  return kind && (CATS.some(c => c.id === id) ? `/category?c=${id}` : `/category?for=${id}`);
}
const fromHash = () => deep() ?? Object.keys(PATHS).find(p => HASH[PATHS[p]] === location.hash.slice(1) && p !== '/complete') ?? '/';
listen.call(window, 'hashchange', () => { if (location.hash.slice(1) !== shown) nav.go(fromHash()); });

await ready;
nav.go(fromHash());
