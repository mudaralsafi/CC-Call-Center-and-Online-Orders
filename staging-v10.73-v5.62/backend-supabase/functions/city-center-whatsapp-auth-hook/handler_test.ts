import assert from "node:assert/strict";
import { Webhook } from "npm:standardwebhooks@1.0.0";
import { sendWhatsAppCode } from "./handler.ts";

const secret = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
const envValues: Record<string, string> = {
  CC_WHATSAPP_AUTH_HOOK_SECRET: "v1,whsec_" + secret,
  CC_WHATSAPP_META_ACCESS_TOKEN: "fixture-only-meta-token",
  CC_WHATSAPP_META_PHONE_NUMBER_ID: "123456789",
  CC_WHATSAPP_META_AUTH_TEMPLATE: "city_center_verification",
  CC_WHATSAPP_META_GRAPH_VERSION: "v27.0",
};
const env = (name: string) => envValues[name];
const payload = JSON.stringify({ user: { phone: "+9647701234567" }, sms: { otp: "031415" } });

function hookRequest({ body = payload, signedBody = body, timestamp = new Date() }:
  { body?: string; signedBody?: string; timestamp?: Date } = {}) {
  const id = "staging-fixture";
  return new Request("https://staging-fixture.invalid/hook", {
    method: "POST",
    body,
    headers: {
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(timestamp.getTime() / 1000)),
      "webhook-signature": new Webhook(secret).sign(id, timestamp, signedBody),
    },
  });
}

Deno.test("a verified hook sends the exact six digits through Meta's WhatsApp authentication template", async () => {
  const response = await sendWhatsAppCode(hookRequest(), env, async (input, init) => {
    assert.equal(input, "https://graph.facebook.com/v27.0/123456789/messages");
    assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer fixture-only-meta-token");
    const message = JSON.parse(String(init?.body));
    assert.equal(message.to, "9647701234567");
    assert.equal(message.messaging_product, "whatsapp");
    assert.deepEqual(message.template, {
      name: "city_center_verification", language: { code: "ar" }, components: [
        { type: "body", parameters: [{ type: "text", text: "031415" }] },
        { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: "031415" }] },
      ],
    });
    return Response.json({ messages: [{ id: "wamid.fixture" }] });
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {});
});

Deno.test("modified, stale and malformed auth hook requests never send a message", async () => {
  const fail = () => { throw new Error("Unexpected attempt to send"); };
  const badSignature = await sendWhatsAppCode(hookRequest({ body: "{}", signedBody: payload }), env, fail);
  assert.equal(badSignature.status, 403);
  const stale = await sendWhatsAppCode(hookRequest({ timestamp: new Date(Date.now() - 600_000) }), env, fail);
  assert.equal(stale.status, 403);
  const badNumber = await sendWhatsAppCode(hookRequest({ body: payload.replace("964", "999") }), env, fail);
  assert.equal(badNumber.status, 400);
  const unsigned = new Request("https://staging-fixture.invalid/hook", { method: "POST", body: payload });
  assert.equal((await sendWhatsAppCode(unsigned, env, fail)).status, 403);
});

Deno.test("an unsuccessful or unrecognized Meta response does not confirm delivery to Supabase", async () => {
  const rejected = await sendWhatsAppCode(hookRequest(), env,
    async () => Response.json({ error: { message: "Provider fixture" } }, { status: 400 }));
  assert.equal(rejected.status, 502);
  const missingMessage = await sendWhatsAppCode(hookRequest(), env, async () => Response.json({}));
  assert.equal(missingMessage.status, 502);
});
