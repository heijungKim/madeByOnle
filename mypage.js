import { $, api, me, cart, esc, nf, orderView, thumb, WORK, PAY } from './common.js?v=11020d15';
import { dim } from './pricing.js?v=11020d15';
import { nav as pv } from './nav.js?v=11020d15';
import { ask } from './runtime.js?v=11020d15';

export default async function () {

const TABS = { orders: '주문 내역', designs: '내 도안', info: '회원 정보' };
const { member } = await me();
const tab = TABS[new URLSearchParams(pv.search).get('tab')] ? new URLSearchParams(pv.search).get('tab') : 'orders';
const date = t => new Date(t).toLocaleDateString('ko-KR'), my = $('#my');

if (!member) pv.next = '/login?next=/mypage';
else {
  $('#side').innerHTML = `<h1>${esc(member.name)} 님</h1><nav aria-label="마이페이지">${Object.entries(TABS).map(([k, v]) => `<a href="/mypage?tab=${k}" ${k === tab ? 'aria-current="page"' : ''}>${v}</a>`).join('')}<a href="/wish">찜한 제품</a><button type="button" id="out">로그아웃</button></nav>`;
  $('#out').onclick = async () => { await api('/logout', {}); pv.next = '/'; };
  if (tab === 'orders') {
    const l = await api('/my/orders');
    my.innerHTML = `<h2>주문 내역</h2>${l.map((o, i) => `<details class="ordercard" ${i ? '' : 'open'}><summary><b>${esc(o.items[0]?.productName)}${o.items.length > 1 ? ` 외 ${o.items.length - 1}건` : ''}</b><span>${nf(o.amount)}원</span><span class="badge ${o.payStatus}">${o.payStatus === 'paid' ? (o.items.some(i => i.todo) ? '디자인 대기' : WORK[o.workStatus]) : PAY[o.payStatus]}</span><small>${date(o.created)}</small></summary>${orderView(o)}</details>`).join('') || '<div class="empty"><p>아직 주문한 상품이 없습니다.</p><a class="btn" href="/category">제품 둘러보기</a></div>'}`;
  } else if (tab === 'designs') {
    const l = (await api('/my/designs')).filter(d => dim(d.w, d.h));
    my.innerHTML = `<h2>내 도안</h2><p class="muted">로그인하고 확정한 도안입니다. 장바구니에 담으면 같은 크기와 옵션, 도안으로 다시 주문합니다.</p>${l.length ? `<ul class="items" style="margin-top:18px">${l.map(d => `<li>${thumb(d)}<div><h3>${esc(d.productName)} ${dim(d.w, d.h)}</h3><p class="muted">${date(d.created)}</p><div class="acts"><button type="button" data-add="${d.designId}">장바구니에 담기</button></div></div></li>`).join('')}</ul>` : '<div class="empty"><p>아직 만든 도안이 없습니다.</p><a class="btn" href="/category">제품 둘러보기</a></div>'}`;
    my.onclick = e => {
      const id = e.target.dataset.add; if (!id) return;
      if (!cart.get().some(i => i.designId === id)) cart.set([...cart.get(), { designId: id, qty: 1 }]);
      e.target.textContent = '담았습니다';
    };
  } else {
    const f = (l, n, v = '', a = '') => `<label class="f">${l}<input name="${n}" value="${esc(v)}" ${a}></label>`;
    my.innerHTML = `<h2>회원 정보</h2><form id="info"><p class="muted" style="margin-bottom:16px">${esc(member.email)}, ${date(member.created)} 가입</p>${f('이름', 'name', member.name, 'autocomplete="name"')}${f('연락처', 'phone', member.phone, 'type="tel" autocomplete="tel"')}${f('우편번호', 'zip', member.zip, 'autocomplete="postal-code" inputmode="numeric"')}${f('기본 배송지', 'addr1', member.addr1, 'autocomplete="address-line1"')}${f('상세 주소', 'addr2', member.addr2, 'autocomplete="address-line2"')}<button class="btn">저장</button> <span role="status"></span></form>
      <h2>비밀번호 바꾸기</h2><form id="pw">${f('지금 비밀번호', 'password', '', 'type="password" autocomplete="current-password"')}${f('새 비밀번호 (8자 이상)', 'next', '', 'type="password" autocomplete="new-password"')}<button class="btn">바꾸기</button> <span role="status"></span></form>
      <h2>회원 탈퇴</h2><form id="leave"><p style="margin-bottom:14px">회원 정보를 바로 지웁니다. 주문 기록은 법에 따라 5년간 보관하며, 주문번호와 연락처로 계속 조회할 수 있습니다.</p>${f('비밀번호', 'password', '', 'type="password" autocomplete="current-password"')}<button class="btn ghost danger">탈퇴하기</button> <span role="status"></span></form>`;
    const on = (id, run) => { $(id).onsubmit = async e => {
      e.preventDefault(); const say = $('[role=status]', e.target);
      try { say.textContent = (await run(Object.fromEntries([...e.target.elements].filter(x => x.name).map(x => [x.name, x.value])), e.target)) ?? ''; } catch (x) { say.textContent = x.message; }
    }; };
    on('#info', async v => { await api('/me', v, 'PUT'); return '저장했습니다.'; });
    on('#pw', async (v, el) => { await api('/me/password', v); el.reset(); return '비밀번호를 바꿨습니다.'; });
    on('#leave', async v => { await api('/me/leave', v); pv.next = '/'; });
  }
}

}
