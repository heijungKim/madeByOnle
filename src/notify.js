// 주문, 문의, 회원가입 알림(메일, 디스코드). 보낼 알림을 DB에 먼저 적어 두고 보내므로, 늦거나 실패해도 주문과 결제에는 영향이 없습니다.
import { dim, vbankText } from '../public/js/pricing.js';

const MIN = 60_000;
const WAIT = [1, 5, 30, 120, 360, 720, 1440].map(m => m * MIN); // 실패하면 이 간격으로 다시 보냅니다(약 이틀)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const won = n => `${Number(n).toLocaleString('ko-KR')}원`;
const line = s => String(s ?? '').replace(/\s+/g, ' ').trim();

/** kind: owner-paid(사장님께 새 주문) | owner-design(사장님께 도안 도착) | buyer-paid(손님께 주문 확인) | buyer-waiting(손님께 입금 안내) */
export function orderMail(kind, o, items, shop, { siteUrl = '', test = false } = {}) {
  const owner = kind.startsWith('owner-'), drawn = kind === 'owner-design', todo = items.some(i => i.design_at === null), waiting = kind === 'buyer-waiting';
  const first = `${items[0]?.product_name ?? '주문'}${items.length > 1 ? ` 외 ${items.length - 1}건` : ''}`;
  const title = drawn ? '도안이 도착했습니다' : owner ? '새 주문이 들어왔습니다' : waiting ? '입금을 기다리고 있습니다' : '주문해 주셔서 감사합니다';
  const intro = drawn ? `${o.name} 님이 도안을 모두 확정했습니다. 확인하고 제작을 시작해 주세요.` : owner ? `${o.name} 님이 결제를 마쳤습니다.`
    : waiting ? `${o.name} 님, 아래 계좌로 ${todo ? '입금하시면 디자인을 시작할 수 있습니다' : '입금하시면 제작을 시작합니다'}.`
    : `${o.name} 님의 결제가 완료되었습니다. ${todo ? '아래 버튼을 눌러 디자인해 주세요. 도안을 확정하면' : '도안을 확인한 뒤'} 제작합니다. ${shop.leadTime ?? ''}`;
  const rows = [
    ['주문번호', o.id],
    ...items.map(i => ['상품', line(`${i.product_name} ${dim(i.w, i.h)} ${i.qty}개`) + (i.option_text ? ` (${line(i.option_text)})` : '') + `, ${won(i.total)}`]),
    ['배송비', won(o.shipping_fee)],
    [waiting ? '입금할 금액' : '결제 금액', won(o.amount) + (o.pay_method ? ` (${o.pay_method})` : '')],
    ...(waiting && o.vbank ? [['입금 계좌', vbankText(JSON.parse(o.vbank))]] : []),
    ['받는 방법', o.method === 'pickup' ? '방문 수령' : '택배'],
    ...(owner && o.memo ? [['고객 메모', o.memo]] : []),
  ];
  const link = siteUrl && (owner ? [`${siteUrl}/admin#orders/${o.id}`, '관리자 화면에서 보기'] : [`${siteUrl}/order${o.room_key ? `?id=${o.id}&key=${o.room_key}` : ''}`, todo && !waiting ? '디자인하러 가기' : '주문 조회하기']);
  const foot = owner ? '연락처와 주소는 관리자 화면에서 확인해 주세요.'
    : [`주문 조회에는 주문번호와 주문할 때 적은 연락처가 필요합니다.`, line(`문의: ${shop.phone ?? ''} ${shop.email ?? ''}`)].join('\n');
  const subject = line(`${test ? '[테스트] ' : ''}${drawn ? `도안 도착, ${first}` : owner ? `새 주문 ${won(o.amount)}, ${first}` : `[${shop.name}] ${waiting ? '입금 안내' : '주문 확인'}, ${first}`}`);
  return {
    subject,
    text: [title, '', intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), ...(link ? ['', `${link[1]}: ${link[0]}`] : []), '', foot, '', shop.name].join('\n'),
    html: `<div style="background:#f4eee6;padding:32px 16px;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#2b2622;line-height:1.6">
<div style="max-width:560px;margin:0 auto;background:#fff;padding:32px 28px">
<p style="margin:0 0 20px;font-size:15px;font-weight:700;color:#4f2609">${esc(shop.name)}</p>
<h1 style="margin:0 0 8px;font-size:22px;line-height:1.4">${title}</h1><p style="margin:0 0 20px;font-size:15px">${esc(intro)}</p>
<table style="width:100%;border-collapse:collapse;font-size:15px">${rows.map(([k, v]) => `<tr><th style="padding:10px 12px 10px 0;border-top:1px solid #e6ddd1;text-align:left;vertical-align:top;white-space:nowrap;font-weight:400;color:#75695d">${k}</th><td style="padding:10px 0;border-top:1px solid #e6ddd1;white-space:pre-line">${esc(v)}</td></tr>`).join('')}</table>
${link ? `<p style="margin:24px 0 0"><a href="${esc(link[0])}" style="display:inline-block;padding:13px 24px;background:#2b2622;color:#fff;text-decoration:none;font-size:15px">${link[1]}</a></p>` : ''}
<p style="margin:24px 0 0;font-size:13px;color:#75695d;white-space:pre-line">${esc(foot)}</p></div></div>`,
  };
}

/** Resend로 한 통 보냅니다. key가 같으면 두 번 요청해도 한 통만 갑니다(24시간). */
export async function sendMail({ apiKey, from, apiBase = 'https://api.resend.com' }, { key, ...mail }) {
  const res = await fetch(`${apiBase}/emails`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'User-Agent': 'print-shop', ...(key && { 'Idempotency-Key': key }) },
    body: JSON.stringify({ from, ...mail }),
    signal: AbortSignal.timeout(20_000),
  });
  if (res.ok) return;
  const e = await res.json().catch(() => null);
  if (e?.name === 'invalid_idempotent_request') return; // 같은 메일을 이미 받아 준 경우
  throw new Error(`${res.status} ${e?.message ?? ''}`.trim());
}

const HOOK = /^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\/\d+\/[\w-]+$/;
const flat = s => line(s).replace(/[\\*_~`|>[\]()#]/g, '\\$&'); // 고객이 적은 글자가 디스코드 서식이나 링크로 바뀌지 않게

export function orderDiscord(o, items, shop, { siteUrl = '', test = false, drawn = false } = {}) {
  const list = items.slice(0, 10).map(i => flat(`${i.product_name} ${dim(i.w, i.h)} ${i.qty}개`));
  if (items.length > 10) list.push(`외 ${items.length - 10}건`);
  return {
    content: `${test ? '[테스트] ' : ''}${drawn ? '도안이 도착했습니다' : `새 주문 ${won(o.amount)}`}`,
    allowed_mentions: { parse: [] },
    embeds: [{
      title: o.id, ...(siteUrl && { url: `${siteUrl}/admin#orders/${o.id}` }), color: 0xe0b070,
      fields: [
        { name: '주문자', value: flat(o.name) || '-', inline: true },
        { name: '받는 방법', value: o.method === 'pickup' ? '방문 수령' : '택배', inline: true },
        { name: '상품', value: list.join('\n').slice(0, 1000) || '-' },
        ...(o.memo ? [{ name: '고객 메모', value: flat(o.memo).slice(0, 1000) }] : []),
      ],
      footer: { text: `${shop.name} 주문 알림` },
    }],
  };
}

/** 문의와 가입 알림. 연락처와 이메일은 디스코드로 보내지 않고 관리자 화면에서 봅니다. */
export function inquiryDiscord(q, shop, { siteUrl = '' } = {}) {
  const msg = q.message.replace(/\d[\d\s-]{7,}\d/g, '(번호 가림)').replace(/\S+@\S+/g, '(메일 가림)');
  return {
    content: `새 문의, ${flat(q.kind) || '기타'}`, allowed_mentions: { parse: [] },
    embeds: [{
      title: '관리자 화면에서 답변하기', ...(siteUrl && { url: `${siteUrl}/admin#inquiries` }), color: 0x7f9a86,
      fields: [{ name: '이름', value: flat(q.name) || '-' }, { name: '내용', value: flat(msg.length > 300 ? `${msg.slice(0, 300)}…` : msg) || '-' }],
      footer: { text: `${shop.name} 문의 알림` },
    }],
  };
}
export function signupDiscord(m, total, shop, { siteUrl = '' } = {}) {
  return {
    content: '새 회원이 가입했습니다', allowed_mentions: { parse: [] },
    embeds: [{
      title: '회원 목록 보기', ...(siteUrl && { url: `${siteUrl}/admin#members` }), color: 0x8aa0b8,
      fields: [{ name: '이름', value: flat(m.name) || '-', inline: true }, { name: '전체 회원', value: `${total}명`, inline: true }],
      footer: { text: `${shop.name} 가입 알림` },
    }],
  };
}

export async function sendDiscord(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(20_000) });
  if (res.ok) return;
  const e = await res.json().catch(() => null);
  throw new Error(res.status === 404 || res.status === 401 ? '디스코드 웹훅 주소가 삭제되었거나 틀렸습니다.' : `디스코드 ${res.status} ${e?.message ?? ''}`.trim());
}

export const defaultNotify = { mailOwner: true, mailBuyer: true, discord: true, discordInquiry: true, discordSignup: true, mailTo: '', mailFrom: '', resendKey: '', discordUrl: '', discordInquiryUrl: '', discordSignupUrl: '', siteUrl: 'https://shop.onle.kr' };
/** 디스코드 채널별 켜고 끄는 설정 이름과 웹훅 주소 이름 */
export const HOOKS = { discord: 'discordUrl', discordInquiry: 'discordInquiryUrl', discordSignup: 'discordSignupUrl' };
const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

/** 관리자가 보낸 설정을 확인합니다. 키와 웹훅 주소는 빈칸이면 그대로 두고, clear에 이름이 있으면 지웁니다. */
export function cleanNotify(b, now) {
  const t = (k, max = 300) => String(b?.[k] ?? '').trim().slice(0, max);
  const out = { ...now, mailOwner: b?.mailOwner === true, mailBuyer: b?.mailBuyer === true, ...Object.fromEntries(Object.keys(HOOKS).map(k => [k, b?.[k] === true])), mailTo: t('mailTo'), mailFrom: t('mailFrom'), siteUrl: t('siteUrl').replace(/\/+$/, '') };
  if (out.mailTo && !EMAIL.test(out.mailTo)) throw new Error('알림 받을 메일 주소를 확인해 주세요.');
  if (out.mailFrom && !EMAIL.test(out.mailFrom)) throw new Error('보내는 메일 주소를 확인해 주세요.');
  if (out.siteUrl && !/^https?:\/\/[\w.:-]+$/.test(out.siteUrl)) throw new Error('쇼핑몰 주소는 https://shop.onle.kr 처럼 적어 주세요.');
  for (const [k, re, msg] of [['resendKey', /^re_\w+$/, 'Resend 키는 re_ 로 시작합니다. 다시 확인해 주세요.'], ...Object.values(HOOKS).map(k => [k, HOOK, '디스코드 웹훅 주소를 확인해 주세요. https://discord.com/api/webhooks/ 로 시작합니다.'])]) {
    const v = t(k);
    if (v && !re.test(v)) throw new Error(msg);
    out[k] = v || (b?.clear?.includes?.(k) ? '' : now[k]);
  }
  return out;
}
/** 화면에 보낼 설정. 키와 웹훅 주소는 저장되어 있는지만 알려 줍니다. */
export const publicNotify = ({ resendKey, discordUrl, discordInquiryUrl, discordSignupUrl, ...s }) => ({ ...s, hasResendKey: !!resendKey, hasDiscordUrl: !!discordUrl, hasDiscordInquiryUrl: !!discordInquiryUrl, hasDiscordSignupUrl: !!discordSignupUrl });

/** cfg: { test, defaults, mailApiBase, sendDiscord }. defaults는 관리자 화면에서 저장하기 전까지 쓰는 값, 뒤의 둘은 시험용 */
export function createNotifier(db, cfg = {}) {
  const conf = () => ({ ...defaultNotify, ...cfg.defaults, ...db.setting('notify') });
  const post = cfg.sendDiscord ?? sendDiscord;
  const from = (s, shop) => `${line(shop.name).replace(/["<>\\]/g, '')} <${s.mailFrom}>`;
  const mailReady = s => !!(s.resendKey && s.mailFrom);
  let busy = null, again = false;

  async function send(m, o, s) {
    const shop = db.setting('shop');
    if (m.inquiry_id || m.member_id) {
      const url = m.inquiry_id ? s.discordInquiryUrl : s.discordSignupUrl;
      if (!url) throw new Error('디스코드 웹훅 주소가 없습니다.');
      return post(url, m.inquiry_id ? inquiryDiscord(o, shop, s) : signupDiscord(o, db.prepare('SELECT count(*) n FROM members').get().n, shop, s));
    }
    const items = db.prepare('SELECT i.*, d.w, d.h FROM order_items i JOIN designs d ON d.id = i.design_id WHERE i.order_id = ? ORDER BY i.id').all(o.id);
    const opt = { siteUrl: s.siteUrl, test: cfg.test };
    if (m.kind === 'discord' || m.kind === 'design') {
      if (!s.discordUrl) throw new Error('디스코드 웹훅 주소가 없습니다.');
      return post(s.discordUrl, orderDiscord(o, items, shop, { ...opt, drawn: m.kind === 'design' }));
    }
    if (!mailReady(s)) throw new Error('메일 보내기 설정이 없습니다.');
    const owner = m.kind.startsWith('owner-'), to = owner ? s.mailTo || shop.email : o.email;
    if (!to) throw new Error('받는 메일 주소가 없습니다.');
    await sendMail({ apiKey: s.resendKey, from: from(s, shop), apiBase: cfg.mailApiBase }, { key: `${m.kind}/${o.id}/${m.round}`, to: [to], ...orderMail(m.kind, o, items, shop, opt), ...(!owner && shop.email && { reply_to: shop.email }) });
  }
  async function deliver(m) {
    const [table, ref] = m.inquiry_id ? ['inquiries', m.inquiry_id] : m.member_id ? ['members', m.member_id] : ['orders', m.order_id];
    const o = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(ref);
    // 그사이 취소되었거나 입금이 끝났으면 맞지 않는 안내이므로 보내지 않습니다.
    if (!o || table === 'orders' && o.pay_status !== (m.kind === 'buyer-waiting' ? 'waiting' : 'paid')) return db.prepare('DELETE FROM notifications WHERE id = ?').run(m.id);
    try {
      await send(m, o, conf());
      db.prepare('UPDATE notifications SET sent = ?, next = NULL, error = NULL, tries = tries + 1 WHERE id = ?').run(Date.now(), m.id);
    } catch (e) {
      const wait = WAIT[m.tries];
      db.prepare('UPDATE notifications SET tries = tries + 1, next = ?, error = ? WHERE id = ?').run(wait ? Date.now() + wait : null, String(e.message).slice(0, 300), m.id);
      console.error(`[알림 실패] ${m.kind} ${ref}: ${e.message}${wait ? ' (다시 보냅니다)' : ' (더 보내지 않습니다)'}`);
    }
  }
  async function run() {
    do {
      again = false;
      for (const m of db.prepare('SELECT * FROM notifications WHERE sent IS NULL AND next <= ? ORDER BY id LIMIT 50').all(Date.now())) await deliver(m);
    } while (again);
  }
  function flush() {
    if (busy) { again = true; return busy; }
    return busy = run().catch(e => console.error('[알림 처리 실패]', e)).finally(() => { busy = null; });
  }
  // 문의와 가입은 디스코드로만 알립니다. 여기서 난 오류는 문의 접수와 가입에 영향을 주지 않습니다.
  const ping = (key, kind, col) => id => {
    try {
      const s = conf();
      if (!s[key] || !s[HOOKS[key]]) return;
      db.prepare(`INSERT OR IGNORE INTO notifications (${col}, kind, created, next) VALUES (?, ?, ?, ?)`).run(id, kind, Date.now(), Date.now());
      flush();
    } catch (e) { console.error('[알림 준비 실패]', kind, id, e); }
  };
  return {
    flush, conf,
    inquiry: ping('discordInquiry', 'inquiry', 'inquiry_id'),
    signup: ping('discordSignup', 'signup', 'member_id'),
    /** 결제 상태가 바뀐 바로 뒤에 부릅니다. 같은 주문의 같은 알림은 한 번만 적히고, 여기서 난 오류는 결제에 영향을 주지 않습니다. */
    order(id, status) {
      try {
        const s = conf(), o = db.prepare('SELECT email FROM orders WHERE id = ?').get(id);
        const ins = db.prepare('INSERT OR IGNORE INTO notifications (order_id, kind, created, next) VALUES (?, ?, ?, ?)');
        const add = kind => ins.run(id, kind, Date.now(), Date.now());
        if (status === 'paid' && s.mailOwner && mailReady(s)) add('owner-paid');
        if (status === 'paid' && s.discord && s.discordUrl) add('discord');
        if (o?.email && s.mailBuyer && mailReady(s)) add(status === 'paid' ? 'buyer-paid' : 'buyer-waiting');
        flush();
      } catch (e) { console.error('[알림 준비 실패]', id, e); }
    },
    /** 손님이 주문한 상품의 도안을 모두 확정했을 때. 다시 고쳐 확정해도 한 번만 알립니다. */
    designed(id) {
      try {
        const s = conf(), add = kind => db.prepare('INSERT OR IGNORE INTO notifications (order_id, kind, created, next) VALUES (?, ?, ?, ?)').run(id, kind, Date.now(), Date.now());
        if (s.mailOwner && mailReady(s)) add('owner-design');
        if (s.discord && s.discordUrl) add('design');
        flush();
      } catch (e) { console.error('[알림 준비 실패]', id, e); }
    },
    list: () => db.prepare('SELECT id, order_id, inquiry_id, member_id, kind, created, tries, next, sent, error FROM notifications ORDER BY id DESC LIMIT 50').all(),
    async retry(id) {
      db.prepare('UPDATE notifications SET next = ?, tries = 0, round = round + 1 WHERE id = ? AND sent IS NULL').run(Date.now(), id);
      await flush();
    },
    async test(channel) {
      const s = conf(), shop = db.setting('shop');
      if (HOOKS[channel]) {
        const url = s[HOOKS[channel]], name = { discord: '주문', discordInquiry: '문의', discordSignup: '회원가입' }[channel];
        if (!url) throw new Error('디스코드 웹훅 주소를 먼저 저장해 주세요.');
        return post(url, { content: `${line(shop.name)} ${name} 시험 알림입니다. 이 글이 보이면 연결된 것입니다.`, allowed_mentions: { parse: [] } });
      }
      const to = s.mailTo || shop.email;
      if (!mailReady(s)) throw new Error('Resend 키와 보내는 메일 주소를 먼저 저장해 주세요.');
      if (!to) throw new Error('알림 받을 메일 주소를 먼저 저장해 주세요.');
      return sendMail({ apiKey: s.resendKey, from: from(s, shop), apiBase: cfg.mailApiBase }, { to: [to], subject: `[${line(shop.name)}] 시험 메일`, text: '이 메일이 보이면 주문 알림 메일이 연결된 것입니다.' });
    },
  };
}
