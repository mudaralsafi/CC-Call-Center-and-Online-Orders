-- Trigger functions are internal implementation details, not public RPCs.

begin;

revoke all on function public.cc_guard_order_terminal_and_rejection_notice_v1()
  from public, anon, authenticated;

commit;
