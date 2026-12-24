// 소재별 설명과 화면에서 보이는 질감. 이름과 가격은 상품 설정(catalog)에서 가져옵니다.
const GLOSS = 'linear-gradient(118deg, rgba(255,255,255,.5) 0 12%, rgba(255,255,255,0) 30% 62%, rgba(255,255,255,.28) 70% 76%, rgba(255,255,255,0) 82%)';
const CLOTH = 'linear-gradient(90deg, rgba(0,0,0,.05), rgba(255,255,255,.1) 18%, rgba(0,0,0,.05) 36%, rgba(255,255,255,.12) 60%, rgba(0,0,0,.06) 84%, rgba(255,255,255,.08))';
const WEAVE = 'repeating-linear-gradient(0deg, rgba(90,70,40,.13) 0 1px, rgba(0,0,0,0) 1px 3px), repeating-linear-gradient(90deg, rgba(90,70,40,.13) 0 1px, rgba(0,0,0,0) 1px 3px)';
const m = (d, use, bg, tex = 'none', o = {}) => ({ d, use, bg, tex, texs: 'auto', ink: '#2b2622', ...o });
export const MATS = {
  'acrylic.clear': m('유리처럼 맑고 잘 깨지지 않습니다', '액자, 명패, 패널', 'rgba(255,255,255,.42)', GLOSS),
  'acrylic.frost': m('뒤가 은은하게 비칩니다', '명패, 실내 안내판', 'rgba(240,245,243,.84)'),
  'acrylic.white': m('하얀 바탕이라 글자가 또렷합니다', '명패, QR 안내판', '#f8f5ef', GLOSS, { plate: '#f8f5ef' }),
  'acrylic.black': m('묵직하고 차분합니다', '메뉴판, 명패', '#24211f', 'linear-gradient(118deg, rgba(255,255,255,.14) 0 12%, rgba(255,255,255,0) 32%)', { ink: '#f3e8da', plate: '#24211f' }),
  'acrylic.gold': m('거울처럼 반사되는 금색입니다', '명패, 상패, 매장 로고', 'linear-gradient(115deg, #a98a5c, #eddfc1 28%, #bd9f70 50%, #f3e8cf 72%, #a88857)', 'none', { ink: '#3a2408', plate: '#d9c39a' }),
  'banner.cloth': m('가볍고 가장 많이 씁니다', '행사, 개업, 거리 게시', '#fdfdfb', CLOTH),
  'banner.mesh': m('구멍으로 바람이 통해 덜 날립니다', '건물 외벽, 바람 센 곳', '#f7f7f4', 'radial-gradient(circle, rgba(40,45,40,.42) 24%, rgba(0,0,0,0) 30%)', { texs: '5px 5px' }),
  'banner.tarp': m('두꺼운 방수 원단이라 오래갑니다', '장기 게시, 야외 매장', '#ffffff', 'linear-gradient(170deg, rgba(255,255,255,.35), rgba(255,255,255,0) 40%)'),
  'banner.tent': m('두껍고 뒤가 거의 비치지 않습니다', '무대 배경, 포토존', '#fffefa', CLOTH),
  'banner.flame': m('불이 옮겨붙는 것을 늦추는 천입니다', '공연장, 전시장, 백화점', '#fdfdfb', CLOTH),
  'wide.cloth': m('천을 이어 붙여 크게 만듭니다', '건물 정면, 행사장', '#fdfdfb', CLOTH),
  'wide.mesh': m('구멍으로 바람이 통해 덜 날립니다', '높은 외벽, 공사 가림막', '#f7f7f4', 'radial-gradient(circle, rgba(40,45,40,.42) 24%, rgba(0,0,0,0) 30%)', { texs: '5px 5px' }),
  'wide.tent': m('두껍고 뒤가 거의 비치지 않습니다', '무대 배경, 실내 벽', '#fffefa', CLOTH),
  'xbanner.double': m('앞뒤에 같은 그림을 인쇄합니다', '사람이 양쪽에서 오가는 길', '#ffffff'),
  'xbanner.pet': m('빳빳하고 색이 또렷합니다', '매장 입구, 행사장', '#ffffff'),
  'xbanner.fabric': m('구김이 적고 부드럽습니다', '전시장, 로비', '#fdfdfb', CLOTH),
  'print.yupo': m('물에 젖지 않고 잘 찢어지지 않습니다', '포스터, 안내문', '#ffffff'),
  'print.photo': m('사진 색이 선명합니다', '사진, 전시', '#ffffff', GLOSS),
  'print.canvas': m('그림 같은 천 질감입니다', '인테리어 그림, 선물', '#f7f2e8', WEAVE, { ink: '#2b241a' }),
  'print.fabric': m('얇고 부드러운 천입니다', '가리개, 벽 장식', '#fbf7ef', WEAVE),
  'print.backlit': m('뒤에서 빛을 비추면 환하게 보입니다', '라이트 패널, 조명 액자', '#fffef8', GLOSS),
  'sheet.solvent': m('가장 많이 쓰는 흰색 접착 시트입니다', '벽면, 안내판, 창문', '#ffffff'),
  'sheet.gray': m('뒷면이 회색이라 아래가 비치지 않습니다', '차량, 기존 안내판 덮기', '#ffffff'),
  'sheet.remove': m('떼어 낼 때 자국이 적게 남습니다', '기간 행사, 매장 벽', '#ffffff'),
  'sheet.frost': m('빛은 들이고 시선은 가립니다', '상담실, 유리문', 'rgba(244,246,244,.8)'),
  'sheet.yupo': m('물에 강하고 잘 찢어지지 않습니다', '포장, 제품, 병', '#fbf9f4'),
  'sheet.clear': m('인쇄한 부분만 보입니다', '유리창, 병', 'rgba(255,255,255,.4)'),
  'sheet.kraft': m('갈색 종이 질감이 그대로 보입니다', '빵, 수제품 포장', '#c9a57a', WEAVE, { plate: '#c9a57a' }),
  'sheet.silver': m('은은한 은색 바탕입니다', '화장품, 전자제품', 'linear-gradient(115deg, #b9bcc0, #e9ebed 35%, #c6c9cd 60%, #eef0f1)', 'none', { plate: '#d4d7da' }),
  'sheet.magnet': m('철판에 붙였다 떼는 고무 자석입니다', '차량, 냉장고, 철제 문', '#ffffff'),
  'sheet.reflect': m('전조등을 받으면 빛납니다', '주차장, 차량, 밤길 안내', '#f3f4f3', GLOSS),
  'sheet.perf': m('밖에서는 그림이, 안에서는 바깥이 보입니다', '매장 유리창, 차량 뒷유리', '#fafafa', 'radial-gradient(circle, rgba(40,45,40,.4) 26%, rgba(0,0,0,0) 32%)', { texs: '4px 4px' }),
  'sheet.static': m('접착제 없이 유리에 달라붙습니다', '기간 행사, 임대 매장', 'rgba(255,255,255,.55)', GLOSS),
  'dtf.film': m('투명 필름을 떼면 그림만 남습니다', '텀블러, 유리컵, 노트북', 'rgba(255,255,255,.4)'),
  'sheet.holo': m('보는 각도마다 색이 다릅니다', '굿즈, 이벤트', 'linear-gradient(120deg, #c9f1f5, #f3d5f2 25%, #fbf3c4 45%, #c8f0d2 62%, #cfd8fb 82%, #f6d3e4)', GLOSS, { ink: '#2a2140', plate: '#e6e4ee' }),
};
const BOARD = { d: '', use: '', bg: '#ffffff', tex: 'none', texs: 'auto', ink: '#2b2622' };
export const matKey = { acrylic: 'color', banner: 'material', xbanner: 'material', print: 'material', sheet: 'material', wide: 'material', dtf: 'material' };
// 글자만 따는 재단은 바탕이 남지 않으므로 투명하게 보여 줍니다.
export const matOf = (product, options) => (product === 'sheet' && options.cut === 'letter' && MATS['sheet.clear']) || (MATS[`${product}.${options[matKey[product]]}`] ?? BOARD);
// 도안의 바탕을 칠하지 않고 소재가 비치게 두는 경우
export const seeThrough = (product, options) => product === 'acrylic' || product === 'dtf' || (product === 'sheet' && (options.cut === 'letter' || ['clear', 'holo', 'frost', 'static', 'silver', 'kraft'].includes(options.material)));
