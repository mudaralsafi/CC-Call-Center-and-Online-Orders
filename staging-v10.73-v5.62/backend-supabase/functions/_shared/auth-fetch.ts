// A failed identity lookup is not evidence that a session was revoked.
// Only successful, well-formed database reads may answer that question.
export class AuthenticationUnavailable extends Error {
  constructor() { super("Authentication service temporarily unavailable. Please retry."); }
}

export async function authAwareFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const identityRead = ((init.method || "GET").toUpperCase() === "GET" &&
    /\/rest\/v1\/(cc_sessions|cc_users|cc_call_devices)$/.test(new URL(input).pathname)) ||
    /\/rest\/v1\/rpc\/(cc_legacy_session_user|cc_legacy_verify_password)$/.test(new URL(input).pathname);
  if (!identityRead) return fetch(input, init);
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 12000);
  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    if (!response.ok) throw new AuthenticationUnavailable();
    const rows=await response.clone().json();
    const url=new URL(input);
    const fields=url.pathname.includes('/rpc/')?['user_id','role']:
      (url.searchParams.get('select')||'').split(',').filter(x=>/^[a-z_]+$/.test(x));
    if (!Array.isArray(rows)||rows.some(row=>!row||typeof row!=='object'||Array.isArray(row)||fields.some(f=>!Object.prototype.hasOwnProperty.call(row,f)))) throw new AuthenticationUnavailable();
    return response;
  } catch {
    throw new AuthenticationUnavailable();
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", abort);
  }
}
