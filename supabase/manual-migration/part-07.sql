-- KAISALORA MANUAL MIGRATION PART 7 OF 10.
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