// 진열 상품: 상품 설정(가격·옵션) 위에 용도별 크기와 옵션, 첫 도안을 미리 골라 둔 목록입니다.
import { priceItem, defaultOptions, won } from './pricing.js';

export const CATS = [
  { id: 'acrylic', name: '아크릴', products: ['acrylic'], desc: '맑은 판에 사진과 이름을 담습니다. 책상 위에도, 벽에도 어울립니다.' },
  { id: 'banner', name: '현수막·배너', products: ['banner', 'xbanner'], desc: '가게 앞과 행사장에서 멀리서도 먼저 보입니다.' },
  { id: 'sheet', name: '출력물·스티커', products: ['print', 'sheet'], desc: '벽에 걸고, 유리창에 붙이고, 포장에 더합니다.' },
  { id: 'board', name: '보드·안내판', products: ['foam', 'pvc'], desc: '전시장 안에서도, 가게 바깥에서도 반듯하게 섭니다.' },
];
export const PLACES = [
  { id: 'shop', name: '가게 앞에 걸기', first: 'sign' }, { id: 'street', name: '거리나 행사장', first: 'banner' },
  { id: 'desk', name: '책상이나 계산대', first: 'qr' }, { id: 'wall', name: '벽 꾸미기', first: 'panel' }, { id: 'gift', name: '선물하기', first: 'frame' },
];
// sizes: 바로 고를 수 있는 크기(mm), des: 첫 디자인(compose.js), env: 미리보기 배경
const it = (id, product, place, name, short, desc, sizes, options, o) => ({ id, product, place, name, short, desc, sizes, w: sizes[0][0], h: sizes[0][1], options, img: `./img/${id}.jpg`, font: 'bat', ...o });
const A = (color, hole, shape = 'rect', thick = '5t') => ({ thick, color, shape, hole });
export const ITEMS = [
  it('frame', 'acrylic', 'gift', '아크릴 포토액자', '포토액자', '사진을 유리처럼 맑은 판에 담아 세워 두는 액자입니다.', [[210, 148], [297, 210], [200, 200]], A('clear', 'base'), { des: 'dune', text: '우리 가족', env: 'desk' }),
  it('sign', 'acrylic', 'shop', '아크릴 간판', '간판', '뒤에서 은은하게 빛이 번지는 실내외 간판입니다.', [[1200, 300], [2000, 500], [2400, 600]], A('white', 'led', 'rect', '10t'), { des: 'plain', text: '오늘 왔어요', env: 'shop', wide: 1 }),
  it('banner', 'banner', 'street', '실사 현수막', '현수막', '행사와 개업, 거리에 거는 큰 천 출력물입니다.', [[3000, 900], [5000, 900], [5000, 1500]], { material: 'cloth', finish: 'eyelet' }, { des: 'sea', text: '오늘도, 좋은 하루', env: 'street', wide: 1 }),
  it('name', 'acrylic', 'desk', '아크릴 명패', '명패', '책상 위에 두는 맑고 도톰한 이름표입니다.', [[200, 60], [250, 70], [300, 80]], A('clear', 'base', 'rect', '10t'), { des: 'plain', text: '대표이사 홍길동', env: 'desk', wide: 1 }),
  it('menu', 'acrylic', 'desk', '아크릴 메뉴판', '메뉴판', '계산대와 테이블에 세워 두는 차분한 메뉴판입니다.', [[210, 297], [297, 420], [250, 250]], A('black', 'easel'), { des: 'char', text: '오늘의 메뉴\n아메리카노 4,500\n카페라떼 5,000\n레몬에이드 6,000\n치즈케이크 7,000', env: 'desk', kind: 'menu' }),
  it('print', 'print', 'wall', '실사 출력물', '출력물', '포스터와 그림을 원하는 크기로 출력합니다.', [[420, 594], [594, 841], [594, 420]], { material: 'yupo', coat: 'none', finish: 'hanger' }, { des: 'stem', text: '행복은 언제나 여기', env: 'wall' }),
  it('qr', 'acrylic', 'desk', '아크릴 QR 안내판', 'QR 안내판', '결제와 주문 QR 코드를 담아 계산대에 세웁니다.', [[100, 150], [150, 210]], A('white', 'base'), { des: 'plain', text: 'QR 결제', env: 'desk', kind: 'qr' }),
  it('panel', 'acrylic', 'wall', '아크릴 포토패널', '포토패널', '벽에서 살짝 띄워 거는 맑은 사진 패널입니다.', [[200, 300], [300, 450], [450, 300]], A('clear', 'standoff'), { des: 'mist', text: '', env: 'wall', wide: 1 }),
  it('stick', 'sheet', 'gift', '실사 스티커', '스티커', '한 장에 도안을 모아 인쇄하고 모양대로 칼선을 넣습니다.', [[300, 200], [200, 200], [600, 400]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { des: 'linen', text: '고맙습니다', env: 'wall', wide: 1 }),
  it('deco', 'acrylic', 'gift', '아크릴 데코', '데코', '짧은 한마디를 새겨 선반에 두는 작은 장식입니다.', [[120, 150], [120, 120], [200, 150]], A('clear', 'wood', 'arch'), { des: 'plain', text: '사랑해요', env: 'desk' }),
  it('xbanner', 'xbanner', 'shop', '문 앞 X배너', 'X배너', '거치대에 걸어 문 앞에 세우는 세로 배너입니다.', [[600, 1800], [500, 1600]], { material: 'pet', stand: 'outdoor' }, { des: 'stem', text: '어서 오세요', env: 'wall' }),
  it('window', 'sheet', 'shop', '유리창 글자 시트', '유리창 시트', '햇빛이 지나가는 투명한 시트를 유리창에 붙입니다.', [[900, 600], [600, 400], [1200, 800]], { material: 'clear', coat: 'none', cut: 'sheet' }, { des: 'plain', text: '오늘도\n문 열었습니다', env: 'wall', wide: 1 }),
  it('exhibit', 'foam', 'wall', '전시 패널', '전시 패널', '조명 아래에서도 반사가 적은 가벼운 보드입니다.', [[600, 900], [900, 600], [420, 594]], { thick: '10t', coat: 'matte' }, { des: 'mist', text: '안개를 걷다', env: 'wall' }),
  it('welcome', 'foam', 'gift', '환영 보드', '환영 보드', '돌잔치와 결혼식 입구에서 손님을 맞습니다.', [[600, 900], [420, 594]], { thick: '10t', coat: 'matte' }, { des: 'arch', text: '우리의\n첫 번째 생일', env: 'desk' }),
  it('guidepost', 'pvc', 'street', '야외 안내판', '야외 안내판', '비를 맞아도 괜찮은 단단한 판입니다.', [[900, 600], [600, 400], [600, 900]], { thick: '5t', hole: 'hole4' }, { des: 'linen', text: '정원 가는 길', env: 'street', wide: 1 }),
];
export const findItem = q => ITEMS.find(i => i.id === q.get('item')) ?? ITEMS.find(i => i.product === q.get('id')) ?? ITEMS[0];
export const price = (i, catalog, shop, qty = 1) => {
  const p = catalog.find(x => x.id === i.product);
  return priceItem(p, { w: i.w, h: i.h, options: { ...defaultOptions(p), ...i.options }, qty }, shop).total;
};
export const wish = {
  get() { try { const w = JSON.parse(localStorage.getItem('wish')); return Array.isArray(w) ? w : []; } catch { return []; } },
  toggle(id) { const w = this.get(), on = !w.includes(id); localStorage.setItem('wish', JSON.stringify(on ? [id, ...w] : w.filter(x => x !== id))); return on; },
};
const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 8 1.8C20 15 12 20 12 20z"/></svg>';
export const heartBtn = i => `<button type="button" class="heart" data-wish="${i.id}" aria-label="${i.name} 찜하기" aria-pressed="${wish.get().includes(i.id)}">${heart}</button>`;
export function bindHearts(el, after) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-wish]'); if (!b) return;
    b.setAttribute('aria-pressed', wish.toggle(b.dataset.wish)); after?.();
  });
}
export const card = (i, catalog, shop) => `<li class="card"><a href="/product?item=${i.id}"><img src="${i.img}" alt="" loading="lazy"><span class="cn"><b>${i.name}</b><span>${won(price(i, catalog, shop))}</span></span><small>${i.w.toLocaleString()} × ${i.h.toLocaleString()}mm</small></a>${heartBtn(i)}</li>`;
