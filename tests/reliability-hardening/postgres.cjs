const {spawn}=require('node:child_process');
const psql=process.env.CC_TEST_PSQL;
const database=process.env.CC_TEST_DB||'city_center_audit';
if(!/^city_center_(audit|rebuild_[a-z0-9_]+)$/.test(database))throw new Error('Only a named localhost audit/rebuild database is allowed');
if(!psql)throw new Error('Set CC_TEST_PSQL to a local psql executable. Never use a cloud database.');
function q(sql){return new Promise((resolve,reject)=>{
 const env={...process.env,PGHOSTADDR:'127.0.0.1'};delete env.PGSERVICE;delete env.PGOPTIONS;
 const p=spawn(psql,['-X','-q','-A','-t','-h','127.0.0.1','-p','55437','-U','postgres','-d',database,'-v','ON_ERROR_STOP=1'],{windowsHide:true,env});let out='',error='';
 const timer=setTimeout(()=>{p.kill();reject(new Error('Local SQL test timeout'))},30000);
 p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>error+=x);p.on('error',reject);
 p.on('close',code=>{clearTimeout(timer);if(code)return reject(new Error(error));const line=out.trim().split(/\r?\n/).at(-1);try{resolve(line?JSON.parse(line):null)}catch{reject(new Error('Non-JSON test result: '+out.slice(0,200)))}});p.stdin.end(sql);
});}
const lit=v=>v===null?'null':typeof v==='boolean'||typeof v==='number'?String(v):"'"+(typeof v==='object'?JSON.stringify(v):String(v)).replaceAll("'","''")+"'"+(typeof v==='object'?'::jsonb':'');
const call=(name,args)=>'select to_jsonb(public.'+name+'('+Object.entries(args).map(([k,v])=>k+'=>'+lit(v)).join(',')+'));';
const rpc=(name,args)=>q(call(name,args));
module.exports={q,lit,call,rpc};
