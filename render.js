// 편집기 미리보기와 관리자 인쇄 파일이 같은 코드로 그려지도록 모아 둔 모듈. 좌표 1단위 = 1mm.
export const FONTS = [
  ['G마켓 산스', 'Gmarket Sans', 500], ['G마켓 산스 굵게', 'Gmarket Sans', 700], ['G마켓 산스 가늘게', 'Gmarket Sans', 300],
  ['프리텐다드', 'Pretendard Variable', 400], ['프리텐다드 굵게', 'Pretendard Variable', 700], ['프리텐다드 아주 굵게', 'Pretendard Variable', 900],
  ['고딕 굵게', 'Noto Sans KR', 700], ['고딕 아주 굵게', 'Noto Sans KR', 900], ['고딕 보통', 'Noto Sans KR', 400],
  ['블랙한산스', 'Black Han Sans', 400], ['도현', 'Do Hyeon', 400], ['주아', 'Jua', 400], ['고운돋움', 'Gowun Dodum', 400],
  ['나눔명조', 'Nanum Myeongjo', 400], ['나눔명조 굵게', 'Nanum Myeongjo', 800], ['고운바탕', 'Gowun Batang', 400], ['고운바탕 굵게', 'Gowun Batang', 700], ['송명', 'Song Myung', 400], ['나눔손글씨 펜', 'Nanum Pen Script', 400], ['나눔손글씨 붓', 'Nanum Brush Script', 400],
].map(([label, family, weight]) => ({ label, family, weight, id: `${family}|${weight}` }));

export async function loadFont(family, weight, text) {
  await document.fonts.load(`${weight} 40px "${family}"`, text || '가');
  fabric.cache.clearFontCache(family);
}
export async function revive(json) {
  await Promise.all(json.objects.filter(o => o.type === 'IText').map(o => loadFont(o.fontFamily, o.fontWeight, o.text)));
  return fabric.util.enlivenObjects(structuredClone(json.objects));
}

export function shapePath(ctx, shape, w, h) {
  if (shape === 'oval') ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (shape === 'round') ctx.roundRect(0, 0, w, h, Math.min(w, h) * 0.06);
  else if (shape === 'arch') { const ry = Math.min(w / 2, h * 0.6); ctx.moveTo(0, h); ctx.lineTo(0, ry); ctx.ellipse(w / 2, ry, w / 2, ry, 0, Math.PI, Math.PI * 2); ctx.lineTo(w, h); ctx.closePath(); }
  else ctx.rect(0, 0, w, h);
}

/** 도안을 캔버스로 그립니다. bleed(mm)는 사방에 더하는 재단 여백, plate는 투명한 도안 뒤에 깔아 볼 판 색(장바구니 그림용)입니다. */
export async function renderDesign({ json, w, h, scale, bleed = 0, shape = null, plate = '' }) {
  const pw = Math.round((w + bleed * 2) * scale), ph = Math.round((h + bleed * 2) * scale);
  const sc = new fabric.StaticCanvas(document.createElement('canvas'), { width: pw, height: ph, enableRetinaScaling: false, renderOnAddRemove: false });
  const objects = await revive(json);
  // 캐시를 쓰면 큰 출력에서 흐려지므로 끕니다.
  objects.forEach(o => o.set({ objectCaching: false }));
  sc.add(...objects);
  sc.setViewportTransform([scale, 0, 0, scale, bleed * scale, bleed * scale]);
  sc.renderAll();
  const out = document.createElement('canvas');
  out.width = pw; out.height = ph;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('이 크기는 브라우저에서 만들 수 없습니다. 해상도를 낮춰 주세요.');
  if (shape) { ctx.save(); ctx.scale(scale, scale); ctx.beginPath(); shapePath(ctx, shape, w, h); ctx.restore(); ctx.clip(); }
  if (plate) { ctx.fillStyle = plate; ctx.fillRect(0, 0, pw, ph); }
  if (json.background && json.background !== 'transparent') { ctx.fillStyle = json.background; ctx.fillRect(0, 0, pw, ph); }
  ctx.drawImage(sc.lowerCanvasEl, 0, 0);
  await sc.dispose();
  return out;
}

const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

/** PNG에 DPI를 기록해서 출력 프로그램에서 실제 크기로 열리게 합니다. */
export async function pngWithDpi(canvas, dpi) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('파일이 너무 커서 만들지 못했습니다. 해상도를 낮춰 주세요.');
  const chunk = new DataView(new ArrayBuffer(21)), ppm = Math.round(dpi / 0.0254);
  chunk.setUint32(0, 9);
  [...'pHYs'].forEach((ch, i) => chunk.setUint8(4 + i, ch.charCodeAt(0)));
  chunk.setUint32(8, ppm); chunk.setUint32(12, ppm); chunk.setUint8(16, 1);
  chunk.setUint32(17, crc(new Uint8Array(chunk.buffer, 4, 13)));
  return new Blob([blob.slice(0, 33), chunk.buffer, blob.slice(33)], { type: 'image/png' });
}

/** 편집 화면을 화면 배율보다 촘촘하게(최소 2배) 그립니다. 브라우저를 확대해도 흐려지지 않게 크기를 맞출 때마다 부릅니다. */
export const sharpen = () => fabric.config.configure({ devicePixelRatio: Math.min(4, Math.max(2, window.devicePixelRatio || 1)) });

// 큰 사진을 화면 크기로 한 번에 줄이면 가는 선과 글자가 깨져 보입니다. 절반씩 줄인 그림을 만들어 두고, 그릴 크기에 가장 가까운 것을 씁니다.
// 원본은 그대로 두므로 저장하는 도안과 인쇄 파일의 화질은 바뀌지 않습니다.
const halves = new WeakMap();
function half(el, n) {
  const list = halves.get(el) ?? [el]; halves.set(el, list);
  while (list.length <= n) {
    const a = list.at(-1), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((a.naturalWidth || a.width) / 2)); c.height = Math.max(1, Math.round((a.naturalHeight || a.height) / 2));
    const x = c.getContext('2d'); if (!x) return a;
    x.imageSmoothingQuality = 'high'; x.drawImage(a, 0, 0, c.width, c.height); list.push(c);
  }
  return list[n];
}
const drawOriginal = fabric.FabricImage.prototype._renderFill;
fabric.FabricImage.prototype._renderFill = function (ctx) {
  const el = this._element, m = ctx.getTransform(), shown = Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)); // 원본 1px이 화면에서 차지하는 px
  const W = el?.naturalWidth || el?.width, H = el?.naturalHeight || el?.height, n = Math.min(6, Math.floor(Math.log2(1 / shown) + .01));
  ctx.imageSmoothingQuality = 'high';
  if (!W || !(n >= 1) || this._filterScalingX !== 1 || this._filterScalingY !== 1 || el !== this._originalElement) return drawOriginal.call(this, ctx);
  const pic = half(el, n), x = Math.max(0, this.cropX), y = Math.max(0, this.cropY), w = Math.min(this.width, W - x), h = Math.min(this.height, H - y), kx = pic.width / W, ky = pic.height / H;
  ctx.drawImage(pic, x * kx, y * ky, w * kx, h * ky, -this.width / 2, -this.height / 2, w, h);
};
