import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { ComplaintError, staffComplaintAction } from "../_shared/customer-complaints.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SECRET_KEYS = (() => {
  try {
    return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}");
  } catch {
    return {};
  }
})();
const SERVICE_KEY =
  SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const OFFLINE_AFTER_SECONDS = 20;
const HEALTH_REQUEST_TIMEOUT_MS = 4_000;
const HEALTH_RETRY_DELAY_MS = 200;
const RETRYABLE_STATUSES = new Set([408, 425, 429, 502, 503, 504]);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, content-type, x-client-info, apikey",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: cors });

class TemporarilyUnavailable extends Error {}
function requireAvailable(response: Response) {
  if (!response.ok) throw new TemporarilyUnavailable("The server is temporarily unavailable. Retry the same submission.");
}
function isTransientOperation(operation: { response: Response; body: any }) {
  return operation.response.status >= 500 || [408, 425, 429].includes(operation.response.status) ||
    ["40001", "40P01", "55P03", "57014", "53300"].includes(operation.body?.code);
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(value: string) {
  return bytesToHex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
}
async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_"))
    headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}
async function session(req: Request) {
  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const sessionResponse = await rest(
    `cc_sessions?select=user_id,expires_at&token_hash=eq.${tokenHash}&expires_at=gt.${encodeURIComponent(new Date().toISOString())}&limit=1`,
  );
  requireAvailable(sessionResponse);
  const sessions = await sessionResponse.json();
  if (!Array.isArray(sessions) || !sessions.length || !sessions[0].user_id)
    return null;
  const userResponse = await rest(
    `cc_users?select=id,username,full_name,role,branch,active&id=eq.${encodeURIComponent(sessions[0].user_id)}&limit=1`,
  );
  requireAvailable(userResponse);
  const users = await userResponse.json();
  const user = Array.isArray(users) && users.length ? users[0] : null;
  return user && user.active ? user : null;
}
async function rpc(name: string, args: Record<string, unknown>) {
  const response = await rest(`rpc/${name}`, {
    method: "POST",
    body: JSON.stringify(args),
  });
  let body: any = null;
  try {
    body = await response.json();
  } catch {
    body = { error: await response.text() };
  }
  return { response, body };
}
async function reliableHealthRead(path: string) {
  let lastResponse: Response | null = null;
  let lastError: unknown = new Error("Device health request did not run");
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      HEALTH_REQUEST_TIMEOUT_MS,
    );
    try {
      const response = await rest(path, { signal: controller.signal });
      lastResponse = response;
      if (!RETRYABLE_STATUSES.has(response.status) || attempt === 1)
        return response;
      lastError = new Error(
        `Transient device health response (${response.status})`,
      );
    } catch (error) {
      lastError = error;
      if (attempt === 1) throw error;
    } finally {
      clearTimeout(timeout);
    }
    await new Promise((resolve) => setTimeout(resolve, HEALTH_RETRY_DELAY_MS));
  }
  if (lastResponse) return lastResponse;
  throw lastError;
}
async function branchDeviceOnline(branch: string) {
  try {
    const heartbeat = await reliableHealthRead(
      `cc_branch_device_heartbeats?select=last_seen_at&branch=eq.${encodeURIComponent(branch)}&limit=1`,
    );
    if (!heartbeat.ok) return null;
    const rows = await heartbeat.json();
    if (!Array.isArray(rows) || !rows.length) return false;
    const seenAt = Date.parse(rows[0]?.last_seen_at || "");
    return (
      Number.isFinite(seenAt) &&
      seenAt >= Date.now() - OFFLINE_AFTER_SECONDS * 1000
    );
  } catch (error) {
    console.error("Could not verify branch device health", error);
    return null;
  }
}

async function currentOrderState(orderId: string) {
  const projection = await rpc("cc_order_projection_one_v1", {
    p_order_id: orderId,
  });
  if (!projection.response.ok || !projection.body)
    return { order: null, updatedAt: null };
  const metadataResponse = await rest(
    `cc_orders?select=updated_at&order_id=eq.${encodeURIComponent(orderId)}&limit=1`,
  );
  const metadataRows = metadataResponse.ok
    ? await metadataResponse.json().catch(() => [])
    : [];
  return {
    order: projection.body,
    updatedAt: Array.isArray(metadataRows) && metadataRows.length
      ? metadataRows[0]?.updated_at || null
      : null,
  };
}

// Resolve only the authenticated submitter's immutable create/change identity.
// Mutable updated_by fields cannot establish ownership after branch acceptance.
async function submissionRecord(kind: string, requestId: string, userId: string) {
  const route = kind === "create"
    ? `cc_order_events?select=order_id&event_key=eq.${encodeURIComponent("create:" + requestId)}&actor_user_id=eq.${encodeURIComponent(userId)}&limit=1`
    : `cc_order_changes?select=order_id,status&idempotency_key=eq.${encodeURIComponent(requestId)}&submitted_by_user_id=eq.${encodeURIComponent(userId)}&limit=1`;
  const response = await rest(route);
  requireAvailable(response);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new TemporarilyUnavailable("Could not verify the submission.");
  return rows[0] || null;
}

const DEFAULT_ORDER_REJECTION_REASONS = [
  { id: "branch-unavailable", name: "Branch unavailable", nameAr: "الفرع غير متاح", active: true },
  { id: "item-unavailable", name: "Item unavailable", nameAr: "المادة غير متوفرة", active: true },
  { id: "wrong-address", name: "Wrong address", nameAr: "العنوان غير صحيح", active: true },
  { id: "duplicate-order", name: "Duplicate order", nameAr: "طلب مكرر", active: true },
];
const DEFAULT_FAILED_DELIVERY_REASONS = [
  { id: "customer-unreachable", name: "Customer unreachable", nameAr: "تعذر الوصول إلى الزبون", active: true },
  { id: "wrong-address", name: "Wrong or incomplete address", nameAr: "العنوان غير صحيح أو غير مكتمل", active: true },
  { id: "customer-refused", name: "Customer refused delivery", nameAr: "رفض الزبون استلام الطلب", active: true },
  { id: "driver-issue", name: "Driver could not complete delivery", nameAr: "تعذر على السائق إكمال التوصيل", active: true },
  { id: "unsafe-location", name: "Unsafe delivery location", nameAr: "موقع التوصيل غير آمن", active: true },
];
const DEFAULT_MODIFICATION_REJECTION_REASONS = [
  { id: "item-unavailable", name: "Requested item is unavailable", nameAr: "المادة المطلوبة غير متوفرة", active: true },
  { id: "modifier-unavailable", name: "Requested modifier is unavailable", nameAr: "الإضافة المطلوبة غير متوفرة", active: true },
  { id: "preparation-started", name: "Preparation already started", nameAr: "بدأ تحضير الطلب بالفعل", active: true },
  { id: "branch-cannot-apply", name: "Branch cannot apply this change", nameAr: "لا يستطيع الفرع تنفيذ هذا التعديل", active: true },
];

type OutcomeReasonKind = "orderRejectionReasons" | "failedDeliveryReasons" | "modificationRejectionReasons";

async function currentOutcomeReasons(kind: OutcomeReasonKind) {
  const response = await rest("cc_live_state?select=value&key=eq.cc6_layout&limit=1");
  if (!response.ok) throw new Error("Could not load the configured branch outcome reasons");
  const rows = await response.json();
  const configured = Array.isArray(rows) && rows[0]?.value && Array.isArray(rows[0].value[kind])
    ? rows[0].value[kind]
    : null;
  const defaults = kind === "orderRejectionReasons"
    ? DEFAULT_ORDER_REJECTION_REASONS
    : kind === "failedDeliveryReasons"
    ? DEFAULT_FAILED_DELIVERY_REASONS
    : DEFAULT_MODIFICATION_REJECTION_REASONS;
  return (configured || defaults).filter((item: any) =>
    item && item.active !== false && String(item.id || "").trim() &&
    String(item.name || item.nameAr || "").trim()
  );
}

async function validateOutcomeReason(
  kind: OutcomeReasonKind,
  reasonId: string,
  submittedLabel: string,
) {
  const reasons = await currentOutcomeReasons(kind);
  const item = reasons.find((candidate: any) => String(candidate.id) === reasonId);
  if (!item) return null;
  const labels = [String(item.name || "").trim(), String(item.nameAr || "").trim()].filter(Boolean);
  return labels.includes(submittedLabel) ? submittedLabel : labels[0] || null;
}

function conflictCode(message: string) {
  const value = String(message || "").toLowerCase();
  if (
    value.includes("pending order change") ||
    value.includes("previous modification") ||
    value.includes("branch approval") ||
    value.includes("branch acknowledgement")
  )
    return "PENDING_BRANCH_EVENT";
  if (value.includes("status conflict")) return "ORDER_STATUS_CHANGED";
  if (value.includes("idempotency key")) return "IDEMPOTENCY_CONFLICT";
  if (value.includes("content") || value.includes("version"))
    return "ORDER_CONTENT_CHANGED";
  return "ORDER_STATE_CONFLICT";
}

function normalizedOrderAction(
  role: string,
  requestedAction: string,
  targetStatus: string,
) {
  const explicit = String(requestedAction || "").trim().toLowerCase();
  if (explicit) {
    if (explicit === "cancel")
      return role === "Admin" ? "admin_cancel" : role === "Call Center Agent" ? "agent_cancel" : "";
    if (explicit === "fail_delivery" || explicit === "failed") return "fail";
    return explicit;
  }
  const target = String(targetStatus || "").trim().toLowerCase();
  if (target === "accepted") return "accept";
  if (target === "dispatched") return "dispatch";
  if (target === "delivered") return "deliver";
  if (target === "failed") return "fail";
  if (target === "cancelled") {
    if (role === "Branch Manager") return "reject";
    if (role === "Call Center Agent") return "agent_cancel";
    if (role === "Admin") return "admin_cancel";
  }
  return "";
}

function orderActionHttpStatus(code: string) {
  if (code === "ORDER_NOT_FOUND") return 404;
  if (code === "ACTION_FORBIDDEN" || code === "ORDER_BRANCH_MISMATCH") return 403;
  if (code === "REASON_REQUIRED") return 400;
  if (code === "ACTION_IN_PROGRESS") return 503;
  return 409;
}

async function legacyOrderActionId(
  userId: string,
  orderId: string,
  action: string,
  observedStatus: string,
  expectedContentVersion: number,
  reasonId: string,
  reason: string,
  details: string,
) {
  const strict = ["accept", "reject", "dispatch", "deliver", "fail"].includes(action);
  const semanticRequest = JSON.stringify([
    userId,
    orderId,
    action,
    strict ? observedStatus : null,
    strict ? expectedContentVersion : null,
    reasonId,
    reason,
    details,
  ]);
  return `legacy:${await sha256Hex(semanticRequest)}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const user = await session(req);
    if (!user) return json({ error: "Unauthorized" }, 401);

    const path =
      new URL(req.url).pathname.split("/").filter(Boolean).pop() || "";
    const body = await req.json().catch(() => ({}));
    const actor = user.full_name || user.username || user.role;

    if (["complaints-count", "complaints-list", "complaints-claim", "complaints-resolve", "complaints-photo"].includes(path)) {
      try {
        return json(await staffComplaintAction(rest, path, body, { id: user.id, role: user.role, label: actor }));
      } catch (error) {
        if (error instanceof ComplaintError) return json({ error: error.message }, error.status);
        throw error;
      }
    }

    if (path === "submission") {
      if (!["Call Center Agent", "Admin"].includes(user.role))
        return json({ error: "Call Center permission required" }, 403);
      const kind = String(body.kind || ""), requestId = String(body.requestId || "");
      if (!["create", "edit"].includes(kind) || !/^[a-zA-Z0-9_:.-]{1,120}$/.test(requestId))
        return json({ error: "Invalid submission identity" }, 400);
      const record = await submissionRecord(kind, requestId, user.id);
      if (!record) return json({ found: false }, 200);
      const current = await currentOrderState(record.order_id);
      if (!current.order) throw new TemporarilyUnavailable("The saved submission could not be loaded. Retry the same submission.");
      return json({ found: true, ...current, changeStatus: record.status || null }, 200);
    }

    if (path === "current") {
      if (!['Branch Manager', 'Call Center Agent', 'Admin'].includes(user.role))
        return json({ error: "Order permission required" }, 403);
      const orderId = String(body.orderId || "").trim();
      if (!orderId) return json({ error: "Order ID is required" }, 400);
      const current = await currentOrderState(orderId);
      if (!current.order) return json({ error: "Order not found" }, 404);
      if (
        user.role === "Branch Manager" &&
        String(current.order.branch || "") !== String(user.branch || "")
      )
        return json({ error: "Order belongs to another branch" }, 403);
      return json(
        { order: current.order, updatedAt: current.updatedAt },
        200,
      );
    }

    if (path === "create") {
      if (!["Call Center Agent", "Admin"].includes(user.role))
        return json({ error: "Call Center permission required" }, 403);
      const requestId = String(body.clientRequestId || "").trim();
      const incoming = body.order;
      if (
        !requestId ||
        !incoming ||
        typeof incoming !== "object" ||
        Array.isArray(incoming)
      )
        return json({ error: "Invalid order submission" }, 400);
      // A committed create must remain replayable even if device health changed.
      const existingResponse = await rest(`cc_orders?select=order_id&create_idempotency_key=eq.${encodeURIComponent(requestId)}&limit=1`);
      requireAvailable(existingResponse);
      const existingRows = await existingResponse.json();
      if (!Array.isArray(existingRows)) throw new TemporarilyUnavailable("Could not verify the submission.");
      if (existingRows.length && !await submissionRecord("create", requestId, user.id))
        return json({ error: "Submission identity is not available for this account" }, 409);
      const branch = String(incoming.branch || "").trim();
      if (!existingRows.length && incoming.deviceHealthAware === true && branch) {
        const deviceOnline = await branchDeviceOnline(branch);
        if (deviceOnline === null)
          return json(
            { error: "Unable to verify branch device health. Please retry." },
            503,
          );
        if (!deviceOnline)
          return json(
            {
              error: `${branch} Branch Device is OFFLINE. Choose another available branch.`,
            },
            409,
          );
      }
      const source = user.role === "Admin" ? "admin" : "call_center";
      const order = { ...incoming, source };
      const operation = await rpc("cc_create_order_v1", {
        p_client_request_id: requestId,
        p_order: order,
        p_actor: actor,
        p_actor_user_id: user.id,
        p_actor_role: user.role,
      });
      if (isTransientOperation(operation)) throw new TemporarilyUnavailable("Order confirmation is temporarily unavailable. Retry the same submission.");
      if (!operation.response.ok)
        return json(
          {
            error:
              operation.body?.message ||
              operation.body?.error ||
              "Could not create order",
          },
          409,
        );
      return json(operation.body, 200);
    }

    if (path === "edit") {
      if (!["Call Center Agent", "Admin"].includes(user.role))
        return json({ error: "Call Center permission required" }, 403);
      const orderId = String(body.orderId || "").trim();
      const expectedStatus = String(body.expectedStatus || "").toLowerCase();
      const expectedContentVersion = Math.max(
        1,
        Number.parseInt(String(body.expectedContentVersion || "1"), 10) || 1,
      );
      const changeMode = String(body.changeMode || "").toLowerCase();
      const snapshot = body.snapshot;
      const revision = body.revision;
      const idempotencyKey = String(
        body.idempotencyKey || revision?.eventId || revision?.id || "",
      ).trim();
      if (
        !orderId ||
        !["waiting", "accepted"].includes(expectedStatus) ||
        !["waiting", "revision", "note"].includes(changeMode) ||
        !snapshot ||
        typeof snapshot !== "object" ||
        Array.isArray(snapshot) ||
        !revision ||
        typeof revision !== "object" ||
        Array.isArray(revision) ||
        !idempotencyKey
      )
        return json({ error: "Invalid order edit" }, 400);
      const operation = await rpc("cc_submit_order_change_v1", {
        p_order_id: orderId,
        p_expected_status: expectedStatus,
        p_expected_content_version: expectedContentVersion,
        p_change_mode: changeMode,
        p_snapshot: snapshot,
        p_revision: revision,
        p_idempotency_key: idempotencyKey,
        p_actor: actor,
        p_actor_user_id: user.id,
        p_actor_role: user.role,
      });
      if (isTransientOperation(operation)) throw new TemporarilyUnavailable("Change confirmation is temporarily unavailable. Retry the same submission.");
      if (!operation.response.ok) {
        const current = await currentOrderState(orderId);
        const message =
          operation.body?.message ||
          operation.body?.error ||
          "Could not edit order";
        return json(
          {
            error: message,
            code: conflictCode(message),
            currentOrder: current.order,
            updatedAt: current.updatedAt,
          },
          409,
        );
      }
      return json(operation.body, 200);
    }

    if (path === "action" || path === "status") {
      if (!["Branch Manager", "Call Center Agent", "Admin"].includes(user.role))
        return json({ error: "Order permission required" }, 403);
      const legacyStatusRequest = path === "status";
      const orderId = String(body.orderId || "").trim();
      const observedStatus = String(body.observedStatus || body.expectedStatus || "").trim().toLowerCase();
      const expectedContentVersion = Math.max(
        1,
        Number.parseInt(String(body.expectedContentVersion || "1"), 10) || 1,
      );
      const newStatus = String(body.newStatus || "").toLowerCase();
      const action = normalizedOrderAction(user.role, String(body.action || ""), newStatus);
      if (!orderId || !action)
        return json({ error: "Invalid order action" }, 400);
      if (!legacyStatusRequest && !String(body.commandId || body.requestId || body.idempotencyKey || "").trim())
        return json({ error: "Order action ID is required" }, 400);
      let reason = String(body.reason || body.cancelReason || "").trim();
      let details = String(
        body.details || body.cancelDetails || body.rejectionReason || "",
      ).trim();
      const reasonId = String(body.reasonId || "").trim();
      if (user.role === "Branch Manager" && action === "reject") {
        if (!reasonId)
          return json({ error: "Select an order rejection reason" }, 400);
        const validated = await validateOutcomeReason("orderRejectionReasons", reasonId, reason);
        if (!validated)
          return json({ error: "The selected order rejection reason is invalid or disabled" }, 400);
        reason = validated;
        details = "";
      }
      if (user.role === "Branch Manager" && action === "fail") {
        if (!reasonId)
          return json({ error: "Select a failed-delivery reason" }, 400);
        const validated = await validateOutcomeReason("failedDeliveryReasons", reasonId, reason);
        if (!validated)
          return json({ error: "The selected failed-delivery reason is invalid or disabled" }, 400);
        reason = validated;
        details = "";
      }
      if (["reject", "agent_cancel", "admin_cancel"].includes(action) && !reason)
        return json({ error: "Cancellation reason is required" }, 400);
      if (action === "fail" && !reason)
        return json(
          { error: "Failed delivery reason is required" },
          400,
        );

      const requestId = legacyStatusRequest
        ? await legacyOrderActionId(
          String(user.id || ""),
          orderId,
          action,
          observedStatus,
          expectedContentVersion,
          reasonId,
          reason,
          details,
        )
        : String(body.commandId || body.requestId || body.idempotencyKey || "").trim();
      const operation = await rpc("cc_execute_order_action_v1", {
        p_request_id: requestId,
        p_order_id: orderId,
        p_action: action,
        p_observed_status: observedStatus || null,
        p_expected_content_version: expectedContentVersion,
        p_actor: actor,
        p_actor_user_id: user.id,
        p_actor_role: user.role,
        p_actor_branch: user.role === "Branch Manager" ? user.branch || null : null,
        p_reason_id: reasonId || null,
        p_reason: reason || null,
        p_details: details || null,
      });
      if (!operation.response.ok) {
        const current = await currentOrderState(orderId);
        const message =
          operation.body?.message ||
          operation.body?.error ||
          "Could not update order status";
        const code = conflictCode(message);
        const upstreamStatus = operation.response.status;
        if (RETRYABLE_STATUSES.has(upstreamStatus) || upstreamStatus >= 500) {
          return json(
            {
              error: message,
              code: "ACTION_BACKEND_UNAVAILABLE",
              retryable: true,
              commandId: requestId,
              requestId,
            },
            upstreamStatus,
          );
        }
        const authorizedCurrent = user.role !== "Branch Manager" ||
          String(current.order?.branch || "") === String(user.branch || "");
        const includeCurrent = authorizedCurrent &&
          !(legacyStatusRequest && code === "ORDER_CONTENT_CHANGED");
        return json(
          {
            error: message,
            code,
            ...(includeCurrent ? { currentOrder: current.order } : {}),
            updatedAt: current.updatedAt,
          },
          409,
        );
      }
      if (operation.body?.ok !== true) {
        const message = operation.body?.message || "Order action was not accepted";
        const code = String(operation.body?.code || "ORDER_STATE_CONFLICT");
        const failure = { ...operation.body, error: message };
        if (code === "ACTION_FORBIDDEN" || code === "ORDER_BRANCH_MISMATCH") {
          delete failure.currentOrder;
          delete failure.order;
        }
        // Installed v5.58 devices blindly retry a 409 that contains currentOrder.
        // Withhold only that field for stale legacy strict actions so they refresh
        // and require another explicit operator press. New /action clients receive
        // the canonical order and never auto-retry a version conflict.
        if (legacyStatusRequest && code === "ORDER_CONTENT_CHANGED") {
          delete failure.currentOrder;
          delete failure.order;
        }
        return json(
          failure,
          orderActionHttpStatus(code),
        );
      }
      return json(operation.body, 200);
    }

    if (path === "acknowledge") {
      if (!["Branch Manager", "Admin"].includes(user.role))
        return json({ error: "Branch permission required" }, 403);
      const orderId = String(body.orderId || "").trim();
      const eventKind = String(body.eventKind || "").trim();
      const eventId = String(body.eventId || "").trim();
      const decision = String(body.decision || "approve").trim().toLowerCase();
      const reasonId = String(body.reasonId || "").trim();
      let reason = String(body.reason || "").trim();
      const actorBranch =
        user.role === "Branch Manager"
          ? String(user.branch || "")
          : String(body.branch || "");
      if (
        !orderId ||
        !eventId ||
        !["revision", "note", "cancel"].includes(eventKind) ||
        !["approve", "reject"].includes(decision) ||
        (eventKind !== "revision" && decision !== "approve") ||
        !actorBranch
      ) {
        return json({ error: "Invalid acknowledgement request" }, 400);
      }
      if (eventKind === "revision" && decision === "reject") {
        if (!reasonId)
          return json({ error: "Select a modification rejection reason" }, 400);
        const validated = await validateOutcomeReason("modificationRejectionReasons", reasonId, reason);
        if (!validated)
          return json({ error: "The selected modification rejection reason is invalid or disabled" }, 400);
        reason = validated;
      }
      const operation = eventKind === "cancel"
        ? await rpc("cc_ack_order_notice_v1", {
          p_order_id: orderId,
          p_event_kind: eventKind,
          p_event_id: eventId,
          p_actor: actor,
          p_actor_branch: actorBranch,
          p_actor_user_id: user.id,
          p_actor_role: user.role,
        })
        : await rpc("cc_resolve_order_change_v1", {
          p_order_id: orderId,
          p_event_kind: eventKind,
          p_change_id: eventId,
          p_decision: decision,
          p_reason_id: decision === "reject" ? reasonId : null,
          p_reason: decision === "reject" ? reason : null,
          p_actor: actor,
          p_actor_branch: actorBranch,
          p_actor_user_id: user.id,
          p_actor_role: user.role,
        });
      if (!operation.response.ok)
        return json(
          {
            error:
              operation.body?.message ||
              operation.body?.error ||
              "Could not acknowledge order event",
          },
          409,
        );
      return json(operation.body, 200);
    }

    if (path === "claim-print-jobs") {
      if (!["Branch Manager", "Admin"].includes(user.role))
        return json({ error: "Branch permission required" }, 403);
      const branch = user.role === "Branch Manager"
        ? String(user.branch || "").trim()
        : String(body.branch || "").trim();
      const deviceId = String(body.deviceId || "").trim();
      const limit = Math.max(
        1,
        Math.min(10, Number.parseInt(String(body.limit || "1"), 10) || 1),
      );
      if (!branch || !deviceId)
        return json({ error: "Branch and device ID are required" }, 400);
      const operation = await rpc("cc_claim_print_jobs_v1", {
        p_branch: branch,
        p_device_id: deviceId,
        p_limit: limit,
      });
      if (!operation.response.ok)
        return json(
          { error: operation.body?.message || operation.body?.error || "Could not claim print jobs" },
          409,
        );
      const review = await rest(`cc_print_jobs?select=job_id&branch=eq.${encodeURIComponent(branch)}&status=eq.uncertain&limit=1`);
      const reviewRows = review.ok ? await review.json() : [];
      return json({ jobs: Array.isArray(operation.body) ? operation.body : [], reviewRequired: Array.isArray(reviewRows) && reviewRows.length > 0 }, 200);
    }

    if (path === "request-manual-print") {
      if (!["Branch Manager", "Admin"].includes(user.role)) return json({ error: "Branch permission required" }, 403);
      const branch=String(user.role==="Branch Manager"?user.branch:body.branch||"").trim();
      if (!branch) return json({error:"Branch required"},400);
      const result=await rpc("cc_request_manual_print_v1",{p_branch:branch,p_order_id:String(body.orderId||""),p_request_id:String(body.requestId||""),p_actor_user_id:user.id,p_actor_label:user.full_name||user.username});
      return json(result.response.ok?result.body:{error:result.body?.message||"Could not request receipt"},result.response.ok?200:409);
    }
    if (path === "review-print-job" || path === "complete-print-job-v2") {
      if (!["Branch Manager", "Admin"].includes(user.role)) return json({ error: "Branch permission required" }, 403);
      const branch = String(user.role === "Branch Manager" ? user.branch : body.branch || "").trim();
      if (!branch) return json({ error: "Branch is required" }, 400);
      const jobId = String(body.jobId || ""), attempt = Number(body.attempt || 0);
      const isReview = path === "review-print-job";
      if ((!isReview || jobId) && (!jobId || !Number.isInteger(attempt) || attempt < 1)) return json({ error: "Print attempt is required" }, 400);
      const operation = await rpc(isReview ? "cc_review_print_job_v1" : "cc_complete_print_job_v2", isReview ? {
        p_branch: branch, p_job_id: jobId, p_attempt: attempt, p_decision: String(body.decision || ""),
        p_actor_user_id: user.id, p_actor_label: user.full_name || user.username,
      } : {
        p_job_id: jobId, p_branch: branch, p_device_id: String(body.deviceId || ""), p_attempt: attempt,
        p_outcome: String(body.outcome || ""), p_error: String(body.error || "").slice(0,1000),
      });
      if (!operation.response.ok) return json({ error: operation.body?.message || "Print result could not be saved" }, 409);
      return json(isReview && !jobId ? { jobs: operation.body } : operation.body);
    }

    if (path === "complete-print-job") {
      if (!["Branch Manager", "Admin"].includes(user.role))
        return json({ error: "Branch permission required" }, 403);
      const branch = user.role === "Branch Manager"
        ? String(user.branch || "").trim()
        : String(body.branch || "").trim();
      const deviceId = String(body.deviceId || "").trim();
      const jobId = String(body.jobId || "").trim();
      if (!branch || !deviceId || !jobId || typeof body.success !== "boolean")
        return json({ error: "Invalid print completion request" }, 400);
      const operation = await rpc("cc_complete_print_job_v1", {
        p_job_id: jobId,
        p_branch: branch,
        p_device_id: deviceId,
        p_success: body.success,
        p_error: body.success ? null : String(body.error || "Print failed"),
      });
      if (!operation.response.ok)
        return json(
          { error: operation.body?.message || operation.body?.error || "Could not complete print job" },
          409,
        );
      return json(operation.body, 200);
    }

    return json({ error: "Not found" }, 404);
  } catch (error) {
    if (error instanceof TemporarilyUnavailable)
      return json({ error: error.message, code: "TEMPORARILY_UNAVAILABLE" }, 503);
    console.error(error);
    return json(
      { error: error instanceof Error ? error.message : String(error) },
      500,
    );
  }
});
