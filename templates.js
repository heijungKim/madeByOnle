import { text } from './compose.js?v=6d668958';

const rect = (left, top, width, height, fill) => new fabric.Rect({ originX: 'left', originY: 'top', left, top, width, height, fill });

// 가로형은 글자를 옆으로, 세로형은 줄을 나눠 배치합니다.
export const TEMPLATES = [
  { name: '문 여는 날', make: async (w, h) => ({
    background: '#2b2622',
    objects: [
      await text(w > h * 1.4 ? '오늘, 문을 엽니다' : '오늘,\n문을\n엽니다', 'Gmarket Sans', 700, w / 2, h * 0.44, w * 0.8, h * 0.5, '#f3e8da'),
      await text('가게 이름을 적어 주세요', 'Gmarket Sans', 700, w / 2, h * 0.83, w * 0.6, h * 0.11, '#cdb798'),
    ] }) },
  { name: '축하하는 날', make: async (w, h) => ({
    background: '#f4eee6',
    objects: [
      new fabric.Ellipse({ originX: 'left', originY: 'top', left: w / 2 - Math.min(w, h) * 0.46, top: h / 2 - Math.min(w, h) * 0.46, rx: Math.min(w, h) * 0.46, ry: Math.min(w, h) * 0.46, fill: '#ffffff' }),
      await text(w > h * 1.4 ? '생일 축하해' : '생일\n축하해', 'Gmarket Sans', 700, w / 2, h * 0.46, w * 0.78, h * 0.42, '#7a3b30'),
      await text('늘 고마운 마음을 담아', 'Gmarket Sans', 700, w / 2, h * 0.8, w * 0.5, h * 0.09, '#6f645a'),
    ] }) },
  { name: '임대 문의', make: async (w, h) => ({
    background: '#ffd21f',
    objects: [
      await text(w > h * 2.5 ? '임대문의' : '임대\n문의', 'Black Han Sans', 400, w / 2, h * 0.38, w * 0.86, h * 0.54, '#2b2622'),
      rect(-10, h * 0.7, w + 20, h * 0.3 + 10, '#2b2622'),
      await text('010-0000-0000', 'Noto Sans KR', 900, w / 2, h * 0.85, w * 0.78, h * 0.2, '#ffd21f'),
    ] }) },
  { name: '오픈 이벤트', make: async (w, h) => ({
    background: '#7a3b30',
    objects: [
      await text('매장 이름을 적어 주세요', 'Do Hyeon', 400, w / 2, h * 0.17, w * 0.8, h * 0.13, '#ffffff'),
      await text(w > h * 1.4 ? '그랜드 오픈' : '그랜드\n오픈', 'Black Han Sans', 400, w / 2, h * 0.5, w * 0.88, h * 0.46, '#f3e8da'),
      await text('전 품목 20% 할인', 'Do Hyeon', 400, w / 2, h * 0.84, w * 0.8, h * 0.14, '#ffffff'),
    ] }) },
  { name: '안내문', make: async (w, h) => ({
    background: '#ffffff',
    objects: [
      rect(-10, -10, w + 20, h * 0.27 + 10, '#5d604d'),
      await text('안내 말씀', 'Noto Sans KR', 700, w / 2, h * 0.135, w * 0.7, h * 0.15, '#ffffff'),
      await text('안내할 내용을 적어 주세요.\n두 줄 정도가 잘 보입니다.', 'Noto Sans KR', 400, w / 2, h * 0.58, w * 0.82, h * 0.34, '#2b2622'),
    ] }) },
  { name: '명판', make: async (w, h) => ({
    background: 'transparent',
    objects: [
      await text('상호 또는 이름', 'Nanum Myeongjo', 800, w / 2, h * 0.42, w * 0.72, h * 0.28, '#2b2622'),
      rect(w * 0.4, h * 0.6, w * 0.2, Math.max(0.6, h * 0.006), '#2b2622'),
      await text('COMPANY NAME', 'Nanum Myeongjo', 400, w / 2, h * 0.7, w * 0.5, h * 0.1, '#2b2622'),
    ] }) },
];
