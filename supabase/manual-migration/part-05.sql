-- KAISALORA MANUAL MIGRATION PART 5 OF 6.
-- Run parts in order, one at a time. Stop if any part reports an error.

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
