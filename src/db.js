import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { defaultCatalog, defaultShop } from './catalog.js';
import { defaultNotify } from './notify.js';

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
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, kind TEXT NOT NULL, created INTEGER NOT NULL,
      tries INTEGER NOT NULL DEFAULT 0, round INTEGER NOT NULL DEFAULT 0, next INTEGER, sent INTEGER, error TEXT, UNIQUE (order_id, kind));
    CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, member_id INTEGER NOT NULL, expires INTEGER NOT NULL);
  `);
  for (const x of ['orders', 'designs']) {
    if (!db.prepare(`PRAGMA table_info(${x})`).all().some(c => c.name === 'member_id')) db.exec(`ALTER TABLE ${x} ADD COLUMN member_id INTEGER`);
  }
  const ins = db.prepare('INSERT OR IGNORE INTO settings VALUES (?, ?)');
  ins.run('catalog', JSON.stringify(defaultCatalog));
  ins.run('shop', JSON.stringify(defaultShop));
  ins.run('notify', JSON.stringify(defaultNotify));

  return Object.assign(db, {
    setting: key => JSON.parse(db.prepare('SELECT value FROM settings WHERE key = ?').get(key).value),
    saveSetting: (key, value) => db.prepare('UPDATE settings SET value = ? WHERE key = ?').run(JSON.stringify(value), key),
    tx(fn) {
      db.exec('BEGIN IMMEDIATE');
      try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  });
}
