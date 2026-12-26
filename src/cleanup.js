import { readdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

// 결제까지 가지 않은 주문과 도안, 업로드 파일을 30일 뒤에 지웁니다. 결제된 주문은 5년, 문의는 3년 뒤에 지웁니다(개인정보처리방침과 같은 기간).
export async function cleanup(db, dataDir, now = Date.now()) {
  const old = now - 30 * 86_400_000;
  db.tx(() => {
    db.prepare('DELETE FROM sessions WHERE expires < ?').run(now);
    db.prepare("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE pay_status = 'ready' AND created < ?)").run(old);
    db.prepare("DELETE FROM orders WHERE pay_status = 'ready' AND created < ?").run(old);
    const y5 = now - 5 * 365.25 * 86_400_000, y3 = now - 3 * 365.25 * 86_400_000;
    db.prepare('DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE created < ?)').run(y5);
    db.prepare('DELETE FROM orders WHERE created < ?').run(y5);
    db.prepare('DELETE FROM inquiries WHERE created < ?').run(y3);
    db.prepare('DELETE FROM designs WHERE created < ? AND id NOT IN (SELECT design_id FROM order_items)').run(old);
    db.prepare('DELETE FROM files WHERE created < ? AND id NOT IN (SELECT file_id FROM designs WHERE file_id IS NOT NULL)').run(old);
  });
  // AI로 만든 그림은 주문하고 90일 뒤에 지웁니다. 확정한 도안에 쓴 그림은 아래에서 도안과 함께 남깁니다.
  db.prepare('UPDATE ai_jobs SET url = NULL WHERE url IS NOT NULL AND created < ?').run(now - 90 * 86_400_000);
  const designs = db.prepare('SELECT id, json FROM designs').all();
  const keep = {
    previews: new Set(designs.map(d => `${d.id}.png`)),
    uploads: new Set([...designs.map(d => d.json), ...db.prepare('SELECT url FROM ai_jobs WHERE url IS NOT NULL').all().map(j => j.url)].flatMap(s => [...(s ?? '').matchAll(/\/uploads\/([0-9a-f-]{36}\.\w+)/g)].map(m => m[1]))),
    files: new Set(db.prepare('SELECT id FROM files').all().map(f => f.id)),
  };
  for (const [sub, set] of Object.entries(keep)) {
    for (const name of await readdir(join(dataDir, sub))) {
      const path = join(dataDir, sub, name);
      if (!set.has(name) && (await stat(path)).mtimeMs < old) await rm(path);
    }
  }
}
