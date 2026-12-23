import { dim } from './pricing.js';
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
  badge() { const el = $('#cartCount'), n = this.get().length; if (el) { el.textContent = n; el.hidden = !n; } },
};

// 머리글: 로그인 상태와 장바구니 수
export const me = () => api('/me');
export async function headerState(path = location.pathname) {
  cart.badge();
  const here = { '/category': '.prodbtn', '/product': '.prodbtn', '/make': '.menu a[href^="/make"]', '/guide': '.menu a[href="/guide"]' }[path];
  if (here) $(here)?.setAttribute('aria-current', 'true');
  if (!$('#meLink')) return;
  const { member } = await me().catch(() => ({}));
  const a = $('#meLink'); if (!a) return;
  a.title = member ? '마이페이지' : '로그인'; a.setAttribute('aria-label', a.title); a.setAttribute('href', member ? '/mypage' : '/login');
}
headerState();

// 제품 메뉴: 누르면 펼치고, 바깥을 누르거나 Esc를 누르면 닫습니다.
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
  return `<label class="f">가로(mm)<input name="w" type="number" inputmode="numeric" min="1" value="${w}"></label><span class="x">×</span>
    <label class="f">세로(mm)<input name="h" type="number" inputmode="numeric" min="1" value="${h}"></label>`;
}
export function readSize(form) {
  if (form.elements.fixed) { const [w, h] = form.elements.fixed.value.split('x').map(Number); return { w, h }; }
  return { w: Number(form.elements.w.value), h: Number(form.elements.h.value) };
}

export const WORK = { received: '접수', proof: '도안 확인', producing: '제작 중', shipped: '출고', done: '완료' };
export const PAY = { ready: '결제 전', waiting: '입금 대기', paid: '결제 완료', canceled: '취소·환불' };
const BANK = { '03': '기업', '06': '국민', '07': '수협', '11': '농협', '20': '우리', '23': 'SC제일', '31': 'iM뱅크', '32': '부산', '34': '광주', '35': '제주', '37': '전북', '39': '경남', '45': '새마을금고', '48': '신협', '71': '우체국', '81': '하나', '88': '신한', '89': '케이뱅크', '90': '카카오뱅크', '92': '토스뱅크' };
export const vbankText = v => `${BANK[v.bankCode] ?? `은행코드 ${v.bankCode}`} ${v.accountNumber}, ${String(v.dueDate ?? '').replace('T', ' ').slice(0, 16)}까지`;
export const thumb = i => (i.fileName ? `<div class="thumb">${esc(i.fileName.length > 24 ? i.fileName.slice(0, 20) + '…' : i.fileName)}</div>` : `<div class="thumb"><img src="/api/designs/${esc(i.designId)}/preview.png" alt="${esc(i.productName)} 도안"></div>`);
export const nf = n => Number(n).toLocaleString('ko-KR');

export function orderView(o) {
  const keys = Object.keys(WORK), at = keys.indexOf(o.workStatus);
  return `<div class="result">
    <p class="muted">주문번호</p><p class="oid">${esc(o.id)}</p>
    ${o.payStatus === 'waiting' && o.vbank ? `<p class="notice">아래 계좌로 <b>${nf(o.amount)}원</b>을 입금하면 제작을 시작합니다.<br>${esc(vbankText(o.vbank))}</p>` : ''}
    ${o.payStatus === 'canceled' ? '<p class="notice">취소·환불된 주문입니다.</p>' : ''}
    ${o.payStatus === 'paid' ? `<ol class="steps">${keys.map((k, i) => `<li class="${i <= at ? 'on' : ''}" ${i === at ? 'aria-current="step"' : ''}>${WORK[k]}</li>`).join('')}</ol>` : ''}
    <ul class="items">${o.items.map(i => `<li>${thumb(i)}<div><h3>${esc(i.productName)} ${dim(i.w, i.h)}</h3><p class="muted">${esc(i.optionText)} / ${i.qty}개</p></div><p class="amt">${nf(i.total)}원</p></li>`).join('')}</ul>
    <dl><dt>결제 금액</dt><dd><b>${nf(o.amount)}원</b> (배송비 ${nf(o.shippingFee)}원 포함)</dd>
      <dt>결제 상태</dt><dd>${PAY[o.payStatus]}${o.payMethod ? `, ${esc(o.payMethod)}` : ''}</dd>
      <dt>받는 방법</dt><dd>${o.method === 'pickup' ? '방문 수령' : `택배, ${esc(o.address)}`}</dd>
      ${o.tracking ? `<dt>송장번호</dt><dd>${esc(o.tracking)}</dd>` : ''}</dl></div>`;
}
