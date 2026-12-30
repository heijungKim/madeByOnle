// 결제 후 AI 디자인의 규칙. 서버, 관리자 화면, 미리보기가 함께 씁니다. OpenAI에 요청하는 부분은 src/openai.js에 있습니다.
export const defaultAi = { on: true, base: 5, over: 50000, more: 5, quality: 'high', daily: 100 };
export const QUALITY = { medium: '보통', high: '높음', xhigh: '아주 높음' };

export function cleanAi(b) {
  const int = (k, min, max, label) => { const v = b?.[k]; if (!Number.isInteger(v) || v < min || v > max) throw new Error(`${label}은(는) ${min}~${max.toLocaleString('ko-KR')} 사이로 입력해 주세요.`); return v; };
  if (!Object.hasOwn(QUALITY, b?.quality)) throw new Error('그림 품질을 골라 주세요.');
  return { on: b.on === true, base: int('base', 0, 50, '기본 횟수'), over: int('over', 0, 1e8, '추가 기준 금액'), more: int('more', 0, 50, '추가 횟수'), quality: b.quality, daily: int('daily', 1, 10000, '하루 한도') };
}
/** 주문한 상품 한 줄에 주는 횟수. 수량이 아니라 그 줄의 금액으로 정합니다. */
export const quotaOf = (total, ai) => (ai.on ? ai.base + (ai.more && total >= ai.over ? ai.more : 0) : 0);

const MAX = 2560, AREA = 2560 * 1440, LEAST = 655360; // OpenAI가 받는 크기: 16의 배수, 비율 3:1까지. 3840px까지 받지만 2560×1440보다 크면 결과와 요금이 들쭉날쭉할 수 있어 여기까지만 씁니다.
/** 인쇄할 크기(mm)에 맞춰 요청할 그림 크기와, 그 그림에서 실제로 인쇄될 부분 */
export function sizeOf(w, h, minDpi) {
  const r = Math.min(3, Math.max(w, h) / Math.min(w, h)), need = Math.max(w, h) / 25.4 * minDpi * 1.05;
  let long = Math.floor(Math.min(MAX, need) / 16) * 16;
  const short = () => Math.ceil(long / r / 16) * 16;
  while (long * short() < LEAST) long += 16;
  while (long * short() > AREA) long -= 16;
  const px = w >= h ? [long, short()] : [short(), long], k = Math.max(w / px[0], h / px[1]);
  return { size: px.join('x'), dpi: Math.round(25.4 / k), keep: [Math.min(1, w / k / px[0]), Math.min(1, h / k / px[1])] };
}

/** 고객이 적은 설명을 인쇄용 그림 요청으로 바꿉니다. 글자는 그리지 않게 하고 편집기에서 따로 얹습니다. */
/** 무엇을 적을지 막막한 손님을 위한 예시. 누르면 칸에 그대로 들어갑니다. id는 둘러보기에서 미리 그려 둔 그림 이름입니다. */
export const WISHES = [
  { id: 'blossom', name: '봄 축제', wish: '벚꽃이 흩날리는 봄 축제 배경, 연분홍과 하늘색' },
  { id: 'opening', name: '가게 개업', wish: '새로 문 여는 가게를 축하하는 꽃과 리본, 크림색과 초록색' },
  { id: 'sports', name: '체육대회', wish: '체육대회 응원 분위기, 파란색과 노란색 색종이' },
  { id: 'autumn', name: '가을', wish: '가을 단풍 숲, 따뜻한 주황색' },
];
export const FIXES = [{ name: '연하고 여유 있게', wish: '색을 더 연하게 하고 가운데를 더 비워 주세요' }];
export function promptOf({ product, w, h, wish, mood = '', clear = false, keep = [1, 1], fix = false, ref = false }) {
  const pct = n => Math.round(n * 100), band = keep[1] < .97 ? `세로로 가운데 ${pct(keep[1])}%` : keep[0] < .97 ? `가로로 가운데 ${pct(keep[0])}%` : '';
  return [
    fix ? '첫 번째 이미지는 지금까지 만든 인쇄용 그림이다. 아래 요청대로만 고치고 나머지 구도와 색은 유지한다.' : `"${product}"(가로 ${w}mm, 세로 ${h}mm)에 그대로 인쇄할 평면 그림을 만든다.`,
    ref ? `${fix ? '두 번째' : '첨부한'} 이미지는 고객이 준 참고 사진이다. 그 속의 대상이나 분위기를 자연스럽게 살린다.` : '',
    `고객 요청: ${wish}`, mood ? `분위기: ${mood}` : '',
    '지킬 것:',
    '- 인쇄물 자체의 그림만 그린다. 벽에 걸린 모습, 제품 사진, 액자, 테두리 여백, 그림자는 넣지 않는다.',
    '- 글자, 숫자, 로고, 상표, 서명, 워터마크를 넣지 않는다. 문구는 나중에 따로 얹는다.',
    '- 문구를 얹을 수 있도록 가운데에 무늬가 적고 차분한 자리를 넉넉히 남긴다.',
    clear ? '- 배경은 투명하게 두고 그림만 그린다.' : '- 그림이 네 변 끝까지 이어지게 채운다.',
    band ? `- ${band}만 인쇄되고 나머지는 잘린다. 중요한 것은 모두 그 안에 둔다.` : '',
  ].filter(Boolean).join('\n');
}
