import express from 'express';
import multer from 'multer';
import { existsSync } from 'node:fs';
import { randomBytes, randomUUID, randomInt, timingSafeEqual, createHash } from 'node:crypto';
import { open, writeFile, rm, readFile, rename } from 'node:fs/promises';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createToss, TossError } from './toss.js';
import { createNotifier, cleanNotify, publicNotify, HOOKS } from './notify.js';
import { memberRoutes } from './members.js';
import { defaultCatalog } from './catalog.js';
import { pageVars } from './vars.js';
import { cleanDesign, cleanCatalog, cleanShop } from './validate.js';
import { cleanSeo, keyOf, metaOf, headTags, sitemap } from '../public/js/seo.js';
import { createAi, AiError } from './openai.js';
import { cleanAi, quotaOf, sizeOf, promptOf } from '../public/js/ai.js';
import { ITEMS } from '../public/js/items.js';
import { seeThrough } from '../public/js/materials.js';
import { summarize } from './summary.js';
import { priceItem, shippingFee, sizeError, resolveOptions, ended, dim } from '../public/js/pricing.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const UUID = /^[0-9a-f-]{36}$/;
const WORK = ['received', 'proof', 'producing', 'shipped', 'done'];
const FILE_EXT = ['.ai', '.pdf', '.psd', '.eps', '.svg', '.png', '.jpg', '.jpeg', '.tif', '.tiff', '.zip'];
const DAY = 86_400_000;

class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const same = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
const digits = s => String(s ?? '').replace(/\D/g, '');

function newOrderId() {
  const day = new Date(Date.now() + 9 * 3600_000).toISOString().slice(2, 10).replaceAll('-', '');
  const abc = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  return `${day}-${Array.from({ length: 10 }, () => abc[randomInt(abc.length)]).join('')}`;
}

function limiter(max, windowMs) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.until < now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    let h = hits.get(req.ip);
    if (!h || h.until < now) hits.set(req.ip, h = { n: 0, until: now + windowMs });
    if (++h.n > max) return res.status(429).json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' });
    next();
  };
}

/** cfg: { dataDir, adminPassword, payMode: 'toss'|'demo', tossClientKey, tossSecretKey, tossApiBase, secureCookie, trustProxy } */
export function createApp(cfg) {
  const db = openDb(cfg.dataDir);
  const toss = cfg.payMode === 'toss' ? createToss({ secretKey: cfg.tossSecretKey, apiBase: cfg.tossApiBase }) : null;
  const ai = cfg.ai?.apiKey ? createAi(cfg.ai) : null;
  const dir = (...p) => resolve(cfg.dataDir, ...p);
  const app = express();
  const notifier = createNotifier(db, { test: cfg.payMode !== 'toss' || /^test_/.test(cfg.tossSecretKey ?? ''), ...cfg.notify });
  app.locals.db = db; app.locals.notifier = notifier;
  app.disable('x-powered-by');
  if (cfg.trustProxy) app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
    next();
  });
  app.get('/healthz', (req, res) => { db.prepare('SELECT 1').get(); res.type('text/plain').send('ok'); });
  // 정식으로 열기 전에는 비밀번호를 아는 사람만 들어옵니다. 틀린 횟수만 셉니다.
  if (cfg.sitePassword) {
    const wrong = limiter(20, 10 * 60_000), ask = (req, res) => res.status(401).set({ 'WWW-Authenticate': 'Basic realm="Preview", charset="UTF-8"', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' }).type('text/plain').send('준비 중인 사이트입니다. 비밀번호를 입력해 주세요.');
    app.use((req, res, next) => {
      const [kind, code = ''] = (req.get('authorization') ?? '').split(' ');
      if (!/^basic$/i.test(kind)) return ask(req, res);
      if (same(Buffer.from(code, 'base64').toString('utf8').replace(/^[^:]*:/, ''), cfg.sitePassword)) { res.set('X-Robots-Tag', 'noindex'); return next(); }
      wrong(req, res, () => ask(req, res));
    });
  }
  app.use(express.json({ limit: '12mb' }));

  // ── 화면 ──────────────────────────────────────────────
  const pages = { '/': 'index', '/404': 'notfound', ...Object.fromEntries(['make', 'design', 'cart', 'checkout', 'complete', 'order', 'category', 'product', 'wish', 'login', 'signup', 'find', 'reset', 'mypage',
    'guide', 'faq', 'contact', 'notice', 'about', 'terms', 'privacy', 'admin'].map(p => [`/${p}`, p])) };
  const baseUrl = req => notifier.conf().siteUrl || `${req.protocol}://${req.get('host')}`;
  app.get('/robots.txt', (req, res) => res.type('text/plain').send(`User-agent: *\nDisallow: /api/\n${db.setting('seo').index ? `Sitemap: ${baseUrl(req)}/sitemap.xml\n` : ''}`));
  app.get('/sitemap.xml', (req, res, next) => (db.setting('seo').index ? res.type('application/xml').send(sitemap(baseUrl(req))) : next()));
  for (const [url, name] of Object.entries(pages)) {
    app.get(url, async (req, res) => {
      if (name === 'notfound') res.status(404);
      const s = db.setting('shop');
      const [page, head, header, footer] = await Promise.all([`${name}.html`, 'partials/head.html', 'partials/header.html', 'partials/footer.html']
        .map(f => readFile(join(ROOT, 'views', f), 'utf8')));
      const vars = pageVars(s);
      const parts = { head, header, footer };
      const seo = db.setting('seo'), key = keyOf(url, k => (typeof req.query[k] === 'string' ? req.query[k] : ''));
      const tags = key ? headTags(metaOf(key, seo, s), { seo, shop: s, catalog: db.setting('catalog'), base: baseUrl(req) }) : '<meta name="robots" content="noindex">';
      res.type('html').set('Cache-Control', 'no-cache').send(
        (key ? page.replace(/<title>.*?<\/title>|<meta name="description"[^>]*>/g, '') : page).replace(/<!--(head|header|footer)-->/g, (_, k) => parts[k]).replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '').replace('</head>', () => `${tags}\n</head>`));
    });
  }
  app.use(express.static(join(ROOT, 'public')));
  app.use('/fonts', express.static(join(ROOT, 'node_modules/@fontsource'), { maxAge: '30d', index: false }));
  app.use('/fonts/pretendard', express.static(join(ROOT, 'node_modules/pretendard/dist/web/variable'), { maxAge: '30d', index: false }));
  app.use('/uploads', express.static(dir('uploads'), { maxAge: '365d', immutable: true, index: false }));

  const members = memberRoutes(app, db, { limiter, onSignup: notifier.signup, secureCookie: cfg.secureCookie });

  // ── 고객 API ──────────────────────────────────────────
  const aiPublic = () => { const { on, base, over, more } = db.setting('ai'); return { on: on && !!ai, base, over, more }; };
  app.get('/api/config', (req, res) => {
    const s = db.setting('shop');
    res.json({
      catalog: db.setting('catalog'),
      shop: { name: s.name, phone: s.phone, leadTime: s.leadTime, shippingFee: s.shippingFee, freeShippingOver: s.freeShippingOver, discounts: s.discounts },
      ai: aiPublic(),
      payMode: cfg.payMode, tossClientKey: cfg.payMode === 'toss' ? cfg.tossClientKey : null,
    });
  });

  const uploadLimit = limiter(60, 10 * 60_000);
  const store = (sub, exts) => multer({
    storage: multer.diskStorage({
      destination: dir(sub),
      filename: (req, f, cb) => cb(null, randomUUID() + (sub === 'uploads' ? '.tmp' : '')),
    }),
    defParamCharset: 'utf8',
    limits: { fileSize: sub === 'uploads' ? 50 * 2 ** 20 : 300 * 2 ** 20, files: 1, fields: 5 },
    fileFilter: (req, f, cb) => exts.includes(extname(f.originalname).toLowerCase())
      ? cb(null, true) : cb(new Bad(`올릴 수 있는 형식: ${exts.map(e => e.slice(1)).join(', ')}`)),
  }).single('file');

  app.post('/api/images', uploadLimit, store('uploads', ['.png', '.jpg', '.jpeg', '.webp']), async (req, res) => {
    if (!req.file) throw new Bad('이미지를 선택해 주세요.');
    const fh = await open(req.file.path);
    const b = Buffer.alloc(12);
    await fh.read(b, 0, 12, 0);
    await fh.close();
    const ext = b.readUInt32BE(0) === 0x89504e47 ? 'png' : b.readUIntBE(0, 3) === 0xffd8ff ? 'jpg'
      : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : null;
    if (!ext) { await rm(req.file.path); throw new Bad('PNG, JPG, WEBP 이미지만 넣을 수 있습니다.'); }
    const name = req.file.filename.replace('.tmp', `.${ext}`);
    await rename(req.file.path, dir('uploads', name));
    res.json({ url: `/uploads/${name}` });
  });

  app.post('/api/files', uploadLimit, store('files', FILE_EXT), (req, res) => {
    if (!req.file) throw new Bad('파일을 선택해 주세요.');
    db.prepare('INSERT INTO files VALUES (?, ?, ?, ?)').run(req.file.filename, req.file.originalname.slice(0, 200), req.file.size, Date.now());
    res.json({ id: req.file.filename, name: req.file.originalname, size: req.file.size });
  });

  const pngOf = v => { const b = Buffer.from(String(v ?? '').replace(/^data:image\/png;base64,/, ''), 'base64'); return b.length >= 100 && b.length <= 4 * 2 ** 20 && b.readUInt32BE(0) === 0x89504e47 ? b : null; };
  const seen = id => existsSync(dir('previews', `${id}.png`));
  // 저장된 디자인은 수정되지 않습니다. 편집하면 새 디자인이 생기므로 이미 주문한 도안은 바뀌지 않습니다.
  // later: 결제한 뒤에 디자인할 상품. 크기와 옵션만 정해 두고 도안은 비워 둡니다.
  app.post('/api/designs', limiter(120, 10 * 60_000), async (req, res) => res.json({ id: await storeDesign(req, req.body ?? {}) }));
  async function storeDesign(req, { productId, w, h, options, note = '', json, fileId, preview, later = false, item, bought = false }) {
    const p = db.setting('catalog').find(x => x.id === productId);
    if (!p) throw new Bad('상품을 선택해 주세요.');
    const err = sizeError(p, w, h);
    if (err) throw new Bad(err);
    const gone = !bought && ended(p, options);
    if (gone) throw new Bad(`‘${gone}’은(는) 지금 판매하지 않습니다. 다른 것을 골라 주세요.`);
    const picked = Object.fromEntries(resolveOptions(p, options).map(o => [o.key, o.choice.id]));
    const id = randomUUID();
    let clean = null, file = null;
    if (later === true) { if (p.goods) throw new Bad('디자인이 필요 없는 상품입니다.'); }
    else if (fileId) {
      file = db.prepare('SELECT id FROM files WHERE id = ?').get(String(fileId));
      if (!file) throw new Bad('올린 파일을 찾을 수 없습니다. 다시 올려 주세요.');
      const png = pngOf(preview); if (png) await writeFile(dir('previews', `${id}.png`), png); // 미리볼 수 없는 형식이면 그림 없이 받습니다.
    } else {
      clean = cleanDesign(json);
      if (!clean.objects.length && clean.background === 'transparent') throw new Bad('빈 디자인입니다. 글자나 이미지를 넣어 주세요.');
      const png = pngOf(preview); if (!png) throw new Bad('미리보기 이미지를 만들지 못했습니다.');
      await writeFile(dir('previews', `${id}.png`), png);
    }
    db.prepare('INSERT INTO designs (id, product_id, w, h, options, note, json, file_id, created, member_id, item) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id, p.id, w, h, JSON.stringify(picked),
      String(note).slice(0, 1000), clean && JSON.stringify(clean), file?.id ?? null, Date.now(), members.current(req)?.id ?? null, ITEMS.some(i => i.id === item && i.product === p.id) ? item : null);
    return id;
  }

  const getDesign = id => {
    const d = UUID.test(id) && db.prepare('SELECT d.*, f.name file_name FROM designs d LEFT JOIN files f ON f.id = d.file_id WHERE d.id = ?').get(id);
    if (!d) throw new Bad('디자인을 찾을 수 없습니다.', 404);
    return { id: d.id, productId: d.product_id, w: d.w, h: d.h, options: JSON.parse(d.options), note: d.note, json: d.json && JSON.parse(d.json), fileId: d.file_id, fileName: d.file_name, hasPreview: seen(d.id), item: d.item };
  };
  app.get('/api/designs/:id', (req, res) => res.json(getDesign(req.params.id)));
  app.get('/api/designs/:id/preview.png', (req, res) => {
    if (!UUID.test(req.params.id)) throw new Bad('잘못된 주소입니다.', 404);
    res.sendFile(`${req.params.id}.png`, { root: dir('previews'), maxAge: '30d' });
  });

  function quote({ items, method }) {
    if (!Array.isArray(items) || !items.length) throw new Bad('장바구니가 비어 있습니다.');
    if (items.length > 50) throw new Bad('한 번에 50건까지 주문할 수 있습니다.');
    if (!['delivery', 'pickup'].includes(method)) throw new Bad('받는 방법을 선택해 주세요.');
    const catalog = db.setting('catalog'), shop = db.setting('shop');
    const lines = items.map(it => {
      const d = getDesign(String(it?.designId));
      const p = catalog.find(x => x.id === d.productId);
      if (!p) throw new Bad('판매가 끝난 상품이 있습니다.');
      const price = priceItem(p, { w: d.w, h: d.h, options: d.options, qty: it.qty }, shop);
      return { designId: d.id, productName: p.name, w: d.w, h: d.h, fileName: d.fileName, hasPreview: d.hasPreview, item: d.item, later: !d.json && !d.fileId, qty: it.qty, ...price };
    });
    const itemsTotal = lines.reduce((s, l) => s + l.total, 0);
    const fee = shippingFee(itemsTotal, method, shop);
    return { lines, itemsTotal, shippingFee: fee, amount: itemsTotal + fee };
  }
  app.post('/api/quote', (req, res) => res.json(quote(req.body ?? {})));

  app.post('/api/orders', limiter(30, 10 * 60_000), (req, res) => {
    const b = req.body ?? {};
    const t = (v, max = 100) => String(v ?? '').trim().slice(0, max);
    const o = { name: t(b.name, 50), phone: digits(b.phone), email: t(b.email), zip: t(b.zip, 10), addr1: t(b.addr1, 200), addr2: t(b.addr2, 200), memo: t(b.memo, 500) };
    if (!o.name) throw new Bad('주문자 이름을 입력해 주세요.');
    if (!/^0\d{8,10}$/.test(o.phone)) throw new Bad('연락처를 확인해 주세요.');
    if (o.email && !/^\S+@\S+\.\S+$/.test(o.email)) throw new Bad('이메일 주소를 확인해 주세요.');
    if (b.agreeTerms !== true || b.agreeCustom !== true || b.agreePrivacy !== true) throw new Bad('필수 동의 항목을 확인해 주세요.');
    const q = quote(b);
    if (b.method === 'delivery' && (!o.zip || !o.addr1)) throw new Bad('배송지 주소를 입력해 주세요.');
    if (q.amount < 100) throw new Bad('결제할 수 없는 금액입니다.');
    if (b.expectedAmount !== q.amount) throw new Bad('가격이 바뀌었습니다. 새 금액을 확인한 뒤 다시 결제해 주세요.', 409);
    const id = newOrderId();
    db.tx(() => {
      db.prepare(`INSERT INTO orders (id, created, name, phone, email, method, zip, addr1, addr2, memo, items_total, shipping_fee, amount, member_id, room_key)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, Date.now(), o.name, o.phone, o.email, b.method, o.zip, o.addr1, o.addr2, o.memo, q.itemsTotal, q.shippingFee, q.amount, members.current(req)?.id ?? null, randomBytes(24).toString('hex'));
      const conf = db.setting('ai');
      const ins = db.prepare('INSERT INTO order_items (order_id, design_id, product_name, option_text, qty, unit, rate, total, design_at, ai_quota, late) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
      for (const l of q.lines) ins.run(id, l.designId, l.productName, l.optionText, l.qty, l.unit, l.rate, l.total, l.later ? null : Date.now(), l.later ? quotaOf(l.total, conf) : 0, l.later ? 1 : 0);
    });
    const name = `${q.lines[0].productName} ${dim(q.lines[0].w, q.lines[0].h)}`.trim() + (q.lines.length > 1 ? ` 외 ${q.lines.length - 1}건` : '');
    res.json({ orderId: id, orderName: name, amount: q.amount });
  });

  const orderRow = id => db.prepare('SELECT * FROM orders WHERE id = ?').get(String(id ?? ''));
  const orderItems = id => db.prepare(`SELECT i.*, d.product_id, d.w, d.h, d.note, d.options, d.file_id, d.item, (SELECT count(*) FROM ai_jobs j WHERE j.order_item_id = i.id AND j.status != 'failed') ai_used, f.name file_name, f.size file_size
    FROM order_items i JOIN designs d ON d.id = i.design_id LEFT JOIN files f ON f.id = d.file_id WHERE i.order_id = ? ORDER BY i.id`).all(id).map(i => ({ ...i, hasPreview: seen(i.design_id) }));
  const canEdit = (o, i) => o.pay_status === 'paid' && o.work_status === 'received' && (i.design_at === null || !!i.late); // 제작 준비를 시작하면 도안을 바꿀 수 없습니다.
  const publicOrder = o => ({
    id: o.id, created: o.created, name: o.name, method: o.method, address: [o.addr1, o.addr2].filter(Boolean).join(' '),
    itemsTotal: o.items_total, shippingFee: o.shipping_fee, amount: o.amount,
    payStatus: o.pay_status, workStatus: o.work_status, payMethod: o.pay_method, vbank: o.vbank && JSON.parse(o.vbank), tracking: o.tracking, key: o.room_key,
    items: orderItems(o.id).map(i => ({ id: i.id, item: i.item, todo: i.design_at === null, open: canEdit(o, i), designId: i.design_id, productName: i.product_name, optionText: i.option_text, w: i.w, h: i.h, qty: i.qty, total: i.total, fileName: i.file_name, hasPreview: i.hasPreview })),
  });

  function applyPayment(o, pay) {
    if (pay.orderId !== o.id || pay.totalAmount !== o.amount) throw new Bad('결제 정보가 주문과 일치하지 않습니다.');
    const status = { DONE: 'paid', WAITING_FOR_DEPOSIT: 'waiting' }[pay.status];
    if (!status) throw new Bad('결제가 완료되지 않았습니다.');
    const v = pay.virtualAccount;
    const done = db.prepare(`UPDATE orders SET pay_status = ?, payment_key = ?, pay_method = ?, pay_secret = ?, vbank = ?, paid_at = ? WHERE id = ? AND pay_status = 'ready'`)
      .run(status, pay.paymentKey, pay.method ?? '', pay.secret ?? null,
        v ? JSON.stringify({ bankCode: v.bankCode, accountNumber: v.accountNumber, dueDate: v.dueDate }) : null, status === 'paid' ? Date.now() : null, o.id);
    if (done.changes) notifier.order(o.id, status);
  }

  app.post('/api/payments/confirm', limiter(60, 10 * 60_000), async (req, res) => {
    const { paymentKey, orderId, amount } = req.body ?? {};
    const o = orderRow(orderId);
    if (!o || typeof paymentKey !== 'string' || !paymentKey || paymentKey.length > 200) throw new Bad('주문을 찾을 수 없습니다.', 404);
    if (o.pay_status !== 'ready') {
      if (!o.payment_key || !same(o.payment_key, paymentKey)) throw new Bad('이미 처리된 주문입니다. 주문 조회에서 확인해 주세요.', 409);
      return res.json(publicOrder(o));
    }
    if (amount !== o.amount) throw new Bad('결제 금액이 주문 금액과 다릅니다. 결제는 승인되지 않았습니다.');
    let pay;
    if (!toss) {
      pay = { orderId: o.id, totalAmount: o.amount, status: 'DONE', paymentKey, method: '테스트 결제' };
      if (!paymentKey.startsWith('demo')) throw new Bad('테스트 결제 정보가 올바르지 않습니다.');
    } else {
      try {
        pay = await toss.confirm({ paymentKey, orderId: o.id, amount: o.amount });
      } catch (e) {
        if (e instanceof TossError && e.code === 'ALREADY_PROCESSED_PAYMENT') pay = await toss.get(paymentKey);
        else throw e;
      }
    }
    applyPayment(o, pay);
    res.json(publicOrder(orderRow(o.id)));
  });

  // 가상계좌 입금 통보(DEPOSIT_CALLBACK). 승인 때 받은 secret과 같은 요청만 받아들입니다.
  app.post('/api/payments/webhook', (req, res) => {
    const { orderId, status, secret } = req.body ?? {};
    const o = orderRow(orderId);
    if (!o || !o.pay_secret || typeof secret !== 'string' || !same(o.pay_secret, secret)) return res.status(o ? 403 : 200).end();
    if (status === 'DONE') {
      if (db.prepare("UPDATE orders SET pay_status = 'paid', paid_at = ? WHERE id = ? AND pay_status = 'waiting'").run(Date.now(), o.id).changes) notifier.order(o.id, 'paid');
    } else if (status === 'WAITING_FOR_DEPOSIT') db.prepare("UPDATE orders SET pay_status = 'waiting', paid_at = NULL WHERE id = ? AND pay_status = 'paid'").run(o.id);
    else if (['CANCELED', 'EXPIRED'].includes(status)) db.prepare("UPDATE orders SET pay_status = 'canceled' WHERE id = ?").run(o.id);
    res.end();
  });

  app.post('/api/orders/lookup', limiter(20, 10 * 60_000), (req, res) => {
    const o = orderRow(String(req.body?.orderId ?? '').trim().toUpperCase());
    if (!o || o.pay_status === 'ready' || !same(o.phone, digits(req.body?.phone))) throw new Bad('일치하는 주문이 없습니다. 주문번호와 연락처를 확인해 주세요.', 404);
    res.json(publicOrder(o));
  });

  // ── 결제 후 디자인 ────────────────────────────────────
  // 주문번호와 연락처(또는 결제 직후)를 확인한 사람에게만 주는 열쇠(room_key)로 들어옵니다.
  const byKey = (id, key) => { const o = orderRow(id); if (!o || o.pay_status === 'ready' || !o.room_key || typeof key !== 'string' || !same(o.room_key, key)) throw new Bad('주문을 찾을 수 없습니다. 주문 조회에서 다시 들어와 주세요.', 404); return o; };
  const roomOf = (req, key) => {
    const o = byKey(req.params.order, key), i = orderItems(o.id).find(x => x.id === Number(req.params.item));
    if (!i) throw new Bad('주문한 상품을 찾을 수 없습니다.', 404);
    return [o, i];
  };
  const mustOpen = (o, i) => {
    if (o.pay_status !== 'paid') throw new Bad(o.pay_status === 'waiting' ? '입금이 확인되면 디자인할 수 있습니다.' : '취소된 주문입니다.', 409);
    if (!canEdit(o, i)) throw new Bad('제작 준비를 시작해 도안을 바꿀 수 없습니다. 급하면 전화로 알려 주세요.', 409);
  };
  const jobs = id => db.prepare('SELECT id, status, wish, url, error, created FROM ai_jobs WHERE order_item_id = ? ORDER BY created DESC, rowid DESC LIMIT 60').all(id);
  const roomView = (o, i) => ({
    orderId: o.id, itemId: i.id, payStatus: o.pay_status, open: canEdit(o, i), todo: i.design_at === null, productId: i.product_id, productName: i.product_name, optionText: i.option_text, w: i.w, h: i.h, options: JSON.parse(i.options), qty: i.qty, item: i.item,
    design: i.design_at === null ? null : getDesign(i.design_id), ai: { on: aiPublic().on && i.ai_quota > 0, quota: i.ai_quota, used: i.ai_used, jobs: jobs(i.id) },
    others: orderItems(o.id).filter(x => x.id !== i.id && x.design_at === null).length,
  });
  app.get('/api/room/:order', limiter(120, 10 * 60_000), (req, res) => res.json(publicOrder(byKey(req.params.order, req.query.key))));
  app.get('/api/room/:order/:item', (req, res) => res.json(roomView(...roomOf(req, req.query.key))));
  app.post('/api/room/:order/:item/design', limiter(60, 10 * 60_000), async (req, res) => {
    const b = req.body ?? {}, [o, i] = roomOf(req, b.key); mustOpen(o, i);
    // 크기와 옵션은 결제한 그대로 씁니다. 판매가 끝난 옵션이어도 이미 결제한 주문은 받습니다.
    const id = await storeDesign(req, { productId: i.product_id, w: i.w, h: i.h, options: JSON.parse(i.options), note: b.note, json: b.json, fileId: b.fileId, preview: b.preview, item: i.item, bought: true });
    mustOpen(...roomOf(req, b.key)); // 저장하는 사이 제작이 시작됐을 수 있습니다.
    db.prepare('UPDATE order_items SET design_id = ?, design_at = ? WHERE id = ?').run(id, Date.now(), i.id);
    const left = orderItems(o.id).filter(x => x.design_at === null);
    if (!left.length) notifier.designed(o.id);
    res.json({ left: left.length, next: left[0]?.id ?? null });
  });

  const UP = /^\/uploads\/([0-9a-f-]{36}\.(png|jpg|webp))$/, TYPE = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
  const today = () => Math.floor((Date.now() + 9 * 3600_000) / DAY) * DAY - 9 * 3600_000;
  const working = new Set(); app.locals.aiWorking = working;
  app.post('/api/room/:order/:item/ai', limiter(30, 10 * 60_000), async (req, res) => {
    const b = req.body ?? {}, [o, i] = roomOf(req, b.key), conf = db.setting('ai'); mustOpen(o, i);
    if (!ai || !conf.on) throw new Bad('지금은 AI 디자인을 쓸 수 없습니다.', 503);
    const wish = String(b.wish ?? '').trim().slice(0, 1000), mood = String(b.mood ?? '').trim().slice(0, 50);
    if (wish.length < 2) throw new Bad('어떤 그림을 원하는지 적어 주세요.');
    const from = b.from ? db.prepare("SELECT url FROM ai_jobs WHERE id = ? AND order_item_id = ? AND status = 'done'").get(String(b.from), i.id) : null;
    if (b.from && !from) throw new Bad('고칠 그림을 찾을 수 없습니다.');
    const files = [from?.url, b.ref].filter(Boolean).map(u => UP.exec(String(u)));
    if (files.includes(null)) throw new Bad('참고 사진을 다시 올려 주세요.');
    const images = await Promise.all(files.map(async m => ({ data: await readFile(dir('uploads', m[1])).catch(() => { throw new Bad('사진을 찾을 수 없습니다. 다시 올려 주세요.'); }), type: TYPE[m[2]] })));
    if (images.some(x => x.data.length > 20 * 2 ** 20)) throw new Bad('참고 사진은 20MB까지 쓸 수 있습니다.');
    // 여기부터 기록까지는 끊기지 않고 이어지므로 동시에 눌러도 횟수를 넘지 않습니다.
    const now = db.prepare("SELECT count(*) n, coalesce(sum(status = 'pending'), 0) busy FROM ai_jobs WHERE order_item_id = ? AND status != 'failed'").get(i.id);
    const { ai_quota } = db.prepare('SELECT ai_quota FROM order_items WHERE id = ?').get(i.id);
    if (now.busy) throw new Bad('지금 만들고 있는 그림이 있습니다. 끝난 뒤 다시 눌러 주세요.', 409);
    if (now.n >= ai_quota) throw new Bad('제공한 횟수를 모두 썼습니다. 만든 그림으로 디자인하거나 문의해 주세요.', 409);
    if (db.prepare("SELECT count(*) n FROM ai_jobs WHERE created >= ? AND status != 'failed'").get(today()).n >= conf.daily) throw new Bad('오늘 준비한 AI 디자인이 모두 쓰였습니다. 내일 다시 이용하거나 직접 디자인해 주세요.', 503);
    const id = randomUUID(), options = JSON.parse(i.options), p = db.setting('catalog').find(x => x.id === i.product_id), clear = seeThrough(p.id, options), { size, keep } = sizeOf(i.w, i.h, p.minDpi);
    db.prepare('INSERT INTO ai_jobs (id, order_item_id, created, wish) VALUES (?,?,?,?)').run(id, i.id, Date.now(), wish);
    // 1~2분 걸리므로 먼저 답하고, 화면은 GET /api/room으로 결과를 확인합니다.
    const work = (async () => {
      try {
        const r = await ai.draw({ prompt: promptOf({ product: p.name, w: i.w, h: i.h, wish, mood, clear, keep, fix: !!from, ref: !!b.ref }), size, quality: conf.quality, clear, images, who: createHash('sha256').update(`order:${o.id}`).digest('hex') });
        await writeFile(dir('uploads', `${id}.${r.ext}`), r.img);
        db.prepare("UPDATE ai_jobs SET status = 'done', url = ?, cost = ? WHERE id = ?").run(`/uploads/${id}.${r.ext}`, r.cost, id);
      } catch (e) {
        console.error('[AI 디자인 실패]', o.id, e.detail || e.message);
        db.prepare("UPDATE ai_jobs SET status = 'failed', error = ?, detail = ? WHERE id = ?").run(e instanceof AiError ? e.message : '그림을 만들지 못했습니다. 다시 시도해 주세요.', String(e.detail || e.message).slice(0, 300), id);
      }
    })().catch(e => console.error('[AI 디자인 기록 실패]', e)).finally(() => working.delete(work));
    working.add(work);
    res.json(roomView(...roomOf(req, b.key)));
  });

  app.get('/api/my/orders', (req, res) => res.json(db.prepare("SELECT * FROM orders WHERE member_id = ? AND pay_status != 'ready' ORDER BY created DESC LIMIT 200").all(members.need(req).id).map(publicOrder)));
  app.get('/api/my/designs', (req, res) => {
    const names = Object.fromEntries(db.setting('catalog').map(p => [p.id, p.name]));
    res.json(db.prepare('SELECT d.*, f.name file_name FROM designs d LEFT JOIN files f ON f.id = d.file_id WHERE d.member_id = ? AND (d.json IS NOT NULL OR d.file_id IS NOT NULL) ORDER BY d.created DESC LIMIT 60').all(members.need(req).id)
      .map(d => ({ designId: d.id, productName: names[d.product_id] ?? d.product_id, w: d.w, h: d.h, fileName: d.file_name, hasPreview: seen(d.id), created: d.created })));
  });

  app.get('/api/notices', (req, res) => res.json(db.prepare('SELECT * FROM notices ORDER BY created DESC, id DESC LIMIT 200').all()));
  app.post('/api/inquiries', limiter(5, 10 * 60_000), (req, res) => {
    const b = req.body ?? {}, t = (v, max) => String(v ?? '').trim().slice(0, max);
    const q = { kind: t(b.kind, 30), name: t(b.name, 50), phone: digits(b.phone), email: t(b.email, 100), message: t(b.message, 3000) };
    if (!q.name) throw new Bad('이름을 입력해 주세요.');
    if (!/^0\d{8,10}$/.test(q.phone)) throw new Bad('연락처를 확인해 주세요.');
    if (q.email && !/^\S+@\S+\.\S+$/.test(q.email)) throw new Bad('이메일 주소를 확인해 주세요.');
    if (q.message.length < 5) throw new Bad('문의 내용을 입력해 주세요.');
    if (b.agree !== true) throw new Bad('개인정보 수집에 동의해 주세요.');
    notifier.inquiry(db.prepare('INSERT INTO inquiries (created, kind, name, phone, email, message) VALUES (?,?,?,?,?,?)').run(Date.now(), q.kind, q.name, q.phone, q.email, q.message).lastInsertRowid);
    res.json({ ok: true });
  });

  // ── 관리자 API ────────────────────────────────────────
  const cookie = req => /(?:^|;\s*)admin=([0-9a-f]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const tokenHash = t => createHash('sha256').update(t).digest('hex');
  app.post('/api/admin/login', limiter(10, 10 * 60_000), (req, res) => {
    if (!same(req.body?.password ?? '', cfg.adminPassword)) throw new Bad('비밀번호가 맞지 않습니다.', 401);
    const t = randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions VALUES (?, ?)').run(tokenHash(t), Date.now() + 7 * DAY);
    res.cookie('admin', t, { httpOnly: true, sameSite: 'strict', secure: !!cfg.secureCookie, maxAge: 7 * DAY });
    res.json({ ok: true });
  });
  const admin = express.Router();
  app.use('/api/admin', admin);
  admin.use((req, res, next) => {
    const t = cookie(req);
    if (!t || !db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires > ?').get(tokenHash(t), Date.now())) throw new Bad('로그인이 필요합니다.', 401);
    next();
  });
  admin.post('/logout', (req, res) => {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(tokenHash(cookie(req)));
    res.clearCookie('admin').json({ ok: true });
  });
  admin.get('/orders', (req, res) => {
    res.json(db.prepare(`SELECT o.id, o.created, o.name, o.phone, o.method, o.amount, o.pay_status, o.work_status,
      (SELECT count(*) FROM order_items WHERE order_id = o.id AND design_at IS NULL) todo,
      (SELECT group_concat(product_name || ' ' || qty || '개', ', ') FROM order_items WHERE order_id = o.id) summary
      FROM orders o WHERE ? OR o.pay_status != 'ready' ORDER BY o.created DESC LIMIT 500`).all(req.query.all === '1' ? 1 : 0));
  });
  const fullOrder = id => {
    const o = orderRow(id);
    if (!o) throw new Bad('주문을 찾을 수 없습니다.', 404);
    const { pay_secret, room_key, ...rest } = o;
    return { ...rest, vbank: o.vbank && JSON.parse(o.vbank), items: orderItems(o.id).map(i => ({ ...i, todo: i.design_at === null, room: canEdit(o, i) ? `/design?order=${o.id}&item=${i.id}&key=${o.room_key}` : '' })) };
  };
  admin.get('/orders/:id', (req, res) => res.json(fullOrder(req.params.id)));
  admin.patch('/orders/:id', (req, res) => {
    const now = fullOrder(req.params.id);
    const { workStatus, tracking, adminMemo } = req.body ?? {};
    if (!WORK.includes(workStatus)) throw new Bad('제작 상태를 선택해 주세요.');
    if (workStatus !== 'received' && now.items.some(i => i.todo)) throw new Bad('손님이 아직 디자인하지 않은 상품이 있습니다. 도안을 받은 뒤 상태를 바꿔 주세요.', 409);
    db.prepare('UPDATE orders SET work_status = ?, tracking = ?, admin_memo = ? WHERE id = ?')
      .run(workStatus, String(tracking ?? '').slice(0, 100), String(adminMemo ?? '').slice(0, 2000), req.params.id);
    res.json(fullOrder(req.params.id));
  });
  admin.post('/orders/:id/refund', async (req, res) => {
    const o = orderRow(req.params.id);
    if (!o || o.pay_status !== 'paid') throw new Bad('결제 완료된 주문만 환불할 수 있습니다.');
    if (o.vbank) throw new Bad('가상계좌 주문은 고객 환불 계좌가 필요합니다. 토스페이먼츠 상점관리자에서 환불해 주세요.');
    const reason = String(req.body?.reason ?? '').trim().slice(0, 200);
    if (!reason) throw new Bad('환불 사유를 입력해 주세요.');
    if (!o.payment_key.startsWith('demo')) {
      if (!toss) throw new Bad('결제 키가 설정되지 않아 환불할 수 없습니다.');
      const r = await toss.cancel(o.payment_key, reason);
      if (r.status !== 'CANCELED') throw new Bad('환불이 완료되지 않았습니다. 토스페이먼츠 상점관리자에서 확인해 주세요.', 502);
    }
    db.prepare("UPDATE orders SET pay_status = 'canceled' WHERE id = ?").run(o.id);
    res.json(fullOrder(o.id));
  });
  // 횟수를 더 줍니다(전화로 부탁받았을 때).
  admin.post('/orders/:id/items/:item/ai', (req, res) => {
    const n = req.body?.add; if (!Number.isInteger(n) || n < 1 || n > 20) throw new Bad('더 줄 횟수를 확인해 주세요.');
    if (!db.prepare('UPDATE order_items SET ai_quota = ai_quota + ? WHERE id = ? AND order_id = ?').run(n, Number(req.params.item) || 0, req.params.id).changes) throw new Bad('주문한 상품을 찾을 수 없습니다.', 404);
    res.json(fullOrder(req.params.id));
  });
  admin.get('/ai', (req, res) => {
    const d = new Date(Date.now() + 9 * 3600_000), month = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 9 * 3600_000;
    const sum = t => db.prepare("SELECT coalesce(sum(status = 'done'), 0) done, coalesce(sum(status = 'failed'), 0) failed, coalesce(sum(cost), 0) cost, count(DISTINCT CASE WHEN status = 'done' THEN order_item_id END) items FROM ai_jobs WHERE created >= ?").get(t);
    res.json({ ready: !!ai, model: ai?.model ?? '', today: sum(today()), month: sum(month), errors: db.prepare("SELECT j.created, j.detail, i.order_id FROM ai_jobs j JOIN order_items i ON i.id = j.order_item_id WHERE j.status = 'failed' ORDER BY j.created DESC LIMIT 5").all() });
  });
  admin.post('/ai/test', limiter(20, 10 * 60_000), async (req, res) => {
    if (!ai) throw new Bad('서버의 .env 파일에 OPENAI_API_KEY를 먼저 넣어 주세요.');
    try { await ai.check(); } catch (e) { throw new Bad(`연결하지 못했습니다. ${e.detail || e.message}`, 502); }
    res.json({ ok: true });
  });
  members.admin(admin);
  admin.get('/inquiries', (req, res) => res.json(db.prepare('SELECT * FROM inquiries ORDER BY created DESC LIMIT 300').all()));
  admin.patch('/inquiries/:id', (req, res) => {
    db.prepare('UPDATE inquiries SET done = ? WHERE id = ?').run(req.body?.done ? 1 : 0, Number(req.params.id) || 0);
    res.json({ ok: true });
  });
  admin.post('/notices', (req, res) => {
    const title = String(req.body?.title ?? '').trim().slice(0, 200), body = String(req.body?.body ?? '').trim().slice(0, 10000);
    if (!title || !body) throw new Bad('제목과 내용을 입력해 주세요.');
    db.prepare('INSERT INTO notices (created, title, body) VALUES (?,?,?)').run(Date.now(), title, body);
    res.json({ ok: true });
  });
  admin.delete('/notices/:id', (req, res) => {
    db.prepare('DELETE FROM notices WHERE id = ?').run(Number(req.params.id) || 0);
    res.json({ ok: true });
  });
  admin.get('/files/:id', (req, res) => {
    const f = db.prepare('SELECT * FROM files WHERE id = ?').get(req.params.id);
    if (!f) throw new Bad('파일을 찾을 수 없습니다.', 404);
    res.download(f.id, f.name, { root: dir('files'), headers: { 'Content-Type': 'application/octet-stream' } });
  });
  const allSettings = req => ({ catalog: db.setting('catalog'), shop: db.setting('shop'), seo: db.setting('seo'), ai: db.setting('ai'), siteUrl: baseUrl(req), market: defaultCatalog });
  admin.get('/settings', (req, res) => res.json(allSettings(req)));
  admin.get('/summary', (req, res) => res.json({ temp: !!cfg.temp, ...summarize(db.prepare("SELECT created, amount, pay_status, work_status, (SELECT count(*) FROM order_items WHERE order_id = orders.id AND design_at IS NULL) todo FROM orders WHERE pay_status != 'ready'").all(), db.prepare('SELECT COUNT(*) n FROM inquiries WHERE done = 0').get().n) }));
  admin.put('/settings', (req, res) => {
    if (req.body?.catalog) db.saveSetting('catalog', cleanCatalog(req.body.catalog, db.setting('catalog')));
    if (req.body?.shop) db.saveSetting('shop', cleanShop(req.body.shop));
    if (req.body?.seo) db.saveSetting('seo', cleanSeo(req.body.seo));
    if (req.body?.ai) db.saveSetting('ai', cleanAi(req.body.ai));
    res.json(allSettings(req));
  });

  admin.get('/notify', (req, res) => res.json({ settings: publicNotify(notifier.conf()), shopEmail: db.setting('shop').email, log: notifier.list() }));
  admin.put('/notify', (req, res) => {
    db.saveSetting('notify', cleanNotify(req.body, notifier.conf()));
    res.json({ settings: publicNotify(notifier.conf()) });
  });
  admin.post('/notify/test', limiter(20, 10 * 60_000), async (req, res) => {
    try { await notifier.test(Object.hasOwn(HOOKS, req.body?.channel) ? req.body.channel : 'mail'); }
    catch (e) { throw new Bad(`보내지 못했습니다. ${e.message}`, 502); }
    res.json({ ok: true });
  });
  admin.post('/notify/:id/retry', async (req, res) => {
    await notifier.retry(Number(req.params.id) || 0);
    res.json({ log: notifier.list() });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: '없는 주소입니다.' }));
  app.get('/products', (req, res) => res.redirect('/category'));
  app.use((req, res) => res.redirect('/404'));
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof TossError) {
      console.error('[결제사 오류]', err.status, err.code, err.message);
      return res.status(402).json({ error: err.message, code: err.code });
    }
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? '파일이 너무 큽니다. (이미지 50MB, 완성 파일 300MB까지)' : '업로드하지 못했습니다.' });
    }
    // 안내 문구로 만든 오류만 그대로 보여 주고, 라이브러리·시스템 오류의 내용은 숨깁니다.
    const ours = err instanceof Bad || (err.constructor === Error && !err.code);
    const status = err.status ?? (ours ? 400 : 500);
    if (status >= 500) console.error(err);
    const generic = status === 404 ? '찾을 수 없습니다.' : status < 500 ? '요청을 처리하지 못했습니다.' : '서버에서 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    res.status(status).json({ error: ours ? err.message : generic });
  });

  return app;
}
