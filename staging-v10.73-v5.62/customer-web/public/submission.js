(function(root){
 'use strict';
 let database;
 function db(){return database||(database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('cc-customer-submissions-v1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('pending',{keyPath:'scope'});
  request.onerror=()=>{database=null;reject(request.error)};
  request.onblocked=()=>{database=null;reject(new Error('Please close older City Center tabs and retry.'))};
  request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();database=null};resolve(request.result)};
 }))}
 async function update(scope,fn){
  if(!scope)throw new Error('Login required');
  const database=await db();return new Promise((resolve,reject)=>{
   let tx;try{tx=database.transaction('pending','readwrite',{durability:'strict'})}catch{tx=database.transaction('pending','readwrite')}
   const store=tx.objectStore('pending');let result;
   const get=store.get(scope);
   get.onsuccess=()=>{try{result=fn(get.result);if(result===null)store.delete(scope);else if(result)store.put(result)}catch(e){reject(e);tx.abort()}};
   tx.oncomplete=()=>resolve(result);
   tx.onabort=tx.onerror=()=>reject(tx.error||new Error('The order could not be saved on this device. Nothing was sent.'));
  });
 }
 root.CustomerSubmission={
  begin:(scope,payload,draft)=>update(scope,old=>old||{scope,payload:JSON.parse(JSON.stringify(payload)),draft:draft?JSON.parse(JSON.stringify(draft)):undefined,createdAt:Date.now()}),
  peek:scope=>update(scope,old=>old),
  confirm:(scope,key,response)=>update(scope,old=>{
   // A second tab can receive the same successful server replay after the first
   // tab already finished. There is no remaining record to confirm in that case.
   if(!old)return undefined;
   if(old.payload.clientRequestId!==key)throw new Error('Submission identity changed');
   return {...old,response};
  }),
  finish:(scope,key)=>update(scope,old=>old?.payload.clientRequestId===key&&old.response?null:old),
  reject:(scope,key)=>update(scope,old=>old?.payload.clientRequestId===key&&!old.response?null:old),
 };
})(globalThis);
