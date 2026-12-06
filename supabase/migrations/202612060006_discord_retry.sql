create function public.release_discord_notification(p_order_id uuid, p_event text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.discord_notification_attempts
  where order_id = p_order_id and event = p_event;
$$;

revoke all on function public.release_discord_notification(uuid,text) from public, anon, authenticated;
grant execute on function public.release_discord_notification(uuid,text) to service_role;
