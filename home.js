import { $, api } from './common.js';
import { ITEMS, price } from './items.js';
import { won } from './pricing.js';
import { nav as pv } from './nav.js';
import { ask } from './runtime.js';

export default async function () {

// 한 화면씩 넘기는 동작은 CSS 스크롤 스냅이 맡고, 여기서는 현재 화면 표시와 버튼·키보드 이동만 합니다.
const box = $('.slides'), root = box.closest('.home'), dots = $('.dots'), all = [...box.querySelectorAll('.slide')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let now = 0;
const go = i => all[Math.max(0, Math.min(all.length - 1, i))].scrollIntoView({ behavior: calm.matches ? 'instant' : 'smooth' });
dots.innerHTML = all.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.getAttribute('aria-label')}"></button>`).join('');
function show(i) {
  now = i;
  root.classList.toggle('lit', all[i].dataset.tone === 'light');
  all.forEach((s, k) => s.classList.toggle('on', k === i));
  [...dots.children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
}
box.classList.add('ready');
show(0);
// 화면 가운데를 지나는 슬라이드를 현재 화면으로 봅니다.
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) show(all.indexOf(e.target)); }, { root: box, rootMargin: '-50% 0px -50% 0px' });
all.forEach(s => seen.observe(s));
dots.onclick = e => { if (e.target.dataset.i) go(Number(e.target.dataset.i)); };
$('.down').onclick = () => go(1);
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('a, button, input, #strip, dialog') && !['PageDown', 'PageUp'].includes(e.key)) return;
  const by = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : by && now + by;
  if (to === undefined) return;
  // 화면보다 긴 슬라이드는 안에서 먼저 스크롤합니다.
  const r = all[now].getBoundingClientRect(), b = box.getBoundingClientRect();
  if (by && (by > 0 ? r.bottom > b.bottom + 4 : r.top < b.top - 4)) { e.preventDefault(); return box.scrollBy({ top: by * b.height * .8, behavior: 'smooth' }); }
  e.preventDefault(); go(to);
});

// 마우스 휠은 한 칸만 굴려도 다음 화면으로 넘어갑니다. 터치패드의 남은 관성은 무시합니다.
let quiet = 0, last = 0, size = 0;
box.addEventListener('wheel', e => {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || box.clientHeight <= 560) return;
  const r = all[now].getBoundingClientRect(), b = box.getBoundingClientRect(), t = performance.now(), d = Math.sign(e.deltaY), n = Math.abs(e.deltaY);
  if (t > quiet && (d > 0 ? r.bottom > b.bottom + 4 : r.top < b.top - 4)) return;
  e.preventDefault();
  const fresh = t - last > 140 || n > size * 1.6; last = t; size = n;
  if (t < quiet || !fresh || !d) return;
  quiet = t + 850; go(now + d);
}, { passive: false });

const strip = $('#strip'), arrows = [...document.querySelectorAll('[data-by]')];
const { catalog, shop } = await api('/config');
strip.innerHTML = ITEMS.map(i => `<li><a href="/product?item=${i.id}"><img src="${i.img}" alt="" loading="lazy"><span class="cn"><b>${i.name}</b><span>${won(price(i, catalog, shop))}</span></span></a></li>`).join('');
const ends = () => { arrows[0].disabled = strip.scrollLeft < 4; arrows[1].disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4; };
arrows.forEach(b => { b.onclick = () => strip.scrollBy({ left: Number(b.dataset.by) * strip.clientWidth * .8, behavior: calm.matches ? 'instant' : 'smooth' }); });
strip.onscroll = ends; ends();

}
