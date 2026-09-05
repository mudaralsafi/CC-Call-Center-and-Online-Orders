const fs=require('fs');
const path=require('path');
const vm=require('vm');
const app=fs.readFileSync(path.join(__dirname,'app.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'agent_ui_v10_57.css'),'utf8');
const detail=fs.readFileSync(path.join(__dirname,'v9_features.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');

function requireText(source,text,label){if(!source.includes(text))throw new Error(`Missing ${label}: ${text}`)}

requireText(html,'STAGING v10.81.0','release title');
requireText(html,'data-admin-ui-version="10.81.0"','release identity');
requireText(app,'data-max-select="${max}"','configured maximum on each modifier group');
requireText(app,"input.disabled=atMax&&!input.checked",'immediate maximum-selection lock');
requireText(app,'modifierRuleText(min,max,checked)','live selection counter');
requireText(app,'bindModifierSelectionRules()','modifier rule binding');
requireText(css,'min-height:54px','large modifier tap target');
requireText(css,'.mod-option.selected','strong selected modifier state');
requireText(css,'.mod-option.selection-disabled','disabled over-limit options');
requireText(css,'#menuPage .cart-modifier-list span,.review-modifier,.order-detail-mods span','consistent modifier chips');
requireText(detail,'class="order-detail-mods"','order-details modifier rendering');

function sourceFunction(name,nextName){
  const start=app.indexOf(`function ${name}(`),end=app.indexOf(`function ${nextName}(`,start);
  if(start<0||end<0)throw new Error(`Could not isolate ${name}`);
  return app.slice(start,end);
}
const sandbox={dashboardText:(ar,en)=>en};
vm.createContext(sandbox);
vm.runInContext(sourceFunction('modifierRuleText','updateModifierGroupState')+sourceFunction('updateModifierGroupState','bindModifierSelectionRules'),sandbox);
function fakeOption(checked=false){
  const classes=new Set();
  const input={checked,disabled:false};
  const option={dataset:{},querySelector:selector=>selector==='input'?input:null,classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)},setAttribute(){}};
  return{option,input,classes};
}
function fakeGroup(min,max,type,selected,total){
  const options=Array.from({length:total},(_,i)=>fakeOption(i<selected)),classes=new Set(),rule={textContent:''};
  return{options,group:{dataset:{minSelect:String(min),maxSelect:String(max),groupType:type},querySelectorAll:selector=>selector==='.mod-option'?options.map(x=>x.option):options.map(x=>x.input),querySelector:()=>rule,classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)}},rule,classes};
}
const limited=fakeGroup(0,5,'multi',5,7);sandbox.updateModifierGroupState(limited.group);
if(!limited.options[5].input.disabled||limited.options[0].input.disabled)throw new Error('Maximum selection lock did not disable only unselected choices.');
limited.options[0].input.checked=false;sandbox.updateModifierGroupState(limited.group);
if(limited.options.some(x=>x.input.disabled))throw new Error('Choices did not re-enable after dropping below the maximum.');
const single=fakeGroup(1,1,'single',1,3);sandbox.updateModifierGroupState(single.group);
if(single.options.some(x=>x.input.disabled))throw new Error('Radio choices must remain switchable at their one-choice maximum.');

console.log('PASS v10.72 modifier sizing, visual consistency, and selection-limit safeguards.');
