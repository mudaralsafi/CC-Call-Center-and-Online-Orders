export function supportedCustomerPushEndpoint(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash) return null;
    const host = url.hostname;
    if (host !== "fcm.googleapis.com" && host !== "updates.push.services.mozilla.com" &&
        host !== "push.apple.com" && !host.endsWith(".push.apple.com") && !host.endsWith(".notify.windows.com")) return null;
    if (url.pathname.length < 2) return null;
    return url.href;
  } catch { return null; }
}

export function customerPushKeys(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { p256dh, auth } = value as { p256dh?: string; auth?: string };
  if (typeof p256dh !== "string" || !/^B[A-Za-z0-9_-]{86}$/.test(p256dh) ||
      typeof auth !== "string" || !/^[A-Za-z0-9_-]{22}$/.test(auth)) return null;
  return { p256dh, auth };
}
