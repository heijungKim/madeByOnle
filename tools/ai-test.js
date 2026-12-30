// AI 디자인 테스트 서버: 이 PC에 로그인한 ChatGPT(Codex)로 그림을 그립니다. 이 PC에서만 열리며, 공개 서버에서는 server.js와 OPENAI_API_KEY를 씁니다.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';

const root = fileURLToPath(new URL('..', import.meta.url)), LOCAL = '127.0.0.1', model = process.env.AI_TEST_MODEL || 'gpt-6.3-astra', port = Number(process.env.PORT) || 3000;
const codexJs = join(root, 'node_modules/@openai/codex/bin/codex.js');
/** 로그인된 Codex를 실행합니다. 요청문은 명령줄이 아니라 표준 입력으로 넘깁니다. */
const codex = (args, input, opt = {}) => new Promise((ok, no) => {
  const c = spawn(process.execPath, [codexJs, ...args], { stdio: opt.show ? 'inherit' : ['pipe', 'pipe', 'pipe'], timeout: opt.show ? 0 : 280_000 }); let out = '', err = '';
  c.on('error', no); c.stdout?.on('data', d => { out += d; }); c.stderr?.on('data', d => { err += d; });
  c.stdin?.on('error', () => {}); c.stdin?.end(input ?? '');
  c.on('close', code => ok({ code, out, err }));
});
/** 만든 그림은 Codex 폴더의 generated_images/대화번호 아래에 저장됩니다. */
async function draw(prompt, size, images) {
  const dir = mkdtempSync(join(tmpdir(), 'ai-test-'));
  try {
    const files = images.map((b, i) => { const f = join(dir, `ref${i + 1}.png`); writeFileSync(f, b); return f; });
    const [w, h] = size.split('x').map(Number), ratio = w >= h ? `가로로 긴 ${(w / h).toFixed(2)}:1` : `세로로 긴 1:${(h / w).toFixed(2)}`;
    const r = await codex(['exec', '--json', '-m', model, '--skip-git-repo-check', '-s', 'read-only', '-C', dir, ...files.flatMap(f => ['-i', f]), '-'],
      `내장 이미지 생성 도구로 아래 그림을 정확히 한 장만 만든다. 명령을 실행하거나 파일을 만들지 않는다. 비율은 ${ratio}.\n\n${prompt}`);
    const id = /"thread_id":"([\w-]+)"/.exec(r.out)?.[1], from = id && join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'generated_images', id);
    let list = []; try { list = readdirSync(from).filter(f => /\.(png|jpe?g|webp)$/i.test(f)).map(f => join(from, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs); } catch { /* 그림이 없음 */ }
    if (!list.length) throw new Error([...r.out.matchAll(/"(?:text|message)":"((?:[^"\\]|\\.)*)"/g)].at(-1)?.[1] || r.err.trim().split('\n').at(-1) || '그림을 받지 못했습니다.');
    return readFileSync(list[0]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** 쇼핑몰이 쓰는 OpenAI 그림 API와 같은 모양으로 답합니다. */
const bridge = createServer(async (q, r) => {
  const send = (code, body) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(body)); };
  if (q.method === 'GET') return send(200, { id: model });
  const start = Date.now();
  try {
    const parts = []; for await (const c of q) parts.push(c);
    const body = Buffer.concat(parts), type = q.headers['content-type'] ?? '';
    let b, images = [];
    if (type.startsWith('multipart/')) { const f = await new Response(body, { headers: { 'content-type': type } }).formData(); b = { prompt: f.get('prompt'), size: f.get('size') }; images = await Promise.all(f.getAll('image[]').map(async x => Buffer.from(await x.arrayBuffer()))); }
    else b = JSON.parse(body);
    console.log(`[AI] 그리는 중 (${b.size}${images.length ? `, 함께 보낸 그림 ${images.length}장` : ''})`);
    const img = await draw(b.prompt, b.size, images);
    console.log(`[AI] 완성, ${Math.round((Date.now() - start) / 1000)}초`); send(200, { data: [{ b64_json: img.toString('base64') }] });
  } catch (e) { console.error('[AI] 실패:', e.message.slice(0, 500)); send(500, { error: { code: 'ai_test', message: e.message.slice(0, 500) } }); }
});
const listen = (s, p) => new Promise((ok, no) => { const v = s.listen(p, LOCAL, () => ok(v)); v.on('error', no); });

/** 결제까지 마친 시험 주문을 만들어 디자인 화면 주소를 돌려줍니다. */
async function demo(base) {
  const post = async (path, body) => { const r = await fetch(`${base}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json(); if (!r.ok) throw new Error(j.error ?? path); return j; };
  const { catalog } = await (await fetch(`${base}/api/config`)).json(), items = [];
  for (const [id, w, h] of [['banner', 3000, 900], ['xbanner', 600, 1800]]) {
    const p = catalog.find(x => x.id === id), options = Object.fromEntries(p.options.map(o => [o.key, o.choices.find(c => !c.off).id]));
    items.push({ designId: (await post('/designs', { productId: id, w, h, options, item: id, later: true })).id, qty: 1 });
  }
  const q = await post('/quote', { items, method: 'pickup' });
  const o = await post('/orders', { items, method: 'pickup', name: '테스트', phone: '01000000000', email: '', agreeTerms: true, agreeCustom: true, agreePrivacy: true, expectedAmount: q.amount });
  const p = await post('/payments/confirm', { paymentKey: `demo-${o.orderId}`, orderId: o.orderId, amount: o.amount });
  return `${base}/design?${new URLSearchParams({ order: p.id, item: p.items[0].id, key: p.key })}`;
}

if ((await codex(['login', 'status'])).code !== 0) {
  console.log('ChatGPT 로그인이 필요합니다. 열리는 창에서 로그인해 주세요.');
  if ((await codex(['login'], null, { show: true })).code !== 0) { console.error('로그인하지 못했습니다. 다시 실행해 주세요.'); process.exit(1); }
}
await listen(bridge, 0);
const dataDir = join(root, 'data-ai-test'); mkdirSync(dataDir, { recursive: true });
const app = createApp({ dataDir, adminPassword: 'test', payMode: 'demo', ai: { apiKey: 'local', apiBase: `http://${LOCAL}:${bridge.address().port}` } });
try { await listen(app, port); } catch (e) { console.error(e.code === 'EADDRINUSE' ? `${port}번이 이미 쓰이고 있습니다. 먼저 켠 테스트 창을 닫고 다시 실행해 주세요.` : e.message); process.exit(1); }
const base = `http://${LOCAL}:${port}`, url = await demo(base);
console.log(`\n테스트 서버가 켜졌습니다. 이 창을 닫으면 꺼집니다.\n\n  AI 디자인  ${url}\n  쇼핑몰     ${base}\n  관리자     ${base}/admin  (비밀번호: test)\n\n그림 모델: ${model}, 한 장에 1분 안팎 걸립니다. ChatGPT 계정의 사용량을 씁니다.\n`);
if (!process.argv.includes('--no-open')) {
  const [cmd, args] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : [process.platform === 'darwin' ? 'open' : 'xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
