import { $, api, cart, esc, thumb, nf, num } from './common.js?v=eab863ba';
import { dim } from './pricing.js?v=eab863ba';
import { nav as pv } from './nav.js?v=eab863ba';
import { ask } from './runtime.js?v=eab863ba';

export default async function () {

const { shop } = await api('/config');
const say = m => { $('#notice').textContent = m; $('#notice').hidden = !m; };

async function refresh() {
  let items = cart.get(), q;
  const load = () => api('/quote', { items, method: 'delivery' });
  if (items.length) {
    try { q = await load(); } catch (e) {
      if (e.status !== 404) return say(e.message);
      // 보관 기간이 지난 도안은 장바구니에서 뺍니다.
      const alive = await Promise.all(items.map(i => api(`/designs/${i.designId}`).then(() => true, x => x.status !== 404)));
      items = items.filter((_, i) => alive[i]);
      cart.set(items); say('보관 기간이 지난 도안을 장바구니에서 뺐습니다.');
      if (items.length) q = await load();
    }
  }
  $('#empty').hidden = items.length > 0; $('#full').hidden = !items.length;
  if (!items.length) return;
  $('#items').innerHTML = q.lines.map((l, i) => `<li>${thumb(l)}<div><h3 aria-level="2">${esc(l.productName)} ${dim(l.w, l.h)}</h3><p class="muted">${esc(l.optionText)}</p>
    <div class="acts"><label>수량 <input type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" data-max="1000" value="${nf(l.qty)}" data-qty="${i}"></label>${dim(l.w, l.h) ? `<a href="/design?design=${l.designId}">수정</a>` : ''}<button type="button" data-del="${i}">삭제</button></div></div>
    <p class="amt">${nf(l.total)}원${l.rate ? `<small>${l.rate}% 할인 적용</small>` : ''}</p></li>`).join('');
  $('#sItems').textContent = `${nf(q.itemsTotal)}원`;
  $('#sShip').textContent = q.shippingFee ? `${nf(q.shippingFee)}원` : '무료';
  $('#sTotal').textContent = `${nf(q.amount)}원`;
  $('#freeHint').textContent = q.shippingFee ? `${nf(shop.freeShippingOver - q.itemsTotal)}원 더 담으면 무료배송입니다.` : '';
}

$('#items').addEventListener('change', e => {
  if (!e.target.dataset.qty) return;
  const items = cart.get(), n = Math.min(1000, Math.max(1, num(e.target.value) || 1));
  items[e.target.dataset.qty].qty = n; cart.set(items); refresh();
});
$('#items').addEventListener('click', e => {
  if (!e.target.dataset.del) return;
  const items = cart.get(); items.splice(Number(e.target.dataset.del), 1); cart.set(items); refresh();
});
$('#goPay').onclick = () => { pv.next = '/checkout'; };
await refresh();

}
