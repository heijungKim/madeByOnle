// 디자인 없이 파는 기성품(다보, 로프, 거치대 등)의 구매 칸. 주문 흐름을 그대로 쓰려고 빈 도안에 제품 사진을 붙여 담습니다.
import { $, api, cart, esc, nf, num, fitHeight } from './common.js?v=95161223';
import { priceItem, defaultOptions, won } from './pricing.js?v=95161223';
import { mountTips } from './tip.js?v=95161223';
import { openDrawer } from './drawer.js?v=95161223';

export function mountGoods(root, { catalog, shop, item }) {
  const p = catalog.find(x => x.id === item.product), s = { ...defaultOptions(p), ...item.options }; let qty = 1;
  root.innerHTML = `<div class="make goods"><div class="sticky"><img class="gshot" src="${item.img}" alt="${esc(item.name)}"></div><form class="pick" id="gd">
    ${p.options.map(o => `<div class="optrow" role="group" aria-label="${esc(o.label)}"><span class="ol">${esc(o.label)}</span><div class="line chips">${o.choices.map(c => `<button type="button" class="txt" data-k="${o.key}" data-v="${c.id}">${esc(c.label)}</button>`).join('')}</div></div>`).join('')}
    <div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="수량 줄이기">−</button><input id="gQty" type="text" inputmode="numeric" autocomplete="off" data-num data-min="1" data-max="1000" value="1" aria-label="수량"><button type="button" data-q="1" aria-label="수량 늘리기">+</button></div>
      <p class="price"><span id="gPrice"></span><small id="gNote"></small></p><button class="btn" id="gAdd">장바구니에 담기</button><p class="error" id="gErr" role="alert"></p></div></form></div>`;
  const q = x => $(x, root); fitHeight(root);
  mountTips(root, b => b.dataset.k && { pid: p.id, key: b.dataset.k, id: b.dataset.v, label: b.textContent });
  function draw() {
    for (const b of root.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', s[b.dataset.k] === b.dataset.v);
    try { const r = priceItem(p, { w: 1, h: 1, options: s, qty }, shop); q('#gPrice').textContent = won(r.total); q('#gNote').textContent = r.rate ? `개당 ${won(r.unit)}, 수량 할인 ${r.rate}% 적용` : '부가세 포함, 배송비 별도'; q('#gAdd').disabled = false; }
    catch (e) { q('#gPrice').textContent = ''; q('#gNote').textContent = e.message; q('#gAdd').disabled = true; }
  }
  root.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.k) s[d.k] = d.v; else if (d.q) { qty = Math.min(1000, Math.max(1, (qty || 1) + Number(d.q))); q('#gQty').value = nf(qty); } else return;
    draw();
  });
  q('#gQty').oninput = e => { qty = num(e.target.value) || 0; draw(); };
  q('#gd').onsubmit = async e => {
    e.preventDefault(); const b = q('#gAdd'); b.disabled = true; q('#gErr').textContent = '';
    try {
      const i = q('.gshot'); await i.decode();
      const c = document.createElement('canvas'), z = 400 / Math.max(i.naturalWidth, i.naturalHeight); c.width = i.naturalWidth * z; c.height = i.naturalHeight * z; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      const { id } = await api('/designs', { productId: p.id, w: 1, h: 1, options: s, note: '', json: { background: '#ffffff', objects: [] }, preview: c.toDataURL('image/png') });
      cart.set([...cart.get(), { designId: id, qty }]); await openDrawer();
    } catch (x) { q('#gErr').textContent = x.message; }
    b.disabled = false;
  };
  draw();
}
