import { $, api, orderView } from './common.js?v=eab863ba';
import { nav as pv } from './nav.js?v=eab863ba';
import { ask } from './runtime.js?v=eab863ba';

export default async function () {
$('#look').onsubmit = async e => {
  e.preventDefault();
  const f = e.target;
  $('#err').textContent = ''; $('#out').innerHTML = '';
  try { $('#out').innerHTML = orderView(await api('/orders/lookup', { orderId: f.orderId.value, phone: f.phone.value })); }
  catch (x) { $('#err').textContent = x.message; }
};

}
