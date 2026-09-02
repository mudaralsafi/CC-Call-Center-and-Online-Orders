-- Exported from the LIVE Supabase migration history.
-- Version: 20260825144338
-- Name: reliable_order_operations_v3_hardening

-- Explicitly deny direct client access to the service-role audit table and
-- cover the actor foreign key used by operational audit queries.
create index if not exists cc_branch_bulk_operation_audit_actor_user_idx
  on public.cc_branch_bulk_operation_audit (actor_user_id);

drop policy if exists cc_branch_bulk_operation_audit_deny_clients
  on public.cc_branch_bulk_operation_audit;

create policy cc_branch_bulk_operation_audit_deny_clients
  on public.cc_branch_bulk_operation_audit
  for all
  to anon, authenticated
  using (false)
  with check (false);



