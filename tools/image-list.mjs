// 아직 없는 예시 사진과 상품별 옵션을 docs/예시이미지-예정목록.md로 정리합니다.  실행: node tools/image-list.mjs
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { EXAMPLES, OPTIONS, READY, optId } from '../public/js/examples.js';
import { ITEMS } from '../public/js/items.js';
import { defaultCatalog } from '../src/catalog.js';

// 사진마다 담을 장면. 따옴표 안 글자는 그대로 인쇄물에 들어가야 합니다.
export const SCENE = {
  'banner-grad': '학교 교문 위에 팽팽하게 걸린 가로로 긴 현수막, "졸업을 축하합니다"', 'banner-church': '밝은 강당 정면 벽에 걸린 가로 현수막, "감사 음악회"',
  'banner-recruit': '학원 건물 앞 울타리에 끈으로 묶은 현수막, "신입생 모집"', 'banner-site': '공사 가림막에 걸린 현수막, "안전 제일"',
  'sheet-stair': '실내 계단 앞면마다 붙인 띠 모양 안내 시트, "2층 카페"', 'sheet-pillar': '쇼핑몰 둥근 기둥을 감싼 큰 그래픽 시트, "NEW OPEN"',
  'glass-sale': '옷 가게 유리창에 붙인 큰 글자 시트, "시즌 세일"', 'glass-room': '사무실 유리 회의실 눈높이에 띠 모양으로 붙인 반투명 시트, "회의실"', 'label-box': '갈색 택배 상자 윗면에 붙인 네모난 스티커, "고맙습니다"',
  'print-canvas': '거실 소파 위 벽에 걸린 나무틀 없는 캔버스 풍경 그림, 천 질감이 보임', 'print-show': '미술관 복도 벽에 나란히 붙은 전시 포스터, "봄의 정원"',
  'xb-fair': '박람회 부스 양쪽에 세운 세로 X배너 두 개, "신제품 소개"', 'xb-desk': '병원 접수대 옆에 세운 천 X배너, "접수 안내"',
  'ru-talk': '강연장 연단 옆에 세운 롤업 배너, "창업 설명회"', 'ru-fair': '박람회 부스 뒤에 롤업 배너 세 개를 나란히 세워 하나의 그림으로 이은 모습', 'ru-lobby': '회사 로비에 세운 롤업 배너, "환영합니다"',
  'ac-plaque': '나무 선반 위 골드 미러 아크릴 상패, "감사패"', 'ac-shelf': '베이커리 진열대에 놓인 작은 투명 아크릴 가격표, "소금빵 3,500원"',
  'fo-talk': '학회장 이젤에 올린 세로 A1 발표 패널, 도표와 글이 있는 연구 포스터', 'fo-prop': '손에 든 말풍선 모양 폼보드 소품, "축하해요"',
  'pv-park': '주차장 벽에 고정한 네모 안내판, "방문객 주차"', 'pv-safe': '공사장 울타리에 끈으로 묶은 안내판, "안전모 착용"', 'pv-shop': '식당 문 옆 벽돌 벽에 붙은 안내판, "오늘의 점심"',
  'st-set': 'X자 거치대 고리에 배너 모서리를 거는 손 클로즈업', 'st-water': '실외 배너 받침 물통에 물을 붓는 모습',
  'da-wall': '벽에서 살짝 띄워 금속 다보 네 개로 고정한 투명 아크릴판, 뒤에 그림자', 'da-size': '굵기가 다른 은색 다보 네 개를 작은 것부터 나란히 놓은 모습', 'da-step': '벽에 고정된 다보 몸통에 판을 대고 머리를 돌려 끼우는 손 클로즈업',
  'su-sign': '유리문에 흡착 고리 두 개로 걸린 가벼운 안내판, "영업 중"', 'su-size': '크기가 다른 투명 흡착 고리 두 개를 나란히 놓은 모습', 'ro-tie': '현수막 모서리 금속 고리에 흰 로프를 꿰어 기둥에 묶는 손 클로즈업', 'ro-size': '흰색 로프 묶음 세 개를 작은 것부터 큰 것까지 나란히 놓은 모습',
  'ta-back': '아크릴판 뒷면 네 변에 폼 양면테이프를 붙이는 손', 'ta-size': '폭이 다른 흰 폼 양면테이프 두 롤을 나란히 놓은 모습',
  'z-banner': '벽에 걸린 가로 현수막 옆에 사람이 서 있어 크기를 가늠할 수 있는 장면', 'z-sheet-print': '흰 벽에 작은 것부터 큰 것까지 켈지 세 장이 붙어 있고 옆에 사람이 선 장면', 'z-sheet-glass': '매장 유리문에 A4만 한 시트와 큰 시트가 붙어 있고 옆에 사람이 선 장면', 'z-sheet-label': '손바닥 위에 크기가 다른 원형 스티커 세 장을 올린 장면',
  'z-print': '거실 벽에 A3, A2, A1 비율의 포스터 세 장이 나란히 걸리고 옆에 의자가 있는 장면', 'z-xbanner': '사람 키와 비슷한 1.8m X배너와 조금 작은 X배너 옆에 사람이 선 장면', 'z-rollup': '폭이 다른 롤업 배너 세 개를 좁은 것부터 나란히 세운 장면', 'z-acrylic': '책상 위 명함 크기, A5, A4 투명 아크릴판을 세우고 옆에 손을 둔 장면', 'z-foam': '벽에 기대 놓은 크기가 다른 흰 보드 세 장 옆에 사람이 선 장면', 'z-pvc': '벽돌 벽에 크기가 다른 안내판 세 장이 붙고 옆에 사람이 선 장면',
  'o-banner-finish-cut': '현수막 천 모서리 클로즈업, 구멍 없이 열로 깔끔하게 잘린 가장자리', 'o-banner-finish-eyelet': '현수막 천 모서리 클로즈업, 은색 금속 고리 하나, 끈 없음', 'o-banner-finish-rope': '현수막 천 모서리 클로즈업, 은색 금속 고리에 흰 로프가 묶인 모습',
  'o-banner-finish-pocket': '현수막 천 위쪽 가장자리 클로즈업, 봉이 들어가도록 접어 박은 통로와 흰 재봉선', 'o-banner-finish-silicone': '현수막 천 뒷면 가장자리에 반투명 실리콘 양면테이프가 붙은 클로즈업', 'o-banner-finish-suction': '현수막 천 모서리에 달린 투명 흡착 고무가 유리창에 붙은 클로즈업',
  'o-sheet-coat-matte': '무광 코팅 시트 표면 클로즈업, 빛이 부드럽게 퍼짐', 'o-sheet-coat-floor': '바닥용 코팅 시트 표면 클로즈업, 오톨도톨한 질감', 'o-sheet-cut-sheet': '네모반듯하게 잘린 인쇄 시트 한 장을 나무 책상에 놓은 모습',
  'o-print-coat-gloss': '유광 코팅한 포스터에 창문 빛이 비치는 클로즈업', 'o-print-finish-cut': '테두리만 깔끔하게 잘린 포스터를 책상에 펼친 모습',
  'o-rollup-stand-std': '펼친 롤업 배너 거치대와 옆에 놓인 검은 운반 가방', 'o-rollup-stand-none': '거치대 없이 둥글게 만 배너 출력물',
  'o-acrylic-thick-3t': '두께 3mm 투명 아크릴판 옆면 클로즈업, 얇음', 'o-acrylic-thick-5t': '두께 5mm 투명 아크릴판 옆면 클로즈업, 중간 두께', 'o-acrylic-thick-10t': '두께 10mm 투명 아크릴 블록 옆면 클로즈업, 두툼함',
  'o-acrylic-shape-rect': '모서리가 직각인 네모 투명 아크릴판', 'o-acrylic-shape-round': '모서리가 둥근 네모 투명 아크릴판', 'o-acrylic-shape-oval': '타원 모양 투명 아크릴판', 'o-acrylic-shape-arch': '위쪽이 아치 모양인 투명 아크릴판', 'o-acrylic-shape-custom': '나뭇잎 그림 테두리를 따라 잘린 아크릴판',
  'o-acrylic-hole-wood': '홈이 파인 나무 받침에 꽂힌 투명 아크릴판', 'o-acrylic-hole-hole4': '모서리 네 곳에 구멍이 뚫린 투명 아크릴판',
  'o-foam-thick-5t': '두께 5mm 흰 폼보드 옆면 클로즈업, 얇음', 'o-foam-thick-10t': '두께 10mm 흰 폼보드 옆면 클로즈업, 도톰함', 'o-foam-coat-matte': '조명 아래에서도 반사가 없는 무광 폼보드 표면', 'o-foam-coat-gloss': '조명이 비쳐 반짝이는 유광 폼보드 표면',
  'o-pvc-thick-3t': '두께 3mm 흰 PVC 보드 옆면 클로즈업, 얇고 매끈함', 'o-pvc-thick-5t': '두께 5mm 흰 PVC 보드 옆면 클로즈업, 단단하고 매끈함', 'o-pvc-hole-hole4': '모서리 네 곳에 구멍이 뚫린 흰 안내판, 구멍 하나에 끈을 끼움',
};
// 퍼블로그를 참고한 옵션 제안. 원가와 제작 여부를 확인한 뒤에 추가합니다.
const IDEAS = {
  banner: ['용도 고르기: 고르면 알맞은 크기와 문구가 먼저 나옴', '크기 묶음: 정사각 90·120·150cm, 세로 130×180, 140×200cm', '문구 예시: 용도별로 눌러서 바로 넣기'],
  sheet: ['붙이는 도구(밀대) 함께 받기', '좌우 뒤집기: 유리 안쪽에서 붙이는 용도'], print: ['캔버스 나무틀(액자형) 마감'], xbanner: ['양면 거치대'], rollup: ['양면 롤업'], acrylic: ['양면 인쇄', '뒷면 인쇄(배면)와 흰색 바탕 선택'], foam: ['뒷면 받침(이젤형)', '양면 출력'], pvc: ['뒷면 양면테이프 부착', '모서리 둥글게'],
};
const names = { 'sheet-print': '켈지·실사출력', 'sheet-glass': '유리창·시트지', 'sheet-label': '스티커·라벨' };

/** 사진이 없는 자리 목록: [상품, 종류, id, 제목] */
export function pending() {
  const out = [], seen = id => READY.has(id);
  for (const [key, ex] of Object.entries(EXAMPLES)) {
    const p = defaultCatalog.find(x => x.id === key.split('-')[0]), name = names[key] ?? p.name;
    for (const x of ex.uses) if (!x.img && !seen(x.id)) out.push([name, '활용 장면', x.id, x.title]);
    if (ex.size && !seen(`z-${key}`)) out.push([name, '크기 비교', `z-${key}`, ex.size]);
  }
  for (const [k, [, img]] of Object.entries(OPTIONS)) {
    const [pid, okey, cid] = k.split('.'), p = defaultCatalog.find(x => x.id === pid), o = p.options.find(x => x.key === okey);
    if (!img && !seen(optId(k))) out.push([p.name, `옵션: ${o.label}`, optId(k), o.choices.find(c => c.id === cid).label]);
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = pending(), by = Map.groupBy(list, x => x[0]);
  const md = `# 예시 사진 예정 목록

아직 없는 사진 **${list.length}장**입니다. 상세 페이지에는 "사진 준비 중" 자리가 잡혀 있습니다.

## 시작하기 전에
- [ ] **ChatGPT를 써도 되는지 사용자에게 먼저 묻습니다.** 괜찮다고 할 때만 시작합니다.
- 만드는 순서: 현수막 → 켈지·스티커 → 배너 → 아크릴 → 보드 → 부자재. 한도가 끝나면 거기서 멈추고 다음에 이어 합니다.

## 공통 조건
- 실제 사진 느낌, 베이지와 나무 톤, 자연광. 지금 쓰는 상품 사진과 같은 분위기로 맞춥니다.
- 활용과 옵션 사진은 가로 5:4(1000×800px), 크기 비교는 16:9(1600×900px), JPG.
- 따옴표 안 글자는 한 글자도 틀리지 않게 넣고, 다른 글자와 상표는 넣지 않습니다. 사람은 뒷모습이나 손만 나오게 합니다.
- 옵션 사진은 같은 상품끼리 각도와 배경을 똑같이 맞춰 차이가 보이게 합니다.
- 다른 쇼핑몰의 사진을 베끼지 않습니다.

## 끼워 넣는 방법
1. \`public/img/ex/<파일 이름>.jpg\`로 저장합니다.
2. \`public/js/examples.js\`의 \`READY\`에 파일 이름을 적으면 자리에 사진이 나옵니다.
3. \`node tools/image-list.mjs\`를 다시 실행하면 끝난 사진이 이 목록에서 빠집니다.

## 만들 사진
${[...by].map(([n, xs]) => `\n### ${n} (${xs.length}장)\n\n| | 종류 | 이름 | 담을 장면 | 파일 이름 |\n|---|---|---|---|---|\n${xs.map(([, kind, id, t]) => `| [ ] | ${kind} | ${t} | ${SCENE[id]} | \`${id}\` |`).join('\n')}`).join('\n')}

## 상품별 옵션
지금 고를 수 있는 옵션과, 퍼블로그 현수막 페이지를 참고해 더하면 좋을 옵션입니다. 제안은 제작할 수 있는지와 가격을 정한 뒤에 넣습니다.
${defaultCatalog.map(p => `\n### ${p.name}\n- 진열 상품: ${ITEMS.filter(i => i.product === p.id).map(i => i.name).join(', ')}\n${p.options.map(o => `- ${o.label}: ${o.choices.map(c => c.label).join(', ')}`).join('\n')}${IDEAS[p.id] ? `\n- **더하면 좋을 것**\n${IDEAS[p.id].map(x => `  - [ ] ${x}`).join('\n')}` : ''}`).join('\n')}
`;
  writeFileSync(new URL('../docs/예시이미지-예정목록.md', import.meta.url), md);
  console.log(`사진 ${list.length}장`, Object.fromEntries([...by].map(([k, v]) => [k, v.length])));
}
