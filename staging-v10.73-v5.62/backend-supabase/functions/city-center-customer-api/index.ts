import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { ComplaintError, submitComplaint } from "../_shared/customer-complaints.ts";
import { customerPushKeys, supportedCustomerPushEndpoint } from "../_shared/customer-web-push.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const CUSTOMER_CHANNEL = "customer_web";
const SECRET_KEYS = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}") } catch { return {} } })();
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });

function b64url(value: string) {
  let s = value.replaceAll("-", "+").replaceAll("_", "/");
  while (s.length % 4) s += "=";
  return atob(s);
}
function claims(req: Request) {
  const auth = req.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  try {
    const payload = JSON.parse(b64url(token.split(".")[1] || ""));
    if (!payload?.sub) return null;
    return { uid: String(payload.sub), phone: String(payload.phone || ""), payload, token };
  } catch {
    return null;
  }
}
function cleanText(value: unknown, max = 200) { return String(value ?? "").trim().slice(0, max); }
function normalizedPhone(value: unknown) {
  const display = cleanText(value, 40);
  const digits = display.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) throw new Error("A valid phone number is required");
  let e164 = digits;
  if (e164.startsWith("00964")) e164 = e164.slice(2);
  else if (e164.startsWith("0")) e164 = `964${e164.slice(1)}`;
  else if (!e164.startsWith("964")) e164 = `964${e164}`;
  return { display, digits: e164, e164: `+${e164}` };
}
function num(value: unknown, fallback = 0) { const n = Number(value); return Number.isFinite(n) ? n : fallback; }
function round250(value: number) { return Math.round(value / 250) * 250; }

async function rest(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  if (!SERVICE_KEY.startsWith("sb_secret_")) headers.set("Authorization", `Bearer ${SERVICE_KEY}`);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers });
}
async function readRows(path: string) {
  const response = await rest(path);
  if (!response.ok) throw new Error(`Database read failed (${response.status})`);
  const body = await response.json();
  return Array.isArray(body) ? body : [];
}
async function rpc(name: string, args: any) {
  const response = await rest(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
  let body: any = null;
  try { body = await response.json() } catch { body = { error: await response.text() } }
  return { response, body };
}

async function ensureCustomer(auth: any) {
  const byAccount = `cc_customers_core?select=*&auth_user_id=eq.${encodeURIComponent(auth.uid)}&limit=1`;
  const byUid = await readRows(byAccount);
  if (byUid.length) return byUid[0];

  const verifiedPhone = cleanText(auth.phone, 40);
  if (!verifiedPhone) throw new Error("تحقّق من رقم واتساب أولاً لإكمال التسجيل.");
  const phone = normalizedPhone(verifiedPhone);

  let existing: any[] = [];
  existing = await readRows(`cc_customers_core?select=*&phone_e164=eq.${encodeURIComponent(phone.e164)}&limit=1`);
  if (!existing.length) existing = await readRows(`cc_customers_core?select=*&normalized_phone=eq.${encodeURIComponent(phone.digits)}&limit=1`);
  if (!existing.length) existing = await readRows(`cc_customers_core?select=*&phone=eq.${encodeURIComponent(phone.display)}&limit=1`);

  if (existing.length) {
    const row = existing[0];
    if (row.auth_user_id && row.auth_user_id !== auth.uid) throw new Error("This phone is linked to another customer account");
    if (row.auth_user_id === auth.uid) return row;
    const response = await rest(`cc_customers_core?id=eq.${encodeURIComponent(row.id)}&auth_user_id=is.null`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ auth_user_id: auth.uid, phone_e164: phone.e164, normalized_phone: phone.digits, updated_at: new Date().toISOString() }),
    });
    if (!response.ok) throw new Error("Could not link customer profile");
    const rows = await response.json();
    const linked = rows[0] || (await readRows(byAccount))[0];
    if (!linked) throw new Error("تعذّر ربط حساب الزبون. حاول مرة أخرى.");
    return linked;
  }

  const response = await rest("cc_customers_core", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      normalized_phone: phone.digits,
      phone: phone.display,
      phone_e164: phone.e164,
      auth_user_id: auth.uid,
      first_name: "",
      last_name: "",
      legacy_present: false,
      legacy_payload: {
        source: "customer_web",
        accountBootstrap: "verified_phone",
        phoneVerified: true,
      },
    }),
  });
  if (response.status === 409) {
    const linked = (await readRows(byAccount))[0];
    if (linked) return linked;
  }
  if (!response.ok) throw new Error("Could not create customer profile");
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length) throw new Error("Customer profile was not created");
  return rows[0];
}
function publicCustomer(c: any) {
  return {
    id: c.id,
    phone: c.phone_e164 || c.phone || "",
    firstName: c.first_name || "",
    lastName: c.last_name || "",
    vip: Boolean(c.vip),
    canOrder: !Boolean(c.blacklist),
    birthDate: c.website_birth_date ?? null,
    gender: c.website_gender ?? null,
    contactEmail: c.website_contact_email ?? null,
  };
}
function publicAddress(a: any) {
  return {
    id: a.id,
    label: a.label || "",
    city: a.city || "Baghdad",
    area: a.area || "",
    street: a.street || "",
    details: a.details || "",
    latitude: a.latitude ?? null,
    longitude: a.longitude ?? null,
    hasMapPin: a.location_source === "customer_web_boundary",
    sortOrder: Number(a.sort_order || 0),
  };
}
function addressFingerprint(a: any) {
  return [a?.label, a?.area, a?.street, a?.details]
    .map(value => cleanText(value, 400).toLocaleLowerCase())
    .join("|");
}
function uniquePublicAddresses(rows: any[]) {
  const seen = new Set<string>();
  return rows.filter(address => {
    const fingerprint = addressFingerprint(address);
    if (seen.has(fingerprint)) return false;
    seen.add(fingerprint);
    return true;
  });
}
async function addressesFor(customerId: string) {
  const rows = await readRows(`cc_customer_addresses_core?select=id,label,city,area,street,details,latitude,longitude,location_source,sort_order&customer_id=eq.${encodeURIComponent(customerId)}&is_active=eq.true&order=sort_order.asc,created_at.asc`);
  return uniquePublicAddresses(rows.map(publicAddress));
}

function deliveryPin(data: { latitude?: unknown; longitude?: unknown }) {
  const { latitude, longitude } = data;
  if (typeof latitude !== "number" || typeof longitude !== "number" || !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) || Math.abs(latitude) > 85 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

async function lookupDeliveryLocation(pin: { latitude: number; longitude: number }) {
  const result = await rpc("cc_resolve_delivery_location_v1", {
    p_channel: CUSTOMER_CHANNEL, p_latitude: pin.latitude, p_longitude: pin.longitude,
  });
  if (!result.response.ok) throw new CustomerCreateError("Could not check the delivery map pin", 503);
  return result.body;
}

async function promotionFor(codeRaw: string, customerId: string, serviceType: string, subtotal: number) {
  const code = cleanText(codeRaw, 40).toUpperCase();
  if (!code) return { promotion: null, discount: 0, code: "" };

  const rows = await readRows(`cc_customer_promotions?select=*&code=eq.${encodeURIComponent(code)}&active=eq.true&limit=1`);
  if (!rows.length) throw new Error("Promo code is not valid");
  const promo = rows[0];
  const now = Date.now();
  if (promo.starts_at && Date.parse(promo.starts_at) > now) throw new Error("Promo code is not active yet");
  if (promo.ends_at && Date.parse(promo.ends_at) < now) throw new Error("Promo code has expired");
  if (promo.service_type !== "all" && promo.service_type !== serviceType) throw new Error("Promo code does not apply to this order type");
  if (subtotal < num(promo.min_order)) throw new Error(`Minimum order for this promo is ${num(promo.min_order).toLocaleString()} IQD`);

  if (promo.first_order_only) {
    const [normalizedPrior, legacyPrior] = await Promise.all([
      readRows(`cc_orders?select=order_id&customer_id=eq.${encodeURIComponent(customerId)}&status=neq.cancelled&limit=1`),
      readRows(`cc_orders_core?select=id&customer_id=eq.${encodeURIComponent(customerId)}&status=neq.cancelled&limit=1`),
    ]);
    if (normalizedPrior.length || legacyPrior.length) throw new Error("This promo is for the first order only");
  }

  let discount = promo.discount_type === "percent"
    ? subtotal * (num(promo.discount_value) / 100)
    : num(promo.discount_value);
  if (promo.max_discount != null) discount = Math.min(discount, num(promo.max_discount));
  discount = Math.max(0, Math.min(subtotal, discount));
  return { promotion: promo, discount, code };
}

async function rawQuote(customer: any, body: any) {
  const serviceType = body.serviceType === "pickup" ? "pickup" : "delivery";
  const items = Array.isArray(body.items) ? body.items : [];
  let quote: any;

  if (serviceType === "pickup") {
    const branchId = cleanText(body.branchId, 80);
    if (!branchId) throw new Error("Pickup branch is required");
    const out = await rpc("cc_quote_customer_channel_pickup_order_secure", {
      p_channel_code: CUSTOMER_CHANNEL,
      p_customer_id: customer.id,
      p_branch_id: branchId,
      p_items: items,
      p_now: new Date().toISOString(),
    });
    if (!out.response.ok) throw new Error(out.body?.message || out.body?.error || "Pickup order cannot be quoted");
    quote = out.body;
  } else {
    const addressId = cleanText(body.addressId, 80);
    if (!addressId) throw new Error("Delivery address is required");
    const deliveryWhen = body.deliveryWhen === "later" ? "later" : "now";
    const out = await rpc("cc_quote_customer_channel_order_secure", {
      p_channel_code: CUSTOMER_CHANNEL,
      p_customer_id: customer.id,
      p_address_id: addressId,
      p_items: items,
      p_delivery_when: deliveryWhen,
      p_scheduled_at: deliveryWhen === "later" ? (body.scheduledAt || null) : null,
    });
    if (!out.response.ok) throw new Error(out.body?.message || out.body?.error || "Delivery order cannot be quoted");
    quote = out.body;
  }

  const subtotal = num(quote.subtotal);
  const deliveryFee = num(quote.deliveryFee);
  const promo = await promotionFor(body.promoCode || "", customer.id, serviceType, subtotal);
  const rawTotal = Math.max(0, subtotal - promo.discount + deliveryFee);
  const finalTotal = round250(rawTotal);

  return {
    serviceType,
    quote,
    promo,
    subtotal,
    deliveryFee,
    discount: promo.discount,
    finalTotal,
  };
}

function publicQuote(x: any) {
  const q = x.quote || {};
  const route = q.route || {};
  return {
    serviceType: x.serviceType,
    items: q.items || [],
    addressId: q.addressId || null,
    branchId: q.branchId || route.branchId || null,
    branch: q.branch || route.branch || "",
    area: route.area || "",
    subtotal: x.subtotal,
    deliveryFee: x.deliveryFee,
    discount: x.discount,
    promoCode: x.promo.code || "",
    finalTotal: x.finalTotal,
    eta: Number(q.eta || route.eta || 0),
    providerId: q.providerId || route.providerId || null,
    providerCode: q.providerCode || route.providerCode || "",
    provider: q.provider || route.provider || "",
  };
}

class CustomerCreateError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
async function createOrder(customer: any, body: any, uid: string) {
  // Profile eligibility belongs to the create transaction, after replay lookup.
  const requestId = cleanText(body.clientRequestId, 120);
  if (!requestId) throw new Error("clientRequestId is required");

  const serviceType = body.serviceType === "pickup" ? "pickup" : "delivery";
  const deliveryWhen = body.deliveryWhen === "later" && serviceType === "delivery" ? "later" : "now";
  const scheduledAt = deliveryWhen === "later" ? (body.scheduledAt || null) : null;
  const reviewedPrice = body.expectedSubtotal !== undefined || body.expectedTotal !== undefined;
  if (reviewedPrice && [body.expectedSubtotal, body.expectedTotal].some(value =>
    typeof value !== "number" || !Number.isFinite(value) || value < 0
  )) throw new CustomerCreateError("Review the checkout total before sending.", 422);
  const method = reviewedPrice ? "cc_create_customer_channel_order_with_quote_v1" : "cc_create_customer_channel_order_v1";
  const out = await rpc(method, {
    p_auth_user_id: uid,
    p_channel_code: CUSTOMER_CHANNEL,
    p_client_request_id: requestId,
    p_service_type: serviceType,
    p_address_id: serviceType === "delivery" ? cleanText(body.addressId, 80) || null : null,
    p_branch_id: serviceType === "pickup" ? cleanText(body.branchId, 80) || null : null,
    p_items: Array.isArray(body.items) ? body.items : [],
    p_promo_code: cleanText(body.promoCode, 40),
    p_delivery_when: deliveryWhen,
    p_scheduled_at: scheduledAt,
    p_general_notes: cleanText(body.generalNotes, 1000),
    p_payment: "Cash",
    ...(reviewedPrice ? { p_expected_subtotal: body.expectedSubtotal, p_expected_total: body.expectedTotal } : {}),
  });
  if (!out.response.ok) {
    const message = out.body?.message || out.body?.error || "Order could not be created";
    const validation = out.body?.code === "P0001";
    throw new CustomerCreateError(message, validation ? (/already used/.test(message) ? 409 : 422) : 503);
  }

  const order = out.body?.order || {};
  const orderNo = Number(order.orderNo ?? order.id ?? 0) || null;
  return {
    created: out.body?.changed !== false,
    order: {
      orderNo,
      status: order.status || "waiting",
      source: order.source || "customer_web",
      serviceType,
      branch: order.branch || "",
      address: orderAddress(order.address, order.phone),
      items: confirmationItems(order.items),
      ...deliveryTracking(order.status || "waiting", order, order.stateUpdatedAt ?? order.createdAt),
      finalTotal: num(order.finalTotal),
      createdAt: order.createdAt || new Date().toISOString(),
      scheduledAt,
      promoCode: order.promoCode || "",
      discount: num(order.discount),
      provider: order.deliveryProvider || "",
    },
  };
}

function orderAddress(address: any, phone: unknown) {
  return {
    area: cleanText(address?.area),
    street: cleanText(address?.street),
    phone: cleanText(phone, 40),
  };
}

function confirmationItems(items: unknown) {
  if (!Array.isArray(items)) return undefined;
  return items.filter(item => item && typeof item === "object").map(item => {
    const modifiers = item.modifiers ?? item.modifiers_snapshot;
    return {
      sku: item.sku ?? item.itemSku,
      name: item.name ?? item.name_snapshot,
      qty: item.qty ?? item.quantity,
      note: item.note ?? item.itemNote ?? item.item_note,
      modifiers: Array.isArray(modifiers) ? modifiers
        .filter(option => option && (typeof option === "object" || typeof option === "string"))
        .map(option => typeof option === "string" ? option : {
          optionId: option.optionId ?? option.option_id,
          name: option.name ?? option.name_snapshot,
          quantity: option.quantity ?? option.qty,
        }) : [],
    };
  });
}

function expectedDeliveryAt(snapshot: Record<string, unknown>, eta: number | null, fallbackCreatedAt: unknown) {
  const parseTime = (value: unknown) => typeof value === "string" ? Date.parse(value) : NaN;
  const scheduled = snapshot.deliveryWhen === "later";
  const booking = typeof snapshot.scheduledAt === "string" ? snapshot.scheduledAt.trim() : "";
  const localBooking = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(booking);
  const booked = scheduled ? parseTime(localBooking ? booking.replace(" ", "T") + "+03:00" : booking) : NaN;
  if (Number.isFinite(booked)) return new Date(booked).toISOString();
  if (eta === null) return null;

  const created = parseTime(snapshot.createdAt);
  const anchors = [Number.isFinite(created) ? created : parseTime(fallbackCreatedAt)];
  if (!scheduled) anchors.push(parseTime(snapshot.branchReceivedAt), parseTime(snapshot.deliveryEstimateStartedAt));
  const start = Math.max(...anchors.filter(Number.isFinite));
  const expected = new Date(start + eta * 60_000);
  return Number.isFinite(expected.getTime()) ? expected.toISOString() : null;
}

function deliveryTracking(status: unknown, snapshot: Record<string, unknown>, updatedAt: unknown, createdAt?: unknown) {
  const deliveryDelayed = status === "waiting" &&
    Boolean(snapshot.branchUnavailabilityReason || snapshot.branchResponseTimedOutAt);
  const rawEta = snapshot.eta == null ? NaN : Number(snapshot.eta);
  const eta = Number.isFinite(rawEta) ? Math.max(0, Math.trunc(rawEta)) : null;
  return {
    deliveryDelayed,
    eta: deliveryDelayed ? null : eta,
    expectedAt: deliveryDelayed ? null : expectedDeliveryAt(snapshot, eta, createdAt),
    stateUpdatedAt: typeof updatedAt === "string" ? updatedAt : null,
  };
}

function legacyDeliveryTracking(row: any, snapshot: Record<string, unknown> = row.legacy_payload || {}, status = row.status, updatedAt = row.updated_at) {
  return deliveryTracking(status, {
    ...snapshot,
    eta: snapshot.eta ?? row.eta_minutes,
    deliveryWhen: snapshot.deliveryWhen ?? row.delivery_when,
    scheduledAt: snapshot.scheduledAt ?? row.scheduled_at,
    branchReceivedAt: snapshot.branchReceivedAt ?? row.branch_received_at,
  }, updatedAt, row.created_at);
}

const HISTORY_PAGE_SIZE = 50;
type HistoryPosition = { at: string; source: number; id: string };

function readHistoryCursor(value: any): HistoryPosition | null {
  if (typeof value?.at !== "string" || value.at.length > 40 || !Number.isFinite(Date.parse(value.at)) ||
    (value.source !== 0 && value.source !== 1) ||
    typeof value.id !== "string" || !value.id.length || value.id.length > 128) return null;
  return { at: value.at, source: value.source, id: value.id };
}

function historyPosition(row: any): HistoryPosition {
  return { at: row.page_at, source: row.page_source, id: row.page_id };
}

function historyEntry(entry: any) {
  const row = entry.data;
  const position = historyPosition(entry);
  if (entry.page_source === 1) {
    const snapshot = row.snapshot || {};
    return {
      orderNo: row.order_no || row.order_id,
      historyPosition: position,
      status: snapshot.status || row.status,
      serviceType: snapshot.serviceType || "delivery",
      branch: snapshot.branch || "",
      createdAt: snapshot.createdAt || row.created_at,
      acceptedAt: snapshot.acceptedAt || null,
      dispatchedAt: snapshot.dispatchedAt || null,
      deliveredAt: snapshot.deliveredAt || null,
      cancelledAt: snapshot.cancelledAt || null,
      total: num(snapshot.finalTotal),
      deliveryFee: num(snapshot.deliveryFee),
      discount: num(snapshot.discount),
      ...deliveryTracking(row.status, snapshot, row.updated_at, row.created_at),
      promoCode: snapshot.promoCode || "",
    };
  }
  return {
    orderNo: row.order_no || row.id,
    historyPosition: position,
    status: row.status,
    serviceType: row.legacy_payload?.serviceType || "delivery",
    branch: row.legacy_payload?.branch || "",
    createdAt: row.created_at,
    acceptedAt: row.accepted_at,
    dispatchedAt: row.dispatched_at,
    deliveredAt: row.delivered_at,
    cancelledAt: row.cancelled_at,
    total: num(row.final_total),
    deliveryFee: num(row.delivery_fee),
    discount: num(row.discount),
    ...legacyDeliveryTracking(row),
    promoCode: row.legacy_payload?.promoCode || "",
  };
}

async function historyRows(customerId: string, cursor: HistoryPosition | null, orderNos: string[] | null = null) {
  const result = await rpc("cc_customer_order_history_page_v1", {
    p_customer_id: customerId,
    p_before_at: cursor?.at ?? null,
    p_before_source: cursor?.source ?? null,
    p_before_id: cursor?.id ?? null,
    p_order_nos: orderNos,
  });
  if (!result.response.ok || !Array.isArray(result.body)) throw new Error("Could not load order history");
  return result.body;
}

async function orderHistory(customerId: string, cursor: HistoryPosition | null = null, refresh: unknown = null) {
  const active = !cursor && Array.isArray(refresh) ? [...new Set(refresh.slice(0, HISTORY_PAGE_SIZE)
    .filter(no => typeof no === "string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(no)))] : [];
  const [rows, updates] = await Promise.all([
    historyRows(customerId, cursor),
    active.length ? historyRows(customerId, null, active) : [],
  ]);
  const page = rows.slice(0, HISTORY_PAGE_SIZE);
  return {
    orders: page.map(historyEntry),
    nextCursor: rows.length > HISTORY_PAGE_SIZE ? historyPosition(page[page.length - 1]) : null,
    updates: updates.map(historyEntry),
  };
}

class CustomerOrderNotFound extends Error {
  constructor() { super("Order not found"); }
}

async function trackedOrder(customerId: string, orderNoRaw: unknown, historyAfter?: string | null) {
  const orderNo = cleanText(orderNoRaw, 40);
  if (!orderNo) throw new Error("Order number is required");
  const range = historyAfter ? `&created_at=gt.${encodeURIComponent(historyAfter)}` : "";
  const channelRows = await readRows(`cc_orders?select=order_id,order_no,status,snapshot,created_at,updated_at&customer_id=eq.${encodeURIComponent(customerId)}&source_code=eq.customer_web&order_no=eq.${encodeURIComponent(orderNo)}${range}&limit=1`);
  if (channelRows.length) {
    const current = channelRows[0];
    const snapshot = current.snapshot || {};
    const eventRows = await readRows(`cc_order_events?select=event_id,event_type,actor_label,payload,created_at&order_id=eq.${encodeURIComponent(current.order_id)}&order=created_at.asc`);
    const statusHistory = Array.isArray(snapshot.statusHistory) ? snapshot.statusHistory : [];
    const events = statusHistory.length
      ? statusHistory.map((event: any, index: number) => ({ event_no: index + 1, status_text: event.status || "", occurred_at: event.at || null, actor_label: event.by || "" }))
      : eventRows.map((event: any, index: number) => ({ event_no: index + 1, status_text: event.payload?.status || event.event_type || "", occurred_at: event.created_at, actor_label: event.actor_label || "" }));
    return {
      orderNo: current.order_no || current.order_id,
      status: snapshot.status || current.status,
      serviceType: snapshot.serviceType || "delivery",
      branch: snapshot.branch || "",
      createdAt: snapshot.createdAt || current.created_at,
      acceptedAt: snapshot.acceptedAt || null,
      dispatchedAt: snapshot.dispatchedAt || null,
      deliveredAt: snapshot.deliveredAt || null,
      cancelledAt: snapshot.cancelledAt || null,
      ...deliveryTracking(current.status, snapshot, current.updated_at, current.created_at),
      subtotal: num(snapshot.subtotal),
      deliveryFee: num(snapshot.deliveryFee),
      discount: num(snapshot.discount),
      finalTotal: num(snapshot.finalTotal),
      promoCode: snapshot.promoCode || "",
      address: { ...snapshot.address, ...orderAddress(snapshot.address, snapshot.phone) },
      items: Array.isArray(snapshot.items) ? snapshot.items : [],
      events,
    };
  }
  const orders = await readRows(`cc_orders_core?select=*&customer_id=eq.${encodeURIComponent(customerId)}&order_no=eq.${encodeURIComponent(orderNo)}${range}&limit=1`);
  if (!orders.length) throw new CustomerOrderNotFound();
  const o = orders[0];
  const [items, legacyEvents, currentRows] = await Promise.all([
    readRows(`cc_order_items_core?select=line_no,sku,name_snapshot,category_snapshot,quantity,base_price,unit_price,line_total,item_note,modifiers_snapshot&order_id=eq.${encodeURIComponent(o.id)}&order=line_no.asc`),
    readRows(`cc_order_status_events_core?select=event_no,status_text,occurred_at,actor_label&order_id=eq.${encodeURIComponent(o.id)}&order=event_no.asc`),
    readRows(`cc_orders?select=order_id,status,snapshot,updated_at&order_id=eq.${encodeURIComponent(o.id)}&limit=1`),
  ]);
  const current = currentRows[0] || {};
  const snapshot = current.snapshot || {};
  const snapshotHistory = Array.isArray(snapshot.statusHistory) ? snapshot.statusHistory : [];
  const events = snapshotHistory.length
    ? snapshotHistory.map((event: any, index: number) => ({
        event_no: index + 1,
        status_text: event.status || "",
        occurred_at: event.at || null,
        actor_label: event.by || "",
      }))
    : legacyEvents;
  return {
    orderNo: o.order_no || o.id,
    status: snapshot.status || current.status || o.status,
    serviceType: snapshot.serviceType || o.legacy_payload?.serviceType || "delivery",
    branch: snapshot.branch || o.legacy_payload?.branch || "",
    createdAt: o.created_at,
    acceptedAt: snapshot.acceptedAt || o.accepted_at,
    dispatchedAt: snapshot.dispatchedAt || o.dispatched_at,
    deliveredAt: snapshot.deliveredAt || o.delivered_at,
    cancelledAt: snapshot.cancelledAt || o.cancelled_at,
    ...legacyDeliveryTracking(o, snapshot, current.status ?? o.status, current.updated_at ?? o.updated_at),
    subtotal: num(snapshot.subtotal ?? o.subtotal),
    deliveryFee: num(snapshot.deliveryFee ?? o.delivery_fee),
    discount: num(snapshot.discount ?? o.discount),
    finalTotal: num(snapshot.finalTotal ?? o.final_total),
    promoCode: snapshot.promoCode || o.legacy_payload?.promoCode || "",
    address: {
      ...(snapshot.address || o.address_snapshot),
      ...orderAddress(snapshot.address || o.address_snapshot, snapshot.phone || o.legacy_payload?.phone),
    },
    items,
    // The current snapshot can contain approved edits to the imported item rows.
    confirmedItems: confirmationItems(snapshot.items),
    events,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const auth = claims(req);
    if (!auth) return json({ error: "Unauthorized" }, 401);
    const parts = new URL(req.url).pathname.split("/").filter(Boolean);
    const path = parts[parts.length - 1] || "profile";
    const action = path === "city-center-customer-api" ? "profile" : path;
    if (action === "complaint-submit" && Number(req.headers.get("content-length")) > 3 * 1024 * 1024)
      return json({ error: "Photo exceeds 2 MB." }, 413);
    const body = await req.json().catch(() => ({}));
    if (action === "account-delete") {
      if (body.confirm !== true || body.expectedAccount !== auth.uid) return json({ error: "تأكد من الحساب وأعد المحاولة." }, 400);
      // Run as the customer. PostgREST verifies the JWT and the RPC derives both IDs from it.
      const result = await fetch(`${SUPABASE_URL}/rest/v1/rpc/cc_delete_my_website_account_v1`, {
        method: "POST", headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" },
        body: "{}",
      });
      if (!result.ok || await result.json() !== true) return json({ error: "تعذّر حذف الحساب." }, result.status === 401 || result.status === 403 ? 401 : 409);
      return json({ deleted: true });
    }
    if (action === "push-public-key") {
      const publicKey = Deno.env.get("CUSTOMER_PUSH_PUBLIC_KEY");
      return json({ publicKey: publicKey || null });
    }
    if (action === "delivery-location") {
      const pin = deliveryPin(body || {});
      if (!pin) return json({ error: "Invalid delivery map pin" }, 400);
      return json(await lookupDeliveryLocation(pin));
    }

    if (action === "delivery-availability") {
      const addressId = cleanText(body?.addressId, 80);
      if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(addressId))
        return json({ error: "Delivery address is required" }, 400);

      const [customer] = await readRows(`cc_customers_core?select=id&auth_user_id=eq.${encodeURIComponent(auth.uid)}&limit=1`);
      if (!customer) return json({ error: "Delivery address not found" }, 404);
      const [address] = await readRows(`cc_customer_addresses_core?select=area,location_source,latitude,longitude&id=eq.${addressId}&customer_id=eq.${encodeURIComponent(customer.id)}&is_active=eq.true&limit=1`);
      if (!address) return json({ error: "Delivery address not found" }, 404);
      if (address.location_source === "customer_web_boundary") {
        const pin = deliveryPin(address);
        const location = pin ? await lookupDeliveryLocation(pin) : null;
        if (location?.status !== "matched" || location.area.routingKey !== address.area) {
          return json({ availability: { available: false } });
        }
      }

      const { response, body: route } = await rpc("cc_route_customer_channel_order_secure", {
        p_channel_code: CUSTOMER_CHANNEL,
        p_area: address.area,
      });
      if (response.ok && route?.ok === true && Number.isInteger(route.eta) && route.eta > 0)
        return json({ availability: { available: true, eta: route.eta } });
      if (response.ok && route?.ok === false && ["CHANNEL_DISABLED", "AREA_NOT_CONFIGURED", "NO_BRANCH_AVAILABLE"].includes(route.error))
        return json({ availability: { available: false } });
      return json({ error: "Could not check delivery availability" }, 503);
    }
    let customer = await ensureCustomer(auth);

    if (action === "push-subscribe" || action === "push-unsubscribe") {
      const endpoint = supportedCustomerPushEndpoint(body.endpoint);
      if (!endpoint) return json({ error: "Invalid notification subscription" }, 400);
      const owned = `cc_customer_push_devices?customer_id=eq.${customer.id}&endpoint=eq.${encodeURIComponent(endpoint)}`;
      if (action === "push-unsubscribe") {
        const response = await rest(owned, { method: "DELETE" });
        return response.ok ? json({ success: true }) : json({ error: "Could not turn off notifications" }, 503);
      }
      const keys = customerPushKeys(body.keys);
      if (!keys) return json({ error: "Invalid notification subscription keys" }, 400);
      const keyFields = { p256dh: keys.p256dh, auth_key: keys.auth, updated_at: new Date().toISOString() };
      const refresh = await rest(owned, {
        method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(keyFields),
      });
      if (!refresh.ok) return json({ error: "Could not enable notifications" }, 503);
      if ((await refresh.json()).length) return json({ success: true });
      const insert = await rest("cc_customer_push_devices", {
        method: "POST", body: JSON.stringify({ ...keyFields, customer_id: customer.id, endpoint }),
      });
      return insert.ok ? json({ success: true }) : json({ error: "Could not register notifications for this account" }, 409);
    }

    if (action === "profile") {
      return json({ customer: publicCustomer(customer), addresses: await addressesFor(customer.id) });
    }

    if (action === "profile-update") {
      const firstName = cleanText(body.firstName, 80);
      const lastName = cleanText(body.lastName, 80);
      if (!firstName || !lastName) return json({ error: "First and last name are required" }, 400);
      const patch: Record<string, unknown> = { first_name: firstName, last_name: lastName, updated_at: new Date().toISOString() };
      if (body.contactEmail !== undefined) {
        const email = body.contactEmail;
        if (email !== null && (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email))) {
          return json({ error: "أدخل بريداً إلكترونياً صحيحاً." }, 400);
        }
        patch.website_contact_email = email;
      }
      if (body.birthDate !== undefined) {
        const date = body.birthDate;
        if (date !== null && (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
            date < "1900-01-01" || date > new Date().toISOString().slice(0, 10))) {
          return json({ error: "تاريخ الميلاد غير صالح." }, 400);
        }
        patch.website_birth_date = date;
      }
      if (body.gender !== undefined) {
        if (body.gender !== null && body.gender !== "male" && body.gender !== "female") {
          return json({ error: "خيار الجنس غير صالح." }, 400);
        }
        patch.website_gender = body.gender;
      }
      const response = await rest(`cc_customers_core?id=eq.${encodeURIComponent(customer.id)}&auth_user_id=eq.${encodeURIComponent(auth.uid)}`, {
        method: "PATCH", headers: { Prefer: "return=representation" },
        body: JSON.stringify(patch),
      });
      if (!response.ok) return json({ error: "Could not update profile" }, 409);
      const rows = await response.json();
      if (!rows[0]) return json({ error: "تعذّر حفظ الملف. سجّل الدخول مجدداً." }, 409);
      customer = rows[0];
      return json({ customer: publicCustomer(customer) });
    }

    if (action === "address-save") {
      let area = cleanText(body.area, 120);
      const street = cleanText(body.street, 200);
      const details = cleanText(body.details, 400);
      const label = cleanText(body.label || "Home", 60) || "Home";
      if (!street) return json({ error: "Area and street are required" }, 400);
      const addressId = cleanText(body.id, 80);
      const ownedAddress = addressId
        ? `cc_customer_addresses_core?id=eq.${encodeURIComponent(addressId)}&customer_id=eq.${encodeURIComponent(customer.id)}&is_active=eq.true`
        : null;
      const previous = ownedAddress ? (await readRows(ownedAddress + "&select=location_source,latitude,longitude&limit=1"))[0] : null;
      if (ownedAddress && !previous) return json({ error: "Address not found" }, 404);
      const usePin = body.useMapPin === true || previous?.location_source === "customer_web_boundary";
      const pin = usePin ? deliveryPin(body.useMapPin === true ? body : previous) : null;
      if (usePin) {
        if (!pin) return json({ error: "Invalid delivery map pin" }, 400);
        const location = await lookupDeliveryLocation(pin);
        if (location.status !== "matched") return json({ error: "Delivery map pin needs to be confirmed again" }, 409);
        if (area && area !== location.area.routingKey) return json({ error: "Delivery map pin needs to be confirmed again" }, 409);
        area = location.area.routingKey;
      } else {
        if (!area) return json({ error: "Area and street are required" }, 400);
        const routes = await readRows(`cc_effective_channel_delivery_areas?select=id&channel_code=eq.${CUSTOMER_CHANNEL}&active=eq.true&area=eq.${encodeURIComponent(area)}&limit=1`);
        if (!routes.length) return json({ error: "This area is not currently covered for delivery" }, 409);
      }
      const record: any = {
        label, city: "Baghdad", area, street, details,
        latitude: pin?.latitude ?? (body.latitude == null ? null : num(body.latitude)),
        longitude: pin?.longitude ?? (body.longitude == null ? null : num(body.longitude)),
        location_source: pin ? "customer_web_boundary" : body.latitude != null && body.longitude != null ? "customer_web" : "manual",
        updated_at: new Date().toISOString(),
      };
      let response: Response;
      const current = ownedAddress ? [] : await addressesFor(customer.id);
      const duplicate = current.find(address => addressFingerprint(address) === addressFingerprint(record));
      if (duplicate && !pin) return json({ address: duplicate, addresses: current, duplicate: true });
      const existing = ownedAddress || (duplicate &&
        `cc_customer_addresses_core?id=eq.${encodeURIComponent(duplicate.id)}&customer_id=eq.${encodeURIComponent(customer.id)}&is_active=eq.true`);
      if (existing) {
        response = await rest(existing, {
          method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(record),
        });
      } else {
        response = await rest("cc_customer_addresses_core", {
          method: "POST", headers: { Prefer: "return=representation" },
          body: JSON.stringify({ ...record, customer_id: customer.id, sort_order: current.length, legacy_payload: { source: "customer_web" } }),
        });
      }
      if (!response.ok) return json({ error: "Could not save address" }, 409);
      const rows = await response.json();
      if (!rows[0]) return json({ error: "Address not found" }, 404);
      return json({ address: publicAddress(rows[0]), addresses: await addressesFor(customer.id) });
    }

    if (action === "address-delete") {
      const addressId = cleanText(body.id, 80);
      if (!addressId) return json({ error: "Address is required" }, 400);
      const response = await rest(`cc_customer_addresses_core?id=eq.${encodeURIComponent(addressId)}&customer_id=eq.${encodeURIComponent(customer.id)}`, {
        method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ is_active: false, updated_at: new Date().toISOString() }),
      });
      if (!response.ok) return json({ error: "Could not remove address" }, 409);
      return json({ addresses: await addressesFor(customer.id) });
    }

    if (action === "quote") {
      const qx = await rawQuote(customer, body);
      return json({ quote: publicQuote(qx) });
    }

    if (action === "create-order") {
      const result = await createOrder(customer, body, auth.uid);
      return json(result);
    }

    if (action === "orders") {
      const cursor = readHistoryCursor(body.cursor);
      if (body.cursor != null && !cursor) return json({ error: "Invalid order history cursor" }, 400);
      return json(await orderHistory(customer.id, cursor, body.refreshOrderNos));
    }
    if (action === "track") return json({ order: await trackedOrder(customer.id, body.orderNo, customer.website_history_after) });
    if (action === "complaint-submit")
      return json(await submitComplaint(rest, customer, body, (orderNo) => trackedOrder(customer.id, orderNo, customer.website_history_after), async () => {
        const [theme] = await readRows(`cc_customer_web_theme?select=published_config&channel_code=eq.${CUSTOMER_CHANNEL}&limit=1`);
        const labels = theme?.published_config?.quickDesign?.complaints?.types;
        return Array.isArray(labels) ? labels.filter((label) => typeof label === "string") : [];
      }));

    return json({ error: "Not found" }, 404);
  } catch (error) {
    if (error instanceof ComplaintError) return json({ error: error.message }, error.status);
    if (error instanceof CustomerCreateError) return json({ error: error.message }, error.status);
    if (error instanceof CustomerOrderNotFound) return json({ error: error.message }, 404);
    console.error(error);
    const message = error instanceof Error ? error.message : String(error);
    return json({ error: message || "Server error" }, 409);
  }
});
