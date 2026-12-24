// 고객이 보낸 디자인 JSON은 관리자 화면에서 다시 열리므로 허용한 모양만 통과시킵니다.
const TYPES = new Set(['IText', 'Image', 'Rect', 'Ellipse', 'Triangle', 'Path']);
const SRC = /^\/(uploads\/[0-9a-f-]{36}\.(png|jpg|webp)|img\/d-[a-z]+\.jpg)$/;
const pathOk = p => Array.isArray(p) && p.length > 0 && p.length <= 400 && p.every(c => Array.isArray(c) && c.length <= 8 && /^[MLHVCSQTAZmlhvcsqtaz]$/.test(c[0]) && c.slice(1).every(Number.isFinite));
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d., %]+\)|transparent|)$/i;

export function cleanDesign(json) {
  const bad = () => { throw new Error('디자인 데이터 형식이 올바르지 않습니다.'); };
  if (!json || typeof json !== 'object' || !Array.isArray(json.objects)) bad();
  if (json.objects.length > 300) throw new Error('요소가 너무 많습니다. 300개 이하로 줄여 주세요.');
  if (typeof json.background !== 'string' || !COLOR.test(json.background)) bad();
  const objects = json.objects.map(o => {
    if (!o || !TYPES.has(o.type)) bad();
    const out = { type: o.type };
    for (const [k, v] of Object.entries(o)) {
      if (k === 'type' || k === 'src' || k === 'path') continue;
      if (k === 'fill' || k === 'stroke') {
        if (v !== null && !(typeof v === 'string' && COLOR.test(v))) bad();
        out[k] = v;
      } else if (k === 'text' || k === 'fontFamily') {
        if (typeof v !== 'string' || v.length > 5000) bad();
        out[k] = v;
      } else if (v === null || typeof v === 'boolean' || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) {
        out[k] = v;
      }
      // 그 밖의 객체·배열 속성(clipPath, filters, pattern 등)은 편집기가 쓰지 않으므로 버립니다.
    }
    if (o.type === 'Path') { if (!pathOk(o.path)) bad(); out.path = o.path; }
    if (o.type === 'Image') {
      if (typeof o.src !== 'string' || !SRC.test(o.src)) bad();
      out.src = o.src;
    }
    return out;
  });
  return { background: json.background, objects };
}

export function cleanCatalog(input, current) {
  // 가격과 이름만 바꿀 수 있고 상품 구조는 유지합니다.
  const money = v => {
    if (!Number.isInteger(v) || v < 0 || v > 1e8) throw new Error('가격은 0 이상의 정수로 입력해 주세요.');
    return v;
  };
  return current.map(p => {
    const q = input?.find?.(x => x.id === p.id);
    if (!q) throw new Error('상품 정보가 빠졌습니다.');
    return {
      ...p, base: money(q.base), min: money(q.min),
      ...(p.join && { join: { ...p.join, perM2: money(q.join?.perM2) } }),
      options: p.options.map(o => ({
        ...o,
        choices: o.choices.map(ch => {
          const n = q.options?.find(x => x.key === o.key)?.choices?.find(x => x.id === ch.id);
          if (!n) throw new Error('옵션 정보가 빠졌습니다.');
          return { ...ch, perM2: money(n.perM2), each: money(n.each) };
        }),
      })),
    };
  });
}

export function cleanShop(b) {
  const int = (v, max, label) => {
    if (!Number.isInteger(v) || v < 0 || v > max) throw new Error(`${label} 값을 확인해 주세요.`);
    return v;
  };
  const out = {};
  for (const k of ['name', 'owner', 'bizNo', 'mailOrderNo', 'address', 'phone', 'email', 'leadTime', 'courier', 'hosting', 'termsDate']) out[k] = String(b[k] ?? '').trim().slice(0, 200);
  if (!out.name) throw new Error('상호를 입력해 주세요.');
  out.shippingFee = int(b.shippingFee, 1e6, '배송비');
  out.freeShippingOver = int(b.freeShippingOver, 1e9, '무료배송 기준');
  if (!Array.isArray(b.discounts) || b.discounts.length > 10) throw new Error('수량 할인을 확인해 주세요.');
  out.discounts = b.discounts.map(d => ({ qty: int(d.qty, 1000, '할인 수량'), rate: int(d.rate, 90, '할인율') })).sort((x, y) => x.qty - y.qty);
  return out;
}
