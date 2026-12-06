create table public.discord_notification_attempts (
  order_id uuid not null references public.orders(id) on delete cascade,
  event text not null check (event in ('created', 'cancelled')),
  primary key (order_id, event)
);
alter table public.discord_notification_attempts enable row level security;
revoke all on public.discord_notification_attempts from public, anon, authenticated;

create function public.claim_discord_notification(p_order_id uuid, p_event text)
returns table(order_code text, total_amount numeric)
language sql security definer set search_path = ''
as $$
  with claimed as (
    insert into public.discord_notification_attempts(order_id, event)
    select id, p_event
    from public.orders
    where id = p_order_id
      and (p_event = 'created' or (p_event = 'cancelled' and status = 'cancelled'))
    on conflict do nothing
    returning order_id
  )
  select o.order_code, o.total_amount
  from claimed c join public.orders o on o.id = c.order_id;
$$;

revoke all on function public.claim_discord_notification(uuid,text) from public, anon, authenticated;
grant execute on function public.claim_discord_notification(uuid,text) to service_role;

do $$
begin
  if exists (select from pg_roles where rolname = 'shop_backup') then
    grant select on public.discord_notification_attempts to shop_backup;
  end if;
end;
$$;
