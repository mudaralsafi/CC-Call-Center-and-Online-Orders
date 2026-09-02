-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022545
-- Name: city_center_secure_customer_order_creation

create or replace function public.cc_create_customer_order_secure(p_auth_user_id uuid,p_source_code text,p_client_request_id text,p_address_id uuid,p_items jsonb,p_delivery_when text default 'now',p_scheduled_at timestamptz default null,p_general_notes text default '',p_payment text default 'Cash') returns jsonb language plpgsql volatile security definer set search_path=public,private,pg_catalog as $$
declare cust record;quote jsonb;route jsonb;addr jsonb;legacy_items jsonb;nowv timestamptz:=clock_timestamp();eta int;received timestamptz;order_payload jsonb;result jsonb;
begin
 if p_auth_user_id is null then raise exception 'authenticated customer is required';end if;if p_source_code not in('customer_android','customer_ios','customer_web') then raise exception 'invalid customer order source';end if;if coalesce(trim(p_client_request_id),'')='' or length(p_client_request_id)>120 then raise exception 'client request id is required';end if;
 select * into cust from public.cc_customers_core where auth_user_id=p_auth_user_id;if cust is null then raise exception 'customer profile is not linked';end if;if cust.blacklist then raise exception 'customer account is blocked';end if;
 quote:=public.cc_quote_customer_order_secure(cust.id,p_address_id,p_items,p_delivery_when,p_scheduled_at,nowv);route:=quote->'route';addr:=quote->'address';legacy_items:=quote->'items';eta:=coalesce((route->>'eta')::int,45);
 received:=case when p_delivery_when='later' and p_scheduled_at is not null then greatest(nowv,p_scheduled_at-(eta*interval '1 minute')) else nowv end;
 order_payload:=jsonb_build_object(
  'source',p_source_code,'phone',cust.phone,'firstName',cust.first_name,'lastName',cust.last_name,'address',addr,'items',legacy_items,
  'customerFlags',jsonb_build_object('vip',cust.vip,'blacklist',cust.blacklist,'blacklistReason',cust.blacklist_reason,'allergy',cust.allergy,'allergyType',cust.allergy_type,'allergyDetails',cust.allergy_details,'allergyNotes',cust.allergy_notes),
  'customerNotes',cust.notes,'generalNotes',left(coalesce(p_general_notes,''),1000),'zoneId',route->>'legacyRouteId','primaryBranch',route->>'primaryBranch','autoBranch',route->>'branch','branch',route->>'branch',
  'rerouteReason',case when coalesce((route->>'rerouted')::boolean,false) then route->>'reason' else '' end,
  'rerouteHistory',case when coalesce((route->>'rerouted')::boolean,false) then jsonb_build_array(jsonb_build_object('from',route->>'primaryBranch','to',route->>'branch','at',nowv,'reason',route->>'reason')) else '[]'::jsonb end,
  'overrideReason','','deliveryFee',(quote->>'deliveryFee')::numeric,'subtotal',(quote->>'subtotal')::numeric,'discount',0,'discountType','none','manualDiscountPct',0,'finalTotal',(quote->>'finalTotal')::numeric,
  'payment',case when p_payment='Cash' then 'Cash' else 'Cash' end,'cashChange','','deliveryWhen',case when p_delivery_when='later' then 'later' else 'now' end,'scheduledAt',case when p_delivery_when='later' then to_jsonb(p_scheduled_at) else 'null'::jsonb end,
  'etaBase',(route->>'etaBase')::int,'branchDelayMinutes',(route->>'delayMinutes')::int,'eta',eta,'createdAt',nowv,'branchReceivedAt',received,'revision',null,'revisionAck',false,'statusHistory','[]'::jsonb
 );
 result:=public.cc_create_order_atomic(p_client_request_id,order_payload,'Customer');
 return result||jsonb_build_object('quote',quote);
end $$;
revoke all on function public.cc_create_customer_order_secure(uuid,text,text,uuid,jsonb,text,timestamptz,text,text) from public,anon,authenticated;
grant execute on function public.cc_create_customer_order_secure(uuid,text,text,uuid,jsonb,text,timestamptz,text,text) to service_role;

