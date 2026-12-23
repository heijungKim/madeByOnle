import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../src/app.js';
import { ITEMS, price } from '../public/js/items.js';
import { cleanup } from '../src/cleanup.js';
import { priceItem } from '../public/js/pricing.js';
import { defaultCatalog, defaultShop } from '../src/catalog.js';

const PNG = Buffer.concat([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'), Buffer.alloc(100)]);
const dataDir = mkdtempSync(join(tmpdir(), 'shop-'));
let base, server, mock, app, calls = [], confirmReply;

before(async () => {
  mock = createServer(async (req, res) => {
    let b = ''; for await (const c of req) b += c;
    calls.push({ url: req.url, headers: req.headers, body: b && JSON.parse(b) });
    const [status, json] = req.url.endsWith('/cancel') ? [200, { status: 'CANCELED' }] : confirmReply(b && JSON.parse(b));
    res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(json));
  }).listen(0);
  app = createApp({ dataDir, adminPassword: 'pw', payMode: 'toss', tossClientKey: 'ck', tossSecretKey: 'sk', tossApiBase: `http://127.0.0.1:${mock.address().port}` });
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); mock.close(); rmSync(dataDir, { recursive: true }); });

const call = async (path, body, { method, cookie } = {}) => {
  const r = await fetch(base + path, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) }, body: body && JSON.stringify(body) });
  const t = await r.text();
  return { status: r.status, data: t ? JSON.parse(t) : null, headers: r.headers };
};
const text = { type: 'IText', text: '안녕', fontFamily: 'Jua', fontWeight: 400, fontSize: 100, fill: '#000000' };
const design = (o = {}) => ({ productId: 'banner', w: 5000, h: 900, options: { material: 'cloth', finish: 'rope' }, json: { background: '#ffffff', objects: [text] }, preview: 'data:image/png;base64,' + PNG.toString('base64'), ...o });
const buyer = { method: 'delivery', name: '홍길동', phone: '010-1234-5678', email: '', zip: '34000', addr1: '대전 어딘가', addr2: '', memo: '', agreeTerms: true, agreeCustom: true, agreePrivacy: true };
async function newOrder() {
  const d = await call('/api/designs', design());
  assert.equal(d.status, 200);
  const items = [{ designId: d.data.id, qty: 1 }];
  const q = await call('/api/quote', { items, method: 'delivery' });
  const o = await call('/api/orders', { ...buyer, items, expectedAmount: q.data.amount });
  assert.equal(o.status, 200, JSON.stringify(o.data));
  return { ...o.data, items, designId: d.data.id };
}
const login = async () => (await call('/api/admin/login', { password: 'pw' })).headers.get('set-cookie').split(';')[0];

test('가격 계산: 면적, 최저가, 추가금, 수량 할인', () => {
  const p = id => defaultCatalog.find(x => x.id === id);
  assert.equal(priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'rope' }, qty: 1 }, defaultShop).total, 29000); // 4.5㎡×6000 + 2000
  assert.equal(priceItem(p('banner'), { w: 1000, h: 300, options: { material: 'cloth', finish: 'cut' }, qty: 1 }, defaultShop).total, 10000); // 최저가
  assert.equal(priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'cut' }, qty: 10 }, defaultShop).total, 256500); // 270000의 95%
  assert.throws(() => priceItem(p('banner'), { w: 5000, h: 1900, options: { material: 'cloth', finish: 'cut' }, qty: 1 }, defaultShop));
  assert.throws(() => priceItem(p('banner'), { w: 5000, h: 900, options: {}, qty: 1 }, defaultShop));
  for (const qty of [0, -1, 1.5, '2', 1001]) assert.throws(() => priceItem(p('banner'), { w: 5000, h: 900, options: { material: 'cloth', finish: 'cut' }, qty }, defaultShop));
});

test('주문 → 승인 → 조회, 다시 확인해도 한 번만 승인', async () => {
  const o = await newOrder();
  assert.equal(o.amount, 33000);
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
  assert.equal((await call('/api/designs', design({ fileId: f.data.id }))).status, 200);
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
  assert.equal(q.data.itemsTotal, 11000);
  const o = await call('/api/orders', { ...buyer, items, expectedAmount: q.data.amount });
  assert.equal(o.data.orderName, '다보');
});

test('진열 상품은 모두 상품 설정으로 가격이 계산됨', () => {
  for (const i of ITEMS) assert.ok(price(i, defaultCatalog, defaultShop) > 0, i.id);
  assert.equal(new Set(ITEMS.map(i => i.id)).size, ITEMS.length);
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

test('정리: 30일 지난 결제 전 자료만 삭제', async () => {
  const n = () => app.locals.db.prepare("SELECT (SELECT count(*) FROM orders WHERE pay_status='ready') r, (SELECT count(*) FROM orders WHERE pay_status!='ready') k").get();
  const before = n(); assert.ok(before.r > 0);
  await cleanup(app.locals.db, dataDir);
  assert.deepEqual({ ...n() }, { ...before });
  await cleanup(app.locals.db, dataDir, Date.now() + 31 * 86_400_000);
  assert.deepEqual({ ...n() }, { r: 0, k: before.k });
  await cleanup(app.locals.db, dataDir, Date.now() + 5.1 * 365.25 * 86_400_000);
  assert.deepEqual({ ...n() }, { r: 0, k: 0 });
});
