import { $, api, cart, esc, orderView } from './common.js?v=99ecb492';
import { nav as pv } from './nav.js?v=99ecb492';
import { ask } from './runtime.js?v=99ecb492';

export default async function () {

const qs = new URLSearchParams(pv.search), main = $('#main');
async function run() {
  main.innerHTML = '<p role="status">결제를 확인하고 있습니다. 창을 닫지 마세요.</p>';
  try {
    const o = await api('/payments/confirm', { paymentKey: qs.get('paymentKey'), orderId: qs.get('orderId'), amount: Number(qs.get('amount')) });
    // 방금 주문한 도안만 장바구니에서 뺍니다.
    const ids = new Set(o.items.map(i => i.designId));
    cart.set(cart.get().filter(i => !ids.has(i.designId)));
    main.innerHTML = `<h1>${o.payStatus === 'waiting' ? '주문을 접수했습니다' : '결제가 완료되었습니다'}</h1><p>주문번호와 연락처로 언제든 진행 상태를 보고 디자인을 이어 할 수 있습니다.</p>${orderView(o)}<a class="btn" href="/">첫 화면으로</a> <a class="btn ghost" href="/order">주문 조회</a>`;
  } catch (e) {
    const unsure = !e.status || e.status >= 500;
    main.innerHTML = `<h1>${unsure ? '결제 결과를 확인하지 못했습니다' : '결제가 완료되지 않았습니다'}</h1>
      <p class="notice">${esc(e.message)}</p>${unsure ? '<p>다시 확인해도 중복으로 결제되지 않습니다.</p><p><button class="btn" id="again">다시 확인하기</button></p>' : '<a class="btn" href="/checkout">주문·결제로 돌아가기</a>'}
      <p class="muted">주문번호 ${esc(qs.get('orderId'))}</p>`;
    $('#again')?.addEventListener('click', run);
  }
}
run();

}
