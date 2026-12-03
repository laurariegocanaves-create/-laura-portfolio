// Shared helpers for the editor login. Everything here runs on Vercel's servers, never in the browser.
import crypto from 'node:crypto';

export const OWNER = 'laurariegocanaves-create';
export const REPO = '-laura-portfolio';
// Only these GitHub accounts may open the editor, even if others can push to the repo.
export const ALLOWED = ['laurariegocanaves-create'];
const SESSION_HOURS = 8;

export function config() {
  const id = process.env.GITHUB_CLIENT_ID, secret = process.env.GITHUB_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Editor login is not set up yet: GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET are missing in Vercel.');
  return { id, secret };
}
const key = secret => crypto.createHash('sha256').update('riego-cms-session:' + secret).digest();

export function seal(obj, secret) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(secret), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64url');
}
export function unseal(str, secret) {
  try {
    const b = Buffer.from(str, 'base64url'), d = crypto.createDecipheriv('aes-256-gcm', key(secret), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch { return null; }
}
export function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
export function setCookie(res, name, value, maxAge, sameSite = 'Strict') {
  const prev = res.getHeader('Set-Cookie') || [];
  res.setHeader('Set-Cookie', [].concat(prev, `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${maxAge}`));
}
export function newSession(token, login, secret) {
  return seal({ t: token, u: login, exp: Date.now() + SESSION_HOURS * 3600e3 }, secret);
}
export function readSession(req, secret) {
  const s = unseal(cookies(req).cms_session || '', secret);
  if (!s || !s.exp || s.exp < Date.now() || !ALLOWED.includes(String(s.u).toLowerCase())) return null;
  return s;
}
export function noStore(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
}
export const origin = req => `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
