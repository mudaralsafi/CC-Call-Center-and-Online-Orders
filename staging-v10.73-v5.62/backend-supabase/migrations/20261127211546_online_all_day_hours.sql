-- The minute-based editor stores all-day service as 00:00–23:59. Keep the
-- stored schedule and normal closing times while treating that pair as all day.
do $migration$
declare
  definition text;
  timed_schedule constant text := '    elsif hr.open_time <= hr.close_time then';
  all_day_schedule constant text := $hours$    elsif hr.open_time = time '00:00' and hr.close_time = time '23:59' then
      channel_open := true;
$hours$;
begin
  definition := pg_get_functiondef(
    'private.cc_customer_channel_branch_state(text,uuid,text,timestamptz,boolean,timestamptz)'::regprocedure
  );
  if strpos(definition, all_day_schedule) > 0 then return; end if;
  if strpos(definition, timed_schedule) = 0 then
    raise exception 'Unexpected online branch schedule check';
  end if;
  execute replace(definition, timed_schedule, all_day_schedule || timed_schedule);
end
$migration$;
