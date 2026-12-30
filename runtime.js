// 미리보기 전용: 서버 대신 브라우저 안에서 주문 데이터를 다룹니다. 실제 주문·결제·업로드는 일어나지 않습니다.
import { defaultCatalog } from './catalog.js?v=99ecb492';
import { cleanCatalog, cleanShop } from './validate.js?v=99ecb492';
import { priceItem, shippingFee, sizeError, resolveOptions, ended } from './pricing.js?v=99ecb492';
import { basic, diff, count, apply } from './site.js?v=99ecb492';
import { cleanSeo } from './seo.js?v=99ecb492';
import { cleanAi, quotaOf, WISHES, FIXES } from './ai.js?v=99ecb492';
import { summarize } from './summary.js?v=99ecb492';

const uuid = () => crypto.randomUUID();
const copy = x => structuredClone(x);
let state = { ...basic(), site: basic(), designs: {}, files: {}, orders: [], notices: [], inquiries: [], members: [], me: null, resets: {}, priceV: 3 };

// 새로고침해도 남도록 이 브라우저에만 보관합니다. 막혀 있으면 메모리에만 둡니다.
const idb = new Promise(ok => {
  try {
    const r = indexedDB.open('print-shop-preview-2', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onsuccess = () => ok(r.result); r.onerror = () => ok(null);
  } catch { ok(null); }
});
const save = async () => {
  const db = await idb;
  if (db) await new Promise(ok => { try { const t = db.transaction('s', 'readwrite'); t.objectStore('s').put(state, 'state'); t.oncomplete = t.onerror = t.onabort = ok; } catch { ok(); } });
};
// 사이트에 적용된 값: 기본값에 site.json을 덮어쓴 것. 모든 손님이 같은 값을 봅니다.
const SITE_FILE = 'https://github.com/heijungKim/madeByOnle/edit/gh-pages/site.json';
const KEYS = ['catalog', 'shop', 'seo', 'ai'], pick = v => copy(Object.fromEntries(KEYS.map(k => [k, v[k]])));
const loadSite = async () => {
  try { const r = await fetch('./site.json', { cache: 'no-cache', signal: AbortSignal.timeout(4000) }); if (r.ok) return apply(basic(), await r.json()); } catch { /* 파일이 없거나 깨졌으면 기본값 */ }
  return basic();
};
// 이 기기의 관리자 화면에서 고쳤지만 아직 사이트에 적용하지 않은 값은 이 기기에서만 보입니다. 그때 사이트에 있던 값(state.site)과 비교해 고친 것만 골라냅니다.
export const ready = (async () => {
  const [db, site] = await Promise.all([idb, loadSite()]);
  let old = null;
  if (db) old = await new Promise(ok => { try { const r = db.transaction('s').objectStore('s').get('state'); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); } catch { ok(null); } });
  const mine = old?.priceV === 3 && old.shop?.name !== '상호 입력' ? diff(old, old.site ?? basic()) : null;
  if (old) state = { ...state, ...old };
  Object.assign(state, apply(copy(site), mine), { site, priceV: 3 });
  for (const d of Object.values(state.designs)) if (d.productId === 'wide') d.productId = 'banner'; // 장폭은 현수막에 합쳤습니다
  for (const d of Object.values(state.designs)) if (d.options?.hole === 'led') d.options.hole = 'none';
  // 결제 후 디자인으로 바뀌기 전에 이 기기에서 해 본 주문은 모두 도안이 있습니다.
  for (const o of state.orders) { o.key ??= uuid(); o.lines.forEach((l, n) => { l.id ??= n + 1; l.todo ??= false; l.quota ??= 0; l.jobs ??= []; }); }
  if (old) await save();
})();
export const seo = () => state.seo;
export const shop = () => state.shop;

const bad = (m, status = 400) => { throw Object.assign(new Error(m), { status }); };
const find = id => state.designs[id] ?? bad('디자인을 찾을 수 없습니다.', 404);
export const thumbUrl = id => state.designs[id]?.preview ?? '';

function quote({ items, method }) {
  if (!items?.length) bad('장바구니가 비어 있습니다.');
  const lines = items.map(it => {
    const d = find(it.designId), p = state.catalog.find(x => x.id === d.productId);
    return { designId: d.id, productName: p.name, w: d.w, h: d.h, fileName: d.fileName, hasPreview: !!d.preview, item: d.item, later: d.later, qty: it.qty, ...priceItem(p, { ...d, qty: it.qty }, state.shop) };
  });
  const itemsTotal = lines.reduce((s, l) => s + l.total, 0), fee = shippingFee(itemsTotal, method, state.shop);
  return { lines, itemsTotal, shippingFee: fee, amount: itemsTotal + fee };
}
const order = id => state.orders.find(o => o.id === id) ?? bad('주문을 찾을 수 없습니다.', 404);
const canEdit = (o, l) => o.pay_status === 'paid' && o.work_status === 'received' && (l.todo || !!l.late);
const usedOf = l => l.jobs.filter(j => j.status !== 'failed').length;
const publicOrder = o => ({ id: o.id, created: o.created, name: o.name, method: o.method, address: [o.addr1, o.addr2].filter(Boolean).join(' '), itemsTotal: o.items_total, shippingFee: o.shipping_fee, amount: o.amount, payStatus: o.pay_status, workStatus: o.work_status, payMethod: o.pay_method, tracking: o.tracking, key: o.key, items: o.lines.map(l => ({ ...l, open: canEdit(o, l) })) });
const adminOrder = o => ({ ...o, items: o.lines.map(l => { const d = find(l.designId); return { ...l, design_id: d.id, product_id: d.productId, product_name: l.productName, option_text: l.optionText, note: d.note, file_id: d.fileId, file_name: d.fileName, file_size: d.fileSize, hasPreview: !!d.preview, ai_used: usedOf(l), ai_quota: l.quota, room: canEdit(o, l) ? `/design?order=${o.id}&item=${l.id}&key=${o.key}` : '' }; }) });
/** 적은 내용과 가장 가까운, OpenAI가 미리 그려 둔 그림(preview/img)을 고릅니다. 가까운 것이 없으면 횟수를 쓰지 않고 알려 줍니다. */
const NEAR = {
  sports: /체육|운동|응원|경기|스포츠|대회|단합|올림픽|축구|야구|달리기/g, autumn: /가을|단풍|낙엽|추석|한가위|주황/g,
  blossom: /봄|벚꽃|축제|페스티벌|분홍|핑크|입학/g, opening: /개업|오픈|가게|매장|카페|식당|축하|꽃|리본|세일|할인|이벤트|졸업|생일/g,
};
function sample(l, b) {
  const wish = String(b.wish).trim(), old = b.from && l.jobs.find(j => j.id === b.from)?.pic;
  if (b.from) {
    if (!old || /2$/.test(old)) bad('둘러보기에서는 한 그림을 한 번만 고쳐 볼 수 있습니다. 다른 그림을 고르거나 새로 그려 보세요. 횟수는 줄지 않았습니다.');
    return { pic: `${old}2`, note: wish === FIXES[0].wish ? '' : `둘러보기라서 적은 내용 대신 ‘${FIXES[0].name}’ 고친 예시를 보여 드립니다. 실제로 연결하면 적은 대로 고쳐집니다.` };
  }
  const same = WISHES.find(x => x.wish === wish), hits = x => wish.match(NEAR[x.id])?.length ?? 0;
  const x = same ?? [...WISHES].sort((a, c) => hits(c) - hits(a))[0];
  if (!same && !hits(x)) bad(`둘러보기에는 ${WISHES.map(w => w.name).join(', ')} 그림만 준비되어 있습니다. 이 가운데 하나를 넣어 적어 보세요. 횟수는 줄지 않았습니다.`);
  return { pic: `ai-${x.id}-${l.h > l.w ? 't' : 'w'}`, note: same ? '' : `둘러보기라서 새로 그리지 않고, 적은 내용과 가까운 ‘${x.name}’ 예시 그림을 깔았습니다. 실제로 연결하면 적은 대로 그려집니다.` };
}
/** 결제 과정을 거치지 않고 디자인 화면을 볼 수 있게 시험 주문을 만들어 그 주소를 돌려줍니다. */
export async function demoRoom(again) {
  await ready;
  // 새로고침(again)하면 횟수를 다 썼어도 하던 디자인을 그대로 엽니다.
  const fits = (o, l) => canEdit(o, l) && l.todo && (again || usedOf(l) < l.quota);
  let o = state.orders.find(x => x.demo && x.lines.some(l => fits(x, l)));
  if (!o) {
    const items = [['banner', 3000, 900, 'banner'], ['xbanner', 600, 1800, 'xbanner']].map(([id, w, h, item]) => {
      const p = state.catalog.find(x => x.id === id), options = Object.fromEntries(p.options.map(x => [x.key, x.choices.find(c => !c.off)?.id ?? x.choices[0].id]));
      return { designId: handle(['/designs'], { productId: id, w, h, options, item, later: true, bought: true }, 'POST').id, qty: 1 };
    });
    const { orderId } = handle(['/orders'], { name: '둘러보기', phone: '01000000000', email: '', method: 'pickup', items, agreeTerms: true, agreeCustom: true, agreePrivacy: true, expectedAmount: quote({ items, method: 'pickup' }).amount }, 'POST');
    o = order(orderId); Object.assign(o, { demo: true, pay_status: 'paid', pay_method: '미리보기 결제' }); await save();
  }
  return `/design?${new URLSearchParams({ order: o.id, item: o.lines.find(l => fits(o, l)).id, key: o.key, demo: 1 })}`;
}

// 비밀번호는 미리보기에서도 알아볼 수 없게 바꿔 이 브라우저에만 둡니다.
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('preview:' + s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const digits = s => String(s ?? '').replace(/\D/g, '');
const self = () => state.members.find(m => m.id === state.me);
const need = () => self() ?? bad('로그인이 필요합니다.', 401);
function info(b) {
  const o = { name: String(b.name ?? '').trim(), phone: digits(b.phone), zip: b.zip ?? '', addr1: b.addr1 ?? '', addr2: b.addr2 ?? '' };
  if (!o.name) bad('이름을 입력해 주세요.');
  if (!/^0\d{8,10}$/.test(o.phone)) bad('연락처를 확인해 주세요.');
  return o;
}
export async function api(path, b, method = b ? 'POST' : 'GET') {
  await ready;
  b = b && { ...b };
  for (const k of ['password', 'next', 'again']) if (b && typeof b[k] === 'string') { if (k !== 'again' && b[k].length < 8 && !/login|leave/.test(path) && !(path === '/me/password' && k === 'password')) bad('비밀번호는 8자 이상으로 만들어 주세요.'); b[k] = await sha(b[k]); }
  const out = handle(path.split('?'), b, method);
  if (method !== 'GET') await save();
  return copy(out);
}
function handle([path, query], b, method) {
  let m;
  if (path === '/config') return { catalog: state.catalog, shop: state.shop, ai: { ...state.ai, sample: true }, payMode: 'demo' };
  if (path === '/me' && method === 'GET') { const u = self(); if (!u) return { member: null }; const { pass, ...rest } = u; return { member: rest }; }
  if (path === '/me') { Object.assign(need(), info(b)); return { ok: true }; }
  if (path === '/signup') {
    const email = b.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) bad('이메일 주소를 확인해 주세요.');
    const o = info(b);
    if (!b.agreeTerms || !b.agreePrivacy || !b.agreeAge) bad('필수 동의 항목을 확인해 주세요.');
    if (state.members.some(x => x.email === email)) bad('이미 가입한 이메일입니다. 로그인해 주세요.', 409);
    const u = { id: uuid(), email, pass: b.password, ...o, created: Date.now() };
    state.members.unshift(u); state.me = u.id; return { ok: true };
  }
  if (path === '/login') {
    const u = state.members.find(x => x.email === b.email.trim().toLowerCase() && x.pass === b.password) ?? bad('이메일이나 비밀번호가 맞지 않습니다.', 401);
    state.me = u.id; return { ok: true };
  }
  if (path === '/logout') { state.me = null; return { ok: true }; }
  if (path === '/me/password') { const u = need(); if (u.pass !== b.password) bad('지금 비밀번호가 맞지 않습니다.'); u.pass = b.next; return { ok: true }; }
  if (path === '/me/leave') { const u = need(); if (u.pass !== b.password) bad('비밀번호가 맞지 않습니다.'); state.members = state.members.filter(x => x !== u); state.me = null; return { ok: true }; }
  if (path === '/reset') { const u = state.members.find(x => x.id === state.resets[b.token]) ?? bad('만료되었거나 이미 사용한 주소입니다. 재설정을 다시 요청해 주세요.'); u.pass = b.password; delete state.resets[b.token]; return { ok: true }; }
  if (path === '/my/orders') { const u = need(); return state.orders.filter(o => o.member === u.id && o.pay_status !== 'ready').map(publicOrder); }
  if (path === '/my/designs') { const u = need(); return Object.values(state.designs).filter(d => d.member === u.id && !d.later).reverse().map(d => ({ designId: d.id, productName: state.catalog.find(p => p.id === d.productId).name, w: d.w, h: d.h, fileName: d.fileName, hasPreview: !!d.preview, created: d.created })); }
  if (path === '/admin/members') return state.members.map(({ pass, ...u }) => ({ ...u, orders: state.orders.filter(o => o.member === u.id && o.pay_status === 'paid').length }));
  if ((m = /^\/admin\/members\/(.+)\/reset$/.exec(path))) { const k = uuid(); state.resets[k] = m[1]; return { path: `/reset?token=${k}` }; }
  if ((m = /^\/room\/([\w-]+)(?:\/(\d+)(\/design|\/ai)?)?$/.exec(path))) {
    const o = state.orders.find(x => x.id === m[1] && x.pay_status !== 'ready' && x.key === (b?.key ?? new URLSearchParams(query).get('key'))) ?? bad('주문을 찾을 수 없습니다. 주문 조회에서 다시 들어와 주세요.', 404);
    if (!m[2]) return publicOrder(o);
    const l = o.lines.find(x => x.id === Number(m[2])) ?? bad('주문한 상품을 찾을 수 없습니다.', 404), d = find(l.designId);
    const view = () => ({ orderId: o.id, itemId: l.id, payStatus: o.pay_status, open: canEdit(o, l), todo: l.todo, productId: d.productId, productName: l.productName, optionText: l.optionText, w: l.w, h: l.h, options: d.options, qty: l.qty, item: l.item,
      design: l.todo ? null : { ...find(l.designId), hasPreview: !!find(l.designId).preview }, ai: { on: state.ai.on && l.quota > 0, quota: l.quota, used: usedOf(l), jobs: l.jobs, sample: true } });
    for (const j of l.jobs) if (j.status === 'pending' && Date.now() - j.created > 4000) { Object.assign(j, { status: 'done', url: `./img/${j.pic ?? "ai-blossom-w"}.jpg` }); save(); }
    if (method === 'GET') return view();
    if (!canEdit(o, l)) bad('제작 준비를 시작해 도안을 바꿀 수 없습니다.', 409);
    if (m[3] === '/ai') {
      if (String(b.wish ?? '').trim().length < 2) bad('어떤 그림을 원하는지 적어 주세요.');
      if (l.jobs.some(j => j.status === 'pending')) bad('지금 만들고 있는 그림이 있습니다. 끝난 뒤 다시 눌러 주세요.', 409);
      if (usedOf(l) >= l.quota) bad('제공한 횟수를 모두 썼습니다. 만든 그림으로 디자인하거나 문의해 주세요.', 409);
      l.jobs.unshift({ id: uuid(), ...sample(l, b), status: 'pending', wish: b.wish.trim(), url: null, error: null, created: Date.now() }); return view();
    }
    const { id } = handle(['/designs'], { ...b, productId: d.productId, w: d.w, h: d.h, options: d.options, item: l.item, bought: true }, 'POST');
    const nd = find(id); Object.assign(l, { designId: id, todo: false, later: false, fileName: nd.fileName, hasPreview: !!nd.preview });
    const left = o.lines.filter(x => x.todo); return { left: left.length, next: left[0]?.id ?? null };
  }
  if (path === '/designs') {
    const p = state.catalog.find(x => x.id === b.productId), err = sizeError(p, b.w, b.h);
    if (err) bad(err);
    const gone = !b.bought && ended(p, b.options);
    if (gone) bad(`‘${gone}’은(는) 지금 판매하지 않습니다. 다른 것을 골라 주세요.`);
    resolveOptions(p, b.options);
    const f = state.files[b.fileId], id = uuid();
    state.designs[id] = { id, productId: p.id, w: b.w, h: b.h, options: b.options, note: b.note ?? '', json: b.json ?? null, preview: b.preview, fileId: f?.id ?? null, fileName: f?.name ?? null, fileSize: f?.size, item: b.item, later: b.later === true, member: state.me, created: Date.now() };
    return { id };
  }
  if ((m = /^\/designs\/([\w-]+)$/.exec(path))) { const d = find(m[1]); return { ...d, hasPreview: !!d.preview }; }
  if (path === '/quote') return quote(b);
  if (path === '/orders') {
    const phone = String(b.phone).replace(/\D/g, '');
    if (!b.name.trim()) bad('주문자 이름을 입력해 주세요.');
    if (!/^0\d{8,10}$/.test(phone)) bad('연락처를 확인해 주세요.');
    if (!b.agreeTerms || !b.agreeCustom || !b.agreePrivacy) bad('필수 동의 항목을 확인해 주세요.');
    if (b.method === 'delivery' && (!b.zip || !b.addr1)) bad('배송지 주소를 입력해 주세요.');
    const q = quote(b);
    if (b.expectedAmount !== q.amount) bad('가격이 바뀌었습니다. 새 금액을 확인한 뒤 다시 결제해 주세요.', 409);
    const now = new Date(), day = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('');
    const id = `${day}-${Array.from({ length: 10 }, () => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 32)]).join('')}`;
    state.orders.unshift({ id, created: Date.now(), name: b.name.trim(), phone, email: b.email, method: b.method, zip: b.zip, addr1: b.addr1, addr2: b.addr2, memo: b.memo, items_total: q.itemsTotal, shipping_fee: q.shippingFee, amount: q.amount, pay_status: 'ready', work_status: 'received', pay_method: '', tracking: '', admin_memo: '', key: uuid(), lines: q.lines.map((l, n) => ({ ...l, id: n + 1, todo: l.later, late: l.later, quota: l.later ? quotaOf(l.total, state.ai) : 0, jobs: [] })), member: state.me });
    return { orderId: id, amount: q.amount };
  }
  if (path === '/payments/confirm') {
    const o = order(b.orderId);
    if (b.amount !== o.amount) bad('결제 금액이 주문 금액과 다릅니다.');
    if (o.pay_status === 'ready') Object.assign(o, { pay_status: 'paid', pay_method: '미리보기 결제' });
    return publicOrder(o);
  }
  if (path === '/orders/lookup') {
    const o = state.orders.find(x => x.id === b.orderId.trim().toUpperCase() && x.pay_status !== 'ready' && x.phone === b.phone.replace(/\D/g, ''));
    return o ? publicOrder(o) : bad('일치하는 주문이 없습니다. 주문번호와 연락처를 확인해 주세요.', 404);
  }
  if (path === '/notices') return state.notices;
  if (path === '/inquiries') {
    if (!b.name.trim()) bad('이름을 입력해 주세요.');
    if (!/^0\d{8,10}$/.test(b.phone.replace(/\D/g, ''))) bad('연락처를 확인해 주세요.');
    if (b.message.trim().length < 5) bad('문의 내용을 입력해 주세요.');
    if (!b.agree) bad('개인정보 수집에 동의해 주세요.');
    state.inquiries.unshift({ ...b, id: uuid(), phone: b.phone.replace(/\D/g, ''), created: Date.now(), done: 0 });
    return { ok: true };
  }
  if (path === '/admin/summary') return summarize(state.orders.map(o => ({ ...o, todo: o.lines.filter(l => l.todo).length })), state.inquiries.filter(q => !q.done).length);
  if (path === '/admin/inquiries') return state.inquiries;
  if ((m = /^\/admin\/inquiries\/(.+)$/.exec(path))) { state.inquiries.find(q => q.id === m[1]).done = b.done ? 1 : 0; return { ok: true }; }
  if (path === '/admin/notices') {
    if (!b.title.trim() || !b.body.trim()) bad('제목과 내용을 입력해 주세요.');
    state.notices.unshift({ id: uuid(), created: Date.now(), title: b.title, body: b.body }); return { ok: true };
  }
  if ((m = /^\/admin\/notices\/(.+)$/.exec(path))) { state.notices = state.notices.filter(n => n.id !== m[1]); return { ok: true }; }
  if (path === '/admin/settings') {
    if (b?.catalog) state.catalog = cleanCatalog(b.catalog, state.catalog);
    if (b?.shop) state.shop = cleanShop(b.shop);
    if (b?.seo) state.seo = cleanSeo(b.seo);
    if (b?.ai) state.ai = cleanAi(b.ai);
    if (b?.reset) Object.assign(state, pick(state.site));
    return { ...pick(state), market: defaultCatalog, siteUrl: 'https://shop.onle.kr', publish: { n: count(diff(state, state.site)), url: SITE_FILE, text: `${JSON.stringify(diff(state, basic()), null, 1)}\n` } };
  }
  // 둘러보기용이라 알림 키와 주소는 받지 않습니다. 이 브라우저에도 저장하지 않습니다.
  if (path === '/admin/notify' && method === 'GET') return { preview: true, shopEmail: state.shop.email, log: [], settings: { mailOwner: true, mailBuyer: true, discord: true, discordInquiry: true, discordSignup: true, mailTo: '', mailFrom: '', siteUrl: 'https://shop.onle.kr', hasResendKey: false, hasDiscordUrl: false } };
  if (path.startsWith('/admin/notify')) bad('둘러보기용 화면에서는 알림을 설정할 수 없습니다.');
  if (path === '/admin/ai') return { preview: true };
  if ((m = /^\/admin\/orders\/([\w-]+)\/items\/(\d+)\/ai$/.exec(path))) { const o = order(m[1]); o.lines.find(l => l.id === Number(m[2])).quota += b.add; return adminOrder(o); }
  if (path === '/admin/orders') return state.orders.filter(o => query === 'all=1' || o.pay_status !== 'ready').map(o => ({ ...o, todo: o.lines.filter(l => l.todo).length, summary: o.lines.map(l => `${l.productName} ${l.qty}개`).join(', ') }));
  if ((m = /^\/admin\/orders\/([\w-]+)(\/refund)?$/.exec(path))) {
    const o = order(m[1]);
    if (m[2]) o.pay_status = 'canceled';
    else if (method === 'PATCH' && b.workStatus !== 'received' && o.lines.some(l => l.todo)) bad('손님이 아직 디자인하지 않은 상품이 있습니다. 도안을 받은 뒤 상태를 바꿔 주세요.', 409);
    else if (method === 'PATCH') Object.assign(o, { work_status: b.workStatus, tracking: b.tracking, admin_memo: b.adminMemo });
    return adminOrder(o);
  }
  return bad('없는 주소입니다.', 404);
}

export async function upload(path, file) {
  await ready;
  if (path === '/images') {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) bad('PNG, JPG, WEBP 이미지만 넣을 수 있습니다.');
    return { url: await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('이미지를 읽지 못했습니다.')); r.readAsDataURL(file); }) };
  }
  if (!/\.(ai|pdf|psd|eps|svg|png|jpe?g|tiff?|zip)$/i.test(file.name)) bad('올릴 수 있는 형식이 아닙니다.');
  const f = { id: uuid(), name: file.name, size: file.size };
  state.files[f.id] = f; await save();
  return f;
}

/** 브라우저 기본 창 대신 쓰는 확인·입력 창 */
export function ask(msg, { input = false, image = '', only = false } = {}) {
  return new Promise(ok => {
    const d = document.createElement('dialog');
    const p = Object.assign(document.createElement('p'), { textContent: msg });
    p.style.whiteSpace = 'pre-line';
    d.append(p);
    if (image) d.append(Object.assign(new Image(), { src: image, alt: '인쇄 파일 미리보기' }));
    const field = input && Object.assign(document.createElement('input'), { ariaLabel: '입력' });
    if (field) d.append(field);
    const row = document.createElement('div');
    const yes = Object.assign(document.createElement('button'), { className: 'btn', textContent: '확인', onclick: () => d.close('y') });
    if (!only) row.append(Object.assign(document.createElement('button'), { className: 'btn ghost', textContent: '취소', onclick: () => d.close('') }));
    row.append(yes); d.append(row);
    d.onclose = () => { d.remove(); ok(d.returnValue === 'y' ? (field ? field.value : true) : null); };
    document.body.append(d); d.showModal(); (field || yes).focus();
  });
}
