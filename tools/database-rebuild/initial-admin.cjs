// Separate local bootstrap. Read JSON {username,fullName,password} from stdin;
// never command arguments or a checked-in .env, and never print/store the password.
'use strict';
const {pbkdf2Sync,randomBytes}=require('node:crypto'),{sql,literal,databaseName}=require('./local-db.cjs');
function adminSql(input){
 const username=String(input.username||'').trim(),fullName=String(input.fullName||'').trim(),password=String(input.password||'');
 if(!/^[a-zA-Z0-9_.-]{3,60}$/.test(username)||!fullName||fullName.length>120||password.length<12||password.length>256)throw new Error('Username, full name and a 12+ character password are required');
 const salt=randomBytes(16),hash=pbkdf2Sync(password,salt,210000,32,'sha256');
 return `begin;lock table public.cc_users in exclusive mode;do $$begin if exists(select 1 from public.cc_users)then raise exception 'Initial setup already completed';end if;end$$;insert into public.cc_users(username,full_name,role,branch,salt_b64,hash_b64,iterations,active) values(${literal(username)},${literal(fullName)},'Admin',null,${literal(salt.toString('base64'))},${literal(hash.toString('base64'))},210000,true);commit;`;
}
if(require.main===module){databaseName();let raw='';process.stdin.setEncoding('utf8');process.stdin.on('data',chunk=>{raw+=chunk;if(raw.length>8192)process.exit(1)});process.stdin.on('end',()=>{try{const command=adminSql(JSON.parse(raw));raw='';sql(command);console.log('Initial local administrator created. No default/shared password was installed.');}catch{console.error('Initial admin setup failed; no password or SQL is logged.');process.exitCode=1;}});}
module.exports={adminSql};
