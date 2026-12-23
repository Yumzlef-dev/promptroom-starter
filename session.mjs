import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
export const TTL_SECONDS = 24 * 60 * 60;
export function normalizeRelease(value) {
  if (typeof value !== 'string' || value.length > 1500) return null;
  try {
    const u = new URL(value.trim());
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
    if (!/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/i.test(u.hostname)) return null;
    const m = u.pathname.match(/^\/([a-z0-9_]{1,15})\/status\/(\d{17,20})\/?$/i);
    return m ? 'https://x.com/' + m[1].toLowerCase() + '/status/' + m[2] : null;
  } catch { return null; }
}
const mac = (secret, body) => createHmac('sha256', secret).update('promptroom:v1:' + body).digest('base64url');
export function issue(secret, now = Date.now()) {
  const expiry = Math.floor(now / 1000) + TTL_SECONDS;
  const body = expiry + '.' + randomBytes(18).toString('base64url');
  return { token: body + '.' + mac(secret, body), expiresAt: expiry * 1000 };
}
export function validate(secret, token, now = Date.now()) {
  if (typeof token !== 'string' || !/^\d{10,12}\.[A-Za-z0-9_-]{24}\.[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [exp, nonce, signature] = token.split('.');
  const expiry = Number(exp);
  if (expiry <= Math.floor(now / 1000) || expiry > Math.floor(now / 1000) + TTL_SECONDS) return null;
  const expected = Buffer.from(mac(secret, exp + '.' + nonce));
  const supplied = Buffer.from(signature);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? expiry * 1000 : null;
}
export function readCookie(header, name) {
  return String(header || '').split(/;\s*/).find(s => s.startsWith(name + '='))?.slice(name.length + 1);
}
export function cookie(name, value, secure, age = TTL_SECONDS) {
  return name + '=' + value + '; Path=/; Max-Age=' + age + '; HttpOnly; SameSite=Strict' + (secure ? '; Secure' : '');
}
