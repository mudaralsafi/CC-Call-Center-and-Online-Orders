// Optional loopback-only admin QA preview. Synthetic data; never contacts a backend.
// Run after npm run build, then open the printed URL. Not included in dist.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createServer} from 'node:http';
import {loadTS} from './support/load-ts.mjs';
const {defaultConfig}=loadTS('src/config/defaultConfig.ts');
const root=path.resolve(import.meta.dirname,'../dist');
let draft=structuredClone(defaultConfig),published=structuredClone(defaultConfig);
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),origin='http://'+req.headers.host;
 res.setHeader('Cache-Control','no-store');
 if(url.pathname==='/config.js'){
  res.setHeader('Content-Type','text/javascript');
  return res.end('window.CC_CONFIG='+JSON.stringify({environment:'local-qa',supabaseUrl:origin,publishableKey:'qa',publicApi:origin+'/qa/public',customerApi:origin+'/qa/customer',adminApi:origin+'/qa/admin',staffApi:origin+'/qa/staff'})+';');
 }
 if(url.pathname.startsWith('/qa/')){
  res.setHeader('Content-Type','application/json');let body='';for await(const chunk of req)body+=chunk;
  const data=body&&req.headers['content-type']?.includes('application/json')?JSON.parse(body):{};
  const action=url.pathname.split('/').pop();let result={};
  if(action==='login')result={user:{role:'Admin'},token:'loopback-fixture-only'};
  else if(action==='site-config-draft'){if(req.method==='PUT')draft=data.config;result={config:draft};}
  else if(action==='site-config-publish'){published=data.config;draft=structuredClone(published);result={config:published};}
  else if(action==='public')result={siteConfig:published,categories:[{id:'qa-category',name_ar:'وجبات الاختبار',name_en:'Test meals'}],items:Array.from({length:12},(_,i)=>({id:'qa-'+i,sku:'QA-'+i,category_id:'qa-category',name_ar:'وجبة '+i,name_en:'Meal '+i,price:5000,image_url:'/assets/logo-tight.png'})),areas:[],settings:{default_min_order:0},services:['delivery'],paymentMethods:['cash']};
  else {res.statusCode=401;result={error:'Local fixture only'};}
  return res.end(JSON.stringify(result));
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(404).end();return;}
 try {if(!(await fs.stat(file)).isFile())throw new Error();res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.html':'text/html'})[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));}
 catch{res.setHeader('Content-Type','text/html');res.end(await fs.readFile(path.join(root,'index.html')));}
});
server.listen(5184,'127.0.0.1',()=>console.log('Synthetic admin QA: http://127.0.0.1:5184/admin — any non-empty fixture login. No remote data.'));
