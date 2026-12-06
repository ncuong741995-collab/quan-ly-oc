-- Auth may write app metadata in a later update during createUser.
create or replace function public.enroll_shop_staff()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  login_name text := new.raw_app_meta_data->>'shop_username';
begin
  if login_name is null or exists (select from public.profiles where id = new.id) then
    return new;
  end if;
  if new.email is distinct from (login_name || '@accounts.nhaoc.invalid') then
    raise exception 'Invalid shop login alias.' using errcode = '22023';
  end if;
  insert into public.profiles (id, role, username, full_name)
  values (new.id, 'staff', login_name, nullif(left(btrim(new.raw_user_meta_data->>'full_name'), 80), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger enroll_shop_staff on auth.users;
create trigger enroll_shop_staff after insert or update of raw_app_meta_data on auth.users
  for each row execute function public.enroll_shop_staff();
