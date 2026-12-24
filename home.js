import { $ } from './common.js?v=b6cb1aed';
import { CATS } from './items.js?v=b6cb1aed';
import { nav as pv } from './nav.js?v=b6cb1aed';
import { ask } from './runtime.js?v=b6cb1aed';

export default async function () {

// 화면 이동은 여기서 움직이고, 멈춘 뒤의 위치 고정은 CSS 스크롤 스냅이 맡습니다. 등장 효과는 CSS의 data-fx별 규칙입니다.
const box = $('.slides'), root = box.closest('.home'), dots = $('.dots'), all = [...box.querySelectorAll('.slide')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PACE = 750; // 한 화면이 넘어가는 시간(ms)
let now = 0, run = 0;
const ease = t => { const s = 1 - (1 - t) ** 1.7; return s * s * (3 - 2 * s); }; // 살며시 출발해 1/3 지점에서 절반을 지나고, 끝은 길게 감속합니다.
const glide = t => 1 - (1 - t) ** 3; // 손가락을 놓은 뒤에는 밀던 속도를 이어받습니다.
const topOf = i => all[i].getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
const halt = () => { cancelAnimationFrame(run); run = 0; box.style.scrollSnapType = ''; };
const rest = () => all.forEach((s, k) => k !== now && s.classList.remove('on'));
function go(i, ms = PACE, curve = ease) {
  i = Math.max(0, Math.min(all.length - 1, i)); halt();
  const from = box.scrollTop, way = topOf(i) - from;
  if (calm.matches || Math.abs(way) < 2) { box.scrollTop = from + way; return show(i); }
  ms += Math.min(200, Math.max(0, Math.abs(i - now) - 1) * 40);
  box.style.scrollSnapType = 'none';
  const t0 = performance.now(); let shown = false;
  const step = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / ms)); box.scrollTop = from + way * curve(k);
    if (!shown) { shown = true; show(i); }
    if (k < 1) run = requestAnimationFrame(step); else { halt(); rest(); }
  };
  run = requestAnimationFrame(step);
}
for (const h of box.querySelectorAll('h1, h2')) h.innerHTML = h.innerHTML.split(/<br[^>]*>/).map(l => `<span class="ln"><span>${l.trim()}</span></span>`).join(' ');
dots.innerHTML = all.map((s, i) => `<button type="button" data-i="${i}" aria-label="${s.getAttribute('aria-label')}"></button>`).join('');
function show(i) {
  now = i;
  root.classList.toggle('lit', all[i].dataset.tone === 'light');
  all[i].classList.add('on');
  [...dots.children].forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
}
box.classList.add('ready'); box.getBoundingClientRect(); getComputedStyle(all[0].querySelector('.ln > span')).transform;
requestAnimationFrame(() => requestAnimationFrame(() => show(now)));
// 화면 가운데를 지나는 슬라이드를 현재 화면으로 봅니다.
const seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting && !run) show(all.indexOf(e.target)); }, { root: box, rootMargin: '-50% 0px -50% 0px' });
// 완전히 벗어난 화면은 되돌려 두어 다시 들어올 때 효과가 나옵니다.
const gone = new IntersectionObserver(es => { for (const e of es) if (!e.isIntersecting && e.target !== all[now]) e.target.classList.remove('on'); }, { root: box, rootMargin: '-2px 0px' });
all.forEach(s => { seen.observe(s); gone.observe(s); });
dots.onclick = e => { if (e.target.dataset.i) go(Number(e.target.dataset.i)); };
$('.down').onclick = () => go(1);
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.target.closest?.('.dots') ? e.key === ' ' : e.target.closest?.('a, button, input, #strip, dialog')) && !['PageDown', 'PageUp'].includes(e.key)) return;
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
  quiet = t + PACE * .85; go(now + d);
}, { passive: false });

// 손가락으로 밀면 화면이 따라오다가, 놓으면 바로 넘어갑니다. 화면보다 긴 슬라이드와 가로 밀기는 브라우저에 맡깁니다.
let hold = null;
box.addEventListener('touchstart', e => {
  hold = e.touches.length > 1 || box.clientHeight <= 560 || calm.matches ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now(), busy: !!run };
}, { passive: true });
box.addEventListener('touchmove', e => {
  if (!hold) return;
  if (e.touches.length > 1) { if (hold.on) go(now, 380, glide); hold = null; return; }
  const dx = e.touches[0].clientX - hold.x, dy = e.touches[0].clientY - hold.y;
  if (hold.busy) { if (e.cancelable) e.preventDefault(); return; }
  if (!hold.on) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
    const r = all[now].getBoundingClientRect(), b = box.getBoundingClientRect(), d = dy < 0 ? 1 : -1;
    if (Math.abs(dx) > Math.abs(dy) || !all[now + d] || (d > 0 ? r.bottom > b.bottom + 4 : r.top < b.top - 4) || !e.cancelable) { hold = null; return; }
    hold.on = d; hold.top = box.scrollTop; box.style.scrollSnapType = 'none';
  }
  e.preventDefault(); hold.dy = dy; box.scrollTop = hold.top - (hold.on > 0 ? Math.min(0, dy) : Math.max(0, dy)) * .6;
}, { passive: false });
const drop = e => {
  const h = hold; hold = null; if (!h?.on) return;
  if (e.cancelable) e.preventDefault();
  const far = -h.dy * h.on, quick = performance.now() - h.t < 300;
  e.type === 'touchend' && far > (quick ? 24 : 70) ? go(now + h.on, 560, glide) : go(now, 380, glide);
};
box.addEventListener('touchend', drop); box.addEventListener('touchcancel', drop);

const strip = $('#strip'), arrows = [...document.querySelectorAll('[data-by]')];
strip.innerHTML = CATS.map((c, i) => `<li style="--i:${i}"><a href="/category?c=${c.id}"><img src="./img/${c.img}.jpg" alt="" loading="lazy"><span class="cn"><b>${c.name}</b></span></a></li>`).join('');
const ends = () => { arrows[0].disabled = strip.scrollLeft < 4; arrows[1].disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4; };
arrows.forEach(b => { b.onclick = () => strip.scrollBy({ left: Number(b.dataset.by) * strip.clientWidth * .8, behavior: calm.matches ? 'instant' : 'smooth' }); });
strip.onscroll = ends; ends();

}
