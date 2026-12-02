import markup from './quick-settings-view.html?raw';
import styleUrl from './quick-settings.css?url';

// Layout and controls from the approved City Center website admin handoff.
export function mountQuickSettings(root, options) {
const { publish, upload, reset, validateField, mode = 'published' } = options;
const find = (id) => root.getElementById(id);
const clone = (value) => structuredClone(value);
const esc = (value) => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fmt = (value) => (Math.round(Number(value)) || 0).toLocaleString('en-US');
const mainKeys = ['items', 'categories', 'branches', 'areas'];
let S = clone(options.settings);
let stopped = false;
let timer;
let publishing = false;
let pending = false;
const listeners = new AbortController();
const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';
stylesheet.href = styleUrl;
root.innerHTML = markup;
root.prepend(stylesheet);
if (mode === 'draft') find('saved').textContent = 'تظهر التغييرات في المعاينة';
function stripped() { return Object.fromEntries(Object.entries(S).filter(([key]) => !mainKeys.includes(key))); }
function save(now) {
  if (stopped) return;
  if (mode === 'draft') { void publish(clone(stripped())); return; }
  pending = true;
  clearTimeout(timer);
  setSaved('saving');
  timer = setTimeout(doSave, now ? 0 : 350);
}
async function doSave() {
  if (stopped || publishing || !pending) return;
  publishing = true;
  pending = false;
  try {
    await publish(clone(stripped()));
    if (!stopped && !pending) setSaved('ok');
  } catch (error) {
    if (!stopped) { setSaved('err'); toast(error.message || 'تعذر حفظ الإعدادات.'); }
  } finally {
    publishing = false;
    if (pending) void doSave();
  }
}
function showError(input, message) {
  input.parentElement.querySelector('.field-error')?.remove();
  input.removeAttribute('aria-invalid');
  input.removeAttribute('aria-describedby');
  if (!message) return;
  const error = document.createElement('p');
  error.className = 'field-error';
  error.id = (input.id || 'field-' + id()) + '-error';
  error.textContent = message;
  error.setAttribute('role', 'alert');
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', error.id);
  input.insertAdjacentElement('afterend', error);
}
async function handleImg(input) {
  const file = input.files?.[0];
  const path = input.dataset.img;
  if (!file || !path) return;
  try {
    input.disabled = true;
    const url = await upload(file, path);
    if (stopped) return;
    setP(path, url); save(true); render(); toast('انرفعت الصورة');
  } catch (error) {
    if (!stopped) showError(input, error.message || 'تعذر رفع الصورة.');
  } finally { input.disabled = false; }
}
function setSaved(st){ var el=find('saved'); var d=new Date(), z=function(n){return String(n).padStart(2,'0');};
  if(st==='saving') el.innerHTML='<i style="background:#d7d3d3"></i>جاري الحفظ…';
  else if(st==='err') el.innerHTML='<i style="background:#b42318"></i>ما انحفظ <button type="button" class="btn ghost sm" data-act="retry">إعادة المحاولة</button>';
  else el.innerHTML='<i></i>انحفظ وتحدّث التطبيق · '+z(d.getHours())+':'+z(d.getMinutes()); }
function toast(m){ var t=find('toast'); t.textContent=m; t.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(function(){t.classList.remove('on');},2600); }

/* ---------- path helpers ---------- */
function getP(p){ return p.split('.').reduce(function(o,k){return o==null?undefined:o[k];}, S); }
function setP(p,v){ var ks=p.split('.'); var o=S; for(var i=0;i<ks.length-1;i++){ if(o[ks[i]]==null) o[ks[i]]={}; o=o[ks[i]]; } o[ks[ks.length-1]]=v; }

/* ---------- icons ---------- */
var IC={
 brand:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
 home:'<path d="M3 11 12 4l9 7v9H5v-9"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h10"/>',
 coupon:'<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z"/><path d="M10 9h.01M14 15h.01M15 9l-6 6"/>',
 cart:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/>',
 delivery:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 branches:'<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>',
 hours:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 payment:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
 account:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 contact:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 welcome:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
 texts:'<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
 main:'<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>'
};
function icon(k){ return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg>'; }
var SECTIONS=[['brand','العلامة والألوان'],['home','الصفحة الرئيسية'],['coupon','أكواد الخصم'],['cart','السلة والطلب'],['hours','أوقات العمل'],['payment','الدفع'],['account','التسجيل والحساب'],['contact','التواصل والشكاوى'],['welcome','شاشة الترحيب والتحميل'],['texts','نصوص التطبيق'],['main','من النظام الرئيسي']];
var cur='brand';
try{ var h=(location.hash||'').replace('#',''); if(SECTIONS.some(function(s){return s[0]===h;})) cur=h; }catch(e){}

/* ---------- small builders ---------- */
var uid=0; function id(){ return 'f'+(++uid); }
function field(label,p,o){ o=o||{}; var i=id(); var v=getP(p); var type=o.type||'text';
  var inp = o.area ? '<textarea class="in'+(o.ltr?' ltr':'')+'" id="'+i+'" data-p="'+p+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+'>'+esc(v)+'</textarea>'
    : '<input class="in'+(o.ltr?' ltr':'')+'" id="'+i+'" type="'+type+'" data-p="'+p+'"'+(type==='number'?' data-num="1" lang="en" min="0" step="'+(o.step||1)+'"':'')+(type==='time'?' lang="en-GB"':'')+' value="'+esc(v)+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':'')+(o.max?' maxlength="'+o.max+'"':'')+'>';
  return '<div class="f'+(o.cls?' '+o.cls:'')+'"><label for="'+i+'">'+label+'</label>'+inp+(o.hint?'<p class="hint">'+o.hint+'</p>':'')+'</div>'; }
function toggle(title,sub,p,invert){ var i=id(); var v=!!getP(p); if(invert) v=!v;
  return '<div class="sw"><div><b id="'+i+'l">'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div><span class="tg"><input type="checkbox" role="switch" aria-labelledby="'+i+'l" data-p="'+p+'" data-bool="1"'+(invert?' data-inv="1"':'')+(v?' checked':'')+'><span></span></span></div>'; }
function sel(label,p,opts,o){ o=o||{}; var i=id(); var v=String(getP(p));
  return '<div class="f"><label for="'+i+'">'+label+'</label><select class="in" id="'+i+'" data-p="'+p+'"'+(o.num?' data-num="1"':'')+'>'+opts.map(function(x){return '<option value="'+esc(x[0])+'"'+(String(x[0])===v?' selected':'')+'>'+esc(x[1])+'</option>';}).join('')+'</select>'+(o.hint?'<p class="hint">'+o.hint+'</p>':'')+'</div>'; }
function card(t,sub,body){ return '<section class="card"><h2>'+t+'</h2>'+(sub?'<p class="sub">'+sub+'</p>':'<div style="height:10px"></div>')+body+'</section>'; }
var IB={up:'<path d="m18 15-6-6-6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',del:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',x:'<path d="M18 6 6 18M6 6l12 12"/>'};
function ib(kind,attrs,label,dis){ return '<button type="button" class="ib'+(kind==='del'?' del':'')+'" '+attrs+' aria-label="'+label+'"'+(dis?' disabled':'')+'><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+IB[kind]+'</svg></button>'; }
function moveBtns(list,i,n){ return ib('up','data-act="move" data-list="'+list+'" data-i="'+i+'" data-d="-1"','تحريك لفوق',i===0)+' '+ib('down','data-act="move" data-list="'+list+'" data-i="'+i+'" data-d="1"','تحريك لجوه',i===n-1); }
function photoOf(it){ return it.img || ''; }
function catPhoto(ci){ var c=S.categories[ci]; if(c&&c.img) return c.img; return ''; }
function thumb(src){ return src?'<img class="thumb" src="'+esc(src)+'" alt="">':'<span class="thumb" aria-hidden="true"></span>'; }
function itemNames(){ var seen={}, out=[]; S.items.forEach(function(it){ var b=it.n.replace(/\s+(صغير|وسط|كبير)$/,''); if(!seen[b]){seen[b]=1; out.push(b);} }); return out; }

/* ---------- sections ---------- */
var V={};
V.brand=function(){
  var sw=['#d42a10','#ec3013','#c1121f','#b45309','#15803d','#1d4ed8','#201e1d'];
  return card('الاسم والشعار','يظهر بكل التطبيق.',
    '<div class="grid">'+field('اسم المطعم','brand.name')+
    '<div class="f"><span class="lb">الشعار</span><div class="row"><img src="'+esc(S.brand.logo||'/assets/logo-tight.png')+'" alt="الشعار الحالي" style="height:46px;width:auto;background:#fff;border-radius:10px;padding:4px;border:1.5px solid var(--line)">'+
    '<label class="btn ghost sm" style="cursor:pointer">رفع شعار جديد<input type="file" accept="image/*" class="sr" data-img="brand.logo" data-w="600" data-png="1"></label>'+
    (S.brand.logo?'<button type="button" class="btn ghost sm" data-act="clear" data-p="brand.logo">رجوع للشعار الأصلي</button>':'')+'</div><p class="hint">PNG بخلفية شفافة أفضل.</p></div></div>')+
  card('اللون الأساسي','لون الأزرار والعروض والعلامات.',
    '<div class="row" style="flex-wrap:wrap;gap:16px"><div class="swatches" role="group" aria-label="ألوان جاهزة">'+sw.map(function(c){return '<button type="button" class="swatch" style="background:'+c+'" data-act="color" data-c="'+c+'" aria-label="'+c+'" aria-pressed="'+(S.brand.accent.toLowerCase()===c?'true':'false')+'"></button>';}).join('')+'</div>'+
    '<div class="f" style="width:180px"><label for="accentIn">لون مخصص</label><input id="accentIn" class="in ltr" type="color" data-p="brand.accent" value="'+esc(S.brand.accent)+'" style="padding:4px"></div></div>');
};
V.home=function(){
  var offers=S.home.offers, rows=S.home.rows, names=itemNames();
  var linkOpts=[['menu','قائمة الطعام كاملة']].concat(S.categories.map(function(c,i){return ['cat:'+i,'قسم: '+c.n];}));
  var styleOpts=[['red','أحمر'],['white','أبيض'],['dark','أسود']];
  var o=card('شريط العروض','العروض اللي تتحرك أعلى الصفحة الرئيسية.',
    toggle('إظهار شريط العروض','','features.poster')+toggle('عرض الأسبوع (صنف من القائمة)','','home.offerWeek.on')+toggle('بطاقة كود الخصم داخل الشريط','تعرض الكود الرئيسي من قسم أكواد الخصم','home.codeSlide')+
    '<div class="grid" style="margin-top:12px">'+field('عنوان القسم','copy.offersTitle')+sel('صنف عرض الأسبوع','home.offerWeek.item',names.map(function(n){return [n,n];}))+'</div>');
  o+=card('بطاقات العروض','أضف أو عدّل أو رتّب العروض. ترتيبها هنا هو ترتيبها بالتطبيق.',
    offers.map(function(of,i){ var p='home.offers.'+i;
      return '<div class="listcard"><div class="listhead"><b>عرض '+(i+1)+' · '+esc(of.title||'بدون عنوان')+'</b>'+moveBtns('home.offers',i,offers.length)+' '+ib('del','data-act="del" data-list="home.offers" data-i="'+i+'"','حذف العرض')+'</div>'+
      toggle('ظاهر','',p+'.on')+
      '<div class="grid three" style="margin-top:10px">'+field('الشارة الصغيرة',p+'.tag')+field('العنوان',p+'.title')+field('السطر الثاني',p+'.sub')+field('نص الزر',p+'.btn')+sel('الزر يفتح',p+'.link',linkOpts)+sel('اللون',p+'.style',styleOpts)+'</div>'+
      '<div class="row" style="margin-top:12px">'+thumb(of.img||catPhoto(Number(String(of.link).replace('cat:',''))))+'<label class="btn ghost sm" style="cursor:pointer">صورة للعرض<input type="file" accept="image/*" class="sr" data-img="'+p+'.img" data-w="500"></label>'+(of.img?'<button type="button" class="btn ghost sm" data-act="clear" data-p="'+p+'.img">إزالة الصورة</button>':'')+'</div></div>'; }).join('')+
    '<button type="button" class="btn red sm" data-act="add" data-list="home.offers">+ إضافة عرض</button>');
  o+=card('صفوف الأصناف المميزة','مثل "الأكثر طلباً" و"للعائلة". اختر الأصناف اللي تظهر بكل صف.',
    rows.map(function(r,i){ var p='home.rows.'+i;
      return '<div class="listcard"><div class="listhead"><b>'+esc(r.title||'صف بدون عنوان')+'</b>'+moveBtns('home.rows',i,rows.length)+' '+ib('del','data-act="del" data-list="home.rows" data-i="'+i+'"','حذف الصف')+'</div>'+
      toggle('ظاهر','',p+'.on')+toggle('خلفية ملوّنة','',p+'.tint')+
      '<div class="grid three" style="margin-top:10px">'+field('العنوان',p+'.title')+field('السطر الثاني (اختياري)',p+'.sub')+field('شارة على الصورة',p+'.badge')+'</div>'+
      '<div class="f" style="margin-top:12px"><span class="lb">الأصناف</span><div class="chips">'+(r.items||[]).map(function(n,j){return '<span class="chip">'+esc(n)+'<button type="button" data-act="chipdel" data-p="'+p+'.items" data-i="'+j+'" aria-label="إزالة '+esc(n)+'">'+'<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></span>';}).join('')+
      '<select class="in" style="width:auto;height:34px;border-radius:999px" data-act="chipadd" data-p="'+p+'.items" aria-label="إضافة صنف للصف"><option value="">+ إضافة صنف</option>'+names.filter(function(n){return (r.items||[]).indexOf(n)<0;}).map(function(n){return '<option>'+esc(n)+'</option>';}).join('')+'</select></div></div></div>'; }).join('')+
    '<button type="button" class="btn red sm" data-act="add" data-list="home.rows">+ إضافة صف</button>');
  o+=card('الأقسام بالصفحة الرئيسية','',field('عنوان قسم الأقسام','copy.catsTitle'));
  return o;
};
V.coupon=function(){
  var codes=S.promo.codes;
  return card('الكود الرئيسي (بطاقة الكود)','يظهر كبطاقة بالصفحة الرئيسية، والزبون ينسخه بضغطة.',
    toggle('إظهار بطاقة الكود','','coupon.on')+toggle('الزبون يكدر يسكّرها','','coupon.closable')+
    '<div class="grid three" style="margin-top:12px">'+field('الكود','coupon.code',{ltr:true})+field('نسبة الخصم %','coupon.percent',{type:'number'})+field('الحد الأدنى للطلب (د.ع)','coupon.minOrder',{type:'number',step:1000})+
    field('العنوان (اتركه فارغ للعنوان التلقائي)','coupon.title',{ph:'خصم '+S.coupon.percent+'% على طلبك'})+field('تفاصيل','coupon.details')+
    sel('وين تظهر','coupon.screens',[['الرئيسية فقط','الرئيسية فقط'],['الرئيسية والقائمة','الرئيسية والقائمة'],['الرئيسية والقائمة والسلة','الرئيسية والقائمة والسلة']])+'</div>')+
  card('أكواد إضافية','أكواد يكتبها الزبون بالسلة. ما تظهر كبطاقة.',
    toggle('خانة كود الخصم بالسلة','','features.promoCodes')+
    (codes.length?'<table style="margin-top:8px"><thead><tr><th>الكود</th><th>الخصم %</th><th>الحد الأدنى (د.ع)</th><th>فعّال</th><th></th></tr></thead><tbody>'+codes.map(function(c,i){ var p='promo.codes.'+i;
      return '<tr><td><input class="in ltr" data-p="'+p+'.code" value="'+esc(c.code)+'" aria-label="الكود"></td><td style="width:120px"><input class="in ltr" type="number" lang="en" min="0" data-num="1" data-p="'+p+'.percent" value="'+esc(c.percent)+'" aria-label="الخصم"></td><td style="width:170px"><input class="in ltr" type="number" lang="en" min="0" step="1000" data-num="1" data-p="'+p+'.min" value="'+esc(c.min)+'" aria-label="الحد الأدنى"></td>'+
      '<td><span class="tg"><input type="checkbox" role="switch" aria-label="تفعيل الكود" data-p="'+p+'.on" data-bool="1"'+(c.on!==false?' checked':'')+'><span></span></span></td><td>'+ib('del','data-act="del" data-list="promo.codes" data-i="'+i+'"','حذف الكود')+'</td></tr>'; }).join('')+'</tbody></table>':'<p class="empty">ما في أكواد إضافية.</p>')+
    '<button type="button" class="btn red sm" data-act="add" data-list="promo.codes">+ إضافة كود</button>');
};
V.cart=function(){
  return card('الطلب','',
    '<div class="grid three">'+field('الحد الأدنى للطلب (د.ع)','ordering.minOrder',{type:'number',step:1000,hint:'0 = بدون حد أدنى'})+field('توصيل مجاني فوق (د.ع)','ordering.freeDeliveryOver',{type:'number',step:1000,hint:'0 = ما في توصيل مجاني'})+field('أعلى كمية لكل إضافة','ordering.addonMax',{type:'number'})+
    field('طول ملاحظة الصنف (حروف)','ordering.itemNoteMaxLength',{type:'number'})+field('طول ملاحظة الطلب (حروف)','ordering.orderNoteMaxLength',{type:'number'})+'</div>')+
  card('أكمل وجبتك','الاقتراحات اللي تظهر بالسلة.',
    toggle('إظهار "أكمل وجبتك"','','features.upsell')+
    '<div class="grid" style="margin-top:12px">'+field('الأطباق الجانبية','upsell.sides',{area:true,hint:'أسماء أصناف بينها فاصلة. فارغ = كل قسم الإضافات.'})+field('المشروبات','upsell.drinks',{area:true,hint:'فارغ = كل قسم المشروبات.'})+'</div>'+
    field('قواعد خاصة','upsell.rules',{area:true,hint:'مثال: كنتاكي = بطاطا بالجبن، 5 صمون كنتاكي ; شاورما = بطاطا كبير. يعني إذا بالسلة كنتاكي نقترح هالأصناف أول.'}));
};
V.hours=function(){
  var D=[[6,'السبت'],[0,'الأحد'],[1,'الاثنين'],[2,'الثلاثاء'],[3,'الأربعاء'],[4,'الخميس'],[5,'الجمعة']];
  return card('مسكّر الآن','استخدمه لما تريد توقف الطلبات فوراً (زحمة، صيانة…).',
    toggle('إيقاف الطلبات الآن','الزبون يشوف رسالة ويقدر يتصفح بس ما يطلب','hours.closedNow')+'<div style="margin-top:10px">'+field('الرسالة','hours.msg',{ph:'المطعم مسكّر حالياً، نرجع قريباً'})+'</div>')+
  card('أوقات العمل','خارج هالأوقات التطبيق يوقف الطلبات تلقائياً.',
    toggle('تشغيل أوقات العمل التلقائية','إذا طفيتها، التطبيق يستقبل طلبات بكل وقت','hours.auto')+'<div class="grid" style="margin-top:12px">'+field('يفتح الساعة','hours.open',{type:'time'})+field('يسكّر الساعة','hours.close',{type:'time',hint:'إذا كان بعد منتصف الليل (مثلاً 02:00) يحسب لليوم اللي بعده.'})+'</div>'+
    '<div class="f" style="margin-top:14px"><span class="lb">أيام العطلة</span><div class="days">'+D.map(function(d){ var on=(S.hours.off||[]).indexOf(d[0])>-1; return '<label><input type="checkbox" data-act="day" data-d="'+d[0]+'"'+(on?' checked':'')+'>'+d[1]+'</label>';}).join('')+'</div></div>')+
  card('رسالة زحمة','تظهر شريط أصفر بأعلى التطبيق بدون ما توقف الطلبات. اتركها فارغة لإخفائها.',field('الرسالة','ordering.busyMessage',{ph:'مثال: الطلبات عليها ضغط، التوصيل ياخذ وقت أكثر من العادة'}));
};
V.payment=function(){
  return card('طرق الدفع','حالياً الدفع نقداً فقط.',field('اسم طريقة الدفع','payment.cashLabel')+'<p class="hint">الدفع بالبطاقة يحتاج ربط بشركة دفع، ونضيفه بعدين.</p>');
};
V.account=function(){
  return card('التسجيل','',
    toggle('التصفح كضيف','يظهر زر "تصفّح كضيف" بشاشة الترحيب. الضيف يسجّل عند الدفع.','features.guestCheckout')+
    toggle('نسأل عن تاريخ الميلاد (اختياري للزبون)','','account.askDob')+toggle('نسأل عن الجنس (اختياري للزبون)','','account.askSex'));
};
V.contact=function(){
  var T=S.complaints.types;
  return card('تواصل معنا','الرقم اللي يتصل عليه زر "اتصال" بصفحة حسابي.',field('رقم التواصل','contact.phone',{type:'tel',ltr:true}))+
  card('أنواع الشكاوى','الخيارات اللي يختار منها الزبون بصفحة الشكاوى والمقترحات.',
    T.map(function(x,i){return '<div class="row" style="margin-bottom:8px"><input class="in" data-p="complaints.types.'+i+'" value="'+esc(x)+'" aria-label="نوع الشكوى">'+moveBtns('complaints.types',i,T.length)+' '+ib('del','data-act="del" data-list="complaints.types" data-i="'+i+'"','حذف')+'</div>';}).join('')+
    '<button type="button" class="btn red sm" data-act="add" data-list="complaints.types">+ إضافة نوع</button>');
};
V.welcome=function(){
  return card('شاشة التحميل','',field('مدة شاشة التحميل (ثواني)','splash.sec',{type:'number',step:0.5,hint:'بين 1 و 5 ثواني.'}))+
  card('شاشة الترحيب','',
    '<div class="grid">'+field('نص زر تسجيل الدخول','copy.welcomeSignin')+field('نص زر الضيف','copy.welcomeGuest')+'</div>'+
    toggle('سطر الشروط والخصوصية','','legal.show'));
};
V.texts=function(){
  var K=[['checkoutLabel','زر الدفع بالسلة'],['menuSearchPh','نص البحث بالقائمة'],['emptyCartTitle','عنوان السلة الفارغة'],['emptyCartBody','نص السلة الفارغة'],['itemNotesTitle','عنوان ملاحظات الصنف'],['itemNotesHint','شرح ملاحظات الصنف'],['noResults','ما في نتائج بحث'],['outsideZone','منطقة خارج التوصيل'],['promoTitle','عنوان كود الخصم بالسلة'],['promoPlaceholder','نص خانة كود الخصم']];
  return card('نصوص التطبيق','عدّل أي نص. النصوص الثانية موجودة بأقسامها (العروض، الترحيب…).','<div class="grid">'+K.map(function(k){return field(k[1],'copy.'+k[0]);}).join('')+'</div>');
};

V.main=function(){
  var cnt=function(ci){ return S.items.filter(function(it){return it.c===ci;}).length; };
  var mn=Math.min.apply(null,S.items.map(function(i){return i.p;})), mx=Math.max.apply(null,S.items.map(function(i){return i.p;}));
  return '<div class="note">هذي البيانات تنعدّل من النظام الرئيسي اللي بناه Codex (قائمة الطعام والأسعار والفروع ومناطق التوصيل). التطبيق يقراها من هناك مباشرة، فأي تعديل هناك يظهر بالتطبيق تلقائياً. هنا للعرض فقط.</div>'+
  card('قائمة الطعام', S.items.length+' صنف بـ '+S.categories.length+' قسم · الأسعار من '+fmt(mn)+' إلى '+fmt(mx)+' د.ع',
    '<table><thead><tr><th></th><th>القسم</th><th>عدد الأصناف</th></tr></thead><tbody>'+S.categories.map(function(c,i){return '<tr><td style="width:56px">'+thumb(catPhoto(i))+'</td><td><b>'+esc(c.n)+'</b></td><td>'+cnt(i)+'</td></tr>';}).join('')+'</tbody></table>')+
  card('الفروع','', '<table><thead><tr><th>الفرع</th><th>رقم الدعم</th></tr></thead><tbody>'+S.branches.map(function(b){return '<tr><td><b>'+esc(b.n)+'</b></td><td dir="ltr" style="text-align:right">'+esc(b.phone)+'</td></tr>';}).join('')+'</tbody></table>')+
  card('مناطق التوصيل','', '<table><thead><tr><th>المنطقة</th><th>أجور التوصيل</th><th>الوقت</th><th>الفرع</th></tr></thead><tbody>'+S.areas.map(function(a){return '<tr><td><b>'+esc(a.n)+'</b></td><td>'+fmt(a.fee)+' د.ع</td><td>'+esc(a.mins)+' دقيقة</td><td>'+esc((S.branches[a.b]||{}).n||'')+'</td></tr>';}).join('')+'</tbody></table>');
};

/* ---------- item editor ---------- */
function render(){
  if(S.splash && S.splash.sec==null) S.splash.sec=(Number(S.splash.ms)||1800)/1000;
  find('nav').innerHTML=SECTIONS.map(function(s){return '<button type="button" data-act="nav" data-s="'+s[0]+'"'+(cur===s[0]?' aria-current="page"':'')+'>'+icon(s[0])+s[1]+'</button>';}).join('');
  find('title').textContent=SECTIONS.filter(function(s){return s[0]===cur;})[0][1];
  var intro={brand:'هنا إعدادات التطبيق نفسه. كل تغيير ينحفظ تلقائياً ويظهر بالتطبيق فوراً. قائمة الطعام والأسعار والفروع ومناطق التوصيل تنعدّل من النظام الرئيسي.'}[cur];
  find('view').innerHTML=(intro?'<p class="intro">'+intro+'</p>':'')+V[cur]();
  find('logoSide').src=S.brand.logo||'/assets/logo-tight.png';
}

/* ---------- events ---------- */
function rerender(){ render(); }
function onInput(e){ var el=e.target; var p=el.getAttribute('data-p');
  if(!p) return;
  var v=el.value;
  if(el.getAttribute('data-bool')){ v=el.checked; if(el.getAttribute('data-inv')) v=!v; }
  else {
    const message = validateField(p, el.value, el.validity?.badInput);
    showError(el, message);
    if (message) return;
    if(el.getAttribute('data-num')) v = Number(v);
  }
  if(p==='splash.sec') S.splash.ms=Math.round(v*1000);
  setP(p,v); save();
  if(el.tagName==='SELECT' || el.getAttribute('data-bool')){ rerender(); }
}
root.addEventListener('input', function(e){ if(e.target.type==='file') return; if(e.target.tagName==='SELECT'||e.target.type==='checkbox') return; onInput(e); }, {signal:listeners.signal});
root.addEventListener('change', function(e){ var el=e.target;
  if(el.type==='file'){ handleImg(el); return; }
  var act=el.getAttribute('data-act');
  if(act==='chipadd'){ if(!el.value) return; var arr=getP(el.getAttribute('data-p'))||[]; arr.push(el.value); setP(el.getAttribute('data-p'),arr); save(); rerender(); return; }
  if(act==='day'){ var d=Number(el.getAttribute('data-d')); var off=(S.hours.off||[]).filter(function(x){return x!==d;}); if(el.checked) off.push(d); S.hours.off=off; save(); return; }
  if(el.tagName==='SELECT'||el.type==='checkbox') onInput(e);
  if(el.type==='color') render();
}, {signal:listeners.signal});
var NEW={'home.offers':{on:true,tag:'عرض',title:'عرض جديد',sub:'',btn:'اطلب الآن',link:'menu',style:'red',photoCat:'',img:''},'home.rows':{on:true,title:'صف جديد',sub:'',badge:'',tint:false,items:[]},
  'promo.codes':{code:'',percent:10,min:0,on:false},'complaints.types':'نوع جديد'};
root.addEventListener('click', function(e){ var b=e.target.closest('[data-act]'); if(!b || b.tagName==='SELECT' || (b.tagName==='INPUT' && b.type!=='button')) return; var act=b.getAttribute('data-act'), i=Number(b.getAttribute('data-i'));
  if(act==='retry'){ save(true); return; }
  if(act==='nav'){ cur=b.getAttribute('data-s'); try{history.replaceState(null,'','#'+cur);}catch(x){} render(); window.scrollTo(0,0); return; }
  if(act==='color'){ S.brand.accent=b.getAttribute('data-c'); save(); render(); return; }
  if(act==='clear'){ setP(b.getAttribute('data-p'),''); save(); rerender(); return; }
  if(act==='add'){ var L=b.getAttribute('data-list'); var arr=getP(L); var nw=clone(NEW[L]); arr.push(nw); save(); rerender(); return; }
  if(act==='del'){ var L2=b.getAttribute('data-list'); getP(L2).splice(i,1); save(); rerender(); return; }
  if(act==='move'){ var L3=b.getAttribute('data-list'), d=Number(b.getAttribute('data-d')), a=getP(L3), j=i+d; if(j<0||j>=a.length) return;
    var t=a[i]; a[i]=a[j]; a[j]=t;
    save(); rerender(); return; }
  if(act==='chipdel'){ var a2=getP(b.getAttribute('data-p')); a2.splice(i,1); save(); rerender(); return; }
}, {signal:listeners.signal});
function confirmBox(m){ try{ return window.confirm(m); }catch(x){ return false; } }
find('resetBtn').addEventListener('click', function(){ if(!confirmBox('ترجع كل الإعدادات للأصل؟ تنمسح كل تعديلاتك.')) return; S=reset(S); render(); save(true); });
find('exportBtn').addEventListener('click', function(){ try{ var blob=new Blob([JSON.stringify(stripped(),null,2)],{type:'application/json'}); var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='city-center-settings.json'; root.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('تنزّل ملف الإعدادات'); }catch(x){ toast('ما كدرنا ننزّل الملف'); } });

render();
return () => { stopped = true; listeners.abort(); clearTimeout(timer); clearTimeout(toast._t); root.replaceChildren(); };
}
