// 상품 상세의 구매 칸: 크기, 소재, 옵션, 수량을 고르고 담습니다. 인쇄 상품의 디자인은 결제한 뒤에 합니다(/design).
import { $, api, cart, esc, nf, num, fitHeight } from './common.js?v=99ecb492';
import { priceItem, defaultOptions, sizeError, joined, won, live } from './pricing.js?v=99ecb492';
import { mountTips } from './tip.js?v=99ecb492';
import { openDrawer } from './drawer.js?v=99ecb492';
import { MATS, matKey } from './materials.js?v=99ecb492';
import { quotaOf } from './ai.js?v=99ecb492';

const swatch = m => `<span class="msw" aria-hidden="true"><i style="background:${m.bg}"></i><i style="background:${m.tex};background-size:${m.texs}"></i></span>`;
/** 기성품은 인쇄가 없으므로, 주문 흐름을 그대로 쓰려고 빈 도안에 제품 사진을 붙여 담습니다. */
async function photoOf(i) {
  await i.decode();
  const c = document.createElement('canvas'), z = 400 / Math.max(i.naturalWidth, i.naturalHeight); c.width = i.naturalWidth * z; c.height = i.naturalHeight * z; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

export function mountGoods(root, { catalog, shop, item, ai = {} }) {
  const p = catalog.find(x => x.id === item.product), s = { ...defaultOptions(p), ...item.options }, key = matKey[p.id];
  let qty = 1, w = p.goods ? 1 : item.w, h = p.goods ? 1 : item.h;
  const opts = [...p.options].sort((a, b) => (b.key === key) - (a.key === key)), row = (label, body) => `<div class="optrow" role="group" aria-label="${esc(label)}"><span class="ol">${esc(label)}</span><div class="line chips">${body}</div></div>`;
  const sizes = p.goods ? '' : row('크기', `${(p.fixedSizes ?? item.sizes).map(([a, b]) => `<button type="button" class="txt" data-size="${a}x${b}">${nf(a)} × ${nf(b)}</button>`).join('')}${p.fixedSizes ? '<span class="unit">mm</span>' : `<span class="wh"><input id="gW" type="text" inputmode="numeric" autocomplete="off" data-num value="${nf(w)}" aria-label="가로(mm)" title="가로(mm)"><i>×</i><input id="gH" type="text" inputmode="numeric" autocomplete="off" data-num value="${nf(h)}" aria-label="세로(mm)" title="세로(mm)"><i>mm</i></span>`}${p.join ? `<span class="hint">높이 ${nf(p.join.over)}mm 초과는 천을 이어 붙입니다</span>` : ''}`);
  root.innerHTML = `<div class="make goods"><div class="sticky"><img class="gshot" src="${item.img}" alt="${esc(item.name)}"></div><form class="pick" id="gd">
    ${sizes}${opts.map(o => row(o.label, live(o.choices).map(c => { const m = o.key === key && MATS[`${p.id}.${c.id}`]; return `<button type="button" class="txt" data-k="${o.key}" data-v="${c.id}">${m ? swatch(m) : ''}${esc(c.label)}${!m && c.each ? ` <small>+${won(c.each)}</small>` : ''}${m && item.options?.[key] === c.id ? ' <em>추천</em>' : ''}</button>`; }).join('') + (o.key === key ? '<span class="hint" id="gMat"></span>' : ''))).join('')}
    ${p.goods ? '' : '<div class="later" id="gLater"></div>'}
    <div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="수량 줄이기">−</button><input id="gQty" type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" data-max="1000" value="1" aria-label="수량"><button type="button" data-q="1" aria-label="수량 늘리기">+</button></div>
      <p class="price"><span id="gPrice"></span><small id="gNote"></small></p><button class="btn" id="gAdd">장바구니에 담기</button><p class="error" id="gErr" role="alert"></p></div></form></div>`;
  const q = x => $(x, root); fitHeight(root);
  mountTips(root, b => b.dataset.k && { pid: p.id, key: b.dataset.k, id: b.dataset.v, label: p.options.find(o => o.key === b.dataset.k).choices.find(c => c.id === b.dataset.v).label });
  function draw() {
    for (const b of root.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', s[b.dataset.k] === b.dataset.v);
    for (const b of root.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed', b.dataset.size === `${w}x${h}`);
    if (q('#gMat')) q('#gMat').textContent = MATS[`${p.id}.${s[key]}`]?.d ?? '';
    let free = quotaOf(0, { ...ai, on: !!ai.on });
    try {
      const bad = !p.goods && sizeError(p, w, h); if (bad) throw new Error(bad);
      const r = priceItem(p, { w, h, options: s, qty }, shop); free = quotaOf(r.total, { ...ai, on: !!ai.on });
      q('#gPrice').textContent = won(r.total); q('#gNote').textContent = r.rate ? `개당 ${won(r.unit)}, 수량 할인 ${r.rate}% 적용` : !p.goods && joined(p, w, h) ? '이어 붙임 비용과 부가세 포함, 배송비 별도' : '부가세 포함, 배송비 별도'; q('#gAdd').disabled = false;
    } catch (e) { q('#gPrice').textContent = ''; q('#gNote').textContent = e.message; q('#gAdd').disabled = true; }
    if (q('#gLater')) q('#gLater').innerHTML = `<b>디자인은 결제한 뒤에 합니다.</b> ${free ? `AI 디자인 <b>${free}회</b>를 드리고, 직접 만들거나` : '화면에서 직접 만들거나'} 완성된 파일을 올려도 됩니다. <a href="/make">디자인 방법 보기</a>`;
  }
  root.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.k) s[d.k] = d.v; else if (d.q) { qty = Math.min(1000, Math.max(1, (qty || 1) + Number(d.q))); q('#gQty').value = nf(qty); }
    else if (d.size) { [w, h] = d.size.split('x').map(Number); if (q('#gW')) { q('#gW').value = nf(w); q('#gH').value = nf(h); } } else return;
    draw();
  });
  q('#gd').addEventListener('input', () => { qty = num(q('#gQty').value) || 0; if (q('#gW')) { w = num(q('#gW').value) || 0; h = num(q('#gH').value) || 0; } draw(); });
  q('#gd').onsubmit = async e => {
    e.preventDefault(); const b = q('#gAdd'); b.disabled = true; q('#gErr').textContent = '';
    try {
      const { id } = await api('/designs', { productId: p.id, w, h, options: s, item: item.id, ...(p.goods ? { json: { background: '#ffffff', objects: [] }, preview: await photoOf(q('.gshot')) } : { later: true }) });
      cart.set([...cart.get(), { designId: id, qty }]); await openDrawer();
    } catch (x) { q('#gErr').textContent = x.message; }
    b.disabled = false;
  };
  draw();
}
