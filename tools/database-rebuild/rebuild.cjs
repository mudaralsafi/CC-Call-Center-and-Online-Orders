// New localhost database ONLY. Never resets/deletes/reuses an existing database.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {sql,databaseName}=require('./local-db.cjs'),{buildRecipe}=require('./recipe.cjs');
const db=databaseName(),localPlatform=process.argv.includes('--local-platform');
const steps=buildRecipe({withoutPgNet:localPlatform});
const report={database:db,host:'127.0.0.1',port:55437,startedAt:new Date().toISOString(),platform:localPlatform?'synthetic PostgreSQL platform; pg_net unavailable':'Supabase PostgreSQL platform',steps:[]};
try{
 if(!localPlatform)throw new Error('Only --local-platform is verified. Full Supabase platform rebuild remains a separate gate; no database was created.');
 if(sql("select exists(select 1 from pg_database where datname='"+db+"');",'postgres')!=='f')throw new Error('Target already exists; choose a fresh name. Nothing was reset.');
 if(localPlatform){
  sql("do $$begin if not exists(select 1 from pg_roles where rolname='anon')then create role anon nologin;end if;if not exists(select 1 from pg_roles where rolname='authenticated')then create role authenticated nologin;end if;if not exists(select 1 from pg_roles where rolname='service_role')then create role service_role nologin bypassrls;end if;if not exists(select 1 from pg_roles where rolname='supabase_admin')then create role supabase_admin nologin superuser;end if;end$$;",'postgres');
 }
 sql('create database '+db+' template template0;','postgres');
 if(localPlatform)sql(`create schema extensions;create extension pgcrypto with schema extensions;create schema auth;create table auth.users(id uuid primary key);create schema storage;create table storage.buckets(id text primary key,name text not null,public boolean default false,file_size_limit bigint,allowed_mime_types text[]);`);
 sql('alter database '+db+' set search_path to public,extensions;');
 for(const step of steps){const started=Date.now();try{sql(step.sql);report.steps.push({...step,sql:undefined,status:'PASS',ms:Date.now()-started});console.log(step.name+': PASS'+(step.adjustments.length?' (documented recipe adjustment)':''));}catch(e){report.steps.push({...step,sql:undefined,status:'FAIL',error:e.message});throw e;}}
 const accounts=JSON.parse(sql("select json_build_object('staff',(select count(*) from public.cc_users),'credentials',(select count(*) from public.cc_credentials),'sessions',(select count(*) from public.cc_sessions),'orders',(select count(*) from public.cc_orders));"));
 if(Object.values(accounts).some(x=>x!==0))throw new Error('A clean rebuild must have no accounts, credentials, sessions or orders');
 report.emptyBusinessData=accounts;report.status=localPlatform?'PASS_WITH_PLATFORM_LIMITATION':'PASS';
}catch(e){report.status='FAIL';report.error=e.message;console.error(e.message);process.exitCode=1;}
finally{
 const output=path.resolve(__dirname,'../../outputs/local-rebuild-'+db+'.json');fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log('Report: '+output);
}
