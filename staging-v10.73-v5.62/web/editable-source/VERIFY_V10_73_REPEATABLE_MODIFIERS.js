const fs=require('fs');
const path=require('path');
const root=__dirname;
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const requireText=(source,value,label)=>{if(!source.includes(value))throw new Error(`Missing ${label}: ${value}`)};

const html=read('index.html');
const app=read('app.js');
const admin=read('modifier_groups.js');
const agentCss=read('agent_ui_v10_57.css');
const adminCss=read('styles.css');

requireText(html,'STAGING v10.80.0','release title');
requireText(app,"const ENV_LABEL='STAGING'",'staging environment label');
requireText(app,'https://crtaidddnnybksaupidx.supabase.co','staging backend routing');
requireText(html,'data-admin-ui-version="10.80.0"','release identity');
requireText(admin,'data-opt="repeatable"','admin repeatable control');
requireText(admin,'data-opt="maxQuantity"','admin maximum-quantity control');
requireText(admin,'row.repeatable','runtime option repeatability');
requireText(app,'data-mod-quantity','agent modifier quantity counter');
requireText(app,'modifierLineAmount','quantity-aware pricing');
requireText(app,'price:+option.dataset.price,quantity','modifier quantity payload');
requireText(app,'group.dataset.selectedCount','quantity-aware group limit');
requireText(agentCss,'.mod-option-quantity','quantity-control styling');
requireText(adminCss,'.modifier-option-repeat','admin repeat-control styling');

console.log('PASS v10.73 repeatable modifier quantity workflow.');
