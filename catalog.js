// 상품·가격 기본값. 최초 실행 때 DB에 저장되며 이후에는 관리자 > 가격 설정에서 수정합니다.
// 금액은 모두 부가세 포함 원 단위입니다. 2026년 12월에 공개된 업체 가격을 참고한 시세 수준의 임시 단가이며,
// 시트·아크릴·타공, 메쉬·타포린·출력물 소재, 받침대·뒷조명·칼선·나무 걸이는 자료가 적어 추정한 값입니다. 오픈 전에 원가와 맞는지 확인하세요.
// perM2: 1㎡당 금액, each: 1개당 금액
const c = (id, label, perM2 = 0, each = 0) => ({ id, label, perM2, each });

export const defaultCatalog = [
  {
    id: 'banner', name: '현수막', desc: '행사·매장·분양 현장에 거는 대형 천 출력',
    base: 6000, min: 10000, size: { w: 5000, h: 900 }, minSide: 300, maxShort: 1800, maxLong: 10000,
    safe: 30, bleed: 0, minDpi: 50, exportDpi: 100,
    options: [
      { key: 'material', label: '소재', choices: [c('cloth', '현수막 천'), c('mesh', '메쉬 천', 2100), c('tarp', '타포린', 3600)] },
      { key: 'finish', label: '마감', choices: [c('cut', '열재단만'), c('eyelet', '아일렛(고리) 4곳', 0, 1000), c('rope', '아일렛 + 로프', 0, 2000), c('wood', '양쪽 각목 + 로프', 0, 4000)] },
    ],
  },
  {
    id: 'sheet', name: '실사 시트·스티커', desc: '유리창, 벽면, 차량에 붙이는 접착 출력',
    base: 0, min: 8000, size: { w: 600, h: 400 }, minSide: 50, maxShort: 1200, maxLong: 5000,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [c('solvent', '일반 접착 시트', 12000), c('yupo', '유포지', 13000), c('clear', '투명 시트', 14000), c('holo', '홀로그램', 19500)] },
      { key: 'coat', label: '코팅', choices: [c('none', '코팅 없음'), c('matte', '무광 코팅', 3000), c('gloss', '유광 코팅', 3000)] },
      { key: 'cut', label: '재단', choices: [c('sheet', '사각 재단'), c('kiss', '도안 모양대로 칼선', 0, 4000)] },
    ],
  },
  {
    id: 'print', name: '실사 출력물', desc: '포스터, 사진, 그림을 종이와 천에 출력',
    base: 0, min: 8000, size: { w: 420, h: 594 }, minSide: 100, maxShort: 1200, maxLong: 5000,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [c('yupo', '유포지', 15000), c('photo', '유광 인화지', 18000), c('canvas', '캔버스 천', 25500)] },
      { key: 'coat', label: '코팅', choices: [c('none', '코팅 없음'), c('gloss', '유광 코팅', 3000)] },
      { key: 'finish', label: '마감', choices: [c('cut', '재단만'), c('hanger', '위아래 나무 걸이', 0, 9000)] },
    ],
  },
  {
    id: 'xbanner', name: 'X배너', desc: '매장 앞과 전시장에 세우는 입간판',
    base: 0, min: 0, size: { w: 600, h: 1800 }, fixedSizes: [[600, 1800], [500, 1600]],
    safe: 30, bleed: 0, minDpi: 72, exportDpi: 150,
    options: [
      { key: 'material', label: '소재', choices: [c('pet', 'PET 배너', 0, 9700), c('fabric', '천 배너', 0, 12000)] },
      { key: 'stand', label: '거치대', choices: [c('none', '출력물만'), c('indoor', '실내용 거치대', 0, 9500), c('outdoor', '실외용 물통 거치대', 0, 18400)] },
    ],
  },
  {
    id: 'acrylic', name: '아크릴', desc: '명판, 안내판, POP, 현판용 아크릴 인쇄',
    base: 0, min: 20000, size: { w: 300, h: 200 }, minSide: 30, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 2, minDpi: 150, exportDpi: 300,
    options: [
      { key: 'thick', label: '두께', choices: [c('3t', '3T', 200000), c('5t', '5T', 260000), c('10t', '10T', 450000)] },
      { key: 'color', label: '소재', choices: [c('clear', '투명 아크릴'), c('frost', '반투명 아크릴', 26000), c('white', '유백 아크릴'), c('black', '블랙 아크릴'), c('gold', '골드 미러', 130000)] },
      { key: 'shape', label: '재단 모양', choices: [c('rect', '사각'), c('round', '둥근 모서리', 0, 2000), c('oval', '원·타원', 0, 4000), c('arch', '위쪽 아치', 0, 4000), c('custom', '도안 모양대로', 0, 8000)] },
      { key: 'hole', label: '고정 방식', choices: [c('none', '판만'), c('base', '투명 받침대', 0, 4000), c('wood', '나무 받침', 0, 5000), c('easel', '뒷받침으로 세우기', 0, 4000), c('hole4', '모서리 4곳 타공', 0, 4000), c('standoff', '벽에 나사 고정', 0, 8000), c('led', '뒷조명', 0, 60000)] },
    ],
  },
  {
    id: 'foam', name: '폼보드', desc: '전시 패널, 안내판에 쓰는 가벼운 보드',
    base: 0, min: 10000, size: { w: 600, h: 900 }, minSide: 100, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '두께', choices: [c('5t', '5T', 44000), c('10t', '10T', 66000)] },
      { key: 'coat', label: '코팅', choices: [c('matte', '무광'), c('gloss', '유광')] },
    ],
  },
  {
    id: 'pvc', name: '포맥스', desc: '실외에도 쓰는 단단한 PVC 보드 간판',
    base: 0, min: 11000, size: { w: 900, h: 600 }, minSide: 100, maxShort: 1200, maxLong: 2400,
    safe: 5, bleed: 3, minDpi: 100, exportDpi: 150,
    options: [
      { key: 'thick', label: '두께', choices: [c('3t', '3T', 52000), c('5t', '5T', 61000)] },
      { key: 'hole', label: '타공', choices: [c('none', '타공 없음'), c('hole4', '모서리 4곳 타공', 0, 3000)] },
    ],
  },
];

export const defaultShop = {
  name: '오늘을만들다', owner: '김희중', bizNo: '603-42-61451', mailOrderNo: '2026-경기양주-2828',
  address: '경기도 양주시 덕계로 140, 4층 405호-A10 (덕계로, 진산메디프라자)', phone: '0505-008-0803', email: 'onle0803@gmail.com',
  courier: '', hosting: '', termsDate: '',
  leadTime: '결제 후 영업일 기준 2~3일 안에 출고',
  shippingFee: 4000, freeShippingOver: 100000,
  discounts: [{ qty: 10, rate: 5 }, { qty: 30, rate: 10 }, { qty: 50, rate: 15 }],
};
