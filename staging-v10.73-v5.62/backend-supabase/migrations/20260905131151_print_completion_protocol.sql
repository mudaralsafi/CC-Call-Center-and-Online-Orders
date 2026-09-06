begin;
alter table public.cc_print_jobs drop constraint cc_print_jobs_status_check;
alter table public.cc_print_jobs add constraint cc_print_jobs_status_check
 check(status in ('pending','printing','printed','uncertain'));
create or replace function public.cc_claim_print_jobs_v1(
  p_branch text,
  p_device_id text,
  p_limit integer default 1
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_limit integer := greatest(1, least(coalesce(p_limit, 1), 10));
  v_jobs jsonb;
begin
  perform pg_catalog.set_config('statement_timeout', '8s', true);
  if coalesce(pg_catalog.btrim(p_branch), '') = ''
     or coalesce(pg_catalog.btrim(p_device_id), '') = '' then
    raise exception 'branch and device id are required';
  end if;

  update public.cc_print_jobs
     set status = 'uncertain',
         last_error = 'PRINT_RESULT_UNKNOWN: Lease expired; inspect paper before retry',
         available_at = v_now,
         updated_at = v_now
   where branch = p_branch and status = 'printing'
     and claim_expires_at < v_now;

  -- Do not enqueue more paper on a printer whose previous result is unknown.
  -- Staff must inspect/review it; order receiving remains independent.
  if exists(select 1 from public.cc_print_jobs where branch=p_branch and status='uncertain') then
    return '[]'::jsonb;
  end if;

  with claimable as (
    select job_id
    from public.cc_print_jobs
    where branch = p_branch
      and status = 'pending'
      and available_at <= v_now
    order by created_at, job_id
    limit v_limit
    for update skip locked
  ),
  claimed as (
    update public.cc_print_jobs j
       set status = 'printing',
           attempts = attempts + 1,
           claimed_at = v_now,
           claim_expires_at = v_now + pg_catalog.make_interval(secs => 90),
           claimed_by_device = p_device_id,
           updated_at = v_now
      from claimable c
     where j.job_id = c.job_id
    returning j.*
  )
  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'jobId', job_id,
        'orderId', order_id,
        'changeId', change_id,
        'branch', branch,
        'kind', kind,
        'orderVersion', order_version,
        'receiptSnapshot', receipt_snapshot,
        'attempts', attempts,
        'claimExpiresAt', claim_expires_at
      )
      order by created_at, job_id
    ),
    '[]'::jsonb
  ) into v_jobs
  from claimed;

  return v_jobs;
end
$function$;


create or replace function public.cc_complete_print_job_v2(p_job_id text,p_branch text,p_device_id text,p_attempt integer,p_outcome text,p_error text default '')
returns jsonb language plpgsql security definer set search_path='' as $$
declare j public.cc_print_jobs%rowtype;
begin
 if p_attempt is null or p_attempt<1 or p_outcome is null or p_outcome not in ('printed','retry','uncertain')
  or coalesce(p_branch,'')='' or coalesce(p_device_id,'')='' then raise exception 'Invalid print attempt'; end if;
 select * into j from public.cc_print_jobs where job_id=p_job_id for update;
 if not found or j.branch<>p_branch or j.claimed_by_device is distinct from p_device_id or j.attempts<>p_attempt then
  raise exception 'Print attempt no longer belongs to this device';
 end if;
 if j.status='printed' and p_outcome='printed' then return pg_catalog.jsonb_build_object('status','printed','jobId',j.job_id); end if;
 if j.status not in ('printing','uncertain') then raise exception 'Print attempt is no longer active'; end if;
 if p_outcome='uncertain' then
  update public.cc_print_jobs set status='uncertain',last_error=pg_catalog.left(p_error,1000),updated_at=pg_catalog.clock_timestamp() where job_id=p_job_id;
  insert into public.cc_order_events(event_key,order_id,event_type,actor_label,actor_role,payload)
   values('print-uncertain:'||p_job_id||':'||p_attempt,j.order_id,'receipt_print_uncertain',p_device_id,'Branch Device',
    pg_catalog.jsonb_build_object('jobId',p_job_id,'attempt',p_attempt)) on conflict(event_key) do nothing;
  return pg_catalog.jsonb_build_object('status','uncertain','jobId',p_job_id);
 end if;
 if p_outcome not in ('printed','retry') then raise exception 'Invalid print outcome'; end if;
 if j.status='uncertain' and p_outcome='retry' then raise exception 'Operator review is required'; end if;
 -- A late confirmed callback may resolve the SAME fenced attempt, not a newer attempt.
 if j.status='uncertain' then update public.cc_print_jobs set status='printing' where job_id=p_job_id; end if;
 return public.cc_complete_print_job_v1(p_job_id,p_branch,p_device_id,p_outcome='printed',p_error);
end $$;

create or replace function public.cc_review_print_job_v1(p_branch text,p_job_id text,p_attempt integer,p_decision text,p_actor_user_id uuid,p_actor_label text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare j public.cc_print_jobs%rowtype; prior jsonb;
begin
 if coalesce(p_branch,'')='' or p_actor_user_id is null then raise exception 'Branch and actor are required'; end if;
 update public.cc_print_jobs set status='uncertain',last_error='PRINT_RESULT_UNKNOWN: Lease expired',updated_at=pg_catalog.clock_timestamp()
  where branch=p_branch and status='printing' and claim_expires_at<pg_catalog.clock_timestamp();
 if coalesce(p_job_id,'')='' then
  return coalesce((select pg_catalog.jsonb_agg(x) from (
   select job_id as "jobId",order_id as "orderId",attempts,kind,last_error as error from public.cc_print_jobs
   where branch=p_branch and status='uncertain' order by created_at,job_id limit 50) x),'[]'::jsonb);
 end if;
 if p_attempt is null or p_attempt<1 or p_decision is null or p_decision not in ('printed','retry') then raise exception 'Inspect paper and choose a result'; end if;
 select * into j from public.cc_print_jobs where job_id=p_job_id for update;
 if not found or j.branch<>p_branch or j.attempts<>p_attempt then raise exception 'Print review is outdated'; end if;
 select payload into prior from public.cc_order_events where event_key='print-review:'||p_job_id||':'||p_attempt;
 if found then
  if prior->>'decision'<>p_decision then raise exception 'Print attempt was already reviewed'; end if;
  return pg_catalog.jsonb_build_object('status',j.status);
 end if;
 if j.status<>'uncertain' then raise exception 'Print attempt does not need review'; end if;
 update public.cc_print_jobs set status=case when p_decision='printed' then 'printed' else 'pending' end,
  printed_at=case when p_decision='printed' then pg_catalog.clock_timestamp() else null end,
  available_at=pg_catalog.clock_timestamp(),claim_expires_at=null,updated_at=pg_catalog.clock_timestamp()
  where job_id=p_job_id;
 insert into public.cc_order_events(event_key,order_id,event_type,actor_user_id,actor_label,actor_role,payload)
  values('print-review:'||p_job_id||':'||p_attempt,j.order_id,'receipt_operator_review',p_actor_user_id,p_actor_label,'Branch Staff',
   pg_catalog.jsonb_build_object('jobId',p_job_id,'attempt',p_attempt,'decision',p_decision));
 return pg_catalog.jsonb_build_object('status',case when p_decision='printed' then 'printed' else 'pending' end);
end $$;

revoke all on function public.cc_complete_print_job_v2(text,text,text,integer,text,text) from public,anon,authenticated;
revoke all on function public.cc_review_print_job_v1(text,text,integer,text,uuid,text) from public,anon,authenticated;
grant execute on function public.cc_complete_print_job_v2(text,text,text,integer,text,text) to service_role;
grant execute on function public.cc_review_print_job_v1(text,text,integer,text,uuid,text) to service_role;
commit;
