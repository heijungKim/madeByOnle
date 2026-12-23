import { nav as pv } from './nav.js';
// 직접 만들기: 고르는 대로 실제 도안을 그려 보여 주고 그대로 주문합니다. 메인과 상품 상세가 함께 씁니다.
import { $, api, upload, cart, esc } from './common.js';
import { priceItem, defaultOptions, sizeError, won } from './pricing.js';
import { renderDesign } from './render.js';
import { ITEMS, PLACES } from './items.js';
import { compose, DESIGNS, MAKER_FONTS, INKS } from './compose.js';
import { matOf, matKey, MATS } from './materials.js';
import { openDrawer } from './drawer.js';

const swatch = m => `<span class="msw" aria-hidden="true"><i style="background:${m.bg}"></i><i style="background:${m.tex};background-size:${m.texs}"></i></span>`;
const btn = (attr, v, label, on, more = '') => `<button type="button" class="txt" data-${attr}="${v}" aria-pressed="${on}" ${more}>${label}</button>`;

export function mountMaker(root, { catalog, shop, item, chooser = false, photo = false, heading = 'h3' }) {
  let s, product, showPhoto = photo, turn = 0, busy = false;
  const start = it => {
    product = catalog.find(p => p.id === it.product);
    s = { it, w: it.w, h: it.h, options: { ...defaultOptions(product), ...it.options }, des: it.des, text: it.text, font: it.font, ink: 'auto', qty: 1, photo: s?.photo ?? null, photoW: s?.photoW, qr: s?.qr ?? null, own: false, msg: '' };
  };
  start(item);
  const H = t => `<${heading}>${t}</${heading}>`;
  root.innerHTML = `<div class="make"><div class="sticky"><div class="stage2" id="mkStage"></div><div class="cap"><b id="mkName"></b><span id="mkSpec"></span></div><p class="muted" id="mkNote" role="status"></p></div>
    <form class="pick" id="mk"><div id="mkHead"></div><div id="mkOpts"></div>
      <div>${H('<label for="mkText">들어갈 글자</label>')}<textarea id="mkText" rows="3" maxlength="300"></textarea><div class="line" id="mkFonts"></div><div class="line" id="mkInks"></div></div>
      <div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="수량 줄이기">−</button><input id="mkQty" type="number" inputmode="numeric" min="1" max="1000" value="1" aria-label="수량"><button type="button" data-q="1" aria-label="수량 늘리기">+</button></div>
        <p class="price"><span id="mkPrice"></span><small id="mkPnote"></small></p><button class="btn" id="mkAdd">장바구니에 담기</button><p class="error" id="mkErr" role="alert"></p>
        <p class="more"><button type="button" class="txt" id="mkEdit">편집기에서 더 꾸미기</button><button type="button" class="txt" id="mkFile">완성 파일로 주문하기</button></p></div></form></div>`;
  const q = x => $(x, root), stage = q('#mkStage');

  function options() {
    const key = matKey[product.id], mat = product.options.find(o => o.key === key), rest = product.options.filter(o => o !== mat);
    q('#mkHead').innerHTML = chooser ? `${H('제품')}<div class="line">${ITEMS.map(i => btn('item', i.id, i.short, i === s.it)).join('')}</div>` : '';
    const custom = s.own || !s.it.sizes.some(([a, b]) => a === s.w && b === s.h);
    q('#mkOpts').innerHTML = `<div>${H('디자인')}<div class="sws">${DESIGNS.map(d => `<button type="button" class="sw" data-des="${d.id}" aria-pressed="${d.id === s.des}"><span>${d.img ? `<img src="${d.img}" alt="" loading="lazy">` : d.id === 'line' ? '<i></i>' : '가나'}</span>${d.n}</button>`).join('')}
        <label class="sw up" data-on="${s.des === 'photo'}"><span>${s.photo ? `<img src="${esc(s.photo)}" alt="">` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>'}</span><b>${s.photo ? '사진 바꾸기' : '내 사진 올리기'}</b><input type="file" id="mkPhoto" accept="image/png,image/jpeg,image/webp" aria-label="내 사진 올리기"></label></div>
        ${s.it.kind === 'qr' ? `<p class="qrup"><label class="btn ghost">${s.qr ? 'QR 이미지 바꾸기' : 'QR 이미지 올리기'}<input type="file" id="mkQr" class="sr" accept="image/png,image/jpeg,image/webp"></label><span class="muted">은행이나 결제 앱에서 저장한 QR 이미지를 올려 주세요.</span></p>` : ''}</div>
      ${mat ? `<div>${H('소재')}<div class="mats">${mat.choices.map(c => { const m = MATS[`${product.id}.${c.id}`]; return `<button type="button" class="mt" data-opt="${key}" data-v="${c.id}" aria-pressed="${s.options[key] === c.id}">${swatch(m)}<span><b>${esc(c.label)}</b><small>${m.d}</small></span>${s.it.options[key] === c.id ? '<em>추천</em>' : ''}</button>`; }).join('')}</div></div>` : ''}
      <div>${H('크기와 마감')}<div class="line">${(product.fixedSizes ?? s.it.sizes).map(([a, b]) => btn('size', `${a}x${b}`, `${a.toLocaleString()} × ${b.toLocaleString()}mm`, !custom && a === s.w && b === s.h)).join('')}${product.fixedSizes ? '' : btn('own', 1, '직접 입력', custom)}</div>
        ${custom && !product.fixedSizes ? `<div class="own"><label class="f">가로(mm)<input id="mkW" type="number" inputmode="numeric" value="${s.w}"></label><label class="f">세로(mm)<input id="mkH" type="number" inputmode="numeric" value="${s.h}"></label></div>` : ''}
        ${rest.map(o => `<div class="optrow" role="group" aria-label="${esc(o.label)}"><span class="ol">${esc(o.label)}</span><div class="line">${o.choices.filter(c => c.id !== 'custom').map(c => btn('opt', o.key, `${esc(c.label)}${c.each ? ` <small>+${won(c.each)}</small>` : ''}`, s.options[o.key] === c.id, `data-v="${c.id}"`)).join('')}</div></div>`).join('')}</div>`;
    q('#mkFonts').innerHTML = MAKER_FONTS.map(f => btn('font', f.id, f.n, f.id === s.font, `style="font-family:'${f.family}';${f.id === 'pen' || f.id === 'brush' ? 'font-size:21px' : ''}"`)).join('');
    q('#mkInks').innerHTML = INKS.map(([c, n]) => btn('ink', c, `<i style="background:${c === 'auto' ? 'conic-gradient(#2b2622 0 50%, #fff 0)' : c}"></i>${n}`, c === s.ink)).join('');
  }
  function price() {
    let bad = sizeError(product, s.w, s.h);
    try {
      if (bad) throw new Error(bad);
      const r = priceItem(product, { w: s.w, h: s.h, options: s.options, qty: s.qty }, shop);
      q('#mkPrice').textContent = won(r.total); q('#mkPnote').textContent = r.rate ? `개당 ${won(r.unit)}, 수량 할인 ${r.rate}% 적용` : '부가세 포함, 배송비 별도';
    } catch (e) { bad = e.message; q('#mkPrice').textContent = ''; q('#mkPnote').textContent = bad; }
    q('#mkAdd').disabled = q('#mkEdit').disabled = !!bad;
    return !bad;
  }
  const label = k => product.options.find(o => o.key === k).choices.find(c => c.id === s.options[k]).label;
  const shape = () => (product.id === 'acrylic' && s.options.shape !== 'custom' ? s.options.shape : 'rect');
  const spec = () => [`${s.w.toLocaleString()} × ${s.h.toLocaleString()}mm`, ...product.options.map(o => label(o.key))].join(', ');

  async function preview() {
    if (!price()) return;
    const me = ++turn, r = await compose({ ...s, product, kind: s.it.kind });
    const canvas = await renderDesign({ json: r.json, w: s.w, h: s.h, scale: 1000 / Math.max(s.w, s.h), shape: shape() });
    if (me !== turn || !root.isConnected) return;
    const o = s.options, a = s.w / s.h, m = matOf(product.id, o), stand = ['base', 'wood'].includes(o.hole), up = stand || o.hole === 'easel' || product.id === 'xbanner', wide = a > 2.2;
    const floor = product.id === 'xbanner' && o.stand !== 'none';
    const env = stand || floor || o.hole === 'easel' ? 'desk' : o.hole === 'led' ? 'shop' : s.it.env === 'desk' ? 'wall' : s.it.env;
    const rad = { oval: '50%', arch: '50% 50% 0 0 / 60% 60% 0 0', round: '3%' }[shape()] ?? '1px';
    const pins = o.hole === 'standoff' || o.hole === 'hole4' ? [[4.2, 4.2 * a], [95.8, 4.2 * a], [4.2, 100 - 4.2 * a], [95.8, 100 - 4.2 * a]] : ['eyelet', 'rope'].includes(o.finish) ? [[1.4, 5], [98.6, 5], [1.4, 95], [98.6, 95]] : [];
    const bw = `min(${wide ? 80 : 66}cqw, ${((up ? 68 : 70) * a).toFixed(1)}cqh)`;
    stage.innerHTML = `<img class="bg" src="./img/s-${env}.jpg" alt=""><div class="sb ${up ? 'up' : ''} ${env}">
      <div class="plate ${o.hole === 'led' ? 'led' : ''} ${up ? 'stands' : ''}" role="img" aria-label="${esc(`${s.it.name} 미리보기: ${spec()}. 글자 ${s.text.replace(/\n/g, ', ') || '없음'}`)}" style="width:${bw};aspect-ratio:${s.w}/${s.h};border-radius:${rad};background:${m.bg}">
        ${s.it.kind === 'qr' && !s.qr ? '<span class="qrph">QR 이미지 자리</span>' : ''}<i class="tex" style="border-radius:${rad};background:${m.tex};background-size:${m.texs}"></i>${pins.map(([x, y]) => `<i class="pin" style="left:${x}%;top:${y}%"></i>`).join('')}${['wood', 'hanger'].includes(o.finish) ? `<i class="rod ${o.finish}"></i><i class="rod ${o.finish} b"></i>` : ''}</div>
      ${stand ? `<div class="base ${o.hole}" style="width:calc(${bw} * 1.05)"></div>` : floor ? '<div class="feet"></div>' : ''}</div>${photo ? `<button type="button" class="see" id="mkSee">제품 사진 보기</button>` : ''}`;
    $('.plate', stage).prepend(canvas);
    if (showPhoto) stage.innerHTML = `<img class="bg" style="object-position:50% 50%" src="${s.it.img}" alt="${esc(s.it.name)}"><button type="button" class="see" id="mkSee">내 디자인 미리보기</button>`;
    q('#mkName').textContent = showPhoto ? '제품 사진' : s.it.name;
    q('#mkSpec').textContent = showPhoto ? '이해를 돕기 위한 이미지로 실제 제품과 다를 수 있습니다.' : spec();
    const low = s.des !== 'plain' && s.des !== 'line' && r.dpi < product.minDpi;
    q('#mkNote').textContent = s.msg || (showPhoto ? '' : low ? (s.des === 'photo' ? `올린 사진은 이 크기로 인쇄하면 흐릴 수 있습니다(${r.dpi}dpi, 권장 ${product.minDpi}dpi 이상). 더 큰 원본이나 작은 크기를 골라 주세요.` : `이 배경은 이 크기에서 부드럽게 번져 보일 수 있습니다(${r.dpi}dpi). 또렷한 인쇄가 필요하면 완성 파일로 주문해 주세요.`) : '');
  }
  const soon = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => preview().catch(fail), 60); }; })();
  const fail = e => { console.error(e); q('#mkErr').textContent = e.message || '미리보기를 그리지 못했습니다.'; };
  function all() { options(); q('#mkText').value = s.text; q('#mkQty').value = s.qty; q('#mkErr').textContent = ''; soon(); }

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    const d = b.dataset, key = Object.entries(d).filter(([k]) => k !== 'v').map(([k, v]) => `[data-${k}="${v}"]`).join('') + (d.v ? `[data-v="${d.v}"]` : '');
    if (b.id === 'mkSee') { showPhoto = !showPhoto; return soon(); }
    if (d.q) { s.qty = Math.min(1000, Math.max(1, s.qty + Number(d.q))); q('#mkQty').value = s.qty; return price(); }
    if (d.item) start(ITEMS.find(i => i.id === d.item));
    else if (d.des) s.des = d.des;
    else if (d.opt) s.options[d.opt] = d.v;
    else if (d.size) { [s.w, s.h] = d.size.split('x').map(Number); s.own = false; }
    else if (d.own) s.own = true;
    else if (d.font) s.font = d.font;
    else if (d.ink) s.ink = d.ink;
    else return;
    s.msg = ''; showPhoto = false; all();
    $(key, root)?.focus({ preventScroll: true });
  });
  root.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'mkText') s.text = t.value;
    else if (t.id === 'mkQty') { s.qty = Number(t.value); return price(); }
    else if (t.id === 'mkW') s.w = Number(t.value); else if (t.id === 'mkH') s.h = Number(t.value); else return;
    showPhoto = false; soon();
  });
  root.addEventListener('change', async e => {
    const f = e.target.files?.[0]; if (!f) return;
    const qr = e.target.id === 'mkQr';
    try {
      s.msg = '사진을 올리는 중입니다.'; q('#mkNote').textContent = s.msg;
      const { url } = await upload('/images', f);
      if (qr) s.qr = url; else { s.photo = url; s.des = 'photo'; }
      s.msg = '';
    } catch (x) { s.msg = x.message || '사진을 열지 못했습니다.'; }
    showPhoto = false; all();
  });

  async function saveDesign() {
    if (s.it.kind === 'qr' && !s.qr) throw new Error('QR 이미지를 먼저 올려 주세요.');
    const { json } = await compose({ ...s, product, kind: s.it.kind });
    if (!json.objects.length) throw new Error('글자나 사진을 하나 이상 넣어 주세요.');
    const out = await renderDesign({ json, w: s.w, h: s.h, scale: 900 / Math.max(s.w, s.h), shape: shape(), plate: matOf(product.id, s.options).plate });
    return (await api('/designs', { productId: product.id, w: s.w, h: s.h, options: s.options, note: '', json, preview: out.toDataURL('image/png') })).id;
  }
  async function run(b, fn) {
    if (busy) return; busy = true; b.disabled = true; q('#mkErr').textContent = '';
    try { await fn(); } catch (x) { q('#mkErr').textContent = x.message; }
    busy = false; b.disabled = false;
  }
  q('#mk').onsubmit = e => {
    e.preventDefault();
    run(q('#mkAdd'), async () => { const id = await saveDesign(); cart.set([...cart.get(), { designId: id, qty: s.qty }]); await openDrawer(); });
  };
  q('#mkEdit').onclick = () => run(q('#mkEdit'), async () => { pv.next = `/design?design=${await saveDesign()}&qty=${s.qty}`; });
  q('#mkFile').onclick = () => { pv.next = `/design?${new URLSearchParams({ product: product.id, w: s.w, h: s.h, qty: s.qty, ...s.options, mode: 'file' })}`; };
  all();
  return {
    pick(id, over = {}) { start(ITEMS.find(i => i.id === id)); Object.assign(s.options, over); showPhoto = false; all(); },
    places: PLACES,
  };
}
export { swatch };
