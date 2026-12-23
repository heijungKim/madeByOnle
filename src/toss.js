import { createHash } from 'node:crypto';

export class TossError extends Error {
  constructor(status, body) {
    super(body?.message || '결제사 응답을 처리하지 못했습니다.');
    this.status = status;
    this.code = body?.code;
  }
}

export function createToss({ secretKey, apiBase = 'https://api.tosspayments.com' }) {
  const auth = 'Basic ' + Buffer.from(`${secretKey}:`).toString('base64');
  async function call(method, path, body, idem) {
    const res = await fetch(apiBase + path, {
      method,
      headers: {
        Authorization: auth, 'Content-Type': 'application/json',
        ...(idem && { 'Idempotency-Key': createHash('sha256').update(idem).digest('hex') }),
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(40_000),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new TossError(res.status, data);
    return data;
  }
  return {
    confirm: b => call('POST', '/v1/payments/confirm', b, `confirm:${b.paymentKey}:${b.orderId}:${b.amount}`),
    get: key => call('GET', `/v1/payments/${encodeURIComponent(key)}`),
    cancel: (key, cancelReason) => call('POST', `/v1/payments/${encodeURIComponent(key)}/cancel`, { cancelReason }, `cancel:${key}`),
  };
}
