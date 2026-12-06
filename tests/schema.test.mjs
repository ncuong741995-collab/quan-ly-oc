import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('shop permissions, order lifecycle, inventory and customer totals', async () => {
  const db = new PGlite()
  const owner = '00000000-0000-4000-8000-000000000001'
  const other = '00000000-0000-4000-8000-000000000002'
  const staff = '00000000-0000-4000-8000-000000000003'
  async function scalar(sql, args = []) {
    const { rows } = await db.query(sql, args)
    return Object.values(rows[0])[0]
  }
  async function login(id) {
    await db.exec('reset role; set role authenticated')
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id])
  }
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; grant usage on schema auth to authenticated, anon;
      create table auth.users (id uuid primary key, email text, raw_app_meta_data jsonb, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create publication supabase_realtime;
    `)
    const migrations = new URL('../supabase/migrations/', import.meta.url)
    for (const file of (await readdir(migrations)).filter(name => name.endsWith('.sql')).sort()) {
      await db.exec(await readFile(new URL(file, migrations), 'utf8'))
    }
    await db.query('insert into auth.users(id) values ($1),($2),($3)', [owner, other, staff])
    await db.query("insert into public.profiles(id,role) values ($1,'owner'),($2,'staff')", [owner, staff])
    await login(owner)
    const customer = await scalar("insert into customers(name) values ('Lan') returning id")
    const product = await scalar("insert into products(name,price,stock,min_stock) values ('Ốc size M',25000,6,3) returning id")
    const second = await scalar("insert into products(name,price,stock) values ('Vỏ ốc',5000,1) returning id")
    const item = (quantity, id = product) => ({product_id: id, quantity})
    const create = (items, status = 'confirmed', key = crypto.randomUUID()) =>
      scalar("select create_order($1,$2,'cash','Zalo',null,$3,$4)", [customer, JSON.stringify(items), status, key])
    const change = (id, status, reason = null) =>
      db.query('select change_order_status($1,$2,$3)', [id, status, reason])
    const stock = (id = product) => scalar('select stock from products where id = $1', [id])

    const request = crypto.randomUUID()
    const first = await create([item(3)], 'draft', request)
    assert.equal(await stock(), 6)
    assert.equal(await create([item(3)], 'draft', request), first)
    await assert.rejects(create([item(1)], 'draft', request))
    await db.query('update products set price = 30000 where id = $1', [product])
    await change(first, 'confirmed')
    await change(first, 'confirmed')
    assert.equal(await stock(), 3)
    assert.equal(await scalar('select is_low_stock from products where id=$1', [product]), true)
    assert.equal(Number(await scalar('select total_amount from orders where id=$1',[first])), 75000)
    await assert.rejects(change(first, 'cancelled', '   '))
    await assert.rejects(change(first, 'draft'))
    await change(first, 'cancelled', 'Khách đổi lịch')
    await change(first, 'cancelled', 'Khách đổi lịch')
    assert.equal(await stock(), 6)
    await assert.rejects(db.query("select * from claim_discord_notification($1,'cancelled')", [first]))
    await db.exec('reset role; set role service_role')
    const claim = (id, event) => db.query('select * from claim_discord_notification($1,$2)', [id, event])
    assert.equal((await claim(first, 'created')).rows.length, 1)
    assert.equal((await claim(first, 'created')).rows.length, 0)
    assert.equal((await claim(first, 'cancelled')).rows.length, 1)
    assert.equal((await claim(first, 'cancelled')).rows.length, 0)
    await db.query("select release_discord_notification($1,'cancelled')", [first])
    assert.equal((await claim(first, 'cancelled')).rows.length, 1)
    assert.equal((await claim(first, 'unsupported')).rows.length, 0)
    await login(owner)
    await assert.rejects(change(first, 'completed'))
    await assert.rejects(create([item(1), item(5,second)]))
    await assert.rejects(create([item(0)]))
    await assert.rejects(create([item(2), item(2)]))
    assert.equal(await stock(), 6)
    assert.equal(Number(await scalar('select count(*) from orders')), 1)
    assert.equal(Number(await scalar('select total_spent from customer_stats')), 0)
    const sold = await create([item(2),item(1,second)])
    await db.exec('reset role; set role service_role')
    assert.equal((await claim(sold, 'cancelled')).rows.length, 0)
    await login(owner)
    assert.equal(await stock(), 4)
    assert.equal(await stock(second), 0)
    await change(sold, 'shipping')
    await change(sold, 'completed')
    assert.equal(Number(await scalar('select total_spent from customer_stats')), 65000)
    assert.equal(Number(await scalar('select order_count from customer_stats')), 1)
    assert.equal(await scalar('select completed_at is not null from orders where id=$1',[sold]), true)
    await assert.rejects(change(sold, 'cancelled', 'Quá muộn'))
    await assert.rejects(db.query('delete from products where id=$1',[product]))
    await assert.rejects(db.exec("update orders set total_amount=1"))
    await assert.rejects(db.exec("delete from order_items"))
    const unavailableDraft = await create([item(12)], 'draft')
    await assert.rejects(change(unavailableDraft, 'completed'))
    assert.equal(await stock(), 4)
    assert.equal(await scalar('select status from orders where id=$1',[unavailableDraft]), 'draft')
    await change(unavailableDraft, 'cancelled', 'Không đủ hàng')
    assert.equal(await stock(), 4)
    await login(staff)
    assert.equal(Number(await scalar('select count(*) from orders')), 3)
    await assert.rejects(db.exec("update profiles set role='owner'"))
    const unused = await scalar("insert into products(name,price) values ('Sản phẩm mới', 10000) returning id")
    const unusedCustomer = await scalar("insert into customers(name) values ('Khách mới') returning id")
    assert.equal((await db.query('delete from products where id=$1 returning id',[unused])).rows.length, 0)
    assert.equal((await db.query('delete from customers where id=$1 returning id',[unusedCustomer])).rows.length, 0)
    await login(owner)
    assert.equal(await scalar('delete from products where id=$1 returning id',[unused]), unused)
    assert.equal(await scalar('delete from customers where id=$1 returning id',[unusedCustomer]), unusedCustomer)
    await login(other)
    assert.equal(Number(await scalar('select count(*) from customer_stats')), 0)
    assert.equal(Number(await scalar('select count(*) from order_items')), 0)
    await assert.rejects(db.exec("insert into customers(name) values ('Ẩn danh')"))
    await assert.rejects(db.query("insert into profiles(id,role) values ($1,'owner')", [other]))
    await assert.rejects(change(sold,'completed'))
    await assert.rejects(create([item(1)]))
    await db.exec('reset role; set role anon')
    await assert.rejects(db.exec('select * from orders'))
    await assert.rejects(change(sold,'completed'))
    await db.exec('reset role')
    const enrolled = crypto.randomUUID()
    const alias = 'store-staff@accounts.nhaoc.invalid'
    await db.query("insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)", [
      crypto.randomUUID(), 'untrusted@accounts.nhaoc.invalid', JSON.stringify({shop_username:'untrusted'}),
    ])
    await assert.rejects(db.query("insert into auth.users(id,email,raw_app_meta_data) values ($1,$2,$3)", [
      enrolled, 'wrong@accounts.nhaoc.invalid', JSON.stringify({shop_username:'store-staff'}),
    ]))
    await db.query("insert into auth.users(id,email) values ($1,$2)", [enrolled, alias])
    assert.equal(Number(await scalar("select count(*) from profiles where id=$1", [enrolled])), 0)
    await db.query("update auth.users set raw_app_meta_data=$2,raw_user_meta_data=$3 where id=$1", [
      enrolled, JSON.stringify({shop_username:'store-staff'}), JSON.stringify({full_name:'Hà',role:'owner'}),
    ])
    await db.query("update auth.users set raw_app_meta_data=$2 where id=$1", [owner, JSON.stringify({shop_username:'owner'})])
    await login(owner)
    assert.equal(await scalar("select role from profiles where id=$1", [owner]), 'owner')
    assert.equal(await scalar("select role from profiles where id=$1", [enrolled]), 'staff')
    assert.equal(await scalar("select count(*) from profiles where username='untrusted'"), 0)
    await assert.rejects(db.query('select set_staff_active($1,false)', [owner]))
    await login(enrolled)
    assert.equal(await scalar("select count(*) from profiles"), 1)
    await assert.rejects(db.query('select set_staff_active($1,false)', [staff]))
    await login(owner)
    await db.query('select set_staff_active($1,false)', [enrolled])
    assert.equal(await scalar("select is_active from profiles where id=$1", [enrolled]), false)
    await login(enrolled)
    assert.equal(await scalar('select is_shop_member()'), false)
    assert.equal(Number(await scalar('select count(*) from profiles')), 0)
    assert.equal(Number(await scalar('select count(*) from customer_stats')), 0)
    await assert.rejects(change(sold,'completed'))
    await assert.rejects(create([item(1)]))
    await login(owner)
    await db.query('select set_staff_active($1,true)', [enrolled])
    await login(enrolled)
    assert.equal(await scalar('select is_shop_member()'), true)
    await db.exec('reset role')
    assert.equal(Number(await scalar("select count(*) from pg_publication_tables where pubname='supabase_realtime' and tablename='orders'")), 1)
  } finally {
    await db.close()
  }
})
