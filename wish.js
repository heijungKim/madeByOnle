import { $, api } from './common.js?v=ac05bb01';
import { ITEMS, wish, shelf, bindHearts } from './items.js?v=ac05bb01';
import { nav as pv } from './nav.js?v=ac05bb01';
import { ask } from './runtime.js?v=ac05bb01';

export default async function () {

const { catalog, shop } = await api('/config'), out = $('#out');
function draw() {
  const l = [...new Set(wish.get().map(id => ITEMS.find(i => i.id === id)).filter(Boolean))];
  out.innerHTML = l.length ? shelf(l, catalog, shop, { lead: false }) : '<div class="empty"><p>마음에 드는 제품의 하트를 누르면 여기에 모입니다.</p><a class="btn" href="/category">제품 둘러보기</a></div>';
}
bindHearts(out, draw);
draw();

}
