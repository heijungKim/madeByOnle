import { $, api } from './common.js?v=042ecfeb';
import { nav as pv } from './nav.js?v=042ecfeb';
import { ask } from './runtime.js?v=042ecfeb';

export default async function () {
$('#ask').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, v = f.elements, b = $('.btn', f);
  $('#err').textContent = ''; b.disabled = true;
  try {
    await api('/inquiries', { kind: v.kind.value, name: v.name.value, phone: v.phone.value, email: v.email.value, message: v.message.value, agree: v.agree.checked });
    f.hidden = true; $('#ok').hidden = false; $('#ok').focus();
  } catch (x) { $('#err').textContent = x.message; }
  b.disabled = false;
};

}
