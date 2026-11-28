import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'ispu_hasil_session';
export const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24;

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function safeEqualPassword(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  const a = sha256Buffer(input);
  const b = sha256Buffer(expected);
  return timingSafeEqual(a, b);
}

export function resolveAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  if (env.AUTH_SECRET && env.AUTH_SECRET.trim().length >= 16) {
    return env.AUTH_SECRET.trim();
  }
  if (env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.trim().length > 0) {
    return createHash('sha256')
      .update(`ispu-hasil-session:${env.ADMIN_PASSWORD.trim()}`, 'utf8')
      .digest('hex');
  }
  return '';
}

function signPayload(expStr: string, secret: string): string {
  return createHmac('sha256', secret).update(expStr, 'utf8').digest('base64url');
}

export function createSessionToken(
  secret: string,
  ttlSeconds: number = DEFAULT_SESSION_TTL_SECONDS,
  nowMs: number = Date.now()
): string {
  const expMs = nowMs + ttlSeconds * 1000;
  const expStr = String(expMs);
  const sig = signPayload(expStr, secret);
  return `${expStr}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined,
  secret: string,
  nowMs: number = Date.now()
): boolean {
  if (!token || !secret) return false;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;

  const expStr = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!/^\d+$/.test(expStr) || !sig) return false;

  const expMs = Number(expStr);
  if (!Number.isFinite(expMs) || nowMs > expMs) return false;

  const expectedSig = signPayload(expStr, secret);
  const actualBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function buildSessionCookie(
  token: string,
  maxAgeSeconds: number = DEFAULT_SESSION_TTL_SECONDS,
  isSecure: boolean = true
): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

export function buildClearCookie(isSecure: boolean = true): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0'
  ];
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}
