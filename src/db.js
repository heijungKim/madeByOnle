import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { basic, apply, diff } from './site.js';

export function openDb(dir) {
  for (const d of ['uploads', 'files', 'previews']) mkdirSync(join(dir, d), { recursive: true });
  const db = new DatabaseSync(join(dir, 'shop.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY, product_id TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL,
      options TEXT NOT NULL, note TEXT NOT NULL, json TEXT, file_id TEXT REFERENCES files(id),
      created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY, created INTEGER NOT NULL,
      name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
      method TEXT NOT NULL, zip TEXT NOT NULL, addr1 TEXT NOT NULL, addr2 TEXT NOT NULL, memo TEXT NOT NULL,
      items_total INTEGER NOT NULL, shipping_fee INTEGER NOT NULL, amount INTEGER NOT NULL,
      pay_status TEXT NOT NULL DEFAULT 'ready',   -- ready | waiting | paid | canceled
      work_status TEXT NOT NULL DEFAULT 'received', -- received | proof | producing | shipped | done
      payment_key TEXT UNIQUE, pay_method TEXT, pay_secret TEXT, vbank TEXT, paid_at INTEGER,
      tracking TEXT NOT NULL DEFAULT '', admin_memo TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS notices (id INTEGER PRIMARY KEY, created INTEGER NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY, created INTEGER NOT NULL, kind TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
      email TEXT NOT NULL, message TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
      design_id TEXT NOT NULL REFERENCES designs(id), product_name TEXT NOT NULL, option_text TEXT NOT NULL,
      qty INTEGER NOT NULL, unit INTEGER NOT NULL, rate INTEGER NOT NULL, total INTEGER NOT NULL);
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
      zip TEXT NOT NULL DEFAULT '', addr1 TEXT NOT NULL DEFAULT '', addr2 TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS member_sessions (token TEXT PRIMARY KEY, member_id INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, member_id INTEGER NOT NULL, expires INTEGER NOT NULL);
  `);
  // 알림 한 줄은 주문, 문의, 회원 가운데 하나를 가리킵니다. 주문만 가리키던 예전 표는 새 모양으로 옮깁니다.
  const cols = db.prepare('PRAGMA table_info(notifications)').all().map(c => c.name), old = cols.length && !cols.includes('inquiry_id');
  db.exec(`BEGIN;
    ${old ? 'ALTER TABLE notifications RENAME TO notifications_old;' : ''}
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY, order_id TEXT REFERENCES orders(id) ON DELETE CASCADE, inquiry_id INTEGER UNIQUE REFERENCES inquiries(id) ON DELETE CASCADE,
      member_id INTEGER UNIQUE REFERENCES members(id) ON DELETE CASCADE, kind TEXT NOT NULL, created INTEGER NOT NULL,
      tries INTEGER NOT NULL DEFAULT 0, round INTEGER NOT NULL DEFAULT 0, next INTEGER, sent INTEGER, error TEXT, UNIQUE (order_id, kind));
    ${old ? `INSERT INTO notifications (id, order_id, kind, created, tries, round, next, sent, error) SELECT id, order_id, kind, created, tries, round, next, sent, error FROM notifications_old;
    DROP TABLE notifications_old;` : ''}
    COMMIT`);
  for (const x of ['orders', 'designs']) {
    if (!db.prepare(`PRAGMA table_info(${x})`).all().some(c => c.name === 'member_id')) db.exec(`ALTER TABLE ${x} ADD COLUMN member_id INTEGER`);
  }
  // 결제 후 디자인: 결제한 뒤에 도안을 만들 수 있게 주문마다 열쇠를 두고, 상품 줄마다 확정한 시각과 AI 횟수를 적습니다.
  const col = (t, c, type) => { if (db.prepare(`PRAGMA table_info(${t})`).all().some(x => x.name === c)) return false; db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${type}`); return true; };
  col('designs', 'item', 'TEXT');
  if (col('orders', 'room_key', 'TEXT')) db.exec('UPDATE orders SET room_key = lower(hex(randomblob(24)))');
  if (col('order_items', 'design_at', 'INTEGER')) db.exec('UPDATE order_items SET design_at = (SELECT created FROM orders WHERE id = order_id)'); // 예전 주문은 모두 도안이 있습니다.
  col('order_items', 'ai_quota', 'INTEGER NOT NULL DEFAULT 0');
  col('order_items', 'late', 'INTEGER NOT NULL DEFAULT 0'); // 1이면 결제한 뒤에 디자인하는 상품
  db.exec(`CREATE TABLE IF NOT EXISTS ai_jobs (
    id TEXT PRIMARY KEY, order_item_id INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE, created INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- pending | done | failed (실패는 횟수에 넣지 않습니다)
    wish TEXT NOT NULL, url TEXT, error TEXT, detail TEXT, cost REAL NOT NULL DEFAULT 0);
    UPDATE ai_jobs SET status = 'failed', error = '만드는 도중에 멈췄습니다. 다시 시도해 주세요.' WHERE status = 'pending';`);
  const ins = db.prepare('INSERT OR IGNORE INTO settings VALUES (?, ?)');
  // 데이터 폴더에 site.json이 있으면 미리보기 사이트에서 정한 단가와 설정으로 시작합니다. 이미 저장된 값은 건드리지 않습니다.
  const f = join(dir, 'site.json'), start = apply(basic(), existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
  for (const k of ['catalog', 'shop', 'seo', 'ai']) ins.run(k, JSON.stringify(start[k]));
  // 상품과 옵션 구성은 코드의 것을 따르고, 관리자가 고친 단가만 이어 씁니다.
  const saved = { ...basic(), catalog: JSON.parse(db.prepare("SELECT value FROM settings WHERE key = 'catalog'").get().value) };
  db.prepare("UPDATE settings SET value = ? WHERE key = 'catalog'").run(JSON.stringify(apply(basic(), { products: diff(saved, basic()).products }).catalog));
  ins.run('notify', '{}'); // 비어 있으면 notify.js의 기본값과 .env의 웹훅 주소를 씁니다

  return Object.assign(db, {
    setting: key => JSON.parse(db.prepare('SELECT value FROM settings WHERE key = ?').get(key).value),
    saveSetting: (key, value) => db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(JSON.stringify(value), key),
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  });
}
