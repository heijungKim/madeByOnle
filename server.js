import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { createApp } from './src/app.js';
import { cleanup } from './src/cleanup.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const e = process.env;
const production = e.NODE_ENV === 'production';
const payMode = e.TOSS_CLIENT_KEY && e.TOSS_SECRET_KEY ? 'toss' : 'demo';

if (production && payMode === 'demo' && !e.SITE_PASSWORD) {
  console.error('운영 모드에서는 TOSS_CLIENT_KEY와 TOSS_SECRET_KEY가 필요합니다. (없으면 결제 없이 주문이 완료됩니다) 열기 전 시험이라면 SITE_PASSWORD를 정해 아는 사람만 들어오게 하세요.');
  process.exit(1);
}
if (production && !e.ADMIN_PASSWORD) {
  console.error('운영 모드에서는 ADMIN_PASSWORD가 필요합니다.');
  process.exit(1);
}
if (production) for (const k of ['SITE_PASSWORD', 'ADMIN_PASSWORD']) if (e[k] && e[k].length < 10) {
  console.error(`${k}는 10자 이상으로 정해 주세요.`);
  process.exit(1);
}
const adminPassword = e.ADMIN_PASSWORD || randomBytes(6).toString('hex');
const dataDir = e.DATA_DIR || 'data';

const app = createApp({
  dataDir, adminPassword, payMode, temp: e.DATA_TEMP === '1', sitePassword: e.SITE_PASSWORD || null,
  tossClientKey: e.TOSS_CLIENT_KEY, tossSecretKey: e.TOSS_SECRET_KEY,
  ai: e.OPENAI_API_KEY ? { apiKey: e.OPENAI_API_KEY, ...(e.OPENAI_IMAGE_MODEL && { model: e.OPENAI_IMAGE_MODEL }) } : null,
  notify: { defaults: Object.fromEntries(Object.entries({ discordUrl: e.DISCORD_ORDER_URL, discordInquiryUrl: e.DISCORD_INQUIRY_URL, discordSignupUrl: e.DISCORD_SIGNUP_URL }).filter(([, v]) => v)) },
  secureCookie: production, trustProxy: e.TRUST_PROXY === '1',
});
const runCleanup = () => cleanup(app.locals.db, dataDir).catch(err => console.error('[정리 실패]', err));
runCleanup();
setInterval(runCleanup, 86_400_000).unref();
// 못 보낸 알림을 1분마다 다시 확인합니다.
app.locals.notifier.flush();
setInterval(app.locals.notifier.flush, 60_000).unref();

const port = Number(e.PORT) || 3000;
app.listen(port, () => {
  console.log(`http://localhost:${port}  (결제: ${payMode === 'toss' ? '토스페이먼츠' : '테스트 모드, 실제 결제 없음'})`);
  console.log(`AI 디자인: ${e.OPENAI_API_KEY ? '연결됨' : '꺼짐 (OPENAI_API_KEY가 없습니다)'}`);
  if (!e.ADMIN_PASSWORD) console.log(`관리자 임시 비밀번호: ${adminPassword}`);
});
