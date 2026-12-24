import { $, api, esc, nf, WORK, PAY, thumb, vbankText } from './common.js?v=ac05bb01';
import { dim, priceItem, defaultOptions } from './pricing.js?v=ac05bb01';
import { renderDesign, pngWithDpi } from './render.js?v=ac05bb01';
import { nav as pv } from './nav.js?v=ac05bb01';
import { ask } from './runtime.js?v=ac05bb01';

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
    for (const a of nav.querySelectorAll('a')) a.hash === `#${view}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    if (view === 'orders' && id) await order(id);
    else if (view === 'prices') prices(id);
    else if (view === 'notify') await notify();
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

// 가격 설정: 상품을 하나씩 골라 고칩니다. 저장하기 전에 견적 예시로 바뀔 금액을 볼 수 있습니다.
let draft = null; // 저장하지 않은 가격. 다른 상품으로 옮겨도 남습니다.
const sizes = p => p.fixedSizes ?? [[p.size.w, p.size.h], ...{ banner: [[3000, 900], [5000, 1800], [6000, 3000]], sheet: [[1000, 1000], [100, 100]], print: [[594, 841], [297, 420]], acrylic: [[210, 297], [100, 100]], foam: [[594, 841], [420, 594]], pvc: [[594, 841], [420, 594]] }[p.id] ?? []];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function prices(id) {
  draft ??= structuredClone(settings.catalog);
  const p = draft.find(x => x.id === id) ?? draft[0], saved = settings.catalog.find(x => x.id === p.id), market = settings.market.find(x => x.id === p.id);
  const goods = p.goods;
  const at = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
  const isEst = path => { const v = at(market, path.replace(/\.?\w+$/, '')); return path.includes('.') ? !!v?.est : !!market.est; }; // 자료가 적어 추정한 단가
  const cell = (path, label) => `<td class="n" data-l="${label.split(', ').at(-1)}"><input aria-label="${esc(label)}" type="number" inputmode="numeric" min="0" step="100" required data-p="${path}" value="${at(p, path)}">${at(market, path) ? `<small>${isEst(path) ? '추정' : '시중'} ${nf(at(market, path))}</small>` : ''}</td>`;
  main.innerHTML = `<h1>가격 설정</h1>
  <nav class="ptabs" aria-label="상품">${draft.map(x => `<a href="#prices/${x.id}" ${x === p ? 'aria-current="page"' : ''}>${esc(x.name)}${same(x, settings.catalog.find(y => y.id === x.id)) ? '' : ' <b aria-label="저장 안 함">•</b>'}</a>`).join('')}</nav>
  <div class="admincols"><form id="pf"><div class="tablewrap"><table class="ptable"><thead><tr><th>항목</th>${goods ? '' : '<th class="n">1㎡당 (원)</th>'}<th class="n">1개당 (원)</th></tr></thead><tbody>
    ${goods ? '' : `<tr><td>기본 인쇄 가격</td>${cell('base', '기본, 1㎡당')}<td></td></tr><tr><td>최저 인쇄 가격</td><td></td>${cell('min', '최저, 1개당')}</tr>${p.join ? `<tr><td>높이 ${nf(p.join.over)}mm 초과, 이어 붙임</td>${cell('join.perM2', '이어 붙임, 1㎡당')}<td></td></tr>` : ''}`}
    ${p.options.map((o, b) => `<tr class="grp"><th colspan="${goods ? 2 : 3}">${esc(o.label)}</th></tr>` + o.choices.map((x, d) => `<tr><td>${esc(x.label)}</td>${(goods ? ['each'] : ['perM2', 'each']).map(k => cell(`options.${b}.choices.${d}.${k}`, `${o.label} ${x.label}, ${k === 'each' ? '1개당' : '1㎡당'}`)).join('')}</tr>`).join('')).join('')}</tbody></table></div>
    <div class="pbar"><button class="btn">바뀐 가격 모두 저장</button><button type="button" class="btn ghost" id="undo">이 상품 되돌리기</button><button type="button" class="btn ghost" id="market">시중 평균 넣기</button><span id="saved" role="status"></span></div></form>
  <aside class="sum"><h2 style="margin-top:0">견적 예시</h2><div id="eg"></div>
    <label class="f" style="margin-top:20px">이 상품 전체를 한 번에 조정 (%)<input id="pct" type="number" min="-90" max="300" step="1" placeholder="예: 10 또는 -5"></label><button type="button" class="btn ghost wide" id="apply">조정하기</button>
    <p class="muted">1개 가격은 (면적 × 1㎡당 금액)과 최저 가격 중 큰 쪽에 1개당 금액을 더해 계산합니다. 부가세 포함이고, 이미 들어온 주문의 금액은 바뀌지 않습니다.</p><p class="muted">‘시중’은 2026년 12월에 조사한 판매 사이트 평균이고, ‘추정’은 비교할 자료가 적었던 값입니다.</p></aside></div>`;
  const quote = (cat, w, h) => { try { return priceItem(cat, { w, h, options: defaultOptions(cat), qty: 1 }, { discounts: [] }).unit; } catch { return null; } };
  const show = () => {
    for (const i of main.querySelectorAll('[data-p]')) i.classList.toggle('changed', Number(i.value) !== at(saved, i.dataset.p));
    $('#eg').innerHTML = (goods ? [[1, 1]] : sizes(p)).map(([w, h]) => {
      const now = quote(saved, w, h), next = quote(p, w, h);
      return `<div class="eg"><span>${dim(w, h) || esc(p.options[0].choices[0].label)}</span><b>${next === null ? '-' : `${nf(next)}원`}</b>${now !== next ? `<small>지금 ${nf(now)}원</small>` : ''}</div>`;
    }).join('') + `<p class="muted">${esc(p.options.map(o => o.choices[0].label).join(', '))} 기준</p>`;
  };
  const fill = src => { p.base = src.base; p.min = src.min; if (p.join) p.join.perM2 = src.join.perM2; p.options.forEach((o, b) => o.choices.forEach((x, d) => Object.assign(x, { perM2: src.options[b].choices[d].perM2, each: src.options[b].choices[d].each }))); prices(p.id); };
  $('#pf').oninput = e => {
    const path = e.target.dataset.p?.split('.'); if (!path) return;
    const last = path.pop();
    path.reduce((o, k) => o[k], p)[last] = e.target.value === '' ? NaN : Number(e.target.value);
    show();
  };
  $('#undo').onclick = () => fill(saved);
  $('#market').onclick = () => { fill(market); $('#saved').textContent = '시중 평균을 넣었습니다. 저장해야 반영됩니다.'; };
  $('#apply').onclick = () => {
    const pct = Number($('#pct').value); if (!pct || pct < -90 || pct > 300) return;
    const up = v => Math.round(v * (100 + pct) / 100 / 100) * 100, src = structuredClone(p);
    src.base = up(src.base); src.min = up(src.min); if (src.join) src.join.perM2 = up(src.join.perM2); for (const o of src.options) for (const x of o.choices) { x.perM2 = up(x.perM2); x.each = up(x.each); }
    fill(src); $('#saved').textContent = `${pct}% 조정했습니다. 저장해야 반영됩니다.`;
  };
  $('#pf').onsubmit = async e => {
    e.preventDefault();
    try { settings = await api('/admin/settings', { catalog: draft }, 'PUT'); draft = null; prices(p.id); $('#saved').textContent = '저장했습니다. 쇼핑몰에 바로 반영됩니다.'; } catch (x) { $('#saved').textContent = x.message; }
  };
  show();
}

const HOOKS = { discord: ['discordUrl', '새 주문', '새 주문이 결제되면 알림'], discordInquiry: ['discordInquiryUrl', '문의', '새 문의가 들어오면 알림'], discordSignup: ['discordSignupUrl', '회원가입', '새 회원이 가입하면 알림'] };
const KIND = { inquiry: '문의 디스코드', signup: '가입 디스코드', 'owner-paid': '사장님 메일', discord: '주문 디스코드', 'buyer-paid': '손님 주문 확인 메일', 'buyer-waiting': '손님 입금 안내 메일' };
async function notify(given, msg = '') {
  const { settings: s, shopEmail, log, preview } = given ?? await api('/admin/notify');
  const off = preview ? 'disabled' : '';
  const secret = (k, has, label, ph, help) => `<label class="f">${label}<input name="${k}" type="password" autocomplete="off" spellcheck="false" placeholder="${has ? '저장되어 있습니다. 바꿀 때만 입력하세요.' : ph}" ${off}></label>${help ? `<p class="muted help">${help}</p>` : ''}${has ? `<label class="chk"><input type="checkbox" name="clear-${k}"> 저장된 값 지우기</label>` : ''}`;
  const state = ok => `<span class="badge ${ok ? 'paid' : 'waiting'}">${ok ? '연결됨' : '연결 안 됨'}</span>`;
  const chk = (k, label) => `<label class="chk"><input type="checkbox" name="${k}" ${s[k] ? 'checked' : ''} ${off}> ${label}</label>`;
  main.innerHTML = `<h1>알림</h1>${preview ? '<p class="notice">둘러보기용 화면이라 여기서는 설정할 수 없습니다. 실제 쇼핑몰 서버의 관리자 화면에서 입력해 주세요.</p>' : ''}
  <form id="nf"><div class="ncols">
    <section><h2>디스코드</h2><p class="muted help">웹훅 주소는 디스코드에서 채널 편집 &gt; 연동 &gt; 웹후크 &gt; 새 웹후크 &gt; URL 복사로 가져옵니다. 채널마다 따로 만들 수 있습니다.</p>
      ${Object.entries(HOOKS).map(([k, [url, name, label]]) => { const has = s[`has${url[0].toUpperCase()}${url.slice(1)}`]; return `<h3 style="margin-top:36px">${name} ${state(has)}</h3>${chk(k, label)}${secret(url, has, `${name} 웹훅 주소`, 'https://discord.com/api/webhooks/...')}
      <button type="button" class="btn ghost small" data-test="${k}" ${has ? '' : 'disabled'}>${name} 시험 알림 보내기</button>`; }).join('')}</section>
    <section><h2>메일 ${state(s.hasResendKey && s.mailFrom)}</h2>${chk('mailOwner', '새 주문이 결제되면 나에게 메일')}${chk('mailBuyer', '손님에게 주문 확인과 입금 안내 메일')}
      <label class="f">알림 받을 메일<input name="mailTo" type="email" value="${esc(s.mailTo)}" placeholder="${esc(shopEmail || 'me@example.com')}" ${off}></label><p class="muted help">비워 두면 상점 정보의 이메일로 갑니다.</p>
      <label class="f">보내는 메일 주소<input name="mailFrom" type="email" value="${esc(s.mailFrom)}" placeholder="order@onle.kr" ${off}></label><p class="muted help">Resend에 등록된 도메인의 주소여야 합니다. 손님이 답장하면 상점 정보의 이메일로 옵니다.</p>
      ${secret('resendKey', s.hasResendKey, 'Resend API 키', 're_...', 'resend.com &gt; API Keys에서 보내기 권한만 있는 키를 만들어 넣으세요.')}
      <button type="button" class="btn ghost small" data-test="mail" ${s.hasResendKey && s.mailFrom ? '' : 'disabled'}>시험 메일 보내기</button></section></div>
    <label class="f" style="max-width:420px">쇼핑몰 주소 (알림 속 버튼이 여는 곳)<input name="siteUrl" type="url" value="${esc(s.siteUrl)}" ${off}></label>
    <button class="btn" ${off}>저장</button> <span id="saved" role="status">${esc(msg)}</span></form>
  <h2>최근 보낸 알림</h2>${log.length ? `<div class="tablewrap"><table><thead><tr><th>시각</th><th>대상</th><th>종류</th><th>결과</th><th></th></tr></thead><tbody>${log.map(m => `<tr><td>${date(m.sent ?? m.created)}</td><td>${m.inquiry_id ? '<a href="#inquiries">문의</a>' : m.member_id ? '<a href="#members">회원</a>' : `<a href="#orders/${m.order_id}">${m.order_id}</a>`}</td><td>${KIND[m.kind]}</td><td class="w">${m.sent ? '보냄' : m.error ? `${m.next ? '다시 시도 예정' : '실패'}: ${esc(m.error)}` : '보내는 중'}</td><td>${m.sent ? '' : `<button class="btn ghost small" data-re="${m.id}">지금 다시 보내기</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">아직 보낸 알림이 없습니다.</p>'}`;
  const said = $('#saved');
  $('#nf').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements, body = { clear: [...Object.values(HOOKS).map(x => x[0]), 'resendKey'].filter(k => f[`clear-${k}`]?.checked) };
    for (const k of [...Object.keys(HOOKS), 'mailOwner', 'mailBuyer']) body[k] = f[k].checked;
    for (const k of [...Object.values(HOOKS).map(x => x[0]), 'mailTo', 'mailFrom', 'resendKey', 'siteUrl']) body[k] = f[k].value;
    try { await api('/admin/notify', body, 'PUT'); await notify(undefined, '저장했습니다. 시험 알림을 보내 확인해 보세요.'); } catch (x) { said.textContent = x.message; }
  };
  for (const b of main.querySelectorAll('[data-test]')) b.onclick = async () => {
    b.disabled = true; said.textContent = '보내는 중입니다.';
    try { await api('/admin/notify/test', { channel: b.dataset.test }); said.textContent = HOOKS[b.dataset.test] ? '보냈습니다. 디스코드를 확인해 주세요.' : '보냈습니다. 받은 메일함과 스팸함을 확인해 주세요.'; } catch (x) { said.textContent = x.message; }
    b.disabled = false;
  };
  for (const b of main.querySelectorAll('[data-re]')) b.onclick = async () => { b.disabled = true; try { await api(`/admin/notify/${b.dataset.re}/retry`, {}); await notify(); } catch (x) { said.textContent = x.message; } };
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
