// 결제 후 디자인 화면의 AI 칸: 원하는 그림을 적으면 서버가 OpenAI로 그리고, 고른 그림을 도안 배경으로 깝니다.
import { $, esc, upload } from './common.js?v=99ecb492';
import { WISHES, FIXES } from './ai.js?v=99ecb492';

const MOODS = ['깔끔하게', '따뜻하게', '고급스럽게', '활기차게', '귀엽게', '전통 느낌'];
/** room: 서버가 준 상태, ask(body): 그리기 요청, look(): 지금 상태 다시 읽기, use(url): 배경으로 쓰기 */
export function mountAi(el, { room, ask, look, use }) {
  let ai = room.ai, mood = '', ref = null, from = null, used = '', msg = '', timer = 0, sending = false;
  const left = () => Math.max(0, ai.quota - ai.used), busy = () => sending || ai.jobs.some(j => j.status === 'pending');
  el.innerHTML = `<div class="aihead"><b>남은 횟수 <span id="aiLeft"></span></b><span class="muted">실패한 그림은 횟수에서 빼지 않습니다.</span></div>
    <label class="f">어떤 그림을 원하세요?<textarea id="aiWish" rows="2" maxlength="1000" placeholder="예: 벚꽃이 흩날리는 봄 축제 배경, 연분홍과 하늘색"></textarea></label>
    <div class="line chips aiex" role="group" aria-label="예시" id="aiEx"></div>
    <div class="line chips" role="group" aria-label="분위기">${MOODS.map(m => `<button type="button" class="txt" data-ai-mood="${m}" aria-pressed="false">${m}</button>`).join('')}</div>
    <p class="aimsg" id="aiMsg" role="status"></p>
    <div class="airow"><label class="btn ghost small">참고 사진 넣기 (선택)<input type="file" id="aiRef" class="sr" accept="image/png,image/jpeg,image/webp"></label><span id="aiRefs"></span><button type="button" class="btn small" id="aiGo"></button></div>
    <ul class="aiout" id="aiOut"></ul>
    <p class="muted">${ai.sample ? '<b>둘러보기에서는 OpenAI가 미리 그려 둔 그림 가운데 적은 내용과 가까운 것이 나옵니다.</b> ' : ''}문구는 그림에 넣지 않고 ‘글자와 꾸미기’에서 따로 얹어 또렷하게 인쇄합니다. 적은 내용과 참고 사진은 그림을 만들기 위해 OpenAI(미국)로 보내니 얼굴이나 개인정보가 담긴 사진은 넣지 마세요.</p>`;
  function draw() {
    const wait = busy(), last = ai.jobs[0];
    $('#aiLeft', el).textContent = `${left()} / ${ai.quota}`;
    $('#aiGo', el).textContent = wait ? '그리는 중' : from ? '이 그림 고치기 (1회)' : '그림 만들기 (1회)'; $('#aiGo', el).disabled = wait || !left();
    $('#aiEx', el).innerHTML = `<span class="muted">예시</span>${(from ? FIXES : WISHES).map(x => `<button type="button" class="txt" data-ai-wish="${esc(x.wish)}">${x.name}</button>`).join('')}`;
    for (const b of el.querySelectorAll('[data-ai-mood]')) b.setAttribute('aria-pressed', b.dataset.aiMood === mood);
    $('#aiRefs', el).innerHTML = `${ref ? `<img src="${esc(ref)}" alt="참고 사진"><button type="button" class="txt" data-ai-ref>사진 빼기</button>` : ''}${from ? '<button type="button" class="txt" data-ai-new>새로 그리기로 바꾸기</button>' : ''}`;
    $('#aiMsg', el).textContent = wait ? (ai.sample ? '그리는 중입니다. 실제로는 1~2분쯤 걸립니다.' : '그리는 중입니다. 1~2분쯤 걸립니다. 다른 칸을 꾸미며 기다리셔도 됩니다.') : msg || (last?.status === 'failed' ? last.error : !left() ? '횟수를 모두 썼습니다. 만든 그림을 고르거나 직접 디자인해 주세요.' : from ? '고른 그림에서 바꾸고 싶은 점을 위에 적어 주세요.' : '');
    $('#aiOut', el).innerHTML = (wait ? '<li class="ing"><span></span></li>' : '') + ai.jobs.filter(j => j.url).map(j => `<li><button type="button" class="aipic" data-ai-use="${j.id}" aria-pressed="${j.url === used}"><img src="${esc(j.url)}" alt="${esc(j.wish)}" loading="lazy"></button><button type="button" class="txt" data-ai-fix="${j.id}" aria-pressed="${j.id === from}" ${left() ? '' : 'disabled'}>고치기</button></li>`).join('');
  }
  /** 버튼을 누른 뒤 안내가 화면 밖에 있으면 보이는 곳까지 옮깁니다. */
  const tell = () => $('#aiMsg', el).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  const pick = j => { used = j.url; use(j.url); draw(); };
  function poll() {
    clearTimeout(timer);
    if (ai.jobs.some(j => j.status === 'pending')) timer = setTimeout(async () => {
      if (!el.isConnected) return;
      const id = ai.jobs.find(j => j.status === 'pending')?.id;
      try { ai = (await look()).ai; const j = ai.jobs.find(x => x.id === id); if (j?.status === 'done') { from = null; $('#aiWish', el).value = ''; msg = j.note || '그림을 배경에 깔았습니다. ‘글자와 꾸미기’에서 문구를 넣어 주세요.'; pick(j); } } catch { /* 연결이 잠시 끊겨도 다시 확인합니다. */ }
      draw(); poll();
    }, 2500);
  }
  // 만들기 화면이 같은 이벤트를 받아 엉뚱한 일을 하지 않도록 이 칸 안에서 끝냅니다.
  for (const t of ['click', 'input', 'change', 'keydown']) el.addEventListener(t, e => e.stopPropagation());
  el.addEventListener('click', async e => {
    const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    const job = id => ai.jobs.find(j => j.id === id);
    if (d.aiWish) { $('#aiWish', el).value = d.aiWish; msg = ''; }
    else if (d.aiMood) mood = mood === d.aiMood ? '' : d.aiMood;
    else if (d.aiRef !== undefined) ref = null; else if (d.aiNew !== undefined) from = null;
    else if (d.aiUse) return pick(job(d.aiUse));
    else if (d.aiFix) { from = from === d.aiFix ? null : d.aiFix; msg = ''; draw(); return from && $('#aiWish', el).focus(); }
    else if (b.id === 'aiGo') {
      const wish = $('#aiWish', el).value.trim(); if (wish.length < 2) { msg = '어떤 그림을 원하는지 적어 주세요.'; draw(); $('#aiWish', el).focus(); return tell(); }
      sending = true; msg = ''; draw(); tell();
      try { ai = (await ask({ wish, mood, ref, from })).ai; } catch (x) { msg = x.message; }
      sending = false; draw(); tell(); return poll();
    }
    draw();
  });
  el.addEventListener('change', async e => {
    const f = e.target.files?.[0]; if (!f) return; e.target.value = ''; msg = '사진을 올리는 중입니다.'; draw();
    try { ref = (await upload('/images', f)).url; msg = ''; } catch (x) { msg = x.message; } draw();
  });
  draw(); poll();
}
