import { $, api, upload, cart, esc, sizeFields, readSize, nf, num, previewUrl } from './common.js?v=95161223';
import { viewFile } from './fileview.js?v=95161223';
import { priceItem, defaultOptions, sizeError, won, live } from './pricing.js?v=95161223';
import { FONTS, loadFont, revive, renderDesign, shapePath, sharpen } from './render.js?v=95161223';
import { TEMPLATES } from './templates.js?v=95161223';
import { DESIGNS, cover } from './compose.js?v=95161223';
import { matOf } from './materials.js?v=95161223';
import { nav as pv } from './nav.js?v=95161223';
import { ask } from './runtime.js?v=95161223';

export default async function () {

const { catalog, shop } = await api('/config');
const qs = new URLSearchParams(pv.search);
const form = $('#spec'), board = $('#board'), props = $('#props');

// ── 상태 ──
let product = catalog.find(p => !p.goods && p.id === qs.get('product')) ?? catalog[0];
let size = { ...product.size };
let options = defaultOptions(product);
let bg = product.id === 'acrylic' ? 'transparent' : '#ffffff';
let mode = 'draw';
let file = null;
let guides = [];
let dirty = false;

const qw = Number(qs.get('w')), qh = Number(qs.get('h'));
if (!sizeError(product, qw, qh)) size = { w: qw, h: qh };
for (const o of product.options) if (o.choices.some(ch => ch.id === qs.get(o.key))) options[o.key] = qs.get(o.key);
if (qs.get('mode') === 'file') mode = 'file';
if (Number(qs.get('qty')) > 0) $('#qty').value = qs.get('qty');

// ── 캔버스 ──
Object.assign(fabric.InteractiveFabricObject.ownDefaults, { cornerColor: '#ffffff', cornerStrokeColor: '#8a6a47', borderColor: '#8a6a47', transparentCorners: false, cornerSize: matchMedia('(pointer: coarse)').matches ? 18 : 11, borderScaleFactor: 2, originX: 'left', originY: 'top' });
fabric.FabricObject.ownDefaults.objectCaching = false; // 화면 글자를 또렷하게
const cv = new fabric.Canvas('cv', { selection: false, preserveObjectStacking: true, backgroundColor: 'transparent' });
let fitZoom = 1;
function fit() {
  sharpen(); cv.setDimensions({ width: board.clientWidth, height: board.clientHeight });
  const pad = Math.min(48, board.clientWidth * 0.06);
  fitZoom = Math.min((cv.width - pad * 2) / size.w, (cv.height - pad * 2 - 40) / size.h);
  cv.setViewportTransform([fitZoom, 0, 0, fitZoom, (cv.width - size.w * fitZoom) / 2, (cv.height - 40 - size.h * fitZoom) / 2]);
  cv.requestRenderAll();
}
function zoom(k, pt = new fabric.Point(cv.width / 2, cv.height / 2)) {
  cv.zoomToPoint(pt, Math.min(fitZoom * 20, Math.max(fitZoom * 0.5, cv.getZoom() * k)));
}
const shape = () => (product.id === 'acrylic' ? options.shape : 'rect');
const PLATE = { clear: 'rgba(255,255,255,.35)', frost: '#f1f4f2', white: '#f8f5ef', black: '#24211f', gold: '#d9c39a' };

cv.on('before:render', ({ ctx }) => {
  const z = cv.getZoom();
  ctx.save();
  ctx.transform(...cv.viewportTransform);
  ctx.beginPath(); shapePath(ctx, shape(), size.w, size.h);
  if (bg === 'transparent') {
    const plate = product.id === 'acrylic' ? PLATE[options.color] : null;
    if (plate) { ctx.fillStyle = plate; ctx.fill(); }
    if (!plate || options.color === 'clear') {
      ctx.clip();
      const s = 10 / z, x0 = Math.max(0, -cv.viewportTransform[4] / z), y0 = Math.max(0, -cv.viewportTransform[5] / z);
      if (!plate) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, size.w, size.h); }
      ctx.fillStyle = 'rgba(120,140,132,.25)';
      for (let i = Math.floor(x0 / s); i * s < Math.min(size.w, x0 + cv.width / z); i++)
        for (let j = Math.floor(y0 / s); j * s < Math.min(size.h, y0 + cv.height / z); j++) if ((i + j) % 2) ctx.fillRect(i * s, j * s, s, s);
    }
  } else { ctx.fillStyle = bg; ctx.fill(); }
  ctx.restore();
});
cv.on('after:render', ({ ctx }) => {
  if (ctx !== cv.contextContainer) return;
  const z = cv.getZoom(), px = 1 / z, far = 1e5;
  ctx.save();
  ctx.transform(...cv.viewportTransform);
  // 재단선 밖은 어둡게
  ctx.beginPath(); ctx.rect(-far, -far, far * 2, far * 2); shapePath(ctx, shape(), size.w, size.h);
  ctx.fillStyle = 'rgba(239,232,222,.86)'; ctx.fill('evenodd');
  ctx.beginPath(); shapePath(ctx, shape(), size.w, size.h);
  ctx.lineWidth = 1.5 * px; ctx.strokeStyle = '#8a6a47'; ctx.stroke();
  // 안전선
  const s = product.safe;
  if (size.w > s * 4 && size.h > s * 4) {
    ctx.save(); ctx.translate(s, s); ctx.beginPath(); shapePath(ctx, shape(), size.w - s * 2, size.h - s * 2); ctx.restore();
    ctx.setLineDash([6 * px, 5 * px]); ctx.lineWidth = px; ctx.strokeStyle = '#2f8bd8'; ctx.stroke(); ctx.setLineDash([]);
  }
  // 고리·타공 위치
  const holes = ['eyelet', 'rope', 'hole4', 'standoff'].some(k => Object.values(options).includes(k));
  if (holes) {
    const r = product.id === 'banner' ? 8 : Math.min(5, Math.min(size.w, size.h) * 0.04), m = r * 2.2;
    // 타원은 모서리가 없으므로 대각선 방향 안쪽에 뚫습니다.
    const oval = shape() === 'oval', dx = oval ? size.w / 2 - (size.w / 2 - m) * Math.SQRT1_2 : m, dy = oval ? size.h / 2 - (size.h / 2 - m) * Math.SQRT1_2 : m;
    for (const [x, y] of [[dx, dy], [size.w - dx, dy], [dx, size.h - dy], [size.w - dx, size.h - dy]]) {
      ctx.beginPath(); ctx.arc(x, y, Math.max(r, 3 * px), 0, 7); ctx.fillStyle = '#94795a'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5 * px; ctx.stroke();
    }
  }
  ctx.strokeStyle = '#e0368c'; ctx.lineWidth = px;
  for (const g of guides) { ctx.beginPath(); g === 'x' ? (ctx.moveTo(size.w / 2, 0), ctx.lineTo(size.w / 2, size.h)) : (ctx.moveTo(0, size.h / 2), ctx.lineTo(size.w, size.h / 2)); ctx.stroke(); }
  ctx.restore();
});

// 빈 곳을 끌면 화면 이동, 휠은 확대
let pan = null;
cv.on('mouse:down', e => { if (!e.target) pan = e.viewportPoint; });
cv.on('mouse:move', e => {
  if (!pan) return;
  cv.relativePan(new fabric.Point(e.viewportPoint.x - pan.x, e.viewportPoint.y - pan.y));
  pan = e.viewportPoint;
});
cv.on('mouse:up', () => { pan = null; guides = []; cv.requestRenderAll(); });
cv.on('mouse:wheel', ({ e, viewportPoint }) => { e.preventDefault(); zoom(0.999 ** e.deltaY, viewportPoint); });
cv.on('object:moving', ({ target }) => {
  const c = target.getCenterPoint(), near = 6 / cv.getZoom();
  guides = [];
  if (Math.abs(c.x - size.w / 2) < near) { c.x = size.w / 2; guides.push('x'); }
  if (Math.abs(c.y - size.h / 2) < near) { c.y = size.h / 2; guides.push('y'); }
  if (guides.length) target.setPositionByOrigin(c, 'center', 'center');
});

// ── 저장·되돌리기 ──
const srcPath = s => s.replace(/^.*\/img\/d-/, './img/d-');
const serialize = () => ({
  background: bg,
  objects: cv.toObject().objects.map(o => (o.src ? { ...o, src: srcPath(o.src) } : o)),
});
let history = [], cursor = -1, restoring = false;
function snapshot() {
  if (restoring) return;
  const s = JSON.stringify(serialize());
  if (s === history[cursor]) return;
  history = [...history.slice(Math.max(0, cursor - 48), cursor + 1), s];
  if (cursor >= 0) dirty = true;
  cursor = history.length - 1;
  undoButtons();
}
const undoButtons = () => { $('#undo').disabled = cursor <= 0; $('#redo').disabled = cursor >= history.length - 1; };
async function load(json) {
  restoring = true;
  try {
    const objs = await revive(json);
    cv.discardActiveObject(); cv.remove(...cv.getObjects());
    if (objs.length) cv.add(...objs);
    setBg(json.background, false);
  } finally { restoring = false; }
  cv.requestRenderAll(); showProps();
}
async function step(d) {
  if (restoring || !history[cursor + d]) return;
  cursor += d; dirty = true; undoButtons();
  await load(JSON.parse(history[cursor]));
}
function setBg(c, save = true) {
  bg = c;
  if (c !== 'transparent') $('#bg').value = c;
  $('#bgnone').setAttribute('aria-pressed', c === 'transparent');
  cv.requestRenderAll();
  if (save) snapshot();
}
cv.on('object:modified', () => { snapshot(); showProps(); });
cv.on('text:editing:exited', () => { snapshot(); showProps(); });
cv.on('text:changed', async ({ target }) => {
  const ta = $('#pText'); if (ta && document.activeElement !== ta) ta.value = target.text;
  await loadFont(target.fontFamily, target.fontWeight, target.text);
  target.initDimensions(); target.setCoords(); cv.requestRenderAll();
});
// 글자와 사진은 모서리로만 조절해서 찌그러지지 않게 합니다.
cv.on('object:added', ({ target: o }) => { if (o.type === 'i-text' || o.type === 'image') o.setControlsVisibility({ ml: false, mr: false, mt: false, mb: false }); });
for (const ev of ['selection:created', 'selection:updated', 'selection:cleared']) cv.on(ev, () => showProps());

// ── 요소 추가 ──
function place(o) {
  cv.add(o);
  o.setPositionByOrigin(new fabric.Point(size.w / 2, size.h / 2), 'center', 'center');
  o.setCoords(); cv.setActiveObject(o); cv.requestRenderAll(); snapshot(); showProps();
}
async function addText() {
  const text = '글자를 입력하세요', fontSize = Math.max(3, Math.round(Math.min(size.h * 0.25, (size.w * 0.7) / 8)));
  await loadFont('Gmarket Sans', 700, text);
  place(new fabric.IText(text, { fontFamily: 'Gmarket Sans', fontWeight: 700, fontSize, fill: bg === '#ffffff' || bg === 'transparent' ? '#2b2622' : '#ffffff', lineHeight: 1.15 }));
  const ta = $('#pText'); if (ta && matchMedia('(pointer: fine)').matches) { ta.focus(); ta.select(); }
}
async function addImage(f) {
  if (!f) return;
  legend('사진을 올리는 중입니다.');
  try {
    const { url } = await upload('/images', f, n => legend(`사진을 올리는 중입니다. ${n}%`));
    const img = await fabric.FabricImage.fromURL(url);
    const k = Math.min((size.w * 0.7) / img.width, (size.h * 0.7) / img.height);
    img.set({ scaleX: k, scaleY: k });
    place(img); legend();
  } catch (e) { legend(e.message || '이미지를 열지 못했습니다.', true); }
}
function legend(msg) {
  $('#legend').textContent = msg ?? '갈색 선: 재단선 / 파란 점선: 안전선';
}
const s0 = () => Math.min(size.w, size.h) * 0.35;
const ACT = {
  text: addText,
  rect: () => place(new fabric.Rect({ width: s0() * 1.5, height: s0(), fill: '#cdb798' })),
  ellipse: () => place(new fabric.Ellipse({ rx: s0() / 2, ry: s0() / 2, fill: '#5d604d' })),
  bgnone: () => setBg('transparent'),
  undo: () => step(-1), redo: () => step(1), fit, zoomin: () => zoom(1.25), zoomout: () => zoom(0.8),
  del: () => { cv.remove(...cv.getActiveObjects()); cv.discardActiveObject(); cv.requestRenderAll(); snapshot(); showProps(); },
  dup: async () => {
    const o = cv.getActiveObject(); if (!o || o.type === 'activeselection' || cv.getActiveObjects().length > 1) return;
    const n = await o.clone(), d = Math.min(size.w, size.h) * 0.05;
    n.set({ left: o.left + d, top: o.top + d }); cv.add(n); n.setCoords(); cv.setActiveObject(n); cv.requestRenderAll(); snapshot(); showProps();
  },
  up: () => { cv.bringObjectForward(cv.getActiveObject()); snapshot(); showProps(); },
  down: () => { cv.sendObjectBackwards(cv.getActiveObject()); snapshot(); showProps(); },
  cx: () => align('x'), cy: () => align('y'),
  fill: () => {
    const o = cv.getActiveObject(), b = product.bleed;
    if (o.type !== 'image') return;
    const k = Math.max((size.w + b * 2) / o.width, (size.h + b * 2) / o.height);
    o.set({ angle: 0, scaleX: k, scaleY: k });
    o.setPositionByOrigin(new fabric.Point(size.w / 2, size.h / 2), 'center', 'center');
    o.setCoords(); cv.sendObjectToBack(o); cv.requestRenderAll(); snapshot(); showProps();
  },
};
function align(axis) {
  const o = cv.getActiveObject(), c = o.getCenterPoint();
  c[axis] = (axis === 'x' ? size.w : size.h) / 2;
  o.setPositionByOrigin(c, 'center', 'center'); o.setCoords(); cv.requestRenderAll(); snapshot();
}
document.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) ACT[a]?.(); });
$('#imgInput').onchange = e => { addImage(e.target.files[0]); e.target.value = ''; };
$('#bg').oninput = e => setBg(e.target.value, false);
$('#bg').onchange = () => snapshot();
board.addEventListener('dragover', e => e.preventDefault());
board.addEventListener('drop', e => { e.preventDefault(); addImage(e.dataTransfer.files[0]); });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || mode !== 'draw') return;
  const o = cv.getActiveObject(), mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && k === 'z') { e.preventDefault(); step(e.shiftKey ? 1 : -1); }
  else if (mod && k === 'y') { e.preventDefault(); step(1); }
  else if (o && mod && k === 'd') { e.preventDefault(); ACT.dup(); }
  else if (o && (k === 'delete' || k === 'backspace')) { e.preventDefault(); ACT.del(); }
  else if (o && k.startsWith('arrow')) {
    e.preventDefault();
    const d = (e.shiftKey ? 10 : 1) / Math.min(1, cv.getZoom());
    o.set({ left: o.left + (k === 'arrowright' ? d : k === 'arrowleft' ? -d : 0), top: o.top + (k === 'arrowdown' ? d : k === 'arrowup' ? -d : 0) });
    o.setCoords(); cv.requestRenderAll(); snapshot();
  }
});

// ── 속성 패널 ──
const hex = c => { if (/^#[0-9a-f]{6}$/i.test(c)) return c; return '#' + new fabric.Color(c || '#000').toHex().toLowerCase(); };
const ink = o => (o.stroke && (!o.fill || o.fill === 'transparent') ? 'stroke' : 'fill');
const imgDpi = o => Math.round(25.4 / Math.max(o.getObjectScaling().x, o.getObjectScaling().y));
const nameOf = o => (o.type === 'i-text' ? o.text.replace(/\s+/g, ' ').slice(0, 24) || '빈 글자' : { image: '사진', rect: '사각형', ellipse: '원', triangle: '삼각형', path: '장식' }[o.type] ?? '요소');

function showProps() {
  if (mode !== 'draw') { props.innerHTML = '<h2>파일로 주문할 때</h2><p class="muted">왼쪽에서 상품과 크기를 고르고 파일을 올린 뒤 장바구니에 담아 주세요. 접수되면 담당자가 파일을 확인합니다.</p>'; return; }
  const o = cv.getActiveObject(), many = cv.getActiveObjects().length > 1;
  const objs = cv.getObjects();
  let html = '';
  if (!o) {
    html = `<h2>견본으로 시작하기</h2><div class="tpl">${TEMPLATES.map((t, i) => `<button data-tpl="${i}">${esc(t.name)}</button>`).join('')}</div><h2>배경 그림</h2><div class="pics">${DESIGNS.filter(d => d.img).map(d => `<button data-pic="${d.id}" aria-label="${d.n}"><img src="${d.img}" alt=""></button>`).join('')}</div>`;
  } else {
    html = `<h2>${many ? `${cv.getActiveObjects().length}개 선택` : esc({ 'i-text': '글자', image: '사진' }[o.type] ?? '도형')}</h2>`;
    if (!many && o.type === 'i-text') {
      html += `<label class="f">내용<textarea id="pText" rows="2">${esc(o.text)}</textarea></label>
        <label class="f">글꼴<select id="pFont">${FONTS.map(f => `<option value="${f.id}" ${f.family === o.fontFamily && f.weight === Number(o.fontWeight) ? 'selected' : ''}>${f.label}</option>`).join('')}</select></label>
        <div class="row"><label class="f">글자 크기(mm)<input id="pSize" type="number" min="1" step="any" value="${Math.round(o.fontSize * o.scaleY * 10) / 10}"></label>
        <label class="f">색<input id="pFill" type="color" value="${hex(o.fill)}"></label></div>
        <label class="f">정렬<select id="pAlign">${[['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(([v, l]) => `<option value="${v}" ${o.textAlign === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
    } else if (!many && o.type === 'image') {
      const d = imgDpi(o), low = d < product.minDpi;
      html += `<p class="dpi ${low ? 'low' : ''}">인쇄 해상도 <b>${d}dpi</b><br>${low ? `이 크기로 인쇄하면 흐릿할 수 있습니다. ${product.minDpi}dpi 이상이 되도록 사진을 줄이거나 원본을 넣어 주세요.` : '이 크기로 선명하게 인쇄됩니다.'}</p>
        <div class="btns"><button data-act="fill" style="grid-column:1/-1">배경으로 꽉 채우기</button></div>`;
    } else if (!many) {
      html += `<label class="f">색<input id="pFill" type="color" value="${hex(o[ink(o)])}"></label>`;
    }
    html += `<div class="btns"><button data-act="cx">가로 가운데</button><button data-act="cy">세로 가운데</button>
      ${many ? '' : '<button data-act="up">앞으로</button><button data-act="down">뒤로</button><button data-act="dup">복제</button>'}<button data-act="del">삭제</button></div>`;
  }
  if (objs.length) html += `<h2>요소 목록</h2><div class="layers">${objs.map((x, i) => `<button data-layer="${i}" class="${cv.getActiveObjects().includes(x) ? 'on' : ''}">${esc(nameOf(x))}</button>`).reverse().join('')}</div>`;
  props.innerHTML = html;
}
props.addEventListener('click', async e => {
  const { layer, tpl } = e.target.dataset, pic = e.target.closest('[data-pic]')?.dataset.pic;
  if (pic) {
    // 배경 그림은 늘 맨 뒤에 한 장만 둡니다.
    const d = DESIGNS.find(x => x.id === pic), b = product.bleed, img = await cover(d.img, -b, -b, size.w + b * 2, size.h + b * 2, d.op);
    cv.remove(...cv.getObjects('image').filter(o => /\/img\/d-/.test(o.getSrc())));
    cv.add(img); cv.sendObjectToBack(img); cv.requestRenderAll(); snapshot(); showProps();
  }
  if (layer) { cv.setActiveObject(cv.item(Number(layer))); cv.requestRenderAll(); }
  if (tpl) {
    if (cv.getObjects().length && !await ask('지금 도안을 지우고 견본으로 바꿀까요?')) return;
    const t = await TEMPLATES[tpl].make(size.w, size.h, product.safe);
    cv.remove(...cv.getObjects()); if (t.objects.length) cv.add(...t.objects);
    setBg(t.background, false); cv.requestRenderAll(); snapshot(); showProps();
  }
});
props.addEventListener('input', async e => {
  const o = cv.getActiveObject(); if (!o) return;
  const v = e.target.value, c = o.getCenterPoint();
  switch (e.target.id) {
    case 'pText': o.set('text', v); await loadFont(o.fontFamily, o.fontWeight, v); break;
    case 'pFont': { const f = FONTS.find(x => x.id === v); await loadFont(f.family, f.weight, o.text); o.set({ fontFamily: f.family, fontWeight: f.weight }); break; }
    case 'pSize': if (!(Number(v) > 0)) return; o.set({ fontSize: Number(v), scaleX: o.scaleX / o.scaleY, scaleY: 1 }); break;
    case 'pFill': o.set(ink(o), v); break;
    case 'pAlign': o.set('textAlign', v); break;
    default: return;
  }
  if (o.type === 'i-text') { o.initDimensions(); o.setPositionByOrigin(c, 'center', 'center'); }
  o.setCoords(); cv.requestRenderAll();
});
props.addEventListener('change', () => snapshot());

// ── 규격·옵션·가격 ──
const state = () => ({ ...size, options, qty: (num($('#qty').value) || 0) });
function drawSpec() {
  form.product.innerHTML = live(catalog, product.id).filter(p => !p.goods).map(p => `<option value="${p.id}" ${p === product ? 'selected' : ''}>${esc(p.name)}${p.off ? ' (판매 종료)' : ''}</option>`).join('');
  $('#sizeRow').innerHTML = sizeFields(product, size.w, size.h);
  $('#options').innerHTML = product.options.map(o => `<label class="f">${esc(o.label)}<select data-opt="${o.key}">${live(o.choices, options[o.key]).map(ch => `<option value="${ch.id}" ${options[o.key] === ch.id ? 'selected' : ''}>${esc(ch.label)}${ch.off ? ' (판매 종료)' : ''}</option>`).join('')}</select></label>`).join('');
  $('#hintDpi').textContent = `${product.minDpi}dpi`;
}
let sizeOk = true;
function updatePrice() {
  const box = $('#price').parentElement;
  let msg = null;
  try {
    const now = readSize(form), err = sizeError(product, now.w, now.h);
    if (err) throw new Error(err);
    const r = priceItem(product, state(), shop);
    $('#price').textContent = won(r.total);
    $('#priceNote').textContent = r.rate ? `개당 ${won(r.unit)}, 수량 할인 ${r.rate}% 적용` : '부가세 포함, 배송비 별도';
  } catch (e) { msg = e.message; $('#price').textContent = msg; $('#priceNote').textContent = ''; }
  sizeOk = !msg; if (!msg) showFile();
  box.classList.toggle('bad', !!msg);
  $('#add').disabled = !!msg;
}
form.addEventListener('submit', e => e.preventDefault());
form.addEventListener('input', e => {
  if (e.target.name === 'note') { dirty = true; return; }
  if (e.target.name === 'product') {
    product = catalog.find(p => p.id === e.target.value);
    size = { ...product.size }; options = defaultOptions(product);
    if (!cv.getObjects().length) setBg(product.id === 'acrylic' ? 'transparent' : '#ffffff');
    drawSpec(); fit(); showProps();
  } else if (e.target.dataset.opt) { options[e.target.dataset.opt] = e.target.value; cv.requestRenderAll(); }
  else {
    const n = readSize(form);
    if (!sizeError(product, n.w, n.h)) { size = n; fit(); }
  }
  updatePrice();
});
$('#qty').oninput = updatePrice;

// ── 완성 파일 ──
function setMode(m) {
  mode = m;
  $('#drawPane').hidden = m !== 'draw'; $('#filePane').hidden = m !== 'file';
  $('#tabDraw').setAttribute('aria-selected', m === 'draw'); $('#tabFile').setAttribute('aria-selected', m === 'file');
  showProps(); if (m === 'draw') fit();
}
$('#tabDraw').onclick = () => setMode('draw');
$('#tabFile').onclick = () => setMode('file');
const fileState = t => { $('#fileState').textContent = t; };
let view = null, viewMsg = '', turn = 0;
// 올린 파일을 주문한 크기의 판 위에 올려, 비율과 해상도가 맞는지 함께 보여 줍니다.
function showFile() {
  const box = $('#fileView'); box.hidden = !view && !viewMsg; $('.fstage').hidden = !view; $('#filePane').classList.toggle('has', !box.hidden);
  $('#dropText').textContent = box.hidden ? '완성된 파일을 여기에 놓거나 눌러서 선택하세요' : '다른 파일로 바꾸기';
  if (!view) { $('#fileInfo').innerHTML = `<p class="muted">${esc(viewMsg)}</p>`; return; }
  const r = view.w / view.h, a = size.w / size.h, off = Math.abs(r / a - 1) > .02, dpi = view.px && Math.round(Math.min(view.w / size.w, view.h / size.h) * 25.4), mm = (w, h) => `${nf(w)} × ${nf(h)}mm`;
  const fit = off && [[size.w, Math.round(size.w / r)], [Math.round(size.h * r), size.h]].find(([w, h]) => !sizeError(product, w, h));
  $('#fplate').style.cssText = `aspect-ratio:${size.w}/${size.h};width:min(100cqw, ${(100 * a).toFixed(2)}cqh)`;
  if ($('#fplate').firstChild !== view.canvas) $('#fplate').replaceChildren(view.canvas);
  view.canvas.setAttribute('role', 'img'); view.canvas.setAttribute('aria-label', `${file?.name ?? '올린 파일'} 미리보기`);
  $('#fileInfo').innerHTML = `<p>${mm(size.w, size.h)} 판에 놓은 모습${view.px ? `, 파일 ${nf(view.w)} × ${nf(view.h)}px` : ''}${view.pages > 1 ? `, ${view.pages}쪽 가운데 첫 쪽` : ''}</p>
    ${off ? `<p class="warn">파일과 주문 크기의 비율이 달라 흰 여백이 생깁니다.${fit ? ` <button type="button" class="txt" id="fitSize" data-w="${fit[0]}" data-h="${fit[1]}">크기를 ${mm(...fit)}로 맞추기</button>` : ''}</p>` : ''}
    ${dpi && dpi < product.minDpi ? `<p class="warn">이 크기로 인쇄하면 ${dpi}dpi라 흐릴 수 있습니다. ${product.minDpi}dpi 이상을 권장합니다.</p>` : ''}`;
}
$('#fileInfo').onclick = e => {
  const d = e.target.closest('#fitSize')?.dataset; if (!d) return;
  size = { w: Number(d.w), h: Number(d.h) }; dirty = true; drawSpec(); updatePrice();
};
async function takeFile(f) {
  if (!f) return;
  const me = ++turn; file = null; view = null; viewMsg = '미리보기를 만드는 중입니다.'; showFile();
  const draw = viewFile(f).then(v => [v, ''], e => [null, e.message]).then(([v, m]) => { if (me === turn) { view = v; viewMsg = m; showFile(); } });
  try {
    const up = await upload('/files', f, n => me === turn && fileState(`${f.name} 올리는 중 ${n}%`)); if (me !== turn) return;
    file = up; fileState(`${file.name} 파일을 올렸습니다.`); dirty = true; await draw;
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
$('#fileInput').onchange = e => { takeFile(e.target.files[0]); e.target.value = ''; };
$('#drop').addEventListener('dragover', e => { e.preventDefault(); e.currentTarget.classList.add('over'); });
$('#drop').addEventListener('dragleave', e => e.currentTarget.classList.remove('over'));
$('#drop').addEventListener('drop', e => { e.preventDefault(); e.currentTarget.classList.remove('over'); takeFile(e.dataTransfer.files[0]); });

// ── 담기 ──
$('#add').onclick = async () => {
  const btn = $('#add');
  if (!sizeOk) return;
  if (mode === 'file' && !file) return fileState('먼저 완성 파일을 올려 주세요.');
  if (mode === 'draw') {
    if (!cv.getObjects().length) return legend('아직 빈 도안입니다. 글자나 사진을 넣어 주세요.');
    const low = cv.getObjects().filter(o => o.type === 'image' && imgDpi(o) < product.minDpi).length;
    if (low && !await ask(`해상도가 낮은 사진이 ${low}장 있어 흐릿하게 인쇄될 수 있습니다. 그대로 담을까요?`)) return;
  }
  btn.disabled = true; btn.textContent = '저장하는 중';
  try {
    const body = { productId: product.id, ...size, options, note: form.note.value };
    if (mode === 'file') { body.fileId = file.id; if (view) body.preview = smallView(); }
    else {
      cv.discardActiveObject();
      body.json = serialize();
      const out = await renderDesign({ json: body.json, ...size, scale: 900 / Math.max(size.w, size.h), shape: shape(), plate: matOf(product.id, options).plate });
      body.preview = out.toDataURL('image/png');
    }
    const { id } = await api('/designs', body);
    const items = cart.get(), line = { designId: id, qty: (num($('#qty').value) || 0) };
    const at = items.findIndex(i => i.designId === qs.get('design'));
    at >= 0 ? items.splice(at, 1, line) : items.push(line);
    cart.set(items); dirty = false;
    pv.next = '/cart';
  } catch (e) {
    mode === 'file' ? fileState(e.message) : legend(e.message);
    btn.disabled = false; btn.textContent = '장바구니에 담기';
  }
};


// ── 시작 ──
let saved = null;
if (qs.get('design')) {
  try {
    saved = await api(`/designs/${encodeURIComponent(qs.get('design'))}`);
    product = catalog.find(p => p.id === saved.productId) ?? product;
    size = { w: saved.w, h: saved.h }; options = { ...defaultOptions(product), ...saved.options };
    form.note.value = saved.note;
    const line = cart.get().find(i => i.designId === saved.id); if (line) $('#qty').value = nf(line.qty);
    if (saved.fileId) { file = { id: saved.fileId, name: saved.fileName }; fileState(`${file.name} 파일을 올렸습니다.`); mode = 'file';
      if (saved.hasPreview) { const i = new Image(); i.src = previewUrl(saved.id); await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); view = { canvas: c, w: c.width, h: c.height }; }
    }
  } catch { saved = null; }
}
drawSpec(); legend(); fit(); updatePrice();
if (saved?.json) await load(saved.json);
setMode(mode);
snapshot();
new ResizeObserver(() => board.isConnected && mode === 'draw' && fit()).observe(board);

}
