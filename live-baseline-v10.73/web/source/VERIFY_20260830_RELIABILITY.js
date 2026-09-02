const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const readAndroid = file => fs.readFileSync(path.join(root, '..', '..', 'android', 'source', file), 'utf8');
const readBackend = file => fs.readFileSync(path.join(root, '..', '..', 'backend-supabase', file), 'utf8');
const assert = (value, message) => { if (!value) throw new Error(message); };
const has = (text, value, message) => assert(text.includes(value), message || `Missing ${value}`);

const html = read('index.html');
const app = read('app.js');
const agent = read('v9_features.js');
const css = read('styles.css');
const edge = readBackend(path.join('functions', 'city-center-order-api', 'index.ts'));
const editMigration = readBackend(path.join('migrations', '20260830135044_pending_order_event_lock.sql'));
const reasonMigration = readBackend(path.join('migrations', '20260830135308_outcome_reason_history.sql'));
const manifest = readAndroid(path.join('app', 'src', 'main', 'AndroidManifest.xml'));
const activity = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'MainActivity.java'));
const service = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'OrderReceiverService.java'));
const api = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'ApiClient.java'));
const receipt = readAndroid(path.join('app', 'src', 'main', 'java', 'com', 'citycentercallcenter', 'ReceiptRenderer.java'));

// Administrator-owned reason lists exist separately for rejection and failed delivery.
for (const id of ['adminOrderRejectionReasons', 'orderRejectionReasonAdminList', 'adminFailedDeliveryReasons', 'failedDeliveryReasonAdminList', 'adminModificationRejectionReasons', 'modificationRejectionReasonAdminList']) has(html, id);
has(app, "layoutKey:'orderRejectionReasons'", 'order-rejection settings persistence');
has(app, "layoutKey:'failedDeliveryReasons'", 'failed-delivery settings persistence');
has(app, "layoutKey:'modificationRejectionReasons'", 'modification-rejection settings persistence');
has(app, "performOrderAction(o,'reject',{reasonId,reason,details:''})", 'web branch rejection submits a stable reason ID');
has(app, "performOrderAction(o,'fail',{reasonId,reason,details:''})", 'web failed delivery submits a stable reason ID');
has(app, "decision:'reject',reasonId,reason", 'web modification rejection submits a stable reason ID');
has(activity, 'configuredOutcomeReasons("orderRejectionReasons"', 'Android loads configured rejection reasons');
has(activity, 'configuredOutcomeReasons("failedDeliveryReasons"', 'Android loads configured failed-delivery reasons');
has(activity, 'configuredOutcomeReasons("modificationRejectionReasons"', 'Android loads configured modification-rejection reasons');
has(api, 'b.put("reasonId", reasonId)', 'Android sends the selected reason ID');

// The server validates enabled reasons and stores an auditable, non-duplicated outcome.
has(edge, 'validateOutcomeReason("orderRejectionReasons"', 'server rejection-reason validation');
has(edge, 'validateOutcomeReason("failedDeliveryReasons"', 'server failed-delivery validation');
has(edge, 'validateOutcomeReason("modificationRejectionReasons"', 'server modification-rejection validation');
has(edge, 'cc_execute_order_action_v1', 'server uses durable authoritative order actions');
has(reasonMigration, "'{failedReasonId}'", 'failed-delivery reason ID persistence');
has(reasonMigration, "'{cancelReasonId}'", 'rejection reason ID persistence');
has(reasonMigration, "'branch', coalesce(v_order ->> 'branch'", 'branch persisted in history');
has(reasonMigration, "'byRole'", 'actor role persisted in history');
has(reasonMigration, "'byUserId'", 'actor user persisted in history');
has(reasonMigration, "'{failedDetails}', '\"\"'::jsonb", 'no fake failed-delivery free text');

// Pending structural edits and note notices are durable and block conflicting edits.
has(app, 'function pendingBranchEvent(o)', 'shared pending-event classifier');
has(app, "label:dashboardText('بانتظار موافقة الفرع'", 'structural approval indicator');
has(app, "label:dashboardText('بانتظار إقرار الفرع'", 'note acknowledgement indicator');
has(app, 'if(pendingBranchEvent(o))return \'locked\'', 'agent edit lock while branch event is pending');
has(agent, 'const pendingMeta=pending?', 'dashboard cards show the durable pending event');
has(editMigration, 'a previous note is waiting for branch acknowledgement', 'server prevents note overwrite');
has(editMigration, "from public.cc_order_event_acks", 'durable acknowledgement reconciliation');
has(editMigration, "v_snapshot := v_revision -> 'snapshot'", 'durable revision recovery restores the approved snapshot');
has(editMigration, "'materializedBy', 'durable acknowledgement recovery'", 'durable revision recovery is auditable');
has(css, '.pending-branch-event', 'pending indicator presentation');

// Receipts use one deterministic title for each print context.
has(receipt, 'PrintContext.REVISION ? "طلب معدل"', 'structural revision receipt title');
has(receipt, 'PrintContext.NOTE_ACK ? "ملاحظة جديدة للطلب"', 'note-only receipt title');
assert(!receipt.includes('طلب محدث'), 'ambiguous updated-order receipt title remains');

// Failed delivery is visible to the agent as its own state, not silently cancelled.
has(agent, "if(s==='failed_delivery')return'failed'", 'legacy failed-delivery normalization');
has(agent, "['cancelled','failed'].includes(statusOf(o))", 'failed delivery appears in terminal order list');
has(agent, "failedReason||o.deliveryIssue", 'failed-delivery reason visible to agent');

// The receiver remains active with the screen off and recovers on wake/network.
has(manifest, 'android.permission.WAKE_LOCK', 'wake-lock permission');
has(service, 'PowerManager.PARTIAL_WAKE_LOCK', 'screen-off CPU protection');
has(service, 'Intent.ACTION_SCREEN_ON', 'immediate wake recovery');
has(service, 'repository.onNetworkAvailable()', 'immediate network recovery');
has(service, 'releaseReceiverWakeLock()', 'wake lock is releasable');
has(activity, 'batteryOptimizationLabel()', 'battery-optimization diagnostics');
has(activity, 'openBatterySettings()', 'battery settings shortcut');

console.log('PASS 2026-08-30 reliability checks: outcome reasons, failed-delivery sync, pending events, receipt titles, and screen-off receiver.');
