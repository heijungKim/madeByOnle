// 진열 상품: 상품 설정(가격·옵션) 위에 용도별 크기와 옵션, 첫 도안을 미리 골라 둔 목록입니다.
import { priceItem, defaultOptions, won, dim } from './pricing.js';

export const CATS = [
  { id: 'banner', name: '현수막', img: 'banner', desc: '개업과 행사, 거리 안내까지. 걸 곳에 맞는 천과 마감을 고르세요.' },
  { id: 'print', name: '켈지·실사출력', img: 'mural', desc: '벽과 바닥, 차량에 붙이는 켈지와 포스터를 출력합니다.' },
  { id: 'stand', name: '배너·거치대', img: 'xbanner', desc: '문 앞과 행사장에 세우는 배너입니다. 거치대만 따로 살 수도 있습니다.' },
  { id: 'glass', name: '유리창·시트지', img: 'window', desc: '유리창에 글자를 붙이고, 안개 시트로 시선을 가립니다.' },
  { id: 'label', name: '스티커·라벨', img: 'stick', desc: '포장과 제품에 붙이는 스티커와 라벨을 만듭니다.' },
  { id: 'board', name: '보드·안내판', img: 'guidepost', desc: '폼보드와 포맥스, 아크릴로 만드는 안내판과 전시 패널입니다.' },
  { id: 'parts', name: '다보·부자재', img: 'dabo', desc: '판을 고정하고 현수막을 거는 데 필요한 부속입니다. 디자인 없이 바로 담을 수 있습니다.' },
];
export const PLACES = [
  { id: 'street', name: '거리나 행사장', first: 'banner' }, { id: 'shop', name: '가게 앞과 유리창', first: 'window' },
  { id: 'desk', name: '책상이나 계산대', first: 'qr' }, { id: 'wall', name: '벽과 바닥', first: 'kelji' }, { id: 'gift', name: '포장과 선물', first: 'stick' },
];
// sizes: 바로 고를 수 있는 크기(mm), des: 첫 디자인(compose.js), env: 미리보기 배경
const it = (id, product, place, name, short, desc, sizes, options, o) => ({ id, product, place, name, short, desc, sizes, w: sizes[0][0], h: sizes[0][1], options, img: `./img/${id}.jpg`, font: 'gm', ...o });
const A = (color, hole, shape = 'rect', thick = '5t') => ({ thick, color, shape, hole });
export const ITEMS = [
  // banner
  it('banner', 'banner', 'street', '일반 현수막', '일반 현수막', '개업과 행사, 거리에 가장 많이 거는 천 현수막입니다.', [[3000, 900], [5000, 900], [5000, 1500]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'sea', text: '오늘, 문을 엽니다', env: 'street' }),
  it('event', 'banner', 'street', '행사 현수막', '행사', '축제와 모임을 알리는 높이가 넉넉한 현수막입니다.', [[2400, 1200], [3000, 1500], [2000, 1000]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '봄 축제', env: 'street', bg: '#b9573c' }),
  it('guerrilla', 'banner', 'street', '게릴라 현수막', '게릴라', '양쪽에 각목을 대어 기둥 사이에 빠르게 겁니다.', [[1800, 600], [2400, 600], [3000, 700]], { material: 'cloth', finish: 'wood' }, { cat: 'banner', des: 'plain', text: '이번 주말 할인 행사', env: 'street', bg: '#7a3b30' }),
  it('mesh', 'banner', 'street', '메쉬 현수막', '메쉬', '구멍으로 바람이 통해 건물 외벽에 걸기 좋습니다.', [[5000, 1500], [3000, 1500], [8000, 1800]], { material: 'mesh', finish: 'rope' }, { cat: 'banner', des: 'mist', text: '새로운 공간을 준비합니다', env: 'street' }),
  it('tarp', 'banner', 'shop', '타포린 현수막', '타포린', '두꺼운 방수 원단이라 밖에 오래 걸어 둡니다.', [[3000, 1500], [2000, 1000], [5000, 1500]], { material: 'tarp', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '주말 장터', env: 'street', bg: '#5d604d' }),
  it('long', 'banner', 'street', '긴 현수막', '긴 현수막', '담장과 행사장을 따라 길게 이어 거는 현수막입니다.', [[8000, 900], [10000, 900], [7000, 700]], { material: 'cloth', finish: 'rope' }, { cat: 'banner', des: 'plain', text: '함께한 열 번째 여름, 고맙습니다', env: 'street', bg: '#f0e8dd' }),
  it('hang', 'banner', 'shop', '족자형 현수막', '족자형', '위아래에 봉을 넣어 세로로 늘어뜨립니다.', [[600, 1800], [900, 1800], [900, 2400]], { material: 'cloth', finish: 'pole' }, { cat: 'banner', des: 'stem', text: '어서 오세요', env: 'street' }),
  // print
  it('kelji', 'sheet', 'wall', '켈지 출력', '켈지', '벽과 안내판에 바로 붙이는 흰색 접착 출력물입니다.', [[600, 400], [900, 600], [1200, 900]], { material: 'solvent', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'arch', text: '새로 들어왔어요', env: 'wall' }),
  it('mural', 'sheet', 'wall', '벽면 그래픽', '벽면', '벽 한 면을 그림으로 채웁니다. 높이 1,200mm가 넘으면 나누어 이어 붙입니다.', [[3000, 1200], [2400, 1200], [4000, 1200]], { material: 'remove', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'stem', text: '오늘도 좋은 하루', env: 'wall' }),
  it('floor', 'sheet', 'wall', '바닥 켈지', '바닥', '미끄럼 방지 코팅을 더해 바닥에 붙입니다.', [[600, 400], [500, 500], [900, 600]], { material: 'gray', coat: 'floor', cut: 'sheet' }, { cat: 'print', des: 'plain', text: '여기에서 기다려 주세요', env: 'wall', bg: '#2b2622' }),
  it('car', 'sheet', 'street', '차량 켈지', '차량', '아래가 비치지 않는 회색 켈지로 만드는 차량용 문구입니다.', [[600, 200], [900, 300], [1200, 400]], { material: 'gray', coat: 'gloss', cut: 'kiss' }, { cat: 'print', des: 'plain', text: '천천히 가는 중입니다', env: 'wall', bg: '#f0e8dd' }),
  it('print', 'print', 'wall', '포스터 출력', '포스터', '포스터와 그림을 원하는 크기로 출력합니다.', [[420, 594], [594, 841], [594, 420]], { material: 'yupo', coat: 'none', finish: 'hanger' }, { cat: 'print', des: 'stem', text: '행복은 언제나 여기', env: 'wall' }),
  // stand
  it('xbanner', 'xbanner', 'shop', 'X배너', 'X배너', '가벼운 X자 거치대에 걸어 세우는 세로 배너입니다.', [[600, 1800], [500, 1600]], { material: 'pet', stand: 'indoor' }, { cat: 'stand', des: 'stem', text: '어서 오세요', env: 'wall' }),
  it('water', 'xbanner', 'shop', '실외 물통 배너', '실외 배너', '받침에 물을 채워 문 앞에 세우는 배너입니다.', [[600, 1800], [500, 1600]], { material: 'pet', stand: 'outdoor' }, { cat: 'stand', des: 'stem', text: '오늘의 메뉴', env: 'wall' }),
  it('rollup', 'rollup', 'street', '롤업 배너', '롤업 배너', '당겨 올려 세우고 말아 넣어 옮기는 배너입니다.', [[850, 2000], [600, 1600], [1000, 2000]], { stand: 'std' }, { cat: 'stand', des: 'mist', text: '봄날의 전시', env: 'wall' }),
  it('standonly', 'stand', '', '배너 거치대', '거치대', 'X배너 출력물만 있을 때 함께 쓰는 거치대입니다.', [[1, 1]], {}, { cat: 'stand', goods: 1 }),
  // glass
  it('window', 'sheet', 'shop', '유리창 켈지', '유리창', '바탕이 투명해 글자만 보이는 유리창용 켈지입니다.', [[900, 600], [600, 400], [1200, 800]], { material: 'clear', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '오늘도\n문 열었습니다', env: 'wall' }),
  it('hours', 'sheet', 'shop', '영업시간 켈지', '영업시간', '문에 붙이는 영업시간 안내입니다. 시간만 바꾸면 됩니다.', [[300, 400], [400, 500], [500, 700]], { material: 'clear', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '영업시간\n평일 10:00 - 21:00\n주말 11:00 - 20:00\n월요일 쉽니다', env: 'wall' }),
  it('frost', 'sheet', 'shop', '안개 시트', '안개 시트', '빛은 들이고 시선은 가리는 반투명 시트입니다.', [[1000, 600], [1200, 1000], [1200, 2000]], { material: 'frost', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '상담실', env: 'wall' }),
  // label
  it('stick', 'sheet', 'gift', '모양 스티커', '모양 스티커', '한 장에 도안을 모아 인쇄하고 모양대로 칼선을 넣습니다.', [[300, 200], [200, 200], [600, 400]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'linen', text: '고맙습니다', env: 'wall' }),
  it('label', 'sheet', 'gift', '제품 라벨', '제품 라벨', '병과 상자에 붙이는 물에 강한 라벨입니다.', [[100, 70], [80, 80], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'sheet' }, { cat: 'label', des: 'line', text: '유자청', env: 'wall' }),
  it('seal', 'sheet', 'gift', '봉인 스티커', '봉인 스티커', '봉투와 상자 입구를 여미는 작은 스티커입니다.', [[60, 60], [50, 50], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '마음을\n담아', env: 'desk', bg: '#7a3b30' }),
  // board
  it('guidepost', 'pvc', 'street', '야외 안내판', '야외 안내판', '비를 맞아도 괜찮은 단단한 판입니다.', [[900, 600], [600, 400], [600, 900]], { thick: '5t', hole: 'hole4' }, { cat: 'board', des: 'linen', text: '정원 가는 길', env: 'street', wide: 1 }),
  it('exhibit', 'foam', 'wall', '전시 패널', '전시 패널', '조명 아래에서도 반사가 적은 가벼운 보드입니다.', [[600, 900], [900, 600], [420, 594]], { thick: '10t', coat: 'matte' }, { cat: 'board', des: 'mist', text: '안개를 걷다', env: 'wall' }),
  it('welcome', 'foam', 'gift', '환영 보드', '환영 보드', '돌잔치와 결혼식 입구에서 손님을 맞습니다.', [[600, 900], [420, 594]], { thick: '10t', coat: 'matte' }, { cat: 'board', des: 'arch', text: '우리의\n첫 번째 생일', env: 'desk' }),
  it('name', 'acrylic', 'desk', '아크릴 명패', '명패', '책상 위에 두는 맑고 도톰한 이름표입니다.', [[200, 60], [250, 70], [300, 80]], A('clear', 'base', 'rect', '10t'), { cat: 'board', des: 'plain', text: '대표이사 홍길동', env: 'desk', wide: 1 }),
  it('menu', 'acrylic', 'desk', '아크릴 메뉴판', '메뉴판', '계산대와 테이블에 세워 두는 차분한 메뉴판입니다.', [[210, 297], [297, 420], [250, 250]], A('black', 'easel'), { cat: 'board', des: 'char', text: '오늘의 메뉴\n아메리카노 4,500\n카페라떼 5,000\n레몬에이드 6,000\n치즈케이크 7,000', env: 'desk', kind: 'menu' }),
  it('qr', 'acrylic', 'desk', '아크릴 QR 안내판', 'QR 안내판', '결제와 주문 QR 코드를 담아 계산대에 세웁니다.', [[100, 150], [150, 210]], A('white', 'base'), { cat: 'board', des: 'plain', text: 'QR 결제', env: 'desk', kind: 'qr' }),
  it('panel', 'acrylic', 'wall', '아크릴 포토패널', '포토패널', '벽에서 살짝 띄워 거는 맑은 사진 패널입니다.', [[200, 300], [300, 450], [450, 300]], A('clear', 'standoff'), { cat: 'board', des: 'mist', text: '', env: 'wall', wide: 1 }),
  // parts
  it('dabo', 'dabo', '', '다보', '다보', '아크릴과 보드를 벽에서 살짝 띄워 고정하는 금속 부속입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('suction', 'suction', '', '흡착 고리', '흡착 고리', '유리창에 붙여 가벼운 판이나 천을 거는 고리입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('rope', 'rope', '', '현수막 로프', '현수막 로프', '현수막을 기둥이나 난간에 묶는 흰색 끈입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('tape', 'tape', '', '폼 양면테이프', '폼 양면테이프', '아크릴과 보드를 못 없이 벽에 붙입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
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
export const card = (i, catalog, shop) => `<li class="card"><a href="/product?item=${i.id}"><img src="${i.img}" alt="" loading="lazy"><span class="cn"><b>${i.name}</b><span>${won(price(i, catalog, shop))}</span></span><small>${dim(i.w, i.h) || '디자인 없이 바로 구매'}</small></a>${heartBtn(i)}</li>`;
