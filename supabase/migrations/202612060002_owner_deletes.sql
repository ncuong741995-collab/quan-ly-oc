-- Staff can maintain records and archive products. Only an owner can permanently delete a record.
create policy owner_deletes_customers on public.customers as restrictive for delete to authenticated
  using (exists(select from public.profiles where id = (select auth.uid()) and role = 'owner'));
create policy owner_deletes_products on public.products as restrictive for delete to authenticated
  using (exists(select from public.profiles where id = (select auth.uid()) and role = 'owner'));
