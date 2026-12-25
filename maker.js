import { nav as pv } from './nav.js?v=95161223';
// 직접 만들기: 미리보기 위에서 글자, 사진, QR, 장식을 바로 옮기고 고쳐서 그대로 주문합니다. 만들기 페이지와 상품 상세가 함께 씁니다.
import { $, api, upload, cart, esc, nf, num, fitHeight } from './common.js?v=95161223';
import { priceItem, defaultOptions, sizeError, joined, won, live } from './pricing.js?v=95161223';
import { mountTips } from './tip.js?v=95161223';
import { renderDesign, revive, loadFont, sharpen } from './render.js?v=95161223';
import { ITEMS, TYPES, CATS } from './items.js?v=95161223';
import { compose, DESIGNS, MAKER_FONTS, INKS, text as fitText } from './compose.js?v=95161223';
import { matOf, matKey, MATS } from './materials.js?v=95161223';
import { SHAPES, icon, shapeObject } from './shapes.js?v=95161223';
import { bakePhoto, qrFile } from './photo.js?v=95161223';
import { openDrawer } from './drawer.js?v=95161223';

const swatch = m => `<span class="msw" aria-hidden="true"><i style="background:${m.bg}"></i><i style="background:${m.tex};background-size:${m.texs}"></i></span>`;
const btn = (attr, v, label, on, more = '') => `<button type="button" class="txt" data-${attr}="${v}" aria-pressed="${on}" ${more}>${label}</button>`;
const act = (id, label, more = '') => `<button type="button" class="txt" data-act="${id}" ${more}>${label}</button>`;
const range = (id, label, min, max, step, v, unit = '') => `<label class="rg"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><output>${Math.round(v * 10) / 10}${unit}</output></label>`;
const PHRASES = {
  shop: ['오늘 문을 엽니다', '어서 오세요', '영업합니다', '쉬는 날입니다'], street: ['오늘, 문을 엽니다', '함께해 주셔서 고맙습니다', '이쪽으로 오세요'],
  desk: ['반갑습니다', '주문은 이쪽입니다', '편하게 물어보세요'], wall: ['오늘도, 좋은 하루', '천천히 가도 괜찮아', '행복은 언제나 여기'], gift: ['우리 가족', '사랑해요', '고맙습니다', '생일 축하해'],
};
const BGS = [['#ffffff', '흰색'], ['#f0e8dd', '모래색'], ['#2b2622', '먹색'], ['#5d604d', '올리브'], ['#7a3b30', '벽돌색'], ['#8fa9ad', '물빛']];
const OUT = [['', '없음'], ['#ffffff', '흰색'], ['#2b2622', '먹색']];
const EXTRA = ['role', 'orig', 'cut', 'tone', 'name', 'lock'];
const designs = cat => TYPES.filter(i => i.cat === cat && !i.goods);
const srcPath = s => s.replace(/^.*\/img\/d-/, './img/d-');
const PAD = 26; // 가장자리 손잡이가 보이도록 그림판을 판보다 넓게 둡니다.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mountMaker(root, { catalog, shop, item, chooser = false, photo = false, heading = 'h3' }) {
  let s, product, showPhoto = photo, turn = 0, busy = false, moved = false, dpi = Infinity, ink = '#2b2622', guides = [], tab = '', pane = 'bg', big = false;
  const fresh = it => {
    product = catalog.find(p => p.id === it.product);
    return { it, w: it.w, h: it.h, options: { ...defaultOptions(product), ...it.options }, des: it.des, text: it.text, font: it.font, ink: 'auto', bg: it.bg ?? '', pos: [.5, .5], zoom: 1, qty: s?.qty ?? 1, photo: s?.photo ?? null, qr: s?.qr ?? null, msg: '' };
  };
  s = fresh(item);
  const H = t => `<${heading}>${t}</${heading}>`;
  root.innerHTML = `<div class="make"><div class="sticky"><div class="stage2" id="mkStage"><img class="bg" id="mkBg" alt=""><div class="sb" id="mkSb"><div class="plate" id="mkPlate" role="group" aria-label="디자인 미리보기"><div class="cvb"><canvas id="mkCv"></canvas></div><i class="tex"></i><span id="mkPins"></span></div><span id="mkFoot"></span></div><img class="shot" id="mkShot" alt="" hidden>${photo ? '<button type="button" class="see" id="mkSee"></button>' : ''}</div>
      <div class="tools" role="toolbar" aria-label="꾸미기 도구"><button type="button" data-tab="text">글자</button><button type="button" data-tab="photo">사진</button><button type="button" data-tab="qr">QR</button><button type="button" data-tab="deco">장식</button><i></i><button type="button" id="mkUndo" aria-label="되돌리기" title="되돌리기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/></svg></button><button type="button" id="mkRedo" aria-label="다시 하기" title="다시 하기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 5 5-5 5M20 10H10a5 5 0 0 0 0 10h3"/></svg></button><button type="button" id="mkBig" aria-pressed="false">크게</button></div>
      <div class="cap"><b id="mkName"></b><span id="mkSpec"></span></div><p class="muted" id="mkNote" role="status"></p></div>
    <form class="pick" id="mk"><div id="mkHead"></div><div id="mkOpts"></div>
      <div class="ptab" role="group" aria-label="꾸미기"><button type="button" data-pane="bg">배경 디자인</button><button type="button" data-pane="deco">글자와 꾸미기</button><p class="more"><button type="button" class="txt" id="mkEdit">큰 편집기</button><button type="button" class="txt" id="mkFile">완성 파일로 주문</button></p></div><div class="pane"><div id="mkDes"></div><div id="mkDeco"></div></div>
      <div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="수량 줄이기">−</button><input id="mkQty" type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" data-max="1000" value="1" aria-label="수량"><button type="button" data-q="1" aria-label="수량 늘리기">+</button></div>
        <p class="price"><span id="mkPrice"></span><small id="mkPnote"></small></p><button class="btn" id="mkAdd">장바구니에 담기</button><p class="error" id="mkErr" role="alert"></p></div></form>
      <input type="file" id="mkPhoto" class="sr" tabindex="-1" aria-hidden="true" accept="image/png,image/jpeg,image/webp"><input type="file" id="mkAddPhoto" class="sr" tabindex="-1" aria-hidden="true" accept="image/png,image/jpeg,image/webp"><input type="file" id="mkQr" class="sr" tabindex="-1" aria-hidden="true" accept="image/png,image/jpeg,image/webp"></div>`;
  const q = x => $(x, root), plate = q('#mkPlate');
  fitHeight(root);
  const open = v => { pane = v; q('#mkDes').hidden = v !== 'bg'; q('#mkDeco').hidden = v === 'bg'; q('.pane').scrollTop = 0; for (const b of root.querySelectorAll('[data-pane]')) b.setAttribute('aria-pressed', b.dataset.pane === v); };
  open(pane);
  mountTips(q('#mk'), b => b.dataset.opt && { pid: product.id, key: b.dataset.opt, id: b.dataset.v, label: product.options.find(o => o.key === b.dataset.opt)?.choices.find(c => c.id === b.dataset.v)?.label });

  // ── 그림판 ──
  Object.assign(fabric.InteractiveFabricObject.ownDefaults, { cornerColor: '#ffffff', cornerStrokeColor: '#8a6a47', borderColor: '#8a6a47', transparentCorners: false, cornerStyle: 'circle', cornerSize: 12, touchCornerSize: 30, borderScaleFactor: 1.5, originX: 'left', originY: 'top' });
  const cv = new fabric.Canvas(q('#mkCv'), { selection: matchMedia('(pointer: fine)').matches, preserveObjectStacking: true, allowTouchScrolling: true, controlsAboveOverlay: true, backgroundColor: 'transparent' });
  // 휴대폰: 빈 곳을 밀면 화면이 움직이고, 넣은 것을 잡으면 그것만 움직입니다.
  cv.upperCanvasEl.addEventListener('touchstart', e => { if (cv.getActiveObject() || cv.findTarget(e).target) e.preventDefault(); }, { passive: false, capture: true });
  cv.upperCanvasEl.addEventListener('touchcancel', () => { cv.mainTouchId = undefined; });
  const k = () => cv.getZoom(), objs = r => cv.getObjects().filter(o => (r ? o.role === r : o.role !== 'back'));
  const center = o => o.getCenterPoint(), setCenter = (o, x, y) => { o.setPositionByOrigin(new fabric.Point(x, y), 'center', 'center'); o.setCoords(); };
  function dress(o) {
    o.objectCaching = false;
    if (o.role === 'back') o.set({ selectable: false, evented: false });
    else if (o.type === 'i-text' || o.type === 'image') o.setControlsVisibility({ ml: false, mr: false, mt: false, mb: false });
    return o;
  }
  const shape = () => (product.id === 'acrylic' && s.options.shape !== 'custom' ? s.options.shape : 'rect');
  function clip() {
    const { w, h } = s, base = { left: 0, top: 0, originX: 'left', originY: 'top', strokeWidth: 0, objectCaching: true };
    if (shape() === 'oval') return new fabric.Ellipse({ ...base, rx: w / 2, ry: h / 2 });
    if (shape() === 'arch') { const ry = Math.min(w / 2, h * .6); return new fabric.Path(`M0 ${h}L0 ${ry}A${w / 2} ${ry} 0 0 1 ${w} ${ry}L${w} ${h}z`, base); }
    const r = shape() === 'round' ? Math.min(w, h) * .06 : 0; return new fabric.Rect({ ...base, width: w, height: h, rx: r, ry: r });
  }
  function fit() {
    const pw = plate.clientWidth, ph = plate.clientHeight; if (!pw || !root.isConnected) return;
    sharpen(); cv.setDimensions({ width: pw + PAD * 2, height: ph + PAD * 2 });
    cv.setViewportTransform([pw / s.w, 0, 0, pw / s.w, PAD, PAD]); cv.requestRenderAll();
  }
  const watch = new ResizeObserver(() => { if (!root.isConnected) { watch.disconnect(); return cv.dispose(); } fit(); });
  watch.observe(plate); addEventListener('resize', () => { if (root.isConnected) fit(); });
  cv.on('after:render', ({ ctx }) => {
    if (ctx !== cv.contextContainer || !guides.length) return;
    ctx.save(); ctx.transform(...cv.viewportTransform); ctx.lineWidth = 1 / k(); ctx.strokeStyle = '#c0533a';
    for (const [ax, v] of guides) { ctx.beginPath(); ax === 'x' ? (ctx.moveTo(v, 0), ctx.lineTo(v, s.h)) : (ctx.moveTo(0, v), ctx.lineTo(s.w, v)); ctx.stroke(); }
    const m = product.safe; if (s.w > m * 4 && s.h > m * 4 && shape() === 'rect') { ctx.setLineDash([5 / k(), 4 / k()]); ctx.strokeStyle = 'rgba(138,106,71,.7)'; ctx.strokeRect(m, m, s.w - m * 2, s.h - m * 2); }
    ctx.restore();
  });
  // 판 가운데와 다른 요소의 가운데에 달라붙습니다.
  cv.on('object:moving', ({ target: t }) => {
    const c = center(t), near = 7 / k(), others = objs().filter(o => o !== t && !cv.getActiveObjects().includes(o)).map(center); guides = [];
    for (const [ax, mid] of [['x', s.w / 2], ['y', s.h / 2]]) { const v = [mid, ...others.map(o => o[ax])].find(p => Math.abs(c[ax] - p) < near); if (v !== undefined) { c[ax] = v; guides.push([ax, v]); } }
    if (!guides.length) guides = [['x', -9999]];
    t.setPositionByOrigin(c, 'center', 'center');
  });
  cv.on('mouse:up', () => { if (guides.length) { guides = []; cv.requestRenderAll(); } });
  const touch = o => { for (const x of o.type === 'activeselection' ? o.getObjects() : [o]) if (x.role === 'main') moved = true; };
  cv.on('object:modified', ({ target }) => { touch(target); note(); deco(); commit(); });
  for (const ev of ['selection:created', 'selection:updated', 'selection:cleared']) cv.on(ev, () => { if (!restoring) { if (cv.getActiveObject()) { tab = ''; if (pane !== 'deco') open('deco'); } deco(); } });
  cv.on('text:changed', async ({ target: t }) => {
    const ta = q('#mkText'); if (ta) ta.value = t.text;
    if (t.role === 'main') { moved = true; if (objs('main').length === 1) s.text = t.text; }
    await loadFont(t.fontFamily, t.fontWeight, t.text); t.initDimensions(); t.setCoords(); cv.requestRenderAll();
  });
  cv.on('text:editing:exited', ({ target }) => { if (!target.text.trim()) cv.remove(target); deco(); commit(); });

  // ── 되돌리기: 그림판과 고른 값을 함께 기억합니다. 사진 주소는 길 수 있어 번호로 바꿔 둡니다. ──
  let past = [], at = -1, restoring = false, timer;
  const pool = [], intern = v => { if (typeof v !== 'string' || v.length < 60) return v; let i = pool.indexOf(v); if (i < 0) i = pool.push(v) - 1; return `@${i}`; };
  const extern = v => (typeof v === 'string' && /^@\d+$/.test(v) ? pool[Number(v.slice(1))] : v);
  const list = () => { const a = cv.getObjects(); return cv.toObject(EXTRA).objects.map((o, i) => ({ ...o, role: a[i].role, ...(o.src ? { src: srcPath(o.src) } : {}) })); };
  function save() {
    clearTimeout(timer); timer = 0; if (restoring) return;
    const { it, qty, msg, ...rest } = s;
    const v = JSON.stringify({ s: { ...rest, it: it.id }, moved, ink, dpi: Number.isFinite(dpi) ? dpi : null, bg: cv.backgroundColor, o: list() }, (key, x) => (['src', 'orig', 'photo', 'qr'].includes(key) ? intern(x) : x));
    if (v === past[at]) return;
    past = [...past.slice(Math.max(0, at - 38), at + 1), v]; at = past.length - 1; undo();
  }
  const commit = () => { clearTimeout(timer); timer = setTimeout(() => root.isConnected && save(), 350); };
  const undo = () => { q('#mkUndo').disabled = at <= 0; q('#mkRedo').disabled = at >= past.length - 1; };
  async function step(d) {
    if (timer) save();
    if (restoring || !past[at + d]) return;
    restoring = true; at += d; turn++;
    try {
      const v = JSON.parse(past[at], (key, x) => (['src', 'orig', 'photo', 'qr'].includes(key) ? extern(x) : x));
      s = { ...v.s, it: ITEMS.find(i => i.id === v.s.it), qty: s.qty, msg: '' }; product = catalog.find(p => p.id === s.it.product); moved = v.moved; ink = v.ink; dpi = v.dpi ?? Infinity;
      const next = (await revive({ objects: v.o })).map(dress);
      cv.discardActiveObject(); cv.remove(...cv.getObjects()); cv.backgroundColor = v.bg; if (next.length) cv.add(...next);
      showPhoto = false; panels(); scene();
    } finally { restoring = false; undo(); }
  }

  // ── 고른 값으로 배경과 기본 문구를 다시 짭니다. 손으로 옮긴 것과 직접 넣은 것은 그대로 둡니다. ──
  async function build() {
    scene(); if (!price()) return;
    const me = ++turn, r = await compose({ ...s, product, kind: s.it.kind });
    const keep = moved ? ['back'] : ['back', 'main', 'qr'], next = (await revive({ objects: r.json.objects.filter(o => keep.includes(o.role)) })).map(dress);
    if (me !== turn || !root.isConnected) return;
    const sel = cv.getActiveObject(); if (sel && !cv.contains(sel) || sel?.type === 'activeselection' || keep.includes(sel?.role)) cv.discardActiveObject();
    cv.remove(...cv.getObjects().filter(o => keep.includes(o.role)));
    dpi = r.dpi; ink = r.ink; cv.backgroundColor = r.json.background;
    const back = next.filter(o => o.role === 'back'), rest = next.filter(o => o.role !== 'back');
    if (next.length) cv.insertAt(0, ...back, ...rest);
    if (moved && s.ink === 'auto') for (const o of objs('main')) if (o.type === 'i-text' && !o.lock) o.set('fill', ink);
    const c = q('#mkInk'); if (c && s.ink === 'auto' && !cv.getActiveObject()?.lock && (cv.getActiveObject()?.role ?? 'main') === 'main') c.value = hex(ink);
    cv.requestRenderAll(); note(); names(); commit();
  }
  const fail = e => { console.error(e); q('#mkErr').textContent = e.message || '미리보기를 그리지 못했습니다.'; };
  const soon = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => build().catch(fail), 60); }; })();
  // 크기가 바뀌면 손으로 놓은 것을 같은 자리 비율로 옮깁니다.
  function resize(w, h) {
    const fx = w / s.w, fy = h / s.h, f = Math.min(fx, fy); s.w = w; s.h = h; if (!(f > 0) || (fx === 1 && fy === 1)) return;
    cv.discardActiveObject();
    for (const o of objs()) if (o.role === 'add' || moved) { const c = center(o); o.set({ scaleX: o.scaleX * f, scaleY: o.scaleY * f }); setCenter(o, c.x * fx, c.y * fy); }
  }

  function scene() {
    const o = s.options, a = s.w / s.h, m = matOf(product.id, o), stand = ['base', 'wood'].includes(o.hole), floor = (['xbanner', 'rollup', 'mini', 'wind', 'standee'].includes(product.id) && o.stand !== 'none' || product.id === 'aframe'), up = !big && (stand || o.hole === 'easel' || floor), wide = a > 2.2;
    const env = stand || floor || o.hole === 'easel' ? 'desk' : s.it.env === 'desk' ? 'wall' : s.it.env;
    const rad = { oval: '50%', arch: `50% 50% 0 0 / ${Math.min(50 * a, 60)}% ${Math.min(50 * a, 60)}% 0 0`, round: '3%' }[shape()] ?? '1px';
    const rod = { wood: 'wood', hanger: 'hanger', pole: 'hanger' }[o.finish];
    const pins = o.hole === 'standoff' || o.hole === 'hole4' ? [[4.2, 4.2 * a], [95.8, 4.2 * a], [4.2, 100 - 4.2 * a], [95.8, 100 - 4.2 * a]] : ['eyelet', 'rope'].includes(o.finish) ? [[1.4, 5], [98.6, 5], [1.4, 95], [98.6, 95]] : [];
    const bw = big ? `min(92cqw, ${(90 * a).toFixed(1)}cqh)` : `min(${wide ? 80 : 66}cqw, ${((up ? 68 : 70) * a).toFixed(1)}cqh)`;
    q('#mkBg').src = `./img/s-${env}.jpg`; q('#mkStage').classList.toggle('big', big);
    q('#mkSb').className = `sb ${up ? 'up' : ''} ${big ? '' : env}`;
    plate.className = `plate ${up ? 'stands' : ''}`;
    plate.style.cssText = `width:${bw};aspect-ratio:${s.w}/${s.h};border-radius:${rad};background:${m.bg}`;
    q('.tex').style.cssText = `border-radius:${rad};background:${m.tex};background-size:${m.texs}`;
    q('#mkPins').innerHTML = `${s.it.kind === 'qr' && !s.qr && !objs('add').some(x => x.name === 'QR') ? '<span class="qrph">QR 자리</span>' : ''}${pins.map(([x, y]) => `<i class="pin" style="left:${x}%;top:${y}%"></i>`).join('')}${rod ? `<i class="rod ${rod}"></i><i class="rod ${rod} b"></i>` : ''}`;
    q('#mkFoot').innerHTML = big ? '' : stand ? `<div class="base ${o.hole}" style="width:calc(${bw} * 1.05)"></div>` : floor ? '<div class="feet"></div>' : '';
    q('#mkBig').setAttribute('aria-pressed', big);
    const shot = q('#mkShot'); shot.hidden = !showPhoto; if (showPhoto) { shot.src = s.it.img; shot.alt = s.it.name; }
    if (photo) q('#mkSee').textContent = showPhoto ? '내 디자인 만들기' : '제품 사진 보기';
    q('#mkName').textContent = showPhoto ? '제품 사진' : s.it.name;
    q('#mkSpec').textContent = showPhoto ? '이해를 돕기 위한 이미지로 실제 제품과 다를 수 있습니다.' : spec();
    cv.clipPath = clip(); fit(); note();
  }
  const label = key => product.options.find(o => o.key === key).choices.find(c => c.id === s.options[key]).label;
  const spec = () => [`${s.w.toLocaleString()} × ${s.h.toLocaleString()}mm`, ...product.options.map(o => label(o.key))].join(', ');
  const imgDpi = o => Math.round(25.4 / Math.max(o.getObjectScaling().x, o.getObjectScaling().y));
  function note() {
    let t = s.msg;
    if (!t && !showPhoto) {
      const out = objs().find(o => { const b = o.getBoundingRect(); return b.left < -.5 || b.top < -.5 || b.left + b.width > s.w + .5 || b.top + b.height > s.h + .5; });
      const soft = objs().find(o => o.type === 'image' && o.name !== 'QR' && imgDpi(o) < product.minDpi);
      if (out?.type === 'i-text' || out?.name === 'QR') t = `${out.type === 'i-text' ? '글자' : 'QR'}가 가장자리에서 잘립니다. 안쪽으로 옮겨 주세요.`;
      else if (soft) t = `넣은 사진은 이 크기로 인쇄하면 흐릴 수 있습니다(${imgDpi(soft)}dpi, 권장 ${product.minDpi}dpi 이상). 사진을 줄이거나 더 큰 원본을 넣어 주세요.`;
      else if (!['plain', 'line'].includes(s.des) && dpi < product.minDpi) t = s.des === 'photo' ? `배경 사진은 이 크기로 인쇄하면 흐릴 수 있습니다(${dpi}dpi, 권장 ${product.minDpi}dpi 이상). 더 큰 원본이나 작은 크기를 골라 주세요.` : `이 배경은 이 크기에서 부드럽게 번져 보일 수 있습니다(${dpi}dpi). 또렷한 인쇄가 필요하면 완성 파일로 주문해 주세요.`;
    }
    q('#mkNote').textContent = t;
  }
  function price() {
    let bad = sizeError(product, s.w, s.h);
    try {
      if (bad) throw new Error(bad);
      const r = priceItem(product, { w: s.w, h: s.h, options: s.options, qty: s.qty }, shop);
      q('#mkPrice').textContent = won(r.total); q('#mkPnote').textContent = r.rate ? `개당 ${won(r.unit)}, 수량 할인 ${r.rate}% 적용` : (joined(product, s.w, s.h) ? '이어 붙임 비용과 부가세 포함, 배송비 별도' : '부가세 포함, 배송비 별도');
    } catch (e) { bad = e.message; q('#mkPrice').textContent = ''; q('#mkPnote').textContent = bad; }
    q('#mkAdd').disabled = q('#mkEdit').disabled = !!bad;
    return !bad;
  }

  // ── 오른쪽 고르기 ──
  function panels() {
    const key = matKey[product.id], mat = product.options.find(o => o.key === key), rest = product.options.filter(o => o !== mat);
    q('#mkHead').innerHTML = chooser ? `${H('제품')}<div class="line kinds">${CATS.filter(c => designs(c.id).length).map(c => btn('cat', c.id, c.name, c.id === s.it.cat)).join('')}</div><div class="subs${CATS.find(c => c.id === s.it.cat).groups ? ' grp' : ''}">${(CATS.find(c => c.id === s.it.cat).groups ?? [{}]).map(g => `${g.name ? `<span class="ol">${g.name}</span>` : ''}<div class="line">${designs(s.it.cat).filter(i => !g.ids || g.ids.includes(i.id)).map(i => btn('item', i.id, i.short, i === s.it)).join('')}</div>`).join('')}</div>` : '';
    const plain = ['plain', 'line'].includes(s.des);
    q('#mkDes').innerHTML = `<div class="sws">${DESIGNS.map(d => `<button type="button" class="sw" data-des="${d.id}" aria-pressed="${d.id === s.des}"><span>${d.img ? `<img src="${d.img}" alt="" loading="lazy">` : d.id === 'line' ? '<i></i>' : '가나'}</span>${d.n}</button>`).join('')}
        <button type="button" class="sw up" data-act="${s.photo && s.des !== 'photo' ? 'usephoto' : 'bgphoto'}" aria-pressed="${s.des === 'photo'}"><span>${s.photo ? `<img src="${esc(s.photo)}" alt="">` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>'}</span><b>${s.photo ? (s.des === 'photo' ? '사진 바꾸기' : '내 사진') : '내 사진 깔기'}</b></button></div>
      ${plain ? `<div class="optrow"><span class="ol">바탕색</span><div class="line inks">${btn('bg', '', '소재 그대로', !s.bg)}${BGS.map(([c, n]) => btn('bg', c, `<i style="background:${c}"></i><span>${n}</span>`, s.bg === c, `title="${n}"`)).join('')}<label class="txt cc">직접<input type="color" id="mkBgc" value="${s.bg || '#ffffff'}" aria-label="바탕색 직접 고르기"></label></div></div>` : ''}
      ${s.des === 'photo' ? `<div class="rgs">${range('mkZoom', '확대', 1, 3, .05, s.zoom, '배')}${range('mkPx', '좌우 위치', 0, 100, 1, s.pos[0] * 100, '%')}${range('mkPy', '위아래 위치', 0, 100, 1, s.pos[1] * 100, '%')}</div>` : ''}`;
    const row = (label, body) => `<div class="optrow" role="group" aria-label="${esc(label)}"><span class="ol">${esc(label)}</span><div class="line chips">${body}</div></div>`;
    q('#mkOpts').innerHTML = row('크기', `${(product.fixedSizes ?? s.it.sizes).map(([a, b]) => btn('size', `${a}x${b}`, `${a.toLocaleString()} × ${b.toLocaleString()}`, a === s.w && b === s.h)).join('')}${product.fixedSizes ? '<span class="unit">mm</span>' : `<span class="wh"><input id="mkW" type="text" inputmode="numeric" autocomplete="off" data-num value="${nf(s.w)}" aria-label="가로(mm)" title="가로(mm)"><i>×</i><input id="mkH" type="text" inputmode="numeric" autocomplete="off" data-num value="${nf(s.h)}" aria-label="세로(mm)" title="세로(mm)"><i>mm</i></span>`}${product.join ? `<span class="hint">높이 ${product.join.over.toLocaleString()}mm 초과는 천을 이어 붙입니다</span>` : ''}`)
      + (mat ? row('소재', live(mat.choices).map(c => btn('opt', key, `${swatch(MATS[`${product.id}.${c.id}`])}${esc(c.label)}${s.it.options[key] === c.id ? ' <em>추천</em>' : ''}`, s.options[key] === c.id, `data-v="${c.id}"`)).join('') + `<span class="hint">${MATS[`${product.id}.${s.options[key]}`].d}</span>`) : '')
      + rest.map(o => row(o.label, live(o.choices).filter(c => c.id !== 'custom').map(c => btn('opt', o.key, `${esc(c.label)}${c.each ? ` <small>+${won(c.each)}</small>` : ''}`, s.options[o.key] === c.id, `data-v="${c.id}"`)).join(''))).join('');
    q('#mkQty').value = nf(s.qty); deco();
  }
  const isText = o => o?.type === 'i-text', fontOf = o => MAKER_FONTS.find(f => f.family === o.fontFamily) ?? MAKER_FONTS[0];
  const paint = o => (o.type === 'path' && o.stroke && (!o.fill || o.fill === 'transparent') ? 'stroke' : 'fill');
  const nameOf = o => (isText(o) ? o.text.replace(/\s+/g, ' ').slice(0, 12) || '빈 글자' : o.name || (o.role === 'qr' ? 'QR' : o.type === 'image' ? '사진' : '장식'));
  const hex = c => `#${new fabric.Color(c || '#000').toHex().toLowerCase()}`;
  const colors = (now, auto) => `<div class="optrow"><span class="ol">색</span><div class="line inks">${INKS.filter(([c]) => auto || c !== 'auto').map(([c, n]) => btn('ink', c, `<i style="background:${c === 'auto' ? 'conic-gradient(#2b2622 0 50%, #fff 0)' : c}"></i><span>${n}</span>`, c === now, `title="${n}"`)).join('')}<label class="txt cc">직접<input type="color" id="mkInk" value="${now === 'auto' ? hex(ink) : hex(now)}" aria-label="색 직접 고르기"></label></div></div>`;
  function names() {
    const el = q('#mkLayers'); if (!el) return; const on = cv.getActiveObjects(), all = cv.getObjects();
    el.innerHTML = objs().map(o => `<button type="button" data-layer="${all.indexOf(o)}" aria-pressed="${on.includes(o)}">${esc(nameOf(o))}</button>`).reverse().join('');
    el.parentNode.hidden = !el.innerHTML;
  }
  // 고른 요소에 맞는 조절판
  function deco() {
    const o = cv.getActiveObject(), many = o?.type === 'activeselection', mine = o && !many, main = objs('main').filter(isText), menu = s.it.kind === 'menu' || main.length > 1;
    let title = '글자', html = '';
    const order = mine ? `<div class="optrow"><span class="ol">정리</span><div class="line">${act('cx', '가로 가운데')}${act('cy', '세로 가운데')}${act('up', '앞으로')}${act('down', '뒤로')}${act('dup', '복제')}${act('del', '지우기')}</div></div>` : '';
    if (many) { title = `${o.size()}개 선택`; html = `<div class="line">${act('cx', '함께 가로 가운데')}${act('cy', '함께 세로 가운데')}${act('del', '지우기')}</div>`; }
    else if (tab === 'qr') { title = 'QR 넣기'; html = `<label class="f">연결할 주소나 글<input id="mkUrl" type="text" maxlength="300" placeholder="예: https://instagram.com/내가게" autocomplete="off"></label><div class="line"><button type="button" class="btn small" data-act="mkqr">QR 만들기</button>${act('upqr', '가진 QR 이미지 올리기')}</div><p class="muted">결제용 QR은 은행이나 결제 앱에서 받은 이미지를 올려 주세요. 인쇄 전에 휴대폰으로 한 번 찍어 확인해 주세요.</p>`; }
    else if (tab === 'deco') { title = '장식 넣기'; html = `<div class="icons">${SHAPES.map(x => `<button type="button" data-shape="${x.id}" aria-label="${x.n}" title="${x.n}">${icon(x)}</button>`).join('')}</div>`; }
    else if (mine && o.type === 'image') {
      title = o.name === 'QR' || o.role === 'qr' ? 'QR' : '사진';
      html = title === 'QR' ? `<div class="line">${act('newqr', 'QR 바꾸기')}</div>${order}` : `<div class="optrow"><span class="ol">모양</span><div class="line">${[['', '원본'], ['square', '정사각'], ['circle', '원'], ['round', '둥근 모서리'], ['arch', '아치']].map(([v, n]) => btn('cut', v, n, (o.cut ?? '') === v)).join('')}</div></div>
        <div class="optrow"><span class="ol">색감</span><div class="line">${[['', '원본'], ['mono', '흑백'], ['warm', '따뜻하게'], ['soft', '연하게']].map(([v, n]) => btn('tone', v, n, (o.tone ?? '') === v)).join('')}</div></div>
        <div class="rgs">${range('mkOp', '진하기', 10, 100, 1, o.opacity * 100, '%')}</div>${order}`;
    } else if (mine && !isText(o)) {
      title = o.name || '장식'; html = `${colors(o[paint(o)])}<div class="rgs">${paint(o) === 'stroke' ? range('mkLine', '선 굵기', .3, 4, .1, o.strokeWidth) : ''}${range('mkOp', '진하기', 10, 100, 1, o.opacity * 100, '%')}</div>${order}`;
    } else {
      const f = mine ? fontOf(o) : MAKER_FONTS.find(x => x.id === s.font), mm = mine && o.fontSize * o.scaleY;
      html = `<div class="txrow"><textarea id="mkText" rows="${menu && !mine ? 5 : mine ? Math.min(3, o.text.split('\n').length) : 2}" maxlength="300" aria-label="${mine ? '고른 글자' : '기본 문구'}">${esc(mine ? o.text : s.text)}</textarea>
        ${menu && !mine ? '<p class="muted">한 줄에 메뉴와 가격을 띄어 쓰면 줄을 맞춰 배치합니다. 예: 아메리카노 4,500</p>' : ''}
        ${!mine && !menu ? `<div class="line phr">${PHRASES[s.it.place].map(p => `<button type="button" class="txt" data-phr="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}</div>
        <div class="line fonts">${MAKER_FONTS.map(x => btn('font', x.id, x.n, x === f, `style="font-family:'${x.family}';${x.id === 'pen' || x.id === 'brush' ? 'font-size:21px' : ''}"`)).join('')}</div>
        ${colors(mine ? (o.role === 'main' && s.ink === 'auto' && !o.lock ? 'auto' : o.fill) : s.ink, !mine || o.role === 'main')}
        ${mine ? `<div class="rgs">${range('mkSize', '크기', Math.max(1, s.h * .015).toFixed(1), Math.max(s.h * .9, mm).toFixed(1), .1, mm, 'mm')}${range('mkSp', '글자 간격', -100, 600, 10, o.charSpacing)}${/\n/.test(o.text) ? range('mkLh', '줄 간격', .8, 2.4, .05, o.lineHeight, '배') : ''}</div>
          <div class="optrow"><span class="ol">정렬</span><div class="line">${[['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']].map(([v, n]) => btn('al', v, n, o.textAlign === v)).join('')}${['gm', 'sans'].includes(f.id) ? btn('bold', 1, '굵게', Number(o.fontWeight) >= 700) : ''}</div></div>
          <div class="optrow"><span class="ol">테두리</span><div class="line">${OUT.map(([v, n]) => btn('out', v, n, (o.strokeWidth ? o.stroke : '') === v)).join('')}</div></div>${order}` : `<p class="muted">미리보기에서 글자를 누르면 끌어서 옮기고 크기, 간격, 테두리를 바꿀 수 있습니다.</p>`}`;
    }
    q('#mkDeco').innerHTML = `${title === '글자' ? '' : H(title)}${html}<div class="layers2"><span class="ol">넣은 것</span><div id="mkLayers"></div></div>`;
    for (const b of root.querySelectorAll('.tools [data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === (tab || (mine ? (isText(o) ? 'text' : o.type === 'image' ? (title === 'QR' ? 'qr' : 'photo') : 'deco') : '')));
    names();
  }

  // ── 넣기와 고치기 ──
  const seeDeco = () => { open('deco'); const r = q('#mkDeco').getBoundingClientRect(); if (r.top > innerHeight - 160 || r.bottom < 380 || (innerWidth <= 860 && r.top > innerHeight - 220)) q('#mkDeco').scrollIntoView({ behavior: 'smooth' }); };
  function add(o) {
    dress(Object.assign(o, { role: 'add' })); cv.add(o);
    const n = objs('add').length - 1, d = Math.min(s.w, s.h) * .05 * (n % 5); setCenter(o, s.w / 2 + d, s.h * .6 + d);
    showPhoto = false; tab = ''; cv.setActiveObject(o); scene(); deco(); commit(); return o;
  }
  async function addText() {
    const f = MAKER_FONTS.find(x => x.id === s.font); s.msg = '';
    add(await fitText('새 글자', f.family, f.w ?? 400, s.w / 2, s.h / 2, s.w * .4, s.h * .14, ink, { charSpacing: f.spacing }));
    q('#mkText').focus({ preventScroll: true }); q('#mkText').select();
  }
  async function addImage(url, name, part) {
    const img = await fabric.FabricImage.fromURL(url), z = Math.min(s.w * part / img.width, s.h * part / img.height);
    img.set({ scaleX: z, scaleY: z, name, orig: srcPath(url) }); return add(img);
  }
  async function useQr(file) {
    const { url } = await upload('/images', file), old = cv.getActiveObject()?.name === 'QR' && cv.getActiveObject();
    if (s.it.kind === 'qr' && !old && !objs('add').some(o => o.name === 'QR')) {
      s.qr = url; tab = ''; showPhoto = false;
      if (moved) { cv.remove(...objs('qr')); await addImage(url, 'QR', .5); } else { deco(); await build(); }
    } else { const c = old && center(old), w = old && old.getScaledWidth(); if (old) cv.remove(old); const n = await addImage(url, 'QR', .5); if (old) { n.scale(w / n.width); setCenter(n, c.x, c.y); } }
  }
  async function rebake(o, more) {
    Object.assign(o, more); const w = o.getScaledWidth(), h = o.getScaledHeight(), c = center(o);
    const url = o.cut || o.tone ? (await upload('/images', await bakePhoto(o.orig, o))).url : o.orig;
    const n = await fabric.FabricImage.fromURL(url), z = Math.sqrt((w * h) / (n.width * n.height));
    n.set({ scaleX: z, scaleY: z, angle: o.angle, opacity: o.opacity }); Object.assign(n, { role: 'add', name: o.name, orig: o.orig, cut: o.cut, tone: o.tone }); dress(n);
    const i = cv.getObjects().indexOf(o); if (i < 0) return; cv.remove(o); cv.insertAt(i, n); setCenter(n, c.x, c.y); cv.setActiveObject(n);
  }
  async function style(o, fn) { const c = center(o); await fn(o); if (isText(o)) { await loadFont(o.fontFamily, o.fontWeight, o.text); o.initDimensions(); } setCenter(o, c.x, c.y); cv.requestRenderAll(); }
  const ACT = {
    cx: o => { const c = center(o); setCenter(o, s.w / 2, c.y); touch(o); }, cy: o => { const c = center(o); setCenter(o, c.x, s.h / 2); touch(o); },
    up: o => cv.bringObjectForward(o), down: o => { if (cv.getObjects().indexOf(o) > objs('back').length) cv.sendObjectBackwards(o); },
    del: () => { const a = cv.getActiveObjects(); a.forEach(x => { if (x.role === 'main') moved = true; if (x.role === 'qr') { moved = true; s.qr = null; } }); cv.discardActiveObject(); cv.remove(...a); scene(); },
    dup: async o => { const n = await o.clone(EXTRA), c = center(o), d = Math.min(s.w, s.h) * .06; dress(Object.assign(n, { role: 'add', name: o.role === 'qr' ? 'QR' : o.name })); if (isText(n)) n.lock = true; cv.add(n); setCenter(n, c.x + d, c.y + d); cv.setActiveObject(n); },
  };
  async function guard(fn) { try { await fn(); } catch (x) { console.error(x); s.msg = x.message || '처리하지 못했습니다.'; note(); s.msg = ''; } }
  const pickFile = id => { const i = q(id); i.value = ''; i.click(); };

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const d = b.dataset, o = cv.getActiveObject(), one = o && o.type !== 'activeselection' ? o : null;
    const back = () => { const [n, v] = Object.entries(d).find(([x]) => x !== 'v'); $(`[data-${n}="${CSS.escape(v)}"]${d.v ? `[data-v="${d.v}"]` : ''}`, root)?.focus({ preventScroll: true }); };
    if (b.id === 'mkSee') { showPhoto = !showPhoto; return scene(); }
    if (b.id === 'mkUndo' || b.id === 'mkRedo') return step(b.id === 'mkUndo' ? -1 : 1);
    if (b.id === 'mkBig') { big = !big; showPhoto = false; return scene(); }
    if (d.pane) return open(d.pane);
    if (d.q) { s.qty = clamp(s.qty + Number(d.q), 1, 1000); q('#mkQty').value = nf(s.qty); return price(); }
    if (d.tab) { if (d.tab === 'text') return guard(addText).then(seeDeco); if (d.tab === 'photo') return pickFile('#mkAddPhoto'); cv.discardActiveObject(); cv.requestRenderAll(); tab = d.tab; deco(); return seeDeco(); }
    if (d.layer) { showPhoto = false; scene(); cv.setActiveObject(cv.item(Number(d.layer))); cv.requestRenderAll(); return; }
    if (d.shape) return void add(shapeObject(d.shape, Math.min(s.w, s.h) * .28, ink));
    if (d.act === 'bgphoto') return pickFile('#mkPhoto');
    if (d.act === 'upqr') return pickFile('#mkQr');
    if (d.act === 'newqr') { tab = 'qr'; return deco(); }
    if (d.act === 'mkqr') { const v = q('#mkUrl').value.trim(); return guard(async () => { if (!v) throw new Error('연결할 주소나 글을 적어 주세요.'); await useQr(await qrFile(v)); }); }
    if (d.act && ACT[d.act]) { if (o) guard(async () => { await ACT[d.act](o); cv.requestRenderAll(); note(); deco(); commit(); back(); }); return; }
    if (one && (d.cut !== undefined || d.tone !== undefined)) { s.msg = '사진을 바꾸는 중입니다.'; note(); s.msg = ''; return void guard(async () => { await rebake(one, d.cut !== undefined ? { cut: d.cut } : { tone: d.tone }); cv.requestRenderAll(); note(); deco(); commit(); back(); }); }
    if (one && (d.font || d.ink || d.al || d.bold || d.out !== undefined)) {
      return void guard(async () => {
        await style(one, x => {
          if (d.font) { const f = MAKER_FONTS.find(v => v.id === d.font); x.set({ fontFamily: f.family, fontWeight: f.w ?? 400, charSpacing: f.spacing }); }
          else if (d.ink) { x.lock = d.ink !== 'auto'; x.set(paint(x), d.ink === 'auto' ? ink : d.ink); if (d.ink === 'auto') s.ink = 'auto'; }
          else if (d.al) x.set('textAlign', d.al);
          else if (d.bold) x.set('fontWeight', Number(x.fontWeight) >= 700 ? fontOf(x).w ?? 400 : 700);
          else x.set({ stroke: d.out || null, strokeWidth: d.out ? x.fontSize * .06 : 0, paintFirst: 'stroke', strokeLineJoin: 'round' });
        });
        touch(one); deco(); commit(); back();
      });
    }
    if (d.cat) return move(designs(d.cat)[0], {}, back);
    if (d.item) return move(ITEMS.find(i => i.id === d.item), {}, back);
    if (d.act === 'usephoto') s.des = 'photo';
    else if (d.des) s.des = d.des;
    else if (d.bg !== undefined) s.bg = d.bg;
    else if (d.opt) s.options[d.opt] = d.v;
    else if (d.size) { resize(...d.size.split('x').map(Number)); }
    else if (d.phr) return setMain(d.phr, true);
    else if (d.font) { s.font = d.font; if (moved) restyle(); }
    else if (d.ink) { s.ink = d.ink; if (moved) restyle(); }
    else return;
    s.msg = ''; showPhoto = false; q('#mkErr').textContent = ''; panels(); soon(); back();
  });
  // 손으로 옮긴 뒤에는 자리를 지키면서 글꼴과 색만 바꿉니다.
  function restyle() {
    const f = MAKER_FONTS.find(x => x.id === s.font);
    for (const o of objs('main').filter(isText)) guard(() => style(o, x => { x.set({ fontFamily: f.family, fontWeight: f.w ?? 400, charSpacing: f.spacing, fill: s.ink === 'auto' ? ink : s.ink }); x.lock = false; }));
  }
  function setMain(v, redraw) {
    s.text = v; showPhoto = false; const m = objs('main').filter(isText);
    if (moved && m.length === 1) guard(() => style(m[0], x => { x.set('text', v); }).then(() => { names(); note(); commit(); }));
    else { if (moved) { cv.remove(...m); moved = false; } soon(); }
    if (redraw) deco();
  }
  /** 다른 제품으로 옮깁니다. 이미 꾸민 것이 있으면 비율에 맞춰 가져갑니다. */
  function move(it, over = {}, done) {
    const kept = moved || objs('add').length, typed = s.text !== s.it.text, old = s; showPhoto = false; s.msg = '';
    const next = fresh(it); Object.assign(next.options, over);
    if (kept || typed) Object.assign(next, { text: old.text, des: old.des, font: old.font, ink: old.ink, bg: old.bg, pos: old.pos, zoom: old.zoom });
    if (kept) { s = { ...next, w: old.w, h: old.h }; resize(next.w, next.h); } else { cv.discardActiveObject(); s = next; }
    tab = ''; q('#mkErr').textContent = ''; panels(); soon(); done?.();
  }
  root.addEventListener('input', e => {
    const t = e.target, v = t.value, o = cv.getActiveObject(), out = t.parentNode.querySelector?.('output');
    if (out && t.type === 'range') out.textContent = `${Math.round(v * 10) / 10}${/[^\d.-]*$/.exec(out.textContent)[0]}`;
    const on = (fn, after) => guard(async () => { await style(o, fn); after?.(); touch(o); note(); commit(); });
    if (t.id === 'mkText') { if (isText(o)) on(x => x.set('text', v), () => { if (o.role === 'main' && objs('main').filter(isText).length === 1) s.text = v; names(); }); else setMain(v); return; }
    if (t.id === 'mkQty') { s.qty = num(v) || 0; return price(); }
    if (t.id === 'mkSize') return void on(x => x.set({ fontSize: Number(v), scaleX: x.scaleX / x.scaleY, scaleY: 1, strokeWidth: x.strokeWidth ? v * .06 : 0 }));
    if (t.id === 'mkSp') return void on(x => x.set('charSpacing', Number(v)));
    if (t.id === 'mkLh') return void on(x => x.set('lineHeight', Number(v)));
    if (t.id === 'mkOp') return void on(x => x.set('opacity', v / 100));
    if (t.id === 'mkLine') return void on(x => x.set('strokeWidth', Number(v)));
    if (t.id === 'mkInk') { if (o) return void on(x => { x.lock = true; x.set(paint(x), v); }); s.ink = v; if (moved) return restyle(); }
    else if (t.id === 'mkBgc') s.bg = v;
    else if (t.id === 'mkZoom') s.zoom = Number(v); else if (t.id === 'mkPx') s.pos = [v / 100, s.pos[1]]; else if (t.id === 'mkPy') s.pos = [s.pos[0], v / 100];
    else if (t.id === 'mkW' || t.id === 'mkH') { const n = num(v) || 0, w = t.id === 'mkW' ? n : s.w, h = t.id === 'mkH' ? n : s.h; if (sizeError(product, w, h)) { q('#mkPrice').textContent = ''; q('#mkPnote').textContent = sizeError(product, w, h); q('#mkAdd').disabled = q('#mkEdit').disabled = true; return; } resize(w, h); for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', b.dataset.size === `${w}x${h}`); }
    else return;
    showPhoto = false; soon();
  });
  root.addEventListener('change', async e => {
    const f = e.target.files?.[0], id = e.target.id; if (!f) { if (['mkInk', 'mkBgc'].includes(id)) { panels(); } return; }
    s.msg = '사진을 올리는 중입니다.'; note(); s.msg = '';
    await guard(async () => {
      if (id === 'mkQr') return useQr(f);
      const { url } = await upload('/images', f);
      if (id === 'mkAddPhoto') { await addImage(url, '사진', .5); return seeDeco(); }
      Object.assign(s, { photo: url, des: 'photo', pos: [.5, .5], zoom: 1 }); showPhoto = false; panels(); await build();
    });
  });
  const drop = q('#mkStage');
  drop.addEventListener('dragover', e => e.preventDefault());
  drop.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) guard(async () => addImage((await upload('/images', f)).url, '사진', .5)); });
  document.addEventListener('keydown', e => {
    if (!root.isConnected || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
    const o = cv.getActiveObject(), key = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && (key === 'z' || key === 'y')) { e.preventDefault(); return step(key === 'y' || e.shiftKey ? 1 : -1); }
    if (!o || o.isEditing) return;
    if (key === 'escape') { cv.discardActiveObject(); cv.requestRenderAll(); }
    else if (key === 'delete' || key === 'backspace') { e.preventDefault(); ACT.del(); deco(); commit(); }
    else if (key.startsWith('arrow')) {
      e.preventDefault(); const c = center(o), d = (e.shiftKey ? 10 : 1) / k();
      setCenter(o, c.x + (key === 'arrowright' ? d : key === 'arrowleft' ? -d : 0), c.y + (key === 'arrowdown' ? d : key === 'arrowup' ? -d : 0)); touch(o); cv.requestRenderAll(); note(); commit();
    }
  });

  // ── 저장 ──
  async function saveDesign() {
    if (s.it.kind === 'qr' && !cv.getObjects().some(o => o.role === 'qr' || o.name === 'QR')) throw new Error('QR을 먼저 넣어 주세요. 주소로 만들거나 이미지를 올릴 수 있습니다.');
    cv.discardActiveObject(); cv.requestRenderAll();
    const json = { background: cv.backgroundColor || 'transparent', objects: list().map(({ orig, cut, tone, lock, selectable, evented, ...o }) => o) };
    if (!json.objects.length && json.background === 'transparent') throw new Error('글자나 사진을 하나 이상 넣어 주세요.');
    const out = await renderDesign({ json, w: s.w, h: s.h, scale: 900 / Math.max(s.w, s.h), shape: shape(), plate: matOf(product.id, s.options).plate });
    return (await api('/designs', { productId: product.id, w: s.w, h: s.h, options: s.options, note: '', json, preview: out.toDataURL('image/png') })).id;
  }
  async function run(b, fn) {
    if (busy) return; busy = true; b.disabled = true; q('#mkErr').textContent = '';
    try { await fn(); } catch (x) { q('#mkErr').textContent = x.message; }
    busy = false; b.disabled = false;
  }
  q('#mk').onsubmit = e => {
    e.preventDefault(); if (e.submitter && e.submitter.id !== 'mkAdd' || document.activeElement?.id === 'mkUrl') return;
    run(q('#mkAdd'), async () => { const id = await saveDesign(); cart.set([...cart.get(), { designId: id, qty: s.qty }]); await openDrawer(); });
  };
  q('#mkEdit').onclick = () => run(q('#mkEdit'), async () => { pv.next = `/design?design=${await saveDesign()}&qty=${s.qty}`; });
  q('#mkFile').onclick = () => { pv.next = `/design?${new URLSearchParams({ product: product.id, w: s.w, h: s.h, qty: s.qty, ...s.options, mode: 'file' })}`; };
  undo(); panels(); build().catch(fail);
  return { pick: (id, over = {}) => move(ITEMS.find(i => i.id === id), over) };
}
export { swatch };
