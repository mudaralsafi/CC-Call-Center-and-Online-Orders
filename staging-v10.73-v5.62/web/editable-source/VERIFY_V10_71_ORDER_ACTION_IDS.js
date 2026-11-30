const fs = require('fs');
const path = require('path');

const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const features = fs.readFileSync(path.join(__dirname, 'v9_features.js'), 'utf8');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const reviseBlock = app.slice(
  app.indexOf('async function reviseOrder(id)'),
  app.indexOf('function orderDueNow', app.indexOf('async function reviseOrder(id)'))
);

const requireText = (source, value, label) => {
  if (!source.includes(value)) throw new Error(`Missing ${label}: ${value}`);
};
const rejectText = (source, value, label) => {
  if (source.includes(value)) throw new Error(`Unexpected ${label}: ${value}`);
};

requireText(html, 'STAGING v10.83.0', 'release title');
requireText(html, 'data-admin-ui-version="10.83.0"', 'release identity');
requireText(app, 'openOrderAction(card.dataset.order,b.dataset.act)', 'string-safe list action routing');
requireText(app, 'orders().find(o=>String(o.id)===String(id))', 'string-safe operational order lookup');
requireText(app, 'findKnownOrder(id)', 'shared operational/history lookup');
requireText(reviseBlock, "await fetchCurrentOrderAtomic(id)", 'fresh order status before a quick note');
requireText(reviseBlock, "if(orderRevisionMode(order)==='locked')", 'text-revision permission gate');
requireText(features, 'openOrderAction(o.id,a)', 'string-safe details action routing');

rejectText(app, 'openOrderAction(+card.dataset.order', 'numeric list action coercion');
rejectText(features, 'openOrderAction(Number(o.id)', 'numeric details action coercion');
rejectText(reviseBlock, "if(orderRevisionMode(order)!=='full')", 'full-only quick-note gate');

console.log('PASS v10.71 string order-ID action routing and accepted-note checks.');
