/* Durable, identity-preserving submissions. No credentials are persisted here. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CCDurableOutbox=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const uuid=()=>globalThis.crypto.randomUUID();
  const RETRYABLE=new Set([408,425,429,500,502,503,504]);
  const MAX_AUTOMATIC_AGE=120000,MAX_ATTEMPTS=5,LEASE_MS=60000;

  function canReopenAcceptedEdit(entry){
    const payload=entry?.payload;
    return entry?.status==='review'&&entry.kind==='edit'&&payload?.expectedStatus==='waiting'&&
      payload.changeMode==='waiting'&&Boolean(payload.orderId)&&Array.isArray(payload.snapshot?.items)&&
      (entry.errorCode==='ORDER_ACCEPTED_DURING_EDIT'||(entry.errorCode==='SERVER_REVIEW'&&
        /^status conflict: expected waiting, current accepted[.]?$/i.test(String(entry.errorDetail||'').trim())));
  }

  function indexedDBStore(indexedDB,name='cc-order-outbox-v1'){
    let opening;
    function open(){
      if(!indexedDB)return Promise.reject(new Error('PENDING_STORAGE_UNAVAILABLE'));
      if(!opening)opening=new Promise((resolve,reject)=>{
        const req=indexedDB.open(name,1);
        req.onupgradeneeded=()=>{const s=req.result.createObjectStore('submissions',{keyPath:'id'});s.createIndex('scope','scope');};
        req.onerror=()=>reject(req.error||new Error('PENDING_STORAGE_UNAVAILABLE'));
        req.onblocked=()=>reject(new Error('PENDING_STORAGE_BLOCKED'));
        req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
      }).catch(error=>{opening=null;throw error;});
      return opening;
    }
    async function transaction(mode,run){
      const db=await open();
      return new Promise((resolve,reject)=>{
        let tx,result,failure;
        try{tx=db.transaction('submissions',mode,{durability:'strict'});}
        catch{tx=db.transaction('submissions',mode);}
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>reject(failure||tx.error||new Error('PENDING_STORAGE_FAILED'));
        tx.onerror=()=>{}; // onabort is the authoritative transaction failure.
        try{run(tx.objectStore('submissions'),value=>{result=value;},error=>{failure=error;tx.abort();});}
        catch(error){failure=error;tx.abort();}
      });
    }
    return {
      async list(scope){return transaction('readonly',(s,done)=>{const r=s.index('scope').getAll(scope);r.onsuccess=()=>done(r.result);});},
      async mutate(id,fn){return transaction('readwrite',(s,done,abort)=>{
        const r=s.get(id);r.onsuccess=()=>{try{
          const old=r.result,next=fn(old?clone(old):null);
          if(next===undefined){done(old||null);return;}
          if(next===null){s.delete(id);done(null);return;}
          if(next.id!==id)throw new Error('INVALID_SUBMISSION_ID');
          s.put(next);done(clone(next));
        }catch(error){abort(error);}};
      });},
      async replace(id,build){return transaction('readwrite',(s,done,abort)=>{
        const r=s.get(id);r.onsuccess=()=>{try{
          const next=build(r.result?clone(r.result):null);
          // Both writes are rolled back if the new submission cannot be stored.
          s.add(next);s.delete(id);done(clone(next));
        }catch(error){abort(error);}};
      });}
    };
  }

  function create(options){
    const {store,scope,transport}=options,now=options.now||Date.now,random=options.random||Math.random;
    // A notification/render error must not undo a committed storage transaction.
    const changed=()=>{try{options.onChange?.();}catch{}},active=new Set();
    let polling=false;
    function owner(){const value=scope();return typeof value==='string'?value:'';}
    async function list(){const current=owner();return current?(await store.list(current)).sort((a,b)=>b.createdAt-a.createdAt):[];}
    async function enqueue(kind,payload,summary,replaces=null){
      const current=owner();if(!current)throw new Error('SIGN_IN_REQUIRED');
      if(!['create','edit'].includes(kind))throw new Error('INVALID_SUBMISSION_KIND');
      const id=String((kind==='create'?payload.clientRequestId:payload.idempotencyKey)||'');
      if(!/^[a-zA-Z0-9_:.-]{1,120}$/.test(id))throw new Error('INVALID_SUBMISSION_ID');
      if(!replaces&&(await list()).filter(x=>x.status!=='confirmed').length>=100)throw new Error('PENDING_QUEUE_FULL');
      const t=now(),entry={id,scope:current,kind,payload:clone(payload),summary:clone(summary||{}),createdAt:t,retryWindow:t,updatedAt:t,status:'queued',attempts:0,dueAt:t,leaseToken:null,leaseUntil:0,errorCode:'',result:null};
      const saved=replaces?await store.replace(replaces,old=>{
        const next=entry.payload;
        if(owner()!==current||old?.scope!==current||!canReopenAcceptedEdit(old)||old.leaseUntil>now()||
          replaces===id||kind!=='edit'||next.expectedStatus!=='accepted'||!['revision','note'].includes(next.changeMode)||
          String(old.payload.orderId)!==String(next.orderId)||
          Number(old.payload.expectedContentVersion)!==Number(next.expectedContentVersion))throw new Error('SAVED_EDIT_CHANGED');
        return entry;
      }):await store.mutate(id,old=>{
        if(old){if(old.scope!==current||old.kind!==kind||JSON.stringify(old.payload)!==JSON.stringify(entry.payload))throw new Error('SUBMISSION_ID_CONFLICT');return undefined;}
        return entry;
      });
      changed();return saved; // only after the durable transaction completed
    }
    async function finish(entry,patch){
      const saved=await store.mutate(entry.id,current=>{
        if(!current||current.scope!==entry.scope||current.leaseToken!==entry.leaseToken)return undefined;
        return {...current,...patch,leaseToken:null,leaseUntil:0,updatedAt:now()};
      });
      changed();return saved;
    }
    async function moveWaitingEditToAccepted(entry,response){
      const payload=entry.payload,order=response.body?.currentOrder;
      if(entry.kind!=='edit'||payload.expectedStatus!=='waiting'||payload.changeMode!=='waiting'||
        response.status!==409||response.body?.code!=='ORDER_STATUS_CHANGED'||order?.status!=='accepted'||
        String(order.id)!==String(payload.orderId)||!Number.isSafeInteger(Number(order.contentVersion))||
        Number(order.contentVersion)!==Number(payload.expectedContentVersion)||owner()!==entry.scope)return false;
      try{
        const next=options.acceptedEdit?.(payload,order);
        if(!next)return false;
        const id=String(next.idempotencyKey||'');
        if(id===entry.id||!/^[a-zA-Z0-9_:.-]{1,120}$/.test(id)||
          next.expectedStatus!=='accepted'||!['revision','note'].includes(next.changeMode)||
          String(next.orderId)!==String(payload.orderId)||Number(next.expectedContentVersion)!==Number(payload.expectedContentVersion))return false;
        await store.replace(entry.id,old=>{
          const t=now();
          if(owner()!==entry.scope||old?.scope!==entry.scope||old.status!=='sending'||
            old.leaseToken!==entry.leaseToken||old.leaseUntil<=t)throw new Error('SAVED_EDIT_CHANGED');
          // Swap the definitively rejected request only after the new one is durable.
          // The accepted request has its own identity and uses ordinary resolution on reconnect.
          return {...old,id,payload:clone(next),status:'queued',attempts:0,dueAt:t,updatedAt:t,
            leaseToken:null,leaseUntil:0,errorCode:'',errorDetail:''};
        });
        changed();return true;
      }catch(error){
        options.onStorageError?.(error);
        return false;
      }
    }
    function errorFrom(response){
      const e=new Error(response.body?.error||'SUBMISSION_FAILED');e.status=response.status;e.code=response.body?.code||'';e.currentOrderStatus=response.body?.currentOrder?.status;return e;
    }
    async function process(entry){
      try{
        if(owner()!==entry.scope)return await finish(entry,{status:'paused',errorCode:'SIGN_IN_REQUIRED'});
        // Always resolve first. Missing responses are not proof of failed writes.
        let response=await transport('submission',{kind:entry.kind,requestId:entry.id},entry.scope);
        if(!response.ok)throw errorFrom(response);
        let result=response.body;
        if(typeof result?.found!=='boolean')throw new Error('INVALID_SERVER_CONFIRMATION');
        if(!result?.found){
          if(now()-entry.retryWindow>MAX_AUTOMATIC_AGE||entry.attempts>MAX_ATTEMPTS){
            return await finish(entry,{status:'review',errorCode:'AUTOMATIC_RETRY_LIMIT'});
          }
          if(owner()!==entry.scope)return await finish(entry,{status:'paused',errorCode:'SIGN_IN_REQUIRED'});
          response=await transport(entry.kind,clone(entry.payload),entry.scope);
          if(!response.ok){
            if(await moveWaitingEditToAccepted(entry,response))return;
            throw errorFrom(response);
          }
          result=response.body;
        }
        if(!result?.order?.id)throw new Error('INVALID_SERVER_CONFIRMATION');
        const saved=await finish(entry,{status:'confirmed',errorCode:'',errorDetail:'',result:clone(result)});
        // UI/cache failures cannot turn a durable success back into a retry.
        if(saved?.status==='confirmed'&&owner()===entry.scope){
          try{await options.onConfirmed?.(saved);}catch{options.onCacheError?.();}
        }
      }catch(error){
        const auth=error.status===401||error.code==='SIGN_IN_REQUIRED';
        const transient=!error.status||RETRYABLE.has(error.status);
        const exhausted=entry.attempts>=MAX_ATTEMPTS||now()-entry.retryWindow>=MAX_AUTOMATIC_AGE;
        const status=auth?'paused':transient&&!exhausted?'retrying':'review';
        const acceptedDuringEdit=error.status===409&&error.code==='ORDER_STATUS_CHANGED'&&error.currentOrderStatus==='accepted';
        const reviewCode=['BRANCH_UNAVAILABLE','ORDER_CONTENT_CHANGED'].includes(error.code)?error.code:'SERVER_REVIEW';
        try{await finish(entry,{status,errorCode:auth?'SIGN_IN_REQUIRED':transient?(exhausted?'AUTOMATIC_RETRY_LIMIT':'NETWORK_UNCERTAIN'):acceptedDuringEdit?'ORDER_ACCEPTED_DURING_EDIT':reviewCode,errorDetail:transient||auth?'':String(error.message).slice(0,500),dueAt:now()+Math.min(30000,1000*2**(entry.attempts-1))*(0.75+random()*0.5)});}
        catch(storageError){options.onStorageError?.(storageError);}
      }finally{active.delete(entry.id);}
    }
    async function tick(){
      if(polling||!owner())return;
      polling=true;
      try{
        const entries=(await list()).sort((a,b)=>a.createdAt-b.createdAt);
        // Bound retained customer data. Never prune an unconfirmed submission.
        const confirmed=entries.filter(x=>x.status==='confirmed').sort((a,b)=>b.updatedAt-a.updatedAt);
        for(const [index,entry] of confirmed.entries()){
          if(index<50&&now()-entry.updatedAt<86400000)continue;
          await store.mutate(entry.id,current=>current?.scope===owner()&&current.status==='confirmed'?null:undefined);
          changed();
        }
        for(const entry of entries){
          if(active.size>=2)break;
          if(active.has(entry.id)||entry.dueAt>now())continue;
          if(!['queued','retrying','sending'].includes(entry.status))continue;
          if(entry.status==='sending'&&entry.leaseUntil>now())continue;
          const token=uuid();
          const claimed=await store.mutate(entry.id,current=>{
            if(!current||current.scope!==owner()||!['queued','retrying','sending'].includes(current.status)||current.dueAt>now()||current.leaseUntil>now())return undefined;
            return {...current,status:'sending',leaseToken:token,leaseUntil:now()+LEASE_MS,attempts:current.attempts+1,updatedAt:now()};
          });
          if(claimed?.leaseToken!==token)continue;
          active.add(claimed.id);changed();void process(claimed);
        }
      }catch(error){options.onStorageError?.(error);}finally{polling=false;}
    }
    async function retry(id){
      await store.mutate(id,current=>{
        if(!current||current.scope!==owner()||current.status==='confirmed'||current.leaseUntil>now()||
          current.errorCode==='ORDER_CONTENT_CHANGED'||canReopenAcceptedEdit(current))return undefined;
        return {...current,status:'queued',retryWindow:now(),attempts:0,dueAt:now(),leaseToken:null,leaseUntil:0,errorCode:'',errorDetail:''};
      });changed();void tick();
    }
    async function dismiss(id){
      await store.mutate(id,current=>current&&current.scope===owner()&&current.status==='confirmed'?null:undefined);changed();
    }
    return {enqueue,list,tick,retry,dismiss,inFlight:()=>active.size};
  }
  return {indexedDBStore,create,canReopenAcceptedEdit,MAX_AUTOMATIC_AGE,MAX_ATTEMPTS};
});
