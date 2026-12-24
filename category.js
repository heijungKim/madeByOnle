import { $, api, esc } from './common.js?v=b6cb1aed';
import { ITEMS, CATS, PLACES, price, pick, shelf, bindHearts } from './items.js?v=b6cb1aed';
import { nav as pv } from './nav.js?v=b6cb1aed';
import { ask } from './runtime.js?v=b6cb1aed';

export default async function () {

const { catalog, shop } = await api('/config');
const qs = new URLSearchParams(pv.search);
const c = CATS.find(x => x.id === qs.get('c')), q = (qs.get('q') ?? '').trim();
let d = PLACES.find(x => x.id === qs.get('for')), dir = 0;
const kind = i => catalog.find(p => p.id === i.product)?.name ?? '';
let base = ITEMS.filter(i => !c || i.cat === c.id);
if (q) base = base.filter(i => q.split(/\s+/).every(w => `${i.name} ${i.desc} ${kind(i)}`.includes(w)));
const places = c?.groups && !d ? [] : PLACES.filter(x => x === d || base.some(i => i.place === x.id)); // 묶음이 있는 분류에서는 기준이 겹치지 않게 숨깁니다.
const url = () => { const u = new URLSearchParams(Object.entries({ c: c?.id, for: d?.id, q }).filter(([, v]) => v)); return `/category${u.size ? `?${u}` : ''}`; };
const whole = !c && !q; // 분류별로 나눠 보여 주는 전체 화면

$('#cat').innerHTML = `<header class="cathead"><div><h1>${q ? `‘${esc(q)}’ 찾은 제품` : c?.name ?? '전체 제품'}</h1><p>${c ? c.desc : '크기와 소재는 상세 페이지에서 바꿀 수 있습니다.'}</p></div>
    <div class="cattools"><form class="find" action="/category" role="search"><input name="q" type="search" aria-label="제품 검색" placeholder="제품 이름으로 찾기" maxlength="40" value="${esc(q)}"><button>찾기</button></form>
      ${places.length > 1 || d ? `<select id="place" aria-label="쓰는 곳"><option value="">쓰는 곳 전체</option>${places.map(x => `<option value="${x.id}" ${x === d ? 'selected' : ''}>${x.name}</option>`).join('')}</select>` : ''}
      <select id="sort" aria-label="정렬"><option value="">추천순</option><option value="1">낮은 가격순</option><option value="-1">높은 가격순</option></select></div></header>
  <nav class="cattabs" aria-label="분류"><a href="/category" ${whole ? 'aria-current="true"' : ''}>전체</a>${CATS.map(x => `<a href="/category?c=${x.id}" data-c="${x.id}" ${x === c ? 'aria-current="true"' : ''}>${x.name}</a>`).join('')}</nav>
  <p class="sr" role="status" id="count"></p><div id="cards"></div>`;

const tabs = $('.cattabs');
function mark(id) {
  for (const a of tabs.children) (a.dataset.c ?? '') === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  const a = tabs.querySelector('[aria-current]'); if (a) tabs.scrollLeft = a.offsetLeft - (tabs.clientWidth - a.offsetWidth) / 2;
}
// 전체 화면에서는 탭이 그 분류 자리로 내려가고, 지금 보고 있는 분류를 표시합니다.
const spy = () => {
  const l = whole ? [...document.querySelectorAll('.catsec')] : []; if (!l.length) return;
  const id = scrollY < 80 ? '' : l.findLast(x => x.getBoundingClientRect().top < innerHeight * .35)?.dataset.c ?? '';
  if (id !== (tabs.querySelector('[aria-current]')?.dataset.c ?? '')) mark(id);
};
document.addEventListener('scroll', spy, { passive: true });
tabs.addEventListener('click', e => {
  const a = e.target.closest('a'), to = whole && a && !e.ctrlKey && !e.metaKey && !e.shiftKey && $('.catsec') && (a.dataset.c ? $(`#sec-${a.dataset.c}`) : document.body);
  if (!to) return;
  e.preventDefault(); e.stopPropagation(); to === document.body ? scrollTo(0, 0) : to.scrollIntoView();
});

function draw() {
  const of = i => price(i, catalog, shop), l = base.filter(i => !d || i.place === d.id);
  if (dir) l.sort((a, b) => dir * (of(a) - of(b)));
  $('#count').textContent = `${l.length}개`;
  const split = whole && !d && !dir, grouped = c?.groups && !q && !d && !dir;
  const sec = (id, title, side, list, k, more = '') => `<section class="catsec" id="${id}" data-c="${id.slice(4)}" aria-labelledby="h-${id}"><header><h2 id="h-${id}">${title}</h2>${side}${more}</header>${shelf(list, catalog, shop, { flip: k % 2 === 1 })}</section>`;
  $('#cards').innerHTML = split ? CATS.map((x, k) => {
    const own = l.filter(i => i.cat === x.id), to = `/category?c=${x.id}`;
    const side = x.groups ? `<nav class="by" aria-label="${x.name} 고르는 기준">${x.groups.map(g => `<a href="${to}#g-${g.id}">${g.name}</a>`).join('')}</nav>` : `<p>${x.desc}</p>`;
    return sec(`sec-${x.id}`, x.name, side, x.top ? pick(x.top) : own, k, own.length > 5 ? `<a class="under" href="${to}">${own.length}개 모두 보기</a>` : '');
  }).join('') : grouped ? `<nav class="by jump" aria-label="고르는 기준"><span>고르는 기준</span>${c.groups.map(g => `<a href="#g-${g.id}">${g.name} <small>${g.items.length}</small></a>`).join('')}</nav>${c.groups.map((g, k) => sec(`g-${g.id}`, g.title, `<p>${g.desc}</p>`, pick(g.items), k)).join('')}`
    : l.length ? `<p class="catcount" aria-hidden="true">${l.length}개</p>${shelf(l, catalog, shop, { lead: !dir && !q })}` : '<div class="empty"><p>조건에 맞는 제품이 없습니다.</p><a class="btn" href="/category">전체 제품 보기</a></div>';
  mark(c?.id ?? (q ? null : ''));
  spy();
}
$('#sort').onchange = e => { dir = Number(e.target.value); draw(); };
if ($('#place')) $('#place').onchange = e => { d = PLACES.find(x => x.id === e.target.value); draw(); };
bindHearts($('#cards'));
draw();
if (qs.has('find')) $('.find input').focus();
if (location.hash.startsWith('#g-')) $(location.hash)?.scrollIntoView();

}
