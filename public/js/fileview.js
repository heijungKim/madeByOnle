// 완성 파일을 화면에서 미리 그립니다. 파일은 이 브라우저 안에서만 읽고, 큰 도구는 필요한 형식일 때만 내려받습니다.
const V = new URL('../vendor/viewer/', import.meta.url).href, MAX = 1600;
const no = m => { throw new Error(m); };
const paper = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const shrink = (w, h) => Math.min(1, MAX / Math.max(w, h));
const script = n => new Promise((ok, fail) => document.head.append(Object.assign(document.createElement('script'), { src: V + n, onload: ok, onerror: () => fail(new Error('미리보기 도구를 불러오지 못했습니다.')) })));
let tiff;

async function image(blob, box) {
  const url = URL.createObjectURL(blob);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const w = box?.[0] ?? im.naturalWidth, h = box?.[1] ?? im.naturalHeight, z = box ? MAX / Math.max(w, h) : shrink(w, h), c = paper(w * z, h * z), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    return { canvas: c, w, h, px: !box };
  } finally { URL.revokeObjectURL(url); }
}
async function svg(file) {
  const el = new DOMParser().parseFromString(await file.text(), 'image/svg+xml').documentElement, n = a => parseFloat(el.getAttribute(a));
  const vb = (el.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number), abs = a => !/%/.test(el.getAttribute(a) ?? '%');
  const w = vb[2] || (abs('width') && n('width')), h = vb[3] || (abs('height') && n('height'));
  if (el.localName !== 'svg' || !(w > 0 && h > 0)) no('SVG 파일의 크기를 읽지 못했습니다.');
  const z = MAX / Math.max(w, h); if (!vb[3]) el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.setAttribute('width', w * z); el.setAttribute('height', h * z);
  return image(new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' }), [w, h]);
}
async function pdf(file) {
  const lib = await import(`${V}pdf.min.mjs`); lib.GlobalWorkerOptions.workerSrc = `${V}pdf.worker.min.mjs`;
  const job = lib.getDocument({ data: await file.arrayBuffer(), cMapUrl: `${V}cmaps/`, cMapPacked: true, standardFontDataUrl: `${V}standard_fonts/`, wasmUrl: `${V}wasm/`, iccUrl: `${V}iccs/` });
  try {
    const doc = await job.promise, page = await doc.getPage(1), a = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: MAX / Math.max(a.width, a.height) }), c = paper(vp.width, vp.height);
    await page.render({ canvas: c, viewport: vp }).promise;
    return { canvas: c, w: a.width, h: a.height, pages: doc.numPages };
  } catch (e) { no(e?.name === 'PasswordException' ? '암호가 걸린 파일이라 미리볼 수 없습니다. 암호를 풀어 다시 올려 주세요.' : '파일을 읽지 못해 미리보기를 만들지 못했습니다.'); }
  finally { job.destroy(); }
}
async function tif(blob) {
  await (tiff ??= script('pako_inflate.min.js').then(() => script('utif.js')).catch(e => { tiff = null; throw e; }));
  const buf = await blob.arrayBuffer(), all = self.UTIF.decode(buf), d = all.find(i => i.t256 && i.t257) ?? no('TIF 파일을 읽지 못했습니다.'), w = d.t256[0], h = d.t257[0];
  if (w * h > 15e7) no('사진이 아주 커서 화면에서는 미리볼 수 없습니다. 주문에는 문제가 없습니다.');
  self.UTIF.decodeImage(buf, d, all);
  const full = paper(w, h); full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(self.UTIF.toRGBA8(d).buffer), w, h), 0, 0);
  const z = shrink(w, h), c = paper(w * z, h * z), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, c.width, c.height);
  return { canvas: c, w, h, px: true, pages: all.length };
}
// 포토샵 파일 끝에 들어 있는 합쳐진 그림을 필요한 줄만 읽습니다.
async function psd(file) {
  const at = async (a, n) => new DataView(await file.slice(a, a + n).arrayBuffer()), v = await at(0, 30);
  if (v.byteLength < 30 || v.getUint32(0) !== 0x38425053) no('PSD 파일을 읽지 못했습니다.');
  const big = v.getUint16(4) === 2, ch = v.getUint16(12), h = v.getUint32(14), w = v.getUint32(18), deep = v.getUint16(22), mode = v.getUint16(24), pal = mode === 2 && new Uint8Array(await file.slice(30, 798).arrayBuffer());
  if (![8, 16].includes(deep) || ![1, 2, 3, 4].includes(mode)) no('이 색상 방식의 PSD는 화면에서 미리볼 수 없습니다. 주문에는 문제가 없습니다.');
  let p = 30 + v.getUint32(26); p += 4 + (await at(p, 4)).getUint32(0);
  const len = await at(p, 8); p += big ? 8 + Number(len.getBigUint64(0)) : 4 + len.getUint32(0);
  const pack = (await at(p, 2)).getUint16(0); p += 2;
  if (pack > 1) no('이 압축 방식의 PSD는 화면에서 미리볼 수 없습니다. 주문에는 문제가 없습니다.');
  const use = mode === 4 ? 4 : mode === 3 ? 3 : 1, bytes = deep / 8, line = w * bytes, z = shrink(w, h), c = paper(w * z, h * z), x = c.getContext('2d'), out = x.createImageData(c.width, c.height), starts = [];
  if (pack) {
    const size = big ? 4 : 2, t = await at(p, h * ch * size); let q = p + h * ch * size;
    for (let i = 0; i < h * use; i++) { starts.push(q); q += big ? t.getUint32(i * 4) : t.getUint16(i * 2); }
    starts.push(q);
  } else for (let i = 0; i <= h * use; i++) starts.push(p + i * line);
  const plane = [];
  for (let k = 0; k < use; k++) {
    const from = starts[k * h], raw = new Uint8Array(await file.slice(from, starts[(k + 1) * h]).arrayBuffer()), to = plane[k] = new Uint8Array(c.width * c.height), row = new Uint8Array(line);
    for (let y = 0; y < c.height; y++) {
      const sy = Math.min(h - 1, Math.floor((y + .5) * h / c.height)); let i = starts[k * h + sy] - from; const end = starts[k * h + sy + 1] - from;
      if (!pack) row.set(raw.subarray(i, end));
      else for (let o = 0; i < end && o < line;) { const n = raw[i++]; if (n < 128) { for (let j = 0; j <= n && o < line; j++) row[o++] = raw[i++]; } else if (n > 128) { row.fill(raw[i++], o, o += 257 - n); } }
      for (let q = 0; q < c.width; q++) to[y * c.width + q] = row[Math.min(w - 1, Math.floor((q + .5) * w / c.width)) * bytes];
    }
  }
  for (let i = 0, d = out.data; i < plane[0].length; i++) {
    const [a, b, e, f] = plane, g = a[i], o = i * 4;
    if (pal) { d[o] = pal[g]; d[o + 1] = pal[256 + g]; d[o + 2] = pal[512 + g]; } else if (mode === 1) d[o] = d[o + 1] = d[o + 2] = g;
    else if (mode === 3) { d[o] = g; d[o + 1] = b[i]; d[o + 2] = e[i]; } else { d[o] = g * f[i] / 255; d[o + 1] = b[i] * f[i] / 255; d[o + 2] = e[i] * f[i] / 255; }
    d[o + 3] = 255;
  }
  x.putImageData(out, 0, 0); return { canvas: c, w, h, px: true };
}

/** 파일 => { canvas, w, h, px: 사진인지, pages }. 그릴 수 없으면 이유를 담아 던집니다. */
export async function viewFile(file) {
  const ext = /\.(\w+)$/.exec(file.name)?.[1].toLowerCase();
  if (['png', 'jpg', 'jpeg'].includes(ext)) return image(file).catch(() => no('사진을 읽지 못했습니다. 파일이 손상되지 않았는지 확인해 주세요.'));
  if (ext === 'svg') return svg(file);
  if (ext === 'psd') return psd(file);
  if (ext === 'tif' || ext === 'tiff') return tif(file).catch(e => no(/[가-힣]/.test(e.message) ? e.message : 'TIF 파일을 읽지 못해 미리보기를 만들지 못했습니다.'));
  if (ext === 'pdf') return pdf(file);
  if (ext === 'ai' && (await file.slice(0, 1024).text()).includes('%PDF')) return pdf(file);
  if (ext === 'zip') no('압축 파일은 미리볼 수 없습니다. 담당자가 열어서 확인합니다.');
  no(`이 ${ext.toUpperCase()} 파일은 화면에서 미리볼 수 없습니다. PDF로 저장해 올리면 미리볼 수 있습니다.`);
}
