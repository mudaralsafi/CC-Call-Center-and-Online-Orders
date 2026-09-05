// Offline behavioral gate. Node 24+ is required for the actual TS handler tests.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {spawnSync}=require('node:child_process');
assert(Number(process.versions.node.split('.')[0])>=24,'Use Node 24 or newer');
const root=path.resolve(__dirname,'../../..');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
assert(html.includes('STAGING v10.82.0'));
assert(html.indexOf('durable_outbox.js?v=')<html.indexOf('src="app.js?v='));
assert(html.indexOf('order_submission_ui.js?v=')>html.indexOf('src="app.js?v='));
const tests=['caller.test.cjs','edge.test.cjs','outbox.test.cjs'].map(f=>path.join(root,'tests/call-center-submissions',f));
const result=spawnSync(process.execPath,['--test','--test-isolation=none',...tests],{cwd:root,stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
