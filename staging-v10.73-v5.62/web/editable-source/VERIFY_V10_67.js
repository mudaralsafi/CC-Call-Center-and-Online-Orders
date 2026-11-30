const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const backend = file => fs.readFileSync(path.join(root, '..', '..', 'backend-supabase', file), 'utf8');
const android = file => fs.readFileSync(path.join(root, '..', '..', 'android', 'source', file), 'utf8');
const requireText = (text, value, label) => {
  if (!text.includes(value)) throw new Error(`Missing ${label}: ${value}`);
};

const html = read('index.html');
const app = read('app.js');
const edge = backend(path.join('functions', 'city-center-order-api', 'index.ts'));
const migration = backend(path.join('migrations', '20260831191312_durable_order_actions_v10_67.sql'));
const repository = android(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'NativeRepository.java'));
const api = android(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'ApiClient.java'));
const appState = android(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'AppState.java'));
const orderVersionMerge = android(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'OrderVersionMerge.java'));
const build = android(path.join('app', 'build.gradle.kts'));

requireText(html, 'STAGING v10.83.0', 'web release identity');
requireText(app, 'performOrderAction(order,action', 'shared web action path');
requireText(app, "queueOrderSubmission('create'", 'independent new-order creation path');
requireText(app, "state.sessionUser?.id", 'actor-scoped web command identity');
requireText(app, "['delivered','failed','cancelled']", 'terminal failed-state merge');
requireText(app, 'stateUpdatedAt', 'per-order merge timestamp');
requireText(app, 'body?.retryable===true||r.status===408||r.status===425||r.status===429', 'ambiguous web command-ID retention');

requireText(edge, 'path === "action" || path === "status"', 'dual-stack action endpoint');
requireText(edge, 'cc_execute_order_action_v1', 'durable action RPC');
requireText(edge, 'cc_create_order_v1', 'new-order creation RPC');
requireText(edge, 'legacyStatusRequest && code === "ORDER_CONTENT_CHANGED"', 'legacy blind-retry protection');
requireText(edge, 'ACTION_BACKEND_UNAVAILABLE', 'ambiguous upstream failure preservation');

requireText(migration, 'create table if not exists public.cc_order_action_requests', 'durable action journal');
requireText(migration, "when 'agent_cancel' then v_order.status in ('waiting','accepted')", 'approval-race cancellation');
requireText(migration, "v_action in ('accept','reject','dispatch','deliver','fail')", 'strict content actions');
requireText(migration, 'pg_advisory_xact_lock', 'concurrent modification replay serialization');
requireText(migration, 'different modification payload', 'semantic idempotency conflict');
requireText(migration, "(v_before - 'items' - 'generalNotes')", 'notes-only field protection');

requireText(api, 'ORDER + "/action"', 'Android action endpoint');
requireText(repository, 'secure.orderActionId(fingerprint)', 'durable Android command ID');
requireText(repository, 'actionRouteUnsupported(r)', 'narrow rollout fallback');
requireText(repository, 'OrderActionIntent.retryableTransportStatus', 'same-ID ambiguous retry');
if (repository.includes('transitionRetrySafe(')) throw new Error('Unsafe content-version auto-retry remains');
requireText(appState, 'OrderVersionMerge.shouldReplaceOrder', 'same-order response ordering');
requireText(appState, 'OrderVersionMerge.preserveCollectionVersion', 'collection cursor preservation');
if (appState.includes('replaceKey("cc6_orders",next,updatedAt)')) throw new Error('Per-order response still passes through collection-wide stale gate');
requireText(orderVersionMerge, 'incomingStateUpdatedAt', 'per-order state timestamp comparison');
requireText(build, 'applicationId = "com.citycentercallcenter.staging"', 'Staging Android application ID');
if (!/^\s*versionName\s*=\s*"[^"]+-staging"\s*$/m.test(build)) throw new Error("Android version name must identify the Staging build");

console.log('PASS v10.67 durable action static verification');
