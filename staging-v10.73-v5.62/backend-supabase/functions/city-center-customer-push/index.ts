import webPush from "npm:web-push@3.6.7";
import { supportedCustomerPushEndpoint } from "../_shared/customer-web-push.ts";

const serviceUrl = Deno.env.get("SUPABASE_URL");
const serviceKey = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const workerSecret = Deno.env.get("CUSTOMER_PUSH_WORKER_KEY");
const publicVapidKey = Deno.env.get("CUSTOMER_PUSH_PUBLIC_KEY");
const privateVapidKey = Deno.env.get("CUSTOMER_PUSH_PRIVATE_KEY");
const subject = Deno.env.get("CUSTOMER_PUSH_SUBJECT");

const statuses: Record<string, string> = {
  accepted: "تم قبول طلبك",
  dispatched: "طلبك في الطريق",
  delivered: "تم توصيل طلبك",
  failed: "تعذّر توصيل طلبك",
  cancelled: "تم إلغاء طلبك",
  waiting: "طلبك بانتظار قبول الفرع",
};

interface Job {
  id: string;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  order_id: string;
  order_status: string;
  attempts: number;
}

async function rpc(name: string, body: object) {
  const headers: Record<string, string> = { apikey: serviceKey, "content-type": "application/json" };
  if (!serviceKey.startsWith("sb_secret_")) headers.Authorization = `Bearer ${serviceKey}`;
  return await fetch(`${serviceUrl}/rest/v1/rpc/${name}`, {
    method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  });
}

async function deliver(job: Job) {
  const endpoint = supportedCustomerPushEndpoint(job.endpoint);
  const title = statuses[job.order_status];
  const order = /^[a-z0-9][a-z0-9_-]{0,39}$/i.test(job.order_id) ? job.order_id : "";
  let outcome = "discarded";
  if (endpoint && title && order) {
    try {
      await webPush.sendNotification({ endpoint, keys: { p256dh: job.p256dh, auth: job.auth_key } },
        JSON.stringify({ title, body: "اضغط لمتابعة حالة الطلب", path: "/orders/" + order, tag: "cc-order-" + order }),
        { vapidDetails: { subject: subject!, publicKey: publicVapidKey!, privateKey: privateVapidKey! },
          TTL: 600, timeout: 5000, urgency: "normal" });
      outcome = "delivered";
    } catch (error) {
      const status = Number((error as { statusCode?: number }).statusCode || 0);
      outcome = [404, 410].includes(status) ? "expired-device" : "retry";
    }
  }
  const result = await rpc("cc_finish_customer_push_v1", { p_id: job.id, p_attempt: job.attempts, p_outcome: outcome });
  if (!result.ok) throw new Error("Could not record delivery status");
}

Deno.serve(async (request) => {
  if (request.method !== "POST" || !workerSecret ||
      request.headers.get("x-city-center-worker") !== workerSecret) return new Response(null, { status: 401 });
  if (!serviceUrl || !serviceKey || !subject || !publicVapidKey || !privateVapidKey) return new Response(null, { status: 503 });
  try {
    const response = await rpc("cc_claim_customer_push_v1", {});
    if (!response.ok) return new Response(null, { status: 503 });
    const jobs: Job[] = await response.json();
    let failed = false;
    for (let start = 0; start < jobs.length; start += 6) {
      const batch = await Promise.allSettled(jobs.slice(start, start + 6).map(deliver));
      failed ||= batch.some((result) => result.status === "rejected");
    }
    return new Response(null, { status: failed ? 503 : 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
});
