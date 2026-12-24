import { $, api, orderView } from './common.js?v=b6cb1aed';
import { nav as pv } from './nav.js?v=b6cb1aed';
import { ask } from './runtime.js?v=b6cb1aed';

export default async function () {
$('#look').onsubmit = async e => {
  e.preventDefault();
  const f = e.target;
  $('#err').textContent = ''; $('#out').innerHTML = '';
  try { $('#out').innerHTML = orderView(await api('/orders/lookup', { orderId: f.orderId.value, phone: f.phone.value })); }
  catch (x) { $('#err').textContent = x.message; }
};

}
