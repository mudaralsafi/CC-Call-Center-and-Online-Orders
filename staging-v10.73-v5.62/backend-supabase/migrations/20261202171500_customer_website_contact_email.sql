begin;

alter table public.cc_customers_core
  add column website_contact_email text
    check (website_contact_email is null or
           (length(website_contact_email) between 3 and 254 and website_contact_email !~ '[[:space:]]'));

-- A contact address belongs to this website account, including when the restaurant keeps the customer row.
create function private.cc_clear_website_contact_email()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.website_contact_email := null;
  return new;
end;
$$;
revoke all on function private.cc_clear_website_contact_email() from public, anon, authenticated;
create trigger cc_clear_website_contact_email before update of auth_user_id on public.cc_customers_core
for each row when (old.auth_user_id is distinct from new.auth_user_id)
execute function private.cc_clear_website_contact_email();

commit;
