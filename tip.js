// 옵션 버튼에 마우스를 올리거나 키보드로 옮기면(휴대폰은 누르면) 사진과 설명을 보여 줍니다.
import { OPTIONS, TIPS, READY, optId } from './examples.js?v=6d668958';
import { esc } from './common.js?v=6d668958';

/** 옵션 하나의 [설명, 사진 주소]. 없으면 null */
export function tipOf(pid, key, id) {
  const k = `${pid}.${key}.${id}`, [d, img] = TIPS[k] ?? OPTIONS[k] ?? [];
  return d ? [d, img ? `./img/${img}.jpg` : READY.has(optId(k)) ? `./img/ex/${optId(k)}.jpg` : ''] : null;
}

/** read(버튼) => { pid, key, id, label } 또는 null */
export function mountTips(root, read) {
  const tip = document.createElement('div'); tip.className = 'tip'; tip.id = 'optTip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; root.append(tip);
  let on = null, touch = false, at = 0;
  const hide = () => { tip.hidden = true; on?.removeAttribute('aria-describedby'); on = null; };
  function show(b, below) {
    const o = b && read(b), t = o && tipOf(o.pid, o.key, o.id);
    if (!t) return hide();
    if (on === b && !tip.hidden) return;
    hide(); on = b; at = scrollY; b.setAttribute('aria-describedby', 'optTip');
    tip.innerHTML = `${t[1] ? `<img src="${t[1]}" alt="">` : ''}<b>${esc(o.label)}</b><span>${esc(t[0])}</span>`; tip.hidden = false;
    const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, up = r.top - h - 8, down = r.bottom + 8, fits = down + h < innerHeight - 8;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    tip.style.top = `${Math.max(8, (below ? fits : up < 8) ? down : up)}px`;
  }
  root.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (touch) hide(); });
  root.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { touch = false; show(e.target.closest('button')); } });
  root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hide(); });
  root.addEventListener('focusin', e => { if (e.target.matches('button:focus-visible') && !touch) show(e.target); });
  root.addEventListener('focusout', () => { if (!touch) hide(); });
  // 누르면 버튼을 다시 그리므로, 같은 값의 새 버튼을 찾아 붙입니다.
  root.addEventListener('click', e => {
    const b = e.target.closest('button'), o = b && read(b); if (!o || !touch) return;
    requestAnimationFrame(() => show([...root.querySelectorAll('button')].find(x => { const y = read(x); return y && y.key === o.key && y.id === o.id; }), true));
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  // 누른 직후의 작은 흔들림은 넘기고, 실제로 화면을 밀면 닫습니다.
  const away = () => { if (!root.isConnected) removeEventListener('scroll', away); else if (Math.abs(scrollY - at) > 24) hide(); };
  addEventListener('scroll', away, { passive: true });
}
