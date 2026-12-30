import { $, api, esc, nf } from './common.js?v=99ecb492';
import { live } from './pricing.js?v=99ecb492';
import { MATS } from './materials.js?v=99ecb492';
import { nav as pv } from './nav.js?v=99ecb492';
import { ask } from './runtime.js?v=99ecb492';

export default async function () {

const { catalog, ai } = await api('/config');
if (ai.on && ai.base) $('#aiCount').innerHTML = `상품마다 <b>${ai.base}회</b>${ai.more ? `, ${nf(ai.over)}원 이상인 상품은 <b>${ai.base + ai.more}회</b>` : ''} 드립니다. 추가 비용은 없습니다.`;
else $('#wayAi').remove();

const TABS = [['banner', '현수막', 'material', 'banner'], ['sheet', '켈지·시트지', 'material', 'kelji'], ['print', '포스터', 'material', 'print'], ['acrylic', '아크릴', 'color', 'panel']];
function guide(id) {
  const [, , key, item] = TABS.find(t => t[0] === id), p = catalog.find(x => x.id === id);
  $('#matTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" class="txt" data-tab="${k}" aria-pressed="${k === id}">${n}</button>`).join('');
  $('#mats').innerHTML = live(p.options.find(o => o.key === key).choices).map(c => { const m = MATS[`${id}.${c.id}`]; return `<li><div class="sample"><div style="background:${m.bg};color:${m.ink}">좋은 하루<i style="background:${m.tex};background-size:${m.texs}"></i></div></div>
    <b>${esc(c.label)}</b><span>${m.d}</span><small>${m.use}</small><a class="under" href="/product?item=${item}">제품 보기</a></li>`; }).join('');
}
$('#material').onclick = e => {
  const d = e.target.dataset;
  if (d.tab) { guide(d.tab); $(`[data-tab="${d.tab}"]`).focus(); }
};
guide('banner');
if (pv.hash) $(pv.hash)?.scrollIntoView();

}
