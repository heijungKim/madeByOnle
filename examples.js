// 상세 페이지의 예시 사진 목록. img가 있으면 그 사진을, 없으면 READY에 id가 있을 때 ./img/ex/<id>.jpg를 보여 주고, 둘 다 아니면 사진 자리만 잡아 둡니다.
// 새 사진을 만들면 public./img/ex/<id>.jpg로 넣고 READY에 id를 적습니다. 만들 사진의 설명은 tools/image-list.mjs에 있습니다.
export const READY = new Set([
  'banner-grad', 'banner-church', 'banner-recruit', 'banner-site', 'sheet-stair', 'sheet-pillar',
  'glass-sale', 'glass-room', 'label-box', 'print-canvas', 'print-show', 'xb-fair',
  'xb-desk', 'ru-talk', 'ru-fair', 'ru-lobby', 'ac-plaque', 'ac-shelf',
  'fo-talk', 'fo-prop', 'pv-park', 'pv-safe', 'pv-shop', 'st-set',
  'st-water', 'da-wall', 'da-size', 'da-step', 'su-sign', 'su-size',
  'ro-tie', 'ro-size', 'ta-back', 'ta-size', 'z-banner', 'z-sheet-print',
  'z-sheet-glass', 'z-sheet-label', 'z-print', 'z-xbanner', 'z-rollup', 'z-acrylic',
  'z-foam', 'z-pvc', 'o-banner-finish-cut', 'o-banner-finish-eyelet', 'o-banner-finish-rope', 'o-banner-finish-pocket',
  'o-banner-finish-silicone', 'o-banner-finish-suction', 'o-sheet-coat-matte', 'o-sheet-coat-floor', 'o-sheet-cut-sheet', 'o-print-coat-gloss',
  'o-print-finish-cut', 'o-rollup-stand-std', 'o-rollup-stand-none', 'o-acrylic-thick-3t', 'o-acrylic-thick-5t', 'o-acrylic-thick-10t',
  'o-acrylic-shape-rect', 'o-acrylic-shape-round', 'o-acrylic-shape-oval', 'o-acrylic-shape-arch', 'o-acrylic-shape-custom', 'o-acrylic-hole-wood',
  'o-acrylic-hole-hole4', 'o-foam-thick-5t', 'o-foam-thick-10t', 'o-foam-coat-matte', 'o-foam-coat-gloss', 'o-pvc-thick-3t',
  'o-pvc-thick-5t', 'o-pvc-hole-hole4', 'wide-1', 'wide-2', 'tent-1', 'tent-2',
  'flame-1', 'flame-2', 'magnet-1', 'magnet-2', 'reflect-1', 'reflect-2',
  'backlit-1', 'backlit-2', 'fabric-1', 'fabric-2', 'canvas-1', 'canvas-2',
  'double-1', 'double-2', 'wind-1', 'wind-2', 'mini-1', 'mini-2',
  'aframe-1', 'aframe-2', 'letter-1', 'letter-2', 'perf-1', 'perf-2',
  'static-1', 'static-2', 'holo-1', 'holo-2', 'kraft-1', 'kraft-2',
  'silver-1', 'silver-2', 'remove-1', 'remove-2', 'dtf-1', 'dtf-2',
  'acp-1', 'acp-2', 'honey-1', 'honey-2', 'standee-1', 'standee-2',
  'easel-1', 'easel-2', 'hanger-1', 'hanger-2', 'squeegee-1', 'squeegee-2',
  'tie-1', 'tie-2', 'gold-1',
]);

const u = (id, title, desc, img) => ({ id, title, desc, img });
// 켈지는 쓰는 곳이 크게 달라 분류별로 나눕니다.
const baseKey = item => (item.product === 'sheet' ? `sheet-${item.cat}` : item.product);
/** 제품만의 활용 예가 있으면 그것을, 없으면 같은 상품의 공통 예를 씁니다. */
export const exKey = item => (EXAMPLES[item.as ?? item.id] ? item.as ?? item.id : baseKey(item));
/** 크기 비교 사진: [파일 id, 설명]. 없으면 빈칸 */
export const exSize = item => { const k = baseKey(item), t = EXAMPLES[k]?.size; return t ? [`z-${k}`, t] : null; };

// uses: 활용 장면, size: 크기 비교
export const EXAMPLES = {
  banner: { size: '사람 키와 견준 현수막 크기', uses: [
    u('banner-open', '개업과 이벤트', '외벽이나 간판 아래에는 가로 3~5m가 알맞습니다.', 'banner'), u('banner-event', '축제와 행사', '무대와 입구에는 높이가 넉넉한 크기를 고르세요.', 'event'),
    u('banner-birth', '생일과 돌잔치', '상 뒤 벽에는 가로 1.5~2.4m가 어울립니다.', 'birthday'), u('banner-grad', '졸업과 수능 응원', '교문에는 멀리서 읽히는 5m 크기가 좋습니다.'),
    u('banner-sale', '할인과 특가', '매장 앞에는 가로 3~4m가 알맞습니다.', 'sale'), u('banner-sports', '체육대회와 응원', '운동장 울타리에는 끈이 달린 마감을 고르세요.', 'sports'),
    u('banner-group', '회사와 단체 모임', '행사장 정면 폭을 먼저 재어 주세요.', 'team'), u('banner-long', '담장과 난간 따라 길게', '가로 7~10m를 고르세요. 높이는 0.9m가 알맞습니다.', 'long'), u('banner-church', '교회와 기관 행사', '실내 정면에는 봉이나 끈으로 겁니다.'),
    u('banner-recruit', '학원과 어린이집 모집', '울타리에는 아일렛과 로프가 편합니다.'), u('banner-site', '임대와 공사 안내', '오래 걸어 두면 타포린, 바람이 세면 메쉬를 권합니다.')] },
  'sheet-print': { size: '벽에 붙인 켈지 크기 비교', uses: [
    u('sheet-wall', '벽면 꾸미기', '넓은 벽은 나누어 인쇄해 이어 붙입니다.', 'mural'), u('sheet-floor', '바닥 안내', '미끄럼 방지 코팅을 함께 고르세요.', 'floor'), u('sheet-car', '차량 문구', '아래가 비치지 않는 회색 켈지를 씁니다.', 'car'),
    u('sheet-cover', '낡은 안내판 덮기', '회색 켈지를 위에 바로 붙입니다.', 'gray'), u('sheet-stair', '계단 안내', '계단 앞면 높이에 맞춰 길게 재단합니다.'), u('sheet-pillar', '기둥과 가벽 홍보', '기둥 둘레를 재어 한 장으로 감쌉니다.')] },
  'sheet-glass': { size: '유리문에 붙인 크기 비교', uses: [
    u('glass-logo', '유리창 문구', '투명 켈지는 글자만 보입니다.', 'window'), u('glass-hours', '영업시간', '눈높이에 맞춰 문 옆에 붙입니다.', 'hours'), u('glass-frost', '시선 가리기', '안개 시트로 앉은 눈높이만 가립니다.', 'frost'),
    u('glass-sale', '할인과 신메뉴 알림', '잠깐 붙일 때는 재접착 켈지가 좋습니다.'), u('glass-room', '회의실과 상담실 유리', '띠 모양 안개 시트에 방 이름을 넣습니다.')] },
  'sheet-label': { size: '손에 올린 스티커 크기 비교', uses: [
    u('label-jar', '병과 용기', '물에 강한 유포지를 씁니다.', 'label'), u('label-bottle', '물병과 텀블러', '물에 강한 유포지에 유광 코팅을 더합니다.', 'bottle'), u('label-seal', '봉투와 상자 봉인', '지름 4~5cm가 쓰기 편합니다.', 'seal'), u('label-cup', '컵과 봉투 로고', '동그란 모양으로 칼선을 넣습니다.', 'round'),
    u('label-goods', '캐릭터 굿즈', '한 장에 여러 도안을 모읍니다.', 'char'), u('label-clear', '유리병 투명 라벨', '인쇄한 부분만 보입니다.', 'clear'), u('label-box', '택배 상자와 포장', '상자 윗면에 크게 붙입니다.')] },
  print: { size: '벽에 건 포스터 크기 비교', uses: [
    u('print-poster', '방과 거실', '나무 걸이를 고르면 바로 걸 수 있습니다.', 'print'), u('print-photo', '사진 크게 뽑기', '인화지는 사진 색이 선명합니다.', 'real'), u('print-menu', '매장 메뉴 포스터', '유포지는 젖지 않습니다.', 'yupo'),
    u('print-canvas', '캔버스 그림', '천 질감이 그림에 어울립니다.'), u('print-show', '전시와 공연 포스터', 'A1 크기가 가장 많이 쓰입니다.')] },
  xbanner: { size: '사람 키와 견준 배너 크기', uses: [
    u('xb-door', '매장 입구', '문 옆 60cm 자리면 충분합니다.', 'xbanner'), u('xb-out', '문 앞 실외', '물통 거치대로 무게를 더합니다.', 'water'), u('xb-bake', '오늘의 메뉴', '출력물만 바꿔 끼울 수 있습니다.', 'water2'),
    u('xb-fair', '박람회 부스', '부스 양쪽에 하나씩 세웁니다.'), u('xb-desk', '접수대와 로비', '구김이 적은 천 배너가 어울립니다.')] },
  rollup: { size: '세 가지 폭의 롤업 배너 비교', uses: [
    u('ru-show', '전시장', '조명을 받아도 구김이 보이지 않습니다.', 'rollup'), u('ru-talk', '설명회와 강연', '연단 옆에 세우면 사진에 함께 나옵니다.'), u('ru-fair', '박람회 부스', '여러 개를 나란히 세워 벽처럼 씁니다.'), u('ru-lobby', '회사 로비', '말아서 보관했다가 다시 씁니다.')] },
  acrylic: { size: '손과 견준 아크릴 크기', uses: [
    u('ac-name', '책상 명패', '10T는 받침 없이도 묵직합니다.', 'name'), u('ac-menu', '메뉴판', '뒷받침으로 세웁니다.', 'menu'), u('ac-qr', '계산대 QR', '유백 아크릴에서 잘 읽힙니다.', 'qr'), u('ac-room', '방 이름과 방향', '벽에 나사로 고정합니다.', 'sign'),
    u('ac-floor', '층별 안내', '바뀌는 층만 따로 붙일 수도 있습니다.', 'floors'), u('ac-photo', '사진 패널', '벽에서 살짝 띄우면 그림자가 생깁니다.', 'panel'), u('ac-plaque', '현판과 상패', '골드 미러가 어울립니다.'), u('ac-shelf', '진열대 가격표', '작은 판을 받침대에 꽂습니다.')] },
  foam: { size: '사람과 견준 보드 크기', uses: [
    u('fo-show', '전시 패널', '무광이 조명 아래에서 잘 보입니다.', 'exhibit'), u('fo-menu', '실내 메뉴판', '계산대에 기대 세웁니다.', 'foammenu'), u('fo-party', '돌잔치와 결혼식', '이젤에 올려 입구에 둡니다.', 'welcome'),
    u('fo-talk', '발표와 학회', 'A1 크기가 표준입니다.'), u('fo-prop', '촬영 소품', '손에 드는 크기로 만듭니다.')] },
  pvc: { size: '사람과 견준 안내판 크기', uses: [
    u('pv-way', '길 안내', '비를 맞아도 괜찮습니다.', 'guidepost'), u('pv-park', '주차장 안내', '벽이나 울타리에 고정합니다.'), u('pv-safe', '현장 안전 표지', '멀리서 읽히게 글자를 크게 넣습니다.'), u('pv-shop', '실외 메뉴와 알림', '문 옆 벽에 붙입니다.')] },
  // 새로 더한 제품
  big: { uses: [u('big-wall', '4층 건물 외벽', '높이 3m면 길 건너에서도 읽힙니다.', 'wide'), u('wide-1', '건물 정면 할인 알림', '창문을 가리지 않는 자리를 먼저 재어 주세요.'), u('wide-2', '공사 가림막', '바람이 센 곳은 메쉬 천을 고르세요.')] },
  tent: { uses: [u('tent-1', '돌잔치 배경', '조명을 비춰도 뒤가 비치지 않습니다.'), u('tent-2', '무대 배경', '무대 폭을 재어 여유 있게 맞춥니다.')] },
  flame: { uses: [u('flame-1', '공연장 로비', '방염 확인 서류가 필요하면 주문 전에 문의해 주세요.'), u('flame-2', '전시장 부스', '주최 측의 방염 기준을 먼저 확인하세요.')] },
  magnet: { uses: [u('magnet-1', '차 문 상호', '운행하지 않을 때는 떼어 보관합니다.'), u('magnet-2', '철제 문 안내', '현관문처럼 철로 된 면에 붙습니다.')] },
  reflect: { uses: [u('reflect-1', '주차장 기둥', '전조등을 받으면 밝게 보입니다.'), u('reflect-2', '골목 안내', '밤에 어두운 길목에 붙입니다.')] },
  backlit: { uses: [u('backlit-1', '매장 라이트 패널', '패널 안쪽 크기를 재어 주세요.'), u('backlit-2', '병원 안내 패널', '어두운 복도에서도 잘 읽힙니다.')] },
  fabric: { uses: [u('fabric-1', '벽 장식', '다림질하면 구김이 펴집니다.'), u('fabric-2', '선반 가리개', '선반 폭보다 조금 넉넉하게 맞춥니다.')] },
  canvas: { uses: [u('canvas-1', '거실 그림', '소파 폭의 3분의 2 정도가 어울립니다.'), u('canvas-2', '아이 그림 간직하기', '스캔한 그림이나 사진을 올려 주세요.')] },
  double: { uses: [u('double-1', '인도 한가운데', '양쪽에서 걸어오는 사람이 모두 봅니다.'), u('double-2', '지하상가 통로', '받침에 물을 가득 채워야 덜 흔들립니다.')] },
  wind: { uses: [u('wind-1', '매장 앞 도로변', '차에서도 보이게 색을 진하게 고릅니다.'), u('wind-2', '야외 행사장', '바람이 아주 센 날은 내려 주세요.')] },
  mini: { uses: [u('mini-1', '계산대 신메뉴', '손님 눈높이에 맞춰 둡니다.'), u('mini-2', '접수대 안내', '글자는 짧고 크게 넣어 주세요.')] },
  aframe: { uses: [u('aframe-1', '카페 문 앞', '접어서 안으로 들여놓기 쉽습니다.'), u('aframe-2', '주차장 입구', '양쪽에서 오는 차가 모두 봅니다.')] },
  letter: { uses: [u('letter-1', '매장 이름', '유리문 가운데에 붙이면 단정합니다.'), u('letter-2', '벽 문구', '페인트를 칠한 매끈한 벽에 붙입니다.')] },
  perf: { uses: [u('perf-1', '매장 유리 전체', '안쪽에서는 바깥이 그대로 보입니다.'), u('perf-2', '안에서 본 모습', '낮에 안쪽이 어두울수록 바깥이 잘 보입니다.')] },
  static: { uses: [u('static-1', '주말 행사', '행사가 끝나면 떼어 두었다 다시 씁니다.'), u('static-2', '떼어 내는 모습', '물기를 닦은 유리에 밀어 붙입니다.')] },
  holo: { uses: [u('holo-1', '굿즈 포장', '어두운 바탕에서 더 반짝입니다.'), u('holo-2', '노트북 꾸미기', '여러 도안을 한 장에 모을 수 있습니다.')] },
  kraft: { uses: [u('kraft-1', '빵 봉투', '진한 갈색이나 검은 글자가 잘 보입니다.'), u('kraft-2', '수제 잼 병', '냉장 보관하는 병에는 유포지를 권합니다.')] },
  silver: { uses: [u('silver-1', '화장품 병', '검은 글자가 또렷하게 보입니다.'), u('silver-2', '기기 표시', '물과 기름에 강합니다.')] },
  remove: { uses: [u('remove-1', '할인 가격표', '행사가 끝나면 쉽게 떼어 냅니다.'), u('remove-2', '기기 화면 보호 안내', '새 제품 화면에 잠깐 붙입니다.')] },
  dtf: { uses: [u('dtf-1', '텀블러 로고', '도안을 붙이고 문지른 뒤 필름을 뗍니다.'), u('dtf-2', '유리컵 꾸미기', '손으로 부드럽게 씻으면 오래갑니다.')] },
  acp: { uses: [u('acp-1', '건물 주차 안내', '모서리 구멍에 나사로 고정합니다.'), u('acp-2', '공원 안내판', '햇빛을 오래 받아도 덜 휩니다.')] },
  honey: { uses: [u('honey-1', '팝업 매장 벽', '여러 장을 이어 벽처럼 세웁니다.'), u('honey-2', '벌집 단면', '종이라 습기가 많은 곳은 피해 주세요.')] },
  standee: { uses: [u('standee-1', '행사장 입구', '실제 키와 비슷하게 만들면 눈에 띕니다.'), u('standee-2', '계산대 미니 등신대', '높이 50cm면 계산대에 올리기 좋습니다.')] },
  easel: { uses: [u('easel-1', '환영 보드 세우기', '폭 600mm 보드까지 잘 어울립니다.'), u('easel-2', '철제와 원목 비교', '가볍게 옮기려면 철제를 고르세요.')] },
  hanger: { uses: [u('hanger-1', '끼우는 방법', '나무 두 쪽 사이에 포스터를 끼웁니다.'), u('hanger-2', '폭 비교', '포스터 폭과 같거나 조금 긴 것을 고르세요.')] },
  squeegee: { uses: [u('squeegee-1', '기포 밀어 내기', '가운데에서 바깥쪽으로 밉니다.'), u('squeegee-2', '모서리 눌러 붙이기', '끝까지 눌러야 들뜨지 않습니다.')] },
  tie: { uses: [u('tie-1', '울타리에 묶기', '고리마다 하나씩 끼워 당깁니다.'), u('tie-2', '남은 끝 자르기', '조인 뒤 끝을 짧게 자릅니다.')] },
  gold: { uses: [u('ac-plaque', '현판과 상패', '글자는 검은색이 잘 읽힙니다.'), u('gold-1', '매장 로고', '벽에 나사로 고정하면 살짝 떠 보입니다.')] },
  stand: { uses: [u('st-set', '거치대에 거는 방법', '네 모서리 고리에 겁니다.'), u('st-water', '물통 채우기', '물을 가득 채워야 덜 흔들립니다.')] },
  dabo: { uses: [u('da-wall', '벽에서 띄운 안내판', '판 뒤로 그림자가 생깁니다.'), u('da-size', '지름별 크기 비교', '판이 클수록 굵은 것을 고르세요.'), u('da-step', '다는 순서', '몸통을 벽에 고정하고 판을 대고 머리를 돌려 끼웁니다.')] },
  suction: { uses: [u('su-sign', '유리문 안내판', '가벼운 판을 걸어 둡니다.'), u('su-size', '45mm와 60mm 비교', '무거우면 60mm를 고르세요.')] },
  rope: { uses: [u('ro-tie', '기둥에 묶기', '네 모서리를 팽팽하게 당겨 묶습니다.'), u('ro-size', '길이별 묶음 비교', '현수막 하나에 8~10m가 필요합니다.')] },
  tape: { uses: [u('ta-back', '판 뒤에 붙이기', '네 변을 따라 나누어 붙입니다.'), u('ta-size', '12mm와 25mm 비교', '무거운 판은 넓은 것을 고르세요.')] },
};

// 옵션별 설명과 사진. 이름과 가격은 상품 설정에서 가져옵니다. 소재는 따로 보여 주므로 여기에 없습니다.
export const OPTIONS = {
  'banner.finish.cut': ['열로 잘라 올이 풀리지 않습니다. 벽에 붙일 때 고릅니다.'], 'banner.finish.eyelet': ['네 모서리에 금속 고리를 답니다. 끈은 따로 준비합니다.'], 'banner.finish.rope': ['고리에 끈까지 묶어 보냅니다. 기둥과 난간에 바로 겁니다.'],
  'banner.finish.wood': ['양쪽에 각목을 넣어 팽팽합니다. 기둥 사이에 겁니다.', 'guerrilla'], 'banner.finish.pole': ['위아래에 봉을 넣어 세로로 늘어뜨립니다.', 'hang'],
  'banner.finish.pocket': ['위아래에 봉이 들어갈 통로를 박습니다. 봉은 들어 있지 않습니다.'], 'banner.finish.silicone': ['뒷면에 테이프를 붙여 보냅니다. 매끈한 실내 벽에 붙입니다.'], 'banner.finish.suction': ['모서리에 흡착 고무를 달아 유리창에 붙입니다. 작은 크기에 맞습니다.'],
  'sheet.coat.matte': ['빛 반사가 적어 글자가 편하게 읽힙니다.'], 'sheet.coat.gloss': ['색이 진하고 선명해 보입니다.', 'gloss'], 'sheet.coat.floor': ['오톨도톨한 표면이라 밟아도 덜 미끄럽습니다.'],
  'sheet.cut.sheet': ['네모반듯하게 자릅니다.'], 'sheet.cut.kiss': ['모양대로 칼선을 넣어 하나씩 떼어 냅니다.', 'stick'],
  'sheet.cut.letter': ['바탕을 걷어 내고 글자와 로고만 남깁니다. 아주 가는 글씨는 어렵습니다.', 'letter'],
  'print.coat.gloss': ['손때와 긁힘을 줄이고 색을 진하게 합니다.'], 'print.finish.cut': ['출력물만 보냅니다. 액자에 넣기 좋습니다.'], 'print.finish.hanger': ['위아래에 나무를 대어 바로 겁니다.', 'print'],
  'xbanner.stand.indoor': ['가볍고 접어서 옮기기 쉽습니다.', 'standonly'], 'xbanner.stand.outdoor': ['물통에 물을 채워 무게를 더합니다.', 'water'],
  'xbanner.stand.outdoor2': ['양면 배너를 거는 물통 거치대입니다.', 'double'],
  'rollup.stand.std': ['출력물이 달린 거치대와 가방을 함께 보냅니다.'], 'rollup.stand.none': ['거치대가 있을 때 출력물만 바꿉니다.'],
  'acrylic.thick.3t': ['작은 안내판과 가격표에 맞습니다.'], 'acrylic.thick.5t': ['벽에 거는 안내판에 많이 씁니다.'], 'acrylic.thick.10t': ['두툼해서 세워 두는 명패와 상패에 좋습니다.'],
  'acrylic.shape.rect': ['모서리가 반듯합니다.'], 'acrylic.shape.round': ['모서리를 둥글려 부드럽습니다.'], 'acrylic.shape.oval': ['원이나 타원으로 자릅니다.'], 'acrylic.shape.arch': ['위쪽만 둥글게 자릅니다.'], 'acrylic.shape.custom': ['그림 테두리를 따라 자릅니다.'],
  'acrylic.hole.base': ['투명 받침에 꽂아 세웁니다.', 'name'], 'acrylic.hole.wood': ['나무 받침의 홈에 꽂습니다.'], 'acrylic.hole.easel': ['뒤에 받침을 붙여 비스듬히 세웁니다.', 'menu'], 'acrylic.hole.hole4': ['모서리 네 곳에 구멍을 뚫습니다.'], 'acrylic.hole.standoff': ['금속 부속으로 벽에서 살짝 띄웁니다.', 'panel'],
  'foam.thick.5t': ['가벼워 벽에 붙이기 좋습니다.'], 'foam.thick.10t': ['휨이 적어 세워 두기 좋습니다.'], 'foam.coat.matte': ['조명이 비치지 않습니다.'], 'foam.coat.gloss': ['사진 색이 진해 보입니다.'],
  'pvc.thick.3t': ['가볍고 벽에 붙이기 쉽습니다.'], 'pvc.thick.5t': ['단단해서 울타리에 걸거나 세워 둡니다.'], 'pvc.hole.hole4': ['모서리 구멍에 끈이나 나사를 끼웁니다.'],
};
export const optId = key => 'o-' + key.replaceAll('.', '-');
export const photo = (id, img, alt) => {
  const src = img ? `./img/${img}.jpg` : READY.has(id) ? `./img/ex/${id}.jpg` : '';
  return src ? `<img src="${src}" alt="" loading="lazy">` : `<div class="ph" role="img" aria-label="${alt} 사진 준비 중"><span>사진 준비 중</span></div>`;
};

// 옵션 툴팁에만 쓰는 설명과 사진. 여기에 없으면 OPTIONS를 씁니다.
export const TIPS = {
  'sheet.coat.none': ['인쇄면 그대로입니다. 잠깐 쓰거나 손이 닿지 않는 곳에 맞습니다.'],
  'print.coat.none': ['종이와 천의 원래 질감이 그대로 보입니다.'],
  'xbanner.stand.none': ['거치대가 이미 있을 때 출력물만 받습니다.'],
  'acrylic.hole.none': ['구멍과 받침 없이 판만 보냅니다. 양면테이프로 붙입니다.', 'sign'],
  'pvc.hole.none': ['구멍 없이 판만 보냅니다. 양면테이프로 붙입니다.', 'guidepost'],
  'mini.stand.std': ['탁상용 X자 거치대에 걸어 바로 세웁니다.', 'mini'],
  'mini.stand.none': ['거치대가 있을 때 출력물만 바꿉니다.'],
  'wind.stand.std': ['깃대와 물을 채우는 받침을 함께 보냅니다.', 'wind'],
  'wind.stand.none': ['깃대가 있을 때 천만 바꿉니다.'],
  'aframe.side.both': ['앞뒤에 같은 그림을 붙입니다. 양쪽에서 오가는 길에 맞습니다.', 'aframe'],
  'aframe.side.one': ['앞면에만 붙입니다. 벽 앞에 세울 때 맞습니다.', 'ex/aframe-1'],
  'acp.thick.3t': ['두께 3mm입니다. 햇빛과 비에도 덜 휩니다.', 'ex/acp-2'],
  'acp.hole.none': ['구멍 없이 판만 보냅니다.'],
  'acp.hole.hole4': ['모서리 구멍에 나사를 끼워 벽에 답니다.', 'acp'],
  'standee.thick.foam5': ['가볍고 저렴합니다. 며칠 쓰는 실내 행사에 맞습니다.', 'standee'],
  'standee.thick.pvc3': ['물에 강하고 단단합니다. 오래 쓰거나 자주 옮길 때 맞습니다.', 'ex/standee-1'],
  'standee.stand.std': ['뒤에 접는 받침을 붙여 세웁니다.', 'ex/standee-2'],
  'standee.stand.none': ['벽에 붙이거나 따로 세울 때 판만 받습니다.'],
  'honey.thick.10t': ['두께 10mm입니다. 벽에 붙이는 패널에 맞습니다.', 'honey'],
  'honey.thick.15t': ['두께 15mm입니다. 세워 두거나 큰 판에 맞습니다.', 'ex/honey-2'],
  'stand.size.600': ['가장 흔한 배너 규격입니다.', 'standonly'],
  'stand.size.500': ['조금 작은 배너 규격입니다. 가진 출력물을 재어 확인해 주세요.', 'standonly'],
  'stand.kind.indoor': ['가벼운 X자 거치대입니다. 접어서 옮깁니다.', 'standonly'],
  'stand.kind.outdoor': ['물을 채워 무겁게 세웁니다.', 'water'],
  'dabo.size.12': ['작은 안내판과 명판에 맞습니다.'],
  'dabo.size.15': ['A4 안팎의 판에 많이 씁니다.'],
  'dabo.size.19': ['A3에서 A2 크기의 판에 맞습니다.'],
  'dabo.size.25': ['크고 무거운 판에 맞습니다.'],
  'dabo.color.silver': ['어디에나 어울리는 스테인리스 색입니다.'],
  'dabo.color.gold': ['현판과 상패에 어울립니다.'],
  'dabo.color.black': ['짙은 색 판이나 창틀과 맞추기 좋습니다.'],
  'dabo.pack.4': ['판 하나의 네 모서리에 쓰는 수량입니다.'],
  'suction.size.45': ['가벼운 안내판과 장식에 맞습니다.'],
  'suction.size.60': ['조금 무거운 판을 나누어 걸 때 맞습니다.'],
  'suction.pack.10': ['10개가 한 묶음입니다.'],
  'rope.size.10': ['현수막 하나를 묶기에 넉넉합니다.'],
  'rope.size.50': ['현수막 5개쯤을 묶습니다.'],
  'rope.size.100': ['현수막 10개쯤을 묶습니다.'],
  'tape.size.12': ['작고 가벼운 판에 맞습니다.'],
  'tape.size.25': ['크거나 조금 무거운 판에 맞습니다.'],
  'easel.kind.wood': ['한자리에 두고 쓰기 좋은 나무 이젤입니다.', 'easel'],
  'easel.kind.metal': ['가볍게 접어서 옮깁니다. 사진 왼쪽입니다.', 'ex/easel-2'],
  'hanger.size.a3': ['폭 297mm인 A3 세로 포스터에 맞습니다.', 'ex/hanger-2'],
  'hanger.size.a2': ['폭 420mm인 A2 세로 포스터에 맞습니다.', 'ex/hanger-2'],
  'hanger.size.a1': ['폭 594mm인 A1 세로 포스터에 맞습니다.', 'ex/hanger-2'],
  'squeegee.pack.1': ['한 손에 쥐는 플라스틱 밀대입니다.', 'squeegee'],
  'tie.size.300': ['현수막 고리와 울타리를 묶기에 넉넉한 길이입니다.', 'ex/tie-1'],
  'banner.material.cloth': ['행사와 거리 안내처럼 두루 씁니다.', 'banner'],
  'banner.material.mesh': ['바람이 센 외벽과 공사장에 씁니다.', 'mesh'],
  'banner.material.tarp': ['비를 맞는 자리에 오래 걸 때 씁니다.', 'tarp'],
  'banner.material.tent': ['무대 배경과 포토존에 씁니다.', 'tent'],
  'banner.material.flame': ['공연장과 전시장처럼 방염을 요구하는 실내에 씁니다.', 'flame'],
  'sheet.material.solvent': ['벽면과 안내판에 두루 씁니다.', 'kelji'],
  'sheet.material.gray': ['낡은 안내판이나 차량 위에 덮어 붙입니다.', 'gray'],
  'sheet.material.clear': ['유리창과 병에 글자만 보이게 붙입니다.', 'window'],
  'sheet.material.remove': ['기간 행사처럼 떼어 낼 곳에 씁니다.', 'remove'],
  'sheet.material.frost': ['상담실과 유리문의 시선을 가립니다.', 'frost'],
  'sheet.material.yupo': ['물이 닿는 병과 포장에 붙입니다.', 'tag'],
  'sheet.material.holo': ['굿즈와 정품 표시에 씁니다.', 'holo'],
  'sheet.material.kraft': ['빵과 수제품 포장에 어울립니다.', 'kraft'],
  'sheet.material.silver': ['화장품과 전자제품에 어울립니다.', 'silver'],
  'sheet.material.magnet': ['차 문과 철제 문에 붙였다 뗍니다.', 'magnet'],
  'sheet.material.reflect': ['주차장과 밤길 안내에 씁니다.', 'reflect'],
  'sheet.material.perf': ['매장 유리 전체를 덮을 때 씁니다.', 'perf'],
  'sheet.material.static': ['떼어 낸 뒤 자국이 남으면 안 되는 유리에 씁니다.', 'static'],
  'print.material.yupo': ['메뉴판과 포스터에 두루 씁니다.', 'yupo'],
  'print.material.photo': ['사진을 선명하게 걸 때 씁니다.', 'real'],
  'print.material.canvas': ['그림과 작품에 어울립니다.', 'canvas'],
  'print.material.fabric': ['벽 장식과 가리개로 씁니다.', 'fabric'],
  'print.material.backlit': ['라이트 패널에 끼웁니다.', 'backlit'],
  'xbanner.material.pet': ['실내와 문 앞에 두루 씁니다.', 'xbanner'],
  'xbanner.material.fabric': ['빛 반사가 싫은 전시장과 로비에 맞습니다.', 'xfabric'],
  'xbanner.material.double': ['양쪽에서 오가는 길에 세웁니다.', 'double'],
};
