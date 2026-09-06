-- Generated with `supabase migration new rider_delivery_workflow`.
-- Staging pilot. No business data backfill; disabled until explicitly enabled.
begin;

create table public.cc_rider_settings (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  environment text not null default 'staging' check(environment='staging')
);
insert into public.cc_rider_settings(singleton) values(true);
create table public.cc_riders (
  id uuid primary key default gen_random_uuid(),
  username text not null unique check(username ~ '^[a-z0-9._-]{3,50}$'),
  name text not null check(length(name) between 1 and 100),
  password_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.cc_rider_branches (
  rider_id uuid not null references public.cc_riders(id),
  branch text not null,
  primary key(rider_id,branch)
);
create index cc_rider_branches_branch_idx on public.cc_rider_branches(branch,rider_id);
create table public.cc_rider_sessions (
  token_hash text primary key check(token_hash ~ '^[0-9a-f]{64}$'),
  rider_id uuid not null references public.cc_riders(id),
  expires_at timestamptz not null default now()+interval '24 hours'
);
create index cc_rider_sessions_rider_idx on public.cc_rider_sessions(rider_id);
create index cc_rider_sessions_expiry_idx on public.cc_rider_sessions(expires_at);
create table public.cc_rider_login_limits (
  bucket text primary key, started_at timestamptz not null, attempts integer not null
);
create table public.cc_rider_tickets (
  order_id text primary key references public.cc_orders(order_id),
  token uuid not null unique default gen_random_uuid(),
  branch text not null, code text check(code ~ '^[0-9]{4}$')
);
create table public.cc_rider_code_slots (
  branch text not null, code text not null check(code ~ '^[0-9]{4}$'),
  order_id text not null references public.cc_orders(order_id),
  available_after timestamptz not null default 'infinity', primary key(branch,code)
);
create index cc_rider_code_slots_order_idx on public.cc_rider_code_slots(order_id);
create table public.cc_rider_assignments (
  order_id text primary key references public.cc_orders(order_id),
  rider_id uuid not null references public.cc_riders(id),
  version integer not null default 1 check(version>0),
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cc_rider_assignments_rider_idx on public.cc_rider_assignments(rider_id,updated_at desc);
create index cc_rider_assignments_page_idx on public.cc_rider_assignments(updated_at desc,order_id desc);
create table public.cc_rider_commands (
  request_id uuid primary key, rider_id uuid not null references public.cc_riders(id),
  payload jsonb not null, result jsonb not null, created_at timestamptz not null default now()
);
create index cc_rider_commands_rider_idx on public.cc_rider_commands(rider_id);
create table public.cc_rider_claim_previews (
  id uuid primary key default gen_random_uuid(), rider_id uuid not null references public.cc_riders(id),
  order_id text not null references public.cc_orders(order_id), content_version integer not null,
  expires_at timestamptz not null default now()+interval '2 minutes'
);
create index cc_rider_claim_previews_expiry_idx on public.cc_rider_claim_previews(expires_at);
create index cc_rider_claim_previews_rider_idx on public.cc_rider_claim_previews(rider_id);
create index cc_rider_claim_previews_order_idx on public.cc_rider_claim_previews(order_id);
create table public.cc_rider_cash (
  order_id text primary key references public.cc_orders(order_id),
  rider_id uuid not null references public.cc_riders(id),
  amount numeric not null check(amount>=0), collected_at timestamptz not null default now(),
  settled_at timestamptz, settled_by uuid references public.cc_users(id)
);
create index cc_rider_cash_rider_idx on public.cc_rider_cash(rider_id) where settled_at is null;
create table public.cc_rider_audit (
  id bigint generated always as identity primary key,
  order_id text references public.cc_orders(order_id), actor_id uuid not null,
  actor_role text not null, action text not null, details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index cc_rider_audit_order_idx on public.cc_rider_audit(order_id,created_at);

-- Private service-only RPCs. Every externally reachable operation authenticates
-- its session again inside the transaction; caller-supplied roles are never trusted.
create function public.cc_rider_identity_v1(p_hash text) returns public.cc_riders
language plpgsql security invoker set search_path='' as $$
declare r public.cc_riders;
begin
  select u.* into r from public.cc_riders u join public.cc_rider_sessions s on s.rider_id=u.id
  where s.token_hash=p_hash and s.expires_at>clock_timestamp() and u.active for share of u;
  if r.id is null then raise exception 'RIDER_UNAUTHORIZED' using errcode='28000'; end if;
  return r;
end $$;

create function public.cc_rider_login_v1(p_username text,p_password text,p_token_hash text,p_ip_hash text)
-- Credential hashing stays inside this rate-limited, service-only entrypoint.
returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.cc_riders; b text; n integer; limited boolean:=false;
begin
  -- Persist denial counters by returning a value, not rolling the transaction back.
  foreach b in array array['global','ip:'||p_ip_hash,'user:'||lower(left(p_username,50))] loop
    insert into public.cc_rider_login_limits values(b,clock_timestamp(),1)
    on conflict(bucket) do update set
      attempts=case when cc_rider_login_limits.started_at<clock_timestamp()-interval '5 minutes' then 1 else cc_rider_login_limits.attempts+1 end,
      started_at=case when cc_rider_login_limits.started_at<clock_timestamp()-interval '5 minutes' then clock_timestamp() else cc_rider_login_limits.started_at end
    returning attempts into n;
    limited:=n>case when b='global' then 200 else 8 end;
    exit when limited; -- Do not create unbounded username buckets after a peer is limited.
  end loop;
  delete from public.cc_rider_login_limits where started_at<clock_timestamp()-interval '1 day';
  delete from public.cc_rider_sessions where expires_at<clock_timestamp();
  if limited then return jsonb_build_object('ok',false,'code','RATE_LIMITED'); end if;
  if octet_length(p_password)>72 or length(p_password)<10 then
    return jsonb_build_object('ok',false,'code','RIDER_UNAUTHORIZED');
  end if;
  select * into r from public.cc_riders where username=lower(p_username) for share;
  if r.id is null then
    perform extensions.crypt(p_password,extensions.gen_salt('bf',12));
    return jsonb_build_object('ok',false,'code','RIDER_UNAUTHORIZED');
  end if;
  if extensions.crypt(p_password,r.password_hash)<>r.password_hash or not r.active then
    return jsonb_build_object('ok',false,'code','RIDER_UNAUTHORIZED');
  end if;
  insert into public.cc_rider_sessions(token_hash,rider_id) values(p_token_hash,r.id);
  return jsonb_build_object('ok',true,'rider',jsonb_build_object('id',r.id,'name',r.name));
end $$;

create function public.cc_rider_ticket_v1(p_order_id text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare o public.cc_orders; t public.cc_rider_tickets; c text; offset_n integer:=floor(random()*10000);
begin
  if not (select enabled from public.cc_rider_settings) then return null; end if;
  select * into o from public.cc_orders where order_id=p_order_id for update;
  if o.order_id is null or o.status not in ('accepted','dispatched')
     or coalesce(o.snapshot->>'serviceType',o.snapshot->>'serviceMode','')='pickup' then return null; end if;
  select * into t from public.cc_rider_tickets where order_id=o.order_id;
  if t.order_id is null then
    -- Serializes only short-code issuance within this branch, not unrelated orders.
    perform pg_advisory_xact_lock(hashtextextended('rider-code:'||o.branch,0));
    select lpad(((s+offset_n)%10000)::text,4,'0') into c from generate_series(0,9999) s
    where not exists(select 1 from public.cc_rider_code_slots k where k.branch=o.branch
      and k.code=lpad(((s+offset_n)%10000)::text,4,'0') and k.available_after>clock_timestamp())
    order by s limit 1;
    if c is not null then
      insert into public.cc_rider_code_slots(branch,code,order_id) values(o.branch,c,o.order_id)
      on conflict(branch,code) do update set order_id=excluded.order_id,available_after='infinity';
    end if;
    insert into public.cc_rider_tickets(order_id,branch,code) values(o.order_id,o.branch,c) returning * into t;
  end if;
  return jsonb_build_object('qr','ccr1:staging:'||t.token,'code',t.code);
end $$;

create function public.cc_rider_receipt_v1() returns trigger
language plpgsql security invoker set search_path='' as $$
declare ticket jsonb;
begin
  ticket:=public.cc_rider_ticket_v1(new.order_id);
  if ticket is not null then new.receipt_snapshot:=new.receipt_snapshot||jsonb_build_object('riderClaim',ticket); end if;
  return new;
end $$;
create trigger cc_rider_receipt before insert on public.cc_print_jobs for each row execute function public.cc_rider_receipt_v1();

create function public.cc_rider_terminal_v1() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.status<>old.status and new.status in ('delivered','failed','cancelled') then
    update public.cc_rider_code_slots set available_after=clock_timestamp()+interval '24 hours' where order_id=new.order_id;
  end if;
  return new;
end $$;
create trigger cc_rider_terminal after update of status on public.cc_orders for each row execute function public.cc_rider_terminal_v1();

create function public.cc_rider_order_v1(p_order_id text) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('id',o.order_id,'orderNo',o.order_no,'branch',o.branch,'status',o.status,
    'contentVersion',o.content_version,'assignmentVersion',a.version,'riderId',a.rider_id,
    'firstName',o.snapshot->>'firstName','lastName',o.snapshot->>'lastName','phone',o.snapshot->>'phone',
    'address',o.snapshot->'address','items',coalesce((select jsonb_agg(i.item||jsonb_build_object('displayName',
       coalesce((select nullif(m.name_ar,'') from public.cc_menu_items_core m where m.sku=i.item->>'sku'
         and (m.name_en=i.item->>'name' or m.name_ar=i.item->>'name') limit 1),i.item->>'name')) order by i.ordinal)
       from jsonb_array_elements(coalesce(o.snapshot->'items','[]'::jsonb)) with ordinality i(item,ordinal)),'[]'::jsonb),
    'generalNotes',o.snapshot->>'generalNotes','cashChange',o.snapshot->'cashChange',
    'payment',o.snapshot->>'payment','finalTotal',o.snapshot->'finalTotal','updatedAt',o.updated_at,
    'pendingChange',exists(select 1 from public.cc_order_changes c where c.order_id=o.order_id and c.status='pending'),
    'cashCollected',exists(select 1 from public.cc_rider_cash c where c.order_id=o.order_id))
  from public.cc_orders o left join public.cc_rider_assignments a on a.order_id=o.order_id where o.order_id=p_order_id
$$;

-- Extend the existing state machine, not a second lifecycle implementation.
-- Fail closed if the reviewed guard structure changes.
do $patch$
declare d text; fn text; old_guard text;
begin
  foreach fn in array array['cc_execute_order_action_v1','cc_transition_order_v1'] loop
    select pg_get_functiondef(p.oid) into strict d from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.proname=fn;
    if strpos(d,'if p_actor_role = ''Branch Manager'' then')=0 then raise exception 'Unexpected % guard',fn; end if;
    d:=replace(d,'p_actor_role = ''Branch Manager''','p_actor_role in (''Branch Manager'',''Rider'')');
    if fn='cc_transition_order_v1' then
      old_guard:='not in (''Branch Manager'',''Call Center Agent'',''Admin'')';
      if strpos(d,old_guard)=0 then raise exception 'Unexpected transition role list'; end if;
      d:=replace(d,old_guard,'not in (''Branch Manager'',''Call Center Agent'',''Admin'',''Rider'')');
    end if;
    -- A Rider role cannot be used to bypass assignment, branch or action ownership,
    -- even by another service-only caller of these core functions.
    d:=replace(d,E'begin\n',E'begin\n  if p_actor_role = ''Rider'' then\n'
      ||case when fn='cc_execute_order_action_v1' then '    if p_action not in (''dispatch'',''deliver'',''fail'')' else '    if p_new_status not in (''dispatched'',''delivered'',''failed'')' end
      ||E' or not exists (select 1 from public.cc_rider_assignments a join public.cc_orders o on o.order_id=a.order_id join public.cc_riders r on r.id=a.rider_id where a.order_id=p_order_id and a.rider_id=p_actor_user_id and r.active and o.branch=p_actor_branch) then\n      raise exception ''RIDER_ACTION_FORBIDDEN'';\n    end if;\n  end if;\n');
    execute d;
  end loop;
end $patch$;

create function public.cc_rider_failure_reasons_v1() returns jsonb
language sql stable security invoker set search_path='' as $$
  select case when jsonb_typeof(value->'failedDeliveryReasons')='array' then value->'failedDeliveryReasons' else
    '[{"id":"customer-unreachable","name":"Customer unreachable","nameAr":"تعذر الوصول إلى الزبون","active":true},
      {"id":"wrong-address","name":"Wrong or incomplete address","nameAr":"العنوان غير صحيح أو غير مكتمل","active":true},
      {"id":"customer-refused","name":"Customer refused delivery","nameAr":"رفض الزبون استلام الطلب","active":true},
      {"id":"driver-issue","name":"Driver could not complete delivery","nameAr":"تعذر على السائق إكمال التوصيل","active":true},
      {"id":"unsafe-location","name":"Unsafe delivery location","nameAr":"موقع التوصيل غير آمن","active":true}]'::jsonb end
  from (select (select value from public.cc_live_state where key='cc6_layout') as value) config
$$;

create function public.cc_rider_api_v1(p_session_hash text,p_action text,p_data jsonb default '{}') returns jsonb
-- Normalized order tables intentionally deny direct service-role access.
-- This narrow entrypoint authenticates before reads/writes, with an empty search path.
language plpgsql security definer set search_path='' as $$
declare r public.cc_riders; o public.cc_orders; t public.cc_rider_tickets; a public.cc_rider_assignments;
  prior public.cc_rider_commands; result jsonb; req uuid; reason jsonb; reasons jsonb;
  total numeric; target text; cash boolean; n integer; preview_id uuid;
begin
  r:=public.cc_rider_identity_v1(p_session_hash);
  if p_action='logout' then delete from public.cc_rider_sessions where token_hash=p_session_hash; return '{"ok":true}'; end if;
  if p_action='bootstrap' then
    reasons:=public.cc_rider_failure_reasons_v1();
    return jsonb_build_object('ok',true,'rider',jsonb_build_object('id',r.id,'name',r.name),
      'branches',coalesce((select jsonb_agg(branch order by branch) from public.cc_rider_branches where rider_id=r.id),'[]'),
      'branchNames',coalesce((select jsonb_object_agg(b.branch,coalesce(nullif(c.name_ar,''),b.branch))
        from public.cc_rider_branches b join public.cc_branches_core c on c.legacy_name=b.branch where b.rider_id=r.id),'{}'),
      'reasons',reasons,'enabled',(select enabled from public.cc_rider_settings),
      'cashOutstanding',coalesce((select sum(amount) from public.cc_rider_cash where rider_id=r.id and settled_at is null),0),
      'orders',coalesce((select jsonb_agg(public.cc_rider_order_v1(x.order_id)) from
        (select o2.order_id from public.cc_rider_assignments a2 join public.cc_orders o2 on o2.order_id=a2.order_id
         where a2.rider_id=r.id and o2.status in ('accepted','dispatched')
         union
         (select o2.order_id from public.cc_rider_assignments a2 join public.cc_orders o2 on o2.order_id=a2.order_id
          where a2.rider_id=r.id and o2.status not in ('accepted','dispatched') and o2.updated_at>now()-interval '24 hours'
          order by o2.updated_at desc limit 50)) x),'[]'));
  end if;
  if p_action='preview' and not (select enabled from public.cc_rider_settings) then return '{"ok":false,"code":"RIDER_DISABLED"}'; end if;
  if p_action='preview' then
    insert into public.cc_rider_login_limits values('preview:'||r.id,clock_timestamp(),1)
    on conflict(bucket) do update set
      attempts=case when cc_rider_login_limits.started_at<clock_timestamp()-interval '1 minute' then 1 else cc_rider_login_limits.attempts+1 end,
      started_at=case when cc_rider_login_limits.started_at<clock_timestamp()-interval '1 minute' then clock_timestamp() else cc_rider_login_limits.started_at end
    returning attempts into n;
    if n>30 then return '{"ok":false,"code":"RATE_LIMITED"}'; end if;
    if p_data->>'qr' ~ '^ccr1:staging:[0-9a-f-]{36}$' then
      select * into t from public.cc_rider_tickets where token=substring(p_data->>'qr' from 14)::uuid;
    elsif p_data->>'code' ~ '^[0-9]{4}$' then
      select t2.* into t from public.cc_rider_code_slots k join public.cc_rider_tickets t2 on t2.order_id=k.order_id
        where k.branch=p_data->>'branch' and k.code=p_data->>'code';
    end if;
    select * into o from public.cc_orders where order_id=t.order_id;
    if o.order_id is null or o.status not in ('accepted','dispatched') or not exists(
      select 1 from public.cc_rider_branches where rider_id=r.id and branch=o.branch) then
      return '{"ok":false,"code":"ORDER_NOT_AVAILABLE"}';
    end if;
    delete from public.cc_rider_claim_previews where expires_at<clock_timestamp();
    insert into public.cc_rider_claim_previews(rider_id,order_id,content_version) values(r.id,o.order_id,o.content_version) returning id into preview_id;
    return jsonb_build_object('ok',true,'preview',jsonb_build_object('id',o.order_id,'ticket',t.token,'previewId',preview_id,
      'orderNo',o.order_no,'branch',o.branch,'area',o.snapshot#>>'{address,area}',
      'finalTotal',o.snapshot->'finalTotal','contentVersion',o.content_version,
      'claimed',exists(select 1 from public.cc_rider_assignments where order_id=o.order_id)));
  end if;
  if p_action not in ('claim','dispatch','deliver','fail') then return '{"ok":false,"code":"ACTION_FORBIDDEN"}'; end if;
  req:=(p_data->>'requestId')::uuid;
  if req is null then return '{"ok":false,"code":"REQUEST_ID_REQUIRED"}'; end if;
  -- Same key, even across two different orders, is serialized without global locking.
  perform pg_advisory_xact_lock(hashtextextended('rider-command:'||req,0));
  select * into prior from public.cc_rider_commands where request_id=req;
  if prior.request_id is not null then
    if prior.rider_id<>r.id or prior.payload<>jsonb_build_object('action',p_action,'data',p_data) then
      return '{"ok":false,"code":"IDEMPOTENCY_CONFLICT"}';
    end if;
    return prior.result||'{"replayed":true}'::jsonb;
  end if;
  if p_action='claim' and not (select enabled from public.cc_rider_settings) then return '{"ok":false,"code":"RIDER_DISABLED"}'; end if;
  select * into o from public.cc_orders where order_id=p_data->>'orderId' for update;
  if o.order_id is null or not exists(select 1 from public.cc_rider_branches where rider_id=r.id and branch=o.branch) then
    return '{"ok":false,"code":"ORDER_NOT_AVAILABLE"}';
  end if;
  select * into a from public.cc_rider_assignments where order_id=o.order_id;
  if p_action='claim' then
    if not exists(select 1 from public.cc_rider_claim_previews where id::text=p_data->>'previewId'
      and rider_id=r.id and order_id=o.order_id and expires_at>clock_timestamp()) then
      result:='{"ok":false,"code":"CLAIM_PREVIEW_EXPIRED"}';
    elsif o.status not in ('accepted','dispatched') or not exists(select 1 from public.cc_rider_tickets
       where order_id=o.order_id and token::text=p_data->>'ticket') then result:='{"ok":false,"code":"ORDER_NOT_AVAILABLE"}';
    elsif a.rider_id is not null and a.rider_id<>r.id then result:='{"ok":false,"code":"ALREADY_ASSIGNED"}';
    elsif o.content_version is distinct from (p_data->>'contentVersion')::integer then result:='{"ok":false,"code":"VERSION_CONFLICT"}';
    else
      insert into public.cc_rider_assignments(order_id,rider_id) values(o.order_id,r.id) on conflict(order_id) do nothing;
      update public.cc_orders set updated_at=clock_timestamp() where order_id=o.order_id;
      result:=jsonb_build_object('ok',true,'order',public.cc_rider_order_v1(o.order_id));
    end if;
  else
    if a.rider_id is distinct from r.id or a.version is distinct from (p_data->>'assignmentVersion')::integer then
      result:='{"ok":false,"code":"ASSIGNMENT_CHANGED"}';
    elsif o.content_version is distinct from (p_data->>'contentVersion')::integer then
      result:=jsonb_build_object('ok',false,'code','VERSION_CONFLICT','order',public.cc_rider_order_v1(o.order_id));
    else
      if p_action='fail' then
        reasons:=public.cc_rider_failure_reasons_v1();
        if jsonb_typeof(reasons)='array' then
          select x into reason from jsonb_array_elements(reasons) x
          where x->>'id'=p_data->>'reasonId' and coalesce((x->>'active')::boolean,true) limit 1;
        end if;
        if reason is null then return '{"ok":false,"code":"REASON_REQUIRED"}'; end if;
      end if;
      cash:=lower(coalesce(o.snapshot->>'payment','')) in ('cash','نقداً','نقدا');
      total:=coalesce((o.snapshot->>'finalTotal')::numeric,0);
      if p_action='deliver' and cash and (p_data->>'cashConfirmed' is distinct from 'true'
         or (p_data->>'cashAmount')::numeric is distinct from total) then return '{"ok":false,"code":"CASH_CONFIRMATION_REQUIRED"}'; end if;
      result:=public.cc_execute_order_action_v1(req::text,o.order_id,p_action,p_data->>'status',o.content_version,
        r.name,r.id,'Rider',o.branch,reason->>'id',coalesce(reason->>'nameAr',reason->>'name'),'');
      if coalesce((result->>'ok')::boolean,false) then
        if p_action='deliver' and cash then
          insert into public.cc_rider_cash(order_id,rider_id,amount) values(o.order_id,r.id,total) on conflict(order_id) do nothing;
        end if;
        update public.cc_rider_assignments set updated_at=clock_timestamp() where order_id=o.order_id;
        result:=jsonb_build_object('ok',true,'order',public.cc_rider_order_v1(o.order_id));
      end if;
    end if;
  end if;
  insert into public.cc_rider_commands(request_id,rider_id,payload,result)
    values(req,r.id,jsonb_build_object('action',p_action,'data',p_data),result);
  insert into public.cc_rider_audit(order_id,actor_id,actor_role,action,details)
    values(o.order_id,r.id,'Rider',p_action,jsonb_build_object('requestId',req,'ok',result->'ok','code',result->'code'));
  return result;
end $$;

create function public.cc_rider_staff_v1(p_session_hash text,p_action text,p_data jsonb default '{}') returns jsonb
-- Same narrowly authenticated boundary as the existing authoritative order RPCs.
language plpgsql security definer set search_path='' as $$
declare u public.cc_users; r public.cc_riders; b text; o public.cc_orders; a public.cc_rider_assignments;
begin
  select u2.* into u from public.cc_users u2 join public.cc_sessions s on s.user_id=u2.id
    where s.token_hash=p_session_hash and s.expires_at>clock_timestamp() and u2.active for share of u2;
  if u.id is null then raise exception 'STAFF_UNAUTHORIZED' using errcode='28000'; end if;
  if u.role not in ('Admin','Branch Manager','Call Center Agent') then raise exception 'STAFF_FORBIDDEN'; end if;
  if p_action='list' then
    return jsonb_build_object('ok',true,'enabled',(select enabled from public.cc_rider_settings),
      'riders',coalesce((select jsonb_agg(jsonb_build_object('id',r2.id,'name',r2.name,'username',r2.username,'active',r2.active,
        'branches',(select jsonb_agg(branch) from public.cc_rider_branches where rider_id=r2.id))) from public.cc_riders r2
        where u.role='Admin' or exists(select 1 from public.cc_rider_branches where rider_id=r2.id and branch=u.branch)),'[]'),
      'branches',coalesce((select jsonb_agg(legacy_name order by legacy_name) from public.cc_branches_core
        where active and (u.role='Admin' or legacy_name=u.branch)),'[]'),
      'assignments',coalesce((select jsonb_agg(x) from (select a2.order_id,a2.rider_id,a2.version,r2.name,o2.order_no,o2.branch,o2.status,
          a2.assigned_at,a2.updated_at,o2.snapshot->>'dispatchedAt' as dispatched_at,o2.snapshot->>'deliveredAt' as delivered_at,
          o2.snapshot->>'failedAt' as failed_at,c.amount,c.settled_at
        from public.cc_rider_assignments a2 join public.cc_riders r2 on r2.id=a2.rider_id join public.cc_orders o2 on o2.order_id=a2.order_id
        left join public.cc_rider_cash c on c.order_id=o2.order_id
        where (u.role in ('Admin','Call Center Agent') or o2.branch=u.branch)
          and (o2.status in ('accepted','dispatched') or o2.updated_at>now()-interval '24 hours' or (c.amount is not null and c.settled_at is null))
          and (p_data->>'before' is null or (a2.updated_at,a2.order_id)<((p_data->>'before')::timestamptz,p_data->>'beforeId'))
        order by a2.updated_at desc,a2.order_id desc limit 100) x),'[]'));
  end if;
  if u.role='Call Center Agent' then raise exception 'STAFF_FORBIDDEN'; end if;
  if p_action in ('save','enable') then
    if u.role<>'Admin' then raise exception 'STAFF_FORBIDDEN'; end if;
    if p_action='enable' then
      update public.cc_rider_settings set enabled=(p_data->>'enabled')::boolean;
    else
      if jsonb_typeof(p_data->'branches') is distinct from 'array' or coalesce(jsonb_array_length(p_data->'branches'),0)=0 then raise exception 'BRANCH_REQUIRED'; end if;
      if p_data->>'id' is null then
        if length(p_data->>'password')<10 or octet_length(p_data->>'password')>72 then raise exception 'PASSWORD_LENGTH'; end if;
        insert into public.cc_riders(username,name,password_hash,active) values(lower(p_data->>'username'),p_data->>'name',extensions.crypt(p_data->>'password',extensions.gen_salt('bf',12)),coalesce((p_data->>'active')::boolean,true)) returning * into r;
      else
        select * into r from public.cc_riders where id=(p_data->>'id')::uuid for update;
        if r.id is null then raise exception 'RIDER_NOT_FOUND'; end if;
        update public.cc_riders set name=p_data->>'name',active=(p_data->>'active')::boolean where id=r.id;
        if coalesce(p_data->>'password','')<>'' then
          if length(p_data->>'password')<10 or octet_length(p_data->>'password')>72 then raise exception 'PASSWORD_LENGTH'; end if;
          update public.cc_riders set password_hash=extensions.crypt(p_data->>'password',extensions.gen_salt('bf',12)) where id=r.id;
        end if;
        -- Revocation is immediate for password, activity or branch-permission changes.
        delete from public.cc_rider_sessions where rider_id=r.id;
        delete from public.cc_rider_branches where rider_id=r.id;
      end if;
      for b in select jsonb_array_elements_text(p_data->'branches') loop
        if not exists(select 1 from public.cc_branches_core where legacy_name=b and active) then raise exception 'INVALID_BRANCH'; end if;
        insert into public.cc_rider_branches values(r.id,b) on conflict do nothing;
      end loop;
    end if;
  elsif p_action in ('reassign','settle') then
    select * into o from public.cc_orders where order_id=p_data->>'orderId' for update;
    if o.order_id is null or (u.role='Branch Manager' and o.branch<>u.branch) then raise exception 'ORDER_NOT_AVAILABLE'; end if;
    select * into a from public.cc_rider_assignments where order_id=o.order_id;
    if a.order_id is null or a.version is distinct from (p_data->>'assignmentVersion')::integer then raise exception 'ASSIGNMENT_CHANGED'; end if;
    if p_action='reassign' then
      if o.status not in ('accepted','dispatched') then raise exception 'ORDER_TERMINAL'; end if;
      if not exists(select 1 from public.cc_riders r2 join public.cc_rider_branches b2 on b2.rider_id=r2.id
          where r2.id=(p_data->>'riderId')::uuid and r2.active and b2.branch=o.branch) then raise exception 'RIDER_NOT_AVAILABLE'; end if;
      update public.cc_rider_assignments set rider_id=(p_data->>'riderId')::uuid,version=version+1,updated_at=clock_timestamp() where order_id=o.order_id;
      update public.cc_orders set updated_at=clock_timestamp() where order_id=o.order_id;
    else
      update public.cc_rider_cash set settled_at=clock_timestamp(),settled_by=u.id where order_id=o.order_id and settled_at is null;
      if not found then raise exception 'NO_UNSETTLED_CASH'; end if;
    end if;
  else raise exception 'ACTION_FORBIDDEN'; end if;
  insert into public.cc_rider_audit(order_id,actor_id,actor_role,action,details)
    values(o.order_id,u.id,u.role,p_action,jsonb_build_object('riderId',coalesce(r.id::text,p_data->>'riderId'),'enabled',p_data->'enabled'));
  return '{"ok":true}';
end $$;

create function public.cc_rider_summary_v1(p_order_id text) returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('riderId',a.rider_id,'name',r.name,'version',a.version,'assignedAt',a.assigned_at)
    from public.cc_rider_assignments a join public.cc_riders r on r.id=a.rider_id where a.order_id=p_order_id
$$;

-- Rider metadata is a read-only projection, never canonical order content.
do $projection$
declare d text; old_text text;
begin
  select pg_get_functiondef('public.cc_order_projection_one_v1(text)'::regprocedure) into d;
  old_text:='''stateUpdatedAt'', greatest(o.updated_at, coalesce(c.updated_at, o.updated_at))';
  if strpos(d,old_text)=0 then raise exception 'Unexpected order projection'; end if;
  execute replace(d,old_text,old_text||', ''riderAssignment'', public.cc_rider_summary_v1(o.order_id)');
  select pg_get_functiondef('public.cc_normalize_order_snapshot_v1(jsonb,text,integer)'::regprocedure) into d;
  old_text:='v_snapshot := p_snapshot';
  if strpos(d,old_text)=0 then raise exception 'Unexpected snapshot normalizer'; end if;
  execute replace(d,old_text,old_text||' - ''riderAssignment'' - ''riderClaim''');
  select pg_get_functiondef('public.cc_canonicalize_order_snapshot_v1(jsonb,jsonb,text)'::regprocedure) into d;
  old_text:='coalesce(p_candidate, ''{}''::jsonb)';
  if strpos(d,old_text)=0 then raise exception 'Unexpected snapshot canonicalizer'; end if;
  d:=replace(d,old_text,old_text||' - ''riderAssignment'' - ''riderClaim''');
  old_text:='coalesce(p_before, ''{}''::jsonb)';
  if strpos(d,old_text)=0 then raise exception 'Unexpected snapshot source'; end if;
  execute replace(d,old_text,old_text||' - ''riderAssignment'' - ''riderClaim''');
end $projection$;

-- No public table access or default-public function execution, including helpers.
do $security$
declare x record;
begin
  for x in select tablename from pg_tables where schemaname='public' and tablename like 'cc_rider%' loop
    execute format('alter table public.%I enable row level security',x.tablename);
    execute format('revoke all on public.%I from public,anon,authenticated',x.tablename);
    execute format('grant select,insert,update,delete on public.%I to service_role',x.tablename);
  end loop;
  for x in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'cc_rider%' loop
    execute format('revoke all on function %s from public,anon,authenticated',x.signature);
    execute format('grant execute on function %s to service_role',x.signature);
  end loop;
end $security$;
grant usage on sequence public.cc_rider_audit_id_seq to service_role;
commit;
