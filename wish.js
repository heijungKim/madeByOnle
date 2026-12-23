import { $, api } from './common.js';
import { ITEMS, wish, card, bindHearts } from './items.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

const { catalog, shop } = await api('/config'), out = $('#out');
function draw() {
  const l = wish.get().map(id => ITEMS.find(i => i.id === id)).filter(Boolean);
  out.innerHTML = l.length ? `<ul class="cards">${l.map(i => card(i, catalog, shop)).join('')}</ul>` : '<div class="empty"><p>마음에 드는 제품의 하트를 누르면 여기에 모입니다.</p><a class="btn" href="/category">제품 둘러보기</a></div>';
}
bindHearts(out, draw);
draw();

}
