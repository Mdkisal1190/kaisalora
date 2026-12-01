-- =====================================================================
-- KAISALORA marketplace — additive, idempotent migration
-- ---------------------------------------------------------------------
-- Safe to run more than once. It never drops tables, never deletes rows
-- and only ADDS columns, helper functions, grants and RLS policies to the
-- existing tables: profiles, categories, products, product_files, orders,
-- order_items, creators.
--
-- Run it in the Supabase dashboard → SQL Editor (as the default
-- "postgres" role), or with `supabase db push`.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Additive columns
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_role_kaisalora_check') then
    alter table public.profiles
      add constraint profiles_role_kaisalora_check check (role in ('customer', 'creator', 'admin'));
  end if;
end $$;

alter table public.categories add column if not exists description text;
alter table public.categories add column if not exists icon text;
alter table public.categories add column if not exists sort_order integer not null default 0;

alter table public.products add column if not exists short_description text;
alter table public.products add column if not exists thumbnail_url text;
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists tags text[] not null default '{}';
alter table public.products add column if not exists rejection_reason text;
alter table public.products add column if not exists published_at timestamptz;
alter table public.products add column if not exists updated_at timestamptz not null default now();

alter table public.product_files add column if not exists file_name text;
alter table public.product_files add column if not exists file_size bigint;
alter table public.product_files add column if not exists mime_type text;

alter table public.orders add column if not exists payment_provider text;
alter table public.orders add column if not exists payment_reference text;
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists updated_at timestamptz not null default now();

alter table public.order_items add column if not exists created_at timestamptz not null default now();

alter table public.creators add column if not exists store_name text;
alter table public.creators add column if not exists bio text;
alter table public.creators add column if not exists website text;
alter table public.creators add column if not exists avatar_url text;
alter table public.creators add column if not exists is_verified boolean not null default false;
alter table public.creators add column if not exists updated_at timestamptz not null default now();

-- Status vocabularies. Any existing CHECK constraint on these status
-- columns is replaced by one that accepts the marketplace values PLUS every
-- value already stored, so no existing row can violate it.
do $$
declare c record; allowed text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.products'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
      and conname <> 'products_status_kaisalora_check'
  loop
    execute format('alter table public.products drop constraint %I', c.conname);
  end loop;
  select string_agg(quote_literal(s), ',') into allowed from (
    select unnest(array['draft','pending','approved','rejected','archived']) s
    union select distinct status from public.products where status is not null
  ) x;
  execute 'alter table public.products drop constraint if exists products_status_kaisalora_check';
  execute 'alter table public.products add constraint products_status_kaisalora_check check (status is null or status in (' || allowed || '))';
  alter table public.products alter column status set default 'draft';

  for c in
    select conname from pg_constraint
    where conrelid = 'public.orders'::regclass and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
      and conname <> 'orders_status_kaisalora_check'
  loop
    execute format('alter table public.orders drop constraint %I', c.conname);
  end loop;
  select string_agg(quote_literal(s), ',') into allowed from (
    select unnest(array['pending','paid','failed','refunded','cancelled']) s
    union select distinct status from public.orders where status is not null
  ) x;
  execute 'alter table public.orders drop constraint if exists orders_status_kaisalora_check';
  execute 'alter table public.orders add constraint orders_status_kaisalora_check check (status is null or status in (' || allowed || '))';
  alter table public.orders alter column status set default 'pending';
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'products_price_nonnegative_kaisalora') then
    -- NOT VALID: enforced for new/updated rows only, existing rows untouched.
    alter table public.products
      add constraint products_price_nonnegative_kaisalora check (price >= 0) not valid;
  end if;
end $$;

create index if not exists products_status_idx on public.products (status);
create index if not exists products_seller_idx on public.products (seller_id);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists product_files_product_idx on public.product_files (product_id);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- ---------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER so RLS policies can call them
--    without recursion). They only ever answer questions about auth.uid().
-- ---------------------------------------------------------------------
create or replace function public.app_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.app_is_creator()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('creator', 'admin'));
$$;

create or replace function public.app_owns_product(p_product uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.products where id = p_product and seller_id = auth.uid());
$$;

-- A purchase only counts when the order was marked paid. Orders can only
-- be written by the service role (i.e. a verified payment-provider webhook)
-- or by app_claim_free_product() for products priced at 0.
create or replace function public.app_has_purchased(p_product uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product
      and o.customer_id = auth.uid()
      and o.status in ('paid', 'completed')
  );
$$;

-- ---------------------------------------------------------------------
-- 3. Profiles for new (and existing) auth users
-- ---------------------------------------------------------------------
create or replace function public.kaisalora_handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into public.profiles (id, display_name)
    values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
    on conflict (id) do nothing;
  exception when others then
    -- Never block sign-up because of profile creation.
    null;
  end;
  return new;
end $$;

drop trigger if exists kaisalora_on_auth_user_created on auth.users;
create trigger kaisalora_on_auth_user_created
  after insert on auth.users
  for each row execute function public.kaisalora_handle_new_user();

insert into public.profiles (id, display_name)
select u.id, split_part(u.email, '@', 1)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 4. Product guard: creators can never self-approve, self-feature or
--    re-assign ownership. Editing an approved product sends it back to
--    review so prices/content are always admin-verified.
-- ---------------------------------------------------------------------
create or replace function public.kaisalora_products_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  -- auth.uid() is null for the service role / SQL editor: trusted.
  if auth.uid() is null or public.app_is_admin() then
    if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
      new.published_at := coalesce(new.published_at, now());
      new.rejection_reason := null;
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.seller_id := auth.uid();
    if coalesce(new.status, 'draft') not in ('draft', 'pending') then new.status := 'pending'; end if;
    new.is_featured := false;
    new.rejection_reason := null;
    new.published_at := null;
    return new;
  end if;

  new.seller_id := old.seller_id;
  new.is_featured := old.is_featured;
  new.published_at := old.published_at;
  if new.status is distinct from old.status
     and new.status not in ('draft', 'pending', 'archived') then
    raise exception 'Only administrators can approve or reject products';
  end if;
  if new.status is not distinct from old.status then
    new.rejection_reason := old.rejection_reason;
  end if;
  if old.status = 'approved' and new.status = 'approved' and (
       new.title is distinct from old.title or
       new.description is distinct from old.description or
       new.price is distinct from old.price or
       new.currency is distinct from old.currency) then
    new.status := 'pending';
  end if;
  return new;
end $$;

drop trigger if exists kaisalora_products_guard on public.products;
create trigger kaisalora_products_guard
  before insert or update on public.products
  for each row execute function public.kaisalora_products_guard();

-- ---------------------------------------------------------------------
-- 5. RPCs
-- ---------------------------------------------------------------------
create or replace function public.app_become_creator(p_store_name text, p_bio text default null)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if coalesce(length(trim(p_store_name)), 0) < 2 then raise exception 'Store name is too short'; end if;
  insert into public.profiles (id, display_name) values (uid, trim(p_store_name)) on conflict (id) do nothing;
  update public.profiles set role = 'creator', updated_at = now() where id = uid and role = 'customer';
  insert into public.creators (id, store_name, bio)
  values (uid, left(trim(p_store_name), 80), left(p_bio, 1000))
  on conflict (id) do update set store_name = excluded.store_name, bio = excluded.bio, updated_at = now();
end $$;

create or replace function public.app_admin_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('customer', 'creator', 'admin') then raise exception 'Invalid role'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'You cannot remove your own admin role'; end if;
  update public.profiles set role = p_role, updated_at = now() where id = p_user;
end $$;

-- Free (price = 0) products can be added to a library without payment.
-- Paid products can ONLY be unlocked by a verified payment provider.
create or replace function public.app_claim_free_product(p_product uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_price numeric; v_currency text; v_order uuid;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select price, currency into v_price, v_currency
  from public.products where id = p_product and status = 'approved';
  if not found then raise exception 'Product not available'; end if;
  if coalesce(v_price, 0) <> 0 then raise exception 'This product requires payment'; end if;
  if public.app_has_purchased(p_product) then return null; end if;
  insert into public.profiles (id, display_name)
  select u.id, split_part(u.email, '@', 1) from auth.users u where u.id = uid
  on conflict (id) do nothing;
  insert into public.orders (customer_id, status, total_amount, currency, payment_provider, paid_at)
  values (uid, 'paid', 0, coalesce(v_currency, 'USD'), 'free', now())
  returning id into v_order;
  insert into public.order_items (order_id, product_id, price_at_purchase) values (v_order, p_product, 0);
  return v_order;
end $$;

create or replace function public.app_creator_stats()
returns table (product_id uuid, sales bigint, revenue numeric)
language sql stable security definer set search_path = public as $$
  select oi.product_id, count(*)::bigint, coalesce(sum(oi.price_at_purchase), 0)
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  join public.products p on p.id = oi.product_id
  where p.seller_id = auth.uid() and o.status in ('paid', 'completed')
  group by oi.product_id;
$$;

create or replace function public.app_admin_stats()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'creators', (select count(*) from public.profiles where role in ('creator', 'admin')),
    'products', (select count(*) from public.products),
    'pending', (select count(*) from public.products where status = 'pending'),
    'approved', (select count(*) from public.products where status = 'approved'),
    'paid_orders', (select count(*) from public.orders where status in ('paid', 'completed')),
    'revenue', (select coalesce(sum(total_amount), 0) from public.orders where status in ('paid', 'completed'))
  );
end $$;

revoke all on function public.app_become_creator(text, text) from public, anon;
revoke all on function public.app_admin_set_role(uuid, text) from public, anon;
revoke all on function public.app_claim_free_product(uuid) from public, anon;
revoke all on function public.app_creator_stats() from public, anon;
revoke all on function public.app_admin_stats() from public, anon;
grant execute on function public.app_become_creator(text, text) to authenticated;
grant execute on function public.app_admin_set_role(uuid, text) to authenticated;
grant execute on function public.app_claim_free_product(uuid) to authenticated;
grant execute on function public.app_creator_stats() to authenticated;
grant execute on function public.app_admin_stats() to authenticated;
grant execute on function public.app_is_admin() to anon, authenticated;
grant execute on function public.app_is_creator() to anon, authenticated;
grant execute on function public.app_owns_product(uuid) to anon, authenticated;
grant execute on function public.app_has_purchased(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Grants (Data API). RLS below decides which ROWS each user sees.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

revoke all on public.profiles from anon, authenticated;
grant select (id, display_name, avatar_url, bio, role, created_at) on public.profiles to anon, authenticated;
grant insert (id, display_name) on public.profiles to authenticated;
grant update (display_name, avatar_url, bio) on public.profiles to authenticated;

revoke all on public.categories from anon, authenticated;
grant select on public.categories to anon, authenticated;
grant insert, update, delete on public.categories to authenticated;

revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

revoke all on public.product_files from anon, authenticated;
grant select, insert, delete on public.product_files to authenticated;

revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;

revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

revoke all on public.creators from anon, authenticated;
grant select (id, created_at, store_name, bio, website, avatar_url, is_verified) on public.creators to anon, authenticated;
grant update (store_name, bio, website, avatar_url) on public.creators to authenticated;

-- ---------------------------------------------------------------------
-- 7. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.creators enable row level security;

-- profiles
drop policy if exists kaisalora_profiles_select on public.profiles;
create policy kaisalora_profiles_select on public.profiles for select using (true);
drop policy if exists kaisalora_profiles_insert on public.profiles;
create policy kaisalora_profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists kaisalora_profiles_update on public.profiles;
create policy kaisalora_profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- categories
drop policy if exists kaisalora_categories_select on public.categories;
create policy kaisalora_categories_select on public.categories for select using (true);
drop policy if exists kaisalora_categories_admin on public.categories;
create policy kaisalora_categories_admin on public.categories for all to authenticated
  using (public.app_is_admin()) with check (public.app_is_admin());

-- products
drop policy if exists kaisalora_products_select on public.products;
create policy kaisalora_products_select on public.products for select
  using (status = 'approved' or seller_id = auth.uid() or public.app_is_admin()
         or public.app_has_purchased(id));
drop policy if exists kaisalora_products_insert on public.products;
create policy kaisalora_products_insert on public.products for insert to authenticated
  with check (seller_id = auth.uid() and public.app_is_creator());
drop policy if exists kaisalora_products_update on public.products;
create policy kaisalora_products_update on public.products for update to authenticated
  using (seller_id = auth.uid() or public.app_is_admin())
  with check (seller_id = auth.uid() or public.app_is_admin());
drop policy if exists kaisalora_products_delete on public.products;
create policy kaisalora_products_delete on public.products for delete to authenticated
  using (public.app_is_admin() or (seller_id = auth.uid() and status in ('draft', 'pending', 'rejected')));

-- product_files: metadata visible only to owner, admins and verified buyers
drop policy if exists kaisalora_product_files_select on public.product_files;
create policy kaisalora_product_files_select on public.product_files for select to authenticated
  using (public.app_is_admin() or public.app_owns_product(product_id) or public.app_has_purchased(product_id));
drop policy if exists kaisalora_product_files_insert on public.product_files;
create policy kaisalora_product_files_insert on public.product_files for insert to authenticated
  with check (public.app_owns_product(product_id)
    and storage_path like (product_id::text || '/%'));
drop policy if exists kaisalora_product_files_delete on public.product_files;
create policy kaisalora_product_files_delete on public.product_files for delete to authenticated
  using (public.app_is_admin() or public.app_owns_product(product_id));

-- orders / order_items: read-only for customers; writes are service-role only
drop policy if exists kaisalora_orders_select on public.orders;
create policy kaisalora_orders_select on public.orders for select to authenticated
  using (customer_id = auth.uid() or public.app_is_admin());

drop policy if exists kaisalora_order_items_select on public.order_items;
create policy kaisalora_order_items_select on public.order_items for select to authenticated
  using (
    public.app_is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
  );

-- creators
drop policy if exists kaisalora_creators_select on public.creators;
create policy kaisalora_creators_select on public.creators for select using (true);
drop policy if exists kaisalora_creators_update on public.creators;
create policy kaisalora_creators_update on public.creators for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------
-- 8. Storage
--    product-files  : PRIVATE. Path = <product_id>/<file>. Only the owner,
--                     admins and verified buyers can read (signed URLs).
--    product-media  : public thumbnails. Path = <user_id>/<file>.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('product-files', 'product-files', false, 524288000)
on conflict (id) do update set public = false;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create or replace function public.app_storage_product_id(p_name text)
returns uuid language plpgsql immutable as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.app_storage_product_id(text) to anon, authenticated;

drop policy if exists kaisalora_files_read on storage.objects;
create policy kaisalora_files_read on storage.objects for select to authenticated
  using (
    bucket_id = 'product-files' and (
      public.app_is_admin()
      or public.app_owns_product(public.app_storage_product_id(name))
      or public.app_has_purchased(public.app_storage_product_id(name))
    )
  );
drop policy if exists kaisalora_files_insert on storage.objects;
create policy kaisalora_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-files' and public.app_owns_product(public.app_storage_product_id(name)));
drop policy if exists kaisalora_files_delete on storage.objects;
create policy kaisalora_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-files' and (
    public.app_is_admin() or public.app_owns_product(public.app_storage_product_id(name))));

drop policy if exists kaisalora_media_read on storage.objects;
create policy kaisalora_media_read on storage.objects for select
  using (bucket_id = 'product-media');
drop policy if exists kaisalora_media_insert on storage.objects;
create policy kaisalora_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kaisalora_media_delete on storage.objects;
create policy kaisalora_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 9. Starter categories (only inserted when the slug does not exist yet)
-- ---------------------------------------------------------------------
insert into public.categories (name, slug, sort_order)
select v.name, v.slug, v.ord
from (values
  ('Templates', 'templates', 1),
  ('Ebooks & Guides', 'ebooks-guides', 2),
  ('Graphics & Design', 'graphics-design', 3),
  ('AI Prompts', 'ai-prompts', 4),
  ('Courses', 'courses', 5),
  ('Software & Tools', 'software-tools', 6)
) as v(name, slug, ord)
where not exists (select 1 from public.categories c where c.slug = v.slug);

-- Reload PostgREST so new columns/functions are visible immediately.
notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- After running: make yourself an admin (replace the email):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'you@example.com');
--
-- Review any pre-existing policies (permissive policies are OR-ed, so an
-- older, broader policy would widen access):
--   select tablename, policyname, cmd, roles, qual from pg_policies
--   where schemaname in ('public', 'storage') order by tablename;
-- ---------------------------------------------------------------------
