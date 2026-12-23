import { $, api, esc } from './common.js';
import { won } from './pricing.js';
import { CATS, ITEMS, findItem, card, heartBtn, bindHearts } from './items.js';
import { mountMaker } from './maker.js';
import { mountGoods } from './goods.js';
import { INFO } from './product-info.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

const { catalog, shop } = await api('/config');
const item = findItem(new URLSearchParams(pv.search));
const p = catalog.find(x => x.id === item.product), i = INFO[p.id], cat = CATS.find(x => x.id === item.cat);
const same = ITEMS.filter(x => x !== item && (x.cat === item.cat || (item.place && x.place === item.place))).slice(0, 4);
const range = p.fixedSizes ? p.fixedSizes.map(([w, h]) => `${w}×${h}mm`).join(', ') : `최소 ${p.minSide}mm, 최대 ${p.maxShort.toLocaleString()}×${p.maxLong.toLocaleString()}mm`;
const extra = c => [c.perM2 && `1㎡당 ${won(c.perM2)}`, c.each && `개당 ${won(c.each)}`].filter(Boolean).join(' + ') || '추가금 없음';

$('#pd').innerHTML = `<p class="crumb"><a href="/">홈</a> / <a href="/category?c=${cat.id}">${cat.name}</a> / ${item.name}</p>
  <header class="pdhead"><h1>${item.name}</h1><p>${item.desc}</p>${heartBtn(item)}</header><div id="maker"></div>
  <p class="muted pdship">${esc(shop.leadTime)}, 배송비 ${won(shop.shippingFee)} (${won(shop.freeShippingOver)} 이상 무료)</p>
  <section class="pdsec"><h2>이런 곳에 씁니다</h2><ul class="uses">${i.use.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
  <section class="pdsec"><h2>고르는 방법</h2><div class="twocol">${i.points.map(([a, b]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div></section>
  <section class="pdsec"><h2>${p.goods ? '규격과 가격' : '크기와 가격 기준'}</h2><div class="tablewrap"><table><tbody>
    ${p.goods ? '' : `<tr><th>제작 크기</th><td class="w">${esc(range)}</td></tr>`}
    ${p.min ? `<tr><th>최저 가격</th><td class="w">추가금을 뺀 1개 기준 ${won(p.min)}</td></tr>` : ''}
    ${p.base ? `<tr><th>기본 단가</th><td class="w">1㎡당 ${won(p.base)}</td></tr>` : ''}
    ${p.options.map(o => o.choices.map(c => `<tr><th>${esc(o.label)}</th><td class="w">${esc(c.label)}: ${extra(c)}</td></tr>`).join('')).join('')}
    ${p.goods ? '' : `<tr><th>파일 해상도</th><td class="w">실제 크기 기준 ${p.minDpi}dpi 이상 권장</td></tr>`}</tbody></table></div></section>
  <section class="pdsec"><h2>주문 전 확인</h2><ul class="hints">${i.care.map(x => `<li>${esc(x)}</li>`).join('')}${p.goods ? '' : '<li>모니터 색과 인쇄 색은 다를 수 있습니다.</li>'}</ul>
    <p>${p.goods ? '쓰지 않았다면 받은 날부터 7일 안에 반품할 수 있습니다.' : '주문 제작 상품이라 제작을 시작한 뒤에는 단순 변심으로 취소할 수 없습니다.'} <a href="/guide#refund">교환·환불 안내</a></p></section>
  <section class="pdsec"><h2>함께 보면 좋은 제품</h2><ul class="cards">${same.map(x => card(x, catalog, shop)).join('')}</ul></section>`;
bindHearts($('#pd'));

(p.goods ? mountGoods : mountMaker)($('#maker'), { catalog, shop, item, photo: true, heading: 'h2' });

}
