import { $, api, orderView } from './common.js';
$('#look').onsubmit = async e => {
  e.preventDefault();
  const f = e.target;
  $('#err').textContent = ''; $('#out').innerHTML = '';
  try { $('#out').innerHTML = orderView(await api('/orders/lookup', { orderId: f.orderId.value, phone: f.phone.value })); }
  catch (x) { $('#err').textContent = x.message; }
};
// 메일의 버튼이나 디자인 화면에서 돌아오면 바로 보여 줍니다.
const qs = new URLSearchParams(location.search);
if (qs.get('id') && qs.get('key')) { try { $('#out').innerHTML = orderView(await api(`/room/${encodeURIComponent(qs.get('id'))}?key=${encodeURIComponent(qs.get('key'))}`)); } catch (x) { $('#err').textContent = x.message; } }
