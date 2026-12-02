alter table public.cc_channel_branches add column support_phone text
  check (support_phone is null or support_phone ~ '^\+?[0-9]{7,15}$');
comment on column public.cc_channel_branches.support_phone is 'Public number customers may call about an order at this branch.';
