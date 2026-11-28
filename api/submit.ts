import type { ApiRequest, ApiResponse } from './_lib/types.js';
import { readJsonBody } from './_lib/types.js';

function isValidPayload(body: Record<string, unknown> | null): boolean {
  if (!body) return false;
  if (typeof body.id !== 'string' || body.id.trim().length < 3) return false;
  if (!body.profile || typeof body.profile !== 'object') return false;
  const profile = body.profile as Record<string, unknown>;
  if (profile.persona !== 'A' && profile.persona !== 'B') return false;
  if (!body.consent || typeof body.consent !== 'object') return false;
  if ((body.consent as Record<string, unknown>).agreed !== true) return false;
  if (!Array.isArray(body.l3) || !Array.isArray(body.l4) || !Array.isArray(body.sus)) {
    return false;
  }
  return true;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const body = await readJsonBody(req);
  if (!isValidPayload(body)) {
    return res.status(400).json({ ok: false, status: 'invalid', error: 'Payload uji tidak valid.' });
  }

  const appsScriptUrl = (process.env.APPS_SCRIPT_URL ?? '').trim();
  if (!appsScriptUrl) {
    return res.status(200).json({ ok: false, status: 'not_configured' });
  }

  try {
    const forwardBody = {
      ...body,
      secret: (process.env.APPS_SCRIPT_SECRET ?? '').trim()
    };

    const response = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(forwardBody),
      redirect: 'follow'
    });

    if (!response.ok) {
      return res.status(502).json({
        ok: false,
        status: 'upstream_error',
        error: `Google Apps Script merespons HTTP ${response.status}`
      });
    }

    const text = await response.text();
    let json: { ok?: boolean; error?: string } | null = null;
    try {
      json = JSON.parse(text) as { ok?: boolean; error?: string };
    } catch {
      return res.status(502).json({
        ok: false,
        status: 'upstream_invalid_response',
        error: 'Google Apps Script tidak mengembalikan JSON yang valid. Periksa izin akses Web App (Who has access: Anyone).'
      });
    }

    if (!json || json.ok !== true) {
      return res.status(502).json({
        ok: false,
        status: 'upstream_rejected',
        error: json?.error ?? 'Apps Script menolak permintaan.'
      });
    }

    return res.status(200).json({ ok: true, status: 'ok' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengirim ke spreadsheet.';
    return res.status(502).json({ ok: false, status: 'fail', error: message });
  }
}
