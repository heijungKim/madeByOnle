// 관리자 첫 화면의 숫자. 날짜는 한국 시간으로 셉니다. 매출은 결제가 끝나고 취소되지 않은 주문만 더합니다.
export function summarize(orders, waitingInquiries, now = Date.now()) {
  const H9 = 9 * 3600_000, d = new Date(now + H9), from = (...a) => Date.UTC(...a) - H9;
  const day = from(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), month = from(d.getUTCFullYear(), d.getUTCMonth(), 1);
  const paid = orders.filter(o => o.pay_status === 'paid'), sum = t => { const l = paid.filter(o => o.created >= t); return { count: l.length, amount: l.reduce((n, o) => n + o.amount, 0) }; };
  const work = {}; for (const o of paid) { const k = o.todo && o.work_status === 'received' ? 'design' : o.work_status; work[k] = (work[k] ?? 0) + 1; } // design: 손님이 디자인할 차례
  return { today: sum(day), month: sum(month), work, waiting: orders.filter(o => o.pay_status === 'waiting').length, inquiries: waitingInquiries };
}
