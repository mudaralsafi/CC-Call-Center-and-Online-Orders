const test=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {q,lit,rpc,call}=require('./postgres.cjs');
const fs=require('node:fs'),path=require('node:path');
const migration=fs.readFileSync(path.resolve(__dirname,'../../staging-v10.73-v5.62/backend-supabase/migrations/20260905151908_bounded_order_reads.sql'),'utf8');
const workingQuery=migration.match(/returns jsonb language sql stable security definer set search_path='' as \$\$([\s\S]*?)\$\$;/)[1].replaceAll('p_branch','$1').replaceAll('p_known','$2');
function nodes(plan){return [plan,...(plan.Plans||[]).flatMap(nodes)]}
const prefix='audit-history-'+randomUUID();
const row=(id,status,branch='Harithiya',extras={})=>({id,orderNo:id,branch,status,contentVersion:1,createdAt:'2025-01-01T12:00:00Z',phone:prefix,firstName:'Synthetic',lastName:'History',finalTotal:6000,items:[{name:'Synthetic favorite',qty:2}],...extras});
function insert(id,status='delivered',branch='Harithiya',extras={},recent=false){return `insert into cc_orders(order_id,order_no,branch,status,content_version,snapshot,created_at,updated_at) values(${lit(id)},${lit(id)},${lit(branch)},${lit(status)},1,${lit(row(id,status,branch,extras))},'2025-01-01T12:00:00Z',${recent?'clock_timestamp()':"'2025-01-01T12:00:00Z'"});`;}
test('old active orders and unacknowledged cancellations stay visible; history and other branches do not',async()=>{
 const result=await q('begin;'+insert(prefix+'active','waiting')+insert(prefix+'old')+insert(prefix+'cancel','cancelled','Harithiya',{cancelNoticeAt:'2025-01-01',statusHistory:[]})+insert(prefix+'ack','cancelled','Harithiya',{cancelNoticeAt:'2025-01-01',statusHistory:[{status:'cancellation notification acknowledged'}]})+insert(prefix+'other','waiting','Naseem')+insert(prefix+'updated','delivered','Harithiya',{},true)+call('cc_order_working_set_v1',{p_branch:'Harithiya'})+'rollback;');
 const ids=result.row.value.map(x=>x.id);for(const id of ['active','cancel','updated'])assert(ids.includes(prefix+id),id);for(const id of ['old','ack','other'])assert(!ids.includes(prefix+id),id);
});
test('50,000 old orders do not grow the working response; complete historical totals still include them',async()=>{
 const result=await q(`begin;
 create temp table before_read as select public.cc_order_working_set_v1('Harithiya','') as value;
 insert into cc_orders(order_id,order_no,branch,status,content_version,snapshot,created_at,updated_at)
 select ${lit(prefix)}||'-bulk-'||n,n::text,'Harithiya','delivered',1,jsonb_build_object('id',${lit(prefix)}||'-bulk-'||n,'orderNo',n,'status','delivered','branch','Harithiya','contentVersion',1,'phone',${lit(prefix)},'createdAt','2025-01-01T12:00:00Z','finalTotal',6000,'items',jsonb_build_array(jsonb_build_object('name','Synthetic favorite','qty',2))),'2025-01-01T12:00:00Z','2025-01-01T12:00:00Z' from generate_series(1,50000) n;
 analyze cc_orders;
 set local plan_cache_mode=force_generic_plan;
 prepare audit_work(text,text) as ${workingQuery};
 create temp table plans(branch text,plan jsonb);
 do $$declare plan jsonb;branch text;begin foreach branch in array array['Harithiya',''] loop
 execute 'explain(analyze,buffers,format json) execute audit_work('||quote_literal(branch)||','''')' into plan;
 insert into plans values(branch,plan);end loop;end $$;
 select jsonb_build_object('plans',(select jsonb_agg(jsonb_build_object('branch',branch,'plan',plan)) from plans),'before',(select value->'row'->'value' from before_read),'after',public.cc_order_working_set_v1('Harithiya','')->'row'->'value','stats',public.cc_customer_order_stats_v1(${lit(prefix)},'Harithiya'),'page',public.cc_order_history_page_v1('Harithiya','delivered',${lit(prefix)},'','',null,50));rollback;`);
 assert.deepEqual(result.after,result.before);assert.equal(result.stats.count,50000);assert.equal(result.stats.spend,300000000);assert.equal(result.stats.favorite,'Synthetic favorite');assert.equal(result.stats.last5.length,5);assert.equal(result.page.rows.length,50);assert(result.page.nextCursor);
 console.log('50,000 archive rows: working response unchanged; full customer totals and bounded 50-row page verified.');
 for(const entry of result.plans){const plan=entry.plan[0],scans=nodes(plan.Plan).filter(n=>n['Relation Name']==='cc_orders');assert(scans.length>0);assert(!scans.some(n=>n['Node Type']==='Seq Scan'&&n['Actual Rows']+Number(n['Rows Removed by Filter']||0)>1000),'Working sync scanned the archive: '+JSON.stringify(scans));console.log('Generic working query '+(entry.branch||'all branches')+': '+plan['Execution Time']+' ms; no archive-sized sequential scan');}
});
test('history cursor pages tied timestamps without omissions or duplicates and enforces its filter scope',async()=>{
 // Entire test lives in a transaction; no archive records persist.
 const result=await q('begin;'+Array.from({length:125},(_,i)=>insert(prefix+'page-'+String(i).padStart(3,'0'))).join('')+`
 do $$declare page jsonb; cursor jsonb; ids text[]:='{}'; item jsonb; begin
 loop page:=public.cc_order_history_page_v1('Harithiya','delivered',${lit(prefix)},'','',cursor,50);
 for item in select value from jsonb_array_elements(page->'rows') loop ids:=array_append(ids,item->>'id');end loop;
 cursor:=nullif(page->'nextCursor','null');exit when cursor is null;end loop;
 if cardinality(ids)<>125 or (select count(distinct id) from unnest(ids) id)<>125 then raise exception 'Pagination lost/duplicated a tied timestamp';end if;end $$;
 select to_jsonb(true);rollback;`);assert.equal(result,true);
 await assert.rejects(rpc('cc_order_history_page_v1',{p_branch:'Harithiya',p_cursor:{scope:['Naseem','','','',''],at:'2025-01-01',id:'x',asOf:'2026-01-01'}}),/Invalid history cursor/);
});
test('date, search, customer and branch filters apply before pagination',async()=>{
 const result=await q('begin;'+insert(prefix+'filter')+insert(prefix+'otherfilter','delivered','Naseem')+call('cc_order_history_page_v1',{p_branch:'Harithiya',p_phone:prefix,p_date:'2025-01-01',p_query:'Synthetic History',p_kind:'delivered'})+'rollback;');assert.equal(result.rows.length,1);assert.equal(result.rows[0].id,prefix+'filter');
});
test('working checkpoint notices a late commit after an unchanged poll',async()=>{
 const id=prefix+'late';const before=await rpc('cc_order_working_set_v1',{p_branch:'Harithiya'});
 const writer=q("set application_name='history-late';begin;"+insert(id,'waiting')+"select pg_sleep(3);commit;select to_jsonb(true);");
 for(let i=0;i<40;i++){if(await q("select to_jsonb(exists(select 1 from pg_stat_activity where application_name='history-late' and wait_event='PgSleep'));"))break;await new Promise(r=>setTimeout(r,25));}
 assert.equal((await rpc('cc_order_working_set_v1',{p_branch:'Harithiya',p_known:before.checkpoint})).row,null);
 await writer;const after=await rpc('cc_order_working_set_v1',{p_branch:'Harithiya',p_known:before.checkpoint});assert(after.row.value.some(x=>x.id===id));assert.notEqual(after.checkpoint,before.checkpoint);
});
test('history and statistics RPCs cannot bypass Edge authorization through the public Data API',async()=>{
 assert.equal(await q("select to_jsonb(count(*)) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ('cc_order_working_set_v1','cc_order_history_page_v1','cc_customer_order_stats_v1','cc_customer_order_history_page_v1') and (has_function_privilege('anon',p.oid,'execute') or has_function_privilege('authenticated',p.oid,'execute'));"),0);
});

test('customer history pages 125 mixed orders with tied times and ignores an imported copy across pages', async () => {
 const owner = randomUUID(), other = randomUUID(), key = 'customer-page-' + owner;
 const number = 82100000;
 const tied = '2026-11-27T12:30:45.123456Z';
 const orderBy = 'order by page_at desc, page_source desc, page_id collate "C" desc';
 const result = await q(`
  begin;
  insert into cc_customers_core(id,phone,normalized_phone,first_name,last_name)
    values(${lit(owner)},'07000000000',${lit('page-owner-' + owner)},'Synthetic','History'),
          (${lit(other)},'07000000000',${lit('page-other-' + other)},'Synthetic','Other');
  insert into cc_orders(order_id,order_no,branch,status,snapshot,created_at,updated_at,customer_id,source_code)
    select ${lit(key)} || '-' || lpad(n::text,3,'0'), (${number}+n)::text,'Harithiya','delivered','{}',
      ${lit(tied)},${lit(tied)},${lit(owner)},'customer_web' from generate_series(1,65) n;
  insert into cc_orders_core(id,order_no,status,customer_id,source_code,created_at)
    select ${number}+n, ${number}+n, 'delivered', ${lit(owner)}, 'call_center', ${lit(tied)}
      from generate_series(66,125) n;
  -- The imported copy has a different timestamp and would otherwise appear on the first page.
  insert into cc_orders_core(id,order_no,status,customer_id,source_code,created_at) values
    (${number}+1,${number}+1,'delivered',${lit(owner)},'customer_web', '2026-11-27T12:35:00Z');
  insert into cc_orders(order_id,order_no,branch,status,snapshot,created_at,customer_id,source_code) values
    (${lit(key + '-other-shared')}, '${number+125}', 'Harithiya','delivered','{}','2026-11-27T12:40:00Z',${lit(other)},'customer_web'),
    (${lit(key + '-other-private')}, '${number+129}', 'Harithiya','delivered','{}','2026-11-27T12:40:00Z',${lit(other)},'customer_web');
  set local role service_role;
  create temp table head as select * from public.cc_customer_order_history_page_v1(${lit(owner)}) ${orderBy} limit 50;
  create temp table next_head as select * from head ${orderBy} offset 49;
  reset role;
  insert into cc_orders(order_id,order_no,branch,status,snapshot,created_at,customer_id,source_code) values
    (${lit(key + '-fresh')}, '${number+126}', 'Harithiya','waiting','{}','2026-11-27T12:41:00Z',${lit(owner)},'customer_web');
  set local role service_role;
  create temp table middle as
    select page.* from next_head, lateral public.cc_customer_order_history_page_v1(
      ${lit(owner)},next_head.page_at,next_head.page_source,next_head.page_id
    ) page order by page.page_at desc,page.page_source desc,page.page_id collate "C" desc limit 50;
  create temp table next_middle as select * from middle ${orderBy} offset 49;
  create temp table tail as
    select page.* from next_middle, lateral public.cc_customer_order_history_page_v1(
      ${lit(owner)},next_middle.page_at,next_middle.page_source,next_middle.page_id
    ) page;
  with combined as (select * from head union all select * from middle union all select * from tail)
  select jsonb_build_object(
    'count', count(*), 'numbers', count(distinct data->>'order_no'),
    'first_size', (select count(*) from head), 'second_size', (select count(*) from middle),
    'last_size', (select count(*) from tail), 'last_source', (select min(page_source) from tail),
    'oldest', (select min((data->>'order_no')::bigint) from combined),
    'newest', (select max((data->>'order_no')::bigint) from combined),
    'first_after_insert', (select data->>'order_no' from public.cc_customer_order_history_page_v1(${lit(owner)}) ${orderBy} limit 1),
    'owned_updates', (select jsonb_agg(data->>'order_no') from public.cc_customer_order_history_page_v1(
      ${lit(owner)}, p_order_nos=>array['${number+125}', '${number+129}']))
  ) from combined;
  rollback;
 `);
 assert.deepEqual(result, {
  count: 125, numbers: 125, first_size: 50, second_size: 50, last_size: 25, last_source: 0,
  oldest: number + 1, newest: number + 125, first_after_insert: String(number + 126),
  owned_updates: [String(number + 125)],
 });
});
