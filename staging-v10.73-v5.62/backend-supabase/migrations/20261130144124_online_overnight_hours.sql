-- The late part of an overnight window belongs to the day it opens.
-- The early part on the following day uses the previous day's schedule.
do $migration$
declare
  definition text;
  same_day_check constant text := $hours$      channel_open := local_time >= hr.open_time or local_time <= hr.close_time;
    end if;
  end if;
  if not channel_open then$hours$;
  carryover_check constant text := $hours$      channel_open := local_time >= hr.open_time;
    end if;
    if not channel_open and hr.enabled then
      select exists (
        select 1
        from public.cc_channel_branch_hours previous
        where previous.channel_code = p_channel_code
          and previous.branch_id = p_branch_id
          and previous.day_of_week = (local_dow + 6) % 7
          and previous.enabled
          and previous.open_time > previous.close_time
          and local_time <= previous.close_time
      ) into channel_open;
    end if;
  end if;
  if not channel_open then$hours$;
begin
  definition := pg_get_functiondef(
    'private.cc_customer_channel_branch_state(text,uuid,text,timestamptz,boolean,timestamptz)'::regprocedure
  );
  if strpos(definition, carryover_check) > 0 then return; end if;
  if strpos(definition, same_day_check) = 0 then
    raise exception 'Unexpected online overnight branch schedule check';
  end if;
  execute replace(definition, same_day_check, carryover_check);
end
$migration$;
