// 화면 {{이름}} 자리에 들어가는 값. 서버와 미리보기가 함께 씁니다.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const won = n => `${Number(n).toLocaleString('ko-KR')}원`;
export function pageVars(s) {
  const biz = [s.owner && `대표 ${s.owner}`, s.bizNo && `사업자등록번호 ${s.bizNo}`, s.mailOrderNo && `통신판매업 신고 ${s.mailOrderNo}`,
    s.address, s.phone && `전화 ${s.phone}`, s.email, s.hosting && `호스팅 ${s.hosting}`].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
  const no = String(s.bizNo ?? '').replace(/\D/g, '');
  return {
    shop: esc(s.name), owner: esc(s.owner), address: esc(s.address), phone: esc(s.phone), email: esc(s.email), leadTime: esc(s.leadTime),
    bizNo: esc(s.bizNo), mailOrderNo: esc(s.mailOrderNo),
    courier: esc(s.courier || '오픈 전 확정'), hosting: esc(s.hosting || '오픈 전 확정'), termsDate: esc(s.termsDate || '오픈일에 맞춰 기재'),
    shippingFee: won(s.shippingFee), freeShippingOver: won(s.freeShippingOver),
    discounts: s.discounts.map(d => `${d.qty}개 이상 ${d.rate}%`).join(', ') || '없음',
    biz: biz || '<span>관리자 &gt; 상점 정보에서 사업자 정보를 입력해 주세요.</span>',
    ftc: no.length === 10 ? `<a href="https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${no}" target="_blank" rel="noopener">사업자정보 확인</a>` : '',
  };
}
