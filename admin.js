import { $, api, upload, esc, nf, num, WORK, PAY, thumb, vbankText } from './common.js?v=9bcc5067';
import { dim, priceItem, defaultOptions, live } from './pricing.js?v=9bcc5067';
import { renderDesign, pngWithDpi } from './render.js?v=9bcc5067';
import { defaultAi, QUALITY, quotaOf } from './ai.js?v=9bcc5067';
import { PAGES as SEO_PAGES, SHARE, metaOf } from './seo.js?v=9bcc5067';
import { nav as pv } from './nav.js?v=9bcc5067';
import { ask } from './runtime.js?v=9bcc5067';

export default async function () {

const main = $('#main'), side = $('#side'), nav = $('#nav'), menu = $('#menu');
let settings = null;
const date = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const badge = s => `<span class="badge ${s}">${PAY[s]}</span>`;
const phone = p => p.replace(/^(02|\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3');
const head = (title, desc = '', extra = '') => `<header class="ahead"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>${extra}</header>`;
const none = (t, more = '') => `<div class="none"><p>${t}</p>${more}</div>`;

function login(msg = '') {
  side.hidden = true;
  main.innerHTML = `<form class="card loginbox" id="login"><h1>관리자 로그인</h1><label class="f">비밀번호<input type="password" name="password" autocomplete="current-password" required autofocus></label><button class="btn wide">로그인</button><p class="error" role="alert">${esc(msg)}</p></form>`;
  $('#login').onsubmit = async e => { e.preventDefault(); try { await api('/admin/login', { password: e.target.password.value }); route(); } catch (x) { login(x.message); } };
}
$('#logout').onclick = async () => { pv.go('/'); };
menu.onclick = () => menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');

let turn = 0; // 메뉴를 빠르게 옮겨도 늦게 온 화면이 덮어쓰지 않게 합니다.
async function route() {
  const [view, id] = (pv.hash.slice(1) || 'home').split('/'), my = ++turn;
  try {
    const [set, sum] = await Promise.all([api('/admin/settings'), api('/admin/summary')]);
    if (my !== turn) return;
    settings = set; side.hidden = false; menu.setAttribute('aria-expanded', 'false');
    for (const [k, n] of [['orders', sum.work.received ?? 0], ['inquiries', sum.inquiries]]) { const b = nav.querySelector(`[data-n="${k}"]`); b.textContent = n || ''; b.hidden = !n; }
    let name = '메뉴';
    for (const a of nav.querySelectorAll('a')) if (a.hash === `#${view}`) { a.setAttribute('aria-current', 'page'); name = a.firstChild.textContent.trim(); } else a.removeAttribute('aria-current');
    menu.textContent = name;
    if (view === 'orders') await (id ? order(id) : orders());
    else if (view === 'prices') prices(id);
    else if (view === 'fees') fees();
    else if (view === 'ai') await aiPage();
    else if (view === 'seo') seoPage(id);
    else if (view === 'notify') await notify();
    else if (view === 'shop') shopInfo();
    else if (view === 'members') await members();
    else if (view === 'inquiries') await inquiries();
    else if (view === 'notices') await notices();
    else await home(sum);
    scrollTo(0, 0);
  } catch (e) { if (e.status === 401) login(); else main.innerHTML = `<p class="notice">${esc(e.message)}</p>`; }
}
addEventListener('previewhash', route);

const stage = o => (o.pay_status === 'paid' && o.work_status === 'received' && o.todo ? '디자인 대기' : WORK[o.work_status]);
const orderRows = (rows, short) => `<div class="tablewrap"><table class="stack"><thead><tr><th>주문번호</th>${short ? '' : '<th>주문 시각</th>'}<th>주문자</th><th>내용</th><th class="n">금액</th>${short ? '' : '<th>결제</th>'}<th>제작</th></tr></thead><tbody>
  ${rows.map(o => `<tr><td><a href="#orders/${o.id}">${o.id}</a></td>${short ? '' : `<td data-l="주문 시각">${date(o.created)}</td>`}<td data-l="주문자">${esc(o.name)}</td><td class="w" data-l="내용">${esc(o.summary)}</td><td class="n" data-l="금액">${nf(o.amount)}원</td>${short ? '' : `<td data-l="결제">${badge(o.pay_status)}</td>`}<td data-l="제작">${short && o.pay_status !== 'paid' ? PAY[o.pay_status] : stage(o)}</td></tr>`).join('')}</tbody></table></div>`;

// 홈: 지금 할 일, 매출, 최근 주문, 오픈 준비
async function home(sum) {
  const [list, note] = await Promise.all([api('/admin/orders'), api('/admin/notify')]), s = settings.shop, u = settings.publish, n = note.settings;
  const todo = [['도안이 온 새 주문', sum.work.received ?? 0, '#orders'], ['손님 디자인 대기', sum.work.design ?? 0, '#orders'], ['도안 확인·제작 중', (sum.work.proof ?? 0) + (sum.work.producing ?? 0), '#orders'], ['입금 대기', sum.waiting, '#orders'], ['답변할 문의', sum.inquiries, '#inquiries']];
  const ready = [['택배사', !!s.courier, '#shop'], ['호스팅 업체', !!s.hosting, '#shop'], ['약관 시행일', !!s.termsDate, '#shop'],
    ['새 주문 알림', !!((n.discord && n.hasDiscordUrl) || (n.mailOwner && n.hasResendKey && n.mailFrom)), '#notify'], ['네이버 등록 코드', !!settings.seo.naver, '#seo'], ['구글 등록 코드', !!settings.seo.google, '#seo'], ['검색 노출 켜기', settings.seo.index, '#seo']];
  const left = ready.filter(x => !x[1]).length;
  main.innerHTML = `${head('홈', new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }))}
  ${u ? '<p class="notice">둘러보기용 사이트입니다. 여기 보이는 주문, 회원, 문의, 공지는 이 기기에서 시험 삼아 만든 것만 나옵니다.</p>' : ''}${u?.n ? publishBox() : ''}
  <ul class="todo">${todo.map(([l, v, h]) => `<li><a href="${h}" class="${v ? 'on' : ''}"><span>${l}</span><b>${nf(v)}</b></a></li>`).join('')}</ul>
  <div class="hcols"><section class="card"><h2>최근 주문</h2>${list.length ? `${orderRows(list.slice(0, 6), true)}<a class="under" href="#orders">주문 모두 보기</a>` : none('아직 들어온 주문이 없습니다.')}</section>
  <div><section class="card"><h2>결제 금액</h2><dl class="money"><dt>오늘 <small>${nf(sum.today.count)}건</small></dt><dd>${nf(sum.today.amount)}원</dd><dt>이번 달 <small>${nf(sum.month.count)}건</small></dt><dd>${nf(sum.month.amount)}원</dd></dl></section>
  <section class="card"><h2>오픈 준비 ${left ? `<small>${left}가지 남음</small>` : '<small>모두 마쳤습니다</small>'}</h2><ul class="ready2">${ready.map(([l, ok, h]) => `<li><a href="${h}">${l}</a><span class="badge ${ok ? 'paid' : 'waiting'}">${ok ? '완료' : '필요'}</span></li>`).join('')}</ul></section></div></div>`;
  publishOn(route);
}

let find = { q: '', work: '', all: false };
async function orders() {
  const list = await api(`/admin/orders${find.all ? '?all=1' : ''}`);
  const by = k => list.filter(o => !k || (o.work_status === k && o.pay_status === 'paid')).length;
  main.innerHTML = `${head('주문 관리', '손님은 결제한 뒤에 디자인합니다. 도안이 온 주문부터 확인하고 제작해 주세요. 제작 상태를 ‘도안 확인’으로 바꾸면 손님이 더는 고칠 수 없습니다.')}
    <div class="wtabs" role="group" aria-label="제작 상태">${[['', '전체'], ...Object.entries(WORK)].map(([k, v]) => `<button type="button" data-w="${k}" aria-pressed="${k === find.work}">${v} <small>${by(k)}</small></button>`).join('')}</div>
    <div class="bar"><input id="oq" type="search" aria-label="주문 찾기" placeholder="주문번호, 이름, 전화, 제품으로 찾기" value="${esc(find.q)}"><label class="chk"><input type="checkbox" id="all" ${find.all ? 'checked' : ''}> 결제 전 주문도 보기</label></div><div id="olist"></div>`;
  const show = () => {
    const q = find.q.trim().toLowerCase(), num = q.replace(/\D/g, '');
    const rows = list.filter(o => (!find.work || (o.work_status === find.work && o.pay_status === 'paid')) && (!q || `${o.id} ${o.name} ${o.summary}`.toLowerCase().includes(q) || (num.length > 3 && String(o.phone).replace(/\D/g, '').includes(num))));
    $('#olist').innerHTML = rows.length ? orderRows(rows) : none(q ? '찾는 주문이 없습니다.' : '해당하는 주문이 없습니다.');
    for (const b of main.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === find.work);
  };
  for (const b of main.querySelectorAll('[data-w]')) b.onclick = () => { find.work = b.dataset.w; show(); };
  $('#oq').oninput = e => { find.q = e.target.value; show(); };
  $('#all').onchange = e => { find.all = e.target.checked; orders(); };
  show();
}

async function order(id, given) {
  const o = given ?? await api(`/admin/orders/${encodeURIComponent(id)}`);
  main.innerHTML = `<a class="under" href="#orders">주문 목록으로</a>${head(o.id, `${date(o.created)} 주문`, badge(o.pay_status))}
  <div class="admincols"><div class="card"><ul class="items">${o.items.map((i, n) => {
    const p = settings.catalog.find(x => x.id === i.product_id);
    return `<li>${thumb({ designId: i.design_id, fileName: i.file_name, hasPreview: i.hasPreview, productName: i.product_name, todo: i.todo, item: i.item })}<div><h3>${esc(i.product_name)} ${dim(i.w, i.h)} ${i.qty}개</h3>
      <p>${esc(i.option_text)}</p>${i.note ? `<p class="notice">요청: ${esc(i.note)}</p>` : ''}
      ${i.ai_quota ? `<p class="muted">AI 디자인 ${i.ai_used} / ${i.ai_quota}회 사용 <button type="button" class="btn ghost small" data-more="${i.id}">5회 더 주기</button></p>` : ''}${i.room ? `<p class="muted">${i.todo ? '손님이 아직 디자인하지 않았습니다.' : '손님이 아직 도안을 고칠 수 있습니다.'} <button type="button" class="btn ghost small" data-link="${esc(i.room)}">디자인 주소 복사</button> <a class="under" href="${esc(i.room)}">대신 디자인하기</a></p>` : ''}
      <div class="acts">${i.todo ? '' : p?.goods ? '인쇄 없는 기성품' : i.file_id ? `<a href="/api/admin/files/${i.file_id}">고객 파일 받기 (${(i.file_size / 1048576).toFixed(1)}MB)</a>`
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
  for (const b of main.querySelectorAll('[data-more]')) b.onclick = async () => { b.disabled = true; try { order(id, await api(`/admin/orders/${o.id}/items/${b.dataset.more}/ai`, { add: 5 })); } catch (x) { $('#err').textContent = x.message; b.disabled = false; } };
  for (const b of main.querySelectorAll('[data-link]')) b.onclick = async () => { const u = settings.siteUrl + b.dataset.link; try { await navigator.clipboard.writeText(u); b.textContent = '복사했습니다'; } catch { $('#err').textContent = u; } };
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
  main.innerHTML = `${head(`회원 ${list.length}명`, '비밀번호를 잊은 회원에게는 재설정 주소를 만들어 보내 주세요.')}<p class="notice" id="link" role="status" hidden></p>${list.length ? `<div class="tablewrap"><table class="stack"><thead><tr><th>이름</th><th>이메일</th><th>연락처</th><th>가입</th><th class="n">주문</th><th></th></tr></thead><tbody>${list.map(m => `<tr><td>${esc(m.name)}</td><td data-l="이메일">${esc(m.email)}</td><td data-l="연락처">${esc(phone(m.phone))}</td><td data-l="가입">${date(m.created)}</td><td class="n" data-l="주문">${m.orders}</td><td><button class="btn ghost small" data-m="${m.id}">비밀번호 재설정 주소</button></td></tr>`).join('')}</tbody></table></div>` : none('아직 가입한 회원이 없습니다.')}`;
  for (const b of main.querySelectorAll('[data-m]')) b.onclick = async () => {
    if (!await ask('전화로 본인인지 확인하셨나요? 이 주소를 받은 사람은 비밀번호를 바꿀 수 있습니다.')) return;
    const { path } = await api(`/admin/members/${b.dataset.m}/reset`, {});
    $('#link').hidden = false; $('#link').innerHTML = `아래 주소를 회원에게 보내 주세요. 1시간 동안 한 번만 쓸 수 있습니다.<br><a href="${path}">${esc(location.origin + path)}</a>`;
  };
}

async function inquiries() {
  const list = await api('/admin/inquiries');
  main.innerHTML = `${head('문의', `답변을 기다리는 문의 ${list.filter(q => !q.done).length}건`)}${list.length ? `<ul class="posts">${list.map(q => `<li><h3>${q.done ? '<span class="badge">완료</span>' : '<span class="badge waiting">대기</span>'} ${esc(q.kind)}, ${esc(q.name)}</h3>
    <p class="muted">${date(q.created)}, ${esc(phone(q.phone))}${q.email ? `, ${esc(q.email)}` : ''}</p><p class="pre">${esc(q.message)}</p><button class="btn ghost small" data-q="${q.id}" data-done="${q.done ? '' : 1}">${q.done ? '대기로 되돌리기' : '답변 완료로 표시'}</button></li>`).join('')}</ul>` : none('들어온 문의가 없습니다.')}`;
  for (const b of main.querySelectorAll('[data-q]')) b.onclick = async () => { await api(`/admin/inquiries/${b.dataset.q}`, { done: !!b.dataset.done }, 'PATCH'); route(); };
}

async function notices() {
  const list = await api('/notices');
  main.innerHTML = `${head('공지사항', '쇼핑몰의 공지사항 화면에 바로 올라갑니다.')}<form id="nf" class="card narrow"><label class="f">제목<input name="title" maxlength="200"></label><label class="f">내용<textarea name="body" rows="5" maxlength="10000"></textarea></label><button class="btn">공지 올리기</button> <span class="error" id="saved" role="status"></span></form>
    <ul class="posts">${list.map(n => `<li><h3>${esc(n.title)}</h3><p class="muted">${date(n.created)}</p><p class="pre">${esc(n.body)}</p><button class="btn ghost small danger" data-n="${n.id}">삭제</button></li>`).join('')}</ul>`;
  $('#nf').onsubmit = async e => { e.preventDefault(); const f = e.target.elements; try { await api('/admin/notices', { title: f.title.value, body: f.body.value }); notices(); } catch (x) { $('#saved').textContent = x.message; } };
  for (const b of main.querySelectorAll('[data-n]')) b.onclick = async () => { if (!await ask('이 공지를 삭제할까요?')) return; await api(`/admin/notices/${b.dataset.n}`, undefined, 'DELETE'); notices(); };
}

// 가격 설정: 상품을 하나씩 골라 고칩니다. 저장하기 전에 견적 예시로 바뀔 금액을 볼 수 있습니다.
// 서버 없이 도는 사이트에서만: 이 기기에 저장한 단가와 설정을 모든 손님에게 적용하는 안내
function publishBox() {
  const u = settings.publish; if (!u) return '';
  if (!u.n) return '<p class="muted same">지금 손님에게 보이는 값과 같습니다. 고쳐서 저장하면 모든 손님에게 적용하는 방법이 여기에 나옵니다.</p>';
  return `<section class="pub on" id="pub"><h2>아직 사이트에 적용하지 않은 내용 ${u.n}가지</h2>
    <p>지금은 이 기기에서만 보입니다. 모든 손님에게 적용하려면 아래 순서로 해 주세요.</p>
    <ol><li><button type="button" class="btn" id="pubCopy">복사하고 깃허브 열기</button> 깃허브 로그인이 필요할 수 있습니다.</li>
      <li>열린 칸을 누르고 <b>Ctrl+A</b>로 모두 고른 뒤 <b>Ctrl+V</b>로 붙여 넣습니다. 맥은 Ctrl 대신 Command 키입니다.</li>
      <li>초록색 <b>Commit changes</b>를 두 번 누릅니다. 몇 분 뒤 사이트에 적용됩니다.</li></ol>
    <p id="pubMsg" role="status"></p><details><summary>붙여 넣을 내용 보기</summary><textarea readonly rows="8" aria-label="붙여 넣을 내용">${esc(u.text)}</textarea></details>
    <button type="button" class="under" id="pubReset">고친 내용을 버리고 사이트 값으로 되돌리기</button></section>`;
}
function publishOn(again) {
  if (!settings.publish?.n) return;
  $('#pubCopy').onclick = async () => {
    const u = settings.publish, w = open(u.url, '_blank');
    let ok = true; try { await navigator.clipboard.writeText(u.text); } catch { ok = false; $('#pub details').open = true; $('#pub textarea').select(); ok = document.execCommand('copy'); }
    if (w) w.opener = null;
    $('#pubMsg').innerHTML = `${ok ? '복사했습니다.' : '복사하지 못했습니다. 아래 내용을 직접 복사해 주세요.'} ${w ? '새 창에 붙여 넣으세요.' : `<a href="${esc(u.url)}" target="_blank" rel="noopener">깃허브 열기</a>`}`;
  };
  $('#pubReset').onclick = async () => { if (!await ask('이 기기에서 고친 가격과 설정을 모두 버릴까요?')) return; settings = await api('/admin/settings', { reset: true }, 'PUT'); draft = null; again(); };
}
const savedText = () => (settings.publish?.n ? '이 기기에 저장했습니다. 맨 위 안내대로 하면 모든 손님에게 적용됩니다.' : '저장했습니다. 쇼핑몰에 바로 반영됩니다.');
// 저장하고 화면을 다시 그린 뒤 결과를 알립니다. 실패하면 입력한 내용을 그대로 둡니다.
async function put(body, again) { try { settings = await api('/admin/settings', body, 'PUT'); again(); $('#saved').textContent = savedText(); return true; } catch (x) { $('#saved').textContent = x.message; return false; } }

let draft = null; // 저장하지 않은 가격. 다른 상품으로 옮겨도 남습니다.
const sizes = p => p.fixedSizes ?? [[p.size.w, p.size.h], ...{ banner: [[3000, 900], [5000, 1800], [6000, 3000]], sheet: [[1000, 1000], [100, 100]], print: [[594, 841], [297, 420]], acrylic: [[210, 297], [100, 100]], foam: [[594, 841], [420, 594]], pvc: [[594, 841], [420, 594]] }[p.id] ?? []];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function prices(id) {
  draft ??= structuredClone(settings.catalog);
  const p = draft.find(x => x.id === id) ?? draft[0], saved = settings.catalog.find(x => x.id === p.id), market = settings.market.find(x => x.id === p.id);
  const goods = p.goods;
  const at = (o, path) => path.split('.').reduce((v, k) => v?.[k], o);
  const isEst = path => { const v = at(market, path.replace(/\.?\w+$/, '')); return path.includes('.') ? !!v?.est : !!market.est; }; // 자료가 적어 추정한 단가
  const cell = (path, label) => `<td class="n" data-l="${label.split(', ').at(-1)}"><input aria-label="${esc(label)}" type="text" inputmode="numeric" autocomplete="off" data-num data-step="100" required data-p="${path}" value="${Number.isNaN(at(p, path)) ? '' : nf(at(p, path))}">${at(market, path) ? `<small>${isEst(path) ? '추정' : '시중'} ${nf(at(market, path))}</small>` : ''}</td>`;
  const tabs = l => l.map(x => `<a href="#prices/${x.id}" ${x === p ? 'aria-current="page"' : ''}>${esc(x.name)}${same(x, settings.catalog.find(y => y.id === x.id)) ? '' : ' <b aria-label="저장 안 함">•</b>'}</a>`).join('');
  main.innerHTML = `${head('가격 설정', '제품을 고르고 금액을 바꾼 뒤 저장하세요. 부가세를 포함한 금액입니다.')}${publishBox()}
  <nav class="ptabs" aria-label="제품"><h2>인쇄 제품</h2><div>${tabs(live(draft).filter(x => !x.goods))}</div><h2>부자재</h2><div>${tabs(draft.filter(x => x.goods))}</div></nav>
  <h2 class="pname">${esc(p.name)}</h2>
  <div class="admincols"><form id="pf" class="card"><div class="tablewrap"><table class="ptable"><thead><tr><th>항목</th>${goods ? '' : '<th class="n">1㎡당 (원)</th>'}<th class="n">1개당 (원)</th></tr></thead><tbody>
    ${goods ? '' : `<tr><td>기본 인쇄 가격</td>${cell('base', '기본, 1㎡당')}<td></td></tr><tr><td>최저 인쇄 가격</td><td></td>${cell('min', '최저, 1개당')}</tr>${p.join ? `<tr><td>높이 ${nf(p.join.over)}mm 초과, 이어 붙임</td>${cell('join.perM2', '이어 붙임, 1㎡당')}<td></td></tr>` : ''}`}
    ${p.options.map((o, b) => `<tr class="grp"><th colspan="${goods ? 2 : 3}">${esc(o.label)}</th></tr>` + o.choices.map((x, d) => x.off ? '' : `<tr><td>${esc(x.label)}</td>${(goods ? ['each'] : ['perM2', 'each']).map(k => cell(`options.${b}.choices.${d}.${k}`, `${o.label} ${x.label}, ${k === 'each' ? '1개당' : '1㎡당'}`)).join('')}</tr>`).join('')).join('')}</tbody></table></div>
    <div class="pbar"><button class="btn">저장</button><button type="button" class="btn ghost" id="undo">이 상품 되돌리기</button><button type="button" class="btn ghost" id="market">시중 평균 넣기</button><span id="saved" role="status"></span></div></form>
  <aside class="sum"><h2 style="margin-top:0">견적 예시</h2><div id="eg"></div>
    <label class="f" style="margin-top:20px">이 상품 전체를 한 번에 조정 (%)<input id="pct" type="number" min="-90" max="300" step="1" placeholder="예: 10 또는 -5"></label><button type="button" class="btn ghost wide" id="apply">조정하기</button>
    <p class="muted">1개 가격은 (면적 × 1㎡당 금액)과 최저 가격 중 큰 쪽에 1개당 금액을 더해 계산합니다. 부가세 포함이고, 이미 들어온 주문의 금액은 바뀌지 않습니다.</p><p class="muted">‘시중’은 2026년 12월에 조사한 판매 사이트 평균이고, ‘추정’은 비교할 자료가 적었던 값입니다.</p></aside></div>`;
  const quote = (cat, w, h) => { try { return priceItem(cat, { w, h, options: defaultOptions(cat), qty: 1 }, { discounts: [] }).unit; } catch { return null; } };
  const show = () => {
    for (const i of main.querySelectorAll('[data-p]')) i.classList.toggle('changed', num(i.value) !== at(saved, i.dataset.p));
    $('#eg').innerHTML = (goods ? [[1, 1]] : sizes(p)).map(([w, h]) => {
      const now = quote(saved, w, h), next = quote(p, w, h);
      return `<div class="eg"><span>${dim(w, h) || esc(p.options[0].choices[0].label)}</span><b>${next === null ? '-' : `${nf(next)}원`}</b>${now !== next ? `<small>지금 ${nf(now)}원</small>` : ''}</div>`;
    }).join('') + `<p class="muted">${esc(p.options.map(o => o.choices[0].label).join(', '))} 기준</p>`;
  };
  const fill = src => { p.base = src.base; p.min = src.min; if (p.join) p.join.perM2 = src.join.perM2; p.options.forEach((o, b) => o.choices.forEach((x, d) => Object.assign(x, { perM2: src.options[b].choices[d].perM2, each: src.options[b].choices[d].each }))); prices(p.id); };
  $('#pf').oninput = e => {
    const path = e.target.dataset.p?.split('.'); if (!path) return;
    const last = path.pop();
    path.reduce((o, k) => o[k], p)[last] = num(e.target.value);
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
    const mine = draft; if (await put({ catalog: draft }, () => { draft = null; prices(p.id); })) $('#pub')?.scrollIntoView({ block: 'nearest' }); else draft = mine;
  };
  publishOn(() => prices(p.id));
  show();
}

const HOOKS = { discord: ['discordUrl', '새 주문', '새 주문이 결제되거나 도안이 오면 알림'], discordInquiry: ['discordInquiryUrl', '문의', '새 문의가 들어오면 알림'], discordSignup: ['discordSignupUrl', '회원가입', '새 회원이 가입하면 알림'] };
const KIND = { inquiry: '문의 디스코드', signup: '가입 디스코드', 'owner-paid': '사장님 메일', 'owner-design': '도안 도착 메일', design: '도안 도착 디스코드', discord: '주문 디스코드', 'buyer-paid': '손님 주문 확인 메일', 'buyer-waiting': '손님 입금 안내 메일' };
async function notify(given, msg = '') {
  const { settings: s, shopEmail, log, preview } = given ?? await api('/admin/notify');
  const off = preview ? 'disabled' : '';
  const secret = (k, has, label, ph, help) => `<label class="f">${label}<input name="${k}" type="password" autocomplete="off" spellcheck="false" placeholder="${has ? '저장되어 있습니다. 바꿀 때만 입력하세요.' : ph}" ${off}></label>${help ? `<p class="muted help">${help}</p>` : ''}${has ? `<label class="chk"><input type="checkbox" name="clear-${k}"> 저장된 값 지우기</label>` : ''}`;
  const state = ok => `<span class="badge ${ok ? 'paid' : 'waiting'}">${ok ? '연결됨' : '연결 안 됨'}</span>`;
  const chk = (k, label) => `<label class="chk"><input type="checkbox" name="${k}" ${s[k] ? 'checked' : ''} ${off}> ${label}</label>`;
  main.innerHTML = `${head('알림', '새 주문과 문의가 들어오면 디스코드나 메일로 알려 드립니다.')}${preview ? '<p class="notice">둘러보기용 화면이라 여기서는 설정할 수 없습니다. 실제 쇼핑몰 서버의 관리자 화면에서 입력해 주세요.</p>' : ''}
  <form id="nf"><div class="ncols">
    <section class="card"><h2>디스코드</h2><p class="muted help">웹훅 주소는 디스코드에서 채널 편집 &gt; 연동 &gt; 웹후크 &gt; 새 웹후크 &gt; URL 복사로 가져옵니다. 채널마다 따로 만들 수 있습니다.</p>
      ${Object.entries(HOOKS).map(([k, [url, name, label]]) => { const has = s[`has${url[0].toUpperCase()}${url.slice(1)}`]; return `<h3 style="margin-top:36px">${name} ${state(has)}</h3>${chk(k, label)}${secret(url, has, `${name} 웹훅 주소`, 'https://discord.com/api/webhooks/...')}
      <button type="button" class="btn ghost small" data-test="${k}" ${has ? '' : 'disabled'}>${name} 시험 알림 보내기</button>`; }).join('')}</section>
    <section class="card"><h2>메일 ${state(s.hasResendKey && s.mailFrom)}</h2>${chk('mailOwner', '새 주문이 결제되거나 도안이 오면 나에게 메일')}${chk('mailBuyer', '손님에게 주문 확인과 입금 안내 메일')}
      <label class="f">알림 받을 메일<input name="mailTo" type="email" value="${esc(s.mailTo)}" placeholder="${esc(shopEmail || 'me@example.com')}" ${off}></label><p class="muted help">비워 두면 상점 정보의 이메일로 갑니다.</p>
      <label class="f">보내는 메일 주소<input name="mailFrom" type="email" value="${esc(s.mailFrom)}" placeholder="order@onle.kr" ${off}></label><p class="muted help">Resend에 등록된 도메인의 주소여야 합니다. 손님이 답장하면 상점 정보의 이메일로 옵니다.</p>
      ${secret('resendKey', s.hasResendKey, 'Resend API 키', 're_...', 'resend.com &gt; API Keys에서 보내기 권한만 있는 키를 만들어 넣으세요.')}
      <button type="button" class="btn ghost small" data-test="mail" ${s.hasResendKey && s.mailFrom ? '' : 'disabled'}>시험 메일 보내기</button></section></div>
    <label class="f" style="max-width:420px">쇼핑몰 주소 (알림 속 버튼이 여는 곳)<input name="siteUrl" type="url" value="${esc(s.siteUrl)}" ${off}></label>
    <button class="btn" ${off}>저장</button> <span id="saved" role="status">${esc(msg)}</span></form>
  <h2>최근 보낸 알림</h2>${log.length ? `<div class="tablewrap"><table><thead><tr><th>시각</th><th>대상</th><th>종류</th><th>결과</th><th></th></tr></thead><tbody>${log.map(m => `<tr><td>${date(m.sent ?? m.created)}</td><td>${m.inquiry_id ? '<a href="#inquiries">문의</a>' : m.member_id ? '<a href="#members">회원</a>' : `<a href="#orders/${m.order_id}">${m.order_id}</a>`}</td><td>${KIND[m.kind]}</td><td class="w">${m.sent ? '보냄' : m.error ? `${m.next ? '다시 시도 예정' : '실패'}: ${esc(m.error)}` : '보내는 중'}</td><td>${m.sent ? '' : `<button class="btn ghost small" data-re="${m.id}">지금 다시 보내기</button>`}</td></tr>`).join('')}</tbody></table></div>` : none('아직 보낸 알림이 없습니다.')}`;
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

// 배송비와 수량 할인
function fees() {
  const s = settings.shop, rows = s.discounts.map(d => [d.qty, d.rate]);
  const row = ([q, r] = ['', '']) => `<li><label><input type="text" inputmode="numeric" autocomplete="off" data-num name="qty" data-min="1" data-max="1000" required value="${q}"> 개 이상</label><label><input type="text" inputmode="numeric" autocomplete="off" data-num name="rate" data-max="90" required value="${r}"> % 할인</label><button type="button" class="under" data-del>삭제</button></li>`;
  main.innerHTML = `${head('배송비와 할인', '모든 제품에 똑같이 적용됩니다.')}${publishBox()}
  <form id="ff" class="narrow"><section class="card"><h2>배송비</h2><div class="grid2"><label class="f">배송비(원)<input name="shippingFee" type="text" inputmode="numeric" autocomplete="off" data-num data-max="1000000" data-step="100" required value="${nf(s.shippingFee)}"></label><label class="f">무료배송 기준(원)<input name="freeShippingOver" type="text" inputmode="numeric" autocomplete="off" data-num data-max="1000000000" data-step="1000" required value="${nf(s.freeShippingOver)}"></label></div><p class="muted">제품 금액이 기준 이상이면 배송비를 받지 않습니다.</p></section>
  <section class="card"><h2>수량 할인</h2><p class="muted">같은 도안을 여러 개 주문할 때 적용됩니다.</p><ul class="disc" id="disc">${rows.map(row).join('')}</ul><button type="button" class="btn ghost small" id="add">할인 추가</button></section>
  <div class="pbar"><button class="btn">저장</button><span id="saved" role="status"></span></div></form>`;
  const ul = $('#disc'), lim = () => { $('#add').disabled = ul.children.length >= 10; };
  ul.onclick = e => { if (e.target.matches('[data-del]')) { e.target.closest('li').remove(); lim(); } };
  $('#add').onclick = () => { ul.insertAdjacentHTML('beforeend', row()); lim(); ul.lastElementChild.querySelector('input').focus(); };
  $('#ff').onsubmit = e => {
    e.preventDefault(); const f = e.target.elements;
    const discounts = [...ul.children].map(li => ({ qty: num(li.querySelector('[name=qty]').value), rate: num(li.querySelector('[name=rate]').value) }));
    if (new Set(discounts.map(d => d.qty)).size < discounts.length) return ($('#saved').textContent = '같은 수량이 두 번 들어 있습니다.');
    put({ shop: { ...settings.shop, shippingFee: num(f.shippingFee.value), freeShippingOver: num(f.freeShippingOver.value), discounts } }, fees);
  };
  publishOn(fees); lim();
}

// 결제 후 AI 디자인: 줄 횟수와 하루 한도, 연결 상태, 쓴 비용
async function aiPage() {
  const st = await api('/admin/ai'), s = settings.ai, usd = n => `$${n.toFixed(2)}`;
  const n = (k, label, v, max, unit, help) => `<label class="f">${label}<span class="money2"><input name="${k}" type="text" inputmode="numeric" autocomplete="off" data-num data-max="${max}" required value="${nf(v)}"> ${unit}</span></label><p class="muted help">${help}</p>`;
  main.innerHTML = `${head('AI 디자인', '손님이 결제한 뒤 OpenAI로 도안 그림을 만들 수 있는 횟수를 정합니다.')}${publishBox()}
  <form id="af"><div class="ncols"><section class="card"><h2>제공 횟수</h2><label class="chk"><input type="checkbox" name="on" ${s.on ? 'checked' : ''}> 결제한 손님에게 AI 디자인 제공</label>
      ${n('base', '상품마다 기본으로', s.base, 50, '회', `주문한 상품 한 줄마다 줍니다. 수량과는 관계없습니다. 추천은 ${defaultAi.base}회입니다.`)}
      ${n('over', '금액이 큰 상품 기준', s.over, 100000000, '원', '한 줄의 금액이 이 금액 이상이면 아래 횟수를 더 줍니다.')}
      ${n('more', '더 주는 횟수', s.more, 50, '회', '0이면 금액과 관계없이 기본 횟수만 줍니다.')}<p class="notice" id="aiEx"></p></section>
    <section class="card"><h2>품질과 한도</h2><label class="f">그림 품질<select name="quality">${Object.entries(QUALITY).map(([k, v]) => `<option value="${k}" ${k === s.quality ? 'selected' : ''}>${v}</option>`).join('')}</select></label><p class="muted help">높을수록 섬세하고 비용이 더 듭니다. ‘높음’은 가로 1,024~1,536px 그림 한 장에 약 $0.04~0.05이고, 더 큰 그림이나 사진을 함께 보낸 요청은 더 들 수 있습니다.</p>
      ${n('daily', '하루에 만들 수 있는 그림', s.daily, 10000, '장', '모든 주문을 합친 수입니다. 갑자기 몰려도 비용이 넘치지 않게 막습니다.')}</section></div>
    <div class="pbar"><button class="btn">저장</button><span id="saved" role="status"></span></div></form>
  <section class="card"><h2>연결 상태 ${st.preview ? '' : `<span class="badge ${st.ready ? 'paid' : 'waiting'}">${st.ready ? '키 있음' : '키 없음'}</span>`}</h2>
    ${st.preview ? '<p>둘러보기용이라 OpenAI에 연결하지 않고 예시 그림을 보여 줍니다. 실제 서버에서는 여기에 연결 상태와 쓴 비용이 나옵니다.</p>'
      : `<p>${st.ready ? `모델 ${esc(st.model)}` : 'OpenAI 키가 없어 손님 화면에는 직접 만들기와 파일 올리기만 나옵니다.'}</p><button type="button" class="btn ghost small" id="aiTest" ${st.ready ? '' : 'disabled'}>연결 확인하기</button> <span id="aiSaid" role="status"></span>
    <dl class="money"><dt>오늘 <small>${nf(st.today.done)}장</small></dt><dd>${usd(st.today.cost)}</dd><dt>이번 달 <small>${nf(st.month.done)}장${st.month.items ? `, 상품당 ${(st.month.done / st.month.items).toFixed(1)}장` : ''}</small></dt><dd>${usd(st.month.cost)}</dd></dl><p class="muted">OpenAI가 알려 준 사용량으로 계산한 값입니다. 실제 청구액은 OpenAI 화면에서 확인해 주세요.</p>
    ${st.errors.length ? `<h3>최근 실패</h3><ul class="hints">${st.errors.map(x => `<li>${date(x.created)}, <a href="#orders/${x.order_id}">${x.order_id}</a>: ${esc(x.detail)}</li>`).join('')}</ul>` : ''}`}
    <h3>켜는 방법</h3><ol class="num"><li>platform.openai.com에 가입하고 결제 수단을 등록합니다. ChatGPT 유료 구독과는 요금이 따로입니다.</li><li>API keys에서 키를 만들고, Limits에서 한 달 사용 한도를 정합니다.</li><li>서버의 .env 파일에 <b>OPENAI_API_KEY=</b> 뒤에 붙여 넣고 서버를 다시 켭니다. 키는 채팅이나 메일로 보내지 마세요.</li></ol></section>`;
  const f = $('#af').elements, read = () => ({ on: f.on.checked, base: num(f.base.value), over: num(f.over.value), more: num(f.more.value), quality: f.quality.value, daily: num(f.daily.value) });
  const ex = () => { const a = read(); $('#aiEx').textContent = a.on ? `예: 15,000원 상품 ${quotaOf(15000, a) || 0}회, 80,000원 상품 ${quotaOf(80000, a) || 0}회` : '끄면 새로 결제하는 주문부터 횟수를 주지 않습니다. 이미 받은 손님도 켤 때까지 쓸 수 없습니다.'; };
  $('#af').oninput = ex; ex();
  $('#af').onsubmit = async e => { e.preventDefault(); const a = read(); if (Object.values(a).some(Number.isNaN)) return ($('#saved').textContent = '빈칸을 채워 주세요.'); try { settings = await api('/admin/settings', { ai: a }, 'PUT'); await aiPage(); $('#saved').textContent = savedText(); } catch (x) { $('#saved').textContent = x.message; } };
  $('#aiTest')?.addEventListener('click', async e => { const b = e.target; b.disabled = true; $('#aiSaid').textContent = '확인하는 중입니다.'; try { await api('/admin/ai/test', {}); $('#aiSaid').textContent = '키와 모델을 쓸 수 있습니다.'; } catch (x) { $('#aiSaid').textContent = x.message; } b.disabled = false; });
  publishOn(aiPage);
}

// 검색엔진 최적화
let seoDraft = null;
function seoPage(id) {
  seoDraft ??= structuredClone(settings.seo);
  const d = seoDraft, pv = settings.publish, key = SEO_PAGES[id] ? id : 'home', groups = [...new Set(Object.values(SEO_PAGES).map(p => p.group))], basic = metaOf(key, { ...d, pages: {} }, settings.shop);
  const again = () => seoPage(key), src = p => esc(p), shares = SHARE.includes(d.image) ? SHARE : [d.image, ...SHARE];
  const site = (k, name, link, where) => `<label class="f">${name} 확인 코드 ${settings.seo[k] ? '<span class="badge paid">입력됨</span>' : '<span class="badge waiting">필요</span>'}<input name="${k}" value="${esc(d[k])}" autocomplete="off" spellcheck="false" placeholder="코드 또는 메타 태그 전체"></label><p class="muted help"><a href="${link}" target="_blank" rel="noopener">${where}</a>에 사이트를 등록하고, 소유 확인 방법에서 HTML 태그를 골라 그대로 붙여 넣으세요.</p>`;
  main.innerHTML = `${head('검색엔진 최적화', '네이버와 구글에서 찾았을 때, 메신저로 주소를 보냈을 때 보이는 내용을 정합니다.')}${publishBox()}
  ${pv ? '<p class="notice">지금 주소는 실제 주문을 받지 않는 둘러보기용이라, 노출을 켜도 검색에 나오지 않게 막아 두었습니다. 여기 저장한 값은 정식 사이트를 열 때 옮겨 쓸 수 있습니다.</p>' : ''}
  <form id="sf">
  <section class="card"><h2>제목과 설명</h2><div class="seogrid"><div>
    <label class="f">화면 고르기<select id="spage">${groups.map(g => `<optgroup label="${esc(g)}">${Object.entries(SEO_PAGES).filter(([, p]) => p.group === g).map(([k, p]) => `<option value="${k}" ${k === key ? 'selected' : ''}>${esc(p.label)}${d.pages[k] ? ' (직접 씀)' : ''}</option>`).join('')}</optgroup>`).join('')}</select></label>
    <label class="f">제목 <small id="tn"></small><input id="st" maxlength="100" value="${esc(d.pages[key]?.title ?? '')}" placeholder="${esc(basic.title)}"></label>
    <label class="f">설명 <small id="dn"></small><textarea id="sd" rows="3" maxlength="300" placeholder="${esc(basic.description)}">${esc(d.pages[key]?.description ?? '')}</textarea></label>
    <p class="muted">비워 두면 흐린 글씨의 기본 문구를 씁니다. 제목은 40자, 설명은 80자 안쪽이면 잘리지 않고 보이기 쉽습니다.</p></div>
    <div><h3>검색 결과 예시</h3><div class="serp"><small id="su"></small><b id="sh"></b><p id="sx"></p></div><h3>메신저 공유 예시</h3><div class="share"><img id="si" alt=""><b id="shh"></b><p id="shx"></p></div></div></div></section>
  <section class="card"><h2>공유 이미지</h2><p class="muted">제품과 분류 화면은 그 제품 사진이 나오고, 나머지 화면은 여기서 고른 사진이 나옵니다.</p>
    <div class="picks" role="radiogroup" aria-label="공유 이미지">${shares.map((p, n) => `<label><input type="radio" name="image" value="${src(p)}" ${p === d.image ? 'checked' : ''}><img src="${src(p)}" alt="사진 ${n + 1}"></label>`).join('')}</div>${pv ? '' : '<label class="f narrow">직접 올리기 (가로 1200px 이상 권장)<input type="file" id="sfile" accept=".jpg,.jpeg,.png,.webp"></label>'}</section>
  <section class="card"><h2>검색 사이트 등록</h2><div class="ncols"><div>${site('naver', '네이버', 'https://searchadvisor.naver.com', '네이버 서치어드바이저')}</div><div>${site('google', '구글', 'https://search.google.com/search-console', '구글 서치 콘솔')}</div></div>
    ${pv ? '' : `<p>등록한 뒤 사이트맵 주소를 제출해 주세요: <b>${esc(settings.siteUrl)}/sitemap.xml</b></p><p class="muted">사이트맵은 검색 노출을 켜고 저장한 뒤부터 열립니다.</p>`}</section>
  <section class="card"><h2>검색 노출</h2><label class="chk"><input type="checkbox" name="index" ${d.index ? 'checked' : ''}> 네이버와 구글 검색에 나오게 하기</label><p class="muted">정식으로 주문을 받을 준비가 끝난 뒤에 켜세요. 로그인, 장바구니, 주문 조회 같은 화면은 켜도 나오지 않습니다.</p></section>
  <div class="pbar"><button class="btn">저장</button><span id="saved" role="status"></span></div></form>`;
  const f = $('#sf').elements, show = () => {
    const m = metaOf(key, d, settings.shop), t = $('#st').value.length, x = $('#sd').value.length;
    $('#tn').textContent = t ? `${t}자` : ''; $('#dn').textContent = x ? `${x}자` : '';
    $('#su').textContent = settings.siteUrl.replace(/^https?:\/\//, '') + m.path; $('#sh').textContent = $('#shh').textContent = m.title; $('#sx').textContent = $('#shx').textContent = m.description;
    if ($('#si').getAttribute('src') !== m.image) $('#si').src = m.image;
  };
  $('#sf').oninput = e => {
    if (e.target.id === 'spage' || e.target.type === 'file') return;
    const own = Object.fromEntries([['title', $('#st').value], ['description', $('#sd').value]].filter(([, v]) => v.trim()));
    if (Object.keys(own).length) d.pages[key] = own; else delete d.pages[key];
    Object.assign(d, { naver: f.naver.value, google: f.google.value, index: f.index.checked, image: main.querySelector('[name=image]:checked')?.value ?? d.image });
    show();
  };
  $('#spage').onchange = e => { seoPage(e.target.value); $('#spage').focus(); };
  if ($('#sfile')) $('#sfile').onchange = async e => { const file = e.target.files[0]; if (!file) return; try { d.image = (await upload('/images', file)).url; again(); $('#saved').textContent = '올렸습니다. 저장해야 적용됩니다.'; } catch (x) { $('#saved').textContent = x.message; } };
  $('#sf').onsubmit = async e => { e.preventDefault(); const mine = seoDraft; if (!await put({ seo: d }, () => { seoDraft = null; again(); })) seoDraft = mine; };
  publishOn(() => { seoDraft = null; again(); }); show();
}

function shopInfo() {
  const s = settings.shop;
  const G = { '사업자 정보': [['name', '상호'], ['owner', '대표자'], ['bizNo', '사업자등록번호'], ['mailOrderNo', '통신판매업 신고번호'], ['address', '사업장 주소']], '연락처': [['phone', '전화'], ['email', '이메일']],
    '배송과 약관': [['leadTime', '출고 안내', '예: 도안 확정 후 영업일 기준 2~3일 안에 출고'], ['courier', '택배사', '개인정보처리방침에 표시됩니다'], ['hosting', '호스팅 업체', '화면 아래와 개인정보처리방침에 표시됩니다'], ['termsDate', '약관 시행일', '예: 2027년 1월 15일']] };
  main.innerHTML = `${head('상점 정보', '쇼핑몰 아래쪽과 이용약관, 개인정보처리방침에 나오는 내용입니다.')}${publishBox()}
    <form id="sf" class="narrow">${Object.entries(G).map(([g, F]) => `<section class="card"><h2>${g}</h2>${F.map(([k, l, h]) => `<label class="f">${l}<input name="${k}" maxlength="200" value="${esc(s[k])}" ${h ? `placeholder="${h}"` : ''} ${k === 'name' ? 'required' : ''}></label>`).join('')}</section>`).join('')}
    <div class="pbar"><button class="btn">저장</button><span id="saved" role="status"></span></div></form>`;
  $('#sf').onsubmit = e => {
    e.preventDefault(); const f = e.target.elements;
    put({ shop: { ...settings.shop, ...Object.fromEntries(Object.values(G).flat().map(([k]) => [k, f[k].value])) } }, shopInfo);
  };
  publishOn(shopInfo);
}
route();

}
