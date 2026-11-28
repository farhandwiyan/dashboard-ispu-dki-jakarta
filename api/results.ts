import type { ApiRequest, ApiResponse } from './_lib/types.js';
import {
  SESSION_COOKIE_NAME,
  parseCookies,
  resolveAuthSecret,
  verifySessionToken
} from './_lib/crypto.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const authSecret = resolveAuthSecret(process.env);
  const cookieHeader = Array.isArray(req.headers.cookie)
    ? req.headers.cookie.join(';')
    : req.headers.cookie;
  const cookies = parseCookies(cookieHeader);

  if (!verifySessionToken(cookies[SESSION_COOKIE_NAME], authSecret)) {
    return res.status(401).json({ ok: false, error: 'Sesi tidak valid atau telah berakhir.' });
  }

  const appsScriptUrl = (process.env.APPS_SCRIPT_URL ?? '').trim();
  if (!appsScriptUrl) {
    return res.status(200).json({
      ok: true,
      configured: false,
      results: []
    });
  }

  try {
    const url = new URL(appsScriptUrl);
    url.searchParams.set('action', 'list');
    const secret = (process.env.APPS_SCRIPT_SECRET ?? '').trim();
    if (secret) {
      url.searchParams.set('secret', secret);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow'
    });

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        error: `Google Apps Script merespons HTTP ${response.status}`
      });
    }

    const data = (await response.json()) as {
      ok?: boolean;
      error?: string;
      results?: unknown[];
    };

    if (data.ok === false) {
      return res.status(502).json({
        ok: false,
        error: data.error ?? 'Google Apps Script menolak permintaan.'
      });
    }

    return res.status(200).json({
      ok: true,
      configured: true,
      results: Array.isArray(data.results) ? data.results : []
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membaca data spreadsheet.';
    return res.status(502).json({ ok: false, error: message });
  }
}
