// 로그인, 회원가입, 비밀번호 찾기·재설정이 함께 쓰는 화면 스크립트
import { $, api } from './common.js?v=014767d8';
import { nav as pv } from './nav.js?v=014767d8';
import { ask } from './runtime.js?v=014767d8';

export default async function () {

const qs = new URLSearchParams(pv.search), form = $('#auth');
const next = /^\/(?![/\\])/.test(qs.get('next') ?? '') ? qs.get('next') : '';
if (next && $('#toJoin')) {
  $('#toJoin').setAttribute('href', `/signup?next=${encodeURIComponent(next)}`);
  if (next === '/checkout') { $('#guestBtn').textContent = '비회원으로 주문하기'; $('#guestBtn').setAttribute('href', '/checkout'); }
}
if (form) form.onsubmit = async e => {
  e.preventDefault();
  const v = Object.fromEntries([...form.elements].filter(x => x.name).map(x => [x.name, x.type === 'checkbox' ? x.checked : x.value]));
  const b = $('.btn', form), kind = form.dataset.go;
  $('#err').textContent = ''; b.disabled = true;
  try {
    if ('again' in v && v.again !== v.password) throw new Error('비밀번호 확인이 서로 다릅니다.');
    if (kind === 'find') {
      await api('/inquiries', { kind: '비밀번호 재설정', name: v.name, phone: v.phone, email: v.email, message: '비밀번호 재설정을 요청합니다.', agree: v.agree });
      form.hidden = true; $('#ok').hidden = false; $('#ok').focus();
    } else {
      await api(kind, kind === '/reset' ? { token: qs.get('token'), password: v.password } : v);
      pv.next = kind === '/reset' ? '/login' : next || '/mypage';
    }
  } catch (x) { $('#err').textContent = x.message; }
  b.disabled = false;
};

}
