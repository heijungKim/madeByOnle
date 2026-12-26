import { dim, vbankText } from './pricing.js';
import { ITEMS } from './items.js';
export const $ = (s, el = document) => el.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export async function api(path, body, method) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch('/api' + path, {
      method: method ?? (body ? 'POST' : 'GET'),
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body && (isForm ? body : JSON.stringify(body)),
    });
  } catch { throw new Error('서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(data?.error ?? '요청을 처리하지 못했습니다.'), { status: res.status, code: data?.code });
  return data;
}

// 큰 파일용 업로드(진행률 표시)
export function upload(path, file, onProgress) {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest(), fd = new FormData();
    fd.append('file', file);
    x.open('POST', '/api' + path);
    x.responseType = 'json';
    x.upload.onprogress = e => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    x.onload = () => (x.status === 200 ? ok(x.response) : fail(new Error(x.response?.error ?? '업로드하지 못했습니다.')));
    x.onerror = () => fail(new Error('업로드가 중간에 끊겼습니다. 다시 시도해 주세요.'));
    x.send(fd);
  });
}

export const cart = {
  get() { try { const c = JSON.parse(localStorage.getItem('cart')); return Array.isArray(c) ? c : []; } catch { return []; } },
  set(items) { localStorage.setItem('cart', JSON.stringify(items)); this.badge(); },
  badge() { const el = $('#cartCount'), n = this.get().length; if (el) { el.textContent = n; el.hidden = !n; el.parentElement.setAttribute('aria-label', n ? `장바구니 ${n}` : '장바구니'); } },
};

// 머리글: 로그인 상태와 장바구니 수
export const me = () => api('/me');
export async function headerState() {
  cart.badge();
  if (!$('#meLink')) return;
  const { member } = await me().catch(() => ({}));
  const a = $('#meLink'); if (!a) return;
  a.title = member ? '마이페이지' : '로그인'; a.setAttribute('aria-label', a.title); a.setAttribute('href', member ? '/mypage' : '/login');
}
headerState();

// 3단바: 누르면 제품 분류를 펼치고, 바깥을 누르거나 Esc를 누르면 닫습니다.
function prodMenu(open) {
  const b = $('.prodbtn'); if (!b) return;
  b.setAttribute('aria-expanded', open); $('#prod').hidden = !open; b.closest('.top').classList.toggle('open', open);
}
document.addEventListener('click', e => { const b = e.target.closest?.('.prodbtn'); if (b) prodMenu(b.getAttribute('aria-expanded') !== 'true'); else if (!e.target.closest?.('.prod') || e.target.closest('a')) prodMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.top.open')) { prodMenu(false); $('.prodbtn').focus(); } });

export function sizeFields(p, w, h) {
  if (p.fixedSizes) {
    return `<label class="f">규격<select name="fixed">${p.fixedSizes.map(([a, b]) => `<option value="${a}x${b}" ${a === w && b === h ? 'selected' : ''}>${a} × ${b}mm</option>`).join('')}</select></label>`;
  }
  return `<label class="f">가로(mm)<input name="w" type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" required value="${nf(w)}"></label><span class="x">×</span>
    <label class="f">세로(mm)<input name="h" type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" required value="${nf(h)}"></label>`;
}
export function readSize(form) {
  if (form.elements.fixed) { const [w, h] = form.elements.fixed.value.split('x').map(Number); return { w, h }; }
  return { w: num(form.elements.w.value), h: num(form.elements.h.value) };
}

export const WORK = { received: '접수', proof: '도안 확인', producing: '제작 중', shipped: '출고', done: '완료' };
export const PAY = { ready: '결제 전', waiting: '입금 대기', paid: '결제 완료', canceled: '취소·환불' };
export { vbankText };
export const previewUrl = id => `/api/designs/${id}/preview.png`;
// 아직 디자인하지 않은 상품은 제품 사진을 보여 줍니다.
const before = i => { const img = ITEMS.find(x => x.id === i.item)?.img; return `<div class="thumb before">${img ? `<img src="${esc(img)}" alt="">` : ''}<span>디자인 전</span></div>`; };
export const thumb = i => (i.later || i.todo ? before(i) : i.fileName && !i.hasPreview ? `<div class="thumb">${esc(i.fileName.length > 24 ? i.fileName.slice(0, 20) + '…' : i.fileName)}</div>` : `<div class="thumb"><img src="${esc(previewUrl(i.designId))}" alt="${esc(i.productName)} 도안"></div>`);
export const nf = n => Number(n).toLocaleString('ko-KR');

// 숫자 칸(data-num)에는 1,000처럼 콤마를 찍어 보여 줍니다. 값을 읽을 때는 num(), 코드로 넣을 때는 nf()를 씁니다. 빈칸은 NaN입니다.
export const num = v => { const d = String(v ?? '').split('.')[0].replace(/\D/g, '').slice(0, 10); return d ? Number(d) : NaN; };
const range = el => { const n = num(el.value), { min, max } = el.dataset; el.setCustomValidity(n < Number(min) ? `${nf(min)} 이상으로 입력해 주세요.` : n > Number(max) ? `${nf(max)} 이하로 입력해 주세요.` : ''); };
const commas = e => {
  const el = e.target; if (!el.matches?.('[data-num]') || e.isComposing) return;
  const n = num(el.value), text = Number.isNaN(n) ? '' : nf(n);
  if (text !== el.value) {
    let left = el.value.slice(el.selectionEnd ?? el.value.length).replace(/\D/g, '').length, at = text.length; // 커서 오른쪽 숫자 개수를 지켜 커서가 튀지 않게 합니다.
    while (left > 0 && at > 0) if (/\d/.test(text[--at])) left--;
    el.value = text; if (document.activeElement === el) el.setSelectionRange(at, at);
  }
  range(el);
};
for (const t of ['input', 'compositionend', 'change']) document.addEventListener(t, commas, true);
// 위아래 화살표로 올리고 내리기
document.addEventListener('keydown', e => {
  const el = e.target, way = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!way || !el.matches?.('[data-num]')) return;
  e.preventDefault(); el.value = nf(Math.min(Number(el.dataset.max ?? 1e9), Math.max(Number(el.dataset.min ?? 0), (num(el.value) || 0) + way * Number(el.dataset.step ?? 1))));
  for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true }));
});

const roomUrl = (o, i) => `/design?${new URLSearchParams({ order: o.id, item: i.id, key: o.key })}`;
export function orderView(o) {
  const keys = Object.keys(WORK), at = keys.indexOf(o.workStatus), todo = o.items.find(i => i.todo && i.open);
  return `<div class="result">
    <p class="muted">주문번호</p><p class="oid">${esc(o.id)}</p>
    ${o.payStatus === 'waiting' && o.vbank ? `<p class="notice">아래 계좌로 <b>${nf(o.amount)}원</b>을 입금하면 ${o.items.some(i => i.todo) ? '디자인을 시작할 수 있습니다' : '제작을 시작합니다'}.<br>${esc(vbankText(o.vbank))}</p>` : ''}
    ${o.payStatus === 'canceled' ? '<p class="notice">취소·환불된 주문입니다.</p>' : ''}
    ${o.payStatus === 'paid' ? `<ol class="steps">${keys.map((k, i) => `<li class="${i <= at ? 'on' : ''}" ${i === at ? 'aria-current="step"' : ''}>${todo && k === 'received' ? '디자인' : WORK[k]}</li>`).join('')}</ol>` : ''}
    ${todo ? `<div class="notice nextup"><p><b>이제 디자인할 차례입니다.</b> 도안을 확정하면 제작을 시작합니다.</p><a class="btn" href="${roomUrl(o, todo)}">디자인하기</a></div>` : ''}
    <ul class="items">${o.items.map(i => `<li>${thumb(i)}<div><h3>${esc(i.productName)} ${dim(i.w, i.h)}</h3><p class="muted">${esc(i.optionText)} / ${i.qty}개</p>${i.open ? `<div class="acts"><a href="${roomUrl(o, i)}">${i.todo ? '디자인하기' : '도안 고치기'}</a></div>` : ''}</div><p class="amt">${nf(i.total)}원</p></li>`).join('')}</ul>
    <dl><dt>결제 금액</dt><dd><b>${nf(o.amount)}원</b> (배송비 ${nf(o.shippingFee)}원 포함)</dd>
      <dt>결제 상태</dt><dd>${PAY[o.payStatus]}${o.payMethod ? `, ${esc(o.payMethod)}` : ''}</dd>
      <dt>받는 방법</dt><dd>${o.method === 'pickup' ? '방문 수령' : `택배, ${esc(o.address)}`}</dd>
      ${o.tracking ? `<dt>송장번호</dt><dd>${esc(o.tracking)}</dd>` : ''}</dl></div>`;
}

/** 만들기 칸을 화면 높이에 맞추도록 위쪽 여백(--off)을 잽니다. 페이지 아래쪽에 있으면 화면 맨 위에 붙였을 때를 기준으로 합니다. */
export function fitHeight(root) {
  const set = () => { const y = root.getBoundingClientRect().top + scrollY; root.style.setProperty('--off', `${Math.round(y < innerHeight * .45 ? y : 20)}px`); };
  const on = () => (root.isConnected ? set() : removeEventListener('resize', on));
  set(); addEventListener('resize', on); document.fonts?.ready.then(on);
}
