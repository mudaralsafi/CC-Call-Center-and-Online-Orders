const fs=require('fs');
const path=require('path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const requireText=(source,text,label)=>{if(!source.includes(text))throw new Error(`Missing ${label}: ${text}`)};

const model=read('app/src/main/java/com/citycentercallcenter/OrderModel.java');
const receipt=read('app/src/main/java/com/citycentercallcenter/ReceiptRenderer.java');
const diff=read('app/src/main/java/com/citycentercallcenter/RevisionDiff.java');
const activity=read('app/src/main/java/com/citycentercallcenter/MainActivity.java');
const gradle=read('app/build.gradle.kts');
const api=read('app/src/main/java/com/citycentercallcenter/ApiClient.java');
const repository=read('app/src/main/java/com/citycentercallcenter/NativeRepository.java');
requireText(repository,'historyRequestGeneration.incrementAndGet();historyWorker.shutdownNow();','history worker teardown fences callbacks and releases its thread');

requireText(gradle,'versionCode = 105','Android version code');
requireText(gradle,'applicationId = "com.citycentercallcenter.staging"','staging application ID');
requireText(gradle,'versionName = "5.70-approved-order-popup-staging"','Android version name');
requireText(api,'https://crtaidddnnybksaupidx.supabase.co/functions/v1','staging backend routing');
requireText(model,'final int quantity','modifier quantity model');
requireText(model,'x.optInt("quantity", x.optInt("qty", 1))','legacy quantity fallback');
requireText(model,'repeatable || quantity > 1','quantity label for repeatable options and legacy multiples');
requireText(receipt,'m.quantityLabel(modifierText(m.name))','receipt quantity label');
requireText(activity,'m.quantityLabel(lang.display(m.name))','branch order detail quantity label');
requireText(receipt,'m.price * m.quantity','receipt quantity-aware modifier price');
requireText(diff,'modifier.optInt("quantity", modifier.optInt("qty", 1))','revision quantity comparison');
requireText(activity,'modifierExpandedGroupId','accordion state');
requireText(activity,'groupAvailable+" / "+groupTotal','group availability count');
requireText(activity,'if(!modifierQuery.trim().isEmpty())return','search-controlled expansion');
if(activity.includes('تفعيل الكل')||activity.includes('إيقاف الكل'))throw new Error('Per-group bulk controls must not be present.');

console.log('PASS Android repeatable quantities and availability accordions.');
