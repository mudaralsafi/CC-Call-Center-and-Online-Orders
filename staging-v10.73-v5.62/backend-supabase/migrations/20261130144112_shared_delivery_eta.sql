-- Add the chosen branch's area delay to its existing branch and channel delays.
-- The route planner already uses this state for the primary and every backup.
create or replace function private.cc_customer_delivery_branch_state(
  p_channel text, p_branch uuid, p_at timestamptz, p_check_busy boolean,
  p_now timestamptz, p_area_key text, p_normalized_area text
) returns jsonb
language plpgsql stable set search_path = ''
as $function$
declare
  settings jsonb;
  area_key text := p_area_key;
  area_override jsonb;
  area_delay text;
  branch_state jsonb;
begin
  select s.value -> b.legacy_name into settings
  from public.cc_branches_core b
  join public.cc_live_state s on s.key = 'cc6_branch_load'
  where b.id = p_branch;

  if area_key is null then
    select coalesce(a->>'key', a->>'id') into area_key
    from pg_catalog.jsonb_array_elements(case when pg_catalog.jsonb_typeof(settings->'areaAssignments')='array'
      then settings->'areaAssignments' else '[]'::jsonb end) a
    where private.cc_area_norm(a->>'area') = p_normalized_area
    limit 1;
  end if;

  area_override := settings -> 'areaOverrides' -> area_key;
  if area_override ->> 'closed' = 'true' then
    return pg_catalog.jsonb_build_object('ok',false,'reason','area closed by branch');
  end if;

  branch_state := private.cc_customer_channel_branch_state(p_channel,p_branch,'delivery',p_at,p_check_busy,p_now);
  area_delay := area_override ->> 'extraMinutes';
  if branch_state->>'ok' = 'true' and area_delay ~ '^[0-9]{1,8}$' then
    branch_state := pg_catalog.jsonb_set(branch_state,'{delayMinutes}',pg_catalog.to_jsonb(
      coalesce((branch_state->>'delayMinutes')::integer,0) + least(180,area_delay::integer)
    ));
  end if;
  return branch_state;
end
$function$;
