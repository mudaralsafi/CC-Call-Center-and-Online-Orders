export const complaintCategories = [
  "delivery-delay", "missing-or-wrong", "food-quality", "driver-behavior", "app-issue", "other",
] as const;

const PHOTO_BYTE_LIMIT = 2 * 1024 * 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TABLE = "cc_customer_complaints";
const LIST_FIELDS =
  "id,reference_no,category,category_label,details,order_no,branch,customer_name,contact_phone,photo_type,status,claimed_by,claimed_label,created_at";
type Rest = (path: string, init?: RequestInit) => Promise<Response>;
type SafeFields = { id: string; reference_no: number; status: string; claimed_by: string | null };
type ComplaintUser = { id: string; role: string; label: string };

export class ComplaintError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

async function rows<T>(request: Promise<Response>): Promise<T[]> {
  const response = await request;
  if (!response.ok) throw new ComplaintError("The complaint service is temporarily unavailable.", 503);
  return await response.json();
}

function photoFields(input: unknown) {
  if (input == null) return {};
  if (typeof input !== "object") throw new ComplaintError("Invalid photo.");
  const { type, data } = input as { type?: string; data?: string };
  if (typeof data !== "string" || data.length > 4 * Math.ceil(PHOTO_BYTE_LIMIT / 3) ||
      data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    throw new ComplaintError("Invalid photo or photo exceeds 2 MB.");
  }
  const length = data.length * 3 / 4 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0);
  if (length > PHOTO_BYTE_LIMIT) throw new ComplaintError("Photo exceeds 2 MB.");
  const head = atob(data.slice(0, 16));
  const matches = (
    (type === "image/jpeg" && head.startsWith("\xff\xd8\xff")) ||
    (type === "image/png" && head.startsWith("\x89PNG\r\n\x1a\n")) ||
    (type === "image/webp" && head.startsWith("RIFF") && head.slice(8, 12) === "WEBP")
  );
  if (!matches) throw new ComplaintError("Use a JPEG, PNG, or WebP photo.");
  return { photo_type: type, photo_base64: data };
}

export async function submitComplaint(
  rest: Rest, customer: { id: string; first_name?: string; last_name?: string; phone?: string; phone_e164?: string },
  body: Record<string, unknown>,
  findOrder: (orderNo: string) => Promise<{ orderNo: string | number; branch: string }>,
  findCustomCategories?: () => Promise<string[]>,
) {
  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  if (!UUID.test(requestId)) throw new ComplaintError("Invalid complaint request.");
  const where = `customer_id=eq.${customer.id}&request_id=eq.${requestId}`;
  const readReference = () => rows<SafeFields>(rest(`${TABLE}?select=reference_no&${where}&limit=1`));
  const [existing] = await readReference();
  if (existing) return { reference: `CP-${existing.reference_no}` };

  const category = String(body.category || "");
  if (!complaintCategories.some((value) => value === category)) throw new ComplaintError("Choose a complaint type.");
  const categoryLabel = typeof body.categoryLabel === "string" ? body.categoryLabel.trim() : "";
  if (categoryLabel && (category !== "other" || categoryLabel.length > 80 ||
      !(await findCustomCategories?.())?.includes(categoryLabel))) throw new ComplaintError("Choose a complaint type.");
  const details = typeof body.details === "string" ? body.details.trim() : "";
  if ([...details].length < 10 || [...details].length > 500) throw new ComplaintError("Enter 10 to 500 characters.");
  const phone = String(customer.phone_e164 || customer.phone || "");
  if (!phone) throw new ComplaintError("A contact phone is required.");
  const photo = photoFields(body.photo);
  const orderNo = typeof body.orderNo === "string" ? body.orderNo.trim() : "";
  let order: Awaited<ReturnType<typeof findOrder>> | null = null;
  if (orderNo) {
    try { order = await findOrder(orderNo); }
    catch (error) {
      if (error instanceof Error && error.message === "Order not found") throw new ComplaintError("Order not found.", 404);
      throw error;
    }
  }

  const [created] = await rows<SafeFields>(rest(`${TABLE}?on_conflict=customer_id,request_id&select=reference_no`, {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({
      customer_id: customer.id, request_id: requestId, category, details,
      ...(categoryLabel ? { category_label: categoryLabel } : {}),
      order_no: order ? String(order.orderNo) : null, branch: order?.branch || null,
      customer_name: [customer.first_name, customer.last_name].filter(Boolean).join(" "),
      contact_phone: phone, ...photo,
    }),
  }));
  const reference = created?.reference_no ?? (await readReference())[0]?.reference_no;
  if (!reference) throw new ComplaintError("Retry the same complaint.", 503);
  return { reference: `CP-${reference}` };
}

export async function staffComplaintAction(rest: Rest, path: string, body: Record<string, unknown>, user: ComplaintUser) {
  if (!["Call Center Agent", "Admin"].includes(user.role)) throw new ComplaintError("Call Center permission required.", 403);
  if (path === "complaints-count") {
    const response = await rest(`${TABLE}?select=id&status=eq.new&limit=1`, { headers: { Prefer: "count=exact" } });
    if (!response.ok) throw new ComplaintError("The complaint service is temporarily unavailable.", 503);
    const total = Number(response.headers.get("content-range")?.split("/").pop() || 0);
    return { count: Number.isFinite(total) ? total : 0 };
  }
  if (path === "complaints-list") {
    const buckets = await Promise.all([
      rows(rest(`${TABLE}?select=${LIST_FIELDS}&status=in.(new,in_progress)&order=created_at.desc,id.desc&limit=100`)),
      rows(rest(`${TABLE}?select=${LIST_FIELDS}&status=eq.resolved&order=created_at.desc,id.desc&limit=30`)),
    ]);
    return { complaints: buckets.flat(), actorId: user.id };
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!UUID.test(id)) throw new ComplaintError("Invalid complaint ID.");
  if (path === "complaints-photo") {
    const [entry] = await rows<{ photo_type: string; photo_base64: string }>(rest(
      `${TABLE}?select=photo_type,photo_base64&id=eq.${id}&limit=1`,
    ));
    if (!entry?.photo_type || !entry.photo_base64) throw new ComplaintError("Photo not found.", 404);
    return { type: entry.photo_type, data: entry.photo_base64 };
  }
  const claiming = path === "complaints-claim";
  const status = claiming ? "in_progress" : "resolved";
  const filter = claiming ? "status=eq.new" : user.role === "Admin"
    ? "status=eq.in_progress" : `status=eq.in_progress&claimed_by=eq.${user.id}`;
  const fields = claiming
    ? { status, claimed_by: user.id, claimed_label: user.label, claimed_at: new Date().toISOString() }
    : { status, resolved_at: new Date().toISOString() };
  const [updated] = await rows<SafeFields>(rest(`${TABLE}?id=eq.${id}&${filter}&select=id,status,claimed_by`, {
    method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(fields),
  }));
  if (updated) return { status: updated.status };
  const [current] = await rows<SafeFields>(rest(`${TABLE}?select=id,status,claimed_by&id=eq.${id}&limit=1`));
  if (!current) throw new ComplaintError("Complaint not found.", 404);
  if (current.status === status && (current.claimed_by === user.id || (!claiming && user.role === "Admin"))) return { status };
  throw new ComplaintError("Another agent has updated this complaint.", 409);
}
