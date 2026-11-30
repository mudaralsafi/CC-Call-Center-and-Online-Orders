const fs = require('fs');
const path = require('path');
const read = (base, file) => fs.readFileSync(path.join(base, file), 'utf8');
const web = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const backendRoot = path.join(__dirname, '..', '..', 'backend-supabase');
const androidRoot = path.join(__dirname, '..', '..', 'android', 'source');
const edge = read(backendRoot, 'functions/city-center-order-api/index.ts');
const schema = read(backendRoot, 'migrations/20260901074523_authoritative_order_state_machine.sql');
const replay = read(backendRoot, 'migrations/20260901074533_harden_order_change_idempotency.sql');
const createReplay = read(backendRoot, 'migrations/20260901074545_harden_order_creation_idempotency.sql');
const outcomePath = read(backendRoot, 'migrations/20260901074557_fix_outcome_reason_json_path.sql');
const activity = read(androidRoot, 'app/src/main/java/com/citycentercallcenter/MainActivity.java');
const repository = read(androidRoot, 'app/src/main/java/com/citycentercallcenter/NativeRepository.java');
const model = read(androidRoot, 'app/src/main/java/com/citycentercallcenter/OrderModel.java');
const requireText = (text, value, label) => { if (!text.includes(value)) throw new Error(`Missing ${label}: ${value}`); };

requireText(schema, 'cc_canonicalize_order_snapshot_v1', 'server canonicalization');
requireText(schema, 'accepted orders may only change items, modifiers, quantities, and notes', 'accepted-order protected-field lock');
requireText(schema, 'cc_resolve_order_change_v1', 'atomic modification resolution');
requireText(schema, "v_decision = 'reject'", 'modification rejection branch');
requireText(schema, "old.status in ('delivered','failed')", 'terminal-state immutability');
requireText(replay, 'request_fingerprint', 'request fingerprint storage');
requireText(replay, 'idempotency key was already used for different order changes', 'idempotency collision rejection');
requireText(createReplay, 'create_request_fingerprint', 'creation request fingerprint');
requireText(createReplay, "'createdAt', v_now", 'server-owned creation timestamp');
requireText(createReplay, 'client request id was already used for a different order', 'creation idempotency collision rejection');
requireText(outcomePath, "'{failedReasonId}''::text[]", 'failed-delivery reason JSON path repair');
requireText(outcomePath, "'{cancelReasonId}''::text[]", 'order-rejection reason JSON path repair');

requireText(edge, 'validateOutcomeReason("modificationRejectionReasons"', 'server-side rejection reason validation');
requireText(edge, 'cc_resolve_order_change_v1', 'Edge Function authoritative resolver');
requireText(web, 'async function confirmAcceptedOrderEdit(order)', 'narrow accepted-order editor');
requireText(web, 'snapshot.items=JSON.parse(JSON.stringify(state.cart))', 'accepted item editing');
requireText(web, "snapshot.generalNotes=String($('generalNotes').value||'').trim()", 'accepted note editing');
requireText(web, "decision:'reject',reasonId,reason", 'web modification rejection');
requireText(html, 'modificationRejectionReasonAdminList', 'Admin-managed modification rejection reasons');

requireText(model, 'hasPendingBranchEvent()', 'unified Android pending-event gate');
requireText(activity, 'latest.hasPendingBranchEvent()', 'final Android transition guard');
requireText(activity, 'showModificationRejectionDialog', 'Android modification rejection UI');
requireText(repository, 'void rejectRevision', 'Android modification rejection API path');

console.log('PASS v10.69 authoritative order state-machine checks.');
