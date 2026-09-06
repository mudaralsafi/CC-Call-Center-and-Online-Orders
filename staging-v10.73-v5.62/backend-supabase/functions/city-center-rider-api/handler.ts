// Staging-only pilot. Custom rider/staff sessions are verified inside every RPC.
// No public database reads; never expose the service key to either client.
const URL = Deno.env.get('SUPABASE_URL') || '';
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || '';
const STAGING = 'https://crtaidddnnybksaupidx.supabase.co';
const WEB = 'https://city-center-call-center-staging.netlify.app';
const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map(x => x.toString(16).padStart(2, '0')).join('');
const randomToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x => x.toString(16).padStart(2, '0')).join('');
const actions = new Set(['bootstrap', 'preview', 'claim', 'dispatch', 'deliver', 'fail', 'logout']);
const staffActions = new Set(['list', 'save', 'enable', 'reassign', 'settle']);

export async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get('origin');
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': WEB, 'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' };
  const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers });
  if (origin && origin !== WEB) return reply({ ok: false, code: 'ORIGIN_FORBIDDEN' }, 403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply({ ok: false, code: 'METHOD_NOT_ALLOWED' }, 405);
  // A bundle accidentally pointed at Production must fail closed.
  if (URL !== STAGING || !KEY) return reply({ ok: false, code: 'ENVIRONMENT_UNAVAILABLE' }, 503);
  try {
    // Bounded body even when Content-Length is absent/chunked.
    const reader = req.body?.getReader();
    if (!reader) return reply({ ok: false, code: 'INVALID_REQUEST' }, 400);
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) { const part = await reader.read(); if (part.done) break;
      length += part.value.length; if (length > 16384) { await reader.cancel(); return reply({ ok: false, code: 'REQUEST_TOO_LARGE' }, 413); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    let body;
    try { body = JSON.parse(new TextDecoder().decode(bytes)); }
    catch { return reply({ ok: false, code: 'INVALID_REQUEST' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return reply({ ok: false, code: 'INVALID_REQUEST' }, 400);
    const action = String(body.action || ''); const data = body.data || {};
    if (typeof data !== 'object' || Array.isArray(data)) return reply({ ok: false, code: 'INVALID_REQUEST' }, 400);
    let fn: string; let args: Record<string, unknown>; let token: string | undefined;
    if (action === 'login') {
      const username = String(data.username || '').trim().toLowerCase(); const password = String(data.password || '');
      if (!/^[a-z0-9._-]{3,50}$/.test(username) || password.length < 10 || new TextEncoder().encode(password).length > 72)
        return reply({ ok: false, code: 'RIDER_UNAUTHORIZED' }, 401);
      token = randomToken(); fn = 'cc_rider_login_v1';
      args = { p_username: username, p_password: password, p_token_hash: await hash(token),
        // Platform-provided peer address; absence deliberately shares one conservative bucket.
        p_ip_hash: await hash(req.headers.get('x-real-ip') || 'unknown-peer') };
    } else {
      const bearer = /^Bearer ([A-Za-z0-9._~-]{20,512})$/.exec(req.headers.get('authorization') || '');
      if (!bearer) return reply({ ok: false, code: 'RIDER_UNAUTHORIZED' }, 401);
      const isStaff = action.startsWith('staff/'); const name = isStaff ? action.slice(6) : action;
      if (!(isStaff ? staffActions : actions).has(name)) return reply({ ok: false, code: 'ACTION_FORBIDDEN' }, 403);
      fn = isStaff ? 'cc_rider_staff_v1' : 'cc_rider_api_v1';
      args = { p_session_hash: await hash(bearer[1]), p_action: name, p_data: data };
    }
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 15000);
    let response: Response; let result;
    try {
      response = await fetch(`${URL}/rest/v1/rpc/${fn}`, { method: 'POST', signal: controller.signal,
        headers: { apikey: KEY, ...(KEY.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${KEY}` }), 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
      result = await response.json(); // The deadline includes the response body, not just headers.
    } finally { clearTimeout(timer); }
    if (!response.ok) {
      if (result.code === '28000') return reply({ ok: false, code: 'RIDER_UNAUTHORIZED' }, 401);
      if (response.status >= 500 || ['57014', '40P01', '40001'].includes(result.code)) return reply({ ok: false, code: 'SERVICE_UNAVAILABLE', retryable: true }, 503);
      const safeCodes = new Set(['STAFF_FORBIDDEN','BRANCH_REQUIRED','INVALID_BRANCH','PASSWORD_LENGTH','RIDER_NOT_FOUND','ASSIGNMENT_CHANGED','ORDER_TERMINAL','RIDER_NOT_AVAILABLE','NO_UNSETTLED_CASH','ORDER_NOT_AVAILABLE']);
      return reply({ ok: false, code: safeCodes.has(result.message) ? result.message : (result.code === '23505' ? 'ALREADY_EXISTS' : 'INVALID_REQUEST') }, 409);
    }
    if (token && result.ok === true) result.token = token;
    const status = result.code === 'RATE_LIMITED' ? 429 : result.code === 'RIDER_UNAUTHORIZED' ? 401 : 200;
    return reply(result, status);
  } catch {
    // Never echo SQL, secrets, body contents or raw upstream errors to clients/logs.
    return reply({ ok: false, code: 'SERVICE_UNAVAILABLE', retryable: true }, 503);
  }
}
