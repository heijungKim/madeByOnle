// 회원: 가입, 로그인, 내 정보, 비밀번호 재설정, 탈퇴
import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const run = promisify(scrypt), DAY = 86_400_000;
const bad = (m, status = 400) => { throw Object.assign(new Error(m), { status }); };
const digits = s => String(s ?? '').replace(/\D/g, '');
const t = (v, max = 100) => String(v ?? '').trim().slice(0, max);
const sha = x => createHash('sha256').update(x).digest('hex');

async function hash(pw) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await run(pw, salt, 64)).toString('hex')}`;
}
async function check(pw, saved) {
  const [salt, key] = saved.split(':');
  return timingSafeEqual(await run(String(pw), Buffer.from(salt, 'hex'), 64), Buffer.from(key, 'hex'));
}
const dummy = await hash('없는 회원');

const cleanPw = pw => {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 100) bad('비밀번호는 8자 이상으로 만들어 주세요.');
  return pw;
};
function cleanInfo(b) {
  const o = { name: t(b.name, 50), phone: digits(b.phone), zip: t(b.zip, 10), addr1: t(b.addr1, 200), addr2: t(b.addr2, 200) };
  if (!o.name) bad('이름을 입력해 주세요.');
  if (!/^0\d{8,10}$/.test(o.phone)) bad('연락처를 확인해 주세요.');
  return o;
}
const view = m => ({ email: m.email, name: m.name, phone: m.phone, zip: m.zip, addr1: m.addr1, addr2: m.addr2, created: m.created });

export function memberRoutes(app, db, { limiter, secureCookie, onSignup }) {
  const token = req => /(?:^|;\s*)sid=([0-9a-f]{64})/.exec(req.headers.cookie ?? '')?.[1];
  const current = req => {
    const k = token(req);
    return k ? db.prepare('SELECT m.* FROM member_sessions s JOIN members m ON m.id = s.member_id WHERE s.token = ? AND s.expires > ?').get(sha(k), Date.now()) : undefined;
  };
  const need = req => current(req) ?? bad('로그인이 필요합니다.', 401);
  const signIn = (res, id) => {
    const k = randomBytes(32).toString('hex');
    db.prepare('DELETE FROM member_sessions WHERE expires < ?').run(Date.now());
    db.prepare('INSERT INTO member_sessions VALUES (?,?,?)').run(sha(k), id, Date.now() + 14 * DAY);
    res.cookie('sid', k, { httpOnly: true, sameSite: 'lax', secure: !!secureCookie, maxAge: 14 * DAY });
  };
  const slow = limiter(20, 10 * 60_000);

  app.get('/api/me', (req, res) => { const m = current(req); res.set('Cache-Control', 'no-store').json({ member: m ? view(m) : null }); });
  app.post('/api/signup', slow, async (req, res) => {
    const b = req.body ?? {}, email = t(b.email).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) bad('이메일 주소를 확인해 주세요.');
    const o = cleanInfo(b), pass = await hash(cleanPw(b.password));
    if (b.agreeTerms !== true || b.agreePrivacy !== true || b.agreeAge !== true) bad('필수 동의 항목을 확인해 주세요.');
    if (db.prepare('SELECT 1 FROM members WHERE email = ?').get(email)) bad('이미 가입한 이메일입니다. 로그인해 주세요.', 409);
    const r = db.prepare('INSERT INTO members (email, pass, name, phone, zip, addr1, addr2, created) VALUES (?,?,?,?,?,?,?,?)').run(email, pass, o.name, o.phone, o.zip, o.addr1, o.addr2, Date.now());
    signIn(res, r.lastInsertRowid);
    onSignup?.(r.lastInsertRowid);
    res.json({ ok: true });
  });
  app.post('/api/login', slow, async (req, res) => {
    const m = db.prepare('SELECT * FROM members WHERE email = ?').get(t(req.body?.email).toLowerCase());
    if (!await check(req.body?.password ?? '', m?.pass ?? dummy) || !m) bad('이메일이나 비밀번호가 맞지 않습니다.', 401);
    signIn(res, m.id);
    res.json({ ok: true });
  });
  app.post('/api/logout', (req, res) => {
    const k = token(req);
    if (k) db.prepare('DELETE FROM member_sessions WHERE token = ?').run(sha(k));
    res.clearCookie('sid').json({ ok: true });
  });
  app.put('/api/me', (req, res) => {
    const m = need(req), o = cleanInfo(req.body ?? {});
    db.prepare('UPDATE members SET name=?, phone=?, zip=?, addr1=?, addr2=? WHERE id=?').run(o.name, o.phone, o.zip, o.addr1, o.addr2, m.id);
    res.json({ ok: true });
  });
  app.post('/api/me/password', slow, async (req, res) => {
    const m = need(req);
    if (!await check(req.body?.password ?? '', m.pass)) bad('지금 비밀번호가 맞지 않습니다.');
    const pass = await hash(cleanPw(req.body?.next));
    db.prepare('UPDATE members SET pass = ? WHERE id = ?').run(pass, m.id);
    db.prepare('DELETE FROM member_sessions WHERE member_id = ? AND token != ?').run(m.id, sha(token(req)));
    res.json({ ok: true });
  });
  // 주문 기록은 법정 기간 동안 남고 회원과의 연결만 끊습니다.
  app.post('/api/me/leave', slow, async (req, res) => {
    const m = need(req);
    if (!await check(req.body?.password ?? '', m.pass)) bad('비밀번호가 맞지 않습니다.');
    db.tx(() => {
      db.prepare('UPDATE orders SET member_id = NULL WHERE member_id = ?').run(m.id);
      db.prepare('UPDATE designs SET member_id = NULL WHERE member_id = ?').run(m.id);
      for (const x of ['member_sessions', 'resets']) db.prepare(`DELETE FROM ${x} WHERE member_id = ?`).run(m.id);
      db.prepare('DELETE FROM members WHERE id = ?').run(m.id);
    });
    res.clearCookie('sid').json({ ok: true });
  });
  // 관리자가 본인 확인 뒤 만들어 준 1회용 주소로만 비밀번호를 다시 정합니다.
  app.post('/api/reset', slow, async (req, res) => {
    const key = sha(String(req.body?.token ?? '')), pass = await hash(cleanPw(req.body?.password));
    const r = db.prepare('DELETE FROM resets WHERE token = ? AND expires > ? RETURNING member_id').get(key, Date.now());
    if (!r) bad('만료되었거나 이미 사용한 주소입니다. 재설정을 다시 요청해 주세요.');
    db.prepare('UPDATE members SET pass = ? WHERE id = ?').run(pass, r.member_id);
    db.prepare('DELETE FROM member_sessions WHERE member_id = ?').run(r.member_id);
    res.json({ ok: true });
  });
  return { current, need, admin(router) {
    router.get('/members', (req, res) => res.json(db.prepare('SELECT m.id, m.email, m.name, m.phone, m.created, (SELECT count(*) FROM orders o WHERE o.member_id = m.id AND o.pay_status = \'paid\') orders FROM members m ORDER BY m.created DESC LIMIT 1000').all()));
    router.post('/members/:id/reset', (req, res) => {
      const m = db.prepare('SELECT id FROM members WHERE id = ?').get(Number(req.params.id) || 0) ?? bad('회원을 찾을 수 없습니다.', 404);
      const k = randomBytes(24).toString('hex');
      db.prepare('DELETE FROM resets WHERE member_id = ?').run(m.id);
      db.prepare('INSERT INTO resets VALUES (?,?,?)').run(sha(k), m.id, Date.now() + 3600_000);
      res.json({ path: `/reset?token=${k}` });
    });
  } };
}
