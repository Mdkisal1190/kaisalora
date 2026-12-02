-- KAISALORA SAFE SQL PART 9 OF 13.
-- Part 1 has already been applied. Run in order, one part at a time.
-- Stop if any part reports an error.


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