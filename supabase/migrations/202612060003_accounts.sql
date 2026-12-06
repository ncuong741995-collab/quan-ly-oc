alter table public.profiles
  add column username text unique,
  add column is_active boolean not null default true,
  add constraint profiles_valid_username check (
    username is null or (username collate "C" ~ '^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$' and strpos(username, '..') = 0)
  );

alter policy profile_self on public.profiles using (id = (select auth.uid()) and is_active);

create or replace function public.is_shop_member()
returns boolean language sql stable security invoker set search_path = ''
as $$ select exists(select from public.profiles where id = (select auth.uid()) and is_active); $$;

create function public.is_shop_owner()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select from public.profiles where id = (select auth.uid()) and role = 'owner' and is_active);
$$;
revoke all on function public.is_shop_owner() from public, anon, authenticated;
grant execute on function public.is_shop_owner() to authenticated;

create policy owners_view_team on public.profiles for select to authenticated
  using ((select public.is_shop_owner()));

create function public.set_staff_active(p_staff_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_shop_owner() then
    raise exception 'Chỉ chủ cửa hàng được quản lý tài khoản.' using errcode = '42501';
  end if;
  if p_active is null then raise exception 'Trạng thái tài khoản không hợp lệ.' using errcode = '22023'; end if;
  update public.profiles set is_active = p_active where id = p_staff_id and role = 'staff';
  if not found then raise exception 'Không tìm thấy tài khoản nhân viên.' using errcode = '22023'; end if;
end;
$$;
revoke all on function public.set_staff_active(uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_staff_active(uuid,boolean) to authenticated;

-- Shop account creation is atomic with the Auth user. Only Auth admin can set app metadata.
create function public.enroll_shop_staff()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  login_name text := new.raw_app_meta_data->>'shop_username';
begin
  if login_name is null then return new; end if;
  if new.email is distinct from (login_name || '@accounts.nhaoc.invalid') then
    raise exception 'Invalid shop login alias.' using errcode = '22023';
  end if;
  insert into public.profiles (id, role, username, full_name)
  values (new.id, 'staff', login_name, nullif(left(btrim(new.raw_user_meta_data->>'full_name'), 80), ''));
  return new;
end;
$$;
revoke all on function public.enroll_shop_staff() from public, anon, authenticated;
create trigger enroll_shop_staff after insert on auth.users
  for each row execute function public.enroll_shop_staff();
