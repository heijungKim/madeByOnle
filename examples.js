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
  'o-pvc-thick-5t', 'o-pvc-hole-hole4',
]);

const u = (id, title, desc, img) => ({ id, title, desc, img });
// 켈지는 쓰는 곳이 크게 달라 분류별로 나눕니다.
export const exKey = item => (item.product === 'sheet' ? `sheet-${item.cat}` : item.product);

// uses: 활용 장면, size: 크기 비교
export const EXAMPLES = {
  banner: { size: '사람 키와 견준 현수막 크기', uses: [
    u('banner-open', '개업과 이벤트', '외벽이나 간판 아래에는 가로 3~5m가 알맞습니다.', 'banner'), u('banner-event', '축제와 행사', '무대와 입구에는 높이가 넉넉한 크기를 고르세요.', 'event'),
    u('banner-birth', '생일과 돌잔치', '상 뒤 벽에는 가로 1.5~2.4m가 어울립니다.', 'birthday'), u('banner-grad', '졸업과 수능 응원', '교문에는 멀리서 읽히는 5m 크기가 좋습니다.'),
    u('banner-sale', '할인과 특가', '매장 앞에는 가로 3~4m가 알맞습니다.', 'sale'), u('banner-sports', '체육대회와 응원', '운동장 울타리에는 끈이 달린 마감을 고르세요.', 'sports'),
    u('banner-group', '회사와 단체 모임', '행사장 정면 폭을 먼저 재어 주세요.', 'team'), u('banner-church', '교회와 기관 행사', '실내 정면에는 봉이나 끈으로 겁니다.'),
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
  'print.coat.gloss': ['손때와 긁힘을 줄이고 색을 진하게 합니다.'], 'print.finish.cut': ['출력물만 보냅니다. 액자에 넣기 좋습니다.'], 'print.finish.hanger': ['위아래에 나무를 대어 바로 겁니다.', 'print'],
  'xbanner.stand.indoor': ['가볍고 접어서 옮기기 쉽습니다.', 'standonly'], 'xbanner.stand.outdoor': ['물통에 물을 채워 무게를 더합니다.', 'water'],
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
