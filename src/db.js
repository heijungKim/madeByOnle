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
  const ins = db.prepare('INSERT OR IGNORE INTO settings VALUES (?, ?)');
  // 데이터 폴더에 site.json이 있으면 미리보기 사이트에서 정한 단가와 설정으로 시작합니다. 이미 저장된 값은 건드리지 않습니다.
  const f = join(dir, 'site.json'), start = apply(basic(), existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
  for (const k of ['catalog', 'shop', 'seo']) ins.run(k, JSON.stringify(start[k]));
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
