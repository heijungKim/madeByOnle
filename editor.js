// 결제한 상품의 디자인: AI로 만들기, 직접 만들기, 완성 파일 올리기 가운데 고르고 확정합니다. 주문 조회나 결제 완료 화면에서 들어옵니다.
import { $, api, upload, esc, nf, previewUrl } from './common.js?v=7600fd95';
import { dim } from './pricing.js?v=7600fd95';
import { viewFile } from './fileview.js?v=7600fd95';
import { ITEMS, TYPES } from './items.js?v=7600fd95';
import { mountMaker } from './maker.js?v=7600fd95';
import { mountAi } from './aipane.js?v=7600fd95';
import { nav as pv } from './nav.js?v=7600fd95';
import { ask } from './runtime.js?v=7600fd95';

export default async function () {

const qs = new URLSearchParams(pv.search), orderId = qs.get('order'), key = qs.get('key'), box = $('#room');
const at = `/room/${encodeURIComponent(orderId ?? '')}`, orderUrl = `/order?${new URLSearchParams({ id: orderId ?? '', key: key ?? '' })}`;
const stop = (title, text, more = '') => { box.innerHTML = `<div class="narrowpage"><h1>${title}</h1><p>${text}</p>${more}<p class="acts2"><a class="btn" href="${orderId && key ? orderUrl : '/order'}">주문 조회</a></p></div>`; };
const { catalog } = await api('/config');
let room = null;
async function start() {
  if (!orderId || !key) return stop('디자인하기', '디자인은 결제한 뒤에 합니다. 주문 조회에서 ‘디자인하기’를 눌러 들어와 주세요.', '<p class="muted">아직 주문하지 않았다면 <a href="/category">제품을 먼저 골라 주세요.</a></p>');
  try {
    const item = qs.get('item') ?? (await api(`${at}?key=${encodeURIComponent(key)}`)).items.find(i => i.open)?.id;
    if (!item) return stop('디자인할 상품이 없습니다', '이 주문의 도안은 모두 확정되었거나 제작 준비를 시작했습니다.');
    room = await api(`${at}/${item}?key=${encodeURIComponent(key)}`);
  } catch (e) { return stop('주문을 열지 못했습니다', esc(e.message)); }
  if (!room.open) return stop('지금은 도안을 바꿀 수 없습니다', room.payStatus === 'waiting' ? '입금이 확인되면 디자인할 수 있습니다.' : room.payStatus === 'canceled' ? '취소된 주문입니다.' : '제작 준비를 시작했습니다. 급하게 바꿀 내용이 있으면 전화로 알려 주세요.');
  studio();
}
const size = { w: 0, h: 0 }; let product, file = null;
function studio() {
  const post = (path, body) => api(`${at}/${room.itemId}${path}`, { ...body, key }), item = ITEMS.find(i => i.id === room.item) ?? TYPES.find(i => i.product === room.productId);
  product = catalog.find(p => p.id === room.productId); size.w = room.w; size.h = room.h;
  box.innerHTML = `<header class="roomhead"><p class="crumb"><a href="${orderUrl}">주문 ${esc(room.orderId)}</a> / 디자인</p><h1>${esc(item.name)} 디자인</h1><p>${esc(room.productName)} ${dim(room.w, room.h)}, ${esc(room.optionText)}, ${nf(room.qty)}개</p>
      ${room.design ? '<p class="notice">확정한 도안을 고치고 있습니다. 다시 확정하면 새 도안으로 바뀝니다.</p>' : ''}
      <div class="ptab" role="group" aria-label="디자인 방법"><button type="button" id="tabDraw">화면에서 만들기</button><button type="button" id="tabFile">완성 파일 올리기</button></div></header>
    <div id="maker"></div>
    <div id="filePane" class="filepane" hidden>
      <figure class="fview" id="fileView" hidden><div class="fstage"><div class="fplate" id="fplate"></div></div><figcaption id="fileInfo"></figcaption></figure>
      <label class="drop" id="drop"><input type="file" id="fileInput" class="sr" accept=".ai,.pdf,.psd,.eps,.svg,.png,.jpg,.jpeg,.tif,.tiff,.zip"><strong id="dropText"></strong><span>AI, PDF, PSD, EPS, SVG, PNG, JPG, TIF, ZIP / 300MB까지</span></label>
      <p id="fileState" class="filestate" role="status"></p>
      <ul class="hints"><li>글자는 윤곽선(아웃라인)으로 바꿔 주세요.</li><li>주문한 크기 ${dim(room.w, room.h)}와 파일의 비율이 같아야 합니다.</li><li>사진은 실제 크기 기준 ${product.minDpi}dpi 이상을 권장합니다.</li></ul>
      <div class="fileok"><label class="mknote">제작 요청사항 (선택)<input id="fileNote" maxlength="1000" value="${esc(room.design?.note ?? '')}"></label><button type="button" class="btn" id="fileOk" disabled>이 파일로 확정</button></div>
    </div>`;
  const mode = m => { $('#maker').hidden = m === 'file'; $('#filePane').hidden = m !== 'file'; $('#tabDraw').setAttribute('aria-pressed', m !== 'file'); $('#tabFile').setAttribute('aria-pressed', m === 'file'); };
  $('#tabDraw').onclick = () => mode('draw'); $('#tabFile').onclick = () => mode('file');
  async function submit(body) {
    if (!await ask('이 도안으로 확정할까요?\n오탈자와 연락처, 날짜를 한 번 더 확인해 주세요. 제작 준비를 시작하기 전까지는 다시 고칠 수 있습니다.')) return;
    const r = await post('/design', body), next = r.next && `/design?${new URLSearchParams({ order: room.orderId, item: r.next, key })}`;
    const done = await api(`${at}/${room.itemId}?key=${encodeURIComponent(key)}`);
    box.innerHTML = `<div class="narrowpage roomdone"><h1>도안을 확정했습니다</h1>${done.design.hasPreview ? `<img src="${esc(previewUrl(done.design.id))}" alt="확정한 도안">` : `<p>${esc(done.design.fileName)}</p>`}
      <p>${next ? `아직 디자인할 상품이 ${r.left}개 남았습니다. 모두 확정하면 제작 준비를 시작합니다.` : '담당자가 인쇄 품질을 확인한 뒤 제작합니다. 고칠 곳이 있으면 먼저 연락드립니다.'}</p>
      <p class="acts2">${next ? `<a class="btn" href="${next}">다음 상품 디자인하기</a> ` : ''}<a class="btn ${next ? 'ghost' : ''}" href="${orderUrl}">주문 내역 보기</a></p></div>`;
    scrollTo(0, 0);
  }
  const maker = mountMaker($('#maker'), { product, item, room, save: submit, ai: room.ai.on });
  if (room.ai.on) mountAi(maker.aiBox, { room, ask: b => post('/ai', b), look: () => api(`${at}/${room.itemId}?key=${encodeURIComponent(key)}`), use: maker.background });
  $('#fileInput').onchange = e => { takeFile(e.target.files[0]); e.target.value = ''; };
  $('#drop').addEventListener('dragover', e => { e.preventDefault(); e.currentTarget.classList.add('over'); });
  $('#drop').addEventListener('dragleave', e => e.currentTarget.classList.remove('over'));
  $('#drop').addEventListener('drop', e => { e.preventDefault(); e.currentTarget.classList.remove('over'); takeFile(e.dataTransfer.files[0]); });
  $('#fileOk').onclick = async e => {
    const b = e.currentTarget; if (!file) return; b.disabled = true;
    try { await submit({ fileId: file.id, note: $('#fileNote').value, ...(view && { preview: smallView() }) }); } catch (x) { fileState(x.message); }
    b.disabled = false;
  };
  if (room.design?.fileName) fileState(`지금 확정된 파일: ${room.design.fileName}`);
  mode(room.design?.fileId ? 'file' : 'draw'); showFile();
}

// ── 완성 파일 ──
const fileState = t => { $('#fileState').textContent = t; };
let view = null, viewMsg = '', turn = 0;
// 올린 파일을 주문한 크기의 판 위에 올려, 비율과 해상도가 맞는지 함께 보여 줍니다.
function showFile() {
  const box = $('#fileView'); box.hidden = !view && !viewMsg; $('.fstage').hidden = !view; $('#filePane').classList.toggle('has', !box.hidden);
  $('#dropText').textContent = box.hidden ? '완성된 파일을 여기에 놓거나 눌러서 선택하세요' : '다른 파일로 바꾸기';
  if (!view) { $('#fileInfo').innerHTML = `<p class="muted">${esc(viewMsg)}</p>`; return; }
  const r = view.w / view.h, a = size.w / size.h, off = Math.abs(r / a - 1) > .02, dpi = view.px && Math.round(Math.min(view.w / size.w, view.h / size.h) * 25.4), mm = (w, h) => `${nf(w)} × ${nf(h)}mm`;
  $('#fplate').style.cssText = `aspect-ratio:${size.w}/${size.h};width:min(100cqw, ${(100 * a).toFixed(2)}cqh)`;
  if ($('#fplate').firstChild !== view.canvas) $('#fplate').replaceChildren(view.canvas);
  view.canvas.setAttribute('role', 'img'); view.canvas.setAttribute('aria-label', `${file?.name ?? '올린 파일'} 미리보기`);
  $('#fileInfo').innerHTML = `<p>${mm(size.w, size.h)} 판에 놓은 모습${view.px ? `, 파일 ${nf(view.w)} × ${nf(view.h)}px` : ''}${view.pages > 1 ? `, ${view.pages}쪽 가운데 첫 쪽` : ''}</p>
    ${off ? `<p class="warn">파일과 주문 크기의 비율이 달라 흰 여백이 생깁니다. 주문한 크기에 맞춰 다시 저장한 파일을 올려 주세요.</p>` : ''}
    ${dpi && dpi < product.minDpi ? `<p class="warn">이 크기로 인쇄하면 ${dpi}dpi라 흐릴 수 있습니다. ${product.minDpi}dpi 이상을 권장합니다.</p>` : ''}`;
}
async function takeFile(f) {
  if (!f) return;
  const me = ++turn; file = null; $('#fileOk').disabled = true; view = null; viewMsg = '미리보기를 만드는 중입니다.'; showFile();
  const draw = viewFile(f).then(v => [v, ''], e => [null, e.message]).then(([v, m]) => { if (me === turn) { view = v; viewMsg = m; showFile(); } });
  try {
    const up = await upload('/files', f, n => me === turn && fileState(`${f.name} 올리는 중 ${n}%`)); if (me !== turn) return;
    file = up; $('#fileOk').disabled = false; fileState(`${file.name} 파일을 올렸습니다.`); await draw;
  } catch (e) { if (me !== turn) return; turn++; view = null; viewMsg = ''; showFile(); fileState(e.message); }
}
/** 장바구니와 주문 내역에 보일 작은 그림 */
function smallView() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), v = view.canvas, a = size.w / size.h;
  c.width = Math.max(1, Math.round(a > 1 ? 900 : 900 * a)); c.height = Math.max(1, Math.round(a > 1 ? 900 / a : 900));
  const z = Math.min(c.width / v.width, c.height / v.height), w = v.width * z, h = v.height * z;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
  return c.toDataURL('image/png');
}

await start();

}
