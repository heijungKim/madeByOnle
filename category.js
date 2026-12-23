import { $, api, esc } from './common.js';
import { ITEMS, CATS, PLACES, price, card, bindHearts } from './items.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

const { catalog, shop } = await api('/config');
const qs = new URLSearchParams(pv.search);
const c = CATS.find(x => x.id === qs.get('c')), d = PLACES.find(x => x.id === qs.get('for')), q = (qs.get('q') ?? '').trim();
const name = i => catalog.find(p => p.id === i.product)?.name ?? '';
let list = ITEMS.filter(i => (!c || c.products.includes(i.product)) && (!d || i.place === d.id));
if (q) list = list.filter(i => q.split(/\s+/).every(w => `${i.name} ${i.desc} ${name(i)}`.includes(w)));
const url = o => { const u = new URLSearchParams(Object.entries({ c: c?.id, for: d?.id, ...o }).filter(([, v]) => v)); return `/category${u.size ? `?${u}` : ''}`; };
const title = q ? `‘${esc(q)}’ 찾은 제품` : [c?.name, d?.name].filter(Boolean).join(', ') || '전체 제품';
const cur = on => (on ? 'aria-current="true"' : '');

$('#cat').innerHTML = `<header class="pagehead"><h1>${title}</h1><p>${c && !d ? c.desc : '쓰임에 맞는 크기와 소재를 골라 두었습니다. 상세 페이지에서 바꿔 볼 수 있습니다.'}</p>
    <form class="find" action="/category" role="search"><input name="q" type="search" aria-label="제품 검색" placeholder="제품 이름으로 찾기" maxlength="40" value="${esc(q)}"><button>찾기</button></form></header>
  <div class="listpage"><div class="filters"><nav class="line" aria-label="분류"><a class="txt" href="${url({ c: '' })}" ${cur(!c)}>전체</a>${CATS.map(x => `<a class="txt" href="${url({ c: x.id })}" ${cur(x === c)}>${x.name}</a>`).join('')}</nav>
  <nav class="line" aria-label="쓰임"><span class="ol">어디에 쓰시나요?</span>${PLACES.map(x => `<a class="txt" href="${url({ for: x === d ? '' : x.id })}" ${cur(x === d)}>${x.name}</a>`).join('')}</nav></div>
  <div class="listbar"><span>${list.length}개</span><select id="sort" aria-label="정렬"><option value="">추천순</option><option value="1">낮은 가격순</option><option value="-1">높은 가격순</option></select></div>
  <ul class="cards" id="cards"></ul></div>`;
function draw() {
  const dir = Number($('#sort').value), of = i => price(i, catalog, shop);
  const l = dir ? [...list].sort((a, b) => dir * (of(a) - of(b))) : list;
  $('#cards').innerHTML = l.map(i => card(i, catalog, shop)).join('') || `<li class="empty" style="grid-column:1/-1"><p>조건에 맞는 제품이 없습니다.</p><a class="btn" href="/category">전체 제품 보기</a></li>`;
}
$('#sort').onchange = draw;
bindHearts($('#cards'));
draw();
if (qs.has('find')) $('.find input').focus();

}
