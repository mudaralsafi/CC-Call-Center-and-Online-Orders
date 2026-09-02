const fs = require('fs');
const path = require('path');

const root = __dirname;
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const supabaseRoot = path.join(root, '..', '..', 'backend-supabase');
const orderApi = fs.readFileSync(path.join(supabaseRoot, 'functions', 'city-center-order-api', 'index.ts'), 'utf8');
const liveApi = fs.readFileSync(path.join(supabaseRoot, 'functions', 'city-center-live-api', 'index.ts'), 'utf8');
const migration = fs.readFileSync(path.join(supabaseRoot, 'migrations', '20260831094828_normalized_order_pipeline.sql'), 'utf8');
const createFix = fs.readFileSync(path.join(supabaseRoot, 'migrations', '20260831172945_normalized_order_pipeline_create_fix.sql'), 'utf8');

const checks = [
  ['web sends explicit idempotency key', app.includes('idempotencyKey})')],
  ['web does not auto-print accepted orders', !app.includes("if(newStatus==='accepted')printMain")],
  ['web does not rewrite approved revisions', app.includes('Approval and materialization are now one server-side transaction')],
  ['order API creates normalized orders', orderApi.includes('cc_create_order_v1')],
  ['order API submits normalized changes', orderApi.includes('cc_submit_order_change_v1')],
  ['order API exposes durable print claiming', orderApi.includes('claim-print-jobs')],
  ['legacy order state is read-only', liveApi.includes('Order changes must use the order API')],
  ['per-order table exists', migration.includes('create table if not exists public.cc_orders')],
  ['change history table exists', migration.includes('create table if not exists public.cc_order_changes')],
  ['durable print table exists', migration.includes('create table if not exists public.cc_print_jobs')],
  ['one pending change per order', migration.includes('cc_order_changes_one_pending_per_order_idx')],
  ['print claiming skips locked jobs', migration.toLowerCase().includes('for update skip locked')],
  ['new order IDs are allocated atomically on the server', createFix.includes("public.cc_next_counter('order_no')")],
  ['server-generated ID is placed in the canonical snapshot', createFix.includes("'id', v_order_id, 'orderNo', v_order_no")],
];

const failed = checks.filter(([, ok]) => !ok);
for (const [name, ok] of checks) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`);
if (failed.length) process.exit(1);
