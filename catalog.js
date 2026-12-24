// 상품·가격 기본값. 최초 실행 때 DB에 저장되며 이후에는 관리자 > 가격 설정에서 수정합니다.
// 금액은 모두 부가세 포함 원 단위입니다. 2026년 12월 24일에 조사한 온라인 판매처 가격의 평균에 맞췄습니다.
// 작은 크기는 1㎡당 값만으로는 시중보다 너무 싸지므로, 크기별 평균에 가장 가깝도록 1㎡당 금액과 1개당 금액으로 나누었습니다.
// est를 붙인 값은 비교할 판매처가 3곳이 안 되거나 없어서 추정한 것입니다. 원가와 맞는지 확인하세요.
// perM2: 1㎡당 금액, each: 1개당 금액
const c = (id, label, perM2 = 0, each = 0) => ({ id, label, perM2, each });
const est = (...a) => ({ ...c(...a), est: true });
const goods = (id, name, desc, options) => ({ id, name, desc, goods: true, base: 0, min: 0, size: { w: 1, h: 1 }, fixedSizes: [[1, 1]], safe: 0, bleed: 0, minDpi: 0, exportDpi: 72, options });

export const defaultCatalog = [
  {
    id: 'banner', name: '현수막', desc: '행사·매장·분양 현장에 거는 대형 천 출력',
    base: 5800, min: 11300, size: { w: 5000, h: 900 }, minSide: 300, maxShort: 1800, maxLong: 10000,
    safe: 30, bleed: 0, minDpi: 50, exportDpi: 100,
    options: [
      { key: 'material', label: '소재', choices: [c('cloth', '현수막 천'), est('mesh', '메쉬 천', 4200), est('tarp', '타포린', 8000), c('tent', '텐트천', 4500), est('flame', '방염 천', 6200)] },
      { key: 'finish', label: '마감', choices: [c('cut', '열재단만'), c('eyelet', '아일렛(고리) 4곳', 0, 1400), c('rope', '아일렛 + 로프', 0, 1700), c('wood', '양쪽 각목 + 로프', 0, 3700), est('pole', '위아래 봉 + 끈', 0, 6000), est('pocket', '봉미싱(봉 없음)', 0, 3000), est('silicone', '실리콘 양면테이프', 0, 4000), est('suction', '유리 접착 고무', 0, 4000)] },
    ],
  },
  {
    id: 'sheet', name: '켈지·스티커', desc: '유리창, 벽면, 바닥, 차량에 붙이는 접착 출력',
    base: 0, min: 0, size: { w: 600, h: 400 }, minSide: 50, maxShort: 1200, maxLong: 5000,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [c('solvent', '백색 켈지', 12600, 6600), c('gray', '회색 켈지', 13000, 6600), c('clear', '투명 켈지', 25100, 6600), c('remove', '재접착 켈지', 15400, 6600), est('frost', '안개 시트', 27200, 6600), c('yupo', '유포지', 8500, 6600), est('holo', '홀로그램', 31400, 6600), est('kraft', '크라프트지', 9500, 6600), est('silver', '은무지', 10500, 6600), est('magnet', '자석 시트', 30000, 6600), est('reflect', '반사 시트', 42000, 6600), est('perf', '타공 시트', 26000, 6600), est('static', '무점착 시트', 27000, 6600)] },
      { key: 'coat', label: '코팅', choices: [c('none', '코팅 없음'), c('matte', '무광 코팅', 3400), c('gloss', '유광 코팅', 3400), est('floor', '바닥용 미끄럼 방지', 23100)] },
      { key: 'cut', label: '재단', choices: [c('sheet', '사각 재단'), est('kiss', '도안 모양대로 칼선', 0, 5300), est('letter', '글자만 남기고 따기', 0, 8000)] },
    ],
  },
  {
    id: 'print', name: '실사 출력물', desc: '포스터, 사진, 그림을 종이와 천에 출력',
    base: 0, min: 0, size: { w: 420, h: 594 }, minSide: 100, maxShort: 1200, maxLong: 5000,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [est('yupo', '유포지', 25100, 5900), c('photo', '유광 인화지', 26400, 8600), c('canvas', '캔버스 천', 52000, 12500), est('fabric', '패브릭 천', 30000, 9000), c('backlit', '조명용 백릿 필름', 42800, 1100)] },
      { key: 'coat', label: '코팅', choices: [c('none', '코팅 없음'), c('gloss', '유광 코팅', 3400)] },
      { key: 'finish', label: '마감', choices: [c('cut', '재단만'), est('hanger', '위아래 나무 걸이', 0, 12400)] },
    ],
  },
  {
    id: 'xbanner', name: 'X배너', desc: '매장 앞과 전시장에 세우는 세로 배너',
    base: 0, min: 0, size: { w: 600, h: 1800 }, fixedSizes: [[600, 1800], [500, 1600]],
    safe: 30, bleed: 0, minDpi: 72, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [c('pet', 'PET 배너', 0, 13500), est('fabric', '천 배너', 0, 12500), est('double', '양면 배너', 0, 31000)] },
      { key: 'stand', label: '거치대', choices: [c('none', '출력물만'), c('indoor', '실내용 거치대', 0, 10100), c('outdoor', '실외용 물통 거치대', 0, 18200), est('outdoor2', '실외용 양면 물통 거치대', 0, 24000)] },
    ],
  },
  {
    id: 'acrylic', name: '아크릴', desc: '명판, 안내판, POP, 현판용 아크릴 인쇄',
    base: 0, min: 0, size: { w: 300, h: 200 }, minSide: 30, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 2, minDpi: 150, exportDpi: 300,
    options: [
      { key: 'thick', label: '두께', choices: [est('3t', '3T', 274700, 15200), est('5t', '5T', 326700, 16500), est('10t', '10T', 454700, 19500)] },
      { key: 'color', label: '소재', choices: [c('clear', '투명 아크릴'), est('frost', '반투명 아크릴', 26000), c('white', '유백 아크릴'), c('black', '블랙 아크릴'), est('gold', '골드 미러', 130000)] },
      { key: 'shape', label: '재단 모양', choices: [c('rect', '사각'), est('round', '둥근 모서리', 0, 2200), est('oval', '원·타원', 0, 4000), est('arch', '위쪽 아치', 0, 4000), est('custom', '도안 모양대로', 0, 8000)] },
      { key: 'hole', label: '고정 방식', choices: [c('none', '판만'), est('base', '투명 받침대', 0, 4000), est('wood', '나무 받침', 0, 5000), est('easel', '뒷받침으로 세우기', 0, 4000), est('hole4', '모서리 4곳 타공', 0, 2000), est('standoff', '벽에 나사 고정', 0, 7200)] },
    ],
  },
  {
    id: 'foam', name: '폼보드', desc: '전시 패널, 안내판에 쓰는 가벼운 보드',
    base: 0, min: 0, size: { w: 600, h: 900 }, minSide: 100, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '두께', choices: [c('5t', '5T', 39200, 7400), est('10t', '10T', 61100, 7400)] },
      { key: 'coat', label: '코팅', choices: [c('matte', '무광'), c('gloss', '유광')] },
    ],
  },
  {
    id: 'pvc', name: '포맥스', desc: '실외에도 쓰는 단단한 PVC 보드',
    base: 0, min: 0, size: { w: 900, h: 600 }, minSide: 100, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '두께', choices: [c('3t', '3T', 34900, 13900), c('5t', '5T', 44900, 13600)] },
      { key: 'hole', label: '타공', choices: [c('none', '타공 없음'), est('hole4', '모서리 4곳 타공', 0, 3000)] },
    ],
  },
  {
    id: 'rollup', name: '롤업 배너', desc: '당겨 올려 세우는 세로 배너',
    base: 16700, min: 0, size: { w: 850, h: 2000 }, fixedSizes: [[850, 2000], [600, 1600], [1000, 2000]],
    safe: 40, bleed: 0, minDpi: 72, exportDpi: 150,
    options: [{ key: 'stand', label: '거치대', choices: [c('std', '롤업 거치대 포함', 12200, 57900), c('none', '출력물만', 0, 8400)] }],
  },
  {
    id: 'wide', name: '장폭 현수막', desc: '높이 1.8m가 넘는 건물 외벽용 현수막',
    base: 10000, min: 0, size: { w: 6000, h: 3000 }, minSide: 1810, maxShort: 5000, maxLong: 10000,
    safe: 60, bleed: 0, minDpi: 30, exportDpi: 50,
    options: [
      { key: 'material', label: '소재', choices: [est('cloth', '현수막 천'), est('mesh', '메쉬 천', 4200), est('tent', '텐트천', 4500)] },
      { key: 'finish', label: '마감', choices: [est('rope', '둘레 줄미싱 + 고리', 2500), est('cut', '열재단만')] },
    ],
  },
  {
    id: 'mini', name: '미니 배너', desc: '계산대와 테이블에 올려 두는 작은 배너',
    base: 0, min: 0, size: { w: 180, h: 420 }, fixedSizes: [[180, 420], [150, 300]],
    safe: 8, bleed: 0, minDpi: 150, exportDpi: 300,
    options: [{ key: 'stand', label: '거치대', choices: [c('std', '탁상 거치대 포함', 0, 8000), est('none', '출력물만', 0, 1400)] }],
  },
  {
    id: 'wind', name: '윈드 배너', desc: '깃발처럼 세우는 높은 실외 배너',
    base: 0, min: 0, size: { w: 700, h: 2500 }, fixedSizes: [[700, 2500], [600, 2000]],
    safe: 60, bleed: 0, minDpi: 50, exportDpi: 100,
    options: [{ key: 'stand', label: '거치대', choices: [est('std', '깃대와 물통 받침 포함', 0, 75000), est('none', '깃발 천만', 0, 26000)] }],
  },
  {
    id: 'aframe', name: 'A형 입간판', desc: '문 앞에 세우는 접이식 철제 입간판',
    base: 0, min: 0, size: { w: 350, h: 750 }, fixedSizes: [[350, 750], [450, 900]],
    safe: 15, bleed: 0, minDpi: 100, exportDpi: 150,
    options: [{ key: 'side', label: '인쇄', choices: [c('both', '앞뒤 두 면', 60000, 52000), est('one', '앞면만', 40000, 34500)] }],
  },
  {
    id: 'dtf', name: '전사 스티커', desc: '필름만 떼어 내고 그림만 남기는 스티커',
    base: 0, min: 0, size: { w: 210, h: 297 }, minSide: 50, maxShort: 550, maxLong: 1000,
    safe: 4, bleed: 0, minDpi: 150, exportDpi: 300,
    options: [{ key: 'material', label: '소재', choices: [c('film', 'UV 전사 필름', 96000, 2000)] }],
  },
  {
    id: 'acp', name: '알루미늄 복합판', desc: '밖에 오래 다는 단단한 금속 안내판',
    base: 0, min: 0, size: { w: 900, h: 600 }, minSide: 200, maxShort: 1200, maxLong: 2400,
    safe: 8, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '두께', choices: [est('3t', '3T', 55000, 14000)] },
      { key: 'hole', label: '타공', choices: [c('none', '타공 없음'), est('hole4', '모서리 4곳 타공', 0, 3000)] },
    ],
  },
  {
    id: 'standee', name: '등신대', desc: '인물 모양대로 따서 세우는 판',
    base: 0, min: 0, size: { w: 600, h: 1800 }, minSide: 200, maxShort: 900, maxLong: 1900,
    safe: 20, bleed: 5, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '판', choices: [c('foam5', '폼보드 5T', 42000, 6000), est('pvc3', '포맥스 3T', 42000, 21000)] },
      { key: 'stand', label: '받침', choices: [est('std', '뒷받침대 포함', 0, 4000), est('none', '판만')] },
    ],
  },
  {
    id: 'honey', name: '종이 허니콤보드', desc: '벌집 구조의 도톰한 종이 보드',
    base: 0, min: 0, size: { w: 600, h: 900 }, minSide: 200, maxShort: 1200, maxLong: 2200,
    safe: 8, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [{ key: 'thick', label: '두께', choices: [est('10t', '10T', 48000, 9000), est('15t', '15T', 58000, 9000)] }],
  },
  // 디자인 없이 파는 기성품(goods). 크기 대신 규격 옵션으로 고르고, 가로·세로는 1로 둡니다.
  goods('stand', '배너 거치대', 'X배너 출력물을 거는 거치대', [{ key: 'size', label: '맞는 출력물', choices: [c('600', '600 × 1800mm'), c('500', '500 × 1600mm')] }, { key: 'kind', label: '종류', choices: [c('indoor', '실내용', 0, 10100), c('outdoor', '실외용 물통', 0, 18200)] }]),
  goods('dabo', '다보', '판을 벽에서 띄워 고정하는 금속 부속', [{ key: 'size', label: '규격', choices: [est('12', '지름 12 × 길이 20mm', 0, 3700), est('15', '지름 15 × 길이 25mm', 0, 3800), est('19', '지름 19 × 길이 25mm', 0, 3900), est('25', '지름 25 × 길이 25mm', 0, 5400)] }, { key: 'color', label: '색상', choices: [c('silver', '은색'), c('gold', '금색'), est('black', '검정', 0, 500)] }, { key: 'pack', label: '포장', choices: [c('4', '4개 1세트')] }]),
  goods('suction', '흡착 고리', '유리에 붙여 거는 고리', [{ key: 'size', label: '규격', choices: [est('45', '지름 45mm', 0, 3000), est('60', '지름 60mm', 0, 4500)] }, { key: 'pack', label: '포장', choices: [c('10', '10개 1세트')] }]),
  goods('rope', '현수막 로프', '현수막을 묶는 흰색 끈', [{ key: 'size', label: '길이', choices: [c('10', '10m', 0, 3300), est('50', '50m', 0, 6500), c('100', '100m', 0, 9800)] }]),
  goods('tape', '폼 양면테이프', '아크릴과 보드를 벽에 붙이는 테이프', [{ key: 'size', label: '규격', choices: [est('12', '폭 12mm × 10m', 0, 1100), est('25', '폭 25mm × 10m', 0, 3700)] }]),
  goods('easel', '이젤', '판을 비스듬히 세워 두는 받침', [{ key: 'kind', label: '종류', choices: [est('wood', '원목', 0, 25000), c('metal', '접이식 철제', 0, 20000)] }]),
  goods('hanger', '포스터 나무 걸이', '포스터 위아래에 끼우는 나무', [{ key: 'size', label: '맞는 포스터 폭', choices: [est('a3', '300mm (A3)', 0, 10000), est('a2', '420mm (A2)', 0, 12400), est('a1', '600mm (A1)', 0, 15000)] }]),
  goods('squeegee', '시트 밀대', '켈지를 기포 없이 붙이는 도구', [{ key: 'pack', label: '포장', choices: [c('1', '1개', 0, 4100)] }]),
  goods('tie', '케이블 타이', '현수막을 난간과 울타리에 묶는 끈', [{ key: 'size', label: '규격', choices: [c('300', '길이 300mm × 100개', 0, 5200)] }]),
];

export const defaultShop = {
  name: '오늘을만들다', owner: '김희중', bizNo: '603-42-61451', mailOrderNo: '2026-경기양주-2828',
  address: '경기도 양주시 덕계로 140, 4층 405호-A10 (덕계로, 진산메디프라자)', phone: '0505-008-0803', email: 'onle0803@gmail.com',
  courier: '', hosting: '', termsDate: '',
  leadTime: '결제 후 영업일 기준 2~3일 안에 출고',
  shippingFee: 4000, freeShippingOver: 100000,
  discounts: [{ qty: 10, rate: 5 }, { qty: 30, rate: 10 }, { qty: 50, rate: 15 }],
};
