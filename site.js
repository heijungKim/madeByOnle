// 관리자가 정한 값(단가, 상점 정보, 검색 설정)을 파일 하나(site.json)로 주고받습니다. 기본값과 다른 것만 담습니다.
import { defaultCatalog, defaultShop } from './catalog.js?v=7600fd95';
import { cleanShop } from './validate.js?v=7600fd95';
import { cleanSeo, defaultSeo } from './seo.js?v=7600fd95';
import { cleanAi, defaultAi } from './ai.js?v=7600fd95';

export const basic = () => structuredClone({ catalog: defaultCatalog, shop: defaultShop, seo: defaultSeo, ai: defaultAi });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** 상품의 모든 단가 칸: [이름, 담긴 객체, 키] */
const cells = p => [['base', p, 'base'], ['min', p, 'min'], ...(p.join ? [['join', p.join, 'perM2']] : []),
  ...p.options.flatMap(o => o.choices.flatMap(c => ['perM2', 'each'].map(k => [`${o.key}.${c.id}.${k}`, c, k])))];

/** b와 다른 a의 값만 모읍니다. */
export function diff(a, b) {
  const products = {};
  for (const q of b.catalog) {
    const p = a.catalog.find(x => x.id === q.id), was = new Map(cells(q).map(([n, o, k]) => [n, o[k]]));
    if (p) for (const [n, o, k] of cells(p)) if (was.has(n) && o[k] !== was.get(n)) (products[p.id] ??= {})[n] = o[k];
  }
  const pick = k => Object.fromEntries(Object.keys(b[k] ?? {}).filter(x => a[k]?.[x] !== undefined && !same(a[k][x], b[k][x])).map(x => [x, a[k][x]]));
  return { products, shop: pick('shop'), seo: pick('seo'), ai: pick('ai') };
}
export const count = d => Object.values(d.products).reduce((n, p) => n + Object.keys(p).length, 0) + Object.keys(d.shop).length + Object.keys(d.seo).length + Object.keys(d.ai).length;

/** 파일 내용을 덮어씁니다. 모르는 이름은 건너뛰고, 잘못된 묶음은 통째로 무시합니다. */
export function apply(target, file) {
  for (const p of target.catalog) for (const [n, o, k] of cells(p)) { const v = file?.products?.[p.id]?.[n]; if (Number.isInteger(v) && v >= 0 && v <= 1e8) o[k] = v; }
  try { if (file?.shop) target.shop = cleanShop({ ...target.shop, ...file.shop }); } catch { /* 기본값 유지 */ }
  try { if (file?.seo) target.seo = cleanSeo({ ...target.seo, ...file.seo }); } catch { /* 기본값 유지 */ }
  try { if (file?.ai) target.ai = cleanAi({ ...target.ai, ...file.ai }); } catch { /* 기본값 유지 */ }
  return target;
}
