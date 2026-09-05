const fs = require('fs');
const path = require('path');

const web = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const sql = fs.readFileSync(
  path.join(__dirname, '..', '..', 'backend-supabase', 'migrations', '20260901083619_align_terminal_order_cancellation_rules.sql'),
  'utf8'
);

const requireText = (source, value, label) => {
  if (!source.includes(value)) throw new Error(`Missing ${label}: ${value}`);
};
const rejectText = (source, value, label) => {
  if (source.includes(value)) throw new Error(`Unexpected ${label}: ${value}`);
};

requireText(html, 'STAGING v10.81.0', 'web release identity');
requireText(html, 'data-admin-ui-version="10.81.0"', 'admin UI release identity');
requireText(web, "if(role==='Admin')return['waiting','accepted','dispatched'].includes(o?.status)", 'Admin cancellation UI rule');
rejectText(web, "['waiting','accepted','dispatched','failed','delivered'].includes(o?.status)", 'terminal cancellation UI rule');

requireText(sql, "when ''admin_cancel'' then v_order.status in (''waiting'',''accepted'',''dispatched'')", 'durable Admin cancellation rule');
requireText(sql, "old.status in (''delivered'',''failed'',''cancelled'')", 'terminal-state invariant');
requireText(sql, "v_old := '(v_current in (''failed'',''delivered'') and v_new_status = ''cancelled'')'", 'legacy direct-transition removal');

console.log('PASS v10.70 terminal-order cancellation checks.');
