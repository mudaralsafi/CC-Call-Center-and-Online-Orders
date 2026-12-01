import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTS } from './support/load-ts.mjs';
const storage = () => { const data = new Map(); return { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,String(v)), removeItem: k => data.delete(k) }; };
globalThis.localStorage = storage(); globalThis.sessionStorage = storage();
globalThis.document = { hidden: false };
globalThis.window = {
  location: { pathname: '/' },
  history: { state: null, pushState(value) { this.state = value; }, replaceState(value) { this.state = value; } },
  scrollTo() {},
  setTimeout, clearTimeout,
  CC_CONFIG: { supabaseUrl: 'https://fixture.invalid' },
};
const { OrderingApp } = loadTS('src/app/OrderingApp.tsx');
const { defaultConfig } = loadTS('src/config/defaultConfig.ts');
const { saveDraft, readDraft, emptyDraft } = loadTS('src/app/orderDraft.ts');
const line = { itemKey: 'qa', name: 'QA meal', unit: 5000, qty: 2, notes: ['3 × salad'], optionIds: ['salad','salad','salad'], note: 'no salt' };
function session(id='qa-user') { localStorage.setItem('cc.customer.session.v1', JSON.stringify({ access_token:'fixture-only', refresh_token:'fixture-refresh', expires_at:Date.now()/1000+3600, user:{id} })); }
function app(config = defaultConfig) {
  const a = new OrderingApp({ config, locale:'en', dir:'ltr', t:{'orders.today':'Today'}, onLocale() {} });
  a.setState = (update, callback) => { const prev = a.state; a.state = {...prev, ...(typeof update === 'function' ? update(prev) : update)}; a.componentDidUpdate(a.props, prev); callback?.(); };
  a.refreshTracking = async () => {};
  return a;
}
function reviewedCheckout() {
  const a = app();
  a.state.quote = { subtotal: 10000, finalTotal: 10000 };
  a.state.selectedAddressId = 'original-address';
  a.state.addresses = [{ id: 'original-address' }];
  return a;
}
function journal() {
  let entry;
  window.CustomerSubmission = {
    async begin(scope,payload,draft) { return entry ||= structuredClone({scope,payload,draft}); },
    async peek() { return entry; }, async confirm(scope,key,response) { entry.response = response; },
    async finish() { entry = undefined; }, async reject() { entry = undefined; },
  };
}
test('refresh restores cart quantities, repeat modifiers, item and order notes; invalid storage is safe', () => {
  session(); saveDraft('qa-user',{cart:[line],orderNote:'call on arrival',promo:'QA'});
  assert.deepEqual(app().state.cart,[line]); assert.equal(app().state.orderNote,'call on arrival');
  localStorage.setItem('cc.customer.cart.v1:broken','bad json'); assert.deepEqual(readDraft('broken'),emptyDraft());
  saveDraft('other-user',{cart:[],orderNote:'',promo:''}); session('other-user'); assert.deepEqual(app().state.cart,[]);
});
test('cart storage excludes other React state fields, including the verification code', () => {
  saveDraft('qa-user',{cart:[line],orderNote:'QA',promo:'',code:'do-not-persist',profile:{private:'test'},history:[{}]});
  assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem('cc.customer.cart.v1:qa-user'))).sort(),['cart','orderNote','promo']);
});
test('partial reorder persists valid review entries without affecting another account or discarding the cart', () => {
  const review = { id:'order-a:1',name:'Saved dish',itemKey:'qa',qty:2,options:[['salad',2]],note:'keep the note' };
  session('reorder-owner');
  saveDraft('reorder-owner',{cart:[line],orderNote:'',promo:'',reorderReview:[review,{...review,id:'invalid',options:[['salad',-1]]}]});
  assert.deepEqual(app().state.reorderReview,[review]);
  assert.deepEqual(app().state.cart,[line]);
  session('reorder-other');
  assert.deepEqual(app().state.reorderReview,[]);
});
test('reorder requires a new selection when saved choices exceed the current combined limit', () => {
  const name = { ar:'اختبار', en:'QA meal' };
  const config = {
    ...defaultConfig,
    items:[{ sku:'QA-1',key:'qa',name,price:6000,enabled:true,modifierGroups:['portion'],removable:[] }],
    modifierGroups:[{ key:'portion',type:'quota',enabled:true,min:2,max:3,options:[
      { key:'salad',name,price:0,enabled:true,maxQuantity:3 },
      { key:'hummus',name,price:0,enabled:true,maxQuantity:2 },
    ] }],
  };
  const a = app(config);
  const saved = a.planReorderLine('123:0',{
    sku:'QA-1',name:'Archived meal',qty:2,note:'Saved note',
    modifiers:[{optionId:'salad',quantity:2},{optionId:'hummus',quantity:2}],
  });
  assert.equal(saved.line,undefined);
  assert.equal(saved.review.itemKey,'qa');
  a.state.reorderReview = [saved.review];
  const editor = a.itemEditValues({ kind:'reorder', id:saved.review.id },config.items[0]);
  assert.deepEqual(editor.sel,{});
  assert.equal(editor.qty,2);
  assert.equal(editor.notes,'Saved note');
});
test('guest cart is persisted under the signed-in account before guest storage is removed', async () => {
  localStorage.removeItem('cc.customer.session.v1'); saveDraft('guest',{cart:[line],orderNote:'guest note',promo:''});
  const a=app();a.state.sentPhone='+9647701234567';a.state.code='314159';a.loadAccount=async()=>({id:'qa-customer',phone:'+9647701234567',firstName:'Test',lastName:'Customer'});
  globalThis.fetch=async (url,init)=>{
    assert.equal(url,'https://fixture.invalid/auth/v1/verify');
    assert.deepEqual(JSON.parse(init.body),{phone:'+9647701234567',token:'314159',type:'sms'});
    return new Response(JSON.stringify({access_token:'fixture-only',refresh_token:'fixture-refresh',expires_in:3600,user:{id:'first-sign-in'}}));
  };
  await a.submitPhoneCode();assert.deepEqual(readDraft('first-sign-in').cart,[line]);assert.deepEqual(readDraft('guest'),emptyDraft());
  assert.equal(localStorage.getItem('cc.customer.cart.v1:first-sign-in').includes('314159'),false);
});
test('lost create response survives refresh and resends exactly the same payload and id', async () => {
  session(); journal(); saveDraft('qa-user',{cart:[line],orderNote:'original note',promo:''});
  const a=reviewedCheckout();
  const sent=[]; globalThis.fetch=async (_url,init)=>{sent.push(JSON.parse(init.body)); throw new TypeError('Failed to fetch');};
  await a.placeOrder(); assert.equal(a.state.busy,false); assert(a.state.pendingOrder);
  const b=app(); await b.restorePending(); b.state.orderNote='changed locally'; b.state.selectedAddressId='different-address';
  globalThis.fetch=async (_url,init)=>{sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({order:{orderNo:123,finalTotal:10000,status:'waiting'}}),{status:200});};
  await b.placeOrder(); assert.deepEqual(sent[1],sent[0]); assert.equal(sent[1].generalNotes,'original note');
  assert.equal(b.state.lastOrder.no,'123'); assert.deepEqual(readDraft('qa-user'),emptyDraft()); assert.equal(b.state.pendingOrder,null);
});
test('definite 422 rejection retains cart and allows re-quote with a fresh request id', async () => {
  session(); journal(); saveDraft('qa-user',{cart:[line],orderNote:'',promo:''}); const a=reviewedCheckout();
  globalThis.fetch=async()=>new Response(JSON.stringify({error:'Unavailable item'}),{status:422});
  await a.placeOrder(); assert.equal(a.state.pendingOrder,null); assert.equal(a.state.quote,null); assert.equal(a.state.cart.length,1); assert.equal(a.state.busy,false);
});
test('409 and 503 keep immutable submission and prevent editing the submitted cart', async () => {
  for(const status of [409,503]) {
    session(); journal(); saveDraft('qa-user',{cart:[line],orderNote:'',promo:''}); const a=reviewedCheckout();
    globalThis.fetch=async()=>new Response(JSON.stringify({error:'Retry later'}),{status});
    await a.placeOrder(); assert(a.state.pendingOrder); a.removeLine(0); assert.equal(a.state.cart.length,1); assert.equal(a.state.busy,false);
  }
});
test('successful auth refresh is attempted only once if API continues returning 401', async () => {
  session(); const {customerRequest}=loadTS('src/api/cityCenterGateway.ts'); let refresh=0,requests=0;
  globalThis.fetch=async url=>{if(String(url).includes('/auth/')){refresh++; return new Response(JSON.stringify({access_token:'fixture-only',refresh_token:'fixture-refresh',expires_in:3600,user:{id:'qa-user'}}));} requests++; return new Response(JSON.stringify({error:'Unauthorized'}),{status:401});};
  await assert.rejects(customerRequest('orders'),/Unauthorized/); assert.equal(refresh,1); assert.equal(requests,2);
});
