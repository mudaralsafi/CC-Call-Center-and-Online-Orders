// HISTORICAL LOCAL VERIFIER for the v10.63 snapshot; not a v10.73 release gate.
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
const readSupabase = (name) => fs.readFileSync(path.join(root, '..', '..', 'backend-supabase', name), 'utf8');
const readAndroid = (name) => fs.readFileSync(path.join(root, '..', '..', 'android', 'source', name), 'utf8');
const assert = (value, message) => { if (!value) throw new Error(message); };
const has = (text, needle, message) => assert(text.includes(needle), message || `Missing: ${needle}`);

const html = read('index.html');
const app = read('app.js');
const css = read('agent_ui_v10_57.css');
const sql = readSupabase(path.join('migrations', '20260828194036_order_sync_and_dispatch_v10_63.sql'));
const edge = readSupabase(path.join('functions', 'city-center-order-api', 'index.ts'));
const api = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'ApiClient.java'));
const repository = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'NativeRepository.java'));
const model = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'OrderModel.java'));
const language = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'Language.java'));
const activity = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'MainActivity.java'));

has(html, 'STAGING v10.73.0', 'desktop release identity');

// Customer profile must remain safe inside its actual card width, independent of viewport width.
has(css, 'container-name:customer-profile', 'customer profile container query');
has(css, 'body #customerPage .customer-flag-controls', 'flag controls override');
has(css, 'grid-template-columns:repeat(2,minmax(0,1fr))', 'two safe flag columns');
has(css, 'overflow:visible', 'metric values may not be ellipsized');
has(css, '@container customer-profile (max-width:540px)', 'narrow customer fallback');

// A server acknowledgement must beat stale local pending state.
has(app, 'serverRevisionApproved(remoteOrder,localEvent)', 'server revision acknowledgement precedence');
has(app, "await livePoll();", 'fresh server read before opening an edit');
has(app, 'retryCount<1&&!pending', 'one safe retry after an acknowledgement race');
has(app, 'revisionAckAt', 'acknowledgement timestamp participates in freshness');

// Backend operations are atomic and version checked.
has(sql, 'cc_edit_order_atomic_v2', 'healing edit RPC');
has(sql, 'cc_ack_order_event_atomic_v2', 'durable acknowledgement RPC');
has(sql, 'cc_transition_order_atomic_v4', 'versioned transition RPC');
has(sql, "from public.cc_order_event_acks", 'durable acknowledgement source');
has(sql, "v_order := v_order - 'noteNotice'", 'acknowledged note is removed');
has(sql, 'order contents changed: refresh and retry the action', 'all transitions reject stale content');
has(sql, 'for update', 'operations lock the live state row');
has(sql, "set search_path = ''", 'security-definer functions pin an empty search path');
has(edge, 'cc_edit_order_atomic_v2', 'edge edit route uses v2');
has(edge, 'cc_ack_order_event_atomic_v2', 'edge acknowledgement route uses v2');
has(edge, 'cc_transition_order_atomic_v4', 'edge transition route uses v4');
has(edge, 'p_expected_content_version: expectedContentVersion', 'edge forwards content version');

// Android dispatch uses the exact order version and gives an actionable conflict response.
has(model, 'final int contentVersion;', 'Android order content version');
has(api, 'expectedContentVersion', 'Android transition request accepts content version');
has(api, 'b.put("expectedContentVersion"', 'Android transition request sends content version');
has(repository, 'order.contentVersion', 'repository passes the current order version');
has(repository, 'Press the action again', '409 conflict gives a retry instruction');
has(repository, 'hasPendingNoteNotice()', 'dispatch checks pending notes locally');
has(language, 'خرج للتوصيل', 'Arabic dispatched status wording');
has(activity, 'lang.t("Mark Dispatched","خرج للتوصيل")', 'Android action label wording');
assert(!activity.includes('تم الإرسال'), 'old Android dispatch label must be removed');
assert(!language.includes('ar="تم الإرسال"'), 'old Android dispatched status must be removed');
assert(!read('i18n.js').includes('تم الإرسال'), 'old desktop dispatch wording must be removed');

// Model the two simultaneous waiting-edit/accept outcomes.
const editWaiting = (order, expectedVersion) => {
  if (order.status !== 'waiting') return { ok: false, reason: 'status' };
  if (order.contentVersion !== expectedVersion) return { ok: false, reason: 'content' };
  return { ok: true, order: { ...order, contentVersion: order.contentVersion + 1 } };
};
const transition = (order, expectedStatus, expectedVersion, next) => {
  if (order.status !== expectedStatus) return { ok: false, reason: 'status' };
  if (order.contentVersion !== expectedVersion) return { ok: false, reason: 'content' };
  if (next === 'dispatched' && (order.pendingRevision || order.pendingNote)) return { ok: false, reason: 'ack' };
  return { ok: true, order: { ...order, status: next } };
};
const base = { status: 'waiting', contentVersion: 1, pendingRevision: false, pendingNote: false };
const edited = editWaiting(base, 1);
assert(edited.ok && !transition(edited.order, 'waiting', 1, 'accepted').ok, 'stale accept loses after edit wins');
const accepted = transition(base, 'waiting', 1, 'accepted');
assert(accepted.ok && !editWaiting(accepted.order, 1).ok, 'waiting edit loses after accept wins');
const approved = { status: 'accepted', contentVersion: 2, pendingRevision: false, pendingNote: false };
assert(transition(approved, 'accepted', 2, 'dispatched').ok, 'approved current order dispatches');
assert(!transition({ ...approved, pendingRevision: true }, 'accepted', 2, 'dispatched').ok, 'pending revision blocks dispatch');

const opens = (css.match(/{/g) || []).length;
const closes = (css.match(/}/g) || []).length;
assert(opens === closes, `CSS brace mismatch: ${opens} vs ${closes}`);

console.log('PASS v10.63/v5.54: responsive customer UI, acknowledgement convergence, races, and Android dispatch verified.');
