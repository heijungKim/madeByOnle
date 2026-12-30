# 주문 제작 출력 쇼핑몰

현수막, 켈지·시트지, X배너, 아크릴, 폼보드, 포맥스를 고객이 직접 디자인하고 결제하는 사이트입니다.

## 실행

Node.js 22.13 이상이 필요합니다.

```bash
npm install
```
```bash
npm start
```

- 고객 화면: http://localhost:3000
- 관리자: http://localhost:3000/admin (`.env`에 `ADMIN_PASSWORD`가 없으면 실행할 때 임시 비밀번호가 출력됩니다)

결제 키가 없으면 **테스트 모드**로 실행되어 실제 결제 없이 주문이 완료됩니다.

## 오픈 전에 할 일

1. **가격**: 관리자 > 가격 설정. 2026년 12월에 조사한 판매 사이트 평균 단가가 들어 있습니다. '추정'으로 표시된 값은 자료가 적으니 특히 확인하세요.
2. **상점 정보**: 상호, 대표자, 사업자등록번호, 통신판매업 신고번호, 배송비, 할인율.
3. **결제**: 토스페이먼츠에 가입해 계약하고 `.env.example`을 `.env`로 복사한 뒤 "결제위젯 연동 키"를 넣습니다. `test_` 키로 먼저 확인하고 `live_` 키로 바꿉니다.
4. **가상계좌를 쓴다면**: 토스페이먼츠 개발자센터에 웹훅 `https://내도메인/api/payments/webhook`, 이벤트 `DEPOSIT_CALLBACK`을 등록합니다.
5. **알림**: 디스코드 웹훅 주소(주문, 문의, 회원가입)는 `.env`나 관리자 > 알림에 넣습니다. 관리자 > 알림에서 Resend API 키, 보내는 메일 주소를 넣고 시험 알림을 보내 봅니다. 주문은 결제가 끝난 것만 알리고, 실패하면 약 이틀 동안 다시 보냅니다.
6. **약관**: 이용약관(`views/terms.html`)과 개인정보처리방침(`views/privacy.html`)은 초안입니다. 전문가 검토를 받고, 관리자 > 상점 정보에서 택배사, 호스팅 업체, 시행일을 채워 주세요.
7. **검색 노출**: 관리자 > 검색엔진 최적화에서 네이버·구글 확인 코드를 넣고, 주문을 받을 준비가 끝나면 노출을 켭니다. 켜기 전에는 모든 화면에 noindex가 붙습니다. 켜면 `/sitemap.xml`이 열립니다.
8. **미리보기에서 정한 값 옮기기**: gh-pages 브랜치의 `site.json`을 데이터 폴더(`DATA_DIR`)에 넣고 서버를 처음 실행하면 그 단가, 상점 정보, 검색 설정으로 시작합니다.

미리보기를 배포할 때는 gh-pages의 `site.json`을 덮어쓰지 말고, `SITE_JSON=<그 파일> node preview/build.mjs`로 만듭니다.

## 운영 서버

- `NODE_ENV=production`으로 실행합니다. 결제 키나 관리자 비밀번호가 없으면 시작되지 않습니다.
- HTTPS가 필요합니다. Nginx 같은 프록시 뒤에 두면 `TRUST_PROXY=1`로 설정하고, 업로드 한도를 300MB 이상으로 늘립니다(`client_max_body_size 310m`).
- 주문과 고객 파일은 모두 `data/`에 있습니다. 알림용 키도 이 안의 `shop.db`에 저장되니 백업 파일도 남에게 주지 마세요. **이 폴더를 매일 백업하세요.** 파일이 지워지는 서버리스 호스팅에는 올릴 수 없습니다.
- 디자인은 결제한 뒤 `/design?order=…&item=…&key=…`에서 합니다. 손님이 도안을 확정해야 제작 상태를 바꿀 수 있습니다.
- AI 디자인은 `.env`의 `OPENAI_API_KEY`가 있을 때만 켜집니다. 횟수와 하루 한도는 관리자 > AI 디자인에서 정합니다.
- 공개 전 AI 시험은 PC에서 `ai-test.bat`을 두 번 누르거나 `npm run ai-test`로 합니다. 로그인한 ChatGPT 계정으로 그리며 그 PC에서만 열립니다. 공개 서버에서는 쓰지 말고 `OPENAI_API_KEY`를 넣으세요.
- 무료 시험 서버는 `render.yaml`로 Render에 올립니다(저장 공간이 없어 쉬었다 켜지면 기록이 지워집니다). 토스 키가 없으면 `SITE_PASSWORD`가 있어야만 켜집니다.
- 결제하지 않은 도안과 업로드 파일은 30일 뒤 자동으로 지워집니다.

## 구조

| 위치 | 내용 |
|---|---|
| `src/app.js` | 화면, 주문·결제·관리자 API |
| `src/catalog.js` | 상품 종류, 크기 제한, 옵션, 첫 실행 때 쓰는 가격 |
| `public/js/pricing.js` | 가격 계산(화면과 서버가 함께 사용) |
| `src/notify.js` | 주문·문의·가입 알림(메일, 디스코드)과 재발송 |
| `src/members.js` | 회원 가입, 로그인, 비밀번호 재설정, 탈퇴 |
| `public/js/items.js` | 진열 상품 목록(용도별 크기·옵션) |
| `public/js/home.js` | 한 화면씩 넘어가는 메인 |
| `public/js/maker.js` | 직접 만들기 페이지(`/make`)와 상세의 '직접 만들기' 화면 |
| `public/js/compose.js` | 고른 디자인·글자·사진을 인쇄 도안으로 조립 |
| `public/js/shapes.js`, `photo.js` | 장식 그림, 사진 모양·색감, QR 만들기(`public/vendor/qrcode.js`, MIT) |
| `public/js/materials.js` | 소재 설명과 화면 질감 |
| `public/js/examples.js` | 상세 페이지의 활용·옵션·크기 사진 자리. 만들 사진은 `docs/예시이미지-예정목록.md` |
| `public/img/` | 제품 사진, 배경 장면, 디자인 그림 |
| `public/js/editor.js` | 결제 후 디자인 화면(AI, 직접 만들기, 완성 파일) |
| `public/js/aipane.js`, `public/js/ai.js`, `src/openai.js` | AI 디자인 칸, 횟수와 크기 규칙, OpenAI 연결 |
| `public/js/render.js` | 미리보기와 인쇄용 PNG 생성 |
| `views/` | 화면 HTML |

상품은 첫 실행 때 DB에 저장됩니다. 그 뒤에 `src/catalog.js`를 고쳐도 자동으로 반영되지 않습니다.

테스트: `npm test`

## 글꼴
화면은 G마켓 산스(제목, `public/fonts/gmarket`)와 프리텐다드(본문, npm `pretendard`)를 씁니다. 편집기의 다른 글꼴까지 모두 SIL Open Font License 1.1이며, 글꼴 파일만 따로 판매할 수 없습니다. G마켓 산스 라이선스는 `public/fonts/gmarket/OFL.txt`에 있습니다.

## 링크로 보는 미리보기
`node preview/build.mjs`로 `preview/dist`에 서버 없이 도는 미리보기를 만들고, 그 내용을 `gh-pages` 브랜치에 올립니다. 주문과 결제는 실제로 처리되지 않습니다.
