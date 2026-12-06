-- A shop operator explicitly enrolls each Auth user by adding their profile.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','staff')),
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  phone text,
  address text,
  notes text,
  tags text[] not null default '{}',
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_phone_idx on public.customers(phone);
create index customers_name_idx on public.customers(lower(name));

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  size text,
  price numeric(12,0) not null check (price >= 0),
  cost numeric(12,0) check (cost >= 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 5 check (min_stock >= 0),
  is_low_stock boolean generated always as (stock <= min_stock) stored,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create type public.order_status as enum ('draft','confirmed','preparing','shipping','completed','cancelled');
create sequence public.order_code_seq start with 100;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text unique not null default (
    'OM-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh','DDMM') || '-' || nextval('public.order_code_seq')
  ),
  request_id uuid unique not null,
  request_hash bytea not null,
  customer_id uuid not null references public.customers(id) on delete restrict,
  status public.order_status not null,
  total_amount numeric(12,0) not null default 0 check (total_amount >= 0),
  payment_method text,
  source text,
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (status <> 'cancelled' or nullif(btrim(cancel_reason), '') is not null),
  check ((status = 'completed') = (completed_at is not null))
);
alter sequence public.order_code_seq owned by public.orders.order_code;
create index orders_customer_id_idx on public.orders(customer_id);
create index orders_status_idx on public.orders(status);
create index orders_created_at_idx on public.orders(created_at desc);
create index orders_completed_at_idx on public.orders(completed_at desc) where completed_at is not null;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  product_size text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,0) not null check (unit_price >= 0),
  total_price numeric(12,0) generated always as (quantity * unit_price) stored,
  unique(order_id, product_id)
);
create index order_items_product_idx on public.order_items(product_id);

create function public.touch_shop_row() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;
create trigger customers_updated before update on public.customers for each row execute function public.touch_shop_row();
create trigger products_updated before update on public.products for each row execute function public.touch_shop_row();
create trigger orders_updated before update on public.orders for each row execute function public.touch_shop_row();

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
create policy profile_self on public.profiles for select to authenticated using (id = (select auth.uid()));
create function public.is_shop_member() returns boolean language sql stable security invoker set search_path = ''
as $$ select exists(select from public.profiles where id = (select auth.uid())); $$;
create policy members_customers on public.customers to authenticated
  using ((select public.is_shop_member())) with check ((select public.is_shop_member()));
create policy members_products on public.products to authenticated
  using ((select public.is_shop_member())) with check ((select public.is_shop_member()));
create policy members_orders on public.orders for select to authenticated using ((select public.is_shop_member()));
create policy members_items on public.order_items for select to authenticated using ((select public.is_shop_member()));

create view public.customer_stats with (security_invoker = true) as
select c.*, count(o.id) as order_count, coalesce(sum(o.total_amount),0) as total_spent,
       max(o.completed_at) as last_order_at
from public.customers c left join public.orders o on o.customer_id = c.id and o.status = 'completed'
group by c.id;

-- Supabase projects can have permissive default privileges on new public objects.
revoke all on public.profiles, public.customers, public.products, public.orders,
              public.order_items, public.customer_stats from public, anon, authenticated;
revoke all on sequence public.order_code_seq from public, anon, authenticated;
grant select on public.profiles, public.order_items, public.orders, public.customer_stats to authenticated;
grant select, delete on public.customers, public.products to authenticated;
grant insert(name,phone,address,notes,tags,source), update(name,phone,address,notes,tags,source)
  on public.customers to authenticated;
grant insert(name,size,price,cost,stock,min_stock,image_url,is_active),
      update(name,size,price,cost,stock,min_stock,image_url,is_active) on public.products to authenticated;

create function public.create_order(
  p_customer_id uuid, p_items jsonb, p_payment_method text, p_source text,
  p_notes text, p_status text, p_request_id uuid
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
  v_hash bytea;
  v_existing_hash bytea;
  v_line record;
  v_product public.products%rowtype;
begin
  if not public.is_shop_member() then
    raise exception 'Tài khoản chưa được cấp quyền vào cửa hàng.' using errcode = '42501';
  end if;
  if p_request_id is null or p_customer_id is null or p_status is null or p_status not in ('draft','confirmed') then
    raise exception 'Thông tin tạo đơn không hợp lệ.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then raise exception 'Danh sách sản phẩm không hợp lệ.'; end if;
  if jsonb_array_length(p_items) not between 1 and 200 then raise exception 'Đơn hàng cần từ 1 đến 200 sản phẩm.'; end if;
  if exists (
    select from jsonb_array_elements(p_items) item
    where jsonb_typeof(item->'quantity') is distinct from 'number'
       or (item->>'quantity') !~ '^[1-9][0-9]{0,8}$' or item->>'product_id' is null
  ) then raise exception 'Sản phẩm hoặc số lượng không hợp lệ.'; end if;
  if exists (
    select from jsonb_array_elements(p_items) item group by (item->>'product_id')::uuid having count(*) > 1
  ) then raise exception 'Mỗi sản phẩm chỉ được xuất hiện một lần trong đơn.'; end if;

  v_hash := sha256(convert_to(jsonb_build_array(p_customer_id, p_items, p_payment_method, p_source, p_notes, p_status)::text,'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,0));
  select id, request_hash into v_order, v_existing_hash from public.orders where request_id = p_request_id;
  if found then
    if v_hash <> v_existing_hash then raise exception 'Mã yêu cầu đã được dùng cho đơn hàng khác.'; end if;
    return v_order;
  end if;
  insert into public.orders(customer_id,status,request_id,request_hash,payment_method,source,notes)
    values (p_customer_id,p_status::public.order_status,p_request_id,v_hash,p_payment_method,p_source,p_notes)
    returning id into v_order;

  -- All order paths lock product rows in UUID order to serialize stock changes.
  for v_line in select * from jsonb_to_recordset(p_items) as i(product_id uuid, quantity integer) order by product_id loop
    select * into v_product from public.products where id = v_line.product_id for update;
    if not found or not v_product.is_active then raise exception 'Sản phẩm đã ngừng bán hoặc không tồn tại.'; end if;
    if p_status = 'confirmed' then
      if v_product.stock < v_line.quantity then raise exception 'Không đủ tồn kho cho %.',v_product.name; end if;
      update public.products set stock = stock - v_line.quantity where id = v_product.id;
    end if;
    insert into public.order_items(order_id,product_id,product_name,product_size,quantity,unit_price)
      values (v_order,v_product.id,v_product.name,v_product.size,v_line.quantity,v_product.price);
  end loop;
  update public.orders set total_amount = (select sum(total_price) from public.order_items where order_id = v_order)
    where id = v_order;
  return v_order;
end;
$$;

create function public.change_order_status(p_order_id uuid,p_status text,p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.order_status;
  v_new public.order_status := p_status::public.order_status;
  v_line record;
begin
  if not public.is_shop_member() then
    raise exception 'Tài khoản chưa được cấp quyền vào cửa hàng.' using errcode = '42501';
  end if;
  select status into v_old from public.orders where id = p_order_id for update;
  if not found then raise exception 'Không tìm thấy đơn hàng.'; end if;
  if v_new is null then raise exception 'Hãy chọn trạng thái đơn hàng.'; end if;
  if v_old = v_new then return; end if;
  if v_old in ('completed','cancelled') or v_new < v_old then raise exception 'Không thể chuyển đơn sang trạng thái này.'; end if;
  if v_new = 'cancelled' and nullif(btrim(p_reason),'') is null then raise exception 'Vui lòng nhập lý do hủy.'; end if;

  if (v_old = 'draft' and v_new <> 'cancelled') or (v_old <> 'draft' and v_new = 'cancelled') then
    for v_line in
      select p.id,p.name,p.is_active,p.stock,i.quantity from public.order_items i
      join public.products p on p.id = i.product_id where i.order_id = p_order_id order by p.id for update of p
    loop
      if v_new = 'cancelled' then
        update public.products set stock = stock + v_line.quantity where id = v_line.id;
      else
        if not v_line.is_active or v_line.stock < v_line.quantity then raise exception 'Không thể xuất kho cho %.',v_line.name; end if;
        update public.products set stock = stock - v_line.quantity where id = v_line.id;
      end if;
    end loop;
  end if;
  update public.orders set status = v_new,
    cancel_reason = case when v_new = 'cancelled' then btrim(p_reason) end,
    completed_at = case when v_new = 'completed' then now() end
  where id = p_order_id;
end;
$$;

revoke all on function public.touch_shop_row(), public.is_shop_member(),
  public.create_order(uuid,jsonb,text,text,text,text,uuid), public.change_order_status(uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.is_shop_member(), public.create_order(uuid,jsonb,text,text,text,text,uuid),
  public.change_order_status(uuid,text,text) to authenticated;

do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime')
     and not exists (select from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders') then
    alter publication supabase_realtime add table public.orders;
  end if;
end;
$$;
