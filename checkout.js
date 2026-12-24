import { $, api, me, cart, esc, thumb, nf } from './common.js?v=eb32bae0';
import { dim } from './pricing.js?v=eb32bae0';
import { nav as pv } from './nav.js?v=eb32bae0';
import { ask } from './runtime.js?v=eb32bae0';

export default async function () {

const cfg = await api('/config');
const form = $('#form'), notice = $('#notice'), err = $('#err');
const qs = new URLSearchParams(pv.search);
let q = null, widgets = null, busy = false;

const say = m => { notice.textContent = m; notice.hidden = !m; };
if (qs.get('fail')) {
  say(qs.get('code') === 'PAY_PROCESS_CANCELED' ? '결제를 취소했습니다. 장바구니는 그대로 있습니다.' : `결제하지 못했습니다. ${qs.get('message') ?? ''}`);
  
}

// 결제창에 다녀와도 입력한 내용이 남도록 이 탭에만 보관합니다.
const { member } = await me();
$('#ask').hidden = !!member;
if (member) for (const k of ['name', 'phone', 'email', 'zip', 'addr1', 'addr2']) form.elements[k].value = member[k];
const KEEP = ['name', 'phone', 'email', 'zip', 'addr1', 'addr2', 'memo', 'method'];
try { const s = JSON.parse(sessionStorage.getItem('checkout')) ?? {}; for (const k of KEEP) if (s[k]) form.elements[k].value = s[k]; } catch { /* 저장된 값 없음 */ }
form.addEventListener('input', () => sessionStorage.setItem('checkout', JSON.stringify(Object.fromEntries(KEEP.map(k => [k, form.elements[k].value])))));

async function refresh() {
  let items = cart.get();
  if (items.length) {
    try { q = await api('/quote', { items, method: form.method.value }); }
    catch (e) {
      if (e.status !== 404) { say(e.message); $('#pay').disabled = true; $('#full').hidden = false; return; }
      // 보관 기간이 지난 도안은 장바구니에서 뺍니다.
      const alive = await Promise.all(items.map(i => api(`/designs/${i.designId}`).then(() => true, x => x.status !== 404)));
      items = items.filter((_, i) => alive[i]);
      cart.set(items); say('보관 기간이 지난 도안을 장바구니에서 뺐습니다.');
      if (items.length) q = await api('/quote', { items, method: form.method.value });
    }
  }
  $('#empty').hidden = items.length > 0; $('#full').hidden = !items.length;
  if (!items.length) return;
  $('#pay').disabled = false;
  $('#mini').innerHTML = q.lines.map(l => `<li>${thumb(l)}<p><b>${esc(l.productName)}</b> ${dim(l.w, l.h)}<br><span class="muted">${l.qty}개, ${nf(l.total)}원</span></p></li>`).join('');
  $('#sItems').textContent = `${nf(q.itemsTotal)}원`;
  $('#sShip').textContent = q.shippingFee ? `${nf(q.shippingFee)}원` : '무료';
  $('#sTotal').textContent = `${nf(q.amount)}원`;
  $('#pay').textContent = `${nf(q.amount)}원 결제하기`;
  $('#addr').hidden = form.method.value === 'pickup';
  if (widgets) await widgets.setAmount({ currency: 'KRW', value: q.amount });
}

form.addEventListener('change', e => e.target.name === 'method' && refresh());
form.addEventListener('input', () => { err.textContent = ''; });
form.addEventListener('submit', e => { e.preventDefault(); $('#pay').click(); });

const script = src => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => fail(new Error('불러오지 못했습니다.')); document.head.append(s); });
$('#findAddr').hidden = true;
$('#findAddr').onclick = async () => {
  try {
    if (!window.daum?.Postcode) await script('https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js');
    new daum.Postcode({ oncomplete: d => { form.zip.value = d.zonecode; form.addr1.value = d.roadAddress || d.jibunAddress; form.dispatchEvent(new Event('input')); form.addr2.focus(); } }).open();
  } catch { err.textContent = '주소 찾기를 열지 못했습니다. 우편번호와 주소를 직접 입력해 주세요.'; form.zip.focus(); }
};

await refresh();
if (cfg.payMode === 'demo') $('#demo').hidden = false;
else if (q) {
  try {
    await script('https://js.tosspayments.com/v2/standard');
    widgets = TossPayments(cfg.tossClientKey).widgets({ customerKey: TossPayments.ANONYMOUS });
    await widgets.setAmount({ currency: 'KRW', value: q.amount });
    await Promise.all([widgets.renderPaymentMethods({ selector: '#payMethods', variantKey: 'DEFAULT' }), widgets.renderAgreement({ selector: '#payAgreement', variantKey: 'AGREEMENT' })]);
  } catch (e) {
    console.error(e); widgets = null;
    say('결제 수단을 불러오지 못했습니다. 새로고침한 뒤 다시 시도해 주세요.'); $('#pay').disabled = true;
  }
}

$('#pay').onclick = async () => {
  if (busy) return;
  err.textContent = ''; busy = true; $('#pay').disabled = true;
  try {
    const f = form.elements;
    const o = await api('/orders', {
      items: cart.get(), method: f.method.value, expectedAmount: q.amount,
      ...Object.fromEntries(['name', 'phone', 'email', 'zip', 'addr1', 'addr2', 'memo'].map(k => [k, f[k].value])),
      agreeTerms: f.agreeTerms.checked, agreeCustom: f.agreeCustom.checked, agreePrivacy: f.agreePrivacy.checked,
    });
    if (cfg.payMode === 'demo') {
      pv.next = `/complete?${new URLSearchParams({ paymentKey: `demo_${crypto.randomUUID?.() ?? Date.now() + Math.random().toString(36)}`, orderId: o.orderId, amount: o.amount })}`;
      return;
    }
    await widgets.requestPayment({
      orderId: o.orderId, orderName: o.orderName,
      successUrl: `${location.origin}/complete`, failUrl: `${location.origin}/checkout?fail=1`,
      customerName: f.name.value.trim(), customerMobilePhone: f.phone.value.replace(/\D/g, ''), ...(f.email.value && { customerEmail: f.email.value.trim() }),
    });
  } catch (e) {
    err.textContent = e.message || '결제를 시작하지 못했습니다.';
    if (e.status === 409) await refresh();
  }
  busy = false; $('#pay').disabled = false;
};

}
