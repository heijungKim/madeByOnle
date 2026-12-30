import { $, api, esc } from './common.js?v=9bcc5067';
import { won, live } from './pricing.js?v=9bcc5067';
import { CATS, ITEMS, TYPES, groupOf, typeOf, findItem, card, heartBtn, bindHearts } from './items.js?v=9bcc5067';
import { mountGoods } from './goods.js?v=9bcc5067';
import { INFO } from './product-info.js?v=9bcc5067';
import { EXAMPLES, OPTIONS, exKey, exSize, optId, photo } from './examples.js?v=9bcc5067';
import { MATS, matKey } from './materials.js?v=9bcc5067';
import { nav as pv } from './nav.js?v=9bcc5067';
import { ask } from './runtime.js?v=9bcc5067';

export default async function () {

const { catalog, shop, ai } = await api('/config');
const item = findItem(new URLSearchParams(pv.search));
const type = typeOf(item); // 용도별 시작 설정으로 들어와도 제품은 하나입니다.
const p = catalog.find(x => x.id === item.product), i = INFO[item.as ?? item.id] ?? INFO[p.id], cat = CATS.find(x => x.id === item.cat);
const lead = p.goods ? shop.leadTime.replace('도안 확정 후', '결제 후') : shop.leadTime;
const same = TYPES.filter(x => x !== type && (x.cat === item.cat || (item.place && x.place === item.place))).sort((a, b) => (groupOf(b) === groupOf(item)) - (groupOf(a) === groupOf(item))).slice(0, 4);
const range = p.fixedSizes ? p.fixedSizes.map(([w, h]) => `${w}×${h}mm`).join(', ') : `최소 ${p.minSide}mm, 최대 ${p.maxShort.toLocaleString()}×${p.maxLong.toLocaleString()}mm`;
const extra = c => [c.perM2 && `1㎡당 ${won(c.perM2)}`, c.each && `개당 ${won(c.each)}`].filter(Boolean).join(' + ') || '추가금 없음';

const mats = live(p.options.find(o => o.key === matKey[p.id])?.choices ?? []).filter(c => MATS[`${p.id}.${c.id}`]);
const ex = EXAMPLES[exKey(item)], size = exSize(item), uses = ex.uses.filter(x => x.img !== item.id && !(x.img && TYPES.some(t => t !== type && t.id === x.img))); // 다른 제품의 사진은 뺍니다.
const preset = x => ITEMS.find(i => i.id === x.img && i.as === type.id);
const opts = p.options.map(o => [o, o.choices.filter(c => OPTIONS[`${p.id}.${o.key}.${c.id}`])]).filter(([, c]) => c.length);
const steps = [['고르기', p.goods ? '규격과 수량을 고릅니다. 회원 가입 없이도 주문할 수 있습니다.' : '크기와 소재, 옵션을 고르고 결제합니다. 회원 가입 없이도 주문할 수 있습니다.'],
  ...(p.goods ? [] : [['디자인', `${ai.on && ai.base ? 'AI로 그리거나 ' : ''}화면에서 직접 만들고, 완성된 파일이 있으면 올립니다. 담당자가 인쇄 품질을 살핀 뒤 제작합니다.`]]), [p.goods ? '배송' : '제작과 배송', `${esc(lead)}. 방문해서 받으면 배송비가 없습니다.`]];

$('#pd').innerHTML = `<div class="pdtop"><p class="crumb"><a href="/">홈</a> / <a href="/category?c=${cat.id}">${cat.name}</a> / ${type.name}</p>
  <header class="pdhead"><h1>${type.name}</h1><p>${item.desc}</p>${heartBtn(type)}</header></div><div id="maker"></div>
  <p class="muted pdship">${esc(lead)}, 배송비 ${won(shop.shippingFee)} (${won(shop.freeShippingOver)} 이상 무료)</p>
  <nav class="line pdjump" aria-label="상세 안내"><a class="txt" href="#uses">활용</a>${mats.length ? '<a class="txt" href="#material">소재</a>' : ''}${opts.length ? '<a class="txt" href="#options">옵션</a>' : ''}<a class="txt" href="#how">고르는 방법</a><a class="txt" href="#size">${p.goods ? '규격과 가격' : '크기와 가격'}</a><a class="txt" href="#order">주문 안내</a></nav>
  <section class="pdsec" id="uses"><h2>${p.goods ? '이렇게 씁니다' : '이렇게 활용하세요'}</h2><ul class="exlist">${uses.map(x => `<li>${photo(x.id, x.img, x.title)}<b>${x.title}</b><span>${x.desc}</span>${preset(x) ? `<a class="under" href="/product?item=${x.img}">이 크기로 주문하기</a>` : ''}</li>`).join('')}</ul></section>
  ${item.more ? `<section class="pdsec"><h2>이렇게도 씁니다</h2><ul class="pdmore">${item.more.map(([n, t]) => `<li><img src="./img/${n}.jpg" alt="" loading="lazy"><span>${t}</span></li>`).join('')}</ul></section>` : ''}
  ${mats.length ? `<section class="pdsec" id="material"><h2>소재</h2><ul class="matlist">${mats.map(c => { const m = MATS[`${p.id}.${c.id}`]; return `<li><div class="sample"><div style="background:${m.bg};color:${m.ink}">좋은 하루<i style="background:${m.tex};background-size:${m.texs}"></i></div></div><b>${esc(c.label)}</b><span>${m.d}</span><small>${m.use}</small></li>`; }).join('')}</ul></section>` : ''}
  ${opts.length ? `<section class="pdsec" id="options"><h2>옵션</h2>${opts.map(([o, list]) => `<h3>${esc(o.label)}</h3><ul class="exlist small">${list.map(c => { const k = `${p.id}.${o.key}.${c.id}`, [d, img] = OPTIONS[k]; return `<li>${photo(optId(k), img, esc(c.label))}<b>${esc(c.label)}</b><span>${d}</span><small>${extra(c)}</small></li>`; }).join('')}</ul>`).join('')}</section>` : ''}
  <section class="pdsec" id="how"><h2>고르는 방법</h2><div class="twocol">${i.points.map(([a, b]) => `<div><h3>${esc(a)}</h3><p>${esc(b)}</p></div>`).join('')}</div></section>
  <section class="pdsec" id="size"><h2>${p.goods ? '규격과 가격' : '크기와 가격 기준'}</h2>${size ? `<div class="exsize">${photo(size[0], '', size[1])}</div>` : ''}<div class="tablewrap"><table><tbody>
    ${p.goods ? '' : `<tr><th>제작 크기</th><td class="w">${esc(range)}</td></tr>`}
    ${p.min ? `<tr><th>최저 가격</th><td class="w">추가금을 뺀 1개 기준 ${won(p.min)}</td></tr>` : ''}
    ${p.base ? `<tr><th>기본 단가</th><td class="w">1㎡당 ${won(p.base)}</td></tr>` : ''}
    ${p.join ? `<tr><th>높이 ${p.join.over.toLocaleString()}mm 초과</th><td class="w">이어 붙임, 1㎡당 ${won(p.join.perM2)} 추가</td></tr>` : ''}
    ${p.options.map(o => live(o.choices).map(c => `<tr><th>${esc(o.label)}</th><td class="w">${esc(c.label)}: ${extra(c)}</td></tr>`).join('')).join('')}
    ${p.goods ? '' : `<tr><th>파일 해상도</th><td class="w">실제 크기 기준 ${p.minDpi}dpi 이상 권장</td></tr>`}</tbody></table></div></section>
  <section class="pdsec"><h2>주문 전 확인</h2><ul class="hints">${i.care.map(x => `<li>${esc(x)}</li>`).join('')}${p.goods ? '' : '<li>모니터 색과 인쇄 색은 다를 수 있습니다.</li>'}<li>활용과 옵션 사진은 이해를 돕는 연출 이미지입니다. 실제 제품과 조금 다를 수 있습니다.</li></ul>
    <p>${p.goods ? '쓰지 않았다면 받은 날부터 7일 안에 반품할 수 있습니다.' : '주문 제작 상품이라 제작을 시작한 뒤에는 단순 변심으로 취소할 수 없습니다.'} <a href="/guide#refund">교환·환불 안내</a></p></section>
  <section class="pdsec" id="order"><h2>주문 안내</h2><ol class="flow">${steps.map(([a, b], n) => `<li><b>${n + 1}. ${a}</b>${b}</li>`).join('')}</ol>
    <div class="tablewrap"><table><tbody><tr><th>배송비</th><td class="w">${won(shop.shippingFee)}, 상품 금액 ${won(shop.freeShippingOver)} 이상 무료</td></tr>
    ${shop.discounts?.length ? `<tr><th>수량 할인</th><td class="w">${shop.discounts.map(d => `${d.qty}개 이상 ${d.rate}%`).join(', ')}</td></tr>` : ''}</tbody></table></div><p><a href="/guide">파일 접수와 교환·환불까지 자세히 보기</a></p></section>
  <section class="pdsec"><h2>함께 보면 좋은 제품</h2><ul class="cards">${same.map(x => card(x, catalog, shop)).join('')}</ul></section>`;
bindHearts($('#pd'));
mountGoods($('#maker'), { catalog, shop, item, ai });

}
