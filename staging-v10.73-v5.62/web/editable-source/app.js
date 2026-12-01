const DEFAULT_MENU=[{"sku": "CC-1001", "name": "Chicken Shawarma", "category": "Shawarma", "price": 6000, "defaultColor": "#111827"}, {"sku": "CC-1002", "name": "Beef Shawarma", "category": "Shawarma", "price": 6500, "defaultColor": "#111827"}, {"sku": "CC-1003", "name": "Arabic Shawarma", "category": "Shawarma", "price": 7000, "defaultColor": "#111827"}, {"sku": "CC-1004", "name": "Shawarma Saj", "category": "Shawarma", "price": 7500, "defaultColor": "#111827"}, {"sku": "CC-1005", "name": "Double Shawarma", "category": "Shawarma", "price": 8000, "defaultColor": "#111827"}, {"sku": "CC-1006", "name": "Shawarma Meal", "category": "Shawarma", "price": 8500, "defaultColor": "#111827"}, {"sku": "CC-1007", "name": "Shawarma Box", "category": "Shawarma", "price": 9000, "defaultColor": "#111827"}, {"sku": "CC-1008", "name": "Chicken Burger", "category": "Burgers", "price": 6500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1009", "name": "Beef Burger", "category": "Burgers", "price": 7000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1010", "name": "Cheese Burger", "category": "Burgers", "price": 7500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1011", "name": "Double Beef Burger", "category": "Burgers", "price": 8000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1012", "name": "Double Chicken Burger", "category": "Burgers", "price": 8500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1013", "name": "Spicy Chicken Burger", "category": "Burgers", "price": 9000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1014", "name": "Mushroom Burger", "category": "Burgers", "price": 9500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1015", "name": "2 Pc Chicken Meal", "category": "Fried Chicken", "price": 9000, "defaultColor": "#1f2937"}, {"sku": "CC-1016", "name": "3 Pc Chicken Meal", "category": "Fried Chicken", "price": 9500, "defaultColor": "#1f2937"}, {"sku": "CC-1017", "name": "4 Pc Chicken Meal", "category": "Fried Chicken", "price": 10000, "defaultColor": "#1f2937"}, {"sku": "CC-1018", "name": "6 Pc Chicken Bucket", "category": "Fried Chicken", "price": 10500, "defaultColor": "#1f2937"}, {"sku": "CC-1019", "name": "9 Pc Chicken Bucket", "category": "Fried Chicken", "price": 11000, "defaultColor": "#1f2937"}, {"sku": "CC-1020", "name": "12 Pc Chicken Bucket", "category": "Fried Chicken", "price": 11500, "defaultColor": "#1f2937"}, {"sku": "CC-1021", "name": "Spicy Chicken Meal", "category": "Fried Chicken", "price": 12000, "defaultColor": "#1f2937"}, {"sku": "CC-1022", "name": "Margherita Pizza", "category": "Pizza", "price": 10000, "defaultColor": "#78350f"}, {"sku": "CC-1023", "name": "Pepperoni Pizza", "category": "Pizza", "price": 10500, "defaultColor": "#78350f"}, {"sku": "CC-1024", "name": "Chicken Pizza", "category": "Pizza", "price": 11000, "defaultColor": "#78350f"}, {"sku": "CC-1025", "name": "BBQ Chicken Pizza", "category": "Pizza", "price": 11500, "defaultColor": "#78350f"}, {"sku": "CC-1026", "name": "Vegetable Pizza", "category": "Pizza", "price": 12000, "defaultColor": "#78350f"}, {"sku": "CC-1027", "name": "Four Cheese Pizza", "category": "Pizza", "price": 12500, "defaultColor": "#78350f"}, {"sku": "CC-1028", "name": "Supreme Pizza", "category": "Pizza", "price": 13000, "defaultColor": "#78350f"}, {"sku": "CC-1029", "name": "Zinger", "category": "Sandwiches", "price": 6500, "defaultColor": "#374151"}, {"sku": "CC-1030", "name": "Escalope", "category": "Sandwiches", "price": 7000, "defaultColor": "#374151"}, {"sku": "CC-1031", "name": "Chicken Fillet", "category": "Sandwiches", "price": 7500, "defaultColor": "#374151"}, {"sku": "CC-1032", "name": "Steak Sandwich", "category": "Sandwiches", "price": 8000, "defaultColor": "#374151"}, {"sku": "CC-1033", "name": "Club Sandwich", "category": "Sandwiches", "price": 8500, "defaultColor": "#374151"}, {"sku": "CC-1034", "name": "Crispy Chicken", "category": "Sandwiches", "price": 9000, "defaultColor": "#374151"}, {"sku": "CC-1035", "name": "Italian Saj", "category": "Sandwiches", "price": 9500, "defaultColor": "#374151"}, {"sku": "CC-1036", "name": "Zinger Meal", "category": "Meals", "price": 9000, "defaultColor": "#3f3f46"}, {"sku": "CC-1037", "name": "Burger Meal", "category": "Meals", "price": 9500, "defaultColor": "#3f3f46"}, {"sku": "CC-1038", "name": "Shawarma Meal Plus", "category": "Meals", "price": 10000, "defaultColor": "#3f3f46"}, {"sku": "CC-1039", "name": "Family Meal 1", "category": "Meals", "price": 10500, "defaultColor": "#3f3f46"}, {"sku": "CC-1040", "name": "Family Meal 2", "category": "Meals", "price": 11000, "defaultColor": "#3f3f46"}, {"sku": "CC-1041", "name": "Combo Meal", "category": "Meals", "price": 11500, "defaultColor": "#3f3f46"}, {"sku": "CC-1042", "name": "City Center Meal", "category": "Meals", "price": 12000, "defaultColor": "#3f3f46"}, {"sku": "CC-1043", "name": "Small Fries", "category": "Fries & Sides", "price": 3000, "defaultColor": "#292524"}, {"sku": "CC-1044", "name": "Medium Fries", "category": "Fries & Sides", "price": 3500, "defaultColor": "#292524"}, {"sku": "CC-1045", "name": "Large Fries", "category": "Fries & Sides", "price": 4000, "defaultColor": "#292524"}, {"sku": "CC-1046", "name": "Curly Fries", "category": "Fries & Sides", "price": 4500, "defaultColor": "#292524"}, {"sku": "CC-1047", "name": "Cheese Fries", "category": "Fries & Sides", "price": 5000, "defaultColor": "#292524"}, {"sku": "CC-1048", "name": "Loaded Fries", "category": "Fries & Sides", "price": 5500, "defaultColor": "#292524"}, {"sku": "CC-1049", "name": "Potato Wedges", "category": "Fries & Sides", "price": 6000, "defaultColor": "#292524"}, {"sku": "CC-1050", "name": "Mozzarella Sticks", "category": "Appetizers", "price": 4500, "defaultColor": "#111827"}, {"sku": "CC-1051", "name": "Chicken Strips", "category": "Appetizers", "price": 5000, "defaultColor": "#111827"}, {"sku": "CC-1052", "name": "Onion Rings", "category": "Appetizers", "price": 5500, "defaultColor": "#111827"}, {"sku": "CC-1053", "name": "Jalapeno Bites", "category": "Appetizers", "price": 6000, "defaultColor": "#111827"}, {"sku": "CC-1054", "name": "Chicken Wings", "category": "Appetizers", "price": 6500, "defaultColor": "#111827"}, {"sku": "CC-1055", "name": "Garlic Bread", "category": "Appetizers", "price": 7000, "defaultColor": "#111827"}, {"sku": "CC-1056", "name": "Cheese Balls", "category": "Appetizers", "price": 7500, "defaultColor": "#111827"}, {"sku": "CC-1057", "name": "Coleslaw", "category": "Salads", "price": 3500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1058", "name": "Caesar Salad", "category": "Salads", "price": 4000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1059", "name": "Chicken Caesar", "category": "Salads", "price": 4500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1060", "name": "Garden Salad", "category": "Salads", "price": 5000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1061", "name": "Greek Salad", "category": "Salads", "price": 5500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1062", "name": "Corn Salad", "category": "Salads", "price": 6000, "defaultColor": "#7f1d1d"}, {"sku": "CC-1063", "name": "Small Side Salad", "category": "Salads", "price": 6500, "defaultColor": "#7f1d1d"}, {"sku": "CC-1064", "name": "Garlic Sauce", "category": "Sauces", "price": 750, "defaultColor": "#1f2937"}, {"sku": "CC-1065", "name": "Ranch", "category": "Sauces", "price": 1000, "defaultColor": "#1f2937"}, {"sku": "CC-1066", "name": "Honey Mustard", "category": "Sauces", "price": 1250, "defaultColor": "#1f2937"}, {"sku": "CC-1067", "name": "Signature Sauce", "category": "Sauces", "price": 1500, "defaultColor": "#1f2937"}, {"sku": "CC-1068", "name": "BBQ Sauce", "category": "Sauces", "price": 1750, "defaultColor": "#1f2937"}, {"sku": "CC-1069", "name": "Spicy Sauce", "category": "Sauces", "price": 2000, "defaultColor": "#1f2937"}, {"sku": "CC-1070", "name": "Cheese Sauce", "category": "Sauces", "price": 2250, "defaultColor": "#1f2937"}, {"sku": "CC-1071", "name": "Pepsi", "category": "Drinks", "price": 1500, "defaultColor": "#78350f"}, {"sku": "CC-1072", "name": "Diet Pepsi", "category": "Drinks", "price": 1750, "defaultColor": "#78350f"}, {"sku": "CC-1073", "name": "7UP", "category": "Drinks", "price": 2000, "defaultColor": "#78350f"}, {"sku": "CC-1074", "name": "Mirinda", "category": "Drinks", "price": 2250, "defaultColor": "#78350f"}, {"sku": "CC-1075", "name": "Water", "category": "Drinks", "price": 2500, "defaultColor": "#78350f"}, {"sku": "CC-1076", "name": "Orange Juice", "category": "Drinks", "price": 2750, "defaultColor": "#78350f"}, {"sku": "CC-1077", "name": "Ayran", "category": "Drinks", "price": 3000, "defaultColor": "#78350f"}, {"sku": "CC-1078", "name": "Kids Burger Meal", "category": "Kids", "price": 6500, "defaultColor": "#374151"}, {"sku": "CC-1079", "name": "Kids Chicken Meal", "category": "Kids", "price": 7000, "defaultColor": "#374151"}, {"sku": "CC-1080", "name": "Kids Nuggets Meal", "category": "Kids", "price": 7500, "defaultColor": "#374151"}, {"sku": "CC-1081", "name": "Kids Shawarma Meal", "category": "Kids", "price": 8000, "defaultColor": "#374151"}, {"sku": "CC-1082", "name": "Kids Pizza Meal", "category": "Kids", "price": 8500, "defaultColor": "#374151"}, {"sku": "CC-1083", "name": "Kids Strips Meal", "category": "Kids", "price": 9000, "defaultColor": "#374151"}, {"sku": "CC-1084", "name": "Kids Mini Meal", "category": "Kids", "price": 9500, "defaultColor": "#374151"}, {"sku": "CC-1085", "name": "Chocolate Cake", "category": "Desserts", "price": 3500, "defaultColor": "#3f3f46"}, {"sku": "CC-1086", "name": "Cheesecake", "category": "Desserts", "price": 4000, "defaultColor": "#3f3f46"}, {"sku": "CC-1087", "name": "Brownie", "category": "Desserts", "price": 4500, "defaultColor": "#3f3f46"}, {"sku": "CC-1088", "name": "Donut", "category": "Desserts", "price": 5000, "defaultColor": "#3f3f46"}, {"sku": "CC-1089", "name": "Ice Cream", "category": "Desserts", "price": 5500, "defaultColor": "#3f3f46"}, {"sku": "CC-1090", "name": "Cookie", "category": "Desserts", "price": 6000, "defaultColor": "#3f3f46"}, {"sku": "CC-1091", "name": "Kunafa Cup", "category": "Desserts", "price": 6500, "defaultColor": "#3f3f46"}, {"sku": "CC-1092", "name": "Chicken Rizo", "category": "Rice", "price": 6500, "defaultColor": "#292524"}, {"sku": "CC-1093", "name": "Spicy Rizo", "category": "Rice", "price": 7000, "defaultColor": "#292524"}, {"sku": "CC-1094", "name": "Beef Rice", "category": "Rice", "price": 7500, "defaultColor": "#292524"}, {"sku": "CC-1095", "name": "Chicken Rice", "category": "Rice", "price": 8000, "defaultColor": "#292524"}, {"sku": "CC-1096", "name": "Family Rice", "category": "Rice", "price": 8500, "defaultColor": "#292524"}, {"sku": "CC-1097", "name": "Rice Side", "category": "Rice", "price": 9000, "defaultColor": "#292524"}, {"sku": "CC-1098", "name": "Rizo Bowl", "category": "Rice", "price": 9500, "defaultColor": "#292524"}, {"sku": "CC-1099", "name": "Extra Cheese", "category": "Extras", "price": 1000, "defaultColor": "#111827"}, {"sku": "CC-1100", "name": "Extra Chicken", "category": "Extras", "price": 1250, "defaultColor": "#111827"}, {"sku": "CC-1101", "name": "Extra Beef", "category": "Extras", "price": 1500, "defaultColor": "#111827"}, {"sku": "CC-1102", "name": "Extra Bread", "category": "Extras", "price": 1750, "defaultColor": "#111827"}, {"sku": "CC-1103", "name": "Extra Pickles", "category": "Extras", "price": 2000, "defaultColor": "#111827"}, {"sku": "CC-1104", "name": "Extra Jalapeno", "category": "Extras", "price": 2250, "defaultColor": "#111827"}, {"sku": "CC-1105", "name": "Extra Sauce", "category": "Extras", "price": 2500, "defaultColor": "#111827"}]; const DEFAULT_CATEGORIES=["Shawarma", "Burgers", "Fried Chicken", "Pizza", "Sandwiches", "Meals", "Fries & Sides", "Appetizers", "Salads", "Sauces", "Drinks", "Kids", "Desserts", "Rice", "Extras"]; let CATEGORIES=JSON.parse(localStorage.getItem('cc76_categories')||JSON.stringify(DEFAULT_CATEGORIES));
/* City Center Desktop v10.73 STAGING - repeatable modifier quantities. */
const DEFAULT_BRANCHES=['Harithiya','Saydia','Naseem','Baghdad Mall','Babylon Mall','Jadriya Mall']; let BRANCHES=(()=>{try{const x=JSON.parse(localStorage.getItem('cc6_branches')||'null');return Array.isArray(x)&&x.length?x:DEFAULT_BRANCHES.slice()}catch{return DEFAULT_BRANCHES.slice()}})();
const ROLE_PERMS={
 'Call Center Agent':{discount:false,cancelAfterDispatch:false,flags:true,admin:false,supervisor:false},
 'Branch Manager':{discount:false,cancelAfterDispatch:false,flags:false,admin:false,supervisor:false},
 'Supervisor':{discount:false,cancelAfterDispatch:false,flags:false,admin:false,supervisor:true},
 'Admin':{discount:false,cancelAfterDispatch:true,flags:true,admin:true,supervisor:true}};
const MODS={default:[{name:'Preparation',type:'multi',options:[['No Pickles',0],['No Onion',0],['No Sauce',0],['Extra Cheese',1000],['Extra Sauce',500]]}],Pizza:[{name:'Size',type:'single',required:true,options:[['Medium',0],['Large',4000]]},{name:'Extras',type:'multi',options:[['Extra Cheese',2000],['Extra Chicken',2500],['No Olives',0]]}], 'Fried Chicken':[{name:'Flavor',type:'single',required:true,options:[['Original',0],['Spicy',0]]},{name:'Extras',type:'multi',options:[['Extra Garlic Sauce',500],['Extra Coleslaw',1000]]}], 'Fries & Sides':[{name:'Extras',type:'multi',options:[['Cheese Sauce',1000],['Spicy Seasoning',0],['No Salt',0]]}]};
const ENV_LABEL='STAGING';
const $=id=>document.getElementById(id), uiLocale=()=>window.CCI18N?.language==='ar'?'ar-IQ-u-nu-latn':'en-US', money=n=>Number(n||0).toLocaleString('en-US')+(window.CCI18N?.language==='ar'?' د.ع':' IQD'), phoneNorm=s=>String(s||'').replace(/\D/g,''), validPhone=s=>/^07\d{9}$/.test(phoneNorm(s));
const phoneFormatMessage=()=>dashboardText('أدخل رقم هاتف مكوّناً من 11 رقماً: 07XXXXXXXXX','Enter exactly 11 digits in the format 07XXXXXXXXX.');
const phoneStartMessage=()=>dashboardText('أدخل رقم هاتف الزبون للبدء.','Enter the customer phone number to begin.');
const phoneRemainingMessage=count=>dashboardIsArabic()?`متبقي ${count} رقم`:`${count} digit${count===1?'':'s'} remaining.`;
let state={page:'dashboard',customer:null,address:null,cart:[],category:CATEGORIES[0],availabilityCategory:CATEGORIES[0],availabilitySearch:'',availabilityFilter:'all',modalItem:null,modalMode:'add',modalEditIndex:null,customMode:false,customSku:null,branchTab:'active',adminTab:'branch',editingAddressId:null,editingAreaRouteId:null,editingOrderId:null,editingOrderBaseStatus:null,editingOrderContentVersion:null,reopenedSubmissionId:null,reviewAutoBranch:null,reviewSelectedBranch:null,reviewBranchManual:false,soundEnabled:false,lastAlertAt:0,sessionRole:null,sessionBranch:null,loginTarget:null,complaintCustomerPhone:null,complaintOrderId:null,complaintMode:null,sessionUser:null,editingUserId:null,customerMode:'none',customerProfileSaved:false,customerProfileBaseline:null,addressBeforeDraft:null,repeatLastPendingAddressConfirm:false,phoneSuggestionIndex:-1,dashboardBranchFilter:'',deviceHealth:{},deviceHealthOfflineAfterSeconds:30,deviceHealthServerTime:0,deviceHealthFetchedAt:0,deviceHealthStatus:'checking',deviceHealthLastAttemptAt:0};
const LIVE_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-live-api-v3";
const CORE_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-live-api";
const ORDER_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-order-api";
const BRANCH_OPS_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-branch-ops-api";
const DEVICE_HEALTH_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-device-health-api";
const USER_DELETE_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-user-delete";
const SESSION_PERSIST_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-session-persistence";
const SELF_PASSWORD_API="https://crtaidddnnybksaupidx.supabase.co/functions/v1/city-center-self-password";
const LIVE_KEYS=new Set(['cc74_menu','cc76_categories','cc74_item_mods','cc6_customers','cc6_area_routes','cc6_orders','cc6_complaints','cc6_audit','cc6_avail','cc6_modifier_avail','cc6_branch_load','cc6_hours','cc6_layout','cc6_branches']);
const IS_ANDROID_CLIENT=(()=>{try{return new URLSearchParams(location.search).get('cc_android')==='1'||!!window.CityCenterAndroid}catch{return!!window.CityCenterAndroid}})();
if(IS_ANDROID_CLIENT)document.documentElement.classList.add('cc-android-client');
let sessionPersistent=localStorage.getItem('cc_keep_signed_in')==='1';
if(!sessionPersistent&&localStorage.getItem('cc_live_token')){sessionPersistent=true;localStorage.setItem('cc_keep_signed_in','1')}
let liveToken=(sessionPersistent?localStorage.getItem('cc_live_token'):sessionStorage.getItem('cc_live_token'))||'';
let liveVersions={},liveCursor=new Date(0).toISOString(),livePollTimer=null,deviceHealthTimer=null,liveApplying=false,livePollInFlight=false,deviceHealthPollInFlight=false;
let livePollFailures=0,liveOrdersCheckpoint='',lastFullReconcile=0,liveSyncTail=Promise.resolve();
const liveQueues={};
let orderMemoryCache;
const store=(k,d)=>{if(k==='cc6_orders'&&orderMemoryCache!==undefined)return orderMemoryCache;let value;try{value=JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch{value=JSON.parse(JSON.stringify(d))}if(k==='cc6_orders')orderMemoryCache=value;return value};
function cacheOrderProjection(value){
 orderMemoryCache=value;
 try{localStorage.setItem('cc6_orders',JSON.stringify(value))}catch{
  // Cache persistence is optional; it must not turn a committed order into a failure.
  try{localStorage.removeItem('cc6_orders')}catch{}
  console.warn('Order cache is memory-only; reconnect to restore it after reloading.');
 }
}
window.addEventListener('storage',e=>{if(e.key==='cc6_orders'||e.key===null)orderMemoryCache=undefined});
const liveChipState={status:'',ok:false};
function renderLiveChip(){const el=$('liveChip');if(!el)return;const status=String(liveChipState.status||'');const translated=window.CCI18N?.t?window.CCI18N.t(status):status;const env=window.CCI18N?.language==='ar'?(ENV_LABEL==='LIVE'?'مباشر':ENV_LABEL==='STAGING'?'تجريبي':ENV_LABEL):ENV_LABEL;const next=env+' · '+translated;if(el.textContent!==next)el.textContent=next;el.classList.toggle('live-ok',!!liveChipState.ok);el.classList.toggle('live-bad',!liveChipState.ok);el.dataset.liveState=status;el.dataset.liveOk=String(!!liveChipState.ok)}
function setLiveChip(text,ok=false){const status=String(text||''),good=!!ok;if(liveChipState.status===status&&liveChipState.ok===good)return;liveChipState.status=status;liveChipState.ok=good;renderLiveChip()}
window.renderLiveChip=renderLiveChip;
async function apiFetch(base,path,options={},timeoutMs=8000){
 const requestToken=liveToken;
 const headers={'Content-Type':'application/json',...(options.headers||{})};
 if(requestToken)headers.Authorization='Bearer '+requestToken;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),timeoutMs);
 try{
 const r=await fetch(base+(path?'/'+path:''),{...options,headers,signal:controller.signal});
 let body;try{body=await r.json()}catch{throw new Error('Invalid server response')}
 if(r.status===401&&path!=='login'&&requestToken===liveToken){showLoggedOut('Your session expired. Please sign in again.');setLiveChip('session expired',false)}
 return{r,body};
 }finally{clearTimeout(timeout)}
}
async function liveFetch(path,options={}){return apiFetch(LIVE_API,path,options)}
async function coreFetch(path,options={}){return apiFetch(CORE_API,path,options)}
async function orderFetch(path,options={}){
 return apiFetch(ORDER_API,path,options);
}
const onlineComplaintInbox={token:null,lastCheck:0,checking:false,count:0,lastListCheck:0,listRequest:0,signature:''};
function resetOnlineComplaints(token=null){
 Object.assign(onlineComplaintInbox,{token,lastCheck:0,checking:false,count:0,lastListCheck:0,signature:''});
 onlineComplaintInbox.listRequest++;
 $('customerOnlineComplaintList')?.replaceChildren();
 if($('customerOnlineComplaints'))$('customerOnlineComplaints').hidden=true;
 renderOnlineComplaintBadge();
}
function canReadOnlineComplaints(){
 return Boolean(liveToken)&&['Call Center Agent','Admin'].includes(currentRole());
}
function complaintRequest(path,body={}){
 return orderFetch(path,{method:'POST',body:JSON.stringify(body)});
}
function renderOnlineComplaintBadge(){
 const badge=$('dashboardOnlineComplaintCount');
 if(!badge)return;
 const count=canReadOnlineComplaints()?onlineComplaintInbox.count:0;
 const label=count?dashboardText(count===1?'شكوى جديدة':count+' شكاوى جديدة',count===1?'1 new complaint':count+' new complaints'):'';
 if(badge.textContent!==label)badge.textContent=label;
 badge.hidden=!count;
}
async function pollOnlineComplaints(immediately=false){
 if(!canReadOnlineComplaints())return;
 const token=liveToken;
 if(onlineComplaintInbox.token!==token){
  resetOnlineComplaints(token);
 }
 if(onlineComplaintInbox.checking||(!immediately&&Date.now()-onlineComplaintInbox.lastCheck<7000))return;
 onlineComplaintInbox.lastCheck=Date.now();
 onlineComplaintInbox.checking=true;
 try{
  const {r,body}=await complaintRequest('complaints-count');
  if(!r.ok||liveToken!==token||!canReadOnlineComplaints())return;
  const next=Number(body.count)||0;
  const changed=next!==onlineComplaintInbox.count;
  onlineComplaintInbox.count=next;
  renderOnlineComplaintBadge();
  if(state.page==='complaint'&&(changed||Date.now()-onlineComplaintInbox.lastListCheck>20000))void loadOnlineComplaints();
 }catch{/* Existing order polling reports connection state. */}
 finally{if(onlineComplaintInbox.token===token)onlineComplaintInbox.checking=false}
}
async function loadOnlineComplaints(){
 const root=$('customerOnlineComplaintList'),section=$('customerOnlineComplaints');
 if(!root||!section)return;
 section.hidden=!canReadOnlineComplaints();
 if(section.hidden){root.replaceChildren();return}
 $('customerOnlineComplaintHeading').textContent=dashboardText('شكاوى الموقع','Website complaints');
 const token=liveToken;
 const request=++onlineComplaintInbox.listRequest;
 onlineComplaintInbox.lastListCheck=Date.now();
 try{
  const {r,body}=await complaintRequest('complaints-list');
  if(liveToken!==token||request!==onlineComplaintInbox.listRequest||!canReadOnlineComplaints()||state.page!=='complaint')return;
  if(!r.ok||!Array.isArray(body.complaints))throw new Error('Could not read complaints');
  const signature=JSON.stringify([dashboardIsArabic(),body.complaints]);
  if(signature===onlineComplaintInbox.signature)return;
  onlineComplaintInbox.signature=signature;
  const statusText={
   new:dashboardText('جديدة','New'),
   in_progress:dashboardText('قيد المتابعة','In progress'),
   resolved:dashboardText('تمت المعالجة','Resolved'),
  };
  const types={
   'delivery-delay':dashboardText('تأخير بالتوصيل','Delivery delay'),
   'missing-or-wrong':dashboardText('الطلب ناقص أو غلط','Missing or wrong order'),
   'food-quality':dashboardText('جودة الأكل','Food quality'),
   'driver-behavior':dashboardText('تعامل السائق','Driver conduct'),
   'app-issue':dashboardText('مشكلة بالتطبيق','App issue'),
   other:dashboardText('أخرى','Other'),
  };
  root.replaceChildren();
  if(!body.complaints.length)root.textContent=dashboardText('لا توجد شكاوى من الموقع.','No website complaints.');
  for(const complaint of body.complaints){
   const row=document.createElement('article');
   row.className='online-complaint-row';
   const number=document.createElement('strong');
   number.textContent='CP-'+complaint.reference_no;
   number.dir='ltr';
   const metadata=document.createElement('p');
   metadata.textContent=[
    statusText[complaint.status],types[complaint.category],complaint.customer_name,complaint.contact_phone,
    complaint.order_no?'#'+complaint.order_no:'',complaint.branch,complaint.claimed_label,
   ].filter(Boolean).join(' · ');
   const details=document.createElement('p');
   details.className='online-complaint-details';
   details.textContent=complaint.details;
   const buttons=document.createElement('div');
   buttons.className='online-complaint-actions';
   const addButton=(label,run)=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='secondary';
    button.textContent=label;
    button.addEventListener('click',async()=>{
     button.disabled=true;
     try{await run()}
     catch{if(liveToken===token)alert(dashboardText('تعذر تحديث الشكوى. حاول مرة أخرى.','Could not update the complaint. Please retry.'));}
     finally{button.disabled=false}
    });
    buttons.append(button);
   };
   const changeStatus=async action=>{
    const {r}=await complaintRequest(action,{id:complaint.id});
    if(liveToken!==token)return;
    if(!r.ok&&r.status!==409)throw new Error('Could not update complaint');
    if(r.status===409)alert(dashboardText('حدّث موظف آخر هذه الشكوى.','Another agent updated this complaint.'));
    await loadOnlineComplaints();
    void pollOnlineComplaints(true);
   };
   if(complaint.status==='new')addButton(dashboardText('استلام الشكوى','Take complaint'),()=>changeStatus('complaints-claim'));
   if(complaint.status==='in_progress'&&(complaint.claimed_by===body.actorId||currentRole()==='Admin'))
    addButton(dashboardText('تمت المعالجة','Mark resolved'),()=>changeStatus('complaints-resolve'));
   if(complaint.photo_type){
    addButton(dashboardText('عرض الصورة','View photo'),async()=>{
     const {r,body}=await complaintRequest('complaints-photo',{id:complaint.id});
     if(liveToken!==token||!row.isConnected)return;
     if(!r.ok||!['image/jpeg','image/png','image/webp'].includes(body.type)||typeof body.data!=='string')throw new Error('Photo unavailable');
     let image=row.querySelector('img');
     if(!image){
      image=document.createElement('img');
      image.alt=dashboardText('صورة الشكوى','Complaint photo');
      row.append(image);
     }
     image.src='data:'+body.type+';base64,'+body.data;
    });
   }
   row.append(number,metadata,details,buttons);
   root.append(row);
  }
 }catch{if(liveToken===token&&request===onlineComplaintInbox.listRequest&&state.page==='complaint'){
  onlineComplaintInbox.signature='';
  root.textContent=dashboardText('تعذر تحميل الشكاوى. حاول مرة أخرى.','Could not load complaints. Please retry.');
 }}
}
const ORDER_ACTION_COMMANDS_KEY='cc_pending_order_actions_v1';
function orderActionFingerprint(order,action,extra={}){
 const strict=['accept','reject','dispatch','deliver','fail','retry_backup'].includes(action);
 return JSON.stringify([
  String(state.sessionUser?.id||state.sessionUser?.userId||''),String(currentRole()||''),
  String(order?.id||''),String(action||''),
  strict?String(order?.status||''):null,
  strict?orderContentVersion(order):null,
  String(extra.reasonId||''),String(extra.reason||''),String(extra.details||'')
 ]);
}
function orderActionCommandId(fingerprint){
 const all=store(ORDER_ACTION_COMMANDS_KEY,{}),existing=all[fingerprint];
 if(existing?.id)return String(existing.id);
 const id=crypto.randomUUID?crypto.randomUUID():('action-'+Date.now()+'-'+Math.random().toString(36).slice(2));
 all[fingerprint]={id,createdAt:Date.now()};
 const entries=Object.entries(all).sort((a,b)=>Number(b[1]?.createdAt||0)-Number(a[1]?.createdAt||0)).slice(0,100);
 localStorage.setItem(ORDER_ACTION_COMMANDS_KEY,JSON.stringify(Object.fromEntries(entries)));
 return id;
}
function clearOrderActionCommand(fingerprint,id){
 const all=store(ORDER_ACTION_COMMANDS_KEY,{});
 if(all[fingerprint]&&String(all[fingerprint].id)===String(id)){delete all[fingerprint];localStorage.setItem(ORDER_ACTION_COMMANDS_KEY,JSON.stringify(all))}
}
function orderActionErrorMessage(body,fallback='Order action was not accepted.'){
 const code=String(body?.code||'');
 if(code==='ORDER_CONTENT_CHANGED')return dashboardText('تغيّرت محتويات الطلب. تم تحميل أحدث نسخة؛ راجعها قبل المحاولة مرة أخرى.','The order contents changed. The latest version is loaded; review it before trying again.');
 if(code==='PENDING_BRANCH_EVENT')return dashboardText('يوجد تعديل أو ملاحظة بانتظار إجراء الفرع أولاً.','A pending modification or note needs branch action first.');
 if(code==='ACTION_NOT_ALLOWED')return dashboardText(`لا يمكن تنفيذ هذا الإجراء الآن. حالة الطلب الحالية: ${body?.currentOrder?.status||body?.order?.status||'غير معروفة'}.`,`This action is no longer allowed. Current order status: ${body?.currentOrder?.status||body?.order?.status||'unknown'}.`);
 if(code==='IDEMPOTENCY_CONFLICT')return dashboardText('تعارض معرّف الإجراء. تم تحميل أحدث نسخة؛ حاول مرة أخرى.','The action ID conflicted with another request. The latest order is loaded; try again.');
 return String(body?.message||body?.error||fallback);
}
async function performOrderAction(order,action,extra={}){
 const token=liveToken;
 const fingerprint=orderActionFingerprint(order,action,extra),commandId=orderActionCommandId(fingerprint);
 const payload={
  orderId:String(order.id),action,commandId,
  observedStatus:String(order.status||''),expectedContentVersion:orderContentVersion(order),
  reasonId:String(extra.reasonId||''),reason:String(extra.reason||''),details:String(extra.details||'')
 };
 let response;
 try{response=await orderFetch('action',{method:'POST',body:JSON.stringify(payload)})}
 catch(error){error.actionCommandId=commandId;throw error}
 if(token!==liveToken)throw new Error('Order action session changed');
 const{r,body}=response,canonical=body?.order||body?.currentOrder;
 if(canonical)applyAtomicOrder(canonical,body?.updatedAt);
 if(r.ok&&body?.ok===true){clearOrderActionCommand(fingerprint,commandId);return body}
 const retryable=body?.retryable===true||r.status===408||r.status===425||r.status===429;
 if(r.status>=400&&r.status<500&&!retryable)clearOrderActionCommand(fingerprint,commandId);
 const error=new Error(orderActionErrorMessage(body));error.status=r.status;error.code=body?.code||'';error.currentOrder=canonical||null;error.body=body;throw error;
}
async function branchOpsFetch(options={}){
 return apiFetch(BRANCH_OPS_API,'',options);
}
async function deviceHealthFetch(){
 const headers={'Content-Type':'application/json'};if(liveToken)headers.Authorization='Bearer '+liveToken;
 const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),4500);
 try{
  const r=await fetch(DEVICE_HEALTH_API,{method:'GET',headers,signal:controller.signal});let body=null;try{body=await r.json()}catch{body={error:'Invalid server response'}}
  if(r.status===401){showLoggedOut('Your session expired. Please sign in again.');return{r,body}}
  return{r,body};
 }finally{clearTimeout(timeout)}
}
async function pollDeviceHealth(){
 if(!liveToken||deviceHealthPollInFlight)return;deviceHealthPollInFlight=true;state.deviceHealthLastAttemptAt=Date.now();
 try{
  const{r,body}=await deviceHealthFetch();if(!r.ok)throw new Error(body?.error||'Could not read branch device status.');
  state.deviceHealth=body?.branches&&typeof body.branches==='object'?body.branches:{};
  const receivedAt=Date.now(),serverTime=Date.parse(body?.serverTime||'');
  state.deviceHealthServerTime=Number.isFinite(serverTime)?serverTime:receivedAt;
  state.deviceHealthOfflineAfterSeconds=Math.max(10,Number(body?.offlineAfterSeconds)||30);
  state.deviceHealthFetchedAt=receivedAt;state.deviceHealthStatus='ready';
  refreshReviewBranchSelector();renderCallCenterBranchStatus();if(state.page==='review')renderReview();
  if(currentRole()!=='Branch Manager')autoRerouteWaitingOrders();
 }catch(e){
  // Keep the last good branch-health snapshot. A temporary health-request failure must not
  // replace real per-branch OFFLINE states with a global STATUS UNAVAILABLE state.
  // Stored lastSeenAt values continue aging locally; after the normal offline threshold
  // each branch becomes OFFLINE even if the health endpoint is temporarily unreachable.
  state.deviceHealthStatus=state.deviceHealthFetchedAt>0?'ready':'unavailable';
  console.error('Branch device health poll failed',e);refreshReviewBranchSelector();renderCallCenterBranchStatus();if(state.page==='review')renderReview();
 }finally{deviceHealthPollInFlight=false}
}
async function extendPersistentSession(){
 const headers={'Content-Type':'application/json'};
 if(liveToken)headers.Authorization='Bearer '+liveToken;
 try{
  const r=await fetch(SESSION_PERSIST_API,{method:'POST',headers,body:'{}'});
  let body=null;try{body=await r.json()}catch{body={error:'Invalid server response'}}
  return{r,body,networkError:false};
 }catch(e){
  console.error('Keep signed in request failed',e);
  return{r:{ok:false,status:0},body:{error:e instanceof Error?e.message:String(e)},networkError:true};
 }
}
function recordStamp(o){
 const dates=[o?.stateUpdatedAt,o?.updatedAt,o?.createdAt,o?.acceptedAt,o?.dispatchedAt,o?.deliveredAt,o?.failedAt,o?.cancelledAt,o?.cancelNoticeAt,o?.revision?.at,o?.revisionAckAt,o?.noteNotice?.at,...((o?.statusHistory||[]).map(h=>h.at))].filter(Boolean).map(x=>new Date(x).getTime()).filter(Number.isFinite);
 const timeStamp=dates.length?Math.max(...dates):0,contentStamp=orderContentVersion(o)*1000;
 return Math.max(timeStamp,contentStamp);
}
function mergeArrayById(remote,local,idKey='id'){
 const m=new Map();
 for(const x of remote||[])m.set(String(x?.[idKey]),x);
 for(const x of local||[]){
   const id=String(x?.[idKey]);
   const prev=m.get(id);
   if(!prev||recordStamp(x)>=recordStamp(prev))m.set(id,x);
 }
 return [...m.values()];
}
function orderRevisionEventId(order){const rev=order?.revision;return String(rev?.eventId||rev?.id||rev?.at||'')}
function orderHistoryHasEvent(order,statusPrefix,eventId){const wanted=String(eventId||'').trim(),prefix=String(statusPrefix||'').toLowerCase();return!!wanted&&(order?.statusHistory||[]).some(row=>String(row?.eventId||'').trim()===wanted&&String(row?.status||'').toLowerCase().startsWith(prefix))}
function serverRevisionApproved(order,eventId){return order?.revisionAck===true||orderHistoryHasEvent(order,'revision approved',eventId)}
function mergeOrderHistory(remoteHistory,localHistory){
 const rows=[...(remoteHistory||[]),...(localHistory||[])],seen=new Set(),out=[];
 for(const row of rows){const sig=[row?.eventId,row?.status,row?.at,row?.by].join('|');if(!seen.has(sig)){seen.add(sig);out.push(row)}}
 return out.sort((a,b)=>new Date(a?.at||0)-new Date(b?.at||0));
}
function mergeOrdersForConflict(remote,local){
 const merged=new Map((remote||[]).map(o=>[String(o?.id),o]));
 for(const localOrder of local||[]){
  const id=String(localOrder?.id),remoteOrder=merged.get(id);if(!remoteOrder){merged.set(id,localOrder);continue}
   const localEvent=orderRevisionEventId(localOrder),remoteEvent=orderRevisionEventId(remoteOrder),localPending=!!localEvent&&localOrder?.revisionAck!==true,localAck=!!localEvent&&localOrder?.revisionAck===true,remotePending=!!remoteEvent&&remoteOrder?.revisionAck!==true;
   if(localPending&&serverRevisionApproved(remoteOrder,localEvent)){merged.set(id,remoteOrder);continue}
   if(localPending&&localEvent===remoteEvent){merged.set(id,remoteOrder);continue}
   if(localPending&&remotePending&&localEvent!==remoteEvent){merged.set(id,remoteOrder);continue}
  if(localPending&&['dispatched','delivered','failed','cancelled'].includes(stableOrderStatus(remoteOrder.status))){merged.set(id,remoteOrder);continue}
  if(localPending&&!remotePending&&!['dispatched','delivered','failed','cancelled'].includes(stableOrderStatus(remoteOrder.status))){
    const next={...remoteOrder,revision:revisionClone(localOrder.revision),revisionAck:false,statusHistory:mergeOrderHistory(remoteOrder.statusHistory,localOrder.statusHistory)};delete next.revisionAckAt;merged.set(id,next);continue;
   }
   if(localAck&&localEvent===remoteEvent){
    const next={...remoteOrder,revisionAck:true,revisionAckAt:localOrder.revisionAckAt||remoteOrder.revisionAckAt||new Date().toISOString(),statusHistory:mergeOrderHistory(remoteOrder.statusHistory,localOrder.statusHistory)};merged.set(id,next);continue;
   }
   if(localAck&&localEvent!==remoteEvent){merged.set(id,remoteOrder);continue}
   if(recordStamp(localOrder)>=recordStamp(remoteOrder))merged.set(id,localOrder);
 }
 return[...merged.values()].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
}
function writeIntentPreserved(key,intended,actual){
 if(key!=='cc6_orders')return true;
 const actualById=new Map((actual||[]).map(o=>[String(o?.id),o]));
  for(const order of intended||[]){
   const eventId=orderRevisionEventId(order);if(!eventId)continue;
   const actualOrder=actualById.get(String(order.id));if(orderRevisionEventId(actualOrder)!==eventId)return false;
   if(order?.revisionAck===true&&actualOrder?.revisionAck!==true)return false;
  }
 return true;
}
function mergeConflict(key,local,remote){
 if(key==='cc6_orders')return mergeOrdersForConflict(remote,local);
 if(key==='cc6_complaints')return mergeArrayById(remote,local,'id').sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
 if(key==='cc6_audit'){
  const arr=[...(remote||[]),...(local||[])],seen=new Set(),out=[];
  for(const x of arr.sort((a,b)=>new Date(b.time)-new Date(a.time))){const sig=[x.time,x.user,x.action,x.detail,x.orderNo].join('|');if(!seen.has(sig)){seen.add(sig);out.push(x)}}
  return out.slice(0,500);
 }
 if(local&&typeof local==='object'&&!Array.isArray(local)&&remote&&typeof remote==='object'&&!Array.isArray(remote))return{...remote,...local};
 return local;
}
function stableOrderStatus(status){return String(status||'waiting').toLowerCase()}
function operationalStatusLevel(status){
 const s=stableOrderStatus(status);
 return s==='waiting'?0:s==='accepted'?1:s==='dispatched'?2:['delivered','failed','cancelled'].includes(s)?3:-1;
}
function preserveOrderOperationalProgress(remoteOrder,localOrder){
 const next={...remoteOrder,status:localOrder.status,statusHistory:mergeOrderHistory(remoteOrder.statusHistory,localOrder.statusHistory)};
 for(const key of ['stateUpdatedAt','updatedAt','acceptedAt','dispatchedAt','deliveredAt','failedAt','failedReasonId','failedReason','failedDetails','deliveryIssue','cancelledAt','cancelNoticeAt','cancelReasonId','cancelReason','cancelDetails']){
  if(Object.prototype.hasOwnProperty.call(localOrder,key))next[key]=revisionClone(localOrder[key]);
 }
 return next;
}
function incomingOrderWins(remote,local){
 if(!local)return true;
 if(orderContentVersion(remote)<orderContentVersion(local))return false;
 const before=Date.parse(local.stateUpdatedAt||''),after=Date.parse(remote.stateUpdatedAt||'');
 if(Number.isFinite(before)&&Number.isFinite(after)&&after<before)return false;
 return operationalStatusLevel(remote.status)>=operationalStatusLevel(local.status);
}
function protectOrdersFromVisualRegression(remoteValue,updatedAt){
 const remote=Array.isArray(remoteValue)?remoteValue:[];
 const local=orders();
 const localById=new Map(local.map(o=>[String(o.id),o]));
 const result=remote.map(ro=>{
   const lo=localById.get(String(ro?.id));
   if(!lo)return ro;
   if(!incomingOrderWins(ro,lo))return lo;
   const ls=stableOrderStatus(lo.status),rs=stableOrderStatus(ro?.status);
   if(ls===rs)return ro;
   const remoteAuthoritative=Date.parse(ro?.stateUpdatedAt||''),localAuthoritative=Date.parse(lo?.stateUpdatedAt||'');
   if(Number.isFinite(remoteAuthoritative)&&Number.isFinite(localAuthoritative)&&remoteAuthoritative!==localAuthoritative){
    return remoteAuthoritative>localAuthoritative?ro:preserveOrderOperationalProgress(ro,lo);
   }
   // A final status received from the server always wins.
   if(['delivered','failed','cancelled'].includes(rs))return ro;
   // Do not let a stale poll visually move a final local order backwards.
    if(['delivered','failed','cancelled'].includes(ls))return preserveOrderOperationalProgress(ro,lo);
    // Do not visually regress accepted -> waiting or dispatched -> accepted/waiting.
    if(operationalStatusLevel(ls)>operationalStatusLevel(rs))return preserveOrderOperationalProgress(ro,lo);
   return ro;
 });
 // An in-flight snapshot may predate a successful direct create response.
 const ids=new Set(remote.map(o=>String(o.id))),cutoff=Date.parse(updatedAt||'');
 for(const lo of local)if(!ids.has(String(lo.id))&&Date.parse(lo.stateUpdatedAt||'')>cutoff)result.push(lo);
 return result;
}
function liveVersionMs(value){const ms=new Date(value||0).getTime();return Number.isFinite(ms)?ms:null}
function applyRemoteKey(key,value,updatedAt){
 const incomingMs=liveVersionMs(updatedAt),currentMs=liveVersionMs(liveVersions[key]);
 if(key!=='cc6_orders'&&incomingMs!==null&&currentMs!==null&&incomingMs<currentMs)return false;
 if(key==='cc6_orders')value=protectOrdersFromVisualRegression(value,updatedAt);
 const serialized=JSON.stringify(value),existing=localStorage.getItem(key);
 // /changes is intentionally queried with overlap. An exact replay is a no-op,
 // but a different payload at the same timestamp must still be applied.
 if(existing===serialized){if(updatedAt&&(currentMs===null||incomingMs===null||incomingMs>=currentMs))liveVersions[key]=updatedAt;return false}
 liveApplying=true;
 try{
  if(key==='cc6_orders')cacheOrderProjection(value);else localStorage.setItem(key,serialized);
  if(key==='cc74_menu')MENU=value;
  if(key==='cc76_categories'){CATEGORIES=value;if(!CATEGORIES.includes(state.category))state.category=CATEGORIES[0];if(!CATEGORIES.includes(state.availabilityCategory))state.availabilityCategory=CATEGORIES[0]}
  if(key==='cc6_branches'){BRANCHES=Array.isArray(value)&&value.length?value.slice():DEFAULT_BRANCHES.slice();refreshBranchSelectors()}
  if(updatedAt)liveVersions[key]=updatedAt;
  return true;
 }finally{liveApplying=false}
}
let approvedRevisionMaterializing=false;
const REVISION_CONTENT_FIELDS=['address','items','generalNotes','zoneId','primaryBranch','autoBranch','branch','deviceHealthAware','rerouteReason','overrideReason','branchOverride','deliveryFee','subtotal','discount','discountType','manualDiscountPct','finalTotal','payment','cashChange','deliveryWhen','scheduledAt','etaBase','branchDelayMinutes','eta'];
function orderWithApprovedRevisionSnapshot(order){
 const out=JSON.parse(JSON.stringify(order||{})),snapshot=out?.revisionAck&&out?.revision?.snapshot;
 // Once the server materializes an approved revision, the top-level order is
 // the canonical current state. Reapplying the historical snapshot here would
 // discard notes added after that approval.
 if(!snapshot||out?.revision?.materializedAt)return out;
 REVISION_CONTENT_FIELDS.forEach(k=>{if(Object.prototype.hasOwnProperty.call(snapshot,k))out[k]=revisionClone(snapshot[k]);else delete out[k]});
 return out;
}
function buildNoteOnlySnapshot(currentOrder,proposedSnapshot){
 const current=orderWithApprovedRevisionSnapshot(currentOrder),proposed=proposedSnapshot||{};
 const currentItems=Array.isArray(current.items)?current.items:[],proposedItems=Array.isArray(proposed.items)?proposed.items:[];
 // Notes-only requests preserve every authoritative operational field exactly.
 // Only the order note and each existing item's note may move.
 current.items=currentItems.map((item,index)=>{
  const next=JSON.parse(JSON.stringify(item||{})),edited=proposedItems[index]||{};
  next.note=String(edited.note||'');
  return next;
 });
 current.generalNotes=String(proposed.generalNotes||'');
 return current;
}
async function materializeApprovedRevisions(){
 // Approval and materialization are now one server-side transaction. Clients
 // only consume the canonical projection and must never rewrite the order list.
 return false;
}
function rerenderForRemote(keys){
 const s=new Set(keys);
 if(s.has('cc6_branch_load')||s.has('cc6_area_routes'))window.CCDeliveryBoundary?.refreshBranches();
 if((s.has('cc6_branch_load')||s.has('cc6_hours'))&&!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch')renderBranchMgmtSummary();
  if(s.has('cc74_menu')||s.has('cc76_categories')||s.has('cc74_item_mods')||s.has('cc6_layout')){renderCategories();renderPos();renderAdminPos();renderComplaintTypeOptions();renderBranchOverrideReasonOptions();if(state.adminTab==='modifiers')window.CCModifierGroups?.renderAdmin();if(state.adminTab==='settings'){renderComplaintTypeAdmin();renderBranchOverrideReasonAdmin();renderOutcomeReasonAdmin('order-rejections');renderOutcomeReasonAdmin('failed-deliveries');renderOutcomeReasonAdmin('modification-rejections');}if(state.branchTab==='availability')renderAvailability()}
 if(s.has('cc6_orders')){
   window.CCOrderReads?.invalidate(orders());if(state.customer?.phone)updateMetrics(state.customer.phone);
   if(state.adminTab==='branch'&&state.branchSettingsBranch&&!$('adminApp').classList.contains('hidden'))renderBranchMgmtSummary();
   materializeApprovedRevisions().catch(e=>console.warn('Approved revision materialization delayed',e));
   renderDashboard();renderCallCenterBranchStatus();renderLiveOrders();if(!$('branchApp').classList.contains('hidden'))renderBranch();
   if(state.sessionRole==='Branch Manager'&&orders().some(o=>o.branch===assignedBranch()&&o.status==='waiting'&&orderDueNow(o))&&Date.now()-state.lastAlertAt>3500){beepAlert();state.lastAlertAt=Date.now()}
 }
 if(s.has('cc6_avail')){renderPos();if(state.branchTab==='availability'&&!$('branchApp').classList.contains('hidden'))renderAvailability();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch'&&state.branchMgmtStep==='availability')renderAdminBranchAvailability()}
 if(s.has('cc6_branch_load')){
  if(state.page==='menu')renderPos();
  renderBranchLoadBar();renderCallCenterBranchStatus();
  if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch'&&state.branchSettingsBranch){
   if(state.branchMgmtStep==='load')renderBranchLoadAdmin();
   if(state.branchMgmtStep==='website')window.CCCustomerChannelAdmin?.renderWebsiteBranch(state.branchSettingsBranch);
  }
  if(state.page==='review')renderReview();
 }
 if(s.has('cc6_area_routes')){if(state.page==='menu')renderPos();renderAreaOptions();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='areas')renderAreaManagement();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch')renderBranchMgmtSummary();if(state.page==='review')renderReview()}
 if(s.has('cc6_hours')){if(state.page==='menu')renderPos();renderCallCenterBranchStatus();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch'&&state.branchMgmtStep==='hours')renderHours()}
 if(s.has('cc6_branches')){refreshBranchSelectors();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch')renderBranchManagement();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='areas')renderAreaManagement();if(state.adminTab==='users')renderUsers()}
 if(s.has('cc6_audit'))renderAudit();
}
function serializeLiveSync(task){
 const token=liveToken;
 const run=liveSyncTail.catch(()=>{}).then(()=>token&&token===liveToken?task(token):false);
 liveSyncTail=run.catch(()=>{});
 return run;
}
async function liveBootstrap(){
 return serializeLiveSync(async token=>{
 setLiveChip('connecting…',false);
 try{
  const{r,body}=await coreFetch('bootstrap?ordersScope=working-v1');
  if(token!==liveToken)return false;
  if(!r.ok)throw new Error(body?.error||'Bootstrap failed');
  if(!body?.state||typeof body.state!=='object'||!body.versions||typeof body.versions!=='object')throw new Error('Invalid bootstrap response');
  if(body.user){state.sessionUser=body.user;state.sessionRole=body.user.role||body.role||state.sessionRole;state.sessionBranch=body.user.branch||body.branch||null;saveLiveSession({token:liveToken,user:body.user,role:state.sessionRole,branch:state.sessionBranch});sanitizeLocalStateForRole(state.sessionRole)}renderSessionChip();
  const changed=[];
  for(const[key,value]of Object.entries(body.state||{})){applyRemoteKey(key,value,body.versions?.[key]);changed.push(key)}
  liveCursor=body.cursor||new Date(0).toISOString();liveOrdersCheckpoint=body.ordersCheckpoint||'';lastFullReconcile=Date.now();
  rerenderForRemote(changed);
  livePollFailures=0;
  setLiveChip('connected',true);
  return true;
 }catch(e){if(token===liveToken){livePollFailures++;setLiveChip('offline cache',false)}return false}
 });
}
let lastLiveSaveNoticeAt=0,lastLiveSaveNoticeKey='';
function reportLiveSaveFailure(key,body){
 console.error('Live save failed',key,body);
 // v10.10: save failures are application errors, not connection states.
 // Keep LIVE status reserved for connectivity and surface the save problem in the in-app notice modal.
 const now=Date.now(),signature=String(key||'save');
 if(signature===lastLiveSaveNoticeKey&&now-lastLiveSaveNoticeAt<12000)return;
 lastLiveSaveNoticeKey=signature;lastLiveSaveNoticeAt=now;
 setTimeout(()=>alert('A change could not be saved. The live connection is still connected. Please try again.'),0);
}
async function liveWriteKey(key,value,strict=false){
 if(!liveToken||!LIVE_KEYS.has(key)||liveApplying)return true;
 const expected=liveVersions[key]||null;
 const{r,body}=await coreFetch('state',{method:'PUT',body:JSON.stringify({key,value,expectedUpdatedAt:expected})});
 if(r.ok){if(!body?.updatedAt){reportLiveSaveFailure(key,{error:'Server did not return updatedAt.'});return false}
   if(key==='cc6_area_routes')applyRemoteKey(key,value,body.updatedAt);else liveVersions[key]=body.updatedAt;
   return true;
 }
 if(r.status===409&&body.current){
   if(strict){
     applyRemoteKey(key,body.current.value,body.current.updated_at);
     rerenderForRemote([key]);
     return false;
   }
   if(key==='cc6_area_routes'){
     applyRemoteKey(key,body.current.value,body.current.updated_at);
     rerenderForRemote([key]);
     alert(dashboardText('تغيّرت إعدادات التوصيل. راجع أحدث الإعدادات قبل الحفظ مرة أخرى.','Delivery settings changed. Review the updated settings before saving again.'));
     return false;
   }
   const merged=mergeConflict(key,value,body.current.value);
   if(!writeIntentPreserved(key,value,merged)){applyRemoteKey(key,body.current.value,body.current.updated_at);reportLiveSaveFailure(key,{error:'The order changed and the requested revision could not be merged safely.'});return false}
   applyRemoteKey(key,merged,body.current.updated_at);
   const retry=await coreFetch('state',{method:'PUT',body:JSON.stringify({key,value:merged,expectedUpdatedAt:body.current.updated_at})});
   if(retry.r.ok){if(!retry.body?.updatedAt){reportLiveSaveFailure(key,{error:'Server did not return updatedAt after conflict retry.'});return false}liveVersions[key]=retry.body.updatedAt;rerenderForRemote([key]);return true}
   reportLiveSaveFailure(key,retry.body);return false;
 }
 reportLiveSaveFailure(key,body);return false;
}
function save(k,v,strict=false){
 const snapshot=JSON.parse(JSON.stringify(v));
 if(k==='cc6_orders')cacheOrderProjection(snapshot);
 else if(k!=='cc6_area_routes'||!liveToken||liveApplying)localStorage.setItem(k,JSON.stringify(snapshot));
 if(liveToken&&LIVE_KEYS.has(k)&&!liveApplying){
   const queued=(liveQueues[k]||Promise.resolve(true)).then(()=>liveWriteKey(k,snapshot,strict)).catch(e=>{reportLiveSaveFailure(k,{error:e?.message||String(e)});return false});
   liveQueues[k]=queued;
   return queued;
 }
 return Promise.resolve(true);
}
async function livePoll(){
 return serializeLiveSync(async token=>{
 livePollInFlight=true;
 try{
  const baseMs=Number.isFinite(new Date(liveCursor).getTime())?new Date(liveCursor).getTime():0;
  const safeSince=new Date(Math.max(0,baseMs-3000)).toISOString();
  const{r,body}=await coreFetch('changes?ordersScope=working-v1&since='+encodeURIComponent(safeSince)+'&ordersCheckpoint='+encodeURIComponent(liveOrdersCheckpoint));
  if(token!==liveToken)return;
  if(!r.ok)throw new Error(body?.error||'poll failed');
  if(!Array.isArray(body?.rows))throw new Error('Invalid sync response');
  const changed=[];
  for(const row of body.rows||[]){if(applyRemoteKey(row.key,row.value,row.updated_at))changed.push(row.key)}
  if(body.cursor&&new Date(body.cursor).getTime()>new Date(liveCursor).getTime())liveCursor=body.cursor;
  liveOrdersCheckpoint=body.ordersCheckpoint||'';
  if(changed.length)rerenderForRemote([...new Set(changed)]);
  livePollFailures=0;
  setLiveChip('connected',true);
 }catch(e){if(token===liveToken){livePollFailures++;if(livePollFailures>=3)setLiveChip('reconnecting…',false)}}
 finally{livePollInFlight=false}
 });
}
async function runLivePollLoop(){
 const token=liveToken;
 livePollTimer=null;
 if(Date.now()-lastFullReconcile>=60000)await liveBootstrap();else await livePoll();
 if(!liveToken||token!==liveToken)return;
 void pollOnlineComplaints();
 const delay=livePollFailures?Math.min(10000,1000*Math.pow(2,Math.min(livePollFailures,3))):1000;
 livePollTimer=setTimeout(runLivePollLoop,delay);
}
function startLivePolling(){if(livePollTimer)clearTimeout(livePollTimer);if(deviceHealthTimer)clearInterval(deviceHealthTimer);livePollTimer=setTimeout(runLivePollLoop,1000);pollDeviceHealth();deviceHealthTimer=setInterval(pollDeviceHealth,5000)}
function applyAtomicOrder(order,updatedAt){
 if(!order)return;
 const all=orders().slice(),idx=all.findIndex(x=>String(x.id)===String(order.id));
 const previous=idx>=0?all[idx]:null;
 if(!incomingOrderWins(order,previous))return;
 if(idx>=0)all[idx]=order;else all.push(order);
 all.sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
 cacheOrderProjection(all);
 // A single-order response is not a full-collection synchronization watermark.
 // Only bootstrap/polling may advance liveVersions.cc6_orders.
 rerenderForRemote(['cc6_orders']);
}
function saveLiveSession(info,persistent=sessionPersistent){
 if(info.token)liveToken=info.token;
 sessionPersistent=!!persistent;
 const target=sessionPersistent?localStorage:sessionStorage,other=sessionPersistent?sessionStorage:localStorage;
 const role=info.role||info.user?.role||'',branch=info.branch||info.user?.branch||'';
 target.setItem('cc_live_token',liveToken||'');target.setItem('cc_live_role',role);target.setItem('cc_live_branch',branch);
 if(info.user)target.setItem('cc_live_user',JSON.stringify(info.user));
 ['cc_live_token','cc_live_role','cc_live_branch','cc_live_user'].forEach(k=>other.removeItem(k));
 if(sessionPersistent)localStorage.setItem('cc_keep_signed_in','1');else localStorage.removeItem('cc_keep_signed_in');
}
function sanitizeLocalStateForRole(role){const readable={Admin:LIVE_KEYS,'Call Center Agent':LIVE_KEYS,'Branch Manager':new Set(['cc74_menu','cc76_categories','cc74_item_mods','cc6_area_routes','cc6_orders','cc6_audit','cc6_avail','cc6_modifier_avail','cc6_branch_load','cc6_hours','cc6_layout','cc6_branches']),Supervisor:new Set(['cc6_branches','cc6_area_routes','cc6_orders','cc6_audit','cc6_avail','cc6_modifier_avail','cc6_branch_load','cc6_hours'])}[role]||new Set();for(const k of LIVE_KEYS)if(!readable.has(k))localStorage.removeItem(k)}
function clearLiveSession(){orderMemoryCache=[];liveOrdersCheckpoint='';lastFullReconcile=0;try{localStorage.removeItem('cc6_orders')}catch{}livePollFailures=0;liveToken='';clearReopenedEdit();resetOnlineComplaints();window.CCOrderReads?.reset();state.complaintOrderSnapshot=null;state.complaintOrderId=null;state.complaintCustomerPhone=null;sessionPersistent=false;state.sessionRole=null;state.sessionBranch=null;state.sessionUser=null;window.CCOrderSubmissions?.sessionChanged();state.deviceHealth={};state.deviceHealthFetchedAt=0;state.deviceHealthStatus='checking';state.deviceHealthLastAttemptAt=0;['cc_live_token','cc_live_role','cc_live_branch','cc_live_user'].forEach(k=>{localStorage.removeItem(k);sessionStorage.removeItem(k)});localStorage.removeItem('cc_keep_signed_in');if(livePollTimer)clearTimeout(livePollTimer);if(deviceHealthTimer)clearInterval(deviceHealthTimer);livePollTimer=null;deviceHealthTimer=null}
function currentUserLabel(){return state.sessionUser?.fullName||state.sessionUser?.username||currentRole()}
function sessionLabel(){const u=state.sessionUser;if(!u)return 'Not signed in';return `${u.fullName||u.username} · ${u.role}${u.branch?' · '+u.branch:''}`}
function sessionInitials(u){const raw=String(u?.fullName||u?.username||'').trim();if(!raw)return '?';const parts=raw.split(/\s+/).filter(Boolean);return (parts.length>1?(parts[0][0]+parts[parts.length-1][0]):raw.slice(0,2)).toUpperCase()}
function renderSessionChip(){const el=$('sessionChip');if(!el)return;const u=state.sessionUser;if(!u){closeSessionAccountMenu();const sig='signed-out';if(el.dataset.sessionSig===sig)return;el.dataset.sessionSig=sig;el.className='session-chip user-session-card signed-out';el.removeAttribute('role');el.removeAttribute('tabindex');el.removeAttribute('title');el.removeAttribute('aria-label');el.innerHTML='<span class="user-session-avatar">?</span><span class="user-session-copy"><b>Not signed in</b><small>Offline</small></span>';return}const sig=['signed-in',u.id||'',u.username||'',u.fullName||'',u.role||'',u.branch||''].join('|');if(el.dataset.sessionSig===sig)return;el.dataset.sessionSig=sig;const name=escapeHtml(u.fullName||u.username),role=escapeHtml(u.role||''),branch=u.branch?` · ${escapeHtml(u.branch)}`:'';el.className='session-chip user-session-card signed-in password-profile-trigger';el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('title','Account menu');el.setAttribute('aria-label','Account menu');el.setAttribute('aria-expanded','false');el.innerHTML=`<span class="user-session-avatar">${escapeHtml(sessionInitials(u))}</span><span class="user-session-copy"><b>${name}</b><small><span class="user-session-role">${role}${branch}</span><span class="user-session-online"><i></i> Online</span></small></span>`}
function closeSessionAccountMenu(){const menu=$('sessionAccountMenu');if(!menu)return;menu.classList.add('hidden');menu.setAttribute('aria-hidden','true');$('sessionChip')?.setAttribute('aria-expanded','false')}
function toggleSessionAccountMenu(force){const menu=$('sessionAccountMenu'),u=state.sessionUser;if(!menu||!u)return;const open=force===undefined?menu.classList.contains('hidden'):!!force;if(open){const branch=u.branch?`<small>${escapeHtml(u.branch)}</small>`:'';$('sessionAccountSummary').innerHTML=`<b>${escapeHtml(u.fullName||u.username)}</b><span>${escapeHtml(u.role||'')}</span>${branch}`;$('sessionMenuChangePassword').textContent=dashboardText('تغيير كلمة المرور','Change password');menu.classList.remove('hidden');menu.setAttribute('aria-hidden','false');$('sessionChip')?.setAttribute('aria-expanded','true')}else closeSessionAccountMenu()}
function openSelfPasswordModal(){
 if(!state.sessionUser||!liveToken)return;
 ['selfCurrentPassword','selfNewPassword','selfConfirmPassword'].forEach(id=>{if($(id))$(id).value=''});
 if($('selfPasswordMsg'))$('selfPasswordMsg').textContent='';
 $('selfPasswordModal')?.classList.remove('hidden');
 setTimeout(()=>$('selfCurrentPassword')?.focus(),30);
}
function closeSelfPasswordModal(){
 $('selfPasswordModal')?.classList.add('hidden');
 ['selfCurrentPassword','selfNewPassword','selfConfirmPassword'].forEach(id=>{if($(id))$(id).value=''});
 if($('selfPasswordMsg'))$('selfPasswordMsg').textContent='';
}
async function submitSelfPasswordChange(){
 if(!state.sessionUser||!liveToken)return;
 const currentPassword=$('selfCurrentPassword')?.value||'',newPassword=$('selfNewPassword')?.value||'',confirmPassword=$('selfConfirmPassword')?.value||'';
 if(!currentPassword)return alert('Current password is required.');
 if(newPassword.length<8)return alert('Password must be at least 8 characters');
 if(newPassword!==confirmPassword)return alert('Passwords do not match.');
 const btn=$('selfPasswordSubmit');if(btn)btn.disabled=true;if($('selfPasswordMsg'))$('selfPasswordMsg').textContent='Changing password…';
 try{
  const r=await fetch(SELF_PASSWORD_API,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+liveToken},body:JSON.stringify({currentPassword,newPassword})});
  let body=null;try{body=await r.json()}catch{body={error:'Invalid server response'}}
  if(r.status===401){closeSelfPasswordModal();showLoggedOut('Your session expired. Please sign in again.');return}
  if(!r.ok){if($('selfPasswordMsg'))$('selfPasswordMsg').textContent='';return alert(body?.error||'Could not change password.');}
  closeSelfPasswordModal();
  alert('Password changed successfully.');
 }catch(e){if($('selfPasswordMsg'))$('selfPasswordMsg').textContent='';alert('Could not change password.');}
 finally{if(btn)btn.disabled=false}
}
function showLoggedOut(message=''){
 $('adminApp').classList.remove('cc-admin-portal');
 setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.classList.add('hidden');
 document.body.classList.add('login-view');clearLiveSession();window.CCCustomerChannelAdmin?.clearSession?.();
 window.CCMenuBulk?.close();
 window.CCMenuCatalogAdmin?.clearBulkSelection();
 window.CCModifierGroups?.resetBulkAssignments();
 window.CCModifierChannelAdmin?.reset();
 ['callApp','branchApp','adminApp'].forEach(id=>$(id).classList.add('hidden'));$('accessHome').classList.remove('hidden');
 $('logoutBtn').classList.add('hidden');renderSessionChip();if($('homeLoginError'))$('homeLoginError').textContent='';
 setLiveChip('ready to login',false);if(message)setTimeout(()=>alert(message),0);
}
function androidBridge(){return window.CityCenterAndroid||null}
function androidDeviceBranch(){try{return androidBridge()?.getBranch?.()||''}catch{return''}}

function persistCategories(){save('cc76_categories',CATEGORIES)}
let MENU=store('cc74_menu',DEFAULT_MENU.map(x=>({...x})));
const itemModifierMap=()=>store('cc74_item_mods',{});
function itemMods(item){
 if(window.CCModifierGroups?.resolveItemMods)return window.CCModifierGroups.resolveItemMods(item);
 const map=itemModifierMap();
 return Array.isArray(map[item.sku])?map[item.sku]:(MODS[item.category]||MODS.default);
}
function persistMenu(strict=false){
 const pending=save('cc74_menu',MENU,strict);
 pending.then(ok=>{if(ok&&currentRole()==='Admin')window.CCCustomerChannelAdmin?.invalidateCatalog?.()});
 return pending;
}

const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const defaultWeek=()=>Object.fromEntries(DAYS.map(d=>[d,{enabled:true,open:'00:00',close:'23:59'}]));
const customers=()=>store('cc6_customers',{}), orders=()=>store('cc6_orders',[]), complaints=()=>store('cc6_complaints',[]), complaintTypes=()=>{const lay=layout(),v=lay.complaintTypes;return Array.isArray(v)&&v.length?v:[{id:'food-quality',name:'Food Quality',active:true},{id:'missing-item',name:'Missing Item',active:true},{id:'wrong-order',name:'Wrong Order',active:true},{id:'delivery-delay',name:'Delivery Delay',active:true},{id:'staff-behavior',name:'Staff Behavior',active:true},{id:'packaging',name:'Packaging',active:true},{id:'other',name:'Other',active:true}]}, zones=()=>store('cc6_area_routes',[]), layout=()=>store('cc6_layout',{}), availability=()=>store('cc6_avail',{}), modifierAvailability=()=>store('cc6_modifier_avail',{}), audits=()=>store('cc6_audit',[]), branchLoadSettings=()=>{const raw=store('cc6_branch_load',{}),out={};BRANCHES.forEach(b=>out[b]={manualBusy:false,autoBusy:true,maxActive:8,delayMinutes:0,...(raw[b]||{})});return out}, branchHours=()=>{const raw=store('cc6_hours',{}),out={};BRANCHES.forEach(b=>{const v=raw[b];if(v&&v.open!==undefined){out[b]=defaultWeek();DAYS.forEach(d=>out[b][d]={enabled:true,open:v.open||'00:00',close:v.close||'23:59'});}else out[b]={...defaultWeek(),...(v||{})};});return out};
const DEFAULT_BRANCH_OVERRIDE_REASONS=[
 {id:'customer-request',name:'Customer requested a different branch',active:true},
 {id:'branch-request',name:'Branch requested transfer',active:true},
 {id:'capacity-workload',name:'Operational capacity / workload',active:true},
 {id:'item-availability',name:'Item availability',active:true},
 {id:'delivery-operations',name:'Delivery coverage / driver issue',active:true}
];
function branchOverrideReasons(){const v=layout().branchOverrideReasons;return Array.isArray(v)?v.map(x=>({...x})):DEFAULT_BRANCH_OVERRIDE_REASONS.map(x=>({...x}))}
function activeBranchOverrideReasons(){return branchOverrideReasons().filter(x=>x&&x.active!==false&&String(x.name||'').trim())}
const DEFAULT_ORDER_REJECTION_REASONS=[
 {id:'branch-unavailable',name:'Branch unavailable',nameAr:'الفرع غير متاح',active:true},
 {id:'item-unavailable',name:'Item unavailable',nameAr:'المادة غير متوفرة',active:true},
 {id:'wrong-address',name:'Wrong address',nameAr:'العنوان غير صحيح',active:true},
 {id:'duplicate-order',name:'Duplicate order',nameAr:'طلب مكرر',active:true}
];
const DEFAULT_FAILED_DELIVERY_REASONS=[
 {id:'customer-unreachable',name:'Customer unreachable',nameAr:'تعذر الوصول إلى الزبون',active:true},
 {id:'wrong-address',name:'Wrong or incomplete address',nameAr:'العنوان غير صحيح أو غير مكتمل',active:true},
 {id:'customer-refused',name:'Customer refused delivery',nameAr:'رفض الزبون استلام الطلب',active:true},
 {id:'driver-issue',name:'Driver could not complete delivery',nameAr:'تعذر على السائق إكمال التوصيل',active:true},
 {id:'unsafe-location',name:'Unsafe delivery location',nameAr:'موقع التوصيل غير آمن',active:true}
];
const DEFAULT_MODIFICATION_REJECTION_REASONS=[
 {id:'item-unavailable',name:'Requested item is unavailable',nameAr:'المادة المطلوبة غير متوفرة',active:true},
 {id:'modifier-unavailable',name:'Requested modifier is unavailable',nameAr:'الإضافة المطلوبة غير متوفرة',active:true},
 {id:'preparation-started',name:'Preparation already started',nameAr:'بدأ تحضير الطلب بالفعل',active:true},
 {id:'branch-cannot-apply',name:'Branch cannot apply this change',nameAr:'لا يستطيع الفرع تنفيذ هذا التعديل',active:true}
];
const OUTCOME_REASON_CONFIG={
 'order-rejections':{layoutKey:'orderRejectionReasons',defaults:DEFAULT_ORDER_REJECTION_REASONS,prefix:'orr',listId:'orderRejectionReasonAdminList',inputId:'newOrderRejectionReason',label:'order rejection'},
 'failed-deliveries':{layoutKey:'failedDeliveryReasons',defaults:DEFAULT_FAILED_DELIVERY_REASONS,prefix:'fdr',listId:'failedDeliveryReasonAdminList',inputId:'newFailedDeliveryReason',label:'failed-delivery'},
 'modification-rejections':{layoutKey:'modificationRejectionReasons',defaults:DEFAULT_MODIFICATION_REJECTION_REASONS,prefix:'mrr',listId:'modificationRejectionReasonAdminList',inputId:'newModificationRejectionReason',label:'modification rejection'}
};
function outcomeReasons(type){const cfg=OUTCOME_REASON_CONFIG[type],v=cfg?layout()[cfg.layoutKey]:null;return Array.isArray(v)?v.map(x=>({...x})):cfg.defaults.map(x=>({...x}))}
function activeOutcomeReasons(type){return outcomeReasons(type).filter(x=>x&&x.active!==false&&String(x.name||x.nameAr||'').trim())}
function outcomeReasonLabel(x){return dashboardIsArabic()?String(x?.nameAr||x?.name||''):String(x?.name||x?.nameAr||'')}
function outcomeReasonOptionsHtml(type){return activeOutcomeReasons(type).map(x=>`<option value="${escapeHtml(x.id)}">${escapeHtml(outcomeReasonLabel(x))}</option>`).join('')}
function audit(action,detail,orderNo=''){const a=audits();a.unshift({time:new Date().toISOString(),user:`${currentUserLabel()} (${currentRole()})`,action,detail,orderNo});save('cc6_audit',a.slice(0,500));renderAudit()}
function currentRole(){return state.sessionRole||'Not signed in'} function currentPerms(){return ROLE_PERMS[state.sessionRole]||{discount:false,cancelAfterDispatch:false,flags:false,admin:false,supervisor:false}}
function assignedBranch(){return state.sessionBranch||BRANCHES[0]||''}
async function nextNo(){if(liveToken){const {r,body}=await liveFetch('next-counter',{method:'POST',body:JSON.stringify({name:'order_no'})});if(r.ok)return Number(body.value)}let n=Number(localStorage.getItem('cc6_counter')||12000)+1;localStorage.setItem('cc6_counter',n);return n}
async function nextComplaintNo(){if(liveToken){const {r,body}=await liveFetch('next-counter',{method:'POST',body:JSON.stringify({name:'complaint_no'})});if(r.ok)return 'CMP-'+Number(body.value)}let n=Number(localStorage.getItem('cc6_complaint_counter')||1000)+1;localStorage.setItem('cc6_complaint_counter',n);return 'CMP-'+n}
function seed(){if(liveToken)return;const c=customers();if(!c['00000000000']){c['00000000000']={phone:'00000000000',firstName:'Sample',lastName:'Customer',vip:true,blacklist:false,blacklistReasonType:'',blacklistReason:'',notes:'Call before arrival.',addresses:[{id:'demo1',label:'Home',city:'Sample City',area:'Sample Area',street:'Sample Street',details:'Sample address'},{id:'demo2',label:'Office',city:'Sample City',area:'Sample Area 2',street:'Sample Street 2',details:'Sample address'}],flagAudit:[{time:new Date().toISOString(),by:'Demo',text:'VIP profile created'}]};save('cc6_customers',c)}if(!zones().length){save('cc6_area_routes',[{id:'ar_demo_mansour',area:'Mansour',name:'Mansour',branch:'Harithiya',fee:2000,eta:45,backupMode:'auto',backups:[{branch:'Baghdad Mall',rank:1},{branch:'Saydia',rank:2}]},{id:'ar_demo_karrada',area:'Karrada',name:'Karrada',branch:'Jadriya Mall',fee:2000,eta:45,backupMode:'auto',backups:[{branch:'Baghdad Mall',rank:1},{branch:'Naseem',rank:2}]}])}}
function orderStats(phone){if(liveToken&&window.CCOrderReads)return window.CCOrderReads.stats(phone);const list=orders().filter(o=>o.phone===phone);const completed=list.filter(o=>o.status==='delivered');const spend=completed.reduce((s,o)=>s+o.finalTotal,0);const canc=list.filter(o=>o.status==='cancelled').length;const failed=list.filter(o=>o.status==='failed'||o.deliveryIssue).length;const fav={};list.forEach(o=>(o.items||[]).forEach(i=>fav[i.name]=(fav[i.name]||0)+i.qty));const favorite=Object.entries(fav).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';return {count:list.length,spend,aov:completed.length?Math.round(spend/completed.length):0,canc,failed,last:list.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))[0],favorite,last5:list.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5)}}
function refreshReviewBranchSelector(){const el=$('reviewBranch');if(!el)return;const prev=el.value;el.innerHTML=BRANCHES.map(b=>{const d=branchDeviceInfo(b),blocked=!d.known||d.offline,label=d.offline?'OFFLINE':d.status==='checking'?'CHECKING':d.status==='unavailable'?'STATUS UNAVAILABLE':'';return `<option value="${escapeHtml(b)}" ${blocked?'disabled':''}>${escapeHtml(b)}${label?' — '+label:''}</option>`}).join('');if(state.acceptedOrderEdit&&BRANCHES.includes(state.reviewSelectedBranch)){el.value=state.reviewSelectedBranch;el.disabled=true;return}if(BRANCHES.includes(prev)&&!branchDeviceInfo(prev).offline&&branchDeviceInfo(prev).known)el.value=prev;else{const first=BRANCHES.find(b=>{const d=branchDeviceInfo(b);return d.known&&!d.offline})||'';el.value=first}}
function refreshBranchSelectors(){['branchScreenSelect','zoneBranch','hoursBranch','branchMgmtSelect','loginBranch','userBranch','complaintBranch'].forEach(id=>{const el=$(id);if(!el)return;const prev=el.value;el.innerHTML=BRANCHES.map(b=>`<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');el.value=BRANCHES.includes(prev)?prev:(BRANCHES[0]||'')});refreshReviewBranchSelector()}
function initSelectors(){refreshBranchSelectors()}
const adminTabPanels={home:'adminHome',branch:'adminBranch',pos:'adminPos',categories:'adminCategories',customer:'adminCustomerChannel',areas:'adminAreas',modifiers:'adminModifiers',audit:'adminAudit',settings:'adminSettings',users:'adminUsers'};
const adminSidebarMedia=window.matchMedia?.('(min-width: 980px)');
function adminTabsForRole(){
 const role=currentRole();
 if(role==='Admin')return Object.keys(adminTabPanels);
 return role==='Supervisor'?['branch','audit']:[];
}
function openStorefrontEditor(){
 if(currentRole()!=='Admin')return;
 const shortcut=$('adminNavigation')?.querySelector('[data-customer-admin-url]');
 if(shortcut)window.open(shortcut.dataset.customerAdminUrl,'_blank','noopener,noreferrer');
}
function setSettingsTab(tab){
 const allowed=new Set(['complaints','reasons','order-rejections','failed-deliveries','modification-rejections']);if(!allowed.has(tab))tab='complaints';state.adminSettingsTab=tab;
 document.querySelectorAll('[data-settings-tab]').forEach(b=>b.classList.toggle('active',b.dataset.settingsTab===tab));
 $('adminComplaints')?.classList.toggle('hidden',tab!=='complaints');$('adminBranchReasons')?.classList.toggle('hidden',tab!=='reasons');$('adminOrderRejectionReasons')?.classList.toggle('hidden',tab!=='order-rejections');$('adminFailedDeliveryReasons')?.classList.toggle('hidden',tab!=='failed-deliveries');$('adminModificationRejectionReasons')?.classList.toggle('hidden',tab!=='modification-rejections');
 if(tab==='complaints')renderComplaintTypeAdmin();else if(tab==='reasons')renderBranchOverrideReasonAdmin();else renderOutcomeReasonAdmin(tab);
}
function activateAdminTab(tab,customerChannelTab='',modifierView='catalog'){
 const allowed=adminTabsForRole();
 if(!allowed.length)return;
 const deliverySettings=['settings','providers','response-timeout'].includes(customerChannelTab);
 const onlineTab=tab==='customer'?customerChannelTab:'';
 if(onlineTab==='menu')tab='pos';
 if(onlineTab==='modifiers')tab='modifiers';
 if(tab==='customer'&&(deliverySettings||customerChannelTab==='delivery'))tab='areas';
 if(tab==='customer'&&customerChannelTab==='branches')tab='branch';
 if(!allowed.includes(tab))tab=allowed[0];
 state.adminTab=tab;
 if(tab!=='areas')closeAreaRecord();
 if(tab!=='branch'){
  state.branchSettingsBranch=null;
  closeBranchDirectoryEdit();
  $('branchDirectoryNotice').textContent='';
  window.CCCustomerChannelAdmin?.renderWebsiteBranch(null);
 }
 if(tab==='customer')window.CCCustomerChannelAdmin?.setTab(customerChannelTab||'overview');
 const selectedCustomerTab=window.CCCustomerChannelAdmin?.getTab?.()||'overview';
 document.querySelectorAll('.admin-tabs button').forEach(button=>{
  const selected=button.dataset.atab===tab&&(tab!=='customer'||button.dataset.customerChannelTab===selectedCustomerTab);
  button.classList.toggle('active',selected);
  if(selected){
   button.setAttribute('aria-current','page');
   const group=button.closest('details');
   if(group)group.open=true;
  }else button.removeAttribute('aria-current');
 });
 Object.entries(adminTabPanels).forEach(([key,id])=>$(id)?.classList.toggle('hidden',key!==tab));
 if(tab==='home')window.CCCustomerChannelAdmin?.renderHome?.();
 if(tab==='branch')renderBranchManagement();
 if(tab==='pos')renderAdminPos();
 if(tab==='pos'||tab==='categories'){window.CCCustomerChannelAdmin?.setTab('menu');window.CCCustomerChannelAdmin?.render();}
 if(tab==='customer')window.CCCustomerChannelAdmin?.render();
 if(tab==='areas'){
  renderAreaManagement();
  setDeliverySettingsView(deliverySettings);
  if(!deliverySettings && !$('areaRoutingRecord').classList.contains('hidden'))renderAreaWebsiteSettings();
 }
 if(tab==='modifiers')setModifierSettingsView(onlineTab==='modifiers'?'online':modifierView);
 if(tab==='audit')renderAudit();
 if(tab==='settings')setSettingsTab(state.adminSettingsTab||'complaints');
 if(tab==='users')loadUsers();
}
function setModifierSettingsView(view){
 const catalog=view==='catalog';
 const online=view==='online';
 $('adminModifiers').dataset.view=view;
 $('modifierChannelCatalog').classList.toggle('hidden',!catalog);
 $('backToModifierGroups').classList.toggle('hidden',catalog);
 $('modifierSharedCatalog').classList.toggle('hidden',view!=='shared');
 $('modifierSharedActions').classList.toggle('hidden',!catalog);
 $('modifierOnlineCatalog').classList.toggle('hidden',!online);
 $('modifierOnlineActions').classList.toggle('hidden',!online);
 $('modifierAssignmentsPanel').classList.toggle('hidden',view!=='assignments');
 $('modifierCreatePanel').classList.toggle('hidden',view!=='create');
 $('modifierWebsiteAssignments').classList.toggle('hidden',view!=='website-assignments');
 if(online){
  window.CCCustomerChannelAdmin?.setTab('modifiers');
  window.CCCustomerChannelAdmin?.render();
 }else if(view==='assignments')window.CCModifierGroups?.openBulkAssignments();
 else if(view==='shared')window.CCModifierGroups?.renderAdmin();
 else if(catalog)window.CCModifierChannelAdmin?.load();
 else if(view==='website-assignments')window.CCModifierChannelAdmin?.render();
}
function setDeliverySettingsView(open){
 const panel=$('deliverySettingsPanel'),wasOpen=!panel.classList.contains('hidden');
 if(open)closeAreaRecord();
 panel.classList.toggle('hidden',!open);
 const showList=!open && $('areaRoutingRecord').classList.contains('hidden');
 $('deliverySharedPanel').classList.toggle('hidden',!showList);
 $('deliverySharedActions').classList.toggle('hidden',!showList);
 if(open){
  window.CCCustomerChannelAdmin?.setTab('providers');
  window.CCCustomerChannelAdmin?.render();
  if(!wasOpen)window.CCCustomerChannelAdmin?.loadBranchResponseTimeout();
 }
}
function setAdminSidebarCollapsed(collapsed){
 const app=$('adminApp'),drawer=$('adminSidebarDrawer'),toggle=$('adminSidebarToggle'),launcher=$('adminSidebarLauncher'),backdrop=$('adminSidebarBackdrop'),nav=$('adminNavigation');
 if(!app||!drawer||!toggle||!launcher||!backdrop||!nav)return;
 const persistent=app.classList.contains('cc-admin-portal')&&adminSidebarMedia?.matches;
 const isCollapsed=!!collapsed&&!persistent,isOpen=!isCollapsed&&!app.classList.contains('hidden');
 app.classList.toggle('cc-admin-nav-collapsed',isCollapsed);
 app.classList.toggle('cc-admin-nav-open',!isCollapsed);
 drawer.setAttribute('aria-hidden',String(isCollapsed));
 drawer.toggleAttribute('inert',isCollapsed);
 nav.setAttribute('aria-hidden',String(isCollapsed));
 nav.toggleAttribute('inert',isCollapsed);
 backdrop.classList.toggle('hidden',isCollapsed||persistent);
 launcher.classList.toggle('cc-admin-desktop-hidden',Boolean(persistent));
 toggle.setAttribute('aria-expanded',String(!isCollapsed));
 launcher.setAttribute('aria-expanded',String(!isCollapsed));
 const openLabel=window.CCI18N?.t?.('Expand menu')||'Expand menu',closeLabel=window.CCI18N?.t?.('Collapse menu')||'Collapse menu';
 launcher.setAttribute('aria-label',isCollapsed?openLabel:closeLabel);launcher.title=isCollapsed?openLabel:closeLabel;
 toggle.setAttribute('aria-label',closeLabel);toggle.title=closeLabel;
 document.body.classList.toggle('cc-admin-menu-open',isOpen&&!persistent);
}
function configureAdminTabs(deliveryView=''){
 const role=currentRole(),allowed=adminTabsForRole();
 document.querySelectorAll('.admin-tabs button').forEach(b=>b.classList.toggle('hidden',!allowed.includes(b.dataset.atab)));
 const navGroups=[...document.querySelectorAll('.cc-admin-nav-group')];navGroups.forEach(group=>group.classList.toggle('hidden',![...group.querySelectorAll('button')].some(button=>!button.classList.contains('hidden'))));
 document.querySelector('.admin-tabs')?.classList.toggle('single-group',navGroups.filter(group=>!group.classList.contains('hidden')).length===1);
 const modifierView=$('adminModifiers').dataset.view;
 activateAdminTab(state.adminTab,deliveryView,modifierView);
}
function showSurface(which){
 document.body.classList.remove('login-view');
 $('accessHome').classList.add('hidden');$('callApp').classList.toggle('hidden',which!=='call');$('branchApp').classList.toggle('hidden',which!=='branch');$('adminApp').classList.toggle('hidden',which!=='admin');$('logoutBtn').classList.remove('hidden');renderSessionChip();
 $('adminSidebarLauncher')?.classList.toggle('hidden',which!=='admin');
 $('adminApp').classList.toggle('cc-admin-portal',which==='admin'&&currentRole()==='Admin');
 if(which!=='admin')setAdminSidebarCollapsed(true);
 if(which==='branch'){$('branchScreenSelect').value=assignedBranch();$('branchSessionBadge').textContent=assignedBranch();renderBranchLoadBar();renderBranch();}
 if(which==='admin'){
  state.adminTab=currentRole()==='Admin'?'home':'branch';
  state.branchSettingsBranch=null;
  closeBranchDirectoryEdit();
  $('branchDirectoryNotice').textContent='';
  $('showInactiveBranches').checked=false;
  closeAreaRecord();
  document.querySelectorAll('#adminNavigation details[open]').forEach(group=>{group.open=false});
  setAdminSidebarCollapsed(true);configureAdminTabs();renderAreaOptions();
 }
}
function routeForLoggedInUser(){
 const role=currentRole();
 if(role==='Call Center Agent'){showSurface('call');showPage('dashboard');return}
 if(role==='Branch Manager'){$('branchScreenSelect').value=assignedBranch();showSurface('branch');tick();return}
 if(role==='Admin'||role==='Supervisor'){showSurface('admin');return}
 showLoggedOut('This account has no valid role.');
}
function goHomeFromBrand(){if(!state.sessionRole||state.sessionRole==='Not signed in'){showLoggedOut('');setTimeout(()=>$('homeUsername')?.focus(),30);return}routeForLoggedInUser()}
function requestLogin(){showLoggedOut('');setTimeout(()=>$('homeUsername')?.focus(),30)}
function closeLogin(){$('loginModal').classList.add('hidden');$('loginError').textContent=''}
function showLoginLoading(show){const el=$('loginLoadingOverlay');if(el)el.classList.toggle('hidden',!show)}
async function submitLogin(){
 const username=($('homeUsername')?.value||'').trim(),password=$('homePassword')?.value||'',deviceBranch=androidDeviceBranch();
 let keepSignedIn=!!$('homeKeepSignedIn')?.checked;
 if(!username||!password){$('homeLoginError').textContent='';alert('Enter username and password.');return}
 $('homeLoginSubmit').disabled=true;$('homeLoginError').textContent='';showLoginLoading(true);
 try{
  const {r,body}=await liveFetch('login',{method:'POST',body:JSON.stringify({username,password})});
  if(!r.ok){$('homeLoginError').textContent='';alert(body?.error||'Login failed.');$('homePassword').select();return}
  if(deviceBranch&&(body.user?.role!=='Branch Manager'||body.user?.branch!==deviceBranch)){
   liveToken=body.token;await liveFetch('logout',{method:'POST'}).catch(()=>{});clearLiveSession();$('homeLoginError').textContent='';alert(`This device is locked to ${deviceBranch}. Sign in with that branch's Branch Manager account.`);return
  }
  liveToken=body.token||'';
  let persistenceWarning=false;
  if(keepSignedIn){
   const extended=await extendPersistentSession();
   if(extended.r.ok&&extended.body?.expiresAt)body.expiresAt=extended.body.expiresAt;
   else{keepSignedIn=false;persistenceWarning=true}
  }
  saveLiveSession(body,keepSignedIn);state.sessionUser=body.user||null;state.sessionRole=body.user?.role||body.role;state.sessionBranch=body.user?.branch||body.branch||null;sanitizeLocalStateForRole(state.sessionRole);state.soundEnabled=state.sessionRole==='Branch Manager';
  let ok=await liveBootstrap();
  if(!ok){await new Promise(resolve=>setTimeout(resolve,650));ok=await liveBootstrap()}
  if(!ok){
   try{if(liveToken)await liveFetch('logout',{method:'POST'})}catch{}
   clearLiveSession();
   throw new Error('LIVE_BOOTSTRAP_FAILED');
  }
  startLivePolling();$('homeLoginError').textContent='';$('homePassword').value='';/* v10.39: no client-side audit write on login; server already records last_login_at/session */routeForLoggedInUser();
  if(persistenceWarning)setTimeout(()=>alert('Signed in successfully, but Keep me signed in could not be enabled. This session will end when you close the browser.'),50);
 }catch(e){
  console.error(e);$('homeLoginError').textContent='';
  const msg=e?.message==='LIVE_BOOTSTRAP_FAILED'
   ?'Signed in, but the Staging data could not be loaded. Please try again.'
   :'Cannot reach the Staging server. Please try again.';
  alert(msg);setLiveChip('offline',false)
 }
 finally{showLoginLoading(false);$('homeLoginSubmit').disabled=false}
}
async function performLogout(){
 try{if(liveToken)await liveFetch('logout',{method:'POST'})}catch(e){console.error(e)}
 showLoggedOut('');$('homePassword').value='';setTimeout(()=>$('homeUsername')?.focus(),30);
}
function openLogoutConfirmation(){
 const modal=$('logoutConfirmModal');if(!modal)return;
 modal.classList.remove('hidden');
 document.body.classList.add('modal-open');
 setTimeout(()=>$('confirmLogout')?.focus(),20);
}
function closeLogoutConfirmation(){
 const modal=$('logoutConfirmModal');if(!modal)return;
 modal.classList.add('hidden');
 document.body.classList.remove('modal-open');
 setTimeout(()=>$('logoutBtn')?.focus(),20);
}
async function confirmUserLogout(){
 const btn=$('confirmLogout');if(btn)btn.disabled=true;
 try{closeLogoutConfirmation();await performLogout()}finally{if(btn)btn.disabled=false}
}
function showPage(p){
 state.page=p;
 ['dashboard','complaint','customer','menu','review','orders'].forEach(x=>$(x+'Page').classList.toggle('hidden',x!==p));
 const orderPages=['customer','menu','review'];
 $('orderStepper').classList.toggle('hidden',!orderPages.includes(p));
 $('orderStatusTabs')?.classList.toggle('hidden',p!=='orders');
 document.querySelectorAll('#orderStepper .step').forEach(b=>b.classList.toggle('active',b.dataset.page===p));
 if(p==='dashboard')renderDashboard();
 if(p==='menu'){renderPos();updateMenuSummary()}
 if(p==='review')renderReview();
 if(p==='orders')renderLiveOrders();
 updateOrderNavigationState();
}
function dashboardIsArabic(){return window.CCI18N?.language==='ar'||document.documentElement.lang==='ar'||document.documentElement.dir==='rtl'}
function dashboardText(ar,en){return dashboardIsArabic()?ar:en}
function dashboardBranchMatch(o){return !state.dashboardBranchFilter||String(o?.branch||'')===String(state.dashboardBranchFilter)}
function needsBranchResponseReview(o){return o.status==='waiting'&&Boolean(o.branchUnavailabilityReason||o.branchResponseTimedOutAt)}
const backupRetryRequests=new Map();
function canRetryBackupRouting(o){return needsBranchResponseReview(o)&&['Call Center Agent','Admin'].includes(currentRole())}
function backupRetryLabel(pending){
 return pending?dashboardText('جارٍ التحقق من الفروع البديلة…','Checking backups…')
  :dashboardText('إعادة البحث عن فرع بديل','Try Backup Again');
}
function branchResponseAlertHtml(o){
 if(!needsBranchResponseReview(o))return'';
 const reason=o.branchUnavailabilityReason;
 const branchIssue={
  'offline':dashboardText('جهاز الفرع غير متصل.','The branch device is offline.'),
  'closed':dashboardText('الفرع مغلق.','The branch is closed.'),
  'marked-busy':dashboardText('تم وضع الفرع في حالة الانشغال.','The branch is marked busy.'),
  'not-accepting':dashboardText('الفرع لا يقبل الطلبات أونلاين.','The branch is not accepting online orders.'),
  'area-closed':dashboardText('أغلق الفرع منطقة التوصيل.','The branch closed the delivery area.'),
 }[reason]||dashboardText('لم يستجب الفرع.','Branch did not respond.');
 const review=dashboardText('لا يوجد بديل مناسب. يحتاج الطلب إلى متابعة.','No suitable backup. Review this order.');
 const pending=backupRetryRequests.get(String(o.id))===liveToken;
 const retry=canRetryBackupRouting(o)
  ?` <button class="cc-btn cc-btn-quiet" type="button" data-retry-backup-order="${escapeHtml(o.id)}"${pending?' disabled':''}>${backupRetryLabel(pending)}</button>`:'';
 return `<div class="order-warning" data-branch-response-alert>${branchIssue} ${review}${retry}</div>`;
}
function updateBackupRetryButtons(orderId,pending){
 document.querySelectorAll('[data-retry-backup-order]').forEach(button=>{
  if(button.dataset.retryBackupOrder!==orderId)return;
  button.disabled=pending;
  button.textContent=backupRetryLabel(pending);
 });
}
async function retryBackupRouting(orderId){
 const order=findKnownOrder(orderId),token=liveToken;
 if(!order||!token||!canRetryBackupRouting(order)||backupRetryRequests.get(orderId)===token)return;

 backupRetryRequests.set(orderId,token);
 updateBackupRetryButtons(orderId,true);
 try{
  const result=await performOrderAction(order,'retry_backup');
  if(token!==liveToken)return;
  if(result.code==='ORDER_REROUTED'){
   const branch=result.rerouteOrder?.branch||result.order?.branch||'';
   alert(dashboardText(`تم إرسال الطلب إلى الفرع البديل: ${branch}`,`Order sent to backup branch ${branch}.`));
   return;
  }
  const reasons={
   'BACKUP_CART_UNAVAILABLE':dashboardText('لا يستطيع أي فرع بديل تجهيز كل مواد الطلب وإضافاته.','The backup branches could not fulfill all items and options.'),
   'BACKUP_PRICE_CHANGED':dashboardText('الأسعار الحالية تختلف عن السعر المؤكد للطلب.','Current prices differ from the confirmed price.'),
   'BACKUP_MINIMUM_CHANGED':dashboardText('قيمة الطلب أقل من الحد الأدنى الحالي.','The order is below the current minimum.'),
  };
  alert(reasons[result.code]||dashboardText('لا يوجد فرع بديل مؤهل الآن.','No eligible backup can take the order right now.'));
 }catch(error){
  if(token!==liveToken)return;
  if(error.currentOrder&&error.currentOrder.status!=='waiting'){
   const status=displayOrderStatus(error.currentOrder);
   alert(dashboardText(`تم تحديث حالة الطلب: ${status}`,`Order status updated: ${status}.`));
  }else if(error.code==='BACKUP_REVIEW_CLEARED'){
   alert(dashboardText('الطلب لا يحتاج إلى البحث عن فرع بديل الآن.','The order is no longer flagged for backup routing.'));
  }else if(['ORDER_CONTENT_CHANGED','PENDING_BRANCH_EVENT'].includes(error.code)){
   alert(error.message);
  }else{
   alert(dashboardText('تعذر التحقق من الفروع البديلة. حاول مرة أخرى.','Could not check backup branches. Please try again.'));
  }
 }finally{
  if(backupRetryRequests.get(orderId)===token)backupRetryRequests.delete(orderId);
  if(token===liveToken)updateBackupRetryButtons(orderId,false);
 }
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-retry-backup-order]');
 if(button&&!button.disabled)void retryBackupRouting(button.dataset.retryBackupOrder);
});
function activePendingOrders(){return orders().filter(o=>o.status==='waiting'&&dashboardBranchMatch(o)).sort((a,b)=>Number(needsBranchResponseReview(b))-Number(needsBranchResponseReview(a))||new Date(b.createdAt)-new Date(a.createdAt))}
function displayOrderStatus(o){
 if(o.status==='waiting')return dashboardText('بانتظار القبول','NEW ORDER');
 if(o.status==='accepted')return dashboardText('مقبول','ACCEPTED');
 if(o.status==='dispatched')return dashboardText('خرج للتوصيل','DISPATCHED');
 if(o.status==='failed')return dashboardText('تعذر التوصيل','FAILED DELIVERY');
 if(o.status==='delivered')return dashboardText('تم التوصيل','DELIVERED');
 if(o.status==='cancelled')return dashboardText('ملغى','CANCELLED');
 return String(o.status||'').replace('_',' ').toUpperCase();
}
function migrateLegacyOrderStatuses(){
 const all=orders();
 let changed=false;
 all.forEach(o=>{
  if(o.status==='preparing'||o.status==='ready'){
   o.status='accepted';
   o.acceptedAt=o.acceptedAt||new Date(o.createdAt||Date.now()).toISOString();
   o.statusHistory=o.statusHistory||[];
   o.statusHistory.push({status:'legacy status merged into accepted',at:new Date().toISOString(),by:'System'});
   changed=true;
  }else if(o.status==='failed_delivery'){
   o.status='failed';
   o.deliveryIssue=o.deliveryIssue||'Legacy failed delivery';
   o.statusHistory=o.statusHistory||[];
   o.statusHistory.push({status:'legacy failed delivery normalized',at:new Date().toISOString(),by:'System'});
   changed=true;
  }
 });
 if(changed){if(liveToken)localStorage.setItem('cc6_orders',JSON.stringify(all));else save('cc6_orders',all)};
}
function formatAge(ts){const mins=Math.max(0,Math.floor((Date.now()-new Date(ts).getTime())/60000));if(mins<1)return 'just now';if(mins<60)return mins+' min ago';const h=Math.floor(mins/60),m=mins%60;return h+'h'+(m?' '+m+'m':'')+' ago'}
function orderPlacedDate(ts){const d=new Date(ts);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString(uiLocale(), {year:'numeric',month:'short',day:'numeric'})}
function orderPlacedTime(ts){const d=new Date(ts);return Number.isNaN(d.getTime())?'—':d.toLocaleTimeString(uiLocale(), {hour:'2-digit',minute:'2-digit'})}
function orderPlacedNumericDate(ts){const d=new Date(ts);return Number.isNaN(d.getTime())?'—':`${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`}
function orderHistoryTime(o,prefix){const h=(o?.statusHistory||[]).slice().reverse().find(x=>String(x.status||'').toLowerCase().startsWith(prefix));return h?.at||null}
function orderDeliveredTime(o){return o?.deliveredAt||orderHistoryTime(o,'delivered')}
function orderFailedTime(o){return o?.failedAt||orderHistoryTime(o,'failed')}
function orderCancelledTime(o){return o?.cancelledAt||orderHistoryTime(o,'cancelled')}
function bookedDeliveryTime(value){
 const booking=String(value??'').trim();
 // Older order forms saved datetime-local values in Baghdad time.
 const local=/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(booking);
 return Date.parse(local?booking.replace(' ','T')+'+03:00':booking);
}
function orderPromiseDueAt(o){
 const scheduled=o?.deliveryWhen==='later';
 const booked=scheduled?bookedDeliveryTime(o.scheduledAt):NaN;
 if(Number.isFinite(booked))return booked;
 const anchors=[o?.createdAt];
 if(!scheduled)anchors.push(o?.branchReceivedAt,o?.deliveryEstimateStartedAt);
 const start=Math.max(...anchors.map(value=>Date.parse(value)).filter(Number.isFinite));
 if(!Number.isFinite(start))return Date.now();
 const eta=Number(o?.eta??45);
 return start+Math.max(0,Number.isFinite(eta)?Math.trunc(eta):45)*60000;
}
function formatCompactDuration(ms){let s=Math.max(0,Math.round(ms/1000)),h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);if(dashboardIsArabic())return h?`${h} س ${m} د`:`${m} دقيقة`;if(h)return `${h}h ${m}m`;return `${m} min`}
function formatClockDuration(ms){let s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60),sec=s%60;return h?`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}
function orderTimingInfo(o,now=Date.now()){const status=String(o?.status||'waiting').toLowerCase(),created=new Date(o?.createdAt).getTime(),ar=dashboardIsArabic();if(status==='delivered'){const end=new Date(orderDeliveredTime(o)).getTime();return{kind:'delivered',text:Number.isFinite(created)&&Number.isFinite(end)?`${ar?'تم خلال':'Delivered in'} ${formatCompactDuration(end-created)}`:(ar?'تم التوصيل':'Delivered')}}if(status==='failed'){const end=new Date(orderFailedTime(o)).getTime();return{kind:'failed',text:Number.isFinite(created)&&Number.isFinite(end)?`${ar?'تعذر بعد':'Failed after'} ${formatCompactDuration(end-created)}`:(ar?'تعذر التوصيل':'Failed delivery')}}if(status==='cancelled'){const end=new Date(orderCancelledTime(o)).getTime();return{kind:'cancelled',text:Number.isFinite(created)&&Number.isFinite(end)?`${ar?'ألغي بعد':'Cancelled after'} ${formatCompactDuration(end-created)}`:(ar?'ملغى':'Cancelled')}}const diff=orderPromiseDueAt(o)-now;return diff>=0?{kind:'remaining',text:ar?`متبقي ${formatClockDuration(diff)}`:`${formatClockDuration(diff)} remaining`}:{kind:'overdue',text:ar?`متأخر ${formatClockDuration(-diff)}`:`Overdue ${formatClockDuration(-diff)}`}}
function pendingBranchEvent(o){if(orderHasPendingRevision(o)){const summary=Array.isArray(o.revision?.summary)?o.revision.summary.join(' · '):String(o.revision?.summary||o.revision?.note||'');return{kind:'revision',label:dashboardText('بانتظار موافقة الفرع','Awaiting branch approval'),at:o.revision?.at||o.updatedAt||o.createdAt,summary}}const id=String(o?.noteNotice?.id||o?.noteNotice?.at||'').trim();if(id&&!orderHistoryHasPrefix(o,'note acknowledged:'+id))return{kind:'note',label:dashboardText('بانتظار إقرار الفرع','Awaiting branch acknowledgement'),at:o.noteNotice?.at||o.updatedAt||o.createdAt,summary:String(o.noteNotice?.text||'')};return null}
function pendingBranchEventHtml(o){const p=pendingBranchEvent(o);if(!p)return'';return `<div class="pending-branch-event ${p.kind}"><strong>${escapeHtml(p.label)}</strong>${p.summary?`<span>${escapeHtml(p.summary)}</span>`:''}<time>${escapeHtml(orderPlacedDate(p.at))} · ${escapeHtml(orderPlacedTime(p.at))}</time></div>`}
function modificationRejectionHtml(o){const n=o?.modificationRejectionNotice;if(!n||!String(n.reason||'').trim())return'';return `<div class="pending-branch-event rejected"><strong>${escapeHtml(dashboardText('رفض الفرع التعديل','Modification rejected by branch'))}</strong><span>${escapeHtml(n.reason)}</span><time>${escapeHtml(orderPlacedDate(n.at))} · ${escapeHtml(orderPlacedTime(n.at))}</time></div>`}
function orderOperationalMeta(o){const t=orderTimingInfo(o),phone=escapeHtml(o.phone||'—');return `<div class="order-card-mainline"><div><div class="order-customer-name">${escapeHtml((o.firstName||'')+' '+(o.lastName||''))}</div><div class="order-number">#${escapeHtml(o.orderNo||o.id||'')}</div></div><div class="order-card-state"><span class="status ${escapeHtml(o.status||'waiting')}">${escapeHtml(displayOrderStatus(o))}</span><span class="order-countdown ${t.kind}" data-order-clock="${escapeHtml(o.id)}">${escapeHtml(t.text)}</span></div></div><div class="order-key-grid dashboard-order-meta"><div><span>${dashboardText('الهاتف','Phone')}</span><button class="order-phone-copy" data-copy-phone="${phone}" type="button">${phone}</button></div><div><span>${dashboardText('وقت الطلب','Order time')}</span><b>${escapeHtml(orderPlacedDate(o.createdAt))} · ${escapeHtml(orderPlacedTime(o.createdAt))}</b></div><div><span>${dashboardText('الإجمالي','Total')}</span><b>${money(o.finalTotal)}</b></div><div><span>${dashboardText('الفرع','Branch')}</span><b>${escapeHtml(o.branch||'—')}</b></div></div>${pendingBranchEventHtml(o)}${modificationRejectionHtml(o)}`}
function bindCopyPhoneButtons(root=document){root?.querySelectorAll?.('[data-copy-phone]').forEach(btn=>{if(btn.dataset.copyBound==='1')return;btn.dataset.copyBound='1';btn.addEventListener('click',async e=>{e.preventDefault();e.stopPropagation();const phone=btn.dataset.copyPhone||'',old=btn.textContent;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(phone);else{const input=document.createElement('textarea');input.value=phone;input.style.position='fixed';input.style.opacity='0';document.body.appendChild(input);input.select();document.execCommand('copy');input.remove()}btn.textContent=dashboardText('تم النسخ','Copied');setTimeout(()=>{if(document.body.contains(btn))btn.textContent=old},900)}catch(err){console.error('Phone copy failed',err)}})})}
function renderCallCenterBranchStatus(){const root=$('callBranchStatusGrid');if(!root)return;const labels={ready:dashboardText('جاهز','READY'),busy:dashboardText('مشغول','BUSY'),closed:dashboardText('مغلق','CLOSED'),offline:dashboardText('غير متصل','OFFLINE'),checking:dashboardText('جارٍ الفحص','CHECKING'),unavailable:dashboardText('غير متاح','UNAVAILABLE')};root.innerHTML=BRANCHES.map(branch=>{const bi=branchBusyInfo(branch),open=isBranchOpenAt(branch,new Date()),di=branchDeviceInfo(branch),status=di.status==='checking'?'checking':di.status==='unavailable'?'unavailable':di.offline?'offline':!open?'closed':bi.busy?'busy':'ready',delayClass=bi.delayMinutes?' delayed':'',note=bi.manual?dashboardText('تم تعيين الفرع مشغول يدوياً','Manually marked busy'):bi.auto?dashboardText('بلغ حد الطلبات النشطة','Active-order limit reached'):bi.delayMinutes?dashboardText('الوقت الإضافي مفعل','Extra time is active'):'';return `<button class="call-branch-tile ${status}${delayClass}" data-dashboard-branch="${escapeHtml(branch)}" type="button"><div class="call-branch-tile-top"><b>${escapeHtml(branch)}</b><span class="branch-state ${status}">${labels[status]}</span></div><div class="call-branch-tile-metrics"><span><small>${dashboardText('الطلبات النشطة','Active')}</small><strong>${bi.count}</strong></span><span><small>${dashboardText('الوقت الإضافي','Extra time')}</small><strong>${bi.delayMinutes?`+${bi.delayMinutes} ${dashboardText('دقيقة','min')}`:`0 ${dashboardText('دقيقة','min')}`}</strong></span></div><div class="call-branch-connection ${di.offline?'offline-note':''}">${escapeHtml(branchDeviceConnectionText(di))}</div>${note?`<div class="call-branch-note">${escapeHtml(note)}</div>`:''}</button>`}).join('');root.querySelectorAll('[data-dashboard-branch]').forEach(btn=>btn.addEventListener('click',()=>openBranchDashboardDetails(btn.dataset.dashboardBranch)))}
function renderDashboard(){if(!$('dashboardPendingOrders'))return;renderCallCenterBranchStatus();const list=activePendingOrders(),all=orders().filter(dashboardBranchMatch),today=all.filter(o=>{const d=new Date(o.createdAt),n=new Date();return !Number.isNaN(d.getTime())&&d.getFullYear()===n.getFullYear()&&d.getMonth()===n.getMonth()&&d.getDate()===n.getDate()});$('dashboardPendingCount').textContent=String(list.length);if($('dashboardActiveKpiCount'))$('dashboardActiveKpiCount').textContent=String(all.filter(o=>['accepted','dispatched'].includes(o.status)).length);if($('dashboardDeliveredKpiCount'))$('dashboardDeliveredKpiCount').textContent=String(today.filter(o=>o.status==='delivered').length);if($('dashboardCancelledKpiCount'))$('dashboardCancelledKpiCount').textContent=String(today.filter(o=>o.status==='cancelled').length);const bar=$('dashboardBranchFilterBar');if(bar){bar.classList.toggle('hidden',!state.dashboardBranchFilter);$('dashboardBranchFilterText').textContent=state.dashboardBranchFilter?`${dashboardText('عرض طلبات فرع','Showing orders for')} ${state.dashboardBranchFilter}`:''}$('dashboardPendingOrders').innerHTML=list.length?list.slice(0,30).map(o=>{const missed=orderDueNow(o)&&Date.now()-new Date(o.createdAt).getTime()>120000;return `<div class="pending-mini operational-mini ${missed?'missed':''}" data-order="${o.id}">${orderOperationalMeta(o)}${missed?`<div class="order-warning">${dashboardText('لم يقبل الفرع الطلب منذ أكثر من دقيقتين','Not accepted for more than 2 minutes')}</div>`:''}</div>`}).join(''):`<div class="dashboard-empty-state"><b>${dashboardText('لا توجد طلبات بانتظار قبول الفرع.','No orders are awaiting branch acceptance.')}</b></div>`;bindCopyPhoneButtons($('dashboardPendingOrders'));updateOrderTimers()}
function setAcceptedOrderEditMode(enabled){state.acceptedOrderEdit=!!enabled;document.querySelectorAll('.step[data-page="customer"]').forEach(el=>{el.disabled=!!enabled;el.classList.toggle('hidden',!!enabled)});['reviewBranch','branchOverrideReasonSelect','branchOverrideOther','payment','cashChange'].forEach(id=>{if($(id))$(id).disabled=!!enabled})}
function resetOrderEdit(){
 state.editingOrderId=null;state.editingOrderBaseStatus=null;state.editingOrderContentVersion=null;state.reopenedSubmissionId=null;
}
function clearReopenedEdit(){
 if(!state.reopenedSubmissionId)return;
 resetOrderEdit();state.cart=[];state.customer=null;state.address=null;
 $('phone').value='';$('generalNotes').value='';clearCustomerForm();renderCart();setAcceptedOrderEditMode(false);
}
function startNewOrder(){setAcceptedOrderEditMode(false);state.customer=null;state.address=null;state.cart=[];state.category=CATEGORIES[0];resetOrderEdit();state.reviewAutoBranch=null;state.reviewSelectedBranch=null;state.reviewBranchManual=false;state.customerMode='none';state.customerProfileSaved=false;state.customerProfileBaseline=null;state.addressBeforeDraft=null;state.repeatLastPendingAddressConfirm=false;state.phoneSuggestionIndex=-1;resetRepeatAddressConfirmation();['profileValidationMsg','addressValidationMsg','customerValidationMsg','posValidationMsg','reviewValidationMsg'].forEach(clearFlowValidation);$('phone').value='';clearCustomerForm();$('area').value='';$('street').value='';$('addressDetails').value='';$('addressLabel').value='';$('zonePreview').innerHTML='';$('lookupMsg').textContent=phoneStartMessage();$('generalNotes').value='';$('addressForm').classList.add('hidden');$('searchProduct').value='';renderBranchOverrideReasonOptions(false);if($('branchOverrideReasonSelect'))$('branchOverrideReasonSelect').value='';if($('branchOverrideOther'))$('branchOverrideOther').value='';updateBranchOverrideReasonControls();$('discountType').value='none';$('manualDiscount').value='0';$('manualDiscountWrap').classList.add('hidden');$('managerPin').value='';$('payment').value='Cash';$('cashChange').value='';$('cashChangeWrap').classList.remove('hidden');document.querySelectorAll('input[name="deliveryWhen"]').forEach(r=>r.checked=r.value==='now');$('scheduleWrap').classList.add('hidden');$('scheduledAt').value='';renderCart();showPage('customer');updateOrderNavigationState();setTimeout(()=>$('phone')?.focus(),30)}
function renderComplaintTypeOptions(){
 const el=$('complaintType');if(!el)return;const prev=el.value;const list=complaintTypes().filter(x=>x&&x.active!==false);
 el.innerHTML='<option value="">Select complaint type...</option>'+list.map(x=>`<option value="${escapeHtml(x.id)}">${escapeHtml(x.name)}</option>`).join('');
 if(list.some(x=>String(x.id)===String(prev)))el.value=prev;
}
function resetComplaintForm(){state.complaintCustomerPhone=null;state.complaintOrderId=null;state.complaintOrderSnapshot=null;state.complaintMode=null;$('saveComplaint').disabled=false;$('complaintCustomerSearch').value='';$('complaintCustomerResults').innerHTML='';$('complaintCustomerDetails').innerHTML='';$('complaintCustomerDetails').classList.add('hidden');$('complaintOrderMatches').innerHTML='';$('complaintOrderDetails').classList.add('hidden');$('complaintOrderDetailsEmpty')?.classList.remove('hidden');$('complaintOrderDate').value='';$('complaintOrderTime').value='';$('complaintOrderDate').disabled=false;$('complaintOrderTime').disabled=false;$('complaintBranch').disabled=false;$('complaintProblemItems').innerHTML='';$('complaintManualItems').value='';$('complaintManualItemsWrap').classList.add('hidden');$('complaintText').value='';$('complaintSaveMsg').textContent='';refreshBranchSelectors();renderComplaintTypeOptions();if($('complaintType'))$('complaintType').value=''}
function openComplaintPage(){resetComplaintForm();showPage('complaint');void loadOnlineComplaints();setTimeout(()=>$('complaintCustomerSearch').focus(),30)}
function complaintCustomerMatches(q){q=q.trim().toLowerCase();if(!q)return[];const digits=phoneNorm(q);return Object.values(customers()).filter(c=>{const full=((c.firstName||'')+' '+(c.lastName||'')).toLowerCase();return (digits.length>=4&&String(c.phone||'').includes(digits))||full.includes(q)}).slice(0,12)}
function searchComplaintCustomer(){const q=$('complaintCustomerSearch').value.trim();if(!q)return alert('Enter customer phone number.');const found=complaintCustomerMatches(q);if(!found.length){$('complaintCustomerResults').innerHTML='<div class="helper">No saved customer found.</div>';return}const exactPhone=found.find(c=>phoneNorm(c.phone)===phoneNorm(q));if(exactPhone||found.length===1)return selectComplaintCustomer((exactPhone||found[0]).phone);$('complaintCustomerResults').innerHTML=found.map(c=>`<button class="complaint-customer-result" data-complaint-phone="${c.phone}"><b>${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</b><br><span class="helper">${escapeHtml(c.phone)} · ${orderStats(c.phone).count} previous order(s)</span></button>`).join('');$('complaintCustomerResults').querySelectorAll('[data-complaint-phone]').forEach(b=>b.onclick=()=>selectComplaintCustomer(b.dataset.complaintPhone))}
function selectComplaintCustomer(phone){const c=customers()[phone];if(!c)return;state.complaintCustomerPhone=phone;state.complaintOrderId=null;state.complaintOrderSnapshot=null;state.complaintMode=null;$('complaintCustomerSearch').value=c.phone;$('complaintCustomerResults').innerHTML='';const st=orderStats(phone);$('complaintCustomerDetails').classList.remove('hidden');$('complaintCustomerDetails').innerHTML=`<b>${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</b><br>${escapeHtml(c.phone)}<br>Previous orders: <b data-complaint-stats>${st.count}</b>${c.vip?'<br><b>VIP</b>':''}${c.blacklist?'<br><b style="color:#b42318">BLACKLIST: '+escapeHtml(c.blacklistReason||'')+'</b>':''}`;renderComplaintOrderMatches()}
function localDateKey(v){const d=new Date(v);if(Number.isNaN(d.getTime()))return'';return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function localTimeKey(v){const d=new Date(v);return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`}
function timeToMinutes(s){if(!s||!s.includes(':'))return null;const [h,m]=s.split(':').map(Number);return h*60+m}
function renderComplaintOrderMatches(){const root=$('complaintOrderMatches');if(!state.complaintCustomerPhone){root.innerHTML='';return}if(liveToken&&window.CCOrderReads){window.CCOrderReads.mount(root,{phone:state.complaintCustomerPhone},(content,list)=>{content.innerHTML=list.map(o=>`<button type="button" class="complaint-order-option" data-complaint-order="${escapeHtml(o.id)}"><b>#${escapeHtml(o.orderNo||o.id)} · ${escapeHtml(orderPlacedDate(o.createdAt))}</b><div>${escapeHtml(o.branch||'')} · ${money(o.finalTotal)}</div></button>`).join('')+`<button type="button" class="complaint-order-option" data-complaint-other>${dashboardText('شكوى غير مرتبطة بطلب','Something else')}</button>`;content.querySelectorAll('[data-complaint-order]').forEach(el=>el.onclick=()=>selectComplaintOrder(el.dataset.complaintOrder));content.querySelector('[data-complaint-other]').onclick=selectComplaintSomethingElse});return}const list=orders().filter(o=>o.phone===state.complaintCustomerPhone).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));root.innerHTML=(list.length?'<div class="helper"><b>Previous orders</b> — choose the order with the problem.</div>'+list.map(o=>`<button type="button" class="complaint-order-option ${state.complaintOrderId===o.id?'selected':''}" data-complaint-order="${o.id}"><b>#${escapeHtml(o.orderNo||o.id)} · ${escapeHtml(orderPlacedDate(o.createdAt))} · ${escapeHtml(orderPlacedTime(o.createdAt))}</b><div class="helper">${escapeHtml(o.branch||'—')} · ${money(o.finalTotal)} · ${escapeHtml((o.items||[]).map(i=>i.qty+'× '+i.name).join(', '))}</div></button>`).join(''):'<div class="helper">No previous orders found for this customer.</div>')+`<button type="button" class="complaint-order-option complaint-something-else ${state.complaintMode==='other'?'selected':''}" id="complaintSomethingElse"><b>Something else</b><div class="helper">Use this when the complaint is not connected to a saved order.</div></button>`;root.querySelectorAll('[data-complaint-order]').forEach(el=>el.onclick=()=>selectComplaintOrder(el.dataset.complaintOrder));$('complaintSomethingElse').onclick=selectComplaintSomethingElse}
function selectComplaintOrder(id){const o=findKnownOrder(id);if(!o)return;state.complaintMode='order';state.complaintOrderId=o.id;state.complaintOrderSnapshot=JSON.parse(JSON.stringify(o));$('complaintOrderDetailsEmpty')?.classList.add('hidden');$('complaintOrderDetails').classList.remove('hidden');$('complaintOrderDate').value=localDateKey(o.createdAt);$('complaintOrderTime').value=localTimeKey(o.createdAt);$('complaintOrderDate').disabled=true;$('complaintOrderTime').disabled=true;$('complaintBranch').value=BRANCHES.includes(o.branch)?o.branch:(BRANCHES[0]||'');$('complaintBranch').disabled=true;$('complaintManualItemsWrap').classList.add('hidden');$('complaintManualItems').value='';$('complaintProblemItems').innerHTML=`<div class="info-box complaint-selected-order-summary"><b>Order #${escapeHtml(o.orderNo||o.id)}</b><br>${escapeHtml(orderPlacedDate(o.createdAt))} · ${escapeHtml(orderPlacedTime(o.createdAt))}<br>${escapeHtml(o.branch||'—')} · ${money(o.finalTotal)} · ${escapeHtml(displayOrderStatus(o))}${o.address?`<br>${escapeHtml([o.address.area,o.address.street,o.address.details].filter(Boolean).join(' · '))}`:''}</div><label>Problem Items from Order #${escapeHtml(o.orderNo||o.id)}</label>`+(o.items||[]).map((i,idx)=>`<label class="complaint-item-check"><input type="checkbox" data-complaint-item="${idx}"><span><b>${escapeHtml(i.qty)} × ${escapeHtml(i.name)}</b><br><span class="helper">${escapeHtml(i.sku||'')}${i.modifiers?.length?' · '+escapeHtml(i.modifiers.map(modifierDisplayLabel).join(',')):''}</span></span></label>`).join('');renderComplaintOrderMatches()}
function selectComplaintSomethingElse(){state.complaintMode='other';state.complaintOrderId=null;state.complaintOrderSnapshot=null;$('complaintOrderDetailsEmpty')?.classList.add('hidden');$('complaintOrderDetails').classList.remove('hidden');$('complaintOrderDate').disabled=false;$('complaintOrderTime').disabled=false;$('complaintOrderDate').value=localDateKey(new Date());$('complaintOrderTime').value='';$('complaintBranch').disabled=false;if(!$('complaintBranch').value)$('complaintBranch').value=BRANCHES[0]||'';$('complaintProblemItems').innerHTML='';$('complaintManualItemsWrap').classList.remove('hidden');renderComplaintOrderMatches();setTimeout(()=>$('complaintManualItems')?.focus(),20)}
async function saveComplaintRecord(){const phone=state.complaintCustomerPhone,c=customers()[phone];if(!c)return alert('Select the customer first.');if(!state.complaintMode)return alert('Select an order or Something else.');const typeId=$('complaintType').value,type=complaintTypes().find(x=>String(x.id)===String(typeId)&&x.active!==false);if(!type)return alert('Select a complaint type.');const orderDate=$('complaintOrderDate').value;if(!orderDate)return alert('Enter the complaint date.');const branch=$('complaintBranch').value;if(!branch)return alert('Select a branch.');const text=$('complaintText').value.trim();if(!text)return alert('Enter the complaint details.');const linked=state.complaintOrderId?(state.complaintOrderSnapshot||findKnownOrder(state.complaintOrderId)):null;const selected=[];if(linked)$('complaintProblemItems').querySelectorAll('[data-complaint-item]:checked').forEach(x=>{const i=linked.items[+x.dataset.complaintItem];if(i)selected.push({sku:i.sku,name:i.name,qty:i.qty})});const manual=$('complaintManualItems').value.trim();if(linked&&!selected.length&&!manual)return alert('Select the problem item(s).');if(!linked&&!manual)return alert('Enter the problem item or issue manually.');const rec={id:Date.now(),complaintNo:await nextComplaintNo(),customerPhone:phone,customerFirstName:c.firstName,customerLastName:c.lastName,source:linked?'order':'other',orderDate,orderTime:$('complaintOrderTime').value||null,linkedOrderId:linked?.id||null,linkedOrderNo:linked?.orderNo||null,linkedOrderSnapshot:linked?{orderNo:linked.orderNo||linked.id,createdAt:linked.createdAt,status:linked.status,branch:linked.branch,finalTotal:linked.finalTotal,address:linked.address||null,items:linked.items||[]}:null,branch:linked?.branch||branch,complaintTypeId:type.id,complaintTypeName:type.name,problemItems:selected,manualItems:manual,complaint:text,status:'open',createdAt:new Date().toISOString(),createdBy:currentUserLabel(),createdByRole:currentRole()};const all=complaints();all.unshift(rec);save('cc6_complaints',all);audit('Complaint logged',`${rec.complaintNo} · ${c.firstName} ${c.lastName} · ${type.name} · ${rec.branch}${rec.linkedOrderNo?' · Order #'+rec.linkedOrderNo:' · Something else'}`);$('complaintSaveMsg').textContent=`Saved ${rec.complaintNo} successfully.`;$('saveComplaint').disabled=true;renderDashboard()}

function saveComplaintTypes(list){const lay=layout();lay.complaintTypes=list;save('cc6_layout',lay);renderComplaintTypeOptions();renderComplaintTypeAdmin()}
function renderComplaintTypeAdmin(){const root=$('complaintTypeAdminList');if(!root)return;const list=complaintTypes();root.innerHTML=list.map((x,idx)=>`<div class="complaint-type-row ${x.active===false?'inactive':''}" data-complaint-type-id="${escapeHtml(x.id)}"><div class="complaint-type-order">${idx+1}</div><div class="complaint-type-name"><b>${escapeHtml(x.name)}</b><span>${x.active===false?'Disabled':'Active'}</span></div><div class="complaint-type-actions"><button class="secondary" data-ct-up ${idx===0?'disabled':''}>↑</button><button class="secondary" data-ct-down ${idx===list.length-1?'disabled':''}>↓</button><button class="secondary" data-ct-edit>Edit</button><button class="secondary" data-ct-toggle>${x.active===false?'Enable':'Disable'}</button><button class="danger-button" data-ct-delete>Delete</button></div></div>`).join('')||'<div class="helper">No complaint types configured.</div>';root.querySelectorAll('[data-complaint-type-id]').forEach(row=>{const id=row.dataset.complaintTypeId;row.querySelector('[data-ct-up]').onclick=()=>moveComplaintType(id,-1);row.querySelector('[data-ct-down]').onclick=()=>moveComplaintType(id,1);row.querySelector('[data-ct-edit]').onclick=()=>editComplaintType(id);row.querySelector('[data-ct-toggle]').onclick=()=>toggleComplaintType(id);row.querySelector('[data-ct-delete]').onclick=()=>deleteComplaintType(id)})}
function addComplaintType(){if(currentRole()!=='Admin')return alert('Admin permission required.');const input=$('newComplaintType'),name=input.value.trim();if(!name)return alert('Enter a complaint type.');const list=complaintTypes();if(list.some(x=>x.name.toLowerCase()===name.toLowerCase()))return alert('That complaint type already exists.');list.push({id:'ct-'+Date.now().toString(36),name,active:true});saveComplaintTypes(list);input.value='';audit('Complaint type added',name)}
function editComplaintType(id){if(currentRole()!=='Admin')return;const list=complaintTypes(),x=list.find(v=>String(v.id)===String(id));if(!x)return;const name=prompt(window.CCI18N?.language==='ar'?'اسم نوع الشكوى:':'Complaint type name:',x.name);if(name===null)return;const n=name.trim();if(!n)return alert('Complaint type cannot be blank.');if(list.some(v=>v!==x&&v.name.toLowerCase()===n.toLowerCase()))return alert('That complaint type already exists.');const old=x.name;x.name=n;saveComplaintTypes(list);audit('Complaint type renamed',`${old} → ${n}`)}
function toggleComplaintType(id){if(currentRole()!=='Admin')return;const list=complaintTypes(),x=list.find(v=>String(v.id)===String(id));if(!x)return;x.active=x.active===false?true:false;saveComplaintTypes(list);audit('Complaint type status',`${x.name} → ${x.active?'Active':'Disabled'}`)}
function moveComplaintType(id,delta){if(currentRole()!=='Admin')return;const list=complaintTypes(),i=list.findIndex(v=>String(v.id)===String(id)),j=i+delta;if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];saveComplaintTypes(list);audit('Complaint type reordered',`${list[j].name}`)}
function deleteComplaintType(id){if(currentRole()!=='Admin')return;const list=complaintTypes(),x=list.find(v=>String(v.id)===String(id));if(!x)return;if(!confirm(`Delete complaint type "${x.name}"?`))return;saveComplaintTypes(list.filter(v=>String(v.id)!==String(id)));audit('Complaint type deleted',x.name)}
function saveBranchOverrideReasons(list){const lay=layout();lay.branchOverrideReasons=list.map(x=>({id:String(x.id),name:String(x.name||'').trim(),active:x.active!==false}));save('cc6_layout',lay);renderBranchOverrideReasonOptions();renderBranchOverrideReasonAdmin()}
function renderBranchOverrideReasonOptions(preserve=true){
 const el=$('branchOverrideReasonSelect');if(!el)return;
 const prev=preserve?el.value:'';
 const list=activeBranchOverrideReasons();
 el.innerHTML='<option value="">Select reason...</option>'+list.map(x=>`<option value="${escapeHtml(x.id)}">${escapeHtml(x.name)}</option>`).join('')+'<option value="__other__">Other</option>';
 const valid=prev==='__other__'||list.some(x=>String(x.id)===String(prev));
 el.value=valid?prev:'';
 updateBranchOverrideReasonControls();
}
function currentBranchOverrideReason(autoBranch=state.reviewAutoBranch,finalBranch=state.reviewSelectedBranch){
 const changed=!!autoBranch&&!!finalBranch&&autoBranch!==finalBranch;
 if(!changed)return{changed:false,valid:true,reasonId:'',reasonLabel:'',otherText:'',reasonText:''};
 const id=String($('branchOverrideReasonSelect')?.value||'');
 if(!id)return{changed:true,valid:false,error:'Select a manual branch change reason.'};
 if(id==='__other__'){
  const other=String($('branchOverrideOther')?.value||'').trim();
  if(!other)return{changed:true,valid:false,error:'Type the other branch change reason.'};
  return{changed:true,valid:true,reasonId:'other',reasonLabel:'Other',otherText:other,reasonText:other};
 }
 const item=activeBranchOverrideReasons().find(x=>String(x.id)===id);
 if(!item)return{changed:true,valid:false,error:'Select a valid manual branch change reason.'};
 return{changed:true,valid:true,reasonId:String(item.id),reasonLabel:String(item.name),otherText:'',reasonText:String(item.name)};
}
function updateBranchOverrideReasonControls(){
 const wrap=$('branchOverrideReasonWrap'),otherWrap=$('branchOverrideOtherWrap'),summary=$('branchOverrideSummary'),sel=$('branchOverrideReasonSelect');
 if(!wrap||!sel)return;
 const auto=state.reviewAutoBranch||'',final=state.reviewSelectedBranch||$('reviewBranch')?.value||'';
 const changed=!!auto&&!!final&&auto!==final;
 state.reviewBranchManual=changed;
 wrap.classList.toggle('hidden',!changed);
 if(!changed){
  sel.required=false;sel.value='';
  if($('branchOverrideOther')){$('branchOverrideOther').required=false;$('branchOverrideOther').value=''}
  if(otherWrap)otherWrap.classList.add('hidden');
  if(summary){summary.classList.add('hidden');summary.textContent=''}
  return;
 }
 sel.required=true;
 const other=sel.value==='__other__';
 if(otherWrap)otherWrap.classList.toggle('hidden',!other);
 if($('branchOverrideOther'))$('branchOverrideOther').required=other;
 if(summary){
  const tr=window.CCI18N?.t;
  const prefix=tr?tr('Manual branch change:'):'Manual branch change:';
  const suffix=tr?tr('A reason is required before Confirm & Send.'):'A reason is required before Confirm & Send.';
  summary.classList.remove('hidden');summary.innerHTML=`${escapeHtml(prefix)} <b>${escapeHtml(auto)}</b> → <b>${escapeHtml(final)}</b>. ${escapeHtml(suffix)}`
 }
}
function onReviewBranchChanged(){
 state.reviewSelectedBranch=$('reviewBranch')?.value||'';
 state.reviewBranchManual=!!state.reviewAutoBranch&&state.reviewSelectedBranch!==state.reviewAutoBranch;
 updateBranchOverrideReasonControls();
}
function renderBranchOverrideReasonAdmin(){
 const root=$('branchOverrideReasonAdminList');if(!root)return;
 const list=branchOverrideReasons();
 root.innerHTML=list.map((x,idx)=>`<div class="complaint-type-row ${x.active===false?'inactive':''}" data-branch-reason-id="${escapeHtml(x.id)}"><div class="complaint-type-order">${idx+1}</div><div class="complaint-type-name"><b>${escapeHtml(x.name)}</b><span>${x.active===false?'Disabled':'Active'}</span></div><div class="complaint-type-actions"><button class="secondary" data-br-up ${idx===0?'disabled':''}>↑</button><button class="secondary" data-br-down ${idx===list.length-1?'disabled':''}>↓</button><button class="secondary" data-br-edit>Edit</button><button class="secondary" data-br-toggle>${x.active===false?'Enable':'Disable'}</button><button class="danger-button" data-br-delete>Delete</button></div></div>`).join('')||'<div class="helper">No custom reasons configured. Agents will still have the built-in Other option.</div>';
 root.querySelectorAll('[data-branch-reason-id]').forEach(row=>{const id=row.dataset.branchReasonId;row.querySelector('[data-br-up]').onclick=()=>moveBranchOverrideReason(id,-1);row.querySelector('[data-br-down]').onclick=()=>moveBranchOverrideReason(id,1);row.querySelector('[data-br-edit]').onclick=()=>editBranchOverrideReason(id);row.querySelector('[data-br-toggle]').onclick=()=>toggleBranchOverrideReason(id);row.querySelector('[data-br-delete]').onclick=()=>deleteBranchOverrideReason(id)});
}
function addBranchOverrideReason(){
 if(currentRole()!=='Admin')return alert('Admin permission required.');
 const input=$('newBranchOverrideReason'),name=String(input?.value||'').trim();
 if(!name)return alert('Enter a branch change reason.');
 if(name.toLowerCase()==='other')return alert('Other is built in and does not need to be added.');
 const list=branchOverrideReasons();
 if(list.some(x=>String(x.name).toLowerCase()===name.toLowerCase()))return alert('That branch change reason already exists.');
 list.push({id:'br-'+Date.now().toString(36),name,active:true});saveBranchOverrideReasons(list);input.value='';audit('Branch override reason added',name);
}
function editBranchOverrideReason(id){
 if(currentRole()!=='Admin')return;
 const list=branchOverrideReasons(),x=list.find(v=>String(v.id)===String(id));if(!x)return;
 const name=prompt(window.CCI18N?.language==='ar'?'اسم سبب تغيير الفرع:':'Branch change reason:',x.name);if(name===null)return;
 const n=name.trim();if(!n)return alert('Branch change reason cannot be blank.');
 if(n.toLowerCase()==='other')return alert('Other is built in and does not need to be added.');
 if(list.some(v=>v!==x&&String(v.name).toLowerCase()===n.toLowerCase()))return alert('That branch change reason already exists.');
 const old=x.name;x.name=n;saveBranchOverrideReasons(list);audit('Branch override reason renamed',`${old} → ${n}`);
}
function toggleBranchOverrideReason(id){if(currentRole()!=='Admin')return;const list=branchOverrideReasons(),x=list.find(v=>String(v.id)===String(id));if(!x)return;x.active=x.active===false?true:false;saveBranchOverrideReasons(list);audit('Branch override reason status',`${x.name} → ${x.active?'Active':'Disabled'}`)}
function moveBranchOverrideReason(id,delta){if(currentRole()!=='Admin')return;const list=branchOverrideReasons(),i=list.findIndex(v=>String(v.id)===String(id)),j=i+delta;if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];saveBranchOverrideReasons(list);audit('Branch override reason reordered',list[j].name)}
function deleteBranchOverrideReason(id){if(currentRole()!=='Admin')return;const list=branchOverrideReasons(),x=list.find(v=>String(v.id)===String(id));if(!x)return;if(!confirm(`Delete branch change reason "${x.name}"?`))return;saveBranchOverrideReasons(list.filter(v=>String(v.id)!==String(id)));audit('Branch override reason deleted',x.name)}
function saveOutcomeReasons(type,list){const cfg=OUTCOME_REASON_CONFIG[type];if(!cfg)return;const lay=layout();lay[cfg.layoutKey]=list.map(x=>({id:String(x.id),name:String(x.name||'').trim(),nameAr:String(x.nameAr||'').trim(),active:x.active!==false}));save('cc6_layout',lay);renderOutcomeReasonAdmin(type)}
function renderOutcomeReasonAdmin(type){
 const cfg=OUTCOME_REASON_CONFIG[type],root=cfg?$(cfg.listId):null;if(!root)return;
 const list=outcomeReasons(type),active=dashboardText('فعّال','Active'),disabled=dashboardText('معطّل','Disabled'),edit=dashboardText('تعديل','Edit'),enable=dashboardText('تفعيل','Enable'),disable=dashboardText('تعطيل','Disable'),remove=dashboardText('حذف','Delete');
 root.innerHTML=list.map((x,idx)=>`<div class="complaint-type-row ${x.active===false?'inactive':''}" data-outcome-reason-id="${escapeHtml(x.id)}"><div class="complaint-type-order">${idx+1}</div><div class="complaint-type-name"><b>${escapeHtml(x.name||x.nameAr)}</b>${x.nameAr&&x.nameAr!==x.name?`<span dir="rtl">${escapeHtml(x.nameAr)}</span>`:''}<span>${x.active===false?disabled:active}</span></div><div class="complaint-type-actions"><button class="secondary" data-or-up ${idx===0?'disabled':''}>↑</button><button class="secondary" data-or-down ${idx===list.length-1?'disabled':''}>↓</button><button class="secondary" data-or-edit>${edit}</button><button class="secondary" data-or-toggle>${x.active===false?enable:disable}</button><button class="danger-button" data-or-delete>${remove}</button></div></div>`).join('')||`<div class="helper">${dashboardText('لا توجد أسباب مُعدّة.','No reasons configured.')}</div>`;
 root.querySelectorAll('[data-outcome-reason-id]').forEach(row=>{const id=row.dataset.outcomeReasonId;row.querySelector('[data-or-up]').onclick=()=>moveOutcomeReason(type,id,-1);row.querySelector('[data-or-down]').onclick=()=>moveOutcomeReason(type,id,1);row.querySelector('[data-or-edit]').onclick=()=>editOutcomeReason(type,id);row.querySelector('[data-or-toggle]').onclick=()=>toggleOutcomeReason(type,id);row.querySelector('[data-or-delete]').onclick=()=>deleteOutcomeReason(type,id)})
}
function addOutcomeReason(type){if(currentRole()!=='Admin')return alert('Admin permission required.');const cfg=OUTCOME_REASON_CONFIG[type],input=cfg?$(cfg.inputId):null,name=String(input?.value||'').trim();if(!name)return alert(dashboardText('أدخل سبباً.','Enter a reason.'));const list=outcomeReasons(type);if(list.some(x=>String(x.name||x.nameAr).toLowerCase()===name.toLowerCase()))return alert(dashboardText('هذا السبب موجود بالفعل.','That reason already exists.'));list.push({id:cfg.prefix+'-'+Date.now().toString(36),name,nameAr:name,active:true});saveOutcomeReasons(type,list);input.value='';audit(`${cfg.label} reason added`,name)}
function editOutcomeReason(type,id){if(currentRole()!=='Admin')return;const cfg=OUTCOME_REASON_CONFIG[type],list=outcomeReasons(type),x=list.find(v=>String(v.id)===String(id));if(!cfg||!x)return;const promptText=type==='order-rejections'?dashboardText('تعديل سبب رفض الطلب:','Edit order rejection reason:'):type==='modification-rejections'?dashboardText('تعديل سبب رفض التعديل:','Edit modification rejection reason:'):dashboardText('تعديل سبب تعذر التوصيل:','Edit failed-delivery reason:');const name=prompt(promptText,x.name||x.nameAr);if(name===null)return;const n=name.trim();if(!n)return alert(dashboardText('لا يمكن ترك السبب فارغاً.','Reason cannot be blank.'));if(list.some(v=>v!==x&&String(v.name||v.nameAr).toLowerCase()===n.toLowerCase()))return alert(dashboardText('هذا السبب موجود بالفعل.','That reason already exists.'));const old=x.name||x.nameAr;x.name=n;x.nameAr=n;saveOutcomeReasons(type,list);audit(`${cfg.label} reason renamed`,`${old} → ${n}`)}
function toggleOutcomeReason(type,id){if(currentRole()!=='Admin')return;const cfg=OUTCOME_REASON_CONFIG[type],list=outcomeReasons(type),x=list.find(v=>String(v.id)===String(id));if(!cfg||!x)return;if(x.active!==false&&list.filter(v=>v.active!==false).length<=1)return alert('At least one active reason is required.');x.active=x.active===false;saveOutcomeReasons(type,list);audit(`${cfg.label} reason status`,`${x.name||x.nameAr} → ${x.active?'Active':'Disabled'}`)}
function moveOutcomeReason(type,id,delta){if(currentRole()!=='Admin')return;const list=outcomeReasons(type),i=list.findIndex(v=>String(v.id)===String(id)),j=i+delta;if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]];saveOutcomeReasons(type,list)}
function deleteOutcomeReason(type,id){if(currentRole()!=='Admin')return;const cfg=OUTCOME_REASON_CONFIG[type],list=outcomeReasons(type),x=list.find(v=>String(v.id)===String(id));if(!cfg||!x)return;if(x.active!==false&&list.filter(v=>v.active!==false).length<=1)return alert('At least one active reason is required.');if(!confirm(`Delete reason "${x.name||x.nameAr}"?`))return;saveOutcomeReasons(type,list.filter(v=>String(v.id)!==String(id)));audit(`${cfg.label} reason deleted`,x.name||x.nameAr)}

function trText(text){return window.CCI18N?.t?window.CCI18N.t(String(text)):String(text)}
function setFlowValidation(id,message='',focusId=null,kind='error'){
 const el=$(id);if(!el)return false;
 const text=String(message||'');el.textContent=text?trText(text):'';el.classList.toggle('hidden',!text);el.classList.toggle('flow-error',!!text&&kind==='error');el.classList.toggle('flow-guidance',!!text&&kind==='guidance');el.classList.toggle('flow-success',!!text&&kind==='success');
 if(text&&focusId)setTimeout(()=>$(focusId)?.focus(),20);
 return false;
}
function clearFlowValidation(id){const el=$(id);if(!el)return;el.textContent='';el.classList.add('hidden');el.classList.remove('flow-error','flow-guidance','flow-success')}
function addressEditorOpen(){return !!$('addressForm')&&!$('addressForm').classList.contains('hidden')}
function customerContinueIssue(){
 const p=phoneNorm($('phone')?.value||'');
 if(!validPhone(p))return{message:phoneFormatMessage(),focus:'phone'};
 if(!state.customer||!state.customerProfileSaved||state.customerMode!=='existing')return{message:'Save the customer profile before continuing.',focus:'saveProfile'};
 const names=validatePersonNames(state.customer.firstName,state.customer.lastName);
 if(!names.ok)return{message:names.message,focus:names.focus};
 if(customerProfileDirty())return{message:'Save customer profile changes before continuing.',focus:'saveProfile'};
 if(addressEditorOpen())return{message:'Save or cancel the address changes before continuing.',focus:'saveAddress'};
 if(!state.address)return{message:'Select or save a delivery address to continue.',focus:'newAddress'};
 const mz=matchingZones(state.address);
 if(mz.length===0)return{message:'This address area is not configured in Admin → Area Routing.',focus:'newAddress'};
 if(mz.length>1)return{message:'This address area has conflicting routing rules. Admin must fix them before continuing.',focus:'newAddress'};
 if(state.repeatLastPendingAddressConfirm)return{message:'Confirm the selected delivery address before continuing with the repeated order.',focus:'confirmRepeatAddress'};
 return null;
}
function setStepDisabled(page,disabled){const b=document.querySelector(`.step[data-page="${page}"]`);if(!b)return;b.disabled=!!disabled;b.classList.toggle('step-disabled',!!disabled);b.setAttribute('aria-disabled',disabled?'true':'false')}
function updateOrderNavigationState(){
 const issue=customerContinueIssue();const next=$('toMenu');if(next){next.disabled=!!issue;next.setAttribute('aria-disabled',issue?'true':'false')}
 const review=$('toReview');if(review){const disabled=!state.cart.length;review.disabled=disabled;review.setAttribute('aria-disabled',disabled?'true':'false')}
 if($('customerNextBar')&&!$('customerNextBar').classList.contains('hidden')){
  if(issue&&issue.focus!=='phone')setFlowValidation('customerValidationMsg',issue.message,null,'guidance');else clearFlowValidation('customerValidationMsg');
 }
 setStepDisabled('menu',!!issue);setStepDisabled('review',!!issue||!state.cart.length);
 refreshRepeatAddressConfirmation();
}
function resetRepeatAddressConfirmation(){state.repeatLastPendingAddressConfirm=false;const box=$('repeatAddressConfirm');if(box)box.classList.add('hidden')}
function refreshRepeatAddressConfirmation(){
 const box=$('repeatAddressConfirm'),text=$('repeatAddressConfirmText'),btn=$('confirmRepeatAddress');if(!box||!text||!btn)return;
 if(!state.repeatLastPendingAddressConfirm){box.classList.add('hidden');return}
 box.classList.remove('hidden');
 if(state.address){const label=state.address.label||state.address.area||'Delivery Address';text.textContent=`${trText('Selected address')}: ${label} — ${state.address.area||''}${state.address.street?` · ${state.address.street}`:''}. ${trText('Confirm this address before continuing.')}`}
 else text.textContent=trText('Select a delivery address, then confirm it before continuing.');
 btn.disabled=!state.address||addressEditorOpen()||customerProfileDirty();
}
function confirmRepeatAddressSelection(){
 clearFlowValidation('customerValidationMsg');
 if(!state.address)return setFlowValidation('customerValidationMsg','Select a delivery address before confirming.',null,'error');
 if(addressEditorOpen())return setFlowValidation('customerValidationMsg','Save or cancel the address changes before confirming.', 'saveAddress','error');
 if(customerProfileDirty())return setFlowValidation('customerValidationMsg','Save customer profile changes before confirming the address.','saveProfile','error');
 const mz=matchingZones(state.address);if(mz.length!==1)return setFlowValidation('customerValidationMsg',mz.length?'This address has conflicting routing rules. Admin must fix them first.':'This address area is not configured in Admin → Area Routing.',null,'error');
 state.repeatLastPendingAddressConfirm=false;refreshRepeatAddressConfirmation();updateOrderNavigationState();setFlowValidation('customerValidationMsg','Address confirmed. You can continue to POS.',null,'success');setTimeout(()=>{if(!state.repeatLastPendingAddressConfirm)clearFlowValidation('customerValidationMsg')},1800);setTimeout(()=>$('toMenu')?.focus(),30);return true;
}
function goToMenu(){if(!validateCustomer())return false;clearFlowValidation('customerValidationMsg');showPage('menu');updateOrderNavigationState();return true}
function goToReview(){
 if(!validateCustomer()){showPage('customer');return false}
 if(!state.cart.length){setFlowValidation('posValidationMsg','Add at least one item before reviewing the order.','searchProduct','error');updateOrderNavigationState();return false}
 clearFlowValidation('posValidationMsg');showPage('review');clearFlowValidation('reviewValidationMsg');updateOrderNavigationState();return true;
}

function emptyCustomerRecord(phone){return{phone,firstName:'',lastName:'',vip:false,blacklist:false,blacklistReasonType:'',blacklistReason:'',notes:'',addresses:[],flagAudit:[]}}
function nameHasNumber(value){try{return /\p{N}/u.test(String(value||''))}catch(_){return /[0-9٠-٩۰-۹]/.test(String(value||''))}}
function stripNameNumbers(value){try{return String(value||'').replace(/\p{N}+/gu,'')}catch(_){return String(value||'').replace(/[0-9٠-٩۰-۹]+/g,'')}}
function validatePersonNames(first,last){
 const f=String(first||'').trim(),l=String(last||'').trim();
 if(!f)return{ok:false,message:'First name is required.',focus:'firstName'};
 if(nameHasNumber(f))return{ok:false,message:'First name cannot contain numbers.',focus:'firstName'};
 if(nameHasNumber(l))return{ok:false,message:'Last name cannot contain numbers.',focus:'lastName'};
 return{ok:true,firstName:f,lastName:l};
}
function customerProfileDraft(){
 const blacklistOn=!!$('blacklist')?.checked;
 return{firstName:($('firstName')?.value||'').trim(),lastName:($('lastName')?.value||'').trim(),vip:!!$('vip')?.checked,blacklist:blacklistOn,blacklistReasonType:blacklistOn?($('blacklistReasonType')?.value||''):'',blacklistReason:blacklistOn?resolvedBlacklistReason():'',notes:($('customerNotes')?.value||'').trim()}
}
function customerProfileSignature(){return JSON.stringify(customerProfileDraft())}
function setCustomerProfileBaseline(){state.customerProfileBaseline=customerProfileSignature()}
function customerProfileDirty(){return !!state.customer&&state.customerMode!=='none'&&state.customerProfileBaseline!==null&&customerProfileSignature()!==state.customerProfileBaseline}
function updateCustomerProfileSaveVisibility(){const btn=$('saveProfile');if(!btn)return;const show=!!state.customer&&(state.customerMode==='new'||customerProfileDirty());btn.classList.toggle('hidden',!show)}
function showCustomerStage(mode){
 state.customerMode=mode||'none';const grid=$('customerDetailsGrid'),profile=$('customerProfileCard'),address=$('deliveryAddressCard');const hasProfile=state.customerMode!=='none';const isNew=state.customerMode==='new'&&!state.customerProfileSaved;const canAddress=hasProfile&&state.customerMode==='existing'&&state.customerProfileSaved;
 if(grid){grid.classList.toggle('hidden',!hasProfile);grid.classList.toggle('address-hidden',!canAddress);grid.classList.toggle('new-customer-full',isNew)}if(profile)profile.classList.toggle('hidden',!hasProfile);if(address)address.classList.toggle('hidden',!canAddress);if($('customerNextBar'))$('customerNextBar').classList.toggle('hidden',!canAddress);if($('repeatLast'))$('repeatLast').classList.toggle('hidden',!(canAddress&&orderStats(state.customer?.phone||'').count>0));
 if($('customerHistoryBlock'))$('customerHistoryBlock').classList.toggle('hidden',isNew);if($('customerAudit'))$('customerAudit').classList.toggle('hidden',isNew);
 if(!canAddress){state.address=null;state.addressBeforeDraft=null;state.editingAddressId=null;if($('addressForm'))$('addressForm').classList.add('hidden');if($('savedAddresses'))$('savedAddresses').innerHTML='';}
 updateCustomerProfileSaveVisibility();updateOrderNavigationState();
}
function clearCustomerForm(){['firstName','lastName','blacklistOtherReason','customerNotes'].forEach(id=>{$(id).value=''});$('blacklistReasonType').value='';['vip','blacklist'].forEach(id=>{$(id).checked=false});updateCustomerControlVisibility();$('savedAddresses').innerHTML='';state.address=null;state.editingAddressId=null;state.customerMode='none';state.customerProfileSaved=false;state.customerProfileBaseline=null;state.addressBeforeDraft=null;state.repeatLastPendingAddressConfirm=false;state.phoneSuggestionIndex=-1;resetRepeatAddressConfirmation();['profileValidationMsg','addressValidationMsg','customerValidationMsg'].forEach(clearFlowValidation);setAddressFormMode('new');$('addressForm').classList.add('hidden');$('deliveryAddressCard').classList.add('hidden');$('customerDetailsGrid').classList.add('hidden','address-hidden');$('customerDetailsGrid').classList.remove('new-customer-full');if($('customerNextBar'))$('customerNextBar').classList.add('hidden');if($('repeatLast'))$('repeatLast').classList.add('hidden');updateCustomerProfileSaveVisibility();updateMetrics('');updateOrderNavigationState()}
function customerPhoneMatches(prefix){const q=phoneNorm(prefix);if(q.length<6||!/^07\d{4,9}$/.test(q))return[];return Object.values(customers()).filter(c=>validPhone(c.phone)&&phoneNorm(c.phone).startsWith(q)).sort((a,b)=>phoneNorm(a.phone).localeCompare(phoneNorm(b.phone))).slice(0,8)}
function hidePhoneSuggestions(){state.phoneSuggestionIndex=-1;$('customerPhoneSuggestions').classList.add('hidden');$('customerPhoneSuggestions').innerHTML=''}
function phoneSuggestionButtons(){return [...($('customerPhoneSuggestions')?.querySelectorAll('[data-phone]')||[])]}
function setPhoneSuggestionIndex(index){
 const buttons=phoneSuggestionButtons();if(!buttons.length){state.phoneSuggestionIndex=-1;return}
 const next=Math.max(0,Math.min(buttons.length-1,index));state.phoneSuggestionIndex=next;
 buttons.forEach((b,i)=>b.classList.toggle('keyboard-active',i===next));buttons[next]?.scrollIntoView({block:'nearest'});
}
function choosePhoneSuggestion(button){if(!button)return false;$('phone').value=button.dataset.phone||'';hidePhoneSuggestions();lookupCustomer();return true}
function renderPhoneSuggestions(){const q=phoneNorm($('phone').value),box=$('customerPhoneSuggestions');if(q.length<6){hidePhoneSuggestions();return}const list=customerPhoneMatches(q);if(!list.length){hidePhoneSuggestions();return}state.phoneSuggestionIndex=-1;box.innerHTML=list.map(c=>`<button type="button" class="phone-suggestion" data-phone="${escapeHtml(c.phone)}"><b>${escapeHtml(c.firstName||'')} ${escapeHtml(c.lastName||'')}</b><span>${escapeHtml(c.phone)}</span></button>`).join('');box.classList.remove('hidden');box.querySelectorAll('[data-phone]').forEach(b=>b.addEventListener('click',()=>choosePhoneSuggestion(b)))}
const BLACKLIST_REASONS=['Repeated fake / prank orders','Repeated refusal to receive or pay','Abusive behavior toward staff or driver','Fraud or payment issue','Excessive unjustified complaints / refunds','Address or delivery safety issue','Management decision'];
function updateCustomerControlVisibility(){
 const bl=$('blacklist').checked;
 $('blacklistControls').classList.toggle('hidden',!bl);
 $('blacklistOtherWrap').classList.toggle('hidden',!bl||$('blacklistReasonType').value!=='Other');
}
function loadBlacklistControls(c){
 const savedType=c.blacklistReasonType||''; const legacy=c.blacklistReason||'';
 if(savedType){$('blacklistReasonType').value=savedType; if(savedType==='Other')$('blacklistOtherReason').value=legacy||'';}
 else if(legacy){if(BLACKLIST_REASONS.includes(legacy))$('blacklistReasonType').value=legacy;else{$('blacklistReasonType').value='Other';$('blacklistOtherReason').value=legacy;}}
 else $('blacklistReasonType').value='';
}
function resolvedBlacklistReason(){if(!$('blacklist').checked)return'';return $('blacklistReasonType').value==='Other'?$('blacklistOtherReason').value.trim():$('blacklistReasonType').value.trim()}
function lookupCustomer(){
 const p=phoneNorm($('phone').value);if(!validPhone(p)){state.customer=null;clearCustomerForm();$('lookupMsg').textContent=p.length?phoneFormatMessage():phoneStartMessage();return}
 hidePhoneSuggestions();const c=customers()[p];state.address=null;state.addressBeforeDraft=null;state.editingAddressId=null;setAddressFormMode('new');$('addressForm').classList.add('hidden');
 if(c){
  state.customer=JSON.parse(JSON.stringify(c));state.customerMode='existing';state.customerProfileSaved=true;
  $('blacklistOtherReason').value='';$('firstName').value=c.firstName||'';$('lastName').value=c.lastName||'';$('vip').checked=!!c.vip;$('blacklist').checked=!!c.blacklist;loadBlacklistControls(c);updateCustomerControlVisibility();$('customerNotes').value=c.notes||'';
  $('lookupMsg').textContent='Existing customer loaded — select a saved address or add a new one.';showCustomerStage('existing');renderAddresses();updateMetrics(p);renderCustomerAudit();setCustomerProfileBaseline();updateCustomerProfileSaveVisibility();
 }else{
  clearCustomerForm();state.customer=emptyCustomerRecord(p);state.customerMode='new';state.customerProfileSaved=false;state.customerProfileBaseline=null;$('lookupMsg').textContent='New customer — complete and save the customer profile to continue to the address.';showCustomerStage('new');updateMetrics(p);renderCustomerAudit();setTimeout(()=>$('firstName')?.focus(),30);
 }
}
function findKnownOrder(id){return orders().find(o=>String(o.id)===String(id))||window.CCOrderReads?.get(id)}
function updateMetrics(p){
 const s=orderStats(p),info=$('lastOrderInfo');
 $('metricOrders').textContent=s.count;$('metricSpend').textContent=money(s.spend);$('metricCancels').textContent=s.canc;$('metricFailed').textContent=s.failed;
 if(s.loading||s.error){$('metricSpend').textContent=s.error?'—':'…';if(info){info.innerHTML='';info.textContent=s.error?dashboardText('تعذر تحميل سجل الزبون. اضغط لإعادة المحاولة.','Could not load customer history. Click to retry.'):dashboardText('جارٍ تحميل سجل الزبون…','Loading customer history…');info.onclick=()=>{window.CCOrderReads?.invalidate();updateMetrics(p)}}return}
 $('metricSpend').setAttribute('dir','ltr');
 if(!info)return;
 if(!s.last){info.classList.remove('has-order');info.removeAttribute('tabindex');info.removeAttribute('role');info.innerHTML=`<div class="customer-last-order-copy"><span class="customer-last-order-title"><b>${dashboardText('آخر طلب','Last order')}:</b> —</span><span class="customer-last-order-favorite"><b>${dashboardText('المفضل','Favorite')}:</b> ${escapeHtml(s.favorite)}</span></div>`;info.onclick=null;info.onkeydown=null;return}
 const lastNumber=escapeHtml(s.last.orderNo||s.last.id||''),lastDate=escapeHtml(orderPlacedNumericDate(s.last.createdAt)),lastTime=escapeHtml(orderPlacedTime(s.last.createdAt));
 info.classList.add('has-order');info.setAttribute('tabindex','0');info.setAttribute('role','button');info.innerHTML=`<div class="customer-last-order-copy"><span class="customer-last-order-title"><b>${dashboardText('آخر طلب','Last order')}</b><bdi dir="ltr" class="customer-last-order-number">#${lastNumber}</bdi></span><span class="customer-last-order-date"><bdi dir="ltr">${lastDate}</bdi><span aria-hidden="true">·</span><bdi dir="ltr">${lastTime}</bdi></span><span class="customer-last-order-favorite"><b>${dashboardText('المفضل','Favorite')}:</b> ${escapeHtml(s.favorite)}</span></div><span class="customer-last-order-open" aria-hidden="true">←</span>`;
 const open=()=>window.CC_OPEN_ORDER_DETAILS?.(s.last.id);info.onclick=open;info.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};
}
function saveProfile(){
 clearFlowValidation('profileValidationMsg');
 const p=phoneNorm($('phone').value);if(!validPhone(p))return setFlowValidation('profileValidationMsg',phoneFormatMessage(),'phone','error');
 const names=validatePersonNames($('firstName').value,$('lastName').value);
 if(!names.ok)return setFlowValidation('profileValidationMsg',names.message,names.focus,'error');
 const blacklistOn=$('blacklist').checked;
 const blType=blacklistOn?$('blacklistReasonType').value:'';
 const blReason=resolvedBlacklistReason();
 if(blacklistOn&&!blType)return setFlowValidation('profileValidationMsg','Select a blacklist reason.','blacklistReasonType','error');
 if(blacklistOn&&blType==='Other'&&!$('blacklistOtherReason').value.trim())return setFlowValidation('profileValidationMsg','Type the other blacklist reason.','blacklistOtherReason','error');
 const all=customers(),old=all[p]||state.customer||{addresses:[],flagAudit:[]};const changed=[];
 [['VIP','vip'],['Blacklist','blacklist']].forEach(([label,key])=>{const nv=$(key).checked;if(!!old[key]!==nv)changed.push(label+' → '+(nv?'ON':'OFF'))});
 const oldBl=old.blacklistReason||'';
 Object.assign(old,{phone:p,firstName:names.firstName,lastName:names.lastName,vip:$('vip').checked,
  blacklist:blacklistOn,blacklistReasonType:blacklistOn?blType:'',blacklistReason:blacklistOn?blReason:'',notes:$('customerNotes').value.trim()});
 if(blacklistOn&&oldBl!==old.blacklistReason)changed.push('Blacklist reason → '+old.blacklistReason);
 old.addresses=old.addresses||[];old.flagAudit=old.flagAudit||[];
 if(changed.length){if(!currentPerms().flags)return setFlowValidation('profileValidationMsg','Call Center or Admin permission is required to change customer flags.',null,'error');old.flagAudit.unshift({time:new Date().toISOString(),by:currentRole(),text:changed.join(', ')})}
 all[p]=old;save('cc6_customers',all);state.customer=JSON.parse(JSON.stringify(old));state.customerMode='existing';state.customerProfileSaved=true;setCustomerProfileBaseline();showCustomerStage('existing');audit('Customer profile saved',p);renderCustomerAudit();renderAddresses();updateCustomerProfileSaveVisibility();clearFlowValidation('profileValidationMsg');updateOrderNavigationState();return true;
}
function renderCustomerAudit(){/* Customer flag audit remains available to Admin only. */}
function normArea(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,' ')}
function renderAreaOptions(preferredArea=''){
 if(!$('area'))return;
 const routes=zones().slice().sort((a,b)=>(a.area||'').localeCompare(b.area||''));
 const seen=new Set(),areas=[];
 routes.forEach(z=>{const a=(z.area||'').trim();const key=normArea(a);if(a&&!seen.has(key)){seen.add(key);areas.push(a)}});
 const desired=(preferredArea||$('area').value||state.address?.area||'').trim();
 let options='<option value="">Select configured area...</option>'+areas.map(a=>`<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join('');
 if(desired&&!areas.some(a=>normArea(a)===normArea(desired)))options+=`<option value="${escapeHtml(desired)}" disabled>${escapeHtml(desired)} — no longer configured</option>`;
 $('area').innerHTML=options;
 if(desired)$('area').value=desired;
 $('area').disabled=areas.length===0;
 if($('areaSelectHelp'))$('areaSelectHelp').textContent=areas.length?`${areas.length} area${areas.length===1?'':'s'} configured by Admin.`:'No delivery areas are configured. Ask Admin to add an area in Area Routing.';
}
function setAddressFormMode(mode){
 const editing=mode==='edit';
 if($('addressFormBadge'))$('addressFormBadge').textContent=editing?'EDITING SAVED ADDRESS':'NEW ADDRESS';
 if($('addressFormTitle'))$('addressFormTitle').textContent=editing?'Edit Saved Address':'New Delivery Address';
 if($('addressFormHint'))$('addressFormHint').textContent=editing?'Update this saved address. Other saved addresses remain unchanged.':'Enter the new address here. Saved addresses remain available in Saved Addresses.';
 if($('saveAddress'))$('saveAddress').textContent=editing?'Update Address':'Save New Address';
 clearFlowValidation('addressValidationMsg');updateOrderNavigationState();
}
function addressRouteSummary(a){
 if(!a?.area)return '';
 const matches=matchingZones(a);
 if(matches.length===0)return '<div class="info-box address-preview-route"><b style="color:#b42318">Area not configured</b><br>This address cannot be sent until Admin configures its delivery area.</div>';
 if(matches.length>1)return '<div class="info-box address-preview-route"><b style="color:#b42318">Area routing conflict</b><br>Admin needs to fix the duplicate delivery-area rules.</div>';
 const z=matches[0],r=routeForZone(z,'now',null,Date.now(),a);
 if(!r.branch)return `<div class="info-box address-preview-route"><b style="color:#b42318">No branch available</b><br>${escapeHtml(r.reason||'No available branch for this area.')}</div>`;
 return `<div class="info-box address-preview-route"><span class="address-section-kicker">DELIVERY ROUTING</span><br><b>${escapeHtml(r.branch)}</b> · ${escapeHtml(z.area)} · Fee ${money(z.fee)} · ETA <b>${escapeHtml(r.eta)} min</b>${r.delayMinutes?` <span style="color:#b26a00">(includes +${escapeHtml(r.delayMinutes)} min branch delay)</span>`:''}${r.rerouted?`<br><b style="color:#b26a00">AUTO-SHIFTED:</b> ${escapeHtml(r.reason||'')}`:''}</div>`;
}
function renderAddressDetailsPane(){
 const pane=$('addressDetailsPane'),form=$('addressForm');
 if(!pane)return;
 const formOpen=!!form&&!form.classList.contains('hidden');
 pane.classList.toggle('hidden',formOpen);
 if(formOpen){updateOrderNavigationState();return;}
 const id=state.address?.id;
 const a=id?(state.customer?.addresses||[]).find(x=>String(x.id)===String(id)):null;
 if(!a){
  pane.innerHTML='<div class="address-details-empty"><div class="address-details-empty-icon">⌖</div><h3>Select a saved address</h3><p>Choose an address from Saved Addresses to use it for this order, or click Add Address to create another one.</p></div>';
  updateOrderNavigationState();return;
 }
 pane.innerHTML=`<div class="address-preview-head"><div><span class="address-section-kicker">SELECTED ADDRESS</span><h3>${escapeHtml(a.label||a.area||'Delivery Address')}</h3><p>This address is selected for the current order.</p></div><button type="button" class="secondary address-preview-edit" data-address-preview-edit="${escapeHtml(a.id)}">Edit</button></div><div class="address-preview-grid"><div class="address-preview-field"><span>City</span><b>${escapeHtml(a.city||'Baghdad')}</b></div><div class="address-preview-field"><span>Area</span><b>${escapeHtml(a.area||'—')}</b></div><div class="address-preview-field wide"><span>Street</span><b>${escapeHtml(a.street||'—')}</b></div><div class="address-preview-field wide"><span>More Details</span><b>${escapeHtml(a.details||'—')}</b></div><div class="address-preview-field wide"><span>Label</span><b>${escapeHtml(a.label||'—')}</b></div></div>${addressRouteSummary(a)}`;
 pane.querySelector('[data-address-preview-edit]')?.addEventListener('click',()=>editAddress(a.id));updateOrderNavigationState();
}
function renderAddresses(){
 const list=state.customer?.addresses||[],root=$('savedAddresses'),smallAdd=$('newAddress'),workspace=$('addressWorkspace');
 if(!root)return;
 const formOpen=$('addressForm')&&!$('addressForm').classList.contains('hidden');
 if(workspace){
  workspace.classList.toggle('no-saved',!list.length&&!formOpen);
  workspace.classList.toggle('first-address-edit',!list.length&&formOpen);
 }
 if(!list.length){
  if(smallAdd)smallAdd.classList.add('hidden');
  if(formOpen){
   root.innerHTML='';
   renderAddressDetailsPane();
   return;
  }
  root.innerHTML=`<div class="address-empty-state"><div class="address-empty-icon">+</div><h3>No saved delivery addresses</h3><p>This customer does not have a saved address yet.</p><button type="button" class="primary address-empty-add" id="addFirstAddress">+ Add Delivery Address</button></div>`;
  $('addFirstAddress')?.addEventListener('click',openNewAddressEditor);
  renderAddressDetailsPane();
  return;
 }
 if(smallAdd)smallAdd.classList.remove('hidden');
 root.innerHTML=list.map(a=>`<div class="address-card ${state.address?.id===a.id?'selected':''}" data-id="${escapeHtml(a.id)}"><div class="address-card-main"><b>${escapeHtml(a.label||a.area)}</b><br>${escapeHtml(a.area||'')} · ${escapeHtml(a.street||'')}<br>${a.details?`<span class="helper">${escapeHtml(a.details)}</span>`:''}</div><div class="address-card-actions"><button type="button" class="address-edit-btn" data-edit-address="${escapeHtml(a.id)}">Edit</button></div></div>`).join('');
 root.querySelectorAll('.address-card').forEach(el=>el.addEventListener('click',e=>{if(e.target.closest('[data-edit-address]'))return;selectAddress(el.dataset.id)}));
 root.querySelectorAll('[data-edit-address]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();editAddress(b.dataset.editAddress)}));
 renderAddressDetailsPane();
}
function openNewAddressEditor(){
 clearFlowValidation('customerValidationMsg');clearFlowValidation('addressValidationMsg');
 const p=phoneNorm($('phone').value);
 if(!validPhone(p)||!state.customer)return setFlowValidation('customerValidationMsg',phoneFormatMessage(),'phone','error');
 if(!state.customerProfileSaved||state.customerMode!=='existing')return setFlowValidation('customerValidationMsg','Save the customer profile first.','saveProfile','error');
 if(customerProfileDirty())return setFlowValidation('customerValidationMsg','Save customer profile changes first.','saveProfile','error');
 state.addressBeforeDraft=state.address?JSON.parse(JSON.stringify(state.address)):null;
 state.editingAddressId=null;
 setAddressFormMode('new');
 renderAreaOptions('');
 $('area').value='';
 $('street').value='';
 $('addressDetails').value='';
 $('addressLabel').value='';
 $('addressForm').classList.remove('hidden');
 renderAddresses();
 renderZonePreview();
 if($('area').disabled)setFlowValidation('addressValidationMsg','No delivery areas are configured yet. Admin must add them in Area Routing.',null,'error');
 updateOrderNavigationState();setTimeout(()=>$('area')?.focus(),20);
}
function closeAddressForm(restorePrevious=true){
 if(restorePrevious&&state.addressBeforeDraft!==null)state.address=state.addressBeforeDraft?JSON.parse(JSON.stringify(state.addressBeforeDraft)):null;
 state.addressBeforeDraft=null;
 state.editingAddressId=null;
 setAddressFormMode('new');
 if($('addressForm'))$('addressForm').classList.add('hidden');
 clearFlowValidation('addressValidationMsg');renderAddresses();renderZonePreview();updateOrderNavigationState();
}
function selectAddress(id){
 const a=state.customer?.addresses?.find(x=>String(x.id)===String(id));if(!a)return;
 $('deliveryAddressCard').classList.remove('hidden');$('customerDetailsGrid').classList.remove('address-hidden');
 state.editingAddressId=null;state.addressBeforeDraft=null;setAddressFormMode('new');state.address=JSON.parse(JSON.stringify(a));
 renderAreaOptions(a.area||'');$('street').value=a.street||'';$('addressDetails').value=a.details||'';$('addressLabel').value=a.label||'';
 $('addressForm').classList.add('hidden');
 renderAddresses();renderZonePreview();clearFlowValidation('addressValidationMsg');updateOrderNavigationState();
}
function editAddress(id){
 const a=state.customer?.addresses?.find(x=>String(x.id)===String(id));if(!a)return;
 $('deliveryAddressCard').classList.remove('hidden');$('customerDetailsGrid').classList.remove('address-hidden');
 state.addressBeforeDraft=state.address?JSON.parse(JSON.stringify(state.address)):null;
 state.editingAddressId=id;state.address=JSON.parse(JSON.stringify(a));setAddressFormMode('edit');
 renderAreaOptions(a.area||'');$('street').value=a.street||'';$('addressDetails').value=a.details||'';$('addressLabel').value=a.label||'';
 $('addressForm').classList.remove('hidden');renderAddresses();renderZonePreview();updateOrderNavigationState();setTimeout(()=>$('area')?.focus(),20);
}
function saveAddress(){
 clearFlowValidation('addressValidationMsg');
 const p=phoneNorm($('phone').value);
 if(!validPhone(p))return setFlowValidation('addressValidationMsg',phoneFormatMessage(),'phone','error');
 if(!state.customerProfileSaved||state.customerMode!=='existing')return setFlowValidation('addressValidationMsg','Save the customer profile first.','saveProfile','error');
 if(customerProfileDirty())return setFlowValidation('addressValidationMsg','Save customer profile changes first.','saveProfile','error');
 const editingId=state.editingAddressId;
 const a={id:editingId||'a'+Date.now(),label:$('addressLabel').value.trim()||$('area').value.trim(),city:'Baghdad',area:$('area').value.trim(),street:$('street').value.trim(),details:$('addressDetails').value.trim()};
 if(!a.area)return setFlowValidation('addressValidationMsg','Select a delivery area.','area','error');
 if(!a.street)return setFlowValidation('addressValidationMsg','Enter the street.','street','error');
 if(!zones().some(z=>normArea(z.area)===normArea(a.area)))return setFlowValidation('addressValidationMsg','This area is not configured by Admin. Select an area from the dropdown.','area','error');
 const all=customers();if(!all[p])return setFlowValidation('addressValidationMsg','Save the customer profile first.','saveProfile','error');
 all[p].addresses=all[p].addresses||[];
 if(editingId){const idx=all[p].addresses.findIndex(x=>String(x.id)===String(editingId));if(idx<0)return setFlowValidation('addressValidationMsg','Saved address could not be found.',null,'error');all[p].addresses[idx]=a}else all[p].addresses.push(a);
 save('cc6_customers',all);state.customer=JSON.parse(JSON.stringify(all[p]));state.address=JSON.parse(JSON.stringify(a));state.addressBeforeDraft=null;state.editingAddressId=null;
 setAddressFormMode('new');$('addressForm').classList.add('hidden');renderAreaOptions(a.area||'');renderAddresses();renderZonePreview();clearFlowValidation('addressValidationMsg');refreshRepeatAddressConfirmation();updateOrderNavigationState();
 audit(editingId?'Address updated':'Address saved',`${p} ${a.area}`);return true;
}
function matchingZones(a){if(!a?.area)return[];const key=normArea(a.area);return zones().filter(z=>normArea(z.area)===key)}
function bestZone(a){const m=matchingZones(a);return m.length===1?m[0]:null}
function renderZonePreview(){if(!$('zonePreview'))return;const area=$('addressForm').classList.contains('hidden')?(state.address?.area||''):($('area')?.value?.trim()||'');if(!area){$('zonePreview').innerHTML='';return}const probe={area};const m=matchingZones(probe);if(m.length===0){$('zonePreview').innerHTML=`<b style="color:#b42318">AREA NOT CONFIGURED:</b> ${escapeHtml(area)}. Admin must add it in Area Routing before an order can be sent.`;return}if(m.length>1){$('zonePreview').innerHTML=`<b style="color:#b42318">AREA CONFLICT:</b> ${escapeHtml(area)} has more than one primary routing rule.`;return}const z=m[0],r=routeForZone(z,'now',null,Date.now(),probe);$('zonePreview').innerHTML=r.branch?`<b>${escapeHtml(r.branch)}</b> · ${escapeHtml(z.area)} · Fee ${escapeHtml(money(z.fee))} · ETA <b>${escapeHtml(r.eta)} min</b>${r.delayMinutes?` <span style="color:#b26a00">(base ${escapeHtml(r.etaBase)} + ${escapeHtml(r.delayMinutes)} min branch delay)</span>`:''}${r.rerouted?`<br><b style="color:#b26a00">AUTO-SHIFTED:</b> ${escapeHtml(r.reason)}`:''}`:`<b style="color:#b42318">NO BRANCH AVAILABLE:</b> ${escapeHtml(r.reason)}`}
function validateCustomer(){
 const issue=customerContinueIssue();
 if(issue){setFlowValidation('customerValidationMsg',issue.message,issue.focus,'error');updateOrderNavigationState();return false}
 clearFlowValidation('customerValidationMsg');return true;
}
function updateMenuSummary(){const el=$('menuSummary');if(!el||!state.customer||!state.address)return;const s=orderStats(state.customer.phone),flags=[state.customer.vip?'VIP':'',state.customer.blacklist?'BLACKLIST':''].filter(Boolean).join(' · ');el.textContent=`${state.customer.firstName} ${state.customer.lastName} · ${s.count} orders · ${state.address.area}${flags?' · '+flags:''}`}
function renderCategories(){if(!CATEGORIES.includes(state.category))state.category=CATEGORIES[0];if($('posCategoryTitle'))$('posCategoryTitle').textContent=state.category||dashboardText('القائمة','Menu');$('categoryList').innerHTML=CATEGORIES.map(c=>`<button class="category-btn ${c===state.category?'active':''}" data-cat="${encodeURIComponent(c)}">${escapeHtml(c)}</button>`).join('');$('categoryList').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{state.category=decodeURIComponent(b.dataset.cat);$('searchProduct').value='';renderPos()}))}
function itemLayout(i){const s=layout()[i.sku]||{};return{bg:s.bg||i.defaultColor,fg:s.fg||'#fff',font:+(s.font||14),pos:+(s.pos||9999)}}
function orderedItemsInCategory(category){
 return MENU.filter(i=>i.category===category).slice().sort((a,b)=>{
  const ap=itemLayout(a).pos,bp=itemLayout(b).pos;
  if(ap!==bp)return ap-bp;
  return a.name.localeCompare(b.name);
 });
}
function normalizeCategoryPositions(category){
 const items=orderedItemsInCategory(category),lay=layout();
 items.forEach((item,index)=>{lay[item.sku]={...(lay[item.sku]||{}),pos:index+1}});
 save('cc6_layout',lay);
}
function moveItemToPosition(sku,category,targetPosition,lay=layout()){
 const item=MENU.find(i=>i.sku===sku);if(!item)return;
 const items=orderedItemsInCategory(category).filter(i=>i.sku!==sku);
 const target=Math.max(1,Math.min(items.length+1,Number(targetPosition)||items.length+1));
 items.splice(target-1,0,item);
 items.forEach((x,index)=>{lay[x.sku]={...(lay[x.sku]||{}),pos:index+1}});
 return save('cc6_layout',lay);
}

function renderAdminCategories(){
 if(!$('adminCategoryList'))return;
 if(!CATEGORIES.includes(state.category))state.category=CATEGORIES[0];
 const filters=window.CCMenuCatalogAdmin?.categoryFilters()||[];
 if(!filters.some(filter=>filter.key===state.adminCategoryFilter))state.adminCategoryFilter='';
 $('adminCategoryList').innerHTML=`<button class="category-btn ${!state.adminCategoryFilter?'active':''}" data-admin-cat-all="1">All</button>`+
  filters.map(filter=>`<button class="category-btn ${state.adminCategoryFilter===filter.key?'active':''}" data-admin-cat="${encodeURIComponent(filter.key)}">${escapeHtml(filter.name)}${filter.scope?` <small>${escapeHtml(filter.scope)}</small>`:''}</button>`).join('');
 $('adminCategoryList').querySelectorAll('[data-admin-cat-all]').forEach(b=>b.onclick=()=>{state.adminCategoryFilter='';renderAdminPos()});
 $('adminCategoryList').querySelectorAll('[data-admin-cat]').forEach(b=>b.onclick=()=>{state.adminCategoryFilter=decodeURIComponent(b.dataset.adminCat);renderAdminPos()});
}
function renderAdminPos(){window.CCMenuCatalogAdmin?.render()}
function itemAvailable(i,branch){const a=availability();return a[branch]?.[i.sku]!==false}
function currentPosBranch(){const z=bestZone(state.address);return routeForZone(z).branch||z?.branch||assignedBranch()}
function unavailableBranchMessage(item,branch){
 const lang=window.CCI18N?.language||document.documentElement.lang||'ar';
 const branchName=window.CCI18N?.t?window.CCI18N.t(branch):branch;
 const itemName=window.CCI18N?.t?window.CCI18N.t(item?.name||'This item'):(item?.name||'This item');
 return lang==='ar'?`المنتج «${itemName}» غير متوفر حالياً في فرع ${branchName}.`:`${item?.name||'This item'} is currently unavailable at ${branch} branch.`;
}
function requiredModifierGroups(i){return itemMods(i).filter(g=>Number(g.minSelect??(g.required?1:0))>0||!!g.required)}
function modifierOptionId(option){return String(option?.id||option?.optionId||'').trim()}
function modifierOptionAvailable(option,branch){const id=modifierOptionId(option);return !id||modifierAvailability()[branch]?.[id]!==false}
function modifierQuantity(modifier){const q=Number(modifier?.quantity??modifier?.qty??1);return Number.isInteger(q)&&q>0?q:1}
function modifierDisplayLabel(modifier){const name=String(modifier?.name||'').trim(),quantity=modifierQuantity(modifier);return quantity>1||modifier?.repeatable===true?`${quantity} × ${name}`:name}
function modifierLineAmount(modifier){return Number(modifier?.price||0)*modifierQuantity(modifier)}
function modifierSelectionSignature(modifiers){
 return JSON.stringify((modifiers||[]).map(m=>JSON.stringify([
  modifierOptionId(m)||String(m.name||'').trim().toLowerCase(),modifierQuantity(m)
 ])).sort());
}
function normalizedCartNote(note){return String(note||'').trim().replace(/\s+/g,' ').toLowerCase()}
function cartLineSignature(line){const mods=(line?.modifiers||[]).map(m=>`${String(m.optionId||'').trim()}|${String(m.name||'').trim().toLowerCase()}|${Number(m.price||0)}|${modifierQuantity(m)}`).sort();return JSON.stringify([String(line?.sku||''),mods,normalizedCartNote(line?.note)])}
function upsertCartLine(line,editingIndex=null){const signature=cartLineSignature(line),match=state.cart.findIndex((x,index)=>index!==editingIndex&&cartLineSignature(x)===signature);if(match>=0){state.cart[match].qty=Math.max(1,Number(state.cart[match].qty||0)+Number(line.qty||0));if(Number.isInteger(editingIndex))state.cart.splice(editingIndex,1);return}if(Number.isInteger(editingIndex))state.cart[editingIndex]=line;else state.cart.push(line)}
function addItemDirect(i){upsertCartLine({id:Date.now()+Math.random(),sku:i.sku,name:i.name,category:i.category,qty:1,basePrice:i.price,unitPrice:i.price,modifiers:[],note:''});renderCart()}
function renderPos(){renderCategories();const q=$('searchProduct').value.trim().toLowerCase();const branch=currentPosBranch();let list=q?MENU.filter(i=>i.name.toLowerCase().includes(q)):MENU.filter(i=>i.category===state.category);list=list.slice().sort((a,b)=>itemLayout(a).pos-itemLayout(b).pos||a.name.localeCompare(b.name));$('itemCount').textContent=dashboardText(`${list.length} مادة`,`${list.length} items`);if($('posCategoryTitle'))$('posCategoryTitle').textContent=q?dashboardText('نتائج البحث','Search results'):(state.category||dashboardText('القائمة','Menu'));if($('posBranchChip'))$('posBranchChip').textContent=dashboardText(`الفرع: ${branch}`,`Branch: ${branch}`);$('productGrid').innerHTML=list.map(i=>{const s=itemLayout(i),av=itemAvailable(i,branch),cartQty=state.cart.filter(x=>String(x.sku)===String(i.sku)).reduce((sum,x)=>sum+Number(x.qty||0),0);return `<button class="product-btn ${!av?'soldout':''}${cartQty?' in-cart':''}" data-sku="${escapeHtml(i.sku)}" data-available="${av?'1':'0'}" aria-disabled="${av?'false':'true'}" style="background:${s.bg};color:${s.fg};font-size:${s.font}px">${cartQty?`<span class="product-qty-badge" aria-label="${cartQty} in order">${cartQty}</span>`:''}<span class="pname">${escapeHtml(i.name)}</span>${!av?`<span class="pos-unavailable-meta"><span class="pos-unavailable-badge">${dashboardText('غير متوفر','Unavailable')}</span><span class="pos-unavailable-branch">${escapeHtml(branch)}</span></span>`:''}<span class="product-btn-footer"><span class="price">${escapeHtml(money(i.price))}</span></span></button>`}).join('');$('productGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const i=MENU.find(x=>x.sku===b.dataset.sku);if(!i)return;const liveBranch=currentPosBranch();if(!itemAvailable(i,liveBranch))return setFlowValidation('posValidationMsg',unavailableBranchMessage(i,liveBranch),null,'error');const blocked=requiredModifierGroups(i).find(g=>(g.options||[]).filter(o=>modifierOptionAvailable(o,liveBranch)).reduce((capacity,o)=>capacity+(g.type!=='single'&&o.repeatable===true?Math.max(2,Math.min(99,Number(o.maxQuantity)||2)):1),0)<Math.max(1,Number(g.minSelect??1)));if(blocked)return setFlowValidation('posValidationMsg',`${blocked.name||'A required modification'} is unavailable at ${liveBranch}.`,null,'error');clearFlowValidation('posValidationMsg');if(requiredModifierGroups(i).length)openItem(i,'required-add');else addItemDirect(i)}));renderCart()}
function openItem(i,mode='add',editIndex=null){
 state.modalItem=i;state.modalMode=mode;state.modalEditIndex=Number.isInteger(editIndex)?editIndex:null;
 const line=state.modalEditIndex!==null?state.cart[state.modalEditIndex]:null;
 $('modalName').textContent=i.name;$('modalQty').value=line?.qty||1;$('itemNote').value=line?.note||'';
 const allGroups=itemMods(i),groups=mode==='required-add'?requiredModifierGroups(i):allGroups;
 $('modifierArea').dataset.mode=mode;
 $('modifierArea').dataset.groupCount=String(groups.length);
 $('modifierArea').innerHTML=groups.map((g,gi)=>{const options=(g.options||[]).filter(o=>modifierOptionAvailable(o,currentPosBranch())),min=Math.max(0,Number(g.minSelect??(g.required?1:0))||0),configuredMax=g.type==='single'?1:Number(g.maxSelect??options.length),max=Number.isFinite(configuredMax)&&configuredMax>0?configuredMax:0;return `<div class="mod-group" data-group-name="${escapeHtml(g.name||'')}" data-group-type="${g.type==='single'?'single':'multi'}" data-min-select="${min}" data-max-select="${max}"><div class="mod-group-head"><label>${escapeHtml(g.name||'Modifier')}${min>0||g.required?' *':''}</label><span class="mod-group-rule" aria-live="polite"></span></div><div class="mod-options">${options.map(o=>{const repeatable=g.type!=='single'&&o.repeatable===true,maxQuantity=repeatable?Math.max(2,Math.min(99,Number(o.maxQuantity)||2)):1,attrs=`data-option-id="${escapeHtml(modifierOptionId(o))}" data-name="${escapeHtml(o[0])}" data-price="${o[1]}"`;return repeatable?`<div class="mod-option mod-option-repeatable" ${attrs} data-repeatable="1" data-max-quantity="${maxQuantity}" data-quantity="0"><div class="mod-option-quantity"><button type="button" data-mod-dec aria-label="${dashboardText('تقليل','Decrease')}">−</button><output data-mod-quantity>0</output><button type="button" data-mod-inc aria-label="${dashboardText('زيادة','Increase')}">+</button></div><span class="mod-option-copy">${escapeHtml(o[0])}${o[1]?`<small>+${money(o[1])}</small>`:''}</span></div>`:`<label class="mod-option" ${attrs}><input type="${g.type==='single'?'radio':'checkbox'}" name="mod_${gi}"><span class="mod-option-copy">${escapeHtml(o[0])}${o[1]?`<small>+${money(o[1])}</small>`:''}</span></label>`}).join('')||'<span class="helper">No available options.</span>'}</div></div>`}).join('');
 if(line){const selected=new Map();(line.modifiers||[]).forEach(m=>{if(m.optionId)selected.set(String(m.optionId),m);if(m.name)selected.set(String(m.name),m)});$('modifierArea').querySelectorAll('.mod-option').forEach(option=>{const selectedModifier=selected.get(String(option.dataset.optionId||''))||selected.get(String(option.dataset.name||''));if(!selectedModifier)return;if(option.dataset.repeatable==='1'){const quantity=Math.min(Number(option.dataset.maxQuantity)||1,modifierQuantity(selectedModifier));option.dataset.quantity=String(quantity);const output=option.querySelector('[data-mod-quantity]');if(output)output.textContent=String(quantity)}else{const input=option.querySelector('input');if(input)input.checked=true}})}
 bindModifierSelectionRules();
 const noteLabel=$('itemNote')?.previousElementSibling;
 const hideOptional=mode==='required-add';
 if(noteLabel)noteLabel.classList.toggle('hidden',hideOptional);$('itemNote').classList.toggle('hidden',hideOptional);
 $('addItem').textContent=mode==='edit'?'Save Changes':'Add to Order';
 $('itemModal').classList.remove('hidden');lineTotal();
}
function openCartItem(index){const line=state.cart[index],i=MENU.find(x=>x.sku===line?.sku);if(!line||!i)return;openItem(i,'edit',index)}
function modifierRuleText(min,max,count){
 if(max>0&&min===max)return dashboardText(`اختر ${max} فقط — تم اختيار ${count}`,`Choose exactly ${max} — ${count} selected`);
 if(max>0&&min>0)return dashboardText(`اختر من ${min} إلى ${max} — تم اختيار ${count}`,`Choose ${min}–${max} — ${count} selected`);
 if(max>0)return dashboardText(`اختر حتى ${max} — تم اختيار ${count}`,`Choose up to ${max} — ${count} selected`);
 if(min>0)return dashboardText(`اختر ${min} على الأقل — تم اختيار ${count}`,`Choose at least ${min} — ${count} selected`);
 return dashboardText(`اختياري — تم اختيار ${count}`,`Optional — ${count} selected`);
}
function updateModifierGroupState(group){
 const options=[...group.querySelectorAll('.mod-option')],checked=options.reduce((sum,option)=>sum+(option.dataset.repeatable==='1'?Math.max(0,Number(option.dataset.quantity)||0):(option.querySelector('input')?.checked?1:0)),0),min=Math.max(0,Number(group.dataset.minSelect)||0),max=Math.max(0,Number(group.dataset.maxSelect)||0),multi=group.dataset.groupType!=='single',atMax=multi&&max>0&&checked>=max;
 options.forEach(option=>{if(option.dataset.repeatable==='1'){const quantity=Math.max(0,Number(option.dataset.quantity)||0),optionMax=Math.max(1,Number(option.dataset.maxQuantity)||1),minus=option.querySelector('[data-mod-dec]'),plus=option.querySelector('[data-mod-inc]'),output=option.querySelector('[data-mod-quantity]');if(output)output.textContent=String(quantity);if(minus)minus.disabled=quantity<=0;if(plus)plus.disabled=quantity>=optionMax||atMax;option.classList.toggle('selected',quantity>0);option.classList.toggle('selection-disabled',quantity===0&&(quantity>=optionMax||atMax));option.setAttribute('aria-disabled',plus?.disabled&&quantity===0?'true':'false')}else{const input=option.querySelector('input');if(!input)return;input.disabled=atMax&&!input.checked;option.classList.toggle('selected',input.checked);option.classList.toggle('selection-disabled',input.disabled);option.setAttribute('aria-disabled',input.disabled?'true':'false')}});
 group.dataset.selectedCount=String(checked);group.classList.toggle('selection-complete',checked>=min&&(!max||checked<=max));
 group.classList.toggle('selection-at-max',atMax);
 const rule=group.querySelector('.mod-group-rule');if(rule)rule.textContent=modifierRuleText(min,max,checked);
}
function bindModifierSelectionRules(){
 $('modifierArea').querySelectorAll('.mod-group').forEach(group=>{group.querySelectorAll('input').forEach(input=>input.addEventListener('change',()=>{updateModifierGroupState(group);lineTotal()}));group.querySelectorAll('[data-mod-inc],[data-mod-dec]').forEach(button=>button.addEventListener('click',()=>{const option=button.closest('.mod-option'),current=Math.max(0,Number(option.dataset.quantity)||0),delta=button.hasAttribute('data-mod-inc')?1:-1,optionMax=Math.max(1,Number(option.dataset.maxQuantity)||1),groupMax=Math.max(0,Number(group.dataset.maxSelect)||0),groupCount=Math.max(0,Number(group.dataset.selectedCount)||0),next=Math.max(0,Math.min(optionMax,current+delta));if(delta>0&&groupMax>0&&groupCount>=groupMax)return;option.dataset.quantity=String(next);updateModifierGroupState(group);lineTotal()}));updateModifierGroupState(group)});
}
function chosenMods(){return[...$('modifierArea').querySelectorAll('.mod-option')].flatMap(option=>{const repeatable=option.dataset.repeatable==='1',quantity=repeatable?Math.max(0,Number(option.dataset.quantity)||0):(option.querySelector('input')?.checked?1:0);return quantity>0?[{optionId:option.dataset.optionId||'',name:option.dataset.name,price:+option.dataset.price,quantity,repeatable}]:[]})}
function lineTotal(){if(!state.modalItem)return;const q=Math.max(1,+$('modalQty').value||1),u=state.modalItem.price+chosenMods().reduce((s,m)=>s+modifierLineAmount(m),0);$('lineTotal').textContent=money(q*u)}
function addItem(){
 const i=state.modalItem,mode=state.modalMode||'add',groups=mode==='required-add'?requiredModifierGroups(i):itemMods(i);
 for(let gi=0;gi<groups.length;gi++){const g=groups[gi],group=$('modifierArea').querySelectorAll('.mod-group')[gi],n=Math.max(0,Number(group?.dataset.selectedCount)||0),min=Number(g.minSelect??(g.required?1:0)),max=Number(g.maxSelect??(g.type==='single'?1:999));if(n<min)return alert(`Select at least ${min} option${min===1?'':'s'} from ${g.name}`);if(max>0&&n>max)return alert(`Select no more than ${max} option${max===1?'':'s'} from ${g.name}`)}
 const mods=chosenMods(),q=Math.max(1,+$('modalQty').value||1),note=mode==='required-add'?'':$('itemNote').value.trim();
 const editIndex=mode==='edit'?state.modalEditIndex:null,previous=editIndex===null?null:state.cart[editIndex];
 if(state.editingOrderId&&previous&&q===Number(previous.qty)&&modifierSelectionSignature(previous.modifiers)===modifierSelectionSignature(mods)){
  state.cart[editIndex]={...previous,note};
 }else{
  const line={...(previous||{id:Date.now()+Math.random()}),sku:i.sku,name:i.name,category:i.category,qty:q,basePrice:i.price,unitPrice:i.price+mods.reduce((sum,m)=>sum+modifierLineAmount(m),0),modifiers:mods,note};
  upsertCartLine(line,editIndex);
 }
 $('itemModal').classList.add('hidden');state.modalEditIndex=null;state.modalMode='add';renderCart();
}
function renderCart(){
 $('cartLines').innerHTML=state.cart.length?state.cart.map((x,i)=>{const mods=x.modifiers||[],lineTotal=x.qty*x.unitPrice;return `<div class="cart-line"><div class="cart-line-top"><b class="cart-item-name"><span>${x.qty} ×</span>${escapeHtml(x.name)}</b><div class="cart-line-price"><small>${dashboardText('إجمالي المادة','Line total')}</small><b>${money(lineTotal)}</b></div></div><div class="cart-meta">${mods.length?`<div class="cart-modifier-list">${mods.map(m=>`<span>${escapeHtml(modifierDisplayLabel(m))}</span>`).join('')}</div>`:''}${x.note?`<div class="cart-item-note"><b>${dashboardText('ملاحظة','Note')}:</b> ${escapeHtml(x.note)}</div>`:''}</div><div class="cart-actions"><div class="cart-qty-control" aria-label="${dashboardText('الكمية','Quantity')}"><button data-i="${i}" data-d="-1" aria-label="${dashboardText('تقليل الكمية','Decrease quantity')}">−</button><output>${x.qty}</output><button data-i="${i}" data-d="1" aria-label="${dashboardText('زيادة الكمية','Increase quantity')}">+</button></div><button class="cart-modify" data-m="${i}">${dashboardText('تعديل','Modify')}</button><button class="cart-remove" data-r="${i}">${dashboardText('حذف','Remove')}</button></div></div>`}).join(''):`<div class="cart-empty-state"><span aria-hidden="true">□</span><b>${dashboardText('لم يتم اختيار مواد','No items selected')}</b><small>${dashboardText('اختر مادة من القائمة لإضافتها إلى الطلب','Choose an item from the menu to add it to the order')}</small></div>`;
 $('cartLines').querySelectorAll('button[data-i]').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;state.cart[i].qty=Math.max(1,state.cart[i].qty+(+b.dataset.d));renderCart()}));
 $('cartLines').querySelectorAll('button[data-m]').forEach(b=>b.addEventListener('click',()=>openCartItem(+b.dataset.m)));
 $('cartLines').querySelectorAll('button[data-r]').forEach(b=>b.addEventListener('click',()=>{state.cart.splice(+b.dataset.r,1);renderCart()}));
 document.querySelectorAll('#productGrid .product-btn').forEach(btn=>{const qty=state.cart.filter(x=>String(x.sku)===String(btn.dataset.sku)).reduce((sum,x)=>sum+Number(x.qty||0),0);let badge=btn.querySelector('.product-qty-badge');btn.classList.toggle('in-cart',qty>0);if(qty){if(!badge){badge=document.createElement('span');badge.className='product-qty-badge';btn.prepend(badge)}badge.textContent=String(qty);badge.setAttribute('aria-label',`${qty} in order`)}else badge?.remove()});
 $('qtyTotal').textContent=state.cart.reduce((sum,x)=>sum+x.qty,0);$('subtotal').textContent=money(state.cart.reduce((sum,x)=>sum+x.qty*x.unitPrice,0));updateOrderNavigationState();
}
function pricing(){const sub=state.cart.reduce((s,x)=>s+x.qty*x.unitPrice,0),z=bestZone(state.address),fee=+(z?.fee||0),disc=0,rawTotal=Math.max(0,sub+fee),total=Math.round(rawTotal/250)*250;return{sub,fee,disc,rawTotal,total,rounding:total-rawTotal}}
function renderReview(){
 const c=state.customer,a=state.address,z=bestZone(a),p=pricing(),r=currentRoute();

 const alerts=[];
 if(c.vip)alerts.push('<span class="review-alert vip">VIP</span>');
 if(c.blacklist)alerts.push(`<span class="review-alert blacklist">BLACKLIST: ${escapeHtml(c.blacklistReason||'No reason specified')}</span>`);

 $('reviewCustomer').innerHTML=`
  <div class="review-section">
    <div class="review-section-title">Customer Information</div>
    <div class="review-detail-list">
      <div class="review-detail-row">
        <div class="review-detail-label">Name</div>
        <div class="review-detail-value">${escapeHtml(c.firstName||'')} ${escapeHtml(c.lastName||'')}</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">Phone Number</div>
        <div class="review-detail-value">${escapeHtml(c.phone||'')}</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">Previous Orders</div>
        <div class="review-detail-value" data-customer-orders-count>${orderStats(c.phone).count}</div>
      </div>
    </div>
  </div>

  ${alerts.length?`
  <div class="review-section">
    <div class="review-section-title">Customer Alerts</div>
    <div class="review-alerts">${alerts.join('')}</div>
    ${c.notes?`<div class="review-customer-note"><b>Customer note:</b> ${escapeHtml(c.notes)}</div>`:''}
  </div>`:
  (c.notes?`
  <div class="review-section">
    <div class="review-section-title">Customer Notes</div>
    <div class="review-customer-note" style="margin-top:10px">${escapeHtml(c.notes)}</div>
  </div>`:'')}

  <div class="review-section">
    <div class="review-section-title">Delivery Address</div>
    <div class="review-detail-list">
      <div class="review-detail-row">
        <div class="review-detail-label">Address Label</div>
        <div class="review-detail-value">${escapeHtml(a.label||'Delivery Address')}</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">City</div>
        <div class="review-detail-value">Baghdad</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">Area</div>
        <div class="review-detail-value">${escapeHtml(a.area||'')}</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">Street</div>
        <div class="review-detail-value">${escapeHtml(a.street||'')}</div>
      </div>
      <div class="review-detail-row">
        <div class="review-detail-label">More Details</div>
        <div class="review-detail-value">${a.details?escapeHtml(a.details):'<span class="review-empty-note">None</span>'}</div>
      </div>
    </div>
  </div>`;

 const itemHtml=state.cart.map(x=>{
   const modifiers=x.modifiers||[];
   return `
    <div class="review-item-card">
      <div class="review-item-head">
        <span>${Number(x.qty||0)} × ${escapeHtml(x.name||'')}</span>
        <span>${money((x.qty||0)*(x.unitPrice||0))}</span>
      </div>
      <div class="review-item-sub">${money(x.unitPrice||0)} each</div>
      ${modifiers.length?`
      <div class="review-modifier-list">
        ${modifiers.map(m=>`<span class="review-modifier">${escapeHtml(modifierDisplayLabel(m))}${Number(m.price||0)>0?' +'+money(modifierLineAmount(m)):''}</span>`).join('')}
      </div>`:''}
      ${x.note?`<div class="review-item-note"><b>Item note:</b> ${escapeHtml(x.note)}</div>`:''}
    </div>`;
 }).join('');

 const generalNote=$('generalNotes').value.trim();
 $('reviewItems').innerHTML=`
   <div>${itemHtml}</div>
   <div class="review-general-notes">
     <div class="review-section-title">General Order Notes</div>
     <div class="review-general-notes-body">
       ${generalNote?escapeHtml(generalNote):'<span class="review-empty-note">No general order notes.</span>'}
     </div>
   </div>`;

 $('zoneAssignment').innerHTML=z
   ?(r.branch
      ?`Area: <b>${escapeHtml(z.area)}</b><br>Primary: <b>${escapeHtml(z.branch)}</b> · Assigned: <b>${escapeHtml(r.branch)}</b><br>ETA: <b>${r.eta} min</b>${r.delayMinutes?` <span style="color:#b26a00">(base ${r.etaBase} + ${r.delayMinutes} min branch delay)</span>`:''}<br>Backup ranking: <b>${(z.backupMode||'auto')==='manual'?'Manual Rank':'Auto by Load'}</b>${r.rerouted?`<br><b style="color:#b26a00">AUTO-SHIFTED:</b> ${escapeHtml(r.reason||'')}`:''}`
      :`<b style="color:#b42318">NO AVAILABLE BRANCH</b><br>${escapeHtml(r.reason||'')}`)
   :'Area not configured';

 if(r.branch){
  if(!state.reviewSelectedBranch||!BRANCHES.includes(state.reviewSelectedBranch)||!state.reviewBranchManual)state.reviewSelectedBranch=r.branch;
  state.reviewAutoBranch=r.branch;
  state.reviewBranchManual=state.reviewSelectedBranch!==state.reviewAutoBranch;
  $('reviewBranch').value=BRANCHES.includes(state.reviewSelectedBranch)?state.reviewSelectedBranch:r.branch;
 }else{
  state.reviewAutoBranch=null;
  state.reviewSelectedBranch=$('reviewBranch').value||null;
  state.reviewBranchManual=false;
 }
 updateBranchOverrideReasonControls();
 $('reviewSubtotal').textContent=money(p.sub);
 $('deliveryFee').textContent=money(p.fee);
 $('finalTotal').textContent=money(p.total);updateOrderNavigationState();
}
function timeToMinutes(t){const [h,m]=String(t||'00:00').split(':').map(Number);return h*60+m}
function isBranchOpenAt(branch,dt){
 const schedule=branchHours()[branch]||defaultWeek(),d=new Date(dt);if(Number.isNaN(d.getTime()))return false;
 const day=d.getDay(),mins=d.getHours()*60+d.getMinutes(),today=DAYS[day],prev=DAYS[(day+6)%7];
 const t=schedule[today]||{enabled:false},p=schedule[prev]||{enabled:false};
 if(t.enabled){const o=timeToMinutes(t.open),c=timeToMinutes(t.close);if(o<=c&&mins>=o&&mins<=c)return true;if(o>c&&mins>=o)return true;}
 if(p.enabled){const o=timeToMinutes(p.open),c=timeToMinutes(p.close);if(o>c&&mins<=c)return true;}
 return false;
}

function areaRouteKey(z){return String(z?.id||z?.area||z?.name||'').trim()}
function branchAreaOverride(z,branch){
 const settings=branchLoadSettings()[branch]||{},key=areaRouteKey(z),o=settings.areaOverrides?.[key]||{};
 return{closed:!!o.closed,extraMinutes:Math.max(0,Math.min(180,Number(o.extraMinutes||0))),updatedAt:o.updatedAt||'',updatedBy:o.updatedBy||''};
}
function branchDelayMinutes(branch){
 const s=branchLoadSettings()[branch]||{};
 return Math.max(0,Number(s.delayMinutes||0));
}
function etaInfoForBranch(z,branch,when='now',scheduledAt=null,now=Date.now()){
 const base=Math.max(0,Number(z?.eta||45));
 let applies=true;
 if(when==='later'&&scheduledAt){
  const dt=new Date(scheduledAt);
  const minsAway=(dt.getTime()-now)/60000;
  applies=minsAway<=Math.max(15,base);
 }
 const branchDelay=applies?branchDelayMinutes(branch):0,areaExtra=applies?branchAreaOverride(z,branch).extraMinutes:0,delay=branchDelay+areaExtra;
 return{base,delay,branchDelay,areaExtra,total:base+delay};
}
function setBranchOpsSync(text,kind='idle'){const el=$('branchOpsSync');if(!el)return;el.textContent=text;el.className='branch-ops-sync '+kind}
async function updateBranchOperationsAtomic(branch,patch={}){setBranchOpsSync('Saving…','saving');const{r,body}=await branchOpsFetch({method:'POST',body:JSON.stringify({branch,...patch})});if(!r.ok){setBranchOpsSync('Not synced','error');throw new Error(body?.error||'Could not update branch operations.')}if(body?.state)applyRemoteKey('cc6_branch_load',body.state,body.updatedAt);const s=body?.settings||branchLoadSettings()[branch];if(patch.manualBusy!==undefined&&!!s?.manualBusy!==!!patch.manualBusy){setBranchOpsSync('Sync mismatch','error');throw new Error('Branch Busy status was not confirmed by the server.')}if(patch.delayMinutes!==undefined&&Number(s?.delayMinutes||0)!==Number(patch.delayMinutes)){setBranchOpsSync('Sync mismatch','error');throw new Error('Branch ETA delay was not confirmed by the server.')}setBranchOpsSync('Synced','ok');setTimeout(()=>setBranchOpsSync('Live','idle'),1800);rerenderForRemote(['cc6_branch_load']);return s}
const delayCommands=window.CCDurableOutbox.indexedDBStore(window.indexedDB,'cc-branch-commands-v1');
const delayCommandsBusy=new Set();
async function changeBranchDelay(branch,delta=null,reset=false){
 const id=BRANCH_OPS_API+'|'+String(state.sessionUser?.id||'')+'|'+branch;
 if(delayCommandsBusy.has(id))return;delayCommandsBusy.add(id);
 const intent={delta:Math.max(0,Math.min(180,Number(delta||0))),reset:!!reset};
 try{
  const saved=await delayCommands.mutate(id,old=>{
   if(old){if(JSON.stringify(old.intent)!==JSON.stringify(intent))throw new Error('Retry the previous ETA command first: '+JSON.stringify(old.intent));return old}
   return {id,scope:id,intent,requestId:crypto.randomUUID()};
  });
  const settings=await updateBranchOperationsAtomic(branch,{action:'delay',...saved.intent,requestId:saved.requestId});
  await delayCommands.mutate(id,current=>current?.requestId===saved.requestId?null:undefined);
  audit('Branch ETA delay',branch+' → '+Number(settings?.delayMinutes||0)+' min · future orders only');
  renderBranchLoadBar();renderBranch();renderLiveOrders();renderDashboard();
 }catch(e){alert(e?.message||'Could not update branch ETA.');await livePoll()}
 finally{delayCommandsBusy.delete(id)}
}
function orderReceivedAt(o){
 if(o.branchReceivedAt)return o.branchReceivedAt;
 if(o.deliveryWhen==='later'&&o.scheduledAt){
  const scheduled=new Date(o.scheduledAt).getTime();
  const eta=Math.max(0,Number(o.eta||45))*60000;
  return new Date(Math.max(new Date(o.createdAt).getTime(),scheduled-eta)).toISOString();
 }
 return o.createdAt;
}
function formatElapsedDuration(start){
 const t=new Date(start).getTime();
 if(!Number.isFinite(t))return '00:00:00';
 let seconds=Math.max(0,Math.floor((Date.now()-t)/1000));
 const h=Math.floor(seconds/3600);
 seconds%=3600;
 const m=Math.floor(seconds/60);
 const s=seconds%60;
 return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}
function formatReceivedTime(start){
 const d=new Date(start);
 if(Number.isNaN(d.getTime()))return '';
 return d.toLocaleTimeString(uiLocale(), {hour:'2-digit',minute:'2-digit',second:'2-digit'});
}
function updateOrderTimers(){if(document.hidden)return;const byId=new Map(orders().map(o=>[String(o.id),o]));document.querySelectorAll('[data-order-timer]').forEach(el=>{const start=el.dataset.start;el.textContent=formatElapsedDuration(start)});document.querySelectorAll('[data-order-clock]').forEach(el=>{const o=byId.get(String(el.dataset.orderClock));if(!o)return;const info=orderTimingInfo(o);el.textContent=info.text;el.classList.remove('remaining','overdue','delivered','cancelled');el.classList.add(info.kind)})}
function activeOrderCount(branch){return orders().filter(o=>o.branch===branch&&['waiting','accepted','dispatched'].includes(o.status)&&orderDueNow(o)).length}
function branchBusyInfo(branch){const s=branchLoadSettings()[branch],count=activeOrderCount(branch),auto=!!s.autoBusy&&count>=Math.max(1,Number(s.maxActive||8));return{busy:!!s.manualBusy||auto,manual:!!s.manualBusy,auto,count,max:Math.max(1,Number(s.maxActive||8)),delayMinutes:Math.max(0,Number(s.delayMinutes||0))}}
function branchDeviceInfo(branch){
 const hasSnapshot=state.deviceHealthFetchedAt>0,status=hasSnapshot?'ready':state.deviceHealthStatus;
 const known=status==='ready',lastSeenAt=state.deviceHealth?.[branch]?.lastSeenAt||null;
 const lastMs=lastSeenAt?Date.parse(lastSeenAt):NaN;
 const browserNow=Date.now();
 const now=state.deviceHealthServerTime>0&&hasSnapshot
   ?state.deviceHealthServerTime+Math.max(0,browserNow-state.deviceHealthFetchedAt):browserNow;
 const ageMs=Number.isFinite(lastMs)?Math.max(0,now-lastMs):null;
 const cutoff=(Number(state.deviceHealthOfflineAfterSeconds)||30)*1000;
 const online=known&&Number.isFinite(lastMs)&&lastMs>0&&ageMs<=cutoff;
 return{status,known,online,offline:known&&!online,lastSeenAt,lastMs,ageMs};
}
function branchDeviceAgeText(info){if(!info?.lastSeenAt)return dashboardText('لا يوجد اتصال حديث','No recent Android connection');const sec=Math.max(0,Math.floor((info.ageMs||0)/1000));if(sec<60)return dashboardIsArabic()?`منذ ${sec} ثانية`:`${sec}s ago`;const min=Math.floor(sec/60);if(min<60)return dashboardIsArabic()?`منذ ${min} دقيقة`:`${min}m ago`;const hours=Math.floor(min/60);return dashboardIsArabic()?`منذ ${hours} ساعة`:`${hours}h ago`}
function branchDeviceConnectionText(info){if(info?.status==='checking')return dashboardText('جارٍ فحص اتصال الجهاز…','Checking device connection…');if(info?.status==='unavailable')return dashboardText('تعذر جلب حالة الجهاز','Device status unavailable');if(!info?.lastSeenAt)return dashboardText('لم يتصل جهاز Android بعد','Android device has not connected yet');if(info.online)return dashboardIsArabic()?`متصل الآن • آخر تحديث ${branchDeviceAgeText(info)}`:`Connected now • updated ${branchDeviceAgeText(info)}`;const at=new Date(info.lastSeenAt).toLocaleTimeString(uiLocale(),{hour:'2-digit',minute:'2-digit'});return dashboardIsArabic()?`آخر اتصال: ${at} • ${branchDeviceAgeText(info)}`:`Last connected: ${at} • ${branchDeviceAgeText(info)}`}
function branchDashboardSummary(branch){const assigned=typeof branchAreaAssignments==='function'?branchAreaAssignments(branch):zones().filter(z=>z.branch===branch),closed=assigned.filter(a=>{const z=zones().find(x=>areaRouteKey(x)===a.key||String(x.id)===String(a.id));return z&&branchAreaOverride(z,branch).closed}),extra=assigned.filter(a=>{const z=zones().find(x=>areaRouteKey(x)===a.key||String(x.id)===String(a.id));return z&&branchAreaOverride(z,branch).extraMinutes>0}),unavailableItems=MENU.filter(i=>availability()[branch]?.[i.sku]===false),unavailableModifiers=Object.values(modifierAvailability()[branch]||{}).filter(v=>v===false).length;return{assigned,closed,extra,unavailableItems,unavailableModifiers}}
function dashboardMetric(label,value,tone='',valueIsHtml=false){return `<div class="dashboard-info-metric ${tone}"><span>${escapeHtml(label)}</span><strong>${valueIsHtml?value:escapeHtml(value)}</strong></div>`}
function dashboardDurationValue(minutes){const value=String(Math.max(0,Math.round(Number(minutes)||0)));return `<span class="dashboard-duration-value"><bdi dir="ltr">${value==='0'?'': '+'}${escapeHtml(value)}</bdi><span>${escapeHtml(dashboardText('دقيقة','min'))}</span></span>`}
function openBranchDashboardDetails(branch){
 if(!BRANCHES.includes(branch))return;
 const modal=$('branchDashboardModal'),body=$('branchDashboardBody');if(!modal||!body)return;
 const bi=branchBusyInfo(branch),di=branchDeviceInfo(branch),summary=branchDashboardSummary(branch),open=isBranchOpenAt(branch,new Date());
 const status=di.offline?dashboardText('غير متصل','Offline'):!open?dashboardText('مغلق','Closed'):bi.busy?dashboardText('مشغول','Busy'):dashboardText('جاهز','Ready');
 const hasAlerts=!!(summary.closed.length||summary.extra.length||summary.unavailableItems.length||summary.unavailableModifiers);
 const alertsHtml=hasAlerts?`<ul>${summary.closed.length?`<li>${dashboardText('مناطق مغلقة','Closed areas')}: ${escapeHtml(summary.closed.map(x=>x.area).slice(0,8).join('، '))}${summary.closed.length>8?` +${summary.closed.length-8}`:''}</li>`:''}${summary.extra.length?`<li>${dashboardText('مناطق بوقت إضافي','Areas with extra time')}: ${escapeHtml(summary.extra.map(x=>x.area).slice(0,8).join('، '))}${summary.extra.length>8?` +${summary.extra.length-8}`:''}</li>`:''}${summary.unavailableItems.length?`<li>${dashboardText('مواد غير متوفرة','Unavailable items')}: ${escapeHtml(summary.unavailableItems.map(x=>x.name).slice(0,6).join('، '))}${summary.unavailableItems.length>6?` +${summary.unavailableItems.length-6}`:''}</li>`:''}${summary.unavailableModifiers?`<li>${dashboardText('إضافات غير متوفرة','Unavailable modifications')}: ${summary.unavailableModifiers}</li>`:''}</ul>`:`<p class="dashboard-no-alerts">${dashboardText('لا توجد تنبيهات تشغيلية حالياً.','No operating alerts right now.')}</p>`;
 $('branchDashboardTitle').textContent=branch;
 $('branchDashboardSubtitle').textContent=`${status} • ${branchDeviceConnectionText(di)}`;
 $('cancelBranchDashboard').textContent=dashboardText('إغلاق','Close');
 $('showBranchDashboardOrders').textContent=dashboardText('عرض طلبات الفرع','Show Branch Orders');
 body.innerHTML=`<div class="dashboard-info-metrics">${dashboardMetric(dashboardText('الطلبات النشطة','Active orders'),String(bi.count))}${dashboardMetric(dashboardText('الوقت الإضافي للفرع','Branch extra time'),dashboardDurationValue(bi.delayMinutes),'extra-time',true)}${dashboardMetric(dashboardText('المناطق المغلقة','Closed areas'),String(summary.closed.length),summary.closed.length?'danger':'')}${dashboardMetric(dashboardText('مناطق بوقت إضافي','Areas with extra time'),String(summary.extra.length),summary.extra.length?'warning':'')}${dashboardMetric(dashboardText('المواد غير المتوفرة','Unavailable items'),String(summary.unavailableItems.length),summary.unavailableItems.length?'warning':'')}${dashboardMetric(dashboardText('الإضافات غير المتوفرة','Unavailable modifications'),String(summary.unavailableModifiers),summary.unavailableModifiers?'warning':'')}</div><div class="dashboard-info-sections"><section class="dashboard-info-section device"><h3>${dashboardText('اتصال جهاز الفرع','Branch device connection')}</h3><p class="dashboard-connection-line ${di.offline?'offline':''}"><span class="dashboard-connection-state">${status}</span><span class="dashboard-connection-detail">${escapeHtml(branchDeviceConnectionText(di))}</span></p></section><section class="dashboard-info-section alerts ${hasAlerts?'':'empty'}"><h3>${dashboardText('تنبيهات التشغيل','Operating alerts')}</h3>${alertsHtml}</section></div>`;
 $('showBranchDashboardOrders').dataset.branch=branch;modal.classList.remove('hidden');
}
function closeBranchDashboardDetails(){$('branchDashboardModal')?.classList.add('hidden')}
function setDashboardBranchFilter(branch=''){state.dashboardBranchFilter=BRANCHES.includes(branch)?branch:'';closeBranchDashboardDetails();showPage('dashboard');renderDashboard()}
function renderDeviceOverview(){const body=$('deviceOverviewBody');if(!body)return;body.innerHTML=BRANCHES.map(branch=>{const di=branchDeviceInfo(branch),bi=branchBusyInfo(branch);return `<button class="device-overview-row ${di.offline?'offline':''}" data-device-branch="${escapeHtml(branch)}" type="button"><span class="device-overview-dot ${di.online?'online':di.status}"></span><span><b>${escapeHtml(branch)}</b><small>${escapeHtml(branchDeviceConnectionText(di))}</small></span><strong>${bi.count} ${dashboardText('نشط','active')}</strong></button>`}).join('');body.querySelectorAll('[data-device-branch]').forEach(btn=>btn.onclick=()=>{closeDeviceOverview();openBranchDashboardDetails(btn.dataset.deviceBranch)})}
function openDeviceOverview(){if(!$('deviceOverviewModal'))return;$('deviceOverviewTitle').textContent=dashboardText('اتصال أجهزة الفروع','Branch Device Connections');$('deviceOverviewSubtitle').textContent=dashboardText('حالة نبض جهاز Android لكل فرع.','Android heartbeat status for every branch.');$('doneDeviceOverview').textContent=dashboardText('تم','Done');renderDeviceOverview();$('deviceOverviewModal').classList.remove('hidden')}
function closeDeviceOverview(){$('deviceOverviewModal')?.classList.add('hidden')}
window.CC_SET_DASHBOARD_BRANCH_FILTER=setDashboardBranchFilter;
function branchUsableForRouting(branch,dt,checkBusy=true,z=null){if(!branch)return{ok:false,reason:'not configured'};if(z&&branchAreaOverride(z,branch).closed)return{ok:false,reason:'area closed by branch'};const device=branchDeviceInfo(branch);if(!device.known)return{ok:false,reason:device.status==='unavailable'?'Branch Device Status Unavailable':'Checking Branch Device'};if(device.offline)return{ok:false,reason:'Branch Device Offline'};if(!isBranchOpenAt(branch,dt))return{ok:false,reason:'closed'};if(checkBusy){const bi=branchBusyInfo(branch);if(bi.busy)return{ok:false,reason:bi.manual?'marked busy':`busy (${bi.count}/${bi.max} active orders)`};}return{ok:true,reason:'available'}}
function backupCandidatesForAddress(address,primary,mode='auto'){
 const z=bestZone(address);if(!z)return[];
 const candidates=(z.backups||[]).filter(x=>x.branch&&x.branch!==primary).map(x=>{const bi=branchBusyInfo(x.branch),rank=Math.max(1,Number(x.rank||999));return{branch:x.branch,rank,loadRatio:bi.count/Math.max(1,bi.max),count:bi.count}});
 if(mode==='manual')return candidates.sort((a,b)=>a.rank-b.rank||a.loadRatio-b.loadRatio||a.count-b.count||a.branch.localeCompare(b.branch));
 return candidates.sort((a,b)=>a.loadRatio-b.loadRatio||a.count-b.count||a.rank-b.rank||a.branch.localeCompare(b.branch));
}
function routeForZone(z,when='now',scheduledAt=null,now=Date.now(),address=state.address,excludedBranches=[]){
 if(!z)return{branch:null,primary:null,rerouted:false,reason:'No area routing rule',attempts:[]};
 const dt=when==='later'&&scheduledAt?new Date(scheduledAt):new Date(now),minsAway=(dt.getTime()-now)/60000;
 const checkBusy=when!=='later'||minsAway<=Math.max(15,Number(z.eta||45));
 const attempts=[];
 const primaryCheck=excludedBranches.includes(z.branch)?{ok:false,reason:'declined this order'}:branchUsableForRouting(z.branch,dt,checkBusy,z);
 attempts.push({branch:z.branch,...primaryCheck,coverage:'primary'});
 if(primaryCheck.ok){
  const eta=etaInfoForBranch(z,z.branch,when,scheduledAt,now);
  return{branch:z.branch,primary:z.branch,rerouted:false,reason:'Primary branch available',attempts,zone:z,eta:eta.total,etaBase:eta.base,delayMinutes:eta.delay};
 }
 const backupMode=z.backupMode||'auto',backups=backupCandidatesForAddress(address,z.branch,backupMode);
 for(const candidate of backups){
  if(excludedBranches.includes(candidate.branch))continue;
  const r=branchUsableForRouting(candidate.branch,dt,checkBusy,z);
  attempts.push({branch:candidate.branch,...r,coverage:'backup',rank:candidate.rank,loadRatio:candidate.loadRatio});
  if(r.ok){
   const selection=backupMode==='manual'?`manual rank #${candidate.rank}`:`auto load ${candidate.count}/${Math.max(1,branchBusyInfo(candidate.branch).max)}`;
   const eta=etaInfoForBranch(z,candidate.branch,when,scheduledAt,now);
   return{branch:candidate.branch,primary:z.branch,rerouted:true,reason:`${z.branch} ${primaryCheck.reason} → ${candidate.branch} (${selection})`,attempts,zone:z,backupMode,eta:eta.total,etaBase:eta.base,delayMinutes:eta.delay};
  }
 }
 if(!backups.length)return{branch:null,primary:z.branch,rerouted:false,reason:`${z.branch} ${primaryCheck.reason}. No backup branch is configured for ${z.area}.`,attempts,zone:z,backupMode};
 return{branch:null,primary:z.branch,rerouted:false,reason:'No available branch: '+attempts.map(x=>x.branch+' '+x.reason).join(', '),attempts,zone:z,backupMode};
}
function currentRoute(){const z=bestZone(state.address),when=document.querySelector('input[name="deliveryWhen"]:checked')?.value||'now',scheduled=when==='later'?$('scheduledAt').value:null;return routeForZone(z,when,scheduled,Date.now(),state.address)}
function saveBranchLoadSettings(all){save('cc6_branch_load',all);renderBranchLoadAdmin();renderBranchLoadBar();renderLiveOrders()}
function renderBranchLoadBar(){if(!$('branchLoadBar'))return;const branch=assignedBranch(),bi=branchBusyInfo(branch),open=isBranchOpenAt(branch,new Date()),status=!open?'CLOSED':bi.busy?'BUSY':'NORMAL';const android=IS_ANDROID_CLIENT&&currentRole()==='Branch Manager';$('branchLoadBar').innerHTML=android?`<div class="android-branch-hero"><div class="android-branch-identity"><div><span>BRANCH</span><strong>${escapeHtml(branch)}</strong></div><div class="android-live-dot"><i></i><span id="branchOpsSync" class="branch-ops-sync idle">Live</span></div></div><div class="android-branch-kpis"><div class="android-status-kpi ${status.toLowerCase()}"><small>Status</small><b>${status}</b></div><div><small>Active Orders</small><b>${bi.count}</b></div><div><small>Extra ETA</small><b>${bi.delayMinutes?`+${bi.delayMinutes} min`:'0 min'}</b></div></div><div class="android-branch-quick-actions"><button id="toggleBranchBusy" class="android-busy-btn ${bi.manual?'is-busy':''}">${bi.manual?'MARK NORMAL':'MARK BUSY'}</button><button id="branchDelay15" class="android-delay-btn">+15 MIN</button><button id="branchDelay30" class="android-delay-btn">+30 MIN</button><button id="branchDelayReset" class="android-reset-btn ${bi.delayMinutes?'':'hidden'}">RESET DELAY</button></div></div>`:`<div class="branch-ops-hero-main"><div class="branch-ops-title"><span>BRANCH</span><strong>${escapeHtml(branch)}</strong></div><div class="branch-ops-status ${status.toLowerCase()}"><small>Current Status</small><b>${status}</b></div><div class="branch-ops-stat"><small>Active Orders</small><b>${bi.count}<span> / ${bi.max}</span></b></div><div class="branch-ops-stat"><small>Extra ETA</small><b>${bi.delayMinutes?`+${bi.delayMinutes} min`:'0 min'}</b></div></div><div class="branch-load-actions branch-ops-controls"><span id="branchOpsSync" class="branch-ops-sync idle">Live</span><button id="toggleBranchBusy" class="${bi.manual?'primary':'secondary'}">${bi.manual?'MARK NORMAL':'MARK BUSY'}</button><button id="branchDelay15" class="secondary">+15 MIN</button><button id="branchDelay30" class="secondary">+30 MIN</button>${bi.delayMinutes?'<button id="branchDelayReset" class="secondary">RESET DELAY</button>':''}${androidBridge()?'<button id="androidDeviceSettings" class="secondary">DEVICE SETTINGS</button>':''}</div>`;const btn=$('toggleBranchBusy');if(btn)btn.onclick=async()=>{const next=!branchLoadSettings()[branch].manualBusy;btn.disabled=true;const oldText=btn.textContent;btn.textContent='SAVING…';try{await updateBranchOperationsAtomic(branch,{manualBusy:next});audit('Branch busy status',`${branch} → ${next?'BUSY':'NORMAL'}`);renderBranchLoadBar();renderBranch();renderDashboard()}catch(e){console.error(e);alert(e?.message||'Could not update branch status.');btn.textContent=oldText;await livePoll()}finally{if(document.body.contains(btn))btn.disabled=false}};const d15=$('branchDelay15'),d30=$('branchDelay30'),reset=$('branchDelayReset');if(d15)d15.onclick=()=>changeBranchDelay(branch,15,false);if(d30)d30.onclick=()=>changeBranchDelay(branch,30,false);if(reset)reset.onclick=()=>changeBranchDelay(branch,0,true);if($('androidDeviceSettings'))$('androidDeviceSettings').onclick=()=>{try{androidBridge()?.openDeviceSettings?.()}catch(e){console.error(e)}}}
async function branchApi(method,payload={}){
 const {r,body}=await liveFetch('branches',{method,body:method==='GET'?undefined:JSON.stringify(payload)});
 if(!r.ok)throw new Error(body?.error||'Branch change failed.');
 return body;
}
function branchDirectoryForm(edit){
 if(edit.type==='rename')return `<form class="cc-branch-inline" data-branch-form><fieldset>
  <label class="cc-field"><span>New branch name</span><input name="name" value="${escapeHtml(edit.draft)}" required minlength="2" maxlength="80"/></label>
  <div class="cc-branch-form-actions"><button class="cc-btn cc-btn-primary" type="submit">Save</button><button class="cc-btn cc-btn-quiet" type="button" data-cancel-branch-edit>Cancel</button></div>
 </fieldset><p class="helper cc-branch-error" role="alert"></p></form>`;
 const question=dashboardText(`حذف الفرع «${edit.branch}»؟`,`Delete branch “${edit.branch}”?`);
 return `<form class="cc-branch-inline" data-branch-form><fieldset>
  <div><strong>${escapeHtml(question)}</strong><p class="helper">Branches with active orders, assigned managers, or primary delivery areas cannot be deleted.</p></div>
  <div class="cc-branch-form-actions"><button class="cc-btn cc-btn-danger-quiet" type="submit">Confirm Deletion</button><button class="cc-btn cc-btn-quiet" type="button" data-cancel-branch-edit>Cancel</button></div>
 </fieldset><p class="helper cc-branch-error" role="alert"></p></form>`;
}
function beginBranchDirectoryEdit(type,branch=''){
 if(currentRole()!=='Admin'||state.branchDirectoryEdit?.busy)return;
 if(type!=='add'&&!BRANCHES.includes(branch))return;
 closeBranchDirectoryEdit();
 state.branchDirectoryEdit={type,branch,draft:branch,busy:false};
 $('branchDirectoryNotice').textContent='';
 if(type==='add'){
  renderBranchSettingsList(true);
  $('addBranchForm').classList.remove('hidden');
  $('startAddBranch').setAttribute('aria-expanded','true');
  $('newBranchName').focus();
 }else{
  renderBranchSettingsList(true);
  const field=$('branchSettingsRows').querySelector(type==='rename'?'[data-branch-form] input':'[data-branch-form] [data-cancel-branch-edit]');
  field?.focus();
  if(type==='rename')field?.select();
 }
}
function closeBranchDirectoryEdit(restoreFocus=false){
 const edit=state.branchDirectoryEdit;
 state.branchDirectoryEdit=null;
 $('addBranchForm')?.classList.add('hidden');
 $('startAddBranch')?.setAttribute('aria-expanded','false');
 $('addBranchForm')?.reset();
 if($('addBranchError'))$('addBranchError').textContent='';
 if(!restoreFocus||!edit)return;
 renderBranchSettingsList(true);
 if(edit.type==='add')$('startAddBranch').focus();
 else $('branchSettingsRows').querySelector(`[data-branch-action="${edit.type}"][data-branch="${CSS.escape(edit.branch)}"]`)?.focus();
}
async function saveBranchDirectoryEdit(form){
 const edit=state.branchDirectoryEdit;
 if(!edit||edit.busy||currentRole()!=='Admin'||!liveToken)return;
 const method={add:'POST',rename:'PUT',delete:'DELETE'}[edit.type];
 const name=form.elements.namedItem('name')?.value.trim()||'';
 const error=form.querySelector('[role="alert"]');
 if(method!=='DELETE'&&name.length<2){
  error.textContent=dashboardText('اكتب اسماً من حرفين على الأقل.','Enter a name with at least two characters.');
  return;
 }
 const payload=method==='POST'?{name}:method==='PUT'?{oldName:edit.branch,newName:name}:{name:edit.branch};
 const token=liveToken,fields=form.querySelector('fieldset');
 edit.busy=true;
 fields.disabled=true;
 error.textContent='';
 let saved;
 let synced=false;
 try{
  saved=await branchApi(method,payload);
  if(token!==liveToken)return;
  synced=await liveBootstrap();
  if(token!==liveToken||state.branchDirectoryEdit!==edit)return;
 }catch(failure){
  if(token===liveToken&&state.branchDirectoryEdit===edit)error.textContent=failure.message;
  return;
 }finally{
  edit.busy=false;
  fields.disabled=false;
 }
 closeBranchDirectoryEdit();
 renderBranchSettingsList(true);
 $('branchDirectoryNotice').textContent=synced?(method==='POST'?'Branch added.':method==='PUT'?'Branch name updated.':'Branch deleted.')
  :'Branch change saved. Refresh the page to update the list.';
 const currentName=saved?.branch||name;
 const next=method==='DELETE'?null:$('branchSettingsRows').querySelector(`[data-open-branch="${CSS.escape(currentName)}"]`);
 (next||$('startAddBranch')).focus();
 window.CCCustomerChannelAdmin?.refresh();
}
function selectedManagedBranch(){const v=$('branchMgmtSelect')?.value;return BRANCHES.includes(v)?v:(BRANCHES[0]||'')}
function operationsCell(label,markup,extra=''){
 return `<span role="cell" class="${extra}"><small class="cc-operations-cell-label">${label}</small>${markup}</span>`;
}
function operationsFlag(label,tone='neutral'){return `<span class="cc-badge ${tone}">${label}</span>`;}
function renderBranchSettingsList(force=false){
 const includeWebsite=currentRole()==='Admin';
 const edit=state.branchDirectoryEdit;
 const rows=$('branchSettingsRows');
 if(!force&&edit&&edit.type!=='add'&&rows.querySelector('[data-branch-form]'))return;
 const inactive=includeWebsite ? (window.CCCustomerChannelAdmin?.inactiveBranchNames()||[]).filter(name=>!BRANCHES.includes(name)) : [];
 $('inactiveBranchFilter').classList.toggle('hidden',inactive.length===0);
 const includeInactive=$('showInactiveBranches').checked;
 const names=includeInactive?[...BRANCHES,...inactive]:BRANCHES;
 $('branchSettingsList').classList.toggle('cc-operations-shared-only',!includeWebsite);
 rows.innerHTML=names.map(branch=>{
  const active=BRANCHES.includes(branch), key=escapeHtml(branch);
  const open=active&&isBranchOpenAt(branch,new Date()),busy=open&&branchBusyInfo(branch).busy;
  const status=!active?'—':!open?operationsFlag('Closed','danger'):busy?operationsFlag('Busy','warning'):operationsFlag('Open','success');
  const website=includeWebsite&&active?window.CCCustomerChannelAdmin?.onlineBranch(branch):null;
  const service = enabled => !active ? '—' : !website ? operationsFlag('Not Configured') :
   !website.active||!website.accepting_orders ? operationsFlag('Paused','warning') :
   enabled ? operationsFlag('Enabled','success') : operationsFlag('Disabled');
  const showEditor=edit?.type!=='add'&&edit?.branch===branch;
  const activation=active?operationsFlag(dashboardText('نشط','Active'),'success'):operationsFlag(dashboardText('غير نشط','Inactive'));
  return `<div class="cc-table-row" role="row">
   ${operationsCell('Branch','<b>'+key+'</b>','cc-operations-record-name')}
   ${operationsCell('Branch Activation',activation)}
   ${operationsCell('Current Status',status)}
   ${includeWebsite?operationsCell('Website Delivery',service(website?.delivery_enabled))+operationsCell('Branch Pickup',service(website?.pickup_enabled)):''}
   <span class="cc-branch-row-actions" role="cell">${active?`<button type="button" class="cc-btn cc-btn-quiet" data-open-branch="${key}">View Branch</button>
    ${includeWebsite?`<button type="button" class="cc-btn cc-btn-quiet" data-branch-action="rename" data-branch="${key}">Rename</button>
    <button type="button" class="cc-btn cc-btn-danger-quiet" data-branch-action="delete" data-branch="${key}">Delete Branch</button>`:''}`:'—'}</span>
  </div>${showEditor?`<div class="cc-branch-row-editor" role="row"><div role="cell" aria-colspan="6">${branchDirectoryForm(edit)}</div></div>`:''}`;
 }).join('')||'<div class="cc-empty-state">No branches configured.</div>';
}
function renderBranchManagement(){
 if(!$('adminBranch'))return;
 const branch=state.branchSettingsBranch;
 const recordOpen=BRANCHES.includes(branch);
 $('branchDirectoryHeading').classList.toggle('hidden',recordOpen);
 $('startAddBranch').classList.toggle('hidden',recordOpen||currentRole()!=='Admin');
 $('branchDirectoryNotice').classList.toggle('hidden',recordOpen);
 if(recordOpen){
  closeBranchDirectoryEdit();
  $('inactiveBranchFilter').classList.add('hidden');
 }
 $('branchSettingsList').classList.toggle('hidden',recordOpen);
 $('branchSettingsRecord').classList.toggle('hidden',!recordOpen);
 if(!recordOpen){$('branchLoadAdmin').replaceChildren();renderBranchSettingsList();return;}
 const admin=currentRole()==='Admin';
 const tabs=admin?['load','hours','availability','website']:['load','hours','availability'];
 if(!tabs.includes(state.branchMgmtStep))state.branchMgmtStep='load';
 const step=state.branchMgmtStep;
 refreshBranchSelectors();
 $('branchMgmtSelect').value=branch;
 $('branchSettingsName').textContent=branch;
 document.querySelectorAll('[data-bmstep]').forEach(button=>{
  const selected=button.dataset.bmstep===step;
  button.classList.toggle('hidden',!tabs.includes(button.dataset.bmstep));
  button.classList.toggle('active',selected);
  button.setAttribute('aria-pressed',String(selected));
  $(button.getAttribute('aria-controls')).classList.toggle('hidden',!selected);
 });
 if($('hoursBranch'))$('hoursBranch').value=branch;
 if(step==='load')renderBranchLoadAdmin();
 if(step==='availability')renderAdminBranchAvailability();
 if(step==='hours')renderHours();
 if(step==='website')window.CCCustomerChannelAdmin?.renderWebsiteBranch(branch);
 renderBranchMgmtSummary();
}
function renderBranchMgmtSummary(){
 if(state.adminTab==='branch'&&!BRANCHES.includes(state.branchSettingsBranch)){renderBranchSettingsList();return;}
 const summary=$('branchMgmtSummary'),branch=state.branchSettingsBranch;
 if(!branch||!summary)return;
 const bi=branchBusyInfo(branch),open=isBranchOpenAt(branch,new Date());
 const status=open?(bi.busy?'Busy':'Open'):'Closed';
 const key=[branch,status,bi.count].join('|');
 if(summary.dataset.snapshot===key)return;
 summary.dataset.snapshot=key;
 summary.innerHTML=`${operationsFlag(status,!open?'danger':bi.busy?'warning':'success')}<span><span>Active Orders</span> <b>${bi.count}</b></span>`;
}
function renderBranchLoadAdmin(){
 const root=$('branchLoadAdmin'),branch=selectedManagedBranch();
 if(!root||!branch)return;
 const previousForm=root.querySelector('form');
 if(previousForm?.dataset.branch===branch&&previousForm.dataset.dirty==='true')return;
 const settings=branchLoadSettings()[branch];
 const initial={
  manualBusy:!!settings.manualBusy,autoBusy:!!settings.autoBusy,
  maxActive:Number(settings.maxActive)||8,delayMinutes:branchDelayMinutes(branch),
 };
 root.innerHTML=`<form class="cc-branch-operations-form" data-branch="${escapeHtml(branch)}">
  <fieldset class="cc-branch-operations-fields">
   <section class="cc-channel-card">
    <div class="cc-channel-card-head"><h2>Order Capacity</h2></div>
    <div class="cc-form-grid two">
     <label class="cc-field"><span>Manual Busy Status</span><select name="manualBusy"><option value="available">Available</option><option value="busy" ${initial.manualBusy?'selected':''}>Busy</option></select></label>
     <label class="cc-field"><span>Max Active Orders</span><input name="maxActive" type="number" min="1" max="99" value="${initial.maxActive}" required></label>
     <label class="cc-switch-row cc-branch-auto"><span><b>Automatic Busy</b><small>Mark busy automatically at capacity</small></span><input name="autoBusy" type="checkbox" ${initial.autoBusy?'checked':''}></label>
    </div>
   </section>
   <section class="cc-channel-card">
    <div class="cc-channel-card-head"><h2>Current Delay</h2></div>
    <p class="helper cc-branch-delay-help">Adds time to this branch’s order estimates.</p>
    <output class="cc-branch-delay-value" aria-live="polite"><strong data-delay-value>${initial.delayMinutes}</strong> <span>Minutes</span></output>
    <div class="cc-branch-form-actions">
     <button class="cc-btn cc-btn-quiet" type="button" data-admin-delay="15">+15 min</button>
     <button class="cc-btn cc-btn-quiet" type="button" data-admin-delay="30">+30 min</button>
     <button class="cc-btn cc-btn-quiet" type="button" data-admin-delay="reset">Reset Branch Delay</button>
    </div>
   </section>
   <footer class="cc-branch-operations-footer"><p class="helper" role="status"></p><button class="cc-btn cc-btn-primary" type="submit" data-save-load disabled>Save Operations</button></footer>
  </fieldset>
 </form>`;
 const form=root.querySelector('form'),fields=form.querySelector('fieldset'),saveButton=form.querySelector('[data-save-load]');
 const status=form.querySelector('[role="status"]'),delayButtons=[...form.querySelectorAll('[data-admin-delay]')];
 let delay=initial.delayMinutes;
 function changes(){
  const next={manualBusy:form.elements.manualBusy.value==='busy',autoBusy:form.elements.autoBusy.checked,maxActive:form.elements.maxActive.valueAsNumber,delayMinutes:delay};
  return Object.fromEntries(Object.entries(next).filter(([key,value])=>value!==initial[key]));
 }
 function updateDraft(){
  const unsaved=Object.keys(changes()).length>0;
  form.dataset.dirty=String(unsaved);
  saveButton.disabled=!unsaved;
  status.textContent=unsaved?'Unsaved changes.':'';
  form.querySelector('[data-delay-value]').textContent=delay;
  delayButtons.forEach(button=>{button.disabled=button.dataset.adminDelay==='reset'?delay===0:delay>=180});
 }
 form.addEventListener('input',updateDraft);
 delayButtons.forEach(button=>button.addEventListener('click',()=>{
  const change=button.dataset.adminDelay;
  delay=change==='reset'?0:Math.min(180,delay+Number(change));
  updateDraft();
 }));
 updateDraft();
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(fields.disabled||!liveToken)return;
  const patch=changes();
  if(!Object.keys(patch).length)return;
  const token=liveToken;
  fields.disabled=true;
  status.textContent='Saving…';
  try{
   await updateBranchOperationsAtomic(branch,patch);
   if(token!==liveToken)return;
   audit('Admin branch operations changed',branch);
   if(form.isConnected&&state.branchSettingsBranch===branch){
    const hadFocus=form.contains(document.activeElement);
    delete form.dataset.dirty;
    renderBranchLoadAdmin();
    root.querySelector('[role="status"]').textContent='Operations saved.';
    if(hadFocus)$('branchSettingsRecord').querySelector('[data-bmstep="load"]').focus({preventScroll:true});
   }
   autoRerouteWaitingOrders();
  }catch(error){
   if(token===liveToken&&form.isConnected){
    status.textContent='Could not save operations. Your changes are still here.';
    console.error(error);
   }
  }finally{fields.disabled=false;}
 });
}

function renderAdminBranchAvailability(){const root=$('adminAvailabilityContent');if(!root)return;const branch=selectedManagedBranch(),av=availability()[branch]||{},q=String(root.querySelector('#adminAvailabilitySearch')?.value||'').trim().toLowerCase(),cat=String(root.querySelector('#adminAvailabilityCategoryFilter')?.value||'');const allItems=MENU.filter(i=>(!cat||i.category===cat)&&(!q||[i.name,i.sku,i.category].join(' ').toLowerCase().includes(q)));const unavailable=MENU.filter(i=>av[i.sku]===false).length;root.innerHTML=`<div class="cc-filterbar"><div class="cc-searchbox"><span>⌕</span><input id="adminAvailabilitySearch" value="${escapeHtml(q)}" placeholder="Search items..."/></div><select id="adminAvailabilityCategoryFilter"><option value="">All Categories</option>${CATEGORIES.map(c=>`<option value="${escapeHtml(c)}" ${cat===c?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select><button class="cc-btn cc-btn-quiet" data-av-bulk="on">Mark Visible Available</button><button class="cc-btn cc-btn-quiet" data-av-bulk="off">Mark Visible Unavailable</button><span class="cc-result-count">${unavailable} unavailable</span></div><div class="cc-table-surface"><div class="cc-table cc-availability-table"><div class="cc-table-head"><span>Item</span><span>Category</span><span>SKU</span><span>Status</span></div><div class="cc-table-body">${allItems.length?allItems.map(i=>{const on=av[i.sku]!==false;return `<label class="cc-table-row admin-av-item ${on?'':'off'}"><span class="cc-cell-primary"><b>${escapeHtml(i.name)}</b></span><span>${escapeHtml(i.category)}</span><span class="cc-ltr cc-code">${escapeHtml(i.sku)}</span><span><input type="checkbox" data-admin-av-sku="${escapeHtml(i.sku)}" ${on?'checked':''}><span class="cc-badge ${on?'success':'danger'}">${on?'Available':'Unavailable'}</span></span></label>`}).join(''):'<div class="cc-empty-state">No items match your filters.</div>'}</div></div></div>`;root.querySelector('#adminAvailabilitySearch').oninput=e=>{const pos=e.target.selectionStart;renderAdminBranchAvailability();const n=$('adminAvailabilityContent').querySelector('#adminAvailabilitySearch');n.focus();n.setSelectionRange(pos,pos)};root.querySelector('#adminAvailabilityCategoryFilter').onchange=renderAdminBranchAvailability;root.querySelectorAll('[data-admin-av-sku]').forEach(cb=>cb.onchange=()=>{if(currentRole()!=='Admin')return;const all=availability();all[branch]=all[branch]||{};all[branch][cb.dataset.adminAvSku]=cb.checked;save('cc6_avail',all);audit('Admin item availability changed',`${branch} · ${cb.dataset.adminAvSku} → ${cb.checked?'AVAILABLE':'UNAVAILABLE'}`);renderAdminBranchAvailability();renderBranchMgmtSummary()});root.querySelectorAll('[data-av-bulk]').forEach(btn=>btn.onclick=()=>{if(currentRole()!=='Admin')return;const value=btn.dataset.avBulk==='on',all=availability();all[branch]=all[branch]||{};allItems.forEach(i=>all[branch][i.sku]=value);save('cc6_avail',all);audit('Admin availability bulk change',`${branch} · ${allItems.length} visible items → ${value?'AVAILABLE':'UNAVAILABLE'}`);renderAdminBranchAvailability();renderBranchMgmtSummary()})}

let autoRerouteInFlight=false;
async function autoRerouteWaitingOrders(){
 if(currentRole()==='Branch Manager'||autoRerouteInFlight||!liveToken)return false;
 const candidates=[];
 for(const source of orders()){
  if(source.status!=='waiting'||!source.zoneId||needsBranchResponseReview(source))continue;
  if(source.source==='customer_web'&&source.serviceType==='delivery'&&source.deliveryWhen==='now')continue;
  if(source.deliveryWhen==='later'&&!orderDueNow(source))continue;
  const dt=source.deliveryWhen==='later'&&source.scheduledAt?new Date(source.scheduledAt):new Date(),currentSettings=branchLoadSettings()[source.branch],currentClosed=!isBranchOpenAt(source.branch,dt),currentManualBusy=!!currentSettings.manualBusy,currentOffline=branchDeviceInfo(source.branch).offline;
  if(!currentClosed&&!currentManualBusy&&!currentOffline)continue;
  const z=zones().find(x=>x.id===source.zoneId);if(!z)continue;
  const excludedBranches=Array.isArray(source.rerouteHistory)
    ?source.rerouteHistory.filter(attempt=>['branch-rejection','branch-response-timeout','branch-unavailable'].includes(attempt?.kind)).map(attempt=>attempt.from):[];
  const route=routeForZone(z,source.deliveryWhen,source.scheduledAt,Date.now(),source.address,excludedBranches);if(!route.branch||route.branch===source.branch)continue;
  const before=JSON.parse(JSON.stringify(source)),next=JSON.parse(JSON.stringify(source)),old=source.branch,why=currentOffline?'Branch Device Offline':currentClosed?'closed':'marked busy',at=new Date().toISOString();
  next.branch=route.branch;next.autoBranch=route.branch;next.branchReceivedAt=at;next.etaBase=Math.max(0,Number(z.eta||45));next.branchDelayMinutes=Math.max(0,Number(route.delayMinutes||0));next.eta=Math.max(0,Number(route.eta||z.eta||45));next.rerouteReason=`${old} ${why} → shifted to ${route.branch}`;next.rerouteHistory=Array.isArray(next.rerouteHistory)?next.rerouteHistory:[];next.rerouteHistory.push({from:old,to:route.branch,at,reason:next.rerouteReason});next.statusHistory=Array.isArray(next.statusHistory)?next.statusHistory:[];next.statusHistory.push({status:`automatically rerouted ${old} → ${route.branch}: ${why}`,at,by:'System'});
  const revision=buildRevisionRecord('automatic-reroute',before,next,at),idempotencyKey=revision.eventId||revision.id;
  candidates.push({source,next,revision,idempotencyKey,old,newBranch:route.branch,why});
 }
 if(!candidates.length)return false;
 autoRerouteInFlight=true;let changed=false;
 try{
  for(const item of candidates){
   const{r,body}=await orderFetch('edit',{method:'POST',body:JSON.stringify({orderId:String(item.source.id),expectedStatus:'waiting',expectedContentVersion:orderContentVersion(item.source),changeMode:'waiting',snapshot:item.next,revision:item.revision,idempotencyKey:item.idempotencyKey})});
   if(!r.ok){if(r.status===409&&body?.currentOrder)applyAtomicOrder(body.currentOrder,body.updatedAt);continue}
   if(body?.order){applyAtomicOrder(body.order,body.updatedAt);audit('Order automatically rerouted',`${item.old} → ${item.newBranch} · ${item.why}`,body.order.orderNo);changed=true}
  }
 }catch(error){console.warn('Automatic reroute delayed',error)}finally{autoRerouteInFlight=false}
 return changed;
}

function orderRevisionMode(o){
 if(!o)return 'locked';
 if(pendingBranchEvent(o))return 'locked';
 if(o.status==='waiting')return 'full';
 if(o.status==='accepted')return 'full';
 return 'locked';
}
function orderContentVersion(o){return Math.max(1,Number.parseInt(o?.contentVersion,10)||1)}
function orderHasPendingRevision(o){return!!o&&!!o.revision&&!Array.isArray(o.revision)&&typeof o.revision==='object'&&o.revisionAck!==true}
function orderRevisionLockMessage(o){
 if(orderHasPendingRevision(o))return dashboardText('يوجد تعديل سابق بانتظار موافقة الفرع. مسودتك محفوظة، ويمكنك المتابعة فور اعتماد الفرع للتعديل السابق.','A previous modification is waiting for branch approval. Your draft is preserved and you can continue as soon as the branch approves it.');
 if(pendingBranchEvent(o)?.kind==='note')return dashboardText('توجد ملاحظة سابقة بانتظار إقرار الفرع. لا يمكن إرسال تعديل آخر حتى يؤكد الفرع استلامها.','A previous note is waiting for branch acknowledgement. Another modification cannot be sent until the branch acknowledges it.');
 return dashboardText('لا يمكن تعديل هذا الطلب في مرحلته الحالية.','This order can no longer be edited or revised.');
}
function newRevisionEventId(){const uuid=globalThis.crypto?.randomUUID?.();return 'rev-'+(uuid||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`)}
function revisionClone(value){if(value===undefined)return null;try{return JSON.parse(JSON.stringify(value))}catch{return value??null}}
function revisionEqual(a,b){return JSON.stringify(a??null)===JSON.stringify(b??null)}
function revisionFieldValue(order,field){
 const value=order?.[field]??null;
 return (field==='cashChange'||field==='scheduledAt')&&typeof value==='string'&&!value.trim()?null:value;
}
function revisionQuoted(value){const text=String(value??'').trim();return text?`"${text}"`:'none'}
function revisionModifierText(value){const list=Array.isArray(value)?value:[];return list.length?list.map(m=>`${modifierDisplayLabel(m)||'Modifier'}${Number(m?.price||0)?` (+${modifierLineAmount(m)})`:''}`).join(', '):'none'}
function revisionItemText(item){const x=item||{},parts=[`${Math.max(1,Number(x.qty||1))} x ${x.name||'Item'}`];if(Array.isArray(x.modifiers)&&x.modifiers.length)parts.push(`modifiers: ${revisionModifierText(x.modifiers)}`);if(String(x.note||'').trim())parts.push(`note: ${revisionQuoted(x.note)}`);return parts.join(' - ')}
function revisionItemRows(items){
 const seen={};
 return(Array.isArray(items)?items:[]).map((item,index)=>{
  const hasId=item?.id!==undefined&&item?.id!==null&&String(item.id)!=='';
  const base=hasId?`id:${String(item.id)}`:`legacy:${String(item?.sku||item?.name||'item')}`;
  const n=(seen[base]||0)+1;seen[base]=n;
  return{key:hasId?base:`${base}:${n}`,item:item||{},index};
 });
}
function pushRevisionChange(changes,eventId,kind,field,before,after,summary,meta={}){
 if(revisionEqual(before,after))return;
 changes.push({id:`${eventId}:c${changes.length+1}`,eventId,kind,field,before:revisionClone(before),after:revisionClone(after),summary,...meta});
}
function buildOrderChangeSet(before,after,eventId){
 const changes=[],oldItems=revisionItemRows(before?.items),newItems=revisionItemRows(after?.items),oldByKey=new Map(oldItems.map(x=>[x.key,x])),newByKey=new Map(newItems.map(x=>[x.key,x]));
 for(const row of oldItems)if(!newByKey.has(row.key))pushRevisionChange(changes,eventId,'item-removed','items',row.item,null,`Removed ${revisionItemText(row.item)}`,{itemId:row.item?.id??null,sku:row.item?.sku||'',itemName:row.item?.name||''});
 for(const row of newItems)if(!oldByKey.has(row.key))pushRevisionChange(changes,eventId,'item-added','items',null,row.item,`Added ${revisionItemText(row.item)}`,{itemId:row.item?.id??null,sku:row.item?.sku||'',itemName:row.item?.name||''});
 for(const row of newItems){
  const previous=oldByKey.get(row.key)?.item;if(!previous)continue;const item=row.item,label=item.name||item.sku||'Item',meta={itemId:item.id??null,sku:item.sku||'',itemName:item.name||''};
  pushRevisionChange(changes,eventId,'item-quantity','items.qty',Number(previous.qty||1),Number(item.qty||1),`${label} quantity: ${Number(previous.qty||1)} -> ${Number(item.qty||1)}`,meta);
  pushRevisionChange(changes,eventId,'item-modifiers','items.modifiers',previous.modifiers||[],item.modifiers||[],`${label} modifiers: ${revisionModifierText(previous.modifiers)} -> ${revisionModifierText(item.modifiers)}`,meta);
  const oldNote=String(previous.note||'').trim(),newNote=String(item.note||'').trim();
  pushRevisionChange(changes,eventId,'item-note','items.note',oldNote,newNote,`${label} item note: ${revisionQuoted(oldNote)} -> ${revisionQuoted(newNote)}`,meta);
  pushRevisionChange(changes,eventId,'item-price','items.unitPrice',Number(previous.unitPrice??previous.basePrice??0),Number(item.unitPrice??item.basePrice??0),`${label} unit price: ${Number(previous.unitPrice??previous.basePrice??0)} -> ${Number(item.unitPrice??item.basePrice??0)}`,meta);
 }
 const oldOrder=oldItems.map(x=>x.key),newOrder=newItems.map(x=>x.key);
 if(oldOrder.length===newOrder.length&&oldOrder.every(x=>newByKey.has(x)))pushRevisionChange(changes,eventId,'item-order','items.order',oldOrder,newOrder,`Item order: ${oldItems.map(x=>x.item.name||x.item.sku||'Item').join(', ')} -> ${newItems.map(x=>x.item.name||x.item.sku||'Item').join(', ')}`);
 const oldGeneral=String(before?.generalNotes||'').trim(),newGeneral=String(after?.generalNotes||'').trim();
 pushRevisionChange(changes,eventId,'order-note','generalNotes',oldGeneral,newGeneral,`Order note: ${revisionQuoted(oldGeneral)} -> ${revisionQuoted(newGeneral)}`);
 const addressLabels={label:'Address label',city:'City',area:'Area',street:'Street',details:'Address details'};
 for(const field of Object.keys(addressLabels)){const oldValue=String(before?.address?.[field]||'').trim(),newValue=String(after?.address?.[field]||'').trim();pushRevisionChange(changes,eventId,'address',`address.${field}`,oldValue,newValue,`${addressLabels[field]}: ${revisionQuoted(oldValue)} -> ${revisionQuoted(newValue)}`)}
 const fields=[
  ['branch','branch','Branch'],['payment','payment','Payment'],['cashChange','cashChange','Cash change'],['deliveryWhen','deliveryWhen','Delivery timing'],['scheduledAt','scheduledAt','Scheduled time'],['deliveryFee','deliveryFee','Delivery fee'],['finalTotal','finalTotal','Total'],['eta','eta','ETA']
 ];
 for(const[kind,field,label]of fields)pushRevisionChange(changes,eventId,kind,field,revisionFieldValue(before,field),revisionFieldValue(after,field),`${label}: ${revisionQuoted(before?.[field])} -> ${revisionQuoted(after?.[field])}`);
 return changes;
}
function buildRevisionRecord(kind,before,snapshot,at=new Date().toISOString()){
 const eventId=newRevisionEventId(),changes=buildOrderChangeSet(before,snapshot,eventId),summary=changes.map(x=>x.summary);
 return{id:eventId,eventId,eventVersion:1,kind,note:summary.join('\n'),summary,changes,at,by:currentUserLabel(),byRole:currentRole(),snapshot,receiptText:''};
}
function branchNoteText(changes){
 return changes.map(change=>{
  const previous=String(change.before??'').trim(),next=String(change.after??'').trim();
  if(change.kind==='item-note')return `${change.itemName||change.sku}: ${next||'Item note cleared'}`;
  if(!next)return 'Order note cleared';
  return previous&&next.startsWith(previous+' | ')?next.slice(previous.length+3).trim():next;
 }).join('\n');
}
function buildAcceptedEditAfterStatusChange(payload,currentOrder){
 const changes=payload.revision?.changes;
 const allowed=new Set(['item-removed','item-added','item-quantity','item-modifiers','item-note','item-price','item-order','order-note','finalTotal']);
 if(!Array.isArray(changes)||!changes.length||!changes.every(change=>allowed.has(change.kind))||
  orderRevisionMode(currentOrder)!=='full'||!Array.isArray(payload.snapshot?.items)||!payload.snapshot.items.length)return null;
 const before=orderWithApprovedRevisionSnapshot(currentOrder);
 // Routing and payment edits from a waiting order still need operator review.
 // Item totals are recalculated by the server from the accepted order and edited items.
 if(['zoneId','branch','payment','cashChange','deliveryWhen','scheduledAt','address']
  .some(field=>!revisionEqual(revisionFieldValue(before,field),revisionFieldValue(payload.snapshot,field))))return null;
 let snapshot={...before,items:payload.snapshot.items,generalNotes:payload.snapshot.generalNotes};
 if(sameOrderItemsForNote(before.items||[],snapshot.items))snapshot=buildNoteOnlySnapshot(currentOrder,snapshot);
 const revision=buildRevisionRecord('accepted-order-edit',before,snapshot);
 if(!revision.changes.length)return null;
 const changeMode=revision.changes.every(change=>['item-note','order-note'].includes(change.kind))?'note':'revision';
 if(changeMode==='note')revision.note=branchNoteText(revision.changes);
 return {orderId:String(currentOrder.id),expectedStatus:'accepted',expectedContentVersion:orderContentVersion(currentOrder),
  changeMode,snapshot,revision,idempotencyKey:revision.eventId};
}
async function fetchCurrentOrderAtomic(id){
 const{r,body}=await orderFetch('current',{method:'POST',body:JSON.stringify({orderId:String(id)})});
 if(!r.ok||!body?.order){const error=new Error(body?.error||'Could not load the current order.');error.status=r.status;throw error}
 applyAtomicOrder(body.order,body.updatedAt);return body.order;
}
function canOpenSavedEdit(){
 return ['dashboard','orders'].includes(state.page)&&!state.editingOrderId&&!state.cart.length;
}
function savedEditVersionMessage(){
 return dashboardText('تغيّر الطلب مرة أخرى. راجع أحدث نسخة من الطلب. المسودة الأصلية محفوظة في الإرسالات المحفوظة.','The order changed again. Review the latest order. The original draft is still in Saved submissions.');
}
async function loadOrderForEdit(id,savedEdit=null){
 const session=liveToken;
 const finishCurrentDraft=()=>alert(dashboardText('أنهِ الطلب المفتوح أولاً، ثم افتح التعديل المحفوظ.','Finish your open draft, then reopen the saved edit.'));
 if(savedEdit&&!canOpenSavedEdit())return finishCurrentDraft();
 let raw;
 try{raw=await fetchCurrentOrderAtomic(id)}catch(e){console.error(e);return alert(dashboardText('تعذر تحميل أحدث نسخة من الطلب. حاول مرة أخرى.','Could not load the latest order. Please try again.'))}
 if(!raw||session!==liveToken)return;
 if(savedEdit){
  if(!canOpenSavedEdit())return finishCurrentDraft();
  if(raw.status!=='accepted'||orderContentVersion(raw)!==Number(savedEdit.payload.expectedContentVersion))return alert(savedEditVersionMessage());
 }
 if(orderRevisionMode(raw)!=='full')return alert(orderRevisionLockMessage(raw));
 const o=orderWithApprovedRevisionSnapshot(raw);
 state.editingOrderId=id;state.editingOrderBaseStatus=String(raw.status||'waiting');state.editingOrderContentVersion=orderContentVersion(raw);state.repeatLastPendingAddressConfirm=false;resetRepeatAddressConfirmation();['customerValidationMsg','posValidationMsg','reviewValidationMsg'].forEach(clearFlowValidation);
 state.reopenedSubmissionId=savedEdit?.id||null;
 const draft=savedEdit?savedEdit.payload.snapshot:o;
 state.cart=JSON.parse(JSON.stringify(draft.items));
 state.address=JSON.parse(JSON.stringify(o.address));
 state.customer=JSON.parse(JSON.stringify(customers()[o.phone]||{phone:o.phone,firstName:o.firstName,lastName:o.lastName,vip:false,blacklist:false,notes:'',addresses:[o.address],flagAudit:[]}));
 $('phone').value=o.phone;
 $('blacklistOtherReason').value='';$('firstName').value=state.customer.firstName||o.firstName||'';
 $('lastName').value=state.customer.lastName||o.lastName||'';
 $('vip').checked=!!state.customer.vip;$('blacklist').checked=!!state.customer.blacklist;loadBlacklistControls(state.customer);updateCustomerControlVisibility();$('customerNotes').value=state.customer.notes||'';state.customerMode='existing';state.customerProfileSaved=true;showCustomerStage('existing');renderAddresses();updateMetrics(o.phone);renderCustomerAudit();setCustomerProfileBaseline();updateCustomerProfileSaveVisibility();
 $('generalNotes').value=draft.generalNotes||'';
 state.reviewAutoBranch=o.autoBranch||o.primaryBranch||'';
 state.reviewSelectedBranch=o.branch||o.autoBranch||BRANCHES[0];
 state.reviewBranchManual=!!state.reviewAutoBranch&&state.reviewSelectedBranch!==state.reviewAutoBranch;
 $('reviewBranch').value=state.reviewSelectedBranch;
 renderBranchOverrideReasonOptions(false);
 const storedOverride=o.branchOverride||null,legacyReason=String(o.overrideReason||'').trim();
 if(storedOverride?.reasonId){
  const wanted=String(storedOverride.reasonId)==='other'?'__other__':String(storedOverride.reasonId);
  const valid=wanted==='__other__'||activeBranchOverrideReasons().some(x=>String(x.id)===wanted);
  $('branchOverrideReasonSelect').value=valid?wanted:'__other__';
  if($('branchOverrideOther'))$('branchOverrideOther').value=valid&&wanted!=='__other__'?'':String(storedOverride.otherReason||storedOverride.details||legacyReason||storedOverride.reason||'');
 }else if(legacyReason){
  const match=activeBranchOverrideReasons().find(x=>String(x.name).toLowerCase()===legacyReason.toLowerCase());
  $('branchOverrideReasonSelect').value=match?String(match.id):'__other__';
  if($('branchOverrideOther'))$('branchOverrideOther').value=match?'':legacyReason;
 }
 updateBranchOverrideReasonControls();
 $('payment').value=o.payment||'Cash';
 $('cashChange').value=o.cashChange||'';
 $('cashChangeWrap').classList.toggle('hidden',$('payment').value!=='Cash');
 document.querySelectorAll('input[name="deliveryWhen"]').forEach(r=>r.checked=r.value==='now');
 $('scheduleWrap').classList.add('hidden');
 $('scheduledAt').value='';
 $('discountType').value='none';
 $('manualDiscount').value='0';
 $('manualDiscountWrap').classList.add('hidden');
 $('managerPin').value='';
 setAcceptedOrderEditMode(raw.status==='accepted');
 if(!goToMenu())showPage('customer');
 $('actionModal').classList.add('hidden');
 audit('Order opened for edit',o.status,o.orderNo);
}
function buildBranchOverrideRecord(autoBranch,finalBranch,reason,at=new Date().toISOString()){
 if(!reason?.changed)return null;
 return{fromBranch:autoBranch,toBranch:finalBranch,reasonId:reason.reasonId,reason:reason.reasonLabel,otherReason:reason.otherText||'',details:reason.reasonText,by:currentUserLabel(),byRole:currentRole(),at};
}
function applyOrderFields(target,p,z,when,route,finalBranch,overrideReason){
 target.address=JSON.parse(JSON.stringify(state.address));target.items=JSON.parse(JSON.stringify(state.cart));target.generalNotes=$('generalNotes').value.trim();target.zoneId=z.id;target.primaryBranch=z.branch;target.autoBranch=route.branch;target.branch=finalBranch;target.deviceHealthAware=true;target.rerouteReason=route.rerouted?route.reason:'';target.overrideReason=overrideReason?.changed?overrideReason.reasonText:'';target.branchOverride=buildBranchOverrideRecord(route.branch,finalBranch,overrideReason);target.deliveryFee=p.fee;target.subtotal=p.sub;target.discount=0;target.discountType='none';target.manualDiscountPct=0;target.finalTotal=p.total;target.payment=$('payment').value;target.cashChange=target.payment==='Cash'?$('cashChange').value:'';target.deliveryWhen=when;target.scheduledAt=when==='later'?$('scheduledAt').value:null;const etaInfo=etaInfoForBranch(z,target.branch,when,target.scheduledAt);target.etaBase=etaInfo.base;target.branchDelayMinutes=etaInfo.delay;target.eta=etaInfo.total
}
async function queueOrderSubmission(kind,payload,replaces=null){
 if(!window.CCOrderSubmissions)throw new Error('PENDING_STORAGE_UNAVAILABLE');
 const order=payload.order||payload.snapshot;
 return window.CCOrderSubmissions.enqueue(kind,payload,{name:[order.firstName,order.lastName].filter(Boolean).join(' '),phone:order.phone||'',branch:order.branch||'',orderId:kind==='edit'?payload.orderId:null},replaces);
}
function submissionStorageError(error){return window.CCOrderSubmissions?.errorMessage(error)||dashboardText('تعذر حفظ الإرسال محلياً. مسودتك ما زالت مفتوحة؛ لا تغلق الصفحة.','Could not save the submission locally. Your draft is still open; do not close the page.');}
async function submitEditedOrderAtomic(order,snapshot,revision,changeMode,replaces=null,expectedContentVersion=state.editingOrderContentVersion||orderContentVersion(order)){
 const expectedStatus=String(order.status||'waiting');
 const idempotencyKey=String(revision?.eventId||revision?.id||'').trim();
 if(changeMode==='note')revision={...revision,note:branchNoteText(revision.changes)};
 return queueOrderSubmission('edit',{orderId:String(order.id),expectedStatus,expectedContentVersion,changeMode,snapshot,revision,idempotencyKey},replaces);
}
function beepAlert(){if(!state.soundEnabled)return;try{const C=window.AudioContext||window.webkitAudioContext,ctx=new C(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=880;gain.gain.value=.08;osc.connect(gain);gain.connect(ctx.destination);osc.start();setTimeout(()=>{osc.stop();ctx.close()},350)}catch(e){}}
function reviewFail(message,focusId=null){return setFlowValidation('reviewValidationMsg',message,focusId,'error')}
function sameOrderItemsForNote(current,saved){
 return current.length===saved.length&&current.every((line,index)=>{
  const draft=saved[index],lineId=String(line.id??''),draftId=String(draft.id??'');
  // Older order lines can gain a local ID when edited in the POS.
  return (!lineId||!draftId||lineId===draftId)&&line.sku===draft.sku&&line.name===draft.name&&
   Number(line.qty)===Number(draft.qty)&&Number(line.basePrice??line.unitPrice)===Number(draft.basePrice??draft.unitPrice)&&
   Number(line.unitPrice)===Number(draft.unitPrice)&&modifierSelectionSignature(line.modifiers)===modifierSelectionSignature(draft.modifiers);
 });
}
async function confirmAcceptedOrderEdit(order){
 const submissionAccountId=state.sessionUser?.id;
 clearFlowValidation('reviewValidationMsg');
 if(!state.cart.length)return reviewFail(dashboardText('يجب أن يحتوي الطلب على مادة واحدة على الأقل.','The order must contain at least one item.'),null);
 if(state.revisionSubmitInFlight)return;
 const changedAt=new Date().toISOString(),before=orderWithApprovedRevisionSnapshot(order);
 // Accepted orders are intentionally narrow: only items, quantities, modifiers,
 // item notes, and the general order note are submitted from the edit screen.
 let snapshot=revisionClone(before);
 snapshot.items=JSON.parse(JSON.stringify(state.cart));
 snapshot.generalNotes=String($('generalNotes').value||'').trim();
 const notesShareItems=sameOrderItemsForNote(before.items||[],snapshot.items);
 if(notesShareItems)snapshot=buildNoteOnlySnapshot(order,snapshot);
 const revision=buildRevisionRecord('accepted-order-edit',before,snapshot,changedAt);
 if(!revision.changes.length)return reviewFail(dashboardText('لم يتم اكتشاف أي تغييرات في الطلب.','No order changes were detected.'),null);
 const noteOnly=revision.changes.every(change=>['item-note','order-note'].includes(change.kind));
 const changeMode=noteOnly?'note':'revision',submitSnapshot=noteOnly&&!notesShareItems?buildNoteOnlySnapshot(order,snapshot):snapshot;
 const confirmBtn=$('confirmOrder'),oldText=confirmBtn?.textContent||'Confirm & Send';state.revisionSubmitInFlight=true;if(confirmBtn){confirmBtn.disabled=true;confirmBtn.textContent=dashboardText('جارٍ إرسال التعديل...','Sending Changes...')}
 let updated=null;
 try{updated=await submitEditedOrderAtomic(order,submitSnapshot,revision,changeMode,state.reopenedSubmissionId)}
 catch(e){return reviewFail(submissionStorageError(e),null)}
 finally{state.revisionSubmitInFlight=false;if(confirmBtn){confirmBtn.disabled=false;confirmBtn.textContent=oldText}}
 if(!updated||state.sessionUser?.id!==submissionAccountId)return;
 // The durable panel tracks server acknowledgement; do not claim it was sent yet.
 resetOrderEdit();state.cart=[];state.reviewAutoBranch=null;state.reviewSelectedBranch=null;state.reviewBranchManual=false;
 showPage('dashboard');renderDashboard();
}
async function confirmOrder(){
 if(state.confirmPageBusy)return;
 state.confirmPageBusy=true;
 const submissionAccountId=state.sessionUser?.id;
 try{
 if(state.editingOrderId){
   let current;
   try{current=await fetchCurrentOrderAtomic(state.editingOrderId)}catch(e){console.error(e);return reviewFail(dashboardText('تعذر التحقق من أحدث نسخة للطلب. مسودتك محفوظة؛ حاول مرة أخرى.','Could not verify the latest order. Your draft is preserved; please try again.'),null)}
   if(state.sessionUser?.id!==submissionAccountId)return;
   if(!current)return alert('Original order not found.');
   if(state.reopenedSubmissionId&&(current.status!=='accepted'||orderContentVersion(current)!==state.editingOrderContentVersion)){
     return reviewFail(savedEditVersionMessage(),null);
   }
   if(state.editingOrderBaseStatus==='waiting'&&current.status==='accepted'){
     if(orderContentVersion(current)!==state.editingOrderContentVersion)return reviewFail(dashboardText('تغيّرت مواد الطلب قبل قبول الفرع. راجع أحدث نسخة من الطلب. مسودتك ما زالت مفتوحة.','The order contents changed before the branch accepted it. Review the latest order. Your draft is still open.'),null);
     state.editingOrderBaseStatus='accepted';
    }
   const mode=orderRevisionMode(current);
   if(mode!=='full'){
    return reviewFail(dashboardText('تغيرت حالة الطلب أثناء التعديل. تم حفظ مسودتك؛ حدّث الطلب قبل المتابعة.','This order changed to '+String(current.status||'a locked status')+' while you were editing it. Your draft has been preserved; refresh the order before deciding what to do next.'),null);
   }
   if(current.status==='accepted'){setAcceptedOrderEditMode(true);return await confirmAcceptedOrderEdit(current)}
  }
 clearFlowValidation('reviewValidationMsg');
 const customerNames=validatePersonNames(state.customer?.firstName,state.customer?.lastName);if(!customerNames.ok)return reviewFail(customerNames.message,null);
 if(!state.cart.length)return reviewFail('Add at least one item before sending the order.',null);
 const z=bestZone(state.address);if(!z)return reviewFail('This area is not configured in Admin → Area Routing.',null);
 const when='now';
 const route=routeForZone(z,when,null);
 if(!route.branch)return reviewFail(route.reason||'No branch is available for this order.',null);

 state.reviewAutoBranch=route.branch;
 let finalBranch;
 if(state.reviewBranchManual){
  finalBranch=$('reviewBranch').value||state.reviewSelectedBranch||'';
 }else{
  finalBranch=route.branch;
  $('reviewBranch').value=route.branch;
 }
 if(!BRANCHES.includes(finalBranch))return reviewFail('Select a valid assigned branch.','reviewBranch');
 state.reviewSelectedBranch=finalBranch;
 state.reviewBranchManual=finalBranch!==route.branch;
 updateBranchOverrideReasonControls();

 const overrideReason=currentBranchOverrideReason(route.branch,finalBranch);
 if(!overrideReason.valid)return reviewFail(overrideReason.error,$('branchOverrideReasonSelect')?.value==='__other__'?'branchOverrideOther':'branchOverrideReasonSelect');

 const dt=when==='later'?$('scheduledAt').value:new Date();
 const finalDevice=branchDeviceInfo(finalBranch);if(!finalDevice.known)return reviewFail(finalDevice.status==='unavailable'?'Branch Device Status Unavailable. Try again before sending the order.':'Checking Branch Device. Wait a moment before sending the order.','reviewBranch');if(finalDevice.offline)return reviewFail('Selected Branch Device is OFFLINE. Choose another available branch.','reviewBranch');
 if(branchAreaOverride(z,finalBranch).closed)return reviewFail('Selected branch has closed this delivery area. Choose another available branch.','reviewBranch');
 if(!isBranchOpenAt(finalBranch,dt))return reviewFail('Selected branch is closed at that delivery time.','reviewBranch');
 if(finalBranch===route.primary){
  if(state.editingOrderId){const original=orders().find(x=>x.id===state.editingOrderId);if(original?.branch)finalBranch=original.branch}
 const bi=branchBusyInfo(finalBranch);
  if((when==='now'||orderDueNow({deliveryWhen:when,scheduledAt:$('scheduledAt').value,eta:z.eta}))&&bi.busy)
   return reviewFail('Selected branch is busy. Use the automatically assigned fallback branch or another available branch.','reviewBranch');
 }
 const soldOut=state.cart.filter(line=>{const item=MENU.find(i=>i.sku===line.sku);return item&&!itemAvailable(item,finalBranch)});
 if(soldOut.length)return reviewFail('These items are sold out at '+finalBranch+': '+soldOut.map(x=>x.name).join(', '),null);
 const p=pricing();

  if(state.editingOrderId){
   const all=orders(),o=all.find(x=>x.id===state.editingOrderId);
   if(!o)return alert('Original order not found.');
   if(orderRevisionMode(o)!=='full'){
    return reviewFail(orderRevisionLockMessage(o),null);
   }
   if(state.revisionSubmitInFlight)return;
   const changedAt=new Date().toISOString(),before=orderWithApprovedRevisionSnapshot(o),snapshot=JSON.parse(JSON.stringify(before));
   applyOrderFields(snapshot,p,z,when,route,finalBranch,overrideReason);
   snapshot.revision=null;snapshot.revisionAck=false;delete snapshot.revisionAckAt;delete snapshot.noteNotice;
   const revision=buildRevisionRecord('full-edit',before,snapshot,changedAt);
   if(!revision.changes.length)return reviewFail(dashboardText('لم يتم اكتشاف أي تغييرات في الطلب.','No order changes were detected.'),null);
   const noteOnly=o.status==='accepted'&&revision.changes.every(change=>['item-note','order-note'].includes(change.kind));
   const changeMode=o.status==='waiting'?'waiting':noteOnly?'note':'revision';
   const submitSnapshot=noteOnly?buildNoteOnlySnapshot(o,snapshot):snapshot;
   const confirmBtn=$('confirmOrder'),oldText=confirmBtn?.textContent||'Confirm & Send';state.revisionSubmitInFlight=true;if(confirmBtn){confirmBtn.disabled=true;confirmBtn.textContent='Sending Changes...'}
   let updated=null;
   try{updated=await submitEditedOrderAtomic(o,submitSnapshot,revision,changeMode)}
   catch(e){reviewFail(submissionStorageError(e),null)}
   finally{state.revisionSubmitInFlight=false;if(confirmBtn){confirmBtn.disabled=false;confirmBtn.textContent=oldText}}
   if(!updated||state.sessionUser?.id!==submissionAccountId)return;
   // Queued locally; the panel owns server confirmation and any later conflict.
   resetOrderEdit();state.cart=[];state.reviewAutoBranch=null;state.reviewSelectedBranch=null;state.reviewBranchManual=false;
   showPage('dashboard');renderDashboard();return;
 }

 if(state.orderSubmitInFlight)return;
 const requestId=crypto.randomUUID();
 state.orderSubmitRequestId=requestId;state.orderSubmitInFlight=true;
 const confirmBtn=$('confirmOrder'),oldConfirmText=confirmBtn.textContent;confirmBtn.disabled=true;confirmBtn.textContent='Sending Order…';
 const createdAt=new Date().toISOString(),etaNow=etaInfoForBranch(z,finalBranch,when,when==='later'?$('scheduledAt').value:null);
 const branchOverride=buildBranchOverrideRecord(route.branch,finalBranch,overrideReason,createdAt);
 const statusHistory=overrideReason.changed?[
  {status:'waiting',at:createdAt,by:currentUserLabel()},
  {status:`manual branch override ${route.branch} → ${finalBranch}: ${overrideReason.reasonText}`,at:createdAt,by:currentUserLabel()}
 ]:[];
 const draft={
  phone:state.customer.phone,firstName:state.customer.firstName,lastName:state.customer.lastName,
  address:JSON.parse(JSON.stringify(state.address)),items:JSON.parse(JSON.stringify(state.cart)),
  customerFlags:{vip:state.customer.vip,blacklist:state.customer.blacklist,blacklistReason:state.customer.blacklistReason},
  customerNotes:state.customer.notes,generalNotes:$('generalNotes').value.trim(),
  zoneId:z.id,primaryBranch:z.branch,autoBranch:route.branch,branch:finalBranch,deviceHealthAware:true,
  rerouteReason:route.rerouted?route.reason:'',rerouteHistory:route.rerouted?[{from:z.branch,to:route.branch,at:createdAt,reason:route.reason}]:[],
  overrideReason:overrideReason.changed?overrideReason.reasonText:'',branchOverride,
  deliveryFee:p.fee,subtotal:p.sub,discount:0,discountType:'none',manualDiscountPct:0,finalTotal:p.total,
  payment:$('payment').value,cashChange:$('payment').value==='Cash'?$('cashChange').value:'',
  deliveryWhen:when,scheduledAt:when==='later'?$('scheduledAt').value:null,
  etaBase:Math.max(0,Number(z.eta||45)),branchDelayMinutes:etaNow.delay,eta:etaNow.total,createdAt,
  branchReceivedAt:when==='later'?new Date(Math.max(Date.now(),new Date($('scheduledAt').value).getTime()-etaNow.total*60000)).toISOString():createdAt,
   contentVersion:1,statusHistory
 };
 let queued=false;
 try{
  await queueOrderSubmission('create',{clientRequestId:requestId,order:draft});
  queued=true;
 }catch(e){
  reviewFail(submissionStorageError(e),null);
 }finally{
  state.orderSubmitRequestId=null;state.orderSubmitInFlight=false;confirmBtn.disabled=false;confirmBtn.textContent=oldConfirmText||'Confirm & Send';
 }
 if(queued&&state.sessionUser?.id===submissionAccountId){
  state.cart=[];state.reviewAutoBranch=null;state.reviewSelectedBranch=null;state.reviewBranchManual=false;
  // Local persistence, not network latency, controls when the agent can move on.
  renderCart();showPage('dashboard');renderDashboard();
 }
 }finally{state.confirmPageBusy=false;}
}
function renderLiveOrders(){const list=orders().slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));$('liveOrders').innerHTML=list.length?list.map(o=>orderCard(o,true)).join(''):'<div class="card">No orders yet.</div>';bindOrderActions($('liveOrders'));updateOrderTimers()}
function revisionSummaryHtml(revision){const rows=Array.isArray(revision?.summary)&&revision.summary.length?revision.summary:[revision?.note||'Order changed'];return rows.map(x=>escapeHtml(trText(x))).join('<br>')}
function canCancelOrder(o){const role=currentRole();if(role==='Admin')return['waiting','accepted','dispatched'].includes(o?.status);return role==='Call Center Agent'&&['waiting','accepted'].includes(o?.status)}
function orderCard(o,call=false){const age=(Date.now()-new Date(o.createdAt))/1000,missed=o.status==='waiting'&&orderDueNow(o)&&age>120;const revMode=orderRevisionMode(o);const revisionButton=!call?'':revMode==='full'?`<button data-act="edit">${dashboardText('تعديل الطلب','Edit / Revise')}</button>`:revMode==='text'?`<button data-act="edit">${dashboardText('إرسال تعديل نصي','Send Text Revision')}</button>`:'';const revisionStatus=o.revisionAck?dashboardText('تم تأكيد الاستلام','ACKNOWLEDGED'):dashboardText('بانتظار تأكيد الاستلام','PENDING ACK');return `<div class="order-card operational-order-card ${missed?'missed':''}" data-order="${o.id}">${orderOperationalMeta(o)}${o.rerouteReason?`<div class="order-secondary-line">↪ ${escapeHtml(o.rerouteReason)}</div>`:''}${missed?`<div class="order-warning">${dashboardText('لم يُقبل منذ أكثر من دقيقتين','NOT ACCEPTED FOR MORE THAN 2 MINUTES')}</div>`:''}${o.revision?`<div class="revision"><b>${dashboardText('التعديل','Revision')} ${revisionStatus}:</b><br>${revisionSummaryHtml(o.revision)}</div>`:''}${o.noteNotice?`<div class="revision"><b>${dashboardText('أُرسلت الملاحظة إلى الفرع:','NOTE SENT TO BRANCH:')}</b><br>${escapeHtml(o.noteNotice.text||'')}</div>`:''}<div class="order-actions">${call?`${revisionButton}${canCancelOrder(o)?`<button data-act="cancel">${dashboardText('إلغاء','Cancel')}</button>`:''}<button data-act="audit">${dashboardText('سجل الطلب','Order History')}</button>`:''}</div></div>`}
function bindOrderActions(root){root.querySelectorAll('.order-card').forEach(card=>card.querySelectorAll('[data-act]').forEach(b=>b.addEventListener('click',()=>openOrderAction(card.dataset.order,b.dataset.act))))}
function openOrderAction(id,act){
 const o=findKnownOrder(id);
 if(!o)return;

 if(act==='edit'){
  const mode=orderRevisionMode(o);
  if(mode==='locked')return alert(orderRevisionLockMessage(o));

  $('actionModal').classList.remove('hidden');
  $('actionTitle').textContent=dashboardText('تعديل الطلب','Edit / Revision');

  if(mode==='full'){
   $('actionBody').innerHTML=`
    <p>${o.status==='waiting'?dashboardText('افتح الطلب في قائمة البيع لتعديله قبل القبول. سيقبل الفرع ويطبع آخر نسخة محفوظة فقط.','Open the order in POS to update it before acceptance. The branch will accept and print only the latest saved version.'):dashboardText('افتح الطلب في قائمة البيع لإضافة المواد أو حذفها أو تعديل الكمية والإضافات والملاحظات. التعديلات الكاملة تحتاج موافقة الفرع، وتعديل الملاحظات فقط يحتاج تأكيد الاطلاع.','Open the order in POS to add, remove, or change items, modifiers, quantities, and notes. Full changes require branch approval; notes-only changes require acknowledgement.')}</p>
    <button id="openEditPos" class="primary full">${dashboardText('فتح الطلب في قائمة البيع','Open Order in POS')}</button>
    <label>${dashboardText('ملاحظة سريعة','Quick Note')}</label>
    <textarea id="revisionNote" placeholder="${dashboardText('مثال: ملاحظة للسائق أو تعليمات قصيرة...','Example: driver note or small instruction...')}"></textarea>
    <button id="doRevision" class="secondary full">${dashboardText('إرسال الملاحظة','Send Note')}</button>`;
   $('openEditPos').onclick=()=>loadOrderForEdit(id);
   $('doRevision').onclick=()=>reviseOrder(id);
  }else{
   $('actionBody').innerHTML=`
    <p>${dashboardText('وافق الفرع على هذا الطلب بالفعل. تم إيقاف التعديل الكامل، ويمكن إرسال تعديل نصي فقط.','This order has already been accepted by the branch. Full POS editing is locked. Only a text revision can be sent.')}</p>
    <label>${dashboardText('تعديل نصي','Text Revision')}</label>
    <textarea id="revisionNote" placeholder="${dashboardText('اكتب التعديل بوضوح للفرع...','Describe the revision clearly for the branch...')}"></textarea>
    <button id="doRevision" class="primary full">${dashboardText('إرسال تعديل نصي','Send Text Revision')}</button>`;
   $('doRevision').onclick=()=>reviseOrder(id);
  }
  return;
 }

 $('actionModal').classList.remove('hidden');
 $('actionTitle').textContent=act==='cancel'?'Cancel Order':'Order History';

 if(act==='cancel'){
  if(!canCancelOrder(o))return alert('You do not have permission to cancel this order at its current stage.');
  $('actionBody').innerHTML=`<label>Cancellation Reason *</label><select id="cancelReason"><option value="">Select reason...</option><option>Customer cancelled</option><option>Duplicate order</option><option>Branch unavailable</option><option>Item unavailable</option><option>Wrong address</option><option>Prank order</option><option>Management decision</option></select><label>Details</label><textarea id="cancelDetails" placeholder="Add useful details for the branch and audit history."></textarea><button id="doCancel" class="primary full">Cancel Order</button>`;
  $('doCancel').onclick=()=>cancelOrder(id);
 }else{
  const history=Array.isArray(o.statusHistory)?o.statusHistory:[];
  $('actionBody').innerHTML=history.map(h=>`${escapeHtml(new Date(h?.at).toLocaleString(uiLocale()))} &mdash; ${escapeHtml(h?.by||'')}: ${escapeHtml(h?.status||'')}`).join('<br>');
 }
}
async function cancelOrder(id){const o=findKnownOrder(id);if(!o)return;if(!canCancelOrder(o))return alert('You do not have permission to cancel this order at its current stage.');const reason=String($('cancelReason')?.value||'').trim(),details=String($('cancelDetails')?.value||'').trim();if(!reason)return alert('Select a cancellation reason.');const btn=$('doCancel'),oldText=btn?.textContent||'Cancel Order';if(btn){btn.disabled=true;btn.textContent='Cancelling...'}try{const body=await performOrderAction(o,'cancel',{reason,details});if(!body.order)throw new Error('Server did not return the cancelled order.');if(body.changed)audit('Order cancelled',`${reason}${details?' · '+details:''}`,body.order.orderNo);$('actionModal').classList.add('hidden');renderLiveOrders();renderDashboard();renderBranch()}catch(e){console.error(e);if(!e?.currentOrder)await livePoll();alert(e?.message||'Could not cancel the order.')}finally{if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent=oldText}}}
async function reviseOrder(id){
 if(state.revisionSubmitInFlight)return;
 const displayed=findKnownOrder(id),session=liveToken;
 if(!displayed)return;
 if(orderRevisionMode(displayed)==='locked')return alert(orderRevisionLockMessage(displayed));
 const note=$('revisionNote').value.trim();
 if(!note)return alert('Describe the change.');
 const btn=$('doRevision'),oldText=btn?.textContent||'Send Text Revision';state.revisionSubmitInFlight=true;if(btn){btn.disabled=true;btn.textContent='Sending...'}
 try{
  const order=await fetchCurrentOrderAtomic(id);
  if(liveToken!==session||!btn?.isConnected)return;
  if(orderRevisionMode(order)==='locked')return alert(orderRevisionLockMessage(order));
  const version=orderContentVersion(order);
  if(version!==orderContentVersion(displayed))return alert(dashboardText('تم تحديث الطلب. ملاحظتك ما زالت مفتوحة. راجع أحدث نسخة قبل إعادة الإرسال.','The order changed. Your note is still open. Review the latest order before sending it.'));
  const before=orderWithApprovedRevisionSnapshot(order),snapshot=revisionClone(before);
  snapshot.generalNotes=[snapshot.generalNotes,note].filter(Boolean).join(' | ');
  snapshot.revision=null;snapshot.revisionAck=false;delete snapshot.revisionAckAt;delete snapshot.noteNotice;
  const revision=buildRevisionRecord('text-note',before,snapshot);
  const changeMode=order.status==='waiting'?'waiting':'note',submitted=changeMode==='note'?buildNoteOnlySnapshot(order,snapshot):snapshot;
  const queued=await submitEditedOrderAtomic(order,submitted,revision,changeMode,null,version);
  if(!queued||liveToken!==session||!btn.isConnected)return;
  audit('Order note queued for sending',note,order.orderNo);
  $('actionModal').classList.add('hidden');renderLiveOrders();renderDashboard();renderBranch();
 }catch(e){
  if(liveToken===session&&btn?.isConnected)alert(dashboardText('تعذر إرسال الملاحظة الآن. ملاحظتك ما زالت مفتوحة؛ حاول مرة أخرى.','Could not send the note. It is still open. Please try again.'));
 }
 finally{state.revisionSubmitInFlight=false;if(btn&&document.body.contains(btn)){btn.disabled=false;btn.textContent=oldText}}
}
function orderDueNow(o,now=Date.now()){return o.deliveryWhen!=='later'||bookedDeliveryTime(o.scheduledAt)-now<=Math.max(15,Number(o.eta||45))*60000;}
function orderHistoryHasPrefix(o,prefix){return(o?.statusHistory||[]).some(h=>String(h?.status||'').toLowerCase().startsWith(String(prefix||'').toLowerCase()))}
function pendingOrderNote(o){const id=String(o?.noteNotice?.id||o?.noteNotice?.at||'').trim();return id&&!orderHistoryHasPrefix(o,'note acknowledged:'+id)}
function pendingCancellationNotice(o){return o?.status==='cancelled'&&o?.cancelNoticeAt&&!orderHistoryHasPrefix(o,'cancellation notification acknowledged')}
function renderBranch(){renderBranchLoadBar();const locked=currentRole()==='Branch Manager';$('branchScreenSelect').disabled=true;if(locked)$('branchScreenSelect').value=assignedBranch();$('branchLockText').textContent=locked?'Signed in as '+currentUserLabel()+' · '+assignedBranch()+'. This account is locked to its assigned branch.':'Branch Manager access requires login.';$('branchSessionBadge').textContent=locked?assignedBranch():'';if(state.branchTab==='availability')return renderAvailability();const branch=$('branchScreenSelect').value||assignedBranch(),filtered=orders().filter(o=>o.branch===branch&&(!['cancelled','delivered','failed'].includes(o.status)||pendingCancellationNotice(o)));const queueHead=IS_ANDROID_CLIENT?`<div class="android-queue-head"><div><span>ACTIVE QUEUE</span><b>${filtered.length} ${filtered.length===1?'ORDER':'ORDERS'}</b></div><small>Tap any card for full details</small></div>`:'';$('branchContent').innerHTML=`${queueHead}<div class="branch-grid">${filtered.length?filtered.map(o=>branchOrderCard(o)).join(''):'<div class="card android-empty-queue"><b>No orders right now</b><span>New orders will appear here automatically.</span></div>'}</div>`;bindBranchActions();updateOrderTimers()}
function branchOrderCard(o){
 const receivedAt=orderReceivedAt(o),missed=o.status==='waiting'&&orderDueNow(o)&&Date.now()-new Date(receivedAt)>120000;
 const deliveryText=o.deliveryWhen==='later'?(dashboardIsArabic()?`طلب مجدول قديم · ${escapeHtml(o.scheduledAt||'')}`:`Legacy scheduled order · ${escapeHtml(o.scheduledAt||'')}`):dashboardText('توصيل الآن','Delivery Now');
 const etaText=dashboardIsArabic()?`الوقت المتوقع ${escapeHtml(o.eta||'?')} دقيقة${o.branchDelayMinutes?` · تأخير ${o.branchDelayMinutes} دقيقة`:''}`:`ETA ${escapeHtml(o.eta||'?')} min${o.branchDelayMinutes?` · +${o.branchDelayMinutes} min delay`:''}`;
 const receivedText=dashboardIsArabic()?`تم الاستلام ${escapeHtml(formatReceivedTime(receivedAt))}`:`Received ${escapeHtml(formatReceivedTime(receivedAt))}`;
 const revisionBlock=o.revision&&!o.revisionAck?`<div class="revision"><b>${dashboardText('التعديل يحتاج موافقة:','REVISION REQUIRES APPROVAL:')}</b><br>${revisionSummaryHtml(o.revision)}<br><button data-bact="ack">${dashboardText('الموافقة على التعديل والطباعة','Approve Revision & Print')}</button><button data-bact="rejectRevision" class="danger-button">${dashboardText('رفض التعديل','Reject Modification')}</button></div>`:'';
 const noteBlock=pendingOrderNote(o)?`<div class="revision"><b>${dashboardText('ملاحظة طلب — يلزم تأكيد الاستلام:','ORDER NOTE — ACKNOWLEDGEMENT REQUIRED:')}</b><br>${escapeHtml(o.noteNotice.text||'')}<br><button data-bact="ackNote">${dashboardText('تأكيد استلام الملاحظة','Acknowledge Note')}</button></div>`:'';
 const cancelBlock=pendingCancellationNotice(o)?`<div class="revision critical"><b>${dashboardText('أُلغي الطلب — يلزم تأكيد الاستلام:','ORDER CANCELLED — ACKNOWLEDGEMENT REQUIRED:')}</b><br>${escapeHtml(o.cancelReason||'')}${o.cancelDetails?'<br>'+escapeHtml(o.cancelDetails):''}<br><button data-bact="ackCancel">${dashboardText('تأكيد استلام الإلغاء','Acknowledge Cancellation')}</button></div>`:'';
 return `<div class="order-card operational-order-card branch-operational-card ${IS_ANDROID_CLIENT?'android-branch-order-card ':''}${missed?'missed':''}" data-order="${o.id}">${orderOperationalMeta(o)}<div class="branch-order-context"><span>${deliveryText}</span><span>${etaText}</span><span>${receivedText}</span></div>${revisionBlock}${noteBlock}${cancelBlock}<div class="branch-items-preview">${(o.items||[]).map(i=>`${escapeHtml(i.qty)}× ${escapeHtml(i.name)}`).join('<br>')}</div><div class="order-actions branch-primary-actions">${branchButtons(o)}</div></div>`
}
function branchButtons(o){
 let html='';
 if(pendingBranchEvent(o))return html;
 if(o.status==='waiting')html+=`<button data-bact="accept">${dashboardText('قبول وطباعة','Accept & Print')}</button><button data-bact="reject" class="danger-button">${dashboardText('رفض الطلب','Reject Order')}</button>`;
 else if(o.status==='accepted')html+=`<button data-bact="dispatch">${dashboardText('خرج للتوصيل','Mark Dispatched')}</button>`;
 else if(o.status==='dispatched')html+=`<button data-bact="deliver">${dashboardText('تم التوصيل','Mark Delivered')}</button><button data-bact="fail">${dashboardText('تعذر التوصيل','Failed Delivery')}</button>`;
 if(o.status==='accepted')html+=`<button data-bact="print">${dashboardText('طباعة مرة أخرى','Print Again')}</button>`;
 return html;
}
function bindBranchActions(){$('branchContent').querySelectorAll('.order-card').forEach(c=>{c.classList.add('clickable-order');c.addEventListener('click',e=>{if(e.target.closest('[data-bact],button,a,input,select,textarea,label'))return;window.CC_OPEN_ORDER_DETAILS?.(c.dataset.order)});c.querySelectorAll('[data-bact]').forEach(b=>b.addEventListener('click',async e=>{e.stopPropagation();if(b.disabled)return;b.disabled=true;try{await branchAction(c.dataset.order,b.dataset.bact)}finally{if(document.body.contains(b))b.disabled=false}}))})}
async function branchAction(id,act){
 const all=orders(),o=all.find(x=>String(x.id)===String(id));
 if(!o)return;
 state.branchActionInFlight=state.branchActionInFlight||{};
 if(state.branchActionInFlight[String(id)]&&act!=='print')return;
 const transitions={accept:['accepted','accept'],dispatch:['dispatched','dispatch'],deliver:['delivered','deliver']};
 if(act==='print')return printMain(o);
 if(act==='reject'){
  if(o.status!=='waiting'){await livePoll();return alert('Only a new order waiting for acceptance can be rejected.')}
  const reasons=activeOutcomeReasons('order-rejections');if(!reasons.length)return alert('No active order rejection reason is configured. Ask an administrator to add one.');
  $('actionModal').classList.remove('hidden');$('actionTitle').textContent=dashboardText('رفض الطلب','Reject Order');
  $('actionBody').innerHTML=`<label>${escapeHtml(dashboardText('سبب الرفض','Rejection reason'))}</label><select id="orderRejectionReason"><option value="">${escapeHtml(dashboardText('اختر السبب...','Select reason...'))}</option>${outcomeReasonOptionsHtml('order-rejections')}</select><button id="doRejectOrder" class="primary full">${escapeHtml(dashboardText('تأكيد الرفض','Confirm Rejection'))}</button>`;
  $('doRejectOrder').onclick=async()=>{const reasonId=String($('orderRejectionReason').value||''),item=reasons.find(x=>String(x.id)===reasonId);if(!item)return alert(dashboardText('اختر سبب الرفض.','Select a rejection reason.'));const reason=outcomeReasonLabel(item),btn=$('doRejectOrder');btn.disabled=true;btn.textContent=dashboardText('جارٍ الحفظ...','Saving...');try{const body=await performOrderAction(o,'reject',{reasonId,reason,details:''});if(!body.order)throw new Error('Server did not return the updated order.');if(body.changed)audit('Order rejected',reason,body.order.orderNo);$('actionModal').classList.add('hidden');renderBranch();renderLiveOrders();renderDashboard()}catch(e){console.error(e);if(!e?.currentOrder)await livePoll();alert(e?.message||'Could not reject order.')}finally{if(document.body.contains(btn)){btn.disabled=false;btn.textContent=dashboardText('تأكيد الرفض','Confirm Rejection')}}};return;
 }
 if(act==='ackNote'||act==='ackCancel'){
  const eventKind=act==='ackNote'?'note':'cancel',eventId=eventKind==='note'?String(o.noteNotice?.id||o.noteNotice?.at||''):String(o.cancelNoticeAt||'');if(!eventId)return alert('This notice has no event ID. Refresh the order and try again.');state.branchActionInFlight[String(id)]=true;try{const{r,body}=await orderFetch('acknowledge',{method:'POST',body:JSON.stringify({orderId:String(o.id),eventKind,eventId,branch:o.branch})});if(!r.ok)throw new Error(body?.error||'Acknowledgement did not reach the server.');if(!body.order)throw new Error('Server did not return the acknowledged order.');applyAtomicOrder(body.order,body.updatedAt);audit(eventKind==='note'?'Order note acknowledged':'Cancellation acknowledged','',body.order.orderNo);renderBranch()}catch(e){console.error(e);await livePoll();alert(e?.message||'Could not acknowledge the notice.')}finally{delete state.branchActionInFlight[String(id)]}return;
 }
 if(act==='rejectRevision'){
  if(o.status!=='accepted'||!orderHasPendingRevision(o)){await livePoll();return alert(dashboardText('لا يوجد تعديل بانتظار الرفض.','There is no pending modification to reject.'))}
  const reasons=activeOutcomeReasons('modification-rejections');if(!reasons.length)return alert(dashboardText('لا يوجد سبب فعّال لرفض التعديل. اطلب من المسؤول إضافة سبب.','No active modification rejection reason is configured. Ask an administrator to add one.'));
  $('actionModal').classList.remove('hidden');$('actionTitle').textContent=dashboardText('رفض التعديل','Reject Modification');
  $('actionBody').innerHTML=`<label>${escapeHtml(dashboardText('سبب رفض التعديل','Modification rejection reason'))}</label><select id="modificationRejectionReason"><option value="">${escapeHtml(dashboardText('اختر السبب...','Select reason...'))}</option>${outcomeReasonOptionsHtml('modification-rejections')}</select><button id="doRejectModification" class="primary full">${escapeHtml(dashboardText('تأكيد رفض التعديل','Confirm Modification Rejection'))}</button>`;
  $('doRejectModification').onclick=async()=>{const reasonId=String($('modificationRejectionReason').value||''),item=reasons.find(x=>String(x.id)===reasonId);if(!item)return alert(dashboardText('اختر سبب رفض التعديل.','Select a modification rejection reason.'));const reason=outcomeReasonLabel(item),eventId=String(o.revision?.eventId||o.revision?.id||o.revision?.at||'').trim(),btn=$('doRejectModification');if(!eventId)return alert(dashboardText('معرّف التعديل مفقود. حدّث الطلب وحاول مرة أخرى.','The modification ID is missing. Refresh the order and try again.'));btn.disabled=true;btn.textContent=dashboardText('جارٍ الحفظ...','Saving...');state.branchActionInFlight[String(id)]=true;try{const{r,body}=await orderFetch('acknowledge',{method:'POST',body:JSON.stringify({orderId:String(o.id),eventKind:'revision',eventId,decision:'reject',reasonId,reason,branch:o.branch})});if(!r.ok)throw new Error(body?.error||dashboardText('لم يصل رفض التعديل إلى الخادم.','Modification rejection did not reach the server.'));if(!body.order)throw new Error(dashboardText('لم يُرجع الخادم الطلب المحدث.','Server did not return the updated order.'));applyAtomicOrder(body.order,body.updatedAt);audit('Modification rejected',reason,body.order.orderNo);$('actionModal').classList.add('hidden');renderBranch();renderLiveOrders();renderDashboard()}catch(e){console.error(e);if(!e?.currentOrder)await livePoll();alert(e?.message||dashboardText('تعذر رفض التعديل.','Could not reject the modification.'))}finally{delete state.branchActionInFlight[String(id)];if(document.body.contains(btn)){btn.disabled=false;btn.textContent=dashboardText('تأكيد رفض التعديل','Confirm Modification Rejection')}}};return;
 }
 if(act==='fail'){
  if(o.status!=='dispatched'){await livePoll();return alert('Only a dispatched order can be marked as failed delivery.')}
  const reasons=activeOutcomeReasons('failed-deliveries');if(!reasons.length)return alert('No active failed-delivery reason is configured. Ask an administrator to add one.');$('actionModal').classList.remove('hidden');$('actionTitle').textContent=dashboardText('تعذر التوصيل','Failed Delivery');
  $('actionBody').innerHTML=`<label>${escapeHtml(dashboardText('سبب تعذر التوصيل','Failed-delivery reason'))}</label><select id="failedReason"><option value="">${escapeHtml(dashboardText('اختر السبب...','Select reason...'))}</option>${outcomeReasonOptionsHtml('failed-deliveries')}</select><button id="doFailedDelivery" class="primary full">${escapeHtml(dashboardText('تأكيد تعذر التوصيل','Confirm Failed Delivery'))}</button>`;
  $('doFailedDelivery').onclick=async()=>{const reasonId=String($('failedReason').value||''),item=reasons.find(x=>String(x.id)===reasonId);if(!item)return alert(dashboardText('اختر سبب تعذر التوصيل.','Select a failed-delivery reason.'));const reason=outcomeReasonLabel(item),btn=$('doFailedDelivery');btn.disabled=true;btn.textContent=dashboardText('جارٍ الحفظ...','Saving...');try{const body=await performOrderAction(o,'fail',{reasonId,reason,details:''});if(!body.order)throw new Error('Server did not return the updated order.');if(body.changed)audit('Failed delivery',reason,body.order.orderNo);$('actionModal').classList.add('hidden');renderBranch();renderLiveOrders();renderDashboard()}catch(e){console.error(e);if(!e?.currentOrder)await livePoll();alert(e?.message||'Could not mark failed delivery.')}finally{if(document.body.contains(btn)){btn.disabled=false;btn.textContent=dashboardText('تأكيد تعذر التوصيل','Confirm Failed Delivery')}}};return;
 }
 if(act==='ack'){
  state.branchActionInFlight[String(id)]=true;
  try{
   const eventId=String(o.revision?.eventId||o.revision?.id||o.revision?.at||'').trim();
   if(!eventId)throw new Error('This revision has no event ID. Refresh the order before approving it.');
   const{r,body}=await orderFetch('acknowledge',{method:'POST',body:JSON.stringify({orderId:String(o.id),eventKind:'revision',eventId,decision:'approve',branch:o.branch})});
   if(!r.ok)throw new Error(body?.error||'Revision acknowledgement did not reach the server.');
   const updated=body.order;if(!updated)throw new Error('Server did not return the acknowledged order.');
   applyAtomicOrder(updated,body.updatedAt);
   audit('Revision acknowledged',updated.revision?.note||'',updated.orderNo);renderBranch();
  }catch(e){
   console.error(e);
   await livePoll();
   alert(e?.message||'Could not acknowledge revision.');
  }
  finally{delete state.branchActionInFlight[String(id)]}
  return;
 }
 const transition=transitions[act];if(!transition)return;
 const[newStatus,action]=transition;
 state.branchActionInFlight[String(id)]=true;
 try{
  const body=await performOrderAction(o,action);
  const updated=body.order;if(!updated)throw new Error('Server did not return the updated order.');
  if(body.changed)audit('Order status',newStatus,updated.orderNo);
 }catch(e){
  console.error(e);alert((e?.message||'Could not update order status.')+'\n\nThe latest order state is now shown.');if(!e?.currentOrder)await livePoll();
 }finally{
  delete state.branchActionInFlight[String(id)];
  renderBranch();renderLiveOrders();renderDashboard();
 }
}
function normalizedReceiptText(value){return String(value||'').trim().replace(/\s+/g,' ').toLowerCase()}
function revisionReceiptText(order,receiptOrder){
 const revision=order?.revision;if(!revision)return'';
 if(Object.prototype.hasOwnProperty.call(revision,'receiptText'))return String(revision.receiptText||'').trim();
 const text=String(revision.note||'').trim();if(!text)return'';
 const generalSegments=String(receiptOrder?.generalNotes||'').split(/\s*\|\s*|\r?\n/);
 const rendered=[receiptOrder?.generalNotes,...generalSegments,...((receiptOrder?.items||[]).map(i=>i?.note))].map(normalizedReceiptText).filter(Boolean);
 return rendered.includes(normalizedReceiptText(text))?'':text;
}
function ticketText(order,isRevision=false){
 const o=orderWithApprovedRevisionSnapshot(order),revisionText=revisionReceiptText(order,o);
 const lines=[];
 lines.push('CITY CENTER');
 if(isRevision)lines.push('*** UPDATED ORDER / REVISION ***');
 lines.push('ORDER #'+o.orderNo,'Branch: '+o.branch,o.deliveryWhen==='later'?'Scheduled: '+o.scheduledAt:'Delivery Now','ETA: '+o.eta+' min'+(o.branchDelayMinutes?' (+'+o.branchDelayMinutes+' delay)':''),'--------------------------------');
 for(const i of o.items){
  lines.push(i.qty+' x '+i.name);
  for(const m of i.modifiers||[])lines.push('  - '+modifierDisplayLabel(m));
  if(i.note)lines.push('  Note: '+i.note);
 }
 lines.push('--------------------------------','Subtotal: '+money(o.subtotal),'Delivery: '+money(o.deliveryFee));
 lines.push('TOTAL: '+money(o.finalTotal),'Payment: '+o.payment);
 if(o.cashChange)lines.push('Change for: '+money(o.cashChange));
 lines.push('--------------------------------');
 lines.push(o.firstName+' '+o.lastName+(o.customerFlags?.vip?'  VIP':''),o.phone,'Baghdad, '+o.address.area+', '+o.address.street,o.address.details||'');
 if(o.generalNotes)lines.push('Order note: '+o.generalNotes);
 if(revisionText)lines.push('Revision: '+revisionText);
 lines.push('','','');
 return lines.join('\n');
}
function printMain(order,isRevision=false){
 const o=orderWithApprovedRevisionSnapshot(order),revisionText=revisionReceiptText(order,o);
 const bridge=androidBridge();
 if(bridge?.printText){
  try{bridge.printText(ticketText(order,isRevision));return}catch(e){console.error('Android print failed',e)}
 }
 const itemHtml=(o.items||[]).map(i=>{
  const modifiers=(i.modifiers||[]).map(m=>'<span class="receipt-modifier">- '+escapeHtml(modifierDisplayLabel(m))+'</span>').join('');
  return `${escapeHtml(i.qty)} × ${escapeHtml(i.name)}<br>${modifiers}${i.note?'<br>Note: '+escapeHtml(i.note):''}<br>`;
 }).join('<br>');
 const address=o.address||{};
 $('printTicket').innerHTML=`<div><h2>CITY CENTER</h2>${isRevision?'<h2>*** UPDATED ORDER / REVISION ***</h2>':''}<b>ORDER #${escapeHtml(o.orderNo)}</b><br>Branch: ${escapeHtml(o.branch)}<br>${o.deliveryWhen==='later'?'Legacy scheduled: '+escapeHtml(o.scheduledAt):'Delivery Now'}<br>ETA: ${escapeHtml(o.eta)} min${o.branchDelayMinutes?' (includes +'+escapeHtml(o.branchDelayMinutes)+' min branch delay)':''}<hr>${itemHtml}<hr><b>Subtotal: ${escapeHtml(money(o.subtotal))}</b><br><b>Delivery: ${escapeHtml(money(o.deliveryFee))}</b><br><b>TOTAL: ${escapeHtml(money(o.finalTotal))}</b><br>Payment: ${escapeHtml(o.payment)}${o.cashChange?'<br>Change for: '+escapeHtml(money(o.cashChange)):''}<hr><b>${escapeHtml(o.firstName)} ${escapeHtml(o.lastName)}${o.customerFlags?.vip?' <span class="receipt-vip">VIP</span>':''}</b><br>${escapeHtml(o.phone)}<br>Baghdad, ${escapeHtml(address.area)}, ${escapeHtml(address.street)}<br>${escapeHtml(address.details)}${o.generalNotes?'<br><br>Order note: '+escapeHtml(o.generalNotes):''}${revisionText?'<br><br><b>Revision: '+escapeHtml(revisionText)+'</b>':''}</div>`;
 setTimeout(()=>window.print(),0);
}
function renderAvailability(){
 const branch=$('branchScreenSelect').value||assignedBranch();
 if(!CATEGORIES.includes(state.availabilityCategory))state.availabilityCategory=CATEGORIES[0];

 const q=(state.availabilitySearch||'').trim().toLowerCase();
 const filter=['all','available','unavailable'].includes(state.availabilityFilter)?state.availabilityFilter:'all';
 state.availabilityFilter=filter;
 let baseList=q
  ?MENU.filter(i=>i.name.toLowerCase().includes(q)||i.sku.toLowerCase().includes(q)||i.category.toLowerCase().includes(q))
  :MENU.filter(i=>i.category===state.availabilityCategory);
 const availableCount=baseList.filter(i=>itemAvailable(i,branch)).length;
 const unavailableCount=baseList.length-availableCount;
 let list=baseList.filter(i=>filter==='all'||(filter==='available'?itemAvailable(i,branch):!itemAvailable(i,branch)));
 list=list.slice().sort((a,b)=>itemLayout(a).pos-itemLayout(b).pos||a.name.localeCompare(b.name));

 $('branchContent').innerHTML=`
  <div class="branch-availability-head">
   <div>
    <h2>${escapeHtml(branch)} Item Availability</h2>
    <p>Same POS layout. Click an item to switch it between Available and Sold Out.</p>
   </div>
   <div class="availability-legend">
    <span><i class="availability-dot available"></i> Available</span>
    <span><i class="availability-dot sold"></i> Sold Out</span>
   </div>
  </div>

  <div class="branch-availability-pos">
   <aside class="categories">
    <div class="panel-title">Categories</div>
    <div id="availabilityCategoryList">
     ${CATEGORIES.map(c=>`<button class="category-btn ${c===state.availabilityCategory?'active':''}" data-av-cat="${encodeURIComponent(c)}">${escapeHtml(c)}</button>`).join('')}
    </div>
   </aside>

   <section class="products">
    <div class="search">
     <input id="availabilitySearch" placeholder="Search item, SKU or category..." value="${escapeHtml(state.availabilitySearch||'')}">
     <span>${list.length} items</span>
    </div>
    <div class="availability-filters" id="availabilityFilters">
     <button class="availability-filter-btn ${filter==='all'?'active':''}" data-av-filter="all">All Items <span>${baseList.length}</span></button>
     <button class="availability-filter-btn ${filter==='available'?'active':''}" data-av-filter="available">Available <span>${availableCount}</span></button>
     <button class="availability-filter-btn unavailable ${filter==='unavailable'?'active':''}" data-av-filter="unavailable">Unavailable <span>${unavailableCount}</span></button>
    </div>
    <div id="availabilityProductGrid" class="product-grid">
     ${list.length?list.map(i=>{
       const s=itemLayout(i),av=itemAvailable(i,branch);
       return `<button class="product-btn availability-product ${!av?'soldout':''}" data-av-sku="${escapeHtml(i.sku)}" style="background:${s.bg};color:${s.fg};font-size:${s.font}px">
         <span class="sku">${escapeHtml(i.sku)}</span>
         <span class="pname">${escapeHtml(i.name)}</span>
         <span class="price">${money(i.price)}</span>
         <span class="availability-status ${av?'available':'sold'}">${av?'AVAILABLE':'SOLD OUT'}</span>
       </button>`;
     }).join(''):`<div class="availability-empty">${filter==='unavailable'?'No unavailable items in this view.':filter==='available'?'No available items in this view.':'No items found.'}</div>`}
    </div>
   </section>
  </div>`;

 $('availabilityCategoryList').querySelectorAll('[data-av-cat]').forEach(btn=>btn.addEventListener('click',()=>{
  state.availabilityCategory=decodeURIComponent(btn.dataset.avCat);
  state.availabilitySearch='';
  renderAvailability();
 }));

 $('availabilityFilters').querySelectorAll('[data-av-filter]').forEach(btn=>btn.addEventListener('click',()=>{
  state.availabilityFilter=btn.dataset.avFilter||'all';
  renderAvailability();
 }));

 $('availabilitySearch').addEventListener('input',e=>{
  state.availabilitySearch=e.target.value;
  renderAvailability();
  requestAnimationFrame(()=>{
   const input=$('availabilitySearch');
   if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length);}
  });
 });

 $('availabilityProductGrid').querySelectorAll('[data-av-sku]').forEach(btn=>btn.addEventListener('click',()=>{
  const sku=btn.dataset.avSku;
  const item=MENU.find(i=>i.sku===sku);
  if(!item)return;
  const all=availability();
  all[branch]=all[branch]||{};
  const currentlyAvailable=all[branch][sku]!==false;
  all[branch][sku]=!currentlyAvailable;
  save('cc6_avail',all);
  audit('Availability changed',`${branch} ${sku} ${currentlyAvailable?'sold out':'available'}`);
  renderAvailability();
 }));
}
function renderBackupBranchConfig(route=null){if(!$('backupBranchConfig'))return;const existing=new Map((route?.backups||[]).map((x,i)=>typeof x==='string'?[x,{rank:i+1}]:[x.branch,x]));const primary=$('zoneBranch').value,manual=$('zoneBackupMode')?.value==='manual';$('backupBranchConfig').innerHTML=BRANCHES.filter(b=>b!==primary).map(b=>{const x=existing.get(b),rank=Math.max(1,Number(x?.rank||1));return `<div class="backup-config-row"><label class="load-check"><input type="checkbox" data-backup-branch="${escapeHtml(b)}" ${x?'checked':''}> ${escapeHtml(b)}</label><label class="backup-priority-field ${manual?'':'hidden'}">Priority<input type="number" min="1" data-backup-rank-for="${escapeHtml(b)}" value="${rank}"></label></div>`}).join('')}
function collectBackups(){return [...$('backupBranchConfig').querySelectorAll('[data-backup-branch]:checked')].map(ch=>({branch:ch.dataset.backupBranch,rank:Math.max(1,+$('backupBranchConfig').querySelector(`[data-backup-rank-for="${CSS.escape(ch.dataset.backupBranch)}"]`).value||1)}))}
function renderAreaWebsiteSettings(){
 const route=zones().find(entry=>entry.id===state.editingAreaRouteId);
 const website=window.CCCustomerChannelAdmin;
 const onlineArea=website?.websiteArea(state.editingWebsiteAreaId);
 if(!$('areaRoutingRecord').classList.contains('hidden')){
  const websiteName=onlineArea&&dashboardText(onlineArea.name_ar||onlineArea.area,onlineArea.name_en||onlineArea.area);
  $('areaRecordTitle').textContent=route?.area||websiteName||dashboardText('منطقة جديدة','New Area');
 }
 website?.renderWebsiteArea(route?.id||onlineArea?.id,route);
}
function showAreaRecord(route,onlineArea=null){
 state.areaRecordRevision=(state.areaRecordRevision||0)+1;
 state.editingAreaRouteId=route?.id||null;
 state.editingWebsiteAreaId=onlineArea?.id||null;
 $('areaRoutingFields').classList.toggle('hidden',Boolean(onlineArea));
 $('deleteAreaFromRecord').classList.toggle('hidden',!route);
 $('deliveryBoundaryPreviewCard').classList.toggle('hidden',!route);
 $('areaRoutingRecord').classList.remove('hidden');
 $('deliverySharedPanel').classList.add('hidden');
 $('deliverySharedActions').classList.add('hidden');
 $('areaRouteMsg').textContent='';
 $('zoneName').value=route?.area||'';
 $('zoneBranch').value=route?.branch||BRANCHES[0]||'';
 $('zoneFee').value=route?.fee??2000;
 $('zoneEta').value=route?.eta??45;
 $('zoneBackupMode').value=route?.backupMode||'auto';
 renderBackupBranchConfig(route);
 renderAreaWebsiteSettings();
 window.CCDeliveryBoundary?.preview(route);
 $('areaRecordTitle').focus();
}
function closeAreaRecord(){
 $('areaRoutingRecord')?.classList.add('hidden');
 state.areaRecordRevision=(state.areaRecordRevision||0)+1;
 state.editingAreaRouteId=null;
 state.editingWebsiteAreaId=null;
 renderAreaWebsiteSettings();
 window.CCDeliveryBoundary?.preview(null);
}
function showDeliveryAreaList(){
 closeAreaRecord();
 setDeliverySettingsView(false);
 renderAreaRoutes();
}
async function saveAreaRoute(){
 const button=$('saveAreaRoute');
 if(button.disabled)return;
 const area=$('zoneName').value.trim(),branch=$('zoneBranch').value;
 if(!area)return alert('Enter an area name.');
 if(!branch)return alert(dashboardText('اختر الفرع الأساسي.','Choose the primary branch.'));
 const editingId=state.editingAreaRouteId,revision=state.areaRecordRevision,previous=zones(),key=normArea(area);
 if(previous.some(x=>normArea(x.area)===key&&x.id!==editingId))return alert('This area already has a routing rule. Edit the existing one instead.');
 const route={id:editingId||'ar'+Date.now(),area,name:area,branch,fee:Math.max(0,+$('zoneFee').value||0),eta:Math.max(5,+$('zoneEta').value||45),backupMode:$('zoneBackupMode').value||'auto',backups:collectBackups()};
 const routes=editingId?previous.map(entry=>entry.id===editingId?route:entry):[...previous,route];
 button.disabled=true;
 try{
  if(!await save('cc6_area_routes',routes))return;
  audit(editingId?'Area routing updated':'Area routing created',`${area} → ${branch}`);
  renderAreaRoutes();renderAreaOptions();
  if(state.adminTab==='areas'&&state.areaRecordRevision===revision){
   state.editingAreaRouteId=route.id;
   $('areaRecordTitle').textContent=route.area;
   $('deleteAreaFromRecord').classList.remove('hidden');
   $('deliveryBoundaryPreviewCard').classList.remove('hidden');
   $('areaRouteMsg').textContent=dashboardText('تم حفظ توجيه المنطقة.','Area routing saved.');
   if(!editingId)window.CCDeliveryBoundary?.preview(route);
  }
  await refreshSavedDeliveryRoutes();
 }finally{button.disabled=false;}
}
function editAreaRoute(id){
 const route=zones().find(entry=>entry.id===id);
 if(route)showAreaRecord(route);
}
async function deleteAreaRoute(id){const previous=zones(),area=previous.find(x=>x.id===id);if(!area||!confirm(dashboardText('إيقاف الطلبات الجديدة لهذه المنطقة في القناتين؟','Stop new orders in this area for both channels?')))return;
 if(!await save('cc6_area_routes',previous.filter(x=>x.id!==id))){return;}
 audit('Area routing deleted',area.area);if(state.editingAreaRouteId===id)showDeliveryAreaList();renderAreaRoutes();renderAreaOptions();await refreshSavedDeliveryRoutes();}
function refreshAreaManagementBranchFilter(){const el=$('areaManagementBranchFilter');if(!el)return;const prev=el.value;el.innerHTML='<option value="">All Branches</option>'+BRANCHES.map(b=>`<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');el.value=BRANCHES.includes(prev)?prev:''}
function branchAreaAssignments(branch){
 return zones().filter(z=>z.branch===branch||(Array.isArray(z.backups)&&z.backups.some(x=>(typeof x==='string'?x:x.branch)===branch))).map(z=>{
  const backup=(z.backups||[]).map((x,i)=>typeof x==='string'?{branch:x,rank:i+1}:x).find(x=>x.branch===branch);
  return{key:areaRouteKey(z),id:z.id||areaRouteKey(z),area:z.area||z.name||'',primaryBranch:z.branch||'',role:z.branch===branch?'primary':'backup',backupRank:z.branch===branch?null:Math.max(1,Number(backup?.rank||1)),fee:Math.max(0,Number(z.fee||0)),eta:Math.max(0,Number(z.eta||45))};
 });
}
async function refreshSavedDeliveryRoutes(){
 await livePoll();
 if(currentRole()==='Admin' && state.adminTab==='areas')await window.CCCustomerChannelAdmin?.refresh();
 else window.CCCustomerChannelAdmin?.invalidateCatalog?.();
}
function renderAreaManagement(){if(currentRole()!=='Admin'||!$('adminAreas'))return;refreshBranchSelectors();refreshAreaManagementBranchFilter();renderAreaOptions();renderAreaRoutes()}
function renderAreaRoutes(){
 const list=$('zoneList');
 if(!list)return;
 const query=String($('areaManagementSearch').value||'').trim().toLowerCase();
 const filter=$('areaManagementBranchFilter').value;
 const website=window.CCCustomerChannelAdmin;
 const shared=zones().map(route=>({
  id:route.id,name:route.area||route.name,branch:route.branch,fee:route.fee,
  backups:(route.backups||[]).map(backup=>typeof backup==='string'?backup:backup.branch).filter(Boolean),
  online:website?.linkedArea(route.id),shared:true
 }));
 const sharedIds=new Set(shared.map(area=>area.id));
 const online=(website?.extraWebsiteAreas(sharedIds)||[]).map(area=>{
  const routing=website.onlineAreaRouting(area);
  return {id:area.id,name:dashboardText(area.name_ar||area.area,area.name_en||area.area),
   branch:routing.primary,backups:routing.backups,fee:area.delivery_fee,online:area,shared:false,inactiveRoute:Boolean(area.source_route_id)};
 });
 const all=[...shared,...online].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
 const visible=all.filter(area=>{
  const branchNames=[area.branch,...area.backups,area.online?.name_en,area.online?.name_ar];
  return (!filter||area.branch===filter||area.backups.includes(filter))
   &&(!query||[area.name,...branchNames].some(value=>String(value||'').toLowerCase().includes(query)));
 });
 $('areaManagementCount').textContent=`${visible.length} of ${all.length}`;
 list.innerHTML=visible.map(area=>{
  const hasWebsite=Boolean(area.online),shown=!area.inactiveRoute&&(area.online?.online_enabled??area.online?.active);
  const visibility=hasWebsite?shown?operationsFlag('Visible','success'):operationsFlag('Hidden'):operationsFlag('Not on Website');
  const backups=area.backups.length?area.backups.map(branch=>`<span class="cc-badge neutral">${escapeHtml(branch)}</span>`).join(' '):'—';
  return `<div role="row" class="cc-table-row">
   ${operationsCell('Area','<b>'+escapeHtml(area.name)+'</b>'+(area.shared?'':' '+operationsFlag(area.inactiveRoute?'Inactive Shared Route':'Website Only')),'cc-operations-record-name')}
   ${operationsCell('Primary Branch',escapeHtml(area.branch||'—'))}
   ${operationsCell('Backups',backups)}
   ${operationsCell('Fee',money(area.fee),'cc-operations-fee')}
   ${operationsCell('Website Visibility',visibility)}
   <span role="cell"><button class="cc-btn cc-btn-quiet" type="button" ${area.shared?'data-area-edit':'data-website-area-edit'}="${escapeHtml(area.id)}">View Area</button></span>
  </div>`;
 }).join('')||`<div class="cc-empty-state">${all.length?'No areas match your filters.':'No delivery areas yet.'}</div>`;
}

function renderHours(){const branch=$('hoursBranch').value||BRANCHES[0],all=branchHours(),week=all[branch]||defaultWeek();$('hoursTable').innerHTML=DAYS.map(day=>{const d=week[day]||{enabled:true,open:'00:00',close:'23:59'};return `<div class="hours-row ${d.enabled?'':'is-closed'}" data-day="${day}"><div class="hours-day">${day}</div><label class="hours-open-toggle"><input type="checkbox" data-kind="enabled" ${d.enabled?'checked':''}><span>${d.enabled?'Open':'Closed'}</span></label><label class="cc-field compact"><span>Opening</span><input type="time" data-kind="open" value="${d.open||'00:00'}" ${d.enabled?'':'disabled'}></label><label class="cc-field compact"><span>Closing</span><input type="time" data-kind="close" value="${d.close||'23:59'}" ${d.enabled?'':'disabled'}></label></div>`}).join('');const refreshRow=row=>{const on=row.querySelector('[data-kind="enabled"]').checked;row.classList.toggle('is-closed',!on);row.querySelectorAll('input[type=time]').forEach(t=>t.disabled=!on);row.querySelector('.hours-open-toggle span').textContent=on?'Open':'Closed'};$('hoursTable').querySelectorAll('input[data-kind="enabled"]').forEach(x=>x.onchange=()=>refreshRow(x.closest('.hours-row')));$('hoursSaveMsg').textContent='';if($('hoursAllDayBtn'))$('hoursAllDayBtn').onclick=()=>{$('hoursTable').querySelectorAll('.hours-row').forEach(row=>{row.querySelector('[data-kind="enabled"]').checked=true;row.querySelector('[data-kind="open"]').value='00:00';row.querySelector('[data-kind="close"]').value='23:59';refreshRow(row)})};if($('hoursCopyMondayBtn'))$('hoursCopyMondayBtn').onclick=()=>{const monday=$('hoursTable').querySelector('[data-day="Monday"]');if(!monday)return;const en=monday.querySelector('[data-kind="enabled"]').checked,o=monday.querySelector('[data-kind="open"]').value,c=monday.querySelector('[data-kind="close"]').value;$('hoursTable').querySelectorAll('.hours-row').forEach(row=>{row.querySelector('[data-kind="enabled"]').checked=en;row.querySelector('[data-kind="open"]').value=o;row.querySelector('[data-kind="close"]').value=c;refreshRow(row)})};if($('hoursCloseAllBtn'))$('hoursCloseAllBtn').onclick=()=>{$('hoursTable').querySelectorAll('.hours-row').forEach(row=>{row.querySelector('[data-kind="enabled"]').checked=false;refreshRow(row)})}}

function saveWeeklyHours(){const branch=$('hoursBranch').value,all=branchHours(),week={};$('hoursTable').querySelectorAll('.hours-row').forEach(row=>{const day=row.dataset.day;week[day]={enabled:row.querySelector('[data-kind="enabled"]').checked,open:row.querySelector('[data-kind="open"]').value||'00:00',close:row.querySelector('[data-kind="close"]').value||'23:59'}});all[branch]=week;save('cc6_hours',all);audit('Weekly branch hours saved',branch);$('hoursSaveMsg').textContent=`Saved weekly hours for ${branch}.`;autoRerouteWaitingOrders();renderBranchLoadAdmin();renderBranchMgmtSummary()}
function renderAudit(){const root=$('auditLog');if(!root)return;const all=audits();const userSel=$('auditUserFilter');if(userSel){const prev=userSel.value,users=[...new Set(all.map(a=>String(a.user||'')).filter(Boolean))].sort();userSel.innerHTML='<option value="">All Users</option>'+users.map(u=>`<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join('');if(users.includes(prev))userSel.value=prev}const branchSel=$('auditBranchFilter');if(branchSel){const prev=branchSel.value;branchSel.innerHTML='<option value="">All Branches</option>'+BRANCHES.map(b=>`<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`).join('');if(BRANCHES.includes(prev))branchSel.value=prev}const q=String($('auditSearch')?.value||'').trim().toLowerCase(),branch=$('auditBranchFilter')?.value||'',user=$('auditUserFilter')?.value||'',from=$('auditDateFrom')?.value||'',to=$('auditDateTo')?.value||'',start=from?new Date(from+'T00:00:00'):null,end=to?new Date(to+'T23:59:59.999'):null;const list=all.filter(a=>{const d=new Date(a.time);if(start&&d<start)return false;if(end&&d>end)return false;if(user&&String(a.user||'')!==user)return false;const hay=[a.user,a.action,a.detail,a.orderNo].join(' ').toLowerCase();if(branch&&!hay.includes(branch.toLowerCase()))return false;return !q||hay.includes(q)});root.innerHTML=list.length?list.map(a=>`<div class="cc-table-row"><span class="cc-ltr">${new Date(a.time).toLocaleString(uiLocale())}</span><span class="cc-cell-primary"><b>${escapeHtml(a.user||'')}</b></span><span>${escapeHtml(a.action||'')}</span><span class="cc-ltr">${a.orderNo?'#'+escapeHtml(a.orderNo):'—'}</span><span>${escapeHtml(a.detail||'')}</span></div>`).join(''):'<div class="cc-empty-state"><b>No matching history.</b><span>Change or reset the filters to see more results.</span></div>'}

function openCustomizer(){state.customMode=true;state.customSku=null;$('customDrawer').classList.remove('hidden');$('customSettings').classList.add('hidden');renderPos()}


/* Admin Category Management */
function categoryItemCount(category){return MENU.filter(i=>i.category===category).length}
function renderCategoryManager(){window.CCCategoryManager?.render()}
function moveCategory(category,direction){
 const index=CATEGORIES.indexOf(category),target=index+direction;if(index<0||target<0||target>=CATEGORIES.length)return;
 [CATEGORIES[index],CATEGORIES[target]]=[CATEGORIES[target],CATEGORIES[index]];persistCategories();audit('Category reordered',`${category} → position ${target+1}`);
 renderCategoryManager();renderAdminCategories();renderCategories();
}
async function renameCategory(oldName,newName){
 if(currentRole()!=='Admin')return;
 if(!newName)throw new Error('Enter a valid category name.');
 if(oldName===newName)return true;
 if(!window.CCCustomerChannelAdmin?.catalog().categoryManagement)throw new Error('Category settings are temporarily unavailable.');
 if(window.CCModifierGroups?.ensureSystem)window.CCModifierGroups.ensureSystem();
 else{
  const modMap=itemModifierMap();
  MENU.filter(item=>item.category===oldName).forEach(item=>{if(!Array.isArray(modMap[item.sku]))modMap[item.sku]=JSON.parse(JSON.stringify(itemMods(item)));});
  if(!await save('cc74_item_mods',modMap))throw new Error('Could not save the category. Please try again.');
 }
 const result=await window.CCCustomerChannelAdmin.saveCatalogCategory('category-rename-call-center',{previous:oldName,name:newName});
 if(!result||currentRole()!=='Admin')return;
 const current=state.category;
 applyRemoteKey('cc76_categories',result.callCategories.value,result.callCategories.updated_at);
 applyRemoteKey('cc74_menu',result.callMenu.value,result.callMenu.updated_at);
 if(current===oldName)state.category=newName;
 audit('Category renamed',`${oldName} → ${newName}`);
 renderCategoryManager();renderAdminCategories();renderAdminPos();renderCategories();renderPos();
 return true;
}
function deleteCategory(category){
 const count=categoryItemCount(category);
 if(count>0)return alert(`This category contains ${count} menu item${count===1?'':'s'}. Move or delete those items first.`);
 if(CATEGORIES.length<=1)return alert('At least one category must remain.');
 if(!confirm(`Delete category "${category}"?`))return;
 CATEGORIES=CATEGORIES.filter(c=>c!==category);persistCategories();if(state.category===category)state.category=CATEGORIES[0];
 audit('Category deleted',category);renderCategoryManager();renderAdminCategories();renderAdminPos();renderCategories();renderPos();
}

let editingMenuSku=null;
let appearanceCopySelection=new Set();

function escapeHtml(v){
 return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}
function generateMenuSku(){
 let max=1000;
 const website=window.CCCustomerChannelAdmin?.catalog().items||[];
 [...MENU,...website].forEach(i=>{const m=String(i.sku||'').match(/(\d+)$/);if(m)max=Math.max(max,+m[1])});
 return 'CC-'+(max+1);
}
function cloneDefaultMods(category){
 return JSON.parse(JSON.stringify(MODS[category]||MODS.default||[]));
}
function appearanceCopySource(){
 const sku=(editingMenuSku||$('editItemSku')?.value||'').trim();
 const item=MENU.find(x=>x.sku===sku)||null;
 return{sku,item,bg:$('editItemBg')?.value||'#111827',fg:$('editItemFg')?.value||'#ffffff',font:+($('editItemFont')?.value||14)};
}
function openAppearanceCopy(){
 if(currentRole()!=='Admin')return alert('Admin login required.');
 const source=appearanceCopySource();
 if(!source.sku||!source.item)return alert('Save this menu item first, then copy its appearance.');
 appearanceCopySelection=new Set();
 $('appearanceCopySubtitle').textContent=`Source: ${source.item.name} · ${source.item.sku}`;
 $('appearanceSourcePreview').innerHTML=`<div class="appearance-preview-label"><small>SOURCE APPEARANCE</small><b>${escapeHtml(source.item.name)}</b><span>${escapeHtml(source.item.sku)} · ${escapeHtml(source.item.category)}</span></div><div class="appearance-preview-button" style="background:${source.bg};color:${source.fg};font-size:${source.font}px"><span>${escapeHtml(source.item.name)}</span><small>${money(source.item.price)}</small></div>`;
 $('appearanceTargetSearch').value='';
 $('appearanceTargetCategory').innerHTML='<option value="">All categories</option>'+CATEGORIES.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
 renderAppearanceTargets();
 $('appearanceCopyModal').classList.remove('hidden');
}
function closeAppearanceCopy(){
 $('appearanceCopyModal')?.classList.add('hidden');
 appearanceCopySelection=new Set();
}
function appearanceTargetItems(){
 const source=appearanceCopySource(),q=($('appearanceTargetSearch')?.value||'').trim().toLowerCase(),cat=$('appearanceTargetCategory')?.value||'';
 return MENU.filter(i=>i.sku!==source.sku&&(!cat||i.category===cat)&&(!q||i.name.toLowerCase().includes(q)||i.sku.toLowerCase().includes(q)||i.category.toLowerCase().includes(q))).slice().sort((a,b)=>a.category.localeCompare(b.category)||itemLayout(a).pos-itemLayout(b).pos||a.name.localeCompare(b.name));
}
function renderAppearanceTargets(){
 const root=$('appearanceTargetList');if(!root)return;
 const list=appearanceTargetItems();
 root.innerHTML=list.length?list.map(i=>{const s=itemLayout(i),checked=appearanceCopySelection.has(i.sku);return `<label class="appearance-target-row ${checked?'selected':''}" data-appearance-sku="${escapeHtml(i.sku)}"><input type="checkbox" ${checked?'checked':''}><div class="appearance-target-preview" style="background:${s.bg};color:${s.fg};font-size:${Math.min(16,s.font)}px">${escapeHtml(i.name)}</div><div class="appearance-target-info"><b>${escapeHtml(i.name)}</b><span>${escapeHtml(i.sku)} · ${escapeHtml(i.category)}</span></div></label>`}).join(''):'<div class="empty">No matching target items.</div>';
 root.querySelectorAll('[data-appearance-sku]').forEach(row=>{const cb=row.querySelector('input');cb.onchange=()=>{const sku=row.dataset.appearanceSku;if(cb.checked)appearanceCopySelection.add(sku);else appearanceCopySelection.delete(sku);row.classList.toggle('selected',cb.checked);updateAppearanceSelectionCount()}});
 updateAppearanceSelectionCount();
}
function updateAppearanceSelectionCount(){
 if($('appearanceSelectedCount'))$('appearanceSelectedCount').textContent=`${appearanceCopySelection.size} selected`;
 if($('applyAppearanceCopy'))$('applyAppearanceCopy').disabled=appearanceCopySelection.size===0;
}
function selectVisibleAppearanceTargets(){appearanceTargetItems().forEach(i=>appearanceCopySelection.add(i.sku));renderAppearanceTargets()}
function clearAppearanceTargets(){appearanceCopySelection.clear();renderAppearanceTargets()}
function applyAppearanceCopy(){
 if(currentRole()!=='Admin')return alert('Admin login required.');
 const source=appearanceCopySource();
 if(!source.item)return alert('Source item not found.');
 const targets=MENU.filter(i=>appearanceCopySelection.has(i.sku));
 if(!targets.length)return alert('Select at least one target item.');
 const lay=layout();
 targets.forEach(i=>{const existing=lay[i.sku]||{},pos=existing.pos!==undefined?existing.pos:itemLayout(i).pos;lay[i.sku]={...existing,bg:source.bg,fg:source.fg,font:source.font,pos}});
 save('cc6_layout',lay);
 audit('Menu appearance copied',`${source.item.sku} → ${targets.length} item${targets.length===1?'':'s'}: ${targets.map(i=>i.sku).join(', ')}`);
 closeAppearanceCopy();
 renderAdminPos();renderPos();
 alert(`Appearance applied to ${targets.length} item${targets.length===1?'':'s'}.`);
}
function setMenuEditorTab(tab='details'){
 document.querySelectorAll('[data-menu-editor-tab]').forEach(b=>b.classList.toggle('active',b.dataset.menuEditorTab===tab));
 document.querySelectorAll('[data-menu-editor-panel]').forEach(p=>p.classList.toggle('active',p.dataset.menuEditorPanel===tab));
}
function updateMenuAppearancePreview(){
 const bg=$('editItemBg')?.value||'#111827',fg=$('editItemFg')?.value||'#ffffff',font=+$('editItemFont')?.value||14;
 const name=($('editItemName')?.value||'').trim()||'Item',price=Math.max(0,+($('editItemPrice')?.value||0));
 const preview=$('menuAppearanceLivePreview');if(preview){preview.style.background=bg;preview.style.color=fg;preview.style.fontSize=font+'px'}
 if($('menuAppearancePreviewName'))$('menuAppearancePreviewName').textContent=name;
 if($('menuAppearancePreviewPrice'))$('menuAppearancePreviewPrice').textContent=money(price);
 if($('editItemBgHex'))$('editItemBgHex').textContent=bg.toUpperCase();
 if($('editItemFgHex'))$('editItemFgHex').textContent=fg.toUpperCase();
}
function decorateItemModifierPicker(){
 const root=$('itemModifierGroupPicker');if(!root)return;
 const list=root.querySelector('.item-modifier-picker-list');if(!list){if($('itemModifierAssignedSummary'))$('itemModifierAssignedSummary').textContent='0 assigned';if($('menuEditorModifierCount'))$('menuEditorModifierCount').textContent='0';return}
 const q=($('itemModifierGroupSearch')?.value||'').trim().toLowerCase();
 const rows=[...list.querySelectorAll('.item-modifier-picker-row')];
 rows.sort((a,b)=>Number(!!b.querySelector('input:checked'))-Number(!!a.querySelector('input:checked'))||a.textContent.localeCompare(b.textContent));
 rows.forEach(r=>{list.appendChild(r);r.style.display=!q||r.textContent.toLowerCase().includes(q)?'grid':'none'});
 const assigned=rows.filter(r=>r.querySelector('input:checked')).length;
 if($('itemModifierAssignedSummary'))$('itemModifierAssignedSummary').textContent=`${assigned} assigned`;
 if($('menuEditorModifierCount'))$('menuEditorModifierCount').textContent=String(assigned);
}
function openMenuEditor(sku=null,websiteItem=null){
 if(currentRole()!=='Admin')return alert('Admin login required.');
 editingMenuSku=sku;
 const item=sku?MENU.find(x=>x.sku===sku):null;
 const category=item?.category||window.CCMenuCatalogAdmin.callCenterCategory(websiteItem)||state.category||CATEGORIES[0];
 const style=item?itemLayout(item):{bg:'#111827',fg:'#ffffff',font:14,pos:MENU.filter(x=>x.category===category).length+1};

 $('menuEditorTitle').textContent=item||websiteItem?'Edit Menu Item':'Add Menu Item';
 $('menuEditorSubtitle').textContent=item?`${item.sku} · ${item.category}`:'Create a new menu item.';
 $('editItemSku').value=item?.sku||websiteItem?.sku||generateMenuSku();
 $('editItemName').value=item?.name||window.CCMenuCatalogAdmin.websiteName(websiteItem)||'';
 $('editItemPrice').value=item?.price??websiteItem?.price??0;
 $('editItemCategory').innerHTML=CATEGORIES.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
 $('editItemCategory').value=category;
 const orderedForEditor=orderedItemsInCategory(category);
 const currentIndex=item?orderedForEditor.findIndex(x=>x.sku===item.sku):-1;
 $('editItemPosition').value=item?(currentIndex>=0?currentIndex+1:orderedForEditor.length+1):orderedForEditor.length+1;
 $('editItemBg').value=style.bg||'#111827';
 $('editItemFg').value=style.fg||'#ffffff';
 $('editItemFont').value=String(style.font||14);
 $('deleteMenuItem').classList.toggle('hidden',!item);
 $('copyItemAppearance').classList.toggle('hidden',!item);

 if(window.CCModifierGroups?.renderItemPicker){window.CCModifierGroups.renderItemPicker(item?.sku||'',category,Boolean(item)||!websiteItem);setTimeout(decorateItemModifierPicker,0);}
 else{
  const saved=item?itemModifierMap()[item.sku]:null;
  renderModifierEditor(Array.isArray(saved)?saved:cloneDefaultMods(category));
 }
 setMenuEditorTab('details');
 if($('itemModifierGroupSearch'))$('itemModifierGroupSearch').value='';
 updateMenuAppearancePreview();
 $('menuEditorModal').classList.remove('hidden');
 window.CCMenuCatalogAdmin.openEditor(item,websiteItem);
}

function collectModifierEditor(){
 const groups=[];
 $('modifierEditor').querySelectorAll('.mod-editor-group').forEach(group=>{
  const name=group.querySelector('[data-role="group-name"]').value.trim();
  if(!name)return;
  const options=[];
  group.querySelectorAll('.mod-editor-option').forEach(row=>{
   const optionName=row.querySelector('[data-role="option-name"]').value.trim();
   if(!optionName)return;
   options.push([optionName,Math.max(0,+row.querySelector('[data-role="option-price"]').value||0)]);
  });
  groups.push({
   name,
   type:group.querySelector('[data-role="group-type"]').value,
   required:group.querySelector('[data-role="group-required"]').checked,
   options
  });
 });
 return groups;
}

function renderModifierEditor(groups){
 $('modifierEditor').innerHTML=(groups||[]).map(g=>`
  <div class="mod-editor-group">
   <div class="mod-editor-group-head">
    <div><label>Group Name</label><input data-role="group-name" value="${escapeHtml(g.name||'')}"></div>
    <div><label>Choice Type</label><select data-role="group-type"><option value="multi" ${g.type!=='single'?'selected':''}>Multiple</option><option value="single" ${g.type==='single'?'selected':''}>Single Choice</option></select></div>
    <label class="flag"><input data-role="group-required" type="checkbox" ${g.required?'checked':''}><span>Required</span></label>
    <button type="button" class="mod-editor-remove" data-action="remove-group">Remove Group</button>
   </div>
   <div class="mod-editor-options">
    ${(g.options||[]).map(o=>`<div class="mod-editor-option"><input data-role="option-name" value="${escapeHtml(o[0]||'')}" placeholder="Option name"><input data-role="option-price" type="number" min="0" step="250" value="${+o[1]||0}" placeholder="Price"><button type="button" class="mod-editor-remove" data-action="remove-option">Remove</button></div>`).join('')}
   </div>
   <button type="button" class="mod-editor-add" data-action="add-option">+ Add Option</button>
  </div>`).join('');

 $('modifierEditor').querySelectorAll('[data-action="remove-group"]').forEach(b=>b.onclick=()=>b.closest('.mod-editor-group').remove());
 $('modifierEditor').querySelectorAll('[data-action="remove-option"]').forEach(b=>b.onclick=()=>b.closest('.mod-editor-option').remove());
 $('modifierEditor').querySelectorAll('[data-action="add-option"]').forEach(b=>b.onclick=()=>{
   const wrap=b.closest('.mod-editor-group').querySelector('.mod-editor-options');
   const row=document.createElement('div');
   row.className='mod-editor-option';
   row.innerHTML='<input data-role="option-name" placeholder="Option name"><input data-role="option-price" type="number" min="0" step="250" value="0" placeholder="Price"><button type="button" class="mod-editor-remove" data-action="remove-option">Remove</button>';
   row.querySelector('[data-action="remove-option"]').onclick=()=>row.remove();
   wrap.appendChild(row);
 });
}

function addModifierGroupEditor(){
 const groups=collectModifierEditor();
 groups.push({name:'New Modifier Group',type:'multi',required:false,options:[['Option',0]]});
 renderModifierEditor(groups);
}

function migrateSkuReferences(oldSku,newSku){
 if(oldSku===newSku)return;
 window.CCModifierGroups?.migrateItemSku?.(oldSku,newSku);
 const lay=layout();
 if(lay[oldSku]){lay[newSku]=lay[oldSku];delete lay[oldSku];save('cc6_layout',lay)}
 const av=availability();
 Object.keys(av).forEach(branch=>{
  if(Object.prototype.hasOwnProperty.call(av[branch]||{},oldSku)){
   av[branch][newSku]=av[branch][oldSku];
   delete av[branch][oldSku];
  }
 });
 save('cc6_avail',av);
}

async function saveCallCenterMenuItem(sku){
 if(currentRole()!=='Admin')throw new Error('Admin login required.');
 const name=$('editItemName').value.trim(),category=$('editItemCategory').value;
 const priceField=$('editItemPrice'),price=priceField.valueAsNumber,requestedPosition=Math.max(1,+$('editItemPosition').value||1);
 if(!priceField.checkValidity()||!CATEGORIES.includes(category))throw new Error('Enter a valid price and category for the Call Center.');
 if(MENU.some(i=>i.sku.toUpperCase()===sku.toUpperCase()&&i.sku!==editingMenuSku))throw new Error('That SKU is already used by another menu item.');
 const oldSku=editingMenuSku;
 const previousMenu=MENU;
 const original=oldSku?MENU.find(item=>item.sku===oldSku):null;
 if(oldSku&&!original)throw new Error('Menu item not found.');
 const nextItem={...original,sku,name,category,price,defaultColor:$('editItemBg').value};
 MENU=original?MENU.map(item=>item===original?nextItem:item):[...MENU,nextItem];
 if(!await persistMenu(true)){
  if(MENU.includes(nextItem)){
   MENU=previousMenu;
   localStorage.setItem('cc74_menu',JSON.stringify(previousMenu));
  }
  await liveBootstrap();
  throw new Error('Call Center changes could not be saved. Please try again.');
 }
 editingMenuSku=sku;
 if(oldSku&&oldSku!==sku)migrateSkuReferences(oldSku,sku);
 const lay=layout();lay[sku]={...(lay[sku]||{}),bg:$('editItemBg').value,fg:$('editItemFg').value,font:+$('editItemFont').value||14};
 if(original&&original.category!==category)orderedItemsInCategory(original.category).forEach((item,index)=>{
  lay[item.sku]={...(lay[item.sku]||{}),pos:index+1};
 });
 if(!await moveItemToPosition(sku,category,requestedPosition,lay))throw new Error('Item saved. Its appearance or position could not be saved. Please try again.');
 if(window.CCModifierGroups?.saveItemAssignments)await window.CCModifierGroups.saveItemAssignments(oldSku,sku);
 else{
  const modMap=itemModifierMap();
  if(oldSku&&oldSku!==sku)delete modMap[oldSku];
  modMap[sku]=collectModifierEditor();
  if(!await save('cc74_item_mods',modMap))throw new Error('Item saved. Its modifier groups could not be saved. Please try again.');
 }
 audit(oldSku?'Menu item edited':'Menu item added',`${sku} · ${name} · ${money(price)} · ${category} · position ${requestedPosition}`);
 state.category=category;
 renderAdminCategories();renderAdminPos();renderCategories();renderPos();
}
function deleteMenuEditorItem(){
 if(currentRole()!=='Admin')return alert('Admin login required.');
 if(!editingMenuSku)return;
 const item=MENU.find(i=>i.sku===editingMenuSku);
 if(!item)return;
 if(!confirm(dashboardText(`إزالة ${item.name} (${item.sku}) من قائمة مركز الاتصال؟`,`Remove ${item.name} (${item.sku}) from the Call Center catalog?`)))return;

 MENU=MENU.filter(i=>i.sku!==editingMenuSku);
 persistMenu();

 if(window.CCModifierGroups?.removeItemRefs)window.CCModifierGroups.removeItemRefs(editingMenuSku);else{const modMap=itemModifierMap();delete modMap[editingMenuSku];save('cc74_item_mods',modMap);}
 const lay=layout();delete lay[editingMenuSku];save('cc6_layout',lay);
 const av=availability();
 Object.keys(av).forEach(branch=>{if(av[branch])delete av[branch][editingMenuSku]});
 save('cc6_avail',av);

 normalizeCategoryPositions(item.category);
 audit('Menu item deleted',`${item.sku} · ${item.name}`);
 $('menuEditorModal').classList.add('hidden');
 editingMenuSku=null;
 renderAdminCategories();renderAdminPos();renderCategories();renderPos();
}

function selectCustom(i){state.customSku=i.sku;const s=itemLayout(i);$('customSettings').classList.remove('hidden');$('customName').textContent=i.name;$('customSku').textContent=i.sku;$('customBg').value=s.bg;$('customFg').value=s.fg;$('customFont').value=String(s.font);$('customPos').value=s.pos===9999?MENU.filter(x=>x.category===i.category).findIndex(x=>x.sku===i.sku)+1:s.pos;renderAdminPos()}
function closeCustomizer(){state.customMode=false;state.customSku=null;$('customDrawer').classList.add('hidden');renderAdminPos();renderPos()}
function repeatLast(){
 const p=phoneNorm($('phone').value),last=orderStats(p).last;if(!last)return setFlowValidation('customerValidationMsg','No previous order is available to repeat.',null,'error');
 state.cart=JSON.parse(JSON.stringify(last.items||[]));state.repeatLastPendingAddressConfirm=true;
 const saved=state.customer?.addresses||[],la=last.address||null;
 let match=null;
 if(la?.id)match=saved.find(a=>String(a.id)===String(la.id))||null;
 if(!match&&la)match=saved.find(a=>normArea(a.area)===normArea(la.area)&&String(a.street||'').trim().toLowerCase()===String(la.street||'').trim().toLowerCase()&&String(a.details||'').trim().toLowerCase()===String(la.details||'').trim().toLowerCase())||null;
 state.address=match?JSON.parse(JSON.stringify(match)):null;
 if(match){renderAreaOptions(match.area||'');$('street').value=match.street||'';$('addressDetails').value=match.details||'';$('addressLabel').value=match.label||'';}
 renderAddresses();renderCart();refreshRepeatAddressConfirmation();updateOrderNavigationState();clearFlowValidation('customerValidationMsg');
 setFlowValidation('customerValidationMsg',match?'Last-order items loaded. Confirm the selected delivery address before continuing.':'Last-order items loaded. Select and confirm a delivery address before continuing.',null,'guidance');
 audit('Repeat last order loaded — address confirmation required',p);setTimeout(()=>(match?$('confirmRepeatAddress'):$('savedAddresses'))?.focus?.(),30);
}
function tick(){if(currentRole()!=='Branch Manager')autoRerouteWaitingOrders();const waitingDue=state.sessionRole==='Branch Manager'&&orders().some(o=>o.branch===assignedBranch()&&o.status==='waiting'&&orderDueNow(o));if(waitingDue&&Date.now()-state.lastAlertAt>14000){beepAlert();state.lastAlertAt=Date.now()}renderLiveOrders();renderDashboard();if(!$('branchApp').classList.contains('hidden'))renderBranch();if(!$('adminApp').classList.contains('hidden')&&state.adminTab==='branch'&&state.branchMgmtStep==='load')renderBranchLoadAdmin()}

let adminUsersCache=[];
function updateUserBranchVisibility(){$('userBranchWrap').classList.toggle('hidden',$('userRole').value!=='Branch Manager')}
function resetUserEditor(){state.editingUserId=null;$('userFullName').value='';$('userUsername').value='';$('userRole').value='Call Center Agent';$('userBranch').value=BRANCHES[0];$('userPassword').value='';$('userActive').checked=true;$('userActiveWrap').classList.add('hidden');$('userEditorMode').textContent='New User';$('userEditorHelp').textContent='Create an account and assign its role and access.';$('saveUserBtn').textContent='Create User';$('userSaveMsg').textContent='';updateUserBranchVisibility()}
function openNewUserEditor(){resetUserEditor();$('userEditorModal').classList.remove('hidden');setTimeout(()=>$('userFullName')?.focus(),30)}
function closeUserEditor(){$('userEditorModal').classList.add('hidden');resetUserEditor()}
function userMatchesFilter(u){
 const q=($('userSearch')?.value||'').trim().toLowerCase(),status=$('userStatusFilter')?.value||'all';
 if(status==='active'&&!u.active)return false;if(status==='disabled'&&u.active)return false;
 if(!q)return true;
 return [u.fullName,u.username,u.role,u.branch].filter(Boolean).some(v=>String(v).toLowerCase().includes(q));
}
async function loadUsers(){
 if(currentRole()!=='Admin')return;
 $('userList').innerHTML='<div class="helper">Loading users…</div>';$('userMgmtMsg').textContent='';
 const {r,body}=await liveFetch('users');
 if(!r.ok){$('userList').innerHTML='';alert(body?.error||'Could not load users.');return}
 adminUsersCache=body.users||[];renderUsers();
}
function renderUsers(){const active=adminUsersCache.filter(u=>u.active).length,admins=adminUsersCache.filter(u=>u.role==='Admin').length;$('userCountAll').textContent=String(adminUsersCache.length);$('userCountActive').textContent=String(active);$('userCountDisabled').textContent=String(adminUsersCache.length-active);$('userCountAdmins').textContent=String(admins);const list=adminUsersCache.filter(userMatchesFilter);$('userList').innerHTML=list.length?list.map(u=>{const self=state.sessionUser?.id===u.id;return `<div class="cc-table-row ${u.active?'':'inactive'}" data-user-id="${u.id}"><span class="cc-cell-primary"><b>${escapeHtml(u.fullName||u.username)}${self?' <small>(You)</small>':''}</b><small>@${escapeHtml(u.username)}</small></span><span><span class="cc-badge neutral">${escapeHtml(u.role)}</span></span><span>${u.branch?escapeHtml(u.branch):'—'}</span><span><span class="cc-badge ${u.active?'success':'danger'}">${u.active?'Active':'Disabled'}</span></span><span class="cc-ltr">${u.lastLoginAt?new Date(u.lastLoginAt).toLocaleString(uiLocale()):'—'}</span><span class="cc-row-actions"><button class="cc-btn cc-btn-quiet" data-edit-user="${u.id}">Edit</button><details class="cc-row-menu"><summary>⋮</summary><div><button data-toggle-user="${u.id}" ${self?'disabled':''}>${u.active?'Disable':'Enable'}</button><button class="danger" data-delete-user="${u.id}" ${self?'disabled':''}>Delete</button></div></details></span></div>`}).join(''):'<div class="cc-empty-state"><b>No users match your filters.</b><span>Reset the filters or search for another user.</span></div>';$('userList').querySelectorAll('[data-edit-user]').forEach(b=>b.onclick=()=>editUser(b.dataset.editUser));$('userList').querySelectorAll('[data-toggle-user]').forEach(b=>b.onclick=()=>toggleUser(b.dataset.toggleUser));$('userList').querySelectorAll('[data-delete-user]').forEach(b=>b.onclick=()=>deleteUser(b.dataset.deleteUser))}

function editUser(id){const u=adminUsersCache.find(x=>x.id===id);if(!u)return;state.editingUserId=id;$('userFullName').value=u.fullName||'';$('userUsername').value=u.username||'';$('userRole').value=u.role;$('userBranch').value=u.branch||BRANCHES[0];$('userPassword').value='';$('userActive').checked=!!u.active;$('userActiveWrap').classList.remove('hidden');$('userEditorMode').textContent='Edit User';$('userEditorHelp').textContent='Update this user’s account, role, branch or password.';$('saveUserBtn').textContent='Save Changes';$('userSaveMsg').textContent='Leave password blank to keep the current password.';updateUserBranchVisibility();$('userEditorModal').classList.remove('hidden');setTimeout(()=>$('userFullName')?.focus(),30)}
async function saveUserAccount(){
 if(currentRole()!=='Admin')return alert('Admin permission required.');
 const payload={fullName:$('userFullName').value.trim(),username:$('userUsername').value.trim(),role:$('userRole').value,branch:$('userRole').value==='Branch Manager'?$('userBranch').value:null,password:$('userPassword').value};
 if(state.editingUserId){payload.id=state.editingUserId;payload.active=$('userActive').checked}else if(!payload.password){$('userSaveMsg').textContent='Temporary password is required for a new user.';return}
 $('saveUserBtn').disabled=true;$('userSaveMsg').textContent='Saving…';
 const {r,body}=await liveFetch('users',{method:state.editingUserId?'PUT':'POST',body:JSON.stringify(payload)});
 $('saveUserBtn').disabled=false;
 if(!r.ok){$('userSaveMsg').textContent='';alert(body?.error||'Could not save user.');return}
 const wasEditing=!!state.editingUserId,changedSelf=wasEditing&&state.sessionUser?.id===state.editingUserId&&!!payload.password;
 audit(wasEditing?'User updated':'User created',`${payload.username} · ${payload.role}${payload.branch?' · '+payload.branch:''}`);
 closeUserEditor();await loadUsers();$('userMgmtMsg').textContent=wasEditing?'User updated successfully.':'User created successfully.';
 if(changedSelf){alert('Your password was changed. Please sign in again.');await performLogout()}
}
async function toggleUser(id){
 const u=adminUsersCache.find(x=>x.id===id);if(!u)return;
 if(!confirm(`${u.active?'Disable':'Enable'} ${u.fullName||u.username}?`))return;
 const {r,body}=await liveFetch('users',{method:'PUT',body:JSON.stringify({id:u.id,active:!u.active})});
 if(!r.ok)return alert(body?.error||'Could not update user.');
 audit(u.active?'User disabled':'User enabled',`${u.username} · ${u.role}`);await loadUsers();$('userMgmtMsg').textContent=u.active?'User disabled.':'User enabled.';
}
async function deleteUser(id){
 const u=adminUsersCache.find(x=>x.id===id);if(!u)return;
 if(state.sessionUser?.id===u.id)return alert('You cannot delete your own account.');
 const label=u.fullName||u.username;
 if(!confirm(`Delete ${label}?\n\nThis permanently removes the user account and signs them out on all devices. This cannot be undone.`))return;
 $('userMgmtMsg').textContent='Deleting user…';
 try{
  const r=await fetch(USER_DELETE_API,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+liveToken},body:JSON.stringify({id:u.id})});
  let body={};try{body=await r.json()}catch{}
  if(r.status===401){showLoggedOut('Your session expired. Please sign in again.');return}
  if(!r.ok){$('userMgmtMsg').textContent='';alert(body?.error||'Could not delete user.');return}
  audit('User deleted',`${u.username} · ${u.role}${u.branch?' · '+u.branch:''}`);await loadUsers();$('userMgmtMsg').textContent='User deleted.';
 }catch(e){console.error(e);$('userMgmtMsg').textContent='';alert(e?.message||'Could not delete user.')}
}

async function restoreLiveSession(){
 const persistent=localStorage.getItem('cc_keep_signed_in')==='1';
 const source=persistent?localStorage:sessionStorage;
 const token=source.getItem('cc_live_token')||'';
 if(!token){showLoggedOut('');return}
 sessionPersistent=persistent;liveToken=token;
 try{state.sessionUser=JSON.parse(source.getItem('cc_live_user')||'null')}catch{state.sessionUser=null}
 state.sessionRole=state.sessionUser?.role||source.getItem('cc_live_role')||null;
 state.sessionBranch=state.sessionUser?.branch||source.getItem('cc_live_branch')||null;
 sanitizeLocalStateForRole(state.sessionRole);
 state.soundEnabled=state.sessionRole==='Branch Manager';
 const ok=await liveBootstrap();
 if(!ok){showLoggedOut('Please sign in again.');return}
 const deviceBranch=androidDeviceBranch();
 if(deviceBranch&&(state.sessionRole!=='Branch Manager'||state.sessionBranch!==deviceBranch)){await performLogout();$('homeLoginError').textContent='';alert(`This device is locked to ${deviceBranch}.`);return}
 startLivePolling();renderSessionChip();routeForLoggedInUser();
}
// events
if($('brandHomeButton'))$('brandHomeButton').onclick=goHomeFromBrand;if($('liveChip'))$('liveChip').onclick=openDeviceOverview;if($('branchDevicesOverview'))$('branchDevicesOverview').onclick=openDeviceOverview;$('dashboardNewOrder').onclick=startNewOrder;$('dashboardComplaint').onclick=openComplaintPage;$('dashboardViewAllOrders').onclick=()=>window.CC_SHOW_ORDER_STATUS?.('waiting')||showPage('orders');if($('dashboardActiveKpi'))$('dashboardActiveKpi').onclick=()=>window.CC_SHOW_ORDER_STATUS?.('active')||showPage('orders');if($('dashboardDeliveredKpi'))$('dashboardDeliveredKpi').onclick=()=>window.CC_SHOW_ORDER_STATUS?.('delivered');if($('dashboardCancelledKpi'))$('dashboardCancelledKpi').onclick=()=>window.CC_SHOW_ORDER_STATUS?.('cancelled');if($('clearDashboardBranchFilter'))$('clearDashboardBranchFilter').onclick=()=>setDashboardBranchFilter('');$('complaintBackDashboard').onclick=()=>showPage('dashboard');$('complaintSearchBtn').onclick=searchComplaintCustomer;$('complaintCustomerSearch').addEventListener('keydown',e=>{if(e.key==='Enter')searchComplaintCustomer()});$('saveComplaint').onclick=saveComplaintRecord;if($('addComplaintType'))$('addComplaintType').onclick=addComplaintType;if($('newComplaintType'))$('newComplaintType').addEventListener('keydown',e=>{if(e.key==='Enter')addComplaintType()});
$('navCall').onclick=requestLogin;$('navBranch').onclick=requestLogin;$('navAdmin').onclick=requestLogin;$('closeLogin').onclick=closeLogin;$('loginSubmit').onclick=submitLogin;$('homeLoginSubmit').onclick=submitLogin;$('homeUsername').addEventListener('keydown',e=>{if(e.key==='Enter')$('homePassword').focus()});$('homePassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitLogin()});$('logoutBtn').onclick=openLogoutConfirmation;if($('cancelLogoutConfirm'))$('cancelLogoutConfirm').onclick=closeLogoutConfirmation;if($('confirmLogout'))$('confirmLogout').onclick=confirmUserLogout;if($('logoutConfirmModal'))$('logoutConfirmModal').addEventListener('click',e=>{if(e.target===$('logoutConfirmModal'))closeLogoutConfirmation()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('logoutConfirmModal')?.classList.contains('hidden'))closeLogoutConfirmation()});
if($('sessionChip')){$('sessionChip').onclick=e=>{e.stopPropagation();if(state.sessionUser)toggleSessionAccountMenu()};$('sessionChip').addEventListener('keydown',e=>{if(state.sessionUser&&(e.key==='Enter'||e.key===' ')){e.preventDefault();toggleSessionAccountMenu()}})}if($('sessionMenuChangePassword'))$('sessionMenuChangePassword').onclick=()=>{closeSessionAccountMenu();openSelfPasswordModal()};document.addEventListener('click',e=>{if(!e.target.closest('.session-account-wrap'))closeSessionAccountMenu()});if($('closeSelfPassword'))$('closeSelfPassword').onclick=closeSelfPasswordModal;if($('cancelSelfPassword'))$('cancelSelfPassword').onclick=closeSelfPasswordModal;if($('selfPasswordSubmit'))$('selfPasswordSubmit').onclick=submitSelfPasswordChange;['selfCurrentPassword','selfNewPassword','selfConfirmPassword'].forEach(id=>{if($(id))$(id).addEventListener('keydown',e=>{if(e.key==='Enter')submitSelfPasswordChange();if(e.key==='Escape')closeSelfPasswordModal()})});
if($('closeBranchDashboard'))$('closeBranchDashboard').onclick=closeBranchDashboardDetails;if($('cancelBranchDashboard'))$('cancelBranchDashboard').onclick=closeBranchDashboardDetails;if($('showBranchDashboardOrders'))$('showBranchDashboardOrders').onclick=()=>setDashboardBranchFilter($('showBranchDashboardOrders').dataset.branch||'');if($('branchDashboardModal'))$('branchDashboardModal').onclick=e=>{if(e.target===$('branchDashboardModal'))closeBranchDashboardDetails()};if($('closeDeviceOverview'))$('closeDeviceOverview').onclick=closeDeviceOverview;if($('doneDeviceOverview'))$('doneDeviceOverview').onclick=closeDeviceOverview;if($('deviceOverviewModal'))$('deviceOverviewModal').onclick=e=>{if(e.target===$('deviceOverviewModal'))closeDeviceOverview()};document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('branchDashboardModal')?.classList.contains('hidden'))closeBranchDashboardDetails();if(!$('deviceOverviewModal')?.classList.contains('hidden'))closeDeviceOverview();closeSessionAccountMenu()});
document.querySelectorAll('.step').forEach(b=>b.onclick=()=>{if(b.disabled)return;const p=b.dataset.page;if(p==='dashboard')return showPage('dashboard');if(p==='orders')return showPage('orders');if(p==='customer')return showPage('customer');if(p==='menu')return goToMenu();if(p==='review')return goToReview();});let t;
$('phone').oninput=()=>{
 const raw=$('phone').value,clean=phoneNorm(raw).slice(0,11);if(raw!==clean)$('phone').value=clean;
 renderPhoneSuggestions();clearTimeout(t);const p=clean,exact=validPhone(p)?customers()[p]:null,activePhone=phoneNorm(state.customer?.phone||'');
 if(activePhone&&activePhone!==p){state.customer=null;clearCustomerForm()}
 if(exact)t=setTimeout(lookupCustomer,120);
 else if(validPhone(p))t=setTimeout(lookupCustomer,200);
 else if(p.length){$('lookupMsg').textContent=/^0?$|^07\d{0,9}$/.test(p)?phoneRemainingMessage(11-p.length):phoneFormatMessage()}
 else $('lookupMsg').textContent=phoneStartMessage();updateOrderNavigationState();
};
$('phone').addEventListener('keydown',e=>{
 const buttons=phoneSuggestionButtons(),open=buttons.length&&!$('customerPhoneSuggestions').classList.contains('hidden');
 if(e.key==='ArrowDown'&&open){e.preventDefault();setPhoneSuggestionIndex(state.phoneSuggestionIndex<0?0:Math.min(buttons.length-1,state.phoneSuggestionIndex+1));return}
 if(e.key==='ArrowUp'&&open){e.preventDefault();setPhoneSuggestionIndex(state.phoneSuggestionIndex<0?buttons.length-1:Math.max(0,state.phoneSuggestionIndex-1));return}
 if(e.key==='Enter'){
  if(open&&state.phoneSuggestionIndex>=0){e.preventDefault();choosePhoneSuggestion(buttons[state.phoneSuggestionIndex]);return}
  const p=phoneNorm($('phone').value);if(validPhone(p)){e.preventDefault();lookupCustomer();return}
 }
 if(e.key==='Escape')hidePhoneSuggestions();
});document.addEventListener('click',e=>{if(!e.target.closest('.phone-lookup-wrap'))hidePhoneSuggestions()});
$('blacklist').addEventListener('change',e=>{const enabled=e.currentTarget.checked,message=enabled?dashboardText('هل تريد إضافة هذا الزبون إلى القائمة السوداء؟','Add this customer to the blacklist?'):dashboardText('هل تريد إزالة هذا الزبون من القائمة السوداء؟','Remove this customer from the blacklist?');if(!window.confirm(message))e.currentTarget.checked=!enabled;updateCustomerControlVisibility()});$('blacklistReasonType').addEventListener('change',updateCustomerControlVisibility);
if($('customerProfileCard')){['input','change'].forEach(ev=>$('customerProfileCard').addEventListener(ev,()=>{updateCustomerProfileSaveVisibility();clearFlowValidation('profileValidationMsg');updateOrderNavigationState()}))}
$('saveProfile').onclick=saveProfile;
$('newAddress').onclick=openNewAddressEditor;
['firstName','lastName'].forEach(id=>$(id)?.addEventListener('input',e=>{const clean=stripNameNumbers(e.target.value);if(clean!==e.target.value)e.target.value=clean;clearFlowValidation('profileValidationMsg');updateCustomerProfileSaveVisibility();updateOrderNavigationState()}));
$('area').addEventListener('change',()=>{clearFlowValidation('addressValidationMsg');renderZonePreview();updateOrderNavigationState()});['street','addressDetails','addressLabel'].forEach(id=>$(id)?.addEventListener('input',()=>{clearFlowValidation('addressValidationMsg');updateOrderNavigationState()}));$('saveAddress').onclick=saveAddress;if($('cancelAddress'))$('cancelAddress').onclick=()=>closeAddressForm(true);$('toMenu').onclick=goToMenu;if($('repeatLast'))$('repeatLast').onclick=repeatLast;if($('confirmRepeatAddress'))$('confirmRepeatAddress').onclick=confirmRepeatAddressSelection;if($('backCustomer'))$('backCustomer').onclick=()=>showPage('customer');$('searchProduct').oninput=()=>{clearFlowValidation('posValidationMsg');renderPos()};$('toReview').onclick=goToReview;$('backMenu').onclick=goToMenu;$('payment').onchange=()=>{$('cashChangeWrap').classList.toggle('hidden',$('payment').value!=='Cash');clearFlowValidation('reviewValidationMsg')};$('confirmOrder').onclick=confirmOrder;$('reviewBranch').onchange=()=>{clearFlowValidation('reviewValidationMsg');onReviewBranchChanged()};if($('branchOverrideReasonSelect'))$('branchOverrideReasonSelect').onchange=()=>{clearFlowValidation('reviewValidationMsg');updateBranchOverrideReasonControls()};if($('branchOverrideOther'))$('branchOverrideOther').oninput=()=>{clearFlowValidation('reviewValidationMsg');updateBranchOverrideReasonControls()};
$('closeItem').onclick=()=>$('itemModal').classList.add('hidden');$('qtyMinus').onclick=()=>{$('modalQty').value=Math.max(1,+$('modalQty').value-1);lineTotal()};$('qtyPlus').onclick=()=>{$('modalQty').value=+$('modalQty').value+1;lineTotal()};$('modalQty').oninput=lineTotal;$('addItem').onclick=addItem;$('closeAction').onclick=()=>$('actionModal').classList.add('hidden');
$('closeCustom').onclick=closeCustomizer;$('saveCustom').onclick=()=>{if(currentRole()!=='Admin')return alert('Admin login required.');if(!state.customSku)return;const a=layout();a[state.customSku]={bg:$('customBg').value,fg:$('customFg').value,font:+$('customFont').value,pos:+$('customPos').value||1};save('cc6_layout',a);audit('POS layout updated',state.customSku);renderAdminPos();renderPos()};$('resetCustom').onclick=()=>{if(currentRole()!=='Admin')return alert('Admin login required.');const a=layout();delete a[state.customSku];save('cc6_layout',a);audit('POS button reset',state.customSku);renderAdminPos();renderPos()};$('resetAllCustom').onclick=()=>{if(currentRole()!=='Admin')return alert('Admin login required.');if(!confirm('Reset all POS customization?'))return;localStorage.removeItem('cc6_layout');audit('All POS customization reset','');renderAdminPos();renderPos()};

if($('adminProductSearch'))$('adminProductSearch').addEventListener('input',renderAdminPos);
if($('addMenuItemBtn'))$('addMenuItemBtn').onclick=()=>openMenuEditor();
if($('closeMenuEditor'))$('closeMenuEditor').onclick=()=>{$('menuEditorModal').classList.add('hidden');editingMenuSku=null};
if($('cancelMenuEditor'))$('cancelMenuEditor').onclick=()=>{$('menuEditorModal').classList.add('hidden');editingMenuSku=null};
if($('saveMenuItem'))$('saveMenuItem').onclick=()=>window.CCMenuCatalogAdmin.saveEditor();
if($('deleteMenuItem'))$('deleteMenuItem').onclick=deleteMenuEditorItem;
if($('copyItemAppearance'))$('copyItemAppearance').onclick=openAppearanceCopy;
if($('closeAppearanceCopy'))$('closeAppearanceCopy').onclick=closeAppearanceCopy;
if($('cancelAppearanceCopy'))$('cancelAppearanceCopy').onclick=closeAppearanceCopy;

document.querySelectorAll('[data-menu-editor-tab]').forEach(b=>b.onclick=()=>setMenuEditorTab(b.dataset.menuEditorTab));
['editItemBg','editItemFg','editItemFont','editItemName','editItemPrice'].forEach(id=>{const el=$(id);if(el){el.addEventListener('input',updateMenuAppearancePreview);el.addEventListener('change',updateMenuAppearancePreview)}});
if($('itemModifierGroupSearch'))$('itemModifierGroupSearch').oninput=decorateItemModifierPicker;
if($('showAssignedItemModifiers'))$('showAssignedItemModifiers').onclick=decorateItemModifierPicker;
if($('itemModifierGroupPicker'))$('itemModifierGroupPicker').addEventListener('change',()=>setTimeout(decorateItemModifierPicker,0));
if($('appearanceTargetSearch'))$('appearanceTargetSearch').oninput=renderAppearanceTargets;
if($('appearanceTargetCategory'))$('appearanceTargetCategory').onchange=renderAppearanceTargets;
if($('selectVisibleAppearanceTargets'))$('selectVisibleAppearanceTargets').onclick=selectVisibleAppearanceTargets;
if($('clearAppearanceTargets'))$('clearAppearanceTargets').onclick=clearAppearanceTargets;
if($('applyAppearanceCopy'))$('applyAppearanceCopy').onclick=applyAppearanceCopy;
if($('addModifierGroup'))$('addModifierGroup').onclick=addModifierGroupEditor;


document.querySelectorAll('.branch-tabs button').forEach(b=>b.onclick=()=>{state.branchTab=b.dataset.btab;document.querySelectorAll('.branch-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderBranch()});
document.querySelectorAll('.admin-tabs button').forEach(button=>{
 button.onclick=()=>{
  if(button.classList.contains('hidden'))return;
  if(button.dataset.customerAdminUrl){openStorefrontEditor();return}
  if(button.dataset.atab==='branch'){
   state.branchSettingsBranch=null;
   if(!state.branchDirectoryEdit?.busy)closeBranchDirectoryEdit();
  }
  if(button.dataset.atab==='areas')closeAreaRecord();
  activateAdminTab(button.dataset.atab,button.dataset.customerChannelTab||'');
  if(!($('adminApp').classList.contains('cc-admin-portal')&&adminSidebarMedia?.matches)){
   setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.focus();
  }
 };
});
document.querySelectorAll('[data-admin-shortcut]').forEach(button=>{
 button.onclick=()=>{
  const tab=button.dataset.adminShortcut;
  activateAdminTab(tab,tab==='customer'?'overview':'');
  const heading=$(adminTabPanels[tab])?.querySelector('h1');
  if(heading){heading.tabIndex=-1;heading.focus()}
 };
});
if($('adminContinueStorefront'))$('adminContinueStorefront').onclick=openStorefrontEditor;
adminSidebarMedia?.addEventListener?.('change',()=>{
 if(!$('adminApp').classList.contains('hidden'))setAdminSidebarCollapsed(true);
});
setAdminSidebarCollapsed(true);
if($('adminSidebarLauncher'))$('adminSidebarLauncher').onclick=()=>{setAdminSidebarCollapsed(false);requestAnimationFrame(()=>document.querySelector('#adminNavigation button.active:not(.hidden)')?.focus())};
if($('adminSidebarToggle'))$('adminSidebarToggle').onclick=()=>{setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.focus()};
if($('adminSidebarBackdrop'))$('adminSidebarBackdrop').onclick=()=>{setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.focus()};
document.querySelectorAll('[data-settings-tab]').forEach(b=>b.onclick=()=>setSettingsTab(b.dataset.settingsTab));if($('areaResetFilters'))$('areaResetFilters').onclick=()=>{$('areaManagementSearch').value='';$('areaManagementBranchFilter').value='';renderAreaRoutes()};if($('userResetFilters'))$('userResetFilters').onclick=()=>{$('userSearch').value='';$('userStatusFilter').value='all';renderUsers()};if($('auditResetFilters'))$('auditResetFilters').onclick=()=>{$('auditSearch').value='';$('auditBranchFilter').value='';$('auditUserFilter').value='';$('auditDateFrom').value='';$('auditDateTo').value='';renderAudit()};document.addEventListener('keydown',e=>{if($('adminApp')?.classList.contains('hidden'))return;if(e.key==='Escape'){if($('deliveryBoundaryDialog')?.open)return;if($('adminApp')?.classList.contains('cc-admin-nav-open')){setAdminSidebarCollapsed(true);$('adminSidebarLauncher')?.focus();return}document.querySelectorAll('.admin-action-menu[open],.cc-row-menu[open]').forEach(d=>d.removeAttribute('open'))}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();const modifierSearch={catalog:'modifierChannelSearch',online:'ccModifierGroupSelect',assignments:'bulkModifierItemSearch','website-assignments':'modifierWebsiteSearch'};const map={areas:'areaManagementSearch',pos:'adminProductSearch',categories:'categoryManagerSearch',modifiers:modifierSearch[$('adminModifiers').dataset.view],users:'userSearch',audit:'auditSearch'};$(map[state.adminTab])?.focus()}});
document.querySelectorAll('[data-admin-jump]').forEach(b=>b.onclick=()=>activateAdminTab(b.dataset.adminJump));

document.querySelectorAll('[data-bmstep]').forEach(b=>b.onclick=()=>{if(b.classList.contains('hidden'))return;state.branchMgmtStep=b.dataset.bmstep;renderBranchManagement()});
$('branchSettingsRows').onclick=event=>{
 const action=event.target.closest('[data-branch-action]');
 if(action){beginBranchDirectoryEdit(action.dataset.branchAction,action.dataset.branch);return;}
 if(state.branchDirectoryEdit?.busy)return;
 const button=event.target.closest('[data-open-branch]');
 if(!button)return;
 state.branchSettingsBranch=button.dataset.openBranch;
 state.branchMgmtStep='load';
 renderBranchManagement();
 $('branchSettingsName').focus();
};
$('startAddBranch').onclick=()=>{
 if(state.branchDirectoryEdit?.busy)return;
 if(state.branchDirectoryEdit?.type==='add')closeBranchDirectoryEdit(true);
 else beginBranchDirectoryEdit('add');
};
$('showInactiveBranches').onchange=()=>{
 if(state.branchDirectoryEdit?.busy){$('showInactiveBranches').checked=!$('showInactiveBranches').checked;return;}
 closeBranchDirectoryEdit();
 renderBranchSettingsList(true);
};
$('adminBranch').addEventListener('click',event=>{
 if(event.target.closest('[data-cancel-branch-edit]')&&!state.branchDirectoryEdit?.busy)closeBranchDirectoryEdit(true);
});
$('adminBranch').addEventListener('submit',event=>{
 if(!event.target.matches('#addBranchForm,[data-branch-form]'))return;
 event.preventDefault();
 void saveBranchDirectoryEdit(event.target);
});
$('adminBranch').addEventListener('keydown',event=>{
 if(event.key==='Escape'&&event.target.closest('#addBranchForm,[data-branch-form]')&&!state.branchDirectoryEdit?.busy){
  event.stopPropagation();
  closeBranchDirectoryEdit(true);
 }
});
$('backToBranchList').onclick=()=>{
 const branch=state.branchSettingsBranch;
 state.branchSettingsBranch=null;
 window.CCCustomerChannelAdmin?.renderWebsiteBranch(null);
 renderBranchManagement();
 $('branchSettingsRows').querySelector(`[data-open-branch="${CSS.escape(branch||'')}"]`)?.focus();
};
if($('userRole'))$('userRole').onchange=updateUserBranchVisibility;if($('saveUserBtn'))$('saveUserBtn').onclick=saveUserAccount;if($('cancelUserEditBtn'))$('cancelUserEditBtn').onclick=closeUserEditor;if($('closeUserEditor'))$('closeUserEditor').onclick=closeUserEditor;if($('addUserBtn'))$('addUserBtn').onclick=openNewUserEditor;if($('refreshUsersBtn'))$('refreshUsersBtn').onclick=loadUsers;if($('userSearch'))$('userSearch').oninput=renderUsers;if($('userStatusFilter'))$('userStatusFilter').onchange=renderUsers;if($('addBranchOverrideReason'))$('addBranchOverrideReason').onclick=addBranchOverrideReason;if($('newBranchOverrideReason'))$('newBranchOverrideReason').addEventListener('keydown',e=>{if(e.key==='Enter')addBranchOverrideReason()});if($('addOrderRejectionReason'))$('addOrderRejectionReason').onclick=()=>addOutcomeReason('order-rejections');if($('newOrderRejectionReason'))$('newOrderRejectionReason').addEventListener('keydown',e=>{if(e.key==='Enter')addOutcomeReason('order-rejections')});if($('addModificationRejectionReason'))$('addModificationRejectionReason').onclick=()=>addOutcomeReason('modification-rejections');if($('newModificationRejectionReason'))$('newModificationRejectionReason').addEventListener('keydown',e=>{if(e.key==='Enter')addOutcomeReason('modification-rejections')});if($('addFailedDeliveryReason'))$('addFailedDeliveryReason').onclick=()=>addOutcomeReason('failed-deliveries');if($('newFailedDeliveryReason'))$('newFailedDeliveryReason').addEventListener('keydown',e=>{if(e.key==='Enter')addOutcomeReason('failed-deliveries')});resetUserEditor();
$('menuOnlineRefresh').onclick=()=>window.CCCustomerChannelAdmin?.refresh();
$('modifierOnlineRefresh').onclick=()=>window.CCCustomerChannelAdmin?.refresh();
$('openDeliverySettings').onclick=()=>{setDeliverySettingsView(true);$('backFromDeliverySettings').focus();};
$('backFromDeliverySettings').onclick=()=>{showDeliveryAreaList();$('openDeliverySettings').focus();};
$('backToDeliveryAreas').onclick=()=>{
 const areaId=state.editingAreaRouteId||state.editingWebsiteAreaId;
 showDeliveryAreaList();
 const key=CSS.escape(areaId||'');
 ($('zoneList').querySelector(`[data-area-edit="${key}"],[data-website-area-edit="${key}"]`)||$('newAreaBtn')).focus();
};
$('areaManagementSearch').oninput=renderAreaRoutes;
$('areaManagementBranchFilter').onchange=renderAreaRoutes;
$('zoneList').onclick=event=>{
 const button=event.target.closest('[data-area-edit],[data-website-area-edit]');
 if(!button)return;
 if(button.dataset.areaEdit){editAreaRoute(button.dataset.areaEdit);return;}
 const onlineArea=window.CCCustomerChannelAdmin?.websiteArea(button.dataset.websiteAreaEdit);
 if(onlineArea)showAreaRecord(null,onlineArea);
};
$('newAreaBtn').onclick=()=>showAreaRecord(null);
$('zoneBranch').onchange=$('zoneBackupMode').onchange=()=>renderBackupBranchConfig({backups:collectBackups()});
$('saveAreaRoute').onclick=saveAreaRoute;
$('deleteAreaFromRecord').onclick=()=>deleteAreaRoute(state.editingAreaRouteId);
if($('auditSearch'))$('auditSearch').oninput=renderAudit;if($('auditBranchFilter'))$('auditBranchFilter').onchange=renderAudit;if($('auditUserFilter'))$('auditUserFilter').onchange=renderAudit;if($('auditDateFrom'))$('auditDateFrom').onchange=renderAudit;if($('auditDateTo'))$('auditDateTo').onchange=renderAudit;$('hoursBranch').onchange=renderHours;$('saveHours').onclick=saveWeeklyHours;
function renderDeliveryLists(){
 if($('adminApp').classList.contains('hidden'))return;
 if(state.adminTab==='areas')renderAreaRoutes();
 if(state.adminTab==='branch')renderBranchSettingsList();
}
document.addEventListener('cc:delivery-list-changed',renderDeliveryLists);
document.addEventListener('cc:delivery-settings-loaded',()=>{
 renderDeliveryLists();
 if($('adminApp').classList.contains('hidden'))return;
 if(state.adminTab==='branch'&&state.branchMgmtStep==='website'&&state.branchSettingsBranch)window.CCCustomerChannelAdmin?.renderWebsiteBranch(state.branchSettingsBranch);
 if(state.adminTab==='areas'&&!$('areaRoutingRecord').classList.contains('hidden'))renderAreaWebsiteSettings();
});
function rerenderForLanguageChange(){
 renderSessionChip();renderLiveChip();
 if(!$('callApp')?.classList.contains('hidden'))showPage(state.page||'dashboard');
 if(!$('branchApp')?.classList.contains('hidden'))renderBranch();
 if(!$('adminApp')?.classList.contains('hidden')){
  const deliverySettingsOpen=state.adminTab==='areas'&&!$('deliverySettingsPanel').classList.contains('hidden');
  configureAdminTabs(deliverySettingsOpen?'settings':undefined);
  setAdminSidebarCollapsed($('adminApp').classList.contains('cc-admin-nav-collapsed'));
 }
 if(!$('deviceOverviewModal')?.classList.contains('hidden'))openDeviceOverview();
 if(!$('branchDashboardModal')?.classList.contains('hidden')){const branch=$('showBranchDashboardOrders')?.dataset.branch;if(branch)openBranchDashboardDetails(branch)}
}
document.addEventListener('cc:languagechange',rerenderForLanguageChange);
seed();migrateLegacyOrderStatuses();initSelectors();renderBranchOverrideReasonOptions(false);renderCategories();renderPos();renderAdminPos();renderHours();renderAudit();showPage('dashboard');$('callApp').classList.add('hidden');$('branchApp').classList.add('hidden');$('adminApp').classList.add('hidden');$('accessHome').classList.remove('hidden');setInterval(tick,15000);setInterval(updateOrderTimers,1000);setInterval(()=>{if(currentRole()==='Call Center Agent'&&state.page==='dashboard')renderCallCenterBranchStatus()},5000);updateOrderTimers();renderAreaOptions();setLiveChip('ready to login',false);restoreLiveSession();

if(androidDeviceBranch()){
 document.body.classList.add('android-branch-device');
 const note=$('deviceBranchLoginNote');if(note){note.textContent='This device is locked to '+androidDeviceBranch()+'. Use a Branch Manager account assigned to this branch.';note.classList.remove('hidden')}
}
