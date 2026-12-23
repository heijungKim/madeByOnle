import { $, api, esc } from './common.js';
import { ITEMS, PLACES, price } from './items.js';
import { mountMaker } from './maker.js';
import { MATS } from './materials.js';
import { won } from './pricing.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

const { catalog, shop } = await api('/config');
const of = id => ITEMS.find(i => i.id === id);
const ROWS = [[['frame', 16], ['sign', 25], ['menu', 16]], [['name', 25], ['print', 16], ['banner', 25]], [['qr', 16], ['panel', 25], ['deco', 16], ['stick', 25]]];
$('#shelf').innerHTML = ROWS.map(r => `<div class="shelfrow">${r.map(([id, f]) => { const i = of(id); return `<a href="/product?item=${id}" style="flex:${f} 1 0"><img src="${i.img}" alt="" style="aspect-ratio:${f > 20 ? '5/4' : '4/5'}"><span class="cn"><b>${i.name}</b><span>${won(price(i, catalog, shop))}</span></span></a>`; }).join('')}</div>`).join('');

const maker = mountMaker($('#maker'), { catalog, shop, item: of('frame'), chooser: true });
const toMake = () => $('#make').scrollIntoView();
$('#places').innerHTML = PLACES.map(p => `<button type="button" class="txt" data-first="${p.first}">${p.name}</button>`).join('');
$('#places').onclick = e => { const id = e.target.dataset.first; if (id) maker.pick(id); };

const TABS = [['acrylic', '아크릴', 'color', 'frame'], ['banner', '현수막', 'material', 'banner'], ['print', '출력물', 'material', 'print'], ['sheet', '스티커', 'material', 'stick']];
function guide(id) {
  const [, , key, item] = TABS.find(t => t[0] === id), p = catalog.find(x => x.id === id);
  $('#matTabs').innerHTML = TABS.map(([k, n]) => `<button type="button" class="txt" data-tab="${k}" aria-pressed="${k === id}">${n}</button>`).join('');
  $('#mats').innerHTML = p.options.find(o => o.key === key).choices.map(c => { const m = MATS[`${id}.${c.id}`]; return `<li><div class="sample"><div style="background:${m.bg};color:${m.ink}">좋은 하루<i style="background:${m.tex};background-size:${m.texs}"></i></div></div>
    <b>${esc(c.label)}</b><span>${m.d}</span><small>${m.use}</small><button type="button" class="under" data-go="${item}" data-key="${key}" data-v="${c.id}">이 소재로 만들기</button></li>`; }).join('');
}
$('#material').onclick = e => {
  const d = e.target.dataset;
  if (d.tab) { guide(d.tab); $(`[data-tab="${d.tab}"]`).focus(); }
  if (d.go) { maker.pick(d.go, { [d.key]: d.v }); toMake(); }
};
guide('acrylic');
if (pv.hash) $(pv.hash)?.scrollIntoView();

}
