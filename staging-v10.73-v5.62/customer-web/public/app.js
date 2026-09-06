(()=>{
'use strict';
const C=window.CC_CONFIG;
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const fmt=n=>`${Math.round(Number(n)||0).toLocaleString('en-US')} ${t('currency')}`;
const store={get(k,d=null){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))},del(k){localStorage.removeItem(k)}};
const T={
 ar:{home:'الرئيسية',menu:'القائمة',search:'بحث',orders:'طلباتي',cart:'السلة',drinks:'مشروبات',delivery:'توصيل',pickup:'استلام من الفرع',change:'تغيير',offers:'العروض',explore:'استكشف القائمة',viewAll:'عرض الكل',best:'الأكثر طلباً',add:'إضافة',customizable:'قابل للتخصيص',noResults:'لا توجد نتائج',searchMenu:'ابحث في القائمة',login:'تسجيل الدخول',logout:'تسجيل الخروج',profile:'الحساب',addresses:'العناوين',language:'الإنجليزية',subtotal:'المجموع الفرعي',deliveryFee:'رسوم التوصيل',discount:'الخصم',total:'المجموع',placeOrder:'إرسال الطلب',reviewOrder:'مراجعة الطلب',checkingQuote:'جاري التحقق...',assignedBranch:'الفرع المخصص',deliveryProvider:'مزود التوصيل',estimatedTime:'الوقت المتوقع',minutes:'دقيقة',deliveryAddress:'عنوان التوصيل',viewCart:'عرض السلة',applyPromo:'تطبيق كوبون',promoPlaceholder:'رمز العرض',cash:'نقداً',payment:'طريقة الدفع',addMore:'إضافة منتجات أخرى',emptyCart:'سلتك فارغة',startOrder:'ابدأ الطلب من القائمة',selectAddress:'اختر عنوان التوصيل',selectBranch:'اختر فرع الاستلام',addAddress:'إضافة عنوان',save:'حفظ',area:'المنطقة',street:'الشارع',details:'تفاصيل إضافية',label:'اسم العنوان',firstName:'الاسم الأول',lastName:'اسم العائلة',phone:'رقم الهاتف',getOtp:'إرسال الرمز',otp:'رمز التحقق',verify:'تحقق',skip:'تصفح بدون تسجيل',completeProfile:'أكمل بياناتك',track:'تتبع الطلب',orderHistory:'سجل الطلبات',noOrders:'لا توجد طلبات بعد',orderAgain:'اطلب مرة أخرى',accepted:'قيد التحضير',dispatched:'خرج للتوصيل',readyPickup:'جاهز للاستلام',delivered:'تم التوصيل',pickedUp:'تم الاستلام',waiting:'بانتظار قبول الفرع',cancelled:'ملغي',settings:'الإعدادات',favorites:'المفضلة',menuLoading:'جاري تحميل القائمة...',chooseService:'اختر نوع الطلب',cashOnly:'الدفع نقداً عند الاستلام',promoApplied:'تم تطبيق العرض',remove:'حذف',edit:'تعديل',required:'مطلوب',reset:'إعادة تعيين',addToCart:'أضف إلى السلة',quantity:'الكمية',branchBusy:'الفرع مشغول',open:'متاح',closed:'غير متاح',welcome:'أهلاً بك في سيتي سنتر',welcomeSub:'اطلب وجبتك بسهولة، ونحن نوصلها إليك.',loginToOrder:'سجّل الدخول لإكمال الطلب',phoneHint:'أدخل رقمك العراقي',otpHint:'أدخل الرمز المكون من 6 أرقام',staging:'اختبار',retry:'إعادة المحاولة',loadError:'تعذر تحميل التطبيق. يرجى المحاولة مرة أخرى.',generalError:'حدث خطأ. يرجى المحاولة مرة أخرى.',networkError:'تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.',untranslated:'الاسم غير متوفر بالعربية',brand:'سيتي سنتر'},
 en:{home:'Home',menu:'Menu',search:'Search',orders:'Orders',cart:'Cart',drinks:'Drinks',delivery:'Delivery',pickup:'Pickup',change:'Change',offers:'Offers',explore:'Explore Menu',viewAll:'View all',best:'Bestsellers',add:'Add',customizable:'customisable',noResults:'No results found',searchMenu:'Search menu',login:'Login',logout:'Sign out',profile:'Profile',addresses:'Addresses',language:'عربي',subtotal:'Sub Total',deliveryFee:'Delivery',discount:'Discount',total:'Total',placeOrder:'Place Order',reviewOrder:'Review Order',checkingQuote:'Checking...',assignedBranch:'Assigned branch',deliveryProvider:'Delivery provider',estimatedTime:'Estimated time',minutes:'min',deliveryAddress:'Delivery address',viewCart:'View Cart',applyPromo:'Apply Coupon',promoPlaceholder:'Promo code',cash:'Cash',payment:'Payment',addMore:'Add more items',emptyCart:'Your cart is empty',startOrder:'Explore the menu to start an order',selectAddress:'Select delivery address',selectBranch:'Select pickup branch',addAddress:'Add address',save:'Save',area:'Area',street:'Street',details:'More details',label:'Address label',firstName:'First name',lastName:'Last name',phone:'Mobile number',getOtp:'Get OTP',otp:'OTP code',verify:'Verify',skip:'Skip login & continue',completeProfile:'Complete your profile',track:'Track Order',orderHistory:'Order History',noOrders:'No orders yet',orderAgain:'Order again',accepted:'Preparing',dispatched:'On the way',readyPickup:'Ready for pickup',delivered:'Delivered',pickedUp:'Picked up',waiting:'Waiting for branch',cancelled:'Cancelled',settings:'Settings',favorites:'Favorites',menuLoading:'Loading menu...',chooseService:'Choose order type',cashOnly:'Cash on delivery / pickup',promoApplied:'Promotion applied',remove:'Remove',edit:'Edit',required:'Required',reset:'Reset',addToCart:'Add to cart',quantity:'Quantity',branchBusy:'Busy',open:'Available',closed:'Unavailable',welcome:'Welcome to City Center',welcomeSub:'Order your favorites quickly and easily.',loginToOrder:'Login to complete your order',phoneHint:'Enter your Iraqi mobile number',otpHint:'Enter the 6 digit code',staging:'STAGING',retry:'Retry',loadError:'Could not load the app. Please try again.',generalError:'Something went wrong. Please try again.',networkError:'Could not reach the server. Check your connection and try again.',untranslated:'Name unavailable',brand:'City Center'}
};
const AUTH_TEXT={
 ar:{signIn:'تسجيل الدخول',signUp:'إنشاء حساب',email:'البريد الإلكتروني',password:'كلمة المرور',newCustomer:'ليس لديك حساب؟',existingCustomer:'لديك حساب بالفعل؟',createAccount:'إنشاء حساب جديد',backToSignIn:'العودة لتسجيل الدخول',emailHint:'استخدم بريدك الإلكتروني وكلمة المرور',passwordHint:'8 أحرف على الأقل',checkEmail:'تحقق من بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول.',accountReady:'تم تسجيل الدخول',phoneRequired:'أضف رقم هاتفك لإكمال الحساب',contactNote:'سنستخدم رقم الهاتف للتواصل بخصوص الطلب والتوصيل.',invalidEmail:'أدخل بريداً إلكترونياً صحيحاً',invalidPassword:'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل',invalidPhone:'أدخل رقم هاتف عراقي صحيحاً'},
 en:{signIn:'Sign in',signUp:'Create account',email:'Email address',password:'Password',newCustomer:'New to City Center?',existingCustomer:'Already have an account?',createAccount:'Create a new account',backToSignIn:'Back to sign in',emailHint:'Use your email and password',passwordHint:'At least 8 characters',checkEmail:'Check your email to confirm the account, then sign in.',accountReady:'Signed in successfully',phoneRequired:'Add your phone number to complete the account',contactNote:'We will use this number to contact you about orders and delivery.',invalidEmail:'Enter a valid email address',invalidPassword:'Password must be at least 8 characters',invalidPhone:'Enter a valid Iraqi phone number'}
};
Object.assign(T.ar,{appTitle:'سيتي سنتر — تطبيق الطلبات',currency:'د.ع',mainNavigation:'التنقل الرئيسي',deliverTo:'توصيل إلى:',pickupFrom:'الاستلام من',locationPrompt:'حدد موقعك للحصول على الأسعار الدقيقة',homeArea:'المنصور',homeBranch:'فرع المنصور',cartShort:'عربة',carDelivery:'توصيل للسيارة',comingSoon:'سيتوفر هذا الخيار قريباً',exclusiveOffers:'عروض حصرية',exclusiveTitle:'عرض سيتي سنتر الحصري',favouriteMealTitle:'وجبتك المفضلة بسعر أفضل',welcomeOffer:'عرض ترحيبي',familyOffer:'عائلة سيتي سنتر',testLabel:'(تجريبي)',ordersOver:'على الطلبات فوق',newLabel:'جديد',exclusiveLabel:'حصري',discountSuffix:'خصم',bestsellers:'أفضل المبيعات',bestOffers:'أفضل العروض',bestsellerBadge:'الأفضل مبيعاً',newOffer:'عرض جديد',limitedTime:'لفترة محدودة',mealFallback:'وجبة سيتي سنتر المميزة',brandTagline:'طعم تحبه · جودة تثق بها',rewardsTitle:'انضم الآن واحصل على مكافآت مع كل طلب',getStarted:'ابدأ الآن',tryAnother:'جرّب اسم منتج أو فئة أخرى.',loginOrders:'سجّل الدخول لعرض طلباتك وتتبعها.',apply:'تطبيق',itemNote:'ملاحظات على المنتج',namesRequired:'الاسم الأول واسم العائلة مطلوبان',homeAddress:'المنزل',noOffers:'لا توجد عروض حالياً',firstOrderOnly:'لأول طلب فقط',minimum:'حد أدنى',useOffer:'استخدم العرض',orderNow:'اطلب الآن',favouritesDescription:'اطلب من قائمة أصنافك المفضلة',pickupRestaurant:'الاستلام من المطعم',pickupDescription:'اطلب أونلاين وتجاوز الطابور',orderCreated:'تم إنشاء الطلب',welcomeArtworkAlt:'طلب الطعام من سيتي سنتر',invalidCredentials:'البريد الإلكتروني أو كلمة المرور غير صحيحة',emailNotConfirmed:'يرجى تأكيد بريدك الإلكتروني أولاً',emailExists:'يوجد حساب مسجل بهذا البريد الإلكتروني'});
Object.assign(T.en,{appTitle:'City Center — Customer Web App',currency:'IQD',mainNavigation:'Main navigation',deliverTo:'Deliver to:',pickupFrom:'Pickup from',locationPrompt:'Choose your location for accurate prices',homeArea:'Mansour',homeBranch:'Mansour Branch',cartShort:'Cart',carDelivery:'Car delivery',comingSoon:'This option is coming soon',exclusiveOffers:'Exclusive offers',exclusiveTitle:'City Center Exclusive',favouriteMealTitle:'Your favourite meal for less',welcomeOffer:'Welcome offer',familyOffer:'City Center Family',testLabel:'(Test)',ordersOver:'Orders over',newLabel:'NEW',exclusiveLabel:'EXCLUSIVE',discountSuffix:'OFF',bestsellers:'Bestsellers',bestOffers:'Best offers',bestsellerBadge:'BESTSELLER',newOffer:'NEW OFFER',limitedTime:'Limited time only',mealFallback:'A City Center favourite meal',brandTagline:'The taste you love · quality you trust',rewardsTitle:'Join now and earn rewards with every order',getStarted:'Get started',tryAnother:'Try another product or category name.',loginOrders:'Login to view and track your orders.',apply:'Apply',itemNote:'Item note',namesRequired:'First and last name are required',homeAddress:'Home',noOffers:'No offers right now',firstOrderOnly:'First order only',minimum:'Min',useOffer:'Apply',orderNow:'Order now',favouritesDescription:'Order from your favourite items',pickupRestaurant:'Pick up from restaurant',pickupDescription:'Order online and skip the queue',orderCreated:'Order created',welcomeArtworkAlt:'City Center customer ordering food',invalidCredentials:'Incorrect email or password',emailNotConfirmed:'Please confirm your email first',emailExists:'An account already exists with this email'});
Object.assign(T.ar,{deliveryOnly:'توصيل فقط',modernHeroLine1:'اطلب هسه',modernHeroLine2:'ونوصّلك للباب',yourArea:'منطقتك',time:'الوقت',fee:'الأجرة',categories:'الأقسام',allCategories:'كل الأقسام',productsCount:'صنف',searchResults:'نتائج البحث',weeklyOffer:'عرض هذا الأسبوع',deliveryAfter:'التوصيل بعد',perItem:'للواحدة',checkout:'إتمام الطلب',asap:'في أسرع وقت',cardPayment:'الدفع بالبطاقة',comingSoonShort:'قريباً',myAccount:'حسابي',myAddresses:'عناويني',orderNotifications:'إشعارات الطلب',deliveryAreasFees:'مناطق التوصيل والأجور',signedOutHint:'سجّل الدخول لحفظ عناوينك ومتابعة طلباتك',editProfile:'تعديل البيانات',productImage:'صورة الصنف',whatToday:'شنو تحب اليوم؟',categoriesIntro:'من الشاورما للبيتزا للكنتاكي — كلها توصل سخنة.',categoryImage:'صورة القسم',menuTab:'المنيو',cartTab:'السلة',ordersTab:'طلباتي',accountTab:'حسابي',itemsLabel:'الأصناف',discountCode:'كود الخصم',cartSubtotalLabel:'المجموع',cartDeliveryFeeLabel:'أجرة التوصيل',grandTotalLabel:'الإجمالي',sendOrder:'أرسل الطلب',addToCartShort:'أضف للسلة',optional:'اختياري'});
Object.assign(T.en,{deliveryOnly:'Delivery only',modernHeroLine1:'Order now',modernHeroLine2:'Delivered to your door',yourArea:'Your area',time:'Time',fee:'Fee',categories:'Categories',allCategories:'All categories',productsCount:'items',searchResults:'Search results',weeklyOffer:'This week’s offer',deliveryAfter:'delivery in',perItem:'each',checkout:'Checkout',asap:'As soon as possible',cardPayment:'Card payment',comingSoonShort:'Coming soon',myAccount:'My account',myAddresses:'My addresses',orderNotifications:'Order notifications',deliveryAreasFees:'Delivery areas and fees',signedOutHint:'Sign in to save addresses and track your orders',editProfile:'Edit details',productImage:'Product image',whatToday:'What are you craving today?',categoriesIntro:'From shawarma and pizza to fried chicken — delivered hot.',categoryImage:'Category image',menuTab:'Menu',cartTab:'Cart',ordersTab:'Orders',accountTab:'Account',itemsLabel:'Items',discountCode:'Discount code',cartSubtotalLabel:'Subtotal',cartDeliveryFeeLabel:'Delivery fee',grandTotalLabel:'Total',sendOrder:'Send order',addToCartShort:'Add to cart',optional:'Optional'});
const THEME_FONTS={system:'-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,Arial,sans-serif',tajawal:'Tajawal,Tahoma,Arial,sans-serif',cairo:'Cairo,Tahoma,Arial,sans-serif',noto:'"Noto Sans Arabic",Tahoma,Arial,sans-serif',arial:'Arial,Tahoma,sans-serif'};
function themeData(){return state?.bootstrap?.theme||{}}
function themeCopy(language,key){const source=language==='ar'?themeData().copy_ar:themeData().copy_en;return source&&Object.prototype.hasOwnProperty.call(source,key)?String(source[key]):null}
function t(key){const custom=themeCopy(state?.lang||C.defaultLanguage||'ar',key);return custom!==null?custom:(T[state?.lang||C.defaultLanguage||'ar']?.[key]||T.en[key]||key)}
function authText(key){const custom=themeCopy(state?.lang||C.defaultLanguage||'ar',`auth.${key}`);return custom!==null?custom:(AUTH_TEXT[state?.lang||C.defaultLanguage||'ar']?.[key]||AUTH_TEXT.en[key]||key)}
function themeAsset(key,fallback=''){const value=themeData().assets?.[key];return (typeof value==='string'?value:value?.url)||fallback}
function symbol(key,fallback){const url=themeAsset(key);return url?`<img class="theme-symbol" src="${esc(url)}" alt="">`:fallback}
function applyTheme(){
 const root=document.documentElement,theme=themeData(),colors=theme.colors||{},typography=theme.typography||{};
 const vars={primary:'--cc-red',accent:'--cc-blue',background:'--bg',surface:'--card',text:'--ink',muted:'--muted',border:'--line',success:'--ok',danger:'--danger',warning:'--warning',navigation:'--navigation',navigationText:'--navigation-text'};
 Object.entries(vars).forEach(([key,name])=>{if(/^#[0-9a-f]{6}$/i.test(colors[key]||''))root.style.setProperty(name,colors[key])});
 const fontKey=state.lang==='ar'?typography.fontAr:typography.fontEn;
 const selectedFont=fontKey&&fontKey!=='system'?THEME_FONTS[fontKey]:null;
 root.style.setProperty('--cc-font-family',selectedFont||(state.lang==='ar'?'"IBM Plex Sans Arabic",Tahoma,Arial,sans-serif':THEME_FONTS.system));
 root.style.setProperty('--cc-heading-family',selectedFont||(state.lang==='ar'?'"Noto Kufi Arabic",Tahoma,Arial,sans-serif':THEME_FONTS.system));
 root.style.setProperty('--cc-text-scale',String(Math.max(.75,Math.min(1.5,Number(typography.scale||100)/100))));
 root.style.setProperty('--cc-heading-weight',String(typography.headingWeight||900));
 root.style.setProperty('--cc-body-weight',String(typography.bodyWeight||500));
}
function applyTextScale(scope){
 const scale=Math.max(.75,Math.min(1.5,Number(themeData().typography?.scale||100)/100));
 if(!scope||scale===1)return;
 const elements=[scope,...scope.querySelectorAll('*')];
 for(const element of elements){
  if(!(element instanceof HTMLElement)||['IMG','SVG','PATH'].includes(element.tagName))continue;
  const formControl=['BUTTON','INPUT','SELECT','TEXTAREA'].includes(element.tagName);
  const directText=[...element.childNodes].some(node=>node.nodeType===Node.TEXT_NODE&&node.textContent.trim());
  if(!formControl&&!directText)continue;
  const size=Number.parseFloat(getComputedStyle(element).fontSize);
  if(Number.isFinite(size)&&size>0)element.style.fontSize=`${Math.max(8,size*scale).toFixed(2)}px`;
 }
}
function sessionFromAuthRedirect(){
 const params=new URLSearchParams((location.hash||'').replace(/^#/,''));
 const accessToken=params.get('access_token'),refreshToken=params.get('refresh_token');
 if(!accessToken||!refreshToken)return null;
 const session={access_token:accessToken,refresh_token:refreshToken,expires_in:Number(params.get('expires_in')||3600),token_type:params.get('token_type')||'bearer'};
 store.set('cc_session',session);
 store.set('cc_welcome_seen',true);
 history.replaceState(null,'',`${location.pathname}${location.search}#home`);
 return session;
}
const redirectSession=sessionFromAuthRedirect();
const state={
 lang:store.get('cc_lang',C.defaultLanguage||'ar'), bootstrap:null, loading:true, error:'', view:(location.hash||'#home').slice(1),
 welcomeSeen:Boolean(store.get('cc_welcome_seen',false)),
 service:'delivery', selectedAddressId:store.get('cc_address',null), selectedBranchId:store.get('cc_branch',null),
 cart:store.get('cc_cart',[]), favorites:new Set(store.get('cc_favs',[])), promoCode:store.get('cc_promo',''),
 session:redirectSession||store.get('cc_session',null), profile:null, addresses:[], orders:[], activeCategory:null, search:'', quote:null, drawer:false,
 customizing:null, customizeSelections:{}, customizeQty:1, customizeNote:'', customizeEditIndex:null, lastOrder:null, orderNotifications:store.get('cc_order_notifications',true)!==false, networkBusy:false
};
let heroIndex=0;
let heroTimer=null;
const HERO_AUTOPLAY_MS=4200;
const APP_STARTED_AT=Date.now();
const SPLASH_MIN_MS=1200;
const minimumSplash=()=>new Promise(resolve=>setTimeout(resolve,Math.max(0,SPLASH_MIN_MS-(Date.now()-APP_STARTED_AT))));
function setLang(l){state.lang=l;store.set('cc_lang',l);document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';document.title=t('appTitle');render();}
function localizedErrorMessage(message){const value=String(message||'').trim();if(/invalid login|invalid credentials|email.*password|password.*email/i.test(value))return t('invalidCredentials');if(/email not confirmed/i.test(value))return t('emailNotConfirmed');if(/already registered|already exists/i.test(value))return t('emailExists');if(/failed to fetch|network|timeout|connection|cannot reach/i.test(value))return t('networkError');if(state.lang!=='ar')return value||t('generalError');return /[A-Za-z]/.test(value)?t('generalError'):(value||t('generalError'))}
function toast(msg,type=''){const root=$('#toast-root');if(!root)return;const el=document.createElement('div');el.className=`toast ${type}`;el.textContent=type==='error'?localizedErrorMessage(msg):msg;root.appendChild(el);applyTextScale(el);setTimeout(()=>el.remove(),3500)}
function setHash(v){state.view=v;location.hash=v;render();}
function saveCart(){store.set('cc_cart',state.cart);state.quote=null}
function cartCount(){return state.cart.reduce((a,x)=>a+(x.qty||1),0)}
function cartSubtotal(){return state.cart.reduce((s,x)=>s+(x.unitPrice||0)*(x.qty||1),0)}
function currentAddress(){return state.addresses.find(a=>a.id===state.selectedAddressId)||null}
function addressKey(a){return [a?.label,a?.area,a?.street,a?.details].map(x=>String(x||'').trim().toLocaleLowerCase()).join('|')}
function uniqueAddresses(rows=[]){const seen=new Set();return rows.filter(a=>{const key=addressKey(a);if(seen.has(key))return false;seen.add(key);return true})}
function currentBranch(){return state.bootstrap?.branches?.find(b=>b.id===state.selectedBranchId)||null}
function hasArabic(value){return /[\u0600-\u06ff]/.test(String(value||''))}
function arabicValue(primary,...fallbacks){if(hasArabic(primary))return primary;const translated=fallbacks.find(hasArabic);return translated||t('untranslated')}
function localName(x={}){return state.lang==='ar'?arabicValue(x.name_ar,x.name_en,x.legacy_name):(x.name_en||x.name_ar||x.legacy_name||'')}
function itemName(x={}){return state.lang==='ar'?arabicValue(x.name_ar,x.name_en):(x.name_en||x.name_ar||'')}
function itemDesc(x={}){if(state.lang==='ar')return x.description_ar||([x.description_en].find(hasArabic)||'');return x.description_en||x.description_ar||''}
function areaRoute(area){const raw=typeof area==='string'?area:area?.area;return (state.bootstrap?.areas||[]).find(route=>String(route.id)===String(area?.id)||route.area===raw)||null}
function areaName(area){const route=areaRoute(area)||area||{};return state.lang==='ar'?arabicValue(route.name_ar,route.name_en,route.area):(route.name_en||route.area||'')}
const ARABIC_BRANCH_NAMES={'Babylon Mall':'مول بابل','Baghdad Mall':'بغداد مول','Harithiya':'الحارثية','Jadriya Mall':'مول الجادرية','Mansour Mall':'مول المنصور','Naseem':'النسيم'};
function branchName(branchId,raw=''){const branch=(state.bootstrap?.branches||[]).find(item=>String(item.id||item.branch_id)===String(branchId));if(branch)return localName(branch);if(state.lang==='ar')return ARABIC_BRANCH_NAMES[raw]||arabicValue('',raw);return raw||''}
function providerName(providerId,raw=''){const provider=(state.bootstrap?.providers||[]).find(item=>String(item.id)===String(providerId));if(provider)return localName(provider);return state.lang==='ar'?arabicValue('',raw):(raw||'')}
function cartItemName(row){const item=(state.bootstrap?.items||[]).find(entry=>entry.id===row.itemId);return item?itemName(item):(state.lang==='ar'?arabicValue('',row.name):row.name||'')}
function cartModifierName(modifier){const option=(state.bootstrap?.modifierOptions||[]).find(entry=>entry.id===modifier.id);return option?localName(option):(state.lang==='ar'?arabicValue('',modifier.name):modifier.name||'')}
function icon(name){
 const custom=themeAsset(name);if(custom)return `<img class="ui-icon custom-ui-icon" src="${esc(custom)}" alt="">`;
 const S=(inner,view='0 0 24 24')=>`<svg class="ui-icon" viewBox="${view}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
 const map={
  menu:S('<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>'),
  search:S('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>'),
  back:S('<path d="M15 6l-6 6 6 6"/>'),
  home:S('<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>'),
  grid:S('<rect x="4" y="4" width="6" height="6" rx="1.2"/><rect x="14" y="4" width="6" height="6" rx="1.2"/><rect x="4" y="14" width="6" height="6" rx="1.2"/><rect x="14" y="14" width="6" height="6" rx="1.2"/>'),
  receipt:S('<path d="M7 4h10v16l-2-1.6L13 20l-2-1.6L9 20l-2-1.6L5 20V6a2 2 0 0 1 2-2Z"/><path d="M8 9h6"/><path d="M8 13h8"/>'),
  bell:S('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M9.5 21h5"/>'),
  drink:S('<path d="M7 7h10l-1.3 14H8.3Z"/><path d="M6 7h12"/><path d="m11 7 2-5h4"/><path d="M9 11h7"/>'),
  cart:S('<circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/><path d="M4 5h2l2.1 9.2a1 1 0 0 0 1 .8h7.8a1 1 0 0 0 1-.8L20 8H7.2"/>'),
  delivery:S('<path d="M5 16.5h14"/><path d="M8 16.5a2 2 0 1 0 0 .01"/><path d="M16 16.5a2 2 0 1 0 0 .01"/><path d="M13 7h3l3 4v2h-4"/><path d="M5 12h4l2-5"/>'),
  pickup:S('<path d="M5 9h14"/><path d="M8 9V8a4 4 0 0 1 8 0v1"/><rect x="4.5" y="9" width="15" height="10" rx="2"/><path d="M10 13h4"/>'),
  pin:S('<path d="M12 21s6-5.4 6-11a6 6 0 1 0-12 0c0 5.6 6 11 6 11Z"/><circle cx="12" cy="10" r="2.5"/>'),
  chevron:S('<path d="m6 9 6 6 6-6"/>'),
  tag:S('<path d="M20 13 13 20 4 11V4h7l9 9Z"/><circle cx="8.5" cy="8.5" r="1.2"/>'),
  orders:S('<path d="M7 4h10v16l-2-1.6L13 20l-2-1.6L9 20l-2-1.6L5 20V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8M8 13h6"/>'),
  offers:S('<path d="M20 13 13 20 4 11V4h7l9 9Z"/><circle cx="8.5" cy="8.5" r="1.2"/>'),
  addresses:S('<path d="M12 21s6-5.4 6-11a6 6 0 1 0-12 0c0 5.6 6 11 6 11Z"/><circle cx="12" cy="10" r="2.5"/>'),
  language:S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>'),
  logout:S('<path d="M10 5H5v14h5M14 8l4 4-4 4M8 12h10"/>'),
  heart:S('<path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.35A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z"/>'),
  heartFilled:`<svg class="ui-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.35A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z"/></svg>`
 };
 return map[name]||'';
}
function categoryGlyph(name=''){
 const n=String(name).toLowerCase();
 if(/burger|برجر/.test(n)) return '🍔';
 if(/shawarma|wrap|twister|ساند|شاورما|لف/.test(n)) return '🌯';
 if(/chicken|دجاج|bucket|قطع/.test(n)) return '🍗';
 if(/meal|وجب/.test(n)) return '🍱';
 if(/drink|beverage|مشروب/.test(n)) return '🥤';
 if(/fries|بطاط/.test(n)) return '🍟';
 if(/pizza|بيتزا/.test(n)) return '🍕';
 if(/dessert|sweet|حل/.test(n)) return '🍦';
 if(/salad|سلطة/.test(n)) return '🥗';
 return '🍽️';
}
function categoryLineIcon(name=''){
 const n=String(name).toLowerCase();
 const S=(inner)=>`<svg class="cat-line-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
 if(/burger/.test(n))return S('<path d="M10 22h28"/><path d="M12 20c2-7 8-10 12-10s10 3 12 10"/><path d="M11 28h26"/><path d="M13 28c1 6 5 9 11 9s10-3 11-9"/><path d="M15 24h18"/>');
 if(/sandwich|shawarma|wrap/.test(n))return S('<path d="M12 34 31 10l6 5-19 24Z"/><path d="m17 31 6 5"/><path d="m23 23 7 6"/><path d="m29 15 6 5"/>');
 if(/chicken/.test(n))return S('<path d="M15 17h18l3 22H12Z"/><path d="M18 17c0-4 3-7 6-7s6 3 6 7"/><path d="M19 25c3-3 7-3 10 0"/>');
 if(/meal|fries/.test(n))return S('<path d="M16 17h16l-2 22H18Z"/><path d="M18 17 16 8"/><path d="M22 17 21 7"/><path d="M26 17 27 7"/><path d="M30 17 33 9"/>');
 if(/drink|beverage/.test(n))return S('<path d="M16 15h18l-3 24H19Z"/><path d="M19 20h12"/><path d="M26 15 31 6"/><path d="M30 6h6"/>');
 if(/dessert|sweet/.test(n))return S('<path d="M14 22h20l-3 17H17Z"/><path d="M18 22c0-8 12-8 12 0"/><path d="M20 15c1-5 7-7 10-3"/>');
 return S('<circle cx="24" cy="24" r="12"/><path d="M18 24h12"/>');
}
function homeCategoryLabel(c){
 if(c?.label) return c.label;
 return localName(c);
}
function findCategoryByRegex(rx){
 const cats=state.bootstrap?.categories||[];
 return cats.find(c=>rx.test(`${c.name_en||''} ${c.name_ar||''} ${c.legacy_name||''}`))||null;
}
function preferredHomeCategories(){
 const cats=state.bootstrap?.categories||[];
 const defs=[
  {key:'burger',rx:/burger/i},
  {key:'sandwich',rx:/sandwich|wrap|shawarma|twister/i},
  {key:'chicken',rx:/fried chicken|chicken|bucket|pieces/i},
  {key:'meal',rx:/meal|combo/i},
  {key:'drink',rx:/drink|beverage|juice|cola/i},
  {key:'dessert',rx:/dessert|sweet|ice cream|cake/i}
 ];
 const used=new Set();
 const result=[];
 for(const d of defs){
  const found=findCategoryByRegex(d.rx);
  if(found&&!used.has(found.id)){
   used.add(found.id);
   result.push({id:found.id,key:d.key,label:localName(found)});
  }
 }
 for(const c of cats){
  if(result.length>=10)break;
  if(used.has(c.id))continue;
  used.add(c.id);
  result.push({id:c.id,key:c.name_en||c.name_ar||c.legacy_name||'menu',label:localName(c)});
 }
 return result.slice(0,10);
}
function pickHomeItem(patterns,fallbackIndex,excluded=new Set()){
 const items=state.bootstrap?.items||[];
 const list=Array.isArray(patterns)?patterns:[patterns];
 const text=i=>`${i.name_en||''} ${i.name_ar||''} ${i.description_en||''} ${i.description_ar||''}`;
 for(const rx of list){const match=items.find(i=>!excluded.has(i.id)&&rx.test(text(i)));if(match)return match}
 const fallback=items[fallbackIndex];
 return (fallback&&!excluded.has(fallback.id)?fallback:null)||items.find(i=>!excluded.has(i.id))||null;
}
function preferredHomeProducts(){
 const used=new Set();
 const card=(patterns,fallbackIndex,key,img)=>{const item=pickHomeItem(patterns,fallbackIndex,used);if(item)used.add(item.id);return{item,key,img}};
 return [
  card([/chicken.*burger|burger.*chicken/i,/بركر.*دجاج|دجاج.*بركر/i],0,'chicken-burger','cutout-chicken-burger.png'),
  card([/chicken.*twister|twister.*chicken/i,/تويستر.*دجاج|دجاج.*تويستر/i,/ساندويش.*شاورما.*دجاج|شاورما.*دجاج/i,/shawarma|wrap/i],1,'twister','cutout-twister.png'),
  card([/10.*pc.*chicken|chicken.*10.*pc|bucket/i,/كنتاكي.*(10|١٠).*قطع|(10|١٠).*قطع.*كنتاكي/i,/كنتاكي.*قطع|قطع.*كنتاكي/i],2,'bucket','cutout-bucket.png'),
  card([/beef.*burger|burger.*beef/i,/بيف.*بركر|بركر.*بيف/i],3,'beef-burger','cutout-beef-burger.png')
 ].filter(x=>x.item);
}
function homeProductLabel(card){
 return card?itemName(card.item||card):'';
}
function homeProductImage(card){return card?.img||'product-chicken-burger.png'}
function homeOfferCard(p,slot){
 const fallback=slot===0?{code:'STAGING20',discount_type:'percent',discount_value:20,min_order:0,first_order_only:true}:{code:'FAMILY15',discount_type:'percent',discount_value:15,min_order:15000,first_order_only:false};
 const x=p||fallback;const code=x.code||fallback.code;const pct=x.discount_type==='percent'?Number(x.discount_value||fallback.discount_value):null;
 const title=slot===0?t('welcomeOffer'):t('familyOffer');
 const sub=slot===0?t('testLabel'):(x.min_order?`${t('ordersOver')} ${fmt(x.min_order)}`:'');
 const img=slot===0?'offer-gift.png':'offer-family-clean.png';
 const badge=slot===0?t('newLabel'):t('exclusiveLabel');
 return `<article class="home-offer-card" ${p?`data-promo="${esc(code)}"`:'data-view="offers"'}><span class="home-offer-badge">${badge}</span><div class="home-offer-copy"><div class="home-offer-title">${title}</div><div class="home-offer-discount">${pct!=null?`${pct}% ${t('discountSuffix')}`:fmt(x.discount_value)}</div><div class="home-offer-sub">${sub}</div><span class="home-offer-code">${esc(code)}</span></div><img src="assets/mockup/${img}" alt=""></article>`;
}
function categoryItems(id){return (state.bootstrap?.items||[]).filter(i=>i.category_id===id)}
function groupsFor(itemId){return (state.bootstrap?.modifierGroups||[]).filter(g=>g.item_id===itemId).sort((a,b)=>a.sort_order-b.sort_order)}
function optionsFor(groupId){return (state.bootstrap?.modifierOptions||[]).filter(o=>o.group_id===groupId).sort((a,b)=>a.sort_order-b.sort_order)}
function unavailableAtBranch(itemId,branchId){return (state.bootstrap?.unavailable||[]).some(x=>x.item_id===itemId&&x.branch_id===branchId&&x.available===false)}
function activeBranchId(){if(state.service==='pickup')return state.selectedBranchId;const a=currentAddress();if(!a)return null;const route=(state.bootstrap?.areas||[]).find(r=>r.area===a.area);return route?.primary_branch_id||null}
function isItemUnavailable(item){const bid=activeBranchId();return bid?unavailableAtBranch(item.id,bid):false}

async function apiPublic(){
 const r=await fetch(`${C.publicApi}/bootstrap`,{headers:{apikey:C.publishableKey}}); const body=await r.json().catch(()=>({})); if(!r.ok)throw new Error(body.error||'Could not load menu'); return body;
}
function tokenExp(token){try{return JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp||0}catch{return 0}}
let sessionRefreshFlight=null;
async function refreshSession(){
 const original=state.session,refreshToken=original?.refresh_token;
 if(!refreshToken)return null;
 if(sessionRefreshFlight?.token===refreshToken)return sessionRefreshFlight.promise;
 const flight={token:refreshToken};
 flight.promise=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(`${C.supabaseUrl}/auth/v1/token?grant_type=refresh_token`,{method:'POST',signal:controller.signal,headers:{apikey:C.publishableKey,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:refreshToken})});
   const b=await r.json();
   if(state.session!==original)return null;
   if(!r.ok){
    if(r.status===400||r.status===401){state.session=null;store.del('cc_session');return null}
    throw new Error('Authentication is temporarily unavailable. Please retry.');
   }
   if(!b.access_token||!b.refresh_token)throw new Error('Invalid authentication response. Please retry.');
   state.session={...original,...b};store.set('cc_session',state.session);return state.session;
  }finally{clearTimeout(timer);if(sessionRefreshFlight===flight)sessionRefreshFlight=null}
 })();
 sessionRefreshFlight=flight;return flight.promise;
}
async function accessToken(){if(!state.session?.access_token)return null;if(tokenExp(state.session.access_token)*1000<Date.now()+45000)await refreshSession();return state.session?.access_token||null}
async function apiCustomer(action,body={}){
 const owner=submissionScope();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
 let token=await accessToken(); if(!token)throw new Error(t('loginToOrder'));
 if(owner!==submissionScope())throw new Error('Session changed. Retry from the current account.');
 let r=await fetch(`${C.customerApi}/${action}`,{method:'POST',signal:controller.signal,headers:{apikey:C.publishableKey,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(r.status===401&&state.session?.refresh_token){await refreshSession();if(owner!==submissionScope())throw new Error('Session changed. Retry from the current account.');token=state.session?.access_token;r=await fetch(`${C.customerApi}/${action}`,{method:'POST',signal:controller.signal,headers:{apikey:C.publishableKey,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 const b=await r.json();if(owner!==submissionScope())throw new Error('Session changed. Retry from the current account.'); if(!r.ok){const e=new Error(b.error||b.detail||'Request failed');e.status=r.status;throw e} return b;
 }finally{clearTimeout(timer)}
}
function normalizeIqPhone(raw){let d=String(raw||'').replace(/\D/g,'');if(d.startsWith('00964'))d=d.slice(2);if(d.startsWith('964'))return `+${d}`;if(d.startsWith('0'))d=d.slice(1);if(d.length===10&&d.startsWith('7'))return `+964${d}`;if(d.length===11&&d.startsWith('07'))return `+964${d.slice(1)}`;return `+964${d}`}
function validEmail(value){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value||'').trim())}
function saveSession(session){state.session=session;store.set('cc_session',session)}
async function authRequest(path,body){
 const r=await fetch(`${C.supabaseUrl}/auth/v1/${path}`,{method:'POST',headers:{apikey:C.publishableKey,'Content-Type':'application/json'},body:JSON.stringify(body)});
 const b=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(b.msg||b.message||b.error_description||b.error||'Authentication failed');
 return b;
}
async function signInWithEmail(email,password){const session=await authRequest('token?grant_type=password',{email,password});saveSession(session);await loadProfile();return session}
async function signUpWithEmail(email,password){
 const b=await authRequest('signup',{email,password,data:{source:'city_center_customer_web'}});
 if(b.access_token&&b.refresh_token){saveSession(b);await loadProfile();return {signedIn:true}}
 return {signedIn:false};
}
async function loadProfile(){if(!state.session?.access_token){state.profile=null;state.addresses=[];return}try{const b=await apiCustomer('profile');state.profile=b.customer;state.addresses=uniqueAddresses(b.addresses||[]);if(state.selectedAddressId&&!state.addresses.some(a=>a.id===state.selectedAddressId)){state.selectedAddressId=null;store.del('cc_address')}}catch(e){console.warn(e);state.profile=null;state.addresses=[]}}
async function loadOrders(){if(!state.session)return;try{const b=await apiCustomer('orders');state.orders=b.orders||[]}catch(e){toast(e.message,'error')}}

function topbar(title=null,back=false){
 return `<header class="ccm-screen-head"><button class="ccm-head-action" data-action="${back?'back':'drawer'}" aria-label="${back?t('home'):t('menu')}">${icon(back?'back':'menu')}</button><strong>${esc(title||t('brand'))}</strong><span class="ccm-head-spacer"></span></header>`
}
function serviceStrip(){return ''}
function nav(){
 const items=[
  {view:'home',label:t('menuTab')},
  {view:'cart',label:t('cartTab')},
  {view:'orders',label:t('ordersTab')},
  {view:'account',label:t('accountTab')}
 ];
 return `<nav class="bottom-nav ccm-bottom-nav" aria-label="${t('mainNavigation')}">${items.map(x=>{const active=(x.view==='home'&&['home','menu','search','categories'].includes(state.view))||state.view===x.view;return `<button class="nav-btn ${active?'active':''}" data-view="${x.view}"><span class="ccm-nav-dot"></span><span>${x.label}</span>${x.view==='cart'&&cartCount()?`<b class="nav-badge">${cartCount()}</b>`:''}</button>`}).join('')}</nav>`
}
function stagingBadge(){return ''}
function cartSticky(){return''}

function kfcHomeHeader(){
 const loc=currentAddress()?areaName(currentAddress()):t('locationPrompt');
 return `<header class="kfc-home-header"><button class="kfc-head-icon" data-view="orders" aria-label="${t('orders')}">${icon('bell')}</button><div class="kfc-head-actions"><button class="kfc-menu-button" data-action="drawer" aria-label="${t('menu')}">${icon('menu')}</button><button class="kfc-pin-button" data-action="service-location" aria-label="${t('selectAddress')}">${icon('pin')}</button><button class="kfc-address-copy" data-action="service-location"><span class="kfc-change">${symbol('dropdown','⌄')} ${t('change')}</span><small>${esc(loc)}</small></button></div></header>`;
}
function kfcServiceStrip(){
 const modes=[
  {key:'delivery',label:t('delivery'),art:'service-delivery.png'},
  {key:'car-delivery',label:t('carDelivery'),art:'service-car-delivery.png'},
  {key:'pickup',label:t('pickup'),art:'service-pickup.png'}
 ];
 return `<div class="kfc-service-strip">${modes.map(m=>`<button class="kfc-service-card ${state.service===m.key?'active':''}" ${m.key==='delivery'||m.key==='pickup'?`data-service="${m.key}"`:`data-action="service-coming-soon"`}><span class="kfc-service-art" aria-hidden="true"><img src="assets/mockup/${m.art}?v=5.9.2" alt=""></span><span>${m.label}</span></button>`).join('')}</div>`;
}
function kfcSectionHead(title,emoji,view='menu',showAll=true){
 return `<div class="kfc-section-head"><div class="kfc-section-title"><span>${emoji}</span><div><h2>${title}</h2><i></i></div></div>${showAll?`<button data-view="${view}"><span aria-hidden="true">${symbol('arrow','↩')}</span> ${t('viewAll')}</button>`:''}</div>`;
}
function kfcExclusiveCard(p,slot){
 const fallback=slot===0?{code:'FAMILY15',discount_value:15}:{code:'STAGING20',discount_value:20};
 const x=p||fallback;const title=slot===0?t('exclusiveTitle'):t('favouriteMealTitle');
 const kicker=`${Number(x.discount_value||fallback.discount_value)}% ${t('discountSuffix')}`;
 const art=slot===0?['cutout-twister.png','cutout-chicken-burger.png']:['cutout-bucket.png','cutout-beef-burger.png'];
 return `<button class="kfc-exclusive-card kfc-exclusive-${slot+1}" ${p?`data-promo="${esc(x.code||'')}"`:'data-view="offers"'}><span class="kfc-exclusive-art"><img src="assets/mockup/${art[0]}?v=5.9.2" alt=""><img src="assets/mockup/${art[1]}?v=5.9.2" alt=""></span><span class="kfc-exclusive-copy"><em>${t('newOffer')}</em><strong>${title}</strong><b>${kicker}</b><small>${t('limitedTime')}</small></span></button>`;
}
function kfcCategoryCard(c,index){
 const image=['cutout-chicken-burger.png','cutout-twister.png','cutout-bucket.png','cutout-beef-burger.png','cutout-chicken-burger.png','cutout-bucket.png'][index%6];
 return `<button class="kfc-category-card kfc-category-${index+1}" data-category="${c.id||''}" ${c.id?'':'disabled'}><strong>${esc(homeCategoryLabel(c))}</strong><img src="assets/mockup/${image}?v=5.9.2" alt=""></button>`;
}
function kfcBestCard(card,index){
 const item=card.item;const unavailable=isItemUnavailable(item);
 return `<article class="kfc-best-card kfc-best-${index%2?'dark':'red'}"><span class="kfc-best-ribbon"><b>${symbol('sectionBestseller','★')}</b>${t('bestsellerBadge')}</span><span class="kfc-best-price">${fmt(item.price)}</span><img src="assets/mockup/${homeProductImage(card)}?v=5.9.2" alt=""><div class="kfc-best-copy"><strong>${esc(itemName(item))}</strong></div><button class="kfc-best-add" data-add="${item.id}" ${unavailable?'disabled':''} aria-label="${t('add')}">${symbol('arrow','←')}</button></article>`;
}
function kfcDealCard(card,index){
 const item=card.item;const unavailable=isItemUnavailable(item);
 return `<article class="kfc-deal-card"><img src="assets/mockup/${homeProductImage(card)}?v=5.9.2" alt=""><div><h3>${esc(itemName(item))}</h3><p>${esc(itemDesc(item)||t('mealFallback'))}</p><div class="kfc-deal-bottom"><button data-add="${item.id}" ${unavailable?'disabled':''}>${t('offers')}</button><strong>${fmt(item.price)}</strong></div></div></article>`;
}
function managedHomeCards(section){return (state.bootstrap?.homeCards||[]).filter(card=>card.section_key===section).sort((a,b)=>Number(a.sort_order||0)-Number(b.sort_order||0))}
function managedHomeCardAlt(card){return state.lang==='ar'?arabicValue(card.alt_text_ar,card.alt_text_en):(card.alt_text_en||card.alt_text_ar||'')}
function managedHomeCardImage(card){return state.lang==='ar'?(card.image_url_ar||card.image_url||card.image_url_en):(card.image_url_en||card.image_url||card.image_url_ar)}
function managedHomeCardAttrs(card){
 const type=card.target_type,value=String(card.target_value||'');
 if(type==='view'&&['home','menu','offers','orders'].includes(value))return `data-view="${esc(value)}"`;
 if(type==='service'&&['delivery','pickup'].includes(value))return `data-service="${esc(value)}"`;
 if(type==='category'&&value)return `data-category="${esc(value)}"`;
 if(type==='item'&&value)return `data-add="${esc(value)}"`;
 if(type==='promotion'&&value)return `data-promo="${esc(value)}"`;
 return 'disabled';
}
function managedHomeCard(card){
 const active=card.target_type==='service'&&card.target_value===state.service?' active':'';
 return `<button class="kfc-image-card kfc-image-${esc(card.section_key)}${active}" ${managedHomeCardAttrs(card)} aria-label="${esc(managedHomeCardAlt(card))}"><img src="${esc(managedHomeCardImage(card))}" alt="${esc(managedHomeCardAlt(card))}"></button>`;
}
function managedHomeSection(section,title,emoji,view,showAll=true){
 const cards=managedHomeCards(section);if(!cards.length)return'';
 const layout=section==='category'?'kfc-image-grid':`kfc-image-scroll kfc-image-scroll-${section}`;
 return `<section class="kfc-home-section kfc-managed-${section}-section">${kfcSectionHead(title,emoji,view,showAll)}<div class="${layout}">${cards.map(managedHomeCard).join('')}</div></section>`;
}
function managedHomePage(){
 const services=managedHomeCards('service'),loyalty=managedHomeCards('loyalty'),banners=managedHomeCards('banner');
 return `<div class="kfc-home-fixed">${kfcHomeHeader()}${services.length?`<div class="kfc-service-strip kfc-image-service-strip">${services.map(managedHomeCard).join('')}</div>`:''}</div><main class="page kfc-home-page kfc-managed-home">
  ${managedHomeSection('exclusive',t('exclusiveOffers'),symbol('sectionExclusive','🍟'),'offers',false)}
  ${managedHomeSection('category',t('explore'),symbol('sectionMenu','🍗'),'menu')}
  ${loyalty.map(managedHomeCard).join('')}
  ${managedHomeSection('bestseller',t('bestsellers'),symbol('sectionBestseller','🌟'),'menu',false)}
  ${managedHomeSection('deal',t('bestOffers'),symbol('sectionDeal','🪄'),'offers')}
  ${banners.map(managedHomeCard).join('')}
  <footer class="kfc-brand-footer"><img src="${esc(themeAsset('logo','assets/logo.png'))}" alt="${t('brand')}"><p>${t('brandTagline')}</p></footer>
  <div class="kfc-page-end"></div>
 </main>${cartSticky()}${nav()}`;
}
function ccmRoute(){
 const routes=(state.bootstrap?.areas||[]).filter(route=>route.active!==false);
 return (currentAddress()&&areaRoute(currentAddress()))||routes[0]||null;
}
function ccmBrandHeader(){
 return `<header class="ccm-brand-head"><button class="ccm-logo-button" data-view="home" aria-label="${t('home')}"><img src="${esc(themeAsset('logo','assets/logo-tight.png'))}" alt="${t('brand')}"></button><div class="ccm-brand-actions"><button data-view="orders" aria-label="${t('orders')}">${icon('orders')}</button><button data-view="cart" aria-label="${t('cart')}" class="ccm-cart-head">${icon('cart')}${cartCount()?`<b>${cartCount()}</b>`:''}</button></div></header>`;
}
function ccmAddressBar(){
 const address=currentAddress();
 const location=address?[areaName(address),address.street].filter(Boolean).join(' · '):t('selectAddress');
 return `<button class="ccm-address-bar" data-action="service-location"><span class="ccm-address-pin">${icon('pin')}</span><span><small>${t('deliverTo')}</small><strong>${esc(location)}</strong></span><b>${t('change')}</b></button>`;
}
function ccmPoster(){
 const route=ccmRoute();
 const routeName=route?areaName(route):t('selectAddress');
 const eta=route?Number(route.base_eta_minutes||route.eta_minutes||route.delivery_eta_minutes||0):0;
 const fee=route?Number(route.delivery_fee||0):0;
 return `<section class="ccm-poster"><span class="ccm-delivery-only">${t('deliveryOnly')}</span><h1>${esc(t('modernHeroLine1'))}<br>${esc(t('modernHeroLine2'))}</h1><div class="ccm-poster-facts"><div><small>${t('yourArea')}</small><strong>${esc(routeName)}</strong></div><div><small>${t('time')}</small><strong>${eta?`${eta} ${t('minutes')}`:'—'}</strong></div><div><small>${t('fee')}</small><strong>${fee?fmt(fee):'—'}</strong></div></div></section>`;
}
function ccmSearchBar(){return `<label class="ccm-search">${icon('search')}<input id="search-input" value="${esc(state.search)}" placeholder="${t('searchMenu')}" autocomplete="off"><button type="button" class="ccm-search-clear" data-action="clear-search" ${state.search?'':'hidden'}>${symbol('close','×')}</button></label>`}
function ccmCategoryRail(cats){
 return `<div class="ccm-category-row"><button class="ccm-category-all" data-view="categories">${icon('grid')} ${t('categories')}</button><div class="ccm-category-scroll">${cats.map(c=>`<button class="${state.activeCategory===c.id?'active':''}" data-menu-cat="${c.id}">${esc(localName(c))}</button>`).join('')}</div></div>`;
}
function ccmFeaturedCard(){
 const cards=(state.bootstrap?.homeCards||[]).filter(card=>card.section_key!=='service'&&card.section_key!=='category');
 const card=cards[0];
 if(card)return `<button class="ccm-feature-card" ${managedHomeCardAttrs(card)} aria-label="${esc(managedHomeCardAlt(card))}"><img src="${esc(managedHomeCardImage(card))}" alt="${esc(managedHomeCardAlt(card))}"></button>`;
 return `<button class="ccm-feature-placeholder" data-view="offers"><img src="assets/hero-food.webp" alt=""><span><small>${t('weeklyOffer')}</small><strong>${t('bestOffers')}</strong></span></button>`;
}
function ccmProductMedia(item){
 const placeholder=item?.image_url||themeAsset('productPlaceholder');
 return placeholder?`<img src="${esc(placeholder)}" alt="">`:`<span aria-hidden="true">${categoryGlyph(`${itemName(item)} ${itemDesc(item)}`)}</span>`;
}
function ccmCartBar(){
 if(!cartCount())return'';const route=ccmRoute();
 return `<button class="ccm-floating-cart" data-view="cart"><span><strong>${cartCount()} · ${fmt(cartSubtotal())}</strong><small>${route?`+ ${fmt(route.delivery_fee)} ${t('delivery')} · ${esc(areaName(route))}`:t('selectAddress')}</small></span><b>${t('cartTab')}</b></button>`;
}
function ccmMenuPage(){
 const cats=(state.bootstrap?.categories||[]).filter(c=>c.is_active!==false);
 const query=state.search.toLowerCase().trim();
 const all=(state.bootstrap?.items||[]).filter(i=>i.is_active!==false);
 const items=query?all.filter(i=>`${itemName(i)} ${itemDesc(i)} ${i.sku||''}`.toLowerCase().includes(query)):(state.activeCategory?all.filter(i=>i.category_id===state.activeCategory):all);
 const activeCategory=cats.find(c=>c.id===state.activeCategory);
 const title=query?t('searchResults'):(activeCategory?localName(activeCategory):t('allCategories'));
 return `<div class="ccm-app">${ccmBrandHeader()}${ccmAddressBar()}${query?'':ccmPoster()}${ccmSearchBar()}${query?'':ccmCategoryRail(cats)}${query?'':ccmFeaturedCard()}<main class="ccm-menu-list"><div class="ccm-list-head"><h2>${esc(title)}</h2><span>${items.length} ${t('productsCount')}</span></div>${items.length?items.map(productCard).join(''):`<div class="ccm-empty"><h3>${t('noResults')}</h3><p>${t('tryAnother')}</p></div>`}<div class="ccm-page-end"></div></main></div>${ccmCartBar()}${nav()}`;
}
function homePage(){return ccmMenuPage()}
function categoriesPage(){
 const cats=(state.bootstrap?.categories||[]).filter(c=>c.is_active!==false);
 return `<div class="ccm-app">${topbar(t('categories'),true)}<main class="ccm-categories-page"><section class="ccm-categories-intro"><h2>${t('whatToday')}</h2><p>${t('categoriesIntro')}</p></section><div class="ccm-category-grid">${cats.map((c,index)=>`<button data-category="${c.id}" class="ccm-category-tile ${index===12?'wide':''} ${state.activeCategory===c.id?'active':''}"><span class="ccm-category-photo">${c.image_url?`<img src="${esc(c.image_url)}" alt="">`:categoryGlyph(`${c.name_en||''} ${c.name_ar||''}`)}${c.image_url?'':`<small>${t('categoryImage')}</small>`}</span><strong>${esc(localName(c))}</strong></button>`).join('')}</div><div class="ccm-page-end"></div></main></div>${nav()}`;
}
function offerCard(p){const ttl=state.lang==='ar'?arabicValue(p.title_ar,p.title_en):(p.title_en||p.title_ar);const desc=state.lang==='ar'?(p.description_ar||([p.description_en].find(hasArabic)||'')):(p.description_en||p.description_ar);const badge=state.lang==='ar'?(p.banner_style?.badge_ar||t('offers')):(p.banner_style?.badge||'');return `<article class="offer-card">${badge?`<span class="offer-badge">${esc(badge)}</span>`:''}${p.code?`<div style="margin-top:8px"><span class="offer-code">${esc(p.code)}</span></div>`:''}<h3>${esc(ttl)}</h3><p>${esc(desc)}</p><div class="offer-meta">${p.first_order_only?t('firstOrderOnly'):''}${p.min_order?` · ${t('minimum')} ${fmt(p.min_order)}`:''}</div><div class="offer-actions"><span>${p.discount_type==='percent'?`${Number(p.discount_value)}%`:`${fmt(p.discount_value)}`}</span><button class="btn btn-primary" data-promo="${esc(p.code||'')}">${t('useOffer')}</button></div></article>`}
function categoryCard(c){const name=homeCategoryLabel(c);return `<button class="home-cat-card exact-cat-card" data-category="${c.id||''}" ${c.id?'':'disabled'}><span class="home-cat-icon">${categoryLineIcon(c.key||c.name_en||name)}</span><strong>${esc(name)}</strong></button>`}
function homePriceParts(value){
 const n=Math.round(Number(value)||0).toLocaleString('en-US');
 return `<span class="home-price-number">${n}</span><span class="home-price-currency">${t('currency')}</span>`;
}
function productCard(i,compact=false,slot=0){
 const item=compact&&i?.item?i.item:i;
 const unavailable=isItemUnavailable(item);
 return `<button class="ccm-product-row" data-open-product="${item.id}" ${unavailable?'disabled':''}><span class="ccm-product-copy"><strong>${esc(itemName(item))}</strong>${itemDesc(item)?`<small>${esc(itemDesc(item))}</small>`:''}<b>${fmt(item.price)}</b></span><span class="ccm-product-media">${ccmProductMedia(item)}</span></button>`;
}
function menuPage(){return ccmMenuPage()}
function searchPage(){return ccmMenuPage()}
function cartPage(){
 if(!state.cart.length)return `<div class="ccm-app">${topbar(t('cartTab'),true)}<main class="ccm-empty ccm-empty-page"><h2>${t('emptyCart')}</h2><p>${t('startOrder')}</p><button class="ccm-primary" data-view="home">${t('explore')} ${symbol('arrow','←')}</button></main></div>${nav()}`;
 const subtotal=cartSubtotal();const q=state.quote;const route=ccmRoute();const eta=Number(route?.base_eta_minutes||route?.eta_minutes||0);const previewFee=Number(route?.delivery_fee||0);const previewTotal=subtotal+previewFee;return `<div class="ccm-app">${topbar(t('cartTab'),true)}<div class="ccm-delivery-note">${icon('orders')}<span>${esc(route?areaName(route):t('selectAddress'))}${eta?` · ${t('deliveryAfter')} ${eta} ${t('minutes')}`:''}${route?` · ${t('fee')} ${fmt(route.delivery_fee)}`:''}</span></div><main class="ccm-cart-page">${state.cart.map((x,idx)=>cartItem(x,idx)).join('')}<section class="ccm-promo"><h3>${t('discountCode')}</h3><div><input class="field" id="promo-code" value="${esc(state.promoCode)}" placeholder="${t('promoPlaceholder')}"><button data-action="apply-promo">${t('apply')}</button></div>${state.promoCode?`<small>${t('promoApplied')}: ${esc(state.promoCode)}</small>`:''}</section><section class="ccm-totals"><div><span>${t('cartSubtotalLabel')}</span><b>${fmt(q?.subtotal??subtotal)}</b></div><div><span>${t('cartDeliveryFeeLabel')}</span><b>${q?fmt(q.deliveryFee):(route?fmt(previewFee):'—')}</b></div><div><span>${t('discount')}</span><b>${q?`− ${fmt(q.discount)}`:'—'}</b></div><div class="ccm-grand-total"><span>${t('grandTotalLabel')}</span><b>${fmt(q?.finalTotal??previewTotal)}</b></div></section><button class="ccm-primary ccm-checkout-button" data-action="review-order" ${state.networkBusy?'disabled':''}><span>${state.networkBusy?t('checkingQuote'):t('checkout')}</span>${symbol('arrow','←')}</button><div class="ccm-page-end"></div></main></div>${nav()}`
}
function cartItem(x,idx){return `<article class="ccm-cart-line"><div class="ccm-cart-line-top"><strong>${esc(cartItemName(x))}</strong><b>${fmt(x.unitPrice*x.qty)}</b></div>${x.modifiers?.length?`<small>${x.modifiers.map(m=>esc(cartModifierName(m))).join(' · ')}</small>`:''}${x.note?`<small>${esc(x.note)}</small>`:''}<div class="ccm-cart-line-actions"><span class="ccm-qty"><button data-cart-minus="${idx}">${symbol('minus','−')}</button><b>${x.qty}</b><button data-cart-plus="${idx}">${symbol('add','+')}</button></span><span>${fmt(x.unitPrice)} ${t('perItem')}</span>${x.customizable?`<button data-cart-edit="${idx}">${t('edit')}</button>`:''}<button data-cart-remove="${idx}">${t('remove')}</button></div></article>`}
function ordersPage(){if(!state.session)return `<div class="ccm-app">${topbar(t('ordersTab'),true)}<main class="ccm-empty ccm-empty-page"><h2>${t('noOrders')}</h2><p>${t('loginOrders')}</p><button class="ccm-primary" data-action="login">${t('login')}</button></main></div>${nav()}`;return `<div class="ccm-app">${topbar(t('ordersTab'),true)}<main class="ccm-orders-page"><div class="ccm-list-head"><h2>${t('ordersTab')}</h2><span>${state.orders.length}</span></div>${state.orders.length?state.orders.map(orderCard).join(''):`<div class="ccm-empty"><h3>${t('noOrders')}</h3></div>`}<div class="ccm-page-end"></div></main></div>${nav()}`}
function statusLabel(o){if(o.status==='accepted')return t('accepted');if(o.status==='dispatched')return o.serviceType==='pickup'?t('readyPickup'):t('dispatched');if(o.status==='delivered')return o.serviceType==='pickup'?t('pickedUp'):t('delivered');if(o.status==='cancelled')return t('cancelled');return t('waiting')}
function orderCard(o){return `<article class="ccm-order-card" data-order="${o.orderNo}"><div><strong>#${o.orderNo}</strong><time>${new Date(o.createdAt).toLocaleString(state.lang==='ar'?'ar-IQ':'en-GB')}</time></div><p>${esc(branchName(o.branchId,o.branch||''))} · ${statusLabel(o)}</p><footer><b>${fmt(o.total)}</b><button data-track="${o.orderNo}">${t('track')}</button></footer></article>`}
function offersPage(){const promos=state.bootstrap?.promotions||[];return `<div class="ccm-app">${topbar(t('offers'),true)}<main class="ccm-offers-page">${promos.length?promos.map(offerCard).join(''):`<div class="ccm-empty"><h2>${t('noOffers')}</h2></div>`}<div class="ccm-page-end"></div></main></div>${nav()}`}
function accountPage(){
 const p=state.profile||{};const name=[p.firstName,p.lastName].filter(Boolean).join(' ');const routes=(state.bootstrap?.areas||[]).filter(route=>route.active!==false).slice(0,5);
 return `<div class="ccm-app">${topbar(t('accountTab'),true)}<main class="ccm-account-page"><section class="ccm-account-intro"><h2>${esc(name||t('myAccount'))}</h2><p>${esc(p.phone||t('signedOutHint'))}</p>${state.session?`<button data-action="edit-profile">${t('editProfile')}</button>`:`<button class="ccm-primary" data-action="login">${t('login')}</button>`}</section><button class="ccm-account-row" data-action="service-location"><span><strong>${t('myAddresses')}</strong><small>${currentAddress()?`${esc(currentAddress().label||areaName(currentAddress()))} · ${esc(currentAddress().street||'')}`:t('selectAddress')}</small></span>${symbol('arrow','←')}</button><button class="ccm-account-row" data-view="orders"><span><strong>${t('orderHistory')}</strong><small>${state.orders.length} ${t('ordersTab')}</small></span>${symbol('arrow','←')}</button><div class="ccm-account-row"><span><strong>${t('payment')}</strong><small>${t('cashOnly')} · ${t('cardPayment')} ${t('comingSoonShort')}</small></span></div><button class="ccm-account-row" data-action="toggle-notifications"><span><strong>${t('orderNotifications')}</strong></span><i class="ccm-square-toggle ${state.orderNotifications?'on':''}" aria-hidden="true"><b></b></i></button><button class="ccm-account-row" data-action="toggle-language"><span><strong>${t('language')}</strong></span>${symbol('arrow','←')}</button><section class="ccm-delivery-areas"><h3>${t('deliveryAreasFees')}</h3>${routes.map(route=>`<div><span>${esc(areaName(route))}</span><b>${fmt(route.delivery_fee)} · ${Number(route.base_eta_minutes||0)} ${t('minutes')}</b></div>`).join('')}</section>${state.session?`<button class="ccm-signout" data-action="logout-main">${t('logout')}</button>`:''}<div class="ccm-page-end"></div></main></div>${nav()}`;
}
function confirmationPage(){
 const order=state.lastOrder;if(!order)return ordersPage();const address=currentAddress();
 return `<div class="ccm-app ccm-confirm-page"><section class="ccm-confirm-hero"><small>${t('orderCreated')} #${order.orderNo}</small><h1>${state.lang==='ar'?'وصلنا طلبك.':'Order received.'}<br>${state.lang==='ar'?'جاي إلك.':'It is on the way.'}</h1></section><div class="ccm-confirm-facts"><div><small>${t('estimatedTime')}</small><strong>${Number(order.eta||0)} ${t('minutes')}</strong></div><div><small>${t('cash')}</small><strong>${fmt(order.finalTotal)}</strong></div></div><section class="ccm-confirm-address"><small>${t('deliverTo')}</small><strong>${esc(address?[address.street,areaName(address)].filter(Boolean).join(' · '):t('selectAddress'))}</strong></section><section class="ccm-confirm-items"><h2>${t('itemsLabel')}</h2>${(order.items||[]).map(line=>`<div>${line.qty} × ${esc(cartItemName(line))}</div>`).join('')}</section><div class="ccm-confirm-actions"><button class="ccm-primary" data-view="orders">${t('track')} ${symbol('arrow','←')}</button><button data-view="home">${t('explore')}</button></div></div>${nav()}`;
}
const WELCOME_TEXT={
 ar:{eyebrow:'مرحباً بك في تطبيق سيتي سنتر',title:'اطلب وجبتك اليوم',accent:'واستمتع بها بطريقتك',start:'ابدأ الآن',language:'الإنجليزية'},
 en:{eyebrow:'Welcome to the City Center app',title:'Order your favorites today',accent:'and enjoy them your way',start:'Get Started',language:'العربية'}
};
function welcomeText(key){const custom=themeCopy(state.lang,`welcome.${key}`);return custom!==null?custom:(WELCOME_TEXT[state.lang]?.[key]||WELCOME_TEXT.en[key]||key)}
function welcomePage(){return `<main class="welcome-page">
 <section class="welcome-visual" aria-label="${esc(welcomeText('eyebrow'))}">
  <img class="welcome-art" src="${esc(themeAsset('welcomeArtwork','assets/welcome-ordering-illustration.png?v=5.6.1'))}" alt="${t('welcomeArtworkAlt')}">
 </section>
 <section class="welcome-copy">
  <div class="welcome-eyebrow">${esc(welcomeText('eyebrow'))}</div>
  <h1><span>${esc(welcomeText('title'))}</span><span class="welcome-title-accent">${esc(welcomeText('accent'))}</span></h1>
 </section>
 <footer class="welcome-actions">
  <button class="welcome-start" type="button" data-action="get-started">${esc(welcomeText('start'))}</button>
  <button class="welcome-language-link" type="button" data-action="welcome-language">${esc(welcomeText('language'))}</button>
 </footer>
 </main>`}
function render(){document.documentElement.lang=state.lang;document.documentElement.dir=state.lang==='ar'?'rtl':'ltr';applyTheme();document.title=t('appTitle');const app=$('#app');app.classList.remove('welcome-active');if(state.loading){stopHeroAutoplay();app.innerHTML=`<div class="startup splash-page"><img src="${esc(themeAsset('splashLogo',themeAsset('logo','assets/logo.png')))}" class="splash-logo" alt="${t('brand')}"></div>`;applyTextScale(app);return}if(state.error){app.innerHTML=`<div class="startup"><img src="${esc(themeAsset('logo','assets/logo.png'))}" class="startup-logo" alt="${t('brand')}"><h2>${esc(state.error)}</h2><button class="btn btn-primary" data-action="retry">${t('retry')}</button></div>`;applyTextScale(app);bind();return}const view=state.view;app.innerHTML=view==='home'?homePage():view==='menu'?menuPage():view==='search'?searchPage():view==='categories'?categoriesPage():view==='orders'?ordersPage():view==='cart'?cartPage():view==='offers'?offersPage():view==='account'?accountPage():view==='confirm'?confirmationPage():homePage();applyTextScale(app);renderDrawer();bind();}

function openDrawer(){state.drawer=true;renderDrawer()}
function renderDrawer(){const root=$('#overlay-root');if(!root)return;if(!state.drawer){if(!state.customizing&& !root.dataset.modal)root.innerHTML='';return}const name=state.profile?`${state.profile.firstName||''} ${state.profile.lastName||''}`.trim():t('login');const phone=state.profile?.phone||'';const defaultInitial=(t('brand').trim()[0]||'C');const next=symbol('chevron','›');root.innerHTML=`<div class="drawer-backdrop" data-action="close-drawer"></div><aside class="drawer"><div class="drawer-head"><div class="avatar">${state.profile?esc((state.profile.firstName||defaultInitial)[0]):esc(defaultInitial)}</div><div><div class="drawer-name">${esc(name||t('brand'))}</div><div class="drawer-phone">${esc(phone)}</div></div></div>${!state.session?`<button class="btn btn-primary btn-block" data-action="login">${t('login')}</button>`:''}<div class="drawer-section">${t('brand')}</div><button class="drawer-item" data-view="orders"><span>${icon('orders')} ${t('orderHistory')}</span><span>${next}</span></button><button class="drawer-item" data-view="offers"><span>${icon('offers')} ${t('offers')}</span><span>${next}</span></button><button class="drawer-item" data-action="service-location"><span>${icon('addresses')} ${state.service==='pickup'?t('selectBranch'):t('addresses')}</span><span>${next}</span></button><button class="drawer-item" data-action="toggle-lang"><span>${icon('language')} ${t('language')}</span><span>${next}</span></button>${state.session?`<button class="drawer-item" data-action="logout"><span>${icon('logout')} ${t('logout')}</span><span></span></button>`:''}<div style="margin-top:32px;text-align:center"><img src="${esc(themeAsset('logo','assets/logo.png'))}" alt="${t('brand')}" style="width:190px;margin:auto;opacity:.9"></div></aside>`;applyTextScale(root);bindOverlay()}
function closeOverlay(){state.drawer=false;state.customizing=null;const root=$('#overlay-root');root.dataset.modal='';root.innerHTML=''}
function showModal(html,full=false){state.drawer=false;const root=$('#overlay-root');root.dataset.modal='1';root.innerHTML=`<div class="modal-backdrop" data-action="close-modal"><section class="modal ${full?'full':''}">${html}</section></div>`;applyTextScale(root);bindOverlay()}
function loginModal(mode='signin'){
 const signUp=mode==='signup';
 showModal(`<div class="ccm-login-logo"><img src="${esc(themeAsset('logo','assets/logo-tight.png'))}" alt="${t('brand')}"></div><div class="login-brand"><span>${t('deliveryOnly')}</span><h2>${authText(signUp?'signUp':'signIn')}</h2><p>${authText('emailHint')}</p></div><div class="modal-body ccm-login-body"><div class="field-group"><label class="field-label">${authText('email')}</label><input id="auth-email" class="field" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="${authText('email')}"></div><div class="field-group"><label class="field-label">${authText('password')}</label><input id="auth-password" class="field" type="password" autocomplete="${signUp?'new-password':'current-password'}" dir="ltr" placeholder="${authText('passwordHint')}"></div><button class="btn btn-primary btn-block" data-action="${signUp?'email-sign-up':'email-sign-in'}">${authText(signUp?'signUp':'signIn')}</button><button class="btn btn-outline btn-block" style="margin-top:10px" data-action="${signUp?'show-sign-in':'show-sign-up'}">${authText(signUp?'backToSignIn':'createAccount')}</button><button class="btn btn-outline btn-block" style="margin-top:10px" data-action="close-modal">${t('skip')}</button><p style="font-size:12px;color:var(--muted);line-height:1.5;margin-top:14px">${authText(signUp?'existingCustomer':'newCustomer')}</p></div>`,true)
}
function emailConfirmationModal(){showModal(`<div class="login-brand"><img src="${esc(themeAsset('logo','assets/logo.png'))}"><h2>${authText('checkEmail')}</h2></div><div class="modal-body"><button class="btn btn-primary btn-block" data-action="show-sign-in">${authText('signIn')}</button><button class="btn btn-outline btn-block" style="margin-top:10px" data-action="close-modal">${t('skip')}</button></div>`)}
function profileModal(){const p=state.profile||{};const phone=p.phone||'';showModal(`<div class="modal-head"><button class="modal-close" data-action="close-modal">${symbol('close','×')}</button><h2>${t('completeProfile')}</h2><span></span></div><div class="modal-body"><p style="color:var(--muted);line-height:1.5;margin-top:0">${authText('phoneRequired')}</p><div class="form-row"><div class="field-group"><label class="field-label">${t('firstName')}</label><input id="pf-first" class="field" autocomplete="given-name" value="${esc(p.firstName||'')}"></div><div class="field-group"><label class="field-label">${t('lastName')}</label><input id="pf-last" class="field" autocomplete="family-name" value="${esc(p.lastName||'')}"></div></div><div class="field-group"><label class="field-label">${t('phone')}</label><div class="phone-entry"><div class="country-code">+964</div><input id="pf-phone" class="field" inputmode="tel" autocomplete="tel" placeholder="7XXXXXXXXX" maxlength="11" value="${esc(phone.replace(/^\+?964/,'0'))}" ${phone?'disabled':''}></div></div><p style="font-size:12px;color:var(--muted);line-height:1.5">${authText('contactNote')}</p><button class="btn btn-primary btn-block" data-action="save-profile">${t('save')}</button></div>`)}
function serviceLocationModal(){if(state.service==='pickup')return branchModal();if(!state.session){loginModal();return}addressModal()}
function branchModal(){const branches=state.bootstrap?.branches||[];showModal(`<div class="modal-head"><button class="modal-close" data-action="close-modal">${symbol('close','×')}</button><h2>${t('selectBranch')}</h2><span></span></div><div class="modal-body">${branches.map(b=>`<button class="drawer-item" data-choose-branch="${b.id}" ${!b.accepting_orders?'disabled':''}><span><b>${esc(localName(b))}</b><br><small style="color:${b.accepting_orders?'var(--ok)':'var(--cc-red)'}">${b.accepting_orders?(b.busy?t('branchBusy'):t('open')):t('closed')}${b.delay_minutes?` · +${b.delay_minutes} ${t('minutes')}`:''}</small></span><span>${state.selectedBranchId===b.id?symbol('check','✓'):symbol('chevron','›')}</span></button>`).join('')}</div>`)}
function addressModal(){showModal(`<div class="modal-head"><button class="modal-close" data-action="close-modal">${symbol('close','×')}</button><h2>${t('selectAddress')}</h2><span></span></div><div class="modal-body">${state.addresses.map(a=>`<button class="drawer-item" data-choose-address="${a.id}"><span><b>${esc(a.label||areaName(a))}</b><br><small>${esc(areaName(a))} · ${esc(a.street)}</small></span><span>${state.selectedAddressId===a.id?symbol('check','✓'):symbol('chevron','›')}</span></button>`).join('')}<button class="btn btn-outline btn-block" style="margin-top:12px" data-action="new-address">${symbol('add','+')} ${t('addAddress')}</button></div>`)}
function newAddressModal(){const areas=state.bootstrap?.areas||[];showModal(`<div class="modal-head"><button class="modal-close" data-action="service-location">${icon('back')}</button><h2>${t('addAddress')}</h2><span></span></div><div class="modal-body"><div class="field-group"><label class="field-label">${t('label')}</label><input id="addr-label" class="field" value="${t('homeAddress')}"></div><div class="field-group"><label class="field-label">${t('area')}</label><select id="addr-area" class="field"><option value="">—</option>${areas.map(a=>`<option value="${esc(a.area)}">${esc(areaName(a))} · ${fmt(a.delivery_fee)}</option>`).join('')}</select></div><div class="field-group"><label class="field-label">${t('street')}</label><input id="addr-street" class="field"></div><div class="field-group"><label class="field-label">${t('details')}</label><textarea id="addr-details" class="field" rows="3"></textarea></div><button class="btn btn-primary btn-block" data-action="save-address">${t('save')}</button></div>`)}
function checkoutModal(){const q=state.quote;if(!q)return;const address=currentAddress();const location=[address?.label,address?areaName(address):'',address?.street].filter(Boolean).join(' · ');const localizedBranch=branchName(q.branchId,q.branch||'');const localizedProvider=providerName(q.providerId,q.provider||'');showModal(`<div class="modal-head ccm-checkout-head"><button class="modal-close" data-action="close-modal">${icon('back')}</button><h2>${t('checkout')}</h2><span></span></div><div class="modal-body ccm-checkout-body"><section class="ccm-checkout-route">${icon('orders')}<div><strong>${esc(areaName(address||ccmRoute()))} · ${q.eta?`${t('deliveryAfter')} ${Number(q.eta)} ${t('minutes')}`:''}</strong><small>${t('cartDeliveryFeeLabel')} ${fmt(q.deliveryFee)}</small></div></section><section class="ccm-checkout-address"><div><small>${t('deliveryAddress')}</small><button data-action="service-location">${t('edit')}</button></div><strong>${esc(location||t('selectAddress'))}</strong></section><section class="ccm-checkout-payment"><small>${t('payment')}</small><div><span class="ccm-radio selected"></span><span><strong>${t('cashOnly')}</strong><small>${fmt(q.finalTotal)}</small></span></div><div class="disabled"><span class="ccm-radio"></span><strong>${t('cardPayment')}</strong><b>${t('comingSoonShort')}</b></div></section><section class="ccm-checkout-lines"><h3>${t('itemsLabel')} · ${cartCount()}</h3>${state.cart.map(x=>`<div><b>${x.qty}×</b><span><strong>${esc(cartItemName(x))}</strong>${x.modifiers?.length?`<small>${x.modifiers.map(m=>esc(cartModifierName(m))).join(' · ')}</small>`:''}</span><strong>${fmt(x.unitPrice*x.qty)}</strong></div>`).join('')}</section><section class="ccm-checkout-total"><div><span>${t('cartSubtotalLabel')}</span><b>${fmt(q.subtotal)}</b></div><div><span>${t('cartDeliveryFeeLabel')}</span><b>${fmt(q.deliveryFee)}</b></div><div><span>${t('discount')}</span><b>− ${fmt(q.discount)}</b></div><div><strong>${t('grandTotalLabel')}</strong><strong>${fmt(q.finalTotal)}</strong></div></section><button class="ccm-primary" data-action="confirm-order"><span>${t('sendOrder')}</span>${symbol('arrow','←')}</button><div class="ccm-checkout-meta"><small>${t('assignedBranch')}: ${esc(localizedBranch||'—')}${localizedProvider?` · ${t('deliveryProvider')}: ${esc(localizedProvider)}`:''}</small></div></div>`,true)}

function openCustomize(itemId,editIndex=null){const item=(state.bootstrap?.items||[]).find(i=>i.id===itemId);if(!item)return;state.customizing=item;state.customizeEditIndex=editIndex;state.customizeQty=editIndex!=null?state.cart[editIndex].qty:1;state.customizeNote=editIndex!=null?(state.cart[editIndex].note||''):'';state.customizeSelections={};const groups=groupsFor(item.id);if(editIndex!=null){const cart=state.cart[editIndex];for(const g of groups){state.customizeSelections[g.id]=(cart.optionIds||[]).filter(id=>optionsFor(g.id).some(o=>o.id===id))}}else{for(const g of groups){state.customizeSelections[g.id]=[];if(g.min_select>0&&optionsFor(g.id).length===1)state.customizeSelections[g.id]=[optionsFor(g.id)[0].id]}}
 customizeModal()}
function customizePrice(){const item=state.customizing;if(!item)return 0;let p=Number(item.price)||0;for(const ids of Object.values(state.customizeSelections))for(const id of ids){const o=(state.bootstrap?.modifierOptions||[]).find(x=>x.id===id);if(o)p+=Number(o.price_delta)||0}return p}
function customizeValid(){for(const g of groupsFor(state.customizing.id)){const n=(state.customizeSelections[g.id]||[]).length;if(n<Number(g.min_select)||n>Number(g.max_select))return false}return true}
function customizeModal(){const item=state.customizing;if(!item)return;const groups=groupsFor(item.id);const category=(state.bootstrap?.categories||[]).find(c=>c.id===item.category_id);showModal(`<div class="modal-head ccm-product-head"><button class="modal-close" data-action="close-modal">${icon('back')}</button><span>${esc(category?localName(category):t('menuTab'))}</span><button class="ccm-modal-cart" data-view="cart">${icon('cart')}</button></div><div class="modal-body ccm-product-body"><div class="custom-hero ccm-product-hero">${ccmProductMedia(item)}<small>${t('productImage')}</small></div><section class="ccm-product-summary"><h2>${esc(itemName(item))}</h2>${itemDesc(item)?`<p>${esc(itemDesc(item))}</p>`:''}<strong>${fmt(item.price)}</strong></section>${groups.map(g=>modifierGroup(g)).join('')}${item.allow_item_notes?`<div class="field-group ccm-notes"><label class="field-label">${t('itemNote')}</label><textarea id="custom-note" class="field" rows="2" placeholder="${t('details')}">${esc(state.customizeNote)}</textarea></div>`:''}<div class="ccm-product-action"><span class="ccm-qty"><button data-custom-minus>${symbol('minus','−')}</button><b>${state.customizeQty}</b><button data-custom-plus>${symbol('add','+')}</button></span><button class="custom-add" data-action="confirm-custom" ${customizeValid()?'':'disabled'}><span>${t('addToCartShort')}</span><span>${fmt(customizePrice()*state.customizeQty)}</span></button></div></div>`,true)}
function modifierPresentation(g){const label=`${g.name_ar||''} ${g.name_en||''}`.toLowerCase();if(/بدون|remove|without/.test(label))return'remove';if(g.selection_type==='single'||Number(g.max_select)===1)return'one';if(Number(g.min_select)>0&&Number(g.max_select)>1)return'quota';return'many'}
function removalOptionName(option,isSelected){const raw=state.lang==='ar'?(option.name_ar||option.name_en):(option.name_en||option.name_ar);const base=String(raw||'').replace(/^بدون\s*/,'').replace(/^without\s+/i,'');return isSelected?(state.lang==='ar'?`بدون ${base}`:`Without ${base}`):base}
function modifierGroup(g){const selected=state.customizeSelections[g.id]||[];const presentation=modifierPresentation(g);const groupName=state.lang==='ar'?(g.name_ar||g.name_en):(g.name_en||g.name_ar);return `<section class="modifier-group modifier-${presentation}"><h3><span>${esc(groupName)}</span><em class="${g.required?'required-tag':'optional-tag'}">${g.required?t('required'):t('optional')}</em></h3><div class="option-list">${optionsFor(g.id).map(o=>{const isSelected=selected.includes(o.id);const optionName=presentation==='remove'?removalOptionName(o,isSelected):(state.lang==='ar'?(o.name_ar||o.name_en):(o.name_en||o.name_ar));return `<button class="option-row ${isSelected?'selected':''}" data-option="${o.id}" data-group="${g.id}"><span class="option-main"><span class="option-check">${presentation==='many'&&isSelected?symbol('check','✓'):''}</span><b>${esc(optionName)}</b></span><span class="option-price">${Number(o.price_delta)?`+ ${fmt(o.price_delta)}`:''}</span></button>`}).join('')}</div></section>`}
function trackModal(order){const steps=order.serviceType==='pickup'?[['waiting',t('waiting'),order.createdAt],['accepted',t('accepted'),order.acceptedAt],['dispatched',t('readyPickup'),order.dispatchedAt],['delivered',t('pickedUp'),order.deliveredAt]]:[['waiting',t('waiting'),order.createdAt],['accepted',t('accepted'),order.acceptedAt],['dispatched',t('dispatched'),order.dispatchedAt],['delivered',t('delivered'),order.deliveredAt]];const ranks={waiting:0,accepted:1,dispatched:2,delivered:3,cancelled:0};const cur=ranks[order.status]??0;showModal(`<div class="modal-head"><button class="modal-close" data-action="close-modal">${symbol('close','×')}</button><h2>${t('track')} #${order.orderNo}</h2><span></span></div><div class="modal-body"><div class="summary-card"><div class="summary-row"><span>${order.serviceType==='pickup'?t('pickup'):t('delivery')}</span><strong>${esc(branchName(order.branchId,order.branch||''))}</strong></div><div class="summary-row"><span>${t('total')}</span><strong>${fmt(order.finalTotal)}</strong></div></div>${order.status==='cancelled'?`<div class="network-note" style="color:var(--danger)">${t('cancelled')}</div>`:`<div class="timeline">${steps.map((s,i)=>`<div class="timeline-row ${i<=cur?'done':''} ${i===cur?'current':''}"><div class="timeline-dot">${i<=cur?symbol('check','✓'):i+1}</div><div><div class="timeline-title">${s[1]}</div><div class="timeline-time">${s[2]?new Date(s[2]).toLocaleString(state.lang==='ar'?'ar-IQ':'en-GB'):''}</div></div></div>`).join('')}</div>`}</div>`)}

async function ensureOrderingContext(){if(!state.session){loginModal();return false}if(!state.profile)await loadProfile();if(!state.profile?.firstName||!state.profile?.lastName||!state.profile?.phone){profileModal();return false}if(state.service==='delivery'&&!state.selectedAddressId){serviceLocationModal();return false}if(state.service==='pickup'&&!state.selectedBranchId){branchModal();return false}return true}
function orderItemsPayload(){return state.cart.map(x=>({sku:x.sku,qty:x.qty,optionIds:x.optionIds||[],note:x.note||''}))}
async function refreshQuote(){if(!(await ensureOrderingContext()))return null;state.networkBusy=true;render();try{const b=await apiCustomer('quote',{serviceType:state.service,addressId:state.selectedAddressId,branchId:state.selectedBranchId,items:orderItemsPayload(),promoCode:state.promoCode,deliveryWhen:'now'});state.quote=b.quote;return b.quote}catch(e){toast(e.message,'error');state.quote=null;return null}finally{state.networkBusy=false;render()}}
async function reviewOrder(){if(state.networkBusy)return;if(submissionScope()&&await CustomerSubmission.peek(submissionScope())){await recoverCustomerSubmission();return}const q=await refreshQuote();if(q)checkoutModal()}
function submissionScope(){return state.session?.user?.id ? C.customerApi+'|'+state.session.user.id : ''}
async function recoverCustomerSubmission(){
 const scope=submissionScope();if(!scope)return;
 const saved=await CustomerSubmission.peek(scope);if(!saved||scope!==submissionScope())return;
 const ar=state.lang==='ar';
 showModal('<div class="modal-body"><h2>'+(ar?'يوجد إرسال محفوظ':'Saved order submission')+'</h2><p>'+(ar?'تحقق من الإرسال السابق قبل إنشاء طلب جديد؛ لن يتم تغيير محتوياته.':'Resolve the previous saved submission before creating another order. Its contents will not change.')+'</p><button class="btn btn-primary btn-block" data-action="confirm-order">'+(ar?'تحقق من الإرسال السابق':'Resolve saved submission')+'</button></div>');
}
async function placeOrder(){
 if(state.networkBusy)return;state.networkBusy=true;
 const scope=submissionScope();let envelope;const submittedItems=state.cart.map(item=>({...item,modifiers:[...(item.modifiers||[])]}));
 try{
  if(!scope){loginModal();return}
  envelope=await CustomerSubmission.peek(scope);
  if(!envelope){
   if(!(await ensureOrderingContext())||!state.cart.length)return;
   const payload={platform:'web',clientRequestId:crypto.randomUUID(),serviceType:state.service,addressId:state.selectedAddressId,branchId:state.selectedBranchId,items:orderItemsPayload(),promoCode:state.promoCode,deliveryWhen:'now',generalNotes:''};
   envelope=await CustomerSubmission.begin(scope,payload);
  }
  if(submissionScope()!==scope)return;
  const b=envelope.response||await apiCustomer('create-order',envelope.payload);
  if(!b?.order?.orderNo)throw new Error('Invalid order response; retry the saved submission.');
  await CustomerSubmission.confirm(scope,envelope.payload.clientRequestId,b);
  if(submissionScope()!==scope)return;
  if(JSON.stringify(orderItemsPayload())===JSON.stringify(envelope.payload.items)){
   state.cart=[];saveCart();state.promoCode='';store.del('cc_promo');
  }
  state.lastOrder={...b.order,items:submittedItems};state.quote=null;
  await CustomerSubmission.finish(scope,envelope.payload.clientRequestId);
  toast(`${t('orderCreated')} #${b.order.orderNo}`,'success');closeOverlay();
  await loadOrders();setHash('confirm');
 }catch(e){
  if(!envelope)toast((state.lang==='ar'?'لم يتم حفظ الإرسال أو إرساله. مسودة الطلب لم تتغير. ':'Submission could not be saved; nothing was sent. Your draft is unchanged. ')+e.message,'error');
  else if(e.status===422&&envelope){try{await CustomerSubmission.reject(scope,envelope.payload.clientRequestId);toast(e.message,'error')}catch{toast(state.lang==='ar'?'تعذر تحديث الإرسال المحفوظ؛ أعد التحقق.':'Could not update the saved submission; resolve it again.','error')}}
  else toast((state.lang==='ar'?'لم نتأكد من نتيجة الإرسال. الإرسال محفوظ؛ أعد التحقق بنفس الطلب. ':'Submission is unconfirmed. Retry the same saved order. ')+e.message,'error');
 }finally{state.networkBusy=false;render()}
}

function stopHeroAutoplay(){if(heroTimer){clearInterval(heroTimer);heroTimer=null}}
function setHeroSlide(index,restart=false){
 const carousel=$('[data-hero-carousel]');
 if(!carousel)return;
 const slides=$$('[data-hero-slide]');
 if(!slides.length)return;
 heroIndex=(Number(index)+slides.length)%slides.length;
 const track=carousel.querySelector('.hero-track');
 if(track)track.style.transform=`translate3d(-${heroIndex*25}%,0,0)`;
 $$('[data-hero-dot]').forEach((d,i)=>d.classList.toggle('on',i===heroIndex));
 if(restart)startHeroAutoplay();
}
function startHeroAutoplay(){
 stopHeroAutoplay();
 if(state.view!=='home'||document.hidden)return;
 heroTimer=setInterval(()=>setHeroSlide(heroIndex+1,false),HERO_AUTOPLAY_MS);
}
function bindHeroCarousel(){
 const shell=$('[data-hero-shell]');
 const carousel=$('[data-hero-carousel]');
 if(!shell||!carousel){stopHeroAutoplay();return}
 setHeroSlide(heroIndex,false);
 let startX=0,startY=0,dragging=false;
 const begin=(x,y)=>{startX=x;startY=y;dragging=true;stopHeroAutoplay()};
 const finish=(x,y)=>{
  if(!dragging)return;dragging=false;
  const dx=x-startX,dy=y-startY;
  if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.15)setHeroSlide(heroIndex+(dx<0?1:-1),false);
  startHeroAutoplay();
 };
 carousel.addEventListener('touchstart',e=>{const t=e.touches[0];begin(t.clientX,t.clientY)},{passive:true});
 carousel.addEventListener('touchend',e=>{const t=e.changedTouches[0];finish(t.clientX,t.clientY)},{passive:true});
 carousel.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')begin(e.clientX,e.clientY)});
 carousel.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')finish(e.clientX,e.clientY)});
 $$('[data-hero-dot]').forEach(d=>d.onclick=e=>{e.stopPropagation();setHeroSlide(Number(d.dataset.heroDot),true)});
 startHeroAutoplay();
}
function bind(){
 $$('[data-action="get-started"]').forEach(el=>el.onclick=()=>{state.welcomeSeen=true;store.set('cc_welcome_seen',true);setHash('home')});
 $$('[data-action="welcome-language"]').forEach(el=>el.onclick=()=>setLang(state.lang==='ar'?'en':'ar'));
 $$('[data-view]').forEach(el=>el.onclick=()=>{state.drawer=false;setHash(el.dataset.view)});
 $$('[data-action="drawer"]').forEach(el=>el.onclick=openDrawer);$$('[data-action="search"]').forEach(el=>el.onclick=()=>setHash('search'));$$('[data-action="back"]').forEach(el=>el.onclick=()=>history.length>1?history.back():setHash('home'));
 $$('[data-action="service-coming-soon"]').forEach(el=>el.onclick=()=>toast(t('comingSoon')));
 $$('[data-action="browse-drinks"]').forEach(el=>el.onclick=()=>{const category=findCategoryByRegex(/drink|beverage|juice|cola|مشروب|عصير/i);if(category)state.activeCategory=category.id;setHash('menu')});
 $$('[data-service]').forEach(el=>el.onclick=()=>{state.service=el.dataset.service;store.set('cc_service',state.service);state.quote=null;render();if((state.service==='pickup'&&!state.selectedBranchId)||(state.service==='delivery'&&!state.selectedAddressId))setTimeout(serviceLocationModal,50)});
 $$('[data-action="service-location"]').forEach(el=>el.onclick=serviceLocationModal);$$('[data-category]').forEach(el=>el.onclick=()=>{state.activeCategory=el.dataset.category;setHash('menu')});$$('[data-menu-cat]').forEach(el=>el.onclick=()=>{state.activeCategory=el.dataset.menuCat;render()});
 $$('[data-open-product]').forEach(el=>el.onclick=()=>openCustomize(el.dataset.openProduct));
 $$('[data-add]').forEach(el=>el.onclick=e=>{e.stopPropagation();const item=state.bootstrap.items.find(i=>i.id===el.dataset.add);if(!item)return;if(groupsFor(item.id).length)openCustomize(item.id);else{state.cart.push({itemId:item.id,sku:item.sku,name:itemName(item),qty:1,basePrice:Number(item.price),unitPrice:Number(item.price),optionIds:[],modifiers:[],note:'',customizable:false});saveCart();toast(t('addToCart'),'success');render()}});
 $$('[data-fav]').forEach(el=>el.onclick=e=>{e.stopPropagation();const id=el.dataset.fav;state.favorites.has(id)?state.favorites.delete(id):state.favorites.add(id);store.set('cc_favs',[...state.favorites]);render()});
 const si=$('#search-input');if(si){si.oninput=e=>{state.search=e.target.value;render();setTimeout(()=>{const input=$('#search-input');if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length)}},0)}}
 $$('[data-action="clear-search"]').forEach(el=>el.onclick=()=>{state.search='';render()});
 $$('[data-cart-plus]').forEach(el=>el.onclick=()=>{state.cart[+el.dataset.cartPlus].qty++;saveCart();render()});$$('[data-cart-minus]').forEach(el=>el.onclick=()=>{const i=+el.dataset.cartMinus;if(state.cart[i].qty<=1)state.cart.splice(i,1);else state.cart[i].qty--;saveCart();render()});$$('[data-cart-edit]').forEach(el=>el.onclick=()=>openCustomize(state.cart[+el.dataset.cartEdit].itemId,+el.dataset.cartEdit));
 $$('[data-cart-remove]').forEach(el=>el.onclick=()=>{state.cart.splice(+el.dataset.cartRemove,1);saveCart();render()});
 $$('[data-promo]').forEach(el=>el.onclick=()=>{state.promoCode=el.dataset.promo;store.set('cc_promo',state.promoCode);setHash('cart');setTimeout(refreshQuote,100)});
 $$('[data-action="apply-promo"]').forEach(el=>el.onclick=()=>{state.promoCode=($('#promo-code')?.value||'').trim().toUpperCase();store.set('cc_promo',state.promoCode);refreshQuote()});$$('[data-action="review-order"]').forEach(el=>el.onclick=reviewOrder);
 $$('[data-action="login"]').forEach(el=>el.onclick=loginModal);$$('[data-track]').forEach(el=>el.onclick=async()=>{try{const b=await apiCustomer('track',{orderNo:el.dataset.track});trackModal(b.order)}catch(e){toast(e.message,'error')}});
 $$('[data-action="toggle-language"]').forEach(el=>el.onclick=()=>setLang(state.lang==='ar'?'en':'ar'));
 $$('[data-action="toggle-notifications"]').forEach(el=>el.onclick=()=>{state.orderNotifications=!state.orderNotifications;store.set('cc_order_notifications',state.orderNotifications);render()});
 $$('[data-action="edit-profile"]').forEach(el=>el.onclick=profileModal);
 $$('[data-action="logout-main"]').forEach(el=>el.onclick=()=>{state.session=null;state.profile=null;state.addresses=[];state.orders=[];store.del('cc_session');render();toast(t('logout'),'success')});
 $$('[data-action="retry"]').forEach(el=>el.onclick=init);
 bindHeroCarousel();
}
function bindOverlay(){
 $$('[data-action="close-drawer"]').forEach(el=>el.onclick=closeOverlay);$$('[data-action="close-modal"]').forEach(el=>el.onclick=e=>{if(el.classList.contains('modal-backdrop')&&e.target!==el)return;closeOverlay()});$$('[data-action="toggle-lang"]').forEach(el=>el.onclick=()=>{state.drawer=false;setLang(state.lang==='ar'?'en':'ar')});$$('[data-view]').forEach(el=>el.onclick=()=>{closeOverlay();setHash(el.dataset.view)});$$('[data-action="service-location"]').forEach(el=>el.onclick=()=>{state.drawer=false;serviceLocationModal()});
 $$('[data-action="login"]').forEach(el=>el.onclick=()=>loginModal('signin'));$$('[data-action="logout"]').forEach(el=>el.onclick=()=>{state.session=null;state.profile=null;state.addresses=[];state.orders=[];store.del('cc_session');closeOverlay();render();toast(t('logout'),'success')});
 $$('[data-action="show-sign-up"]').forEach(el=>el.onclick=()=>loginModal('signup'));$$('[data-action="show-sign-in"]').forEach(el=>el.onclick=()=>loginModal('signin'));
 $$('[data-action="email-sign-in"]').forEach(el=>el.onclick=async()=>{const email=($('#auth-email')?.value||'').trim().toLowerCase(),password=$('#auth-password')?.value||'';if(!validEmail(email)){toast(authText('invalidEmail'),'error');return}if(password.length<8){toast(authText('invalidPassword'),'error');return}try{el.disabled=true;await signInWithEmail(email,password);toast(authText('accountReady'),'success');render();if(!state.profile?.firstName||!state.profile?.lastName||!state.profile?.phone)setTimeout(profileModal,50);else closeOverlay()}catch(e){toast(e.message,'error');el.disabled=false}});
 $$('[data-action="email-sign-up"]').forEach(el=>el.onclick=async()=>{const email=($('#auth-email')?.value||'').trim().toLowerCase(),password=$('#auth-password')?.value||'';if(!validEmail(email)){toast(authText('invalidEmail'),'error');return}if(password.length<8){toast(authText('invalidPassword'),'error');return}try{el.disabled=true;const result=await signUpWithEmail(email,password);if(result.signedIn){toast(authText('accountReady'),'success');render();setTimeout(profileModal,50)}else{emailConfirmationModal();toast(authText('checkEmail'),'success')}}catch(e){toast(e.message,'error');el.disabled=false}});
 $$('[data-action="save-profile"]').forEach(el=>el.onclick=async()=>{const firstName=($('#pf-first')?.value||'').trim(),lastName=($('#pf-last')?.value||'').trim(),rawPhone=state.profile?.phone||$('#pf-phone')?.value||'';if(!firstName||!lastName){toast(t('namesRequired'),'error');return}if(rawPhone.replace(/\D/g,'').length<10){toast(authText('invalidPhone'),'error');return}try{el.disabled=true;const b=await apiCustomer('profile-update',{firstName,lastName,phone:normalizeIqPhone(rawPhone)});state.profile=b.customer;closeOverlay();toast(t('save'),'success');render()}catch(e){toast(e.message,'error');el.disabled=false}});
 $$('[data-choose-branch]').forEach(el=>el.onclick=()=>{state.selectedBranchId=el.dataset.chooseBranch;store.set('cc_branch',state.selectedBranchId);state.quote=null;closeOverlay();render()});$$('[data-choose-address]').forEach(el=>el.onclick=()=>{state.selectedAddressId=el.dataset.chooseAddress;store.set('cc_address',state.selectedAddressId);state.quote=null;closeOverlay();render()});$$('[data-action="new-address"]').forEach(el=>el.onclick=newAddressModal);
 $$('[data-action="save-address"]').forEach(el=>el.onclick=async()=>{if(el.dataset.busy==='1')return;el.dataset.busy='1';el.disabled=true;try{const draft={label:$('#addr-label')?.value,area:$('#addr-area')?.value,street:$('#addr-street')?.value,details:$('#addr-details')?.value};const duplicate=state.addresses.find(a=>addressKey(a)===addressKey(draft));if(duplicate){state.selectedAddressId=duplicate.id;store.set('cc_address',duplicate.id);state.quote=null;closeOverlay();render();toast(t('save'),'success');return}const b=await apiCustomer('address-save',draft);state.addresses=uniqueAddresses(b.addresses||[]);state.selectedAddressId=b.address?.id||state.addresses.at(-1)?.id||null;if(state.selectedAddressId)store.set('cc_address',state.selectedAddressId);state.quote=null;closeOverlay();render();toast(t('save'),'success')}catch(e){toast(e.message,'error');el.dataset.busy='';el.disabled=false}});
 $$('[data-action="confirm-order"]').forEach(el=>el.onclick=async()=>{if(state.networkBusy)return;el.disabled=true;await placeOrder();if(document.body.contains(el))el.disabled=false});
 $$('[data-action="custom-reset"]').forEach(el=>el.onclick=()=>openCustomize(state.customizing.id,state.customizeEditIndex));$$('[data-option]').forEach(el=>el.onclick=()=>{const gid=el.dataset.group,oid=el.dataset.option;const g=groupsFor(state.customizing.id).find(x=>x.id===gid);let arr=state.customizeSelections[gid]||[];if(g.selection_type==='single'||Number(g.max_select)===1){arr=arr.includes(oid)?[]:[oid]}else{arr=arr.includes(oid)?arr.filter(x=>x!==oid):[...arr,oid];if(arr.length>Number(g.max_select))arr=arr.slice(arr.length-Number(g.max_select))}state.customizeSelections[gid]=arr;customizeModal()});
 const customNote=$('#custom-note');if(customNote)customNote.oninput=e=>{state.customizeNote=e.target.value};
 $$('[data-custom-minus]').forEach(el=>el.onclick=()=>{state.customizeQty=Math.max(1,state.customizeQty-1);customizeModal()});
 $$('[data-custom-plus]').forEach(el=>el.onclick=()=>{state.customizeQty=Math.min(99,state.customizeQty+1);customizeModal()});
 $$('[data-action="confirm-custom"]').forEach(el=>el.onclick=()=>{if(!customizeValid())return;const item=state.customizing;const ids=Object.values(state.customizeSelections).flat();const mods=ids.map(id=>state.bootstrap.modifierOptions.find(o=>o.id===id)).filter(Boolean).map(o=>({id:o.id,name:state.lang==='ar'?(o.name_ar||o.name_en):(o.name_en||o.name_ar),price:Number(o.price_delta)||0}));const row={itemId:item.id,sku:item.sku,name:itemName(item),qty:state.customizeQty,basePrice:Number(item.price),unitPrice:customizePrice(),optionIds:ids,modifiers:mods,note:state.customizeNote||'',customizable:groupsFor(item.id).length>0||Boolean(item.allow_item_notes)};if(state.customizeEditIndex!=null)state.cart[state.customizeEditIndex]=row;else state.cart.push(row);saveCart();closeOverlay();toast(t('addToCart'),'success');render()});
}

window.addEventListener('hashchange',()=>{state.view=(location.hash||'#home').slice(1);if(state.view==='orders'&&state.session)loadOrders().then(render);else render()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopHeroAutoplay();else if(state.view==='home')startHeroAutoplay()});
async function init(){state.loading=true;state.error='';render();try{state.bootstrap=await apiPublic();applyTheme();render();if(!state.activeCategory)state.activeCategory=state.bootstrap.categories?.[0]?.id||null;if(state.session)await loadProfile();if(state.profile)await loadOrders();await minimumSplash();state.loading=false;render();if(redirectSession&&(!state.profile?.firstName||!state.profile?.lastName||!state.profile?.phone))setTimeout(profileModal,50)}catch(e){console.error(e);await minimumSplash();state.loading=false;state.error=state.lang==='ar'?t('loadError'):(e.message||t('loadError'));render()}}
init();
window.addEventListener('online',()=>{recoverCustomerSubmission().catch(()=>{})});
setTimeout(()=>{recoverCustomerSubmission().catch(()=>{})},2000);
})();
