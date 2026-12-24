// 실제 사이트 소스에서 서버 없이 도는 미리보기를 만듭니다: node preview/build.mjs
import { createHash } from 'node:crypto';
import { readFileSync as read, writeFileSync as write, mkdirSync, rmSync, copyFileSync, cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { basic, apply } from '../src/site.js';
import { metaOf, headTags } from '../public/js/seo.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = join(root, 'preview/dist');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const src = p => read(join(root, p), 'utf8');
// 그림 주소는 미리보기에서 상대 주소로 바꿉니다.
const put = (n, s) => write(join(out, n), s.replace(/(?<!\\)\/img\//g, './img/').replace(/url\(\/fonts\//g, 'url(./fonts/'));
cpSync(join(root, 'public/img'), join(out, 'img'), { recursive: true });
function swap(s, name, pairs) {
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${name}: 바꿀 내용을 찾지 못함: ${a}`); s = s.replaceAll(a, b); }
  return s;
}
// 화면 스크립트를 여러 번 열 수 있게 함수로 감쌉니다.
function page(file, pairs) {
  const s = swap(src(`public/js/${file}`), file, pairs), lines = s.split('\n');
  const n = lines.findLastIndex(l => l.startsWith('import ')) + 1;
  put(file, `${lines.slice(0, n).join('\n')}\nimport { nav as pv } from './nav.js';\nimport { ask } from './runtime.js';\n\nexport default async function () {\n${lines.slice(n).join('\n')}\n}\n`);
}
const go = ['location.href = ', 'pv.next = '], search = ['location.search', 'pv.search'];

page('home.js', []); page('make.js', [['location.hash', 'pv.hash']]);
page('editor.js', [go, search,
  ['&& !confirm(', '&& !await ask('],
  ["new URL(s, location.href).pathname", "s.replace(/^.*\\/img\\/d-/, '/img/d-')"],
  ["addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });", '']]);
page('cart.js', [go]);
page('category.js', [search, [" history.replaceState(null, '', url());", '']]); page('wish.js', []);
put('maker.js', "import { nav as pv } from './nav.js';\n" + swap(src('public/js/maker.js'), 'maker.js', [go, ["new URL(s, location.href).pathname", "s.replace(/^.*\\/img\\/d-/, '/img/d-')"]]));
page('auth.js', [go, search]);
page('mypage.js', [go, search]);
page('checkout.js', [go, search, ["history.replaceState(null, '', '/checkout');", ''], ["$('#findAddr').onclick", "$('#findAddr').hidden = true;\n$('#findAddr').onclick"]]);
page('complete.js', [search]);
page('order.js', []);
page('contact.js', []); page('notice.js', []);
page('product.js', [search]);
page('admin.js', [
  ['location.hash', 'pv.hash'], ["addEventListener('hashchange'", "addEventListener('previewhash'"],
  ['= prompt(', '= await ask('], ['!confirm(', '!await ask('], ['환불 사유를 입력해 주세요.`)', '환불 사유를 입력해 주세요.`, { input: true })'],
  ['a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);', "await ask(`실제 사이트에서는 아래 도안이 파일로 저장됩니다.\\n${a.download}\\n${nf(px[0])}×${nf(px[1])}px, ${dpi}dpi`, { only: true, image: d.preview }); URL.revokeObjectURL(a.href);"],
  ['await api(\'/admin/logout\', {}).catch(() => {}); login();', "pv.go('/');"]]);

let common = src('public/js/common.js');
common = common.slice(0, common.indexOf('export async function api(')) + common.slice(common.indexOf('export const cart'));
put('common.js', "import { thumbUrl, api } from './runtime.js';\nexport { api, upload } from './runtime.js';\n" + swap(common, 'common.js', [['`/api/designs/${id}/preview.png`', 'thumbUrl(id)']]));
put('fileview.js', swap(src('public/js/fileview.js'), 'fileview.js', [['../vendor/viewer/', './viewer/']])); cpSync(join(root, 'public/vendor/viewer'), join(out, 'viewer'), { recursive: true });
put('nav.js', '// 주소 대신 쓰는 화면 이동 상태\nexport const nav = { search: \'\', hash: \'\', go() {}, set next(url) { this.go(url); } };\n');
for (const f of ['pricing.js', 'render.js', 'templates.js', 'compose.js', 'materials.js', 'shapes.js', 'goods.js', 'tip.js', 'drawer.js', 'product-info.js', 'items.js', 'seo.js', 'examples.js']) put(f, src(`public/js/${f}`));
put('validate.js', src('src/validate.js')); put('catalog.js', src('src/catalog.js')); put('vars.js', src('src/vars.js')); put('summary.js', src('src/summary.js')); put('site.js', swap(src('src/site.js'), 'site.js', [['../public/js/', './']]));
for (const f of ['runtime.js', 'main.js']) copyFileSync(join(root, 'preview', f), join(out, f));
put('photo.js', swap(src('public/js/photo.js'), 'photo.js', [["'/vendor/qrcode.js'", "'./qrcode.js'"]])); copyFileSync(join(root, 'public/vendor/qrcode.js'), join(out, 'qrcode.js'));
copyFileSync(join(root, 'public/vendor/fabric.min.js'), join(out, 'fabric.min.js'));

const parts = Object.fromEntries(['header', 'footer'].map(k => [k, src(`views/partials/${k}.html`)]));
const pages = {};
for (const n of ['index', 'make', 'design', 'cart', 'complete', 'order', 'admin', 'product', 'category', 'checkout', 'wish', 'login', 'signup', 'find', 'reset', 'mypage', 'notfound', 'guide', 'faq', 'contact', 'notice', 'about', 'terms', 'privacy']) {
  const [, cls = '', body] = /<body(?: class="([^"]*)")?>([\s\S]*)<\/body>/.exec(src(`views/${n}.html`));
  pages[n] = { title: /<title>(.*?)<\/title>/.exec(src(`views/${n}.html`))[1], cls: cls ?? '', html: body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--(header|footer)-->/g, (_, k) => parts[k]) };
}
put('pages.js', `export const PAGES = ${JSON.stringify(pages, null, 1)};\n`);

const ver = p => JSON.parse(src(`node_modules/${p}/package.json`)).version, cdn = 'https://cdn.jsdelivr.net/npm/';
const fonts = [...src('public/css/fonts.css').matchAll(/\/fonts\/([\w-]+)\/(\d+)\.css/g)].map(([, f, w]) => `${cdn}@fontsource/${f}@${ver(`@fontsource/${f}`)}/${w}.css`);
fonts.unshift(`${cdn}pretendard@${ver('pretendard')}/dist/web/variable/pretendardvariable-dynamic-subset.css`);
cpSync(join(root, 'public/fonts'), join(out, 'fonts'), { recursive: true });
put('style.css', src('public/css/style.css') + `
:root { color-scheme: light; --bar: 44px; }
.pvbar { display: flex; align-items: center; gap: 4px 16px; height: 44px; overflow: hidden; padding: 0 24px; background: var(--ink); color: #fff; font-size: 14px; }
.pvbar p { flex: 1; } .pvbar a { padding: 11px 4px; color: #fff; white-space: nowrap; } .pvbar a[aria-current] { color: #e9d5b5; font-weight: 700; text-decoration: none; }
.editor-page { height: calc(100dvh - 44px); }
dialog:not(#drawer) { width: min(440px, calc(100vw - 32px)); padding: 24px; border: 0; color: var(--ink); overflow-wrap: anywhere; } dialog::backdrop { background: rgba(43,38,34,.5); }
dialog:not(#drawer) img { display: block; max-width: 100%; max-height: 40vh; margin: 16px auto 0; background: var(--stage); } dialog:not(#drawer) input { width: 100%; min-height: 46px; margin-top: 14px; padding: 10px; border: 1px solid var(--edge); font-size: 16px; } dialog:not(#drawer) div { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
@media (max-width: 960px) { .editor-page { height: auto; } }
@media (max-width: 600px) { .pvbar { padding: 0 16px; line-height: 1.35; font-size: 13px; gap: 4px 12px; } }
`);
put('index.html', `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<!--seo-->
<meta name="claude:search" content="현수막, 켈지, 배너, 유리창 시트지, 스티커, 안내판, 다보를 주문하는 쇼핑몰의 미리보기입니다. 상품 분류와 상세, 크기별 가격 계산, 디자인 편집기, 장바구니와 결제, 로그인과 회원가입, 마이페이지, 관리자 화면을 눌러 볼 수 있습니다. 실제 결제는 되지 않습니다. 나무와 베이지 톤의 거실 사진, 반듯한 고딕 제목(G마켓 산스), 한 화면씩 넘어가는 메인을 쓴 차분한 분위기의 인쇄 쇼핑몰 시안입니다. 디자인과 소재, 글자를 고르면 완성 모습이 바로 보입니다.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="/img/logo-mark.png">
${fonts.map(f => `<link rel="stylesheet" href="${f}">`).join('\n')}
<link rel="stylesheet" href="./style.css">
${['main', 'pages', 'common', 'items', 'runtime', 'nav', 'vars', 'catalog', 'validate', 'pricing', 'site', 'seo', 'home'].map(f => `<link rel="modulepreload" href="./${f}.js">`).join('\n')}
</head>
<body>
<aside class="pvbar" aria-label="미리보기 안내"><p>미리보기입니다. 실제로 주문되거나 결제되지 않습니다.</p><a href="/" data-v="shop">고객 화면</a><a href="/admin" data-v="admin">관리자 화면</a></aside>
<div id="app"></div>
<script defer src="./fabric.min.js"></script>
<script type="module" src="./main.js"></script>
</body>
</html>
`);
// 메신저에 주소를 붙였을 때 보이는 제목과 그림. 둘러보기용이라 검색에는 늘 나오지 않게 합니다. SITE_JSON에 적용 중인 site.json 위치를 주면 그 값을 씁니다.
const site = apply(basic(), process.env.SITE_JSON ? JSON.parse(readFileSync(process.env.SITE_JSON, 'utf8')) : null), seo = { ...site.seo, index: false };
const tags = headTags(metaOf('home', seo, site.shop), { ...site, seo, base: 'https://shop.onle.kr' });
// 내용이 바뀌면 파일 주소도 바뀌게 해서, 방문했던 브라우저에 남은 옛 파일이 섞이지 않게 합니다.
const code = readdirSync(out).filter(f => /\.(js|css)$/.test(f)).sort(), hash = createHash('sha256');
for (const f of code) hash.update(readFileSync(join(out, f)));
const v = hash.digest('hex').slice(0, 8);
for (const f of [...code.filter(f => f.endsWith('.js') && !f.endsWith('.min.js')), 'index.html']) {
  const t = readFileSync(join(out, f), 'utf8').replace('<!--seo-->', () => tags);
  writeFileSync(join(out, f), t.replace(/(['"])\.\/([\w.-]+\.(?:js|css))\1/g, (m, q, n) => (code.includes(n) ? `${q}./${n}?v=${v}${q}` : m)));
}
console.log('완성:', out);
