-- KAISALORA marketplace migration.
-- Reviewed against the existing Supabase schema and private bucket:
-- products use draft/pending/published/rejected;
-- orders use pending/paid/cancelled/refunded;
-- private downloads use the existing digital-products bucket.
-- This migration intentionally does not rewrite existing status constraints.

-- 1. Additive marketplace columns
alter table public.profiles add column if not exists role text not null default 'customer';
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_kaisalora_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_kaisalora_check
      check (role in ('customer', 'creator', 'admin')) not valid;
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

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'products_price_nonnegative_kaisalora'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_price_nonnegative_kaisalora
      check (price >= 0) not valid;
  end if;
end $$;

create index if not exists products_status_idx on public.products (status);
create index if not exists products_seller_idx on public.products (seller_id);
create index if not exists products_category_idx on public.products (category_id);
create index if not exists product_files_product_idx on public.product_files (product_id);
create index if not exists orders_customer_idx on public.orders (customer_id);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);

-- 2. Security-definer helpers used by RLS policies
create or replace function public.app_is_admin()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.app_is_creator()
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('creator', 'admin'));
$$;

create or replace function public.app_owns_product(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $owns_product$
  select exists (select 1 from public.products where id = p_product and seller_id = auth.uid());
$owns_product$;

-- Sellers may manage deliverable files only while a product is not published.
-- To change files on a live product, first send the product back through moderation.
create or replace function public.app_can_manage_product_files(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $manage_product_files$
  select exists (
    select 1 from public.products p
    where p.id = p_product
      and (public.app_is_admin()
        or (p.seller_id = auth.uid() and p.status in ('draft','pending','rejected')))
  );
$manage_product_files$;

create or replace function public.app_has_purchased(p_product uuid)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (
    select 1
    from public.order_items oi
    join public.orders o on o.id = oi.order_id
    where oi.product_id = p_product
      and o.customer_id = auth.uid()
      and o.status = 'paid'
  );
$$;

-- 3. Create a profile for each new auth user without blocking signup.
create or replace function public.kaisalora_handle_new_user()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
exception when others then
  -- Profile creation can be retried later; do not block authentication.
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

-- 4. Product guard: only admins can publish/reject/feature products.
create or replace function public.kaisalora_products_guard()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  new.updated_at := now();

  -- Only the trusted service role or a verified admin may bypass seller rules.
  -- A missing auth.uid() alone must never be treated as an admin session.
  if coalesce(auth.role(), '') = 'service_role' or public.app_is_admin() then
    if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
      new.published_at := coalesce(new.published_at, now());
      new.rejection_reason := null;
    end if;
    return new;
  end if;

  if auth.uid() is null then
    raise exception 'Authentication required';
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
     and new.status not in ('draft', 'pending') then
    raise exception 'Only administrators can publish or reject products';
  end if;

  if new.status is not distinct from old.status then
    new.rejection_reason := old.rejection_reason;
  end if;

  -- Any seller-editable content change to a live product sends it back
  -- to moderation, including metadata used by search and category pages.
  if old.status = 'published' and (
       new.title is distinct from old.title or
       new.description is distinct from old.description or
       new.short_description is distinct from old.short_description or
       new.slug is distinct from old.slug or
       new.category_id is distinct from old.category_id or
       new.thumbnail_url is distinct from old.thumbnail_url or
       new.tags is distinct from old.tags or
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

-- 5. RPCs
-- Creator signup submits an application; it never grants creator privileges.
create or replace function public.app_become_creator(p_store_name text, p_bio text default null)
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  if coalesce(length(trim(p_store_name)), 0) < 2 then raise exception 'Store name is too short'; end if;

  insert into public.profiles (id, display_name)
  select u.id, split_part(u.email, '@', 1)
  from auth.users u where u.id = uid
  on conflict (id) do nothing;

  insert into public.creators as current_creator (id, store_name, bio, application_status)
  values (uid, left(trim(p_store_name), 80), left(coalesce(p_bio, ''), 1000), 'pending')
  on conflict (id) do update
    set store_name = excluded.store_name,
        bio = excluded.bio,
        application_status = case
          when current_creator.application_status = 'approved' then 'approved'
          else 'pending'
        end,
        updated_at = now();
end $$;

create or replace function public.app_admin_set_role(p_user uuid, p_role text)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_role not in ('customer', 'creator', 'admin') then raise exception 'Invalid role'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'You cannot remove your own admin role'; end if;
  update public.profiles set role = p_role, updated_at = now() where id = p_user;
end $$;

-- Admin-only creator application decision. Approval also grants creator role.
create or replace function public.app_admin_review_creator(p_user uuid, p_status text)
returns void language plpgsql security definer set search_path = public, auth as $creator_review$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'Invalid creator application decision';
  end if;

  update public.creators
  set application_status = p_status, updated_at = now()
  where id = p_user;

  if not found then raise exception 'Creator application not found'; end if;

  if p_status = 'approved' then
    update public.profiles
    set role = 'creator', updated_at = now()
    where id = p_user;
  end if;
end $creator_review$;

create or replace function public.app_claim_free_product(p_product uuid)
returns uuid language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
  v_price numeric;
  v_currency text;
  v_seller uuid;
  v_order uuid;
begin
  if uid is null then raise exception 'Not authenticated'; end if;

  -- Serialize claims for this user/product pair to prevent duplicate orders.
  perform pg_advisory_xact_lock(hashtextextended(uid::text || ':' || p_product::text, 0));

  select price, currency, seller_id
    into v_price, v_currency, v_seller
  from public.products
  where id = p_product and status = 'published'
  for share;

  if not found then raise exception 'Product not available'; end if;
  if v_seller = uid then raise exception 'You cannot claim your own product'; end if;
  if coalesce(v_price, 0) <> 0 then raise exception 'This product requires payment'; end if;
  if public.app_has_purchased(p_product) then return null; end if;

  insert into public.orders (customer_id, status, total_amount, currency, payment_provider, paid_at)
  values (uid, 'paid', 0, coalesce(v_currency, 'USD'), 'free', now())
  returning id into v_order;

  insert into public.order_items (order_id, product_id, price_at_purchase)
  values (v_order, p_product, 0);
  return v_order;
end $$;

-- Drop before changing the table-return signature to include currency.
drop function if exists public.app_creator_stats();

create function public.app_creator_stats()
returns table (product_id uuid, currency text, sales bigint, revenue numeric)
language sql stable security definer set search_path = public, auth as $creator_stats$
  select oi.product_id, o.currency, count(*)::bigint,
         coalesce(sum(oi.price_at_purchase), 0)
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  join public.products p on p.id = oi.product_id
  where p.seller_id = auth.uid() and o.status = 'paid'
  group by oi.product_id, o.currency;
$creator_stats$;

create or replace function public.app_admin_stats()
returns json language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.app_is_admin() then raise exception 'Admins only'; end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'creators', (select count(*) from public.profiles where role = 'creator'),
    'products', (select count(*) from public.products),
    'pending', (select count(*) from public.products where status = 'pending'),
    'published', (select count(*) from public.products where status = 'published'),
    'paid_orders', (select count(*) from public.orders where status = 'paid' and coalesce(payment_provider, '') <> 'free'),
    -- A global marketplace can have multiple currencies; never add them together.
    'revenue_by_currency', coalesce((
      select json_agg(json_build_object('currency', revenue_totals.currency, 'amount', revenue_totals.amount))
      from (
        select currency, sum(total_amount) as amount
        from public.orders
        where status = 'paid'
        group by currency
        order by currency
      ) as revenue_totals
    ), '[]'::json)
  );
end $$;

revoke all on function public.app_become_creator(text, text) from public, anon;
revoke all on function public.app_admin_set_role(uuid, text) from public, anon;
revoke all on function public.app_admin_review_creator(uuid, text) from public, anon;
revoke all on function public.app_claim_free_product(uuid) from public, anon;
revoke all on function public.app_can_manage_product_files(uuid) from public, anon;
revoke all on function public.app_creator_stats() from public, anon;
revoke all on function public.app_admin_stats() from public, anon;
grant execute on function public.app_become_creator(text, text) to authenticated;
grant execute on function public.app_admin_set_role(uuid, text) to authenticated;
grant execute on function public.app_admin_review_creator(uuid, text) to authenticated;
grant execute on function public.app_claim_free_product(uuid) to authenticated;
grant execute on function public.app_can_manage_product_files(uuid) to authenticated;
grant execute on function public.app_creator_stats() to authenticated;
grant execute on function public.app_admin_stats() to authenticated;
grant execute on function public.app_is_admin() to anon, authenticated;
grant execute on function public.app_is_creator() to anon, authenticated;
grant execute on function public.app_owns_product(uuid) to anon, authenticated;
grant execute on function public.app_has_purchased(uuid) to anon, authenticated;

-- 6. Table grants: RLS policies below decide row access.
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
grant insert (seller_id, title, description, short_description, slug, category_id, price, currency, thumbnail_url, tags, status) on public.products to authenticated;
grant update (title, description, short_description, slug, category_id, price, currency, thumbnail_url, tags, status, rejection_reason, is_featured, published_at) on public.products to authenticated;
grant delete on public.products to authenticated;

revoke all on public.product_files from anon, authenticated;
grant select on public.product_files to authenticated;
grant insert (product_id, storage_path, file_name, file_size, mime_type) on public.product_files to authenticated;
grant delete on public.product_files to authenticated;

revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;

revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;

revoke all on public.creators from anon, authenticated;
grant select (id, created_at, store_name, bio, website, avatar_url, is_verified) on public.creators to anon, authenticated;
grant select (application_status) on public.creators to authenticated;
grant insert (id, store_name, bio, application_status) on public.creators to authenticated;
grant update (store_name, bio, website, avatar_url) on public.creators to authenticated;

-- 7. Replace policies on the seven marketplace tables so older permissive
-- policies cannot accidentally widen access (Postgres permissive policies OR).
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','categories','products','product_files','orders','order_items','creators')
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.creators enable row level security;

create policy kaisalora_profiles_select on public.profiles
  for select to authenticated using (id = auth.uid() or public.app_is_admin());
create policy kaisalora_profiles_insert on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy kaisalora_profiles_update on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy kaisalora_categories_select on public.categories
  for select to anon, authenticated using (true);
create policy kaisalora_categories_admin on public.categories
  for all to authenticated using (public.app_is_admin()) with check (public.app_is_admin());

create policy kaisalora_products_select on public.products
  for select to anon, authenticated
  using (status = 'published' or seller_id = auth.uid() or public.app_is_admin() or public.app_has_purchased(id));
create policy kaisalora_products_insert on public.products
  for insert to authenticated with check (seller_id = auth.uid() and public.app_is_creator());
create policy kaisalora_products_update on public.products
  for update to authenticated using (seller_id = auth.uid() or public.app_is_admin())
  with check (seller_id = auth.uid() or public.app_is_admin());
create policy kaisalora_products_delete on public.products
  for delete to authenticated
  using (public.app_is_admin() or (seller_id = auth.uid() and status in ('draft','pending','rejected')));

create policy kaisalora_product_files_select on public.product_files
  for select to authenticated
  using (public.app_is_admin() or public.app_owns_product(product_id) or public.app_has_purchased(product_id));
create policy kaisalora_product_files_insert on public.product_files
  for insert to authenticated
  with check (public.app_can_manage_product_files(product_id) and storage_path like (product_id::text || '/%'));
create policy kaisalora_product_files_delete on public.product_files
  for delete to authenticated
  using (public.app_can_manage_product_files(product_id));

create policy kaisalora_orders_select on public.orders
  for select to authenticated using (customer_id = auth.uid() or public.app_is_admin());
create policy kaisalora_order_items_select on public.order_items
  for select to authenticated
  using (public.app_is_admin() or exists (
    select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()
  ));

create policy kaisalora_creators_select on public.creators
  for select to anon, authenticated
  using (application_status = 'approved' or id = auth.uid() or public.app_is_admin());
create policy kaisalora_creators_update on public.creators
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- 8. Storage: use the already-existing private digital-products bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('digital-products', 'digital-products', false, 52428800, array['application/pdf','application/zip','application/x-zip-compressed','text/csv','text/plain','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint','image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-media', 'product-media', true, 5242880, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.app_storage_product_id(p_name text)
returns uuid language plpgsql immutable set search_path = public, storage as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.app_storage_product_id(text) to anon, authenticated;

drop policy if exists kaisalora_files_read on storage.objects;
create policy kaisalora_files_read on storage.objects for select to authenticated
  using (bucket_id = 'digital-products' and (
    public.app_is_admin()
    or public.app_owns_product(public.app_storage_product_id(name))
    or public.app_has_purchased(public.app_storage_product_id(name))
  ));
drop policy if exists kaisalora_files_insert on storage.objects;
create policy kaisalora_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'digital-products' and public.app_can_manage_product_files(public.app_storage_product_id(name)));
drop policy if exists kaisalora_files_delete on storage.objects;
create policy kaisalora_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'digital-products' and public.app_can_manage_product_files(public.app_storage_product_id(name)));

drop policy if exists kaisalora_media_read on storage.objects;
create policy kaisalora_media_read on storage.objects for select
  using (bucket_id = 'product-media');
drop policy if exists kaisalora_media_insert on storage.objects;
create policy kaisalora_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists kaisalora_media_delete on storage.objects;
create policy kaisalora_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and (storage.foldername(name))[1] = auth.uid()::text);

-- 9. Seed categories only when absent.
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

notify pgrst, 'reload schema';

-- After this migration has been reviewed and applied, assign the first
-- administrator manually from the SQL Editor using the correct account email.
