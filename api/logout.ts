import type { ApiRequest, ApiResponse } from './_lib/types.js';
import { isHttpsRequest } from './_lib/types.js';
import { buildClearCookie } from './_lib/crypto.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  res.setHeader('Set-Cookie', buildClearCookie(isHttpsRequest(req)));
  return res.status(200).json({ ok: true });
}
