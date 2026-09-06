'use strict';
const {spawnSync}=require('node:child_process');
const executable=process.env.CC_TEST_PSQL||'psql';
function databaseName(name=process.env.CC_TEST_DB){if(!/^city_center_rebuild_[a-z0-9_]+$/.test(name||''))throw new Error('Use a NEW database named city_center_rebuild_<unique>; remote/existing deployment targets are forbidden');return name}
function sql(text,db=databaseName()){
 if(db!=='postgres')databaseName(db);
 const env={...process.env,PGHOSTADDR:'127.0.0.1'};delete env.PGSERVICE;delete env.PGOPTIONS;
 const result=spawnSync(executable,['-X','-q','-A','-t','-h','127.0.0.1','-p','55437','-U','postgres','-d',db,'-v','ON_ERROR_STOP=1'],{
  input:text,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:8*1024*1024,
  env});
 if(result.error||result.status!==0)throw new Error(result.stderr||result.error?.message||'Local database command failed');
 return result.stdout.trim();
}
const literal=x=>"'"+String(x).replaceAll("'","''")+"'";
module.exports={sql,literal,databaseName};
