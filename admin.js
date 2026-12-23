import { $, api, esc, nf, WORK, PAY, thumb, vbankText } from './common.js';
import { dim } from './pricing.js';
import { renderDesign, pngWithDpi } from './render.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

const main = $('#main'), nav = $('#nav');
let settings = null;
const date = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const badge = s => `<span class="badge ${s}">${PAY[s]}</span>`;
const phone = p => p.replace(/^(02|\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');

function login(msg = '') {
  nav.hidden = true;
  main.innerHTML = `<h1>관리자 로그인</h1><form class="look" id="login"><label class="f">비밀번호<input type="password" name="password" autocomplete="current-password" required autofocus></label><button class="btn">로그인</button><p class="error" role="alert">${esc(msg)}</p></form>`;
  $('#login').onsubmit = async e => { e.preventDefault(); try { await api('/admin/login', { password: e.target.password.value }); route(); } catch (x) { login(x.message); } };
}
$('#logout').onclick = async () => { pv.go('/'); };

async function route() {
  const [view, id] = (pv.hash.slice(1) || 'orders').split('/');
  try {
    settings = await api('/admin/settings');
    nav.hidden = false;
    if (view === 'orders' && id) await order(id);
    else if (view === 'prices') prices();
    else if (view === 'shop') shopInfo();
    else if (view === 'members') await members();
    else if (view === 'inquiries') await inquiries();
    else if (view === 'notices') await notices();
    else await orders();
  } catch (e) { if (e.status === 401) login(); else main.innerHTML = `<p class="notice">${esc(e.message)}</p>`; }
}
addEventListener('previewhash', route);

async function orders(all = false, filter = '') {
  const list = await api(`/admin/orders${all ? '?all=1' : ''}`);
  const rows = list.filter(o => !filter || o.work_status === filter);
  main.innerHTML = `<div class="bar"><h1>주문 ${rows.length}건</h1>
    <select id="flt" aria-label="제작 상태"><option value="">모든 제작 상태</option>${Object.entries(WORK).map(([k, v]) => `<option value="${k}" ${k === filter ? 'selected' : ''}>${v}</option>`).join('')}</select>
    <label><input type="checkbox" id="all" ${all ? 'checked' : ''}> 결제 전 주문도 보기</label></div>
    ${rows.length ? `<div class="tablewrap"><table><thead><tr><th>주문번호</th><th>주문 시각</th><th>주문자</th><th>내용</th><th class="n">금액</th><th>결제</th><th>제작</th></tr></thead><tbody>
    ${rows.map(o => `<tr><td><a href="#orders/${o.id}">${o.id}</a></td><td>${date(o.created)}</td><td>${esc(o.name)}</td><td class="w">${esc(o.summary)}</td><td class="n">${nf(o.amount)}원</td><td>${badge(o.pay_status)}</td><td>${WORK[o.work_status]}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">해당하는 주문이 없습니다.</p>'}`;
  $('#all').onchange = e => orders(e.target.checked, filter);
  $('#flt').onchange = e => orders(all, e.target.value);
}

async function order(id, given) {
  const o = given ?? await api(`/admin/orders/${encodeURIComponent(id)}`);
  main.innerHTML = `<div class="bar"><h1>${o.id}</h1>${badge(o.pay_status)}<a href="#orders">목록으로</a></div>
  <div class="admincols"><div><ul class="items">${o.items.map((i, n) => {
    const p = settings.catalog.find(x => x.id === i.product_id);
    return `<li>${thumb({ designId: i.design_id, fileName: i.file_name, productName: i.product_name })}<div><h3>${esc(i.product_name)} ${dim(i.w, i.h)} ${i.qty}개</h3>
      <p>${esc(i.option_text)}</p>${i.note ? `<p class="notice">요청: ${esc(i.note)}</p>` : ''}
      <div class="acts">${p?.goods ? '인쇄 없는 기성품' : i.file_id ? `<a href="/api/admin/files/${i.file_id}">고객 파일 받기 (${(i.file_size / 1048576).toFixed(1)}MB)</a>`
        : `<label>해상도 <select data-dpi="${n}">${[72, 100, 150, 200, 300].map(d => `<option ${d === (p?.exportDpi ?? 150) ? 'selected' : ''}>${d}</option>`).join('')}</select> dpi</label>
        <label><input type="checkbox" data-bleed="${n}" ${p?.bleed ? 'checked' : 'disabled'} style="width:auto"> 재단 여백 ${p?.bleed ?? 0}mm</label>
        <button class="btn small" data-png="${n}">인쇄용 PNG 받기</button>`}</div></div><p class="amt">${nf(i.total)}원</p></li>`;
  }).join('')}</ul><p class="error" id="err" role="alert"></p>
  <dl class="result" style="grid-template-columns:auto 1fr"><dt>주문자</dt><dd style="text-align:left">${esc(o.name)}, <a href="tel:${esc(o.phone)}">${esc(phone(o.phone))}</a>${o.email ? `, ${esc(o.email)}` : ''}</dd>
    <dt>받는 방법</dt><dd style="text-align:left">${o.method === 'pickup' ? '방문 수령' : `(${esc(o.zip)}) ${esc(o.addr1)} ${esc(o.addr2)}`}</dd>
    ${o.memo ? `<dt>고객 메모</dt><dd style="text-align:left">${esc(o.memo)}</dd>` : ''}
    <dt>결제</dt><dd style="text-align:left">${nf(o.amount)}원 (배송비 ${nf(o.shipping_fee)}원)${o.pay_method ? `, ${esc(o.pay_method)}` : ''}</dd>
    ${o.vbank ? `<dt>가상계좌</dt><dd style="text-align:left">${esc(vbankText(o.vbank))}</dd>` : ''}</dl></div>
  <form id="work" class="sum">${o.pay_status === 'paid' ? '' : `<p class="notice">${PAY[o.pay_status]} 상태입니다. 제작하지 마세요.</p>`}
    <label class="f">제작 상태<select name="workStatus">${Object.entries(WORK).map(([k, v]) => `<option value="${k}" ${k === o.work_status ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="f">송장번호<input name="tracking" value="${esc(o.tracking)}" placeholder="택배사와 번호"></label>
    <label class="f">내부 메모 (고객에게 안 보임)<textarea name="adminMemo" rows="4">${esc(o.admin_memo)}</textarea></label>
    <button class="btn wide">저장</button><p id="saved" role="status"></p>
    ${o.pay_status === 'paid' ? '<button type="button" class="btn ghost wide danger" id="refund">전액 환불</button>' : ''}</form></div>`;

  $('#work').onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try { await api(`/admin/orders/${o.id}`, { workStatus: f.workStatus.value, tracking: f.tracking.value, adminMemo: f.adminMemo.value }, 'PATCH'); $('#saved').textContent = '저장했습니다.'; }
    catch (x) { $('#saved').textContent = x.message; }
  };
  $('#refund')?.addEventListener('click', async e => {
    const reason = await ask(`${nf(o.amount)}원을 전액 환불합니다. 되돌릴 수 없습니다.\n환불 사유를 입력해 주세요.`, { input: true });
    if (!reason) return;
    e.target.disabled = true;
    try { order(id, await api(`/admin/orders/${o.id}/refund`, { reason })); } catch (x) { $('#saved').textContent = x.message; e.target.disabled = false; }
  });
  for (const b of main.querySelectorAll('[data-png]')) b.onclick = async () => {
    const n = b.dataset.png, i = o.items[n], dpi = Number($(`[data-dpi="${n}"]`).value);
    const bleed = $(`[data-bleed="${n}"]`).checked ? settings.catalog.find(x => x.id === i.product_id).bleed : 0;
    const px = [i.w, i.h].map(v => Math.round(((v + bleed * 2) * dpi) / 25.4));
    $('#err').textContent = '';
    if (Math.max(...px) > 32000 || px[0] * px[1] > 250e6) return ($('#err').textContent = `${nf(px[0])}×${nf(px[1])}px은 브라우저에서 만들 수 없습니다. 해상도를 낮춰 주세요.`);
    b.disabled = true; b.textContent = '만드는 중';
    try {
      const d = await api(`/designs/${i.design_id}`);
      const blob = await pngWithDpi(await renderDesign({ json: d.json, w: i.w, h: i.h, scale: dpi / 25.4, bleed }), dpi);
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${o.id}_${Number(n) + 1}_${i.product_name}_${i.w}x${i.h}mm_${i.qty}개.png` });
      await ask(`실제 사이트에서는 아래 도안이 파일로 저장됩니다.\n${a.download}\n${nf(px[0])}×${nf(px[1])}px, ${dpi}dpi`, { only: true, image: d.preview }); URL.revokeObjectURL(a.href);
    } catch (x) { $('#err').textContent = x.message; }
    b.disabled = false; b.textContent = '인쇄용 PNG 받기';
  };
}

async function members() {
  const list = await api('/admin/members');
  main.innerHTML = `<h1>회원 ${list.length}명</h1><p class="notice" id="link" role="status" hidden></p>${list.length ? `<div class="tablewrap"><table><thead><tr><th>이름</th><th>이메일</th><th>연락처</th><th>가입</th><th class="n">주문</th><th></th></tr></thead><tbody>${list.map(m => `<tr><td>${esc(m.name)}</td><td>${esc(m.email)}</td><td>${esc(phone(m.phone))}</td><td>${date(m.created)}</td><td class="n">${m.orders}</td><td><button class="btn ghost small" data-m="${m.id}">비밀번호 재설정 주소</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">아직 가입한 회원이 없습니다.</p>'}`;
  for (const b of main.querySelectorAll('[data-m]')) b.onclick = async () => {
    if (!await ask('전화로 본인인지 확인하셨나요? 이 주소를 받은 사람은 비밀번호를 바꿀 수 있습니다.')) return;
    const { path } = await api(`/admin/members/${b.dataset.m}/reset`, {});
    $('#link').hidden = false; $('#link').innerHTML = `아래 주소를 회원에게 보내 주세요. 1시간 동안 한 번만 쓸 수 있습니다.<br><a href="${path}">${esc(location.origin + path)}</a>`;
  };
}

async function inquiries() {
  const list = await api('/admin/inquiries');
  main.innerHTML = `<h1>문의 ${list.filter(q => !q.done).length}건 대기</h1>${list.length ? `<ul class="posts">${list.map(q => `<li><h3>${q.done ? '<span class="badge">완료</span>' : '<span class="badge waiting">대기</span>'} ${esc(q.kind)}, ${esc(q.name)}</h3>
    <p class="muted">${date(q.created)}, ${esc(phone(q.phone))}${q.email ? `, ${esc(q.email)}` : ''}</p><p class="pre">${esc(q.message)}</p><button class="btn ghost small" data-q="${q.id}" data-done="${q.done ? '' : 1}">${q.done ? '대기로 되돌리기' : '답변 완료로 표시'}</button></li>`).join('')}</ul>` : '<p class="muted">들어온 문의가 없습니다.</p>'}`;
  for (const b of main.querySelectorAll('[data-q]')) b.onclick = async () => { await api(`/admin/inquiries/${b.dataset.q}`, { done: !!b.dataset.done }, 'PATCH'); inquiries(); };
}

async function notices() {
  const list = await api('/notices');
  main.innerHTML = `<h1>공지사항</h1><form id="nf" style="max-width:640px"><label class="f">제목<input name="title" maxlength="200"></label><label class="f">내용<textarea name="body" rows="5" maxlength="10000"></textarea></label><button class="btn">공지 올리기</button> <span class="error" id="saved" role="status"></span></form>
    <ul class="posts">${list.map(n => `<li><h3>${esc(n.title)}</h3><p class="muted">${date(n.created)}</p><p class="pre">${esc(n.body)}</p><button class="btn ghost small danger" data-n="${n.id}">삭제</button></li>`).join('')}</ul>`;
  $('#nf').onsubmit = async e => { e.preventDefault(); const f = e.target.elements; try { await api('/admin/notices', { title: f.title.value, body: f.body.value }); notices(); } catch (x) { $('#saved').textContent = x.message; } };
  for (const b of main.querySelectorAll('[data-n]')) b.onclick = async () => { if (!await ask('이 공지를 삭제할까요?')) return; await api(`/admin/notices/${b.dataset.n}`, undefined, 'DELETE'); notices(); };
}

function prices() {
  const c = settings.catalog;
  main.innerHTML = `<h1>가격 설정</h1><p class="notice">개당 가격 = (면적 × ㎡당 금액의 합, 최저가보다 작으면 최저가) + 개당 추가금. 모두 부가세 포함입니다. 이미 접수된 주문의 금액은 바뀌지 않습니다.</p><form id="pf">
  ${c.map((p, a) => `<h2>${esc(p.name)}</h2><div class="tablewrap"><table><thead><tr><th>항목</th><th class="n">㎡당 금액</th><th class="n">개당 금액</th></tr></thead><tbody>
    <tr><td>기본 (개당 칸은 최저가)</td><td class="n"><input aria-label="${esc(p.name)} 기본 ㎡당" type="number" min="0" data-p="${a}.base" value="${p.base}"></td><td class="n"><input aria-label="${esc(p.name)} 최저가" type="number" min="0" data-p="${a}.min" value="${p.min}"></td></tr>
    ${p.options.map((o, b) => o.choices.map((x, d) => `<tr><td>${esc(o.label)}: ${esc(x.label)}</td>${['perM2', 'each'].map(k => `<td class="n"><input aria-label="${esc(p.name)} ${esc(x.label)} ${k === 'each' ? '개당' : '㎡당'}" type="number" min="0" data-p="${a}.options.${b}.choices.${d}.${k}" value="${x[k]}"></td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div>`).join('')}
  <p style="margin-top:24px"><button class="btn">가격 저장</button> <span id="saved" role="status"></span></p></form>`;
  $('#pf').onsubmit = async e => {
    e.preventDefault();
    const next = structuredClone(c);
    for (const i of e.target.querySelectorAll('[data-p]')) {
      const path = i.dataset.p.split('.'), last = path.pop();
      path.reduce((o, k) => o[k], next)[last] = i.value === '' ? NaN : Number(i.value);
    }
    try { settings = await api('/admin/settings', { catalog: next }, 'PUT'); $('#saved').textContent = '저장했습니다.'; } catch (x) { $('#saved').textContent = x.message; }
  };
}

function shopInfo() {
  const s = settings.shop;
  const F = [['name', '상호'], ['owner', '대표자'], ['bizNo', '사업자등록번호'], ['mailOrderNo', '통신판매업 신고번호'], ['address', '사업장 주소'], ['phone', '전화'], ['email', '이메일'], ['courier', '택배사 (개인정보처리방침에 표시)'], ['hosting', '호스팅 업체 (화면 아래와 개인정보처리방침에 표시)'], ['termsDate', '약관·개인정보처리방침 시행일 (예: 2027년 1월 15일)'], ['leadTime', '출고 안내 (예: 결제 후 영업일 기준 2~3일 안에 출고)']];
  main.innerHTML = `<h1>상점 정보</h1><form id="sf" style="max-width:520px">${F.map(([k, l]) => `<label class="f">${l}<input name="${k}" value="${esc(s[k])}"></label>`).join('')}
    <div class="grid2"><label class="f">배송비(원)<input name="shippingFee" type="number" min="0" value="${s.shippingFee}"></label><label class="f">무료배송 기준(원)<input name="freeShippingOver" type="number" min="0" value="${s.freeShippingOver}"></label></div>
    <label class="f">수량 할인 (수량:할인율, 쉼표로 구분)<input name="discounts" value="${s.discounts.map(d => `${d.qty}:${d.rate}`).join(', ')}"></label>
    <button class="btn">저장</button> <span id="saved" role="status"></span></form>`;
  $('#sf').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements;
    const shop = Object.fromEntries(F.map(([k]) => [k, f[k].value]));
    shop.shippingFee = Number(f.shippingFee.value); shop.freeShippingOver = Number(f.freeShippingOver.value);
    shop.discounts = f.discounts.value.split(',').filter(x => x.trim()).map(x => { const [qty, rate] = x.split(':').map(Number); return { qty, rate }; });
    try { settings = await api('/admin/settings', { shop }, 'PUT'); $('#saved').textContent = '저장했습니다.'; } catch (x) { $('#saved').textContent = x.message; }
  };
}
route();

}
