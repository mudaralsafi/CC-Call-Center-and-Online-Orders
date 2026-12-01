import { Webhook } from "npm:standardwebhooks@1.0.0";

type HookEvent = { user?: { phone?: string }; sms?: { otp?: string } };
type ReadEnvironment = (name: string) => string | undefined;

function failure(message: string, status: number) {
  return Response.json({ error: { http_code: status, message } }, { status });
}

export async function sendWhatsAppCode(
  request: Request,
  env: ReadEnvironment = name => Deno.env.get(name),
  send: typeof fetch = fetch,
): Promise<Response> {
  if (request.method !== "POST") return failure("Method not allowed", 405);
  const secret = env("CC_WHATSAPP_AUTH_HOOK_SECRET");
  if (!secret) return failure("WhatsApp verification is unavailable", 500);

  const headers = Object.fromEntries(request.headers);
  if (!headers["webhook-id"] || !headers["webhook-timestamp"] || !headers["webhook-signature"]) {
    return failure("Invalid auth hook signature", 403);
  }
  let event: HookEvent;
  try {
    const raw = await request.text();
    if (raw.length > 20_000) return failure("Invalid auth hook payload", 400);
    event = new Webhook(secret.replace(/^v1,whsec_/, "")).verify(raw, headers) as HookEvent;
  } catch {
    return failure("Invalid auth hook signature", 403);
  }

  const phone = event?.user?.phone?.replace(/^\+/, "");
  const code = event?.sms?.otp;
  if (!phone || !/^9647\d{9}$/.test(phone) || typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return failure("Invalid phone verification request", 400);
  }

  const token = env("CC_WHATSAPP_META_ACCESS_TOKEN");
  const sender = env("CC_WHATSAPP_META_PHONE_NUMBER_ID");
  const template = env("CC_WHATSAPP_META_AUTH_TEMPLATE");
  const language = env("CC_WHATSAPP_META_TEMPLATE_LANGUAGE") || "ar";
  const version = env("CC_WHATSAPP_META_GRAPH_VERSION");
  if (!token || !sender || !/^\d+$/.test(sender) || !template || !version || !/^v\d+\.\d+$/.test(version)) {
    return failure("WhatsApp verification is unavailable", 500);
  }

  const parameters = [{ type: "text", text: code }];
  try {
    const response = await send(`https://graph.facebook.com/${version}/${sender}/messages`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(3_500),
      redirect: "error",
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: phone,
        type: "template",
        template: {
          name: template,
          language: { code: language },
          components: [
            { type: "body", parameters },
            { type: "button", sub_type: "url", index: "0", parameters },
          ],
        },
      }),
    });
    const result = response.ok ? await response.json() : null;
    if (typeof result?.messages?.[0]?.id !== "string") {
      return failure("Could not send the WhatsApp verification code", 502);
    }
    return Response.json({});
  } catch {
    return failure("Could not send the WhatsApp verification code", 502);
  }
}
