import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  safeEqualPassword,
  createSessionToken,
  verifySessionToken,
  parseCookies
} from '../api/_lib/crypto';
import authHandler from '../api/auth';
import resultsHandler from '../api/results';
import submitHandler from '../api/submit';
import logoutHandler from '../api/logout';
import type { ApiRequest, ApiResponse } from '../api/_lib/types';

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  let statusCode = 200;
  let body: unknown = null;

  const res: ApiResponse = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    setHeader(name: string, value: string | string[]) {
      headers[name.toLowerCase()] = value;
    },
    json(payload: unknown) {
      body = payload;
    },
    end() {}
  };

  return {
    res,
    getStatus: () => statusCode,
    getHeaders: () => headers,
    getBody: () => body
  };
}

describe('api/_lib/crypto', () => {
  it('verifies passwords in constant time including different lengths', () => {
    assert.equal(safeEqualPassword('rahasia123', 'rahasia123'), true);
    assert.equal(safeEqualPassword('rahasia124', 'rahasia123'), false);
    assert.equal(safeEqualPassword('short', 'much-longer-password'), false);
    assert.equal(safeEqualPassword('', 'nonempty'), false);
  });

  it('signs and verifies session tokens and rejects tampering or expiry', () => {
    const secret = 'super-secret-signing-key-32-chars-min';
    const now = 1_700_000_000_000;
    const token = createSessionToken(secret, 3600, now);

    assert.equal(verifySessionToken(token, secret, now + 1000), true);
    assert.equal(verifySessionToken(token, secret, now + 3601 * 1000), false);

    const flipped = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
    assert.equal(verifySessionToken(flipped, secret, now + 1000), false);
    assert.equal(verifySessionToken(token, 'wrong-secret', now + 1000), false);
    assert.equal(verifySessionToken(undefined, secret, now), false);
  });

  it('parses multi-cookie header values containing equals signs', () => {
    const cookies = parseCookies('foo=bar; ispu_hasil_session=12345.abc==; other=1');
    assert.equal(cookies.foo, 'bar');
    assert.equal(cookies.ispu_hasil_session, '12345.abc==');
    assert.equal(cookies.other, '1');
  });
});

describe('API handlers auth, results, submit, logout', () => {
  it('POST /api/auth rejects invalid password with 401 and sets HttpOnly cookie on success', async () => {
    process.env.ADMIN_PASSWORD = 'dev-password-kuat';
    process.env.AUTH_SECRET = 'signing-secret-test-value';

    const wrongMock = createMockRes();
    await authHandler(
      { method: 'POST', headers: {}, body: { password: 'salah' } } as ApiRequest,
      wrongMock.res
    );
    assert.equal(wrongMock.getStatus(), 401);

    const okMock = createMockRes();
    await authHandler(
      { method: 'POST', headers: {}, body: { password: 'dev-password-kuat' } } as ApiRequest,
      okMock.res
    );
    assert.equal(okMock.getStatus(), 200);
    const setCookie = String(okMock.getHeaders()['set-cookie'] ?? '');
    assert.match(setCookie, /ispu_hasil_session=/);
    assert.match(setCookie, /HttpOnly/i);
  });

  it('GET /api/auth returns authenticated false without cookie and true with valid cookie', async () => {
    process.env.ADMIN_PASSWORD = 'dev-password-kuat';
    process.env.AUTH_SECRET = 'signing-secret-test-value';

    const unauthMock = createMockRes();
    await authHandler({ method: 'GET', headers: {} } as ApiRequest, unauthMock.res);
    assert.deepEqual(unauthMock.getBody(), { authenticated: false, configured: true });

    const token = createSessionToken(process.env.AUTH_SECRET, 3600);
    const authMock = createMockRes();
    await authHandler(
      { method: 'GET', headers: { cookie: `ispu_hasil_session=${token}` } } as ApiRequest,
      authMock.res
    );
    assert.deepEqual(authMock.getBody(), { authenticated: true, configured: true });
  });

  it('GET /api/results returns 401 when unauthenticated', async () => {
    process.env.AUTH_SECRET = 'signing-secret-test-value';
    const resMock = createMockRes();
    await resultsHandler({ method: 'GET', headers: {} } as ApiRequest, resMock.res);
    assert.equal(resMock.getStatus(), 401);
  });

  it('POST /api/logout clears session cookie', async () => {
    const resMock = createMockRes();
    await logoutHandler({ method: 'POST', headers: {} } as ApiRequest, resMock.res);
    assert.equal(resMock.getStatus(), 200);
    assert.match(String(resMock.getHeaders()['set-cookie'] ?? ''), /Max-Age=0/i);
  });

  it('POST /api/submit returns 400 on invalid payload and not_configured when APPS_SCRIPT_URL is empty', async () => {
    delete process.env.APPS_SCRIPT_URL;

    const badMock = createMockRes();
    await submitHandler(
      { method: 'POST', headers: {}, body: { bad: true } } as ApiRequest,
      badMock.res
    );
    assert.equal(badMock.getStatus(), 400);

    const validMock = createMockRes();
    await submitHandler(
      {
        method: 'POST',
        headers: {},
        body: {
          version: 1,
          id: 'A-7X2P',
          startedAt: '2026-11-28T04:00:00.000Z',
          submittedAt: '2026-11-28T04:05:00.000Z',
          durationSec: 300,
          profile: { name: 'Budi', persona: 'A', age: '20–29', literacy: 4, mode: 'Tatap muka 1-on-1' },
          consent: { agreed: true, at: '2026-11-28T04:00:10.000Z' },
          l3: [],
          l4: [],
          sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
          susScore: 75,
          comment: ''
        }
      } as ApiRequest,
      validMock.res
    );
    assert.equal(validMock.getStatus(), 200);
    assert.deepEqual(validMock.getBody(), { ok: false, status: 'not_configured' });
  });

  it('POST /api/submit rejects non-JSON 200 HTML response from Apps Script with 502', async () => {
    process.env.APPS_SCRIPT_URL = 'https://script.google.com/macros/s/fake/exec';
    process.env.APPS_SCRIPT_SECRET = 'sec';
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response('<html><body>Sign in</body></html>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' }
      })) as typeof fetch;

    try {
      const mock = createMockRes();
      await submitHandler(
        {
          method: 'POST',
          headers: {},
          body: {
            version: 1,
            id: 'A-7X2P',
            profile: { name: 'Budi', persona: 'A', age: '20–29', literacy: 4, mode: 'Tatap muka 1-on-1' },
            consent: { agreed: true, at: '2026-11-28T04:00:10.000Z' },
            l3: [],
            l4: [],
            sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
            susScore: 75
          }
        } as ApiRequest,
        mock.res
      );
      assert.equal(mock.getStatus(), 502);
      assert.equal(
        (mock.getBody() as { status?: string }).status,
        'upstream_invalid_response'
      );
    } finally {
      globalThis.fetch = origFetch;
      delete process.env.APPS_SCRIPT_URL;
      delete process.env.APPS_SCRIPT_SECRET;
    }
  });

  it('GET /api/results rejects tampered and expired cookies with 401', async () => {
    process.env.AUTH_SECRET = 'signing-secret-test-value';
    const valid = createSessionToken(process.env.AUTH_SECRET, 3600);
    const tampered = valid.slice(0, -1) + (valid.endsWith('x') ? 'y' : 'x');
    const expired = createSessionToken(process.env.AUTH_SECRET, 10, Date.now() - 60_000);

    for (const cookieVal of [tampered, expired]) {
      const m = createMockRes();
      await resultsHandler(
        { method: 'GET', headers: { cookie: `ispu_hasil_session=${cookieVal}` } } as ApiRequest,
        m.res
      );
      assert.equal(m.getStatus(), 401);
    }
  });
});
