import type { ApiRequest, ApiResponse } from './_lib/types.js';
import { isHttpsRequest, readJsonBody } from './_lib/types.js';
import {
  SESSION_COOKIE_NAME,
  DEFAULT_SESSION_TTL_SECONDS,
  buildSessionCookie,
  createSessionToken,
  parseCookies,
  resolveAuthSecret,
  safeEqualPassword,
  verifySessionToken
} from './_lib/crypto.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const adminPassword = (process.env.ADMIN_PASSWORD ?? '').trim();
  const authSecret = resolveAuthSecret(process.env);

  if (req.method === 'GET') {
    const cookieHeader = Array.isArray(req.headers.cookie)
      ? req.headers.cookie.join(';')
      : req.headers.cookie;
    const cookies = parseCookies(cookieHeader);
    const authenticated =
      Boolean(adminPassword) &&
      verifySessionToken(cookies[SESSION_COOKIE_NAME], authSecret);
    return res.status(200).json({
      authenticated,
      configured: Boolean(adminPassword)
    });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!adminPassword) {
    return res.status(503).json({
      ok: false,
      error: 'ADMIN_PASSWORD belum dikonfigurasi di Vercel Environment Variables.'
    });
  }

  const body = await readJsonBody(req);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!safeEqualPassword(password, adminPassword)) {
    return res.status(401).json({ ok: false, error: 'Password salah.' });
  }

  const token = createSessionToken(authSecret, DEFAULT_SESSION_TTL_SECONDS);
  res.setHeader(
    'Set-Cookie',
    buildSessionCookie(token, DEFAULT_SESSION_TTL_SECONDS, isHttpsRequest(req))
  );
  return res.status(200).json({ ok: true });
}
