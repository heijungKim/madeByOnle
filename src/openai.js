// OpenAI 이미지 API. 키는 서버의 .env에만 두고 화면으로 보내지 않습니다.
// 요금: 100만 토큰당 달러(2026년 12월 26일 공식 요금표, gpt-image-2.6 기준). 관리자 화면의 비용 계산에만 씁니다.
const RATE = { text: 5, image: 8, out: 30 };

export class AiError extends Error {
  /** ours: 손님이 다시 시도해도 풀리지 않는, 우리 쪽 설정이나 결제 문제 */
  constructor(msg, { detail = '', ours = false } = {}) { super(msg); this.detail = detail; this.ours = ours; }
}
export const costOf = u => {
  if (!u) return 0;
  const i = u.input_tokens_details ?? {}, img = i.image_tokens ?? 0, txt = i.text_tokens ?? Math.max(0, (u.input_tokens ?? 0) - img);
  return (txt * RATE.text + img * RATE.image + (u.output_tokens ?? 0) * RATE.out) / 1e6;
};

export function createAi({ apiKey, apiBase = 'https://api.openai.com', model = 'gpt-image-2.6-sunburst', timeout = 300_000 }) {
  async function request(path, body, ms = timeout) {
    let res;
    try {
      res = await fetch(`${apiBase}/v1${path}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${apiKey}`, ...(typeof body === 'string' && { 'Content-Type': 'application/json' }) }, body, signal: AbortSignal.timeout(ms) });
    } catch (e) { throw new AiError(e.name === 'TimeoutError' ? '그림을 만드는 데 너무 오래 걸려 멈췄습니다. 다시 시도해 주세요.' : '그림을 만드는 곳에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', { detail: e.message }); }
    const data = await res.json().catch(() => null);
    if (res.ok && data) return data;
    const { code = '', message = '' } = data?.error ?? {}, detail = `${res.status} ${code ?? ''} ${message}`.replace(/sk-[\w*-]+/g, 'sk-…').trim().slice(0, 300);
    if (code === 'moderation_blocked' || code === 'content_policy_violation') throw new AiError('만들 수 없는 내용이 들어 있습니다. 설명이나 사진을 바꿔 다시 시도해 주세요.', { detail });
    if ([401, 403, 404].includes(res.status) || /insufficient_quota|credit_balance|billing/.test(code ?? '')) throw new AiError('지금은 AI 디자인을 쓸 수 없습니다. 직접 디자인하거나 문의해 주세요.', { detail, ours: true });
    if (res.status === 429 || res.status >= 500) throw new AiError('요청이 몰려 그림을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.', { detail });
    throw new AiError('그림을 만들지 못했습니다. 설명을 바꿔 다시 시도해 주세요.', { detail });
  }
  return {
    model,
    /** 키와 모델을 쓸 수 있는지만 봅니다. 요금이 들지 않습니다. */
    check: () => request(`/models/${encodeURIComponent(model)}`, null, 20_000),
    /** images: [Buffer] 고칠 그림이나 참고 사진. 돌려주는 그림은 JPG, 배경이 투명하면 PNG입니다. */
    async draw({ prompt, size, quality, clear, images = [], who }) {
      const f = { model, prompt, size, quality, background: clear ? 'transparent' : 'opaque', output_format: clear ? 'png' : 'jpeg', ...(!clear && { output_compression: 95 }), safety_identifier: who };
      let body = JSON.stringify(f);
      if (images.length) {
        body = new FormData(); for (const [k, v] of Object.entries(f)) body.append(k, String(v));
        images.forEach(({ data, type }, n) => body.append('image[]', new Blob([data], { type }), `image-${n + 1}.${type.split('/')[1]}`));
      }
      const r = await request(images.length ? '/images/edits' : '/images/generations', body), img = Buffer.from(r.data?.[0]?.b64_json ?? '', 'base64');
      const ext = img.length < 100 ? null : img.readUInt32BE(0) === 0x89504e47 ? 'png' : img.readUIntBE(0, 3) === 0xffd8ff ? 'jpg' : null;
      if (!ext) throw new AiError('그림을 받지 못했습니다. 다시 시도해 주세요.', { detail: '응답에 그림이 없음' });
      return { img, ext, cost: costOf(r.usage) };
    },
  };
}
