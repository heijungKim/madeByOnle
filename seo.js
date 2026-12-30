// 검색엔진 최적화: 주소마다 제목, 설명, 공유 이미지, 구조화 정보를 만듭니다. 서버, 관리자 화면, 미리보기가 함께 씁니다.
import { ITEMS, TYPES, CATS, catOf, typeOf, price } from './items.js?v=99ecb492';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const pic = n => '/img' + `/${n}.jpg`;
export const SHARE = ['banner', 'event', 'mural', 'xbanner', 'menu', 'print'].map(pic);
export const defaultSeo = { index: false, image: SHARE[0], naver: '', google: '', pages: {} };

// [주소, 관리자 화면에 보이는 이름, 기본 제목, 기본 설명]
const FIXED = {
  home: ['/', '메인', '현수막·켈지 주문 제작', '현수막, 켈지, 시트지, 배너, 안내판을 원하는 크기로 한 개부터 주문하세요. 디자인은 결제한 뒤에 도와드립니다.'],
  category: ['/category', '전체 제품', '전체 제품', '현수막, 켈지, 시트지, 배너, 안내판, 다보까지 크기와 소재를 골라 주문하세요.'],
  make: ['/make', '디자인 방법', '디자인 방법', '크기와 소재를 정해 결제한 뒤 AI로 그리거나 직접 만들고, 완성된 파일을 올려 디자인합니다.'],
  guide: ['/guide', '이용 안내', '이용 안내', '주문 순서, 완성 파일 준비, 제작 기간과 배송, 취소와 환불을 안내합니다.'],
  faq: ['/faq', '자주 묻는 질문', '자주 묻는 질문', '현수막과 인쇄물 주문 전에 많이 묻는 내용을 모았습니다.'],
  about: ['/about', '회사 소개', '회사 소개', '현수막과 켈지, 안내판을 만드는 인쇄소입니다.'],
  contact: ['/contact', '문의하기', '문의하기', '크기, 소재, 대량 주문과 시공에 대해 물어보세요.'],
  notice: ['/notice', '공지사항', '공지사항', '휴무와 배송, 새 제품 소식을 알려드립니다.'],
  terms: ['/terms', '이용약관', '이용약관', '쇼핑몰 이용약관입니다.'],
  privacy: ['/privacy', '개인정보처리방침', '개인정보처리방침', '개인정보를 어떻게 다루는지 안내합니다.'],
};
/** 검색에 나올 수 있는 모든 화면: 이름표 → { path, label, group, title, description, image?, item?, cat? } */
export const PAGES = Object.fromEntries([
  ...Object.entries(FIXED).map(([k, [path, label, title, description]]) => [k, { path, label, group: '기본 화면', title, description }]),
  ...CATS.map(c => [`cat-${c.id}`, { path: `/category?c=${c.id}`, label: c.name, group: '제품 분류', title: `${c.name} 주문 제작`, description: c.desc, image: pic(c.img), cat: c }]),
  ...TYPES.map(i => [`item-${i.id}`, { path: `/product?item=${i.id}`, label: i.name, group: CATS.find(c => c.id === i.cat).name, title: i.cat === 'parts' ? i.name : `${i.name} 제작`, description: i.desc, image: i.img, item: i }]),
]);

/** 주소에 맞는 이름표. 검색 결과, 로그인, 장바구니처럼 검색에 나올 필요가 없는 화면은 null입니다. */
export function keyOf(path, get) {
  if (path === '/category') { const c = get('c'); return get('q') ? null : c ? (catOf(c) ? `cat-${catOf(c).id}` : null) : 'category'; }
  if (path === '/product') {
    const id = get('item'), p = get('id'), i = id ? ITEMS.find(x => x.id === id) : p ? ITEMS.find(x => x.product === p) : ITEMS[0];
    return i ? `item-${typeOf(i).id}` : null;
  }
  return Object.keys(FIXED).find(k => FIXED[k][0] === path) ?? null;
}
export function metaOf(key, seo, shop) {
  const p = PAGES[key], own = seo.pages[key] ?? {};
  return { ...p, key, title: own.title || (key === 'home' ? `${shop.name} | ${p.title}` : `${p.title} | ${shop.name}`), description: own.description || p.description, image: p.item || p.cat ? p.image : seo.image };
}

/** <head>에 넣을 태그. base는 https://shop.onle.kr 같은 쇼핑몰 주소입니다. */
export function headTags(m, { seo, shop, catalog, base }) {
  const at = p => (/^https?:/.test(p) ? p : base + p), url = at(m.path), tag = (k, n, v) => (v ? `<meta ${k}="${n}" content="${esc(v)}">` : '');
  const ld = [];
  if (m.key === 'home') ld.push({ '@type': 'WebSite', name: shop.name, url }, { '@type': 'Organization', name: shop.name, url, logo: at('/img' + '/logo.png'), telephone: shop.phone, email: shop.email, address: shop.address });
  if (m.item) ld.push({ '@type': 'Product', name: m.item.name, description: m.description, image: at(m.image), brand: { '@type': 'Brand', name: shop.name },
    offers: { '@type': 'Offer', url, priceCurrency: 'KRW', price: price(m.item, catalog, shop), availability: 'https://schema.org/InStock' } });
  const cat = m.cat ?? (m.item && CATS.find(c => c.id === m.item.cat));
  if (cat) ld.push({ '@type': 'BreadcrumbList', itemListElement: [['홈', '/'], [cat.name, `/category?c=${cat.id}`], ...(m.item ? [[m.item.name, m.path]] : [])].map(([name, p], n) => ({ '@type': 'ListItem', position: n + 1, name, item: at(p) })) });
  return [`<title>${esc(m.title)}</title>`, tag('name', 'description', m.description), tag('name', 'robots', seo.index ? '' : 'noindex'), `<link rel="canonical" href="${esc(url)}">`,
    tag('property', 'og:type', m.item ? 'product' : 'website'), tag('property', 'og:site_name', shop.name), tag('property', 'og:title', m.title), tag('property', 'og:description', m.description), tag('property', 'og:url', url), tag('property', 'og:image', at(m.image)), tag('property', 'og:locale', 'ko_KR'), tag('name', 'twitter:card', 'summary_large_image'),
    tag('name', 'naver-site-verification', seo.naver), tag('name', 'google-site-verification', seo.google),
    ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : ''].filter(Boolean).join('\n');
}
export const sitemap = base => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.values(PAGES).map(p => `<url><loc>${esc(base + p.path)}</loc></url>`).join('\n')}\n</urlset>\n`;

export function cleanSeo(b) {
  const t = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  // 메타 태그를 통째로 붙여 넣어도 코드만 꺼냅니다.
  const code = (v, label) => { const c = /content=["']([^"']+)["']/.exec(String(v ?? ''))?.[1] ?? t(v, 200); if (c && !/^[\w-]{10,100}$/.test(c)) throw new Error(`${label} 확인 코드를 다시 봐 주세요. 메타 태그를 통째로 붙여 넣어도 됩니다.`); return c; };
  const image = t(b?.image, 300).replace(/^\.\//, '/') || defaultSeo.image;
  if (!/^\/(img|uploads)\/[\w-]+(\/[\w-]+)*\.(jpg|jpeg|png|webp)$/.test(image)) throw new Error('공유 이미지를 다시 골라 주세요.');
  const pages = {};
  for (const k of Object.keys(PAGES)) {
    const own = b?.pages && Object.hasOwn(b.pages, k) ? b.pages[k] : null, title = t(own?.title, 100), description = t(own?.description, 300);
    if (title || description) pages[k] = { ...(title && { title }), ...(description && { description }) };
  }
  return { index: b?.index === true, image, naver: code(b?.naver, '네이버'), google: code(b?.google, '구글'), pages };
}
