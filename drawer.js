// 담은 직후 오른쪽에서 열리는 장바구니
import { $, api, cart, esc, thumb, nf } from './common.js?v=6d668958';
import { dim } from './pricing.js?v=6d668958';

export async function openDrawer() {
  $('#drawer')?.remove();
  const d = document.createElement('dialog');
  d.id = 'drawer'; d.setAttribute('aria-label', '장바구니'); document.body.append(d);
  async function draw() {
    const items = cart.get(), q = items.length ? await api('/quote', { items, method: 'delivery' }) : null;
    d.innerHTML = `<div class="dh"><h2>장바구니</h2><button type="button" class="txt" data-close>닫기</button></div>
      <ul>${q ? q.lines.map((l, i) => `<li>${thumb(l)}<div><b>${esc(l.productName)}</b> ${dim(l.w, l.h)}<p class="muted">${esc(l.optionText)}, ${l.qty}개</p><p class="dl"><span>${nf(l.total)}원</span><button type="button" class="txt" data-del="${i}">빼기</button></p></div></li>`).join('') : '<li><p>담은 도안이 없습니다.</p></li>'}</ul>
      ${q ? `<p class="dt"><span>합계 <small class="muted">배송비 ${q.shippingFee ? `${nf(q.shippingFee)}원 포함` : '무료'}</small></span><b>${nf(q.amount)}원</b></p><a class="btn" href="/checkout">주문하기</a><a class="btn ghost" href="/cart">장바구니 보기</a>` : ''}`;
  }
  d.onclick = async e => {
    if (e.target === d || e.target.closest('[data-close], a')) return d.close();
    const i = e.target.dataset.del; if (i === undefined) return;
    const items = cart.get(); items.splice(Number(i), 1); cart.set(items); await draw();
  };
  d.onclose = () => setTimeout(() => d.remove(), 280); // 닫히는 움직임이 끝난 뒤 치웁니다.
  await draw(); d.showModal();
}
