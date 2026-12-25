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
  app.get('/api/config', (req, res) => {
    const s = db.setting('shop');
    res.json({
      catalog: db.setting('catalog'),
      shop: { name: s.name, phone: s.phone, leadTime: s.leadTime, shippingFee: s.shippingFee, freeShippingOver: s.freeShippingOver, discounts: s.discounts },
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
  app.post('/api/designs', limiter(120, 10 * 60_000), async (req, res) => {
    const { productId, w, h, options, note = '', json, fileId, preview } = req.body ?? {};
    const p = db.setting('catalog').find(x => x.id === productId);
    if (!p) throw new Bad('상품을 선택해 주세요.');
    const err = sizeError(p, w, h);
    if (err) throw new Bad(err);
    const gone = ended(p, options);
    if (gone) throw new Bad(`‘${gone}’은(는) 지금 판매하지 않습니다. 다른 것을 골라 주세요.`);
    const picked = Object.fromEntries(resolveOptions(p, options).map(o => [o.key, o.choice.id]));
    const id = randomUUID();
    let clean = null, file = null;
    if (fileId) {
      file = db.prepare('SELECT id FROM files WHERE id = ?').get(String(fileId));
      if (!file) throw new Bad('올린 파일을 찾을 수 없습니다. 다시 올려 주세요.');
      const png = pngOf(preview); if (png) await writeFile(dir('previews', `${id}.png`), png); // 미리볼 수 없는 형식이면 그림 없이 받습니다.
    } else {
      clean = cleanDesign(json);
      if (!clean.objects.length && clean.background === 'transparent') throw new Bad('빈 디자인입니다. 글자나 이미지를 넣어 주세요.');
      const png = pngOf(preview); if (!png) throw new Bad('미리보기 이미지를 만들지 못했습니다.');
      await writeFile(dir('previews', `${id}.png`), png);
    }
    db.prepare('INSERT INTO designs (id, product_id, w, h, options, note, json, file_id, created, member_id) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, p.id, w, h, JSON.stringify(picked),
      String(note).slice(0, 1000), clean && JSON.stringify(clean), file?.id ?? null, Date.now(), members.current(req)?.id ?? null);
    res.json({ id });
  });

  const getDesign = id => {
    const d = UUID.test(id) && db.prepare('SELECT d.*, f.name file_name FROM designs d LEFT JOIN files f ON f.id = d.file_id WHERE d.id = ?').get(id);
    if (!d) throw new Bad('디자인을 찾을 수 없습니다.', 404);
    return { id: d.id, productId: d.product_id, w: d.w, h: d.h, options: JSON.parse(d.options), note: d.note, json: d.json && JSON.parse(d.json), fileId: d.file_id, fileName: d.file_name, hasPreview: seen(d.id) };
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
      return { designId: d.id, productName: p.name, w: d.w, h: d.h, fileName: d.fileName, hasPreview: d.hasPreview, qty: it.qty, ...price };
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
      db.prepare(`INSERT INTO orders (id, created, name, phone, email, method, zip, addr1, addr2, memo, items_total, shipping_fee, amount, member_id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, Date.now(), o.name, o.phone, o.email, b.method, o.zip, o.addr1, o.addr2, o.memo, q.itemsTotal, q.shippingFee, q.amount, members.current(req)?.id ?? null);
      const ins = db.prepare('INSERT INTO order_items (order_id, design_id, product_name, option_text, qty, unit, rate, total) VALUES (?,?,?,?,?,?,?,?)');
      for (const l of q.lines) ins.run(id, l.designId, l.productName, l.optionText, l.qty, l.unit, l.rate, l.total);
    });
    const name = `${q.lines[0].productName} ${dim(q.lines[0].w, q.lines[0].h)}`.trim() + (q.lines.length > 1 ? ` 외 ${q.lines.length - 1}건` : '');
    res.json({ orderId: id, orderName: name, amount: q.amount });
  });

  const orderRow = id => db.prepare('SELECT * FROM orders WHERE id = ?').get(String(id ?? ''));
  const orderItems = id => db.prepare(`SELECT i.*, d.product_id, d.w, d.h, d.note, d.options, d.file_id, f.name file_name, f.size file_size
    FROM order_items i JOIN designs d ON d.id = i.design_id LEFT JOIN files f ON f.id = d.file_id WHERE i.order_id = ? ORDER BY i.id`).all(id).map(i => ({ ...i, hasPreview: seen(i.design_id) }));
  const publicOrder = o => ({
    id: o.id, created: o.created, name: o.name, method: o.method, address: [o.addr1, o.addr2].filter(Boolean).join(' '),
    itemsTotal: o.items_total, shippingFee: o.shipping_fee, amount: o.amount,
    payStatus: o.pay_status, workStatus: o.work_status, payMethod: o.pay_method, vbank: o.vbank && JSON.parse(o.vbank), tracking: o.tracking,
    items: orderItems(o.id).map(i => ({ designId: i.design_id, productName: i.product_name, optionText: i.option_text, w: i.w, h: i.h, qty: i.qty, total: i.total, fileName: i.file_name, hasPreview: i.hasPreview })),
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

  app.get('/api/my/orders', (req, res) => res.json(db.prepare("SELECT * FROM orders WHERE member_id = ? AND pay_status != 'ready' ORDER BY created DESC LIMIT 200").all(members.need(req).id).map(publicOrder)));
  app.get('/api/my/designs', (req, res) => {
    const names = Object.fromEntries(db.setting('catalog').map(p => [p.id, p.name]));
    res.json(db.prepare('SELECT d.*, f.name file_name FROM designs d LEFT JOIN files f ON f.id = d.file_id WHERE d.member_id = ? ORDER BY d.created DESC LIMIT 60').all(members.need(req).id)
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
      (SELECT group_concat(product_name || ' ' || qty || '개', ', ') FROM order_items WHERE order_id = o.id) summary
      FROM orders o WHERE ? OR o.pay_status != 'ready' ORDER BY o.created DESC LIMIT 500`).all(req.query.all === '1' ? 1 : 0));
  });
  const fullOrder = id => {
    const o = orderRow(id);
    if (!o) throw new Bad('주문을 찾을 수 없습니다.', 404);
    const { pay_secret, ...rest } = o;
    return { ...rest, vbank: o.vbank && JSON.parse(o.vbank), items: orderItems(o.id) };
  };
  admin.get('/orders/:id', (req, res) => res.json(fullOrder(req.params.id)));
  admin.patch('/orders/:id', (req, res) => {
    fullOrder(req.params.id);
    const { workStatus, tracking, adminMemo } = req.body ?? {};
    if (!WORK.includes(workStatus)) throw new Bad('제작 상태를 선택해 주세요.');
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
  const allSettings = req => ({ catalog: db.setting('catalog'), shop: db.setting('shop'), seo: db.setting('seo'), siteUrl: baseUrl(req), market: defaultCatalog });
  admin.get('/settings', (req, res) => res.json(allSettings(req)));
  admin.get('/summary', (req, res) => res.json(summarize(db.prepare("SELECT created, amount, pay_status, work_status FROM orders WHERE pay_status != 'ready'").all(), db.prepare('SELECT COUNT(*) n FROM inquiries WHERE done = 0').get().n)));
  admin.put('/settings', (req, res) => {
    if (req.body?.catalog) db.saveSetting('catalog', cleanCatalog(req.body.catalog, db.setting('catalog')));
    if (req.body?.shop) db.saveSetting('shop', cleanShop(req.body.shop));
    if (req.body?.seo) db.saveSetting('seo', cleanSeo(req.body.seo));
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
