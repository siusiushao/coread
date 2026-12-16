import crypto from 'crypto';

const safeEqual = (left, right) => {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export function privateAuthEnabled() {
  return Boolean(process.env.COREAD_PRIVATE_USER && process.env.COREAD_PRIVATE_PASSWORD);
}

export function authorizePrivateRequest(req) {
  if (!privateAuthEnabled()) return true;
  const value = String(req.headers.authorization || '');
  if (!value.startsWith('Basic ')) return false;
  let decoded = '';
  try { decoded = Buffer.from(value.slice(6), 'base64').toString('utf8'); } catch { return false; }
  const split = decoded.indexOf(':');
  if (split < 0) return false;
  return safeEqual(decoded.slice(0, split), process.env.COREAD_PRIVATE_USER) &&
    safeEqual(decoded.slice(split + 1), process.env.COREAD_PRIVATE_PASSWORD);
}

export function requestPrivateLogin(res) {
  res.writeHead(401, {
    'WWW-Authenticate': 'Basic realm="並頁", charset="UTF-8"',
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end('需要登入才能進入並頁。');
}
