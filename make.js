import { $, api, esc } from './common.js?v=95161223';
import { live } from './pricing.js?v=95161223';
import { ITEMS, PLACES } from './items.js?v=95161223';
import { mountMaker } from './maker.js?v=95161223';
import { MATS } from './materials.js?v=95161223';
import { nav as pv } from './nav.js?v=95161223';
import { ask } from './runtime.js?v=95161223';

export default async function () {

const { catalog, shop } = await api('/config');
const of = id => ITEMS.find(i => i.id === id);
const maker = mountMaker($('#maker'), { catalog, shop, item: of('banner'), chooser: true, heading: 'h2' });
const toMake = () => $('#make').scrollIntoView();
$('#places').innerHTML = PLACES.map(p => `<button type="button" class="txt" data-first="${p.first}">${p.name}</button>`).join('');
$('#places').onclick = e => { const id = e.target.dataset.first; if (id) maker.pick(id); };

const TABS = [['banner', '현수막', 'material', 'banner'], ['sheet', '켈지·시트지', 'material', 'kelji'], ['print', '포스터', 'material', 'print'], ['acrylic', '아크릴', 'color', 'panel']];
function guide(id) {
  const [, , key, item] = TABS.find(t => t[0] === id), p = catalog.find(x => x.id === id);
  $('#matTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" class="txt" data-tab="${k}" aria-pressed="${k === id}">${n}</button>`).join('');
  $('#mats').innerHTML = live(p.options.find(o => o.key === key).choices).map(c => { const m = MATS[`${id}.${c.id}`]; return `<li><div class="sample"><div style="background:${m.bg};color:${m.ink}">좋은 하루<i style="background:${m.tex};background-size:${m.texs}"></i></div></div>
    <b>${esc(c.label)}</b><span>${m.d}</span><small>${m.use}</small><button type="button" class="under" data-go="${item}" data-key="${key}" data-v="${c.id}">이 소재로 만들기</button></li>`; }).join('');
}
$('#material').onclick = e => {
  const d = e.target.dataset;
  if (d.tab) { guide(d.tab); $(`[data-tab="${d.tab}"]`).focus(); }
  if (d.go) { maker.pick(d.go, { [d.key]: d.v }); toMake(); }
};
guide('banner');
if (pv.hash) $(pv.hash)?.scrollIntoView();

}
