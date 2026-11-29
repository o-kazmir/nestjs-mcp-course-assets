import { createHmac, timingSafeEqual } from 'node:crypto';

export function signPayload(rawBody: string | Buffer, secret: string): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex');
}

export function isValidSignature(
  rawBody: Buffer,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature) {
    return false;
  }
  return safeEqual(signPayload(rawBody, secret), signature);
}

// Звичайне === виходить на першому ж розбіжному символі, і за часом
// відповіді можна вгадувати підпис посимвольно
function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
