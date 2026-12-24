import { $, api, esc } from './common.js?v=ac05bb01';
import { nav as pv } from './nav.js?v=ac05bb01';
import { ask } from './runtime.js?v=ac05bb01';

export default async function () {
const list = await api('/notices');
$('#list').innerHTML = list.length
  ? list.map(n => `<details><summary>${esc(n.title)} <small>${new Date(n.created).toLocaleDateString('ko-KR')}</small></summary><p class="pre">${esc(n.body)}</p></details>`).join('')
  : '<p class="muted">아직 올라온 공지가 없습니다.</p>';

}
