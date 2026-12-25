// 브라우저(실시간 견적)와 서버(실제 결제 금액)가 함께 쓰는 가격 계산. 결제 금액은 항상 서버 계산값입니다.
export const MAX_QTY = 1000;

export function sizeError(p, w, h) {
  if (!Number.isInteger(w) || !Number.isInteger(h) || w <= 0 || h <= 0) return '크기는 mm 단위 정수로 입력해 주세요.';
  if (p.fixedSizes) {
    return p.fixedSizes.some(([a, b]) => a === w && b === h) ? null : '제공하는 규격 중에서 선택해 주세요.';
  }
  const short = Math.min(w, h), long = Math.max(w, h);
  if (short < p.minSide) return `한 변은 ${p.minSide}mm 이상이어야 합니다.`;
  if (short > p.maxShort) return `짧은 변은 ${p.maxShort.toLocaleString('ko-KR')}mm까지 제작할 수 있습니다.`;
  if (long > p.maxLong) return `긴 변은 ${p.maxLong.toLocaleString('ko-KR')}mm까지 제작할 수 있습니다.`;
  return null;
}

export function defaultOptions(p) {
  return Object.fromEntries(p.options.map(o => [o.key, o.choices[0].id]));
}

/** 지금 파는 것만 고릅니다. off는 판매를 끝낸 상품이나 옵션으로, 예전 주문을 읽기 위해서만 남겨 둡니다. now로 지정한 것은 함께 보여 줍니다. */
export const live = (list, now) => list.filter(x => !x.off || x.id === now);
/** 새 주문에 판매를 끝낸 것이 들어 있으면 그 이름 */
export const ended = (p, options) => (p.off ? p.name : p.options.map(o => o.choices.find(c => c.id === options?.[o.key])).find(c => c?.off)?.label);

export function resolveOptions(p, options) {
  return p.options.map(o => {
    const choice = o.choices.find(x => x.id === options?.[o.key]);
    if (!choice) throw new Error(`${o.label} 옵션을 선택해 주세요.`);
    return { key: o.key, label: o.label, choice };
  });
}

/** 천 한 장으로 만들 수 있는 높이를 넘어 이어 붙여야 하는 크기인지 */
export const joined = (p, w, h) => !!p.join && Math.min(w, h) > p.join.over;

export function priceItem(p, { w, h, options, qty }, shop) {
  const err = sizeError(p, w, h);
  if (err) throw new Error(err);
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new Error(`수량은 1~${MAX_QTY}개로 입력해 주세요.`);
  const picked = resolveOptions(p, options);
  const area = (w * h) / 1e6;
  const join = joined(p, w, h);
  const perM2 = p.base + (join ? p.join.perM2 : 0) + picked.reduce((s, o) => s + o.choice.perM2, 0);
  const each = picked.reduce((s, o) => s + o.choice.each, 0);
  const unit = Math.round((Math.max(p.min, area * perM2) + each) / 100) * 100;
  const rate = shop.discounts.reduce((r, d) => (qty >= d.qty ? Math.max(r, d.rate) : r), 0);
  const total = Math.round((unit * qty * (100 - rate)) / 100 / 100) * 100;
  return { unit, rate, total, optionText: [...picked.map(o => `${o.label}: ${o.choice.label}`), ...(join ? ['제작: 이어 붙임'] : [])].join(' / ') };
}

export function shippingFee(itemsTotal, method, shop) {
  if (method === 'pickup') return 0;
  return itemsTotal >= shop.freeShippingOver ? 0 : shop.shippingFee;
}

export const won = n => `${Number(n).toLocaleString('ko-KR')}원`;
/** 크기 표기. 디자인 없는 기성품(1×1)은 규격 옵션으로 보이므로 비웁니다. */
export const dim = (w, h) => (w === 1 && h === 1 ? '' : `${Number(w).toLocaleString('ko-KR')} × ${Number(h).toLocaleString('ko-KR')}mm`);
const BANK = { '03': '기업', '06': '국민', '07': '수협', '11': '농협', '20': '우리', '23': 'SC제일', '31': 'iM뱅크', '32': '부산', '34': '광주', '35': '제주', '37': '전북', '39': '경남', '45': '새마을금고', '48': '신협', '71': '우체국', '81': '하나', '88': '신한', '89': '케이뱅크', '90': '카카오뱅크', '92': '토스뱅크' };
export const vbankText = v => `${BANK[v.bankCode] ?? `은행코드 ${v.bankCode}`} ${v.accountNumber}, ${String(v.dueDate ?? '').replace('T', ' ').slice(0, 16)}까지`;
