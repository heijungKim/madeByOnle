// 직접 만들기에서 고른 것(디자인, 글자, 사진)을 편집기와 같은 형식의 인쇄 도안으로 조립합니다. 단위는 mm.
import { loadFont } from './render.js?v=99ecb492';
import { matOf, seeThrough } from './materials.js?v=99ecb492';

const LT = { originX: 'left', originY: 'top' };
// 글자를 주어진 상자(maxW × maxH) 안에 꽉 차게 맞춥니다.
export async function text(str, family, weight, cx, cy, maxW, maxH, fill, o = {}) {
  await loadFont(family, weight, str);
  const t = new fabric.IText(str, { fontFamily: family, fontWeight: weight, fontSize: 100, fill, textAlign: 'center', lineHeight: 1.15, ...LT, ...o });
  t.set('fontSize', Math.max(1, Math.floor(100 * Math.min(maxW / t.width, maxH / t.height, (o.cap ?? 1e9) / 100) * 10) / 10));
  t.initDimensions();
  t.setPositionByOrigin(new fabric.Point(cx, cy), 'center', 'center');
  t.setCoords();
  return t;
}
export const DESIGNS = [
  { id: 'plain', n: '글자만' }, { id: 'line', n: '가는 테두리' },
  { id: 'dune', n: '모래 언덕', ink: '#4a3524', at: .2, op: [.5, .45], wop: [.5, .24] },
  { id: 'sea', n: '고요한 바다', ink: '#ffffff', at: .8, op: [.5, .92] },
  { id: 'mist', n: '안개 산', ink: '#3a3e3a', at: .17, op: [.6, .4] },
  { id: 'arch', n: '아치', ink: '#4a3a2d', at: .22, op: [.55, 1], side: '#f1e8dd' },
  { id: 'stem', n: '잎가지', ink: '#45443a', at: .22, op: [.54, 1], side: '#f2ebe1' },
  { id: 'stone', n: '트래버틴', ink: '#3b2f25', at: .5 }, { id: 'linen', n: '리넨', ink: '#3b2f25', at: .5 },
  { id: 'char', n: '먹색', ink: '#efe4d4', at: .5 },
].map(d => (['plain', 'line'].includes(d.id) ? d : { ...d, img: `./img/d-${d.id}.jpg` }));
export const MAKER_FONTS = [
  { id: 'gm', n: 'G마켓 산스', family: 'Gmarket Sans', w: 500, spacing: 0 }, { id: 'sans', n: '프리텐다드', family: 'Pretendard Variable', spacing: 0 },
  { id: 'bat', n: '바탕체', family: 'Gowun Batang', spacing: 40 }, { id: 'serif', n: '명조체', family: 'Song Myung', spacing: 40 },
  { id: 'pen', n: '손글씨', family: 'Nanum Pen Script', spacing: 0 }, { id: 'brush', n: '붓글씨', family: 'Nanum Brush Script', spacing: 0 },
  { id: 'jua', n: '주아체', family: 'Jua', spacing: 0 }, { id: 'do', n: '도현체', family: 'Do Hyeon', spacing: 0 }, { id: 'black', n: '블랙한산스', family: 'Black Han Sans', spacing: 0 },
];
export const INKS = [['auto', '자동'], ['#2b2622', '먹색'], ['#ffffff', '흰색'], ['#7d5f3e', '브론즈'], ['#5d604d', '올리브'], ['#7a3b30', '벽돌']];

/** 사진을 상자에 꽉 차게 잘라 넣습니다. [px, py]는 남길 위치(0~1), zoom은 확대 */
export async function cover(src, x, y, w, h, [px, py] = [.5, .5], zoom = 1) {
  const i = await fabric.FabricImage.fromURL(src), W = i.width, H = i.height, k = Math.max(w / W, h / H) * zoom;
  i.set({ ...LT, left: x, top: y, width: w / k, height: h / k, cropX: (W - w / k) * px, cropY: (H - h / k) * py, scaleX: k, scaleY: k });
  i.setCoords();
  return Object.assign(i, { keepSrc: src });
}
const toJson = o => { const { keepSrc, role = 'main' } = o, j = { ...o.toObject(), role }; return keepSrc ? { ...j, src: keepSrc } : j; };
const dark = c => { const [r, g, b] = new fabric.Color(c).getSource(); return r * .3 + g * .59 + b * .11 < 130; };

/** s: { product(상품), kind, w, h, options, des, text, font, ink, photo, qr } → { json, dpi } */
export async function compose(s) {
  const { product: p, w, h } = s, mat = matOf(p.id, s.options), glass = seeThrough(p.id, s.options);
  const d = s.des === 'photo' ? { id: 'photo', img: s.photo, ink: s.light ? '#2b2622' : '#ffffff', at: s.ai ? .5 : .82, op: s.pos } : DESIGNS.find(x => x.id === s.des);
  const wide = w / h > 2.2, side = wide && d.side, round = ['oval', 'arch'].includes(s.options.shape), min = Math.min(w, h);
  const objs = [], ink = s.ink !== 'auto' ? s.ink : d.ink ?? (s.bg ? (dark(s.bg) ? '#ffffff' : '#2b2622') : mat.ink);
  const background = (!d.img && s.bg) || (glass ? 'transparent' : side || '#ffffff');
  let dpi = Infinity; const back = o => objs.push(Object.assign(o, { role: 'back' }));
  if (d.img) {
    // 아크릴은 가장자리를 맑게 남기고, 나머지는 재단 여백까지 채웁니다.
    const m = p.id === 'acrylic' && !round ? min * .05 : -p.bleed, x = side ? w * .54 : m, bw = side ? w - x - m : w - m * 2;
    if (side && glass) back(new fabric.Rect({ ...LT, left: m, top: m, width: w - m * 2, height: h - m * 2, fill: side, strokeWidth: 0 }));
    // 메뉴판에서 아래쪽 그림(아치, 잎)은 글자와 겹치지 않게 아랫부분에만 넣습니다.
    const low = d.side && !side && /\n.*\S\s+[\d,]+원?\s*$/.test(s.text), y = low ? h * .7 : m, lw = Math.min(bw, (h - m - y) * 2.2);
    if (low) back(new fabric.Rect({ ...LT, left: m, top: m, width: w - m * 2, height: h - m * 2, fill: d.side, strokeWidth: 0 }));
    const i = await cover(side || low ? d.img.replace('.jpg', 'flat.jpg') : d.img, low ? (w - lw) / 2 : x, y, low ? lw : bw, h - m - y, wide && d.wop ? d.wop : d.op, d.id === 'photo' ? s.zoom : 1);
    dpi = Math.round(25.4 / i.scaleX); back(i);
  }
  if (d.id === 'line') {
    const m = min * .07, sw = Math.max(.4, min * .006);
    back(s.options.shape === 'oval' ? new fabric.Ellipse({ ...LT, left: m, top: m, rx: w / 2 - m, ry: h / 2 - m, fill: 'transparent', stroke: ink, strokeWidth: sw }) : new fabric.Rect({ ...LT, left: m, top: m, width: w - m * 2, height: h - m * 2, fill: 'transparent', stroke: ink, strokeWidth: sw }));
  }
  const f = MAKER_FONTS.find(x => x.id === s.font), rows = s.text.split('\n').map(x => x.trim()).filter(Boolean), body = rows.join('\n');
  const cx = side ? w * .27 : w / 2, tw = (side ? .44 : round ? .66 : d.id === 'line' ? .74 : s.ai && wide ? .56 : .84) * w, o = { charSpacing: f.spacing };
  const put = async (...a) => objs.push(await text(...a, ink, { ...o, cap: w * .14 }));
  if (s.kind === 'qr') {
    const q = Math.min(w * .58, h * .5), y = h * .56;
    if (body) await put(body, f.family, f.w ?? 400, w / 2, h * .16, w * .8, h * .13);
    if (s.qr) objs.push(Object.assign(await cover(s.qr, w / 2 - q / 2, y - q / 2, q, q), { role: 'qr' }));
  } else if (rows.length > 1 && rows.slice(1).every(r => /\S\s+[\d,]+원?$/.test(r))) {
    // 메뉴판: 이름은 왼쪽, 가격은 오른쪽으로 맞춥니다.
    const sp = rows.slice(1).map(r => /^(.*\S)\s+([\d,]+원?)$/.exec(r)), n = sp.length, bh = Math.min(h * (d.side && !side ? .38 : .5), n * h * .1), bw = side ? w * .42 : w * .72, x0 = cx - bw / 2, top = h * .3;
    await put(rows[0], f.family, f.w ?? 400, cx, h * .17, bw, h * .11);
    objs.push(new fabric.Rect({ ...LT, left: x0, top: h * .245, width: bw, height: Math.max(.3, h * .0015), fill: ink, strokeWidth: 0 }));
    const l = await text(sp.map(x => x[1]).join('\n'), f.family, f.w ?? 400, cx, top + bh / 2, bw * .66, bh, ink, { ...o, lineHeight: 1.5, textAlign: 'left', cap: w * .07 });
    const r = await text(sp.map(x => x[2]).join('\n'), f.family, f.w ?? 400, cx, top + bh / 2, bw, bh, ink, { ...o, lineHeight: 1.5, textAlign: 'right', cap: l.fontSize });
    l.setPositionByOrigin(new fabric.Point(x0, top + bh / 2), 'left', 'center'); r.setPositionByOrigin(new fabric.Point(x0 + bw, top + bh / 2), 'right', 'center');
    l.setCoords(); r.setCoords(); objs.push(l, r);
  } else if (body) {
    const mid = !d.img || wide || s.options.shape === 'oval', hand = f.id === 'pen' || f.id === 'brush';
    await put(body, f.family, f.w ?? 400, cx, h * (mid ? .5 : d.at), tw, h * (wide ? (hand ? .7 : .46) : d.at === .5 || !d.img ? .5 : .24));
  }
  return { json: { background, objects: objs.map(toJson) }, dpi, ink };
}
