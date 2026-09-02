-- Exported from the LIVE Supabase migration history.
-- Version: 20260815022149
-- Name: fix_customer_ready_menu_sync

create or replace function private.cc_sync_menu(p_value jsonb,p_at timestamptz) returns void language plpgsql security definer set search_path=public,private,pg_catalog as $$
declare j jsonb;cat text;catid uuid;v_sku text;idx int:=0;pos int;activev boolean;
begin
 if jsonb_typeof(p_value)<>'array' then return;end if;update public.cc_menu_items_core set legacy_present=false,is_active=false,updated_at=p_at where legacy_present;
 for j in select value from jsonb_array_elements(p_value) loop
  idx:=idx+1;v_sku:=trim(coalesce(j->>'sku',''));if v_sku='' then continue;end if;cat:=coalesce(nullif(j->>'category',''),'Uncategorized');
  insert into public.cc_menu_categories_core(legacy_name,name_en,sort_order,is_active,legacy_present,updated_at) values(cat,cat,999,true,true,p_at) on conflict(legacy_name) do update set is_active=true,legacy_present=true,updated_at=excluded.updated_at;select id into catid from public.cc_menu_categories_core where legacy_name=cat;
  begin select nullif((select value from public.cc_live_state where key='cc6_layout')->v_sku->>'pos','')::int into pos;exception when others then pos:=null;end;begin activev:=coalesce((j->>'active')::boolean,true);exception when others then activev:=true;end;
  insert into public.cc_menu_items_core(sku,category_id,name_en,name_ar,description_en,description_ar,price,image_url,allow_item_notes,sort_order,is_active,legacy_present,updated_at,legacy_payload) values(v_sku,catid,coalesce(j->>'nameEn',j->>'name',v_sku),j->>'nameAr',j->>'descriptionEn',j->>'descriptionAr',greatest(0,coalesce(nullif(j->>'price','')::numeric,0)),j->>'imageUrl',true,coalesce(pos,idx),activev,true,p_at,j)
  on conflict on constraint cc_menu_items_core_sku_key do update set category_id=excluded.category_id,name_en=excluded.name_en,name_ar=coalesce(excluded.name_ar,public.cc_menu_items_core.name_ar),description_en=coalesce(excluded.description_en,public.cc_menu_items_core.description_en),description_ar=coalesce(excluded.description_ar,public.cc_menu_items_core.description_ar),price=excluded.price,image_url=coalesce(excluded.image_url,public.cc_menu_items_core.image_url),sort_order=excluded.sort_order,is_active=excluded.is_active,legacy_present=true,updated_at=excluded.updated_at,legacy_payload=excluded.legacy_payload;
 end loop;
end $$;
revoke all on function private.cc_sync_menu(jsonb,timestamptz) from public,anon,authenticated;

