// 사진 모양·색감 바꾸기와 QR 만들기. 결과는 이미지 파일로 만들어 다른 사진처럼 올립니다.
import qrcode from './qrcode.js?v=75be6da9';

export async function bakePhoto(src, { cut = '', tone = '' }) {
  const img = new Image(); img.src = src; await img.decode();
  const box = ['square', 'circle'].includes(cut), side = Math.min(img.naturalWidth, img.naturalHeight), W = box ? side : img.naturalWidth, H = box ? side : img.naturalHeight;
  const z = Math.min(1, 3000 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * z); c.height = Math.round(H * z);
  const x = c.getContext('2d'), w = c.width, h = c.height;
  x.beginPath();
  if (cut === 'circle') x.arc(w / 2, h / 2, w / 2, 0, 7);
  else if (cut === 'round') x.roundRect(0, 0, w, h, Math.min(w, h) * .1);
  else if (cut === 'arch') { const r = Math.min(w / 2, h * .6); x.moveTo(0, h); x.lineTo(0, r); x.ellipse(w / 2, r, w / 2, r, 0, Math.PI, Math.PI * 2); x.lineTo(w, h); x.closePath(); }
  else x.rect(0, 0, w, h);
  x.clip(); x.drawImage(img, (img.naturalWidth - W) / 2, (img.naturalHeight - H) / 2, W, H, 0, 0, w, h);
  if (tone) {
    const d = x.getImageData(0, 0, w, h), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const g = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11;
      if (tone === 'mono') a[i] = a[i + 1] = a[i + 2] = g;
      else if (tone === 'warm') { a[i] = a[i] * .75 + g * .25 + 16; a[i + 1] = a[i + 1] * .75 + g * .25 + 4; a[i + 2] = a[i + 2] * .7 + g * .2; }
      else for (let j = 0; j < 3; j++) a[i + j] = (a[i + j] * .8 + g * .2) * .72 + 66;
    }
    x.putImageData(d, 0, 0);
  }
  const type = ['', 'square'].includes(cut) && !/\.png|image\/png|\.webp|image\/webp/.test(src) ? 'image/jpeg' : 'image/png';
  const blob = await new Promise(r => c.toBlob(r, type, .94)); if (!blob) throw new Error('사진을 바꾸지 못했습니다.');
  return new File([blob], type === 'image/png' ? 'photo.png' : 'photo.jpg', { type });
}
export async function qrFile(value) {
  qrcode.stringToBytes = v => [...new TextEncoder().encode(v)];
  const q = qrcode(0, 'M'); q.addData(value); q.make();
  const n = q.getModuleCount(), cell = Math.max(8, Math.floor(1200 / (n + 8))), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = (n + 8) * cell; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 4) * cell, (i + 4) * cell, cell, cell);
  return new File([await new Promise(r => c.toBlob(r, 'image/png'))], 'qr.png', { type: 'image/png' });
}
