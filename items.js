// 진열 상품: 상품 설정(가격·옵션) 위에 용도별 크기와 옵션, 첫 도안을 미리 골라 둔 목록입니다.
import { priceItem, defaultOptions, won, dim } from './pricing.js?v=575f4449';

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
  it('banner', 'banner', 'street', '일반 현수막', '일반', '가장 많이 쓰는 천 현수막입니다. 개업, 행사, 체육대회, 생일까지 문구만 바꿔 씁니다.', [[3000, 900], [5000, 900], [5000, 1500], [7000, 900], [8000, 900], [10000, 900]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'sea', text: '오늘, 문을 엽니다', env: 'street' }),
  it('big', 'banner', 'street', '대형 현수막', '대형', '높이 5m, 가로 10m까지 원하는 크기를 직접 넣어 주문합니다. 건물 정면과 운동장에 겁니다. 높이 1.8m가 넘는 장폭은 천을 이어 붙입니다.', [[5000, 1800], [7000, 1800], [10000, 1800], [6000, 3000], [10000, 3000]], { material: 'cloth', finish: 'rope' }, { cat: 'banner', des: 'plain', text: 'GRAND OPENING', env: 'street', bg: '#1d4a38', own: 1 }),
  it('event', 'banner', 'street', '행사 현수막', '행사', '축제와 모임을 알리는 높이가 넉넉한 현수막입니다.', [[2400, 1200], [3000, 1500], [2000, 1000]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '봄 축제', env: 'street', bg: '#b9573c', as: 'banner' }),
  it('guerrilla', 'banner', 'street', '게릴라 현수막', '게릴라', '양쪽에 각목이 달려 있어 기둥 사이에 바로 묶습니다.', [[1800, 600], [2400, 600], [3000, 700]], { material: 'cloth', finish: 'wood' }, { cat: 'banner', des: 'plain', text: '이번 주말 할인 행사', env: 'street', bg: '#7a3b30' }),
  it('mesh', 'banner', 'street', '메쉬 현수막', '메쉬', '구멍이 나 있어 바람이 통하는 천입니다. 건물 외벽과 공사장에 겁니다.', [[5000, 1500], [3000, 1500], [8000, 1800]], { material: 'mesh', finish: 'rope' }, { cat: 'banner', des: 'mist', text: '새로운 공간을 준비합니다', env: 'street' }),
  it('tarp', 'banner', 'shop', '타포린 현수막', '타포린', '두꺼운 방수 원단입니다. 비를 맞는 자리에 오래 걸어 둡니다.', [[3000, 1500], [2000, 1000], [5000, 1500]], { material: 'tarp', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '임대 문의', env: 'street', bg: '#1f5a3c' }),
  it('long', 'banner', 'street', '긴 현수막', '긴 현수막', '높이는 낮고 옆으로 7~10m까지 깁니다. 담장과 난간을 따라 겁니다.', [[8000, 900], [10000, 900], [7000, 700]], { material: 'cloth', finish: 'rope' }, { cat: 'banner', des: 'plain', text: '함께한 열 번째 여름, 고맙습니다', env: 'street', bg: '#f0e8dd', as: 'banner' }),
  it('hang', 'banner', 'shop', '족자형 현수막', '족자형', '위아래에 봉이 들어가 세로로 반듯하게 늘어집니다.', [[600, 1800], [900, 1800], [900, 2400]], { material: 'cloth', finish: 'pole' }, { cat: 'banner', des: 'stem', text: '어서 오세요', env: 'street' }),
  it('sale', 'banner', 'shop', '세일 현수막', '세일', '계절 할인과 특가를 매장 앞에서 크게 알립니다.', [[3000, 800], [4000, 900], [5000, 900]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '시즌 세일', env: 'street', bg: '#7a3b30', as: 'banner' }),
  it('team', 'banner', 'street', '단체 행사 현수막', '단체 행사', '워크숍과 세미나, 회사 행사장 입구에 겁니다.', [[4000, 900], [3000, 900], [5000, 900]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '함께하는 워크숍', env: 'street', bg: '#24365c', as: 'banner' }),
  it('sports', 'banner', 'street', '체육대회 현수막', '체육대회', '운동장 울타리에 끈으로 묶어 거는 응원 현수막입니다.', [[4000, 900], [5000, 900], [3000, 900]], { material: 'cloth', finish: 'rope' }, { cat: 'banner', des: 'plain', text: '한마음 체육대회', env: 'street', bg: '#1f4a9c', as: 'banner' }),
  it('birthday', 'banner', 'gift', '생일 현수막', '생일', '생일과 돌잔치 자리를 꾸미는 작은 현수막입니다.', [[1800, 700], [1500, 600], [2400, 900]], { material: 'cloth', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '생일 축하해', env: 'wall', bg: '#f0e8dd', as: 'banner' }),
  it('wide', 'banner', 'street', '건물 외벽 현수막', '건물 외벽', '높이 1.8m가 넘어 천을 이어 붙이는 초대형 현수막입니다.', [[6000, 3000], [5000, 2500], [10000, 3000]], { material: 'cloth', finish: 'rope' }, { cat: 'banner', des: 'plain', text: 'GRAND SALE', env: 'street', bg: '#7a3b30', as: 'big', own: 1 }),
  it('tent', 'banner', 'street', '텐트천 현수막', '텐트천', '두껍고 뒤가 비치지 않는 천입니다. 무대 배경과 포토존에 겁니다.', [[3000, 1800], [4000, 1800], [2000, 1500]], { material: 'tent', finish: 'eyelet' }, { cat: 'banner', des: 'arch', text: '우리의 첫 번째 생일', env: 'street' }),
  it('flame', 'banner', 'shop', '방염 현수막', '방염', '불이 옮겨붙는 것을 늦추는 천입니다. 공연장과 전시장처럼 방염을 요구하는 실내에 겁니다.', [[5000, 900], [3000, 900], [4000, 1200]], { material: 'flame', finish: 'eyelet' }, { cat: 'banner', des: 'plain', text: '가을 정기 연주회', env: 'street', bg: '#24365c' }),
  // print
  it('kelji', 'sheet', 'wall', '백색 켈지', '백색', '가장 기본이 되는 흰색 접착지입니다. 무광으로 코팅합니다.', [[600, 400], [900, 600], [1200, 900]], { material: 'solvent', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'arch', text: '새로 들어왔어요', env: 'wall' }),
  it('mural', 'sheet', 'wall', '벽면 재접착 켈지', '벽면 재접착', '떼었다 다시 붙일 수 있습니다. 높이 1,200mm가 넘으면 나누어 이어 붙입니다.', [[3000, 1200], [2400, 1200], [4000, 1200]], { material: 'remove', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'stem', text: '오늘도 좋은 하루', env: 'wall' }),
  it('floor', 'sheet', 'wall', '바닥용 켈지', '바닥용', '밟아도 덜 미끄러운 코팅을 더했습니다.', [[600, 400], [500, 500], [900, 600]], { material: 'gray', coat: 'floor', cut: 'sheet' }, { cat: 'print', des: 'plain', text: '여기에서 기다려 주세요', env: 'wall', bg: '#2b2622' }),
  it('car', 'sheet', 'street', '차량용 켈지', '차량용', '회색 켈지에 유광 코팅을 하고 글자 모양대로 칼선을 넣습니다.', [[600, 200], [900, 300], [1200, 400]], { material: 'gray', coat: 'gloss', cut: 'kiss' }, { cat: 'print', des: 'plain', text: '천천히 가는 중입니다', env: 'wall', bg: '#f0e8dd' }),
  it('print', 'print', 'wall', '나무 걸이 포스터', '나무 걸이 포스터', '위아래에 나무를 대어 받자마자 걸 수 있습니다.', [[420, 594], [594, 841], [594, 420]], { material: 'yupo', coat: 'none', finish: 'hanger' }, { cat: 'print', des: 'stem', text: '행복은 언제나 여기', env: 'wall' }),
  it('gray', 'sheet', 'wall', '회색 켈지', '회색', '뒷면이 회색이라 아래가 비치지 않습니다. 낡은 안내판 위에 덮어 붙입니다.', [[900, 600], [600, 400], [1200, 900]], { material: 'gray', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'stem', text: '새로 단장했습니다', env: 'wall' }),
  it('gloss', 'sheet', 'wall', '유광 켈지', '유광', '유광 코팅을 더해 색이 진하고 선명합니다.', [[900, 600], [1200, 900], [2400, 1200]], { material: 'solvent', coat: 'gloss', cut: 'sheet' }, { cat: 'print', des: 'char', text: '갓 볶은 커피', env: 'wall' }),
  it('real', 'print', 'wall', '유광 인화지 사진', '인화지 사진', '사진 색이 선명한 유광 인화지에 크게 출력합니다.', [[900, 600], [1200, 800], [1800, 1200]], { material: 'photo', coat: 'none', finish: 'cut' }, { cat: 'print', des: 'sea', text: '', env: 'wall' }),
  it('yupo', 'print', 'wall', '유포지 포스터', '유포지 포스터', '접착이 없는 출력물입니다. 물에 젖지 않고 잘 찢어지지 않습니다.', [[400, 1200], [594, 841], [600, 1800]], { material: 'yupo', coat: 'none', finish: 'cut' }, { cat: 'print', des: 'stem', text: '오늘의 메뉴', env: 'wall' }),
  it('magnet', 'sheet', 'street', '자석 시트', '자석', '철판에 붙였다 떼는 고무 자석입니다. 차 문과 철제 문에 씁니다.', [[600, 300], [400, 200], [900, 300]], { material: 'magnet', coat: 'matte', cut: 'sheet' }, { cat: 'print', des: 'plain', text: '출장 수리 중', env: 'wall', bg: '#24365c' }),
  it('reflect', 'sheet', 'street', '반사 시트', '반사', '전조등을 받으면 빛나는 접착 시트입니다. 밤에 보여야 하는 곳에 붙입니다.', [[600, 400], [400, 300], [900, 600]], { material: 'reflect', coat: 'none', cut: 'sheet' }, { cat: 'print', des: 'plain', text: '주차 금지', env: 'wall', bg: '#a33a2a' }),
  it('backlit', 'print', 'shop', '조명용 백릿 필름', '조명용 필름', '뒤에서 빛을 비추면 환하게 보이는 필름입니다. 라이트 패널에 끼웁니다.', [[594, 841], [420, 594], [600, 1800]], { material: 'backlit', coat: 'none', finish: 'cut' }, { cat: 'print', des: 'sea', text: '오늘의 추천 메뉴', env: 'wall' }),
  it('fabric', 'print', 'wall', '패브릭 포스터', '패브릭', '얇고 부드러운 천에 인쇄합니다. 벽 장식과 가리개로 씁니다.', [[700, 1000], [900, 1200], [1200, 1800]], { material: 'fabric', coat: 'none', finish: 'cut' }, { cat: 'print', des: 'stem', text: '', env: 'wall' }),
  it('canvas', 'print', 'wall', '캔버스 그림', '캔버스', '그림 같은 천 질감에 작품과 사진을 인쇄합니다. 나무틀은 없습니다.', [[600, 400], [900, 600], [500, 500]], { material: 'canvas', coat: 'none', finish: 'cut' }, { cat: 'print', des: 'dune', text: '', env: 'wall' }),
  // stand
  it('xbanner', 'xbanner', 'shop', '실내 X배너', '실내 X배너', '가벼운 X자 거치대에 PET 출력물을 걸어 실내에 세웁니다.', [[600, 1800], [500, 1600]], { material: 'pet', stand: 'indoor' }, { cat: 'stand', des: 'stem', text: '어서 오세요', env: 'wall' }),
  it('xfabric', 'xbanner', 'shop', '천 X배너', '천 X배너', 'X배너와 같은 거치대에 구김이 적은 천을 겁니다.', [[600, 1800], [500, 1600]], { material: 'fabric', stand: 'indoor' }, { cat: 'stand', des: 'stem', text: '꽃 시장', env: 'wall' }),
  it('water', 'xbanner', 'shop', '실외 물통 배너', '실외 배너', '받침에 물을 채워 무겁게 세웁니다. 문 앞과 거리에 둡니다.', [[600, 1800], [500, 1600]], { material: 'pet', stand: 'outdoor' }, { cat: 'stand', des: 'stem', text: '오늘의 메뉴', env: 'wall', more: [['water2', '빵집 앞에 세운 실외 배너']] }),
  it('rollup', 'rollup', 'street', '롤업 배너', '롤업 배너', '당겨 올려 세우고 말아 넣어 옮기는 배너입니다.', [[850, 2000], [600, 1600], [1000, 2000]], { stand: 'std' }, { cat: 'stand', des: 'mist', text: '봄날의 전시', env: 'wall' }),
  it('standonly', 'stand', '', '배너 거치대', '거치대', 'X배너 출력물만 있을 때 함께 쓰는 거치대입니다.', [[1, 1]], {}, { cat: 'stand', goods: 1 }),
  it('double', 'xbanner', 'shop', '실외 양면 배너', '양면 배너', '앞뒤에 같은 그림이 있어 양쪽에서 오는 사람에게 모두 보입니다. 물통 받침이 함께 갑니다.', [[600, 1800], [500, 1600]], { material: 'double', stand: 'outdoor2' }, { cat: 'stand', des: 'plain', text: '영업 중', env: 'wall', bg: '#1f5a3c' }),
  it('wind', 'wind', 'street', '윈드 배너', '윈드 배너', '깃발처럼 높이 서서 멀리서도 보입니다. 윗부분은 둥글게 재단합니다.', [[700, 2500], [600, 2000]], { stand: 'std' }, { cat: 'stand', des: 'plain', text: '오픈', env: 'street', bg: '#b9573c' }),
  it('mini', 'mini', 'desk', '미니 배너', '미니 배너', '계산대와 테이블에 올려 두는 작은 배너입니다.', [[180, 420], [150, 300]], { stand: 'std' }, { cat: 'stand', des: 'stem', text: '신메뉴', env: 'desk' }),
  it('aframe', 'aframe', 'shop', 'A형 입간판', 'A형 입간판', '문 앞에 세우는 접이식 철제 입간판입니다. 앞뒤 두 면에 인쇄합니다.', [[350, 750], [450, 900]], { side: 'both' }, { cat: 'stand', des: 'char', text: '오늘의 커피', env: 'street' }),
  // glass
  it('window', 'sheet', 'shop', '유리창 투명 켈지', '투명 켈지', '바탕이 투명해 글자만 보입니다. 영업시간과 매장 이름을 붙입니다.', [[900, 600], [600, 400], [1200, 800]], { material: 'clear', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '오늘도\n문 열었습니다', env: 'wall' }),
  it('hours', 'sheet', 'shop', '영업시간 켈지', '영업시간', '문에 붙이는 영업시간 안내입니다. 시간만 바꾸면 됩니다.', [[300, 400], [400, 500], [500, 700]], { material: 'clear', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '영업시간\n평일 10:00 - 21:00\n주말 11:00 - 20:00\n월요일 쉽니다', env: 'wall', as: 'window' }),
  it('frost', 'sheet', 'shop', '안개 시트', '안개 시트', '빛은 들이고 시선은 가리는 반투명 시트입니다.', [[1000, 600], [1200, 1000], [1200, 2000]], { material: 'frost', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '상담실', env: 'wall' }),
  it('letter', 'sheet', 'shop', '글자 커팅 시트', '글자 커팅', '바탕 없이 글자와 로고만 남겨 붙입니다. 옮겨 붙이는 필름이 함께 갑니다.', [[600, 300], [900, 400], [1200, 600]], { material: 'solvent', coat: 'none', cut: 'letter' }, { cat: 'glass', des: 'plain', text: '오늘을 만들다', env: 'wall' }),
  it('perf', 'sheet', 'shop', '타공 시트', '타공', '작은 구멍이 있어 밖에서는 그림이 보이고 안에서는 바깥이 보입니다.', [[1200, 900], [900, 600], [1200, 2000]], { material: 'perf', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'sea', text: '', env: 'wall' }),
  it('static', 'sheet', 'shop', '무점착 시트', '무점착', '접착제 없이 유리에 달라붙어 떼어도 자국이 없습니다. 기간 행사에 씁니다.', [[600, 400], [400, 300], [900, 600]], { material: 'static', coat: 'none', cut: 'sheet' }, { cat: 'glass', des: 'plain', text: '이번 주말 세일', env: 'wall' }),
  // label
  it('stick', 'sheet', 'gift', '모양 스티커', '모양대로', '도안 테두리를 따라 칼선을 넣어 하나씩 떼어 냅니다.', [[300, 200], [200, 200], [600, 400]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'linen', text: '고맙습니다', env: 'wall' }),
  it('label', 'sheet', 'gift', '제품 라벨', '제품 라벨', '병과 상자에 붙이는 물에 강한 라벨입니다.', [[100, 70], [80, 80], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'sheet' }, { cat: 'label', des: 'line', text: '유자청', env: 'wall', as: 'tag' }),
  it('seal', 'sheet', 'gift', '봉인 스티커', '봉인 스티커', '봉투와 상자 입구를 여미는 작은 스티커입니다.', [[60, 60], [50, 50], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '마음을\n담아', env: 'desk', bg: '#7a3b30', as: 'round' }),
  it('round', 'sheet', 'gift', '원형 스티커', '원형', '동그랗게 칼선을 넣습니다. 컵 로고와 봉투 봉인에 씁니다.', [[300, 200], [200, 200], [600, 400]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '좋은 하루', env: 'desk', bg: '#5d604d' }),
  it('char', 'sheet', 'gift', '캐릭터 스티커', '캐릭터', '그림을 한 장에 모아 하나씩 떼어 쓰는 스티커입니다.', [[150, 210], [200, 200], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'linen', text: '고마워요', env: 'desk', as: 'stick' }),
  it('clear', 'sheet', 'gift', '투명 스티커', '투명', '바탕이 비쳐 인쇄한 부분만 보입니다. 유리병에 붙입니다.', [[300, 200], [200, 200], [100, 100]], { material: 'clear', coat: 'none', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '직접 담갔어요', env: 'desk' }),
  it('tag', 'sheet', 'gift', '사각 라벨', '사각', '모서리가 둥근 사각입니다. 병과 상자에 붙이는 제품 라벨로 씁니다.', [[80, 60], [70, 70], [300, 200]], { material: 'yupo', coat: 'matte', cut: 'kiss' }, { cat: 'label', des: 'line', text: '캔들', env: 'desk' }),
  it('bottle', 'sheet', 'gift', '물병 스티커', '물병 스티커', '물에 강한 유포지로 만들어 물병과 텀블러에 붙입니다.', [[300, 200], [200, 200], [100, 100]], { material: 'yupo', coat: 'gloss', cut: 'kiss' }, { cat: 'label', des: 'mist', text: '산으로', env: 'desk', as: 'stick' }),
  it('holo', 'sheet', 'gift', '홀로그램 스티커', '홀로그램', '보는 각도에 따라 무지갯빛이 납니다. 굿즈와 정품 표시에 씁니다.', [[300, 200], [200, 200], [100, 100]], { material: 'holo', coat: 'none', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '반짝이는 하루', env: 'desk' }),
  it('kraft', 'sheet', 'gift', '크라프트 스티커', '크라프트', '갈색 종이 질감이 보이는 라벨입니다. 물에는 약합니다.', [[100, 70], [80, 80], [300, 200]], { material: 'kraft', coat: 'none', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '오늘 구운 빵', env: 'desk' }),
  it('silver', 'sheet', 'gift', '은색 라벨', '은색', '은은한 은색 바탕이라 화장품과 전자제품에 어울립니다. 물에 강합니다.', [[80, 50], [100, 70], [300, 200]], { material: 'silver', coat: 'none', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '오늘의 향', env: 'desk' }),
  it('remove', 'sheet', 'gift', '재접착 스티커', '재접착', '떼어 낼 때 자국이 적게 남습니다. 잠깐 붙이는 안내와 가격표에 씁니다.', [[100, 100], [150, 100], [300, 200]], { material: 'remove', coat: 'none', cut: 'kiss' }, { cat: 'label', des: 'plain', text: '오늘만 할인', env: 'desk', bg: '#b9573c' }),
  it('dtf', 'dtf', 'gift', '전사 스티커', '전사', '필름을 떼면 그림만 남습니다. 굽은 컵과 텀블러에도 잘 붙습니다.', [[210, 297], [297, 420], [100, 100]], { material: 'film' }, { cat: 'label', des: 'plain', text: '좋은 아침', env: 'desk' }),
  // board
  it('guidepost', 'pvc', 'street', '포맥스 안내판', '포맥스', '단단한 PVC 판이라 비를 맞아도 됩니다. 모서리 구멍으로 고정합니다.', [[900, 600], [600, 400], [600, 900]], { thick: '5t', hole: 'hole4' }, { cat: 'board', des: 'linen', text: '정원 가는 길', env: 'street', wide: 1 }),
  it('exhibit', 'foam', 'wall', '폼보드 패널', '폼보드', '가볍고 도톰한 실내용 판입니다. 전시 패널, 메뉴판, 환영 보드로 씁니다.', [[600, 900], [900, 600], [420, 594]], { thick: '10t', coat: 'matte' }, { cat: 'board', des: 'plain', bg: '#f0e8dd', text: '팝업 스토어', env: 'wall' }),
  it('foammenu', 'foam', 'desk', '폼보드 메뉴판', '폼보드 메뉴판', '가볍고 도톰해 계산대에 기대 세우기 좋은 메뉴판입니다.', [[297, 420], [420, 594], [210, 297]], { thick: '10t', coat: 'matte' }, { cat: 'board', des: 'linen', text: '오늘의 메뉴\n아메리카노 4,500\n카페라떼 5,000\n샌드위치 7,500\n크루아상 4,000', env: 'desk', kind: 'menu', as: 'exhibit' }),
  it('floors', 'acrylic', 'wall', '벽 부착 아크릴판', '벽 부착', '구멍 없는 유백 아크릴판입니다. 층별 안내처럼 벽에 붙입니다.', [[400, 500], [600, 750], [300, 400]], A('white', 'none'), { cat: 'board', des: 'plain', text: '3층 회의실\n2층 사무실\n1층 휴게실', env: 'wall' }),
  it('sign', 'acrylic', 'wall', '나사 고정 아크릴판', '나사 고정', '유백 아크릴판을 금속 부속으로 벽에서 띄워 고정합니다.', [[450, 150], [600, 200], [300, 100]], A('white', 'standoff'), { cat: 'board', des: 'plain', text: '회의실', env: 'wall', wide: 1 }),
  it('welcome', 'foam', 'gift', '환영 보드', '환영 보드', '돌잔치와 결혼식 입구에서 손님을 맞습니다.', [[600, 900], [420, 594]], { thick: '10t', coat: 'matte' }, { cat: 'board', des: 'arch', text: '우리의\n첫 번째 생일', env: 'desk', as: 'exhibit' }),
  it('name', 'acrylic', 'desk', '아크릴 명패', '명패', '두께 10T의 투명 아크릴을 받침대에 꽂아 책상에 세웁니다.', [[200, 60], [250, 70], [300, 80]], A('clear', 'base', 'rect', '10t'), { cat: 'board', des: 'plain', text: '대표이사 홍길동', env: 'desk', wide: 1 }),
  it('menu', 'acrylic', 'desk', '아크릴 메뉴판', '메뉴판', '블랙 아크릴 뒤에 받침을 붙여 비스듬히 세웁니다.', [[210, 297], [297, 420], [250, 250]], A('black', 'easel'), { cat: 'board', des: 'char', text: '오늘의 메뉴\n아메리카노 4,500\n카페라떼 5,000\n레몬에이드 6,000\n치즈케이크 7,000', env: 'desk', kind: 'menu' }),
  it('qr', 'acrylic', 'desk', '아크릴 QR 안내판', 'QR 안내판', '유백 아크릴을 받침대에 꽂아 계산대에 세웁니다. QR 코드를 넣어 드립니다.', [[100, 150], [150, 210]], A('white', 'base'), { cat: 'board', des: 'plain', text: 'QR 결제', env: 'desk', kind: 'qr' }),
  it('panel', 'acrylic', 'wall', '투명 아크릴 패널', '투명 패널', '맑은 아크릴에 사진을 인쇄해 벽에서 띄워 겁니다.', [[200, 300], [300, 450], [450, 300]], A('clear', 'standoff'), { cat: 'board', des: 'mist', text: '', env: 'wall', wide: 1 }),
  it('acp', 'acp', 'street', '알루미늄 복합판', '알루미늄', '금속판이라 햇빛과 비를 오래 견딥니다. 건물 밖에 다는 안내판에 씁니다.', [[900, 600], [600, 400], [1200, 800]], { thick: '3t', hole: 'hole4' }, { cat: 'board', des: 'plain', text: '고객 주차장', env: 'street', bg: '#24365c', wide: 1 }),
  it('honey', 'honey', 'wall', '종이 허니콤보드', '허니콤보드', '벌집 구조의 종이라 가볍고 종이로 버릴 수 있습니다. 실내 전시에 씁니다.', [[600, 900], [900, 600], [420, 594]], { thick: '10t' }, { cat: 'board', des: 'plain', text: '다시 쓰는 전시', env: 'wall', bg: '#c9a57a' }),
  it('standee', 'standee', 'street', '등신대', '등신대', '인물이나 캐릭터 모양대로 따서 세웁니다. 뒷받침대가 함께 갑니다.', [[600, 1800], [400, 500], [800, 1800]], { thick: 'foam5', stand: 'std' }, { cat: 'board', des: 'plain', text: '반갑습니다', env: 'street', bg: '#f0e8dd' }),
  it('gold', 'acrylic', 'desk', '골드 미러 상패', '골드 미러', '거울처럼 비치는 금색 아크릴을 받침대에 세웁니다. 상패와 현판으로 씁니다.', [[150, 200], [200, 300], [300, 200]], A('gold', 'base'), { cat: 'board', des: 'plain', text: '감사패', env: 'desk', img: './img/ex/ac-plaque.jpg' }),
  // parts
  it('dabo', 'dabo', '', '다보', '다보', '아크릴과 보드를 벽에서 살짝 띄워 고정하는 금속 부속입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('suction', 'suction', '', '흡착 고리', '흡착 고리', '유리창에 붙여 가벼운 판이나 천을 거는 고리입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('rope', 'rope', '', '현수막 로프', '현수막 로프', '현수막을 기둥이나 난간에 묶는 흰색 끈입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('easel', 'easel', '', '이젤', '이젤', '폼보드와 액자를 비스듬히 세워 두는 받침입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('hanger', 'hanger', '', '포스터 나무 걸이', '나무 걸이', '포스터 위아래에 끼워 벽에 겁니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('squeegee', 'squeegee', '', '시트 밀대', '시트 밀대', '켈지와 시트를 기포 없이 밀어 붙이는 도구입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('tie', 'tie', '', '케이블 타이', '케이블 타이', '현수막을 난간과 울타리에 빠르게 묶습니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
  it('tape', 'tape', '', '폼 양면테이프', '폼 양면테이프', '아크릴과 보드를 못 없이 벽에 붙입니다.', [[1, 1]], {}, { cat: 'parts', goods: 1 }),
];
// as가 있는 것은 따로 파는 제품이 아니라, 그 제품의 크기와 디자인을 용도에 맞춰 둔 시작 설정입니다. 목록에는 서로 대신할 수 없는 제품(TYPES)만 나옵니다.
export const typeOf = i => (i.as ? ITEMS.find(x => x.id === i.as) : i);
const ORDER = ['banner', 'big', 'mesh', 'tarp', 'tent', 'flame', 'guerrilla', 'hang', 'kelji', 'gray', 'gloss', 'mural', 'floor', 'car', 'magnet', 'reflect', 'yupo', 'print', 'real', 'canvas', 'fabric', 'backlit',
  'xbanner', 'xfabric', 'water', 'double', 'wind', 'rollup', 'aframe', 'mini', 'standonly', 'window', 'letter', 'frost', 'perf', 'static', 'stick', 'round', 'tag', 'clear', 'holo', 'kraft', 'silver', 'remove', 'dtf',
  'guidepost', 'acp', 'exhibit', 'honey', 'standee', 'floors', 'sign', 'panel', 'gold', 'name', 'menu', 'qr', 'dabo', 'suction', 'rope', 'tie', 'tape', 'squeegee', 'easel', 'hanger'];
const at = i => ORDER.indexOf(i.id);
export const TYPES = ITEMS.filter(i => !i.as).sort((a, b) => (a.cat === b.cat ? at(a) - at(b) : 0));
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
// 카드에 적는 소재: 소재나 색 옵션의 이름, 없으면 판 이름
export function stuff(i, catalog) {
  const p = catalog.find(x => x.id === i.product), v = { ...defaultOptions(p), ...i.options };
  const o = p.options.find(x => x.key === 'material') ?? p.options.find(x => x.key === 'color' && !p.goods);
  return o ? o.choices.find(x => x.id === v[o.key])?.label ?? '' : ['foam', 'pvc'].includes(p.id) ? p.name : '';
}
export const heartBtn = i => `<button type="button" class="heart" data-wish="${i.id}" aria-label="${i.name} 찜하기" aria-pressed="${wish.get().includes(i.id)}">${heart}</button>`;
export function bindHearts(el, after) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-wish]'); if (!b) return;
    b.setAttribute('aria-pressed', wish.toggle(b.dataset.wish)); after?.();
  });
}
export const card = (i, catalog, shop, note) => `<li class="card"><a href="/product?item=${i.id}"><img src="${i.img}" alt="" loading="lazy"><span class="cn"><b>${i.name}</b><span>${won(price(i, catalog, shop))}</span></span><small>${i.goods ? '디자인 없이 바로 구매' : [stuff(i, catalog), dim(i.w, i.h)].filter(Boolean).map(x => `<span>${x}</span>`).join(' ')}</small>${note ? `<span class="note">${i.desc}</span>` : ''}</a>${heartBtn(i)}</li>`;
// 화면 폭을 꽉 채우는 진열. 다섯 개부터는 첫 제품을 네 칸 크기로 놓고, 마지막 줄의 빈칸은 문의 칸이 채웁니다.
export function shelf(l, catalog, shop, { lead = true, flip = false, note = false } = {}) {
  const n = l.length, big = lead && n > 4, cols = n === 3 ? 3 : n < 3 ? 2 : 4;
  const wide = (cols - ((n + (big ? 3 : 0)) % cols)) % cols, slim = (n - (big || n === 3 ? 1 : 0)) % 2;
  const ask = wide || slim ? `<li class="askcell" style="--w:${wide || 1};--wd:${wide ? 'flex' : 'none'};--sd:${slim ? 'flex' : 'none'}"><p>찾는 크기나 수량이 따로 있나요?</p><a class="under" href="/contact">문의하기</a></li>` : '';
  return `<ul class="shelf${big ? ' feat' : ''}${flip ? ' flip' : ''}${cols === 3 ? ' three' : cols === 2 ? ' one' : ''}">${l.map(i => card(i, catalog, shop, note)).join('')}${ask}</ul>`;
}
