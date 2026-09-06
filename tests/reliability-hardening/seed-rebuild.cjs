// Synthetic fixtures only, explicitly separated from empty rebuild/admin setup.
const {randomUUID,randomBytes}=require('node:crypto');
const {sql,literal,databaseName}=require('../../tools/database-rebuild/local-db.cjs');
const {adminSql}=require('../../tools/database-rebuild/initial-admin.cjs');
databaseName();
if(sql("select exists(select 1 from cc_users) or exists(select 1 from cc_orders);")!=='f')throw new Error('Refusing to seed a nonempty fixture');
sql(adminSql({username:'audit-admin',fullName:'Synthetic test administrator',password:randomBytes(24).toString('base64')}));
sql(`insert into public.cc_users(id,username,full_name,role,active,salt_b64,hash_b64,iterations) values(${literal(randomUUID())},'audit-second-admin','Synthetic second administrator','Admin',true,'synthetic','synthetic',210000);`);
console.log('Two synthetic administrators seeded; no default login password is provided.');
