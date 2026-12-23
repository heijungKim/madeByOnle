// 직접 만들기의 장식. 24×24 칸에 그린 길(path)이며 line이면 선으로, 아니면 면으로 칠합니다.
const petal = Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180, x = 12 + 5.2 * Math.cos(a), y = 12 + 5.2 * Math.sin(a), r = 3.7; return `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`; }).join('');
const rays = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `M${(12 + 7.2 * Math.cos(a)).toFixed(2)} ${(12 + 7.2 * Math.sin(a)).toFixed(2)}L${(12 + 10 * Math.cos(a)).toFixed(2)} ${(12 + 10 * Math.sin(a)).toFixed(2)}`; }).join('');
const star = Array.from({ length: 10 }, (_, i) => { const a = (i * 36 - 90) * Math.PI / 180, r = i % 2 ? 4.4 : 10.5; return `${i ? 'L' : 'M'}${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; }).join('') + 'z';
export const SHAPES = [
  { id: 'rect', n: '사각형', d: 'M3 6h18v12H3z' }, { id: 'oval', n: '원', d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z' }, { id: 'frame', n: '테두리', d: 'M3 5h18v14H3z', line: 1 },
  { id: 'bar', n: '선', d: 'M2 12h20', line: 1 }, { id: 'wave', n: '물결', d: 'M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0', line: 1 }, { id: 'arrow', n: '화살표', d: 'M3 12h18M14 5l7 7-7 7', line: 1 },
  { id: 'heart', n: '하트', d: 'M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 9 2.2C21 15 12 20.5 12 20.5z' }, { id: 'star', n: '별', d: star }, { id: 'spark', n: '반짝임', d: 'M12 2c1 6.5 3.5 9 10 10-6.5 1-9 3.5-10 10-1-6.5-3.5-9-10-10 6.5-1 9-3.5 10-10z' },
  { id: 'leaf', n: '잎', d: 'M4 20C3 10 9 4 20 4c0 11-6 17-16 16z' }, { id: 'flower', n: '꽃', d: petal }, { id: 'sun', n: '해', d: `M7.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z${rays}`, line: 1 },
  { id: 'talk', n: '말풍선', d: 'M3 4h18v12h-9l-5 5v-5H3z', line: 1 }, { id: 'pin', n: '위치', d: 'M12 22C7 16 5 13 5 9.5a7 7 0 0 1 14 0C19 13 17 16 12 22zM9.5 9.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0z', line: 1 },
  { id: 'phone', n: '전화', d: 'M5 3h4l2 5-2.5 2a11 11 0 0 0 5.5 5.5l2-2.5 5 2v4c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 2-2z', line: 1 }, { id: 'clock', n: '시계', d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM12 7v5l3.5 2', line: 1 },
  { id: 'wifi', n: '와이파이', d: 'M2.5 9.5a14 14 0 0 1 19 0M6 13a9 9 0 0 1 12 0M9.3 16.3a4 4 0 0 1 5.4 0M12 19.5v.1', line: 1 }, { id: 'cup', n: '커피', d: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3', line: 1 },
];
export const icon = s => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.d}" ${s.line ? 'fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"' : 'fill="currentColor"'}/></svg>`;
export function shapeObject(id, size, color) {
  const s = SHAPES.find(x => x.id === id);
  const o = new fabric.Path(s.d, { originX: 'left', originY: 'top', name: s.n, strokeLineCap: 'round', strokeLineJoin: 'round', ...(s.line ? { fill: 'transparent', stroke: color, strokeWidth: 1.2 } : { fill: color, strokeWidth: 0 }) });
  const k = size / Math.max(o.width, o.height); o.set({ scaleX: k, scaleY: k });
  return o;
}
