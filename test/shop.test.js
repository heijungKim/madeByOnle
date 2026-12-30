import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';
import { createNotifier, cleanNotify } from '../src/notify.js';
import { ITEMS, TYPES, CATS, groupOf, price } from '../public/js/items.js';
import { EXAMPLES, OPTIONS, TIPS, READY, exKey } from '../public/js/examples.js';
import { pending, SCENE } from '../tools/image-list.mjs';
import { PAGES, SHARE } from '../public/js/seo.js';
import { basic, diff, count, apply } from '../src/site.js';
import { summarize } from '../src/summary.js';
import { quotaOf, sizeOf, defaultAi } from '../public/js/ai.js';
import { cleanup } from '../src/cleanup.js';
import { priceItem, defaultOptions, ended } from '../public/js/pricing.js';
import { defaultCatalog, defaultShop } from '../src/catalog.js';

const PNG = Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), Buffer.alloc(100)]);
const dataDir = mkdtempSync(join(tmpdir(), 'shop-'));
const drawn = async () => [200, { data: [{ b64_json: PNG.toString('base64') }], usage: { input_tokens: 100, output_tokens: 1000, input_tokens_details: { text_tokens: 100, image_tokens: 0 } } }];
let draws = [], drawReply = drawn;
let base, server, mock, app, calls = [], confirmReply;
let mails = [], posts = [], mailReply = () => [200, { id: 'm' }], discordFail = null;

before(async () => {
  mock = createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    if (req.url === '/emails') { mails.push({ headers: req.headers, ...JSON.parse(b) }); const [st, js] = mailReply(); return res.writeHead(st, { 'Content-Type': 'application/json' }).end(JSON.stringify(js)); }
    if (/^\/v1\/(images|models)/.test(req.url)) { draws.push({ url: req.url, key: req.headers.authorization, type: req.headers['content-type'], body: b }); const [st, js] = await drawReply(); return res.writeHead(st, { 'Content-Type': 'application/json' }).end(JSON.stringify(js)); }
    calls.push({ url: req.url, headers: req.headers, body: b && JSON.parse(b) });
    const [status, json] = req.url.endsWith('/cancel') ? [200, { status: 'CANCELED' }] : confirmReply(b && JSON.parse(b));
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(json));
  }).listen(0);
  app = createApp({ dataDir, adminPassword: 'pw', ai: { apiKey: 'sk-test', apiBase: `http://127.0.0.1:${mock.address().port}` }, payMode: 'toss', tossClientKey: 'ck', tossSecretKey: 'sk', tossApiBase: `http://127.0.0.1:${mock.address().port}`,
    notify: { mailApiBase: `http://127.0.0.1:${mock.address().port}`, sendDiscord: async (url, body) => { posts.push({ url, body }); if (discordFail) throw new Error(discordFail); } } });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); mock.close(); app.locals.db.close(); rmSync(dataDir, { recursive: true }); });

const call = async (path, body, { method, cookie } = {}) => {
  const r = await fetch(base + path, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null, headers: r.headers };
};
const text = { type: 'IText', text: '안녕', fontFamily: 'Jua', fontWeight: 400, fontSize: 100, fill: '#000000' };
const design = (o = {}) => ({ productId: 'banner', w: 5000, h: 900, options: { material: 'cloth', finish: 'rope' }, json: { background: '#ffffff', objects: [text] }, preview: 'data:image/png;base64,' + PNG.toString('base64'), ...o });
const buyer = { method: 'delivery', name: '홍길동', phone: '010-1234-5678', email: '', zip: '34000', addr1: '대전 어딘가', addr2: '', memo: '', agreeTerms: true, agreeCustom: true, agreePrivacy: true };
async function newOrder(extra = {}) {
  const d = await call('/api/designs', design());
  assert.equal(d.status, 200);
  const items = [{ designId: d.data.id, qty: 1 }];
  const q = await call('/api/quote', { items, method: 'delivery' });
  const o = await call('/api/orders', { ...buyer, ...extra, items, expectedAmount: q.data.amount });
  assert.equal(o.status, 200, JSON.stringify(o.data));
  return { ...o.data, items, designId: d.data.id };
}
const login = async () => (await call('/api/admin/login', { password: 'pw' })).headers.get('set-cookie').split(';')[0];

test('가격 계산: 면적, 최저가, 추가금, 수량 할인', () => {
  const p = id => defaultCatalog.find(x => x.id === id);
  assert.equal(priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'rope' }, qty: 1 }, defaultShop).total, 27800); // 4.5㎡×5800 + 1700
  assert.equal(priceItem(p('banner'), { w: 1000, h: 300, options: { material: 'cloth', finish: 'cut' }, qty: 1 }, defaultShop).total, 11300); // 최저가
  assert.equal(priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'cut' }, qty: 10 }, defaultShop).total, 248000); // 261000의 95%, 100원 단위
  assert.throws(() => priceItem(p('banner'), { w: 6000, h: 5100, options: { material: 'cloth', finish: 'cut' }, qty: 1 }, defaultShop));
  // 높이 1.8m까지는 천 한 장, 넘으면 이어 붙이는 단가가 더해집니다.
  const big = (w, h) => priceItem(p('banner'), { w, h, options: { material: 'cloth', finish: 'cut' }, qty: 1 }, defaultShop);
  assert.equal(big(5000, 1800).total, 52200); assert.equal(big(6000, 3000).total, 225000); assert.equal(big(3000, 6000).total, 225000);
  assert.match(big(6000, 3000).optionText, /이어 붙임/); assert.doesNotMatch(big(5000, 1800).optionText, /이어 붙임/);
  assert.throws(() => priceItem(p('banner'), { w: 5000, h: 900, options: {}, qty: 1 }, defaultShop));
  for (const qty of [0, -1, 1.5, '2', 1001]) assert.throws(() => priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'cut' }, qty }, defaultShop));
});

test('주문 → 승인 → 조회, 다시 확인해도 한 번만 승인', async () => {
  const o = await newOrder();
  assert.equal(o.amount, 31800);
  assert.match(o.orderId, /^[A-Za-z0-9_-]{10,64}$/);
  calls = []; confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'DONE', method: '카드' }];
  const pay = { paymentKey: 'pk1', orderId: o.orderId, amount: o.amount };
  assert.equal((await call('/api/orders/lookup', { orderId: o.orderId, phone: buyer.phone })).status, 404); // 결제 전
  const r = await call('/api/payments/confirm', pay);
  assert.equal(r.data.payStatus, 'paid');
  assert.equal((await call('/api/payments/confirm', pay)).status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers.authorization, 'Basic ' + Buffer.from('sk:').toString('base64'));
  assert.equal((await call('/api/payments/confirm', { ...pay, paymentKey: 'other' })).status, 409);
  assert.equal((await call('/api/orders/lookup', { orderId: o.orderId, phone: '01099999999' })).status, 404);
  assert.equal((await call('/api/orders/lookup', { orderId: o.orderId.toLowerCase(), phone: '01012345678' })).data.id, o.orderId);
});

test('금액을 바꾸면 결제사에 승인 요청을 보내지 않음', async () => {
  const o = await newOrder(); calls = [];
  assert.equal((await call('/api/payments/confirm', { paymentKey: 'pk2', orderId: o.orderId, amount: 100 })).status, 400);
  assert.equal(calls.length, 0);
  const bad = await call('/api/orders', { ...buyer, items: o.items, expectedAmount: 100 });
  assert.equal(bad.status, 409);
});

test('승인 거절은 결제 전 상태로 남음', async () => {
  const o = await newOrder(); confirmReply = () => [403, { code: 'REJECT_CARD_PAYMENT', message: '한도초과' }];
  const r = await call('/api/payments/confirm', { paymentKey: 'pk3', orderId: o.orderId, amount: o.amount });
  assert.equal(r.status, 402); assert.equal(r.data.error, '한도초과');
  assert.equal(app.locals.db.prepare('SELECT pay_status s FROM orders WHERE id = ?').get(o.orderId).s, 'ready');
});

test('가상계좌: 입금 통보 secret이 맞아야 결제 완료', async () => {
  const o = await newOrder();
  confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'WAITING_FOR_DEPOSIT', method: '가상계좌', secret: 's3', virtualAccount: { bankCode: '88', accountNumber: 'X1', dueDate: '2030-01-01T00:00:00+09:00' } }];
  const r = await call('/api/payments/confirm', { paymentKey: 'pk4', orderId: o.orderId, amount: o.amount });
  assert.equal(r.data.payStatus, 'waiting'); assert.ok(!JSON.stringify(r.data).includes('s3'));
  const state = async () => (await call('/api/orders/lookup', { orderId: o.orderId, phone: buyer.phone })).data.payStatus;
  assert.equal((await call('/api/payments/webhook', { orderId: o.orderId, status: 'DONE', secret: 'x' })).status, 403);
  assert.equal(await state(), 'waiting');
  await call('/api/payments/webhook', { orderId: o.orderId, status: 'DONE', secret: 's3' });
  assert.equal(await state(), 'paid');
});

test('위험한 도안 데이터를 막음', async () => {
  const img = src => design({ json: { background: '#fff', objects: [{ type: 'Image', src }] } });
  for (const src of ['https://evil.example/x.png', '/api/admin/orders', 'data:image/svg+xml,x', '/uploads/../shop.db']) assert.equal((await call('/api/designs', img(src))).status, 400);
  assert.equal((await call('/api/designs', design({ json: { background: '#fff', objects: [{ type: 'Group', objects: [] }] } }))).status, 400);
  assert.equal((await call('/api/designs', design({ json: { background: '#fff', objects: [{ ...text, fill: { type: 'pattern', source: 'http://x' } }] } }))).status, 400);
  const path = p => design({ json: { background: '#fff', objects: [{ type: 'Path', path: p, fill: '#000000' }] } });
  assert.equal((await call('/api/designs', path([['M', 0, 0], ['L', 10, 10], ['Z']]))).status, 200);
  for (const p of [undefined, 'M0 0', [['X', 1]], [['M', 'url(x)', 0]]]) assert.equal((await call('/api/designs', path(p))).status, 400);
  const d = await call('/api/designs', design({ json: { background: '#fff', objects: [{ ...text, clipPath: { type: 'Image', src: 'http://x' } }] } }));
  assert.ok(!('clipPath' in (await call(`/api/designs/${d.data.id}`)).data.json.objects[0]));
  assert.equal((await call('/api/designs', design({ w: 1 }))).status, 400);
});

test('업로드: 내용이 이미지가 아니면 거절, 완성 파일은 관리자만 받음', async () => {
  const send = async (path, buf, name) => { const f = new FormData(); f.append('file', new Blob([buf]), name); const r = await fetch(base + path, { method: 'POST', body: f }); return { status: r.status, data: await r.json() }; };
  assert.equal((await send('/api/images', '<script>1</script>', 'a.png')).status, 400);
  assert.match((await send('/api/images', PNG, 'a.png')).data.url, /^\/uploads\/.+\.png$/);
  assert.equal((await send('/api/files', 'x', 'a.exe')).status, 400);
  const f = await send('/api/files', 'hello', '시안 최종.ai');
  assert.equal(f.data.name, '시안 최종.ai');
  assert.equal((await call(`/api/admin/files/${f.data.id}`)).status, 401);
  const r = await fetch(`${base}/api/admin/files/${f.data.id}`, { headers: { cookie: await login() } });
  assert.equal(await r.text(), 'hello'); assert.match(r.headers.get('content-disposition'), /^attachment/);
  const seen = await call('/api/designs', design({ fileId: f.data.id })); assert.equal(seen.status, 200);
  assert.equal((await call(`/api/designs/${seen.data.id}`)).data.hasPreview, true);
  const blind = await call('/api/designs', design({ fileId: f.data.id, preview: undefined })); assert.equal(blind.status, 200); // 미리볼 수 없는 형식도 주문은 됩니다.
  assert.equal((await call('/api/quote', { items: [{ designId: blind.data.id, qty: 1 }], method: 'delivery' })).data.lines[0].hasPreview, false);
});

test('관리자: 인증, 상태 변경, 환불, 가격 저장', async () => {
  assert.equal((await call('/api/admin/orders')).status, 401);
  assert.equal((await call('/api/admin/login', { password: 'no' })).status, 401);
  const cookie = await login();
  const o = await newOrder(); confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'DONE', method: '카드', secret: 'zz' }];
  await call('/api/payments/confirm', { paymentKey: 'pk5', orderId: o.orderId, amount: o.amount });
  const p = await call(`/api/admin/orders/${o.orderId}`, { workStatus: 'shipped', tracking: 'CJ 123' }, { method: 'PATCH', cookie });
  assert.equal(p.data.work_status, 'shipped'); assert.ok(!('pay_secret' in p.data));
  assert.equal((await call(`/api/admin/orders/${o.orderId}/refund`, { reason: '불량' }, { cookie })).data.pay_status, 'canceled');
  assert.equal(calls.at(-1).url, '/v1/payments/pk5/cancel');
  assert.equal((await call(`/api/admin/orders/${o.orderId}/refund`, { reason: '불량' }, { cookie })).status, 400);
  const { catalog } = (await call('/api/admin/settings', null, { cookie })).data;
  catalog[0].base = -1;
  assert.equal((await call('/api/admin/settings', { catalog }, { method: 'PUT', cookie })).status, 400);
  catalog[0].base = 12000;
  assert.equal((await call('/api/admin/settings', { catalog }, { method: 'PUT', cookie })).data.catalog[0].base, 12000);
});

test('모든 화면이 열리고 빈칸이 남지 않음', async () => {
  for (const p of ['', 'products', 'category', 'product', 'design', 'cart', 'checkout', 'wish', 'login', 'signup', 'find', 'reset', 'mypage', 'complete', 'order', 'guide', 'faq', 'contact', 'notice', 'about', 'terms', 'privacy', 'admin']) {
    const r = await fetch(`${base}/${p}`), t = await r.text();
    assert.equal(r.status, 200, p); assert.ok(!/\{\{|undefined|<!--(head|header|footer)/.test(t), p);
  }
});

test('기성품은 디자인 없이 주문하고 크기를 표시하지 않음', async () => {
  const body = { productId: 'dabo', w: 1, h: 1, options: { size: '19', color: 'gold', pack: '4' } };
  const d = await call('/api/designs', design({ ...body, json: { background: '#ffffff', objects: [] } }));
  assert.equal(d.status, 200);
  assert.equal((await call('/api/designs', design({ ...body, w: 20 }))).status, 400);
  const items = [{ designId: d.data.id, qty: 2 }], q = await call('/api/quote', { items, method: 'delivery' });
  assert.equal(q.data.itemsTotal, 7800);
  const o = await call('/api/orders', { ...buyer, items, expectedAmount: q.data.amount });
  assert.equal(o.data.orderName, '다보');
});

test('기본 단가가 조사한 시중 평균과 크게 다르지 않음', () => {
  const at = (id, w, h, options) => { const p = defaultCatalog.find(x => x.id === id); return priceItem(p, { w, h, options: { ...defaultOptions(p), ...options }, qty: 1 }, { discounts: [] }).unit; };
  for (const [avg, ...a] of [[25680, 'banner', 5000, 900], [17617, 'banner', 3000, 900], [19167, 'sheet', 1000, 1000], [7400, 'sheet', 210, 297], [22600, 'print', 594, 841, { material: 'photo' }], [42333, 'print', 594, 841, { material: 'canvas' }],
    [13517, 'xbanner', 600, 1800], [17233, 'foam', 420, 594], [27033, 'foam', 594, 841], [22600, 'pvc', 420, 594], [31333, 'pvc', 594, 841], [84825, 'rollup', 600, 1600], [109850, 'rollup', 850, 2000], [113667, 'rollup', 1000, 2000]]) assert.ok(Math.abs(at(...a) / avg - 1) < .13, `${a} ${at(...a)} / ${avg}`);
});

test('진열 상품은 모두 상품 설정으로 가격이 계산됨', () => {
  for (const i of ITEMS) assert.ok(price(i, defaultCatalog, defaultShop) > 0, i.id);
  assert.equal(new Set(ITEMS.map(i => i.id)).size, ITEMS.length);
});

test('예시 사진: 모든 상품에 목록이 있고, 사진 파일이나 만들 장면이 있음', () => {
  for (const i of ITEMS) assert.ok(EXAMPLES[exKey(i)]?.uses.length, i.id);
  for (const k of Object.keys(OPTIONS)) { const [p, o, c] = k.split('.'); assert.ok(defaultCatalog.find(x => x.id === p).options.find(x => x.key === o).choices.some(x => x.id === c), k); }
  const file = n => existsSync(new URL(`../public/img/${n}.jpg`, import.meta.url));
  for (const n of [...Object.values(EXAMPLES).flatMap(e => e.uses.map(x => x.img)), ...Object.values(OPTIONS).map(x => x[1])].filter(Boolean)) assert.ok(file(n), n);
  // 툴팁: 크기나 색 견본이 따로 있는 아크릴 색을 빼고, 고를 수 있는 옵션마다 설명이 있어야 합니다.
  for (const p of defaultCatalog) for (const o of p.options) for (const c of o.choices) { const k = `${p.id}.${o.key}.${c.id}`; if (o.key !== 'color' && !p.off && !c.off) assert.ok(TIPS[k] ?? OPTIONS[k], k); }
  for (const [k, [, img]] of Object.entries(TIPS)) { const [p, o, c] = k.split('.'); assert.ok(defaultCatalog.find(x => x.id === p).options.find(x => x.key === o).choices.some(x => x.id === c), k); if (img) assert.ok(file(img), k); }
  for (const id of READY) assert.ok(file(`ex/${id}`), id);
  for (const [, , id] of pending()) assert.ok(SCENE[id], id);
});

test('회원: 가입, 주문 연결, 비밀번호 변경·재설정, 탈퇴', async () => {
  const join = { email: 'A@test.kr', password: 'password1', name: '김회원', phone: '010-2222-3333', agreeTerms: true, agreePrivacy: true, agreeAge: true };
  assert.equal((await call('/api/signup', { ...join, password: 'short' })).status, 400);
  assert.equal((await call('/api/signup', { ...join, agreeAge: false })).status, 400);
  const r = await call('/api/signup', join); assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.match(r.headers.get('set-cookie'), /HttpOnly/);
  const cookie = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/signup', join)).status, 409);
  const me = (await call('/api/me', null, { cookie })).data.member;
  assert.equal(me.email, 'a@test.kr'); assert.ok(!('pass' in me));
  assert.equal((await call('/api/me')).data.member, null);
  assert.equal((await call('/api/my/orders')).status, 401);

  const d = (await call('/api/designs', design(), { cookie })).data;
  assert.equal((await call('/api/my/designs', null, { cookie })).data[0].designId, d.id);
  const items = [{ designId: d.id, qty: 1 }], q = (await call('/api/quote', { items, method: 'delivery' })).data;
  const o = (await call('/api/orders', { ...buyer, items, expectedAmount: q.amount }, { cookie })).data;
  assert.equal((await call('/api/my/orders', null, { cookie })).data.length, 0); // 결제 전
  confirmReply = b => [200, { orderId: b.orderId, totalAmount: b.amount, status: 'DONE', paymentKey: b.paymentKey, method: '카드' }];
  await call('/api/payments/confirm', { paymentKey: 'member-key', orderId: o.orderId, amount: o.amount });
  assert.equal((await call('/api/my/orders', null, { cookie })).data[0].id, o.orderId);

  assert.equal((await call('/api/login', { email: 'a@test.kr', password: 'wrong-one' })).status, 401);
  assert.equal((await call('/api/login', { email: 'none@test.kr', password: 'password1' })).status, 401);
  const other = (await call('/api/login', { email: 'a@test.kr', password: 'password1' })).headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/me/password', { password: 'password1', next: 'password2' }, { cookie })).status, 200);
  assert.equal((await call('/api/me', null, { cookie: other })).data.member, null); // 다른 기기는 로그아웃

  assert.equal((await call('/api/admin/members')).status, 401);
  assert.equal((await call('/api/admin/members', null, { cookie })).status, 401);
  const adm = await login(), [m] = (await call('/api/admin/members', null, { cookie: adm })).data;
  assert.equal(m.orders, 1); assert.ok(!('pass' in m));
  const token = (await call(`/api/admin/members/${m.id}/reset`, {}, { cookie: adm })).data.path.split('=')[1];
  assert.equal((await call('/api/reset', { token, password: 'password3' })).status, 200);
  assert.equal((await call('/api/reset', { token, password: 'password4' })).status, 400); // 한 번만
  const c3 = (await call('/api/login', { email: 'a@test.kr', password: 'password3' })).headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/api/me/leave', { password: 'nope' }, { cookie: c3 })).status, 400);
  assert.equal((await call('/api/me/leave', { password: 'password3' }, { cookie: c3 })).status, 200);
  assert.equal((await call('/api/me', null, { cookie: c3 })).data.member, null);
  assert.equal((await call('/api/orders/lookup', { orderId: o.orderId, phone: buyer.phone })).status, 200); // 주문 기록은 남음
});

test('문의와 공지', async () => {
  const q = { kind: '견적', name: '홍길동', phone: '010-1234-5678', email: '', message: '명패 문의합니다', agree: true };
  assert.equal((await call('/api/inquiries', { ...q, agree: false })).status, 400);
  assert.equal((await call('/api/inquiries', q)).status, 200);
  assert.equal((await call('/api/admin/inquiries')).status, 401);
  assert.equal((await call('/api/admin/notices', { title: 'a', body: 'b' })).status, 401);
  const cookie = await login(), [i] = (await call('/api/admin/inquiries', null, { cookie })).data;
  assert.equal(i.message, q.message);
  await call(`/api/admin/inquiries/${i.id}`, { done: true }, { method: 'PATCH', cookie });
  assert.equal((await call('/api/admin/inquiries', null, { cookie })).data[0].done, 1);
  await call('/api/admin/notices', { title: '휴무', body: '안내' }, { cookie });
  const [n] = (await call('/api/notices')).data; assert.equal(n.title, '휴무');
  await call(`/api/admin/notices/${n.id}`, null, { method: 'DELETE', cookie });
  assert.equal((await call('/api/notices')).data.length, 0);
});

const HOOK = 'https://discord.com/api/webhooks/123/abc_DEF-9';
const until = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 20)); assert.ok(f(), '알림이 제때 처리되지 않음'); };
const pays = () => { confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'DONE', method: '카드' }]; };
const row = (id, kind) => app.locals.db.prepare('SELECT * FROM notifications WHERE order_id = ? AND kind = ?').get(id, kind);

test('알림 설정: 관리자만, 키는 다시 보여 주지 않음, 잘못된 주소 거절', async () => {
  assert.equal((await call('/api/admin/notify')).status, 401);
  assert.equal((await call('/api/admin/notify', {}, { method: 'PUT' })).status, 401);
  assert.equal((await call('/api/admin/notify/test', { channel: 'mail' })).status, 401);
  const cookie = await login(), put = b => call('/api/admin/notify', b, { method: 'PUT', cookie });
  const good = { mailOwner: true, mailBuyer: true, discord: true, mailTo: 'me@test.kr', mailFrom: 'order@test.kr', resendKey: 're_secret1', discordUrl: HOOK, siteUrl: 'https://shop.test/' };
  for (const bad of [{ discordUrl: 'https://evil.example/api/webhooks/1/a' }, { discordUrl: 'http://127.0.0.1/' }, { discordUrl: HOOK + '@evil.example' }, { resendKey: 'x' }, { mailTo: 'a@b.kr, c@d.kr' }, { mailFrom: 'a b' }, { siteUrl: 'javascript:1' }]) assert.equal((await put({ ...good, ...bad })).status, 400, JSON.stringify(bad));
  const r = await put(good);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  for (const x of [r, await call('/api/admin/notify', null, { cookie }), await call('/api/admin/settings', null, { cookie }), await call('/api/config')]) assert.ok(!/re_secret1|abc_DEF/.test(JSON.stringify(x.data)));
  await put({ ...good, resendKey: '', discordUrl: '' }); // 빈칸이면 유지
  assert.equal(app.locals.notifier.conf().resendKey, 're_secret1');
  assert.equal(app.locals.notifier.conf().siteUrl, 'https://shop.test');
});

test('알림: 결제되면 메일과 디스코드가 한 번씩 감', async () => {
  mails = []; posts = []; pays();
  const o = await newOrder({ email: 'buyer@test.kr', name: '<b>홍</b> @everyone [x](http://e.kr)', memo: '**빨리**' });
  assert.equal(mails.length + posts.length, 0); // 결제 전에는 안 보냄
  const pay = { paymentKey: 'n1', orderId: o.orderId, amount: o.amount };
  await Promise.all([call('/api/payments/confirm', pay), call('/api/payments/confirm', pay)]);
  await until(() => mails.length === 2 && row(o.orderId, 'buyer-paid')?.sent && row(o.orderId, 'discord')?.sent);
  await app.locals.notifier.flush();
  assert.equal(mails.length, 2); assert.equal(posts.length, 1);
  const [own, buy] = [mails.find(m => m.to[0] === 'me@test.kr'), mails.find(m => m.to[0] === 'buyer@test.kr')];
  assert.equal(own.subject, `새 주문 ${o.amount.toLocaleString('ko-KR')}원, 현수막`); assert.equal(own.headers.authorization, 'Bearer re_secret1');
  assert.ok(own.html.includes(`https://shop.test/admin#orders/${o.orderId}`)); assert.ok(!own.html.includes('<b>홍'));
  assert.ok(!own.text.includes('01012345678') && !own.text.includes('대전 어딘가'));
  assert.match(buy.subject, /주문 확인/); assert.equal(buy.reply_to, defaultShop.email); assert.ok(!buy.text.includes('관리자'));
  assert.equal(posts[0].url, HOOK); assert.deepEqual(posts[0].body.allowed_mentions, { parse: [] });
  assert.ok(posts[0].body.embeds[0].fields[0].value.includes('\\[x\\]\\(http'));
});

test('알림이 실패해도 결제는 되고 나중에 다시 보냄', async () => {
  mails = []; posts = []; pays(); mailReply = () => [500, { message: '점검 중' }]; discordFail = '끊김';
  const o = await newOrder();
  assert.equal((await call('/api/payments/confirm', { paymentKey: 'n2', orderId: o.orderId, amount: o.amount })).data.payStatus, 'paid');
  await until(() => row(o.orderId, 'owner-paid')?.error && row(o.orderId, 'discord')?.error);
  assert.match(row(o.orderId, 'owner-paid').error, /500 점검 중/); assert.ok(row(o.orderId, 'owner-paid').next > Date.now());
  assert.equal(row(o.orderId, 'buyer-paid'), undefined); // 손님이 메일을 안 적음
  mailReply = () => [200, {}]; discordFail = null;
  await app.locals.notifier.flush(); assert.equal(mails.length, 1); // 아직 시간이 안 됨
  app.locals.db.prepare('UPDATE notifications SET next = 0 WHERE order_id = ? AND kind = ?').run(o.orderId, 'owner-paid');
  await app.locals.notifier.flush(); assert.ok(row(o.orderId, 'owner-paid').sent);
  const cookie = await login();
  assert.ok((await call(`/api/admin/notify/${row(o.orderId, 'discord').id}/retry`, {}, { cookie })).data.log.find(m => m.order_id === o.orderId && m.kind === 'discord').sent);
});

test('가상계좌 알림: 손님은 입금 안내, 사장님은 입금된 뒤에', async () => {
  mails = []; posts = [];
  const o = await newOrder({ email: 'v@test.kr' });
  confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'WAITING_FOR_DEPOSIT', method: '가상계좌', secret: 's9', virtualAccount: { bankCode: '88', accountNumber: 'X9', dueDate: '2030-01-01T00:00:00+09:00' } }];
  await call('/api/payments/confirm', { paymentKey: 'n3', orderId: o.orderId, amount: o.amount });
  await until(() => row(o.orderId, 'buyer-waiting')?.sent);
  assert.equal(mails.length, 1); assert.equal(posts.length, 0); assert.ok(mails[0].text.includes('신한 X9, 2030-01-01 00:00까지'));
  for (let i = 0; i < 2; i++) await call('/api/payments/webhook', { orderId: o.orderId, status: 'DONE', secret: 's9' });
  await until(() => mails.length === 3 && posts.length === 1 && row(o.orderId, 'buyer-paid')?.sent && row(o.orderId, 'discord')?.sent);
  assert.equal((await call('/api/admin/notify/test', { channel: 'discord' }, { cookie: await login() })).status, 200);
  assert.equal(posts.length, 2);
});

test('문의와 가입 알림: 각자 채널로 한 번, 연락처는 빼고, 실패해도 접수됨', async () => {
  const cookie = await login(), [Q, S] = [HOOK + 'q', HOOK + 's'], db = app.locals.db;
  const put = b => call('/api/admin/notify', { discord: true, discordInquiry: true, discordSignup: true, siteUrl: 'https://shop.test', ...b }, { method: 'PUT', cookie });
  assert.equal((await put({ discordInquiryUrl: 'https://evil.example/' })).status, 400);
  const saved = await put({ discordInquiryUrl: Q, discordSignupUrl: S });
  assert.ok(saved.data.settings.hasDiscordInquiryUrl && !JSON.stringify(saved.data).includes('abc_DEF'));
  assert.equal(app.locals.notifier.conf().discordUrl, HOOK);
  const ask = { kind: '배송', name: '김 @everyone', phone: '010-9876-5432', email: 'q@test.kr', message: '010-9876-5432로 전화 주세요. q@test.kr', agree: true };
  posts = [];
  assert.equal((await call('/api/inquiries', ask)).status, 200);
  await until(() => posts.length === 1);
  assert.equal(posts[0].url, Q); assert.deepEqual(posts[0].body.allowed_mentions, { parse: [] });
  assert.ok(!/9876|q@test/.test(JSON.stringify(posts[0].body)));
  const join = email => call('/api/signup', { email, password: 'abcd1234!', name: '새회원', phone: '01022223333', agreeTerms: true, agreePrivacy: true, agreeAge: true });
  posts = []; discordFail = '끊김';
  assert.equal((await join('new1@test.kr')).status, 200);
  const last = () => db.prepare("SELECT * FROM notifications WHERE kind = 'signup' ORDER BY id DESC").get();
  await until(() => last()?.error);
  assert.equal(posts[0].url, S); assert.ok(!/new1@|2222/.test(JSON.stringify(posts[0].body)));
  discordFail = null; await call(`/api/admin/notify/${last().id}/retry`, {}, { cookie }); assert.ok(last().sent);
  db.prepare("DELETE FROM member_sessions").run(); db.prepare("DELETE FROM members WHERE email = 'new1@test.kr'").run(); assert.equal(last(), undefined); // 탈퇴하면 기록도 지워짐
  await put({ discordInquiry: false }); posts = [];
  await call('/api/inquiries', ask); await app.locals.notifier.flush(); assert.equal(posts.length, 0); // 끄면 안 감
  for (const [channel, url] of [['discordInquiry', Q], ['discordSignup', S]]) { await call('/api/admin/notify/test', { channel }, { cookie }); assert.equal(posts.at(-1).url, url); }
});

test('예전 알림 표를 새 모양으로 옮기고, .env 주소는 저장 전까지만 씀', () => {
  const d = mkdtempSync(join(tmpdir(), 'shop-old-'));
  let db = openDb(d);
  db.exec(`DROP TABLE notifications; CREATE TABLE notifications (id INTEGER PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, kind TEXT NOT NULL, created INTEGER NOT NULL,
    tries INTEGER NOT NULL DEFAULT 0, round INTEGER NOT NULL DEFAULT 0, next INTEGER, sent INTEGER, error TEXT, UNIQUE (order_id, kind));
    INSERT INTO orders (id, created, name, phone, email, method, zip, addr1, addr2, memo, items_total, shipping_fee, amount) VALUES ('o1', 1, '', '', '', '', '', '', '', '', 0, 0, 0);
    INSERT INTO notifications (order_id, kind, created, sent) VALUES ('o1', 'discord', 1, 2);`);
  db.close(); db = openDb(d); db.close(); db = openDb(d);
  assert.deepEqual({ ...db.prepare('SELECT order_id, inquiry_id, sent FROM notifications').get() }, { order_id: 'o1', inquiry_id: null, sent: 2 });
  const n = createNotifier(db, { defaults: { discordUrl: HOOK } });
  assert.equal(n.conf().discordUrl, HOOK);
  db.saveSetting('notify', cleanNotify({ clear: ['discordUrl'] }, n.conf())); assert.equal(n.conf().discordUrl, '');
  db.close(); rmSync(d, { recursive: true });
});

test('정리: 30일 지난 결제 전 자료만 삭제', async () => {
  const n = () => app.locals.db.prepare("SELECT (SELECT count(*) FROM orders WHERE pay_status='ready') r, (SELECT count(*) FROM orders WHERE pay_status!='ready') k").get();
  const before = n(); assert.ok(before.r > 0);
  await cleanup(app.locals.db, dataDir);
  assert.deepEqual({ ...n() }, { ...before });
  await cleanup(app.locals.db, dataDir, Date.now() + 31 * 86_400_000);
  assert.deepEqual({ ...n() }, { r: 0, k: before.k });
  await cleanup(app.locals.db, dataDir, Date.now() + 5.1 * 365.25 * 86_400_000);
  assert.deepEqual({ ...n() }, { r: 0, k: 0 });
  assert.equal(app.locals.db.prepare('SELECT count(*) n FROM notifications').get().n, 0);
});

test('검색엔진 최적화: 제목, 노출, 등록 코드, 사이트맵', async () => {
  const cookie = await login(), html = async p => (await fetch(base + p)).text(), put = seo => call('/api/admin/settings', { seo }, { method: 'PUT', cookie });
  assert.equal((await call('/api/admin/summary')).status, 401);
  for (const [k, p] of Object.entries(PAGES)) if (p.image) assert.ok(existsSync(new URL(`../public${p.image}`, import.meta.url)), k);
  for (const p of SHARE) assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p);
  assert.match(await html('/'), /name="robots" content="noindex"/); // 켜기 전에는 모두 막음
  assert.equal((await fetch(`${base}/sitemap.xml`)).status, 404);
  assert.equal((await put({ naver: '<script>' })).status, 400);
  assert.equal((await put({ image: 'https://evil.example/x.png' })).status, 400);
  const { data } = await put({ index: true, naver: '<meta name="naver-site-verification" content="abc123def456" />', google: 'G-code_1234567', pages: { 'item-big': { title: '큰 현수막 "6m" </title><script>', description: '$& 설명' }, nope: { title: 'x' } } });
  assert.equal(data.seo.naver, 'abc123def456'); assert.deepEqual(Object.keys(data.seo.pages), ['item-big']);
  const big = await html('/product?item=big');
  assert.equal(big.match(/<title>/g).length, 1); assert.ok(!big.includes('</title><script>')); assert.ok(big.includes('content="$&#38; 설명"')); assert.ok(!/content="noindex"/.test(big));
  assert.match(big, /rel="canonical" href="https:\/\/shop\.\w+(\.kr|\.test)?\/product\?item=big"/);
  const ld = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(big)[1]); assert.ok(ld['@graph'].find(x => x['@type'] === 'Product').offers.price > 0);
  assert.match(await html('/product?item=wide'), /product\?item=big"/); // 합친 제품은 대표 주소로
  const home = await html('/'); assert.match(home, /naver-site-verification" content="abc123def456"/); assert.match(home, /google-site-verification" content="G-code_1234567"/);
  for (const p of ['/cart', '/login', '/admin', '/category?q=a', '/product?item=nope']) assert.match(await html(p), /content="noindex"/, p);
  const map = await (await fetch(`${base}/sitemap.xml`)).text(); assert.equal(map.match(/<loc>/g).length, Object.keys(PAGES).length); assert.match(await html('/robots.txt'), /Sitemap: /);
});

test('site.json: 고친 값만 담고, 잘못된 값은 무시하고, 새 서버의 시작값으로 씀', () => {
  const a = basic(); a.catalog[0].base = 6100; a.catalog[0].join.perM2 = 7000; a.shop.courier = '한진택배'; a.seo.index = true;
  const d = diff(a, basic()); assert.equal(count(d), 4); assert.deepEqual(d.products, { banner: { base: 6100, join: 7000 } });
  assert.deepEqual(apply(basic(), JSON.parse(JSON.stringify(d))), a); assert.equal(count(diff(basic(), basic())), 0);
  assert.deepEqual(apply(basic(), { products: { banner: { base: -1, min: '9' }, x: { base: 1 } }, shop: { shippingFee: 'a' }, seo: { naver: '<' } }), basic());
  for (const x of [null, [], 'a', { products: null, shop: 1, seo: [] }]) assert.deepEqual(apply(basic(), x), basic());
  const dir = mkdtempSync(join(tmpdir(), 'shop-')); writeFileSync(join(dir, 'site.json'), JSON.stringify(d));
  const db = openDb(dir); assert.equal(db.setting('catalog')[0].base, 6100); assert.equal(db.setting('shop').courier, '한진택배'); db.close(); rmSync(dir, { recursive: true });
});

test('관리자 홈 숫자: 한국 시간 기준, 결제 끝난 주문만', () => {
  const now = Date.parse('2027-01-01T01:00:00+09:00'), o = (t, amount, pay_status = 'paid', work_status = 'received') => ({ created: Date.parse(t), amount, pay_status, work_status });
  const s = summarize([o('2027-01-01T00:10:00+09:00', 100), o('2026-12-31T23:50:00+09:00', 1000), o('2027-01-01T00:20:00+09:00', 5, 'canceled'), o('2027-01-01T00:20:00+09:00', 7, 'waiting')], 2, now);
  assert.deepEqual(s, { today: { count: 1, amount: 100 }, month: { count: 1, amount: 100 }, work: { received: 2 }, waiting: 1, inquiries: 2 });
});

test('판매를 끝낸 상품과 소재: 진열과 새 도안에서 빠지고, 저장된 단가는 이어 씀', async () => {
  for (const i of ITEMS) { const p = defaultCatalog.find(x => x.id === i.product); assert.equal(ended(p, { ...defaultOptions(p), ...i.options }), undefined, i.id); }
  for (const c of CATS.filter(x => x.groups)) assert.deepEqual(c.groups.flatMap(g => g.ids).sort(), TYPES.filter(i => i.cat === c.id).map(i => i.id).sort()); // 묶음에서 빠진 제품이 없어야 합니다.
  assert.ok(ITEMS.every(groupOf));
  for (const d of [{ options: { material: 'mesh', finish: 'rope' } }, { productId: 'wind', w: 700, h: 2500, options: { stand: 'std' } }]) assert.match((await call('/api/designs', design(d))).data.error, /판매하지 않습니다/);
  const dir = mkdtempSync(join(tmpdir(), 'shop-old-'));
  let db = openDb(dir); const old = db.setting('catalog'), sheet = old.find(p => p.id === 'sheet');
  sheet.name = '켈지·스티커'; sheet.options[0].choices = sheet.options[0].choices.filter(c => c.id !== 'vinyl'); sheet.options[0].choices[0].perM2 = 11111;
  db.saveSetting('catalog', old); db.close(); db = openDb(dir);
  const now = db.setting('catalog').find(p => p.id === 'sheet');
  assert.equal(now.name, '켈지·시트지'); assert.equal(now.options[0].choices[0].perM2, 11111); assert.ok(now.options[0].choices.some(c => c.id === 'vinyl'));
  db.close(); rmSync(dir, { recursive: true, force: true });
});

// ── 결제 후 디자인 ──
const spec = { productId: 'banner', w: 5000, h: 900, options: { material: 'cloth', finish: 'rope' }, item: 'banner', later: true };
async function paidLater(n = 1) {
  const items = []; for (let i = 0; i < n; i++) items.push({ designId: (await call('/api/designs', spec)).data.id, qty: 1 });
  const q = (await call('/api/quote', { items, method: 'delivery' })).data; assert.equal(q.lines[0].later, true);
  const o = (await call('/api/orders', { ...buyer, items, expectedAmount: q.amount })).data;
  assert.equal((await call('/api/orders/lookup', { orderId: o.orderId, phone: buyer.phone })).status, 404);
  confirmReply = b => [200, { ...b, totalAmount: b.amount, status: 'DONE', method: '카드' }];
  const p = (await call('/api/payments/confirm', { paymentKey: `later-${o.orderId}`, orderId: o.orderId, amount: o.amount })).data;
  return { id: p.id, key: p.key, items: p.items, at: i => `/api/room/${p.id}/${p.items[i].id}` };
}
const staff = () => { app.locals.db.prepare('INSERT OR REPLACE INTO sessions VALUES (?, ?)').run(createHash('sha256').update('a'.repeat(64)).digest('hex'), Date.now() + 1e9); return `admin=${'a'.repeat(64)}`; }; // 로그인 횟수 제한을 피해 바로 관리자로
const settle = () => Promise.all([...app.locals.aiWorking]);

test('결제 후 디자인: 열쇠가 있어야 열리고, 확정해야 제작 상태를 바꿀 수 있음', async () => {
  const o = await paidLater(2), a = o.at(0), admin = { cookie: staff() };
  assert.deepEqual(o.items.map(i => [i.todo, i.open]), [[true, true], [true, true]]);
  assert.equal((await call(`${a}?key=x`)).status, 404); assert.equal((await call(a)).status, 404);
  assert.equal((await call(`${a}/design`, { key: 'x', json: design().json, preview: design().preview })).status, 404);
  const patch = w => call(`/api/admin/orders/${o.id}`, { workStatus: w }, { method: 'PATCH', ...admin });
  assert.equal((await patch('producing')).status, 409);
  assert.equal((await call(`${a}/design`, { key: o.key })).status, 400); // 빈 도안
  // 크기나 상품을 바꿔 보내도 결제한 그대로 저장합니다.
  const r = await call(`${a}/design`, { key: o.key, ...design({ w: 9000, h: 1800, productId: 'pvc' }) }); assert.deepEqual([r.status, r.data.left, r.data.next], [200, 1, o.items[1].id]);
  const room = (await call(`${a}?key=${o.key}`)).data; assert.deepEqual([room.w, room.h, room.productId, room.todo, room.open, room.design.w], [5000, 900, 'banner', false, true, 5000]);
  assert.equal((await patch('proof')).status, 409);
  assert.equal((await call(`${o.at(1)}/design`, { key: o.key, json: design().json, preview: design().preview })).data.left, 0);
  assert.equal((await patch('proof')).status, 200);
  assert.equal((await call(`${a}/design`, { key: o.key, json: design().json, preview: design().preview })).status, 409);
  assert.ok(!JSON.stringify((await call('/api/admin/orders', undefined, admin)).data).includes(o.key));
});

test('AI 디자인: 횟수 안에서만, 실패는 세지 않고, 키는 서버 밖으로 나가지 않음', async () => {
  app.locals.db.saveSetting('ai', { ...defaultAi, more: 0 }); // 앞의 시험에서 단가를 바꿔도 횟수가 같게
  const o = await paidLater(), a = o.at(0), ask = b => call(`${a}/ai`, { key: o.key, wish: '벚꽃 배경', ...b }), look = async () => (await call(`${a}?key=${o.key}`)).data.ai;
  assert.equal((await call(`${a}/ai`, { key: 'x', wish: '벚꽃' })).status, 404); assert.equal((await ask({ wish: ' ' })).status, 400);
  assert.equal((await ask({ ref: '/uploads/../shop.db' })).status, 400); assert.equal((await ask({ from: 'none' })).status, 400);
  assert.equal(draws.length, 0); assert.equal((await look()).quota, 5);
  // 동시에 눌러도 한 장만 그립니다.
  const two = await Promise.all([ask(), ask()]); assert.deepEqual(two.map(x => x.status).sort(), [200, 409]); await settle();
  assert.equal(draws.length, 1); assert.equal(draws[0].key, 'Bearer sk-test'); assert.equal(draws[0].url, '/v1/images/generations');
  const sent = JSON.parse(draws[0].body); assert.equal(sent.size, sizeOf(5000, 900, 1e3).size); assert.match(sent.prompt, /벚꽃 배경/); assert.ok(!draws[0].body.includes(o.id) && !draws[0].body.includes('홍길동'));
  let ai = await look(); assert.deepEqual([ai.used, ai.jobs[0].status], [1, 'done']); assert.match(ai.jobs[0].url, /^\/uploads\//);
  assert.equal((await fetch(base + ai.jobs[0].url)).status, 200);
  // 만든 그림을 고치면 그 그림을 함께 보냅니다.
  await ask({ from: ai.jobs[0].id, wish: '더 밝게' }); await settle(); assert.equal(draws[1].url, '/v1/images/edits'); assert.match(draws[1].type, /multipart/);
  drawReply = async () => [400, { error: { code: 'moderation_blocked', message: 'no sk-test' } }];
  await ask(); await settle(); ai = await look(); assert.deepEqual([ai.used, ai.jobs[0].status], [2, 'failed']); assert.ok(!('detail' in ai.jobs[0]));
  drawReply = async () => [401, { error: { code: 'invalid_api_key', message: 'Incorrect API key provided: sk-abc123' } }]; await ask(); await settle();
  drawReply = drawn; for (let i = 0; i < 3; i++) { assert.equal((await ask()).status, 200); await settle(); }
  assert.equal((await look()).used, 5); assert.equal((await ask()).status, 409);
  const admin = { cookie: staff() }, item = o.items[0].id;
  assert.equal((await call(`/api/admin/orders/${o.id}/items/${item}/ai`, { add: 5 })).status, 401);
  assert.equal((await call(`/api/admin/orders/${o.id}/items/${item}/ai`, { add: 5 }, admin)).data.items[0].ai_quota, 10);
  const st = (await call('/api/admin/ai', undefined, admin)).data; assert.equal(st.month.done, 5); assert.ok(Math.abs(st.month.cost - 5 * (0.0005 + 0.03)) < 1e-9); assert.ok(!JSON.stringify(st).includes('abc123'));
  // 확정한 도안에 AI 그림을 쓸 수 있고, 하루 한도를 넘으면 멈춥니다.
  const url = (await look()).jobs.find(j => j.url).url;
  assert.equal((await call(`${a}/design`, { key: o.key, ...design({ json: { background: '#ffffff', objects: [{ type: 'Image', src: url }] } }) })).status, 200);
  assert.equal((await call('/api/admin/settings', { ai: { ...defaultAi, daily: 5 } }, { method: 'PUT', ...admin })).status, 200);
  assert.equal((await ask()).status, 503);
  assert.equal((await call('/api/admin/settings', { ai: { ...defaultAi, base: -1 } }, { method: 'PUT', ...admin })).status, 400);
  await call('/api/admin/settings', { ai: defaultAi }, { method: 'PUT', ...admin });
  // 90일 뒤에는 쓰지 않은 그림만 지웁니다.
  await cleanup(app.locals.db, dataDir, Date.now() + 91 * 86_400_000);
  assert.equal((await fetch(base + url)).status, 200); assert.equal(app.locals.db.prepare('SELECT count(*) n FROM ai_jobs WHERE url IS NOT NULL').get().n, 0);
});

test('AI 디자인: 횟수와 그림 크기 규칙', () => {
  assert.deepEqual([quotaOf(15000, defaultAi), quotaOf(50000, defaultAi), quotaOf(50000, { ...defaultAi, on: false })], [5, 10, 0]);
  for (const [w, h] of [[5000, 900], [600, 1800], [100, 100], [210, 297], [10000, 300], [40, 40]]) for (const dpi of [72, 150, 300]) {
    const r = sizeOf(w, h, dpi), [a, b] = r.size.split('x').map(Number);
    assert.ok(a % 16 === 0 && b % 16 === 0 && Math.max(a, b) / Math.min(a, b) <= 3 && a * b >= 655360 && a * b <= 2560 * 1440 && Math.max(a, b) <= 2560, `${w}x${h} ${r.size}`);
    assert.ok(r.keep.every(k => k > 0 && k <= 1));
  }
});

test('열기 전 잠금: 비밀번호가 맞아야 화면, API, 올린 파일을 볼 수 있음', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'shop-lock-')), a = createApp({ dataDir: dir, adminPassword: 'pw', payMode: 'demo', sitePassword: '비밀-1234567' }), sv = await new Promise(r => { const x = a.listen(0, () => r(x)); });
  const get = (p, pw) => fetch(`http://127.0.0.1:${sv.address().port}${p}`, { headers: pw ? { authorization: `Basic ${Buffer.from(`onle:${pw}`).toString('base64')}` } : {} }).then(r => r.status);
  try {
    assert.equal(await get('/healthz'), 200);
    for (const p of ['/', '/api/config', '/css/style.css', '/uploads/x.png', '/api/admin/orders']) assert.equal(await get(p), 401, p);
    assert.equal(await get('/', '틀림'), 401); assert.equal(await get('/', '비밀-1234567'), 200); assert.equal(await get('/api/config', '비밀-1234567'), 200);
    for (let i = 0; i < 20; i++) await get('/', '틀림'); assert.equal(await get('/', '틀림'), 429); assert.equal(await get('/', '비밀-1234567'), 200);
  } finally { sv.close(); a.locals.db.close?.(); }
});
